// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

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

/** In order. `0002` comes with the database store and is applied when present. */
const MIGRATIONS = [
  '0001_init.sql',
  '0002_server_alerts.sql',
  '0004_server_calls.sql',
  '0005_family_grace_period.sql',
  '0006_server_doses.sql',
];

const PATIENT = '00000000-0000-0000-0000-000000000001';
const FAMILY = '00000000-0000-0000-0000-000000000002';
const STRANGER = '00000000-0000-0000-0000-000000000004';
const PHONE = '+12025550142';

const FIXTURES = `
  insert into auth.users (id) values ('${PATIENT}'), ('${FAMILY}'), ('${STRANGER}');
  insert into public.profiles (id, role, name, phone) values
    ('${PATIENT}', 'patient', 'Pat', null),
    ('${FAMILY}', 'family', 'Fam', '+1-202-555-0142'),
    ('${STRANGER}', 'family', 'Stranger', '+1-202-555-0199');
  insert into public.care_links (patient_id, family_id) values ('${PATIENT}', '${FAMILY}');
`;

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of MIGRATIONS) {
    const url = new URL(`../migrations/${file}`, import.meta.url);
    if (existsSync(url)) await db.exec(readFileSync(url, 'utf8'));
  }
  await db.exec(FIXTURES);
});

afterAll(async () => {
  await db.close();
});

beforeEach(async () => {
  await db.exec(`
    delete from public.alerts; delete from public.doses; delete from public.check_ins;
    delete from public.medications; delete from public.call_consents;
    update public.settings set grace_minutes = 60, call_cooldown_minutes = 30, time_zone = null;
  `);
});

/** Runs `work` as a signed-in user, then rolls back. */
async function as<T>(userId: string, work: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId]);
    await tx.exec('set local role authenticated');
    const result = await work(tx);
    await tx.rollback();
    return result;
  }) as Promise<T>;
}

const run = (userId: string, sql: string) => as(userId, (tx) => tx.query(sql));
const changed = async (userId: string, sql: string) => (await run(userId, sql)).affectedRows;
const rows = async <T = Record<string, unknown>>(sql: string) => (await db.query<T>(sql)).rows;

const consent = (verified = true) =>
  db.exec(`insert into public.call_consents (patient_id, family_id, phone, verified_at)
    values ('${PATIENT}', '${FAMILY}', '${PHONE}', ${verified ? 'now()' : 'null'})`);

/** A lapsed, missed dose and its alert. */
async function missed(id: string, status = 'missed') {
  await db.exec(`
    insert into public.doses (patient_id, id, medication_id, medication_name, date, slot, due_at, status)
    values ('${PATIENT}', '${id}', '${id}', 'Sample', (now() at time zone 'UTC')::date, 'morning',
      now() - interval '3 hours', '${status}');
    insert into public.alerts (patient_id, id, type, source_id, message)
    values ('${PATIENT}', 'a-${id}', 'missed_dose', '${id}', 'Missed');
  `);
}

async function redFlag(id: string) {
  await db.exec(`
    insert into public.check_ins (patient_id, id, skipped, red_flag)
    values ('${PATIENT}', '${id}', false, true);
    insert into public.alerts (patient_id, id, type, source_id, message)
    values ('${PATIENT}', 'a-${id}', 'red_flag', '${id}', 'Red flag')
    on conflict do nothing;
  `);
  const [alert] = await rows<{ id: string }>(
    `select id from public.alerts where source_id = '${id}'`,
  );
  return alert!.id;
}

async function claim(alertId: string): Promise<string> {
  const [row] = await rows<{ result: { outcome: string } }>(
    `select public.claim_alert_call('${PATIENT}', '${alertId}') as result`,
  );
  return row!.result.outcome;
}

/** Marks earlier calls as made `minutes` ago. */
const age = (minutes: number) =>
  db.exec(`update public.alerts set call = jsonb_set(call, '{at}',
    to_jsonb(to_char((now() - interval '${minutes} minutes') at time zone 'UTC',
      'YYYY-MM-DD"T"HH24:MI:SS"Z"'))) where call is not null`);

