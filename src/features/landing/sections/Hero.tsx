import { Cpu, Pill, Siren, Stethoscope } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Experience } from '../demo/Experience';
import { AccountActions, CONTAINER } from './shared';

const FEATURES = [
  [Cpu, 'Healthcare IoT'],
  [Pill, 'Pill Tracking'],
  [Stethoscope, 'AI Diagnosis'],
  [Siren, 'Emergency Alerts'],
] as const;

/** Soft shapes behind the hero. Decoration only. */
function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-20 -left-24 size-72 rounded-full bg-sky/20" />
      <div className="absolute right-[4%] -bottom-28 size-80 rounded-full bg-green/10" />
    </div>
  );
}

export function Hero() {
  return (
    <section id="home" aria-labelledby="hero-heading" className="relative isolate">
      <Backdrop />
      <div
        className={cn(
          CONTAINER,
          'grid min-h-[calc(100svh-5rem)] items-center gap-10 py-4 lg:grid-cols-[2fr_3fr]',
        )}
      >
        <div className="flex flex-col items-start gap-5">
          {/* The rule is as wide as the name. */}
          <div className="flex w-fit flex-col gap-4">
            <h1
              id="hero-heading"
              className="text-6xl leading-none font-bold text-green sm:text-7xl xl:text-8xl"
            >
              Vitalyn
            </h1>
            <span aria-hidden="true" className="h-1 w-full rounded-full bg-navy" />
          </div>
          <p className="max-w-md text-lg leading-relaxed text-pretty text-muted-foreground xl:text-xl">
            An embedded healthcare IoT device that tracks your elderly parent’s physical and mental
            well-being.
          </p>
          <AccountActions />
          {/* Always one row: the type scales with the column, and icons sit above when it is narrow. */}
          <div className="@container mt-2 w-full max-w-lg border-t pt-4">
            <ul
              aria-label="Features"
              className="flex justify-between text-[min(0.875rem,3.1cqw)] font-medium whitespace-nowrap @md:text-[min(0.875rem,2.7cqw)]"
            >
              {FEATURES.map(([Icon, label]) => (
                <li key={label} className="flex flex-col items-center gap-1 @md:flex-row @md:gap-1.5">
                  <Icon aria-hidden="true" className="size-4" />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Experience />
      </div>
    </section>
  );
}
