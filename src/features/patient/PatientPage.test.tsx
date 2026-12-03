import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addCheckInNote,
  atLocalTime,
  CHECK_IN_NOTE_MAX,
  doseId,
  SEED_IDS,
  type AppData,
  type DataStore,
} from '../../data';
import { createTestStore, renderWithStore } from '../../data/testing';
import { PatientPage } from './PatientPage';

// A Tuesday. Before 2 PM the seeded morning doses are due at the seeding time.
const TODAY = '2026-03-10';
const MORNING_TIME = atLocalTime(TODAY, '08:30');
const BLOOD_PRESSURE = 'Sample blood pressure tablet';
const VITAMIN = 'Sample vitamin D capsule';
const MORNING = [
  doseId(SEED_IDS.bloodPressureMed, TODAY, 'morning'),
  doseId(SEED_IDS.vitaminMed, TODAY, 'morning'),
];

// Only the clock is faked, so user events keep their real timers.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(MORNING_TIME);
});
afterEach(() => {
  vi.useRealTimers();
});

interface SetUpOptions {
  /** When the data was seeded; the clock is set to it unless `clock` is given. */
  seededAt?: Date;
  clock?: Date;
  mutate?: (draft: AppData) => void;
  store?: DataStore;
}

function setUp({ seededAt = MORNING_TIME, clock = seededAt, mutate, store }: SetUpOptions = {}) {
  vi.setSystemTime(clock);
  return renderWithStore(<PatientPage />, {
    store: store ?? createTestStore({ now: seededAt, mutate }),
    userId: SEED_IDS.patient,
  });
}

type View = ReturnType<typeof setUp>;

const heading = (name: string | RegExp) => screen.getByRole('heading', { name });
const button = (name: string) => screen.getByRole('button', { name });
const queryButton = (name: string) => screen.queryByRole('button', { name });
const press = (view: View, name: string) => view.actions.click(button(name));
const choose = (view: View, name: string) => view.actions.click(screen.getByRole('radio', { name }));
const mainActions = (view: View) =>
  view.container.querySelectorAll('[data-slot="button"][data-variant="default"]');

const morningDoses = (view: View) =>
  view.store.getState().doses.filter((dose) => MORNING.includes(dose.id));
const newCheckIns = (view: View) =>
  view.store.getState().checkIns.filter((checkIn) => !checkIn.id.startsWith('checkin-seed'));

/** Leaves the check-in at once, which shows the medicine on its own screen. */
async function skipToMedicine(view: View) {
  await press(view, 'Start check-in');
  await press(view, 'Skip and show my medicine');
}

/** Answers the first two questions and stops at the fall, dizziness or chest pain one. */
async function goToSafetyQuestion(view: View) {
  await press(view, 'Start check-in');
  await choose(view, '4 - Good');
  await press(view, 'Next');
  await choose(view, 'Yes');
  await press(view, 'Next');
}

const changeStore = (view: View, recipe: (draft: AppData) => void) =>
  act(() => view.store.update(recipe));

const setMorning = (status: 'taken' | 'skipped' | 'missed') => (draft: AppData) => {
  for (const dose of draft.doses) if (MORNING.includes(dose.id)) dose.status = status;
};

