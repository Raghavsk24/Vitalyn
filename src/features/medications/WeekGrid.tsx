import { formatDate, formatTime, SLOTS, type Dose } from '../../data';
import { Card, StatusBadge } from '@/components';
import { SLOT_LABELS } from './labels';
import { buildWeek } from './schedule';

export interface WeekGridProps {
  doses: readonly Dose[];
  now: Date;
}

/** Today and the six days after it, one row per day, with the status of each dose. */
export function WeekGrid({ doses, now }: WeekGridProps) {
  return (
    <Card title="Next 7 days">
      <div className="table-scroll">
        <table className="med-week">
          <caption className="visually-hidden">
            Doses for the next 7 days, by morning and evening
          </caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              {SLOTS.map((slot) => (
                <th key={slot} scope="col">
                  {SLOT_LABELS[slot]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {buildWeek(doses, now).map((day, index) => (
              <tr key={day.date} aria-current={index === 0 ? 'date' : undefined}>
                <th scope="row">
                  {index === 0 && <span className="med-week__today">Today </span>}
                  {formatDate(day.date)}
                </th>
                {SLOTS.map((slot) => (
                  <td key={slot}>
                    {day.doses[slot].length === 0 ? (
                      <span className="muted">No dose</span>
                    ) : (
                      <ul>
                        {day.doses[slot].map((dose) => (
                          <li key={dose.id}>
                            <span className="med-week__name">{dose.medicationName}</span>{' '}
                            <span className="muted">{formatTime(dose.dueAt)}</span>{' '}
                            <StatusBadge status={dose.status} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
