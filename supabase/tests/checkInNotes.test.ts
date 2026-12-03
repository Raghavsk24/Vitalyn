// @vitest-environment node
import { readFileSync } from 'node:fs';
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CHECK_IN_NOTE_MAX } from '../../src/data/types.ts';

/** Just enough of Supabase for the migrations. */
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create publication supabase_realtime;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

/** In order, without the ones that need `pg_cron`. */
const MIGRATIONS = [
  '0001_init.sql',
  '0002_server_alerts.sql',
  '0004_server_calls.sql',
  '0005_family_grace_period.sql',
  '0006_server_doses.sql',
  '0008_checkin_notes.sql',
];

const PATIENT = '00000000-0000-0000-0000-000000000001';
const FAMILY = '00000000-0000-0000-0000-000000000002';
const STRANGER = '00000000-0000-0000-0000-000000000004';

const FIXTURES = `
  insert into auth.users (id) values ('${PATIENT}'), ('${FAMILY}'), ('${STRANGER}');
  insert into public.profiles (id, role, name) values
    ('${PATIENT}', 'patient', 'Pat'),
    ('${FAMILY}', 'family', 'Fam'),
    ('${STRANGER}', 'family', 'Stranger');
  insert into public.care_links (patient_id, family_id) values ('${PATIENT}', '${FAMILY}');
  insert into public.check_ins (patient_id, id, skipped, note)
    values ('${PATIENT}', 'seen', true, 'The lid is stiff.');
`;

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of MIGRATIONS) {
    await db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
  }
  await db.exec(FIXTURES);
});

afterAll(async () => {
  await db.close();
});

/** Runs `work` as a signed-in user (or `null` for anonymous), then rolls back. */
async function as<T>(userId: string | null, work: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? '']);
    await tx.exec(`set local role ${userId ? 'authenticated' : 'anon'}`);
    const result = await work(tx);
    await tx.rollback();
    return result;
  }) as Promise<T>;
}

const insert = (userId: string, note: string | null) =>
  as(userId, (tx) =>
    tx.query(
      `insert into public.check_ins (patient_id, id, skipped, note)
       values ($1, 'new', true, $2)`,
      [PATIENT, note],
    ),
  );

const notesSeenBy = (userId: string) =>
  as(
    userId,
    async (tx) => (await tx.query<{ note: string }>('select note from public.check_ins')).rows,
  );

describe('check-in notes', () => {
  it('can be written by the patient without answers or a dose, and raise no alert', async () => {
    const result = await as(PATIENT, async (tx) => {
      await tx.query(
        `insert into public.check_ins (patient_id, id, skipped, note)
         values ('${PATIENT}', 'new', true, 'Slept badly.')`,
      );
      const checkIn = await tx.query(
        `select dose_ids, answers, red_flag, note from public.check_ins where id = 'new'`,
      );
      const alerts = await tx.query('select 1 from public.alerts');
      return { checkIn: checkIn.rows[0], alerts: alerts.rows.length };
    });
    expect(result).toEqual({
      checkIn: { dose_ids: [], answers: null, red_flag: false, note: 'Slept badly.' },
      alerts: 0,
    });
  });

  it('are optional', async () => {
    await expect(insert(PATIENT, null)).resolves.toMatchObject({ affectedRows: 1 });
  });

  it('are limited in length and never blank', async () => {
    await expect(insert(PATIENT, 'é'.repeat(CHECK_IN_NOTE_MAX))).resolves.toMatchObject({
      affectedRows: 1,
    });
    for (const note of ['a'.repeat(CHECK_IN_NOTE_MAX + 1), '', ' \n\t ']) {
      await expect(insert(PATIENT, note)).rejects.toThrow(/check constraint/);
    }
  });

  it('can be read by linked family and by nobody else', async () => {
    expect(await notesSeenBy(PATIENT)).toEqual([{ note: 'The lid is stiff.' }]);
    expect(await notesSeenBy(FAMILY)).toEqual([{ note: 'The lid is stiff.' }]);
    expect(await notesSeenBy(STRANGER)).toEqual([]);
    await expect(as(null, (tx) => tx.query('select note from public.check_ins'))).rejects.toThrow(
      /permission denied/,
    );
  });

  it.each([FAMILY, STRANGER])('cannot be written or changed by %s', async (user) => {
    await expect(insert(user, 'Forged.')).rejects.toThrow(/row-level security/);
    const updated = await as(user, (tx) =>
      tx.query(`update public.check_ins set note = 'Changed'`),
    );
    expect(updated.affectedRows).toBe(0);
  });
});
