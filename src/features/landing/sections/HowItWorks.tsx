import { CalendarDays, Smartphone, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TappingPhone } from '../illustrations/TappingPhone';
import { Reveal } from '../motion';
import { CARD, Section } from './shared';

const STEPS = [
  {
    icon: CalendarDays,
    title: 'Set up the week',
    text: 'A family member enters the medicines and times on the website. The pills go into the morning and evening compartments.',
  },
  {
    icon: Smartphone,
    title: 'Follow the phone',
    text: 'When a dose is due, the phone on the stand says which compartment to open. A short check-in can be answered or skipped. Then tap “I took it”, or skip the dose.',
  },
  {
    icon: Users,
    title: 'Family stays informed',
    text: 'The family dashboard shows what was marked taken or skipped. An alert appears there if a dose is not marked in time.',
  },
];

export function HowItWorks() {
  return (
    <Section id="how-it-works" title="How it works" intro="Three steps, one week at a time.">
      <div className="grid items-center gap-8 lg:grid-cols-2">
        <ol className="flex flex-col gap-3">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <li key={title}>
              <Reveal delay={index * 0.08} className={cn(CARD, 'flex gap-4')}>
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sky">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                <div>
                  <h3 className="text-xl font-semibold">
                    {index + 1}. {title}
                  </h3>
                  <p className="mt-1 text-lg text-muted-foreground">{text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
        <Reveal>
          <TappingPhone />
        </Reveal>
      </div>
    </Section>
  );
}
