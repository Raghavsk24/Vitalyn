import { Link } from 'react-router';
import { LOGIN_PATH, SIGNUP_PATH } from '@/app/paths';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PLUS_PATH } from '../illustrations/logo';

/** The page runs the full width of the screen, with this much room at the edges. */
export const CONTAINER = 'w-full px-5 sm:px-8 lg:px-12';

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

const AUTH_BUTTON = 'h-[2.4rem] px-[1.1rem] text-[0.875rem]';

/** The two ways in. */
export function AccountActions({ className }: { className?: string }) {
  return (
    <div className={cn('flex gap-2', className)}>
      <Button asChild variant="outline" className={AUTH_BUTTON}>
        <Link to={LOGIN_PATH}>Sign in</Link>
      </Button>
      <Button asChild variant="success" className={AUTH_BUTTON}>
        <Link to={SIGNUP_PATH}>Get started</Link>
      </Button>
    </div>
  );
}
