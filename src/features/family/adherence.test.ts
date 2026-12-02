import { describe, expect, it } from 'vitest';
import { addDays, atLocalTime, toLocalDateString, type Dose, type DoseStatus } from '../../data';
import { doseState, sevenDayAdherence, takenPercent, tallyDoses, windowStart } from './adherence';

const NOW = new Date(2026, 2, 10, 12, 0);
const TODAY = toLocalDateString(NOW);

let nextId = 0;

/** A dose `daysAgo` days before today, due at `time`. */
function dose(status: DoseStatus, daysAgo = 0, time = '08:00'): Dose {
  const date = addDays(TODAY, -daysAgo);
  nextId += 1;
  return {
    id: `dose-${nextId}`,
    medicationId: 'med',
    medicationName: 'Sample tablet',
    date,
    slot: 'morning',
    dueAt: atLocalTime(date, time).toISOString(),
    status,
  };
}

const repeat = (count: number, status: DoseStatus) =>
  Array.from({ length: count }, () => dose(status));

describe('doseState', () => {
  it.each<[DoseStatus]>([['taken'], ['skipped'], ['missed']])('keeps a recorded %s', (status) => {
    expect(doseState(dose(status), NOW, 60)).toBe(status);
  });

  it.each([
    ['12:01', 'upcoming'],
    ['12:00', 'due'],
    ['11:00', 'due'],
    ['10:59', 'overdue'],
  ])('calls an untouched dose due at %s %s at noon', (time, state) => {
    expect(doseState(dose('scheduled', 0, time), NOW, 60)).toBe(state);
  });
});

describe('tallyDoses', () => {
  it('separates untouched doses by whether their time has arrived', () => {
    const doses = [
      dose('taken'),
      dose('skipped'),
      dose('missed'),
      dose('scheduled', 0, '09:00'),
      dose('scheduled', 0, '20:00'),
    ];
    expect(tallyDoses(doses, NOW)).toEqual({
      taken: 1,
      skipped: 1,
      missed: 1,
      unrecorded: 1,
      notYetDue: 1,
    });
  });
});

describe('takenPercent', () => {
  const percentOf = (doses: Dose[]) => takenPercent(tallyDoses(doses, NOW));

  it('is taken out of taken, skipped and missed', () => {
    expect(percentOf([dose('taken'), dose('taken'), dose('skipped'), dose('missed')])).toBe(50);
  });

  it('is null, not zero, when nothing has been recorded', () => {
    expect(percentOf([])).toBeNull();
    expect(percentOf([dose('scheduled', 0, '09:00'), dose('scheduled', 0, '20:00')])).toBeNull();
  });

  it('leaves untouched doses out of the denominator', () => {
    expect(
      percentOf([dose('taken'), dose('scheduled', 0, '09:00'), dose('scheduled', 0, '20:00')]),
    ).toBe(100);
  });

  it('is zero when everything recorded was skipped or missed', () => {
    expect(percentOf([dose('skipped'), dose('missed')])).toBe(0);
  });

  it('never rounds to 100 or 0 unless that is exact', () => {
    expect(percentOf([...repeat(299, 'taken'), dose('missed')])).toBe(99);
    expect(percentOf([dose('taken'), ...repeat(299, 'missed')])).toBe(1);
    expect(percentOf([dose('taken'), dose('taken'), dose('missed')])).toBe(67);
  });
});

describe('sevenDayAdherence', () => {
  it('covers today and the six days before, today first', () => {
    const { days } = sevenDayAdherence([], NOW);
    expect(days.map((day) => day.date)).toEqual([
      '2026-03-10',
      '2026-03-09',
      '2026-03-08',
      '2026-03-07',
      '2026-03-06',
      '2026-03-05',
      '2026-03-04',
    ]);
    expect(windowStart(NOW)).toBe('2026-03-04');
  });

  it('ignores doses outside the window', () => {
    const { totals, percent } = sevenDayAdherence(
      [dose('taken', 6), dose('missed', 7), dose('taken', -1)],
      NOW,
    );
    expect(totals).toEqual({ taken: 1, skipped: 0, missed: 0, unrecorded: 0, notYetDue: 0 });
    expect(percent).toBe(100);
  });

  it('tallies each day on its own', () => {
    const { days, totals, percent } = sevenDayAdherence(
      [dose('taken'), dose('scheduled', 0, '20:00'), dose('missed', 2), dose('skipped', 2)],
      NOW,
    );
    expect(days[0]).toMatchObject({ taken: 1, notYetDue: 1, missed: 0 });
    expect(days[1]).toMatchObject({ taken: 0, skipped: 0, missed: 0 });
    expect(days[2]).toMatchObject({ skipped: 1, missed: 1 });
    expect(totals).toMatchObject({ taken: 1, skipped: 1, missed: 1, notYetDue: 1 });
    expect(percent).toBe(33);
  });

  it('has no percentage when there are no doses', () => {
    expect(sevenDayAdherence([], NOW).percent).toBeNull();
  });
});
