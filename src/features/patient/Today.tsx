import { Button, Card, Page, StatusBadge } from '@/components';
import { describeCorrection, formatDate, formatTime, useAppData, type User } from '@/data';
import { TakenLate, UndoButton } from './Corrections';
import { DosePanel } from './DosePanel';
import { EmergencyAdvice } from './EmergencyAdvice';
import { canRecordLate, canUndo, latestCheckInFor, type RecordResult } from './records';
import {
  opensAt,
  type DoseGroup,
  type DueGroup,
  type TimedDose,
  type TodaySchedule,
} from './schedule';
import { NO_DOUBLE_DOSE, SLOT_NAMES } from './text';
import { focusHeading, useScreenFocus } from './useScreenFocus';
import { VoiceSoon } from './VoiceSoon';

export interface TodayProps {
  user: User | null;
  schedule: TodaySchedule;
  now: Date;
  graceMinutes: number;
  focusOnArrival: boolean;
  contacts: readonly User[];
  emergency: boolean;
  /** Said once, after coming back from saving something. */
  notice?: string;
  onRecorded: (group: DoseGroup, result: RecordResult) => void;
  onCheckIn: (group: DoseGroup) => void;
  onWriteNote: () => void;
}

/** The patient's home screen: what to take now, then the rest of the day. */
export function Today({
  user,
  schedule,
  now,
  graceMinutes,
  focusOnArrival,
  contacts,
  emergency,
  notice,
  onRecorded,
  onCheckIn,
  onWriteNote,
}: TodayProps) {
  const { medications, doses } = useAppData();
  const heading = useScreenFocus<HTMLHeadingElement>(focusOnArrival);
  // A correction removes the button that was used, so focus needs a new place.
  const corrected = () => focusHeading(heading.current);
  const greeting = user ? `Hello, ${user.name}. ` : '';
  const { next } = schedule;
  const noMedicines = medications.length === 0 && doses.length === 0;

  return (
    <Page
      title="My medicine today"
      description={`${greeting}${formatDate(schedule.date)}`}
      headingRef={heading}
    >
      {emergency && <EmergencyAdvice contacts={contacts} />}
      {notice && (
        <Card tone="success" role="status">
          <p>{notice}</p>
        </Card>
      )}
      {next ? (
        <DueNow
          // Another compartment starts afresh, without a half-made skip.
          key={`${next.date} ${next.slot}`}
          group={next}
          now={now}
          onRecorded={(result) => onRecorded(next, result)}
        />
      ) : noMedicines ? (
        <Card title="No medicines yet">
          <p>
            No medicines have been added to Vitalyn. A linked family member can add them. Until
            then, this screen cannot tell you what to take.
          </p>
        </Card>
      ) : (
        <NothingDue schedule={schedule} />
      )}
      {schedule.missed.length > 0 && (
        <Card tone="warning" title="Missed medicine">
          <ul className="mb-3 flex flex-col gap-3">
            {schedule.missed.map((dose) => (
              <li key={dose.id} className="flex flex-col gap-2">
                <span>
                  {dose.medicationName}, {formatTime(dose.dueAt)}
                </span>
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
      <CheckInCard group={next} onCheckIn={onCheckIn} />
      {schedule.others.length > 0 && (
        <Card title={next ? 'Also today' : "Today's list"}>
          <ul className="divide-y">
            {schedule.others.map((item) => (
              <DoseRow key={item.dose.id} {...item} now={now} onCorrected={corrected} />
            ))}
          </ul>
        </Card>
      )}
      <Card title="A problem or your day">
        <p>Write a note for your family. Notes are not watched in real time.</p>
        <Button variant="secondary" block onClick={onWriteNote}>
          Write a note
        </Button>
        <VoiceSoon title="Tell us about a problem">
          Later you will be able to say it out loud here. The voice agent will record what you say.
          It will not diagnose, and it is not for emergencies.
        </VoiceSoon>
      </Card>
    </Page>
  );
}

interface DueNowProps {
  group: DueGroup;
  now: Date;
  onRecorded: (result: RecordResult) => void;
}

/** The dose due now. No card around it: the organizer diagram needs the width. */
function DueNow({ group, now, onRecorded }: DueNowProps) {
  const title = `Time for your ${SLOT_NAMES[group.slot].toLowerCase()} medicine`;
  return (
    <section aria-labelledby="due-now" className="border-b pb-4">
      <h2 id="due-now" className="mb-1">
        {title}
      </h2>
      <p>
        <StatusBadge tone="info">Due at {formatTime(group.doses[0]!.dueAt)}</StatusBadge>
      </p>
      <DosePanel
        group={group}
        now={now}
        waiting={group.doses}
        onRecorded={onRecorded}
        headingAs="h3"
      />
    </section>
  );
}

interface CheckInCardProps {
  /** The dose due now, if any. */
  group?: DueGroup;
  onCheckIn: (group: DoseGroup) => void;
}

/** The tap check-in. It sits beside the medicine and never stands in its way. */
function CheckInCard({ group, onCheckIn }: CheckInCardProps) {
  const { checkIns } = useAppData();
  const checkIn = group && latestCheckInFor(checkIns, group.doseIds);
  return (
    <Card title="Check-in">
      {!group ? (
        <p>The check-in questions are offered when a medicine is due.</p>
      ) : !checkIn ? (
        <>
          <p>Four short questions. You do not need them to take your medicine.</p>
          <Button variant="secondary" block onClick={() => onCheckIn(group)}>
            Start check-in
          </Button>
        </>
      ) : checkIn.skipped ? (
        <>
          <p>You skipped the check-in.</p>
          <Button variant="secondary" block onClick={() => onCheckIn(group)}>
            Answer the check-in questions
          </Button>
        </>
      ) : (
        <p>Your check-in is saved.</p>
      )}
      <VoiceSoon title="Voice check-in">
        Later you will be able to answer by talking, here. For now, tap your answers. This page does
        not use the microphone.
      </VoiceSoon>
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
    <li className="flex flex-col items-start gap-1 py-2 first:pt-0 last:pb-0">
      <span>
        {SLOT_NAMES[dose.slot]}, {formatTime(dose.dueAt)}
      </span>
      <strong>{dose.medicationName}</strong>
      {state === 'due' || state === 'upcoming' || state === 'late' ? (
        <StatusBadge tone={WAITING_BADGE[state].tone}>{WAITING_BADGE[state].label}</StatusBadge>
      ) : (
        <StatusBadge status={state} />
      )}
      {correction && <span className="text-muted-foreground">{correction}</span>}
      {canUndo(dose, now) && (
        <UndoButton
          doseIds={[dose.id]}
          label={`Undo ${dose.medicationName}`}
          onUndone={onCorrected}
        />
      )}
    </li>
  );
}
