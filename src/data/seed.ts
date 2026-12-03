import { addDays, atLocalTime, toLocalDateString } from './dates';
import { generateDoses } from './doses';
import { alertId, doseId } from './ids';
import {
  DEFAULT_SETTINGS,
  SCHEMA_VERSION,
  type Alert,
  type AppData,
  type CheckIn,
  type CheckInAnswers,
  type Dose,
  type LocalDate,
  type Medication,
  type Slot,
} from './types';

/** Test fixtures only. Ids of the made-up records every seeded data set contains. */
export const SEED_IDS = {
  patient: 'user-patient',
  family: 'user-family',
  bloodPressureMed: 'med-sample-blood-pressure',
  vitaminMed: 'med-sample-vitamin-d',
} as const;

const HISTORY_DAYS = 6;
const UPCOMING_DAYS = 7;
const MINUTE = 60_000;

const GOOD_ANSWERS: CheckInAnswers = {
  feeling: 4,
  ate: true,
  fallDizzyOrChestPain: false,
  struggles: '',
};

/**
 * Made-up data for tests, laid out relative to `now`:
 * - two medications with doses from 6 days ago to 6 days ahead;
 * - today, the morning slot (before 2 PM) or the evening slot (after) is due
 *   right now, so it can be acted on, or left to lapse after the grace period;
 * - a past skipped dose, missed dose and red-flag check-in, each missed dose and
 *   red flag already having an acknowledged alert with a mocked call.
 */
export function createSeedData(now: Date = new Date()): AppData {
  const today = toLocalDateString(now);
  const settings = structuredClone(DEFAULT_SETTINGS);
  const createdAt = atLocalTime(addDays(today, -14), '09:00').toISOString();

  const medications: Medication[] = [
    {
      id: SEED_IDS.bloodPressureMed,
      name: 'Sample blood pressure tablet',
      instructions: 'Take 1 tablet with a glass of water.',
      days: [0, 1, 2, 3, 4, 5, 6],
      slots: ['morning', 'evening'],
      active: true,
      createdAt,
    },
    {
      id: SEED_IDS.vitaminMed,
      name: 'Sample vitamin D capsule',
      instructions: 'Take 1 capsule with breakfast.',
      days: [0, 1, 2, 3, 4, 5, 6],
      slots: ['morning'],
      active: true,
      createdAt,
    },
  ];

  const doses = medications.flatMap((medication) =>
    generateDoses({
      medication,
      startDate: addDays(today, -HISTORY_DAYS),
      numberOfDays: HISTORY_DAYS + UPCOMING_DAYS,
      slotTimes: settings.slotTimes,
    }),
  );

  const checkIns: CheckIn[] = [];
  const alerts: Alert[] = [];
  const dueNowSlot: Slot = now.getHours() < 14 ? 'morning' : 'evening';

  const dosesIn = (date: LocalDate, slot: Slot) =>
    doses.filter((dose) => dose.date === date && dose.slot === slot);

  const minutesAfter = (iso: string, minutes: number) =>
    new Date(new Date(iso).getTime() + minutes * MINUTE).toISOString();

  /** Marks doses taken a few minutes after they were due, with one check-in. */
  const take = (group: Dose[], answers: CheckInAnswers | undefined, redFlag = false) => {
    const first = group[0];
    if (!first) return undefined;
    const at = new Date(Math.min(Date.parse(minutesAfter(first.dueAt, 12)), now.getTime()));
    const checkIn: CheckIn = {
      id: `checkin-seed-${first.date}-${first.slot}`,
      createdAt: at.toISOString(),
      doseIds: group.map((dose) => dose.id),
      skipped: answers === undefined,
      ...(answers ? { answers } : {}),
      redFlag,
    };
    checkIns.push(checkIn);
    for (const dose of group) {
      Object.assign(dose, { status: 'taken', actedAt: checkIn.createdAt, checkInId: checkIn.id });
    }
    return checkIn;
  };

  const addPastAlert = (type: Alert['type'], sourceId: string, at: string, message: string) => {
    alerts.push({
      id: alertId(type, sourceId),
      type,
      sourceId,
      createdAt: at,
      message,
      acknowledgedAt: minutesAfter(at, 20),
      call: { status: 'mocked', at, detail: 'Seeded example. No real call was made.' },
    });
  };

  for (let back = HISTORY_DAYS; back >= 1; back -= 1) {
    const date = addDays(today, -back);
    for (const slot of ['morning', 'evening'] as const) {
      const group = dosesIn(date, slot);
      if (back === 4 && slot === 'evening') {
        for (const dose of group) {
          dose.status = 'missed';
          addPastAlert(
            'missed_dose',
            dose.id,
            minutesAfter(dose.dueAt, settings.graceMinutes),
            `${dose.medicationName} (${slot}) was not marked taken.`,
          );
        }
      } else if (back === 3 && slot === 'evening') {
        for (const dose of group) {
          Object.assign(dose, { status: 'skipped', actedAt: minutesAfter(dose.dueAt, 5) });
        }
      } else if (back === 2 && slot === 'morning') {
        const checkIn = take(
          group,
          { feeling: 2, ate: false, fallDizzyOrChestPain: true, struggles: 'Felt dizzy getting up.' },
          true,
        );
        if (checkIn) {
          addPastAlert(
            'red_flag',
            checkIn.id,
            checkIn.createdAt,
            'A check-in reported a fall, dizziness or chest pain.',
          );
        }
      } else if (back === 5 && slot === 'morning') {
        take(group, undefined);
      } else {
        take(group, GOOD_ANSWERS);
      }
    }
  }

  if (dueNowSlot === 'evening') take(dosesIn(today, 'morning'), GOOD_ANSWERS);

  const dueNow = new Date(now);
  dueNow.setSeconds(0, 0);
  for (const medication of medications) {
    const id = doseId(medication.id, today, dueNowSlot);
    const dose = doses.find((candidate) => candidate.id === id);
    if (dose) dose.dueAt = dueNow.toISOString();
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    users: [
      { id: SEED_IDS.patient, role: 'patient', name: 'Rose Sample', phone: '+1-202-555-0111' },
      {
        id: SEED_IDS.family,
        role: 'family',
        name: 'Daniel Sample',
        phone: '+1-202-555-0142',
        patientId: SEED_IDS.patient,
      },
    ],
    medications,
    doses,
    checkIns,
    alerts,
    settings,
  };
}
