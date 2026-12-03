import type { SupabaseClient } from '@supabase/supabase-js';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DatabaseApp } from './DatabaseApp';

function signedOutClient() {
  return {
    auth: {
      onAuthStateChange(callback: (event: string, session: null) => void) {
        callback('INITIAL_SESSION', null);
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
    },
  } as unknown as SupabaseClient;
}

function renderAt(path: string) {
  window.history.replaceState(null, '', path);
  render(<DatabaseApp client={signedOutClient()} />);
}

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });

describe('database sign-in', () => {
  it('asks a signed-out visitor for an email and password', async () => {
    renderAt('/login');

    expect(await screen.findByLabelText('Email')).toBeRequired();
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();
  });

  it.each([
    ['/', 'Vitalyn'],
    ['/signup', 'Create an account'],
    ['/privacy', 'Privacy'],
  ])('shows the public page %s while signed out', async (path, title) => {
    renderAt(path);
    expect(await heading(title)).toBeInTheDocument();
    expect(window.location.pathname).toBe(path);
  });

  it.each(['/patient', '/family', '/family/medications', '/family/alerts'])(
    'sends a signed-out visitor from %s to sign-in',
    async (path) => {
      renderAt(path);
      expect(await heading('Sign in')).toBeInTheDocument();
      expect(window.location.pathname).toBe('/login');
    },
  );

  it('sends an unknown address to the landing page', async () => {
    renderAt('/nowhere');
    expect(await heading('Vitalyn')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });
});
