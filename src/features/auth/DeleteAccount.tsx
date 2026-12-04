import { useContext, useState } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { FamilyLinksContext } from '@/data';
import { clearProfile } from '@/features/profile/profile';
import { FormError, messageOf } from './fields';

export interface DeleteAccountDialogProps {
  userId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Asks before deleting the signed-in account. Nothing for a visitor. */
export function DeleteAccountDialog({ userId, open, onOpenChange }: DeleteAccountDialogProps) {
  const links = useContext(FamilyLinksContext);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!links) return null;

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await links.deleteAccount();
      await clearProfile(userId);
      toast.success('Your account was deleted.');
    } catch (failure) {
      setError(messageOf(failure));
      setBusy(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            This cannot be undone. A patient account takes its medicines, doses, check-ins and alerts
            with it. A family account loses its link; the patient's records stay.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <FormError>{error}</FormError>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-12">Keep my account</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            className="min-h-12"
            disabled={busy}
            onClick={() => void remove()}
          >
            Delete forever
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
