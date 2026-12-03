import { Pill } from 'lucide-react';
import { Fragment, useState } from 'react';
import { cn } from '@/lib/utils';
import { PLUS_PATH } from '../illustrations/OrganizerArt';
import { CARD } from './shared';

const DAYS = [
  ['MON', 'Monday'],
  ['TUE', 'Tuesday'],
  ['WED', 'Wednesday'],
  ['THU', 'Thursday'],
  ['FRI', 'Friday'],
  ['SAT', 'Saturday'],
  ['SUN', 'Sunday'],
] as const;

/** AM is the back row of the tray, PM the front row. */
const TIMES = [
  { label: 'AM', name: 'morning', row: 'back' },
  { label: 'PM', name: 'evening', row: 'front' },
] as const;

const TAG = 'flex items-center justify-center self-center rounded-full bg-green px-1 py-1 text-sm font-bold';

/**
 * The tray seen from above, with its 14 compartments to try. Narrow screens turn
 * it on its side, so that each compartment stays easy to tap.
 */
export function WeekExplorer() {
  const [selected, setSelected] = useState({ day: 0, time: 0 });
  const day = DAYS[selected.day]![1];
  const time = TIMES[selected.time]!;
  return (
    <div className="flex flex-col gap-3">
      <p id="explorer-hint" className="text-lg font-medium">
        Choose a compartment to see how the phone names it.
      </p>
      <div className="rounded-xl border border-navy bg-sky p-3">
        <p className="mb-3 rounded-md bg-navy px-3 py-1.5 text-center text-sm font-medium text-white">
          Phone stand, at the back
        </p>
        <div
          role="group"
          aria-label="Organizer compartments"
          aria-describedby="explorer-hint"
          className="grid grid-cols-[3.5rem_1fr_1fr] gap-1.5 sm:grid-flow-col sm:grid-cols-[3rem_repeat(7,minmax(0,1fr))] sm:grid-rows-[auto_auto_auto]"
        >
          <span aria-hidden="true" />
          {TIMES.map(({ label }) => (
            <span key={label} aria-hidden="true" className={TAG}>
              {label}
            </span>
          ))}
          {DAYS.map(([short, name], dayIndex) => (
            <Fragment key={short}>
              <span aria-hidden="true" className={TAG}>
                {short}
              </span>
              {TIMES.map((slot, timeIndex) => {
                const active = dayIndex === selected.day && timeIndex === selected.time;
                return (
                  <button
                    key={slot.label}
                    type="button"
                    aria-label={`${name} ${slot.name} compartment`}
                    aria-pressed={active}
                    onClick={() => setSelected({ day: dayIndex, time: timeIndex })}
                    className={cn(
                      'flex h-12 min-w-0 items-center justify-center rounded-t-md rounded-b-2xl border border-navy transition-colors sm:h-20',
                      active ? 'border-2 bg-white' : 'bg-[#86afd4] hover:bg-info',
                    )}
                  >
                    {active && <Pill aria-hidden="true" className="size-6" />}
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
        <p
          aria-hidden="true"
          className="mx-auto mt-3 flex w-fit items-center gap-2 rounded-lg bg-white px-5 py-1.5 text-lg font-bold tracking-widest"
        >
          <svg viewBox="0 0 31 31" className="size-5">
            <path d={PLUS_PATH} className="fill-green" />
          </svg>
          VITALYN
        </p>
      </div>
      <div aria-live="polite" className={CARD}>
        <p className="text-lg font-semibold">
          “Open the {day} {time.name} compartment”
        </p>
        <p className="text-muted-foreground">
          {day}, {time.label}, in the {time.row} row. The tray cannot tell whether it was opened.
        </p>
      </div>
    </div>
  );
}
