// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  addCheckInNote,
  atLocalTime,
  doseId,
  SEED_IDS,
  type CheckInAnswers,
  type DataStore,
} from '../../data';
import { createTestStore } from '../../data/testing';
import {
  latestCheckInFor,
  recordDoses,
  recordSkippedCheckIn,
  recordTakenLate,
  saveCheckInAnswers,
  undoDoses,
} from './records';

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

describe('corrections', () => {
  const at = (time: string) => atLocalTime('2026-03-10', time);

  it('undoes a fresh record and keeps what it said', () => {
    const store = setUp();
    recordDoses(store, MORNING, 'taken', NOW);
    expect(undoDoses(store, MORNING, at('08:40'))).toEqual(MORNING);
    for (const dose of doses(store)) {
      expect(dose.status).toBe('scheduled');
      expect(dose).not.toHaveProperty('actedAt');
      expect(dose.correction).toEqual({
        kind: 'undone',
        from: 'taken',
        at: at('08:40').toISOString(),
      });
    }
  });

  it('does not undo after 10 minutes', () => {
    const store = setUp();
    recordDoses(store, MORNING, 'skipped', NOW);
    expect(undoDoses(store, MORNING, at('08:41'))).toEqual([]);
    expect(doses(store)[0]).toMatchObject({ status: 'skipped' });
  });

  it('records a missed dose as taken late, with the time, and can undo that', () => {
    const store = setUp();
    store.update((draft) => {
      draft.doses.find((dose) => dose.id === MORNING[0])!.status = 'missed';
    });
    const late = at('11:00');
    expect(recordTakenLate(store, MORNING[0]!, late)).toBe(true);
    expect(doses(store)[0]).toMatchObject({
      status: 'taken',
      actedAt: late.toISOString(),
      correction: { kind: 'taken_late', from: 'missed', at: late.toISOString() },
    });
    expect(undoDoses(store, [MORNING[0]!], at('11:05'))).toHaveLength(1);
    expect(doses(store)[0]).toMatchObject({ status: 'scheduled', correction: { from: 'taken' } });
  });

  it('cannot record as late a dose still in time, recorded, or more than a day old', () => {
    const store = setUp();
    expect(recordTakenLate(store, MORNING[0]!, NOW)).toBe(false);
    expect(recordTakenLate(store, MORNING[0]!, atLocalTime('2026-03-11', '09:00'))).toBe(false);
    recordDoses(store, MORNING, 'skipped', NOW);
    expect(recordTakenLate(store, MORNING[0]!, at('11:00'))).toBe(false);
  });
});

describe('a note about the doses', () => {
  const withNote = () => {
    const store = setUp();
    const noteId = addCheckInNote(store, { note: 'Felt tired.', doseIds: MORNING }, NOW)!;
    const note = () => newCheckIns(store).find((checkIn) => checkIn.id === noteId);
    return { store, noteId, note };
  };

  it('does not count as a tap check-in', () => {
    const { store } = withNote();
    expect(latestCheckInFor(store.getState().checkIns, MORNING)).toBeUndefined();
  });

  it('does not stop a skipped check-in being recorded', () => {
    const { store, noteId } = withNote();
    recordSkippedCheckIn(store, MORNING, LATER);
    expect(newCheckIns(store).filter((checkIn) => checkIn.id !== noteId)).toEqual([
      expect.objectContaining({ skipped: true, doseIds: MORNING }),
    ]);
  });

  it('is never turned into an answered check-in', () => {
    const { store, noteId, note } = withNote();
    const before = note();
    const id = saveCheckInAnswers(store, { doseIds: MORNING, answers: FINE }, LATER);
    expect(id).not.toBe(noteId);
    expect(note()).toEqual(before);
  });

  it('is never linked to a dose', () => {
    const { store } = withNote();
    recordDoses(store, MORNING, 'taken', LATER);
    for (const dose of doses(store)) expect(dose).not.toHaveProperty('checkInId');
  });

  it('written after the check-in does not hide it', () => {
    const store = setUp();
    const id = saveCheckInAnswers(store, { doseIds: MORNING, answers: FINE }, NOW);
    addCheckInNote(store, { note: 'Felt tired.', doseIds: MORNING }, LATER);
    expect(latestCheckInFor(store.getState().checkIns, MORNING)?.id).toBe(id);
  });
});
