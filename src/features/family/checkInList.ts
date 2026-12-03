import { toLocalDateString, type CheckIn } from '../../data';
import { windowStart } from './adherence';

/** How many check-ins are listed before "Show all". */
export const PREVIEW_COUNT = 5;

/** A note without answers: nothing was asked, so nothing counts as skipped. */
export const isNoteOnly = (checkIn: CheckIn) => checkIn.skipped && Boolean(checkIn.note);

/** The check-ins of the seven-day window, newest first. Returns a new array. */
export function recentCheckIns(checkIns: readonly CheckIn[], now: Date): CheckIn[] {
  const start = windowStart(now);
  return checkIns
    .filter((checkIn) => toLocalDateString(new Date(checkIn.createdAt)) >= start)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** The newest few, plus every red flag, so a red flag is never folded away. */
export function previewCheckIns(checkIns: readonly CheckIn[]): CheckIn[] {
  return checkIns.filter((checkIn, index) => index < PREVIEW_COUNT || checkIn.redFlag);
}
