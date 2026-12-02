// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { atLocalTime, doseId, SEED_IDS, type CheckInAnswers, type DataStore } from '../../data';
import { createTestStore } from '../../data/testing';
import { recordDoses, recordSkippedCheckIn, saveCheckInAnswers } from './records';

const NOW = atLocalTime('2026-03-10', '08:30');
const LATER = atLocalTime('2026-03-10', '08:45');
const MORNING = [
  doseId(SEED_IDS.bloodPressureMed, '2026-03-10', 'morning'),
  doseId(SEED_IDS.vitaminMed, '2026-03-10', 'morning'),
];
const FINE: CheckInAnswers = { feeling: 4, ate: true, fallDizzyOrChestPain: false, struggles: '' };
const FELL: CheckInAnswers = { ...FINE, fallDizzyOrChestPain: true };

const setUp = () => createTestStore({ now: NOW });
const doses = (store: DataStore) =>
  store.getState().doses.filter((dose) => MORNING.includes(dose.id));
const newCheckIns = (store: DataStore) =>
  store.getState().checkIns.filter((checkIn) => !checkIn.id.startsWith('checkin-seed'));

describe('recordDoses', () => {
  it('records every dose of the group once', () => {
    const store = setUp();
    expect(recordDoses(store, MORNING, 'taken', NOW).doseIds).toEqual(MORNING);

    const listener = vi.fn();
    store.subscribe(listener);
    expect(recordDoses(store, MORNING, 'skipped', LATER).doseIds).toEqual([]);
    expect(listener).not.toHaveBeenCalled();
    for (const dose of doses(store)) {
      expect(dose).toMatchObject({ status: 'taken', actedAt: NOW.toISOString() });
    }
  });

  it('leaves a missed dose alone and ignores a removed one', () => {
    const store = setUp();
    store.update((draft) => {
      draft.doses.find((dose) => dose.id === MORNING[0])!.status = 'missed';
      draft.doses = draft.doses.filter((dose) => dose.id !== MORNING[1]);
    });
    expect(recordDoses(store, MORNING, 'taken', NOW).doseIds).toEqual([]);
    expect(doses(store)).toHaveLength(1);
    expect(doses(store)[0]).toMatchObject({ status: 'missed' });
    expect(doses(store)[0]).not.toHaveProperty('actedAt');
  });

  it('links each dose to its check-in', () => {
    const store = setUp();
    const id = saveCheckInAnswers(store, { doseIds: MORNING, answers: FINE }, NOW);
    recordDoses(store, MORNING, 'taken', LATER);
    expect(doses(store).map((dose) => dose.checkInId)).toEqual([id, id]);
  });
});

describe('recordSkippedCheckIn', () => {
  it('is recorded once', () => {
    const store = setUp();
    recordSkippedCheckIn(store, MORNING, NOW);
    recordSkippedCheckIn(store, MORNING, LATER);
    expect(newCheckIns(store)).toEqual([
      expect.objectContaining({ skipped: true, redFlag: false, doseIds: MORNING }),
    ]);
    expect(newCheckIns(store)[0]).not.toHaveProperty('answers');
  });

  it('does not replace answers, or note anything when no dose is waiting', () => {
    const store = setUp();
    saveCheckInAnswers(store, { doseIds: MORNING, answers: FINE }, NOW);
    recordSkippedCheckIn(store, MORNING, LATER);
    expect(newCheckIns(store)).toHaveLength(1);
    expect(newCheckIns(store)[0]).toMatchObject({ skipped: false });

    const other = setUp();
    recordDoses(other, MORNING, 'taken', NOW);
    recordSkippedCheckIn(other, MORNING, LATER);
    expect(newCheckIns(other)).toHaveLength(0);
  });
});

describe('saveCheckInAnswers', () => {
  it('keeps a red flag once it has been saved', () => {
    const store = setUp();
    const checkInId = saveCheckInAnswers(store, { doseIds: MORNING, answers: FELL }, NOW);
    saveCheckInAnswers(store, { doseIds: MORNING, answers: FINE, checkInId }, LATER);
    expect(newCheckIns(store)).toEqual([
      expect.objectContaining({ id: checkInId, redFlag: true, answers: FELL }),
    ]);
  });

  it('completes an earlier skipped check-in', () => {
    const store = setUp();
    recordSkippedCheckIn(store, MORNING, NOW);
    saveCheckInAnswers(store, { doseIds: MORNING, answers: FELL }, LATER);
    expect(newCheckIns(store)).toEqual([
      expect.objectContaining({ skipped: false, redFlag: true, createdAt: LATER.toISOString() }),
    ]);
  });

  it('saves a worrying answer even when the doses are no longer waiting', () => {
    const store = setUp();
    recordDoses(store, MORNING, 'taken', NOW);
    saveCheckInAnswers(store, { doseIds: MORNING, answers: FELL }, LATER);
    expect(newCheckIns(store)).toEqual([expect.objectContaining({ redFlag: true })]);
  });
});
