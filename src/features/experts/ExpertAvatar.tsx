import { cn } from '@/lib/utils';
import type { Expert } from './experts';

export function ExpertAvatar({ expert }: { expert: Expert }) {
  const Icon = expert.icon;
  return (
    <span
      aria-hidden="true"
      className={cn('flex size-10 shrink-0 items-center justify-center rounded-full', expert.color)}
    >
      <Icon className="size-5" />
    </span>
  );
}
