import type { Medication } from '@/data';
import { COMPARTMENTS, holds } from '../medications/dispenser';

/** The week at a glance: what is in each of the 14 compartments. Nothing to click. */
export function Dispenser({ medications }: { medications: readonly Medication[] }) {
  return (
    <ul
      aria-label="Pill dispenser"
      className="m-0 grid list-none grid-cols-2 gap-2 p-0 lg:grid-flow-col lg:grid-cols-7 lg:grid-rows-2"
    >
      {COMPARTMENTS.map((compartment) => {
        const inside = medications.filter((medication) => holds(medication, compartment));
        return (
          <li
            key={compartment.cell}
            className="flex min-h-36 min-w-0 flex-col gap-2 rounded-2xl border bg-white/90 p-3 wrap-anywhere"
          >
            <h3 className="m-0 text-sm">{compartment.label}</h3>
            {inside.length === 0 ? (
              <p className="m-0 text-sm text-muted-foreground">Nothing</p>
            ) : (
              <ol className="m-0 flex list-decimal flex-col gap-1 pl-4 text-sm">
                {inside.map((medication) => (
                  <li key={medication.id}>
                    <strong className="block leading-tight">{medication.name}</strong>
                    <span className="text-muted-foreground">{medication.instructions}</span>
                  </li>
                ))}
              </ol>
            )}
          </li>
        );
      })}
    </ul>
  );
}
