import { useAppData, useStore } from '../../data';
import { ButtonLink, Card } from '@/components';
import { AlertDetails, compareByAge } from './AlertDetails';

/** How many alerts the dashboard lists before pointing to the alerts page. */
export const BANNER_LIMIT = 3;

/** Mounted above the family dashboard: the alerts nobody has acknowledged. */
export function AlertsBanner() {
  const { alerts } = useAppData();
  const { remote } = useStore();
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
      <p role="status" className="sr-only">
        {count > 0 ? title : ''}
      </p>
      {count > 0 && (
        <Card title={title} tone="danger" className="mb-4">
          <p className="text-sm">
            {remote
              ? 'Phone calls are not connected: nobody is called.'
              : 'Phone calls are mocked: no real call is placed.'}
          </p>
          <ul className="mb-3 flex list-none flex-col divide-y divide-input p-0">
            {open.slice(0, BANNER_LIMIT).map((alert) => (
              <li key={alert.id} className="py-2 first:pt-0 last:pb-0">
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