describe('today', () => {
  it('puts the due medicines first, together, with one main action', () => {
    const view = setUp();
    const due = screen.getByRole('region', { name: 'Time for your morning medicine' });
    expect(due).toHaveTextContent(BLOOD_PRESSURE);
    expect(due).toHaveTextContent(VITAMIN);
    expect(due).toHaveTextContent('Take 1 capsule with breakfast.');
    expect(within(due).getByRole('heading', { level: 3 })).toHaveTextContent(
      'Open the Tuesday morning compartment',
    );
    expect(within(due).getByRole('table')).toHaveTextContent('OPEN');
    expect(mainActions(view)).toHaveLength(1);
    expect(mainActions(view)[0]).toHaveTextContent('I took it');
    expect(button('I am skipping it')).toBeEnabled();
    expect(button('Start check-in')).toBeEnabled();
    expect(button('Write a note')).toBeEnabled();

    const rest = screen.getByRole('region', { name: 'Also today' });
    expect(rest).toHaveTextContent('Evening, 8:00 PM');
    expect(rest).toHaveTextContent('Later');
    // The seeded red flag is from an earlier day.
    expect(screen.queryByRole('link', { name: 'Call 911' })).not.toBeInTheDocument();
  });

  it('draws the compartment as the organizer is printed', () => {
    setUp();
    const table = screen.getByRole('table');
    const days = within(table).getAllByRole('columnheader');
    expect(days.map((day) => day.textContent?.slice(0, 3))).toEqual([
      'MON',
      'TUE',
      'WED',
      'THU',
      'FRI',
      'SAT',
      'SUN',
    ]);
    const morning = within(table).getByRole('row', { name: /^Morning/ });
    const evening = within(table).getByRole('row', { name: /^Evening/ });
    // The morning compartments are the back row, next to the phone.
    expect(within(table).getAllByRole('row').slice(1)).toEqual([morning, evening]);
    expect(within(morning).getAllByRole('cell')[1]).toHaveTextContent('OPEN');
    expect(within(evening).getAllByRole('cell')[1]).toHaveTextContent('Keep closed');
    expect(within(table).getAllByText('OPEN')).toHaveLength(1);
  });

  it('records "I took it" straight from today, without a check-in', async () => {
    const view = setUp();
    await press(view, 'I took it');
    expect(heading('You took your morning medicine')).toHaveFocus();
    expect(mainActions(view)).toHaveLength(1);
    expect(morningDoses(view).map((dose) => dose.status)).toEqual(['taken', 'taken']);
    expect(newCheckIns(view)).toHaveLength(0);
  });

  it('skips the dose from today only after a second tap', async () => {
    const view = setUp();
    await press(view, 'I am skipping it');
    expect(morningDoses(view).map((dose) => dose.status)).toEqual(['scheduled', 'scheduled']);
    expect(mainActions(view)).toHaveLength(1);
    await press(view, 'Yes, I am skipping it');
    expect(morningDoses(view).map((dose) => dose.status)).toEqual(['skipped', 'skipped']);
  });

  it('shows where the voice agent will go, as text only', () => {
    setUp();
    for (const [region, title] of [
      ['Check-in', /Voice check-in/],
      ['A problem or your day', /Tell us about a problem/],
    ] as const) {
      const card = screen.getByRole('region', { name: region });
      const placeholder = within(card).getByRole('heading', { level: 3, name: title });
      expect(placeholder).toHaveTextContent('Coming soon');
      expect(within(placeholder.parentElement!).queryByRole('button')).not.toBeInTheDocument();
    }
    expect(
      screen.getByText(/will not diagnose, and it is not for emergencies/),
    ).toBeInTheDocument();
  });

  it('has a useful empty state before any medicine is added', () => {
    setUp({
      mutate: (draft) => {
        draft.medications = [];
        draft.doses = [];
        draft.checkIns = [];
        draft.alerts = [];
      },
    });
    expect(screen.getByRole('region', { name: 'No medicines yet' })).toHaveTextContent(
      'A linked family member can add them.',
    );
    expect(queryButton('I took it')).not.toBeInTheDocument();
    expect(queryButton('Start check-in')).not.toBeInTheDocument();
    expect(button('Write a note')).toBeEnabled();
  });

  it('says when the next medicine can be opened', () => {
    setUp({ mutate: setMorning('taken') });
    const card = screen.getByRole('region', { name: 'Nothing to take right now' });
    expect(card).toHaveTextContent('Next: evening medicine, at 8:00 PM');
    expect(card).toHaveTextContent('You can open it from 7:00 PM.');
    expect(queryButton('Start check-in')).not.toBeInTheDocument();
    expect(queryButton('I took it')).not.toBeInTheDocument();
  });

  it('says when everything for today is recorded', () => {
    setUp({
      mutate: (draft) => {
        for (const dose of draft.doses) if (dose.date === TODAY) dose.status = 'taken';
      },
    });
    const card = screen.getByRole('region', { name: 'All done for today' });
    expect(card).toHaveTextContent('Next: morning medicine, Wed, Mar 11 at 8:00 AM');
  });

  it('handles a day without medicine, and an empty schedule', () => {
    const view = setUp({
      mutate: (draft) => {
        draft.doses = draft.doses.filter((dose) => dose.date !== TODAY);
      },
    });
    expect(screen.getByRole('region', { name: 'No medicine scheduled today' })).toHaveTextContent(
      'Wed, Mar 11',
    );
    changeStore(view, (draft) => {
      draft.doses = [];
    });
    expect(screen.getByText('No later medicine is on the schedule.')).toBeInTheDocument();
  });

  it('warns against doubling up on a missed dose and does not offer it', () => {
    setUp({ mutate: setMorning('missed') });
    const missed = screen.getByRole('region', { name: 'Missed medicine' });
    expect(missed).toHaveTextContent(BLOOD_PRESSURE);
    expect(missed).toHaveTextContent('Do not take two doses at once.');
    expect(queryButton('Start check-in')).not.toBeInTheDocument();
    expect(queryButton('I took it')).not.toBeInTheDocument();
  });

  it('treats an overdue dose as passed without marking it missed', () => {
    const view = setUp({ clock: atLocalTime(TODAY, '09:31') });
    expect(screen.getByRole('region', { name: 'Missed medicine' })).toBeInTheDocument();
    expect(screen.getAllByText('Time passed')).toHaveLength(2);
    expect(queryButton('Start check-in')).not.toBeInTheDocument();
    expect(morningDoses(view).map((dose) => dose.status)).toEqual(['scheduled', 'scheduled']);
  });
});

