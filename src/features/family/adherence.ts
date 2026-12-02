import { addDays, toLocalDateString, type Dose, type LocalDate } from '../../data';

/** The dashboard looks back over today and the six days before it. */
export const WINDOW_DAYS = 7;

const MINUTE = 60_000;

/**
 * What the dashboard can say about a dose. A dose that is still `scheduled` is
 * split by time: not due yet, due and inside the grace period, or past it with
 * nothing recorded. The dashboard only reads; it never marks a dose missed.
 */
export type DoseState = 'taken' | 'skipped' | 'missed' | 'upcoming' | 'due' | 'overdue';

export function doseState(dose: Dose, now: Date, graceMinutes: number): DoseState {
  if (dose.status !== 'scheduled') return dose.status;
  const late = now.getTime() - Date.parse(dose.dueAt);
  if (late < 0) return 'upcoming';
  return late > graceMinutes * MINUTE ? 'overdue' : 'due';
}

export interface DoseTally {
  taken: number;
  skipped: number;
  missed: number;
  /** Still `scheduled` although the due time has arrived. */
  unrecorded: number;
  /** Still `scheduled` and not due yet. */
  notYetDue: number;
}

export function tallyDoses(doses: readonly Dose[], now: Date): DoseTally {
  const tally: DoseTally = { taken: 0, skipped: 0, missed: 0, unrecorded: 0, notYetDue: 0 };
  for (const dose of doses) {
    if (dose.status !== 'scheduled') tally[dose.status] += 1;
    else if (Date.parse(dose.dueAt) > now.getTime()) tally.notYetDue += 1;
    else tally.unrecorded += 1;
  }
  return tally;
}

/** Doses with an outcome: the denominator of the adherence percentage. */
export function recordedCount({ taken, skipped, missed }: DoseTally): number {
  return taken + skipped + missed;
}

/**
 * Share of recorded doses that were marked taken, or `null` when nothing has
 * been recorded. Rounding never turns "almost all" into 100 or "a few" into 0.
 */
export function takenPercent(tally: DoseTally): number | null {
  const recorded = recordedCount(tally);
  if (recorded === 0) return null;
  if (tally.taken === 0) return 0;
  if (tally.taken === recorded) return 100;
  return Math.min(99, Math.max(1, Math.round((tally.taken / recorded) * 100)));
}

/** First date of the window that ends on the local date of `now`. */
export function windowStart(now: Date): LocalDate {
  return addDays(toLocalDateString(now), 1 - WINDOW_DAYS);
}

export interface DayAdherence extends DoseTally {
  date: LocalDate;
}

export interface Adherence {
  /** One entry per date of the window, today first, including empty days. */
  days: DayAdherence[];
  totals: DoseTally;
  percent: number | null;
}

export function sevenDayAdherence(doses: readonly Dose[], now: Date): Adherence {
  const today = toLocalDateString(now);
  const days = Array.from({ length: WINDOW_DAYS }, (_, back) => {
    const date = addDays(today, -back);
    return {
      date,
      ...tallyDoses(
        doses.filter((dose) => dose.date === date),
        now,
      ),
    };
  });
  const start = windowStart(now);
  const totals = tallyDoses(
    doses.filter((dose) => dose.date >= start && dose.date <= today),
    now,
  );
  return { days, totals, percent: takenPercent(totals) };
}
