import {
  describeCorrection,
  dosesOn,
  formatTime,
  toLocalDateString,
  useAppData,
  type Dose,
} from '../../data';
import { Card, StatusBadge } from '@/components';
import { doseState, tallyDoses, type DoseState } from './adherence';

function DoseBadge({ state }: { state: DoseState }) {
  switch (state) {
    case 'taken':
      return <StatusBadge status="taken">Marked taken</StatusBadge>;
    case 'skipped':
    case 'missed':
      return <StatusBadge status={state} />;
    case 'upcoming':
      return <StatusBadge tone="info">Not due yet</StatusBadge>;
    case 'due':
      return <StatusBadge tone="warning">Due now</StatusBadge>;
    case 'overdue':
      return <StatusBadge tone="warning">Overdue</StatusBadge>;
  }
}

function detail(dose: Dose, state: DoseState, graceMinutes: number): string {
  const at = dose.actedAt ? ` at ${formatTime(dose.actedAt)}` : '';
  switch (state) {
    case 'taken':
      return `The patient tapped "taken"${at}.`;
    case 'skipped':
      return `The patient chose to skip it${at}.`;
    case 'missed':
      return 'Nothing was recorded in time.';
    case 'upcoming':
      return 'Nothing to record yet.';
    case 'due':
      return 'Nothing recorded yet.';
    case 'overdue':
      return `More than ${graceMinutes} minutes past due with nothing recorded.`;
  }
}

export function TodayCard({ now }: { now: Date }) {
  const { doses, settings } = useAppData();
  const today = dosesOn(doses, toLocalDateString(now));
  const tally = tallyDoses(today, now);
  return (
    <Card title="Today's doses">
      {today.length === 0 ? (
        <p>No doses are scheduled for today.</p>
      ) : (
        <>
          <p>
            {tally.taken} of {today.length} marked taken, {tally.skipped} skipped, {tally.missed}{' '}
            missed, {tally.unrecorded + tally.notYetDue} with nothing recorded.
          </p>
          <ul className="family-list">
            {today.map((dose) => {
              const state = doseState(dose, now, settings.graceMinutes);
              return (
                <li key={dose.id} className="family-item">
                  <div className="family-item__head">
                    <span>
                      <strong>{formatTime(dose.dueAt)}</strong>{' '}
                      <span className="muted">({dose.slot})</span>
                    </span>
                    <DoseBadge state={state} />
                  </div>
                  <div>{dose.medicationName}</div>
                  <div className="muted">{detail(dose, state, settings.graceMinutes)}</div>
                  {dose.correction && <div>{describeCorrection(dose)}</div>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}
