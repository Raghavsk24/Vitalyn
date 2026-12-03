import {
  describeCorrection,
  formatDate,
  formatTime,
  useAppData,
  type User,
} from '../../data';
import { Button, Card, Page, Placeholder, StatusBadge } from '@/components';
import { TakenLate, UndoButton } from './Corrections';
import { EmergencyAdvice } from './EmergencyAdvice';
import { MedicineList } from './MedicineList';
import { canRecordLate, canUndo, latestCheckInFor } from './records';
import {
  opensAt,
  type DoseGroup,
  type DueGroup,
  type TimedDose,
  type TodaySchedule,
} from './schedule';
import { NO_DOUBLE_DOSE, SLOT_NAMES } from './text';
import { focusHeading, useScreenFocus } from './useScreenFocus';

interface DueActions {
  onCheckIn: (group: DoseGroup) => void;
  onSkipCheckIn: (group: DoseGroup) => void;
  onShowMedicine: (group: DoseGroup) => void;
}

export interface TodayProps extends DueActions {
  user: User | null;
  schedule: TodaySchedule;
  now: Date;
  graceMinutes: number;
  focusOnArrival: boolean;
  contacts: readonly User[];
  emergency: boolean;
}

/** The patient's home screen: what to do now, then the rest of the day. */
export function Today({
  user,
  schedule,
  now,
  graceMinutes,
  focusOnArrival,
  contacts,
  emergency,
  ...actions
}: TodayProps) {
  const heading = useScreenFocus<HTMLHeadingElement>(focusOnArrival);
  // A correction removes the button that was used, so focus needs a new place.
  const corrected = () => focusHeading(heading.current);
  const greeting = user ? `Hello, ${user.name}. ` : '';
  return (
    <Page
      title="My medicine today"
      description={`${greeting}${formatDate(schedule.date)}`}
      headingRef={heading}
    >
      {emergency && <EmergencyAdvice contacts={contacts} />}
      {schedule.next ? (
        <DueNow group={schedule.next} {...actions} />
      ) : (
        <NothingDue schedule={schedule} />
      )}
      {schedule.missed.length > 0 && (
        <Card tone="warning" title="Missed medicine">
          <ul>
            {schedule.missed.map((dose) => (
              <li key={dose.id}>
                {dose.medicationName}, {formatTime(dose.dueAt)}
                {canRecordLate(dose, now, graceMinutes) && (
                  <TakenLate dose={dose} onSaved={corrected} />
                )}
              </li>
            ))}
          </ul>
          <p>
            <strong>{NO_DOUBLE_DOSE}</strong> If you already took it, record that here.
          </p>
        </Card>
      )}
      {schedule.others.length > 0 && (
        <Card title={schedule.next ? 'Also today' : "Today's list"}>
          <ul className="patient-list">
            {schedule.others.map((item) => (
              <DoseRow key={item.dose.id} {...item} now={now} onCorrected={corrected} />
            ))}
          </ul>
        </Card>
      )}
      <Placeholder title="Voice check-in and weekly memory test">
        <p>These are not built yet. For now, check in by tapping your answers.</p>
      </Placeholder>
    </Page>
  );
}

function DueNow({
  group,
  onCheckIn,
  onSkipCheckIn,
  onShowMedicine,
}: DueActions & { group: DueGroup }) {
  const checkIn = latestCheckInFor(useAppData().checkIns, group.doseIds);
  return (
    <Card tone="info" title={`Time for your ${SLOT_NAMES[group.slot].toLowerCase()} medicine`}>
      <p>Due at {formatTime(group.doses[0]!.dueAt)}</p>
      <MedicineList doses={group.doses} />
      <div className="stack">
        {checkIn ? (
          <>
            <p>{checkIn.skipped ? 'You skipped the check-in.' : 'Your check-in is saved.'}</p>
            <Button block onClick={() => onShowMedicine(group)}>
              Show my medicine
            </Button>
            {checkIn.skipped && (
              <Button variant="secondary" block onClick={() => onCheckIn(group)}>
                Answer the check-in questions
              </Button>
            )}
          </>
        ) : (
          <>
            <Button block onClick={() => onCheckIn(group)}>
              Start check-in
            </Button>
            <Button variant="secondary" block onClick={() => onSkipCheckIn(group)}>
              Skip and show my medicine
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}

/** Nothing is due: all done, waiting for later, or nothing scheduled. */
function NothingDue({ schedule }: { schedule: TodaySchedule }) {
  const { upcoming, missed, hasDosesToday, date } = schedule;
  const laterToday = upcoming?.date === date;
  const allDone = hasDosesToday && missed.length === 0 && !laterToday;
  let title = 'Nothing to take right now';
  if (!hasDosesToday) title = 'No medicine scheduled today';
  else if (allDone) title = 'All done for today';
  return (
    <Card tone={allDone ? 'success' : 'neutral'} title={title}>
      {allDone && <p>Everything for today is recorded.</p>}
      {upcoming ? (
        <p>
          Next: {SLOT_NAMES[upcoming.slot].toLowerCase()} medicine,{' '}
          {laterToday ? '' : `${formatDate(upcoming.date)} `}at{' '}
          <strong>{formatTime(upcoming.dueAt)}</strong>.
          {laterToday && ` You can open it from ${formatTime(opensAt(upcoming))}.`}
        </p>
      ) : (
        <p>No later medicine is on the schedule.</p>
      )}
    </Card>
  );
}

const WAITING_BADGE = {
  due: { tone: 'info', label: 'Due now' },
  upcoming: { tone: 'neutral', label: 'Later' },
  late: { tone: 'warning', label: 'Time passed' },
} as const;

function DoseRow({
  dose,
  state,
  now,
  onCorrected,
}: TimedDose & { now: Date; onCorrected: () => void }) {
  const correction = describeCorrection(dose);
  return (
    <li>
      <span>
        {SLOT_NAMES[dose.slot]}, {formatTime(dose.dueAt)}
      </span>
      <strong>{dose.medicationName}</strong>
      {state === 'due' || state === 'upcoming' || state === 'late' ? (
        <StatusBadge tone={WAITING_BADGE[state].tone}>{WAITING_BADGE[state].label}</StatusBadge>
      ) : (
        <StatusBadge status={state} />
      )}
      {correction && <span className="muted">{correction}</span>}
      {canUndo(dose, now) && (
        <UndoButton doseIds={[dose.id]} label={`Undo ${dose.medicationName}`} onUndone={onCorrected} />
      )}
    </li>
  );
}
