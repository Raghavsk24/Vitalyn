import { ArrowDown, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { TakingMedicine } from '../illustrations/TakingMedicine';
import { Drift, Reveal, useReducedMotion } from '../motion';
import { AccountActions, CONTAINER, TEXT_LINK } from './shared';

/** Soft shapes that drift behind the hero. Decoration only. */
function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <Drift x={24} y={16} seconds={18} className="absolute -top-16 -left-20 size-64 rounded-full bg-sky/25" />
      <Drift x={-18} y={-22} seconds={22} className="absolute right-[6%] -bottom-24 size-72 rounded-full bg-green/15" />
      <Drift y={14} seconds={11} className="absolute top-8 left-[47%] hidden h-4 w-10 -rotate-24 rounded-full border border-navy/20 bg-green/50 lg:block" />
      <Drift y={-12} seconds={13} className="absolute bottom-6 left-[40%] h-4 w-10 rotate-32 rounded-full border border-navy/20 bg-sky/70" />
      <Drift x={10} seconds={15} className="absolute top-6 right-[4%] size-5 rounded-full border border-navy/20 bg-white" />
    </div>
  );
}

export function Hero({ paused, onTogglePause }: { paused: boolean; onTogglePause: () => void }) {
  const reduced = useReducedMotion();
  return (
    <section aria-labelledby="hero-heading" className="relative isolate">
      <Backdrop />
      <div className={cn(CONTAINER, 'grid items-center gap-8 py-8 sm:py-14 lg:grid-cols-[5fr_6fr]')}>
        <Reveal className="flex flex-col items-start gap-5">
          <p className="rounded-md border border-navy/30 bg-background px-3 py-1 text-base font-medium">
            For adults 65 and older, and their families
          </p>
          <div className="flex flex-col gap-2">
            <h1 id="hero-heading" className="text-2xl font-bold tracking-wide text-muted-foreground">
              Vitalyn
            </h1>
            <p className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
              Keep up with your medicines, with family close by.
            </p>
          </div>
          <p className="max-w-xl text-lg text-muted-foreground sm:text-xl">
            A weekly pill organizer that holds your phone, and a simple website that shows what to
            take. Your family, often a son or daughter, can see how you are doing.
          </p>
          <AccountActions className="w-full" />
          <a href="#how-it-works" className={cn(TEXT_LINK, '-ml-2 gap-2')}>
            See how it works
            <ArrowDown aria-hidden="true" className="size-4" />
          </a>
          <p className="border-l-4 border-green pl-3 text-base">
            Vitalyn is an early product, not a medical device.
          </p>
        </Reveal>
        <Reveal delay={0.1} className="flex flex-col items-end gap-2">
          <TakingMedicine />
          {!reduced && (
            <Button variant="outline" className="h-12" onClick={onTogglePause}>
              {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
              {paused ? 'Play animation' : 'Pause animation'}
            </Button>
          )}
        </Reveal>
      </div>
    </section>
  );
}
