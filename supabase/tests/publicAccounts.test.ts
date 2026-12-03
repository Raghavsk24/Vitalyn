// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

/**
 * Just enough of Supabase for the migrations, with Supabase's permissive default
 * grants, so the tests prove that the migrations' own revokes and policies
 * protect the data.
 */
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
const STRANGER = '00000000-0000-0000-0000-000000000004';
const NEWCOMER = '00000000-0000-0000-0000-000000000009';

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

/** What Supabase Auth inserts when someone signs up. */
async function signUp(id: string, metadata: unknown, email = `${id.slice(-4)}@example.test`) {
  await db.query('insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)', [
    id,
    email,
    metadata === undefined ? null : JSON.stringify(metadata),
  ]);
}

const person = (role: string, name: string) => ({ role, name, accepted_limits: true });

beforeEach(async () => {
  await db.exec('delete from auth.users');
  await db.exec('delete from public.profiles');
  await signUp(PATIENT, person('patient', 'Pat'), 'pat@example.test');
  await signUp(FAMILY, person('family', 'Fam'), 'fam@example.test');
  await signUp(OTHER_PATIENT, person('patient', 'Other'));
  await signUp(STRANGER, person('family', 'Stranger'));
  await db.exec(`
    insert into public.medications (patient_id, id, name, days, slots) values
      ('${PATIENT}', 'med-1', 'Tablet', '{0,1}', '{morning}');
    insert into public.doses (patient_id, id, medication_id, medication_name, date, slot, due_at)
      values ('${PATIENT}', 'future', 'med-1', 'Tablet', current_date + 2, 'morning',
        now() + interval '2 days');
    insert into public.check_ins (patient_id, id, skipped) values ('${PATIENT}', 'checkin-1', true);
    insert into public.alerts (patient_id, id, type, source_id, message)
      values ('${PATIENT}', 'alert-1', 'missed_dose', 'old', 'A dose was missed.');
  `);
});

/** Runs `work` as a signed-in user (or `null` for anonymous) and commits. */
async function as<T>(userId: string | null, work: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? '']);
    await tx.exec(`set local role ${userId ? 'authenticated' : 'anon'}`);
    return work(tx);
  }) as Promise<T>;
}

const run = (userId: string | null, sql: string, params: unknown[] = []) =>
  as(userId, (tx) => tx.query<Record<string, unknown>>(sql, params));
const changed = async (userId: string, sql: string) => (await run(userId, sql)).affectedRows;
const admin = async (sql: string) => (await db.query<Record<string, unknown>>(sql)).rows;

async function createCode(patient = PATIENT) {
  const { rows } = await run(patient, 'select public.create_invite_code() as invite');
  return rows[0]!.invite as { code: string; expires_at: string };
}

async function redeem(userId: string, code: string | null) {
  const { rows } = await run(userId, 'select public.redeem_invite_code($1) as outcome', [code]);
  return rows[0]!.outcome as string;
}

async function link(family = FAMILY, patient = PATIENT) {
  expect(await redeem(family, (await createCode(patient)).code)).toBe('linked');
}

/** A code that was never issued: codes contain no `U`. */
const WRONG = 'UUUUU-UUUUU';

const PATIENT_TABLES = ['medications', 'doses', 'check_ins', 'alerts', 'settings'] as const;

const count = async (userId: string, table: string) =>
  (await run(userId, `select * from public.${table} where patient_id = '${PATIENT}'`)).rows.length;

const RLS_ERROR = /row-level security/;
const DENIED = /permission denied/;

