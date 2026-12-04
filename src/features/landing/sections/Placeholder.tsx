import { cn } from '@/lib/utils';
import { CONTAINER } from './shared';

/** A section that a header tab leads to and that has no content yet. */
export function Placeholder({ id, title }: { id: string; title: string }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn(
        CONTAINER,
        'flex min-h-[70svh] scroll-mt-24 flex-col items-center justify-center gap-2 text-center',
      )}
    >
      <h2 id={`${id}-heading`} className="text-3xl font-bold sm:text-4xl">
        {title}
      </h2>
      <p className="text-muted-foreground">Coming soon.</p>
    </section>
  );
}
