import { HeartPulse, LayoutDashboard, LogOut, Shield, Users } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import type { User } from '@/data';
import { Brand } from '@/features/landing/sections/shared';
import { cn } from '@/lib/utils';
import {
  HOME_PATH,
  LOGIN_PATH,
  PATIENT_EXPERTS_PATH,
  PATIENT_FAMILY_PATH,
  PRIVACY_PATH,
} from './paths';
import { SafetyNotice } from './SafetyNotice';

const TABS = [
  { to: HOME_PATH.patient, label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: PATIENT_EXPERTS_PATH, label: 'Health Experts', icon: HeartPulse, end: false },
];

const ITEM =
  'flex min-h-12 items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap md:min-h-10';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(ITEM, isActive ? 'bg-navy text-white' : 'text-muted-foreground hover:bg-muted');

/** The frame of every patient screen: a top bar, a side panel and the page. */
export function PatientShell({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-svh flex-col">
      <a
        className="absolute -top-40 left-2 z-10 rounded-md border bg-background px-4 py-3 focus:top-2"
        href="#main"
      >
        Skip to content
      </a>
      <header className="flex items-center justify-between gap-3 border-b px-4 py-2 md:px-6">
        <Link className="inline-flex min-h-10 items-center" to={HOME_PATH.patient}>
          <Brand className="text-lg" />
        </Link>
        <span
          aria-label={`Signed in as ${user.name}`}
          role="group"
          className="flex min-w-0 items-center gap-2 rounded-full border bg-muted py-1 pr-3 pl-1 text-sm font-medium"
        >
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-navy text-white"
          >
            {user.name.charAt(0).toUpperCase()}
          </span>
          <span className="truncate">{user.name}</span>
        </span>
      </header>
      <SafetyNotice width="px-4 md:px-6" />
      <div className="flex flex-1 flex-col md:flex-row">
        <div className="flex flex-wrap gap-1 border-b p-2 md:w-52 md:shrink-0 md:flex-col md:flex-nowrap md:justify-between md:border-r md:border-b-0 md:p-3">
          <nav aria-label="Patient" className="contents md:flex md:flex-col md:gap-1">
            {TABS.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={linkClass}>
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                {label}
              </NavLink>
            ))}
            <NavLink to={PATIENT_FAMILY_PATH} className={linkClass}>
              <Users aria-hidden="true" className="size-4 shrink-0" />
              My family
            </NavLink>
          </nav>
          <div className="contents md:flex md:flex-col md:gap-1 md:border-t md:pt-2">
            <NavLink to={PRIVACY_PATH} className={linkClass}>
              <Shield aria-hidden="true" className="size-4 shrink-0" />
              Privacy
            </NavLink>
            <button
              type="button"
              className={cn(ITEM, 'text-destructive hover:bg-danger')}
              onClick={() => {
                onSignOut();
                navigate(LOGIN_PATH);
              }}
            >
              <LogOut aria-hidden="true" className="size-4 shrink-0" />
              Sign out
            </button>
          </div>
        </div>
        <main id="main" className="app-content mx-auto w-full max-w-6xl min-w-0 p-4 md:p-6" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
