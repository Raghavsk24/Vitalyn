import { DeviceScene } from './DeviceScene';
import { DAYS } from './schedule';
import { useDay } from './useDay';

/** The picture of a day with Vitalyn. It plays by itself. */
export function Experience() {
  const { dose, index, phase } = useDay();
  return (
    <div className="flex min-w-0 flex-col items-center gap-2">
      <div className="w-full max-w-[max(22rem,calc((100svh-11rem)*1.75))]">
        <DeviceScene dose={dose} index={index} phase={phase} />
      </div>
      <p className="text-lg font-bold">
        {DAYS[dose.day]} {dose.time}
      </p>
    </div>
  );
}
