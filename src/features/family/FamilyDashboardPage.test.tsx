import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SEED_IDS, STORAGE_KEY, createLocalStorageStore, createSeedData } from '../../data';
import { createTestStore, renderWithStore } from '../../data/testing';
import { FamilyDashboardPage } from '.';

/** Noon: the seeded morning doses are due right now, the evening dose is later. */
const NOW = new Date(2026, 2, 10, 12, 0);
const MORNING_VITAMIN = `dose:${SEED_IDS.vitaminMed}:2026-03-10:morning`;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

const renderDashboard = (store = createTestStore({ now: NOW })) =>
  renderWithStore(<FamilyDashboardPage />, { store, userId: SEED_IDS.family });

const card = (name: string) => screen.getByRole('region', { name });
const todayRows = () => within(card("Today's doses")).getAllByRole('listitem');
const vitaminRow = () => {
  const row = todayRows().find((item) => item.textContent?.includes('vitamin D'));
  if (!row) throw new Error('No vitamin D dose today');
  return row;
};

describe("today's doses", () => {
  it('names the patient and says what "taken" means', () => {
    renderDashboard();
    expect(screen.getByText('Following Rose Sample.')).toBeInTheDocument();
    expect(screen.getByText(/does not confirm that any medicine was swallowed/)).toBeInTheDocument();
  });

  it('lists each dose of today with a worded status', () => {
    renderDashboard();
    expect(todayRows()).toHaveLength(3);
    expect(vitaminRow()).toHaveTextContent('Due now');
    expect(todayRows().at(-1)).toHaveTextContent('Not due yet');
    expect(card("Today's doses")).toHaveTextContent(
      '0 of 3 marked taken, 0 skipped, 0 missed, 3 with nothing recorded.',
    );
  });

  it('says so when nothing is scheduled', () => {
    renderDashboard(
      createTestStore({
        now: NOW,
        mutate: (draft) => {
          draft.doses = [];
        },
      }),
    );
    expect(card("Today's doses")).toHaveTextContent('No doses are scheduled for today.');
  });

  it('moves an untouched dose to overdue as time passes, without marking it missed', () => {
    const { store } = renderDashboard();
    act(() => {
      vi.advanceTimersByTime(61 * 60_000);
    });
    expect(vitaminRow()).toHaveTextContent('Overdue');
    expect(store.getState().doses.find((dose) => dose.id === MORNING_VITAMIN)?.status).toBe(
      'scheduled',
    );
  });
});

describe('live updates', () => {
  it('shows a change made through the same store', () => {
    const { store } = renderDashboard();
    act(() => {
      store.update((draft) => {
        const dose = draft.doses.find((candidate) => candidate.id === MORNING_VITAMIN)!;
        dose.status = 'taken';
        dose.actedAt = NOW.toISOString();
      });
    });
    expect(vitaminRow()).toHaveTextContent('Marked taken');
    expect(vitaminRow()).toHaveTextContent('The patient tapped "taken" at 12:00 PM.');
    expect(card("Today's doses")).toHaveTextContent('1 of 3 marked taken');
  });

  it('shows what another tab saved, without a reload', () => {
    const seed = () => createSeedData(NOW);
    const familyTab = createLocalStorageStore({ seed });
    const patientTab = createLocalStorageStore({ seed });
    renderDashboard(familyTab);
    expect(vitaminRow()).toHaveTextContent('Due now');

    act(() => {
      patientTab.update((draft) => {
        draft.doses.find((candidate) => candidate.id === MORNING_VITAMIN)!.status = 'skipped';
      });
      // jsdom does not fire this itself: browsers send it to the OTHER tabs.
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
    });
    expect(vitaminRow()).toHaveTextContent('Skipped');
  });
});
