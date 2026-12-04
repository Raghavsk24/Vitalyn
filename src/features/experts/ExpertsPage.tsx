import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { PATIENT_EXPERTS_PATH } from '@/app/paths';
import { Page } from '@/components';
import { ExpertAvatar } from './ExpertAvatar';
import { EXPERTS } from './experts';

/** Patient: one card for each health expert. Shown at `/patient/experts`. */
export function ExpertsPage() {
  return (
    <Page
      title="Health Experts"
      description="Choose a topic to talk through."
    >
      <ul aria-label="Experts" className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2">
        {EXPERTS.map((expert) => (
          <li key={expert.id}>
            <Link
              to={`${PATIENT_EXPERTS_PATH}/${expert.id}`}
              className="flex h-full flex-col gap-5 rounded-3xl border bg-card/90 p-7 shadow-soft transition-transform hover:-translate-y-1 hover:border-green"
            >
              <span className="flex items-center gap-3">
                <ExpertAvatar expert={expert} />
                <span className="flex min-w-0 flex-col">
                  <strong className="text-xl leading-tight">{expert.name}</strong>
                  <span className="text-sm text-muted-foreground">{expert.focus}</span>
                </span>
              </span>
              <span className="text-muted-foreground">{expert.summary}</span>
              <span className="mt-auto flex min-h-8 items-center justify-end gap-1 border-t pt-3 font-medium text-info-foreground">
                Open
                <ChevronRight aria-hidden="true" className="size-4" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
