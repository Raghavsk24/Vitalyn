import { dosesOn, formatTime, toLocalDateString, useAppData, useCurrentUser } from '../../data';
import { Card, Page, Placeholder, StatusBadge } from '../../ui';

/** Patient: check-in and dose guide. Shown at `/patient`. */
export function PatientPage() {
  const user = useCurrentUser();
  const doses = dosesOn(useAppData().doses, toLocalDateString());
  return (
    <Page title="My medicine today" description={user ? `Hello, ${user.name}.` : undefined}>
      <Card title="Today">
        {doses.length === 0 ? (
          <p>No doses today.</p>
        ) : (
          <ul>
            {doses.map((dose) => (
              <li key={dose.id}>
                {formatTime(dose.dueAt)} {dose.medicationName}{' '}
                <StatusBadge status={dose.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Placeholder title="Check-in and dose guide">
        <p>Checking in and marking doses will appear here.</p>
      </Placeholder>
    </Page>
  );
}
