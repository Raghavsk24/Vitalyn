import { Link } from 'react-router';
import { useAppData } from '@/data';
import { PatientPage } from '@/features/patient';
import { PATIENT_FAMILY_PATH } from './paths';

/** The patient's screen, with a pointer to inviting family until someone is linked. */
export function PatientHomeRoute() {
  const hasFamily = useAppData().users.some((user) => user.role === 'family');
  return (
    <div className="flex flex-col gap-3">
      <PatientPage />
      {!hasFamily && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-lg border bg-muted px-3 py-1 text-sm">
          <span>
            No family member is linked yet. Family can add your medicines and see how you are doing.
          </span>
          <Link
            className="inline-flex min-h-12 items-center font-medium underline md:min-h-8"
            to={PATIENT_FAMILY_PATH}
          >
            Invite family
          </Link>
        </div>
      )}
    </div>
  );
}
