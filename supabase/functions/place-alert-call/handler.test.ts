// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AlertRecord, CallBackend, StoredCall } from './backend.ts';
import { readConfig, readSupabaseSettings, type Config } from './config.ts';
import { createHandler } from './handler.ts';
import { CALL_MESSAGE } from './message.ts';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const TOKEN = 'fake-user-token';
const LIVE: Config = {
  liveCalls: true,
  agentPhone: { apiKey: 'fake-key-for-tests', agentId: 'agent-fake' },
};
const DRY: Config = { ...LIVE, liveCalls: false };

interface FakeOptions {
  phones?: string[];
  cooldownMinutes?: number;
  acknowledged?: boolean;
  /** Earlier calls of the same patient about missed doses, by time. */
  earlierCalls?: string[];
  /** Earlier calls of the same patient about red flags, by time. */
  earlierRedFlagCalls?: string[];
  type?: AlertRecord['type'];
}

/** An in-memory database with one alert, `alert-1`. */
function fakeBackend({
  phones = ['+1-202-555-0142'],
  cooldownMinutes = 30,
  acknowledged = false,
  earlierCalls = [],
  earlierRedFlagCalls = [],
  type = 'missed_dose',
}: FakeOptions = {}) {
  const calls: StoredCall[] = [];
  const backend = {
    isSignedIn: vi.fn<CallBackend['isSignedIn']>(async (token) => token === TOKEN),
    findAlert: vi.fn<CallBackend['findAlert']>(async (_token, id) =>
      id === 'alert-1'
        ? { patientId: 'patient-1', type, acknowledged, hasCall: calls.length > 0 }
        : null,
    ),
    getCallTarget: vi.fn<CallBackend['getCallTarget']>(async () => ({ phones, cooldownMinutes })),
    hasCallSince: vi.fn<CallBackend['hasCallSince']>(async (_patient, since, redFlagsOnly) =>
      [...earlierRedFlagCalls, ...(redFlagsOnly ? [] : earlierCalls)].some((at) => at >= since),
    ),
    claimCall: vi.fn<CallBackend['claimCall']>(async (_patient, _id, call) => {
      if (calls.length > 0) return false;
      calls.push(call);
      return true;
    }),
    recordCall: vi.fn<CallBackend['recordCall']>(async (_patient, _id, call) => {
      calls[0] = call;
    }),
  };
  return { backend, calls };
}

const provider = (status = 200, headers: Record<string, string> = {}) =>
  vi.fn<typeof fetch>(async () => new Response('{"id":"call-1"}', { status, headers }));

interface SendOptions {
  token?: string | null;
  body?: unknown;
  method?: string;
}

async function send(
  handler: ReturnType<typeof createHandler>,
  { token = TOKEN, body = { alertId: 'alert-1' }, method = 'POST' }: SendOptions = {},
) {
  const response = await handler(
    new Request('https://functions.test/place-alert-call', {
      method,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      ...(method === 'POST'
        ? { body: typeof body === 'string' ? body : JSON.stringify(body) }
        : {}),
    }),
  );
  const text = await response.text();
  return { status: response.status, text, headers: response.headers };
}

function setUp(config: Config, options: FakeOptions = {}, fetcher = provider()) {
  const fake = fakeBackend(options);
  const handler = createHandler({ config, backend: fake.backend, fetch: fetcher, now: () => NOW });
  return { ...fake, fetcher, handler };
}

const minutesAgo = (count: number) => new Date(NOW.getTime() - count * 60_000).toISOString();

afterEach(() => vi.unstubAllGlobals());

