import { WEEKDAY_NAMES, weekdayOf, type LocalDate, type Slot } from '../../data';

export const SLOT_NAMES: Record<Slot, string> = { morning: 'Morning', evening: 'Evening' };

/** Shown with a medicine whose record was undone. */
export const UNDONE_WARNING =
  'You undid an earlier record. If you already swallowed this, do not take it again.';

export const weekdayName = (date: LocalDate) => WEEKDAY_NAMES[weekdayOf(date)];

/** Shown wherever a missed dose is mentioned. */
export const NO_DOUBLE_DOSE =
  'Do not take two doses at once. Ask your pharmacist or doctor before taking a missed medicine.';
