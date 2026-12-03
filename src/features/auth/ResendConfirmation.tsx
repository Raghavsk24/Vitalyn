import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Accounts } from '@/data';
import { FormError, messageOf, WIDE_BUTTON } from './fields';

export function ResendConfirmation({ accounts, email }: { accounts: Accounts; email: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  const resend = async () => {
    setState('sending');
    setError('');
    try {
      await accounts.resendConfirmation(email);
      setState('sent');
    } catch (failure) {
      setError(messageOf(failure));
      setState('idle');
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="outline"
        className={WIDE_BUTTON}
        disabled={state !== 'idle'}
        onClick={() => void resend()}
      >
        Send the confirmation email again
      </Button>
      <p role="status" className="m-0 empty:hidden">
        {state === 'sent' ? 'Sent. It can take a few minutes to arrive.' : ''}
      </p>
      <FormError>{error}</FormError>
    </div>
  );
}
