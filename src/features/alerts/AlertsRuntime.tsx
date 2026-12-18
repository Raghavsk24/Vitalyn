import { useEffect } from 'react';
import { useStore, type DataStore } from '../../data';
import {
  getAlertCallService,
  readAnswer,
  recordCallOutcome,
  type CallService,
} from './callService';
import { mockCaller, type Caller } from './caller';
import { runAlertCycle } from './cycle';

/** How often to look for doses whose grace period has run out. */
export const CHECK_INTERVAL_MS = 10_000;

/** How long to wait before asking again after the function could not be reached. */
export const RETRY_AFTER_MS = 5 * 60_000;

export interface AlertsRuntimeProps {
  /** Keep the same object between renders. */
  caller?: Caller;
  intervalMs?: number;
  /** The server function for real calls; defaults to the one the Supabase website set up. */
  service?: CallService | null;
}

/**
 * Mounted once at the app root while anyone (patient or family) is signed in;
 * renders nothing. With the call function set up (Supabase and
 * `VITE_ALERT_CALLS=true`) it asks the server to call for alerts the server
 * raised; otherwise it checks the alert rules here and uses the mock caller.
 */
export function AlertsRuntime({
  caller = mockCaller,
  intervalMs = CHECK_INTERVAL_MS,
  service = getAlertCallService(),
}: AlertsRuntimeProps) {
  return service ? (
    <ServerCallsRuntime service={service} intervalMs={intervalMs} />
  ) : (
    <LocalAlertsRuntime caller={caller} intervalMs={intervalMs} />
  );
}

/** Which alerts still wait for a decision about a call. */
const needsCall = (store: DataStore) =>
  store.getState().alerts.filter((alert) => !alert.call && !alert.acknowledgedAt);

/**
 * Asks the function to handle each alert the server raised that has no call
 * record yet. The function decides everything and records the result, so this
 * writes nothing; it only reloads afterwards to show the record.
 */
function ServerCallsRuntime({
  service,
  intervalMs,
}: {
  service: CallService;
  intervalMs: number;
}) {
  const store = useStore();

  useEffect(() => {
    let stopped = false;
    let pending = false;
    /** Alerts sent already, with when they may be sent again (infinity: not again). */
    const sent = new Map<string, number>();

    const ask = async (alertId: string) => {
      sent.set(alertId, Number.POSITIVE_INFINITY);
      try {
        const answer = readAnswer(await service(alertId));
        recordCallOutcome(alertId, answer.outcome);
        if (answer.retry) sent.set(alertId, Date.now() + RETRY_AFTER_MS);
      } catch (error) {
        console.warn('Could not reach the call service.', error);
        sent.set(alertId, Date.now() + RETRY_AFTER_MS);
        return;
      }
      if (!stopped && 'refresh' in store && typeof store.refresh === 'function') store.refresh();
    };

    const run = () => {
      pending = false;
      if (stopped) return;
      for (const alert of needsCall(store)) {
        if ((sent.get(alert.id) ?? 0) > Date.now()) continue;
        void ask(alert.id);
      }
    };
    const schedule = () => {
      if (pending) return;
      pending = true;
      queueMicrotask(run);
    };

    const unsubscribe = store.subscribe(schedule);
    const timer = window.setInterval(schedule, intervalMs);
    schedule();
    return () => {
      stopped = true;
      unsubscribe();
      window.clearInterval(timer);
    };
  }, [store, service, intervalMs]);

  return null;
}

/** Checks the alert rules at once, on an interval and after every data change. */
function LocalAlertsRuntime({ caller, intervalMs }: { caller: Caller; intervalMs: number }) {
  const store = useStore();

  useEffect(() => {
    let stopped = false;
    let pending = false;

    const run = () => {
      pending = false;
      if (stopped) return;
      runAlertCycle(store, caller).catch((error: unknown) => {
        console.error('Could not check for alerts.', error);
      });
    };
    // Deferred so a store change is never answered from inside its own
    // notification, and a burst of changes leads to one pass. The pass's own
    // writes cause one more pass, which finds nothing and writes nothing.
    const schedule = () => {
      if (pending) return;
      pending = true;
      queueMicrotask(run);
    };

    const unsubscribe = store.subscribe(schedule);
    const timer = window.setInterval(schedule, intervalMs);
    schedule();
    return () => {
      stopped = true;
      unsubscribe();
      window.clearInterval(timer);
    };
  }, [store, caller, intervalMs]);

  return null;
}
