/**
 * Places the phone call for one alert.
 *
 * Request: `POST` with `Authorization: Bearer <user access token>` and the body
 * `{ "alertId": "..." }`. The client chooses nothing else: the recipient is
 * looked up from the alert's patient and the message is fixed.
 */
import { FAILURE_DETAILS, placeAgentPhoneCall, toE164 } from './agentphone.ts';
import type { CallBackend, StoredCall } from './backend.ts';
import type { Config } from './config.ts';
import { CALL_MESSAGE } from './message.ts';

/** Applies even if the patient's settings ask for less. */
export const MIN_COOLDOWN_MINUTES = 5;
const MAX_BODY_LENGTH = 2000;
const MAX_ID_LENGTH = 500;

export interface HandlerDependencies {
  config: Config;
  /** `null` when the database is not configured. */
  backend: CallBackend | null;
  fetch: typeof fetch;
  now?: () => Date;
}

type Body = Record<string, string | number | boolean>;

async function readAlertId(request: Request): Promise<string | null> {
  const text = await request.text();
  if (text.length > MAX_BODY_LENGTH) return null;
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof body !== 'object' || body === null) return null;
  // Anything extra, such as a number or a message, rejects the whole request.
  if (Object.keys(body).join() !== 'alertId') return null;
  const { alertId } = body as { alertId: unknown };
  return typeof alertId === 'string' && alertId && alertId.length <= MAX_ID_LENGTH ? alertId : null;
}

export function createHandler({
  config,
  backend,
  fetch: fetcher,
  now = () => new Date(),
}: HandlerDependencies): (request: Request) => Promise<Response> {
  const cors: Record<string, string> = config.allowedOrigin
    ? {
        'Access-Control-Allow-Origin': config.allowedOrigin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
        Vary: 'Origin',
      }
    : {};

  const reply = (status: number, body: Body) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });

  async function handle(request: Request, database: CallBackend): Promise<Response> {
    const token = /^Bearer ([^\s]+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
    if (!token || !(await database.isSignedIn(token))) {
      return reply(401, { error: 'unauthenticated' });
    }
    const alertId = await readAlertId(request);
    if (!alertId) return reply(400, { error: 'invalid_request' });

    const alert = await database.findAlert(token, alertId);
    if (!alert) return reply(404, { error: 'alert_not_found' });
    if (alert.acknowledged) return reply(200, { outcome: 'acknowledged' });
    if (alert.hasCall) return reply(200, { outcome: 'already_claimed' });

    const { patientId } = alert;
    const target = await database.getCallTarget(patientId);
    const toNumber = target.phones.map(toE164).find((phone) => phone !== null);

    if (!config.liveCalls) {
      return reply(200, {
        outcome: 'dry_run',
        message: CALL_MESSAGE,
        recipientAvailable: toNumber !== undefined,
      });
    }
    // Checked before claiming, so a missing secret does not use up the alert's call.
    if (!config.agentPhone) return reply(500, { error: 'not_configured' });

    const at = now();
    const call = (status: StoredCall['status'], detail: string): StoredCall => ({
      status,
      at: at.toISOString(),
      detail,
    });
    const claim = (record: StoredCall) => database.claimCall(patientId, alertId, record);
    const alreadyClaimed = () => reply(200, { outcome: 'already_claimed' });

    const cooldown = Math.max(target.cooldownMinutes, MIN_COOLDOWN_MINUTES);
    const since = new Date(at.getTime() - cooldown * 60_000).toISOString();
    // A red flag is not held back by calls about missed doses.
    if (await database.hasCallSince(patientId, since, alert.type === 'red_flag')) {
      const held = call(
        'cooldown',
        `No call: another call was requested in the last ${cooldown} minutes.`,
      );
      return (await claim(held)) ? reply(200, { outcome: 'cooldown' }) : alreadyClaimed();
    }

    if (!(await claim(call('queued', 'Call requested; no result recorded yet.')))) {
      return alreadyClaimed();
    }

    const result = toNumber
      ? await placeAgentPhoneCall(config.agentPhone, toNumber, fetcher)
      : null;
    const record = !result
      ? call('failed', 'No call: no family member has a valid phone number.')
      : result.ok
        ? call('queued', 'Call accepted by the calling service.')
        : call(
            'failed',
            `The call failed and will not be retried. ${FAILURE_DETAILS[result.reason]}`,
          );
    try {
      await database.recordCall(patientId, alertId, record);
    } catch (error) {
      // The claim stays in place, so the alert is not called again.
      console.error('Could not record the call result.', error);
    }

    if (!result) return reply(422, { outcome: 'failed', reason: 'no_recipient' });
    if (result.ok) return reply(200, { outcome: 'queued' });
    return reply(502, {
      outcome: 'failed',
      reason: result.reason,
      ...(result.retryAfterSeconds === undefined
        ? {}
        : { retryAfterSeconds: result.retryAfterSeconds }),
    });
  }

  return async (request) => {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return reply(405, { error: 'method_not_allowed' });
    if (!backend) return reply(500, { error: 'not_configured' });
    try {
      return await handle(request, backend);
    } catch (error) {
      console.error('place-alert-call failed.', error);
      return reply(502, { error: 'backend_unavailable' });
    }
  };
}
