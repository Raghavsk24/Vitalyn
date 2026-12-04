import { formatDate, useAppData } from '../../data';
import { Card, StatusBadge } from '@/components';
import { recordedCount, sevenDayAdherence, type DayAdherence } from './adherence';

const NOTE = 'block font-normal text-muted-foreground';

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
      <th scope="row" className="font-semibold">
        {isToday ? 'Today' : formatDate(day.date)}
        {open && <span className={NOTE}>{open}</span>}
        {empty && <span className={NOTE}>No doses scheduled</span>}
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
          <strong className="text-3xl">{percent}%</strong> marked taken ({totals.taken} of{' '}
          {recorded} recorded {doses(recorded)}).
        </p>
      )}
      <ul className="mb-3 flex list-none flex-wrap gap-2 p-0" aria-label="Seven-day totals">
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
      <div className="overflow-x-auto">
        <table className="mb-3 w-full border-collapse text-sm [&_td]:px-1 [&_th]:px-1 [&_td]:border-b [&_th]:border-b [&_td]:py-1.5 [&_th]:py-1.5 [&_td]:text-left [&_th]:text-left [&_td]:align-top [&_th]:align-top">
          <caption className="sr-only">Doses by day, today first</caption>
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
      <p className="text-sm text-muted-foreground">
        Covers today and the 6 days before. The percentage is doses marked taken divided by doses
        marked taken, skipped or missed. Doses with nothing recorded, including those not due yet,
        are left out.
      </p>
    </Card>
  );
}