describe('check-in and dose guide', () => {
  it('goes from check-in to taken', async () => {
    const view = setUp();
    await press(view, 'Start check-in');
    expect(heading('How do you feel today?')).toHaveFocus();
    expect(screen.getByText('Question 1 of 4')).toBeInTheDocument();
    expect(mainActions(view)).toHaveLength(1);
    await choose(view, '4 - Good');
    await press(view, 'Next');
    expect(heading('Have you eaten?')).toHaveFocus();
    await choose(view, 'Yes');
    await press(view, 'Next');
    await choose(view, 'No');
    await press(view, 'Next');
    await view.actions.type(
      screen.getByRole('textbox', { name: 'Is anything hard for you right now?' }),
      '  The lid is stiff. ',
    );
    await press(view, 'Save and show my medicine');

    expect(heading('Open the Tuesday morning compartment')).toHaveFocus();
    expect(screen.getAllByText('OPEN')).toHaveLength(1);
    expect(mainActions(view)).toHaveLength(1);

    await press(view, 'I took it');
    expect(heading('You took your morning medicine')).toHaveFocus();
    expect(screen.getByText('These are done. Do not take them again.')).toBeInTheDocument();
    expect(screen.getByText('Saved at 8:30 AM.')).toBeInTheDocument();

    const [checkIn, ...others] = newCheckIns(view);
    expect(others).toHaveLength(0);
    expect(checkIn).toMatchObject({
      doseIds: MORNING,
      skipped: false,
      redFlag: false,
      answers: { feeling: 4, ate: true, fallDizzyOrChestPain: false, struggles: 'The lid is stiff.' },
    });
    for (const dose of morningDoses(view)) {
      expect(dose).toMatchObject({
        status: 'taken',
        actedAt: MORNING_TIME.toISOString(),
        checkInId: checkIn!.id,
      });
    }

    await press(view, 'Done');
    expect(heading('Nothing to take right now')).toBeInTheDocument();
  });

  it('asks for an answer before moving on, and keeps answers when going back', async () => {
    const view = setUp();
    await press(view, 'Start check-in');
    await press(view, 'Next');
    expect(screen.getByRole('alert')).toHaveTextContent('Choose an answer');
    await choose(view, '2 - Bad');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await press(view, 'Next');
    await press(view, 'Previous question');
    expect(screen.getByRole('radio', { name: '2 - Bad' })).toBeChecked();
    await press(view, 'Back to today');
    expect(button('Start check-in')).toBeInTheDocument();
    expect(newCheckIns(view)).toHaveLength(0);
  });

  it('can leave the check-in at once, and records it as skipped', async () => {
    const view = setUp();
    await skipToMedicine(view);
    expect(heading('Open the Tuesday morning compartment')).toBeInTheDocument();
    expect(newCheckIns(view)).toEqual([
      expect.objectContaining({ skipped: true, redFlag: false, doseIds: MORNING }),
    ]);
    await press(view, 'I took it');
    const id = newCheckIns(view)[0]!.id;
    expect(morningDoses(view).map((dose) => dose.checkInId)).toEqual([id, id]);
  });

  it.each([0, 1, 2])('offers the skip after %i answered questions', async (answered) => {
    const view = setUp();
    await press(view, 'Start check-in');
    for (const answer of ['3 - Okay', 'No'].slice(0, answered)) {
      await choose(view, answer);
      await press(view, 'Next');
    }
    await press(view, 'Skip and show my medicine');
    expect(button('I took it')).toBeInTheDocument();
    expect(newCheckIns(view)).toEqual([expect.objectContaining({ skipped: true })]);
  });

  it('keeps the answers when only the optional last question is skipped', async () => {
    const view = setUp();
    await goToSafetyQuestion(view);
    await choose(view, 'No');
    await press(view, 'Next');
    await press(view, 'Skip and show my medicine');
    expect(newCheckIns(view)).toEqual([
      expect.objectContaining({
        skipped: false,
        answers: { feeling: 4, ate: true, fallDizzyOrChestPain: false, struggles: '' },
      }),
    ]);
  });

  it('lets a skipped check-in be answered afterwards, as the same record', async () => {
    const view = setUp();
    await skipToMedicine(view);
    await press(view, 'Back to today');
    expect(screen.getByText('You skipped the check-in.')).toBeInTheDocument();
    expect(button('I took it')).toBeInTheDocument();
    await press(view, 'Answer the check-in questions');
    await choose(view, '5 - Very good');
    await press(view, 'Next');
    await choose(view, 'Yes');
    await press(view, 'Next');
    await choose(view, 'No');
    await press(view, 'Next');
    expect(newCheckIns(view)).toEqual([expect.objectContaining({ skipped: false })]);
  });

  it('records nothing on skipping a dose until it is confirmed', async () => {
    const view = setUp();
    await skipToMedicine(view);
    await press(view, 'I am skipping it');
    expect(heading('Are you sure you are skipping it?')).toHaveFocus();
    await press(view, 'No, go back');
    expect(morningDoses(view).map((dose) => dose.status)).toEqual(['scheduled', 'scheduled']);
    await press(view, 'I am skipping it');
    await press(view, 'Yes, I am skipping it');
    expect(heading('You skipped your morning medicine')).toBeInTheDocument();
    expect(morningDoses(view).map((dose) => dose.status)).toEqual(['skipped', 'skipped']);
  });

  it('warns about a missed morning dose while guiding the evening one', async () => {
    const view = setUp({ seededAt: atLocalTime(TODAY, '20:00'), mutate: setMorning('missed') });
    await skipToMedicine(view);
    expect(heading('Open the Tuesday evening compartment')).toBeInTheDocument();
    const warning = screen.getByRole('region', { name: 'Take only what is listed above' });
    expect(warning).toHaveTextContent(VITAMIN);
    expect(warning).toHaveTextContent('Do not take two doses at once.');
  });

  it('says not to take a medicine from the same compartment early', async () => {
    const view = setUp({
      seededAt: atLocalTime(TODAY, '15:00'),
      mutate: (draft) => {
        const evening = draft.doses.find(
          (dose) => dose.id === doseId(SEED_IDS.bloodPressureMed, TODAY, 'evening'),
        )!;
        draft.doses.push({
          ...evening,
          id: 'dose-later',
          medicationName: 'Sample night tablet',
          dueAt: atLocalTime(TODAY, '20:00').toISOString(),
        });
      },
    });
    await skipToMedicine(view);
    expect(
      screen.getByText('Do not take Sample night tablet yet. It is due at 8:00 PM.'),
    ).toBeInTheDocument();
  });

  it('changes its advice when the time passes while the guide is open', async () => {
    const view = setUp();
    await skipToMedicine(view);
    changeStore(view, (draft) => {
      for (const dose of draft.doses) {
        if (MORNING.includes(dose.id)) dose.dueAt = atLocalTime(TODAY, '06:00').toISOString();
      }
    });
    expect(
      screen.getByRole('region', { name: 'The time for this medicine has passed' }),
    ).toHaveTextContent('ask your pharmacist or doctor');
  });
});

