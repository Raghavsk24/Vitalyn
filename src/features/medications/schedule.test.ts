import { describe, expect, it } from 'vitest';
import {
  addDays,
  atLocalTime,
  createSeedData,
  doseId,
  SEED_IDS,
  toLocalDateString,
  weekdayOf,
  type AppData,
  type Dose,
} from '../../data';
import {
  ALL_DAYS,
  addMedication,
  buildWeek,
  INSTRUCTIONS_MAX_LENGTH,
  isChangeable,
  NAME_MAX_LENGTH,
  normalizeInput,
  removeMedication,
  setMedicationActive,
  topUpDoses,
  updateMedication,
  validateMedication,
  windowDates,
  type MedicationInput,
} from './schedule';

// 2026-03-10 is a Tuesday. Noon: the 8 AM slot has passed, 8 PM has not.
const TODAY = '2026-03-10';
const NOON = atLocalTime(TODAY, '12:00');
const day = (offset: number) => addDays(TODAY, offset);

const INPUT: MedicationInput = {
  name: 'Sample allergy tablet',
  instructions: 'Take 1 tablet.',
  days: [...ALL_DAYS],
  slots: ['morning', 'evening'],
};

const BP = SEED_IDS.bloodPressureMed;

const seed = () => createSeedData(NOON);

const dosesOf = (data: AppData, medicationId: string) =>
  data.doses
    .filter((dose) => dose.medicationId === medicationId)
    .sort((a, b) => a.id.localeCompare(b.id));

const keys = (doses: Dose[]) => doses.map((dose) => `${dose.date} ${dose.slot}`).sort();

/** Doses a schedule change must leave exactly as they were. */
const protectedDoses = (data: AppData, now: Date) =>
  structuredClone(data.doses.filter((dose) => !isChangeable(dose, now)));

function expectKept(data: AppData, before: Dose[]) {
  const byId = new Map(data.doses.map((dose) => [dose.id, dose]));
  for (const dose of before) expect(byId.get(dose.id)).toEqual(dose);
}

function expectUniqueIds(data: AppData) {
  expect(new Set(data.doses.map((dose) => dose.id)).size).toBe(data.doses.length);
}

/** Seed data where tomorrow morning's blood pressure dose has already been acted on. */
function seedWithEarlyActions() {
  const data = seed();
  const find = (offset: number, slot: 'morning' | 'evening') =>
    data.doses.find((dose) => dose.id === doseId(BP, day(offset), slot))!;
  Object.assign(find(1, 'morning'), { status: 'taken', actedAt: NOON.toISOString() });
  Object.assign(find(2, 'morning'), { status: 'skipped', actedAt: NOON.toISOString() });
  Object.assign(find(3, 'morning'), { status: 'missed' });
  Object.assign(find(4, 'morning'), { checkInId: 'checkin-early' });
  Object.assign(find(5, 'morning'), { actedAt: NOON.toISOString() });
  return data;
}

describe('validateMedication', () => {
  const { medications } = seed();

  it('accepts a complete medication', () => {
    expect(validateMedication(INPUT, medications)).toEqual({});
  });

  it('requires every field', () => {
    const errors = validateMedication(
      { name: '   ', instructions: ' ', days: [], slots: [] },
      medications,
    );
    expect(Object.keys(errors).sort()).toEqual(['days', 'instructions', 'name', 'slots']);
  });

  it('limits the length of text', () => {
    const errors = validateMedication(
      {
        ...INPUT,
        name: 'a'.repeat(NAME_MAX_LENGTH + 1),
        instructions: 'b'.repeat(INSTRUCTIONS_MAX_LENGTH + 1),
      },
      medications,
    );
    expect(errors.name).toMatch(String(NAME_MAX_LENGTH));
    expect(errors.instructions).toMatch(String(INSTRUCTIONS_MAX_LENGTH));
  });

  it('rejects a name already in use, ignoring case and spacing', () => {
    const name = '  sample   VITAMIN d capsule ';
    expect(validateMedication({ ...INPUT, name }, medications).name).toMatch(/already/);
    expect(validateMedication({ ...INPUT, name }, medications, SEED_IDS.vitaminMed)).toEqual({});
  });
});

