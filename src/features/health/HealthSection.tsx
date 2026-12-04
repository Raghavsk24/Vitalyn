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

/** Wearable data and conversation insights, shown below the family dashboard. */
export function HealthSection() {
  const now = useNow(60_000);
  return (
    <section
      id="health"
      aria-labelledby="health-title"
      className="mt-12 flex min-w-0 flex-col gap-6"
    >
      <h2 id="health-title" className="m-0">
        Health and conversations
      </h2>
      <Tabs defaultValue="overview" className="min-w-0 gap-3">
        <TabsList
          aria-label="Health data groups"
          className="grid w-full grid-cols-2 gap-1 group-data-[orientation=horizontal]/tabs:h-auto sm:flex sm:flex-wrap sm:justify-start"
        >
          {TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="h-auto min-h-10 text-sm whitespace-normal sm:flex-none sm:px-2"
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
