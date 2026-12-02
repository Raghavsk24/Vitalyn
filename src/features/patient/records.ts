/**
 * Everything the patient view writes. Each check ("is it still scheduled?",
 * "is there already a check-in?") happens inside the recipe, against the latest
 * data, because another tab may have changed it.
 *
 * The patient view only ever moves a dose from `scheduled` to `taken` or
 * `skipped`.
 */
import {
  createId,
  toLocalDateString,
  type CheckIn,
  type CheckInAnswers,
  type DataStore,
  type LocalDate,
} from '../../data';

/** The newest check-in that covers all of these doses. */
export function latestCheckInFor<T extends CheckIn>(
  checkIns: readonly T[],
  doseIds: readonly string[],
): T | undefined {
  if (doseIds.length === 0) return undefined;
  return checkIns
    .filter((checkIn) => doseIds.every((id) => checkIn.doseIds.includes(id)))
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
