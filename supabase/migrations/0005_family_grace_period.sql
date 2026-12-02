-- A linked family member may change a patient's grace period, and nothing else
-- in the settings.

-- Every patient has a settings row, so family only ever update one.
create function public.create_patient_settings()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.settings (patient_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger profiles_create_settings
after insert on public.profiles
for each row when (new.role = 'patient') execute function public.create_patient_settings();

insert into public.settings (patient_id)
select id from public.profiles where role = 'patient'
on conflict do nothing;

create function public.has_settings(patient uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.settings s where s.patient_id = patient);
$$;

-- Needed for the website's upsert. It cannot create a row: one must exist.
create policy settings_family_upsert on public.settings for insert to authenticated
with check (public.is_linked_family(patient_id) and public.has_settings(patient_id));
create policy settings_family_update on public.settings for update to authenticated
using (public.is_linked_family(patient_id))
with check (public.is_linked_family(patient_id));

-- Row-level security cannot limit which columns change, so a trigger does.
create function public.guard_settings_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null or auth.uid() = old.patient_id then
    return new;
  end if;
  if (to_jsonb(new) - 'grace_minutes') is distinct from (to_jsonb(old) - 'grace_minutes')
    or new.grace_minutes > 1440
  then
    raise exception 'family members may only change the grace period, up to 1440 minutes'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

create trigger settings_guard_update
before update on public.settings
for each row execute function public.guard_settings_update();

revoke all on function public.create_patient_settings() from public, anon, authenticated;
revoke all on function public.has_settings(uuid) from public, anon;
grant execute on function public.has_settings(uuid) to authenticated;
