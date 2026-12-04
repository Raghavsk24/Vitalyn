import { Plus, Search, X } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Button, Card, Page } from '@/components';
import { Input } from '@/components/ui/input';
import { useAppData, useStore } from '@/data';
import { cn } from '@/lib/utils';
import { searchMedicines } from '../medications/catalog';
import {
  COMPARTMENTS,
  dispenserEntries,
  saveDispenser,
  type Cell,
  type DispenserEntry,
} from '../medications/dispenser';
import { NAME_MAX_LENGTH } from '../medications/schedule';
import { NOT_SAVED } from './text';
import { useScreenFocus } from './useScreenFocus';

export type SetupStep = 'add' | 'fill';

const UNITS = [
  { value: 'tablets', one: 'tablet' },
  { value: 'pills', one: 'pill' },
  { value: 'mg', one: 'mg' },
  { value: 'g', one: 'g' },
] as const;

type Unit = (typeof UNITS)[number]['value'];

const amountText = (amount: number, unit: Unit) =>
  `${amount} ${amount === 1 ? UNITS.find((item) => item.value === unit)!.one : unit}`;

const NUMBER =
  'flex size-6 shrink-0 items-center justify-center rounded-full bg-green text-xs font-bold text-navy';

/** Patient: add medicines, then place them in the organizer's compartments. */
export function DispenserSetup({ start, onExit }: { start: SetupStep; onExit: () => void }) {
  const store = useStore();
  const { medications } = useAppData();
  const [original] = useState(() => dispenserEntries(medications));
  const [entries, setEntries] = useState<DispenserEntry[]>(original);
  const [step, setStep] = useState<SetupStep>(start);
  const [selected, setSelected] = useState(0);
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const heading = useScreenFocus<HTMLHeadingElement>();

  const current = entries[selected] ?? entries[0];
  const unplaced = entries.filter((entry) => entry.cells.length === 0);
  const canSave = unplaced.length === 0 && (entries.length > 0 || original.length > 0);

  const toggle = (cell: Cell) => {
    setEntries(
      entries.map((entry) =>
        entry !== current
          ? entry
          : {
              ...entry,
              cells: entry.cells.includes(cell)
                ? entry.cells.filter((item) => item !== cell)
                : [...entry.cells, cell],
            },
      ),
    );
  };
  const remove = (entry: DispenserEntry) => {
    setEntries(entries.filter((item) => item !== entry));
    setSelected(0);
  };

  const save = async () => {
    setSaving(true);
    try {
      store.update((draft) => saveDispenser(draft, entries, new Date()));
      await store.confirm?.();
    } catch (error) {
      setSaving(false);
      console.error('The dispenser could not be saved.', error);
      setProblem(NOT_SAVED);
      return;
    }
    onExit();
  };

  return (
    <Page
      title={step === 'add' ? 'Add your medicines' : 'Fill your pill dispenser'}
      headingRef={heading}
    >
      {step === 'add' ? (
        <>
          <AddMedicine
            taken={entries.map((entry) => entry.name.toLowerCase())}
            onAdd={(entry) => {
              setSelected(entries.length);
              setEntries([...entries, entry]);
            }}
          />
          {entries.length > 0 && (
            <Card title="Your medicines">
              <ol aria-label="Your medicines" className="m-0 flex list-none flex-col gap-2 p-0">
                {entries.map((entry, index) => (
                  <li key={`${entry.name} ${entry.instructions}`} className="flex items-center gap-3">
                    <span aria-hidden="true" className={NUMBER}>
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong>{entry.name}</strong>{' '}
                      <span className="text-muted-foreground">{entry.instructions}</span>
                    </span>
                    <Button
                      variant="secondary"
                      aria-label={`Remove ${entry.name}`}
                      onClick={() => remove(entry)}
                    >
                      <X aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ol>
            </Card>
          )}
          <div className="flex flex-wrap gap-3">
            <Button disabled={entries.length === 0} onClick={() => setStep('fill')}>
              Next: fill the dispenser
            </Button>
            <Button variant="secondary" onClick={onExit}>
              Cancel
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="m-0">Choose a medicine, then click every compartment it goes in.</p>
          <div role="group" aria-label="Medicine to place" className="flex flex-wrap gap-2">
            {entries.map((entry, index) => (
              <button
                key={`${entry.name} ${entry.instructions}`}
                type="button"
                aria-pressed={entry === current}
                onClick={() => setSelected(index)}
                className={cn(
                  'flex min-h-12 items-center gap-2 rounded-full border bg-white py-1 pr-4 pl-2 text-left',
                  entry === current && 'border-green-deep ring-2 ring-green',
                )}
              >
                <span aria-hidden="true" className={NUMBER}>
                  {index + 1}
                </span>
                <span>
                  <strong>{entry.name}</strong>{' '}
                  <span className="text-muted-foreground">{entry.instructions}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 lg:grid-flow-col lg:grid-cols-7 lg:grid-rows-2">
            {COMPARTMENTS.map(({ cell, label }) => {
              const inside = entries.flatMap((entry, index) =>
                entry.cells.includes(cell) ? [index + 1] : [],
              );
              const on = current?.cells.includes(cell) ?? false;
              return (
                <button
                  key={cell}
                  type="button"
                  aria-label={label}
                  aria-pressed={on}
                  disabled={!current}
                  onClick={() => toggle(cell)}
                  className={cn(
                    'flex min-h-28 min-w-0 flex-col items-start justify-between gap-2 rounded-2xl border bg-white p-3 text-left hover:border-green-deep',
                    on && 'border-green-deep bg-accent',
                  )}
                >
                  <span className="text-sm font-medium">{label}</span>
                  <span className="flex flex-wrap gap-1">
                    {inside.map((number) => (
                      <span key={number} className={NUMBER}>
                        {number}
                      </span>
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
          {unplaced.length > 0 && (
            <p className="m-0 text-muted-foreground">
              Still to place: {unplaced.map((entry) => entry.name).join(', ')}.
            </p>
          )}
          {problem && (
            <Card tone="warning" role="alert">
              <p>{problem}</p>
            </Card>
          )}
          <div className="flex flex-wrap gap-3">
            <Button disabled={!canSave || saving} onClick={() => void save()}>
              {saving ? 'Saving…' : 'Save dispenser'}
            </Button>
            <Button variant="secondary" onClick={() => setStep('add')}>
              Add more medicines
            </Button>
            {current && (
              <Button variant="secondary" onClick={() => remove(current)}>
                Remove {current.name}
              </Button>
            )}
            <Button variant="secondary" onClick={onExit}>
              Cancel
            </Button>
          </div>
        </>
      )}
    </Page>
  );
}

/** Search with suggestions, then say how much. A name not suggested can be added too. */
function AddMedicine({
  taken,
  onAdd,
}: {
  taken: readonly string[];
  onAdd: (entry: DispenserEntry) => void;
}) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [name, setName] = useState<string>();
  const [amount, setAmount] = useState('1');
  const [unit, setUnit] = useState<Unit>('tablets');

  const typed = query.trim().replace(/\s+/g, ' ');
  const found = searchMedicines(typed);
  const own = typed && !found.some((item) => item.toLowerCase() === typed.toLowerCase());
  const repeated = name !== undefined && taken.includes(name.toLowerCase());
  const valid = Number(amount) > 0;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name === undefined || repeated || !valid) return;
    onAdd({ name, instructions: amountText(Number(amount), unit), cells: [] });
    setName(undefined);
    setQuery('');
    setAmount('1');
  };

  return (
    <Card>
      <div className="flex flex-col gap-3">
        <label htmlFor={id} className="font-semibold">
          Search medicines
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={id}
            className="pl-9"
            autoComplete="off"
            maxLength={NAME_MAX_LENGTH}
            placeholder="Start typing a name"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setName(undefined);
            }}
          />
        </div>
        {name === undefined && typed && (
          <ul aria-label="Suggestions" className="m-0 flex list-none flex-col gap-1 p-0">
            {[...found, ...(own ? [typed] : [])].map((item) => (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => {
                    setName(item);
                    setQuery(item);
                  }}
                  className="flex min-h-12 w-full items-center gap-2 rounded-xl px-3 text-left hover:bg-accent"
                >
                  <Plus aria-hidden="true" className="size-4 shrink-0" />
                  {own && item === typed ? `Add “${item}”` : item}
                </button>
              </li>
            ))}
          </ul>
        )}
        {name !== undefined && (
          <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
            <label className="flex w-28 flex-col gap-1 font-semibold">
              Amount
              <Input
                type="number"
                min={0}
                step="any"
                inputMode="decimal"
                className="font-normal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 font-semibold">
              Unit
              <select
                className="min-h-12 rounded-md border bg-white px-3 font-normal"
                value={unit}
                onChange={(event) => setUnit(event.target.value as Unit)}
              >
                {UNITS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.value}
                  </option>
                ))}
              </select>
            </label>
            <Button type="submit" disabled={repeated || !valid}>
              Add {name}
            </Button>
            {repeated && <p className="m-0 w-full">{name} is already on your list.</p>}
          </form>
        )}
      </div>
    </Card>
  );
}
