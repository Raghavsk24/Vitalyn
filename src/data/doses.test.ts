import { describe, expect, it } from 'vitest';
import { dosesOn, generateDoses } from './doses';
import { createId, doseId } from './ids';
import { DEFAULT_SETTINGS, type Medication } from './types';

const medication: Medication = {
  id: 'med-1',
  name: 'Sample tablet',
  instructions: '',
  days: [1, 3],
  slots: ['evening', 'morning'],
  active: true,
  createdAt: '2026-03-01T00:00:00.000Z',
};

// 2026-03-08 is a Sunday.
const week = {
  medication,
  startDate: '2026-03-08',
  numberOfDays: 7,
  slotTimes: DEFAULT_SETTINGS.slotTimes,
};

describe('generateDoses', () => {
  it('creates scheduled doses only on the chosen weekdays and slots', () => {
    const doses = generateDoses(week);
    expect(doses.map((dose) => dose.id)).toEqual([
      doseId('med-1', '2026-03-09', 'morning'),
      doseId('med-1', '2026-03-09', 'evening'),
      doseId('med-1', '2026-03-11', 'morning'),
      doseId('med-1', '2026-03-11', 'evening'),
    ]);
    expect(doses.every((dose) => dose.status === 'scheduled')).toBe(true);
  });

  it('is idempotent and never regenerates an existing dose', () => {
    const first = generateDoses(week);
    expect(generateDoses({ ...week, existing: first })).toEqual([]);
    expect(generateDoses({ ...week, existing: first.slice(1) }).map((dose) => dose.id)).toEqual([
      first[0].id,
    ]);
  });

  it('creates nothing for an inactive medication', () => {
    expect(generateDoses({ ...week, medication: { ...medication, active: false } })).toEqual([]);
  });

  it('lists one date in due order without changing the input', () => {
    const doses = generateDoses(week).reverse();
    const copy = [...doses];
    expect(dosesOn(doses, '2026-03-09').map((dose) => dose.slot)).toEqual(['morning', 'evening']);
    expect(doses).toEqual(copy);
  });
});

describe('createId', () => {
  it('makes distinct prefixed ids', () => {
    expect(createId('med')).toMatch(/^med-[0-9a-f]{24}$/);
    expect(createId('med')).not.toBe(createId('med'));
  });
});
