import { useContext, useState } from 'react';
import { toast } from 'sonner';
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
import { FamilyLinksContext } from '@/data';
import { FormError, messageOf } from './fields';

/** The delete button, for someone signed in; nothing for a visitor. */
export function DeleteAccount() {
  const links = useContext(FamilyLinksContext);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!links) return null;

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await links.deleteAccount();
      toast.success('Your account was deleted.');
    } catch (failure) {
      setError(messageOf(failure));
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <FormError>{error}</FormError>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button type="button" variant="destructive" className="min-h-12" disabled={busy}>
            Delete my account
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This cannot be undone. A patient account takes its medicines, doses, check-ins and
              alerts with it. A family account loses its link; the patient's records stay.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-12">Keep my account</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="min-h-12"
              onClick={() => void remove()}
            >
              Delete forever
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
