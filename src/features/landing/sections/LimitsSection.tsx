import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Reveal } from '../motion';
import { CARD, Section } from './shared';

const LIMITS = [
  [
    'It is not a medical device',
    'Vitalyn is an early product. It gives no diagnosis and no medical advice. Ask your doctor or pharmacist about your medicines.',
  ],
  [
    'It cannot call for help',
    'It cannot contact emergency services. In an emergency, call 911 or your local emergency number.',
  ],
  [
    'It cannot confirm pills were taken',
    'The organizer is a plain printed tray with no sensors, electronics or lock. The website only knows what is tapped.',
  ],
  ['It does not phone anyone', 'No automated phone calls are placed. Alerts appear on the family dashboard.'],
  [
    'It does not talk with you yet',
    'The voice agent is coming soon. When built, it will record what you say and will not diagnose.',
  ],
  ['It does not read your watch', 'No wearable is connected. Health readings and conversation insights are sample data.'],
  ['The tray is only a prototype', 'The printed organizer is not food safe or medical grade.'],
] as const;

export function LimitsSection() {
  return (
    <Section id="limits" title="What Vitalyn does not do" intro="Please read this before you rely on it.">
      <Reveal>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LIMITS.map(([title, text], index) => (
            <li
              key={title}
              className={cn(
                CARD,
                'flex gap-3',
                index === LIMITS.length - 1 && 'sm:col-span-2 lg:col-span-3',
              )}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-navy">
                <X aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Reveal>
    </Section>
  );
}