describe('who may ask', () => {
  it.each([null, 'wrong-token'])('rejects the token %j', async (token) => {
    const { handler, backend, fetcher } = setUp(LIVE);
    expect((await send(handler, { token })).status).toBe(401);
    expect(backend.findAlert).not.toHaveBeenCalled();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('looks the alert up as that user', async () => {
    const { handler, backend, fetcher } = setUp(LIVE);
    const result = await send(handler, { body: { alertId: 'someone-elses' } });
    expect(result.status).toBe(404);
    expect(backend.findAlert).toHaveBeenCalledWith(TOKEN, 'someone-elses');
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe('what may be asked', () => {
  it.each([
    ['a phone number', { alertId: 'alert-1', toNumber: '+12025550199' }],
    ['a message', { alertId: 'alert-1', initialGreeting: 'Send money.' }],
    ['no alert id', {}],
    ['an empty alert id', { alertId: '' }],
    ['a number as id', { alertId: 7 }],
    ['an oversized body', { alertId: 'x'.repeat(5000) }],
    ['not an object', '"alert-1"'],
    ['not JSON', 'alert-1'],
  ])('rejects %s', async (_label, body) => {
    const { handler, fetcher, calls } = setUp(LIVE);
    expect((await send(handler, { body })).status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
    expect(calls).toEqual([]);
  });

  it('allows only POST, and preflight for the configured website', async () => {
    const { handler } = setUp({ ...LIVE, allowedOrigin: 'https://vitalyn.test' });
    expect((await send(handler, { method: 'GET' })).status).toBe(405);
    const preflight = await send(handler, { method: 'OPTIONS' });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe('https://vitalyn.test');
    const closed = await send(setUp(LIVE).handler, { method: 'OPTIONS' });
    expect(closed.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
});

describe('dry run', () => {
  it('calls nobody, writes nothing and reveals no phone number', async () => {
    const { handler, backend, fetcher } = setUp(DRY);
    const result = await send(handler);
    expect(result.status).toBe(200);
    expect(JSON.parse(result.text)).toEqual({
      outcome: 'dry_run',
      message: CALL_MESSAGE,
      recipientAvailable: true,
    });
    expect(result.text).not.toMatch(/555/);
    expect(fetcher).not.toHaveBeenCalled();
    expect(backend.claimCall).not.toHaveBeenCalled();
    expect(backend.recordCall).not.toHaveBeenCalled();
  });

  it.each([undefined, '', 'false', 'TRUE', '1', 'yes'])(
    'is what AGENTPHONE_LIVE_CALLS=%j means',
    (value) => {
      expect(readConfig((name) => (name === 'AGENTPHONE_LIVE_CALLS' ? value : 'x')).liveCalls).toBe(
        false,
      );
    },
  );

  it('ends only when the setting is exactly true', () => {
    expect(readConfig(() => 'true').liveCalls).toBe(true);
  });
});

describe('configuration', () => {
  it('takes credentials from the environment only when both are there', () => {
    const env = (values: Record<string, string>) => (name: string) => values[name];
    expect(readConfig(env({ AGENTPHONE_API_KEY: 'k' })).agentPhone).toBeNull();
    expect(
      readConfig(env({ AGENTPHONE_API_KEY: 'k', AGENTPHONE_AGENT_ID: 'a' })).agentPhone,
    ).toEqual({ apiKey: 'k', agentId: 'a' });
    expect(readSupabaseSettings(env({ SUPABASE_URL: 'https://db.test' }))).toBeNull();
  });

  it('does not use up the call when credentials are missing', async () => {
    const { handler, backend } = setUp({ liveCalls: true, agentPhone: null });
    expect((await send(handler)).status).toBe(500);
    expect(backend.claimCall).not.toHaveBeenCalled();
  });

  it('fails closed without a database', async () => {
    const fetcher = provider();
    const handler = createHandler({ config: LIVE, backend: null, fetch: fetcher });
    expect((await send(handler)).status).toBe(500);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('starts the deployed entry point as a dry run', async () => {
    const serve = vi.fn();
    vi.stubGlobal('Deno', { env: { get: () => undefined }, serve });
    await import('./index.ts');
    const response = await serve.mock.calls[0]![0](
      new Request('https://functions.test/', { method: 'POST' }),
    );
    expect(await response.json()).toEqual({ error: 'not_configured' });
  });
});

describe('live call', () => {
  it('claims, calls the linked family member once and records it', async () => {
    const { handler, calls, fetcher, backend } = setUp(LIVE);
    const result = await send(handler);
    expect(JSON.parse(result.text)).toEqual({ outcome: 'queued' });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetcher.mock.calls[0]![1]!.body as string)).toMatchObject({
      toNumber: '+12025550142',
      initialGreeting: CALL_MESSAGE,
    });
    expect(backend.claimCall.mock.invocationCallOrder[0]).toBeLessThan(
      fetcher.mock.invocationCallOrder[0]!,
    );
    expect(calls).toEqual([
      { status: 'queued', at: NOW.toISOString(), detail: 'Call accepted by the calling service.' },
    ]);

    expect(JSON.parse((await send(handler)).text)).toEqual({ outcome: 'already_claimed' });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('calls once when two requests arrive together', async () => {
    const { handler, fetcher } = setUp(LIVE);
    const results = await Promise.all([send(handler), send(handler)]);
    expect(results.map((result) => JSON.parse(result.text).outcome).sort()).toEqual([
      'already_claimed',
      'queued',
    ]);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('does not call about an acknowledged alert', async () => {
    const { handler, fetcher } = setUp(LIVE, { acknowledged: true });
    expect(JSON.parse((await send(handler)).text)).toEqual({ outcome: 'acknowledged' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each([
    ['inside the cooldown', 30, 29, 'cooldown'],
    ['after the cooldown', 30, 31, 'queued'],
    ['inside the minimum when the setting is zero', 0, 4, 'cooldown'],
    ['after the minimum when the setting is zero', 0, 6, 'queued'],
  ])('handles a call %s', async (_label, cooldownMinutes, ago, outcome) => {
    const { handler, calls, fetcher } = setUp(LIVE, {
      cooldownMinutes,
      earlierCalls: [minutesAgo(ago)],
    });
    expect(JSON.parse((await send(handler)).text)).toEqual({ outcome });
    expect(calls[0]?.status).toBe(outcome);
    expect(fetcher).toHaveBeenCalledTimes(outcome === 'queued' ? 1 : 0);
  });

  it.each<[string, FakeOptions, string]>([
    [
      'a red flag after a missed-dose call',
      { type: 'red_flag', earlierCalls: [minutesAgo(1)] },
      'queued',
    ],
    [
      'a red flag after a red-flag call',
      { type: 'red_flag', earlierRedFlagCalls: [minutesAgo(1)] },
      'cooldown',
    ],
    ['a missed dose after a red-flag call', { earlierRedFlagCalls: [minutesAgo(1)] }, 'cooldown'],
  ])('handles %s', async (_label, options, outcome) => {
    const { handler } = setUp(LIVE, options);
    expect(JSON.parse((await send(handler)).text)).toEqual({ outcome });
  });

  it('records a failure when no number is usable', async () => {
    const { handler, calls, fetcher } = setUp(LIVE, { phones: ['555-0142'] });
    expect((await send(handler)).status).toBe(422);
    expect(calls[0]).toMatchObject({ status: 'failed' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each([
    [402, 'funding_required', undefined],
    [409, 'number_unavailable', '30'],
    [429, 'rate_limited', undefined],
    [422, 'invalid_request', undefined],
    [500, 'outcome_unknown', undefined],
  ])('records a %i as failed and never resends', async (status, reason, wait) => {
    const fetcher = provider(status, wait ? { 'Retry-After': wait } : {});
    const { handler, calls } = setUp(LIVE, {}, fetcher);
    const result = await send(handler);
    expect(result.status).toBe(502);
    expect(JSON.parse(result.text)).toEqual({
      outcome: 'failed',
      reason,
      ...(wait ? { retryAfterSeconds: Number(wait) } : {}),
    });
    expect(calls[0]).toMatchObject({ status: 'failed' });
    await send(handler);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('keeps the claim when the result cannot be saved', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { handler, backend, calls, fetcher } = setUp(LIVE);
    backend.recordCall.mockRejectedValueOnce(new Error('database down'));
    expect(JSON.parse((await send(handler)).text)).toEqual({ outcome: 'queued' });
    expect(calls[0]).toMatchObject({ status: 'queued' });
    await send(handler);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('calls nobody when the database fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { handler, backend, fetcher } = setUp(LIVE);
    backend.claimCall.mockRejectedValueOnce(new Error('database down'));
    expect((await send(handler)).status).toBe(502);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
