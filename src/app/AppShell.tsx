import type { ReactNode } from 'react';
import { Link, Outlet, useNavigate } from 'react-router';
import { Button } from '@/components';
import { useSession } from '@/data';
import { HOME_PATH, LOGIN_PATH, PRIVACY_PATH } from './paths';
import { PatientShell } from './PatientShell';
import { SafetyNotice } from './SafetyNotice';
import { SHELL_MAIN, SHELL_WIDTH } from './shellClasses';

export interface ShellFrameProps {
  /** Where the brand name leads. */
  homePath?: string;
  /** Shown at the right of the header. */
  actions?: ReactNode;
  /** Shown in the footer, kept away from the page's actions so it is not tapped by mistake. */
  footer?: ReactNode;
  children: ReactNode;
}

/** Notice, header, main and footer. Needs a router but no data. */
export function ShellFrame({ homePath = '/', actions, footer, children }: ShellFrameProps) {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        className="absolute -top-40 left-2 z-10 rounded-md border bg-background px-4 py-3 focus:top-2"
        href="#main"
      >
        Skip to content
      </a>
      <SafetyNotice />
      <header className="border-b">
        <div className={`${SHELL_WIDTH} flex flex-wrap items-center justify-between gap-3 py-2`}>
          <Link className="inline-flex min-h-12 items-center text-xl font-bold" to={homePath}>
            Vitalyn
          </Link>
          {actions}
        </div>
      </header>
      <main id="main" className={`${SHELL_MAIN} flex-1`} tabIndex={-1}>
        {children}
      </main>
      <footer
        className={`${SHELL_WIDTH} flex flex-wrap items-center justify-between gap-3 border-t py-4`}
      >
        {footer}
        <Link className="inline-flex min-h-12 items-center underline" to={PRIVACY_PATH}>
          Privacy
        </Link>
      </footer>
    </div>
  );
}

export function AppShell() {
  const { user, signOut } = useSession();
  const navigate = useNavigate();
  if (user?.role === 'patient') return <PatientShell user={user} onSignOut={signOut} />;
  return (
    <ShellFrame
      homePath={user ? HOME_PATH[user.role] : '/'}
      actions={
        user && (
          <Button
            variant="secondary"
            onClick={() => {
              signOut();
              navigate(LOGIN_PATH);
            }}
          >
            Sign out
          </Button>
        )
      }
      footer={user && <span>Signed in as {user.name}</span>}
    >
      <Outlet />
    </ShellFrame>
  );
}
