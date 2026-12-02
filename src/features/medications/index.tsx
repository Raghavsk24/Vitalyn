import { Page, Placeholder } from '../../ui';

export { MedicationsRuntime } from './MedicationsRuntime';

/** Family: manage the medication schedule. Shown at `/family/medications`. */
export function MedicationsPage() {
  return (
    <Page title="Medications">
      <Placeholder title="Medication schedule">
        <p>Adding and editing medications will appear here.</p>
      </Placeholder>
    </Page>
  );
}
