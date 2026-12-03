import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SEED_IDS,
  STORAGE_KEY,
  createLocalStorageStore,
  createSeedData,
  type AppData,
} from '../../data';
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
    expect(
      screen.getByText(/does not confirm that any medicine was swallowed/),
    ).toBeInTheDocument();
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

describe('seven-day adherence', () => {
  const dayRows = () => within(card('Last 7 days')).getAllByRole('row').slice(1);
  const cells = (row: HTMLElement) =>
    within(row)
      .getAllByRole('cell')
      .map((cell) => cell.textContent);

  it('shows totals and the percentage of the seeded week', () => {
    renderDashboard();
    // 18 doses over the six past days, with one evening dose missed and one skipped.
    const totals = within(card('Last 7 days')).getByRole('list', { name: 'Seven-day totals' });
    expect(totals).toHaveTextContent('Taken: 16');
    expect(totals).toHaveTextContent('Skipped: 1');
    expect(totals).toHaveTextContent('Missed: 1');
    expect(card('Last 7 days')).toHaveTextContent('89% marked taken (16 of 18 recorded doses).');
  });

  it('breaks the week down by day in numbers, with open doses in words', () => {
    renderDashboard();
    expect(dayRows()).toHaveLength(7);
    expect(within(dayRows()[0]!).getByRole('rowheader')).toHaveTextContent(
      'Today2 due, nothing recorded; 1 not due yet',
    );
    expect(cells(dayRows()[0]!)).toEqual(['0', '0', '0']);
    // Four days ago the evening dose was missed.
    expect(within(dayRows()[4]!).getByRole('rowheader')).toHaveTextContent('Fri, Mar 6');
    expect(cells(dayRows()[4]!)).toEqual(['2', '0', '1']);
    expect(card('Last 7 days')).toHaveTextContent(
      '2 doses past the due time with nothing recorded, not counted yet.',
    );
  });

  it('shows no percentage when nothing has been recorded', () => {
    renderDashboard(
      createTestStore({
        now: NOW,
        mutate: (draft) => {
          draft.doses = [];
        },
      }),
    );
    expect(card('Last 7 days')).toHaveTextContent('there is no percentage');
    expect(card('Last 7 days')).not.toHaveTextContent('%');
    expect(dayRows()[0]).toHaveTextContent('No doses scheduled');
  });
});

describe('recent check-ins', () => {
  const items = () => within(card('Recent check-ins')).getAllByRole('listitem');
  const item = (text: string) => {
    const found = items().find((candidate) => candidate.textContent?.includes(text));
    if (!found) throw new Error(`No check-in containing ${text}`);
    return found;
  };

  it('shows answers newest first, with the doses they were for', () => {
    renderDashboard();
    const newest = items()[0]!;
    expect(newest).toHaveTextContent('Mon, Mar 9');
    expect(newest).toHaveTextContent('For: Sample blood pressure tablet (evening)');
    expect(newest).toHaveTextContent('Feeling4 of 5 (good)');
    expect(newest).toHaveTextContent('Had eatenYes');
    expect(newest).toHaveTextContent('StrugglesNothing entered');
    expect(newest).not.toHaveTextContent('Red flag');
  });

  it('highlights a red flag in words', () => {
    renderDashboard();
    const flagged = item('Red flag');
    expect(flagged).toHaveTextContent('Reported a fall, dizziness or chest pain.');
    expect(flagged).toHaveTextContent('Feeling2 of 5 (bad)');
    expect(flagged).toHaveTextContent('Felt dizzy getting up.');
  });

  it('tells skipped questions apart from answers', async () => {
    const { actions } = renderDashboard();
    expect(card('Recent check-ins')).toHaveTextContent(/1 red-flagged, 1 with the questions/);
    expect(items()).toHaveLength(5);
    const button = screen.getByRole('button', { name: /Show all \d+ check-ins/ });
    await actions.click(button);
    const skipped = item('Questions skipped');
    expect(skipped).toHaveTextContent('there are no answers');
    expect(skipped).not.toHaveTextContent('Feeling');
    await actions.click(screen.getByRole('button', { name: 'Show fewer check-ins' }));
    expect(items()).toHaveLength(5);
  });

  it('never folds a red flag away', () => {
    renderDashboard(
      createTestStore({
        now: NOW,
        mutate: (draft) => {
          const oldest = [...draft.checkIns].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          draft.checkIns.forEach((checkIn) => {
            checkIn.redFlag = checkIn.id === oldest[0]!.id;
          });
        },
      }),
    );
    expect(items()).toHaveLength(6);
    expect(items()[5]).toHaveTextContent('Red flag');
  });

  it('says so when there are none', () => {
    renderDashboard(
      createTestStore({
        now: NOW,
        mutate: (draft) => {
          draft.checkIns = [];
        },
      }),
    );
    expect(card('Recent check-ins')).toHaveTextContent('No check-ins in the last 7 days.');
  });

  it('shows a new check-in as soon as it is saved', () => {
    const { store } = renderDashboard();
    act(() => {
      store.update((draft) => {
        draft.checkIns.push({
          id: 'checkin-new',
          createdAt: NOW.toISOString(),
          doseIds: [MORNING_VITAMIN],
          skipped: false,
          answers: { feeling: 1, ate: false, fallDizzyOrChestPain: true, struggles: 'I fell.' },
          redFlag: true,
        });
      });
    });
    expect(items()[0]).toHaveTextContent('Today, 12:00 PM');
    expect(items()[0]).toHaveTextContent('Red flag');
    expect(items()[0]).toHaveTextContent('I fell.');
  });
});

