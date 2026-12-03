/**
 * Notable changes: plain arithmetic on the sample data, with every rule stated
 * on screen. The thresholds are arbitrary choices, not medical limits, and
 * nothing here assesses anyone's health.
 */
import { average, earlierDays, METRICS, recentDays, RECENT_DAYS, type Metric } from './metrics';
import type { Day } from './sample';

/** Readings needed in each period before they are compared. */
export const MIN_READINGS = 3;

export interface Rule {
  metric: Metric;
  name: string;
  /** Smallest difference that counts: in the metric's unit, or a share of the earlier average. */
  threshold: { by: number } | { percent: number };
  /** How the threshold reads in words. */
  text: string;
}

export const RULES: Rule[] = [
  { metric: METRICS.asleep, name: 'Time asleep', threshold: { by: 45 }, text: '45 minutes' },
  { metric: METRICS.steps, name: 'Daily step count', threshold: { percent: 20 }, text: '20%' },
  { metric: METRICS.resting, name: 'Resting heart rate', threshold: { by: 5 }, text: '5 BPM' },
  { metric: METRICS.hrv, name: 'Heart rate variability', threshold: { percent: 20 }, text: '20%' },
  { metric: METRICS.speed, name: 'Walking speed', threshold: { percent: 10 }, text: '10%' },
  {
    metric: METRICS.respiratory,
    name: 'Overnight respiratory rate',
    threshold: { by: 2 },
    text: '2 breaths per minute',
  },
  {
    metric: METRICS.oxygenAvg,
    name: 'Average blood oxygen',
    threshold: { by: 2 },
    text: '2 percentage points',
  },
  {
    metric: METRICS.systolic,
    name: 'Cuff systolic reading',
    threshold: { by: 10 },
    text: '10 mmHg',
  },
  { metric: METRICS.daylight, name: 'Time in daylight', threshold: { percent: 30 }, text: '30%' },
];

export interface Comparison {
  rule: Rule;
  /** `null` when there are too few readings to compare. */
  result: { recent: number; earlier: number; direction: 'higher' | 'lower'; met: boolean } | null;
}

export function compare(days: readonly Day[], rule: Rule): Comparison {
  const recentList = recentDays(days);
  const earlierList = earlierDays(days);
  const readings = (list: Day[]) => list.filter((day) => rule.metric.value(day) !== null).length;
  if (readings(recentList) < MIN_READINGS || readings(earlierList) < MIN_READINGS) {
    return { rule, result: null };
  }
  const recent = average(recentList, rule.metric)!;
  const earlier = average(earlierList, rule.metric)!;
  const difference = Math.abs(recent - earlier);
  const limit =
    'by' in rule.threshold ? rule.threshold.by : (Math.abs(earlier) * rule.threshold.percent) / 100;
  return {
    rule,
    result: {
      recent,
      earlier,
      direction: recent > earlier ? 'higher' : 'lower',
      // A tiny allowance, so a difference of exactly the threshold counts.
      met: difference > 0 && difference >= limit - 1e-9,
    },
  };
}

export const compareAll = (days: readonly Day[]) => RULES.map((rule) => compare(days, rule));

/** One sentence about a comparison; empty when there was nothing to compare. */
export function describeChange({ rule, result }: Comparison, earlierCount: number): string {
  if (!result) return '';
  const { format } = rule.metric;
  return `${rule.name} was ${result.direction}: ${format(result.recent)} on average in the last ${RECENT_DAYS} days, against ${format(result.earlier)} in the ${earlierCount} days before.`;
}
