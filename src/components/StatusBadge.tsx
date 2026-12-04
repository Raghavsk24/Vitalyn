import type { ReactNode } from 'react';
import type { DoseStatus } from '@/data/types';
import { cn } from '@/lib/utils';
import type { Tone } from './Card';

const DOSE_STATUS: Record<DoseStatus, { label: string; tone: Tone }> = {
  scheduled: { label: 'Scheduled', tone: 'info' },
  taken: { label: 'Taken', tone: 'success' },
  skipped: { label: 'Skipped', tone: 'warning' },
  missed: { label: 'Missed', tone: 'danger' },
};

const DOT: Record<Tone, string> = {
  neutral: 'before:bg-input',
  info: 'before:bg-chart-2',
  success: 'before:bg-chart-3',
  warning: 'before:bg-warning-foreground',
  danger: 'before:bg-destructive',
};

export type StatusBadgeProps =
  | { status: DoseStatus; tone?: never; children?: ReactNode }
  | { status?: never; tone?: Tone; children: ReactNode };

/**
 * A quiet text label with a colored dot; the text carries the meaning, not the
 * color. Pass `status` for a dose, or `tone` plus text for anything else.
 */
export function StatusBadge({ status, tone, children }: StatusBadgeProps) {
  const preset = status ? DOSE_STATUS[status] : undefined;
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-2 text-sm font-medium before:size-2 before:shrink-0 before:rounded-full',
        DOT[preset?.tone ?? tone ?? 'neutral'],
      )}
    >
      {children ?? preset?.label}
    </span>
  );
}