describe('changes made elsewhere', () => {
  it('does not record a dose a second time', async () => {
    const view = setUp();
    await skipToMedicine(view);
    changeStore(view, (draft) => {
      for (const dose of draft.doses) {
        if (MORNING.includes(dose.id)) Object.assign(dose, { status: 'taken', actedAt: 'earlier' });
      }
    });
    expect(heading('Nothing to record here')).toBeInTheDocument();
    expect(screen.getByText('Do not take a medicine marked "Taken" again.')).toBeInTheDocument();
    expect(queryButton('I took it')).not.toBeInTheDocument();
    expect(morningDoses(view).map((dose) => dose.actedAt)).toEqual(['earlier', 'earlier']);
  });

  it('records only the doses still waiting', async () => {
    const view = setUp();
    await skipToMedicine(view);
    changeStore(view, (draft) => {
      const vitamin = draft.doses.find((dose) => dose.id === MORNING[1])!;
      Object.assign(vitamin, { status: 'taken', actedAt: 'earlier' });
    });
    expect(screen.getByText(/is already recorded/)).toHaveTextContent(VITAMIN);
    await press(view, 'I took it');
    expect(morningDoses(view).map((dose) => dose.actedAt)).toEqual([
      MORNING_TIME.toISOString(),
      'earlier',
    ]);
  });

  it('explains when the dose was marked missed in the meantime', async () => {
    const view = setUp();
    await skipToMedicine(view);
    changeStore(view, setMorning('missed'));
    expect(heading('Nothing to record here')).toBeInTheDocument();
    expect(screen.getByText('Do not take two doses at once.', { exact: false })).toBeInTheDocument();
    expect(queryButton('I took it')).not.toBeInTheDocument();
  });

  it('explains when the schedule changed', async () => {
    const view = setUp();
    await skipToMedicine(view);
    changeStore(view, (draft) => {
      draft.doses = draft.doses.filter((dose) => !MORNING.includes(dose.id));
    });
    expect(screen.getByText(/The medicine schedule has changed/)).toBeInTheDocument();
  });
});

