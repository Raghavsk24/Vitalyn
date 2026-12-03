/** Lets the patient fix a record. Nothing here ever suggests taking medicine. */
import { useEffect, useRef, useState } from 'react';
import { formatTime, useStore, type Dose } from '../../data';
import { Button } from '@/components';
import { recordTakenLate, undoDoses, UNDO_MINUTES } from './records';

interface UndoButtonProps {
  doseIds: readonly string[];
  label: string;
  onUndone?: () => void;
}

export function UndoButton({ doseIds, label, onUndone }: UndoButtonProps) {
  const store = useStore();
  const [message, setMessage] = useState('');
  const undo = () => {
    try {
      if (undoDoses(store, doseIds).length > 0) onUndone?.();
      else setMessage(`It can only be undone for ${UNDO_MINUTES} minutes. Tell your family.`);
    } catch (error) {
      console.error('The record could not be undone.', error);
      setMessage('That could not be saved. Please try again, or tell your family.');
    }
  };
  return (
    <>
      <Button variant="secondary" block onClick={undo}>
        {label}
      </Button>
      {message && <p role="alert">{message}</p>}
    </>
  );
}

/** A missed dose with the way to say it was already swallowed, in two taps. */
export function TakenLate({ dose, onSaved }: { dose: Dose; onSaved: () => void }) {
  const store = useStore();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const question = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (confirming) question.current?.focus();
  }, [confirming]);
  const name = `${dose.medicationName}, ${formatTime(dose.dueAt)}`;

  const save = () => {
    try {
      if (recordTakenLate(store, dose.id)) onSaved();
    } catch (error) {
      console.error('The record could not be corrected.', error);
      setFailed(true);
    }
  };

  if (!confirming) {
    return (
      <Button
        variant="secondary"
        block
        aria-label={`I already took this: ${name}`}
        onClick={() => setConfirming(true)}
      >
        I already took this
      </Button>
    );
  }
  return (
    <div className="stack">
      <p ref={question} tabIndex={-1}>
        <strong>
          Only record this if you have already swallowed {dose.medicationName}. Do not take any
          medicine now.
        </strong>
      </p>
      {failed && <p role="alert">That could not be saved. Please try again, or tell your family.</p>}
      <Button block onClick={save}>
        Yes, I had already taken it
      </Button>
      <Button variant="secondary" block onClick={() => setConfirming(false)}>
        No, go back
      </Button>
    </div>
  );
}
