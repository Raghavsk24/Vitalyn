import { useNow, usePatient } from '../../data';
import { Page, Placeholder } from '@/components';
import { AdherenceCard } from './AdherenceCard';
import { CheckInsCard } from './CheckInsCard';
import { TodayCard } from './TodayCard';
import './family.css';

/** How often due states and the current date are re-read; data changes show at once. */
const CLOCK_INTERVAL_MS = 15_000;

/** Family: dashboard. Shown at `/family`, below the alerts banner. */
export function FamilyDashboardPage() {
  const patient = usePatient();
  const now = useNow(CLOCK_INTERVAL_MS);
  if (!patient) {
    return (
      <Page title="Family dashboard">
        <p>No patient is linked to this account.</p>
      </Page>
    );
  }
  return (
    <Page title="Family dashboard" description={`Following ${patient.name}.`}>
      <p>
        "Marked taken" means the patient tapped it in Vitalyn. It does not confirm that any medicine
        was swallowed.
      </p>
      <div className="family-grid">
        <TodayCard now={now} />
        <AdherenceCard now={now} />
      </div>
      <CheckInsCard now={now} />
      <div className="family-grid">
        <Placeholder title="Health data">
          <p>
            Nothing is connected. Vitalyn does not read Apple Health or any other source yet, and
            shows no health readings.
          </p>
        </Placeholder>
        <Placeholder title="3D-printed pill organizer">
          <p>
            There is no design file or printed organizer yet. It will not lock medicine or sense
            whether a pill was taken out.
          </p>
        </Placeholder>
      </div>
    </Page>
  );
}
