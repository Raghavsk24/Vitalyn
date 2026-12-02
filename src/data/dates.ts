import type { ClockTime, IsoDateTime, LocalDate, Slot, SlotTimes, Weekday } from './types';

/** Indexed by `Weekday` (0 = Sunday). */
export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const pad = (value: number) => String(value).padStart(2, '0');

/** The calendar date of `date` in local time. Do not use `toISOString().slice(0, 10)`: that is UTC. */
export function toLocalDateString(date: Date = new Date()): LocalDate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local midnight at the start of a `YYYY-MM-DD` date. */
export function parseLocalDate(value: LocalDate): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error(`Not a YYYY-MM-DD date: ${value}`);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** Calendar arithmetic; safe across month ends and daylight saving changes. */
export function addDays(value: LocalDate, amount: number): LocalDate {
  const date = parseLocalDate(value);
  date.setDate(date.getDate() + amount);
  return toLocalDateString(date);
}

export function weekdayOf(value: LocalDate): Weekday {
  return parseLocalDate(value).getDay() as Weekday;
}

/** The instant a local wall-clock time happens on a local date. */
export function atLocalTime(value: LocalDate, time: ClockTime): Date {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) throw new Error(`Not a HH:MM time: ${time}`);
  const date = parseLocalDate(value);
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
}

export function dueAtFor(value: LocalDate, slot: Slot, slotTimes: SlotTimes): IsoDateTime {
  return atLocalTime(value, slotTimes[slot]).toISOString();
}

/** e.g. `8:00 AM`, in local time. */
export function formatTime(value: IsoDateTime): string {
  return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

/** e.g. `Tue, Mar 10`. */
export function formatDate(value: LocalDate): string {
  return parseLocalDate(value).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
