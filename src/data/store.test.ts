import { describe, expect, it, vi } from 'vitest';
import { createSeedData } from './seed';
import { createLocalStorageStore, createMemoryStore, STORAGE_KEY, type DataStore } from './store';
import type { AppData } from './types';

const seed = () => createSeedData(new Date(2026, 2, 10, 9, 0));

const persisted = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY)!) as AppData;

const rename = (store: DataStore, name: string) =>
  store.update((draft) => {
    draft.users[0].name = name;
  });

/** What the browser does in the OTHER tabs after one tab writes. */
const deliverStorageEvent = (key: string | null = STORAGE_KEY) =>
  window.dispatchEvent(new StorageEvent('storage', { key, storageArea: window.localStorage }));

describe.each([
  ['localStorage store', () => createLocalStorageStore({ seed })],
  ['memory store', () => createMemoryStore(undefined, seed)],
])('%s', (_name, create) => {
  it('starts from the seed data', () => {
    expect(create().getState()).toEqual(seed());
  });

  it('returns the same snapshot until something changes', () => {
    const store = create();
    const before = store.getState();
    expect(store.getState()).toBe(before);
    rename(store, 'Changed');
    expect(store.getState()).not.toBe(before);
    expect(store.getState()).toBe(store.getState());
    expect(store.getState().users[0].name).toBe('Changed');
    expect(before.users[0].name).not.toBe('Changed');
  });

  it('freezes snapshots so they cannot be changed by accident', () => {
    const state = create().getState();
    expect(() => state.doses.push(state.doses[0])).toThrow(TypeError);
    expect(() => {
      state.users[0].name = 'Sneaky';
    }).toThrow(TypeError);
  });

  it('notifies subscribers of changes until they unsubscribe', () => {
    const store = create();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    rename(store, 'One');
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    rename(store, 'Two');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('does nothing for a recipe that changes nothing', () => {
    const store = create();
    const listener = vi.fn();
    store.subscribe(listener);
    const before = store.getState();
    store.update(() => {});
    expect(listener).not.toHaveBeenCalled();
    expect(store.getState()).toBe(before);
  });

  it('keeps nothing from a recipe that throws', () => {
    const store = create();
    const before = store.getState();
    expect(() =>
      store.update((draft) => {
        draft.users = [];
        throw new Error('boom');
      }),
    ).toThrow('boom');
    expect(store.getState()).toBe(before);
    rename(store, 'Still works');
    expect(store.getState().users).toHaveLength(2);
  });

  it('refuses an update inside a recipe', () => {
    const store = create();
    expect(() => store.update(() => rename(store, 'Nested'))).toThrow('inside an update recipe');
  });

  it('lets a listener update again', () => {
    const store = create();
    store.subscribe(() => {
      if (store.getState().users[0].name === 'First') rename(store, 'Second');
    });
    rename(store, 'First');
    expect(store.getState().users[0].name).toBe('Second');
  });

  it('resets to fresh seed data and notifies', () => {
    const store = create();
    rename(store, 'Changed');
    const listener = vi.fn();
    store.subscribe(listener);
    store.reset();
    expect(store.getState()).toEqual(seed());
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('localStorage persistence', () => {
  it('keeps changes for the next store', () => {
    rename(createLocalStorageStore({ seed }), 'Saved');
    expect(createLocalStorageStore({ seed }).getState().users[0].name).toBe('Saved');
  });

  it.each([
    ['not JSON', '{oops'],
    ['an old schema version', JSON.stringify({ ...seed(), schemaVersion: 0 })],
    ['a missing collection', JSON.stringify({ ...seed(), doses: undefined })],
    ['a broken record', JSON.stringify({ ...seed(), doses: [{ id: 'x' }] })],
    ['the wrong type', '[]'],
  ])('reseeds when the saved data is %s', (_label, raw) => {
    window.localStorage.setItem(STORAGE_KEY, raw);
    expect(createLocalStorageStore({ seed }).getState()).toEqual(seed());
    expect(persisted()).toEqual(seed());
  });

  it('reseeds during an update if the saved data was damaged meanwhile', () => {
    const store = createLocalStorageStore({ seed });
    window.localStorage.setItem(STORAGE_KEY, 'garbage');
    rename(store, 'After damage');
    expect(persisted().users[0].name).toBe('After damage');
  });
});

describe('two tabs sharing localStorage', () => {
  const openTabs = () => [createLocalStorageStore({ seed }), createLocalStorageStore({ seed })];

  it('does not clobber the other tab, even before its storage event arrives', () => {
    const [patientTab, familyTab] = openTabs();
    familyTab.subscribe(() => {});
    rename(patientTab, 'From patient tab');
    familyTab.update((draft) => {
      draft.settings.graceMinutes = 5;
    });
    expect(persisted().users[0].name).toBe('From patient tab');
    expect(persisted().settings.graceMinutes).toBe(5);
    expect(familyTab.getState().users[0].name).toBe('From patient tab');
  });

  it('notifies subscribers when another tab writes', () => {
    const [writer, reader] = openTabs();
    const listener = vi.fn();
    reader.subscribe(listener);
    const before = reader.getState();
    rename(writer, 'Elsewhere');
    expect(reader.getState()).toBe(before);
    deliverStorageEvent();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(reader.getState().users[0].name).toBe('Elsewhere');
  });

  it('notifies even if its own update changes nothing but finds newer data', () => {
    const [writer, reader] = openTabs();
    const listener = vi.fn();
    reader.subscribe(listener);
    rename(writer, 'Elsewhere');
    reader.update(() => {});
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('reads the latest data when nothing is subscribed', () => {
    const [writer, reader] = openTabs();
    rename(writer, 'Elsewhere');
    expect(reader.getState().users[0].name).toBe('Elsewhere');
  });

  it('ignores events for other keys and unchanged data', () => {
    const [, reader] = openTabs();
    const listener = vi.fn();
    reader.subscribe(listener);
    deliverStorageEvent('something-else');
    deliverStorageEvent();
    expect(listener).not.toHaveBeenCalled();
  });

  it('does not overwrite data it cannot read when told about it', () => {
    const [, reader] = openTabs();
    const listener = vi.fn();
    reader.subscribe(listener);
    const newer = JSON.stringify({ schemaVersion: 99 });
    window.localStorage.setItem(STORAGE_KEY, newer);
    deliverStorageEvent();
    expect(listener).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(newer);
  });

  it('shares a reset', () => {
    const [writer, reader] = openTabs();
    rename(writer, 'Changed');
    reader.subscribe(() => {});
    writer.reset();
    deliverStorageEvent();
    expect(reader.getState()).toEqual(seed());
  });

  it('stops listening once the last subscriber leaves', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const store = createLocalStorageStore({ seed });
    const first = store.subscribe(() => {});
    const second = store.subscribe(() => {});
    first();
    expect(remove).not.toHaveBeenCalled();
    second();
    expect(remove).toHaveBeenCalledWith('storage', expect.any(Function));
  });
});
