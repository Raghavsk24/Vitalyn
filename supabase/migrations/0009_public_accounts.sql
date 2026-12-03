-- Public accounts: anyone may sign up, and a family member reaches a patient only
-- with an invite code that the patient made.
--   * a profile is created by the database from the sign-up details; signed-in
--     users can no longer insert one, and still cannot change an id or role;
--   * invite codes are random, single use, short lived and stored only as a hash;
--   * wrong codes are counted per account and limited;
--   * care links are made only by redeeming a code (or server side), and removing
--     one cuts access at once.

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

-- When the person accepted the product limits at sign-up. Not writable by users.
alter table public.profiles add column limits_acknowledged_at timestamptz;

-- `not valid`: applies to every new or changed row without checking old ones.
alter table public.profiles add constraint profiles_name_length
  check (char_length(btrim(name)) between 1 and 80) not valid;

-- Sign-up sends `name`, `role` and `accepted_limits` as user metadata. It runs
-- in the database, so it also works while the email address is unconfirmed and
-- there is no session yet. Users can edit their metadata afterwards, which is why
-- this only runs when the user is created. Users created without these details,
-- for example in the dashboard, get no profile and see nothing.
create function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(new.raw_user_meta_data ->> 'name', ''));
  v_role text := new.raw_user_meta_data ->> 'role';
begin
  if v_role in ('patient', 'family')
    and char_length(v_name) between 1 and 80
    and new.raw_user_meta_data -> 'accepted_limits' = 'true'::jsonb
  then
    insert into public.profiles (id, role, name, limits_acknowledged_at)
    values (new.id, v_role, v_name, now())
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

drop policy profiles_insert_own on public.profiles;
revoke insert on public.profiles from authenticated;

-- ---------------------------------------------------------------------------
-- Invite codes. No client reads or writes these tables: only the functions below.
-- ---------------------------------------------------------------------------

-- At most one open code per patient.
create table public.invite_codes (
  patient_id uuid primary key references public.profiles (id) on delete cascade,
  code_hash bytea not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- Wrong codes entered, for the attempt limits.
create table public.invite_attempts (
  family_id uuid not null references public.profiles (id) on delete cascade,
  attempted_at timestamptz not null default now()
);

create index invite_attempts_family_idx on public.invite_attempts (family_id, attempted_at);

alter table public.invite_codes enable row level security;
alter table public.invite_attempts enable row level security;
revoke all on public.invite_codes, public.invite_attempts from public, anon, authenticated;

-- Spaces and dashes are ignored, as is case. The letters that codes never use
-- are read as the digits they look like.
create function public.hash_invite_code(p_code text)
returns bytea
language sql
immutable
set search_path = ''
as $$
  select sha256(convert_to(
    translate(upper(regexp_replace(p_code, '[[:space:]-]', '', 'g')), 'OIL', '011'),
    'UTF8'
  ));
$$;

-- A new code for the signed-in patient, replacing any earlier one. Ten characters
-- from 32, so 50 random bits, valid for 30 minutes. This is the only time the
-- code itself can be read.
create function public.create_invite_code()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  alphabet constant text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  -- Hashing two random UUIDs gives 32 evenly random bytes.
  random_bytes bytea := sha256(uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()));
  code text := '';
  expires timestamptz := clock_timestamp() + interval '30 minutes';
begin
  if not exists (select 1 from public.profiles p where p.id = me and p.role = 'patient') then
    raise exception 'only a patient can create an invite code'
      using errcode = 'insufficient_privilege';
  end if;
  for i in 0..9 loop
    -- 256 is a multiple of 32, so every character is equally likely.
    code := code || substr(alphabet, get_byte(random_bytes, i) % 32 + 1, 1);
  end loop;
  insert into public.invite_codes (patient_id, code_hash, expires_at)
  values (me, public.hash_invite_code(code), expires)
  on conflict (patient_id) do update
    set code_hash = excluded.code_hash, created_at = now(), expires_at = excluded.expires_at;
  return jsonb_build_object('code', code, 'expires_at', expires);
end;
$$;

create function public.cancel_invite_code()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.invite_codes where patient_id = auth.uid();
$$;

-- Links the signed-in family member to the patient who made the code. Failures
-- are returned, not raised, so that the count of wrong codes is kept. An account
-- follows one patient. Limits: 5 wrong codes an hour and 20 a day.
create function public.redeem_invite_code(p_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  patient uuid;
begin
  if not exists (select 1 from public.profiles p where p.id = me and p.role = 'family') then
    return 'not_family';
  end if;
  -- One attempt at a time per account, so parallel requests cannot pass the limit.
  perform pg_advisory_xact_lock(hashtextextended('vitalyn.invite:' || me::text, 0));

  delete from public.invite_attempts a
  where a.family_id = me and a.attempted_at <= clock_timestamp() - interval '24 hours';

  if exists (select 1 from public.care_links l where l.family_id = me) then
    return 'already_linked';
  end if;
  if (select count(*) >= 20
        or count(*) filter (where a.attempted_at > clock_timestamp() - interval '1 hour') >= 5
      from public.invite_attempts a where a.family_id = me)
  then
    return 'too_many_attempts';
  end if;

  -- Deleting takes the code, so only one request can ever use it.
  if char_length(p_code) <= 40 then
    delete from public.invite_codes c
    where c.code_hash = public.hash_invite_code(p_code) and c.expires_at > clock_timestamp()
    returning c.patient_id into patient;
  end if;
  if patient is null then
    insert into public.invite_attempts (family_id, attempted_at) values (me, clock_timestamp());
    return 'invalid_code';
  end if;

  insert into public.care_links (patient_id, family_id) values (patient, me)
  on conflict do nothing;
  return 'linked';
end;
$$;

-- The family linked to the signed-in patient, with the email address each signed
-- up with, so the patient can tell who has access.
create function public.linked_family()
returns table (family_id uuid, name text, email text, linked_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, u.email::text, l.created_at
  from public.care_links l
  join public.profiles p on p.id = l.family_id
  join auth.users u on u.id = l.family_id
  where l.patient_id = auth.uid()
  order by l.created_at, p.id;
$$;

-- Row-level security already stops a removed family member at their next
-- request. This also drops what could bring access or calls back: an unused code
-- they might have seen, and their consent to calls about this patient.
create function public.clean_up_after_unlink()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.invite_codes c where c.patient_id = old.patient_id;
  update public.call_consents c set withdrawn_at = now()
  where c.patient_id = old.patient_id and c.family_id = old.family_id and c.withdrawn_at is null;
  return old;
end;
$$;

create trigger care_links_clean_up
after delete on public.care_links
for each row execute function public.clean_up_after_unlink();

revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;
revoke all on function public.clean_up_after_unlink() from public, anon, authenticated;
revoke all on function public.hash_invite_code(text) from public, anon, authenticated;
revoke all on function public.create_invite_code() from public, anon;
revoke all on function public.cancel_invite_code() from public, anon;
revoke all on function public.redeem_invite_code(text) from public, anon;
revoke all on function public.linked_family() from public, anon;
grant execute on function public.create_invite_code(), public.cancel_invite_code(),
  public.redeem_invite_code(text), public.linked_family()
  to authenticated;
