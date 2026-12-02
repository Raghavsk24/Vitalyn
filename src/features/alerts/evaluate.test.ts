import { describe, expect, it } from 'vitest';
import { alertId, createSeedData, type AppData, type CheckIn, type Dose } from '../../data';
import { applyAlertRules, findAlertChanges, hasLapsed } from './evaluate';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const minutes = (count: number) => new Date(NOW.getTime() + count * 60_000).toISOString();

const dose = (overrides: Partial<Dose> = {}): Dose => ({
  id: 'dose-1',
  medicationId: 'med-1',
  medicationName: 'Sample tablet',
  date: '2026-03-10',
  slot: 'morning',
  dueAt: minutes(-90),
  status: 'scheduled',
  ...overrides,
});

const checkIn = (overrides: Partial<CheckIn> = {}): CheckIn => ({
  id: 'checkin-1',
  createdAt: minutes(-5),
  doseIds: ['dose-1'],
  skipped: false,
  answers: { feeling: 2, ate: true, fallDizzyOrChestPain: true, struggles: '' },
  redFlag: true,
  ...overrides,
});

function data(parts: Partial<Pick<AppData, 'doses' | 'checkIns' | 'alerts'>> = {}): AppData {
  return { ...createSeedData(NOW), doses: [], checkIns: [], alerts: [], ...parts };
}

describe('hasLapsed', () => {
  it.each([
    ['inside the grace period', -59, false],
    ['exactly at the end of the grace period', -60, false],
    ['after the grace period', -61, true],
    ['before it is due', 30, false],
  ])('a dose %s', (_label, dueIn, expected) => {
    expect(hasLapsed(dose({ dueAt: minutes(dueIn) }), 60, NOW)).toBe(expected);
  });

  it.each(['taken', 'skipped', 'missed'] as const)('ignores a %s dose', (status) => {
    expect(hasLapsed(dose({ status }), 60, NOW)).toBe(false);
  });
});

describe('applyAlertRules', () => {
  it('marks a lapsed dose missed and raises one alert for it', () => {
    const draft = data({ doses: [dose()] });
    applyAlertRules(draft, NOW);
    expect(draft.doses[0]?.status).toBe('missed');
    expect(draft.alerts).toEqual([
      {
        id: alertId('missed_dose', 'dose-1'),
        type: 'missed_dose',
        sourceId: 'dose-1',
        createdAt: NOW.toISOString(),
        message: 'Sample tablet (morning) was not marked taken.',
      },
    ]);
  });

  it('follows the grace period in settings', () => {
    const draft = data({ doses: [dose({ dueAt: minutes(-3) })] });
    applyAlertRules(draft, NOW);
    expect(draft.alerts).toHaveLength(0);

    draft.settings.graceMinutes = 2;
    applyAlertRules(draft, NOW);
    expect(draft.doses[0]?.status).toBe('missed');
    expect(draft.alerts).toHaveLength(1);
  });

  it('leaves doses that were acted on or are not due alone', () => {
    const doses = [
      dose({ id: 'taken', status: 'taken', actedAt: minutes(-80) }),
      dose({ id: 'skipped', status: 'skipped', actedAt: minutes(-80) }),
      dose({ id: 'later', dueAt: minutes(120) }),
    ];
    const draft = data({ doses: structuredClone(doses) });
    applyAlertRules(draft, NOW);
    expect(draft.doses).toEqual(doses);
    expect(draft.alerts).toEqual([]);
  });

  it('raises an alert for a dose that is already missed without one', () => {
    const draft = data({ doses: [dose({ status: 'missed' })] });
    applyAlertRules(draft, NOW);
    expect(draft.alerts.map((alert) => alert.sourceId)).toEqual(['dose-1']);
  });

  it('raises one alert for a red-flag check-in and none for an ordinary one', () => {
    const draft = data({
      checkIns: [
        checkIn(),
        checkIn({ id: 'checkin-2', redFlag: false }),
        checkIn({ id: 'checkin-3', answers: undefined }),
      ],
    });
    applyAlertRules(draft, NOW);
    expect(draft.alerts.map((alert) => [alert.id, alert.message])).toEqual([
      [alertId('red_flag', 'checkin-1'), 'A check-in reported a fall, dizziness or chest pain.'],
      [alertId('red_flag', 'checkin-3'), 'A check-in had a worrying answer.'],
    ]);
  });

  it('creates nothing new when run again, even much later', () => {
    const draft = data({ doses: [dose()], checkIns: [checkIn()] });
    applyAlertRules(draft, NOW);
    const after = structuredClone(draft);
    applyAlertRules(draft, new Date(minutes(24 * 60)));
    expect(draft).toEqual(after);
  });

  it('does not replace an alert that was already acknowledged', () => {
    const draft = data({ doses: [dose()] });
    applyAlertRules(draft, NOW);
    draft.alerts[0]!.acknowledgedAt = NOW.toISOString();
    applyAlertRules(draft, new Date(minutes(10)));
    expect(draft.alerts).toHaveLength(1);
    expect(draft.alerts[0]?.acknowledgedAt).toBe(NOW.toISOString());
  });

  it('finds nothing to do in freshly seeded demo data', () => {
    expect(findAlertChanges(createSeedData(NOW), NOW)).toEqual({
      missedDoseIds: [],
      newAlerts: [],
    });
  });
});

describe('findAlertChanges', () => {
  it('does not change its input', () => {
    const input = data({ doses: [dose()], checkIns: [checkIn()] });
    const copy = structuredClone(input);
    const changes = findAlertChanges(input, NOW);
    expect(changes.missedDoseIds).toEqual(['dose-1']);
    expect(changes.newAlerts).toHaveLength(2);
    expect(input).toEqual(copy);
  });
});
