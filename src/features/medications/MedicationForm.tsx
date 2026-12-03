import { useId, useState, type FormEvent } from 'react';
import {
  dueAtFor,
  formatTime,
  SLOTS,
  toLocalDateString,
  WEEKDAY_NAMES,
  type SlotTimes,
} from '../../data';
import { Button } from '@/components';
import { SLOT_LABELS } from './labels';
import { ALL_DAYS, type MedicationErrors, type MedicationInput } from './schedule';

const FIELDS = ['name', 'instructions', 'days', 'slots'] as const;

export interface MedicationFormProps {
  /** Names the form for screen readers. */
  label: string;
  initial: MedicationInput;
  slotTimes: SlotTimes;
  submitLabel: string;
  /** Saves the input, or returns what is wrong with it. */
  onSubmit: (input: MedicationInput) => MedicationErrors | undefined;
  onCancel: () => void;
}

const toggle = <T,>(values: T[], value: T, on: boolean) =>
  on ? [...values, value] : values.filter((other) => other !== value);

export function MedicationForm({
  label,
  initial,
  slotTimes,
  submitLabel,
  onSubmit,
  onCancel,
}: MedicationFormProps) {
  const id = useId();
  const [input, setInput] = useState(initial);
  const [errors, setErrors] = useState<MedicationErrors>({});
  const today = toLocalDateString();

  const fieldId = (field: keyof MedicationInput) => `${id}-${field}`;
  const errorId = (field: keyof MedicationInput) =>
    errors[field] ? `${fieldId(field)}-error` : undefined;
  const error = (field: keyof MedicationInput) =>
    errors[field] && (
      <p id={errorId(field)} className="med-error">
        {errors[field]}
      </p>
    );
  const change = (changes: Partial<MedicationInput>) =>
    setInput((current) => ({ ...current, ...changes }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = onSubmit(input) ?? {};
    setErrors(found);
    const first = FIELDS.find((field) => found[field]);
    if (first) document.getElementById(fieldId(first))?.focus();
  };

  return (
    <form className="stack" aria-label={label} onSubmit={submit} noValidate>
      {FIELDS.some((field) => errors[field]) && (
        <p role="alert" className="med-error">
          Not saved. Please fix the problems marked below.
        </p>
      )}

      <div>
        <label className="field">
          Name
          <input
            id={fieldId('name')}
            value={input.name}
            onChange={(event) => change({ name: event.target.value })}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errorId('name')}
            autoComplete="off"
            autoFocus
          />
        </label>
        {error('name')}
      </div>

      <div>
        <label className="field">
          Instructions
          <textarea
            id={fieldId('instructions')}
            rows={3}
            value={input.instructions}
            onChange={(event) => change({ instructions: event.target.value })}
            aria-invalid={Boolean(errors.instructions)}
            aria-describedby={errorId('instructions')}
          />
        </label>
        {error('instructions')}
      </div>

      <fieldset aria-describedby={errorId('days')}>
        <legend>Days of the week</legend>
        <div className="med-choices">
          {ALL_DAYS.map((day) => (
            <label key={day} className="choice">
              <input
                id={day === 0 ? fieldId('days') : undefined}
                type="checkbox"
                checked={input.days.includes(day)}
                onChange={(event) => change({ days: toggle(input.days, day, event.target.checked) })}
              />
              {WEEKDAY_NAMES[day]}
            </label>
          ))}
        </div>
        {error('days')}
      </fieldset>

      <fieldset aria-describedby={errorId('slots')}>
        <legend>Time of day</legend>
        <div className="med-choices">
          {SLOTS.map((slot, index) => (
            <label key={slot} className="choice">
              <input
                id={index === 0 ? fieldId('slots') : undefined}
                type="checkbox"
                checked={input.slots.includes(slot)}
                onChange={(event) =>
                  change({ slots: toggle(input.slots, slot, event.target.checked) })
                }
              />
              {SLOT_LABELS[slot]} ({formatTime(dueAtFor(today, slot, slotTimes))})
            </label>
          ))}
        </div>
        {error('slots')}
      </fieldset>

      <p className="muted">
        Saving changes only the doses still to come. Past doses and doses already acted on stay as
        they are, and times that have passed today are not added.
      </p>

      <div className="row">
        <Button type="submit">{submitLabel}</Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
