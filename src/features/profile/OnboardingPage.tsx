import { ArrowLeft, Cake, Check, FileText, HeartPulse, MapPin, UserRound } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { AppBackdrop } from '@/app/AppBackdrop';
import { HOME_PATH } from '@/app/paths';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ACCOUNT_NAME_MAX_LENGTH, useCurrentUser } from '@/data';
import { Brand } from '@/features/landing/sections/shared';
import { cn } from '@/lib/utils';
import { Documents } from './Documents';
import { saveProfile, useProfile } from './profile';

const STEPS = [
  {
    key: 'name',
    icon: UserRound,
    question: 'What should we call you?',
    hint: 'Your full name or the one you like best.',
  },
  { key: 'location', icon: MapPin, question: 'Where do you live?', hint: 'A city and state is enough.' },
  { key: 'age', icon: Cake, question: 'How old are you?', hint: 'In years.' },
  {
    key: 'history',
    icon: HeartPulse,
    question: 'What is your medical history?',
    hint: 'Tap any that apply, then add anything else.',
  },
  {
    key: 'documents',
    icon: FileText,
    question: 'Any medical documents to add?',
    hint: 'You can also do this later in Settings.',
  },
] as const;

const CONDITIONS = [
  'High blood pressure',
  'Diabetes',
  'Heart disease',
  'Arthritis',
  'Asthma',
  'Stroke',
  'High cholesterol',
  'Memory problems',
];

const BIG = 'h-16 rounded-2xl bg-white px-5 text-xl md:text-xl';

/** Adds the condition as a line of its own, or takes that line away. */
function toggleLine(text: string, line: string) {
  const lines = text.split('\n').filter(Boolean);
  return (lines.includes(line) ? lines.filter((item) => item !== line) : [...lines, line]).join('\n');
}

/** Patient: the first-time questions, one at a time. */
export function OnboardingPage() {
  const user = useCurrentUser()!;
  const profile = useProfile(user.id);
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState(() => ({
    name: profile.name || user.name,
    location: profile.location,
    age: profile.age,
    history: profile.history,
  }));
  const step = STEPS[index]!;
  const last = index === STEPS.length - 1;
  const Icon = step.icon;
  useEffect(() => {
    document.title = 'Welcome - Vitalyn';
  }, []);

  const set = (key: keyof typeof draft, value: string) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const finish = () => {
    saveProfile(user.id, { ...draft, onboarded: true });
    navigate(HOME_PATH.patient, { replace: true });
  };
  const next = (event: FormEvent) => {
    event.preventDefault();
    if (last) finish();
    else {
      saveProfile(user.id, draft);
      setIndex(index + 1);
    }
  };

  return (
    <div className="app-content flex min-h-svh flex-col px-5 py-6 md:px-10">
      <AppBackdrop />
      <header className="flex items-center justify-between gap-3">
        <Brand className="text-2xl" />
        <Button type="button" variant="ghost" className="h-12" onClick={finish}>
          Skip setup
        </Button>
      </header>
      <main id="main" className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center py-8">
        <div
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={index + 1}
          className="mb-8 flex gap-2"
        >
          {STEPS.map((item, position) => (
            <span key={item.key} className="h-2 flex-1 overflow-hidden rounded-full bg-white">
              <span
                className={cn(
                  'block h-full origin-left rounded-full bg-green transition-transform duration-500',
                  position <= index ? 'scale-x-100' : 'scale-x-0',
                )}
              />
            </span>
          ))}
        </div>
        <form
          onSubmit={next}
          className="rounded-[2.5rem] border border-white bg-white/80 p-7 shadow-soft backdrop-blur-xl md:p-12"
        >
          <div
            key={step.key}
            className="flex animate-in flex-col gap-6 duration-500 fade-in slide-in-from-right-8"
          >
            <span className="flex size-16 items-center justify-center rounded-2xl bg-green">
              <Icon aria-hidden="true" className="size-8" />
            </span>
            <div>
              <h1 id="question">{step.question}</h1>
              <p className="m-0 text-lg text-muted-foreground">{step.hint}</p>
            </div>
            {step.key === 'name' && (
              <Input
                autoFocus
                aria-labelledby="question"
                autoComplete="name"
                maxLength={ACCOUNT_NAME_MAX_LENGTH}
                className={BIG}
                value={draft.name}
                onChange={(event) => set('name', event.target.value)}
              />
            )}
            {step.key === 'location' && (
              <Input
                autoFocus
                aria-labelledby="question"
                maxLength={120}
                placeholder="City, state"
                className={BIG}
                value={draft.location}
                onChange={(event) => set('location', event.target.value)}
              />
            )}
            {step.key === 'age' && (
              <Input
                autoFocus
                aria-labelledby="question"
                type="number"
                inputMode="numeric"
                min={0}
                max={130}
                className={cn(BIG, 'max-w-40')}
                value={draft.age}
                onChange={(event) => set('age', event.target.value)}
              />
            )}
            {step.key === 'history' && (
              <>
                <div role="group" aria-label="Common conditions" className="grid grid-cols-2 gap-3">
                  {CONDITIONS.map((condition) => {
                    const chosen = draft.history.split('\n').includes(condition);
                    return (
                      <button
                        key={condition}
                        type="button"
                        aria-pressed={chosen}
                        onClick={() => set('history', toggleLine(draft.history, condition))}
                        className={cn(
                          'flex min-h-14 items-center justify-between gap-2 rounded-2xl border bg-white px-4 py-2 text-left font-medium transition-all hover:-translate-y-0.5',
                          chosen && 'border-primary bg-accent',
                        )}
                      >
                        {condition}
                        {chosen && (
                          <Check aria-hidden="true" className="size-5 shrink-0 text-primary" />
                        )}
                      </button>
                    );
                  })}
                </div>
                <Textarea
                  aria-labelledby="question"
                  rows={4}
                  maxLength={4000}
                  placeholder="Surgeries, allergies, anything else"
                  className="rounded-2xl bg-white p-4"
                  value={draft.history}
                  onChange={(event) => set('history', event.target.value)}
                />
              </>
            )}
            {step.key === 'documents' && <Documents userId={user.id} />}
          </div>
          <div className="mt-10 flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              className={cn('h-12', index === 0 && 'invisible')}
              onClick={() => setIndex(index - 1)}
            >
              <ArrowLeft aria-hidden="true" />
              Back
            </Button>
            <Button type="submit" className="h-14 rounded-2xl px-10 text-lg">
              {last ? 'Finish' : 'Continue'}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
