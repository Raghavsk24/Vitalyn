import { SLOTS, WEEKDAY_NAMES, type Slot, type Weekday } from '../../data';
import { ALL_DAYS } from './schedule';

export const SLOT_LABELS: Record<Slot, string> = {
  morning: 'Morning',
  evening: 'Evening',
};

/** e.g. `Morning` or `Morning and evening`. */
export function describeSlots(slots: readonly Slot[]): string {
  const text = SLOTS.filter((slot) => slots.includes(slot)).join(' and ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** e.g. `Every day` or `Tuesday, Friday`. */
export function describeDays(days: readonly Weekday[]): string {
  if (ALL_DAYS.every((day) => days.includes(day))) return 'Every day';
  return ALL_DAYS.filter((day) => days.includes(day))
    .map((day) => WEEKDAY_NAMES[day])
    .join(', ');
}
