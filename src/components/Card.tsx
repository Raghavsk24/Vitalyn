import { useId, type HTMLAttributes, type ReactNode } from 'react';
import { Card as BaseCard } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const TONE: Record<Tone, string> = {
  neutral: '',
  info: 'border-info-foreground/40 bg-info',
  success: 'border-success-soft-foreground/40 bg-success-soft',
  warning: 'border-warning-foreground/40 bg-warning',
  danger: 'border-2 border-destructive bg-danger',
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
      className={cn('block min-w-0 p-4 [&>:last-child]:mb-0', TONE[tone], className)}
    >
      <section aria-labelledby={title ? titleId : undefined} {...props}>
        {title && <h2 id={titleId}>{title}</h2>}
        {children}
      </section>
    </BaseCard>
  );
}
