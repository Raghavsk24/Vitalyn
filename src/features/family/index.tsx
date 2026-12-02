import { usePatient } from '../../data';
import { Page, Placeholder } from '../../ui';

/** Family: dashboard. Shown at `/family`, below the alerts banner. */
export function FamilyDashboardPage() {
  const patient = usePatient();
  return (
    <Page title="Family dashboard" description={patient ? `Following ${patient.name}.` : undefined}>
      <Placeholder title="Doses and check-ins">
        <p>Today's doses, adherence and recent check-ins will appear here.</p>
      </Placeholder>
    </Page>
  );
}
