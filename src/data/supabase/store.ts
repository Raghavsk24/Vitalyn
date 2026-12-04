import { deepFreeze, type DataStore } from '../store';
import type { AppData } from '../types';
import { findChanges, keepServerFields, type Change } from './changes';

/** The server side of the store. */
export interface Remote {
  load(): Promise<AppData>;
  /** Rejects when the server refuses or cannot be reached. */
  apply(change: Change): Promise<void>;
  /** Calls `onChange` when the data may be out of date. Returns a stop function. */
  watch(onChange: () => void): () => void;
}

export interface RemoteStore extends DataStore {
  /** Loads the server's data again, for example after access changed. */
  refresh(): void;
  /** Resolves once every write and reload queued so far has finished. */
  settled(): Promise<void>;
}

/** The changes of one `update`, and the promise `confirm` hands out for them. */
interface Batch {
  changes: Change[];
  accept: () => void;
  refuse: (error: unknown) => void;
}

/**
 * Store backed by a server. It keeps a local snapshot: `update` changes it at
 * once and sends the difference in the background. When a write is refused the
 * writes still waiting are dropped, the server's data is loaded again and
 * `onError` is told.
 */
export async function createRemoteStore(
  remote: Remote,
  onError: (error: unknown) => void,
): Promise<RemoteStore> {
  const listeners = new Set<() => void>();
  let state = deepFreeze(await remote.load());
  let stopWatching: (() => void) | undefined;
  let queue = Promise.resolve();
  let writes: Batch[] = [];
  let latest = Promise.resolve();
  let updating = false;
  let stale = false;

  function adopt(next: AppData) {
    if (JSON.stringify(next) === JSON.stringify(state)) return;
    state = deepFreeze(next);
    [...listeners].forEach((listener) => listener());
  }

  async function sync() {
    let batch: Batch | undefined;
    try {
      while ((batch = writes.shift())) {
        for (const change of batch.changes) await remote.apply(change);
        batch.accept();
      }
    } catch (error) {
      for (const dropped of [batch!, ...writes]) dropped.refuse(error);
      writes = [];
      stale = true;
      onError(error);
    }
    if (!stale) return;
    stale = false;
    try {
      const next = await remote.load();
      // Writes made while loading are not in `next`; they are sent first.
      if (writes.length > 0) stale = true;
      else adopt(next);
    } catch (error) {
      onError(error);
    }
  }

  /** One pass at a time, so writes and reloads never overlap. */
  function schedule() {
    queue = queue.then(sync);
  }

  function reload() {
    stale = true;
    schedule();
  }

  return {
    remote: true,
    getState: () => state,

    subscribe(listener) {
      if (listeners.size === 0) {
        stopWatching = remote.watch(reload);
        reload();
      }
      const entry = () => listener();
      listeners.add(entry);
      return () => {
        listeners.delete(entry);
        if (listeners.size === 0) {
          stopWatching?.();
          stopWatching = undefined;
        }
      };
    },

    update(recipe) {
      if (updating) throw new Error('update() cannot be called inside an update recipe');
      const draft = JSON.parse(JSON.stringify(state)) as AppData;
      updating = true;
      try {
        recipe(draft);
      } finally {
        updating = false;
      }
      keepServerFields(state, draft);
      const changes = findChanges(state, draft);
      if (changes.length === 0) {
        latest = Promise.resolve();
        return;
      }
      latest = new Promise((accept, refuse) => writes.push({ changes, accept, refuse }));
      // Most callers do not ask; a refusal still reaches `onError`.
      latest.catch(() => {});
      // Reload afterwards to pick up what the server added, such as alerts.
      stale = true;
      adopt(draft);
      schedule();
    },

    confirm: () => latest,

    refresh: reload,

    async settled() {
      let seen;
      do {
        seen = queue;
        await seen;
      } while (seen !== queue);
    },
  };
}
