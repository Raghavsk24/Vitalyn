import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { createSupabaseAccounts, createSupabaseFamilyLinks } from './accounts';
import { createSupabaseRemote } from './remote';

const asClient = (value: unknown) => value as SupabaseClient;

const SIGN_UP = {
  name: ' Ada ',
  email: 'ada@example.test',
  password: 'made-up-passphrase',
  role: 'patient',
  acceptedLimits: true,
} as const;

describe('Supabase accounts', () => {
  it.each([
    ['confirm_email', null],
    ['signed_in', { user: { id: 'u' } }],
  ])('reports %s after signing up', async (expected, session) => {
    const signUp = vi.fn(async () => ({ data: { session }, error: null }));
    const accounts = createSupabaseAccounts(asClient({ auth: { signUp } }));

    await expect(accounts.signUp(SIGN_UP)).resolves.toBe(expected);
    expect(signUp).toHaveBeenCalledWith({
      email: 'ada@example.test',
      password: 'made-up-passphrase',
      options: {
        data: { name: 'Ada', role: 'patient', accepted_limits: true },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
  });

  it('says when the email is not confirmed yet', async () => {
    const signInWithPassword = async () => ({
      error: { code: 'email_not_confirmed', message: 'Email not confirmed' },
    });
    const accounts = createSupabaseAccounts(asClient({ auth: { signInWithPassword } }));
    await expect(accounts.signIn('a@example.test', 'x')).rejects.toMatchObject({
      code: 'email_not_confirmed',
      message: expect.stringContaining('Confirm your email first'),
    });
  });
});

describe('Supabase family links', () => {
  const store = () => ({ refresh: vi.fn(), settled: vi.fn(async () => {}) });

  it.each([
    ['linked', 1],
    ['invalid_code', 0],
    ['too_many_attempts', 0],
  ])('reloads the data only when access changed: %s', async (outcome, reloads) => {
    const rpc = vi.fn(async () => ({ data: outcome, error: null }));
    const data = store();
    const links = createSupabaseFamilyLinks(asClient({ rpc }), 'me', data);
    await expect(links.redeemInvite('CODE')).resolves.toBe(outcome);
    expect(rpc).toHaveBeenCalledWith('redeem_invite_code', { p_code: 'CODE' });
    expect(data.refresh).toHaveBeenCalledTimes(reloads);
  });

  it('treats a delete that removed nothing as a failure', async () => {
    const query = {
      delete: () => query,
      eq: () => query,
      select: async () => ({ data: [], error: null }),
    };
    const links = createSupabaseFamilyLinks(asClient({ from: () => query }), 'me', store());
    await expect(links.removeFamily('them')).rejects.toThrow('not removed');
  });
});

describe('an unlinked family member on Supabase', () => {
  it('loads their account and no records, and writes nothing', async () => {
    const tables: Record<string, object[]> = {
      profiles: [{ id: 'fam', role: 'family', name: 'Ben', phone: null }],
      care_links: [],
    };
    const read: string[] = [];
    const client = asClient({
      from(table: string) {
        read.push(table);
        return { select: () => Promise.resolve({ data: tables[table], error: null }) };
      },
    });
    const remote = createSupabaseRemote(client, 'fam');
    await expect(remote.load()).resolves.toMatchObject({
      users: [{ id: 'fam', role: 'family', name: 'Ben' }],
      medications: [],
      doses: [],
      checkIns: [],
      alerts: [],
    });
    expect(read).toEqual(['profiles', 'care_links']);
    await expect(remote.apply({ table: 'medications', op: 'delete', id: 'x' })).rejects.toThrow(
      'not linked',
    );
  });
});
