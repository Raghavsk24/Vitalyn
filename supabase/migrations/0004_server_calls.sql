-- Call records that only the server can write, call limits enforced in one
-- transaction, and recorded consent before any number is dialled.

-- ---------------------------------------------------------------------------
-- Alerts: signed-in users read and acknowledge. The server creates them and
-- writes their call records.
-- ---------------------------------------------------------------------------

revoke insert, update, delete on public.alerts from authenticated;
grant update (acknowledged_at) on public.alerts to authenticated;

drop policy alerts_patient on public.alerts;
create policy alerts_patient_select on public.alerts for select to authenticated
using (patient_id = auth.uid());
create policy alerts_patient_acknowledge on public.alerts for update to authenticated
using (patient_id = auth.uid())
with check (patient_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Consent to automated calls. A family member records and withdraws their own.
-- `verified_at` (they control the number) is set server side only.
-- ---------------------------------------------------------------------------

create table public.call_consents (
  patient_id uuid not null references public.profiles (id) on delete cascade,
  family_id uuid not null references public.profiles (id) on delete cascade,
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  consented_at timestamptz not null default now(),
  verified_at timestamptz,
  withdrawn_at timestamptz,
  primary key (patient_id, family_id, phone)
);

alter table public.call_consents enable row level security;
revoke all on public.call_consents from public, anon, authenticated;
grant select on public.call_consents to authenticated;
grant insert (patient_id, family_id, phone) on public.call_consents to authenticated;
grant update (withdrawn_at) on public.call_consents to authenticated;

create policy call_consents_select on public.call_consents for select to authenticated
using (family_id = auth.uid() or patient_id = auth.uid());
create policy call_consents_insert on public.call_consents for insert to authenticated
with check (family_id = auth.uid() and public.is_linked_family(patient_id));
create policy call_consents_update on public.call_consents for update to authenticated
using (family_id = auth.uid())
with check (family_id = auth.uid());

-- The number that may be dialled for a patient: that of the longest-linked
-- family member whose current number has verified consent that was not withdrawn.
create function public.call_recipient(p_patient uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select consent.phone
  from public.care_links link
  join public.profiles profile on profile.id = link.family_id and profile.role = 'family'
  join public.call_consents consent
    on consent.patient_id = link.patient_id
    and consent.family_id = link.family_id
    and consent.phone = regexp_replace(profile.phone, '[^0-9+]', '', 'g')
  where link.patient_id = p_patient
    and consent.verified_at is not null
    and consent.withdrawn_at is null
  order by link.created_at, link.family_id
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Claiming the one call of an alert
-- ---------------------------------------------------------------------------

-- Decides and records in one transaction. Requests for the same patient wait for
-- each other, so two alerts cannot both pass the limits.
--   * the dose or check-in behind the alert must still support it;
--   * calls are spaced by the patient's cooldown, at least 5 minutes; a red flag
--     waits only for earlier red-flag calls;
--   * within 24 hours at most 6 missed-dose calls and 10 calls in all, whatever
--     the settings say, which leaves room for red flags.
create function public.claim_alert_call(p_patient uuid, p_alert_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  alert public.alerts;
  cooldown integer;
  grace integer;
  supported boolean;
  recent integer;
  phone text;
  at_text text;
  held text;
  moment timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_patient::text, 0));
  -- Read after the lock, so it is not older than a call made while waiting.
  moment := clock_timestamp();
  at_text := to_char(moment at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');

  select * into alert from public.alerts a
  where a.patient_id = p_patient and a.id = p_alert_id
  for update;
  if not found then return jsonb_build_object('outcome', 'not_found'); end if;
  if alert.acknowledged_at is not null then
    return jsonb_build_object('outcome', 'acknowledged');
  end if;
  if alert.call is not null then return jsonb_build_object('outcome', 'already_claimed'); end if;

  select s.grace_minutes, s.call_cooldown_minutes into grace, cooldown
  from public.settings s where s.patient_id = p_patient;
  grace := coalesce(grace, 60);
  cooldown := greatest(coalesce(cooldown, 30), 5);

  if alert.type = 'missed_dose' then
    supported := exists (
      select 1 from public.doses d
      where d.patient_id = p_patient and d.id = alert.source_id and d.status = 'missed'
        and d.due_at + make_interval(mins => grace) < moment
    );
  else
    supported := exists (
      select 1 from public.check_ins c
      where c.patient_id = p_patient and c.id = alert.source_id and c.red_flag
    );
  end if;
  if not supported then return jsonb_build_object('outcome', 'unsupported'); end if;

  if exists (
    select 1 from public.alerts a
    where a.patient_id = p_patient
      and a.call ->> 'status' in ('queued', 'failed')
      and (alert.type <> 'red_flag' or a.type = 'red_flag')
      and (a.call ->> 'at')::timestamptz > moment - make_interval(mins => cooldown)
  ) then
    held := format('No call: another call was requested in the last %s minutes.', cooldown);
  else
    select count(*) into recent from public.alerts a
    where a.patient_id = p_patient
      and a.call ->> 'status' in ('queued', 'failed')
      and (a.call ->> 'at')::timestamptz > moment - interval '24 hours';
    if recent >= (case when alert.type = 'red_flag' then 10 else 6 end) then
      held := 'No call: the daily call limit was reached.';
    end if;
  end if;

  if held is not null then
    update public.alerts a
    set call = jsonb_build_object('status', 'cooldown', 'at', at_text, 'detail', held)
    where a.patient_id = p_patient and a.id = p_alert_id;
    return jsonb_build_object('outcome', 'cooldown');
  end if;

  phone := public.call_recipient(p_patient);
  -- Nobody to dial: recorded so it can be seen, without using up a call limit.
  if phone is null then
    update public.alerts a
    set call = jsonb_build_object(
      'status', 'cooldown', 'at', at_text,
      'detail', 'No call: no family member has a verified, consenting phone number.')
    where a.patient_id = p_patient and a.id = p_alert_id;
    return jsonb_build_object('outcome', 'no_recipient');
  end if;

  update public.alerts a
  set call = jsonb_build_object(
    'status', 'queued', 'at', at_text, 'detail', 'Call requested; no result recorded yet.')
  where a.patient_id = p_patient and a.id = p_alert_id;
  return jsonb_build_object('outcome', 'claimed', 'at', at_text, 'phone', phone);
end;
$$;

revoke all on function public.call_recipient(uuid) from public, anon, authenticated;
revoke all on function public.claim_alert_call(uuid, text) from public, anon, authenticated;
grant execute on function public.call_recipient(uuid) to service_role;
grant execute on function public.claim_alert_call(uuid, text) to service_role;
