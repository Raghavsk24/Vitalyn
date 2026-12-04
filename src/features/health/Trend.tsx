import { lazy, Suspense, useState } from 'react';
import { formatDate } from '@/data';
import { average, earlierDays, recentDays, RECENT_DAYS, type Metric } from './metrics';
import { DISCLOSURE, Note, Panel } from './Panel';
import { dateFor, daysAgoText, newestFirst, SAMPLE, shortDate } from './sample';
import type { ChartKind } from './TrendChart';

const TrendChart = lazy(() => import('./TrendChart'));

export interface Series {
  metric: Metric;
  color: string;
  dash?: string;
}

/** What the chart shows, in words, for one series. */
function summarize(metric: Metric, now: Date): string {
  const { daily } = SAMPLE;
  const latest = newestFirst(daily).find((day) => metric.value(day) !== null);
  if (!latest) return `${metric.label}: no readings.`;
  const values = daily.map(metric.value).filter((value): value is number => value !== null);
  const text = (value: number | null) => (value === null ? 'no readings' : metric.format(value));
  return `${metric.label}: latest ${metric.format(metric.value(latest)!)}, ${daysAgoText(latest.daysAgo, now)}. Last ${RECENT_DAYS} days average ${text(average(recentDays(daily), metric))}; the days before ${text(average(earlierDays(daily), metric))}. Range ${metric.format(Math.min(...values))} to ${metric.format(Math.max(...values))}.`;
}

function DailyTable({ title, series, now }: { title: string; series: Series[]; now: Date }) {
  return (
    // Focusable, so the keyboard can scroll it.
    <div className="max-h-64 overflow-auto" tabIndex={0} role="group" aria-label={`${title} table`}>
      <table className="w-full border-collapse text-sm [&_td]:px-2 [&_th]:px-2 [&_td]:border-b [&_th]:border-b [&_td]:py-1.5 [&_th]:py-1.5 [&_td]:text-left [&_th]:text-left [&_td]:align-top [&_th]:align-top">
        <caption className="sr-only">{title} by day, newest first (sample data)</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            {series.map(({ metric }) => (
              <th key={metric.key} scope="col">
                {metric.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {newestFirst(SAMPLE.daily).map((day) => (
            <tr key={day.daysAgo}>
              <th scope="row" className="font-medium">
                {formatDate(dateFor(day.daysAgo, now))}
              </th>
              {series.map(({ metric }) => {
                const value = metric.value(day);
                return (
                  <td key={metric.key}>{value === null ? 'No reading' : metric.format(value)}</td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A daily chart with the same information as a sentence and a table. */
export function Trend({
  title,
  series,
  now,
  kind = 'line',
  summary,
  note,
}: {
  title: string;
  series: Series[];
  now: Date;
  kind?: ChartKind;
  /** Metrics to put into words; defaults to every series. */
  summary?: Metric[];
  note?: string;
}) {
  const [open, setOpen] = useState(false);
  const points = SAMPLE.daily.map((day) => ({
    label: shortDate(day.daysAgo, now),
    ...Object.fromEntries(series.map(({ metric }) => [metric.key, metric.value(day)])),
  }));
  return (
    <Panel title={title}>
      <div aria-hidden="true" className="min-h-48 min-w-0">
        <Suspense fallback={<div className="h-48 rounded-md bg-muted" />}>
          <TrendChart
            kind={kind}
            points={points}
            series={series.map(({ metric, color, dash }) => ({
              key: metric.key,
              label: metric.label,
              format: metric.format,
              color,
              dash,
            }))}
          />
        </Suspense>
      </div>
      <div className="flex flex-col gap-1">
        {(summary ?? series.map((item) => item.metric)).map((metric) => (
          <Note key={metric.key}>{summarize(metric, now)}</Note>
        ))}
        {note && <Note>{note}</Note>}
      </div>
      <details onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary className={DISCLOSURE}>Daily values: {title.toLowerCase()}</summary>
        {/* Built only when asked for: every table has a row for each day. */}
        {open && <DailyTable title={title} series={series} now={now} />}
      </details>
    </Panel>
  );
}
