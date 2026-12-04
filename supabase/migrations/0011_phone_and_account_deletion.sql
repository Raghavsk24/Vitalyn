-- Two things a signed-in account may do to itself:
--   * a family member saves or removes their phone number, which records or
--     withdraws their consent to alert calls on it;
--   * anyone deletes their own account.

-- An empty string removes the number. The patients the family member is linked
-- to can see it, through the existing profile policy.
create function public.set_my_phone(p_phone text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  v_phone text := nullif(regexp_replace(coalesce(p_phone, ''), '[[:space:]().-]', '', 'g'), '');
begin
  if not exists (select 1 from public.profiles p where p.id = me and p.role = 'family') then
    raise exception 'only a family member can add a phone number'
      using errcode = 'insufficient_privilege';
  end if;
  if v_phone !~ '^\+[1-9][0-9]{7,14}$' then
    raise exception 'not a phone number in international form'
      using errcode = 'check_violation';
  end if;
  update public.profiles p set phone = v_phone where p.id = me;
  update public.call_consents c set withdrawn_at = now()
  where c.family_id = me and c.withdrawn_at is null and c.phone is distinct from v_phone;
  if v_phone is not null then
    insert into public.call_consents (patient_id, family_id, phone)
    select l.patient_id, me, v_phone from public.care_links l where l.family_id = me
    on conflict (patient_id, family_id, phone)
      do update set withdrawn_at = null, consented_at = now();
  end if;
end;
$$;

-- Deleting the sign-in user removes the profile and, through it, everything that
-- refers to it: a patient's records and links, or a family member's links. It
-- takes no argument, so nobody can name another account.
create function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users u where u.id = auth.uid();
$$;

revoke all on function public.set_my_phone(text) from public, anon;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.set_my_phone(text), public.delete_my_account() to authenticated;