describe('fall, dizziness or chest pain', () => {
  it('is saved on the tap, even if the patient goes no further', async () => {
    const view = setUp();
    await goToSafetyQuestion(view);
    expect(newCheckIns(view)).toHaveLength(0);
    await choose(view, 'Yes');

    expect(newCheckIns(view)).toEqual([
      expect.objectContaining({
        redFlag: true,
        skipped: false,
        doseIds: MORNING,
        answers: { feeling: 4, ate: true, fallDizzyOrChestPain: true, struggles: '' },
      }),
    ]);
    const advice = screen.getByRole('alert');
    expect(advice).toHaveTextContent('Call 911 or someone nearby.');
    expect(within(advice).getByRole('link', { name: 'Call 911' })).toHaveAttribute(
      'href',
      'tel:911',
    );
    expect(
      within(advice).getByRole('link', { name: 'Call Daniel Sample (family)' }),
    ).toHaveAttribute('href', 'tel:+1-202-555-0142');

    // Leaves, and opens the page again.
    view.unmount();
    setUp({ store: view.store });
    expect(screen.getByRole('link', { name: 'Call 911' })).toBeInTheDocument();
    expect(button('I took it')).toBeEnabled();
  });

  it('never blocks the medicine, and stays one check-in through to taken', async () => {
    const view = setUp();
    await goToSafetyQuestion(view);
    await choose(view, 'Yes');
    await press(view, 'Next');
    expect(screen.getByRole('link', { name: 'Call 911' })).toBeInTheDocument();
    await view.actions.type(screen.getByRole('textbox'), 'Slipped.');
    await press(view, 'Save and show my medicine');
    await press(view, 'I took it');
    expect(screen.getByRole('link', { name: 'Call 911' })).toBeInTheDocument();
    expect(newCheckIns(view)).toEqual([
      expect.objectContaining({
        redFlag: true,
        answers: expect.objectContaining({ struggles: 'Slipped.' }),
      }),
    ]);
    expect(morningDoses(view).map((dose) => dose.status)).toEqual(['taken', 'taken']);
  });

  it.each(['Skip and show my medicine', 'Next'])(
    'keeps the red flag after "%s"',
    async (leave) => {
      const view = setUp();
      await goToSafetyQuestion(view);
      await choose(view, 'Yes');
      await choose(view, 'No');
      await press(view, leave);
      expect(newCheckIns(view)).toEqual([
        expect.objectContaining({ redFlag: true, skipped: false }),
      ]);
      expect(screen.getByRole('link', { name: 'Call 911' })).toBeInTheDocument();
    },
  );

  it('still shows the advice and the medicine when saving fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const view = setUp();
    vi.spyOn(view.store, 'update').mockImplementation(() => {
      throw new Error('storage is full');
    });
    await goToSafetyQuestion(view);
    await choose(view, 'Yes');
    expect(screen.getByRole('link', { name: 'Call 911' })).toBeInTheDocument();
    await press(view, 'Skip and show my medicine');
    expect(heading('Open the Tuesday morning compartment')).toBeInTheDocument();
    await press(view, 'I took it');
    expect(screen.getByRole('alert')).toHaveTextContent('could not be saved');
  });
});

