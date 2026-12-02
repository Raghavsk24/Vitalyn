import { act } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, atLocalTime, createLocalStorageStore, createSeedData, SEED_IDS } from '../../data';
import { createTestStore, renderWithStore } from '../../data/testing';
import { MedicationsRuntime } from './MedicationsRuntime';

const TODAY = '2026-03-10';
const NOON = atLocalTime(TODAY, '12:00');
const newDay = (offset: number) => addDays(TODAY, offset);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOON);
});

afterEach(() => {
  vi.useRealTimers();
});

const dosesOnDate = (doses: readonly { date: string }[], date: string) =>
  doses.filter((dose) => dose.date === date).length;

describe('MedicationsRuntime', () => {
  it('fills an empty window on mount without creating past doses', () => {
    const store = createTestStore({ now: NOON, mutate: (draft) => void (draft.doses = []) });
    renderWithStore(<MedicationsRuntime />, { store });

    const { doses } = store.getState();
    // 7 days of 3 doses, less today's two morning doses.
    expect(doses).toHaveLength(19);
    expect(doses.every((dose) => Date.parse(dose.dueAt) > NOON.getTime())).toBe(true);
  });

  it('writes nothing when the window is already full', () => {
    const store = createTestStore({ now: NOON });
    const before = store.getState();
    renderWithStore(
      <StrictMode>
        <MedicationsRuntime />
      </StrictMode>,
      { store },
    );
    act(() => void vi.advanceTimersByTime(5 * 60_000));
    expect(store.getState()).toBe(before);
  });

  it('adds the new last day after midnight', () => {
    vi.setSystemTime(atLocalTime(TODAY, '23:59'));
    const store = createTestStore({ now: NOON });
    renderWithStore(<MedicationsRuntime />, { store });
    expect(dosesOnDate(store.getState().doses, newDay(7))).toBe(0);

    act(() => void vi.advanceTimersByTime(2 * 60_000));
    expect(dosesOnDate(store.getState().doses, newDay(7))).toBe(3);
  });

  it('fills doses for a medication that appears while running', () => {
    const store = createTestStore({ now: NOON });
    renderWithStore(<MedicationsRuntime />, { store });
    act(() =>
      store.update((draft) => {
        draft.medications.push({
          ...draft.medications.find((m) => m.id === SEED_IDS.vitaminMed)!,
          id: 'med-other',
          name: 'Sample other capsule',
        });
      }),
    );
    expect(store.getState().doses.filter((d) => d.medicationId === 'med-other')).toHaveLength(6);
  });

  it('creates each dose once when two tabs run it', () => {
    const seed = () => createSeedData(NOON);
    const first = createLocalStorageStore({ seed });
    const second = createLocalStorageStore({ seed });
    renderWithStore(<MedicationsRuntime />, { store: first });
    renderWithStore(<MedicationsRuntime />, { store: second });

    vi.setSystemTime(atLocalTime(newDay(1), '12:00'));
    act(() => void vi.advanceTimersByTime(60_000));

    const { doses } = first.getState();
    expect(second.getState().doses).toEqual(doses);
    expect(new Set(doses.map((dose) => dose.id)).size).toBe(doses.length);
    expect(dosesOnDate(doses, newDay(7))).toBe(3);
  });
});
