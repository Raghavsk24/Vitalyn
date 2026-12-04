/** Whole journeys on the development accounts, with the real screens. */
import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { createLocalBackend } from '@/data/local/backend';
import { AccountsApp } from './AccountsApp';

const PASSWORD = 'made-up-passphrase';

let actions: UserEvent;
beforeEach(() => {
  window.history.replaceState(null, '', '/signup');
  actions = userEvent.setup();
});

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const click = async (name: string | RegExp) =>
  actions.click(await screen.findByRole('button', { name }));
const follow = async (name: string) => actions.click(await screen.findByRole('link', { name }));

async function signUp(name: string, role: 'patient' | 'family member') {
  await actions.type(await screen.findByLabelText('Your name'), name);
  await actions.type(screen.getByLabelText('Email'), `${name.toLowerCase()}@example.test`);
  await actions.type(screen.getByLabelText('Password'), PASSWORD);
  const label = role === 'patient' ? 'I am the patient' : 'I am a family member';
  await actions.click(screen.getByRole('radio', { name: label }));
  await actions.click(screen.getByRole('checkbox', { name: /understand these limits/ }));
  await click('Sign up with Email');
}

async function signIn(name: string) {
  await actions.type(await screen.findByLabelText('Email'), `${name.toLowerCase()}@example.test`);
  await actions.type(screen.getByLabelText('Password'), PASSWORD);
  await click('Sign in with Email');
}

async function redeem(code: string) {
  const input = await screen.findByLabelText('Invite code');
  await actions.clear(input);
  await actions.type(input, code);
  await click('Link to patient');
}

describe('a new patient and family member', () => {
  it('sign up, link, and the patient can take access away', async () => {
    render(<AccountsApp backend={createLocalBackend()} />);

    await signUp('Ada', 'patient');
    expect(await heading('My medicine today')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/patient');
    expect(screen.getByText('Signed in as Ada')).toBeInTheDocument();
    await follow('Invite family');
    expect(await screen.findByText('Nobody. No family member is linked.')).toBeInTheDocument();
    await click('Create invite code');
    const code = (await screen.findByTestId('invite-code')).textContent!;
    expect(code).toMatch(/^[0-9A-Z]{5}-[0-9A-Z]{5}$/);

    await click('Sign out');
    await heading('Sign in to Vitalyn');
    await follow('Sign up');
    await signUp('Ben', 'family member');
    expect(await heading('Link to a patient')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/family');
    expect(screen.queryByRole('navigation', { name: 'Family' })).not.toBeInTheDocument();
    await redeem('UUUUU-UUUUU');
    expect(await screen.findByRole('alert')).toHaveTextContent('That code did not work');
    await redeem(code.toLowerCase());
    expect(await heading('Family dashboard')).toBeInTheDocument();
    expect(screen.getByText('Following Ada.')).toBeInTheDocument();

    await click('Sign out');
    await signIn('Ada');
    await follow('My family');
    expect(await screen.findByText('ben@example.test')).toBeInTheDocument();
    await click('Create invite code');
    await screen.findByTestId('invite-code');
    await click('Remove Ben');
    const dialog = await screen.findByRole('alertdialog');
    await actions.click(within(dialog).getByRole('button', { name: 'Remove' }));
    expect(await screen.findByText('Nobody. No family member is linked.')).toBeInTheDocument();
    expect(screen.queryByTestId('invite-code')).not.toBeInTheDocument();
    expect(screen.getByText(/Removing someone cancelled your code/)).toBeInTheDocument();

    await click('Sign out');
    await signIn('Ben');
    expect(await heading('Link to a patient')).toBeInTheDocument();
    expect(screen.queryByText(/Ada/)).not.toBeInTheDocument();
    // Every step types into real forms, which is slow on a busy machine.
  }, 90_000);
});

describe('the sign-up form', () => {
  it('names everything that is missing and creates nothing', async () => {
    render(<AccountsApp backend={createLocalBackend()} />);
    await click('Sign up with Email');
    for (const message of [
      'Enter your name.',
      'Enter a valid email address.',
      'Use at least 8 characters.',
      /Choose who you are/,
      /Tick the box/,
    ]) {
      expect(screen.getByText(message)).toBeInTheDocument();
    }
    expect(window.localStorage.length).toBe(0);
  });

  it('states the limits to accept', async () => {
    render(<AccountsApp backend={createLocalBackend()} />);
    await heading('Sign up for Vitalyn');
    const text = screen.getByRole('main').textContent;
    expect(text).toMatch(/not a medical device/);
    expect(text).toMatch(/cannot contact emergency services/);
    expect(text).toMatch(/voice agent does not work yet/);
    expect(text).toMatch(/not HIPAA compliant/);
  });

  it.each(['/login', '/signup'])('is skipped at %s by someone signed in', async (path) => {
    const backend = createLocalBackend();
    await backend.accounts.signUp({
      name: 'Ada',
      email: 'ada@example.test',
      password: PASSWORD,
      role: 'patient',
      acceptedLimits: true,
    });
    window.history.replaceState(null, '', path);
    render(<AccountsApp backend={backend} />);
    expect(await heading('My medicine today')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/patient');
  });
});
