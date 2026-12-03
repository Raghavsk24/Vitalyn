import { useCallback, useEffect, useState } from 'react';
import { Page } from '@/components';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  formatDate,
  formatInviteCode,
  formatTime,
  INVITE_LIFETIME_MINUTES,
  toLocalDateString,
  useAppData,
  useFamilyLinks,
  useNow,
  type Invite,
  type LinkedFamily,
} from '@/data';
import { FormError, messageOf, WIDE_BUTTON } from './fields';

/** The linked family, read again whenever the app's list of people changes. */
function useLinkedFamily() {
  const links = useFamilyLinks();
  const { users } = useAppData();
  const known = users
    .filter((user) => user.role === 'family')
    .map((user) => user.id)
    .sort()
    .join();
  const [family, setFamily] = useState<LinkedFamily[]>();
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    links.listFamily().then(
      (list) => {
        if (!current) return;
        setFamily(list);
        setError('');
      },
      (failure) => current && setError(messageOf(failure)),
    );
    return () => {
      current = false;
    };
  }, [links, known, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  return { family, error, reload };
}

function InviteCard({ family }: { family: LinkedFamily[] | undefined }) {
  const links = useFamilyLinks();
  const now = useNow(5_000);
  /** `members` is who was linked when the code was made. */
  const [invite, setInvite] = useState<Invite & { members: string[] }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const used = !!invite && !!family?.some((member) => !invite.members.includes(member.id));
  // Removing someone cancels any open code.
  const cancelled =
    !!invite && !!family && invite.members.some((id) => !family.some((member) => member.id === id));
  const expired = !!invite && Date.parse(invite.expiresAt) <= now.getTime();
  const open = invite && !used && !cancelled && !expired ? invite : undefined;

  const attempt = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  };

  const create = () =>
    attempt(async () => {
      const members = (family ?? []).map((member) => member.id);
      setInvite({ ...(await links.createInvite()), members });
    });

  const cancel = () =>
    attempt(async () => {
      await links.cancelInvite();
      setInvite(undefined);
    });

  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <h2 className="m-0">Invite a family member</h2>
        <p className="m-0">
          Make a code and give it to one family member. It works once, for{' '}
          {INVITE_LIFETIME_MINUTES} minutes. Whoever uses it can see your medicines, check-ins and
          alerts and can change your medicines, so give it only to someone you trust.
        </p>
        <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
          {used && <p className="m-0">Your code was used. Check the list below.</p>}
          {!used && cancelled && (
            <p className="m-0">Removing someone cancelled your code. Create a new one.</p>
          )}
          {!used && !cancelled && expired && <p className="m-0">That code has expired.</p>}
          {open && (
            <div className="rounded-md border border-primary bg-accent p-3 text-center">
              <p className="m-0">Your invite code</p>
              <p
                data-testid="invite-code"
                className="m-0 font-mono text-2xl font-bold tracking-wider break-all select-all"
              >
                {formatInviteCode(open.code)}
              </p>
              <p className="m-0">
                Works until {formatTime(open.expiresAt)}. It is not shown again after you leave this
                screen.
              </p>
            </div>
          )}
        </div>
        <FormError>{error}</FormError>
        <Button
          type="button"
          className={WIDE_BUTTON}
          disabled={busy || !family}
          onClick={() => void create()}
        >
          {open ? 'Create a new code' : 'Create invite code'}
        </Button>
        {open && (
          <Button
            type="button"
            variant="outline"
            className={WIDE_BUTTON}
            disabled={busy}
            onClick={() => void cancel()}
          >
            Cancel this code
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function Member({ member, onRemoved }: { member: LinkedFamily; onRemoved: () => void }) {
  const links = useFamilyLinks();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await links.removeFamily(member.id);
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
      onRemoved();
    }
  };

  return (
    <li className="flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
      <div>
        <strong className="break-words">{member.name}</strong>
        <div className="break-all">{member.email}</div>
        <div className="text-muted-foreground">
          Linked {formatDate(toLocalDateString(new Date(member.linkedAt)))}
        </div>
      </div>
      <FormError>{error}</FormError>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button type="button" variant="outline" className={WIDE_BUTTON} disabled={busy}>
            Remove {member.name}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="break-words">Remove {member.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They will no longer see your medicines, check-ins or alerts, or change your medicines.
              To link them again you would need to give them a new code.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-12">Keep</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="min-h-12"
              onClick={() => void remove()}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}

/** Patient: invite family, and see or remove who has access. */
export function FamilyAccessPage() {
  const { family, error, reload } = useLinkedFamily();
  return (
    <Page title="My family" description="You decide who can see your information.">
      <InviteCard family={family} />
      <Card>
        <CardContent className="flex flex-col gap-3">
          <h2 className="m-0">Who can see my information</h2>
          <FormError>{error}</FormError>
          {!family && !error && (
            <p role="status" className="m-0">
              Loading…
            </p>
          )}
          {family?.length === 0 && <p className="m-0">Nobody. No family member is linked.</p>}
          {family && family.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {family.map((member) => (
                <Member key={member.id} member={member} onRemoved={reload} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </Page>
  );
}
