import { alertId, type Alert, type AlertType, type AppData, type CheckIn, type Dose } from '../../data';

const MINUTE = 60_000;

export interface AlertChanges {
  /** `scheduled` doses whose grace period has run out. */
  missedDoseIds: string[];
  /** Alerts for missed doses and red-flag check-ins that have none yet. */
  newAlerts: Alert[];
}

/** True once an untouched dose is more than `graceMinutes` past due. */
export function hasLapsed(dose: Dose, graceMinutes: number, now: Date): boolean {
  if (dose.status !== 'scheduled') return false;
  return now.getTime() > Date.parse(dose.dueAt) + graceMinutes * MINUTE;
}

function missedDoseMessage(dose: Dose): string {
  return `${dose.medicationName} (${dose.slot}) was not marked taken.`;
}

function redFlagMessage(checkIn: CheckIn): string {
  return checkIn.answers?.fallDizzyOrChestPain
    ? 'A check-in reported a fall, dizziness or chest pain.'
    : 'A check-in had a worrying answer.';
}

/**
 * Works out what the alert rules require at `now`. Pure: reads `data` and
 * changes nothing. Running it again after applying its result finds nothing.
 */
export function findAlertChanges(data: AppData, now: Date): AlertChanges {
  const existing = new Set(data.alerts.map((alert) => alert.id));
  const missedDoseIds: string[] = [];
  const newAlerts: Alert[] = [];

  const need = (type: AlertType, sourceId: string, message: () => string) => {
    const id = alertId(type, sourceId);
    if (existing.has(id)) return;
    existing.add(id);
    newAlerts.push({ id, type, sourceId, createdAt: now.toISOString(), message: message() });
  };

  for (const dose of data.doses) {
    const lapsed = hasLapsed(dose, data.settings.graceMinutes, now);
    if (lapsed) missedDoseIds.push(dose.id);
    if (lapsed || dose.status === 'missed') {
      need('missed_dose', dose.id, () => missedDoseMessage(dose));
    }
  }

  for (const checkIn of data.checkIns) {
    if (checkIn.redFlag) need('red_flag', checkIn.id, () => redFlagMessage(checkIn));
  }

  return { missedDoseIds, newAlerts };
}

/**
 * Applies the rules to a store draft. Call it inside `store.update`, so the
 * "does this alert exist?" check sees what other tabs have already written.
 */
export function applyAlertRules(draft: AppData, now: Date): void {
  const { missedDoseIds, newAlerts } = findAlertChanges(draft, now);
  const missed = new Set(missedDoseIds);
  for (const dose of draft.doses) {
    if (missed.has(dose.id)) dose.status = 'missed';
  }
  draft.alerts.push(...newAlerts);
}
