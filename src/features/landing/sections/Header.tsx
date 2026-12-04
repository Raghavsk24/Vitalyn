import { AccountActions, Brand } from './shared';

const LINKS = [
  ['#home', 'Home'],
  ['#problem', 'Problem'],
  ['#how-it-works', 'How it Works'],
] as const;

/** A pill that floats just below the top of the screen. */
export function Header() {
  return (
    <header className="pointer-events-none sticky top-0 z-20 pt-4">
      <a
        href="#main"
        className="pointer-events-auto sr-only rounded-md bg-primary text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30 focus:px-4 focus:py-3"
      >
        Skip to content
      </a>
      <div className="pointer-events-auto mx-auto grid w-[calc(100%-1.5rem)] max-w-[74rem] grid-cols-[1fr_auto] items-center gap-x-4 rounded-[2rem] border bg-white/90 px-4 py-2 shadow-[0_6px_18px_rgba(40,41,56,0.12)] backdrop-blur md:w-[calc(100%-6rem)] md:grid-cols-[1fr_auto_1fr] md:px-8 md:py-3">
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
              className="group inline-flex min-h-10 items-center rounded-full px-2 text-[0.95rem] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-primary focus-visible:text-primary sm:px-3"
            >
              {/* On hover the word lifts and a line grows under it. */}
              <span className="relative transition-transform after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:origin-center after:scale-x-0 after:rounded-full after:bg-green after:transition-transform group-hover:-translate-y-0.5 group-hover:after:scale-x-100 group-focus-visible:after:scale-x-100 motion-reduce:transition-none motion-reduce:after:transition-none">
                {label}
              </span>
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
