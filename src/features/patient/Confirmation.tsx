import { Button, Card, Page } from '@/components';
import { formatTime, useAppData, type User } from '@/data';
import { UndoButton } from './Corrections';
import { EmergencyAdvice } from './EmergencyAdvice';
import { MedicineList } from './MedicineList';
import { UNDO_MINUTES, type RecordResult } from './records';
import type { DoseGroup } from './schedule';
import { SLOT_NAMES } from './text';
import { useScreenFocus } from './useScreenFocus';

export interface ConfirmationProps {
  group: DoseGroup;
  result: RecordResult;
  contacts: readonly User[];
  emergency: boolean;
  onDone: () => void;
}

/** Says in plain words what was just saved. */
export function Confirmation({ group, result, contacts, emergency, onDone }: ConfirmationProps) {
  const { doses } = useAppData();
  const heading = useScreenFocus<HTMLHeadingElement>();
  const recorded = doses.filter((dose) => result.doseIds.includes(dose.id));
  const slot = SLOT_NAMES[group.slot].toLowerCase();
  const taken = result.status === 'taken';

  return (
    <Page title="Saved">
      {emergency && <EmergencyAdvice contacts={contacts} />}
      <Card tone={taken ? 'success' : 'warning'}>
        <h2 ref={heading} tabIndex={-1}>
          {taken ? `You took your ${slot} medicine` : `You skipped your ${slot} medicine`}
        </h2>
        <p>Saved at {formatTime(result.at)}.</p>
        <MedicineList doses={recorded} />
        <p>
          <strong>
            {taken
              ? 'These are done. Do not take them again.'
              : 'Do not make up for it by taking two doses at once. If you are unsure, ask your pharmacist or doctor.'}
          </strong>
        </p>
      </Card>
      <Button block onClick={onDone}>
        Done
      </Button>
      <p className="mb-0">Tapped by mistake? You can undo this for {UNDO_MINUTES} minutes.</p>
      <UndoButton doseIds={result.doseIds} label="Undo" onUndone={onDone} />
    </Page>
  );
}
