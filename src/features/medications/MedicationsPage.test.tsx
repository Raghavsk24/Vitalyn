import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { atLocalTime, SEED_IDS, WEEKDAY_NAMES, type AppData } from '../../data';
import { createTestStore, renderWithStore } from '../../data/testing';
import { MedicationsPage } from './MedicationsPage';
import { removeMedication } from './schedule';

// 2026-03-10 is a Tuesday. Noon: the 8 AM slot has passed, 8 PM has not.
const NOON = atLocalTime('2026-03-10', '12:00');
const VITAMIN = 'Sample vitamin D capsule';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOON);
});

afterEach(() => {
  vi.useRealTimers();
});

function renderPage(mutate?: (draft: AppData) => void) {
  const store = createTestStore({ now: NOON, mutate });
  return renderWithStore(<MedicationsPage />, { store, userId: SEED_IDS.family });
}

const button = (name: string) => screen.getByRole('button', { name });
const queryButton = (name: string) => screen.queryByRole('button', { name });
const textbox = (name: string) => screen.getByRole('textbox', { name });
const checkbox = (name: RegExp) => screen.getByRole('checkbox', { name });
const status = () => screen.getByRole('status');
const dosesOfMed = (data: AppData, id: string) => data.doses.filter((d) => d.medicationId === id);
const card = (name: string) => screen.getByRole('region', { name });

