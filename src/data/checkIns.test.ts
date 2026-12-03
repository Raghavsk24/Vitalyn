import { describe, expect, it, vi } from 'vitest';
import { addCheckInNote } from './checkIns';
import { createSeedData } from './seed';
import { createLocalStorageStore, createMemoryStore, STORAGE_KEY } from './store';
import type { Change } from './supabase/changes';
import { toAppData, toCheckInRow } from './supabase/rows';
import { createRemoteStore } from './supabase/store';
import { CHECK_IN_NOTE_MAX, type AppData } from './types';
import { parseAppData } from './validate';

const NOW = new Date(2026, 2, 10, 9, 0);
const seed = () => createSeedData(NOW);

describe('addCheckInNote', () => {
  it('saves a trimmed note as a check-in without answers or dose', () => {
    const store = createMemoryStore(undefined, seed);
    const id = addCheckInNote(store, { note: '  The lid is stiff.\n' }, NOW);
    expect(store.getState().checkIns.at(-1)).toEqual({
      id,
      createdAt: NOW.toISOString(),
      doseIds: [],
      skipped: true,
      redFlag: false,
      note: 'The lid is stiff.',
    });
  });

  it('keeps the doses it is about', () => {
    const store = createMemoryStore(undefined, seed);
    addCheckInNote(store, { note: 'Felt tired.', doseIds: ['dose-1'] }, NOW);
    expect(store.getState().checkIns.at(-1)?.doseIds).toEqual(['dose-1']);
  });

  it('saves nothing for a blank note', () => {
    const store = createMemoryStore(undefined, seed);
    expect(addCheckInNote(store, { note: ' \n ' })).toBeUndefined();
    expect(store.getState()).toEqual(seed());
  });

  it('refuses a note over the limit instead of cutting it', () => {
    const store = createMemoryStore(undefined, seed);
    expect(() => addCheckInNote(store, { note: 'a'.repeat(CHECK_IN_NOTE_MAX + 1) })).toThrow(
      RangeError,
    );
    expect(store.getState()).toEqual(seed());
    expect(addCheckInNote(store, { note: 'a'.repeat(CHECK_IN_NOTE_MAX) })).toBeDefined();
  });

  it('survives a reload from browser storage', () => {
    addCheckInNote(createLocalStorageStore({ seed }), { note: 'Slept badly.' }, NOW);
    expect(createLocalStorageStore({ seed }).getState().checkIns.at(-1)?.note).toBe('Slept badly.');
  });

  it('is sent to the server with the note column', async () => {
    const sent: Change[] = [];
    const store = await createRemoteStore(
      {
        load: async () => seed(),
        apply: async (change) => void sent.push(change),
        watch: () => () => {},
      },
      vi.fn(),
    );
    const id = addCheckInNote(store, { note: 'Slept badly.' }, NOW);
    await store.settled();
    expect(sent).toEqual([
      {
        table: 'check_ins',
        op: 'insert',
        row: expect.objectContaining({ id, note: 'Slept badly.', skipped: true, answers: null }),
      },
    ]);
  });
});

describe('check-in notes in stored data', () => {
  const withNote = (note: unknown) => {
    const data = seed();
    Object.assign(data.checkIns[0]!, { note });
    return JSON.stringify(data);
  };

  it('accepts a text note and rejects anything else', () => {
    expect(parseAppData(withNote('Fine.'))).not.toBeNull();
    expect(parseAppData(withNote(5))).toBeNull();
    window.localStorage.setItem(STORAGE_KEY, withNote(null));
    expect(createLocalStorageStore({ seed }).getState()).toEqual(seed());
  });

  it('maps to and from the database row, absent when empty', () => {
    const [first] = seed().checkIns;
    const read = (row: Record<string, unknown>): AppData['checkIns'][number] =>
      toAppData({
        profiles: [],
        care_links: [],
        medications: [],
        doses: [],
        check_ins: [row],
        alerts: [],
        settings: [],
      }).checkIns[0]!;

    expect(read(toCheckInRow({ ...first!, note: 'Fine.' })).note).toBe('Fine.');
    expect(toCheckInRow(first!).note).toBeNull();
    expect(read(toCheckInRow(first!))).not.toHaveProperty('note');
  });
});
