/** The synthetic data the dashboard shows. Everything here is invented. */
import {
  addDays,
  atLocalTime,
  formatDate,
  formatTime,
  parseLocalDate,
  toLocalDateString,
} from '@/data';
import raw from '../../../synthetic-data/health-sample.json';

export type EventKind =
  | 'fall'
  | 'irregular_rhythm'
  | 'high_heart_rate'
  | 'low_heart_rate'
  | 'sleep_apnea'
  | 'hypertension';

export interface HealthEvent {
  daysAgo: number;
  time: string;
  kind: EventKind;
  detail: string;
}

export interface Conversation {
  daysAgo: number;
  time: string;
  turns: { speaker: string; text: string }[];
  insights: {
    mood: { label: string; score: number };
    sleep: string;
    appetite: string;
    pain: string;
    concerns: string[];
    followUps: string[];
  };
}

export type Day = (typeof raw.daily)[number];

export type HealthSample = Omit<typeof raw, 'events' | 'conversations'> & {
  events: HealthEvent[];
  conversations: Conversation[];
};

export const SAMPLE = raw as HealthSample;

export const EVENT_LABELS: Record<EventKind, string> = {
  fall: 'Fall detected',
  irregular_rhythm: 'Irregular rhythm notification',
  high_heart_rate: 'High heart rate notification',
  low_heart_rate: 'Low heart rate notification',
  sleep_apnea: 'Sleep apnea notification',
  hypertension: 'Possible hypertension notification',
};

/** The date `daysAgo` days before the local date of `now`. */
export const dateFor = (daysAgo: number, now: Date) => addDays(toLocalDateString(now), -daysAgo);

/** e.g. `Mar 9`, for chart axes. */
export const shortDate = (daysAgo: number, now: Date) =>
  parseLocalDate(dateFor(daysAgo, now)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

/** e.g. `yesterday` or `3 days ago (Sat, Mar 7)`. */
export function daysAgoText(daysAgo: number, now: Date): string {
  if (daysAgo === 0) return 'today';
  if (daysAgo === 1) return 'yesterday';
  return `${daysAgo} days ago (${formatDate(dateFor(daysAgo, now))})`;
}

/** `daysAgoText` at the start of a sentence. */
export function relativeDay(daysAgo: number, now: Date): string {
  const text = daysAgoText(daysAgo, now);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** A stored `HH:MM`, e.g. `8:05 AM`. */
export const clockLabel = (time: string, now: Date) =>
  formatTime(atLocalTime(toLocalDateString(now), time).toISOString());

/** Newest first. Returns a new array. */
export const newestFirst = <T extends { daysAgo: number; time?: string }>(items: readonly T[]) =>
  [...items].sort((a, b) => a.daysAgo - b.daysAgo || (b.time ?? '').localeCompare(a.time ?? ''));
