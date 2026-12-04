import { Activity, Footprints, HeartPulse, Moon, Wind, type LucideIcon } from 'lucide-react';
import { SampleBadge } from '@/features/health/Panel';
import { asleepMinutes, duration, METRICS, type Metric } from '@/features/health/metrics';
import { newestFirst, SAMPLE } from '@/features/health/sample';

function latest(metric: Metric): string {
  const day = newestFirst(SAMPLE.daily).find((item) => metric.value(item) !== null);
  return day ? metric.format(metric.value(day)!) : 'No reading';
}

function readings(): [LucideIcon, string, string][] {
  const days = newestFirst(SAMPLE.daily);
  const night = days.find((day) => asleepMinutes(day) !== null);
  const cuff = days.find((day) => day.bloodPressure)?.bloodPressure;
  return [
    [HeartPulse, 'Resting heart rate', latest(METRICS.resting)],
    [Activity, 'Cuff pressure', cuff ? `${cuff.systolic}/${cuff.diastolic}` : 'No reading'],
    [Moon, 'Last sleep', night ? duration(asleepMinutes(night)!) : 'No reading'],
    [Wind, 'Blood oxygen', latest(METRICS.oxygenAvg)],
    [Footprints, 'Steps', latest(METRICS.steps)],
  ];
}

/** The newest of the main readings. All invented, and labelled so. */
export function KeyHealth() {
  return (
    <section aria-labelledby="key-health-title" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="key-health-title" className="m-0 text-sm font-medium text-muted-foreground">
          Key health data
        </h2>
        <SampleBadge />
        <span className="text-sm text-muted-foreground">
          Invented readings. No watch or cuff is connected.
        </span>
      </div>
      <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 lg:grid-cols-5">
        {readings().map(([Icon, label, value]) => (
          <li key={label} className="flex flex-col rounded-xl border bg-card p-3">
            <strong className="text-xl leading-tight">{value}</strong>
            <span className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              {label}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
