import { useNow } from '@/data';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Conversations } from './Conversations';
import {
  ActivityTab,
  BloodPressureTab,
  BodyTab,
  HeartTab,
  MindTab,
  MobilityTab,
  SleepTab,
} from './MetricTabs';
import { Overview } from './Overview';
import { SampleBadge } from './Panel';
import { SAMPLE } from './sample';

const TABS = [
  { value: 'overview', label: 'Overview', Content: Overview },
  { value: 'heart', label: 'Heart', Content: HeartTab },
  { value: 'pressure', label: 'Blood pressure', Content: BloodPressureTab },
  { value: 'body', label: 'Breathing and body', Content: BodyTab },
  { value: 'sleep', label: 'Sleep', Content: SleepTab },
  { value: 'mobility', label: 'Mobility and safety', Content: MobilityTab },
  { value: 'activity', label: 'Activity', Content: ActivityTab },
  { value: 'mind', label: 'Environment and mind', Content: MindTab },
  { value: 'conversations', label: 'Conversations', Content: Conversations },
];

/**
 * Wearable data and conversation insights, shown below the family dashboard.
 * All of it is invented, so it reads nothing from the data store.
 */
export function HealthSection() {
  const now = useNow(60_000);
  const { person, days } = SAMPLE;
  return (
    <section
      id="health"
      aria-labelledby="health-title"
      className="mt-6 flex min-w-0 scroll-mt-2 flex-col gap-3 border-t-2 border-dashed pt-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="health-title" className="m-0">
          Health and conversations
        </h2>
        <SampleBadge />
      </div>
      <p className="m-0 rounded-md border border-warning-foreground/40 bg-warning p-3 text-warning-foreground">
        Everything in this section is invented to show what the dashboard could hold. It describes a
        made-up person ({person.name}, {person.age}), not anyone using Vitalyn. No watch, cuff or
        voice agent is connected. The {days} days of sample data are dated to end yesterday.
      </p>
      <Tabs defaultValue="overview" className="min-w-0 gap-3">
        <TabsList
          aria-label="Sample data groups"
          className="grid w-full grid-cols-2 gap-1 group-data-[orientation=horizontal]/tabs:h-auto sm:flex sm:flex-wrap sm:justify-start"
        >
          {TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="h-auto min-h-10 text-sm whitespace-normal sm:flex-none sm:px-3"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map(({ value, Content }) => (
          <TabsContent key={value} value={value} className="min-w-0">
            <Content now={now} />
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}
