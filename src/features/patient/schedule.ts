/** What the patient can do right now, derived from the doses. Nothing here writes. */
import { compareDoses, toLocalDateString, type Dose, type LocalDate, type Slot } from '../../data';

/** How long before its time a dose can be opened. */
export const OPEN_EARLY_MINUTES = 60;

const MINUTE = 60_000;

/**
 * A scheduled dose is `upcoming` (too early), `due` (can be taken) or `late`
 * (the grace period is over, though nothing has marked it missed yet).
 */
export type DoseState = 'due' | 'upcoming' | 'late' | 'taken' | 'skipped' | 'missed';

export interface TimedDose {
  dose: Dose;
  state: DoseState;
}

/** The earliest time a dose can be opened. */
export function opensAt(dose: Dose): string {
  return new Date(Date.parse(dose.dueAt) - OPEN_EARLY_MINUTES * MINUTE).toISOString();
}

export function doseState(dose: Dose, now: Date, graceMinutes: number): DoseState {
  if (dose.status !== 'scheduled') return dose.status;
  if (now.getTime() < Date.parse(opensAt(dose))) return 'upcoming';
  if (now.getTime() > Date.parse(dose.dueAt) + graceMinutes * MINUTE) return 'late';
  return 'due';
}

/** The medicines that share one organizer compartment and are handled together. */
export interface DoseGroup {
  date: LocalDate;
  slot: Slot;
  doseIds: string[];
}

export type DueGroup = DoseGroup & { doses: Dose[] };

export interface TodaySchedule {
  date: LocalDate;
  /** The compartment to deal with now: its doses that are due. */
  next?: DueGroup;
  /** Every other dose of today: due, then upcoming, then missed, then recorded. */
  others: TimedDose[];
  /** Today's doses that were missed, or whose time has passed. */
  missed: Dose[];
  /** The first dose that is not open yet, today or on a later day. */
  upcoming?: Dose;
  hasDosesToday: boolean;
}

const ORDER: Record<DoseState, number> = {
  due: 0,
  upcoming: 1,
  late: 2,
  missed: 2,
  taken: 3,
  skipped: 3,
};

export function todaySchedule(
  doses: readonly Dose[],
  now: Date,
  graceMinutes: number,
): TodaySchedule {
  const date = toLocalDateString(now);
  const timed = [...doses]
    .sort(compareDoses)
    .map((dose) => ({ dose, state: doseState(dose, now, graceMinutes) }));
  // A dose that is due counts even when it belongs to the other side of midnight.
  const current = timed.filter(({ dose, state }) => dose.date === date || state === 'due');

  const first = current.find(({ state }) => state === 'due')?.dose;
  let next: DueGroup | undefined;
  if (first) {
    const together = current
      .filter(
        ({ dose, state }) => state === 'due' && dose.date === first.date && dose.slot === first.slot,
      )
      .map(({ dose }) => dose);
    next = {
      date: first.date,
      slot: first.slot,
      doseIds: together.map((dose) => dose.id),
      doses: together,
    };
  }

  return {
    date,
    next,
    others: current
      .filter(({ dose }) => !next?.doseIds.includes(dose.id))
      .sort((a, b) => ORDER[a.state] - ORDER[b.state]),
    missed: current
      .filter(({ state }) => state === 'missed' || state === 'late')
      .map(({ dose }) => dose),
    upcoming: timed.find(({ state }) => state === 'upcoming')?.dose,
    hasDosesToday: current.length > 0,
  };
}
