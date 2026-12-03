import { describe, expect, it } from 'vitest';
import { METRICS } from './metrics';
import { compare, MIN_READINGS, type Rule } from './rules';
import { relativeDay, SAMPLE, type Day } from './sample';

const template = SAMPLE.daily[0]!;

/** 35 days of steps: `recent` in the last week, `earlier` before it. */
const days = (earlier: number, recent: number): Day[] =>
  Array.from({ length: 35 }, (_, index) => ({
    ...template,
    daysAgo: 35 - index,
    activity: { ...template.activity, steps: 35 - index <= 7 ? recent : earlier },
  }));

const steps: Rule = {
  metric: METRICS.steps,
  name: 'Daily steps',
  threshold: { percent: 20 },
  text: '20%',
};

describe('notable change rules', () => {
  it.each([
    [1000, 800, true, 'lower'],
    [1000, 801, false, 'lower'],
    [1000, 1200, true, 'higher'],
    [1000, 1000, false, 'lower'],
  ] as const)('compares %i with %i', (earlier, recent, met, direction) => {
    expect(compare(days(earlier, recent), steps).result).toMatchObject({ met, direction });
  });

  it('accepts a threshold in the unit of the metric', () => {
    const rule: Rule = { ...steps, threshold: { by: 500 } };
    expect(compare(days(1000, 1500), rule).result?.met).toBe(true);
    expect(compare(days(1000, 1499), rule).result?.met).toBe(false);
  });

  it('compares nothing when there are too few readings', () => {
    const few = days(1000, 500).filter((day) => day.daysAgo > 7 || day.daysAgo < MIN_READINGS);
    expect(compare(few, steps).result).toBeNull();
  });
});

describe('relative dates', () => {
  const now = new Date(2026, 2, 2, 9, 0);

  it('names days relative to today, across a month end', () => {
    expect(relativeDay(0, now)).toBe('Today');
    expect(relativeDay(1, now)).toBe('Yesterday');
    expect(relativeDay(3, now)).toBe('3 days ago (Fri, Feb 27)');
  });
});
