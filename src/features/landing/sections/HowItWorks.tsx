import { ChartLine, ClipboardCheck, Cloud, Pill, Users } from 'lucide-react';
import { Section } from './Section';

const FLOW = [
  [
    Pill,
    'Tray',
    'A 3D-printed weekly organizer with morning and evening compartments and a stand for the phone. No electronics.',
  ],
  [
    ClipboardCheck,
    'Check-in',
    'When a dose is due, the phone asks a few questions, shows which compartment to open and records the tap.',
  ],
  [Cloud, 'Cloud', 'Records are saved online, and a missed dose or a reported fall raises an alert.'],
  [
    ChartLine,
    'Trends',
    'The dashboard shows adherence over the week. Its health charts use sample data for now.',
  ],
  [
    Users,
    'Family',
    'Relatives invited with a one-time code see doses, notes and alerts from any device.',
  ],
] as const;

const PARTS = [
  [
    'One system',
    'The organizer, the check-in and the family dashboard work together, and each is worth more because of the others.',
  ],
  [
    'Care around the pill box',
    'A check-in with each dose flags missed pills and immediate concerns. A voice agent for it is still in development.',
  ],
  [
    'Family stays close',
    'Adult children get a picture of their parent’s days and are alerted when something looks wrong.',
  ],
] as const;

export function HowItWorks() {
  return (
    <Section
      id="how-it-works"
      title="How it Works"
      lead="Medication tracking and family visibility for seniors who live alone, from the pill tray to the family."
    >
      {/* A line joins the steps: down the side on narrow screens, across on wide ones. */}
      <ol aria-label="From tray to family" className="grid gap-8 lg:grid-cols-5 lg:gap-4">
        {FLOW.map(([Icon, title, text], index) => (
          <li key={title} className="relative flex gap-4 lg:flex-col lg:items-center lg:text-center">
            {index < FLOW.length - 1 && (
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
      <ul className="grid gap-4 md:grid-cols-3">
        {PARTS.map(([title, text]) => (
          <li key={title} className="flex flex-col gap-2 rounded-xl bg-muted p-5">
            <h3 className="font-semibold">{title}</h3>
            <p className="text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
