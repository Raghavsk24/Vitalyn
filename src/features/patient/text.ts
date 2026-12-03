import { WEEKDAY_NAMES, weekdayOf, type LocalDate, type Slot, type Weekday } from '@/data';

export const SLOT_NAMES: Record<Slot, string> = { morning: 'Morning', evening: 'Evening' };

/** The row names printed on the organizer. */
export const COMPARTMENT_LABELS: Record<Slot, string> = { morning: 'AM', evening: 'PM' };

/** The day name printed on the organizer, e.g. `MON`. */
export const dayLabel = (day: Weekday) => WEEKDAY_NAMES[day].slice(0, 3).toUpperCase();

/** Shown with a medicine whose record was undone. */
export const UNDONE_WARNING =
  'You undid an earlier record. If you already swallowed this, do not take it again.';

export const weekdayName = (date: LocalDate) => WEEKDAY_NAMES[weekdayOf(date)];

/** Shown wherever a missed dose is mentioned. */
export const NO_DOUBLE_DOSE =
  'Do not take two doses at once. Ask your pharmacist or doctor before taking a missed medicine.';

/** Shown when a write fails. */
export const NOT_SAVED = 'That could not be saved. Please try again, or tell your family.';
