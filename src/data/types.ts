/**
 * Shared data model for the website.
 *
 * This phase holds the data of ONE patient (and their family) in the browser,
 * so records carry no `patientId`. The database schema in `supabase/migrations`
 * adds `patient_id` to every table; a database-backed store scopes by it.
 */

export type Role = 'patient' | 'family';

export interface User {
  id: string;
  role: Role;
  name: string;
  phone?: string;
  /** Family members only: the patient they are linked to. */
  patientId?: string;
}

/** 0 = Sunday ... 6 = Saturday, matching `Date.prototype.getDay()`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Slot = 'morning' | 'evening';

/** Calendar date in the device's local time zone, formatted `YYYY-MM-DD`. */
export type LocalDate = string;

/** Instant formatted as returned by `Date.prototype.toISOString()`. */
export type IsoDateTime = string;

/** Wall-clock time, formatted `HH:MM` (24 hour). */
export type ClockTime = string;

export interface Medication {
  id: string;
  name: string;
  instructions: string;
  days: Weekday[];
  slots: Slot[];
  active: boolean;
  createdAt: IsoDateTime;
}

export type DoseStatus = 'scheduled' | 'taken' | 'skipped' | 'missed';

/**
 * The latest change the patient made to an earlier record, kept so that family
 * can see the record was corrected.
 */
export interface DoseCorrection {
  /** `undone`: a taken or skipped tap was reversed. `taken_late`: taken after all. */
  kind: 'undone' | 'taken_late';
  /** What the record said before. */
  from: Exclude<DoseStatus, 'scheduled'> | 'scheduled';
  at: IsoDateTime;
}

export interface Dose {
  /** Always `doseId(medicationId, date, slot)`. */
  id: string;
  medicationId: string;
  /** Copied from the medication so history survives edits and removal. */
  medicationName: string;
  date: LocalDate;
  slot: Slot;
  dueAt: IsoDateTime;
  status: DoseStatus;
  /** When the dose was taken or skipped. */
  actedAt?: IsoDateTime;
  checkInId?: string;
  correction?: DoseCorrection;
}

/** 1 = very bad ... 5 = very good. */
export type Feeling = 1 | 2 | 3 | 4 | 5;

export interface CheckInAnswers {
  feeling: Feeling;
  ate: boolean;
  fallDizzyOrChestPain: boolean;
  /** Free text; empty string when nothing was entered. */
  struggles: string;
}

export interface CheckIn {
  id: string;
  createdAt: IsoDateTime;
  doseIds: string[];
  /** True when the patient chose to skip the questions. */
  skipped: boolean;
  /** Absent when the questions were skipped. */
  answers?: CheckInAnswers;
  redFlag: boolean;
  /**
   * The patient's own words about a problem or their day, at most
   * `CHECK_IN_NOTE_MAX` long and never blank. A check-in holding only a note has
   * `skipped: true`, no answers, `redFlag: false` and, without a dose, no
   * `doseIds`.
   */
  note?: string;
}

/** Longest note, matching the limit in `supabase/migrations`. */
export const CHECK_IN_NOTE_MAX = 1000;

export type AlertType = 'missed_dose' | 'red_flag';

export type CallStatus = 'mocked' | 'queued' | 'failed' | 'cooldown';

export interface AlertCall {
  status: CallStatus;
  at: IsoDateTime;
  detail?: string;
}

export interface Alert {
  /** Always `alertId(type, sourceId)`, so one source can only ever have one alert. */
  id: string;
  type: AlertType;
  /** Dose id for `missed_dose`, check-in id for `red_flag`. */
  sourceId: string;
  createdAt: IsoDateTime;
  message: string;
  acknowledgedAt?: IsoDateTime;
  call?: AlertCall;
}

export type SlotTimes = Record<Slot, ClockTime>;

export interface Settings {
  /** How long after `dueAt` an untouched dose counts as missed. */
  graceMinutes: number;
  /** Minimum time between two phone calls. */
  callCooldownMinutes: number;
  slotTimes: SlotTimes;
}

export interface AppData {
  schemaVersion: number;
  users: User[];
  medications: Medication[];
  doses: Dose[];
  checkIns: CheckIn[];
  alerts: Alert[];
  settings: Settings;
}

export const SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS: Settings = {
  graceMinutes: 60,
  callCooldownMinutes: 30,
  slotTimes: { morning: '08:00', evening: '20:00' },
};

/** Slots in the order they happen during a day. */
export const SLOTS: readonly Slot[] = ['morning', 'evening'];
