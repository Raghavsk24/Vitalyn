import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { alertId, SEED_IDS, type AppData } from '../../data';
import { createTestStore, renderWithStore } from '../../data/testing';
import { AlertsRuntime } from './AlertsRuntime';
import { readAnswer, type CallService } from './callService';
import { mockCaller } from './caller';

const NOW = new Date(2026, 2, 10, 10, 0, 0);

const withServerAlert = (draft: AppData) => {
  draft.alerts = [
    {
      id: alertId('missed_dose', 'dose-x'),
      type: 'missed_dose',
      sourceId: 'dose-x',
      createdAt: NOW.toISOString(),
      message: 'A made-up dose was missed.',
    },
  ];
};

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => vi.useRealTimers());

describe('readAnswer', () => {
  it('reads the function outcomes and marks unreachable ones for retry', () => {
    expect(readAnswer({ status: 200, body: { outcome: 'queued' } })).toEqual({ outcome: 'queued', retry: false });
    expect(readAnswer({ status: 502, body: { outcome: 'failed', reason: 'x' } }).retry).toBe(false);
    expect(readAnswer({ status: 502, body: { error: 'backend_unavailable' } }).retry).toBe(true);
    expect(readAnswer({ status: 401, body: { error: 'unauthenticated' } }).retry).toBe(true);
    expect(readAnswer({ status: 404, body: { error: 'alert_not_found' } }).retry).toBe(false);
  });
});

describe('AlertsRuntime with the call service', () => {
  it('sends the alert once, writes nothing, and never uses the mock caller', async () => {
    const service = vi.fn<CallService>(async () => ({ status: 200, body: { outcome: 'dry_run' } }));
    const place = vi.spyOn(mockCaller, 'placeCall');
    const store = createTestStore({ now: NOW, mutate: withServerAlert });
    const before = store.getState();
    renderWithStore(<AlertsRuntime service={service} intervalMs={1000} />, { store, userId: SEED_IDS.patient });
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(service).toHaveBeenCalledTimes(1);
    expect(service).toHaveBeenCalledWith(alertId('missed_dose', 'dose-x'));
    expect(place).not.toHaveBeenCalled();
    expect(store.getState()).toBe(before);
  });

  it('asks again after the service could not be reached', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const service = vi
      .fn<CallService>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ status: 200, body: { outcome: 'queued' } });
    const store = createTestStore({ now: NOW, mutate: withServerAlert });
    renderWithStore(<AlertsRuntime service={service} intervalMs={1000} />, { store, userId: SEED_IDS.patient });
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(service).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(5 * 60_000 + 2000));
    expect(service).toHaveBeenCalledTimes(2);
  });
});
