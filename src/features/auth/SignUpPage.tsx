import { useId, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import {
  ACCOUNT_NAME_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  useAccounts,
  type Accounts,
  type Role,
} from '@/data';
import { AuthCard } from './AuthCard';
import { FieldError, FormError, messageOf, TEXT_LINK, TextField, WIDE_BUTTON } from './fields';
import { NotSetUp } from './NotSetUp';
import { ResendConfirmation } from './ResendConfirmation';

const ROLES: { value: Role; label: string; detail: string }[] = [
  {
    value: 'patient',
    label: 'I am the patient',
    detail: "I take the medicines. I will use the screen on the organizer's phone stand.",
  },
  {
    value: 'family',
    label: 'I am a family member',
    detail: 'I follow how a patient is doing, once they give me an invite code.',
  },
];

type Errors = Partial<Record<'name' | 'email' | 'password' | 'role', string>>;

function validate(name: string, email: string, password: string, role: string) {
  const errors: Errors = {};
  if (!name) errors.name = 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';
  if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (!role) errors.role = 'Choose who you are. This cannot be changed later.';
  return errors;
}

function CheckEmail({ accounts, email }: { accounts: Accounts; email: string }) {
  return (
    <AuthCard title="Confirm your email" tabTitle="Confirm your email">
      <p role="status">
        We sent a link to <strong className="break-all">{email}</strong>. Open it to finish creating
        your account.
      </p>
      <p>
        Nothing arrived? Check your spam folder. If you already have an account with this address,
        no new one was made: sign in instead.
      </p>
      <ResendConfirmation accounts={accounts} email={email} />
      <Link className={cn(TEXT_LINK, 'self-center')} to="/login">
        Go to sign in
      </Link>
    </AuthCard>
  );
}

function SignUpForm({ accounts }: { accounts: Accounts }) {
  const [role, setRole] = useState<Role | ''>('');
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const id = useId();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name')).trim();
    const email = String(data.get('email')).trim();
    const password = String(data.get('password'));
    const found = validate(name, email, password, role);
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length > 0 || !role) {
      // After the errors are on screen, go to the first field that has one.
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    setBusy(true);
    try {
      const result = await accounts.signUp({ name, email, password, role, acceptedLimits: true });
      if (result === 'confirm_email') setConfirmEmail(email);
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setBusy(false);
    }
  };

  if (confirmEmail) return <CheckEmail accounts={accounts} email={confirmEmail} />;

  return (
    <AuthCard
      title="Sign up for Vitalyn"
      tabTitle="Sign up"
      description="Create your account with your email."
      current="/signup"
    >
      <form
        ref={form}
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => void submit(event)}
      >
        <TextField
          label="Your name"
          name="name"
          autoComplete="name"
          maxLength={ACCOUNT_NAME_MAX_LENGTH}
          required
          error={errors.name}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={errors.email}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
          error={errors.password}
        />

        <div className="flex flex-col gap-2">
          <span id={`${id}-role`} className="font-medium">
            Who are you?
          </span>
          <RadioGroup
            value={role}
            onValueChange={(value) => {
              setRole(value as Role);
              setErrors((found) => ({ ...found, role: undefined }));
            }}
            aria-labelledby={`${id}-role`}
            aria-describedby={errors.role ? `${id}-role-error` : undefined}
            required
          >
            {ROLES.map((choice) => (
              <label
                key={choice.value}
                className="flex min-h-12 cursor-pointer items-start gap-3 rounded-md border border-input p-3 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-accent"
              >
                <RadioGroupItem
                  value={choice.value}
                  className="mt-1 size-5"
                  aria-label={choice.label}
                  aria-describedby={`${id}-${choice.value}`}
                  aria-invalid={errors.role ? true : undefined}
                />
                <span className="flex flex-col">
                  <span className="font-medium">{choice.label}</span>
                  <span id={`${id}-${choice.value}`} className="text-muted-foreground">
                    {choice.detail}
                  </span>
                </span>
              </label>
            ))}
          </RadioGroup>
          <FieldError id={`${id}-role-error`}>{errors.role}</FieldError>
        </div>

        <FormError>{failure}</FormError>
        <Button type="submit" variant="success" className={WIDE_BUTTON} disabled={busy}>
          {busy ? 'Creating account…' : 'Sign up with Email'}
        </Button>
      </form>
    </AuthCard>
  );
}

/** Shown at `/signup`. Needs a router but no data. */
export function SignUpPage() {
  const accounts = useAccounts();
  return accounts ? (
    <SignUpForm accounts={accounts} />
  ) : (
    <NotSetUp title="Sign up for Vitalyn" tabTitle="Sign up" />
  );
}
