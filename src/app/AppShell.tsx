import { Link, Outlet, useNavigate } from 'react-router';
import { useSession } from '../data';
import { Button } from '../ui';
import { HOME_PATH } from './paths';
import { PrototypeNotice } from './PrototypeNotice';
import { ResetDemoButton } from './ResetDemoButton';

export function AppShell() {
  const { user, signOut } = useSession();
  const navigate = useNavigate();
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <PrototypeNotice />
      <header className="topbar">
        <div className="shell-width topbar__inner">
          <Link className="brand" to={user ? HOME_PATH[user.role] : '/'}>
            Vitalyn
          </Link>
          {user && (
            <Button
              variant="secondary"
              onClick={() => {
                signOut();
                navigate('/');
              }}
            >
              Sign out
            </Button>
          )}
        </div>
      </header>
      <main id="main" className="shell-width shell-main" tabIndex={-1}>
        <Outlet />
      </main>
      {/* Kept away from the page's actions so it is not tapped by mistake. */}
      <footer className="shell-width footer">
        {user && <span>Signed in as {user.name}</span>}
        <ResetDemoButton />
      </footer>
    </>
  );
}
