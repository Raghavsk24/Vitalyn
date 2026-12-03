import { useAppData } from '../../data';
import { ButtonLink, Card } from '@/components';
import { AlertDetails, compareByAge } from './AlertDetails';
import './alerts.css';

/** How many alerts the dashboard lists before pointing to the alerts page. */
export const BANNER_LIMIT = 3;

/** Mounted above the family dashboard: the alerts nobody has acknowledged. */
export function AlertsBanner() {
  const { alerts } = useAppData();
  // Red flags first, so the limit never hides one behind missed doses.
  const open = alerts
    .filter((alert) => !alert.acknowledgedAt)
    .sort(
      (a, b) => Number(b.type === 'red_flag') - Number(a.type === 'red_flag') || compareByAge(a, b),
    );
  const count = open.length;
  const title = count === 1 ? '1 alert needs attention' : `${count} alerts need attention`;

  return (
    <>
      {/* Always present, so screen readers announce an alert that arrives later. */}
      <p role="status" className="visually-hidden">
        {count > 0 ? title : ''}
      </p>
      {count > 0 && (
        <Card title={title} tone="danger">
          <p>Phone calls are mocked: no real call is placed.</p>
          <ul className="alert-list alert-list--divided">
            {open.slice(0, BANNER_LIMIT).map((alert) => (
              <li key={alert.id}>
                <AlertDetails alert={alert} />
              </li>
            ))}
          </ul>
          {count > BANNER_LIMIT && (
            <p>
              <ButtonLink to="/family/alerts" variant="secondary">
                View all {count} alerts
              </ButtonLink>
            </p>
          )}
        </Card>
      )}
    </>
  );
}
