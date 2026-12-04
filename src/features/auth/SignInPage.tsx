import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { FORGOT_PASSWORD_PATH } from '@/app/paths';
import { Button } from '@/components/ui/button';
import { AccountError, useAccounts, type Accounts } from '@/data';
import { AuthCard } from './AuthCard';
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
    <AuthCard
      title="Sign in to Vitalyn"
      tabTitle="Sign in"
      description="Use your email and password."
      current="/login"
    >
      <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)}>
        <TextField label="Email" name="email" type="email" autoComplete="username" required />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <Link to={FORGOT_PASSWORD_PATH} className={`${TEXT_LINK} -my-2 self-end`}>
          Forgot password?
        </Link>
        <FormError>{error}</FormError>
        <Button type="submit" variant="success" className={WIDE_BUTTON} disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in with Email'}
        </Button>
      </form>
      {unconfirmed && (
        <ResendConfirmation key={unconfirmed} accounts={accounts} email={unconfirmed} />
      )}
    </AuthCard>
  );
}

/** Shown at `/login`. Needs a router but no data. */
export function SignInPage() {
  const accounts = useAccounts();
  return accounts ? (
    <SignInForm accounts={accounts} />
  ) : (
    <NotSetUp title="Sign in to Vitalyn" tabTitle="Sign in" />
  );
}
