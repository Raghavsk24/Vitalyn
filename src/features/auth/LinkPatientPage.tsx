import { useState, type FormEvent } from 'react';
import { Page } from '@/components';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  formatInviteCode,
  INVITE_CODE_LENGTH,
  INVITE_LIFETIME_MINUTES,
  normalizeInviteCode,
  useFamilyLinks,
  type RedeemOutcome,
} from '@/data';
import { FormError, messageOf, TextField, WIDE_BUTTON } from './fields';

const REFUSALS: Record<Exclude<RedeemOutcome, 'linked'>, string> = {
  invalid_code:
    'That code did not work. It may be mistyped, expired, already used or replaced by a newer one. Ask for a new code.',
  too_many_attempts:
    'Too many codes that did not work. Wait an hour, then try again. After 20 in a day, wait until tomorrow.',
  already_linked: 'This account is already linked to a patient. Reload the page.',
  not_family: 'Only a family member account can use an invite code.',
};

/** What a family member sees until they are linked to a patient. */
export function LinkPatientPage() {
  const links = useFamilyLinks();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = normalizeInviteCode(String(new FormData(event.currentTarget).get('code')));
    if (code.length !== INVITE_CODE_LENGTH) {
      setError(`Enter all ${INVITE_CODE_LENGTH} characters of the code.`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      // On success the app replaces this screen with the dashboard.
      const outcome = await links.redeemInvite(code);
      if (outcome !== 'linked') setError(REFUSALS[outcome]);
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page
      title="Link to a patient"
      description="Your account is not linked to anyone, so there is nothing to show yet."
    >
      <Card className="max-w-xl">
        <CardContent className="flex flex-col gap-4">
          <ol className="m-0 flex list-decimal flex-col gap-1 pl-5">
            <li>
              Ask the person you care for to sign in to Vitalyn with their patient account. If they
              do not have one, they can create it and choose "I am the patient".
            </li>
            <li>On their screen they open "My family" and choose "Create invite code".</li>
            <li>Enter the code here within {INVITE_LIFETIME_MINUTES} minutes. It works once.</li>
          </ol>
          <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)}>
            <TextField
              label="Invite code"
              name="code"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={20}
              placeholder={formatInviteCode('X'.repeat(INVITE_CODE_LENGTH))}
              required
            />
            <FormError>{error}</FormError>
            <Button type="submit" className={WIDE_BUTTON} disabled={busy}>
              {busy ? 'Checking…' : 'Link to patient'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </Page>
  );
}
