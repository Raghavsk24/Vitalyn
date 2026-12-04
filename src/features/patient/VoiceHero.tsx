import { Mic } from 'lucide-react';
import { Link } from 'react-router';
import { PATIENT_EXPERTS_PATH } from '@/app/paths';
import { StatusBadge } from '@/components';
import { Button } from '@/components/ui/button';

const BARS = [10, 22, 36, 26, 14];

/**
 * The voice agent at the center of the dashboard. A placeholder: the microphone
 * button is disabled and the page never asks for or uses the microphone.
 */
export function VoiceHero() {
  return (
    <section
      aria-labelledby="voice-title"
      className="flex flex-col items-center gap-3 rounded-3xl bg-navy px-4 py-6 text-center text-white"
    >
      <span
        aria-hidden="true"
        className="flex size-32 items-center justify-center rounded-full border-2 border-green/45"
      >
        <span className="flex size-24 items-center justify-center gap-1.5 rounded-full bg-green">
          {BARS.map((height, index) => (
            <span key={index} className="w-1.5 rounded-full bg-navy" style={{ height }} />
          ))}
        </span>
      </span>
      <h2 id="voice-title" className="m-0">
        Talk to Vitalyn
      </h2>
      <StatusBadge tone="info">Coming soon</StatusBadge>
      <p className="m-0 max-w-sm">
        Later you will be able to check in and describe a problem out loud. For now, this page does
        not use the microphone.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" variant="success" disabled>
          <Mic aria-hidden="true" />
          Start talking
        </Button>
        <Button asChild variant="secondary">
          <Link to={PATIENT_EXPERTS_PATH}>Health experts</Link>
        </Button>
      </div>
    </section>
  );
}
