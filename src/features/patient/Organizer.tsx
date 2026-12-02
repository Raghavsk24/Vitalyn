import { SLOTS, WEEKDAY_NAMES, weekdayOf, type LocalDate, type Slot } from '../../data';
import { SLOT_NAMES } from './text';

/** A weekly pill organizer, 7 days by morning and evening, with one compartment marked. */
export function Organizer({ date, slot }: { date: LocalDate; slot: Slot }) {
  const openDay = weekdayOf(date);
  return (
    <table className="organizer">
      <caption className="visually-hidden">
        Pill organizer with seven days, each with a morning and an evening compartment
      </caption>
      <thead>
        <tr>
          <th scope="col">Day</th>
          {SLOTS.map((column) => (
            <th key={column} scope="col">
              {SLOT_NAMES[column]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {WEEKDAY_NAMES.map((name, day) => (
          <tr key={name} className={day === openDay ? 'organizer__day' : undefined}>
            <th scope="row">{name}</th>
            {SLOTS.map((column) =>
              day === openDay && column === slot ? (
                <td key={column} className="organizer__open" aria-current="true">
                  OPEN THIS
                </td>
              ) : (
                <td key={column}>
                  <span className="visually-hidden">Keep closed</span>
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