describe('normalizeInput', () => {
  it('trims text and orders days and slots without repeats', () => {
    expect(
      normalizeInput({
        name: '  Sample   tablet ',
        instructions: ' With water. ',
        days: [5, 1, 5],
        slots: ['evening', 'morning', 'evening'],
      }),
    ).toEqual({
      name: 'Sample tablet',
      instructions: 'With water.',
      days: [1, 5],
      slots: ['morning', 'evening'],
    });
  });
});

describe('isChangeable', () => {
  const dose: Dose = {
    id: 'd',
    medicationId: 'm',
    medicationName: 'M',
    date: TODAY,
    slot: 'evening',
    dueAt: atLocalTime(TODAY, '20:00').toISOString(),
    status: 'scheduled',
  };

  it('is true only for an untouched scheduled dose in the future', () => {
    expect(isChangeable(dose, NOON)).toBe(true);
    expect(isChangeable({ ...dose, dueAt: NOON.toISOString() }, NOON)).toBe(false);
    expect(isChangeable({ ...dose, status: 'taken' }, NOON)).toBe(false);
    expect(isChangeable({ ...dose, status: 'skipped' }, NOON)).toBe(false);
    expect(isChangeable({ ...dose, status: 'missed' }, NOON)).toBe(false);
    expect(isChangeable({ ...dose, actedAt: NOON.toISOString() }, NOON)).toBe(false);
    expect(isChangeable({ ...dose, checkInId: 'c' }, NOON)).toBe(false);
  });
});

describe('addMedication', () => {
  it('creates doses on the chosen days for the next 7 days', () => {
    const data = seed();
    // Tuesday (today) and Friday.
    const result = addMedication(data, 'med-new', { ...INPUT, days: [2, 5] }, NOON);

    expect(result.status).toBe('saved');
    expect(data.medications.at(-1)).toEqual({
      ...INPUT,
      days: [2, 5],
      id: 'med-new',
      active: true,
      createdAt: NOON.toISOString(),
    });
    // Today's morning slot has passed, so it is not created.
    expect(keys(dosesOf(data, 'med-new'))).toEqual([
      `${TODAY} evening`,
      `${day(3)} evening`,
      `${day(3)} morning`,
    ]);
    for (const dose of dosesOf(data, 'med-new')) {
      expect(dose).toMatchObject({ status: 'scheduled', medicationName: INPUT.name });
      expect([2, 5]).toContain(weekdayOf(dose.date));
    }
  });

  it('includes both slots of today when added early in the morning', () => {
    const data = seed();
    addMedication(data, 'med-new', INPUT, atLocalTime(TODAY, '06:00'));
    expect(dosesOf(data, 'med-new')).toHaveLength(14);
  });

  it('adds nothing when the input is not valid', () => {
    const data = seed();
    const before = structuredClone(data);
    const result = addMedication(data, 'med-new', { ...INPUT, name: '' }, NOON);
    expect(result).toMatchObject({ status: 'invalid' });
    expect(data).toEqual(before);
  });

  it('leaves the doses of other medications alone', () => {
    const data = seed();
    const before = structuredClone(data.doses);
    addMedication(data, 'med-new', INPUT, NOON);
    expect(data.doses.slice(0, before.length)).toEqual(before);
  });
});

