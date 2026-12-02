-- Initial Vitalyn schema. Mirrors the types in src/data/types.ts, adds a
-- patient_id to every record, and restricts access with row-level security:
--   * a patient reads and writes their own rows;
--   * a linked family member reads that patient's rows, manages medications and
--     their upcoming doses, and acknowledges alerts;
--   * nobody else sees anything.
-- Record ids are the text ids the app generates, unique per patient.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('patient', 'family')),
  name text not null check (name <> ''),
  phone text,
  created_at timestamptz not null default now()
);

-- Who may see whose data. Rows are created server side (service role) only.
create table public.care_links (
  patient_id uuid not null references public.profiles (id) on delete cascade,
  family_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (patient_id, family_id),
  check (patient_id <> family_id)
);

create index care_links_family_idx on public.care_links (family_id);

create table public.medications (
  patient_id uuid not null references public.profiles (id) on delete cascade,
  id text not null,
  name text not null check (name <> ''),
  instructions text not null default '',
  days smallint[] not null check (days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  slots text[] not null check (slots <@ array['morning', 'evening']::text[]),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (patient_id, id)
);

-- No foreign key to medications: dose history outlives a removed medication.
create table public.doses (
  patient_id uuid not null references public.profiles (id) on delete cascade,
  id text not null,
  medication_id text not null,
  medication_name text not null,
  date date not null,
  slot text not null check (slot in ('morning', 'evening')),
  due_at timestamptz not null,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'taken', 'skipped', 'missed')),
  acted_at timestamptz,
  check_in_id text,
  primary key (patient_id, id),
  unique (patient_id, medication_id, date, slot),
  -- `date` is the patient's local date, at most a day away from the UTC date.
  check (abs(date - (due_at at time zone 'UTC')::date) <= 1)
);

create index doses_by_date_idx on public.doses (patient_id, date);

create table public.check_ins (
  patient_id uuid not null references public.profiles (id) on delete cascade,
  id text not null,
  created_at timestamptz not null default now(),
  dose_ids text[] not null default '{}',
  skipped boolean not null,
  answers jsonb check (answers is null or jsonb_typeof(answers) = 'object'),
  red_flag boolean not null default false,
  primary key (patient_id, id),
  check (not skipped or answers is null)
);

create table public.alerts (
  patient_id uuid not null references public.profiles (id) on delete cascade,
  id text not null,
  type text not null check (type in ('missed_dose', 'red_flag')),
  source_id text not null,
  created_at timestamptz not null default now(),
  message text not null,
  acknowledged_at timestamptz,
  call jsonb check (
    call is null
    or coalesce(call ->> 'status' in ('mocked', 'queued', 'failed', 'cooldown'), false)
  ),
  primary key (patient_id, id),
  unique (patient_id, type, source_id)
);

create table public.settings (
  patient_id uuid primary key references public.profiles (id) on delete cascade,
  grace_minutes integer not null default 60 check (grace_minutes > 0),
  call_cooldown_minutes integer not null default 30 check (call_cooldown_minutes >= 0),
  morning_time time not null default '08:00',
  evening_time time not null default '20:00'
);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- True when the signed-in user is a linked family member of `patient`.
create function public.is_linked_family(patient uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.care_links link
    where link.patient_id = patient and link.family_id = auth.uid()
  );
$$;

-- Row-level security cannot limit which columns change, so a trigger does:
-- anyone signed in other than the patient may only acknowledge an alert, once.
create function public.guard_alert_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- auth.uid() is null for server-side jobs using the service role.
  if auth.uid() is null or auth.uid() = old.patient_id then
    return new;
  end if;
  if (to_jsonb(new) - 'acknowledged_at') is distinct from (to_jsonb(old) - 'acknowledged_at')
    or old.acknowledged_at is not null
    or new.acknowledged_at is null
  then
    raise exception 'family members may only acknowledge an unacknowledged alert'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

create trigger alerts_guard_update
before update on public.alerts
for each row execute function public.guard_alert_update();

-- ---------------------------------------------------------------------------
-- Privileges: nothing for anonymous visitors, only what is needed once signed in.
-- ---------------------------------------------------------------------------