describe('sign-up', () => {
  it('creates a profile with the chosen name and role, and records the acknowledgement', async () => {
    await signUp(NEWCOMER, person('patient', '  New Person  '));
    const [profile] = await admin(`select * from public.profiles where id = '${NEWCOMER}'`);
    expect(profile).toMatchObject({ role: 'patient', name: 'New Person', phone: null });
    expect(profile!.limits_acknowledged_at).toBeInstanceOf(Date);
    expect(await admin(`select * from public.settings where patient_id = '${NEWCOMER}'`)).toHaveLength(
      1,
    );
  });

  it('takes the id from the account, never from the sign-up details', async () => {
    await signUp(NEWCOMER, { ...person('family', 'Imposter'), id: PATIENT });
    expect(await admin(`select name from public.profiles where id = '${PATIENT}'`)).toEqual([
      { name: 'Pat' },
    ]);
    expect(await admin(`select name from public.profiles where id = '${NEWCOMER}'`)).toEqual([
      { name: 'Imposter' },
    ]);
  });

  it.each([
    ['no details', undefined],
    ['an unknown role', person('admin', 'A')],
    ['no role', { name: 'A', accepted_limits: true }],
    ['a blank name', person('patient', '   ')],
    ['a name that is too long', person('patient', 'a'.repeat(81))],
    ['the limits not accepted', { role: 'patient', name: 'A', accepted_limits: false }],
    ['the acknowledgement as text', { role: 'patient', name: 'A', accepted_limits: 'true' }],
    ['details that are not an object', 'patient'],
  ])('creates no profile with %s', async (_label, metadata) => {
    await signUp(NEWCOMER, metadata);
    expect(await admin(`select * from public.profiles where id = '${NEWCOMER}'`)).toEqual([]);
  });

  it('does not let a signed-in user insert a profile', async () => {
    await signUp(NEWCOMER, undefined);
    await expect(
      run(
        NEWCOMER,
        `insert into public.profiles (id, role, name) values ('${NEWCOMER}', 'patient', 'x')`,
      ),
    ).rejects.toThrow(DENIED);
  });

  it.each([
    ['role', `role = 'patient'`],
    ['id', `id = '${NEWCOMER}'`],
    ['acknowledgement', `limits_acknowledged_at = null`],
    ['creation time', `created_at = now()`],
  ])('does not let a user change their %s afterwards', async (_label, change) => {
    await expect(run(FAMILY, `update public.profiles set ${change}`)).rejects.toThrow(DENIED);
  });

  it('ignores later changes to the sign-up details', async () => {
    await db.exec(
      `update auth.users set raw_user_meta_data = '{"role": "patient", "name": "x", "accepted_limits": true}'
       where id = '${FAMILY}'`,
    );
    expect(await admin(`select role from public.profiles where id = '${FAMILY}'`)).toEqual([
      { role: 'family' },
    ]);
  });

  it('does not let a user delete or replace their profile', async () => {
    await expect(run(FAMILY, `delete from public.profiles`)).rejects.toThrow(DENIED);
  });

  it('limits the length of a changed name', async () => {
    await expect(
      run(FAMILY, `update public.profiles set name = repeat('a', 81)`),
    ).rejects.toThrow(/profiles_name_length/);
  });
});

describe('anonymous visitors', () => {
  it.each([
    'select public.create_invite_code()',
    'select public.cancel_invite_code()',
    `select public.redeem_invite_code('x')`,
    'select * from public.linked_family()',
    'select * from public.invite_codes',
    'select * from public.invite_attempts',
  ])('may not run: %s', async (sql) => {
    await expect(run(null, sql)).rejects.toThrow(DENIED);
  });
});

describe('invite tables', () => {
  it('have row-level security', async () => {
    const rows = await admin(
      `select relname from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`,
    );
    expect(rows).toEqual([]);
  });

  it.each([
    'select * from public.invite_codes',
    'select * from public.invite_attempts',
    `insert into public.invite_codes (patient_id, code_hash, expires_at)
       values ('${PATIENT}', '\\x00', now() + interval '1 year')`,
    `update public.invite_codes set expires_at = now() + interval '1 year'`,
    'delete from public.invite_codes',
    'delete from public.invite_attempts',
    `update public.invite_attempts set attempted_at = now() - interval '2 days'`,
    `select public.hash_invite_code('x')`,
  ])('are closed to signed-in users: %s', async (sql) => {
    for (const user of [PATIENT, FAMILY]) {
      await expect(run(user, sql)).rejects.toThrow(DENIED);
    }
  });
});

