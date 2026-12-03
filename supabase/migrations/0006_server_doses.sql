-- Upcoming doses created by the database, on the patient's own clock, and a
-- record of corrections to a dose.

-- IANA name such as `America/Chicago`. Until it is known, no doses are created
-- for the patient by the server.
alter table public.settings add column time_zone text;

alter table public.doses add column correction jsonb
  check (correction is null or jsonb_typeof(correction) = 'object');

-- The signed-in patient reports the time zone of their device.
create function public.set_time_zone(p_zone text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_zone) then
    raise exception 'unknown time zone';
  end if;
  update public.settings set time_zone = p_zone
  where patient_id = auth.uid() and time_zone is distinct from p_zone;
end;
$$;

-- A browser in another time zone, such as a family member's, would compute a
-- different instant for the same slot. The patient's clock decides.
create function public.use_patient_clock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  local_due timestamptz;
begin
  select (new.date + case new.slot when 'morning' then s.morning_time else s.evening_time end)
    at time zone s.time_zone
  into local_due
  from public.settings s
  where s.patient_id = new.patient_id and s.time_zone is not null;
  if local_due is not null then new.due_at := local_due; end if;
  return new;
end;
$$;

create trigger doses_use_patient_clock
before insert on public.doses
for each row execute function public.use_patient_clock();

-- Fills the next 7 days, today included, with the doses of every active
-- medication. It only adds, and never a past one. Ids match the website's, so a
-- dose is created once however many jobs and browsers try.
create function public.create_upcoming_doses(p_now timestamptz default now())
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.doses
    (patient_id, id, medication_id, medication_name, date, slot, due_at)
  select m.patient_id,
    'dose:' || m.id || ':' || to_char(day.date, 'YYYY-MM-DD') || ':' || slot.name,
    m.id, m.name, day.date, slot.name, due.at
  from public.medications m
  join public.settings s on s.patient_id = m.patient_id
  join pg_catalog.pg_timezone_names zone on zone.name = s.time_zone
  cross join lateral (
    select (p_now at time zone s.time_zone)::date + offsets.n as date
    from generate_series(0, 6) as offsets(n)
  ) day
  cross join lateral unnest(m.slots) as slot(name)
  cross join lateral (
    select (day.date + case slot.name when 'morning' then s.morning_time else s.evening_time end)
      at time zone s.time_zone as at
  ) due
  where m.active
    and extract(dow from day.date)::smallint = any (m.days)
    and due.at > p_now
  on conflict do nothing;
$$;

revoke all on function public.set_time_zone(text) from public, anon;
grant execute on function public.set_time_zone(text) to authenticated;
revoke all on function public.use_patient_clock() from public, anon, authenticated;
revoke all on function public.create_upcoming_doses(timestamptz) from public, anon, authenticated;
