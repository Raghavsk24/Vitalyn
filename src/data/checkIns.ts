import { createId } from './ids';
import type { DataStore } from './store';
import { CHECK_IN_NOTE_MAX } from './types';

export interface AddCheckInNoteInput {
  /** Surrounding blank space is removed. */
  note: string;
  /** The doses the note is about, if any. */
  doseIds?: readonly string[];
}

/**
 * Saves a note from the patient as a check-in of its own and returns its id.
 * A blank note saves nothing and returns `undefined`. Throws a `RangeError` for
 * a note over `CHECK_IN_NOTE_MAX`, so that nothing the patient wrote is cut off
 * unnoticed: limit the input with `maxLength`. A note never raises a red flag.
 */
export function addCheckInNote(
  store: DataStore,
  { note, doseIds = [] }: AddCheckInNoteInput,
  now = new Date(),
): string | undefined {
  const text = note.trim();
  if (!text) return undefined;
  if (text.length > CHECK_IN_NOTE_MAX) {
    throw new RangeError(`A note can be at most ${CHECK_IN_NOTE_MAX} characters.`);
  }
  const id = createId('checkin');
  store.update((draft) => {
    draft.checkIns.push({
      id,
      createdAt: now.toISOString(),
      doseIds: [...doseIds],
      skipped: true,
      redFlag: false,
      note: text,
    });
  });
  return id;
}
