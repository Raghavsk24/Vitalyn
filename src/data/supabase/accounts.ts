/** Accounts and family linking on Supabase, over `supabase/migrations`. */
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  AccountError,
  type AccountBackend,
  type Accounts,
  type FamilyLinks,
  type RedeemOutcome,
} from '../accounts';
import { createSupabaseRemote } from './remote';
import { createRemoteStore, type RemoteStore } from './store';

/** Where the link in the password email leads. It must be an allowed redirect URL. */
const resetUrl = () => `${window.location.origin}/reset-password`;

/** Where the link in the confirmation email leads. It must be an allowed redirect URL. */
const confirmationUrl = () => `${window.location.origin}/login`;

export function createSupabaseAccounts(client: SupabaseClient): Accounts {
  return {
    onSessionChange(listener) {
      const { data } = client.auth.onAuthStateChange((_event, session) =>
        listener(session?.user.id ?? null),
      );
      return () => data.subscription.unsubscribe();
    },

    async signUp({ name, email, password, role, acceptedLimits }) {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          // The database creates the profile from these.
          data: { name: name.trim(), role, accepted_limits: acceptedLimits },
          emailRedirectTo: confirmationUrl(),
        },
      });
      if (error) throw new AccountError(error.message);
      return data.session ? 'signed_in' : 'confirm_email';
    },

    async signIn(email, password) {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (!error) return;
      if (error.code === 'email_not_confirmed') {
        throw new AccountError(
          'Confirm your email first: open the link we sent you, then sign in.',
          'email_not_confirmed',
        );
      }
      throw new AccountError(error.message);
    },

    async signOut() {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) console.warn('Could not sign out cleanly.', error);
    },

    async resendConfirmation(email) {
      const { error } = await client.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: confirmationUrl() },
      });
      if (error) throw new AccountError(error.message);
    },

    passwordReset: {
      async request(email) {
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: resetUrl(),
        });
        if (!error) return;
        // Not the server's words, which could differ between addresses.
        console.warn('Could not send a password email.', error);
        throw new AccountError('The email could not be sent. Try again in a few minutes.');
      },

      async setPassword(password) {
        const { error } = await client.auth.updateUser({ password });
        if (error) throw new AccountError(error.message);
      },
    },
  };
}

export function createSupabaseFamilyLinks(
  client: SupabaseClient,
  userId: string,
  store: Pick<RemoteStore, 'refresh' | 'settled'>,
): FamilyLinks {
  async function call<Result>(name: string, args?: Record<string, string>): Promise<Result> {
    const { data, error } = await client.rpc(name, args);
    if (error) throw error;
    return data as Result;
  }

  async function reload() {
    store.refresh();
    await store.settled();
  }

  return {
    async createInvite() {
      const invite = await call<{ code: string; expires_at: string }>('create_invite_code');
      return { code: invite.code, expiresAt: new Date(invite.expires_at).toISOString() };
    },

    async cancelInvite() {
      await call('cancel_invite_code');
    },

    async listFamily() {
      const rows = await call<
        { family_id: string; name: string; email: string | null; linked_at: string }[]
      >('linked_family');
      return rows.map((row) => ({
        id: row.family_id,
        name: row.name,
        email: row.email ?? '',
        linkedAt: new Date(row.linked_at).toISOString(),
      }));
    },

    async removeFamily(familyId) {
      const { data, error } = await client
        .from('care_links')
        .delete()
        .eq('patient_id', userId)
        .eq('family_id', familyId)
        .select('family_id');
      if (error) throw error;
      await reload();
      // Row-level security hides a refused delete as "no rows".
      if (!data?.length) throw new Error('That family member was not removed.');
    },

    async redeemInvite(code) {
      const outcome = await call<RedeemOutcome>('redeem_invite_code', { p_code: code });
      if (outcome === 'linked' || outcome === 'already_linked') await reload();
      return outcome;
    },

    async setPhone(phone) {
      await call('set_my_phone', { p_phone: phone ?? '' });
      await reload();
    },

    async deleteAccount() {
      await call('delete_my_account');
      // The account is gone; this only forgets the token in this browser.
      await client.auth.signOut({ scope: 'local' });
    },
  };
}

export function createSupabaseBackend(client: SupabaseClient): AccountBackend {
  return {
    accounts: createSupabaseAccounts(client),
    async openSession(userId, onSyncError) {
      const store = await createRemoteStore(createSupabaseRemote(client, userId), onSyncError);
      return { store, family: createSupabaseFamilyLinks(client, userId, store) };
    },
  };
}
