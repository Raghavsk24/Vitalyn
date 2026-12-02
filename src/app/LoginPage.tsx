import { useNavigate } from 'react-router';
import { useAppData, useSession, type Role, type User } from '../data';
import { Button, Card, Page } from '../ui';
import { HOME_PATH } from './paths';

const ROLE_LABEL: Record<Role, string> = {
  patient: 'Patient',
  family: 'Family member',
};

export function LoginPage() {
  const { users } = useAppData();
  const { signIn } = useSession();
  const navigate = useNavigate();

  const enter = (user: User) => {
    signIn(user.id);
    navigate(HOME_PATH[user.role]);
  };

  return (
    <Page
      title="Sign in"
      description="This is a mock sign-in. Pick a made-up person; there are no passwords."
    >
      {users.map((user) => (
        <Card key={user.id} title={user.name}>
          <p className="muted">{ROLE_LABEL[user.role]}</p>
          <Button block onClick={() => enter(user)}>
            Continue as {user.name}
          </Button>
        </Card>
      ))}
      <p className="muted">
        To watch both sides at once, open a second tab and sign in as the other person.
      </p>
    </Page>
  );
}
