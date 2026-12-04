/**
 * The pill dispenser view of the schedule: 14 compartments, each holding any of
 * the medicines. A medication record repeats on every one of its days in every
 * one of its slots, so a medicine placed unevenly is stored as one record for
 * each slot.
 */
import { createId, SLOTS, type AppData, type Medication, type Slot, type Weekday } from '../../data';
import { applySchedule } from './schedule';

/** Monday first, as the organizer is printed. */
export const WEEK: readonly { day: Weekday; name: string }[] = [
  { day: 1, name: 'Monday' },
  { day: 2, name: 'Tuesday' },
  { day: 3, name: 'Wednesday' },
  { day: 4, name: 'Thursday' },
  { day: 5, name: 'Friday' },
  { day: 6, name: 'Saturday' },
  { day: 0, name: 'Sunday' },
];

export type Cell = `${Weekday}:${Slot}`;

export interface Compartment {
  cell: Cell;
  day: Weekday;
  slot: Slot;
  /** For example "Monday morning". */
  label: string;
}

/** All 14, day by day, morning before evening. */
export const COMPARTMENTS: readonly Compartment[] = WEEK.flatMap(({ day, name }) =>
  SLOTS.map((slot) => ({ cell: `${day}:${slot}` as const, day, slot, label: `${name} ${slot}` })),
);

/** One medicine as the patient sees it: what, how much, and which compartments. */
export interface DispenserEntry {
  name: string;
  /** How much, for example "2 tablets". */
  instructions: string;
  cells: Cell[];
}

export const holds = (medication: Medication, { day, slot }: Compartment) =>
  medication.active && medication.days.includes(day) && medication.slots.includes(slot);

const keyOf = ({ name, instructions }: { name: string; instructions: string }) =>
  `${name.toLowerCase()}\n${instructions}`;

/** The active medications, with the records of one medicine joined up. */
export function dispenserEntries(medications: readonly Medication[]): DispenserEntry[] {
  const entries = new Map<string, DispenserEntry>();
  for (const medication of medications.filter((item) => item.active)) {
    const key = keyOf(medication);
    const entry = entries.get(key) ?? {
      name: medication.name,
      instructions: medication.instructions,
      cells: [],
    };
    for (const compartment of COMPARTMENTS) {
      if (holds(medication, compartment) && !entry.cells.includes(compartment.cell)) {
        entry.cells.push(compartment.cell);
      }
    }
    entries.set(key, entry);
  }
  return [...entries.values()];
}

/** The fewest days-by-slots schedules that cover exactly these compartments. */
function schedulesFor(cells: readonly Cell[]): { days: Weekday[]; slots: Slot[] }[] {
  const bySlot = SLOTS.map((slot) => ({
    slot,
    days: ([0, 1, 2, 3, 4, 5, 6] as Weekday[]).filter((day) => cells.includes(`${day}:${slot}`)),
  })).filter(({ days }) => days.length > 0);
  const [first, second] = bySlot;
  if (first && second && first.days.join() === second.days.join()) {
    return [{ days: first.days, slots: [first.slot, second.slot] }];
  }
  return bySlot.map(({ slot, days }) => ({ days, slots: [slot] }));
}

/**
 * Makes the active medications match the dispenser. Records are reused where the
 * medicine is unchanged, so past doses stay linked to them; stopped medications
 * are left alone. Call it inside `store.update`.
 */
export function saveDispenser(
  draft: AppData,
  entries: readonly DispenserEntry[],
  now: Date,
): void {
  const unused = draft.medications.filter((medication) => medication.active);
  const touched: string[] = [];
  for (const entry of entries) {
    for (const schedule of schedulesFor(entry.cells)) {
      const at = unused.findIndex((medication) => keyOf(medication) === keyOf(entry));
      const existing = at === -1 ? undefined : unused.splice(at, 1)[0];
      if (existing) {
        Object.assign(existing, schedule);
        touched.push(existing.id);
      } else {
        const id = createId('med');
        draft.medications.push({
          id,
          name: entry.name,
          instructions: entry.instructions,
          ...schedule,
          active: true,
          createdAt: now.toISOString(),
        });
        touched.push(id);
      }
    }
  }
  draft.medications = draft.medications.filter((medication) => !unused.includes(medication));
  for (const id of [...touched, ...unused.map((medication) => medication.id)]) {
    applySchedule(draft, id, now);
  }
}
