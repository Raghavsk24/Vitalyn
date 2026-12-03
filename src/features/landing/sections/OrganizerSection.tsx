import { Check } from 'lucide-react';
import { Reveal } from '../motion';
import { Section } from './shared';
import { WeekExplorer } from './WeekExplorer';

const FEATURES = [
  ['14 compartments', 'Seven days, each with a morning and an evening space.'],
  ['Plain labels', 'Raised day names along the back, AM and PM down the side.'],
  ['Curved floors', 'Shaped so that pills slide up towards your fingers.'],
  ['A stand for your phone', 'It leans back behind the tray, with an opening for the charging cable.'],
] as const;

export function OrganizerSection() {
  return (
    <Section
      id="organizer"
      title="The smart pill organizer"
      intro="A weekly tray, 3D printed in one piece, about 18 cm wide. The “smart” part is the phone that sits in it: the tray itself has no sensors, electronics or lock."
      className="bg-muted"
    >
      <div className="grid items-start gap-8 lg:grid-cols-[2fr_3fr]">
        <Reveal>
          <ul className="flex flex-col gap-4">
            {FEATURES.map(([title, text]) => (
              <li key={title} className="flex gap-3">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-green">
                  <Check aria-hidden="true" className="size-4" strokeWidth={3} />
                </span>
                <div>
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <p className="text-lg text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.1}>
          <WeekExplorer />
        </Reveal>
      </div>
    </Section>
  );
}