describe('updateMedication', () => {
  const edit: MedicationInput = {
    name: 'Renamed sample tablet',
    instructions: 'New instructions.',
    days: [...ALL_DAYS],
    slots: ['morning', 'evening'],
  };

  it('renames only doses that are still to come and untouched', () => {
    const data = seedWithEarlyActions();
    const before = protectedDoses(data, NOON);
    updateMedication(data, BP, edit, NOON);

    expectKept(data, before);
    for (const dose of dosesOf(data, BP)) {
      expect(dose.medicationName).toBe(
        isChangeable(dose, NOON) ? edit.name : 'Sample blood pressure tablet',
      );
    }
    expect(data.medications.find((m) => m.id === BP)).toMatchObject(edit);
  });

  it('removes upcoming doses of a dropped slot but keeps history', () => {
    const data = seedWithEarlyActions();
    const before = protectedDoses(data, NOON);
    updateMedication(data, BP, { ...edit, slots: ['evening'] }, NOON);

    expectKept(data, before);
    const upcomingMornings = dosesOf(data, BP).filter(
      (dose) => dose.slot === 'morning' && isChangeable(dose, NOON),
    );
    expect(upcomingMornings).toEqual([]);
    // Day 6 was an ordinary upcoming morning dose.
    expect(data.doses.some((dose) => dose.id === doseId(BP, day(6), 'morning'))).toBe(false);
    expectUniqueIds(data);
  });

  it('keeps only upcoming doses on the chosen weekdays', () => {
    const data = seed();
    const before = protectedDoses(data, NOON);
    updateMedication(data, BP, { ...edit, days: [5] }, NOON);

    expectKept(data, before);
    const upcoming = dosesOf(data, BP).filter((dose) => isChangeable(dose, NOON));
    expect(keys(upcoming)).toEqual([`${day(3)} evening`, `${day(3)} morning`]);
  });

  it('adds newly chosen future slots without creating past ones today', () => {
    const data = seed();
    const vitamin = SEED_IDS.vitaminMed;
    // Drop today's already passed morning dose to prove it is not recreated.
    data.doses = data.doses.filter((dose) => dose.id !== doseId(vitamin, TODAY, 'morning'));
    updateMedication(
      data,
      vitamin,
      { ...edit, name: 'Sample vitamin D capsule', slots: ['morning', 'evening'] },
      atLocalTime(TODAY, '21:00'),
    );

    const upcoming = dosesOf(data, vitamin).filter((dose) => dose.date >= TODAY);
    expect(keys(upcoming).filter((key) => key.startsWith(TODAY))).toEqual([]);
    for (let offset = 1; offset < 7; offset += 1) {
      expect(keys(upcoming)).toContain(`${day(offset)} evening`);
    }
    expectUniqueIds(data);
  });

  it('keeps the due time of an upcoming dose that stays on the schedule', () => {
    const data = seed();
    const id = doseId(BP, day(1), 'evening');
    const moved = atLocalTime(day(1), '19:15').toISOString();
    data.doses.find((dose) => dose.id === id)!.dueAt = moved;
    updateMedication(data, BP, edit, NOON);
    expect(data.doses.find((dose) => dose.id === id)?.dueAt).toBe(moved);
  });

  it('also reschedules upcoming doses beyond the window', () => {
    const data = seed();
    const far = { ...dosesOf(data, BP).at(-1)!, id: doseId(BP, day(20), 'morning') };
    data.doses.push({ ...far, date: day(20), dueAt: atLocalTime(day(20), '08:00').toISOString() });
    updateMedication(data, BP, { ...edit, slots: ['evening'] }, NOON);
    expect(data.doses.some((dose) => dose.id === far.id)).toBe(false);
  });

  it('does not create doses for a stopped medication', () => {
    const data = seed();
    setMedicationActive(data, BP, false, NOON);
    const before = structuredClone(data.doses);
    updateMedication(data, BP, { ...edit, name: 'Sample blood pressure tablet' }, NOON);
    expect(data.doses).toEqual(before);
    expect(data.medications.find((m) => m.id === BP)?.active).toBe(false);
  });

  it('reports a medication that no longer exists', () => {
    const data = seed();
    const before = structuredClone(data);
    expect(updateMedication(data, 'med-gone', edit, NOON)).toEqual({ status: 'not-found' });
    expect(data).toEqual(before);
  });

  it('changes nothing when the input is not valid', () => {
    const data = seed();
    const before = structuredClone(data);
    expect(updateMedication(data, BP, { ...edit, days: [] }, NOON).status).toBe('invalid');
    expect(data).toEqual(before);
  });
});

