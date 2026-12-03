import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Page } from '@/components';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AccountError, useAccounts, type Accounts } from '@/data';
import { FormError, messageOf, TEXT_LINK, TextField, WIDE_BUTTON } from './fields';
import { NotSetUp } from './NotSetUp';
import { ResendConfirmation } from './ResendConfirmation';

/** A confirmation link that failed comes back with the reason in the address. */
function linkFailure(): string {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return params.has('error_description') || params.has('error_code')
    ? 'That email link did not work: it may have expired or been used already. Try signing in.'
    : '';
}

function SignInForm({ accounts }: { accounts: Accounts }) {
  const [error, setError] = useState(linkFailure);
  const [unconfirmed, setUnconfirmed] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email')).trim();
    setBusy(true);
    setError('');
    setUnconfirmed('');
    try {
      await accounts.signIn(email, String(form.get('password')));
    } catch (failure) {
      setError(messageOf(failure));
      if (failure instanceof AccountError && failure.code === 'email_not_confirmed') {
        setUnconfirmed(email);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title="Sign in">
      <Card className="max-w-md">
        <CardContent className="flex flex-col gap-4">
          <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)}>
            <TextField label="Email" name="email" type="email" autoComplete="username" required />
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
            <FormError>{error}</FormError>
            <Button type="submit" className={WIDE_BUTTON} disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
          {unconfirmed && (
            <ResendConfirmation key={unconfirmed} accounts={accounts} email={unconfirmed} />
          )}
        </CardContent>
      </Card>
      <p>
        New to Vitalyn?{' '}
        <Link className={TEXT_LINK} to="/signup">
          Create an account
        </Link>
      </p>
    </Page>
  );
}

/** Shown at `/login`. Needs a router but no data. */
export function SignInPage() {
  const accounts = useAccounts();
  return accounts ? <SignInForm accounts={accounts} /> : <NotSetUp title="Sign in" />;
}
