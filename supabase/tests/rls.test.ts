// @vitest-environment node
import { readFileSync } from 'node:fs';
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * Just enough of Supabase for the migrations: the `auth` schema, `auth.uid()`,
 * the API roles, and Supabase's permissive default grants (so the tests prove
 * the migration's own revokes and policies do the protecting).
 */
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

const PATIENT = '00000000-0000-0000-0000-000000000001';
const FAMILY = '00000000-0000-0000-0000-000000000002';
const OTHER_PATIENT = '00000000-0000-0000-0000-000000000003';
const STRANGER = '00000000-0000-0000-0000-000000000004';

const FIXTURES = `
  insert into auth.users (id) values
    ('${PATIENT}'), ('${FAMILY}'), ('${OTHER_PATIENT}'), ('${STRANGER}');
  insert into public.profiles (id, role, name) values
    ('${PATIENT}', 'patient', 'Pat'),
    ('${FAMILY}', 'family', 'Fam'),
    ('${OTHER_PATIENT}', 'patient', 'Other'),
    ('${STRANGER}', 'family', 'Stranger');
  insert into public.care_links (patient_id, family_id) values ('${PATIENT}', '${FAMILY}');
  insert into public.medications (patient_id, id, name, days, slots) values
    ('${PATIENT}', 'med-1', 'Sample', '{0,1}', '{morning}'),
    ('${OTHER_PATIENT}', 'med-1', 'Other sample', '{0}', '{evening}');
  insert into public.doses
    (patient_id, id, medication_id, medication_name, date, slot, due_at, status, acted_at) values
    ('${PATIENT}', 'future', 'med-1', 'Sample', current_date + 2, 'morning',
      now() + interval '2 days', 'scheduled', null),
    ('${PATIENT}', 'overdue', 'med-1', 'Sample', current_date - 2, 'morning',
      now() - interval '2 days', 'scheduled', null),
    ('${PATIENT}', 'taken', 'med-1', 'Sample', current_date + 3, 'morning',
      now() + interval '3 days', 'taken', now()),
    ('${OTHER_PATIENT}', 'other', 'med-1', 'Other sample', current_date + 2, 'evening',
      now() + interval '2 days', 'scheduled', null);
  insert into public.check_ins (patient_id, id, skipped, red_flag) values
    ('${PATIENT}', 'checkin-1', true, false),
    ('${OTHER_PATIENT}', 'checkin-2', true, false);
  insert into public.alerts (patient_id, id, type, source_id, message) values
    ('${PATIENT}', 'alert-1', 'missed_dose', 'overdue', 'A dose was missed.'),
    ('${OTHER_PATIENT}', 'alert-2', 'missed_dose', 'other', 'A dose was missed.');
  insert into public.settings (patient_id) values ('${PATIENT}'), ('${OTHER_PATIENT}');
`;

const TABLES = [
  'profiles',
  'care_links',
  'medications',
  'doses',
  'check_ins',
  'alerts',
  'settings',
] as const;

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  await db.exec(
    readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8'),
  );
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

/** Number of rows a statement changed when run as `userId`. */
const changed = (userId: string, sql: string) =>
  as(userId, async (tx) => (await tx.query(sql)).affectedRows);

const run = (userId: string | null, sql: string) => as(userId, (tx) => tx.query(sql));

const visible = (userId: string, table: string) =>
  as(userId, async (tx) => (await tx.query(`select * from public.${table}`)).rows);

const RLS_ERROR = /row-level security/;
const DENIED = /permission denied/;

const insertDose = (patient: string, values: Partial<Record<string, string>> = {}) => {
  const row = {
    date: 'current_date + 5',
    due_at: `now() + interval '5 days'`,
    status: `'scheduled'`,
    acted_at: 'null',
    check_in_id: 'null',
    ...values,
  };
  return `insert into public.doses
    (patient_id, id, medication_id, medication_name, date, slot, due_at, status, acted_at, check_in_id)
    values ('${patient}', 'new', 'med-new', 'Sample', ${row.date}, 'evening',
      ${row.due_at}, ${row.status}, ${row.acted_at}, ${row.check_in_id})`;
};

