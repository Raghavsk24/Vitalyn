import { SLOTS, WEEKDAY_NAMES, weekdayOf, type LocalDate, type Slot, type Weekday } from '@/data';
import { cn } from '@/lib/utils';
import { COMPARTMENT_LABELS, dayLabel, SLOT_NAMES } from './text';

/** Left to right, as printed on the organizer. */
const DAY_ORDER: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 0];

const CELL = 'h-11 border border-input p-0 text-center align-middle';
const EDGE = 'rounded-md border border-dashed border-input text-center text-xs leading-6';

/**
 * The Vitalyn organizer seen from the front, as in `cad/src/pill_organizer.scad`:
 * the phone stand at the back, the day names behind the compartments, Monday to
 * Sunday left to right, the AM row behind the PM row, and the logo in front.
 */
export function Organizer({ date, slot }: { date: LocalDate; slot: Slot }) {
  const openDay = weekdayOf(date);
  return (
    <div className="flex flex-col gap-1">
      <div className={cn(EDGE, 'bg-muted')} aria-hidden="true">
        Phone stand (back)
      </div>
      <table data-slot="organizer" className="w-full table-fixed border-collapse bg-card text-xs">
        <caption className="sr-only">
          Pill organizer seen from the front: seven days from Monday to Sunday, with the morning
          compartments in the back row and the evening compartments in the front row
        </caption>
        <colgroup>
          <col className="w-8" />
        </colgroup>
        <thead>
          <tr>
            <td />
            {DAY_ORDER.map((day) => (
              <th
                key={day}
                scope="col"
                className={cn('h-7 p-0 font-bold', day === openDay && 'rounded-t-md bg-sky')}
              >
                <span aria-hidden="true">{dayLabel(day)}</span>
                <span className="sr-only">{WEEKDAY_NAMES[day]}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SLOTS.map((row) => (
            <tr key={row}>
              <th scope="row" className="p-0 font-bold">
                <span aria-hidden="true">{COMPARTMENT_LABELS[row]}</span>
                <span className="sr-only">{SLOT_NAMES[row]}</span>
              </th>
              {DAY_ORDER.map((day) =>
                day === openDay && row === slot ? (
                  <td
                    key={day}
                    aria-current="true"
                    className={cn(CELL, 'border-2 border-navy bg-navy font-bold text-white')}
                  >
                    OPEN
                  </td>
                ) : (
                  <td key={day} className={CELL}>
                    <span className="sr-only">Keep closed</span>
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <div className={EDGE} aria-hidden="true">
        Front (Vitalyn logo)
      </div>
    </div>
  );
}
