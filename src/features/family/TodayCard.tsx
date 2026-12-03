import {
  describeCorrection,
  dosesOn,
  formatTime,
  toLocalDateString,
  useAppData,
  type Dose,
} from '../../data';
import { ButtonLink, Card, StatusBadge } from '@/components';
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
  const { doses, medications, settings } = useAppData();
  const today = dosesOn(doses, toLocalDateString(now));
  const tally = tallyDoses(today, now);
  return (
    <Card title="Today's doses">
      {today.length === 0 ? (
        <>
          <p>No doses are scheduled for today.</p>
          {medications.length === 0 && (
            <p>
              <ButtonLink to="/family/medications" variant="secondary">
                Add a medication
              </ButtonLink>
            </p>
          )}
        </>
      ) : (
        <>
          <p>
            {tally.taken} of {today.length} marked taken, {tally.skipped} skipped, {tally.missed}{' '}
            missed, {tally.unrecorded + tally.notYetDue} with nothing recorded.
          </p>
          <ul className="m-0 flex list-none flex-col divide-y rounded-md border p-0">
            {today.map((dose) => {
              const state = doseState(dose, now, settings.graceMinutes);
              return (
                <li key={dose.id} className="px-3 py-2 break-words">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>{formatTime(dose.dueAt)}</strong>{' '}
                      <span className="text-muted-foreground">({dose.slot})</span>
                    </span>
                    <DoseBadge state={state} />
                  </div>
                  <div>{dose.medicationName}</div>
                  <div className="text-sm text-muted-foreground">{detail(dose, state, settings.graceMinutes)}</div>
                  {dose.correction && <div className="text-sm">{describeCorrection(dose)}</div>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}
