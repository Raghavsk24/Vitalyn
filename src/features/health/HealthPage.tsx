import type { CSSProperties } from 'react';
import { Navigate, Link, useParams } from 'react-router';
import { PATIENT_HEALTH_PATH } from '@/app/paths';
import { BackButton, Page } from '@/components';
import { useNow } from '@/data';
import { RuleChecklist } from './RuleChecklist';
import { TOPICS } from './topics';

/** A small line of the readings, to show their shape; the tile's text carries the value. */
function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const low = Math.min(...values);
  const span = Math.max(...values) - low || 1;
  const points = values
    .map((value, i) => `${(i / (values.length - 1)) * 100},${28 - ((value - low) / span) * 26}`)
    .join(' ');
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true" className="h-10 w-full text-(--topic)">
      <polygon points={`0,30 ${points} 100,30`} className="fill-current opacity-15" />
      <polyline
        points={points}
        fill="none"
        className="stroke-current"
        strokeWidth={2}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Patient: ten subjects of health readings. Shown at `/patient/health`. */
export function HealthPage() {
  return (
    <Page title="Health data" quiet>
      <ul
        aria-label="Health topics"
        className="m-0 grid list-none grid-cols-2 gap-4 p-0 md:grid-cols-3 lg:grid-cols-5"
      >
        {TOPICS.map((topic) => (
          <li key={topic.id}>
            <Link
              to={`${PATIENT_HEALTH_PATH}/${topic.id}`}
              style={{ '--topic': topic.color } as CSSProperties}
              className="flex h-full min-w-0 flex-col justify-between gap-3 rounded-3xl border bg-card/90 p-4 shadow-soft wrap-anywhere transition-transform hover:-translate-y-1 hover:border-(--topic)"
            >
              <span className="text-sm font-medium text-muted-foreground">{topic.name}</span>
              <span className="flex flex-col">
                <strong className="text-xl leading-tight">{topic.latest}</strong>
                <span className="text-xs text-muted-foreground">{topic.measure}</span>
              </span>
              <Sparkline values={topic.trend} />
            </Link>
          </li>
        ))}
      </ul>
      <RuleChecklist />
    </Page>
  );
}

/** Patient: every chart of one subject. Shown at `/patient/health/:topicId`. */
export function HealthTopicPage() {
  const { topicId } = useParams();
  const now = useNow(60_000);
  const topic = TOPICS.find((item) => item.id === topicId);
  if (!topic) return <Navigate to={PATIENT_HEALTH_PATH} replace />;
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <BackButton to={PATIENT_HEALTH_PATH} label="Back to health data" />
      <Page title={topic.name}>
        <topic.Content key={topic.id} now={now} />
      </Page>
    </div>
  );
}
