import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  alertId,
  createLocalStorageStore,
  createSeedData,
  SEED_IDS,
  type AppData,
  type DataStore,
} from '../../data';
import { createTestStore, renderWithStore } from '../../data/testing';
import { AlertsRuntime } from './AlertsRuntime';
import { mockCaller, type Caller } from './caller';
import { runAlertCycle } from './cycle';

const NOW = new Date(2026, 2, 10, 10, 0, 0);
const MINUTE = 60_000;

/** Seed data with one dose due now and nothing else waiting to lapse soon. */
function oneDueDose(draft: AppData) {
  const due = draft.doses.find((dose) => dose.id.includes(`${SEED_IDS.vitaminMed}:2026-03-10`))!;
  draft.doses = draft.doses.filter((dose) => dose.status !== 'scheduled' || dose.id === due.id);
  draft.settings.graceMinutes = 2;
}

const newAlerts = (store: DataStore) =>
  store.getState().alerts.filter((alert) => !alert.acknowledgedAt);

const spyCaller = (inner: Caller = mockCaller) => {
  const placeCall = vi.fn(inner.placeCall);
  return { placeCall };
};

/** Moves the clock and lets the runtime's deferred work finish. */
const pass = (milliseconds = 0) => act(() => vi.advanceTimersByTimeAsync(milliseconds));

const redFlag = (store: DataStore) =>
  store.update((draft) => {
    draft.checkIns.push({
      id: 'checkin-new',
      createdAt: new Date().toISOString(),
      doseIds: [],
      skipped: false,
      answers: { feeling: 1, ate: false, fallDizzyOrChestPain: true, struggles: '' },
      redFlag: true,
    });
  });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('AlertsRuntime', () => {
  it('turns a lapsed dose into one alert and one mocked call', async () => {
    const store = createTestStore({ now: NOW, mutate: oneDueDose });
    const caller = spyCaller();
    renderWithStore(<AlertsRuntime caller={caller} />, { store });

    await pass(MINUTE);
    expect(newAlerts(store)).toEqual([]);

    await pass(2 * MINUTE);
    expect(newAlerts(store)).toHaveLength(1);
    expect(newAlerts(store)[0]?.call?.status).toBe('mocked');
    expect(caller.placeCall).toHaveBeenCalledTimes(1);

    await pass(10 * MINUTE);
    expect(newAlerts(store)).toHaveLength(1);
    expect(caller.placeCall).toHaveBeenCalledTimes(1);
  });

  it('duplicates nothing after a reload', async () => {
    const options = { seed: () => createSeedData(NOW) };
    const caller = spyCaller();
    const first = createLocalStorageStore(options);
    first.update(oneDueDose);
    vi.setSystemTime(NOW.getTime() + 5 * MINUTE);
    const view = renderWithStore(<AlertsRuntime caller={caller} />, { store: first });
    await pass();
    view.unmount();
    const saved = first.getState();

    const reloaded = createLocalStorageStore(options);
    renderWithStore(<AlertsRuntime caller={caller} />, { store: reloaded });
    await pass(MINUTE);
    expect(reloaded.getState()).toEqual(saved);
    expect(newAlerts(reloaded)).toHaveLength(1);
    expect(caller.placeCall).toHaveBeenCalledTimes(1);
  });

  it('places one call when two tabs run it', async () => {
    const listeners: ((event: StorageEvent) => void)[] = [];
    const events = {
      addEventListener: (_type: string, listener: unknown) =>
        void listeners.push(listener as (event: StorageEvent) => void),
      removeEventListener: () => {},
    };
    const openTab = () =>
      createLocalStorageStore({ events, seed: () => createSeedData(NOW) });
    const tabA = openTab();
    tabA.update(oneDueDose);
    const tabB = openTab();
    const caller = spyCaller();
    renderWithStore(<AlertsRuntime caller={caller} />, { store: tabA });
    renderWithStore(<AlertsRuntime caller={caller} />, { store: tabB });
    await pass();

    await pass(5 * MINUTE);
    listeners.forEach((listener) => listener({ key: null, storageArea: null } as StorageEvent));
    await pass();
    expect(newAlerts(tabA)).toHaveLength(1);
    expect(newAlerts(tabB)).toEqual(newAlerts(tabA));
    expect(caller.placeCall).toHaveBeenCalledTimes(1);
  });

  it('reacts to a red-flag check-in without waiting for the interval', async () => {
    const store = createTestStore({ now: NOW });
    const caller = spyCaller();
    renderWithStore(<AlertsRuntime caller={caller} intervalMs={60 * MINUTE} />, { store });
    await pass();

    act(() => redFlag(store));
    await pass();
    expect(newAlerts(store).map((alert) => alert.id)).toEqual([
      alertId('red_flag', 'checkin-new'),
    ]);
    expect(caller.placeCall).toHaveBeenCalledTimes(1);
    expect(caller.placeCall.mock.calls[0]?.[0].message).not.toMatch(/dizz|chest|fall/i);
  });

  it('writes nothing when there is nothing to do', async () => {
    const store = createTestStore({ now: NOW });
    const changed = vi.fn();
    store.subscribe(changed);
    renderWithStore(<AlertsRuntime />, { store });
    await pass(MINUTE);
    expect(changed).not.toHaveBeenCalled();
  });

  it('settles after acting instead of looping on its own changes', async () => {
    const store = createTestStore({ now: NOW });
    const changed = vi.fn();
    store.subscribe(changed);
    renderWithStore(<AlertsRuntime />, { store });
    await pass();
    act(() => redFlag(store));
    await pass(MINUTE);
    // The check-in, the alert with its claim, and the call result.
    expect(changed).toHaveBeenCalledTimes(3);
  });

  it('records a failed call and does not retry it', async () => {
    const store = createTestStore({ now: NOW });
    const caller = spyCaller({ placeCall: () => Promise.reject(new Error('network down')) });
    renderWithStore(<AlertsRuntime caller={caller} />, { store });
    act(() => redFlag(store));
    await pass(120 * MINUTE);

    const alert = store.getState().alerts.find((item) => item.sourceId === 'checkin-new');
    expect(alert?.call).toMatchObject({ status: 'failed' });
    expect(alert?.call?.detail).toMatch(/network down/);
    const calls = caller.placeCall.mock.calls.filter(([request]) => request.alertId === alert?.id);
    expect(calls).toHaveLength(1);
  });

  it('stops when unmounted', async () => {
    const store = createTestStore({ now: NOW, mutate: oneDueDose });
    const view = renderWithStore(<AlertsRuntime />, { store });
    await pass();
    view.unmount();
    await pass(10 * MINUTE);
    expect(newAlerts(store)).toEqual([]);
  });
});

