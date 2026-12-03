import { addDays, dueAtFor, formatTime, weekdayOf } from './dates';
import { doseId } from './ids';
import { SLOTS, type Dose, type LocalDate, type Medication, type SlotTimes } from './types';

export interface GenerateDosesInput {
  medication: Medication;
  /** First date to cover. */
  startDate: LocalDate;
  /** How many dates to cover, including `startDate`. */
  numberOfDays: number;
  slotTimes: SlotTimes;
  /** Doses that already exist; their ids are not generated again. */
  existing?: readonly Dose[];
}

/**
 * Returns the NEW `scheduled` doses a medication needs in a date range. Pure and
 * idempotent: appending the result to `existing` and calling again returns `[]`.
 *
 * It only ever adds. Changing or removing doses after a medication is edited is
 * up to the caller. Slots on `startDate` that are already in the past are
 * included, so filter by `dueAt` if they should not be created. An inactive
 * medication gets no doses.
 */
export function generateDoses({
  medication,
  startDate,
  numberOfDays,
  slotTimes,
  existing = [],
}: GenerateDosesInput): Dose[] {
  if (!medication.active) return [];
  const known = new Set(existing.map((dose) => dose.id));
  const created: Dose[] = [];
  for (let offset = 0; offset < numberOfDays; offset += 1) {
    const date = addDays(startDate, offset);
    if (!medication.days.includes(weekdayOf(date))) continue;
    for (const slot of SLOTS) {
      if (!medication.slots.includes(slot)) continue;
      const id = doseId(medication.id, date, slot);
      if (known.has(id)) continue;
      created.push({
        id,
        medicationId: medication.id,
        medicationName: medication.name,
        date,
        slot,
        dueAt: dueAtFor(date, slot, slotTimes),
        status: 'scheduled',
      });
    }
  }
  return created;
}

/** Sort order: due time, then medication name. */
export function compareDoses(a: Dose, b: Dose): number {
  return a.dueAt.localeCompare(b.dueAt) || a.medicationName.localeCompare(b.medicationName);
}

/** The doses of one local date, sorted. Returns a new array. */
export function dosesOn(doses: readonly Dose[], date: LocalDate): Dose[] {
  return doses.filter((dose) => dose.date === date).sort(compareDoses);
}

const PREVIOUS = { scheduled: 'not recorded', taken: 'taken', skipped: 'skipped', missed: 'missed' };

/** A sentence saying how a dose record was corrected, or `null` if it was not. */
export function describeCorrection({ correction }: Dose): string | null {
  if (!correction) return null;
  const at = formatTime(correction.at);
  return correction.kind === 'taken_late'
    ? `Corrected: recorded as taken late at ${at}. It said "${PREVIOUS[correction.from]}" before.`
    : `Corrected: a "${PREVIOUS[correction.from]}" record was undone at ${at}.`;
}
