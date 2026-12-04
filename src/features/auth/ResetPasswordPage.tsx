import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { FORGOT_PASSWORD_PATH, LOGIN_PATH } from '@/app/paths';
import { Button } from '@/components/ui/button';
import { PASSWORD_MIN_LENGTH, useAccounts, type PasswordReset } from '@/data';
import { AuthCard } from './AuthCard';
import { FormError, messageOf, TEXT_LINK, TextField, WIDE_BUTTON } from './fields';

/** A link that expired or was used comes back with the reason in the address. */
function linkFailed(): boolean {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return params.has('error_description') || params.has('error_code');
}

/** `undefined` until known. A working link signs its account in. */
function useSignedIn() {
  const accounts = useAccounts();
  const [signedIn, setSignedIn] = useState<boolean>();
  useEffect(() => accounts?.onSessionChange((id) => setSignedIn(id !== null)), [accounts]);
  return accounts ? signedIn : false;
}

function NewPasswordForm({ reset }: { reset: PasswordReset }) {
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get('password'));
    if (password.length < PASSWORD_MIN_LENGTH) {
      setError(`Use at least ${PASSWORD_MIN_LENGTH} characters.`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await reset.setPassword(password);
      setDone(true);
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <>
        <p role="status" className="text-center">
          Your password was changed.
        </p>
        <Button asChild variant="success" className={WIDE_BUTTON}>
          <Link to={LOGIN_PATH}>Continue</Link>
        </Button>
      </>
    );
  }
  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)} noValidate>
      <TextField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        required
      />
      <FormError>{error}</FormError>
      <Button type="submit" variant="success" className={WIDE_BUTTON} disabled={busy}>
        {busy ? 'Saving…' : 'Set new password'}
      </Button>
    </form>
  );
}

/** Shown at `/reset-password`, where the emailed link leads. */
export function ResetPasswordPage() {
  const reset = useAccounts()?.passwordReset;
  const signedIn = useSignedIn();
  const [failed] = useState(linkFailed);
  return (
    <AuthCard title="Set a new password" tabTitle="Set a new password">
      {reset && signedIn && !failed ? (
        <NewPasswordForm reset={reset} />
      ) : signedIn === undefined ? (
        <p role="status" className="text-center">
          Loading…
        </p>
      ) : (
        <>
          <p className="text-center">
            This link does not work. It may have expired or been used already.
          </p>
          <Link to={FORGOT_PASSWORD_PATH} className={`${TEXT_LINK} justify-center`}>
            Send a new link
          </Link>
        </>
      )}
    </AuthCard>
  );
}
