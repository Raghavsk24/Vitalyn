import { Outlet } from 'react-router';
import { usePatient } from '@/data';
import { AlertsBanner, FamilySettings } from '@/features/alerts';
import { LinkPatientPage } from '@/features/auth';
import { FamilyDashboardPage } from '@/features/family';
import { HealthSection } from '@/features/health';

export function FamilyLayout() {
  // Without a patient there is nothing for the family screens to show.
  return usePatient() ? <Outlet /> : <LinkPatientPage />;
}

export function FamilyDashboardRoute() {
  return (
    <>
      <AlertsBanner />
      <FamilyDashboardPage />
      <HealthSection />
      <FamilySettings />
    </>
  );
}
