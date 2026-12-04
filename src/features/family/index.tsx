import { useNow, usePatient } from '../../data';
import { Page } from '@/components';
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
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <TodayCard now={now} />
        <AdherenceCard now={now} />
      </div>
      <CheckInsCard now={now} />
    </Page>
  );
}