describe('call records', () => {
  it.each([PATIENT, FAMILY])('cannot be created, changed or deleted by %s', async (user) => {
    await missed('d1');
    await expect(run(user, `update public.alerts set call = null`)).rejects.toThrow(
      /permission denied/,
    );
    await expect(run(user, `delete from public.alerts`)).rejects.toThrow(/permission denied/);
    await expect(
      run(
        user,
        `insert into public.alerts (patient_id, id, type, source_id, message)
         values ('${PATIENT}', 'forged', 'red_flag', 'x', 'Forged')`,
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it.each([PATIENT, FAMILY])('can still be acknowledged by %s', async (user) => {
    await missed('d1');
    expect(await changed(user, `update public.alerts set acknowledged_at = now()`)).toBe(1);
  });

  it.each([PATIENT, FAMILY, STRANGER])('cannot be claimed by %s', async (user) => {
    await expect(
      run(user, `select public.claim_alert_call('${PATIENT}', 'a')`),
    ).rejects.toThrow(/permission denied/);
  });
});

describe('claim_alert_call', () => {
  beforeEach(() => consent());

  it('claims once and spaces calls for different alerts, even with no cooldown set', async () => {
    await db.exec('update public.settings set call_cooldown_minutes = 0');
    await missed('d1');
    await missed('d2');
    const outcomes = await Promise.all([claim('a-d1'), claim('a-d2')]);
    expect(outcomes.sort()).toEqual(['claimed', 'cooldown']);
    expect(await claim('a-d1')).toBe('already_claimed');
  });

  it('lets a red flag through after a missed-dose call, but not after a red-flag call', async () => {
    await missed('d1');
    expect(await claim('a-d1')).toBe('claimed');
    expect(await claim(await redFlag('c1'))).toBe('claimed');
    expect(await claim(await redFlag('c2'))).toBe('cooldown');
  });

  it('caps missed-dose calls per day and still lets red flags through up to 10', async () => {
    for (let n = 1; n <= 7; n += 1) {
      await age(60);
      await missed(`d${n}`);
      expect(await claim(`a-d${n}`)).toBe(n <= 6 ? 'claimed' : 'cooldown');
    }
    for (let n = 1; n <= 5; n += 1) {
      await age(60);
      expect(await claim(await redFlag(`c${n}`))).toBe(n <= 4 ? 'claimed' : 'cooldown');
    }
  });

  it('refuses an alert its dose or check-in does not support, and writes nothing', async () => {
    await missed('d1', 'taken');
    await db.exec(`insert into public.alerts (patient_id, id, type, source_id, message)
      values ('${PATIENT}', 'a-none', 'red_flag', 'nothing', 'Red flag')`);
    expect(await claim('a-d1')).toBe('unsupported');
    expect(await claim('a-none')).toBe('unsupported');
    expect(await rows('select 1 from public.alerts where call is not null')).toHaveLength(0);
  });

  it('does not call about an acknowledged or unknown alert', async () => {
    await missed('d1');
    await db.exec('update public.alerts set acknowledged_at = now()');
    expect(await claim('a-d1')).toBe('acknowledged');
    expect(await claim('nothing')).toBe('not_found');
  });
});

describe('consent', () => {
  it.each([
    ['no consent', null],
    ['unverified consent', `verified_at = null`],
    ['withdrawn consent', `withdrawn_at = now()`],
    ['consent for another number', `phone = '+12025550100'`],
  ])('dials nobody with %s', async (_name, change) => {
    if (change) {
      await consent();
      await db.exec(`update public.call_consents set ${change}`);
    }
    await missed('d1');
    expect(await claim('a-d1')).toBe('no_recipient');
  });

  it('is recorded and withdrawn by the family member, who cannot verify it', async () => {
    const insert = `insert into public.call_consents (patient_id, family_id, phone)
      values ('${PATIENT}', '${FAMILY}', '${PHONE}')`;
    expect(await changed(FAMILY, insert)).toBe(1);
    await consent(false);
    expect(await changed(FAMILY, 'update public.call_consents set withdrawn_at = now()')).toBe(1);
    await expect(
      run(FAMILY, 'update public.call_consents set verified_at = now()'),
    ).rejects.toThrow(/permission denied/);
    await expect(run(STRANGER, insert.replace(FAMILY, STRANGER))).rejects.toThrow(
      /row-level security/,
    );
    expect(await changed(PATIENT, 'update public.call_consents set withdrawn_at = now()')).toBe(0);
  });
});

describe('grace period', () => {
  /** The website saves settings as an upsert of every column. */
  const save = (grace: number, cooldown = 30) =>
    `insert into public.settings
       (patient_id, grace_minutes, call_cooldown_minutes, morning_time, evening_time)
     values ('${PATIENT}', ${grace}, ${cooldown}, '08:00', '20:00')
     on conflict (patient_id) do update set grace_minutes = excluded.grace_minutes,
       call_cooldown_minutes = excluded.call_cooldown_minutes,
       morning_time = excluded.morning_time, evening_time = excluded.evening_time`;

  it.each([PATIENT, FAMILY])('can be changed by %s', async (user) => {
    const after = await as(user, async (tx) => {
      await tx.query(save(2));
      return (await tx.query('select grace_minutes from public.settings')).rows;
    });
    expect(after).toEqual([{ grace_minutes: 2 }]);
  });

  it('is the only setting family can change', async () => {
    await expect(run(FAMILY, save(60, 0))).rejects.toThrow(/only change the grace period/);
    await expect(run(FAMILY, save(100000))).rejects.toThrow(/only change the grace period/);
  });

  it('cannot be changed by anyone else', async () => {
    await expect(run(STRANGER, save(2))).rejects.toThrow(/row-level security/);
    expect(await changed(STRANGER, 'update public.settings set grace_minutes = 2')).toBe(0);
  });
});

describe('server doses', () => {
  const NOW = '2026-03-02T12:00:00Z'; // A Monday, 06:00 in Chicago.

  beforeEach(() =>
    db.exec(`
      update public.settings set time_zone = 'America/Chicago';
      insert into public.medications (patient_id, id, name, days, slots)
      values ('${PATIENT}', 'm1', 'Sample', '{0,1,2,3,4,5,6}', '{morning,evening}');
    `),
  );

  const create = (now: string) => db.exec(`select public.create_upcoming_doses('${now}')`);
  const doses = () =>
    rows<{ id: string; due_at: Date; status: string }>(
      'select id, due_at, status from public.doses order by due_at',
    );

  it('keeps every dose existing across weeks with no browser, once each', async () => {
    for (let day = 0; day < 15; day += 1) {
      const now = new Date(Date.parse(NOW) + day * 86_400_000).toISOString();
      await create(now);
      await create(now);
    }
    // 15 days of runs plus the 6 days ahead, twice a day.
    expect(await doses()).toHaveLength(42);
  });

  it("uses the patient's clock, across a daylight saving change", async () => {
    await create(NOW);
    await create('2026-03-09T12:00:00Z');
    const due = Object.fromEntries((await doses()).map((d) => [d.id, d.due_at.toISOString()]));
    expect(due['dose:m1:2026-03-02:morning']).toBe('2026-03-02T14:00:00.000Z');
    expect(due['dose:m1:2026-03-09:evening']).toBe('2026-03-10T01:00:00.000Z');
  });

  it("corrects a dose written from another time zone", async () => {
    await db.exec(`insert into public.doses
      (patient_id, id, medication_id, medication_name, date, slot, due_at)
      values ('${PATIENT}', 'x', 'm1', 'Sample', '2026-03-02', 'morning', '2026-03-02T08:00:00Z')`);
    expect((await doses())[0]!.due_at.toISOString()).toBe('2026-03-02T14:00:00.000Z');
  });

  it('never changes a dose that was acted on', async () => {
    await create(NOW);
    await db.exec(`update public.doses set status = 'taken', acted_at = '${NOW}'`);
    await db.exec(`update public.medications set name = 'Renamed'`);
    const before = await rows('select * from public.doses order by id');
    await create(NOW);
    expect(await rows('select * from public.doses order by id')).toEqual(before);
  });

  it('creates nothing without a known time zone or for a stopped medication', async () => {
    await db.exec(`update public.settings set time_zone = null`);
    await create(NOW);
    await db.exec(`update public.settings set time_zone = 'America/Chicago';
      update public.medications set active = false`);
    await create(NOW);
    expect(await doses()).toHaveLength(0);
  });

  it('lets only the patient set the time zone', async () => {
    const set = `select public.set_time_zone('Europe/Paris')`;
    const read = 'select time_zone from public.settings';
    const afterBy = (user: string) =>
      as(user, async (tx) => {
        await tx.query(set);
        return (await tx.query(read)).rows;
      });
    expect(await afterBy(PATIENT)).toEqual([{ time_zone: 'Europe/Paris' }]);
    expect(await afterBy(FAMILY)).toEqual([{ time_zone: 'America/Chicago' }]);
    await expect(run(PATIENT, `select public.set_time_zone('Nowhere')`)).rejects.toThrow(
      /unknown time zone/,
    );
  });
});
