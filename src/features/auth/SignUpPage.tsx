import { useId, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Page } from '@/components';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  ACCOUNT_NAME_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  useAccounts,
  type Accounts,
  type Role,
} from '@/data';
import { FieldError, FormError, messageOf, TEXT_LINK, TextField, WIDE_BUTTON } from './fields';
import { PRODUCT_LIMITS } from './limits';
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

type Errors = Partial<Record<'name' | 'email' | 'password' | 'role' | 'limits', string>>;

function validate(name: string, email: string, password: string, role: string, accepted: boolean) {
  const errors: Errors = {};
  if (!name) errors.name = 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';
  if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (!role) errors.role = 'Choose who you are. This cannot be changed later.';
  if (!accepted) errors.limits = 'Tick the box to show you have read the limits.';
  return errors;
}

function CheckEmail({ accounts, email }: { accounts: Accounts; email: string }) {
  return (
    <Page title="Confirm your email">
      <Card className="max-w-md">
        <CardContent className="flex flex-col gap-3">
          <p role="status" className="m-0">
            We sent a link to <strong className="break-all">{email}</strong>. Open it to finish
            creating your account.
          </p>
          <p className="m-0">
            Nothing arrived? Check your spam folder. If you already have an account with this
            address, no new one was made: sign in instead.
          </p>
          <ResendConfirmation accounts={accounts} email={email} />
        </CardContent>
      </Card>
      <p>
        <Link className={TEXT_LINK} to="/login">
          Go to sign in
        </Link>
      </p>
    </Page>
  );
}

function SignUpForm({ accounts }: { accounts: Accounts }) {
  const [role, setRole] = useState<Role | ''>('');
  const [accepted, setAccepted] = useState(false);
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
    const found = validate(name, email, password, role, accepted);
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
    <Page title="Create an account">
      <Card className="max-w-xl">
        <CardContent>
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

            <div className="flex flex-col gap-2 rounded-md border bg-muted p-3">
              <h2 className="m-0">What Vitalyn does not do</h2>
              <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
                {PRODUCT_LIMITS.map((limit) => (
                  <li key={limit}>{limit}</li>
                ))}
              </ul>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 font-medium">
                <Checkbox
                  className="size-6 bg-background"
                  checked={accepted}
                  onCheckedChange={(value) => {
                    setAccepted(value === true);
                    setErrors((found) => ({ ...found, limits: undefined }));
                  }}
                  aria-invalid={errors.limits ? true : undefined}
                  aria-describedby={errors.limits ? `${id}-limits-error` : undefined}
                  required
                />
                I have read and understand these limits
              </label>
              <FieldError id={`${id}-limits-error`}>{errors.limits}</FieldError>
            </div>

            <p className="m-0">
              Read{' '}
              <Link className="underline" to="/privacy">
                what is stored and who sees it
              </Link>
              .
            </p>
            <FormError>{failure}</FormError>
            <Button type="submit" className={WIDE_BUTTON} disabled={busy}>
              {busy ? 'Creating account…' : 'Create account'}
            </Button>
          </form>
        </CardContent>
      </Card>
      <p>
        Already have an account?{' '}
        <Link className={TEXT_LINK} to="/login">
          Sign in
        </Link>
      </p>
    </Page>
  );
}

/** Shown at `/signup`. Needs a router but no data. */
export function SignUpPage() {
  const accounts = useAccounts();
  return accounts ? <SignUpForm accounts={accounts} /> : <NotSetUp title="Create an account" />;
}
