import {
  Activity,
  Bell,
  Check,
  Clock,
  Footprints,
  HeartPulse,
  MessageCircle,
  Moon,
  Sun,
  Wind,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Reveal } from '../motion';
import { CARD, Section, TAB, TAB_LIST } from './shared';

const HEALTH = [
  [HeartPulse, 'Heart'],
  [Wind, 'Breathing and body'],
  [Moon, 'Sleep'],
  [Footprints, 'Mobility and falls'],
  [Activity, 'Activity'],
  [Sun, 'Environment and mind'],
  [MessageCircle, 'Conversation insights'],
] as const;

const POINTS = [
  ['Today’s medicines', 'What was marked taken, what was skipped and what is still to come.'],
  [
    'Alerts',
    'For a dose not marked in time, or a check-in reporting a fall, dizziness or chest pain.',
  ],
  ['Check-ins and schedule', 'Read recent check-ins and keep the medicine schedule up to date.'],
] as const;

const ROW = 'flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-3';
const PREVIEW_TAB = cn(TAB, 'data-[state=active]:bg-sky');

function Panel({
  value,
  tag,
  title,
  note,
  children,
}: {
  value: string;
  tag: string;
  title: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <TabsContent value={value} className={cn(CARD, 'flex min-h-80 flex-col gap-3 sm:min-h-96')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-lg font-semibold">{title}</h4>
        <Badge variant="outline" className="border-navy">
          {tag}
        </Badge>
      </div>
      {children}
      <p className="mt-auto text-base text-muted-foreground">{note}</p>
    </TabsContent>
  );
}

export function FamilySection() {
  return (
    <Section
      id="family"
      title="The family dashboard"
      intro="For the people who look out for you, on their own phone or computer."
      className="bg-muted"
    >
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <Reveal className="flex flex-col gap-4">
          <ul className="flex flex-col gap-4">
            {POINTS.map(([title, text]) => (
              <li key={title} className="border-l-4 border-green pl-3">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="text-lg text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
          <p className="rounded-lg border border-navy bg-background p-4 text-lg">
            <strong>Health data is sample data today.</strong> No wearable is connected, so every
            health reading and conversation insight on the dashboard is made up to show how it would
            look.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <h3 className="mb-3 text-xl font-semibold">A look at the dashboard</h3>
          <Tabs defaultValue="today">
            <TabsList aria-label="Dashboard preview" className={cn(TAB_LIST, 'bg-background')}>
              <TabsTrigger value="today" className={PREVIEW_TAB}>
                Today
              </TabsTrigger>
              <TabsTrigger value="alerts" className={PREVIEW_TAB}>
                Alerts
              </TabsTrigger>
              <TabsTrigger value="health" className={PREVIEW_TAB}>
                Health data
              </TabsTrigger>
            </TabsList>
            <Panel
              value="today"
              tag="Example"
              title="Today’s medicines"
              note="“Marked taken” means it was tapped in Vitalyn. It does not confirm that anything was swallowed."
            >
              <ul className="flex flex-col gap-2">
                <li className={ROW}>
                  <span className="font-medium">Morning compartment</span>
                  <Badge variant="success" className="[&>svg]:size-4">
                    <Check aria-hidden="true" />
                    Marked taken
                  </Badge>
                </li>
                <li className={ROW}>
                  <span className="font-medium">Evening compartment</span>
                  <Badge variant="info" className="[&>svg]:size-4">
                    <Clock aria-hidden="true" />
                    Due later
                  </Badge>
                </li>
              </ul>
            </Panel>
            <Panel
              value="alerts"
              tag="Example"
              title="Alerts"
              note="Alerts appear on the dashboard. No automated phone calls are placed, so please check it."
            >
              <p className="flex gap-3 rounded-md border border-warning-foreground/40 bg-warning px-3 py-3 text-warning-foreground">
                <Bell aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                The evening medicine was not marked taken.
              </p>
            </Panel>
            <Panel
              value="health"
              tag="Sample data"
              title="Health and conversations"
              note="Nothing here comes from a real watch or a real conversation, and none of it is a diagnosis."
            >
              <ul className="grid gap-2 sm:grid-cols-2">
                {HEALTH.map(([Icon, label]) => (
                  <li key={label} className="flex items-center gap-3 rounded-md border px-3 py-2">
                    <Icon aria-hidden="true" className="size-5 shrink-0" />
                    {label}
                  </li>
                ))}
              </ul>
            </Panel>
          </Tabs>
        </Reveal>
      </div>
    </Section>
  );
}
