import { useId, type ReactNode } from 'react';
import { StatusBadge } from '@/components';
import {
  clockLabel,
  EVENT_LABELS,
  newestFirst,
  relativeDay,
  SAMPLE,
  type EventKind,
} from './sample';

export const SampleBadge = () => <StatusBadge tone="warning">Sample data</StatusBadge>;

/** A titled block of sample data; every one carries the label. */
export function Panel({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 flex-col gap-2 rounded-lg border bg-card p-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 id={id} className="m-0 text-base font-semibold">
          {title}
        </h3>
        <SampleBadge />
      </div>
      {children}
    </section>
  );
}

export const Note = ({ children }: { children: ReactNode }) => (
  <p className="m-0 text-sm text-muted-foreground">{children}</p>
);

/** A highlighted statement that must be read before the data beside it. */
export const Callout = ({ children }: { children: ReactNode }) => (
  <p className="m-0 rounded-md border border-info-foreground/40 bg-info p-3 text-info-foreground">
    {children}
  </p>
);

export const Grid = ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">{children}</div>
);

export const DISCLOSURE = 'min-h-10 cursor-pointer py-2 text-sm font-medium underline';

/** The notifications of the given kinds, saying plainly when there were none. */
export function Events({ kinds, now }: { kinds: EventKind[]; now: Date }) {
  return (
    <dl className="m-0 flex flex-col divide-y">
      {kinds.map((kind) => {
        const found = newestFirst(SAMPLE.events.filter((event) => event.kind === kind));
        return (
          <div key={kind} className="py-2 first:pt-0 last:pb-0">
            <dt className="font-medium">{EVENT_LABELS[kind]}</dt>
            {found.length === 0 ? (
              <dd className="m-0 text-muted-foreground">None in the last {SAMPLE.days} days.</dd>
            ) : (
              found.map((event) => (
                <dd key={`${event.daysAgo}-${event.time}`} className="m-0">
                  {relativeDay(event.daysAgo, now)} at {clockLabel(event.time, now)}. {event.detail}
                </dd>
              ))
            )}
          </div>
        );
      })}
    </dl>
  );
}