describe('correcting a record', () => {
  it('can undo a mistaken tap and then warns against taking it twice', async () => {
    const view = setUp();
    await skipToMedicine(view);
    await press(view, 'I took it');
    await press(view, 'Undo');
    expect(morningDoses(view).map((dose) => dose.status)).toEqual(['scheduled', 'scheduled']);
    expect(screen.getAllByText(/do not take it again/)).toHaveLength(2);
  });

  it('records a missed dose as already taken only after a second tap', async () => {
    const view = setUp({ clock: atLocalTime(TODAY, '11:00'), mutate: setMorning('missed') });
    await view.actions.click(
      screen.getByRole('button', { name: new RegExp(`I already took this: ${VITAMIN}`) }),
    );
    expect(screen.getByText(/Do not take any/)).toBeInTheDocument();
    expect(morningDoses(view)[1]).toMatchObject({ status: 'missed' });
    await press(view, 'Yes, I had already taken it');
    expect(morningDoses(view)[1]).toMatchObject({ status: 'taken' });
    expect(screen.getByText(/recorded as taken late/)).toBeInTheDocument();
  });
});

describe('one main action', () => {
  it('stays "I took it" while a missed dose is being confirmed', async () => {
    const view = setUp({
      seededAt: atLocalTime(TODAY, '20:00'),
      mutate: setMorning('missed'),
    });
    await view.actions.click(
      screen.getByRole('button', { name: new RegExp(`I already took this: ${VITAMIN}`) }),
    );
    expect(mainActions(view)).toHaveLength(1);
    expect(mainActions(view)[0]).toHaveTextContent('I took it');
  });
});

describe('coming back to today', () => {
  it('does not take focus on first load', () => {
    setUp();
    expect(heading('My medicine today')).not.toHaveFocus();
  });

  it.each([
    ['Done', ['I took it', 'Done']],
    ['Back to today', ['Start check-in', 'Back to today']],
  ])('focuses the heading after "%s"', async (_label, buttons) => {
    const view = setUp();
    for (const name of buttons) await press(view, name);
    expect(heading('My medicine today')).toHaveFocus();
  });
});

