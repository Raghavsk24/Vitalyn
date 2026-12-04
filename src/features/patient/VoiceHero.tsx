import { AudioLines, Mic } from 'lucide-react';
import { Link } from 'react-router';
import { PATIENT_EXPERTS_PATH } from '@/app/paths';
import { StatusBadge } from '@/components';
import { Button } from '@/components/ui/button';

/**
 * The voice agent at the center of the dashboard. A placeholder: the microphone
 * button is disabled and the page never asks for or uses the microphone.
 */
export function VoiceHero() {
  return (
    <section
      aria-labelledby="voice-title"
      className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border bg-card px-4 py-8 text-center"
    >
      <span
        aria-hidden="true"
        className="flex size-28 items-center justify-center rounded-full bg-green/15"
      >
        <span className="flex size-20 items-center justify-center rounded-full bg-green">
          <AudioLines className="size-9" />
        </span>
      </span>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <h2 id="voice-title" className="m-0">
          Talk to Vitalyn
        </h2>
        <StatusBadge tone="info">Coming soon</StatusBadge>
      </div>
      <p className="m-0 max-w-xs text-sm text-muted-foreground">
        Later you will be able to check in and describe a problem out loud. For now, this page does
        not use the microphone.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" variant="secondary" disabled>
          <Mic aria-hidden="true" />
          Start talking
        </Button>
        <Button asChild variant="outline">
          <Link to={PATIENT_EXPERTS_PATH}>Health experts</Link>
        </Button>
      </div>
    </section>
  );
}
