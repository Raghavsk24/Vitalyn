// @vitest-environment node
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create publication supabase_realtime;
  grant usage on schema auth, public to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

const PATIENT = '00000000-0000-0000-0000-000000000001';

const FIXTURES = `
  insert into auth.users (id) values ('${PATIENT}');
  insert into public.profiles (id, role, name) values ('${PATIENT}', 'patient', 'Pat');
  insert into public.settings (patient_id, grace_minutes) values ('${PATIENT}', 30);
  insert into public.doses
    (patient_id, id, medication_id, medication_name, date, slot, due_at, status) values
    ('${PATIENT}', 'lapsed', 'a', 'Sample', (now() at time zone 'UTC')::date, 'morning',
      now() - interval '31 minutes', 'scheduled'),
    ('${PATIENT}', 'in-grace', 'b', 'Sample', (now() at time zone 'UTC')::date, 'morning',
      now() - interval '29 minutes', 'scheduled'),
    ('${PATIENT}', 'taken', 'c', 'Sample', (now() at time zone 'UTC')::date, 'morning',
      now() - interval '2 hours', 'taken');
`;

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of ['0001_init.sql', '0002_server_alerts.sql']) {
    await db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
  }
  await db.exec(FIXTURES);
});

afterAll(async () => {
  await db.close();
});

const alerts = async () =>
  (await db.query('select id, message from public.alerts order by id')).rows;

describe('server alerts', () => {
  it('marks only lapsed doses missed and raises one alert however often it runs', async () => {
    await db.exec('select public.raise_missed_dose_alerts()');
    await db.exec('select public.raise_missed_dose_alerts()');

    expect(await alerts()).toEqual([
      { id: 'alert:missed_dose:lapsed', message: 'Sample (morning) was not marked taken.' },
    ]);
    const doses = await db.query('select id, status from public.doses order by id');
    expect(doses.rows).toEqual([
      { id: 'in-grace', status: 'scheduled' },
      { id: 'lapsed', status: 'missed' },
      { id: 'taken', status: 'taken' },
    ]);
  });

  it('raises one alert for a red-flag check-in, including later updates', async () => {
    await db.exec(`
      insert into public.check_ins (patient_id, id, skipped, red_flag, answers)
      values ('${PATIENT}', 'c1', false, true, '{"fallDizzyOrChestPain": true}');
      update public.check_ins set dose_ids = '{lapsed}' where id = 'c1';
    `);

    expect(await alerts()).toContainEqual({
      id: 'alert:red_flag:c1',
      message: 'A check-in reported a fall, dizziness or chest pain.',
    });
    expect(await alerts()).toHaveLength(2);
  });

  it('cannot be run by a signed-in user', async () => {
    await expect(
      db.transaction(async (tx) => {
        await tx.exec('set local role authenticated');
        await tx.exec('select public.raise_missed_dose_alerts()');
      }),
    ).rejects.toThrow(/permission denied/);
  });
});
