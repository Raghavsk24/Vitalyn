import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { CONTAINER } from './shared';

export function Section({
  id,
  title,
  tinted,
  children,
}: {
  id: string;
  title: string;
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
        <h2 id={`${id}-heading`} className="text-center text-3xl font-bold sm:text-4xl">
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}
