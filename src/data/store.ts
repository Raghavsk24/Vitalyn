import { DEFAULT_SETTINGS, SCHEMA_VERSION, type AppData, type User } from './types';
import { parseAppData } from './validate';

export interface DataStore {
  /** True when the data lives on a server, behind a real sign-in. */
  readonly remote?: boolean;
  /**
   * Current snapshot. The same object is returned until the data changes, so it
   * is safe for `useSyncExternalStore`. It is deeply frozen: change data only
   * through `update`, and copy arrays before sorting them.
   */
  getState(): AppData;
  /** `listener` runs after every change, including changes made in other tabs. */
  subscribe(listener: () => void): () => void;
  /**
   * Applies a synchronous recipe to a mutable copy of the LATEST data and saves
   * it. Do any "does this already exist?" checks inside the recipe, against
   * `draft`, because another tab may have changed the data since the last
   * render. A recipe that changes nothing saves and notifies nothing. If the
   * recipe throws, nothing is saved. Do not call `update` inside a recipe.
   */
  update(recipe: (draft: AppData) => void): void;
  /**
   * Only for stores that send changes on after `update` returns. Resolves once
   * the server has accepted what the latest `update` wrote, and rejects when it
   * did not. Call it straight after that `update`.
   */
  confirm?(): Promise<void>;
}

export const STORAGE_KEY = 'vitalyn.appData';

/** Data with no records yet, which is how every new account starts. */
export function emptyAppData(users: User[] = []): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    users,
    medications: [],
    doses: [],
    checkIns: [],
    alerts: [],
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}

/** Where the serialized data lives. */
export interface StoreBackend {
  read(): string | null;
  write(raw: string): void;
  /** Calls `onChange` when someone else writes. Returns a function that stops watching. */
  watch(onChange: () => void): () => void;
}

export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

/**
 * A store over serialized data. `initial` supplies what is saved when the
 * backend holds nothing usable.
 */
export function createStore(backend: StoreBackend, initial: () => AppData = emptyAppData): DataStore {
  const listeners = new Set<() => void>();
  let stopWatching: (() => void) | undefined;
  let updating = false;
  let cache = load();

  function snapshot(raw: string) {
    return { raw, state: deepFreeze(JSON.parse(raw) as AppData) };
  }

  function fresh() {
    const raw = JSON.stringify(initial());
    backend.write(raw);
    return snapshot(raw);
  }

  /** Persisted data, replaced by the initial data when missing or unusable. */
  function load() {
    const raw = backend.read();
    return raw !== null && parseAppData(raw) ? snapshot(raw) : fresh();
  }

  /**
   * Adopts what someone else persisted. Unusable data is ignored rather than
   * overwritten, so two tabs running different versions cannot fight over it.
   * Returns true when the snapshot changed.
   */
  function refresh(): boolean {
    const raw = backend.read();
    if (raw === null || raw === cache.raw || !parseAppData(raw)) return false;
    cache = snapshot(raw);
    return true;
  }

  function emit() {
    [...listeners].forEach((listener) => listener());
  }

  return {
    getState() {
      // Without subscribers nobody is watching for outside writes, so look now.
      if (listeners.size === 0) refresh();
      return cache.state;
    },

    subscribe(listener) {
      if (listeners.size === 0) {
        stopWatching = backend.watch(() => {
          if (refresh()) emit();
        });
        refresh();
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
      const before = cache;
      cache = backend.read() === cache.raw ? cache : load();
      updating = true;
      try {
        const draft = JSON.parse(cache.raw) as AppData;
        recipe(draft);
        const raw = JSON.stringify(draft);
        if (raw !== cache.raw) {
          backend.write(raw);
          cache = snapshot(raw);
        }
      } finally {
        updating = false;
        if (cache !== before) emit();
      }
    },
  };
}

export interface LocalStorageStoreOptions {
  storage?: Storage;
  /** Source of `storage` events. */
  events?: Pick<Window, 'addEventListener' | 'removeEventListener'>;
  key?: string;
  /** What to start with when nothing usable is saved; empty by default. */
  seed?: () => AppData;
}

/**
 * Store persisted in `localStorage` and kept in sync across tabs of the same
 * browser. Writes are not locked across tabs, but each `update` starts from the
 * latest persisted data.
 */
export function createLocalStorageStore({
  storage = window.localStorage,
  events = window,
  key = STORAGE_KEY,
  seed,
}: LocalStorageStoreOptions = {}): DataStore {
  return createStore(
    {
      read: () => storage.getItem(key),
      write: (raw) => storage.setItem(key, raw),
      watch(onChange) {
        const listener = (event: StorageEvent) => {
          if (event.storageArea && event.storageArea !== storage) return;
          // A null key means the whole storage area was cleared.
          if (event.key === null || event.key === key) onChange();
        };
        events.addEventListener('storage', listener);
        return () => events.removeEventListener('storage', listener);
      },
    },
    seed,
  );
}

/** Store that lives only in memory. */
export function createMemoryStore(initial?: AppData, seed?: () => AppData): DataStore {
  let value: string | null = initial ? JSON.stringify(initial) : null;
  return createStore(
    {
      read: () => value,
      write: (raw) => {
        value = raw;
      },
      watch: () => () => {},
    },
    seed,
  );
}
