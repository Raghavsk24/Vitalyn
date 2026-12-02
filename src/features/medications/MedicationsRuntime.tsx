import { useEffect } from 'react';
import { useAppData, useNow, useStore } from '../../data';
import { topUpDoses } from './schedule';

const CHECK_EVERY_MS = 30_000;

/**
 * Keeps the next 7 days filled with doses while anyone is signed in. It runs on
 * mount, whenever the medications change and on a timer, which picks up a new
 * day. Every run starts from the latest data and only adds what is missing, so
 * several tabs can run it safely.
 */
export function MedicationsRuntime() {
  const store = useStore();
  const { medications } = useAppData();
  const tick = useNow(CHECK_EVERY_MS);

  useEffect(() => {
    // The clock is read here: `tick` can be up to one interval old.
    store.update((draft) => topUpDoses(draft, new Date()));
  }, [store, medications, tick]);

  return null;
}
