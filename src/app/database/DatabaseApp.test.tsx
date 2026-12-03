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

describe('database sign-in', () => {
  it('asks a signed-out visitor for an email and password', async () => {
    render(<DatabaseApp client={signedOutClient()} />);

    expect(await screen.findByLabelText('Email')).toBeRequired();
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });
});
