/** The ten subjects of the patient's Health data screen. */
import type { ComponentType } from 'react';
import { Conversations } from './Conversations';
import { asleepMinutes, duration, METRICS, type Metric } from './metrics';
import {
  ActivityTab,
  BloodPressureTab,
  BodyTab,
  CardioFitness,
  Ecg,
  HourlyHeartRate,
  MindTab,
  SleepTab,
} from './MetricTabs';
import { Events, Grid, Note, Panel } from './Panel';
import { newestFirst, SAMPLE } from './sample';
import { Trend } from './Trend';

interface TabProps {
  now: Date;
}

const NAVY = 'var(--chart-1)';
const BLUE = 'var(--chart-2)';
const GREEN = 'var(--chart-3)';

function HeartRate({ now }: TabProps) {
  return (
    <Grid>
      <HourlyHeartRate now={now} />
      <Trend
        title="Daily heart rate range"
        now={now}
        series={[
          { metric: METRICS.heartMax, color: NAVY, dash: '6 3' },
          { metric: METRICS.heartAvg, color: BLUE },
          { metric: METRICS.heartMin, color: GREEN, dash: '2 3' },
        ]}
        summary={[METRICS.heartAvg]}
      />
      <Trend
        title="Resting and walking heart rate"
        now={now}
        series={[
          { metric: METRICS.resting, color: GREEN },
          { metric: METRICS.walkingHr, color: BLUE, dash: '6 3' },
        ]}
      />
      <Trend
        title="Heart rate variability"
        now={now}
        series={[{ metric: METRICS.hrv, color: GREEN }]}
      />
    </Grid>
  );
}

function Rhythm({ now }: TabProps) {
  return (
    <Grid>
      <Ecg now={now} />
      <CardioFitness now={now} />
      <Panel title="Heart notifications">
        <Events kinds={['irregular_rhythm', 'high_heart_rate', 'low_heart_rate']} now={now} />
      </Panel>
    </Grid>
  );
}

function Walking({ now }: TabProps) {
  const chart = (title: string, metric: Metric) => (
    <Trend title={title} now={now} series={[{ metric, color: GREEN }]} />
  );
  return (
    <div className="flex flex-col gap-3">
      <Note>Walking measures stand for what an iPhone carried on walks records in Apple Health.</Note>
      <Grid>
        {chart('Walking speed', METRICS.speed)}
        {chart('Step length', METRICS.stepLength)}
        {chart('Double support time', METRICS.doubleSupport)}
        {chart('Walking asymmetry', METRICS.asymmetry)}
      </Grid>
    </div>
  );
}

function Falls({ now }: TabProps) {
  return (
    <Grid>
      <Panel title="Falls">
        <Events kinds={['fall']} now={now} />
      </Panel>
      <Trend
        title="Walking steadiness"
        now={now}
        series={[{ metric: METRICS.steadiness, color: GREEN }]}
      />
    </Grid>
  );
}

export interface Topic {
  id: string;
  name: string;
  /** The newest reading, shown on the topic's tile. */
  latest: string;
  /** What that reading is. */
  measure: string;
  /** The tile's own color, for its small line and hover edge. */
  color: string;
  /** Oldest first, drawn as the tile's small line. */
  trend: number[];
  Content: ComponentType<TabProps>;
}

const oldestFirst = [...newestFirst(SAMPLE.daily)].reverse();

const readings = (metric: Metric) =>
  oldestFirst.map(metric.value).filter((value): value is number => value !== null);

/** A topic told by one daily measure. */
function measured(
  id: string,
  name: string,
  measure: string,
  metric: Metric,
  Content: Topic['Content'],
): Omit<Topic, 'color'> {
  const trend = readings(metric);
  const last = trend.at(-1);
  return { id, name, measure, trend, Content, latest: last === undefined ? 'No reading' : metric.format(last) };
}

const cuff = newestFirst(SAMPLE.daily).find((day) => day.bloodPressure)?.bloodPressure;
const talks = [...newestFirst(SAMPLE.conversations)].reverse();
const asleep = oldestFirst.map(asleepMinutes).filter((value): value is number => value !== null);

const SUBJECTS: readonly Omit<Topic, 'color'>[] = [
  measured('heart', 'Heart rate', 'At rest', METRICS.resting, HeartRate),
  {
    id: 'rhythm',
    name: 'Heart rhythm and fitness',
    measure: 'Latest ECG',
    latest: newestFirst(SAMPLE.ecg)[0]?.result ?? 'No recording',
    trend: [...newestFirst(SAMPLE.cardioFitness)].reverse().map((item) => item.vo2Max),
    Content: Rhythm,
  },
  {
    ...measured('blood-pressure', 'Blood pressure', 'Cuff, mmHg', METRICS.systolic, BloodPressureTab),
    latest: cuff ? `${cuff.systolic}/${cuff.diastolic}` : 'No reading',
  },
  measured('breathing', 'Breathing and body', 'Blood oxygen', METRICS.oxygenAvg, BodyTab),
  {
    id: 'sleep',
    name: 'Sleep',
    measure: 'Asleep in a night',
    latest: asleep.length ? duration(asleep.at(-1)!) : 'No reading',
    trend: asleep,
    Content: SleepTab,
  },
  measured('walking', 'Walking', 'Walking speed', METRICS.speed, Walking),
  measured('falls', 'Falls and balance', 'Walking steadiness', METRICS.steadiness, Falls),
  measured('activity', 'Activity', 'Walked in a day', METRICS.steps, ActivityTab),
  measured('environment', 'Environment and mind', 'Time in daylight', METRICS.daylight, MindTab),
  {
    id: 'conversations',
    name: 'Conversations',
    measure: 'Latest mood',
    latest: talks.at(-1)?.insights.mood.label ?? 'None yet',
    trend: talks.map((item) => item.insights.mood.score),
    Content: Conversations,
  },
];

/** One color per topic, in the order of the tiles. */
const COLORS: Record<string, string> = {
  heart: '#d64550',
  rhythm: '#8257c9',
  'blood-pressure': '#2f6fc4',
  breathing: '#0e8f9c',
  sleep: '#4b4fb0',
  walking: '#d97316',
  falls: '#b5478c',
  activity: '#3b8c62',
  environment: '#b88a00',
  conversations: '#5f6b85',
};

export const TOPICS: readonly Topic[] = SUBJECTS.map((topic) => ({
  ...topic,
  color: COLORS[topic.id]!,
}));
