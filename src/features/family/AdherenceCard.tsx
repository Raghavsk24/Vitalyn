import { formatDate, useAppData } from '../../data';
import { Card, StatusBadge } from '@/components';
import { recordedCount, sevenDayAdherence, type DayAdherence } from './adherence';

const doses = (count: number) => (count === 1 ? 'dose' : 'doses');

/** The part of a day that is not in the three outcome columns, in words. */
function openDoses({ unrecorded, notYetDue }: DayAdherence): string {
  return [
    unrecorded > 0 && `${unrecorded} due, nothing recorded`,
    notYetDue > 0 && `${notYetDue} not due yet`,
  ]
    .filter(Boolean)
    .join('; ');
}

function DayRow({ day, isToday }: { day: DayAdherence; isToday: boolean }) {
  const open = openDoses(day);
  const empty = recordedCount(day) === 0 && !open;
  return (
    <tr>
      <th scope="row">
        {isToday ? 'Today' : formatDate(day.date)}
        {open && <span className="family-days__note muted">{open}</span>}
        {empty && <span className="family-days__note muted">No doses scheduled</span>}
      </th>
      <td>{day.taken}</td>
      <td>{day.skipped}</td>
      <td>{day.missed}</td>
    </tr>
  );
}

export function AdherenceCard({ now }: { now: Date }) {
  const { days, totals, percent } = sevenDayAdherence(useAppData().doses, now);
  const recorded = recordedCount(totals);
  return (
    <Card title="Last 7 days">
      {percent === null ? (
        <p>No doses have been recorded in the last 7 days, so there is no percentage.</p>
      ) : (
        <p>
          <strong className="family-percent">{percent}%</strong> marked taken ({totals.taken} of{' '}
          {recorded} recorded {doses(recorded)}).
        </p>
      )}
      <ul className="row family-totals" aria-label="Seven-day totals">
        <li>
          <StatusBadge status="taken">Taken: {totals.taken}</StatusBadge>
        </li>
        <li>
          <StatusBadge status="skipped">Skipped: {totals.skipped}</StatusBadge>
        </li>
        <li>
          <StatusBadge status="missed">Missed: {totals.missed}</StatusBadge>
        </li>
      </ul>
      {totals.unrecorded > 0 && (
        <p>
          {totals.unrecorded} {doses(totals.unrecorded)} past the due time with nothing recorded,
          not counted yet.
        </p>
      )}
      <div className="table-scroll">
        <table className="family-days">
          <caption className="visually-hidden">Doses by day, today first</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Taken</th>
              <th scope="col">Skipped</th>
              <th scope="col">Missed</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day, index) => (
              <DayRow key={day.date} day={day} isToday={index === 0} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">
        Covers today and the 6 days before. The percentage is doses marked taken divided by doses
        marked taken, skipped or missed. Doses with nothing recorded, including those not due yet,
        are left out.
      </p>
    </Card>
  );
}
