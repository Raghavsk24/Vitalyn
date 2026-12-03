import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { LOGIN_PATH, SIGNUP_PATH } from '@/app/paths';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PLUS_PATH } from '../illustrations/OrganizerArt';
import { Reveal } from '../motion';

export const CONTAINER = 'mx-auto w-full max-w-6xl px-4 sm:px-6';
export const CARD = 'rounded-lg border bg-card p-4 sm:p-5';

/** Larger, wrapping versions of the shadcn/ui tabs. */
export const TAB_LIST = 'w-full gap-1 border group-data-[orientation=horizontal]/tabs:h-auto';
export const TAB =
  'h-auto min-h-12 whitespace-normal data-[state=active]:border-navy data-[state=active]:font-semibold';

/** A link in running text or a menu, tall enough to tap easily. */
export const TEXT_LINK =
  'inline-flex min-h-12 items-center rounded-md px-2 font-medium underline-offset-4 hover:underline';

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-bold tracking-wide', className)}>
      <svg viewBox="-2 -2 35 35" aria-hidden="true" className="size-[1.1em]">
        <path d={PLUS_PATH} className="fill-green stroke-navy" strokeWidth={2} />
      </svg>
      Vitalyn
    </span>
  );
}

/** The two ways in, repeated where a visitor may be ready. */
export function AccountActions({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-wrap gap-3', className)}>
      <Button asChild className="h-12 grow px-7 text-lg sm:grow-0">
        <Link to={SIGNUP_PATH}>Sign up</Link>
      </Button>
      <Button asChild variant="outline" className="h-12 grow border-navy px-7 text-lg sm:grow-0">
        <Link to={LOGIN_PATH}>Sign in</Link>
      </Button>
    </div>
  );
}

/** A titled band of the page that header links can jump to. */
export function Section({
  id,
  eyebrow,
  title,
  intro,
  className,
  children,
}: {
  id: string;
  eyebrow?: ReactNode;
  title: string;
  intro?: string;
  className?: string;
  children: ReactNode;
}) {
  const headingId = `${id}-heading`;
  return (
    <section id={id} aria-labelledby={headingId} className={cn('scroll-mt-16 border-t', className)}>
      <div className={cn(CONTAINER, 'py-12 sm:py-16')}>
        <Reveal className="flex max-w-2xl flex-col items-start gap-3">
          {eyebrow}
          <h2 id={headingId} className="text-3xl leading-tight font-bold text-balance sm:text-4xl">
            {title}
          </h2>
          {intro && <p className="text-lg text-muted-foreground">{intro}</p>}
        </Reveal>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}
