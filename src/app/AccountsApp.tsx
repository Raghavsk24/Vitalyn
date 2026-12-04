/** The website around its accounts: public pages when signed out, the app when signed in. */
import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router';
import { Button, Page } from '@/components';
import {
  AccountsContext,
  FamilyLinksContext,
  SESSION_KEY,
  type AccountBackend,
  type Accounts,
  type OpenSession,
  type SessionStorageLike,
} from '@/data';
import { SignInPage } from '@/features/auth';
import { ShellFrame } from './AppShell';
import { LOGIN_PATH } from './paths';
import { publicRoutes } from './publicRoutes';
import { SHELL_MAIN, SHELL_WIDTH } from './shellClasses';

/** The signed-in screens, downloaded only once someone signs in. */
const App = lazy(() => import('./App').then((module) => ({ default: module.App })));

/**
 * The website for a signed-out visitor. There is no data store, so nothing here
 * may read app data.
 */
function SignedOut() {
  const toSignIn = <Navigate to={LOGIN_PATH} replace />;
  return (
    <BrowserRouter>
      <Routes>
        {publicRoutes({
          shell: (
            <ShellFrame>
              <Outlet />
            </ShellFrame>
          ),
          login: <SignInPage />,
          children: (
            <>
              <Route path="patient/*" element={toSignIn} />
              <Route path="family/*" element={toSignIn} />
            </>
          ),
        })}
      </Routes>
    </BrowserRouter>
  );
}

/** Lets the app's session follow the account's. Signing out there signs out here. */
function sessionFor(accounts: Accounts, userId: string): SessionStorageLike {
  return {
    getItem: (key) => (key === SESSION_KEY ? userId : null),
    setItem: () => {},
    removeItem: () => void accounts.signOut(),
  };
}

function SignedIn({ backend, userId }: { backend: AccountBackend; userId: string }) {
  const [session, setSession] = useState<OpenSession>();
  const [failure, setFailure] = useState('');
  const [warning, setWarning] = useState(false);

  useEffect(() => {
    let current = true;
    backend
      .openSession(userId, (error) => {
        console.error('Could not sync with the server.', error);
        if (current) setWarning(true);
      })
      .then(
        (opened) => current && setSession(opened),
        (error: { message?: string }) => current && setFailure(error.message ?? 'Unknown error'),
      );
    return () => {
      current = false;
    };
  }, [backend, userId]);

  if (!session) {
    return (
      <main className={SHELL_MAIN}>
        {failure ? (
          <Page title="Could not load your data" description={failure}>
            <Button onClick={() => window.location.reload()}>Try again</Button>
            <Button variant="secondary" onClick={() => void backend.accounts.signOut()}>
              Sign out
            </Button>
          </Page>
        ) : (
          <p role="status">Loading…</p>
        )}
      </main>
    );
  }

  return (
    <FamilyLinksContext.Provider value={session.family}>
      {warning && (
        <div
          className="border-b border-warning-foreground/40 bg-warning py-3 text-warning-foreground"
          role="alert"
        >
          <div className={`${SHELL_WIDTH} flex flex-wrap items-center gap-3`}>
            Could not sync with the server. A recent change may have been undone.
            <Button variant="secondary" onClick={() => setWarning(false)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}
      <Suspense fallback={<p role="status">Loading…</p>}>
        <App store={session.store} sessionStorage={sessionFor(backend.accounts, userId)} />
      </Suspense>
    </FamilyLinksContext.Provider>
  );
}

function WithAccounts({ backend }: { backend: AccountBackend }) {
  /** `undefined` until it is known whether someone is signed in. */
  const [userId, setUserId] = useState<string | null>();

  useEffect(() => backend.accounts.onSessionChange(setUserId), [backend]);

  // Signing in or out leads to another screen, which starts at its top.
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [userId]);

  if (userId === undefined) return <p role="status">Loading…</p>;
  if (userId === null) return <SignedOut />;
  return <SignedIn key={userId} backend={backend} userId={userId} />;
}

/** `backend` must be the same object between renders; `null` means not set up. */
export function AccountsApp({ backend }: { backend: AccountBackend | null }) {
  return (
    <AccountsContext.Provider value={backend?.accounts ?? null}>
      {backend ? <WithAccounts backend={backend} /> : <SignedOut />}
    </AccountsContext.Provider>
  );
}
