import { NavLink, Outlet } from 'react-router';
import { AlertsBanner } from '@/features/alerts';
import { FamilyDashboardPage } from '@/features/family';
import { HealthSection } from '@/features/health';
import { cn } from '@/lib/utils';

const TABS = [
  { to: '/family', label: 'Dashboard', end: true },
  { to: '/family/medications', label: 'Medications', end: false },
  { to: '/family/alerts', label: 'Alerts', end: false },
];

export function FamilyLayout() {
  return (
    <div className="flex flex-col gap-4">
      <nav className="flex flex-wrap gap-1 border-b" aria-label="Family">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              cn(
                'inline-flex min-h-11 items-center border-b-2 px-3 font-medium',
                isActive ? 'border-primary bg-accent' : 'border-transparent hover:bg-muted',
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}

export function FamilyDashboardRoute() {
  return (
    <>
      <AlertsBanner />
      <FamilyDashboardPage />
      <HealthSection />
    </>
  );
}
