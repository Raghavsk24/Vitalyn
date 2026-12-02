// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { createSupabaseBackend } from './supabaseBackend.ts';

const SETTINGS = {
  url: 'https://db.test/',
  anonKey: 'fake-anon-key',
  serviceRoleKey: 'fake-service-key',
};
const CALL = { status: 'queued', at: '2026-03-10T12:00:00.000Z', detail: 'Requested.' } as const;

/** A fake fetch that answers by table name and remembers each request. */
function fakeRest(answers: Record<string, unknown>, status = 200) {
  const seen: { url: URL; init: RequestInit }[] = [];
  const fetcher: typeof fetch = vi.fn(async (input, init = {}) => {
    const url = new URL(String(input));
    seen.push({ url, init });
    const name = url.pathname.split('/').pop()!;
    return new Response(JSON.stringify(answers[name] ?? []), { status });
  });
  return { seen, backend: createSupabaseBackend(SETTINGS, fetcher) };
}

const headers = (init: RequestInit) => init.headers as Record<string, string>;
const query = (url: URL) => Object.fromEntries(url.searchParams);

describe('sign-in and access', () => {
  it('checks the token with the auth service', async () => {
    const { backend, seen } = fakeRest({ user: { id: 'user-1' } });
    await expect(backend.isSignedIn('user-token')).resolves.toBe(true);
    expect(seen[0]?.url.href).toBe('https://db.test/auth/v1/user');
    expect(headers(seen[0]!.init)).toEqual({
      apikey: 'fake-anon-key',
      Authorization: 'Bearer user-token',
    });
  });

  it('rejects a bad token and does not mistake an outage for one', async () => {
    await expect(fakeRest({}, 401).backend.isSignedIn('bad')).resolves.toBe(false);
    await expect(fakeRest({}, 500).backend.isSignedIn('any')).rejects.toThrow('500');
  });

  it('reads the alert with the user token, so row-level security applies', async () => {
    const { backend, seen } = fakeRest({
      alerts: [{ patient_id: 'patient-1', type: 'red_flag', acknowledged_at: null, call: null }],
    });
    await expect(backend.findAlert('user-token', 'alert:red_flag:c1')).resolves.toEqual({
      patientId: 'patient-1',
      type: 'red_flag',
      acknowledged: false,
      hasCall: false,
    });
    expect(query(seen[0]!.url).id).toBe('eq.alert:red_flag:c1');
    expect(headers(seen[0]!.init).Authorization).toBe('Bearer user-token');
    expect(JSON.stringify(headers(seen[0]!.init))).not.toContain('fake-service-key');
  });

  it.each([
    ['no alert', []],
    ['an ambiguous id', [{ patient_id: 'a' }, { patient_id: 'b' }]],
  ])('finds nothing for %s', async (_label, alerts) => {
    await expect(fakeRest({ alerts }).backend.findAlert('t', 'id')).resolves.toBeNull();
  });
});

describe('call data', () => {
  it('finds the linked family numbers in link order and the cooldown', async () => {
    const { backend } = fakeRest({
      care_links: [{ family_id: 'f1' }, { family_id: 'f2' }, { family_id: 'f3' }],
      profiles: [
        { id: 'f2', phone: '+12025550102' },
        { id: 'f1', phone: '+12025550101' },
        { id: 'f3', phone: null },
      ],
      settings: [{ call_cooldown_minutes: 45 }],
    });
    await expect(backend.getCallTarget('patient-1')).resolves.toEqual({
      phones: ['+12025550101', '+12025550102'],
      cooldownMinutes: 45,
    });
  });

  it('has defaults when nothing is stored', async () => {
    const { backend, seen } = fakeRest({});
    await expect(backend.getCallTarget('patient-1')).resolves.toEqual({
      phones: [],
      cooldownMinutes: 30,
    });
    expect(seen.map(({ url }) => url.pathname)).not.toContain('/rest/v1/profiles');
  });

  it('looks for recent calls of that patient only', async () => {
    const { backend, seen } = fakeRest({ alerts: [{ id: 'a' }] });
    await expect(backend.hasCallSince('patient-1', CALL.at, false)).resolves.toBe(true);
    expect(query(seen[0]!.url)).toMatchObject({
      patient_id: 'eq.patient-1',
      'call->>status': 'in.(queued,failed)',
      'call->>at': `gte.${CALL.at}`,
    });
    expect(query(seen[0]!.url).type).toBeUndefined();
  });

  it('can count red-flag calls only', async () => {
    const { backend, seen } = fakeRest({});
    await backend.hasCallSince('patient-1', CALL.at, true);
    expect(query(seen[0]!.url).type).toBe('eq.red_flag');
  });

  it.each([
    [[{ id: 'a' }], true],
    [[], false],
  ])('claims only an alert without a call (%j)', async (rows, won) => {
    const { backend, seen } = fakeRest({ alerts: rows });
    await expect(backend.claimCall('patient-1', 'a', CALL)).resolves.toBe(won);
    expect(seen[0]?.init.method).toBe('PATCH');
    expect(query(seen[0]!.url)).toEqual({
      patient_id: 'eq.patient-1',
      id: 'eq.a',
      call: 'is.null',
      acknowledged_at: 'is.null',
    });
    expect(JSON.parse(seen[0]!.init.body as string)).toEqual({ call: CALL });
    expect(headers(seen[0]!.init).Prefer).toBe('return=representation');
  });

  it('records a result only over its own claim', async () => {
    const { backend, seen } = fakeRest({});
    await backend.recordCall('patient-1', 'a', { ...CALL, status: 'failed' });
    expect(query(seen[0]!.url)).toMatchObject({
      'call->>status': 'eq.queued',
      'call->>at': `eq.${CALL.at}`,
    });
  });

  it('throws when the database refuses', async () => {
    await expect(fakeRest({}, 403).backend.claimCall('p', 'a', CALL)).rejects.toThrow('403');
  });
});