describe('check-in notes', () => {
  const items = () => within(card('Recent check-ins')).getAllByRole('listitem');

  const addNote = (draft: AppData, extra: Partial<AppData['checkIns'][number]> = {}) => {
    draft.checkIns.push({
      id: 'checkin-note',
      createdAt: NOW.toISOString(),
      doseIds: [],
      skipped: true,
      redFlag: false,
      note: 'The lid is stiff.',
      ...extra,
    });
  };

  it('shows a note on its own without calling the questions skipped', () => {
    renderDashboard(createTestStore({ now: NOW, mutate: (draft) => addNote(draft) }));
    const entry = items()[0]!;
    expect(entry).toHaveTextContent('Note');
    expect(entry).toHaveTextContent("Patient's note: The lid is stiff.");
    expect(entry).not.toHaveTextContent(/skipped|no answers/i);
    expect(card('Recent check-ins')).toHaveTextContent(
      '1 with the questions skipped, 1 with only a note.',
    );
  });

  it('shows a note beside the answers of a check-in', () => {
    renderDashboard(
      createTestStore({
        now: NOW,
        mutate: (draft) =>
          addNote(draft, {
            skipped: false,
            answers: { feeling: 4, ate: true, fallDizzyOrChestPain: false, struggles: '' },
          }),
      }),
    );
    expect(items()[0]).toHaveTextContent('Answered');
    expect(items()[0]).toHaveTextContent('Feeling');
    expect(items()[0]).toHaveTextContent('The lid is stiff.');
  });
});

describe('the rest of the page', () => {
  it('describes the pill organizer as a plain tray, without calling it unbuilt', () => {
    renderDashboard();
    const organizer = card('3D-printed pill organizer');
    expect(organizer).toHaveTextContent('weekly tray with a phone stand');
    expect(organizer).toHaveTextContent('no lock, sensors or electronics');
    expect(organizer).not.toHaveTextContent(/no design file|coming soon/i);
  });

  it('marks the records apart from the sample data further down', () => {
    renderDashboard();
    expect(screen.getByText('Your records')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sample data/ })).toHaveAttribute('href', '#health');
  });

  it('gives a new account somewhere to start', () => {
    renderDashboard(
      createTestStore({
        now: NOW,
        mutate: (draft) => {
          draft.medications = [];
          draft.doses = [];
          draft.checkIns = [];
          draft.alerts = [];
        },
      }),
    );
    expect(screen.getByRole('link', { name: 'Add a medication' })).toHaveAttribute(
      'href',
      '/family/medications',
    );
    expect(card('Last 7 days')).toHaveTextContent('there is no percentage');
    expect(card('Recent check-ins')).toHaveTextContent('No check-ins in the last 7 days.');
  });

  it('says plainly when no patient is linked', () => {
    renderDashboard(
      createTestStore({
        now: NOW,
        mutate: (draft) => {
          delete draft.users.find((user) => user.id === SEED_IDS.family)!.patientId;
        },
      }),
    );
    expect(screen.getByText('No patient is linked to this account.')).toBeInTheDocument();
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
    expect(card('Last 7 days')).toHaveTextContent('17 of 19 recorded doses');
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

describe('corrected records', () => {
  it('shows family that a record was corrected', () => {
    renderDashboard(
      createTestStore({
        now: NOW,
        mutate: (draft) => {
          const dose = draft.doses.find((item) => item.id === MORNING_VITAMIN)!;
          dose.status = 'taken';
          dose.actedAt = NOW.toISOString();
          dose.correction = { kind: 'taken_late', from: 'missed', at: NOW.toISOString() };
        },
      }),
    );
    expect(vitaminRow()).toHaveTextContent('Corrected: recorded as taken late at 12:00 PM.');
  });
});
