/**
 * The one AgentPhone request this function makes.
 * https://docs.agentphone.ai/documentation/guides/calls
 *
 * Nothing here retries. The API has no idempotency key, so sending a request
 * again can ring someone twice.
 */
import { CALL_MESSAGE, CALL_SYSTEM_PROMPT } from './message.ts';

export const AGENTPHONE_CALLS_URL = 'https://api.agentphone.ai/v1/calls';
const TIMEOUT_MS = 10_000;

export interface AgentPhoneCredentials {
  apiKey: string;
  agentId: string;
}

export type FailureReason =
  | 'funding_required'
  | 'number_unavailable'
  | 'rate_limited'
  | 'invalid_request'
  | 'not_authorized'
  | 'rejected'
  | 'outcome_unknown';

export type PlaceCallResult =
  | { ok: true; callId?: string }
  | { ok: false; reason: FailureReason; retryAfterSeconds?: number };

/** Safe to store and show: never contains anything AgentPhone sent back. */
export const FAILURE_DETAILS: Record<FailureReason, string> = {
  funding_required: 'The calling account needs funding.',
  number_unavailable: 'The calling number was busy or not ready.',
  rate_limited: 'Too many calls were in progress.',
  invalid_request: 'The request was rejected, for example an unsupported phone number.',
  not_authorized: 'The calling account rejected the credentials.',
  rejected: 'The calling service refused the request.',
  outcome_unknown: 'No clear answer from the calling service; the phone may or may not ring.',
};

/** `+` and 7 to 15 digits, ignoring common separators. `null` if it is not that. */
export function toE164(phone: string): string | null {
  const compact = phone.replace(/[\s().-]/g, '');
  return /^\+[1-9]\d{6,14}$/.test(compact) ? compact : null;
}

function reasonFor(status: number): FailureReason {
  if (status === 402) return 'funding_required';
  if (status === 409) return 'number_unavailable';
  if (status === 429) return 'rate_limited';
  if (status === 400 || status === 422) return 'invalid_request';
  if (status === 401 || status === 403) return 'not_authorized';
  // After a server error the call may still have been created.
  if (status >= 500) return 'outcome_unknown';
  return 'rejected';
}

function retryAfter(response: Response): number | undefined {
  const value = response.headers.get('Retry-After')?.trim();
  return value && /^\d+$/.test(value) ? Number(value) : undefined;
}

export async function placeAgentPhoneCall(
  { apiKey, agentId }: AgentPhoneCredentials,
  toNumber: string,
  fetcher: typeof fetch,
): Promise<PlaceCallResult> {
  let response: Response;
  try {
    response = await fetcher(AGENTPHONE_CALLS_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId,
        toNumber,
        initialGreeting: CALL_MESSAGE,
        systemPrompt: CALL_SYSTEM_PROMPT,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return { ok: false, reason: 'outcome_unknown' };
  }

  if (!response.ok) {
    const seconds = retryAfter(response);
    return {
      ok: false,
      reason: reasonFor(response.status),
      ...(seconds === undefined ? {} : { retryAfterSeconds: seconds }),
    };
  }

  // The success body is not documented, so the call id is optional.
  const body: unknown = await response.json().catch(() => null);
  const id = (body as { id?: unknown } | null)?.id;
  return { ok: true, ...(typeof id === 'string' ? { callId: id } : {}) };
}
