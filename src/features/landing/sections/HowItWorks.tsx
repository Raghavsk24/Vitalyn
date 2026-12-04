import { HeartPulse, Pill, Siren, Stethoscope } from 'lucide-react';
import { Section } from './Section';

const PARTS = [
  [
    Pill,
    'Smart Pill Organizer',
    'A 3D-printed weekly tray with a stand for the phone, which shows which compartment to open and records the tap.',
  ],
  [
    Stethoscope,
    'AI-Assisted Healthcare',
    'A short check-in comes with each dose. An AI voice agent to talk it through is still in development.',
  ],
  [
    HeartPulse,
    'Remote Health Monitoring',
    'Family see doses, check-ins and notes from any device. Health charts use sample data for now.',
  ],
  [
    Siren,
    'Emergency Alerts',
    'A missed dose, or a reported fall, dizziness or chest pain, raises an alert on the family dashboard.',
  ],
] as const;

export function HowItWorks() {
  return (
    <Section id="how-it-works" title="How it Works">
      {/* A line joins the steps: down the side on narrow screens, across on wide ones. */}
      <ol className="grid gap-8 lg:grid-cols-4 lg:gap-4">
        {PARTS.map(([Icon, title, text], index) => (
          <li key={title} className="relative flex gap-4 lg:flex-col lg:items-center lg:text-center">
            {index < PARTS.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute top-16 -bottom-8 left-8 w-0.5 -translate-x-1/2 bg-green lg:top-8 lg:bottom-auto lg:left-[calc(50%+2rem)] lg:h-0.5 lg:w-[calc(100%-3rem)] lg:translate-x-0"
              />
            )}
            <span className="flex size-16 shrink-0 items-center justify-center rounded-full border-2 border-navy bg-success-soft">
              <Icon aria-hidden="true" className="size-7" />
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
