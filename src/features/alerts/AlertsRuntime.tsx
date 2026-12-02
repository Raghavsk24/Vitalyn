import { useEffect } from 'react';
import { useStore } from '../../data';
import { mockCaller, type Caller } from './caller';
import { runAlertCycle } from './cycle';

/** How often to look for doses whose grace period has run out. */
export const CHECK_INTERVAL_MS = 10_000;

export interface AlertsRuntimeProps {
  /** Keep the same object between renders. */
  caller?: Caller;
  intervalMs?: number;
}

/**
 * Mounted once at the app root while anyone (patient or family) is signed in;
 * renders nothing. Checks the alert rules at once, on an interval and after
 * every data change.
 */
export function AlertsRuntime({
  caller = mockCaller,
  intervalMs = CHECK_INTERVAL_MS,
}: AlertsRuntimeProps) {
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
