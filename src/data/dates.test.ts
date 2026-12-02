import { describe, expect, it } from 'vitest';
import {
  addDays,
  atLocalTime,
  dueAtFor,
  formatDate,
  formatTime,
  parseLocalDate,
  toLocalDateString,
  weekdayOf,
} from './dates';

describe('date helpers', () => {
  it('formats the local calendar date, even late at night', () => {
    expect(toLocalDateString(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toLocalDateString(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05');
  });

  it('parses a date as local midnight', () => {
    const date = parseLocalDate('2026-03-10');
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2026, 2, 10, 0,
    ]);
  });

  it('rejects malformed dates and times', () => {
    expect(() => parseLocalDate('10/03/2026')).toThrow('YYYY-MM-DD');
    expect(() => atLocalTime('2026-03-10', '8am')).toThrow('HH:MM');
  });

  it('adds days across month and year ends and daylight saving changes', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09');
    expect(addDays('2026-10-31', 2)).toBe('2026-11-02');
  });

  it('numbers weekdays from Sunday', () => {
    expect(weekdayOf('2026-03-08')).toBe(0);
    expect(weekdayOf('2026-03-14')).toBe(6);
  });

  it('builds dueAt from a date and the slot time in local time', () => {
    const slotTimes = { morning: '08:00', evening: '20:15' };
    const due = new Date(dueAtFor('2026-03-10', 'evening', slotTimes));
    expect(toLocalDateString(due)).toBe('2026-03-10');
    expect([due.getHours(), due.getMinutes()]).toEqual([20, 15]);
  });

  it('formats times and dates for display', () => {
    expect(formatTime(atLocalTime('2026-03-10', '20:05').toISOString())).toMatch(/^8:05\sPM$/);
    expect(formatDate('2026-03-10')).toBe('Tue, Mar 10');
  });
});
