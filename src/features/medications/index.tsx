import { useAppData, useNow } from '../../data';
import { Page, Placeholder } from '../../ui';
import './medications.css';
import { WeekGrid } from './WeekGrid';

export { MedicationsRuntime } from './MedicationsRuntime';

/** Family: manage the medication schedule. Shown at `/family/medications`. */
export function MedicationsPage() {
  const { doses } = useAppData();
  const now = useNow(30_000);
  return (
    <Page title="Medications">
      <WeekGrid doses={doses} now={now} />
      <Placeholder title="Medication schedule">
        <p>Adding and editing medications will appear here.</p>
      </Placeholder>
    </Page>
  );
}