describe('check-in after the dose', () => {
  it('is offered after "I took it" and never leads back to the medicine', async () => {
    const view = setUp();
    await press(view, 'I took it');
    await press(view, 'Answer the check-in questions');
    expect(queryButton('Skip and show my medicine')).not.toBeInTheDocument();
    await choose(view, '4 - Good');
    await press(view, 'Next');
    await choose(view, 'Yes');
    await press(view, 'Next');
    await choose(view, 'No');
    await press(view, 'Next');
    await press(view, 'Save my check-in');
    expect(heading('My medicine today')).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Your check-in is saved.');
    expect(newCheckIns(view)).toEqual([
      expect.objectContaining({ skipped: false, doseIds: MORNING }),
    ]);
  });

  it('can be left without recording anything', async () => {
    const view = setUp();
    await press(view, 'I took it');
    await press(view, 'Answer the check-in questions');
    await press(view, 'Skip the questions');
    expect(heading('My medicine today')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(newCheckIns(view)).toHaveLength(0);
  });

  it('is not offered again when there already is one', async () => {
    const view = setUp();
    await skipToMedicine(view);
    await press(view, 'I took it');
    expect(queryButton('Answer the check-in questions')).not.toBeInTheDocument();
  });

  it('still shows the emergency advice for a fall', async () => {
    const view = setUp();
    await press(view, 'I took it');
    await press(view, 'Answer the check-in questions');
    await choose(view, '2 - Bad');
    await press(view, 'Next');
    await choose(view, 'No');
    await press(view, 'Next');
    await choose(view, 'Yes');
    expect(screen.getByRole('link', { name: 'Call 911' })).toBeInTheDocument();
    expect(newCheckIns(view)).toEqual([expect.objectContaining({ redFlag: true })]);
  });
});

describe('writing a note', () => {
  const noteBox = () => screen.getByRole('textbox', { name: /A problem, or something/ });

  it('saves it for family without touching a dose or the check-in', async () => {
    const view = setUp();
    await press(view, 'Write a note');
    expect(heading('Write a note')).toHaveFocus();
    expect(screen.getByText(/not watched in real time/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Call 911' })).toHaveAttribute('href', 'tel:911');
    expect(screen.getByRole('link', { name: 'Call Daniel Sample (family)' })).toBeInTheDocument();
    expect(noteBox()).toHaveAttribute('maxlength', String(CHECK_IN_NOTE_MAX));
    expect(mainActions(view)).toHaveLength(1);
    await view.actions.type(noteBox(), '  The lid is stiff. ');
    await press(view, 'Save note');

    expect(heading('Note saved')).toHaveFocus();
    expect(screen.getByRole('region', { name: 'Your note' })).toHaveTextContent(
      'The lid is stiff.',
    );
    expect(screen.getByText(/may not be seen right away/)).toBeInTheDocument();
    const [note, ...others] = newCheckIns(view);
    expect(others).toHaveLength(0);
    expect(note).toMatchObject({
      note: 'The lid is stiff.',
      doseIds: [],
      skipped: true,
      redFlag: false,
    });

    await press(view, 'Done');
    expect(screen.queryByText('You skipped the check-in.')).not.toBeInTheDocument();
    expect(button('Start check-in')).toBeEnabled();
    expect(button('I took it')).toBeEnabled();
    expect(morningDoses(view).map((dose) => dose.status)).toEqual(['scheduled', 'scheduled']);
  });

  it('saves nothing when blank', async () => {
    const view = setUp();
    await press(view, 'Write a note');
    await view.actions.type(noteBox(), '   ');
    await press(view, 'Save note');
    expect(screen.getByRole('alert')).toHaveTextContent('Write something first.');
    expect(newCheckIns(view)).toHaveLength(0);
  });

  it('keeps what was typed when leaving, and when saving fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const view = setUp();
    await press(view, 'Write a note');
    await view.actions.type(noteBox(), 'Slept badly.');
    await press(view, 'Back to today');
    await press(view, 'Write a note');
    expect(noteBox()).toHaveValue('Slept badly.');
    vi.spyOn(view.store, 'update').mockImplementation(() => {
      throw new Error('storage is full');
    });
    await press(view, 'Save note');
    expect(screen.getByRole('alert')).toHaveTextContent('could not be saved');
    expect(noteBox()).toHaveValue('Slept badly.');
  });

  it('says so when no family member is linked', async () => {
    const view = setUp({
      mutate: (draft) => {
        draft.users = draft.users.filter((user) => user.role === 'patient');
      },
    });
    await press(view, 'Write a note');
    expect(screen.getByText(/No family member is linked yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Call 911' })).toBeInTheDocument();
    expect(screen.getByText(/No family phone number/)).toBeInTheDocument();
  });

  it('about the due dose does not pass for a skipped check-in', () => {
    const view = setUp();
    act(() => void addCheckInNote(view.store, { note: 'Felt tired.', doseIds: MORNING }));
    expect(screen.queryByText('You skipped the check-in.')).not.toBeInTheDocument();
    expect(button('Start check-in')).toBeEnabled();
  });
});
