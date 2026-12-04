import { ArrowLeft } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { PLUS_PATH } from '@/features/landing/illustrations/logo';
import { cn } from '@/lib/utils';

const TABS = [
  ['/login', 'Sign in'],
  ['/signup', 'Sign up'],
] as const;

/** The one card that the account screens are made of. */
export function AuthCard({
  title,
  tabTitle,
  description,
  current,
  children,
}: {
  /** The page's `h1`. */
  title: string;
  /** For the browser tab. */
  tabTitle: string;
  description?: string;
  /** Shows the switch between signing in and signing up, with this one chosen. */
  current?: (typeof TABS)[number][0];
  children: ReactNode;
}) {
  useEffect(() => {
    document.title = `${tabTitle} - Vitalyn`;
  }, [tabTitle]);
  return (
    <div className="flex flex-col gap-5 rounded-2xl border bg-card p-5 shadow-[0_4px_20px_rgba(40,41,56,0.08)] sm:p-8">
      <Link
        to="/"
        className="-my-2 inline-flex min-h-12 items-center gap-2 self-start rounded-md font-medium hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back
      </Link>
      <header className="flex flex-col items-center gap-2 text-center">
        <svg viewBox="-2 -2 35 35" aria-hidden="true" className="size-10">
          <path d={PLUS_PATH} className="fill-green stroke-navy" strokeWidth={2} />
        </svg>
        <h1 className="text-2xl leading-tight font-bold">{title}</h1>
        {description && <p className="text-muted-foreground">{description}</p>}
      </header>
      {current && (
        <nav aria-label="Account" className="grid grid-cols-2 gap-1 rounded-xl border p-1">
          {TABS.map(([path, label]) => (
            <Link
              key={path}
              to={path}
              replace
              aria-current={path === current ? 'page' : undefined}
              className={cn(
                'flex min-h-11 items-center justify-center rounded-lg font-medium',
                path === current
                  ? 'bg-green text-navy'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
      {children}
    </div>
  );
}
