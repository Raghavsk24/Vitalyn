import { SCHEMA_VERSION, type AppData } from './types';

type Fields = Record<string, 'string' | 'number' | 'boolean' | 'array' | 'object'>;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function hasFields(value: unknown, fields: Fields): boolean {
  if (!isObject(value)) return false;
  return Object.entries(fields).every(([key, type]) => {
    if (type === 'array') return Array.isArray(value[key]);
    if (type === 'object') return isObject(value[key]);
    return typeof value[key] === type;
  });
}

const isListOf = (value: unknown, fields: Fields) =>
  Array.isArray(value) && value.every((item) => hasFields(item, fields));

const hasOptionalString = (value: unknown, key: string) =>
  (value as Record<string, unknown>[]).every(
    (item) => item[key] === undefined || typeof item[key] === 'string',
  );

/**
 * Parses persisted data. Returns `null` for anything unusable (not JSON, another
 * schema version, or records missing required fields) so the store can start over.
 */
export function parseAppData(raw: string): AppData | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(value) || value.schemaVersion !== SCHEMA_VERSION) return null;
  const valid =
    isListOf(value.users, { id: 'string', role: 'string', name: 'string' }) &&
    isListOf(value.medications, {
      id: 'string',
      name: 'string',
      instructions: 'string',
      days: 'array',
      slots: 'array',
      active: 'boolean',
      createdAt: 'string',
    }) &&
    isListOf(value.doses, {
      id: 'string',
      medicationId: 'string',
      medicationName: 'string',
      date: 'string',
      slot: 'string',
      dueAt: 'string',
      status: 'string',
    }) &&
    isListOf(value.checkIns, {
      id: 'string',
      createdAt: 'string',
      doseIds: 'array',
      skipped: 'boolean',
      redFlag: 'boolean',
    }) &&
    hasOptionalString(value.checkIns, 'note') &&
    isListOf(value.alerts, {
      id: 'string',
      type: 'string',
      sourceId: 'string',
      createdAt: 'string',
      message: 'string',
    }) &&
    hasFields(value.settings, {
      graceMinutes: 'number',
      callCooldownMinutes: 'number',
      slotTimes: 'object',
    }) &&
    hasFields((value.settings as Record<string, unknown>).slotTimes, {
      morning: 'string',
      evening: 'string',
    });
  return valid ? (value as unknown as AppData) : null;
}
