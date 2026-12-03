/** The website running on Supabase: real sign-in, then the app on a remote store. */
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useState, type FormEvent } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router';
import { SESSION_KEY, type SessionStorageLike } from '../../data';
import { createSupabaseRemote } from '../../data/supabase/remote';
import { createRemoteStore, type RemoteStore } from '../../data/supabase/store';
import { Button, Card, Page } from '@/components';
import { App } from '../App';
import { ShellFrame } from '../AppShell';
import { LOGIN_PATH } from '../paths';
import { publicRoutes } from '../publicRoutes';
import { SHELL_MAIN, SHELL_WIDTH } from '../shellClasses';
import './database.css';

function SignIn({ client }: { client: SupabaseClient }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    const result = await client.auth.signInWithPassword({
      email: String(form.get('email')),
      password: String(form.get('password')),
    });
    setBusy(false);
    if (result.error) setError(result.error.message);
  };

  return (
    <Page title="Sign in" description="Use a made-up prototype account.">
      <Card>
        <form className="signin" onSubmit={submit}>
          <label>
            Email
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          {error && <p role="alert">{error}</p>}
          <Button block type="submit" disabled={busy}>
            Sign in
          </Button>
        </form>
      </Card>
    </Page>
  );
}

/**
 * The website for a signed-out visitor: the public pages and the sign-in. There
 * is no data store yet, so nothing here may read app data.
 */
function SignedOut({ client }: { client: SupabaseClient }) {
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
          login: <SignIn client={client} />,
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

/** Lets the app's session follow the Supabase one. Signing out there signs out here. */
function sessionFor(client: SupabaseClient, userId: string): SessionStorageLike {
  return {
    getItem: (key) => (key === SESSION_KEY ? userId : null),
    setItem: () => {},
    removeItem: () => void client.auth.signOut({ scope: 'local' }),
  };
}

function SignedIn({ client, userId }: { client: SupabaseClient; userId: string }) {
  const [store, setStore] = useState<RemoteStore>();
  const [failure, setFailure] = useState('');
  const [warning, setWarning] = useState(false);

  useEffect(() => {
    let current = true;
    createRemoteStore(createSupabaseRemote(client, userId), (error) => {
      console.error('Could not sync with the server.', error);
      if (current) setWarning(true);
    }).then(
      (created) => current && setStore(created),
      (error: { message?: string }) => current && setFailure(error.message ?? 'Unknown error'),
    );
    return () => {
      current = false;
    };
  }, [client, userId]);

  if (!store) {
    return (
      <main className={SHELL_MAIN}>
        {failure ? (
          <Page title="Could not load your data" description={failure}>
            <Button onClick={() => window.location.reload()}>Try again</Button>
            <Button
              variant="secondary"
              onClick={() => void client.auth.signOut({ scope: 'local' })}
            >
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
    <>
      {warning && (
        <div
          className="sync-warning border-b border-warning-foreground/40 bg-warning text-warning-foreground"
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
      <App store={store} sessionStorage={sessionFor(client, userId)} />
    </>
  );
}

export function DatabaseApp({ client }: { client: SupabaseClient }) {
  const [session, setSession] = useState<Session | null>();

  useEffect(() => {
    const { data } = client.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, [client]);

  if (session === undefined) return <p role="status">Loading…</p>;
  if (!session) return <SignedOut client={client} />;
  return <SignedIn key={session.user.id} client={client} userId={session.user.id} />;
}
