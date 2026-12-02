-- Alerts raised by the database, so they do not depend on an open browser, and
-- live change notifications for the website. Mirrors the rules and messages of
-- the website's alert evaluation.

create function public.raise_missed_dose_alerts()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.doses dose
  set status = 'missed'
  where dose.status = 'scheduled'
    and dose.due_at + make_interval(mins => coalesce(
      (select s.grace_minutes from public.settings s where s.patient_id = dose.patient_id),
      60
    )) < now();

  -- One alert per source: the unique keys make repeated or overlapping runs safe.
  insert into public.alerts (patient_id, id, type, source_id, message)
  select dose.patient_id, 'alert:missed_dose:' || dose.id, 'missed_dose', dose.id,
    dose.medication_name || ' (' || dose.slot || ') was not marked taken.'
  from public.doses dose
  where dose.status = 'missed'
  on conflict do nothing;
end;
$$;

create function public.raise_red_flag_alert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.alerts (patient_id, id, type, source_id, message)
  values (
    new.patient_id, 'alert:red_flag:' || new.id, 'red_flag', new.id,
    case when new.answers ->> 'fallDizzyOrChestPain' = 'true'
      then 'A check-in reported a fall, dizziness or chest pain.'
      else 'A check-in had a worrying answer.'
    end
  )
  on conflict do nothing;
  return new;
end;
$$;

create trigger check_ins_red_flag_alert
after insert or update on public.check_ins
for each row when (new.red_flag) execute function public.raise_red_flag_alert();

-- Only the scheduler and the trigger run these.
revoke all on function public.raise_missed_dose_alerts() from public, anon, authenticated;
revoke all on function public.raise_red_flag_alert() from public, anon, authenticated;

-- Row-level security also applies to the changes Realtime sends.
alter publication supabase_realtime add table
  public.profiles, public.care_links, public.medications, public.doses,
  public.check_ins, public.alerts, public.settings;
