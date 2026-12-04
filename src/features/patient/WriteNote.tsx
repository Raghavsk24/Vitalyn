import { useId, useState, type FormEvent } from 'react';
import { Button, Card, Page } from '@/components';
import { Textarea } from '@/components/ui/textarea';
import { addCheckInNote, CHECK_IN_NOTE_MAX, useStore, type User } from '@/data';
import { CallLinks } from './CallLinks';
import { EmergencyAdvice } from './EmergencyAdvice';
import { NOT_SAVED } from './text';
import { useScreenFocus } from './useScreenFocus';

export interface WriteNoteProps {
  /** What has been typed so far; kept by the caller so leaving does not lose it. */
  draft: string;
  onDraftChange: (draft: string) => void;
  /** True when a family member is linked to the patient. */
  hasFamily: boolean;
  /** Family members with a phone number. */
  contacts: readonly User[];
  emergency: boolean;
  onExit: () => void;
}

/**
 * A note about a problem or the day, saved for family to read. It is separate
 * from medication: it is not tied to a dose and records no check-in answers.
 */
export function WriteNote(props: WriteNoteProps) {
  const [saved, setSaved] = useState<string>();
  return saved === undefined ? (
    <NoteForm {...props} onSaved={setSaved} />
  ) : (
    <NoteSaved {...props} note={saved} />
  );
}

const whoReads = (hasFamily: boolean) =>
  hasFamily
    ? 'Your linked family can read it.'
    : 'No family member is linked yet. One who is linked later can read it.';

/** Who to call, because a note gets no immediate answer. */
function Urgent({ contacts, emergency }: Pick<WriteNoteProps, 'contacts' | 'emergency'>) {
  // After a reported fall the same buttons are already at the top.
  if (emergency) return null;
  return (
    <Card title="In an emergency, call">
      <CallLinks contacts={contacts} />
      {contacts.length === 0 && (
        <p className="mt-3">No family phone number has been added to Vitalyn.</p>
      )}
    </Card>
  );
}

function NoteForm({
  draft,
  onDraftChange,
  hasFamily,
  contacts,
  emergency,
  onExit,
  onSaved,
}: WriteNoteProps & { onSaved: (note: string) => void }) {
  const store = useStore();
  const heading = useScreenFocus<HTMLHeadingElement>();
  const id = useId();
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      if (addCheckInNote(store, { note: draft }) === undefined) {
        setProblem('Write something first.');
        return;
      }
      setSaving(true);
      // On a server-backed website, saved means the server has it.
      await store.confirm?.();
    } catch (error) {
      setSaving(false);
      console.error('The note could not be saved.', error);
      setProblem(NOT_SAVED);
      return;
    }
    onDraftChange('');
    onSaved(draft.trim());
  };

  return (
    <Page title="Write a note" headingRef={heading}>
      {emergency && <EmergencyAdvice contacts={contacts} />}
      <p id={`${id}-about`} className="mb-0">
        {whoReads(hasFamily)}{' '}
        <strong>Notes are not watched in real time, so do not wait for an answer.</strong>
      </p>
      <form className="flex flex-col gap-2" onSubmit={(event) => void submit(event)} noValidate>
        <label htmlFor={id} className="font-semibold">
          A problem, or something about your day
        </label>
        <Textarea
          id={id}
          rows={4}
          className="field-sizing-fixed text-base"
          maxLength={CHECK_IN_NOTE_MAX}
          aria-describedby={`${id}-about ${id}-length`}
          value={draft}
          readOnly={saving}
          onChange={(event) => {
            onDraftChange(event.target.value);
            setProblem('');
          }}
        />
        <p id={`${id}-length`} className="mb-0 text-muted-foreground">
          {draft.length} of {CHECK_IN_NOTE_MAX} characters
        </p>
        {problem && (
          <Card tone="warning" role="alert">
            <p>{problem}</p>
          </Card>
        )}
        <Button type="submit" block disabled={saving}>
          {saving ? 'Saving…' : 'Save note'}
        </Button>
        <Button variant="secondary" block onClick={onExit}>
          Back to today
        </Button>
      </form>
      <Urgent contacts={contacts} emergency={emergency} />
    </Page>
  );
}

function NoteSaved({
  note,
  hasFamily,
  contacts,
  emergency,
  onExit,
}: WriteNoteProps & { note: string }) {
  const heading = useScreenFocus<HTMLHeadingElement>();
  return (
    <Page title="Note saved" headingRef={heading}>
      {emergency && <EmergencyAdvice contacts={contacts} />}
      <Card tone="success" title="Your note">
        <p className="whitespace-pre-line">{note}</p>
      </Card>
      <p className="mb-0">
        {whoReads(hasFamily)}{' '}
        <strong>It may not be seen right away. If it cannot wait, call someone.</strong>
      </p>
      <Button block onClick={onExit}>
        Done
      </Button>
      <Urgent contacts={contacts} emergency={emergency} />
    </Page>
  );
}
