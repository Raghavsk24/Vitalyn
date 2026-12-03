import { describe, expect, it } from 'vitest';
import type { CheckIn } from '../../data';
import { isNoteOnly, previewCheckIns, recentCheckIns } from './checkInList';

const NOW = new Date(2026, 2, 10, 12, 0);

function checkIn(day: number, hour = 8, redFlag = false): CheckIn {
  const createdAt = new Date(2026, 2, day, hour).toISOString();
  return { id: `${day}-${hour}`, createdAt, doseIds: [], skipped: true, redFlag };
}

describe('recentCheckIns', () => {
  it('keeps the seven-day window, newest first, without reordering the input', () => {
    const input = [checkIn(4, 0), checkIn(10), checkIn(3, 23), checkIn(9, 20)];
    expect(recentCheckIns(input, NOW).map((entry) => entry.id)).toEqual(['10-8', '9-20', '4-0']);
    expect(input[0]!.id).toBe('4-0');
  });
});

describe('previewCheckIns', () => {
  it('keeps the five newest and every red flag', () => {
    const list = [10, 9, 8, 7, 6, 5].map((day) => checkIn(day));
    list.push(checkIn(4, 8, true));
    expect(previewCheckIns(list).map((entry) => entry.id)).toEqual([
      '10-8',
      '9-8',
      '8-8',
      '7-8',
      '6-8',
      '4-8',
    ]);
  });
});

describe('isNoteOnly', () => {
  it('is a note without answers, not a plain skip or an answered check-in', () => {
    expect(isNoteOnly({ ...checkIn(10), note: 'Fine.' })).toBe(true);
    expect(isNoteOnly(checkIn(10))).toBe(false);
    expect(isNoteOnly({ ...checkIn(10), skipped: false, note: 'Fine.' })).toBe(false);
  });
});
