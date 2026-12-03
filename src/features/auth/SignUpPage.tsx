import { Link } from 'react-router';
import { Page, Placeholder } from '@/components';

/** Shown at `/signup`, inside the app shell. */
export function SignUpPage() {
  return (
    <Page title="Create an account">
      <Placeholder title="Sign up">
        <p>You cannot create an account on this website yet.</p>
      </Placeholder>
      <p>
        <Link to="/login">Go to sign in</Link>
      </p>
    </Page>
  );
}