describe('schema', () => {
  it('has row-level security on every table', async () => {
    const { rows } = await db.query<{ relname: string }>(
      `select relname from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity`,
    );
    expect(rows.map((row) => row.relname).sort()).toEqual([...TABLES].sort());
  });

  it('allows only one alert per source', async () => {
    await expect(
      run(
        PATIENT,
        `insert into public.alerts (patient_id, id, type, source_id, message)
         values ('${PATIENT}', 'alert-again', 'missed_dose', 'overdue', 'Again')`,
      ),
    ).rejects.toThrow(/duplicate key/);
  });

  it('keeps the dose date consistent with the due time', async () => {
    await expect(run(PATIENT, insertDose(PATIENT, { date: 'current_date - 30' }))).rejects.toThrow(
      /check constraint/,
    );
  });

  it('rejects out-of-range values', async () => {
    await expect(
      run(PATIENT, `update public.medications set days = '{7}'`),
    ).rejects.toThrow(/check constraint/);
    await expect(run(PATIENT, `update public.alerts set call = '{}'`)).rejects.toThrow(
      /check constraint/,
    );
  });
});

describe('anonymous visitors', () => {
  it.each(TABLES)('cannot read %s', async (table) => {
    await expect(run(null, `select * from public.${table}`)).rejects.toThrow(DENIED);
  });
});

describe('a patient', () => {
  it.each([
    ['medications', 1],
    ['doses', 3],
    ['check_ins', 1],
    ['alerts', 1],
    ['settings', 1],
    ['care_links', 1],
    ['profiles', 2],
  ])('sees only their own %s', async (table, count) => {
    expect(await visible(PATIENT, table)).toHaveLength(count);
  });

  it('marks doses taken and records check-ins', async () => {
    expect(
      await changed(
        PATIENT,
        `update public.doses set status = 'taken', acted_at = now() where id = 'overdue'`,
      ),
    ).toBe(1);
    expect(
      await changed(
        PATIENT,
        `insert into public.check_ins (patient_id, id, skipped, answers, red_flag)
         values ('${PATIENT}', 'new', false, '{"feeling": 2}', true)`,
      ),
    ).toBe(1);
  });

  it('manages their own settings and can revoke a family link', async () => {
    expect(await changed(PATIENT, `update public.settings set grace_minutes = 15`)).toBe(1);
    expect(await changed(PATIENT, `delete from public.care_links`)).toBe(1);
  });

  it('cannot write rows for another patient', async () => {
    await expect(run(PATIENT, insertDose(OTHER_PATIENT))).rejects.toThrow(RLS_ERROR);
    await expect(
      run(PATIENT, `update public.medications set patient_id = '${OTHER_PATIENT}'`),
    ).rejects.toThrow(RLS_ERROR);
    expect(
      await changed(PATIENT, `delete from public.alerts where patient_id = '${OTHER_PATIENT}'`),
    ).toBe(0);
  });
});

