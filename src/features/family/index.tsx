import { useNow, usePatient } from '../../data';
import { Card, Page, StatusBadge } from '@/components';
import { AdherenceCard } from './AdherenceCard';
import { CheckInsCard } from './CheckInsCard';
import { TodayCard } from './TodayCard';

/** How often due states and the current date are re-read; data changes show at once. */
const CLOCK_INTERVAL_MS = 15_000;

/** Family: dashboard. Shown at `/family`, below the alerts banner. */
export function FamilyDashboardPage() {
  const patient = usePatient();
  const now = useNow(CLOCK_INTERVAL_MS);
  if (!patient) {
    return (
      <Page title="Family dashboard">
        <p className="m-0">No patient is linked to this account.</p>
      </Page>
    );
  }
  return (
    <Page title="Family dashboard" description={`Following ${patient.name}.`}>
      <div className="flex flex-col gap-2 rounded-lg border bg-muted p-3">
        <p className="m-0 flex flex-wrap items-center gap-2">
          <StatusBadge tone="info">Your records</StatusBadge>
          <span>Medicines and check-ins as recorded in Vitalyn.</span>
        </p>
        <p className="m-0 text-sm text-muted-foreground">
          "Marked taken" means the patient tapped it in Vitalyn. It does not confirm that any
          medicine was swallowed.
        </p>
        <p className="m-0 text-sm">
          <a className="inline-flex min-h-8 items-center underline" href="#health">
            Go to health and conversations (sample data)
          </a>
        </p>
      </div>
      <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
        <TodayCard now={now} />
        <AdherenceCard now={now} />
      </div>
      <CheckInsCard now={now} />
      <Card title="3D-printed pill organizer">
        <p>
          A plain printed weekly tray with a phone stand. It has no lock, sensors or electronics, so
          it cannot tell whether a pill was taken out.
        </p>
      </Card>
    </Page>
  );
}
