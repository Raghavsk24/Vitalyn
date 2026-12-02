/** Test helpers. Import from tests only; this file is not part of the app. */
import { render, type RenderResult } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { DataProvider, SESSION_KEY, type SessionStorageLike } from './react';
import { createSeedData } from './seed';
import { createMemoryStore, type DataStore } from './store';
import type { AppData } from './types';

export interface TestStoreOptions {
  /** The time the seed data is laid out around. Defaults to the current time. */
  now?: Date;
  /** Adjusts the seed data before the test starts; `reset()` restores this too. */
  mutate?: (draft: AppData) => void;
}

/** An in-memory store holding the seed data. */
export function createTestStore({ now, mutate }: TestStoreOptions = {}): DataStore {
  const seed = () => {
    const data = createSeedData(now);
    mutate?.(data);
    return data;
  };
  return createMemoryStore(undefined, seed);
}

export interface RenderWithStoreOptions {
  /** Defaults to `createTestStore()`. */
  store?: DataStore;
  /** Signed-in user, e.g. `SEED_IDS.patient`. Defaults to signed out. */
  userId?: string | null;
  /** Initial URL. */
  route?: string;
}

export type RenderWithStoreResult = RenderResult & { store: DataStore; actions: UserEvent };

function memorySession(userId: string | null): SessionStorageLike {
  const values = new Map<string, string>(userId ? [[SESSION_KEY, userId]] : []);
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  };
}

/** Renders `ui` inside a router and a data provider. */
export function renderWithStore(
  ui: ReactElement,
  { store = createTestStore(), userId = null, route = '/' }: RenderWithStoreOptions = {},
): RenderWithStoreResult {
  const session = memorySession(userId);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[route]}>
      <DataProvider store={store} sessionStorage={session}>
        {children}
      </DataProvider>
    </MemoryRouter>
  );
  const actions = userEvent.setup();
  const result = render(ui, { wrapper });
  return { ...result, store, actions };
}
