import { useAppData, useStore } from '../../data';
import { Button, Card, Page } from '@/components';
import { AlertDetails, ALERT_TYPES, compareByAge } from './AlertDetails';
import { CALL_MESSAGE, findRecipient } from './caller';
import { PhoneCard } from './PhoneCard';

/** The grace periods a family can choose, in minutes. */
const GRACE_CHOICES = [
  { minutes: 30, label: '30 minutes' },
  { minutes: 60, label: '60 minutes (usual)' },
  { minutes: 120, label: '2 hours' },
];

function CallCard() {
  const { remote } = useStore();
  const { users, settings } = useAppData();
  const recipient = findRecipient(users);
  if (remote) {
    return (
      <Card title="Phone calls" tone="info">
        <p>
          <strong>Phone calls are not connected: nobody is called.</strong> Check this page for new
          alerts. Vitalyn cannot contact emergency services.
        </p>
      </Card>
    );
  }
  return (
    <Card title="Phone calls" tone="info">
      <p>
        <strong>Phone calls are mocked: no real call is placed.</strong>
      </p>
      <p>
        {recipient
          ? `A live call would go to ${recipient.name} (${recipient.phone}) and say:`
          : 'No family member has added a phone number, so no call is attempted. A call would say:'}
      </p>
      <blockquote className="mx-0 mb-3 rounded-r-md border-l-4 border-info-foreground bg-card px-3 py-2 text-foreground">
        {CALL_MESSAGE}
      </blockquote>
      <p className="text-sm">
        Each alert gets at most one call, with at least {settings.callCooldownMinutes} minutes
        between calls. A red flag only waits for an earlier red-flag call. Vitalyn cannot contact
        emergency services.
      </p>
    </Card>
  );
}

function GracePeriodCard() {
  const store = useStore();
  const { graceMinutes } = useAppData().settings;
  return (
    <Card title="Grace period">
      <p>
        A dose counts as missed when it is not marked taken or skipped within{' '}
        <strong>{graceMinutes} minutes</strong> of being due.{' '}
        {store.remote
          ? 'The server checks this every minute.'
          : 'This is checked only while Vitalyn is open and signed in.'}
      </p>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Grace period">
        {GRACE_CHOICES.map((choice) => (
          <Button
            key={choice.minutes}
            variant={graceMinutes === choice.minutes ? 'primary' : 'secondary'}
            aria-pressed={graceMinutes === choice.minutes}
            onClick={() =>
              store.update((draft) => {
                draft.settings.graceMinutes = choice.minutes;
              })
            }
          >
            {choice.label}
          </Button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Shortening it can mark waiting doses missed right away. Lengthening it does not undo a missed
        dose.
      </p>
    </Card>
  );
}

function History() {
  const { alerts } = useAppData();
  const newestFirst = [...alerts].sort(compareByAge);
  return (
    <section className="flex flex-col gap-2" aria-labelledby="alert-history">
      <h2 id="alert-history" className="m-0">
        History
      </h2>
      {newestFirst.length === 0 ? (
        <p className="m-0">No alerts yet.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {newestFirst.map((alert) => (
            <li key={alert.id}>
              <Card tone={alert.acknowledgedAt ? 'neutral' : ALERT_TYPES[alert.type].tone}>
                <AlertDetails alert={alert} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Family: alert list. Shown at `/family/alerts`. */
export function AlertsPage() {
  return (
    <Page title="Alerts" description="Missed doses and check-ins that need attention.">
      <History />
      <PhoneCard />
      <CallCard />
      <GracePeriodCard />
    </Page>
  );
}
