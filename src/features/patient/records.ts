/**
 * Everything the patient view writes. Each check ("is it still scheduled?",
 * "is there already a check-in?") happens inside the recipe, against the latest
 * data, because another tab may have changed it.
 *
 * The patient view records a `scheduled` dose as `taken` or `skipped`, and can
 * correct a record: undo a fresh tap, or say that a missed dose was taken late.
 * Every correction is kept on the dose. Alerts and calls already made stay.
 */
import {
  createId,
  toLocalDateString,
  type CheckIn,
  type CheckInAnswers,
  type DataStore,
  type Dose,
  type LocalDate,
} from '../../data';

/** A note on its own is stored as a check-in, but is not a tap check-in. */
const isNoteOnly = (checkIn: CheckIn) => checkIn.skipped && Boolean(checkIn.note);

/**
 * The newest tap check-in, answered or skipped, that covers all of these doses.
 * Notes on their own are ignored, so one can never pass for a skipped check-in,
 * be turned into an answered one or be linked to a dose.
 */
export function latestCheckInFor<T extends CheckIn>(
  checkIns: readonly T[],
  doseIds: readonly string[],
): T | undefined {
  if (doseIds.length === 0) return undefined;
  return checkIns
    .filter(
      (checkIn) => !isNoteOnly(checkIn) && doseIds.every((id) => checkIn.doseIds.includes(id)),
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .at(-1);
}

export function hasRedFlagOn(checkIns: readonly CheckIn[], date: LocalDate): boolean {
  return checkIns.some(
    (checkIn) => checkIn.redFlag && toLocalDateString(new Date(checkIn.createdAt)) === date,
  );
}

/** Notes that the questions were skipped, unless these doses already have a check-in. */
export function recordSkippedCheckIn(
  store: DataStore,
  doseIds: readonly string[],
  now = new Date(),
): void {
  store.update((draft) => {
    if (latestCheckInFor(draft.checkIns, doseIds)) return;
    const waiting = draft.doses.some(
      (dose) => doseIds.includes(dose.id) && dose.status === 'scheduled',
    );
    if (!waiting) return;
    draft.checkIns.push({
      id: createId('checkin'),
      createdAt: now.toISOString(),
      doseIds: [...doseIds],
      skipped: true,
      redFlag: false,
    });
  });
}

export interface SaveAnswersInput {
  doseIds: readonly string[];
  answers: CheckInAnswers;
  /** The check-in being filled in, once it has been saved. */
  checkInId?: string;
}

/**
 * Creates or completes a check-in and returns its id. It is saved whatever has
 * happened to the doses, so a worrying answer is never lost. A red flag, once
 * saved, stays: someone may already have been alerted.
 */
export function saveCheckInAnswers(
  store: DataStore,
  { doseIds, answers, checkInId }: SaveAnswersInput,
  now = new Date(),
): string {
  let savedId = '';
  store.update((draft) => {
    let checkIn = draft.checkIns.find((candidate) => candidate.id === checkInId);
    if (!checkIn) {
      // Answering after having skipped completes that record.
      const earlier = latestCheckInFor(draft.checkIns, doseIds);
      if (earlier?.skipped) {
        checkIn = earlier;
        checkIn.createdAt = now.toISOString();
      }
    }
    if (!checkIn) {
      checkIn = {
        id: createId('checkin'),
        createdAt: now.toISOString(),
        doseIds: [...doseIds],
        skipped: false,
        redFlag: false,
      };
      draft.checkIns.push(checkIn);
    }
    checkIn.skipped = false;
    checkIn.redFlag = checkIn.redFlag || answers.fallDizzyOrChestPain;
    checkIn.answers = { ...answers, fallDizzyOrChestPain: checkIn.redFlag };
    savedId = checkIn.id;
  });
  return savedId;
}

export interface RecordResult {
  status: 'taken' | 'skipped';
  at: string;
  /** The doses this call changed. Others were already recorded, missed or removed. */
  doseIds: string[];
}

export function recordDoses(
  store: DataStore,
  doseIds: readonly string[],
  status: RecordResult['status'],
  now = new Date(),
): RecordResult {
  const at = now.toISOString();
  let changed: string[] = [];
  store.update((draft) => {
    const waiting = draft.doses.filter(
      (dose) => doseIds.includes(dose.id) && dose.status === 'scheduled',
    );
    for (const dose of waiting) {
      dose.status = status;
      dose.actedAt = at;
      const checkIn = latestCheckInFor(draft.checkIns, [dose.id]);
      if (checkIn) dose.checkInId = checkIn.id;
    }
    changed = waiting.map((dose) => dose.id);
  });
  return { status, at, doseIds: changed };
}

/** How long after a tap it can be undone. */
export const UNDO_MINUTES = 10;
/** How long after its due time a missed dose can be recorded as taken. */
export const LATE_RECORD_HOURS = 24;

export function canUndo(dose: Dose, now: Date): boolean {
  if ((dose.status !== 'taken' && dose.status !== 'skipped') || !dose.actedAt) return false;
  return now.getTime() - Date.parse(dose.actedAt) <= UNDO_MINUTES * 60_000;
}

/** Takes back a fresh "taken" or "skipped". Returns the ids that changed. */
export function undoDoses(store: DataStore, doseIds: readonly string[], now = new Date()): string[] {
  let changed: string[] = [];
  store.update((draft) => {
    const undone = draft.doses.filter((dose) => doseIds.includes(dose.id) && canUndo(dose, now));
    for (const dose of undone) {
      dose.correction = { kind: 'undone', from: dose.status, at: now.toISOString() };
      // The alert rules mark it missed again if its time has already run out.
      dose.status = 'scheduled';
      delete dose.actedAt;
    }
    changed = undone.map((dose) => dose.id);
  });
  return changed;
}

/** True for a dose, missed or past its time, that can still be recorded as taken. */
export function canRecordLate(dose: Dose, now: Date, graceMinutes: number): boolean {
  const late = now.getTime() - Date.parse(dose.dueAt);
  if (late > LATE_RECORD_HOURS * 60 * 60_000) return false;
  return dose.status === 'missed' || (dose.status === 'scheduled' && late > graceMinutes * 60_000);
}

/** Notes that a missed dose had been swallowed. Returns false if nothing changed. */
export function recordTakenLate(store: DataStore, doseId: string, now = new Date()): boolean {
  let changed = false;
  store.update((draft) => {
    const dose = draft.doses.find((candidate) => candidate.id === doseId);
    if (!dose || !canRecordLate(dose, now, draft.settings.graceMinutes)) return;
    const at = now.toISOString();
    dose.correction = { kind: 'taken_late', from: dose.status, at };
    dose.status = 'taken';
    dose.actedAt = at;
    changed = true;
  });
  return changed;
}
