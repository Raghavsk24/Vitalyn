import { Link } from 'react-router';
import { Page } from '@/components';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { TEXT_LINK } from './fields';

/** Shown in place of the account screens when there is nowhere to keep accounts. */
export function NotSetUp({ title }: { title: string }) {
  return (
    <Page title={title}>
      <Alert variant="info">
        <AlertTitle>Accounts are not set up yet</AlertTitle>
        <AlertDescription>
          You cannot create an account or sign in on this website at the moment. Nothing you do here
          is saved.
        </AlertDescription>
      </Alert>
      <p>
        <Link className={TEXT_LINK} to="/">
          Back to the front page
        </Link>
      </p>
    </Page>
  );
}