describe('runAlertCycle', () => {
  it('attempts no call when nobody has a phone number', async () => {
    const store = createTestStore({
      now: NOW,
      mutate: (draft) => draft.users.forEach((user) => delete user.phone),
    });
    const caller = spyCaller();
    redFlag(store);
    await runAlertCycle(store, caller, NOW);
    expect(newAlerts(store)[0]?.call).toMatchObject({
      status: 'cooldown',
      detail: 'No linked family member has added a phone number.',
    });
    expect(caller.placeCall).not.toHaveBeenCalled();
  });

  it('places no call when the claim cannot be saved', async () => {
    const store = createTestStore({ now: NOW });
    redFlag(store);
    const failing: DataStore = {
      ...store,
      update: () => {
        throw new Error('storage full');
      },
    };
    const caller = spyCaller();
    await expect(runAlertCycle(failing, caller, NOW)).rejects.toThrow('storage full');
    expect(caller.placeCall).not.toHaveBeenCalled();
  });

  it('claims under a browser lock where one is available', async () => {
    const request = vi.fn(async (_name: string, task: () => Promise<unknown>) => task());
    vi.stubGlobal('navigator', { locks: { request } });
    const store = createTestStore({ now: NOW });
    redFlag(store);
    await runAlertCycle(store, mockCaller, NOW);
    expect(request).toHaveBeenCalledWith('vitalyn.alerts', expect.any(Function));
    expect(newAlerts(store)[0]?.call?.status).toBe('mocked');
  });
});
