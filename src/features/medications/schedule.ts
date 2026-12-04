/**
 * Medication schedule rules. Everything here works on a plain `AppData` (a store
 * draft or a snapshot) and takes the current time as an argument.
 *
 * One rule protects history: only doses that are still `scheduled`, untouched and
 * due in the future may be changed or removed. New doses are only ever created in
 * the future, within the next `WINDOW_DAYS` days.
 */
import {
  addDays,
  dosesOn,
  generateDoses,
  SLOTS,
  toLocalDateString,
  weekdayOf,
  type AppData,
  type Dose,
  type LocalDate,
  type Medication,
  type Slot,
  type Weekday,
} from '../../data';

/** How many dates are kept filled with doses, counting today. */
export const WINDOW_DAYS = 7;

export const NAME_MAX_LENGTH = 80;
export const INSTRUCTIONS_MAX_LENGTH = 300;

export const ALL_DAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6];

/** What the family member fills in. */
export interface MedicationInput {
  name: string;
  instructions: string;
  days: Weekday[];
  slots: Slot[];
}

export type MedicationErrors = Partial<Record<keyof MedicationInput, string>>;

export type SaveResult =
  | { status: 'saved'; medication: Medication }
  | { status: 'invalid'; errors: MedicationErrors }
  /** The medication no longer exists, for example it was removed in another tab. */
  | { status: 'not-found' };

/** Trims text and puts days and slots in a fixed order without repeats. */
export function normalizeInput(input: MedicationInput): MedicationInput {
  return {
    name: input.name.trim().replace(/\s+/g, ' '),
    instructions: input.instructions.trim(),
    days: ALL_DAYS.filter((day) => input.days.includes(day)),
    slots: SLOTS.filter((slot) => input.slots.includes(slot)),
  };
}

/**
 * Returns a message for each field that is not acceptable; `{}` when all are.
 * `editingId` is the medication being edited, which may keep its own name.
 */
export function validateMedication(
  input: MedicationInput,
  medications: readonly Medication[],
  editingId?: string,
): MedicationErrors {
  const { name, instructions, days, slots } = normalizeInput(input);
  const errors: MedicationErrors = {};
  // One medicine may have several records, as long as no compartment gets it twice.
  const sameName = (other: Medication) =>
    other.id !== editingId &&
    other.name.toLowerCase() === name.toLowerCase() &&
    // Without days or slots to compare yet, it counts as the same.
    (days.length === 0 || other.days.some((day) => days.includes(day))) &&
    (slots.length === 0 || other.slots.some((slot) => slots.includes(slot)));

  if (!name) errors.name = 'Enter the name of the medication.';
  else if (name.length > NAME_MAX_LENGTH) {
    errors.name = `Use ${NAME_MAX_LENGTH} characters or fewer for the name.`;
  } else if (medications.some(sameName)) {
    errors.name = 'There is already a medication with this name. Edit that one instead.';
  }

  if (!instructions) errors.instructions = 'Enter instructions, for example how much to take.';
  else if (instructions.length > INSTRUCTIONS_MAX_LENGTH) {
    errors.instructions = `Use ${INSTRUCTIONS_MAX_LENGTH} characters or fewer for the instructions.`;
  }

  if (days.length === 0) errors.days = 'Choose at least one day of the week.';
  if (slots.length === 0) errors.slots = 'Choose morning, evening or both.';
  return errors;
}

/** True for the only doses a schedule change may alter or remove. */
export function isChangeable(dose: Dose, now: Date): boolean {
  return (
    dose.status === 'scheduled' &&
    dose.actedAt === undefined &&
    dose.checkInId === undefined &&
    Date.parse(dose.dueAt) > now.getTime()
  );
}

/** The dates of the rolling window, today first. */
export function windowDates(now: Date): LocalDate[] {
  const today = toLocalDateString(now);
  return Array.from({ length: WINDOW_DAYS }, (_, offset) => addDays(today, offset));
}

