// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * Every migration, in order, on an empty database, including the two that need
 * `pg_cron`. Supabase's pg_cron is stood in for by a table of jobs: `schedule`
 * with a name replaces the job of that name, as pg_cron does.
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

  create schema cron;
  create table cron.job (jobname text primary key, schedule text not null, command text not null);
  create function cron.schedule(job_name text, schedule text, command text) returns bigint
    language sql as $$
      insert into cron.job values (job_name, schedule, command)
      on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command
      returning 1::bigint;
    $$;
`;

const MIGRATIONS = new URL('../migrations/', import.meta.url);
const CREATE_PG_CRON = 'create extension if not exists pg_cron;';

const apply = (db: PGlite, file: string) =>
  db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8').replace(CREATE_PG_CRON, ''));

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of readdirSync(MIGRATIONS).sort()) await apply(db, file);
});

afterAll(async () => {
  await db.close();
});

describe('migrations on an empty database', () => {
  it('the files are numbered without gaps or repeats', () => {
    const numbers = readdirSync(MIGRATIONS)
      .sort()
      .map((file) => Number(file.slice(0, 4)));
    expect(numbers).toEqual(numbers.map((_, index) => index + 1));
  });

  it('every file that needs pg_cron asks for it in the exact line the tests remove', () => {
    const needing = readdirSync(MIGRATIONS).filter((file) =>
      readFileSync(new URL(file, MIGRATIONS), 'utf8').includes('cron.schedule'),
    );
    expect(needing).toEqual(['0003_schedule_alerts.sql', '0007_schedule_doses.sql']);
    for (const file of needing) {
      expect(readFileSync(new URL(file, MIGRATIONS), 'utf8')).toContain(CREATE_PG_CRON);
    }
  });

  it('schedules exactly the two jobs, under fixed names', async () => {
    const { rows } = await db.query<{ jobname: string; schedule: string; command: string }>(
      'select * from cron.job order by jobname',
    );
    expect(rows).toEqual([
      {
        jobname: 'create-upcoming-doses',
        schedule: '5 * * * *',
        command: 'select public.create_upcoming_doses()',
      },
      {
        jobname: 'raise-missed-dose-alerts',
        schedule: '* * * * *',
        command: 'select public.raise_missed_dose_alerts()',
      },
    ]);
  });

  it('applying the scheduling files again replaces the jobs instead of doubling them', async () => {
    await apply(db, '0003_schedule_alerts.sql');
    await apply(db, '0007_schedule_doses.sql');
    const { rows } = await db.query('select jobname from cron.job');
    expect(rows).toHaveLength(2);
  });

  it('runs each scheduled command as the database owner, and no one else may', async () => {
    const { rows } = await db.query<{ command: string }>('select command from cron.job');
    for (const { command } of rows) {
      await db.exec(command);
      for (const role of ['anon', 'authenticated']) {
        await db.exec(`set role ${role}`);
        await expect(db.exec(command)).rejects.toThrow(/permission denied/);
        await db.exec('reset role');
      }
    }
  });

  it('publishes the seven tables to Realtime for inserts and updates only', async () => {
    const { rows } = await db.query<{ tablename: string }>(
      "select tablename from pg_publication_tables where pubname = 'supabase_realtime' order by 1",
    );
    expect(rows.map((row) => row.tablename)).toEqual([
      'alerts', 'care_links', 'check_ins', 'doses', 'medications', 'profiles', 'settings',
    ]);
    const { rows: flags } = await db.query<Record<string, boolean>>(
      "select pubinsert, pubupdate, pubdelete, pubtruncate from pg_publication where pubname = 'supabase_realtime'",
    );
    expect(flags[0]).toEqual({ pubinsert: true, pubupdate: true, pubdelete: false, pubtruncate: false });
  });

  it('leaves no table and no callable function open to anonymous visitors', async () => {
    const { rows: tables } = await db.query<{ table_name: string }>(
      `select distinct table_name from information_schema.role_table_grants
       where table_schema = 'public' and grantee = 'anon'`,
    );
    expect(tables).toEqual([]);
    const { rows: functions } = await db.query<{ proname: string }>(
      `select proname from pg_proc where pronamespace = 'public'::regnamespace
         and prorettype <> 'trigger'::regtype
         and has_function_privilege('anon', oid, 'execute')`,
    );
    expect(functions).toEqual([]);
  });
});
