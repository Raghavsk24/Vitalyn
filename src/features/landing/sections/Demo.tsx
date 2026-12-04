/** A dose followed step by step, on the patient's phone and the family dashboard. */
import { Bell, Pill } from 'lucide-react';
import type { ReactNode } from 'react';
import { StatusBadge } from '@/components';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { DAYS } from '../demo/schedule';
import { Section } from './Section';

function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <figcaption className="border-b bg-navy px-4 py-3 text-sm font-semibold text-white">
        {title}
      </figcaption>
      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">{children}</div>
    </figure>
  );
}

const Heading = ({ children }: { children: ReactNode }) => (
  <p className="text-lg font-bold">{children}</p>
);

/** Looks like a button on the phone, but is only part of the picture. */
function FakeButton({ children }: { children: ReactNode }) {
  return (
    <p className="mt-auto rounded-lg bg-primary px-3 py-2 text-center font-medium text-primary-foreground">
      {children}
    </p>
  );
}

function Rows({ children }: { children: ReactNode }) {
  return <ul className="divide-y rounded-lg border">{children}</ul>;
}

function Today({ badge, detail }: { badge: ReactNode; detail: string }) {
  return (
    <>
      <Heading>Today’s doses</Heading>
      <Rows>
        <li className="flex flex-col gap-1 px-3 py-2">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>8:00 AM</strong> <span className="text-muted-foreground">(morning)</span>
            </span>
            {badge}
          </span>
          Example tablet A
          <span className="text-sm text-muted-foreground">{detail}</span>
        </li>
        <li className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          <span>
            <strong>8:00 PM</strong> <span className="text-muted-foreground">(evening)</span>
          </span>
          <StatusBadge tone="info">Not due yet</StatusBadge>
        </li>
      </Rows>
    </>
  );
}

/** The tray from above, with Monday morning marked. */
function Tray() {
  return (
    <div
      role="img"
      aria-label="The organizer's 14 compartments, with Monday morning marked"
      className="grid grid-cols-7 gap-1 rounded-lg bg-sky p-2 text-center text-xs"
    >
      {DAYS.map((day) => (
        <span key={day} className="font-semibold">
          {day.slice(0, 3)}
        </span>
      ))}
      {Array.from({ length: DAYS.length * 2 }, (_, index) => (
        <span
          key={index}
          className={cn('h-9 rounded-md border', index === 0 ? 'border-2 border-navy bg-green' : 'bg-white')}
        />
      ))}
    </div>
  );
}

const MOMENTS = [
  {
    id: 'due',
    label: 'Dose is due',
    summary: 'The morning dose comes up on the phone in the tray’s stand.',
    phone: (
      <>
        <Heading>Time for your morning medicine</Heading>
        <p className="text-muted-foreground">Due at 8:00 AM</p>
        <Rows>
          <li className="flex items-center gap-2 px-3 py-2">
            <Pill aria-hidden="true" className="size-4" />
            Example tablet A
          </li>
        </Rows>
        <FakeButton>Start check-in</FakeButton>
      </>
    ),
    family: (
      <Today badge={<StatusBadge tone="warning">Due now</StatusBadge>} detail="Nothing recorded yet." />
    ),
  },
  {
    id: 'check-in',
    label: 'Check-in',
    summary: 'A few taps record how the morning is going. Every question can be skipped.',
    phone: (
      <>
        <p className="text-sm text-muted-foreground">Question 1 of 4</p>
        <Heading>How do you feel today?</Heading>
        <Rows>
          <li className="px-3 py-2">3 - Okay</li>
          <li className="bg-info px-3 py-2 font-medium">4 - Good</li>
          <li className="px-3 py-2">5 - Very good</li>
        </Rows>
        <FakeButton>Next</FakeButton>
      </>
    ),
    family: (
      <Today badge={<StatusBadge tone="warning">Due now</StatusBadge>} detail="Nothing recorded yet." />
    ),
  },
  {
    id: 'taken',
    label: 'Take the pills',
    summary: 'The phone shows which compartment to open, and one tap tells the family.',
    phone: (
      <>
        <Heading>Open the Monday morning compartment</Heading>
        <Tray />
        <p className="text-muted-foreground">Example tablet A</p>
        <FakeButton>I took it</FakeButton>
      </>
    ),
    family: (
      <Today
        badge={<StatusBadge status="taken">Marked taken</StatusBadge>}
        detail="The patient tapped “taken” at 8:06 AM."
      />
    ),
  },
  {
    id: 'missed',
    label: 'If it is missed',
    summary: 'With nothing recorded after the grace period, the family gets an alert.',
    phone: (
      <>
        <Heading>Morning medicine not recorded</Heading>
        <p className="text-muted-foreground">
          Do not take a double dose. Ask your pharmacist or doctor if you are unsure.
        </p>
      </>
    ),
    family: (
      <>
        <p className="flex items-center gap-2 rounded-lg bg-warning px-3 py-2 font-semibold text-warning-foreground">
          <Bell aria-hidden="true" className="size-4" />1 alert needs attention
        </p>
        <Today
          badge={<StatusBadge status="missed" />}
          detail="Nothing was recorded in time."
        />
      </>
    ),
  },
];

export function Demo() {
  return (
    <Section
      id="demo"
      title="Demo"
      lead="Follow one morning dose from both sides. Pick a moment. The name, medicine and times are made up."
      tinted
    >
      <Tabs defaultValue={MOMENTS[0]!.id} className="gap-6">
        <TabsList
          aria-label="Moments of a dose"
          className="grid w-full grid-cols-2 gap-2 bg-transparent p-0 group-data-[orientation=horizontal]/tabs:h-auto sm:grid-cols-4"
        >
          {MOMENTS.map(({ id, label }, index) => (
            <TabsTrigger
              key={id}
              value={id}
              className="h-auto min-h-12 cursor-pointer border bg-card py-2 data-[state=active]:bg-navy data-[state=active]:text-white"
            >
              <span aria-hidden="true">{index + 1}.</span>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {MOMENTS.map(({ id, summary, phone, family }) => (
          <TabsContent key={id} value={id} className="flex flex-col gap-4">
            <p className="text-center text-lg font-medium text-balance">{summary}</p>
            <div className="grid gap-4 md:min-h-[22rem] md:grid-cols-[2fr_3fr]">
              <Screen title="Patient’s phone">{phone}</Screen>
              <Screen title="Family dashboard">{family}</Screen>
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </Section>
  );
}
