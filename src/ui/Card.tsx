import { useId, type HTMLAttributes, type ReactNode } from 'react';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Shown as an `h2` that names the section. */
  title?: ReactNode;
  tone?: Tone;
}

export function Card({ title, tone = 'neutral', className, children, ...props }: CardProps) {
  const titleId = useId();
  return (
    <section
      className={['card', `card--${tone}`, className].filter(Boolean).join(' ')}
      aria-labelledby={title ? titleId : undefined}
      {...props}
    >
      {title && (
        <h2 id={titleId} className="card__title">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}