describe('setMedicationActive', () => {
  it('stops upcoming doses and restores them when restarted', () => {
    const data = seedWithEarlyActions();
    const before = protectedDoses(data, NOON);
    const all = keys(dosesOf(data, BP));

    expect(setMedicationActive(data, BP, false, NOON)).toBe(true);
    expectKept(data, before);
    expect(dosesOf(data, BP).filter((dose) => isChangeable(dose, NOON))).toEqual([]);

    setMedicationActive(data, BP, true, NOON);
    expectKept(data, before);
    expect(keys(dosesOf(data, BP))).toEqual(all);
    expectUniqueIds(data);
  });

  it('reports a medication that no longer exists', () => {
    expect(setMedicationActive(seed(), 'med-gone', false, NOON)).toBe(false);
  });
});

describe('removeMedication', () => {
  it('deletes the medication and its upcoming doses but keeps all history', () => {
    const data = seedWithEarlyActions();
    const before = protectedDoses(data, NOON);

    expect(removeMedication(data, BP, NOON)).toBe(true);

    expect(data.medications.map((m) => m.id)).toEqual([SEED_IDS.vitaminMed]);
    expectKept(data, before);
    expect(dosesOf(data, BP).filter((dose) => isChangeable(dose, NOON))).toEqual([]);
    // Past days and today's already due morning dose are still there.
    expect(keys(dosesOf(data, BP))).toContain(`${day(-6)} morning`);
    expect(keys(dosesOf(data, BP))).toContain(`${TODAY} morning`);
  });

  it('does nothing the second time', () => {
    const data = seed();
    removeMedication(data, BP, NOON);
    const before = structuredClone(data);
    expect(removeMedication(data, BP, NOON)).toBe(false);
    expect(data).toEqual(before);
  });
});

describe('topUpDoses', () => {
  it('changes nothing while the window is full', () => {
    const data = seed();
    const before = structuredClone(data);
    topUpDoses(data, NOON);
    expect(data).toEqual(before);
  });

  it('adds only the new last day after midnight, once', () => {
    const data = seed();
    const before = structuredClone(data.doses);
    const nextDay = atLocalTime(day(1), '00:01');
    topUpDoses(data, nextDay);

    expect(data.doses.slice(0, before.length)).toEqual(before);
    const added = data.doses.slice(before.length);
    expect(added.map((dose) => dose.date)).toEqual([day(7), day(7), day(7)]);

    const once = structuredClone(data);
    topUpDoses(data, nextDay);
    expect(data).toEqual(once);
  });

  it('does not backfill days or slots that passed while nothing was running', () => {
    const data = seed();
    const before = data.doses.length;
    const later = atLocalTime(day(30), '12:00');
    topUpDoses(data, later);

    const added = data.doses.slice(before);
    expect(added.every((dose) => Date.parse(dose.dueAt) > later.getTime())).toBe(true);
    expect(added.map((dose) => dose.date).sort()[0]).toBe(day(30));
    expect(added.filter((dose) => dose.date === day(30))).toHaveLength(1);
    expect(added.at(-1)!.date <= day(36)).toBe(true);
    expectUniqueIds(data);
  });

  it('skips stopped medications and weekdays that are not chosen', () => {
    const data = seed();
    data.doses = [];
    data.medications[0]!.active = false;
    data.medications[1]!.days = [5];
    topUpDoses(data, NOON);
    expect(keys(data.doses)).toEqual([`${day(3)} morning`]);
  });
});

describe('buildWeek', () => {
  it('groups the doses of the next 7 days by date and slot', () => {
    const data = seed();
    const week = buildWeek(data.doses, NOON);

    expect(week.map((entry) => entry.date)).toEqual(windowDates(NOON));
    expect(week[0]!.date).toBe(toLocalDateString(NOON));
    expect(week[6]!.date).toBe(day(6));
    expect(week[1]!.doses.morning.map((dose) => dose.medicationName)).toEqual([
      'Sample blood pressure tablet',
      'Sample vitamin D capsule',
    ]);
    expect(week[1]!.doses.evening).toHaveLength(1);
  });
});
