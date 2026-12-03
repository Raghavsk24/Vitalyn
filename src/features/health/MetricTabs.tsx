/** One tab for each group of readings in section 5.4 of the specification. */
import { METRICS, type Metric } from './metrics';
import { Callout, DISCLOSURE, Events, Grid, Note, Panel } from './Panel';
import { clockLabel, daysAgoText, newestFirst, relativeDay, SAMPLE } from './sample';
import { Trend, type Series } from './Trend';

const NAVY = 'var(--chart-1)';
const BLUE = 'var(--chart-2)';
const GREEN = 'var(--chart-3)';
/* Too light for lines; stacked bar fills only. */
const SKY = 'var(--chart-4)';
const MINT = 'var(--chart-5)';

const one = (metric: Metric): Series[] => [{ metric, color: BLUE }];

const LIST = 'm-0 flex list-none flex-col divide-y p-0';

interface TabProps {
  now: Date;
}

function HourlyHeartRate({ now }: TabProps) {
  const readings = SAMPLE.hourlyHeartRate;
  const byRate = [...readings].sort((a, b) => a.bpm - b.bpm);
  const low = byRate[0]!;
  const high = byRate[byRate.length - 1]!;
  const last = readings[readings.length - 1]!;
  return (
    <Panel title="Heart rate through yesterday">
      <p className="m-0">
        Last reading <strong className="text-xl">{last.bpm} BPM</strong> at{' '}
        {clockLabel(last.time, now)}. Lowest {low.bpm} BPM at {clockLabel(low.time, now)}, highest{' '}
        {high.bpm} BPM at {clockLabel(high.time, now)}.
      </p>
      <details>
        <summary className={DISCLOSURE}>Hourly values</summary>
        <ul className="m-0 grid list-none grid-cols-2 gap-x-4 p-0 text-sm sm:grid-cols-3">
          {readings.map((reading) => (
            <li key={reading.time}>
              {clockLabel(reading.time, now)}: {reading.bpm} BPM
            </li>
          ))}
        </ul>
      </details>
    </Panel>
  );
}

function Ecg({ now }: TabProps) {
  return (
    <Panel title="ECG recordings">
      <ul className={LIST}>
        {newestFirst(SAMPLE.ecg).map((item) => (
          <li key={`${item.daysAgo}-${item.time}`} className="py-2 first:pt-0 last:pb-0">
            <strong>{item.result}</strong>, average {item.averageBpm} BPM.{' '}
            <span className="text-muted-foreground">
              {relativeDay(item.daysAgo, now)} at {clockLabel(item.time, now)}.
            </span>
          </li>
        ))}
      </ul>
      <Note>Results as a watch would word them. Vitalyn does not read or interpret ECGs.</Note>
    </Panel>
  );
}

function CardioFitness({ now }: TabProps) {
  const readings = newestFirst(SAMPLE.cardioFitness);
  return (
    <Panel title="Cardio fitness (VO2 max)">
      <ul className={LIST}>
        {readings.map((item) => (
          <li key={item.daysAgo} className="flex flex-wrap justify-between gap-x-3 py-1.5">
            <span>{relativeDay(item.daysAgo, now)}</span>
            <strong>{item.vo2Max.toFixed(1)} mL/kg/min</strong>
          </li>
        ))}
      </ul>
      <Note>An estimate the watch makes now and then, so there is not one for every day.</Note>
    </Panel>
  );
}

export function HeartTab({ now }: TabProps) {
  return (
    <Grid>
      <HourlyHeartRate now={now} />
      <Panel title="Heart notifications">
        <Events kinds={['irregular_rhythm', 'high_heart_rate', 'low_heart_rate']} now={now} />
      </Panel>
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
          { metric: METRICS.resting, color: NAVY },
          { metric: METRICS.walkingHr, color: BLUE, dash: '6 3' },
        ]}
      />
      <Trend title="Heart rate variability" now={now} series={one(METRICS.hrv)} />
      <Ecg now={now} />
      <CardioFitness now={now} />
    </Grid>
  );
}

