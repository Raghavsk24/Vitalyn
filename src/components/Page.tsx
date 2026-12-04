import { useEffect, type ReactNode, type Ref } from 'react';

export interface PageProps {
  /** The page's `h1`; also sets the browser tab title. */
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  /** Lets a screen move focus to the heading. */
  headingRef?: Ref<HTMLHeadingElement>;
}

/** Heading and vertical layout for a screen. The app shell supplies `<main>`. */
export function Page({ title, description, children, headingRef }: PageProps) {
  useEffect(() => {
    document.title = `${title} - Vitalyn`;
  }, [title]);
  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 ref={headingRef} tabIndex={headingRef ? -1 : undefined}>
          {title}
        </h1>
        {description && <p className="m-0 text-lg text-muted-foreground">{description}</p>}
      </header>
      {children}
    </div>
  );
}
