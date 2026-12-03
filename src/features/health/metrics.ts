/** Every daily measure the dashboard draws, with how to read and write it. */
import type { Day } from './sample';

export interface Metric {
  key: string;
  label: string;
  /** `null` on days with no reading. */
  value: (day: Day) => number | null;
  format: (value: number) => string;
}

const unit =
  (suffix: string, digits = 0) =>
  (value: number) =>
    `${value.toLocaleString('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })}${suffix}`;

/** e.g. `6 h 5 min` or `45 min`. */
export function duration(minutes: number): string {
  const total = Math.round(minutes);
  const hours = Math.floor(total / 60);
  return hours ? `${hours} h ${total % 60} min` : `${total} min`;
}

const metric = (
  key: string,
  label: string,
  value: Metric['value'],
  format: Metric['format'],
): Metric => ({ key, label, value, format });

const bpm = unit(' BPM');

export const asleepMinutes = (day: Day) =>
  day.sleep ? day.sleep.remMin + day.sleep.coreMin + day.sleep.deepMin : null;

export const METRICS = {
  heartMin: metric('heartMin', 'Lowest', (d) => d.heart.min, bpm),
  heartAvg: metric('heartAvg', 'Average heart rate', (d) => d.heart.avg, bpm),
  heartMax: metric('heartMax', 'Highest', (d) => d.heart.max, bpm),
  resting: metric('resting', 'Resting heart rate', (d) => d.heart.resting, bpm),
  walkingHr: metric('walkingHr', 'Walking average', (d) => d.heart.walkingAvg, bpm),
  hrv: metric('hrv', 'Heart rate variability', (d) => d.heart.hrvMs, unit(' ms')),
  systolic: metric('systolic', 'Systolic', (d) => d.bloodPressure?.systolic ?? null, unit(' mmHg')),
  diastolic: metric(
    'diastolic',
    'Diastolic',
    (d) => d.bloodPressure?.diastolic ?? null,
    unit(' mmHg'),
  ),
  oxygenAvg: metric('oxygenAvg', 'Average', (d) => d.bloodOxygen?.avg ?? null, unit('%', 1)),
  oxygenMin: metric('oxygenMin', 'Lowest', (d) => d.bloodOxygen?.min ?? null, unit('%', 1)),
  respiratory: metric(
    'respiratory',
    'Respiratory rate',
    (d) => d.respiratoryRate,
    unit(' breaths/min', 1),
  ),
  wrist: metric(
    'wrist',
    'Difference from usual',
    (d) => d.wristTempF,
    (value) => `${value > 0 ? '+' : ''}${unit(' °F', 1)(value)}`,
  ),
  asleep: metric('asleep', 'Time asleep', asleepMinutes, duration),
  deep: metric('deep', 'Deep', (d) => d.sleep?.deepMin ?? null, duration),
  core: metric('core', 'Core', (d) => d.sleep?.coreMin ?? null, duration),
  rem: metric('rem', 'REM', (d) => d.sleep?.remMin ?? null, duration),
  awake: metric('awake', 'Awake', (d) => d.sleep?.awakeMin ?? null, duration),
  steadiness: metric(
    'steadiness',
    'Walking steadiness',
    (d) => d.mobility.steadinessPct,
    unit('%'),
  ),
  speed: metric('speed', 'Walking speed', (d) => d.mobility.walkingSpeedMph, unit(' mph', 2)),
  stepLength: metric('stepLength', 'Step length', (d) => d.mobility.stepLengthIn, unit(' in', 1)),
  doubleSupport: metric(
    'doubleSupport',
    'Double support time',
    (d) => d.mobility.doubleSupportPct,
    unit('%', 1),
  ),
  asymmetry: metric(
    'asymmetry',
    'Walking asymmetry',
    (d) => d.mobility.asymmetryPct,
    unit('%', 1),
  ),
  steps: metric('steps', 'Steps', (d) => d.activity.steps, unit(' steps')),
  distance: metric('distance', 'Distance', (d) => d.activity.distanceMi, unit(' mi', 2)),
  energy: metric('energy', 'Active energy', (d) => d.activity.activeKcal, unit(' kcal')),
  exercise: metric('exercise', 'Exercise', (d) => d.activity.exerciseMin, unit(' min')),
  stand: metric('stand', 'Stand hours', (d) => d.activity.standHours, unit(' h')),
  flights: metric('flights', 'Flights climbed', (d) => d.activity.flights, unit(' flights')),
  noise: metric('noise', 'Average noise level', (d) => d.environment.noiseDb, unit(' dB')),
  daylight: metric('daylight', 'Time in daylight', (d) => d.environment.daylightMin, unit(' min')),
  mindful: metric('mindful', 'Mindful minutes', (d) => d.environment.mindfulMin, unit(' min')),
} satisfies Record<string, Metric>;

/** The mean of the readings, or `null` when there are none. */
export function average(days: readonly Day[], { value }: Metric): number | null {
  const found = days.map(value).filter((item): item is number => item !== null);
  return found.length ? found.reduce((sum, item) => sum + item, 0) / found.length : null;
}

/** The last week, and everything before it. */
export const RECENT_DAYS = 7;
export const recentDays = (days: readonly Day[]) => days.filter((d) => d.daysAgo <= RECENT_DAYS);
export const earlierDays = (days: readonly Day[]) => days.filter((d) => d.daysAgo > RECENT_DAYS);
