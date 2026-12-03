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
import { cn } from '@/lib/utils';
import { isNoteOnly, previewCheckIns, recentCheckIns } from './checkInList';

const FEELINGS: Record<Feeling, string> = {
  1: 'very bad',
  2: 'bad',
  3: 'okay',
  4: 'good',
  5: 'very good',
};

const CONCERN = 'font-bold text-danger-foreground';

/** Red flags and skipped questions are also named in text; borders only repeat it. */
const ITEM_STYLE = {
  flagged: 'border-2 border-l-8 border-destructive bg-danger',
  skipped: 'border-dashed border-input',
  note: '',
  answered: '',
};

const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

function Answers({ answers }: { answers: CheckInAnswers }) {
  return (
    <dl className="mt-2 mb-0 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-3 gap-y-1 [&_dd]:m-0 [&_dt]:text-muted-foreground">
      <dt>Feeling</dt>
      <dd>
        {answers.feeling} of 5 ({FEELINGS[answers.feeling]})
      </dd>
      <dt>Had eaten</dt>
      <dd>{yesNo(answers.ate)}</dd>
      <dt>Fall, dizziness or chest pain</dt>
      <dd className={answers.fallDizzyOrChestPain ? CONCERN : undefined}>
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
    <li className={cn('min-w-0 rounded-md border p-3 break-words', ITEM_STYLE[kind])}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-base">
          {date === today ? 'Today' : formatDate(date)}, {formatTime(checkIn.createdAt)}
        </h3>
        <span className="flex flex-wrap gap-2">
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
      {about.length > 0 && <p className="mt-1 mb-0 text-sm text-muted-foreground">For: {about.join(', ')}</p>}
      {checkIn.redFlag && (
        <p className={cn('mt-2 mb-0', CONCERN)}>
          {checkIn.answers?.fallDizzyOrChestPain
            ? 'Reported a fall, dizziness or chest pain.'
            : 'This check-in was flagged for attention.'}
        </p>
      )}
      {noteOnly ? null : skipped ? (
        <p className="mt-2 mb-0">The patient skipped the questions, so there are no answers.</p>
      ) : checkIn.answers ? (
        <Answers answers={checkIn.answers} />
      ) : (
        <p className="mt-2 mb-0">No answers were saved.</p>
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
          <ul
            className="mb-3 grid list-none grid-cols-1 items-start gap-2 p-0 md:grid-cols-2"
            aria-label="Check-ins, newest first"
          >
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
            <p>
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
      <p className="text-sm text-muted-foreground">
        Answers and notes are what the patient entered. Vitalyn does not assess them or give medical
        advice.
      </p>
    </Card>
  );
}
