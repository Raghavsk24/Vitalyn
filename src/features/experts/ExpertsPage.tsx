import { Link } from 'react-router';
import { PATIENT_EXPERTS_PATH } from '@/app/paths';
import { Page } from '@/components';
import { Doctor } from './Doctor';
import { EXPERTS } from './experts';

/** Patient: one doctor for each health topic. Shown at `/patient/experts`. */
export function ExpertsPage() {
  return (
    <Page title="Health Experts" quiet>
      <ul aria-label="Experts" className="m-0 grid list-none grid-cols-2 gap-5 p-0 lg:grid-cols-4">
        {EXPERTS.map((expert) => (
          <li key={expert.id}>
            <Link
              to={`${PATIENT_EXPERTS_PATH}/${expert.id}`}
              className="flex h-full flex-col items-center gap-3 rounded-3xl border bg-card/90 p-4 text-center shadow-soft transition-transform hover:-translate-y-1 hover:border-green"
            >
              <Doctor expertId={expert.id} className="h-auto w-full max-w-48" />
              <strong className="leading-tight">{expert.name}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
