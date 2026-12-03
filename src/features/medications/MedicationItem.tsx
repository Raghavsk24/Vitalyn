import { useId } from 'react';
import type { Medication } from '../../data';
import { Button, StatusBadge } from '@/components';
import { describeDays, describeSlots } from './labels';

/** Element ids used to put the keyboard focus back after an action. */
export const editButtonId = (medicationId: string) => `med-edit-${medicationId}`;
export const toggleButtonId = (medicationId: string) => `med-toggle-${medicationId}`;
export const removeButtonId = (medicationId: string) => `med-remove-${medicationId}`;

export interface MedicationItemProps {
  medication: Medication;
  /** True while the user is being asked to confirm removal. */
  confirming: boolean;
  onEdit: () => void;
  onSetActive: (active: boolean) => void;
  onAskRemove: () => void;
  onCancelRemove: () => void;
  onRemove: () => void;
}

/** One medication in the list, with its actions. */
export function MedicationItem({
  medication,
  confirming,
  onEdit,
  onSetActive,
  onAskRemove,
  onCancelRemove,
  onRemove,
}: MedicationItemProps) {
  const confirmId = useId();
  const { id, name, instructions, days, slots, active } = medication;
  const toggleLabel = active ? 'Stop' : 'Start again';
  return (
    <li>
      <h3 className="med-name">{name}</h3>
      {!active && (
        <p>
          <StatusBadge tone="neutral">Stopped</StatusBadge>
        </p>
      )}
      <p className="med-instructions">{instructions}</p>
      <p className="muted">
        {describeDays(days)}. {describeSlots(slots)}.
      </p>
      {confirming ? (
        <div
          className="med-confirm"
          role="group"
          aria-labelledby={`${confirmId}-question`}
          aria-describedby={`${confirmId}-effect`}
        >
          <p id={`${confirmId}-question`}>
            <strong>Remove {name}?</strong>
          </p>
          <p id={`${confirmId}-effect`}>
            It leaves this list and its upcoming doses are deleted. Past doses, including any already
            due, stay in the history.
          </p>
          <div className="row">
            <Button variant="danger" onClick={onRemove}>
              Yes, remove
            </Button>
            <Button variant="secondary" onClick={onCancelRemove} autoFocus>
              Keep it
            </Button>
          </div>
        </div>
      ) : (
        <div className="row">
          {/* Each spoken name starts with the visible text and says which medication. */}
          <Button
            id={editButtonId(id)}
            variant="secondary"
            aria-label={`Edit ${name}`}
            onClick={onEdit}
          >
            Edit
          </Button>
          <Button
            id={toggleButtonId(id)}
            variant="secondary"
            aria-label={`${toggleLabel} ${name}`}
            onClick={() => onSetActive(!active)}
          >
            {toggleLabel}
          </Button>
          <Button
            id={removeButtonId(id)}
            variant="secondary"
            aria-label={`Remove ${name}`}
            onClick={onAskRemove}
          >
            Remove
          </Button>
        </div>
      )}
    </li>
  );
}
