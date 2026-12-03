/** Turns the difference between two snapshots into row writes. */
import type { AppData } from '../types';
import { toCheckInRow, toDoseRow, toMedicationRow, toSettingsRow, type Row } from './rows';

export type Change =
  | { table: 'medications' | 'doses' | 'check_ins'; op: 'insert'; row: Row }
  | { table: 'medications' | 'doses' | 'check_ins' | 'alerts'; op: 'update'; id: string; row: Row }
  | { table: 'medications' | 'doses' | 'check_ins'; op: 'delete'; id: string }
  | { table: 'settings'; op: 'upsert'; row: Row };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Removes from `draft` what only the server may write: marking doses missed,
 * raising or removing alerts and recording calls. Acknowledging stays.
 */
export function keepServerFields(before: AppData, draft: AppData): void {
  const doses = new Map(before.doses.map((dose) => [dose.id, dose]));
  for (const dose of draft.doses) {
    if (dose.status !== 'missed') continue;
    const previous = doses.get(dose.id);
    if (previous && previous.status !== 'missed') dose.status = previous.status;
  }
  const edited = new Map(draft.alerts.map((alert) => [alert.id, alert]));
  draft.alerts = before.alerts.map((alert) => {
    const acknowledgedAt = alert.acknowledgedAt ?? edited.get(alert.id)?.acknowledgedAt;
    return acknowledgedAt ? { ...alert, acknowledgedAt } : { ...alert };
  });
}

function listChanges<T extends { id: string }>(
  table: 'medications' | 'doses' | 'check_ins',
  before: readonly T[],
  after: readonly T[],
  toRow: (record: T) => Row,
): Change[] {
  const old = new Map(before.map((record) => [record.id, record]));
  const changes: Change[] = [];
  for (const record of after) {
    const previous = old.get(record.id);
    old.delete(record.id);
    if (!previous) {
      changes.push({ table, op: 'insert', row: toRow(record) });
      continue;
    }
    // Only the changed columns, so a concurrent edit of another one survives.
    const was = toRow(previous);
    const changed = Object.entries(toRow(record)).filter(([key, value]) => !same(value, was[key]));
    if (changed.length > 0) {
      changes.push({ table, op: 'update', id: record.id, row: Object.fromEntries(changed) });
    }
  }
  for (const id of old.keys()) changes.push({ table, op: 'delete', id });
  return changes;
}

export function findChanges(before: AppData, after: AppData): Change[] {
  const changes: Change[] = [
    ...listChanges('medications', before.medications, after.medications, toMedicationRow),
    // Check-ins before doses, which refer to them.
    ...listChanges('check_ins', before.checkIns, after.checkIns, toCheckInRow),
    ...listChanges('doses', before.doses, after.doses, toDoseRow),
  ];
  const acknowledged = new Map(before.alerts.map((alert) => [alert.id, alert.acknowledgedAt]));
  for (const alert of after.alerts) {
    if (alert.acknowledgedAt && !acknowledged.get(alert.id)) {
      changes.push({
        table: 'alerts',
        op: 'update',
        id: alert.id,
        row: { acknowledged_at: alert.acknowledgedAt },
      });
    }
  }
  if (!same(before.settings, after.settings)) {
    changes.push({ table: 'settings', op: 'upsert', row: toSettingsRow(after.settings) });
  }
  return changes;
}