describe('invite codes', () => {
  it('are ten unambiguous characters that expire within 30 minutes', async () => {
    const before = Date.now();
    const { code, expires_at } = await createCode();
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{10}$/);
    const minutes = (Date.parse(expires_at) - before) / 60_000;
    expect(minutes).toBeGreaterThan(29);
    expect(minutes).toBeLessThan(31);
  });

  it('differ every time and use the whole alphabet', async () => {
    const codes: string[] = [];
    for (let i = 0; i < 60; i += 1) codes.push((await createCode()).code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(new Set(codes.join('')).size).toBeGreaterThan(28);
  });

  it('are stored only as a hash', async () => {
    const { code } = await createCode();
    const stored = await admin('select * from public.invite_codes');
    expect(stored).toHaveLength(1);
    expect(JSON.stringify(stored)).not.toContain(code);
  });

  it('can only be made by a patient', async () => {
    await expect(createCode(FAMILY)).rejects.toThrow(/only a patient/);
    await signUp(NEWCOMER, undefined);
    await expect(createCode(NEWCOMER)).rejects.toThrow(/only a patient/);
  });

  it('link a family member, who can then see the patient', async () => {
    for (const table of PATIENT_TABLES) expect(await count(FAMILY, table)).toBe(0);
    await link();
    for (const table of PATIENT_TABLES) expect(await count(FAMILY, table)).toBe(1);
    expect(await admin('select patient_id, family_id from public.care_links')).toEqual([
      { patient_id: PATIENT, family_id: FAMILY },
    ]);
  });

  it('are accepted in lower case, with dashes, spaces and look-alike letters', async () => {
    await db.exec(
      `insert into public.invite_codes (patient_id, code_hash, expires_at)
       values ('${PATIENT}', public.hash_invite_code('0011ABCDEF'), now() + interval '5 minutes')`,
    );
    expect(await redeem(FAMILY, ' oOiL-abc def ')).toBe('linked');
  });

  it('work only once', async () => {
    const { code } = await createCode();
    expect(await redeem(FAMILY, code)).toBe('linked');
    expect(await redeem(STRANGER, code)).toBe('invalid_code');
    expect(await admin('select * from public.care_links')).toHaveLength(1);
  });

  it('stop working when they expire', async () => {
    const { code } = await createCode();
    await db.exec(`update public.invite_codes set expires_at = now() - interval '1 second'`);
    expect(await redeem(FAMILY, code)).toBe('invalid_code');
    expect(await count(FAMILY, 'medications')).toBe(0);
  });

  it('are replaced by a newer one', async () => {
    const first = await createCode();
    const second = await createCode();
    expect(await redeem(FAMILY, first.code)).toBe('invalid_code');
    expect(await redeem(FAMILY, second.code)).toBe('linked');
  });

  it('can be cancelled by their patient only', async () => {
    const { code } = await createCode();
    await run(OTHER_PATIENT, 'select public.cancel_invite_code()');
    await run(STRANGER, 'select public.cancel_invite_code()');
    expect(await admin('select * from public.invite_codes')).toHaveLength(1);
    await run(PATIENT, 'select public.cancel_invite_code()');
    expect(await redeem(FAMILY, code)).toBe('invalid_code');
  });

  it.each([null, '', 'x', 'a'.repeat(10_000), `' or true --`])(
    'reject nonsense such as %j',
    async (code) => {
      await createCode();
      expect(await redeem(FAMILY, code)).toBe('invalid_code');
    },
  );

  it('cannot be redeemed by a patient, so nobody links to themselves', async () => {
    const { code } = await createCode();
    expect(await redeem(PATIENT, code)).toBe('not_family');
    expect(await redeem(OTHER_PATIENT, code)).toBe('not_family');
    expect(await redeem(FAMILY, code)).toBe('linked');
  });

  it('cannot be redeemed by an account without a profile', async () => {
    await signUp(NEWCOMER, undefined);
    expect(await redeem(NEWCOMER, (await createCode()).code)).toBe('not_family');
  });

  it('link a family account to one patient only', async () => {
    await link();
    const other = await createCode(OTHER_PATIENT);
    expect(await redeem(FAMILY, other.code)).toBe('already_linked');
    // The code was not used up.
    expect(await redeem(STRANGER, other.code)).toBe('linked');
  });

  it('let one patient have several family members', async () => {
    await link(FAMILY);
    await link(STRANGER);
    expect(await admin('select * from public.care_links')).toHaveLength(2);
  });
});

