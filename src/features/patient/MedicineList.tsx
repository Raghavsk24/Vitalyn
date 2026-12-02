import { useAppData, type Dose } from '../../data';
import { UNDONE_WARNING } from './text';

/** The medicines of one compartment, with their instructions when still known. */
export function MedicineList({ doses }: { doses: readonly Dose[] }) {
  const { medications } = useAppData();
  return (
    <ul className="patient-list">
      {doses.map((dose) => {
        const instructions = medications.find(
          (medication) => medication.id === dose.medicationId,
        )?.instructions;
        return (
          <li key={dose.id}>
            <strong>{dose.medicationName}</strong>
            {instructions && <span>{instructions}</span>}
            {dose.status === 'scheduled' && dose.correction?.kind === 'undone' && (
              <strong>{UNDONE_WARNING}</strong>
            )}
          </li>
        );
      })}
    </ul>
  );
}
