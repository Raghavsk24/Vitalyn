// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { AGENTPHONE_CALLS_URL, placeAgentPhoneCall, toE164 } from './agentphone.ts';
import { CALL_MESSAGE, CALL_SYSTEM_PROMPT } from './message.ts';

const CREDENTIALS = { apiKey: 'fake-key-for-tests', agentId: 'agent-fake' };
const TO = '+12025550142';

const respond = (status: number, body: unknown = {}, headers: Record<string, string> = {}) =>
  vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status, headers }));

describe('toE164', () => {
  it.each([
    ['+1-202-555-0142', '+12025550142'],
    ['+1 (202) 555.0142', '+12025550142'],
    ['202-555-0142', null],
    ['+0 202 555 0142', null],
    ['+1202', null],
    ['+1234567890123456', null],
    ['+1202555abcd', null],
    ['', null],
  ])('reads %j as %j', (input, expected) => {
    expect(toE164(input)).toBe(expected);
  });
});

describe('placeAgentPhoneCall', () => {
  it('sends the documented request with the fixed message', async () => {
    const fetcher = respond(200, { id: 'call-1' });
    await expect(placeAgentPhoneCall(CREDENTIALS, TO, fetcher)).resolves.toEqual({
      ok: true,
      callId: 'call-1',
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe(AGENTPHONE_CALLS_URL);
    expect(url).toBe('https://api.agentphone.ai/v1/calls');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({
      Authorization: 'Bearer fake-key-for-tests',
      'Content-Type': 'application/json',
    });
    expect(JSON.parse(init?.body as string)).toEqual({
      agentId: 'agent-fake',
      toNumber: TO,
      initialGreeting: CALL_MESSAGE,
      systemPrompt: CALL_SYSTEM_PROMPT,
    });
  });

  it('accepts a success without a readable body', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => new Response('', { status: 200 }));
    await expect(placeAgentPhoneCall(CREDENTIALS, TO, fetcher)).resolves.toEqual({ ok: true });
  });

  it.each([
    [402, 'funding_required'],
    [409, 'number_unavailable'],
    [429, 'rate_limited'],
    [400, 'invalid_request'],
    [422, 'invalid_request'],
    [401, 'not_authorized'],
    [403, 'not_authorized'],
    [404, 'rejected'],
    [500, 'outcome_unknown'],
    [503, 'outcome_unknown'],
  ])('reports status %i as %s after a single attempt', async (status, reason) => {
    const fetcher = respond(status, { detail: 'Made-up provider text.' });
    await expect(placeAgentPhoneCall(CREDENTIALS, TO, fetcher)).resolves.toEqual({
      ok: false,
      reason,
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it.each([409, 429])('passes on Retry-After with a %i and does not resend', async (status) => {
    const fetcher = respond(status, {}, { 'Retry-After': '20' });
    await expect(placeAgentPhoneCall(CREDENTIALS, TO, fetcher)).resolves.toMatchObject({
      ok: false,
      retryAfterSeconds: 20,
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('treats a network error or timeout as unknown and does not resend', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => {
      throw new Error('timed out');
    });
    await expect(placeAgentPhoneCall(CREDENTIALS, TO, fetcher)).resolves.toEqual({
      ok: false,
      reason: 'outcome_unknown',
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
