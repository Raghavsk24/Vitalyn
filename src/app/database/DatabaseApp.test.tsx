import type { SupabaseClient } from '@supabase/supabase-js';
import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AccountsApp } from '../AccountsApp';
import { DatabaseApp } from './DatabaseApp';

// The signed-in screens load on demand; loading them first keeps slow runs from timing out.
beforeAll(() => import('../App'));

function signedOutClient(auth: object = {}) {
  return {
    auth: {
      onAuthStateChange(callback: (event: string, session: null) => void) {
        callback('INITIAL_SESSION', null);
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
      ...auth,
    },
  } as unknown as SupabaseClient;
}

function renderAt(path: string, auth?: object) {
  window.history.replaceState(null, '', path);
  render(<DatabaseApp client={signedOutClient(auth)} />);
  return userEvent.setup();
}

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });

async function fillSignUp(actions: UserEvent) {
  await actions.type(await screen.findByLabelText('Your name'), 'Ada');
  await actions.type(screen.getByLabelText('Email'), 'ada@example.test');
  await actions.type(screen.getByLabelText('Password'), 'made-up-passphrase');
  await actions.click(screen.getByRole('radio', { name: 'I am the patient' }));
  await actions.click(screen.getByRole('button', { name: 'Sign up with Email' }));
}

describe('signed out on Supabase', () => {
  it('asks a signed-out visitor for an email and password', async () => {
    renderAt('/login');

    expect(await screen.findByLabelText('Email')).toBeRequired();
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Sign in with Email' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();
  });

  it.each([
    ['/', 'Vitalyn'],
    ['/signup', 'Sign up for Vitalyn'],
    ['/privacy', 'Privacy'],
  ])('shows the public page %s', async (path, title) => {
    renderAt(path);
    expect(await heading(title)).toBeInTheDocument();
    expect(window.location.pathname).toBe(path);
  });

  it.each(['/patient', '/patient/family', '/family', '/family/medications', '/family/alerts'])(
    'sends a signed-out visitor from %s to sign-in',
    async (path) => {
      renderAt(path);
      expect(await heading('Sign in to Vitalyn')).toBeInTheDocument();
      expect(window.location.pathname).toBe('/login');
    },
  );

  it('sends an unknown address to the landing page', async () => {
    renderAt('/nowhere');
    expect(await heading('Vitalyn')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });

  it('asks a new account to confirm its email, and can send the link again', async () => {
    const signUp = vi.fn(async () => ({ data: { session: null }, error: null }));
    const resend = vi.fn(async () => ({ error: null }));
    const actions = renderAt('/signup', { signUp, resend });

    await fillSignUp(actions);

    expect(await heading('Confirm your email')).toBeInTheDocument();
    expect(screen.getByText('ada@example.test')).toBeInTheDocument();
    await actions.click(screen.getByRole('button', { name: 'Send the confirmation email again' }));
    expect(await screen.findByText(/^Sent\./)).toBeInTheDocument();
    expect(resend).toHaveBeenCalledTimes(1);
  });

  it('shows why the server refused a sign-up', async () => {
    const signUp = async () => ({
      data: { session: null },
      error: { message: 'Email rate limit exceeded' },
    });
    const actions = renderAt('/signup', { signUp });
    await fillSignUp(actions);
    expect(await screen.findByRole('alert')).toHaveTextContent('Email rate limit exceeded');
  });

  it('offers the confirmation email again to an unconfirmed sign-in', async () => {
    const signInWithPassword = async () => ({
      error: { code: 'email_not_confirmed', message: 'Email not confirmed' },
    });
    const actions = renderAt('/login', { signInWithPassword });
    await actions.type(await screen.findByLabelText('Email'), 'ada@example.test');
    await actions.type(screen.getByLabelText('Password'), 'made-up-passphrase');
    await actions.click(screen.getByRole('button', { name: 'Sign in with Email' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Confirm your email first');
    expect(screen.getByRole('button', { name: 'Send the confirmation email again' })).toBeEnabled();
  });

  it('explains a confirmation link that failed', async () => {
    renderAt('/login#error=access_denied&error_code=otp_expired&error_description=expired');
    expect(await screen.findByRole('alert')).toHaveTextContent('That email link did not work');
  });
});

describe('without Supabase settings in a production build', () => {
  const renderUnset = (path: string) => {
    window.history.replaceState(null, '', path);
    render(<AccountsApp backend={null} />);
  };

  it.each([
    ['/signup', 'Sign up for Vitalyn'],
    ['/login', 'Sign in to Vitalyn'],
    ['/family', 'Sign in to Vitalyn'],
  ])('says %s is not set up and stores nothing', async (path, title) => {
    renderUnset(path);
    expect(await heading(title)).toBeInTheDocument();
    expect(screen.getByText('Accounts are not set up yet')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(window.localStorage.length + window.sessionStorage.length).toBe(0);
  });

  it.each([
    ['/', 'Vitalyn'],
    ['/privacy', 'Privacy'],
  ])('still shows %s', async (path, title) => {
    renderUnset(path);
    expect(await heading(title)).toBeInTheDocument();
  });
});
