import { useContext, useId, useState, type FormEvent } from 'react';
import { Button, Card } from '@/components';
import { Input } from '@/components/ui/input';
import { FamilyLinksContext, normalizePhone, useCurrentUser, type FamilyLinks } from '@/data';

function PhoneForm({ links, saved }: { links: FamilyLinks; saved: string | undefined }) {
  const id = useId();
  const [number, setNumber] = useState(saved ?? '');
  const [agreed, setAgreed] = useState(false);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const keep = async (phone: string | null) => {
    setBusy(true);
    setProblem('');
    try {
      await links.setPhone(phone);
      setAgreed(false);
      setNumber(phone ?? '');
    } catch (error) {
      console.error('The phone number could not be saved.', error);
      setProblem('That did not save. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const phone = normalizePhone(number);
    if (!phone) setProblem('Start with + and the country code, for example +1 217 555 0100.');
    else if (!agreed) setProblem('Tick the box to agree first.');
    else void keep(phone);
  };

  return (
    <Card title="Your phone number">
      <p>
        {saved ? (
          <>
            Saved: <strong>{saved}</strong>. The patient can see it and call you.
          </>
        ) : (
          'Add it so the patient can call you from their screen.'
        )}
      </p>
      <form className="flex max-w-md flex-col items-start gap-2" onSubmit={submit} noValidate>
        <label htmlFor={id} className="font-medium">
          Phone number
        </label>
        <Input
          id={id}
          type="tel"
          autoComplete="tel"
          aria-describedby={problem ? `${id}-problem` : undefined}
          value={number}
          onChange={(event) => {
            setNumber(event.target.value);
            setProblem('');
          }}
        />
        <label className="flex min-h-12 items-center gap-2">
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-navy"
            checked={agreed}
            onChange={(event) => {
              setAgreed(event.target.checked);
              setProblem('');
            }}
          />
          I agree that the patient sees this number and that alerts may call it once calls work.
        </label>
        {problem && (
          <p id={`${id}-problem`} role="alert" className="text-destructive">
            {problem}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}>
            Save number
          </Button>
          {saved && (
            <Button variant="secondary" disabled={busy} onClick={() => void keep(null)}>
              Remove number
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}

/** For a signed-in family member; nothing for anyone else. */
export function PhoneCard() {
  const links = useContext(FamilyLinksContext);
  const user = useCurrentUser();
  if (!links || user?.role !== 'family') return null;
  return <PhoneForm links={links} saved={user.phone} />;
}