describe('a linked family member', () => {
  it.each([
    ['medications', 1],
    ['doses', 3],
    ['check_ins', 1],
    ['alerts', 1],
    ['settings', 1],
    ['care_links', 1],
    ['profiles', 2],
  ])("sees only their linked patient's %s", async (table, count) => {
    expect(await visible(FAMILY, table)).toHaveLength(count);
  });

  it('adds, edits and removes medications', async () => {
    expect(
      await changed(
        FAMILY,
        `insert into public.medications (patient_id, id, name, days, slots)
         values ('${PATIENT}', 'med-2', 'New', '{1}', '{evening}')`,
      ),
    ).toBe(1);
    expect(await changed(FAMILY, `update public.medications set name = 'Renamed'`)).toBe(1);
    expect(await changed(FAMILY, `delete from public.medications`)).toBe(1);
  });

  it('adds, moves and removes upcoming doses', async () => {
    expect(await changed(FAMILY, insertDose(PATIENT))).toBe(1);
    expect(
      await changed(
        FAMILY,
        `update public.doses set due_at = due_at + interval '1 hour' where id = 'future'`,
      ),
    ).toBe(1);
    expect(await changed(FAMILY, `delete from public.doses`)).toBe(1);
  });

  it.each([
    ['taken', `status = 'taken', acted_at = now()`],
    ['skipped', `status = 'skipped'`],
    ['missed', `status = 'missed'`],
    ['acted on', `acted_at = now()`],
    ['linked to a check-in', `check_in_id = 'checkin-1'`],
    ['moved into the past', `due_at = now() - interval '1 hour'`],
  ])('cannot make a dose %s', async (_label, change) => {
    await expect(
      run(FAMILY, `update public.doses set ${change} where id = 'future'`),
    ).rejects.toThrow(RLS_ERROR);
  });

  it.each(['taken', 'overdue'])('cannot rewrite or delete the %s dose', async (id) => {
    expect(
      await changed(FAMILY, `update public.doses set medication_name = 'x' where id = '${id}'`),
    ).toBe(0);
    expect(await changed(FAMILY, `delete from public.doses where id = '${id}'`)).toBe(0);
  });

  it.each([
    ['already taken', { status: `'taken'`, acted_at: 'now()' }],
    ['tied to a check-in', { check_in_id: `'checkin-1'` }],
    ['long past', { date: 'current_date - 3', due_at: `now() - interval '3 days'` }],
  ])('cannot create a dose that is %s', async (_label, values) => {
    await expect(run(FAMILY, insertDose(PATIENT, values))).rejects.toThrow(RLS_ERROR);
  });

  it('cannot forge, edit or delete check-ins', async () => {
    await expect(
      run(
        FAMILY,
        `insert into public.check_ins (patient_id, id, skipped) values ('${PATIENT}', 'fake', true)`,
      ),
    ).rejects.toThrow(RLS_ERROR);
    expect(await changed(FAMILY, `update public.check_ins set red_flag = true`)).toBe(0);
    expect(await changed(FAMILY, `delete from public.check_ins`)).toBe(0);
  });

  it('acknowledges an alert', async () => {
    expect(await changed(FAMILY, `update public.alerts set acknowledged_at = now()`)).toBe(1);
  });

  it.each([
    ['rewrite the message', `message = 'nothing happened'`],
    ['rewrite while acknowledging', `acknowledged_at = now(), message = 'x'`],
    ['invent a call', `call = '{"status": "queued"}'`],
  ])('cannot %s on an alert', async (_label, change) => {
    await expect(run(FAMILY, `update public.alerts set ${change}`)).rejects.toThrow(
      /only acknowledge/,
    );
  });

  it('cannot undo an acknowledgement', async () => {
    await expect(
      as(FAMILY, async (tx) => {
        await tx.query(`update public.alerts set acknowledged_at = now()`);
        await tx.query(`update public.alerts set acknowledged_at = null`);
      }),
    ).rejects.toThrow(/only acknowledge/);
  });

  it('cannot create or delete alerts', async () => {
    await expect(
      run(
        FAMILY,
        `insert into public.alerts (patient_id, id, type, source_id, message)
         values ('${PATIENT}', 'fake', 'red_flag', 'fake', 'x')`,
      ),
    ).rejects.toThrow(RLS_ERROR);
    expect(await changed(FAMILY, `delete from public.alerts`)).toBe(0);
  });

  it("cannot change the patient's settings, profile or links", async () => {
    expect(await changed(FAMILY, `update public.settings set grace_minutes = 999`)).toBe(0);
    expect(
      await changed(FAMILY, `update public.profiles set name = 'x' where id = '${PATIENT}'`),
    ).toBe(0);
    expect(await changed(FAMILY, `delete from public.care_links`)).toBe(0);
    await expect(run(FAMILY, `update public.profiles set role = 'patient'`)).rejects.toThrow(
      DENIED,
    );
  });
});

describe('anyone else', () => {
  it.each(['medications', 'doses', 'check_ins', 'alerts', 'settings', 'care_links'])(
    'sees no %s',
    async (table) => {
      expect(await visible(STRANGER, table)).toEqual([]);
    },
  );

  it('sees only their own profile', async () => {
    expect(await visible(STRANGER, 'profiles')).toHaveLength(1);
  });

  it.each([
    `update public.medications set name = 'x'`,
    `update public.doses set status = 'taken'`,
    `update public.alerts set acknowledged_at = now()`,
    `delete from public.medications`,
    `delete from public.doses`,
  ])('changes nothing with: %s', async (sql) => {
    expect(await changed(STRANGER, sql)).toBe(0);
  });

  it('cannot insert into a patient they are not linked to', async () => {
    await expect(run(STRANGER, insertDose(PATIENT))).rejects.toThrow(RLS_ERROR);
    await expect(
      run(
        STRANGER,
        `insert into public.medications (patient_id, id, name, days, slots)
         values ('${PATIENT}', 'x', 'x', '{1}', '{morning}')`,
      ),
    ).rejects.toThrow(RLS_ERROR);
  });

  it('cannot link themselves to a patient', async () => {
    await expect(
      run(
        STRANGER,
        `insert into public.care_links (patient_id, family_id) values ('${PATIENT}', '${STRANGER}')`,
      ),
    ).rejects.toThrow(DENIED);
  });
});
