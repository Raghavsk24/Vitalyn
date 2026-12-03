import {
  asleepMinutes,
  average,
  duration,
  earlierDays,
  METRICS,
  recentDays,
  RECENT_DAYS,
  type Metric,
} from './metrics';
import { DISCLOSURE, Note, Panel, SampleBadge } from './Panel';
import { compareAll, describeChange, MIN_READINGS } from './rules';
import { clockLabel, daysAgoText, EVENT_LABELS, newestFirst, relativeDay, SAMPLE } from './sample';

function SummaryCard({ title, value, detail }: { title: string; value: string; detail: string }) {
  return (
    <li className="flex min-w-0 flex-col gap-1 rounded-lg border bg-card p-3 break-words">
      <h3 className="m-0 text-sm font-medium text-muted-foreground">{title}</h3>
      <span className="text-xl leading-tight font-bold">{value}</span>
      <span className="text-sm text-muted-foreground">{detail}</span>
      <span className="mt-auto pt-1">
        <SampleBadge />
      </span>
    </li>
  );
}

function SummaryCards({ now }: { now: Date }) {
  const { daily, events, conversations } = SAMPLE;
  const days = newestFirst(daily);
  /** The newest reading of a metric, beside the average of the last week. */
  const latest = (title: string, metric: Metric) => {
    const day = days.find((item) => metric.value(item) !== null);
    const week = average(recentDays(daily), metric);
    return (
      <SummaryCard
        title={title}
        value={day ? metric.format(metric.value(day)!) : 'No reading'}
        detail={
          day && week !== null
            ? `${relativeDay(day.daysAgo, now)}. ${RECENT_DAYS}-day average ${metric.format(week)}.`
            : `Nothing in the last ${RECENT_DAYS} days.`
        }
      />
    );
  };
  const night = days.find((day) => asleepMinutes(day) !== null);
  const cuff = days.find((day) => day.bloodPressure);
  const recentEvents = events.filter((event) => event.daysAgo <= RECENT_DAYS);
  const fall = newestFirst(events.filter((event) => event.kind === 'fall'))[0];
  const talk = newestFirst(conversations)[0];
  return (
    <ul aria-label="Summary" className="m-0 grid list-none grid-cols-2 gap-2 p-0 lg:grid-cols-4">
      {latest('Resting heart rate', METRICS.resting)}
      <SummaryCard
        title="Last night asleep"
        value={night ? duration(asleepMinutes(night)!) : 'No reading'}
        detail={night ? `Night ending ${daysAgoText(night.daysAgo, now)}.` : ''}
      />
      {latest('Steps', METRICS.steps)}
      {latest('Blood oxygen', METRICS.oxygenAvg)}
      <SummaryCard
        title="Blood pressure (separate cuff)"
        value={
          cuff?.bloodPressure
            ? `${cuff.bloodPressure.systolic}/${cuff.bloodPressure.diastolic}`
            : 'No reading'
        }
        detail={cuff ? `mmHg, ${daysAgoText(cuff.daysAgo, now)}. Not from the watch.` : ''}
      />
      {latest('Walking steadiness', METRICS.steadiness)}
      <SummaryCard
        title={`Notifications and falls, last ${RECENT_DAYS} days`}
        value={String(recentEvents.length)}
        detail={fall ? `Latest fall: ${daysAgoText(fall.daysAgo, now)}.` : 'No falls recorded.'}
      />
      <SummaryCard
        title="Mood in last conversation"
        value={talk ? talk.insights.mood.label : 'No conversation'}
        detail={talk ? `${relativeDay(talk.daysAgo, now)}. Voice agent preview.` : ''}
      />
    </ul>
  );
}

function NotableChanges({ now }: { now: Date }) {
  const earlierCount = earlierDays(SAMPLE.daily).length;
  const comparisons = compareAll(SAMPLE.daily);
  const met = comparisons.filter((comparison) => comparison.result?.met);
  const events = newestFirst(SAMPLE.events.filter((event) => event.daysAgo <= RECENT_DAYS));
  return (
    <Panel title="Notable changes">
      <Note>
        Simple arithmetic: the average of the last {RECENT_DAYS} days against the {earlierCount} days
        before, plus every notification or fall from the last {RECENT_DAYS} days. This is not a
        diagnosis or medical advice.
      </Note>
      {met.length + events.length === 0 ? (
        <p className="m-0">No rule was met and there were no notifications or falls.</p>
      ) : (
        <ul aria-label="Changes found" className="m-0 flex list-none flex-col divide-y p-0">
          {events.map((event) => (
            <li key={`${event.daysAgo}-${event.kind}`} className="py-2">
              <strong>{EVENT_LABELS[event.kind]}</strong>, {daysAgoText(event.daysAgo, now)} at{' '}
              {clockLabel(event.time, now)}. {event.detail}
            </li>
          ))}
          {met.map((comparison) => (
            <li key={comparison.rule.metric.key} className="py-2">
              {describeChange(comparison, earlierCount)}
            </li>
          ))}
        </ul>
      )}
      <details>
        <summary className={DISCLOSURE}>
          All rules ({met.length} of {comparisons.length} met)
        </summary>
        <ul aria-label="Rules" className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
          {comparisons.map(({ rule, result }) => (
            <li key={rule.metric.key}>
              {rule.name}: listed when the averages differ by {rule.text} or more.{' '}
              <strong>{result ? (result.met ? 'Met.' : 'Not met.') : 'Not enough readings.'}</strong>
            </li>
          ))}
        </ul>
        <p className="mt-2 mb-0 text-sm text-muted-foreground">
          A rule needs at least {MIN_READINGS} readings in each period. The thresholds are simple
          choices made for this preview, not medical limits.
        </p>
      </details>
    </Panel>
  );
}

export function Overview({ now }: { now: Date }) {
  return (
    <div className="flex flex-col gap-3">
      <SummaryCards now={now} />
      <NotableChanges now={now} />
    </div>
  );
}
