/** Mapping between the app's records and the rows of `supabase/migrations`. */
import {
  DEFAULT_SETTINGS,
  SCHEMA_VERSION,
  type Alert,
  type AppData,
  type CheckIn,
  type Dose,
  type Medication,
  type Settings,
  type User,
} from '../types';

export type Row = Record<string, unknown>;

export interface Rows {
  profiles: Row[];
  care_links: Row[];
  medications: Row[];
  doses: Row[];
  check_ins: Row[];
  alerts: Row[];
  settings: Row[];
}

/** The same instant in the app's format; Postgres writes offsets differently. */
const iso = (value: unknown) => new Date(value as string).toISOString();
/** `column: null` becomes an absent property. */
const optional = <K extends string, V>(key: K, value: V | null | undefined) =>
  (value == null ? {} : { [key]: value }) as Partial<Record<K, V>>;

export const toMedicationRow = (m: Medication): Row => ({
  id: m.id,
  name: m.name,
  instructions: m.instructions,
  days: m.days,
  slots: m.slots,
  active: m.active,
  created_at: m.createdAt,
});

const toMedication = (r: Row): Medication => ({
  id: r.id as string,
  name: r.name as string,
  instructions: r.instructions as string,
  days: r.days as Medication['days'],
  slots: r.slots as Medication['slots'],
  active: r.active as boolean,
  createdAt: iso(r.created_at),
});

export const toDoseRow = (d: Dose): Row => ({
  id: d.id,
  medication_id: d.medicationId,
  medication_name: d.medicationName,
  date: d.date,
  slot: d.slot,
  due_at: d.dueAt,
  status: d.status,
  acted_at: d.actedAt ?? null,
  check_in_id: d.checkInId ?? null,
  correction: d.correction ?? null,
});

const toDose = (r: Row): Dose => ({
  id: r.id as string,
  medicationId: r.medication_id as string,
  medicationName: r.medication_name as string,
  date: r.date as string,
  slot: r.slot as Dose['slot'],
  dueAt: iso(r.due_at),
  status: r.status as Dose['status'],
  ...optional('actedAt', r.acted_at == null ? null : iso(r.acted_at)),
  ...optional('checkInId', r.check_in_id as string | null),
  ...optional('correction', r.correction as Dose['correction'] | null),
});

export const toCheckInRow = (c: CheckIn): Row => ({
  id: c.id,
  created_at: c.createdAt,
  dose_ids: c.doseIds,
  skipped: c.skipped,
  answers: c.answers ?? null,
  red_flag: c.redFlag,
  note: c.note ?? null,
});

const toCheckIn = (r: Row): CheckIn => ({
  id: r.id as string,
  createdAt: iso(r.created_at),
  doseIds: r.dose_ids as string[],
  skipped: r.skipped as boolean,
  ...optional('answers', r.answers as CheckIn['answers'] | null),
  redFlag: r.red_flag as boolean,
  ...optional('note', r.note as string | null),
});

const toAlert = (r: Row): Alert => ({
  id: r.id as string,
  type: r.type as Alert['type'],
  sourceId: r.source_id as string,
  createdAt: iso(r.created_at),
  message: r.message as string,
  ...optional('acknowledgedAt', r.acknowledged_at == null ? null : iso(r.acknowledged_at)),
  ...optional('call', r.call as Alert['call'] | null),
});

export const toSettingsRow = (s: Settings): Row => ({
  grace_minutes: s.graceMinutes,
  call_cooldown_minutes: s.callCooldownMinutes,
  morning_time: s.slotTimes.morning,
  evening_time: s.slotTimes.evening,
});

/** Postgres returns times as `HH:MM:SS`. */
const clock = (value: unknown) => (value as string).slice(0, 5);

const toSettings = (r: Row | undefined): Settings =>
  r
    ? {
        graceMinutes: r.grace_minutes as number,
        callCooldownMinutes: r.call_cooldown_minutes as number,
        slotTimes: { morning: clock(r.morning_time), evening: clock(r.evening_time) },
      }
    : structuredClone(DEFAULT_SETTINGS);

function toUser(profile: Row, links: Row[]): User {
  const link = links.find((candidate) => candidate.family_id === profile.id);
  return {
    id: profile.id as string,
    role: profile.role as User['role'],
    name: profile.name as string,
    ...optional('phone', profile.phone as string | null),
    ...optional('patientId', link?.patient_id as string | undefined),
  };
}

/** `rows` must hold the records of one patient only. */
export function toAppData(rows: Rows): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    users: rows.profiles.map((profile) => toUser(profile, rows.care_links)),
    medications: rows.medications.map(toMedication),
    doses: rows.doses.map(toDose),
    checkIns: rows.check_ins.map(toCheckIn),
    alerts: rows.alerts.map(toAlert),
    settings: toSettings(rows.settings[0]),
  };
}
