import { Page, Placeholder } from '../../ui';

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

/**
 * Mounted once at the app root while anyone is signed in; renders nothing. A
 * place for schedule upkeep that must run on every screen, such as keeping the
 * coming days filled with doses.
 */
export function MedicationsRuntime() {
  return null;
}
