import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { DataStore } from './store';
import type { AppData, User } from './types';

/**
 * The mock sign-in is kept per tab (sessionStorage), so one tab can be the
 * patient and another the family member while both share the same data.
 */
export const SESSION_KEY = 'vitalyn.session';

export type SessionStorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

interface DataContextValue {
  store: DataStore;
  userId: string | null;
  signIn: (userId: string) => void;
  signOut: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

function defaultSessionStorage(): SessionStorageLike | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export interface DataProviderProps {
  store: DataStore;
  /** Where the signed-in user id is kept. `null` keeps it in memory only. */
  sessionStorage?: SessionStorageLike | null;
  children: ReactNode;
}

export function DataProvider({
  store,
  sessionStorage = defaultSessionStorage(),
  children,
}: DataProviderProps) {
  const [storage] = useState(() => sessionStorage);
  const [userId, setUserId] = useState(() => storage?.getItem(SESSION_KEY) ?? null);

  const value = useMemo<DataContextValue>(
    () => ({
      store,
      userId,
      signIn(id) {
        storage?.setItem(SESSION_KEY, id);
        setUserId(id);
      },
      signOut() {
        storage?.removeItem(SESSION_KEY);
        setUserId(null);
      },
    }),
    [store, storage, userId],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

function useDataContext(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) throw new Error('This hook must be used inside <DataProvider>');
  return context;
}

/** The store, for writing: `useStore().update((draft) => { ... })`. */
export function useStore(): DataStore {
  return useDataContext().store;
}

/** The current data snapshot (read only). Re-renders on every change. */
export function useAppData(): AppData {
  const store = useStore();
  return useSyncExternalStore(store.subscribe, store.getState);
}

/** The signed-in user, or `null`. Pages behind a role guard always have one. */
export function useCurrentUser(): User | null {
  const { userId } = useDataContext();
  const { users } = useAppData();
  return users.find((user) => user.id === userId) ?? null;
}

/**
 * The patient being looked at: the signed-in patient, or the patient linked to
 * the signed-in family member.
 */
export function usePatient(): User | null {
  const current = useCurrentUser();
  const { users } = useAppData();
  if (!current) return null;
  if (current.role === 'patient') return current;
  return users.find((user) => user.id === current.patientId) ?? null;
}

export function useSession() {
  const { signIn, signOut } = useDataContext();
  const user = useCurrentUser();
  return { user, signIn, signOut };
}

/** The current time, refreshed every `intervalMs`, for "due now" style views. */
export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}
