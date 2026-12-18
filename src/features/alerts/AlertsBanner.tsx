import { useAppData } from '../../data';
import { Card } from '@/components';
import { AlertDetails, compareByAge } from './AlertDetails';

/** Mounted above the family dashboard: the alerts nobody has acknowledged. */
export function AlertsBanner() {
  const { alerts } = useAppData();
  // Red flags first.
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
          <ul className="flex list-none flex-col divide-y divide-input p-0">
            {open.map((alert) => (
              <li key={alert.id} className="py-2 first:pt-0 last:pb-0">
                <AlertDetails alert={alert} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
