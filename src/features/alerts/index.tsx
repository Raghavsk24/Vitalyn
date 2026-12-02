import { Page, Placeholder } from '../../ui';

/** Family: alert list. Shown at `/family/alerts`. */
export function AlertsPage() {
  return (
    <Page title="Alerts">
      <Placeholder title="Alerts and phone calls">
        <p>Missed doses and check-ins that need attention will appear here.</p>
      </Placeholder>
    </Page>
  );
}

/** Mounted above the family dashboard. Renders nothing until alerts are built. */
export function AlertsBanner() {
  return null;
}

/**
 * Mounted once at the app root while anyone (patient or family) is signed in;
 * renders nothing. The place to watch for missed doses and red flags.
 */
export function AlertsRuntime() {
  return null;
}
