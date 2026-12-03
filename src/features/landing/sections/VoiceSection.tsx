import { Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { TalkingCheckIn } from '../illustrations/TalkingCheckIn';
import { Reveal } from '../motion';
import { CARD, Section, TAB, TAB_LIST } from './shared';

const EXAMPLES = [
  {
    id: 'sleep',
    label: 'Sleep',
    ask: 'How did you sleep?',
    reply: 'Not very well. I was up twice.',
    after: 'Thank you. I have noted that for your check-in.',
  },
  {
    id: 'meals',
    label: 'Meals',
    ask: 'Have you had something to eat today?',
    reply: 'Yes, some toast this morning.',
    after: 'Thank you. I have noted that you ate.',
  },
  {
    id: 'trouble',
    label: 'Something hard',
    ask: 'Is anything hard for you right now?',
    reply: 'The bottle caps are difficult to open.',
    after: 'I have written that down so your family can see it.',
  },
];

function Line({ who, text, mine = false }: { who: string; text: string; mine?: boolean }) {
  return (
    <p
      className={cn(
        'rounded-lg border px-3 py-2 text-lg',
        mine ? 'ml-6 self-end bg-success-soft' : 'mr-6 self-start bg-info',
      )}
    >
      <span className="block text-sm font-semibold">{who}</span>
      {text}
    </p>
  );
}

export function VoiceSection() {
  return (
    <Section
      id="voice"
      eyebrow={
        <Badge variant="warning" className="gap-2 px-3 py-1 text-base [&>svg]:size-4">
          <Clock aria-hidden="true" />
          <span>Coming soon</span>
        </Badge>
      }
      title="AI voice agent"
      intro="The voice agent does not work yet. When it is built, it will run spoken check-ins and record what you say. It will not diagnose or give medical advice."
    >
      <div className="grid items-center gap-8 lg:grid-cols-2">
        <Reveal>
          <TalkingCheckIn />
        </Reveal>
        <Reveal delay={0.1} className="flex flex-col gap-3">
          <h3 className="text-xl font-semibold">Examples of planned check-ins</h3>
          <Tabs defaultValue="sleep">
            <TabsList aria-label="Example topic" className={TAB_LIST}>
              {EXAMPLES.map(({ id, label }) => (
                <TabsTrigger key={id} value={id} className={TAB}>
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
            {EXAMPLES.map(({ id, ask, reply, after }) => (
              <TabsContent key={id} value={id} className={cn(CARD, 'flex min-h-64 flex-col gap-3')}>
                <Line who="Vitalyn (planned)" text={ask} />
                <Line who="You" text={reply} mine />
                <Line who="Vitalyn (planned)" text={after} />
              </TabsContent>
            ))}
          </Tabs>
          <p className="text-lg text-muted-foreground">
            Today the website does not use your microphone. Check-ins are a few questions you answer
            by tapping.
          </p>
        </Reveal>
      </div>
    </Section>
  );
}
