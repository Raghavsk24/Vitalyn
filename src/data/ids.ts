import type { AlertType, LocalDate, Slot } from './types';

/** Deterministic dose id: generating the same dose twice yields the same id. */
export function doseId(medicationId: string, date: LocalDate, slot: Slot): string {
  return `dose:${medicationId}:${date}:${slot}`;
}

/** Deterministic alert id: one source (dose or check-in) maps to one alert. */
export function alertId(type: AlertType, sourceId: string): string {
  return `alert:${type}:${sourceId}`;
}

/**
 * Random id for new records, e.g. `createId('med')`.
 * Uses `getRandomValues` because `crypto.randomUUID` is unavailable on plain
 * http pages, such as a phone opening the dev server over the local network.
 */
export function createId(prefix: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const random = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${prefix}-${random}`;
}
