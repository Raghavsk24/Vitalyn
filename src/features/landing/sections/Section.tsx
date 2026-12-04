import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { CONTAINER } from './shared';

export function Section({
  id,
  title,
  lead,
  tinted,
  children,
}: {
  id: string;
  title: string;
  lead: string;
  tinted?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn('scroll-mt-24 py-16 sm:py-24', tinted && 'bg-muted')}
    >
      <div className={cn(CONTAINER, 'mx-auto flex max-w-6xl flex-col gap-10')}>
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 id={`${id}-heading`} className="text-3xl font-bold sm:text-4xl">
            {title}
          </h2>
          <p className="text-lg text-pretty text-muted-foreground">{lead}</p>
        </div>
        {children}
      </div>
    </section>
  );
}
