import { describe, expect, it, vi } from 'vitest';
import { createSeedData } from '../seed';
import type { AppData } from '../types';
import type { Change } from './changes';
import { toAppData } from './rows';
import { createRemoteStore, type Remote } from './store';

function fakeRemote(data: AppData = createSeedData()) {
  const sent: Change[] = [];
  let changed = () => {};
  const remote: Remote & { data: AppData; sent: Change[]; push(): void } = {
    data,
    sent,
    load: async () => structuredClone(remote.data),
    apply: async (change) => void sent.push(change),
    watch(onChange) {
      changed = onChange;
      return () => {};
    },
    push: () => changed(),
  };
  return remote;
}

describe('remote store', () => {
  it('changes the snapshot at once and sends only the changed columns', async () => {
    const remote = fakeRemote();
    const store = await createRemoteStore(remote, vi.fn());
    const dose = store.getState().doses.find((d) => d.status === 'scheduled')!;

    store.update((draft) => {
      const target = draft.doses.find((d) => d.id === dose.id)!;
      target.status = 'taken';
      target.actedAt = '2026-01-01T00:00:00.000Z';
    });

    expect(store.getState().doses.find((d) => d.id === dose.id)?.status).toBe('taken');
    await store.settled();
    expect(remote.sent).toEqual([
      {
        table: 'doses',
        op: 'update',
        id: dose.id,
        row: { status: 'taken', acted_at: '2026-01-01T00:00:00.000Z' },
      },
    ]);
  });

  it('never writes missed doses, new alerts or calls, but does acknowledge', async () => {
    const data = createSeedData();
    delete data.alerts[0]!.acknowledgedAt;
    const remote = fakeRemote(data);
    const store = await createRemoteStore(remote, vi.fn());

    store.update((draft) => {
      draft.doses.find((d) => d.status === 'scheduled')!.status = 'missed';
      draft.alerts[0]!.call = { status: 'queued', at: '2026-01-01T00:00:00.000Z' };
      draft.alerts.push({ ...draft.alerts[0]!, id: 'new' });
    });
    await store.settled();
    expect(remote.sent).toEqual([]);
    expect(store.getState()).toEqual(data);

    store.update((draft) => {
      draft.alerts[0]!.acknowledgedAt = '2026-01-01T00:00:00.000Z';
    });
    await store.settled();
    expect(remote.sent.map((c) => c.table)).toEqual(['alerts']);
  });

  it('confirms a write once the server has it, and not when it refuses', async () => {
    const remote = fakeRemote();
    const store = await createRemoteStore(remote, vi.fn());
    const change = (minutes: number) =>
      store.update((draft) => void (draft.settings.graceMinutes = minutes));

    change(30);
    await expect(store.confirm!()).resolves.toBeUndefined();
    expect(remote.sent).toHaveLength(1);

    remote.apply = async () => {
      throw new Error('refused');
    };
    change(120);
    await expect(store.confirm!()).rejects.toThrow('refused');
  });

  it('undoes a refused write and reports it', async () => {
    const remote = fakeRemote();
    remote.apply = async () => {
      throw new Error('refused');
    };
    const onError = vi.fn();
    const store = await createRemoteStore(remote, onError);

    store.update((draft) => {
      draft.settings.graceMinutes = 5;
    });
    await store.settled();

    expect(store.getState().settings.graceMinutes).toBe(60);
    expect(onError).toHaveBeenCalledOnce();
  });

  it('shows changes made elsewhere', async () => {
    const remote = fakeRemote();
    const store = await createRemoteStore(remote, vi.fn());
    const listener = vi.fn();
    store.subscribe(listener);
    await store.settled();

    remote.data.settings.graceMinutes = 15;
    remote.push();
    await store.settled();

    expect(store.getState().settings.graceMinutes).toBe(15);
    expect(listener).toHaveBeenCalledOnce();
  });
});

describe('row mapping', () => {
  it('converts server formats and links family members to the patient', () => {
    const data = toAppData({
      profiles: [{ id: 'f', role: 'family', name: 'Fam', phone: null }],
      care_links: [{ patient_id: 'p', family_id: 'f' }],
      medications: [],
      doses: [
        {
          id: 'd',
          medication_id: 'm',
          medication_name: 'Sample',
          date: '2026-01-01',
          slot: 'morning',
          due_at: '2026-01-01T08:00:00+00:00',
          status: 'scheduled',
          acted_at: null,
          check_in_id: null,
        },
      ],
      check_ins: [],
      alerts: [],
      settings: [
        {
          grace_minutes: 30,
          call_cooldown_minutes: 0,
          morning_time: '07:30:00',
          evening_time: '19:00:00',
        },
      ],
    });

    expect(data.users).toEqual([{ id: 'f', role: 'family', name: 'Fam', patientId: 'p' }]);
    expect(data.doses[0]).not.toHaveProperty('actedAt');
    expect(data.doses[0]!.dueAt).toBe('2026-01-01T08:00:00.000Z');
    expect(data.settings.slotTimes).toEqual({ morning: '07:30', evening: '19:00' });
  });
});
