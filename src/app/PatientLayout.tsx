import { HeartPulse, LayoutDashboard, Users } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
import { useAppData } from '@/data';
import { PatientPage } from '@/features/patient';
import { cn } from '@/lib/utils';
import { PATIENT_EXPERTS_PATH, PATIENT_FAMILY_PATH } from './paths';

const TABS = [
  { to: '/patient', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: PATIENT_EXPERTS_PATH, label: 'Health Experts', icon: HeartPulse, end: false },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex min-h-12 flex-col items-center justify-center gap-1 rounded-3xl px-2 py-2 text-center font-medium md:flex-row md:justify-start md:gap-2 md:rounded-full md:px-4',
    isActive ? 'bg-navy text-white' : 'hover:bg-accent',
  );

export function PatientLayout() {
  // A side panel on wide screens; on the organizer's phone it sits above the screen.
  return (
    <div className="grid gap-4 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-6">
      <nav
        aria-label="Patient"
        className="flex flex-col gap-2 border-b pb-3 md:sticky md:top-4 md:self-start md:border-r md:border-b-0 md:pr-4 md:pb-0"
      >
        <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              {label}
            </NavLink>
          ))}
        </div>
        <NavLink to={PATIENT_FAMILY_PATH} className={(state) => cn(linkClass(state), 'md:mt-4')}>
          <Users aria-hidden="true" className="size-5 shrink-0" />
          My family
        </NavLink>
      </nav>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}

/** The patient's screen, with a pointer to inviting family until someone is linked. */
export function PatientHomeRoute() {
  const hasFamily = useAppData().users.some((user) => user.role === 'family');
  return (
    <div className="flex flex-col gap-4">
      <PatientPage />
      {!hasFamily && (
        <div className="rounded-md border bg-muted px-3 pt-3">
          <p className="m-0">
            No family member is linked yet. Family can add your medicines and see how you are doing.
          </p>
          <Link className="inline-flex min-h-12 items-center underline" to={PATIENT_FAMILY_PATH}>
            Invite family
          </Link>
        </div>
      )}
    </div>
  );
}