describe('MedicationsPage', () => {
  it('lists the medications of the patient and their coming week', () => {
    renderPage();
    expect(screen.getByText('The medication schedule for Rose Sample.')).toBeInTheDocument();
    const list = within(card('Current medications'));
    expect(list.getByRole('heading', { name: VITAMIN })).toBeInTheDocument();
    expect(list.getByText('Take 1 capsule with breakfast.')).toBeInTheDocument();
    expect(list.getByText('Every day. Morning.')).toBeInTheDocument();
    expect(within(card('Next 7 days')).getAllByRole('row')).toHaveLength(8);
    expect(screen.queryByRole('region', { name: 'Stopped medications' })).not.toBeInTheDocument();
  });

  it('adds a medication on the chosen days and shows it in the week', async () => {
    const { actions, store } = renderPage();
    await actions.click(button('Add a medication'));
    expect(textbox('Name')).toHaveFocus();

    await actions.type(textbox('Name'), 'Sample allergy tablet');
    await actions.type(textbox('Instructions'), 'Take 1 tablet.');
    for (const day of WEEKDAY_NAMES) {
      if (day !== 'Tuesday' && day !== 'Friday') {
        await actions.click(checkbox(new RegExp(day)));
      }
    }
    await actions.click(checkbox(/^Morning/));
    await actions.click(checkbox(/^Evening/));
    await actions.click(button('Add medication'));

    const added = store.getState().medications.at(-1)!;
    expect(added).toMatchObject({ days: [2, 5], slots: ['morning', 'evening'], active: true });
    // Today's morning has passed: this evening, then Friday morning and evening.
    expect(dosesOfMed(store.getState(), added.id).map((d) => `${d.date} ${d.slot}`)).toEqual([
      '2026-03-10 evening',
      '2026-03-13 morning',
      '2026-03-13 evening',
    ]);
    expect(status()).toHaveTextContent('Added Sample allergy tablet.');
    expect(button('Add a medication')).toHaveFocus();
    expect(within(card('Next 7 days')).getAllByText('Sample allergy tablet')).toHaveLength(3);
    expect(screen.getByText('Tuesday, Friday. Morning and evening.')).toBeInTheDocument();
  });

  it('explains what is missing and saves nothing', async () => {
    const { actions, store } = renderPage();
    const before = store.getState();
    await actions.click(button('Add a medication'));
    for (const day of WEEKDAY_NAMES) await actions.click(checkbox(new RegExp(day)));
    await actions.click(button('Add medication'));

    expect(screen.getByRole('alert')).toHaveTextContent('Not saved.');
    expect(textbox('Name')).toHaveAttribute('aria-invalid', 'true');
    expect(textbox('Name')).toHaveAccessibleDescription('Enter the name of the medication.');
    expect(textbox('Name')).toHaveFocus();
    expect(textbox('Instructions')).toHaveAccessibleDescription(/Enter instructions/);
    expect(screen.getByRole('group', { name: 'Days of the week' })).toHaveAccessibleDescription(
      'Choose at least one day of the week.',
    );
    expect(screen.getByRole('group', { name: 'Time of day' })).toHaveAccessibleDescription(
      'Choose morning, evening or both.',
    );
    expect(store.getState()).toBe(before);
  });

  it('moves focus to the first field that needs attention', async () => {
    const { actions } = renderPage();
    await actions.click(button('Add a medication'));
    await actions.type(textbox('Name'), VITAMIN.toUpperCase());
    await actions.type(textbox('Instructions'), 'Take 1 capsule.');
    await actions.click(button('Add medication'));
    expect(textbox('Name')).toHaveAccessibleDescription(/already a medication/);

    await actions.type(textbox('Name'), ' two');
    await actions.click(button('Add medication'));
    expect(checkbox(/^Morning/)).toHaveFocus();
  });

  it('edits a medication without rewriting its history', async () => {
    const { actions, store } = renderPage();
    const past = dosesOfMed(store.getState(), SEED_IDS.vitaminMed).filter(
      (dose) => Date.parse(dose.dueAt) <= NOON.getTime(),
    );
    await actions.click(button(`Edit ${VITAMIN}`));
    expect(textbox('Name')).toHaveValue(VITAMIN);
    expect(checkbox(/^Morning/)).toBeChecked();

    await actions.clear(textbox('Name'));
    await actions.type(textbox('Name'), 'Sample vitamin D3');
    await actions.click(checkbox(/^Morning/));
    await actions.click(checkbox(/^Evening/));
    await actions.click(button('Save changes'));

    const doses = dosesOfMed(store.getState(), SEED_IDS.vitaminMed);
    expect(doses).toEqual(expect.arrayContaining(past));
    const upcoming = doses.filter((dose) => Date.parse(dose.dueAt) > NOON.getTime());
    expect(upcoming).toHaveLength(7);
    for (const dose of upcoming) {
      expect(dose).toMatchObject({ slot: 'evening', medicationName: 'Sample vitamin D3' });
    }
    expect(status()).toHaveTextContent('Saved Sample vitamin D3.');
    expect(button('Edit Sample vitamin D3')).toHaveFocus();
  });

  it('discards an edit on cancel', async () => {
    const { actions, store } = renderPage();
    const before = store.getState();
    await actions.click(button(`Edit ${VITAMIN}`));
    await actions.type(textbox('Name'), ' changed');
    await actions.click(button('Cancel'));
    expect(store.getState()).toBe(before);
    expect(button(`Edit ${VITAMIN}`)).toHaveFocus();
  });

  it('removes a medication only after confirmation and keeps its history', async () => {
    const { actions, store } = renderPage();
    const before = store.getState();
    await actions.click(button(`Remove ${VITAMIN}`));
    expect(screen.getByRole('group', { name: `Remove ${VITAMIN}?` })).toHaveAccessibleDescription(
      /Past doses, including any already due, stay/,
    );
    expect(button('Keep it')).toHaveFocus();
    expect(store.getState()).toBe(before);

    await actions.click(button('Keep it'));
    expect(store.getState()).toBe(before);
    expect(button(`Remove ${VITAMIN}`)).toHaveFocus();

    await actions.click(button(`Remove ${VITAMIN}`));
    await actions.click(button('Yes, remove'));

    const after = store.getState();
    expect(after.medications.map((m) => m.id)).toEqual([SEED_IDS.bloodPressureMed]);
    const kept = dosesOfMed(after, SEED_IDS.vitaminMed);
    expect(kept).toHaveLength(7);
    expect(kept.every((dose) => Date.parse(dose.dueAt) <= NOON.getTime())).toBe(true);
    expect(status()).toHaveTextContent(`Removed ${VITAMIN}. Past doses are kept.`);
    expect(queryButton(`Edit ${VITAMIN}`)).not.toBeInTheDocument();
    expect(button('Add a medication')).toHaveFocus();
    // Today's morning dose is already due, so the week still shows it.
    expect(within(card('Next 7 days')).getAllByText(VITAMIN)).toHaveLength(1);
  });

  it('stops a medication and starts it again', async () => {
    const { actions, store } = renderPage();
    const count = dosesOfMed(store.getState(), SEED_IDS.vitaminMed).length;
    await actions.click(button(`Stop ${VITAMIN}`));

    const stopped = within(card('Stopped medications'));
    expect(stopped.getByRole('heading', { name: VITAMIN })).toBeInTheDocument();
    expect(dosesOfMed(store.getState(), SEED_IDS.vitaminMed)).toHaveLength(count - 6);
    expect(button(`Start again ${VITAMIN}`)).toHaveFocus();

    await actions.click(button(`Start again ${VITAMIN}`));
    expect(dosesOfMed(store.getState(), SEED_IDS.vitaminMed)).toHaveLength(count);
    expect(screen.queryByRole('region', { name: 'Stopped medications' })).not.toBeInTheDocument();
  });

  it('closes a form whose medication was removed elsewhere', async () => {
    const { actions, store } = renderPage();
    await actions.click(button(`Edit ${VITAMIN}`));
    act(() => store.update((draft) => void removeMedication(draft, SEED_IDS.vitaminMed, NOON)));

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(status()).toHaveTextContent('That medication is no longer in the list.');
  });

  it('says so when there are no medications', () => {
    renderPage((draft) => {
      draft.medications = [];
      draft.doses = [];
    });
    expect(screen.getByText(/^No current medications\./)).toBeInTheDocument();
    expect(within(card('Next 7 days')).getAllByText('No dose')).toHaveLength(14);
  });
});
