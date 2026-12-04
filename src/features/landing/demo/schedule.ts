export enum TimeOfDay {
  Morning = 'Morning',
  Evening = 'Evening',
}

export const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export interface Dose {
  /** Index into `DAYS`. */
  day: number;
  time: TimeOfDay;
}
