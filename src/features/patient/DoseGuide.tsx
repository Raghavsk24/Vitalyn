import { useEffect, useRef, useState } from 'react';
import { formatDate, formatTime, useAppData, useStore, type Dose, type User } from '../../data';
import { Button, Card, Page, StatusBadge } from '@/components';
import { EmergencyAdvice } from './EmergencyAdvice';
import { MedicineList } from './MedicineList';
import { Organizer } from './Organizer';
import { recordDoses, type RecordResult } from './records';
import { doseState, type DoseGroup } from './schedule';
import { NO_DOUBLE_DOSE, SLOT_NAMES, weekdayName } from './text';
import { useScreenFocus } from './useScreenFocus';

export interface DoseGuideProps {
  group: DoseGroup;
  now: Date;
  contacts: readonly User[];
  emergency: boolean;
  onRecorded: (result: RecordResult) => void;
  onExit: () => void;
}

/** Shows which compartment to open, then records "taken" or "skipped". */
export function DoseGuide(props: DoseGuideProps) {
  const { doses } = useAppData();
  const inGroup = doses.filter((dose) => props.group.doseIds.includes(dose.id));
  const waiting = inGroup.filter((dose) => dose.status === 'scheduled');

  return (
    <Page
      title="Your medicine"
      description={`${SLOT_NAMES[props.group.slot]}, ${formatDate(props.group.date)}`}
    >
      {props.emergency && <EmergencyAdvice contacts={props.contacts} />}
      {waiting.length > 0 ? (
        <OpenCompartment {...props} waiting={waiting} inGroup={inGroup} />
      ) : (
        <NothingToRecord doses={inGroup} onExit={props.onExit} />
      )}
    </Page>
  );
}

interface OpenCompartmentProps extends DoseGuideProps {
  /** The doses of the group that nobody has recorded yet. */
  waiting: Dose[];
  inGroup: Dose[];
}

function OpenCompartment({ group, now, waiting, inGroup, onRecorded, onExit }: OpenCompartmentProps) {
  const store = useStore();
  const { doses, settings } = useAppData();
  const heading = useScreenFocus<HTMLHeadingElement>();
  const [confirmingSkip, setConfirmingSkip] = useState(false);
  const [failed, setFailed] = useState(false);

  const stateOf = (dose: Dose) => doseState(dose, now, settings.graceMinutes);
  const outside = doses.filter(
    (dose) => dose.date === group.date && !group.doseIds.includes(dose.id),
  );
  const notYet = outside.filter((dose) => dose.slot === group.slot && stateOf(dose) === 'upcoming');
  const missed = outside.filter((dose) => ['missed', 'late'].includes(stateOf(dose)));
  const handled = inGroup.filter((dose) => dose.status !== 'scheduled');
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
    <>
      <h2 ref={heading} tabIndex={-1}>
        Open the {weekdayName(group.date)} {SLOT_NAMES[group.slot].toLowerCase()} compartment
      </h2>
      <Organizer date={group.date} slot={group.slot} />
      <Card title={waiting.length === 1 ? 'Take this medicine' : 'Take these medicines'}>
        <MedicineList doses={waiting} />
      </Card>
      {timePassed && (
        <Card tone="warning" title="The time for this medicine has passed">
          <p>
            If you already took it, tap "I took it". If you did not, ask your pharmacist or doctor
            before taking it now.
          </p>
        </Card>
      )}
      {handled.map((dose) => (
        <p key={dose.id}>
          {dose.medicationName} <StatusBadge status={dose.status} /> is already recorded. Do not
          take it now.
        </p>
      ))}
      {notYet.map((dose) => (
        <p key={dose.id}>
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
          <p>That could not be saved. Please try again, or tell your family.</p>
        </Card>
      )}
      {confirmingSkip ? (
        <SkipConfirmation
          onConfirm={() => record('skipped')}
          onCancel={() => setConfirmingSkip(false)}
        />
      ) : (
        <div className="stack">
          <Button block onClick={() => record('taken')}>
            I took it
          </Button>
          <Button variant="secondary" block onClick={() => setConfirmingSkip(true)}>
            I am skipping it
          </Button>
          <Button variant="secondary" block onClick={onExit}>
            Back to today
          </Button>
        </div>
      )}
    </>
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
    <div className="stack">
      <h2 ref={question} tabIndex={-1}>
        Are you sure you are skipping it?
      </h2>
      <p>It will be recorded as skipped. You can undo this for a few minutes.</p>
      <Button block onClick={onConfirm}>
        Yes, I am skipping it
      </Button>
      <Button variant="secondary" block onClick={onCancel}>
        No, go back
      </Button>
    </div>
  );
}

/** Reached when the doses were recorded, missed or removed in the meantime. */
function NothingToRecord({ doses, onExit }: { doses: Dose[]; onExit: () => void }) {
  const heading = useScreenFocus<HTMLHeadingElement>();
  return (
    <>
      <h2 ref={heading} tabIndex={-1}>
        Nothing to record here
      </h2>
      {doses.length === 0 ? (
        <p>The medicine schedule has changed. Check today's list.</p>
      ) : (
        <ul className="patient-list">
          {doses.map((dose) => (
            <li key={dose.id}>
              <strong>{dose.medicationName}</strong>
              <StatusBadge status={dose.status} />
            </li>
          ))}
        </ul>
      )}
      {doses.some((dose) => dose.status === 'taken') && (
        <p>
          <strong>Do not take a medicine marked "Taken" again.</strong>
        </p>
      )}
      {doses.some((dose) => dose.status === 'missed') && (
        <p>
          <strong>{NO_DOUBLE_DOSE}</strong> If you already took it, record that on today's list.
        </p>
      )}
      <Button block onClick={onExit}>
        Back to today
      </Button>
    </>
  );
}
