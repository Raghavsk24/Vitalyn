/**
 * When a phone call may be placed:
 * - at most one call per alert: once an alert has a `call` record, whatever its
 *   status, it is never called again, so failures cannot loop;
 * - no two calls within `settings.callCooldownMinutes`, except that a red flag
 *   waits only for earlier red-flag calls; an alert raised during the cooldown
 *   is recorded as such and is not called later;
 * - nothing for an alert that was already acknowledged.
 */
import type { Alert, AppData, IsoDateTime } from '../../data';
import { findRecipient, type CallResult } from './caller';

const MINUTE = 60_000;
export const NO_NUMBER = 'No linked family member has added a phone number.';

export interface CallClaim {
  alertId: string;
  /** Identifies the claim, together with the alert id. */
  at: IsoDateTime;
}

/**
 * The time of the latest requested call, whether or not it worked, that the call
 * for `next` has to be spaced from.
 */
function lastCallAt(alerts: readonly Alert[], next: Alert): number | undefined {
  const times = alerts.flatMap((alert) =>
    alert.call &&
    alert.call.status !== 'cooldown' &&
    (next.type !== 'red_flag' || alert.type === 'red_flag')
      ? [Date.parse(alert.call.at)]
      : [],
  );
  return times.length > 0 ? Math.max(...times) : undefined;
}

/** Red flags first, so one of them gets the call when several alerts arrive together. */
export function compareByUrgency(a: Alert, b: Alert): number {
  return (
    Number(b.type === 'red_flag') - Number(a.type === 'red_flag') ||
    a.createdAt.localeCompare(b.createdAt) ||
    a.id.localeCompare(b.id)
  );
}

/**
 * Decides the call for every alert that has no decision yet and writes it into
 * `draft`. The caller must place a call for each returned claim, and only after
 * the draft has been saved. Call it inside `store.update`: writing the claim
 * there is what stops another tab from calling for the same alert.
 */
export function claimCalls(draft: AppData, now: Date): CallClaim[] {
  const cooldownMinutes = draft.settings.callCooldownMinutes;
  const waiting = draft.alerts
    .filter((alert) => !alert.call && !alert.acknowledgedAt)
    .sort(compareByUrgency);
  const claims: CallClaim[] = [];
  const at = now.toISOString();

  const reachable = findRecipient(draft.users) !== null;

  for (const alert of waiting) {
    // Nobody to dial is not a failed call, and does not start a cooldown.
    if (!reachable) {
      alert.call = { status: 'cooldown', at, detail: NO_NUMBER };
      continue;
    }
    const last = lastCallAt(draft.alerts, alert);
    const coolingDown =
      cooldownMinutes > 0 && last !== undefined && now.getTime() - last < cooldownMinutes * MINUTE;
    if (coolingDown) {
      alert.call = {
        status: 'cooldown',
        at,
        detail: `No call: another call was requested less than ${cooldownMinutes} minutes earlier.`,
      };
    } else {
      alert.call = { status: 'queued', at, detail: 'Call requested; no result recorded yet.' };
      claims.push({ alertId: alert.id, at });
    }
  }
  return claims;
}

/** True while the alert still holds this claim and no result has replaced it. */
export function holdsClaim(alerts: readonly Alert[], claim: CallClaim): boolean {
  return alerts.some(
    (alert) =>
      alert.id === claim.alertId && alert.call?.status === 'queued' && alert.call.at === claim.at,
  );
}

export function recordCallResult(draft: AppData, claim: CallClaim, result: CallResult): void {
  if (!holdsClaim(draft.alerts, claim)) return;
  const alert = draft.alerts.find((candidate) => candidate.id === claim.alertId);
  if (alert) alert.call = { ...result, at: claim.at };
}
