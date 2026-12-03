import { Link, Outlet } from 'react-router';
import { useAppData } from '@/data';
import { PatientPage } from '@/features/patient';
import { PATIENT_FAMILY_PATH } from './paths';
import { SectionTabs } from './SectionTabs';

const TABS = [
  { to: '/patient', label: 'My medicine', end: true },
  { to: PATIENT_FAMILY_PATH, label: 'My family' },
];

export function PatientLayout() {
  // The patient view is used on a phone: one column, as wide as the screens in it.
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <SectionTabs label="Patient" tabs={TABS} />
      <Outlet />
    </div>
  );
}

/** The patient's screen, with a pointer to inviting family until someone is linked. */
export function PatientHomeRoute() {
  const hasFamily = useAppData().users.some((user) => user.role === 'family');
  return (
    <div className="flex flex-col gap-4">
      <PatientPage />
      {!hasFamily && (
        <div className="rounded-md border bg-muted px-3 pt-3">
          <p className="m-0">
            No family member is linked yet. Family can add your medicines and see how you are doing.
          </p>
          <Link className="inline-flex min-h-12 items-center underline" to={PATIENT_FAMILY_PATH}>
            Invite family
          </Link>
        </div>
      )}
    </div>
  );
}
