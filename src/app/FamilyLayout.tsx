import { Outlet } from 'react-router';
import { usePatient } from '@/data';
import { AlertsBanner } from '@/features/alerts';
import { LinkPatientPage } from '@/features/auth';
import { FamilyDashboardPage } from '@/features/family';
import { HealthSection } from '@/features/health';
import { SectionTabs } from './SectionTabs';

const TABS = [
  { to: '/family', label: 'Dashboard', end: true },
  { to: '/family/medications', label: 'Medications' },
  { to: '/family/alerts', label: 'Alerts' },
];

export function FamilyLayout() {
  // Without a patient there is nothing for the family screens to show.
  if (!usePatient()) return <LinkPatientPage />;
  return (
    <div className="flex flex-col gap-4">
      <SectionTabs label="Family" tabs={TABS} />
      <Outlet />
    </div>
  );
}

export function FamilyDashboardRoute() {
  return (
    <>
      <AlertsBanner />
      <FamilyDashboardPage />
      <HealthSection />
    </>
  );
}