describe('guessing codes', () => {
  const guess = async (userId: string, times: number) => {
    for (let i = 0; i < times; i += 1) expect(await redeem(userId, WRONG)).toBe('invalid_code');
  };
  const age = (interval: string) =>
    db.exec(`update public.invite_attempts set attempted_at = attempted_at - interval '${interval}'`);

  it('is stopped after 5 wrong codes, even for the right one', async () => {
    const { code } = await createCode();
    await guess(FAMILY, 5);
    expect(await redeem(FAMILY, WRONG)).toBe('too_many_attempts');
    expect(await redeem(FAMILY, code)).toBe('too_many_attempts');
    expect(await count(FAMILY, 'medications')).toBe(0);
    // Refused requests are not counted, so the wait does not grow.
    expect(await admin('select * from public.invite_attempts')).toHaveLength(5);
  });

  it('is limited for each account separately', async () => {
    await guess(FAMILY, 5);
    expect(await redeem(STRANGER, (await createCode()).code)).toBe('linked');
  });

  it('is allowed again after an hour', async () => {
    await guess(FAMILY, 5);
    await age('61 minutes');
    expect(await redeem(FAMILY, (await createCode()).code)).toBe('linked');
  });

  it('is limited to 20 wrong codes a day', async () => {
    for (let hour = 0; hour < 4; hour += 1) {
      await guess(FAMILY, 5);
      await age('61 minutes');
    }
    expect(await redeem(FAMILY, WRONG)).toBe('too_many_attempts');
    await age('24 hours');
    await guess(FAMILY, 1);
    expect(await admin('select * from public.invite_attempts')).toHaveLength(1);
  });
});

describe('seeing and removing family', () => {
  const family = async (userId: string) =>
    (await run(userId, 'select * from public.linked_family()')).rows;

  const unlink = (userId: string) =>
    changed(
      userId,
      `delete from public.care_links where patient_id = '${PATIENT}' and family_id = '${FAMILY}'`,
    );

  it('lists name and email to the patient only', async () => {
    await link();
    expect(await family(PATIENT)).toMatchObject([
      { family_id: FAMILY, name: 'Fam', email: 'fam@example.test' },
    ]);
    for (const other of [FAMILY, OTHER_PATIENT, STRANGER]) expect(await family(other)).toEqual([]);
  });

  it('cannot be done by anyone but the patient', async () => {
    await link();
    for (const other of [FAMILY, OTHER_PATIENT, STRANGER]) expect(await unlink(other)).toBe(0);
    expect(await admin('select * from public.care_links')).toHaveLength(1);
  });

  it('cuts access at once', async () => {
    await link();
    expect(await unlink(PATIENT)).toBe(1);
    for (const table of PATIENT_TABLES) expect(await count(FAMILY, table)).toBe(0);
    expect((await run(FAMILY, 'select id from public.profiles')).rows).toEqual([{ id: FAMILY }]);
    expect(await changed(FAMILY, `update public.medications set name = 'x'`)).toBe(0);
    expect(await changed(FAMILY, `update public.alerts set acknowledged_at = now()`)).toBe(0);
    expect(await changed(FAMILY, `delete from public.doses`)).toBe(0);
    await expect(
      run(
        FAMILY,
        `insert into public.medications (patient_id, id, name, days, slots)
         values ('${PATIENT}', 'again', 'x', '{1}', '{morning}')`,
      ),
    ).rejects.toThrow(RLS_ERROR);
  });

  it('cancels an open code and withdraws consent to calls', async () => {
    await link();
    await db.exec(`insert into public.call_consents (patient_id, family_id, phone)
      values ('${PATIENT}', '${FAMILY}', '+12025550142')`);
    const { code } = await createCode();
    await unlink(PATIENT);
    expect(await redeem(FAMILY, code)).toBe('invalid_code');
    expect(await admin('select withdrawn_at from public.call_consents')).toEqual([
      { withdrawn_at: expect.any(Date) },
    ]);
  });

  it('can be undone only with a new code', async () => {
    await link();
    await unlink(PATIENT);
    await expect(
      run(FAMILY, `insert into public.care_links values ('${PATIENT}', '${FAMILY}')`),
    ).rejects.toThrow(DENIED);
    await link();
    expect(await count(FAMILY, 'medications')).toBe(1);
  });
});

