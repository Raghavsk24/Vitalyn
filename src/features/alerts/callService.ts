/**
 * The website's side of real phone calls, used only when the website runs on
 * Supabase and `VITE_ALERT_CALLS=true`. It sends the `place-alert-call` function
 * nothing but an alert id: the function claims the alert, picks the consenting
 * family number, applies the call limits and records the result itself. The
 * website therefore never writes `alert.call` in this mode.
 */
import { useSyncExternalStore } from 'react';

/** What one request to the function came back with. */
export interface ServiceResponse {
  status: number;
  body: unknown;
}

/** Sends `{ alertId }` with the signed-in user's access token. Throws if unreachable. */
export type CallService = (alertId: string) => Promise<ServiceResponse>;

export interface CallAnswer {
  /** The function's own word: `queued`, `dry_run`, `failed`, `already_claimed` and so on. */
  outcome: string;
  /** True when the request did not reach a decision, so asking again is safe. */
  retry: boolean;
}

/** Turns the function's reply into an answer. The function never claims twice, so a retry is safe. */
export function readAnswer({ status, body }: ServiceResponse): CallAnswer {
  const { outcome, error } = (body ?? {}) as { outcome?: unknown; error?: unknown };
  if (typeof outcome === 'string') return { outcome, retry: false };
  // Not signed in yet, not configured, or the database is down: nothing was decided.
  if (status === 401 || status >= 500) {
    return { outcome: typeof error === 'string' ? error : 'unavailable', retry: true };
  }
  return { outcome: typeof error === 'string' ? error : 'error', retry: false };
}

let service: CallService | null = null;

/** Called once by the Supabase website. `null` keeps the mock caller. */
export function setAlertCallService(next: CallService | null) {
  service = next;
}

export const getAlertCallService = () => service;

/** Off unless the website was built with `VITE_ALERT_CALLS=true`. */
export const alertCallsEnabled = () => import.meta.env.VITE_ALERT_CALLS === 'true';

const outcomes = new Map<string, string>();
const listeners = new Set<() => void>();

/** What the function said about an alert in this browser session, for the alerts screen. */
export function recordCallOutcome(alertId: string, outcome: string) {
  outcomes.set(alertId, outcome);
  listeners.forEach((listener) => listener());
}

export function clearCallOutcomes() {
  outcomes.clear();
  listeners.forEach((listener) => listener());
}

export function useCallOutcome(alertId: string): string | undefined {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => outcomes.get(alertId),
  );
}
