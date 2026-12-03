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
  it('asks the database for the recipient with the service key', async () => {
    const { backend, seen } = fakeRest({ call_recipient: '+12025550101' });
    await expect(backend.getRecipient('patient-1')).resolves.toBe('+12025550101');
    expect(seen[0]?.url.pathname).toBe('/rest/v1/rpc/call_recipient');
    expect(headers(seen[0]!.init).Authorization).toBe('Bearer fake-service-key');
  });

  it('claims through the database function', async () => {
    const claim = { outcome: 'claimed', at: CALL.at, phone: '+12025550101' };
    const { backend, seen } = fakeRest({ claim_alert_call: claim });
    await expect(backend.claimCall('patient-1', 'a')).resolves.toEqual(claim);
    expect(seen[0]?.init.method).toBe('POST');
    expect(JSON.parse(seen[0]!.init.body as string)).toEqual({
      p_patient: 'patient-1',
      p_alert_id: 'a',
    });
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
    await expect(fakeRest({}, 403).backend.claimCall('p', 'a')).rejects.toThrow('403');
  });
});
