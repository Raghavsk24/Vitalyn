import { useId, type HTMLAttributes, type ReactNode } from 'react';
import { Card as BaseCard } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const TONE: Record<Tone, string> = {
  neutral: '',
  info: 'border-green/60 bg-accent',
  success: 'border-green/60 bg-success-soft',
  warning: 'border-warning-foreground/20',
  danger: 'border-destructive/30 bg-danger',
};

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Shown as an `h2` that names the section. */
  title?: ReactNode;
  tone?: Tone;
}

/** A titled section. For other card layouts use `@/components/ui/card`. */
export function Card({ title, tone = 'neutral', className, children, ...props }: CardProps) {
  const titleId = useId();
  return (
    <BaseCard
      asChild
      className={cn('block min-w-0 rounded-3xl bg-card/90 p-6 shadow-soft md:p-8 [&>:last-child]:mb-0', TONE[tone], className)}
    >
      <section aria-labelledby={title ? titleId : undefined} {...props}>
        {title && <h2 id={titleId}>{title}</h2>}
        {children}
      </section>
    </BaseCard>
  );
}
