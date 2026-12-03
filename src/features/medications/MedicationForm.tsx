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
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SLOT_LABELS } from './labels';
import { ALL_DAYS, type MedicationErrors, type MedicationInput } from './schedule';

const FIELDS = ['name', 'instructions', 'days', 'slots'] as const;

const ERROR = 'm-0 font-semibold text-danger-foreground';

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

/** A checkbox with its label as one large target. */
function Choice({
  id,
  checked,
  onChange,
  children,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: string;
}) {
  return (
    <Label
      htmlFor={id}
      className="min-h-10 cursor-pointer rounded-md border border-input px-3 py-2 text-base font-normal has-data-[state=checked]:border-primary has-data-[state=checked]:bg-accent"
    >
      <Checkbox
        id={id}
        className="size-5"
        checked={checked}
        onCheckedChange={(value) => onChange(value === true)}
      />
      {children}
    </Label>
  );
}

function Choices({
  legend,
  describedBy,
  children,
}: {
  legend: string;
  describedBy: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <fieldset aria-describedby={describedBy} className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-1.5 px-0 font-semibold">{legend}</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(10rem,100%),1fr))] gap-2">
        {children}
      </div>
    </fieldset>
  );
}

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
  /** The first box of a group carries the field's id, so focus can go there. */
  const choiceId = (field: 'days' | 'slots', index: number) =>
    index === 0 ? fieldId(field) : `${fieldId(field)}-${index}`;
  const errorId = (field: keyof MedicationInput) =>
    errors[field] ? `${fieldId(field)}-error` : undefined;
  const error = (field: keyof MedicationInput) =>
    errors[field] && (
      <p id={errorId(field)} className={`${ERROR} mt-1`}>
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
    <form className="flex flex-col gap-4" aria-label={label} onSubmit={submit} noValidate>
      {FIELDS.some((field) => errors[field]) && (
        <p role="alert" className={ERROR}>
          Not saved. Please fix the problems marked below.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={fieldId('name')} className="text-base font-semibold">
          Name
        </Label>
        <Input
          id={fieldId('name')}
          className="h-10"
          value={input.name}
          onChange={(event) => change({ name: event.target.value })}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errorId('name')}
          autoComplete="off"
          autoFocus
        />
        {error('name')}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={fieldId('instructions')} className="text-base font-semibold">
          Instructions
        </Label>
        <Textarea
          id={fieldId('instructions')}
          rows={3}
          value={input.instructions}
          onChange={(event) => change({ instructions: event.target.value })}
          aria-invalid={Boolean(errors.instructions)}
          aria-describedby={errorId('instructions')}
        />
        {error('instructions')}
      </div>

      <div>
        <Choices legend="Days of the week" describedBy={errorId('days')}>
          {ALL_DAYS.map((day, index) => (
            <Choice
              key={day}
              id={choiceId('days', index)}
              checked={input.days.includes(day)}
              onChange={(on) => change({ days: toggle(input.days, day, on) })}
            >
              {WEEKDAY_NAMES[day]}
            </Choice>
          ))}
        </Choices>
        {error('days')}
      </div>

      <div>
        <Choices legend="Time of day" describedBy={errorId('slots')}>
          {SLOTS.map((slot, index) => (
            <Choice
              key={slot}
              id={choiceId('slots', index)}
              checked={input.slots.includes(slot)}
              onChange={(on) => change({ slots: toggle(input.slots, slot, on) })}
            >
              {`${SLOT_LABELS[slot]} (${formatTime(dueAtFor(today, slot, slotTimes))})`}
            </Choice>
          ))}
        </Choices>
        {error('slots')}
      </div>

      <p className="m-0 text-sm text-muted-foreground">
        Saving changes only the doses still to come. Past doses and doses already acted on stay as
        they are, and times that have passed today are not added.
      </p>

      <div className="flex flex-wrap gap-3">
        <Button type="submit">{submitLabel}</Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
