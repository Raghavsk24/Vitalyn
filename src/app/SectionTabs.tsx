import { NavLink } from 'react-router';
import { cn } from '@/lib/utils';

export interface SectionTab {
  to: string;
  label: string;
  /** Current only on exactly this address. */
  end?: boolean;
}

/** The links between the screens of one role. */
export function SectionTabs({ label, tabs }: { label: string; tabs: readonly SectionTab[] }) {
  return (
    <nav className="flex flex-wrap gap-1 border-b" aria-label={label}>
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            cn(
              'inline-flex min-h-12 items-center border-b-2 px-3 font-medium',
              isActive ? 'border-primary bg-accent' : 'border-transparent hover:bg-muted',
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
