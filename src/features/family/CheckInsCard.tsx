import { useState } from 'react';
import {
  formatDate,
  formatTime,
  toLocalDateString,
  useAppData,
  type CheckIn,
  type CheckInAnswers,
  type Dose,
  type Feeling,
} from '../../data';
import { Button, Card, StatusBadge } from '@/components';
import { isNoteOnly, previewCheckIns, recentCheckIns } from './checkInList';

const FEELINGS: Record<Feeling, string> = {
  1: 'very bad',
  2: 'bad',
  3: 'okay',
  4: 'good',
  5: 'very good',
};

const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

function Answers({ answers }: { answers: CheckInAnswers }) {
  return (
    <dl className="family-answers">
      <dt>Feeling</dt>
      <dd>
        {answers.feeling} of 5 ({FEELINGS[answers.feeling]})
      </dd>
      <dt>Had eaten</dt>
      <dd>{yesNo(answers.ate)}</dd>
      <dt>Fall, dizziness or chest pain</dt>
      <dd className={answers.fallDizzyOrChestPain ? 'family-answers__concern' : undefined}>
        {yesNo(answers.fallDizzyOrChestPain)}
      </dd>
      <dt>Struggles</dt>
      <dd>{answers.struggles.trim() || 'Nothing entered'}</dd>
    </dl>
  );
}

function CheckInItem({
  checkIn,
  doses,
  today,
}: {
  checkIn: CheckIn;
  doses: readonly Dose[];
  today: string;
}) {
  const date = toLocalDateString(new Date(checkIn.createdAt));
  const about = checkIn.doseIds
    .flatMap((id) => doses.filter((dose) => dose.id === id))
    .map((dose) => `${dose.medicationName} (${dose.slot})`);
  const noteOnly = isNoteOnly(checkIn);
  const skipped = checkIn.skipped && !noteOnly;
  const kind = checkIn.redFlag ? 'flagged' : skipped ? 'skipped' : noteOnly ? 'note' : 'answered';
  return (
    <li className={`family-item family-checkin family-checkin--${kind}`}>
      <div className="family-item__head">
        <h3>
          {date === today ? 'Today' : formatDate(date)}, {formatTime(checkIn.createdAt)}
        </h3>
        <span className="row">
          {checkIn.redFlag && <StatusBadge tone="danger">Red flag</StatusBadge>}
          {noteOnly ? (
            <StatusBadge tone="info">Note</StatusBadge>
          ) : skipped ? (
            <StatusBadge tone="warning">Questions skipped</StatusBadge>
          ) : (
            <StatusBadge tone="neutral">Answered</StatusBadge>
          )}
        </span>
      </div>
      {about.length > 0 && <p className="muted">For: {about.join(', ')}</p>}
      {checkIn.redFlag && (
        <p className="family-checkin__alert">
          {checkIn.answers?.fallDizzyOrChestPain
            ? 'Reported a fall, dizziness or chest pain.'
            : 'This check-in was flagged for attention.'}
        </p>
      )}
      {noteOnly ? null : skipped ? (
        <p>The patient skipped the questions, so there are no answers.</p>
      ) : checkIn.answers ? (
        <Answers answers={checkIn.answers} />
      ) : (
        <p>No answers were saved.</p>
      )}
      {checkIn.note && (
        <p className="mt-2 mb-0 whitespace-pre-line">
          <strong>Patient's note:</strong> {checkIn.note}
        </p>
      )}
    </li>
  );
}

export function CheckInsCard({ now }: { now: Date }) {
  const { checkIns, doses } = useAppData();
  const [showAll, setShowAll] = useState(false);
  const recent = recentCheckIns(checkIns, now);
  const preview = previewCheckIns(recent);
  const shown = showAll ? recent : preview;
  const flagged = recent.filter((checkIn) => checkIn.redFlag).length;
  const notesOnly = recent.filter(isNoteOnly).length;
  const skipped = recent.filter((checkIn) => checkIn.skipped).length - notesOnly;
  return (
    <Card title="Recent check-ins">
      {recent.length === 0 ? (
        <p>No check-ins in the last 7 days.</p>
      ) : (
        <>
          <p>
            {recent.length} in the last 7 days: {flagged} red-flagged, {skipped} with the questions
            skipped{notesOnly > 0 && `, ${notesOnly} with only a note`}.
          </p>
          <ul className="family-list" aria-label="Check-ins, newest first">
            {shown.map((checkIn) => (
              <CheckInItem
                key={checkIn.id}
                checkIn={checkIn}
                doses={doses}
                today={toLocalDateString(now)}
              />
            ))}
          </ul>
          {preview.length < recent.length && (
            <p className="family-more">
              <Button
                variant="secondary"
                aria-expanded={showAll}
                onClick={() => setShowAll(!showAll)}
              >
                {showAll ? 'Show fewer check-ins' : `Show all ${recent.length} check-ins`}
              </Button>
            </p>
          )}
        </>
      )}
      <p className="muted">
        Answers and notes are what the patient entered. Vitalyn does not assess them or give medical
        advice.
      </p>
    </Card>
  );
}
