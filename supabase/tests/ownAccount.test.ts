// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

/** Just enough of Supabase for the migrations, with its permissive default grants. */
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create publication supabase_realtime;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

const MIGRATIONS = new URL('../migrations/', import.meta.url);

const PATIENT = '00000000-0000-0000-0000-000000000001';
const FAMILY = '00000000-0000-0000-0000-000000000002';
const OTHER_PATIENT = '00000000-0000-0000-0000-000000000003';

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  // Every migration in order, except those that need `pg_cron`.
  for (const file of readdirSync(MIGRATIONS).sort()) {
    const sql = readFileSync(new URL(file, MIGRATIONS), 'utf8');
    if (!sql.includes('create extension if not exists pg_cron')) await db.exec(sql);
  }
});

afterAll(async () => {
  await db.close();
});

async function signUp(id: string, role: string) {
  await db.query('insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)', [
    id,
    `${id.slice(-4)}@example.test`,
    JSON.stringify({ role, name: role, accepted_limits: true }),
  ]);
}

beforeEach(async () => {
  await db.exec('delete from auth.users');
  await signUp(PATIENT, 'patient');
  await signUp(FAMILY, 'family');
  await signUp(OTHER_PATIENT, 'patient');
  await db.exec(`
    insert into public.care_links (patient_id, family_id) values ('${PATIENT}', '${FAMILY}');
    insert into public.medications (patient_id, id, name, days, slots) values
      ('${PATIENT}', 'med-1', 'Tablet', '{0,1}', '{morning}');
    insert into public.doses (patient_id, id, medication_id, medication_name, date, slot, due_at)
      values ('${PATIENT}', 'dose-1', 'med-1', 'Tablet', current_date, 'morning', now());
    insert into public.check_ins (patient_id, id, skipped) values ('${PATIENT}', 'checkin-1', true);
    insert into public.alerts (patient_id, id, type, source_id, message)
      values ('${PATIENT}', 'alert-1', 'missed_dose', 'dose-1', 'A dose was missed.');
  `);
});

/** Runs a statement as a signed-in user, or `null` for an anonymous visitor. */
async function run(userId: string | null, sql: string) {
  return db.transaction(async (tx: Transaction) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? '']);
    await tx.exec(`set local role ${userId ? 'authenticated' : 'anon'}`);
    return tx.query<Record<string, unknown>>(sql);
  });
}

const admin = async (sql: string) => (await db.query<Record<string, unknown>>(sql)).rows;
const count = async (table: string) => (await admin(`select * from ${table}`)).length;

describe('deleting your own account', () => {
  it('takes a patient account with its records and cuts family off', async () => {
    await run(PATIENT, 'select public.delete_my_account()');
    for (const table of ['medications', 'doses', 'check_ins', 'alerts', 'care_links']) {
      expect(await count(`public.${table}`)).toBe(0);
    }
    expect(await admin('select id from auth.users order by id')).toEqual([
      { id: FAMILY },
      { id: OTHER_PATIENT },
    ]);
  });

  it('takes a family account with its link and phone, and keeps the records', async () => {
    await run(FAMILY, `select public.set_my_phone('+1 (202) 555-0142')`);
    await run(FAMILY, 'select public.delete_my_account()');
    expect(await count('public.care_links')).toBe(0);
    expect(await count('public.call_consents')).toBe(0);
    expect(await count('public.medications')).toBe(1);
    expect(await count('public.check_ins')).toBe(1);
    expect(await count('auth.users')).toBe(2);
  });

  it('cannot name another account', async () => {
    await expect(run(FAMILY, `select public.delete_my_account('${PATIENT}')`)).rejects.toThrow(
      /does not exist/,
    );
    await expect(run(FAMILY, `delete from auth.users where id = '${PATIENT}'`)).rejects.toThrow(
      /permission denied/,
    );
    expect(await count('auth.users')).toBe(3);
  });

  it('is not open to anonymous visitors', async () => {
    await expect(run(null, 'select public.delete_my_account()')).rejects.toThrow(
      /permission denied/,
    );
  });
});

describe('a family phone number', () => {
  const consents = () =>
    admin('select phone, withdrawn_at is null as active from public.call_consents order by phone');

  it('is saved with consent, replaced and removed', async () => {
    await run(FAMILY, `select public.set_my_phone('+1 202 555 0142')`);
    await run(FAMILY, `select public.set_my_phone('+12025550199')`);
    expect(await consents()).toEqual([
      { phone: '+12025550142', active: false },
      { phone: '+12025550199', active: true },
    ]);
    await run(FAMILY, `select public.set_my_phone('')`);
    expect((await consents()).every((row) => !row.active)).toBe(true);
    expect(await admin(`select phone from public.profiles where id = '${FAMILY}'`)).toEqual([
      { phone: null },
    ]);
  });

  it('is seen by the linked patient and not by others', async () => {
    await run(FAMILY, `select public.set_my_phone('+12025550142')`);
    const seen = `select phone from public.profiles where id = '${FAMILY}'`;
    expect((await run(PATIENT, seen)).rows).toEqual([{ phone: '+12025550142' }]);
    expect((await run(OTHER_PATIENT, seen)).rows).toEqual([]);
  });

  it('must be in international form, from a family account', async () => {
    await expect(run(FAMILY, `select public.set_my_phone('555 0142')`)).rejects.toThrow(
      /international form/,
    );
    await expect(run(PATIENT, `select public.set_my_phone('+12025550142')`)).rejects.toThrow(
      /only a family member/,
    );
  });
});