/** Doses the window still lacks for one medication. Never returns a past one. */
function missingDoses(data: AppData, medication: Medication, now: Date): Dose[] {
  return generateDoses({
    medication,
    startDate: toLocalDateString(now),
    numberOfDays: WINDOW_DAYS,
    slotTimes: data.settings.slotTimes,
    existing: data.doses,
  }).filter((dose) => Date.parse(dose.dueAt) > now.getTime());
}

const isOnSchedule = (dose: Dose, medication: Medication) =>
  medication.active &&
  medication.days.includes(weekdayOf(dose.date)) &&
  medication.slots.includes(dose.slot);

/**
 * Brings the changeable doses of one medication in line with its current record
 * (`undefined` once it has been removed): drops those no longer on the schedule,
 * renames the rest and adds the missing ones.
 */
export function applySchedule(draft: AppData, medicationId: string, now: Date): void {
  const medication = draft.medications.find((candidate) => candidate.id === medicationId);
  draft.doses = draft.doses.filter(
    (dose) =>
      dose.medicationId !== medicationId ||
      !isChangeable(dose, now) ||
      (medication !== undefined && isOnSchedule(dose, medication)),
  );
  if (!medication) return;
  for (const dose of draft.doses) {
    if (dose.medicationId === medicationId && isChangeable(dose, now)) {
      dose.medicationName = medication.name;
    }
  }
  draft.doses.push(...missingDoses(draft, medication, now));
}

/**
 * Fills the window for every active medication. Only adds, so running it again,
 * or from a second tab, changes nothing. Call it inside `store.update`.
 */
export function topUpDoses(draft: AppData, now: Date): void {
  for (const medication of draft.medications) {
    draft.doses.push(...missingDoses(draft, medication, now));
  }
}

/** Adds a new active medication under `id` and creates its coming doses. */
export function addMedication(
  draft: AppData,
  id: string,
  input: MedicationInput,
  now: Date,
): SaveResult {
  const errors = validateMedication(input, draft.medications);
  if (Object.keys(errors).length > 0) return { status: 'invalid', errors };
  const medication: Medication = {
    id,
    ...normalizeInput(input),
    active: true,
    createdAt: now.toISOString(),
  };
  draft.medications.push(medication);
  applySchedule(draft, id, now);
  return { status: 'saved', medication };
}

export function updateMedication(
  draft: AppData,
  id: string,
  input: MedicationInput,
  now: Date,
): SaveResult {
  const medication = draft.medications.find((candidate) => candidate.id === id);
  if (!medication) return { status: 'not-found' };
  const errors = validateMedication(input, draft.medications, id);
  if (Object.keys(errors).length > 0) return { status: 'invalid', errors };
  Object.assign(medication, normalizeInput(input));
  applySchedule(draft, id, now);
  return { status: 'saved', medication };
}

/**
 * Stops (`active: false`) or restarts a medication. Returns false when it no
 * longer exists.
 */
export function setMedicationActive(
  draft: AppData,
  id: string,
  active: boolean,
  now: Date,
): boolean {
  const medication = draft.medications.find((candidate) => candidate.id === id);
  if (!medication) return false;
  medication.active = active;
  applySchedule(draft, id, now);
  return true;
}

/**
 * Deletes a medication and its changeable doses. All other doses stay as history.
 * Returns false when it was already gone.
 */
export function removeMedication(draft: AppData, id: string, now: Date): boolean {
  const index = draft.medications.findIndex((candidate) => candidate.id === id);
  if (index === -1) return false;
  draft.medications.splice(index, 1);
  applySchedule(draft, id, now);
  return true;
}

export interface WeekDay {
  date: LocalDate;
  doses: Record<Slot, Dose[]>;
}

/** The doses of the window, grouped by date and slot. */
export function buildWeek(doses: readonly Dose[], now: Date): WeekDay[] {
  return windowDates(now).map((date) => {
    const onDate = dosesOn(doses, date);
    return {
      date,
      doses: {
        morning: onDate.filter((dose) => dose.slot === 'morning'),
        evening: onDate.filter((dose) => dose.slot === 'evening'),
      },
    };
  });
}
