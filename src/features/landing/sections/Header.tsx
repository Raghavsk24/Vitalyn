import { useSyncExternalStore } from 'react';
import { cn } from '@/lib/utils';
import { AccountActions, Brand } from './shared';

const LINKS = [
  ['#home', 'Home'],
  ['#problem', 'Problem'],
  ['#how-it-works', 'How it Works'],
  ['#demo', 'Demo'],
] as const;

function subscribe(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true });
  return () => window.removeEventListener('scroll', onChange);
}

/**
 * Spans the whole screen at the top of the page, then draws in to a pill that
 * floats 30px below the top once the visitor scrolls. The pill is moved with a
 * transform, so the page does not shift when it changes.
 */
export function Header() {
  const scrolled = useSyncExternalStore(subscribe, () => window.scrollY > 24);
  return (
    <header data-scrolled={scrolled} className="pointer-events-none sticky top-0 z-20">
      <a
        href="#main"
        className="pointer-events-auto sr-only rounded-md bg-primary text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30 focus:px-4 focus:py-3"
      >
        Skip to content
      </a>
      <div
        className={cn(
          'pointer-events-auto mx-auto grid grid-cols-[1fr_auto] items-center gap-x-4 border py-2 transition-all duration-300 md:grid-cols-[1fr_auto_1fr] md:py-3',
          scrolled
            ? 'w-[calc(100%-1.5rem)] max-w-[74rem] translate-y-[30px] rounded-[2rem] border-border bg-white/90 px-4 shadow-[0_6px_18px_rgba(40,41,56,0.12)] backdrop-blur md:w-[calc(100%-6rem)] md:px-8'
            : 'w-full max-w-[200rem] translate-y-0 rounded-none border-transparent bg-white px-5 sm:px-8 lg:px-12',
        )}
      >
        <a href="#home" className="inline-flex min-h-10 items-center justify-self-start rounded-md">
          <Brand className="text-xl" />
        </a>
        <nav
          aria-label="On this page"
          className="order-last col-span-2 flex justify-center md:order-none md:col-span-1 md:gap-2"
        >
          {LINKS.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="inline-flex min-h-10 items-center rounded-full px-2 text-[0.95rem] whitespace-nowrap sm:px-3 font-medium text-muted-foreground hover:text-foreground"
            >
              {label}
            </a>
          ))}
        </nav>
        <nav aria-label="Account" className="justify-self-end">
          <AccountActions />
        </nav>
      </div>
    </header>
  );
}
