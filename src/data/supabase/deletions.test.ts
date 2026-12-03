/**
 * The database announces no deletes, so these run the real remote and store
 * against a server that never sends a live notification.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseFamilyLinks } from './accounts';
import { createSupabaseRemote, POLL_MS } from './remote';
import type { Row } from './rows';
import { createRemoteStore } from './store';

const PATIENT = 'pat';
const FAMILY = 'fam';

function silentServer() {
  const tables: Record<string, Row[]> = {
    profiles: [
      { id: PATIENT, role: 'patient', name: 'Ada', phone: null },
      { id: FAMILY, role: 'family', name: 'Ben', phone: null },
    ],
    care_links: [{ patient_id: PATIENT, family_id: FAMILY }],
    medications: [
      {
        patient_id: PATIENT,
        id: 'med-1',
        name: 'Tablet',
        instructions: '',
        days: [1],
        slots: ['morning'],
        active: true,
        created_at: '2026-03-10T09:00:00.000Z',
      },
    ],
    doses: [],
    check_ins: [],
    alerts: [],
    settings: [],
  };
  let loads = 0;

  function from(table: string) {
    let removing = false;
    const filters: [string, unknown][] = [];
    const matches = (row: Row) => filters.every(([column, value]) => row[column] === value);
    const run = () => {
      if (removing) {
        const gone = tables[table]!.filter(matches);
        tables[table] = tables[table]!.filter((row) => !matches(row));
        // The patient can no longer read the profile of a removed family member.
        if (table === 'care_links') {
          const ids = gone.map((row) => row.family_id);
          tables.profiles = tables.profiles!.filter((row) => !ids.includes(row.id));
        }
        return gone;
      }
      if (table === 'profiles') loads += 1;
      return structuredClone(tables[table]!.filter(matches));
    };
    const query = {
      select: () => query,
      delete: () => ((removing = true), query),
      eq: (column: string, value: unknown) => (filters.push([column, value]), query),
      gte: () => query,
      order: () => query,
      limit: () => query,
      then: (resolve: (result: { data: Row[]; error: null }) => unknown) =>
        Promise.resolve({ data: run(), error: null }).then(resolve),
    };
    return query;
  }

  const channel = { on: () => channel, subscribe: () => channel };
  const client = {
    from,
    rpc: async () => ({ error: null }),
    channel: () => channel,
    removeChannel: async () => {},
  } as unknown as SupabaseClient;

  return {
    client,
    tables,
    loads: () => loads,
    removeFamilyLink() {
      tables.care_links = [];
      // What row-level security then returns to the removed family member.
      tables.profiles = tables.profiles!.filter((row) => row.id === FAMILY);
      tables.medications = [];
    },
  };
}

async function open(server: ReturnType<typeof silentServer>, userId: string) {
  const store = await createRemoteStore(createSupabaseRemote(server.client, userId), (error) => {
    throw error;
  });
  const stop = store.subscribe(() => {});
  await store.settled();
  return { store, stop };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('deletions without live delete events', () => {
  it('reach another device at the next periodic reload', async () => {
    const server = silentServer();
    const { store, stop } = await open(server, FAMILY);
    expect(store.getState().medications).toHaveLength(1);

    server.tables.medications = [];
    await vi.advanceTimersByTimeAsync(POLL_MS - 1);
    expect(store.getState().medications).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    await store.settled();
    expect(store.getState().medications).toEqual([]);
    stop();
  });

  it('cut an open family view once the link is removed', async () => {
    const server = silentServer();
    const { store, stop } = await open(server, FAMILY);

    server.removeFamilyLink();
    await vi.advanceTimersByTimeAsync(POLL_MS);
    await store.settled();
    expect(store.getState().users).toEqual([expect.objectContaining({ id: FAMILY })]);
    expect(store.getState().users[0]).not.toHaveProperty('patientId');
    expect(store.getState().medications).toEqual([]);
    stop();
  });

  it('show as soon as the page is looked at again', async () => {
    const server = silentServer();
    const { store, stop } = await open(server, FAMILY);

    server.removeFamilyLink();
    document.dispatchEvent(new Event('visibilitychange'));
    await store.settled();
    expect(store.getState().medications).toEqual([]);
    stop();
  });

  it('are followed at once by a reload on the device that deletes', async () => {
    const server = silentServer();
    const { store, stop } = await open(server, PATIENT);
    const before = server.loads();

    store.update((draft) => void draft.medications.splice(0, 1));
    await store.settled();
    expect(server.tables.medications).toEqual([]);
    expect(server.loads()).toBe(before + 1);
    expect(store.getState().medications).toEqual([]);
    stop();
  });

  it('are shown at once to the patient who removes a family member', async () => {
    const server = silentServer();
    const { store, stop } = await open(server, PATIENT);

    await createSupabaseFamilyLinks(server.client, PATIENT, store).removeFamily(FAMILY);
    expect(store.getState().users.map((user) => user.id)).toEqual([PATIENT]);
    stop();
  });
});
