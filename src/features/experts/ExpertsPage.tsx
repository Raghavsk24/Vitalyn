import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { PATIENT_EXPERTS_PATH } from '@/app/paths';
import { Page, StatusBadge } from '@/components';
import { ExpertAvatar } from './ExpertAvatar';
import { EXPERTS } from './experts';

/** Patient: one card for each health expert. Shown at `/patient/experts`. */
export function ExpertsPage() {
  return (
    <Page
      title="Health Experts"
      description="Choose a topic. Experts offer general guidance and who to see. They do not diagnose."
    >
      <p className="m-0">
        <StatusBadge tone="info">Preview: the AI is not connected yet</StatusBadge>
      </p>
      <ul aria-label="Experts" className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-4">
        {EXPERTS.map((expert) => (
          <li key={expert.id}>
            <Link
              to={`${PATIENT_EXPERTS_PATH}/${expert.id}`}
              className="flex h-full flex-col gap-3 rounded-xl border bg-card p-4 text-sm transition-colors hover:bg-muted"
            >
              <span className="flex items-center gap-3">
                <ExpertAvatar expert={expert} />
                <span className="flex min-w-0 flex-col">
                  <strong className="text-base leading-tight">{expert.name}</strong>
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
