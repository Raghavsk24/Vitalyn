import { useEffect, type ReactNode, type Ref } from 'react';

export interface PageProps {
  /** The page's `h1`; also sets the browser tab title. */
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  /** Keeps the heading for screen readers only: the side panel already names the screen. */
  quiet?: boolean;
  /** Lets a screen move focus to the heading. */
  headingRef?: Ref<HTMLHeadingElement>;
}

/** Heading and vertical layout for a screen. The app shell supplies `<main>`. */
export function Page({ title, description, children, quiet, headingRef }: PageProps) {
  useEffect(() => {
    document.title = `${title} - Vitalyn`;
  }, [title]);
  return (
    <div className="flex flex-col gap-8">
      <header className={quiet ? 'sr-only' : undefined}>
        <h1 ref={headingRef} tabIndex={headingRef ? -1 : undefined}>
          {title}
        </h1>
        {description && !quiet && <p className="m-0 text-lg text-muted-foreground">{description}</p>}
      </header>
      {children}
    </div>
  );
}
