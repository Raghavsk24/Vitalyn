import { describe, expect, it } from 'vitest';
import { atLocalTime, toLocalDateString, type Dose, type Slot } from '../../data';
import { doseState, todaySchedule } from './schedule';

const GRACE = 60;
const TODAY = '2026-03-10';
const at = (time: string, date = TODAY) => atLocalTime(date, time);

function dose(name: string, time: string, extra: Partial<Dose> = {}, date = TODAY): Dose {
  const slot: Slot = time < '14:00' ? 'morning' : 'evening';
  return {
    id: `${name}:${date}:${slot}`,
    medicationId: name,
    medicationName: name,
    date,
    slot,
    dueAt: at(time, date).toISOString(),
    status: 'scheduled',
    ...extra,
  };
}

const ids = (doses: readonly Dose[]) => doses.map((item) => item.medicationName);

describe('doseState', () => {
  it.each([
    ['06:59', 'upcoming'],
    ['07:00', 'due'],
    ['08:00', 'due'],
    ['09:00', 'due'],
    ['09:01', 'late'],
  ])('is right at %s for an 08:00 dose', (time, expected) => {
    expect(doseState(dose('a', '08:00'), at(time), GRACE)).toBe(expected);
  });

  it.each(['taken', 'skipped', 'missed'] as const)('keeps a %s dose as it is', (status) => {
    expect(doseState(dose('a', '08:00', { status }), at('08:00'), GRACE)).toBe(status);
  });
});

describe('todaySchedule', () => {
  it('groups the due doses of one compartment and orders the rest', () => {
    const schedule = todaySchedule(
      [
        dose('done', '08:00', { status: 'taken' }),
        dose('night', '23:00'),
        dose('b', '20:00'),
        dose('a', '20:00'),
        dose('gone', '08:00', { status: 'missed' }),
        dose('tomorrow', '08:00', {}, '2026-03-11'),
      ],
      at('19:30'),
      GRACE,
    );
    expect(schedule.next?.slot).toBe('evening');
    expect(ids(schedule.next!.doses)).toEqual(['a', 'b']);
    expect(schedule.others.map((item) => [item.dose.medicationName, item.state])).toEqual([
      ['night', 'upcoming'],
      ['gone', 'missed'],
      ['done', 'taken'],
    ]);
    expect(ids(schedule.missed)).toEqual(['gone']);
    expect(schedule.upcoming?.medicationName).toBe('night');
  });

  it('offers nothing once the grace period is over', () => {
    const schedule = todaySchedule([dose('a', '08:00')], at('12:00'), GRACE);
    expect(schedule.next).toBeUndefined();
    expect(ids(schedule.missed)).toEqual(['a']);
  });

  it('still offers a late-night dose just after midnight', () => {
    const now = at('00:15', '2026-03-11');
    const schedule = todaySchedule([dose('a', '23:30')], now, GRACE);
    expect(schedule.date).toBe(toLocalDateString(now));
    expect(schedule.next?.date).toBe(TODAY);
    expect(ids(schedule.next!.doses)).toEqual(['a']);
  });

  it('looks ahead to a later day when today has nothing', () => {
    const schedule = todaySchedule([dose('a', '08:00', {}, '2026-03-12')], at('08:00'), GRACE);
    expect(schedule.hasDosesToday).toBe(false);
    expect(schedule.upcoming?.date).toBe('2026-03-12');
  });
});
