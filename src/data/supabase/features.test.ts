/** The website's features running on the server-backed store. */
import { describe, expect, it, vi } from 'vitest';
import { mockCaller } from '../../features/alerts/caller';
import { runAlertCycle } from '../../features/alerts/cycle';
import { recordTakenLate } from '../../features/patient/records';
import { createSeedData } from '../seed';
import type { Change } from './changes';
import { toAppData, toDoseRow } from './rows';
import { createRemoteStore, type Remote } from './store';

const LATER = new Date(Date.now() + 3 * 60 * 60_000);

async function setUp(data = createSeedData()) {
  const sent: Change[] = [];
  const remote: Remote = {
    load: async () => structuredClone(data),
    apply: async (change) => void sent.push(change),
    watch: () => () => {},
  };
  return { store: await createRemoteStore(remote, vi.fn()), sent };
}

describe('on the database', () => {
  it('writes no missed status, alert or call when the browser checks the rules', async () => {
    const { store, sent } = await setUp();
    const call = vi.spyOn(mockCaller, 'placeCall');
    await runAlertCycle(store, mockCaller, LATER);
    await store.settled();
    expect(sent).toEqual([]);
    expect(call).not.toHaveBeenCalled();
  });

  it('saves and reads back a correction', async () => {
    const data = createSeedData();
    const dose = data.doses.find((item) => item.status === 'scheduled')!;
    dose.status = 'missed';
    dose.dueAt = new Date(Date.now() - 2 * 60 * 60_000).toISOString();
    const { store, sent } = await setUp(data);

    expect(recordTakenLate(store, dose.id)).toBe(true);
    await store.settled();
    expect(sent).toEqual([
      {
        table: 'doses',
        op: 'update',
        id: dose.id,
        row: expect.objectContaining({
          status: 'taken',
          correction: expect.objectContaining({ kind: 'taken_late', from: 'missed' }),
        }),
      },
    ]);

    const corrected = store.getState().doses.find((item) => item.id === dose.id)!;
    const read = toAppData({
      profiles: [],
      care_links: [],
      medications: [],
      doses: [toDoseRow(corrected)],
      check_ins: [],
      alerts: [],
      settings: [],
    });
    expect(read.doses[0]).toEqual(corrected);
  });
});
