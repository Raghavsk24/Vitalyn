import { useAppData, type Dose } from '@/data';
import { UNDONE_WARNING } from './text';

/** The medicines of one compartment, with their instructions when still known. */
export function MedicineList({ doses }: { doses: readonly Dose[] }) {
  const { medications } = useAppData();
  return (
    <ul className="mb-3 divide-y rounded-md border bg-card text-card-foreground">
      {doses.map((dose) => {
        const instructions = medications.find(
          (medication) => medication.id === dose.medicationId,
        )?.instructions;
        return (
          <li key={dose.id} className="flex flex-col gap-1 px-3 py-2">
            <strong>{dose.medicationName}</strong>
            {instructions && <span>{instructions}</span>}
            {dose.status === 'scheduled' && dose.correction?.kind === 'undone' && (
              <strong className="text-warning-foreground">{UNDONE_WARNING}</strong>
            )}
          </li>
        );
      })}
    </ul>
  );
}
