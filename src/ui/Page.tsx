import { useEffect, type ReactNode } from 'react';

export interface PageProps {
  /** The page's `h1`; also sets the browser tab title. */
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}

/** Heading and vertical layout for a screen. The app shell supplies `<main>`. */
export function Page({ title, description, children }: PageProps) {
  useEffect(() => {
    document.title = `${title} - Vitalyn`;
  }, [title]);
  return (
    <div className="page">
      <header>
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </header>
      {children}
    </div>
  );
}