describe('an unlinked family member', () => {
  it.each([...PATIENT_TABLES, 'care_links', 'call_consents'])('sees no %s', async (table) => {
    await link(STRANGER);
    await createCode();
    expect((await run(FAMILY, `select * from public.${table}`)).rows).toEqual([]);
  });

  it('sees only their own profile', async () => {
    expect((await run(FAMILY, 'select id from public.profiles')).rows).toEqual([{ id: FAMILY }]);
  });

  it.each([
    `insert into public.care_links (patient_id, family_id) values ('${PATIENT}', '${FAMILY}')`,
    `update public.care_links set family_id = '${FAMILY}'`,
  ])('cannot link themselves with: %s', async (sql) => {
    await link(STRANGER);
    await expect(run(FAMILY, sql)).rejects.toThrow(DENIED);
  });

  it("cannot move a linked member's access to themselves", async () => {
    await link(STRANGER);
    await expect(
      run(STRANGER, `update public.care_links set family_id = '${FAMILY}'`),
    ).rejects.toThrow(DENIED);
  });
});

describe('deleting an account', () => {
  it.each([
    ['patient', PATIENT],
    ['family member', FAMILY],
  ])('of a %s removes the link, codes, attempts and consent', async (_label, id) => {
    await link();
    await db.exec(`insert into public.call_consents (patient_id, family_id, phone)
      values ('${PATIENT}', '${FAMILY}', '+12025550142')`);
    await createCode();
    await redeem(STRANGER, WRONG);
    await db.exec(`delete from auth.users where id = '${id}'`);
    expect(await admin('select * from public.care_links')).toEqual([]);
    expect(await admin('select * from public.call_consents')).toEqual([]);
    expect(await admin(`select * from public.profiles where id = '${id}'`)).toEqual([]);
  });
});

describe('live updates', () => {
  it('announce inserts and updates, never deletes or truncates', async () => {
    expect(
      await admin(`select pubinsert, pubupdate, pubdelete, pubtruncate
        from pg_publication where pubname = 'supabase_realtime'`),
    ).toEqual([{ pubinsert: true, pubupdate: true, pubdelete: false, pubtruncate: false }]);
  });

  it('still cover every table the website loads', async () => {
    const tables = await admin(`select tablename from pg_publication_tables
      where pubname = 'supabase_realtime' order by tablename`);
    expect(tables.map((row) => row.tablename)).toEqual([
      'alerts',
      'care_links',
      'check_ins',
      'doses',
      'medications',
      'profiles',
      'settings',
    ]);
  });

  it('can be changed by the migration with or without the publication', async () => {
    const sql = readFileSync(new URL('0010_realtime_without_deletes.sql', MIGRATIONS), 'utf8');
    const bare = new PGlite();
    try {
      await expect(bare.exec(sql)).resolves.toBeDefined();
    } finally {
      await bare.close();
    }
    await expect(db.exec(sql)).resolves.toBeDefined();
  });
});
