import { describe, expect, it } from 'vitest';
import { createSeedData, type Alert, type AlertCall, type AppData } from '../../data';
import { claimCalls, recordCallResult } from './callPolicy';
import { CALL_MESSAGE, findRecipient, mockCaller } from './caller';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const minutes = (count: number) => new Date(NOW.getTime() + count * 60_000).toISOString();

const alert = (id: string, overrides: Partial<Alert> = {}): Alert => ({
  id,
  type: 'missed_dose',
  sourceId: id,
  createdAt: minutes(0),
  message: 'Made-up alert.',
  ...overrides,
});

const call = (status: AlertCall['status'], agoMinutes: number): AlertCall => ({
  status,
  at: minutes(-agoMinutes),
});

function data(alerts: Alert[], cooldown = 30): AppData {
  const seed = createSeedData(NOW);
  return { ...seed, alerts, settings: { ...seed.settings, callCooldownMinutes: cooldown } };
}

const statuses = (draft: AppData) =>
  Object.fromEntries(draft.alerts.map((item) => [item.id, item.call?.status]));

describe('claimCalls', () => {
  it('claims a new alert exactly once', () => {
    const draft = data([alert('a')]);
    expect(claimCalls(draft, NOW)).toEqual([{ alertId: 'a', at: NOW.toISOString() }]);
    expect(draft.alerts[0]?.call?.status).toBe('queued');
    expect(claimCalls(draft, new Date(minutes(600)))).toEqual([]);
  });

  it('never calls again for an alert whose call failed', () => {
    const draft = data([alert('a', { call: call('failed', 600) })]);
    expect(claimCalls(draft, NOW)).toEqual([]);
    expect(statuses(draft)).toEqual({ a: 'failed' });
  });

  it('claims one of several simultaneous alerts, preferring a red flag', () => {
    const draft = data([alert('a'), alert('b'), alert('z', { type: 'red_flag' })]);
    expect(claimCalls(draft, NOW).map((claim) => claim.alertId)).toEqual(['z']);
    expect(statuses(draft)).toEqual({ a: 'cooldown', b: 'cooldown', z: 'queued' });
  });

  it.each(['mocked', 'queued', 'failed'] as const)(
    'holds back during the cooldown after a %s call',
    (status) => {
      const draft = data([alert('old', { call: call(status, 29) }), alert('new')]);
      expect(claimCalls(draft, NOW)).toEqual([]);
      expect(draft.alerts[1]?.call).toMatchObject({ status: 'cooldown' });
      expect(draft.alerts[1]?.call?.detail).toMatch(/less than 30 minutes/);
    },
  );

  it('calls for a red flag during the cooldown after a missed-dose call', () => {
    const draft = data([
      alert('old', { call: call('mocked', 1) }),
      alert('new', { type: 'red_flag' }),
    ]);
    expect(claimCalls(draft, NOW).map((claim) => claim.alertId)).toEqual(['new']);
  });

  it.each(['red_flag', 'missed_dose'] as const)(
    'holds back a %s alert during the cooldown after a red-flag call',
    (type) => {
      const draft = data([
        alert('old', { type: 'red_flag', call: call('mocked', 1) }),
        alert('new', { type }),
      ]);
      expect(claimCalls(draft, NOW)).toEqual([]);
      expect(statuses(draft).new).toBe('cooldown');
    },
  );

  it('calls again once the cooldown has passed', () => {
    const draft = data([alert('old', { call: call('mocked', 30) }), alert('new')]);
    expect(claimCalls(draft, NOW).map((claim) => claim.alertId)).toEqual(['new']);
  });

  it('does not let a held-back alert extend the cooldown', () => {
    const draft = data([
      alert('old', { call: call('mocked', 45) }),
      alert('held', { call: call('cooldown', 1) }),
      alert('new'),
    ]);
    expect(claimCalls(draft, NOW).map((claim) => claim.alertId)).toEqual(['new']);
    expect(statuses(draft).held).toBe('cooldown');
  });

  it('calls for every alert when the cooldown is off', () => {
    const draft = data([alert('a'), alert('b')], 0);
    expect(claimCalls(draft, NOW)).toHaveLength(2);
  });

  it('does not call for an acknowledged alert', () => {
    const draft = data([alert('a', { acknowledgedAt: minutes(-1) })]);
    expect(claimCalls(draft, NOW)).toEqual([]);
    expect(draft.alerts[0]?.call).toBeUndefined();
  });
});

describe('recordCallResult', () => {
  it('replaces the claim with the result and keeps the claim time', () => {
    const draft = data([alert('a')]);
    const [claim] = claimCalls(draft, NOW);
    recordCallResult(draft, claim!, { status: 'failed', detail: 'Line busy.' });
    expect(draft.alerts[0]?.call).toEqual({
      status: 'failed',
      detail: 'Line busy.',
      at: NOW.toISOString(),
    });
  });

  it('leaves a record it did not claim alone', () => {
    const existing = call('mocked', 10);
    const draft = data([alert('a', { call: existing })]);
    recordCallResult(draft, { alertId: 'a', at: NOW.toISOString() }, { status: 'failed' });
    recordCallResult(draft, { alertId: 'gone', at: NOW.toISOString() }, { status: 'failed' });
    expect(draft.alerts).toEqual([alert('a', { call: existing })]);
  });
});

describe('calling', () => {
  it('says only that the dashboard should be opened', () => {
    expect(CALL_MESSAGE).toMatch(/automated call/i);
    expect(CALL_MESSAGE).toMatch(/dashboard/i);
    expect(CALL_MESSAGE).toMatch(/not an emergency service/i);
    expect(CALL_MESSAGE).not.toMatch(/dose|pill|tablet|medic|missed|fall|dizz|chest|health|rose/i);
  });

  it('is mocked in the website', async () => {
    const result = await mockCaller.placeCall({
      alertId: 'a',
      recipient: { name: 'Daniel Sample', phone: '+1-202-555-0142' },
      message: CALL_MESSAGE,
    });
    expect(result).toEqual({
      status: 'mocked',
      detail: 'Mocked call to Daniel Sample. No real call was placed.',
    });
  });

  it('calls the linked family member', () => {
    const { users } = createSeedData(NOW);
    expect(findRecipient(users)).toEqual({ name: 'Daniel Sample', phone: '+1-202-555-0142' });
    expect(findRecipient(users.map((user) => ({ ...user, phone: ' ' })))).toBeNull();
    expect(findRecipient(users.filter((user) => user.role === 'family'))).toBeNull();
  });
});
