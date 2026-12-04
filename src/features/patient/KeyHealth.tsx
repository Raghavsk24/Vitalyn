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
    [Activity, 'Blood pressure (cuff)', cuff ? `${cuff.systolic}/${cuff.diastolic}` : 'No reading'],
    [Moon, 'Last sleep', night ? duration(asleepMinutes(night)!) : 'No reading'],
    [Wind, 'Blood oxygen', latest(METRICS.oxygenAvg)],
    [Footprints, 'Steps', latest(METRICS.steps)],
  ];
}

/** The newest of the main readings. All invented, and labelled so. */
export function KeyHealth() {
  return (
    <section aria-labelledby="key-health-title" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="key-health-title" className="m-0">
          Key health data
        </h2>
        <SampleBadge />
      </div>
      <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3">
        {readings().map(([Icon, label, value]) => (
          <li key={label} className="flex flex-col gap-1 rounded-2xl border bg-muted p-3">
            <Icon aria-hidden="true" className="size-5" />
            <span className="text-sm text-muted-foreground">{label}</span>
            <strong className="text-xl leading-tight">{value}</strong>
          </li>
        ))}
      </ul>
      <p className="m-0 text-sm text-muted-foreground">
        These readings are invented. No watch or cuff is connected.
      </p>
    </section>
  );
}
