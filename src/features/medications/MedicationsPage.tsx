import { useEffect, useRef, useState } from 'react';
import {
  createId,
  useAppData,
  useNow,
  usePatient,
  useStore,
  type AppData,
  type Medication,
} from '../../data';
import { Button, Card, Page } from '@/components';
import { MedicationForm } from './MedicationForm';
import { editButtonId, MedicationItem, removeButtonId, toggleButtonId } from './MedicationItem';
import {
  ALL_DAYS,
  addMedication,
  removeMedication,
  setMedicationActive,
  updateMedication,
  type MedicationInput,
} from './schedule';
import { WeekGrid } from './WeekGrid';

const ADD_BUTTON_ID = 'med-add';

const NEW_MEDICATION: MedicationInput = {
  name: '',
  instructions: '',
  days: [...ALL_DAYS],
  slots: [],
};

/** What is open on the page; only one thing at a time. */
type Mode = { kind: 'list' } | { kind: 'add' } | { kind: 'edit' | 'remove'; id: string };

const LIST: Mode = { kind: 'list' };

const GONE = 'That medication is no longer in the list.';

/** Family: manage the medication schedule. Shown at `/family/medications`. */
export function MedicationsPage() {
  const store = useStore();
  const { medications, doses, settings } = useAppData();
  const patient = usePatient();
  const now = useNow(30_000);
  const [mode, setMode] = useState<Mode>(LIST);
  const [message, setMessage] = useState('');
  const focusNext = useRef<string | null>(null);

  useEffect(() => {
    if (focusNext.current === null) return;
    document.getElementById(focusNext.current)?.focus();
    focusNext.current = null;
  });

  // Another tab, or a data reset, can take away the medication that is open.
  const openId = 'id' in mode ? mode.id : null;
  const vanished = openId !== null && !medications.some((medication) => medication.id === openId);
  useEffect(() => {
    if (!vanished) return;
    setMode(LIST);
    setMessage(GONE);
  }, [vanished]);

  const open = (next: Mode) => {
    setMessage('');
    setMode(next);
  };

  const close = (focusId: string, text = '') => {
    focusNext.current = focusId;
    setMessage(text);
    setMode(LIST);
  };

  /** Runs a schedule change against the latest data and returns its result. */
  function change<T>(recipe: (draft: AppData, at: Date) => T): T {
    let result: { value: T } | undefined;
    store.update((draft) => {
      result = { value: recipe(draft, new Date()) };
    });
    return result!.value;
  }

  const add = (input: MedicationInput) => {
    const id = createId('med');
    const result = change((draft, at) => addMedication(draft, id, input, at));
    if (result.status === 'invalid') return result.errors;
    if (result.status === 'saved') {
      close(ADD_BUTTON_ID, `Added ${result.medication.name}.`);
    }
    return undefined;
  };

  const save = (id: string, input: MedicationInput) => {
    const result = change((draft, at) => updateMedication(draft, id, input, at));
    if (result.status === 'invalid') return result.errors;
    if (result.status === 'saved') {
      close(editButtonId(id), `Saved ${result.medication.name}. Upcoming doses are up to date.`);
    } else {
      close(ADD_BUTTON_ID, `${GONE} Your changes were not saved.`);
    }
    return undefined;
  };

  const setActive = ({ id, name }: Medication, active: boolean) => {
    const found = change((draft, at) => setMedicationActive(draft, id, active, at));
    const done = active
      ? `Started ${name} again.`
      : `Stopped ${name}. Its upcoming doses were removed.`;
    close(toggleButtonId(id), found ? done : GONE);
  };

  const remove = ({ id, name }: Medication) => {
    const found = change((draft, at) => removeMedication(draft, id, at));
    close(ADD_BUTTON_ID, found ? `Removed ${name}. Past doses are kept.` : GONE);
  };

  const renderList = (list: Medication[]) => (
    <ul className="m-0 list-none divide-y p-0">
      {list.map((medication) =>
        mode.kind === 'edit' && mode.id === medication.id ? (
          <li key={medication.id} className="py-3 first:pt-0 last:pb-0">
            <h3 className="break-words">Edit {medication.name}</h3>
            <MedicationForm
              label={`Edit ${medication.name}`}
              initial={{
                name: medication.name,
                instructions: medication.instructions,
                days: [...medication.days],
                slots: [...medication.slots],
              }}
              slotTimes={settings.slotTimes}
              submitLabel="Save changes"
              onSubmit={(input) => save(medication.id, input)}
              onCancel={() => close(editButtonId(medication.id))}
            />
          </li>
        ) : (
          <MedicationItem
            key={medication.id}
            medication={medication}
            confirming={mode.kind === 'remove' && mode.id === medication.id}
            onEdit={() => open({ kind: 'edit', id: medication.id })}
            onSetActive={(active) => setActive(medication, active)}
            onAskRemove={() => open({ kind: 'remove', id: medication.id })}
            onCancelRemove={() => close(removeButtonId(medication.id))}
            onRemove={() => remove(medication)}
          />
        ),
      )}
    </ul>
  );

  const current = medications.filter((medication) => medication.active);
  const stopped = medications.filter((medication) => !medication.active);

  return (
    <Page
      title="Medications"
      description={patient ? `The medication schedule for ${patient.name}.` : undefined}
    >
      {/* Stays in the page so it is announced, without leaving a gap while empty. */}
      <p role="status" className="m-0 font-semibold empty:-mt-4">
        {message}
      </p>

      {mode.kind === 'add' ? (
        <Card title="Add a medication">
          <MedicationForm
            label="Add a medication"
            initial={NEW_MEDICATION}
            slotTimes={settings.slotTimes}
            submitLabel="Add medication"
            onSubmit={add}
            onCancel={() => close(ADD_BUTTON_ID)}
          />
        </Card>
      ) : (
        <div>
          <Button id={ADD_BUTTON_ID} onClick={() => open({ kind: 'add' })}>
            Add a medication
          </Button>
        </div>
      )}

      <Card title="Current medications">
        {current.length === 0 ? <p>No current medications. Use "Add a medication" to start a schedule.</p> : renderList(current)}
      </Card>

      {stopped.length > 0 && <Card title="Stopped medications">{renderList(stopped)}</Card>}

      <WeekGrid doses={doses} now={now} />
    </Page>
  );
}
