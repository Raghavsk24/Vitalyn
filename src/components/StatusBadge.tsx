import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import type { DoseStatus } from '@/data/types';
import type { Tone } from './Card';

const DOSE_STATUS: Record<DoseStatus, { label: string; tone: Tone }> = {
  scheduled: { label: 'Scheduled', tone: 'info' },
  taken: { label: 'Taken', tone: 'success' },
  skipped: { label: 'Skipped', tone: 'warning' },
  missed: { label: 'Missed', tone: 'danger' },
};

const VARIANT = {
  neutral: 'outline',
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
} as const;

export type StatusBadgeProps =
  | { status: DoseStatus; tone?: never; children?: ReactNode }
  | { status?: never; tone?: Tone; children: ReactNode };

/**
 * A text label with a colored background; the text carries the meaning, not the
 * color. Pass `status` for a dose, or `tone` plus text for anything else.
 */
export function StatusBadge({ status, tone, children }: StatusBadgeProps) {
  const preset = status ? DOSE_STATUS[status] : undefined;
  return (
    <Badge variant={VARIANT[preset?.tone ?? tone ?? 'neutral']} className="whitespace-normal">
      {children ?? preset?.label}
    </Badge>
  );
}
