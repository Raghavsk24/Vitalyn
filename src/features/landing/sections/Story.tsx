/** The sections under the hero: the problem, how Vitalyn works and a look at its screens. */
import {
  Bell,
  CalendarClock,
  Check,
  CircleAlert,
  Pill,
  Printer,
  Smartphone,
  Users,
} from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { CONTAINER } from './shared';

type Icon = ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;

function Section({
  id,
  title,
  lead,
  tinted,
  children,
}: {
  id: string;
  title: string;
  lead: string;
  tinted?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn('scroll-mt-24 py-16 sm:py-24', tinted && 'bg-muted')}
    >
      <div className={cn(CONTAINER, 'mx-auto flex max-w-6xl flex-col gap-10')}>
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 id={`${id}-heading`} className="text-3xl font-bold sm:text-4xl">
            {title}
          </h2>
          <p className="text-lg text-pretty text-muted-foreground">{lead}</p>
        </div>
        {children}
      </div>
    </section>
  );
}

function IconTile({ icon: Glyph }: { icon: Icon }) {
  return (
    <span className="flex size-10 items-center justify-center rounded-lg bg-success-soft">
      <Glyph aria-hidden className="size-5" />
    </span>
  );
}

const PROBLEMS: [Icon, string, string][] = [
  [
    Pill,
    'Doses are easy to lose track of',
    'Several medicines at different times make it hard to remember what has already been taken.',
  ],
  [
    Users,
    'Family cannot always be there',
    'Adult children often live apart and only hear how the week went when they call.',
  ],
  [
    CircleAlert,
    'Trouble can go unmentioned',
    'A missed pill, a dizzy spell or a bad day is easy to leave out of a short phone call.',
  ],
];

export function Problem() {
  return (
    <Section
      id="problem"
      title="Problem"
      lead="Keeping up with medicines at home is a daily job, and the people who care often cannot see how it is going."
      tinted
    >
      <ul className="grid gap-4 md:grid-cols-3">
        {PROBLEMS.map(([icon, title, text]) => (
          <li key={title} className="flex flex-col gap-3 rounded-xl border bg-card p-5">
            <IconTile icon={icon} />
            <h3 className="font-semibold">{title}</h3>
            <p className="text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

const STEPS: [Icon, string, string][] = [
  [
    Printer,
    'Fill the organizer',
    'A printed weekly tray with morning and evening compartments and a stand for the phone. It has no electronics.',
  ],
  [
    CalendarClock,
    'Add the schedule',
    'The patient invites family with a one-time code. Family add each medicine, its days and times.',
  ],
  [
    Smartphone,
    'Follow the phone',
    'When a dose is due, the phone asks a few questions, shows which compartment to open and records the tap.',
  ],
  [
    Bell,
    'Family stay informed',
    'They see doses, check-ins and notes, with an alert for a missed dose or a reported fall, dizziness or chest pain.',
  ],
];

export function HowItWorks() {
  return (
    <Section id="how-it-works" title="How it Works" lead="Four steps, from tray to family.">
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([icon, title, text], index) => (
          <li key={title} className="flex flex-col gap-3 border-t-2 border-navy pt-4">
            <div className="flex items-center justify-between">
              <IconTile icon={icon} />
              <span aria-hidden="true" className="text-2xl font-bold text-muted-foreground">
                {index + 1}
              </span>
            </div>
            <h3 className="font-semibold">{title}</h3>
            <p className="text-muted-foreground">{text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col overflow-hidden rounded-xl border bg-card text-sm">
      <figcaption className="border-b px-4 py-3 font-semibold">{title}</figcaption>
      <div className="flex flex-1 flex-col gap-3 p-4">{children}</div>
    </figure>
  );
}

export function Demo() {
  return (
    <Section
      id="demo"
      title="Demo"
      lead="Two views of the same day. The names and medicines are made up."
      tinted
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Screen title="On the patient's phone">
          <p className="text-lg font-bold">Time for your morning medicine</p>
          <p className="text-muted-foreground">Due at 8:00 AM</p>
          <ul className="divide-y rounded-lg border">
            {['Example tablet A', 'Example tablet B'].map((name) => (
              <li key={name} className="flex items-center gap-2 px-3 py-2">
                <Pill aria-hidden className="size-4" />
                {name}
              </li>
            ))}
          </ul>
          <p className="mt-auto rounded-lg bg-primary px-3 py-2 text-center font-medium text-primary-foreground">
            Start check-in
          </p>
        </Screen>
        <Screen title="On the family dashboard">
          <p className="text-lg font-bold">Today</p>
          <ul className="divide-y rounded-lg border">
            <li className="flex items-center gap-2 px-3 py-2">
              <Check aria-hidden className="size-4" />
              Morning: taken at 8:06 AM
            </li>
            <li className="flex items-center gap-2 px-3 py-2">
              <CalendarClock aria-hidden className="size-4" />
              Evening: due at 8:00 PM
            </li>
          </ul>
          <p className="mt-auto rounded-lg bg-info px-3 py-2 text-info-foreground">
            Note from the patient: “Slept well. Going for a walk.”
          </p>
        </Screen>
      </div>
      <p className="max-w-2xl text-muted-foreground">
        Vitalyn is an early product, not a medical device. It cannot confirm that pills were
        swallowed or contact emergency services. The voice agent and phone calls are coming soon.
      </p>
    </Section>
  );
}
