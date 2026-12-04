import { useRef } from 'react';
import { Button, Card, Page, StatusBadge } from '@/components';
import { describeCorrection, formatDate, formatTime, useAppData, type User } from '@/data';
import { TakenLate, UndoButton } from './Corrections';
import { EmergencyAdvice } from './EmergencyAdvice';
import { KeyHealth } from './KeyHealth';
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
import { useScreenFocus } from './useScreenFocus';
import { VoiceHero } from './VoiceHero';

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
  onWriteNote,
  ...actions
}: TodayProps) {
  const { medications, doses } = useAppData();
  const heading = useScreenFocus<HTMLHeadingElement>(focusOnArrival);
  // A correction removes the button that was used, so focus needs a new place.
  const medicines = useRef<HTMLHeadingElement>(null);
  const corrected = () => {
    medicines.current?.scrollIntoView?.({ block: 'start' });
    medicines.current?.focus({ preventScroll: true });
  };
  const greeting = user ? `Hello, ${user.name}. ` : '';
  const { next } = schedule;
  const noMedicines = medications.length === 0 && doses.length === 0;

  return (
    <Page
      title="My dashboard"
      description={`${greeting}${formatDate(schedule.date)}`}
      headingRef={heading}
    >
      {emergency && <EmergencyAdvice contacts={contacts} />}
      {/* On a phone the medicine comes first, so it is on the first screen. */}
      <div className="max-md:order-last">
        <KeyHealth />
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <h2 ref={medicines} tabIndex={-1} className="sr-only">
            My medicine today
          </h2>
          {next ? (
            <DueNow group={next} {...actions} />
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
            <Button variant="secondary" onClick={onWriteNote}>
              Write a note
            </Button>
          </Card>
        </div>
        <div className="flex min-w-0 flex-col">
          <VoiceHero />
        </div>
      </div>
    </Page>
  );
}

/** The dose due now. The check-in comes first, and can always be skipped. */
function DueNow({
  group,
  onCheckIn,
  onSkipCheckIn,
  onShowMedicine,
}: DueActions & { group: DueGroup }) {
  // Once answered or skipped, these doses are not asked about again.
  const checkIn = latestCheckInFor(useAppData().checkIns, group.doseIds);
  return (
    <Card tone="info" title={`Time for your ${SLOT_NAMES[group.slot].toLowerCase()} medicine`}>
      <p>Due at {formatTime(group.doses[0]!.dueAt)}</p>
      <MedicineList doses={group.doses} />
      <div className="flex flex-col gap-2">
        {checkIn ? (
          <>
            <p className="mb-0">
              {checkIn.skipped ? 'You skipped the check-in.' : 'Your check-in is saved.'}
            </p>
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
