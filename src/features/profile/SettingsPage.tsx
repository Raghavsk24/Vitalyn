import { useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Page } from '@/components';
import { FamilyAccess } from '@/features/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ACCOUNT_NAME_MAX_LENGTH, useCurrentUser } from '@/data';
import { Documents } from './Documents';
import { saveProfile, useProfile } from './profile';

function Section({ title, detail, children }: { title: string; detail: string; children: ReactNode }) {
  return (
    <section className="grid gap-5 rounded-3xl border bg-card/90 p-6 shadow-soft lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10 lg:p-8">
      <div>
        <h2>{title}</h2>
        <p className="m-0 text-muted-foreground">{detail}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
    </section>
  );
}

const FIELD = 'flex flex-col gap-2 font-medium';

/** Patient: their details, medical history and documents. */
export function SettingsPage() {
  const user = useCurrentUser()!;
  const profile = useProfile(user.id);
  const [draft, setDraft] = useState(() => ({
    name: profile.name || user.name,
    location: profile.location,
    age: profile.age,
    history: profile.history,
  }));
  const field = (key: keyof typeof draft) => ({
    value: draft[key],
    onChange: (event: { target: { value: string } }) => {
      const { value } = event.target;
      setDraft((current) => ({ ...current, [key]: value }));
    },
  });
  const save = (event: FormEvent) => {
    event.preventDefault();
    saveProfile(user.id, draft);
    toast.success('Saved.');
  };

  return (
    <Page title="Settings" quiet>
      <form onSubmit={save} className="flex flex-col gap-6">
        <Section title="About you" detail="Who you are and where you live.">
          <label className={FIELD}>
            Name
            <Input maxLength={ACCOUNT_NAME_MAX_LENGTH} autoComplete="name" {...field('name')} />
          </label>
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_8rem]">
            <label className={FIELD}>
              Where you live
              <Input maxLength={120} placeholder="City, state" {...field('location')} />
            </label>
            <label className={FIELD}>
              Age
              <Input type="number" min={0} max={130} inputMode="numeric" {...field('age')} />
            </label>
          </div>
        </Section>
        <Section title="Medical history" detail="Conditions, surgeries and allergies.">
          <label className={FIELD}>
            Past medical history
            <Textarea rows={6} maxLength={4000} {...field('history')} />
          </label>
          <Button type="submit" className="h-9 self-end px-6 text-sm">
            Save changes
          </Button>
        </Section>
      </form>
      <Section title="Medical documents" detail="Reports, prescriptions and test results.">
        <Documents userId={user.id} />
      </Section>
      <Section title="My family" detail="You decide who can see your information.">
        <FamilyAccess />
      </Section>
    </Page>
  );
}
