import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { LOGIN_PATH } from '@/app/paths';
import { Button } from '@/components/ui/button';
import { useAccounts, type PasswordReset } from '@/data';
import { AuthCard } from './AuthCard';
import { FormError, messageOf, TEXT_LINK, TextField, WIDE_BUTTON } from './fields';

function RequestForm({ reset }: { reset: PasswordReset }) {
  const [sentTo, setSentTo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email')).trim();
    if (!email) {
      setError('Enter your email address.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await reset.request(email);
      setSentTo(email);
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <p role="status" className="text-center">
        If an account uses <strong className="break-all">{sentTo}</strong>, a link to set a new
        password is on its way. Check your spam folder too.
      </p>
    );
  }
  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)} noValidate>
      <TextField label="Email" name="email" type="email" autoComplete="username" required />
      <FormError>{error}</FormError>
      <Button type="submit" variant="success" className={WIDE_BUTTON} disabled={busy}>
        {busy ? 'Sending…' : 'Email me a link'}
      </Button>
    </form>
  );
}

/** Shown at `/forgot-password`. Needs a router but no data. */
export function ForgotPasswordPage() {
  const reset = useAccounts()?.passwordReset;
  return (
    <AuthCard
      title="Reset your password"
      tabTitle="Reset your password"
      description="Enter the email you signed up with."
    >
      {reset ? (
        <RequestForm reset={reset} />
      ) : (
        <p className="text-center">
          Password reset is not available here, because this website cannot send email.
        </p>
      )}
      <Link to={LOGIN_PATH} className={`${TEXT_LINK} justify-center`}>
        Back to sign in
      </Link>
    </AuthCard>
  );
}
