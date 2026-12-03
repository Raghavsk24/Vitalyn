import { Link } from 'react-router';
import { LOGIN_PATH, SIGNUP_PATH } from '@/app/paths';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Brand, CONTAINER, TEXT_LINK } from './shared';

const LINKS = [
  ['#how-it-works', 'How it works'],
  ['#organizer', 'Organizer'],
  ['#voice', 'Voice agent'],
  ['#family', 'Family'],
] as const;

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b bg-background">
      <a
        href="#main"
        className="sr-only rounded-md bg-primary text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30 focus:px-4 focus:py-3"
      >
        Skip to content
      </a>
      <div className={cn(CONTAINER, 'flex min-h-16 items-center justify-between gap-2')}>
        <Brand className="text-xl" />
        <nav aria-label="On this page" className="hidden gap-1 lg:flex">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href} className={TEXT_LINK}>
              {label}
            </a>
          ))}
        </nav>
        <nav aria-label="Account" className="flex gap-2">
          <Button asChild variant="outline" className="h-12 px-3 sm:px-5">
            <Link to={LOGIN_PATH}>Sign in</Link>
          </Button>
          <Button asChild className="h-12 px-3 sm:px-5">
            <Link to={SIGNUP_PATH}>Sign up</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