revoke all on public.profiles, public.care_links, public.medications, public.doses,
  public.check_ins, public.alerts, public.settings
  from public, anon, authenticated;

grant select, insert on public.profiles to authenticated;
-- A user's role cannot be changed from the client.
grant update (name, phone) on public.profiles to authenticated;
grant select, delete on public.care_links to authenticated;
grant select, insert, update, delete on public.medications, public.doses,
  public.check_ins, public.alerts, public.settings
  to authenticated;

revoke all on function public.is_linked_family(uuid) from public, anon;
grant execute on function public.is_linked_family(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.care_links enable row level security;
alter table public.medications enable row level security;
alter table public.doses enable row level security;
alter table public.check_ins enable row level security;
alter table public.alerts enable row level security;
alter table public.settings enable row level security;

-- profiles: yourself and the people you are linked with.
create policy profiles_select on public.profiles for select to authenticated
using (
  id = auth.uid()
  or exists (
    select 1
    from public.care_links link
    where (link.patient_id = profiles.id and link.family_id = auth.uid())
       or (link.family_id = profiles.id and link.patient_id = auth.uid())
  )
);
create policy profiles_insert_own on public.profiles for insert to authenticated
with check (id = auth.uid());
create policy profiles_update_own on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

-- care_links: visible to both sides; the patient may revoke access.
create policy care_links_select on public.care_links for select to authenticated
using (patient_id = auth.uid() or family_id = auth.uid());
create policy care_links_patient_delete on public.care_links for delete to authenticated
using (patient_id = auth.uid());

-- medications: the patient and linked family manage them.
create policy medications_patient on public.medications for all to authenticated
using (patient_id = auth.uid())
with check (patient_id = auth.uid());
create policy medications_family on public.medications for all to authenticated
using (public.is_linked_family(patient_id))
with check (public.is_linked_family(patient_id));

-- doses: family can read all, but only create, change or remove doses nobody has
-- acted on. They can never record a dose as taken, skipped or missed, and they
-- cannot rewrite the past. Creating allows one day back, for today's schedule.
create policy doses_patient on public.doses for all to authenticated
using (patient_id = auth.uid())
with check (patient_id = auth.uid());
create policy doses_family_select on public.doses for select to authenticated
using (public.is_linked_family(patient_id));
create policy doses_family_insert on public.doses for insert to authenticated
with check (
  public.is_linked_family(patient_id)
  and status = 'scheduled' and acted_at is null and check_in_id is null
  and due_at > now() - interval '1 day'
);
create policy doses_family_update on public.doses for update to authenticated
using (
  public.is_linked_family(patient_id)
  and status = 'scheduled' and acted_at is null and check_in_id is null
  and due_at > now()
)
with check (
  public.is_linked_family(patient_id)
  and status = 'scheduled' and acted_at is null and check_in_id is null
  and due_at > now()
);
create policy doses_family_delete on public.doses for delete to authenticated
using (
  public.is_linked_family(patient_id)
  and status = 'scheduled' and acted_at is null and check_in_id is null
  and due_at > now()
);

-- check_ins: written by the patient only.
create policy check_ins_patient on public.check_ins for all to authenticated
using (patient_id = auth.uid())
with check (patient_id = auth.uid());
create policy check_ins_family_select on public.check_ins for select to authenticated
using (public.is_linked_family(patient_id));

-- alerts: family read and acknowledge (see alerts_guard_update).
create policy alerts_patient on public.alerts for all to authenticated
using (patient_id = auth.uid())
with check (patient_id = auth.uid());
create policy alerts_family_select on public.alerts for select to authenticated
using (public.is_linked_family(patient_id));
create policy alerts_family_acknowledge on public.alerts for update to authenticated
using (public.is_linked_family(patient_id))
with check (public.is_linked_family(patient_id));

-- settings: the patient writes, family reads.
create policy settings_patient on public.settings for all to authenticated
using (patient_id = auth.uid())
with check (patient_id = auth.uid());
create policy settings_family_select on public.settings for select to authenticated
using (public.is_linked_family(patient_id));
