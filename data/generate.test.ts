// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { DAYS, generateHealthSample, OUTPUT_PATH, SEED, serialize } from './generate.ts';

describe('synthetic health data generator', () => {
  it('gives the same output every time, whatever the clock or Math.random say', () => {
    const first = serialize(generateHealthSample());
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2031, 5, 1));
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    expect(serialize(generateHealthSample())).toBe(first);
    vi.useRealTimers();
  });

  it('depends on the seed', () => {
    expect(serialize(generateHealthSample(SEED + 1))).not.toBe(serialize(generateHealthSample()));
  });

  it('matches the committed JSON', () => {
    const committed = readFileSync(OUTPUT_PATH, 'utf8').replaceAll('\r\n', '\n');
    expect(committed).toBe(serialize(generateHealthSample()));
  });

  it('covers at least 30 days, oldest first and ending yesterday', () => {
    const { daily } = generateHealthSample();
    expect(DAYS).toBeGreaterThanOrEqual(30);
    expect(daily.map((day) => day.daysAgo)).toEqual(
      Array.from({ length: DAYS }, (_, index) => DAYS - index),
    );
  });

  it('keeps readings consistent with each other', () => {
    const { daily, hourlyHeartRate } = generateHealthSample();
    for (const day of daily) {
      expect(day.heart.min).toBeLessThan(day.heart.avg);
      expect(day.heart.avg).toBeLessThan(day.heart.max);
      for (const value of Object.values(day.sleep ?? {})) expect(value).toBeGreaterThan(0);
      if (day.bloodPressure) {
        expect(day.bloodPressure.diastolic).toBeLessThan(day.bloodPressure.systolic);
      }
    }
    const yesterday = daily.at(-1)!.heart;
    for (const { bpm } of hourlyHeartRate) {
      expect(bpm).toBeGreaterThanOrEqual(yesterday.min);
      expect(bpm).toBeLessThanOrEqual(yesterday.max);
    }
  });

  it('says that it is invented', () => {
    expect(generateHealthSample().notice).toMatch(/invented/i);
  });
});
