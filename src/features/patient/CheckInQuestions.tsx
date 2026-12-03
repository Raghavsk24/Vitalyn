import { useId, useState, type FormEvent } from 'react';
import { Button, Card, Page } from '@/components';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { useStore, type Feeling, type User } from '@/data';
import { EmergencyAdvice } from './EmergencyAdvice';
import { recordSkippedCheckIn, saveCheckInAnswers } from './records';
import type { DoseGroup } from './schedule';
import { useScreenFocus } from './useScreenFocus';

const FEELINGS: readonly Option<Feeling>[] = [
  { value: 1, label: '1 - Very bad' },
  { value: 2, label: '2 - Bad' },
  { value: 3, label: '3 - Okay' },
  { value: 4, label: '4 - Good' },
  { value: 5, label: '5 - Very good' },
];

const YES_NO: readonly Option<boolean>[] = [
  { value: true, label: 'Yes' },
  { value: false, label: 'No' },
];

const STEPS = ['feeling', 'ate', 'safety', 'struggles'] as const;

interface Option<T> {
  value: T;
  label: string;
}

interface QuestionProps<T> {
  question: string;
  options: readonly Option<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
}

/** One question with its answers as large radio buttons. */
function Question<T>({ question, options, value, onChange }: QuestionProps<T>) {
  const heading = useScreenFocus<HTMLHeadingElement>();
  const id = useId();
  const chosen = options.find((option) => option.value === value);
  return (
    <div>
      <h2 id={id} ref={heading} tabIndex={-1}>
        {question}
      </h2>
      <RadioGroup
        aria-labelledby={id}
        className="gap-2"
        value={chosen?.label ?? ''}
        onValueChange={(label) => {
          const option = options.find((candidate) => candidate.label === label);
          if (option) onChange(option.value);
        }}
      >
        {options.map((option) => (
          <label
            key={option.label}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-input bg-card px-3 py-2 has-data-[state=checked]:border-navy has-data-[state=checked]:bg-info"
          >
            <RadioGroupItem value={option.label} className="size-6 bg-card" />
            {option.label}
          </label>
        ))}
      </RadioGroup>
    </div>
  );
}

function Struggles({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const heading = useScreenFocus<HTMLHeadingElement>();
  const id = useId();
  return (
    <div>
      <h2 ref={heading} tabIndex={-1}>
        <label htmlFor={id}>Is anything hard for you right now?</label>
      </h2>
      <p className="text-muted-foreground">You can leave this empty.</p>
      <Textarea
        id={id}
        rows={4}
        className="field-sizing-fixed text-base"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

export interface CheckInQuestionsProps {
  group: DoseGroup;
  /** The doses are already recorded: nothing here leads back to the medicine. */
  afterDose?: boolean;
  contacts: readonly User[];
  /** A fall, dizziness or chest pain has been reported today. */
  emergency: boolean;
  onEmergency: () => void;
  /** Leaves the questions for the medicine. Not used after the dose. */
  onShowMedicine: () => void;
  /** Back to today. `saved` is true when answers were just saved. */
  onExit: (saved?: boolean) => void;
}

/** The tap check-in, one question per step. It can be skipped at every step. */
export function CheckInQuestions({
  group,
  afterDose = false,
  contacts,
  emergency,
  onEmergency,
  onShowMedicine,
  onExit,
}: CheckInQuestionsProps) {
  const store = useStore();
  const [index, setIndex] = useState(0);
  const [feeling, setFeeling] = useState<Feeling>();
  const [ate, setAte] = useState<boolean>();
  const [unwell, setUnwell] = useState<boolean>();
  const [struggles, setStruggles] = useState('');
  const [checkInId, setCheckInId] = useState<string>();
  const [unanswered, setUnanswered] = useState(false);
  const step = STEPS[index]!;

  /** Saving a check-in must never stand between the patient and their medicine. */
  const attempt = (write: () => void) => {
    try {
      write();
    } catch (error) {
      console.error('The check-in could not be saved.', error);
    }
  };

  /** Returns true when the answers were saved. */
  const save = (fallDizzyOrChestPain: boolean) => {
    if (feeling === undefined || ate === undefined) return false;
    const answers = { feeling, ate, fallDizzyOrChestPain, struggles: struggles.trim() };
    let saved = false;
    attempt(() => {
      setCheckInId(saveCheckInAnswers(store, { doseIds: group.doseIds, answers, checkInId }));
      saved = true;
    });
    return saved;
  };

  const goTo = (target: number) => {
    setUnanswered(false);
    setIndex(target);
  };

  const answer = <T,>(set: (value: T) => void, value: T) => {
    set(value);
    setUnanswered(false);
  };

  /** A "yes" is saved on the tap itself, in case the patient goes no further. */
  const answerSafety = (value: boolean) => {
    answer(setUnwell, value);
    if (value) {
      onEmergency();
      save(true);
    }
  };

  const finish = () => {
    const saved = save(unwell === true);
    if (afterDose) onExit(saved);
    else onShowMedicine();
  };

  const skip = () => {
    // On the last, optional step the real questions are answered: keep them.
    if (step === 'struggles') {
      finish();
      return;
    }
    if (afterDose) {
      onExit();
      return;
    }
    attempt(() => recordSkippedCheckIn(store, group.doseIds));
    onShowMedicine();
  };

  const next = (event: FormEvent) => {
    event.preventDefault();
    if (step === 'struggles') {
      finish();
      return;
    }
    const given = { feeling, ate, safety: unwell }[step];
    if (given === undefined) {
      setUnanswered(true);
      return;
    }
    if (step === 'safety') save(unwell === true);
    goTo(index + 1);
  };

  const advice = emergency && <EmergencyAdvice contacts={contacts} announce={step === 'safety'} />;

  const lastLabel = afterDose ? 'Save my check-in' : 'Save and show my medicine';

  return (
    <Page title="Check-in" description={`Question ${index + 1} of ${STEPS.length}`}>
      {step !== 'safety' && advice}
      <form className="flex flex-col gap-2" onSubmit={next} noValidate>
        {step === 'feeling' && (
          <Question
            key={step}
            question="How do you feel today?"
            options={FEELINGS}
            value={feeling}
            onChange={(value) => answer(setFeeling, value)}
          />
        )}
        {step === 'ate' && (
          <Question
            key={step}
            question="Have you eaten?"
            options={YES_NO}
            value={ate}
            onChange={(value) => answer(setAte, value)}
          />
        )}
        {step === 'safety' && (
          <Question
            key={step}
            question="Have you had a fall, dizziness or chest pain?"
            options={YES_NO}
            value={unwell}
            onChange={answerSafety}
          />
        )}
        {step === 'struggles' && <Struggles value={struggles} onChange={setStruggles} />}
        {step === 'safety' && advice}
        {unanswered && (
          <Card tone="warning" role="alert">
            <p>Choose an answer, or skip {afterDose ? 'the questions' : 'to your medicine'}.</p>
          </Card>
        )}
        <Button type="submit" block className="mt-2">
          {step === 'struggles' ? lastLabel : 'Next'}
        </Button>
        <Button variant="secondary" block onClick={skip}>
          {afterDose ? 'Skip the questions' : 'Skip and show my medicine'}
        </Button>
        <Button variant="secondary" block onClick={() => (index === 0 ? onExit() : goTo(index - 1))}>
          {index === 0 ? 'Back to today' : 'Previous question'}
        </Button>
      </form>
    </Page>
  );
}
