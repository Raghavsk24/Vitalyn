import type { DataStore } from '../../data';
import {
  claimCalls,
  holdsClaim,
  NO_NUMBER,
  recordCallResult,
  type CallClaim,
} from './callPolicy';
import { CALL_MESSAGE, findRecipient, type Caller, type CallResult } from './caller';
import { applyAlertRules } from './evaluate';

const LOCK_NAME = 'vitalyn.alerts';

/**
 * Runs `task` while no other tab is running one, where the browser has Web Locks
 * (secure pages only). Elsewhere it just runs: the claim written inside the
 * store recipe is then the only protection.
 */
async function withTabLock<T>(task: () => T): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  if (!locks) return task();
  return (await locks.request(LOCK_NAME, async () => task())) as T;
}

async function placeClaimedCall(store: DataStore, caller: Caller, claim: CallClaim) {
  const { alerts, users } = store.getState();
  // The data may have been reset since the claim was written.
  if (!holdsClaim(alerts, claim)) return;

  const recipient = findRecipient(users);
  let result: CallResult;
  if (!recipient) {
    // The number was removed after the claim.
    result = { status: 'failed', detail: NO_NUMBER };
  } else {
    try {
      result = await caller.placeCall({
        alertId: claim.alertId,
        recipient,
        message: CALL_MESSAGE,
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'unknown error';
      result = { status: 'failed', detail: `The call failed and will not be retried: ${reason}` };
    }
  }
  store.update((draft) => recordCallResult(draft, claim, result));
}

/**
 * One pass of the alert rules: mark lapsed doses missed, raise alerts, claim the
 * calls that are allowed, then place them. Safe to run repeatedly and from
 * several tabs; a pass with nothing to do writes nothing.
 */
export async function runAlertCycle(
  store: DataStore,
  caller: Caller,
  now: Date = new Date(),
): Promise<void> {
  const claims = await withTabLock(() => {
    let claimed: CallClaim[] = [];
    // `update` throws if saving fails, and then no call is placed.
    store.update((draft) => {
      applyAlertRules(draft, now);
      claimed = claimCalls(draft, now);
    });
    return claimed;
  });
  await Promise.all(claims.map((claim) => placeClaimedCall(store, caller, claim)));
}