export function BloodPressureTab({ now }: TabProps) {
  const latest = newestFirst(SAMPLE.daily).find((day) => day.bloodPressure);
  const reading = latest?.bloodPressure;
  return (
    <div className="flex flex-col gap-3">
      <Callout>
        <strong>Apple Watch does not measure blood pressure.</strong> The readings here stand for a
        separate blood pressure cuff recorded in Apple Health. The watch can only notify of possible
        hypertension, which is listed separately.
      </Callout>
      <Grid>
        <Panel title="Latest cuff reading">
          {latest && reading ? (
            <>
              <p className="m-0 text-2xl font-bold">
                {reading.systolic}/{reading.diastolic} mmHg
              </p>
              <Note>
                From the cuff, {daysAgoText(latest.daysAgo, now)} at{' '}
                {clockLabel(reading.time, now)}.
              </Note>
            </>
          ) : (
            <p className="m-0">No cuff readings.</p>
          )}
        </Panel>
        <Panel title="Hypertension notifications from the watch">
          <Events kinds={['hypertension']} now={now} />
        </Panel>
        <Trend
          title="Cuff blood pressure"
          now={now}
          series={[
            { metric: METRICS.systolic, color: NAVY },
            { metric: METRICS.diastolic, color: BLUE, dash: '6 3' },
          ]}
          note="Gaps are days without a cuff reading."
        />
      </Grid>
    </div>
  );
}

export function BodyTab({ now }: TabProps) {
  return (
    <Grid>
      <Trend
        title="Blood oxygen"
        now={now}
        series={[
          { metric: METRICS.oxygenAvg, color: NAVY },
          { metric: METRICS.oxygenMin, color: BLUE, dash: '6 3' },
        ]}
      />
      <Trend title="Overnight respiratory rate" now={now} series={one(METRICS.respiratory)} />
      <Trend
        title="Overnight wrist temperature"
        now={now}
        series={one(METRICS.wrist)}
        note="The difference from this person's own usual overnight temperature. It is not a body temperature."
      />
      <Panel title="Breathing notifications">
        <Events kinds={['sleep_apnea']} now={now} />
      </Panel>
    </Grid>
  );
}

export function SleepTab({ now }: TabProps) {
  return (
    <Grid>
      <Trend
        title="Sleep stages by night"
        now={now}
        kind="stack"
        series={[
          { metric: METRICS.deep, color: NAVY },
          { metric: METRICS.core, color: SKY },
          { metric: METRICS.rem, color: BLUE },
          { metric: METRICS.awake, color: MINT },
        ]}
        note="The chart counts minutes. Each night is dated by the morning it ended; gaps are nights without the watch."
      />
      <Trend
        title="Time asleep"
        now={now}
        kind="bar"
        series={one(METRICS.asleep)}
        note="REM, core and deep sleep added together, in minutes on the chart. Time awake is left out."
      />
    </Grid>
  );
}

export function MobilityTab({ now }: TabProps) {
  return (
    <div className="flex flex-col gap-3">
      <Panel title="Falls">
        <Events kinds={['fall']} now={now} />
        <Note>Fall detection can miss falls. Vitalyn cannot contact emergency services.</Note>
      </Panel>
      <Note>Walking measures stand for what an iPhone carried on walks records in Apple Health.</Note>
      <Grid>
        <Trend title="Walking steadiness" now={now} series={one(METRICS.steadiness)} />
        <Trend title="Walking speed" now={now} series={one(METRICS.speed)} />
        <Trend title="Step length" now={now} series={one(METRICS.stepLength)} />
        <Trend
          title="Double support time"
          now={now}
          series={one(METRICS.doubleSupport)}
          note="The share of a walk with both feet on the ground."
        />
        <Trend
          title="Walking asymmetry"
          now={now}
          series={one(METRICS.asymmetry)}
          note="The share of the time that steps with one foot are faster or slower than with the other."
        />
      </Grid>
    </div>
  );
}

export function ActivityTab({ now }: TabProps) {
  const bar = (title: string, metric: Metric) => (
    <Trend title={title} now={now} kind="bar" series={one(metric)} />
  );
  return (
    <Grid>
      {bar('Steps', METRICS.steps)}
      {bar('Walking and running distance', METRICS.distance)}
      {bar('Active energy', METRICS.energy)}
      {bar('Exercise minutes', METRICS.exercise)}
      {bar('Stand hours', METRICS.stand)}
      {bar('Flights climbed', METRICS.flights)}
    </Grid>
  );
}

export function MindTab({ now }: TabProps) {
  return (
    <Grid>
      <Trend title="Noise exposure" now={now} series={one(METRICS.noise)} />
      <Trend title="Time in daylight" now={now} kind="bar" series={one(METRICS.daylight)} />
      <Trend title="Mindful minutes" now={now} kind="bar" series={one(METRICS.mindful)} />
    </Grid>
  );
}
