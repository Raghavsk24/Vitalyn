import { useEffect, useRef, useState, type Ref } from 'react';
import { Button, Card, StatusBadge } from '@/components';
import { formatTime, useAppData, useStore, weekdayOf, type Dose } from '@/data';
import { MedicineList } from './MedicineList';
import { Organizer } from './Organizer';
import { recordDoses, type RecordResult } from './records';
import { doseState, type DoseGroup } from './schedule';
import {
  COMPARTMENT_LABELS,
  dayLabel,
  NO_DOUBLE_DOSE,
  NOT_SAVED,
  SLOT_NAMES,
  weekdayName,
} from './text';

export interface DosePanelProps {
  group: DoseGroup;
  now: Date;
  /** The doses of the group that nobody has recorded yet. */
  waiting: readonly Dose[];
  onRecorded: (result: RecordResult) => void;
  /** `h3` when the panel sits under a section heading of its own. */
  headingAs?: 'h2' | 'h3';
  headingRef?: Ref<HTMLHeadingElement>;
}

/** Which compartment to open, what is in it, and "I took it" or skip. */
export function DosePanel({
  group,
  now,
  waiting,
  onRecorded,
  headingAs: Heading = 'h2',
  headingRef,
}: DosePanelProps) {
  const store = useStore();
  const { doses, settings } = useAppData();
  const [confirmingSkip, setConfirmingSkip] = useState(false);
  const [failed, setFailed] = useState(false);

  const stateOf = (dose: Dose) => doseState(dose, now, settings.graceMinutes);
  const outside = doses.filter(
    (dose) => dose.date === group.date && !group.doseIds.includes(dose.id),
  );
  const notYet = outside.filter((dose) => dose.slot === group.slot && stateOf(dose) === 'upcoming');
  const missed = outside.filter((dose) => ['missed', 'late'].includes(stateOf(dose)));
  const handled = doses.filter(
    (dose) => group.doseIds.includes(dose.id) && dose.status !== 'scheduled',
  );
  const timePassed = waiting.some((dose) => stateOf(dose) === 'late');

  const record = (status: RecordResult['status']) => {
    const ids = waiting.map((dose) => dose.id);
    try {
      onRecorded(recordDoses(store, ids, status));
    } catch (error) {
      console.error('The dose could not be saved.', error);
      setFailed(true);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div>
        <Heading ref={headingRef} tabIndex={headingRef ? -1 : undefined} className="mb-1">
          Open the {weekdayName(group.date)} {SLOT_NAMES[group.slot].toLowerCase()} compartment
        </Heading>
        <p className="mb-0 text-muted-foreground">
          Marked {dayLabel(weekdayOf(group.date))} and {COMPARTMENT_LABELS[group.slot]} on the
          organizer.
        </p>
      </div>
      <Organizer date={group.date} slot={group.slot} />
      <div>
        <p className="mb-1 font-semibold">
          {waiting.length === 1 ? 'Take this medicine' : 'Take these medicines'}
        </p>
        <MedicineList doses={waiting} />
      </div>
      {timePassed && (
        <Card tone="warning" title="The time for this medicine has passed">
          <p>
            If you already took it, tap "I took it". If you did not, ask your pharmacist or doctor
            before taking it now.
          </p>
        </Card>
      )}
      {handled.map((dose) => (
        <p key={dose.id} className="mb-0">
          {dose.medicationName} <StatusBadge status={dose.status} /> is already recorded. Do not
          take it now.
        </p>
      ))}
      {notYet.map((dose) => (
        <p key={dose.id} className="mb-0">
          Do not take {dose.medicationName} yet. It is due at {formatTime(dose.dueAt)}.
        </p>
      ))}
      {missed.length > 0 && (
        <Card tone="warning" title="Take only what is listed above">
          <p>
            Missed earlier: {missed.map((dose) => dose.medicationName).join(', ')}. {NO_DOUBLE_DOSE}
          </p>
        </Card>
      )}
      {failed && (
        <Card tone="danger" role="alert">
          <p>{NOT_SAVED}</p>
        </Card>
      )}
      {confirmingSkip ? (
        <SkipConfirmation
          onConfirm={() => record('skipped')}
          onCancel={() => setConfirmingSkip(false)}
        />
      ) : (
        <div className="flex flex-col gap-2">
          <Button block className="text-xl" onClick={() => record('taken')}>
            I took it
          </Button>
          <Button variant="secondary" block onClick={() => setConfirmingSkip(true)}>
            I am skipping it
          </Button>
        </div>
      )}
    </div>
  );
}

interface SkipConfirmationProps {
  onConfirm: () => void;
  onCancel: () => void;
}

/** Skipping takes a second tap, so it is not done by accident. */
function SkipConfirmation({ onConfirm, onCancel }: SkipConfirmationProps) {
  const question = useRef<HTMLHeadingElement>(null);
  // Focus without jumping to the top: this appears where the buttons were.
  useEffect(() => question.current?.focus(), []);
  return (
    <div className="flex flex-col gap-2">
      <h3 ref={question} tabIndex={-1} className="mb-0">
        Are you sure you are skipping it?
      </h3>
      <p className="mb-0">It will be recorded as skipped. You can undo this for a few minutes.</p>
      <Button block onClick={onConfirm}>
        Yes, I am skipping it
      </Button>
      <Button variant="secondary" block onClick={onCancel}>
        No, go back
      </Button>
    </div>
  );
}
