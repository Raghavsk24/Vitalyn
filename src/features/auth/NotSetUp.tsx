import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AuthCard } from './AuthCard';

/** Shown in place of the account screens when there is nowhere to keep accounts. */
export function NotSetUp({ title, tabTitle }: { title: string; tabTitle: string }) {
  return (
    <AuthCard title={title} tabTitle={tabTitle}>
      <Alert variant="info">
        <AlertTitle>Accounts are not set up yet</AlertTitle>
        <AlertDescription>
          You cannot create an account or sign in on this website at the moment. Nothing you do here
          is saved.
        </AlertDescription>
      </Alert>
    </AuthCard>
  );
}
