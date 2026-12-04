/**
 * Accounts kept in this browser, for the development server only. It follows the
 * same sign-up and linking rules as the database, but protects nothing: anyone
 * who can open the browser's storage can read and change all of it. Production
 * builds must not include this file.
 */
import {
  ACCOUNT_NAME_MAX_LENGTH,
  AccountError,
  INVITE_ALPHABET,
  INVITE_CODE_LENGTH,
  INVITE_LIFETIME_MINUTES,
  normalizeInviteCode,
  normalizePhone,
  PASSWORD_MIN_LENGTH,
  type AccountBackend,
  type Accounts,
  type FamilyLinks,
} from '../accounts';
import { createId } from '../ids';
import { createStore, emptyAppData, type DataStore } from '../store';
import type { AppData, IsoDateTime, Role, User } from '../types';
import { parseAppData } from '../validate';

const PREFIX = 'vitalyn.dev.';
export const DEV_DIRECTORY_KEY = `${PREFIX}accounts`;
export const DEV_SESSION_KEY = `${PREFIX}session`;
export const devPatientKey = (patientId: string) => `${PREFIX}patient.${patientId}`;

const HOUR = 60 * 60_000;
const ATTEMPTS_PER_HOUR = 5;
const ATTEMPTS_PER_DAY = 20;

interface StoredAccount {
  id: string;
  role: Role;
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
  limitsAcknowledgedAt: IsoDateTime;
  phone?: string;
}

interface Directory {
  accounts: StoredAccount[];
  links: { patientId: string; familyId: string; linkedAt: IsoDateTime }[];
  invites: { patientId: string; code: string; expiresAt: IsoDateTime }[];
  attempts: { familyId: string; at: IsoDateTime }[];
}

/**
 * Only keeps passwords from being readable at a glance. It is not a password
 * hash; `crypto.subtle` is missing on plain http, such as a phone opening the
 * development server over the local network.
 */
function scramble(text: string): string {
  let hash = 0xcbf29ce484222325n;
  for (const char of text) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(char.codePointAt(0)!)) * 0x100000001b3n);
  }
  return hash.toString(16);
}

function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(INVITE_CODE_LENGTH));
  return Array.from(bytes, (byte) => INVITE_ALPHABET[byte % INVITE_ALPHABET.length]).join('');
}

export interface LocalBackendOptions {
  /** Where accounts and records are kept, shared by every tab. */
  storage?: Storage;
  /** Who is signed in, kept per tab so one can be the patient and one family. */
  session?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  /** Source of `storage` events. */
  events?: Pick<Window, 'addEventListener' | 'removeEventListener'>;
  now?: () => Date;
}

export function createLocalBackend({
  storage = window.localStorage,
  session = window.sessionStorage,
  events = window,
  now = () => new Date(),
}: LocalBackendOptions = {}): AccountBackend {
  /** Told about changes made in this tab, which raise no `storage` event. */
  const watchers = new Set<() => void>();

  function directory(): Directory {
    try {
      const value = JSON.parse(storage.getItem(DEV_DIRECTORY_KEY) ?? 'null') as Directory | null;
      if (value && [value.accounts, value.links, value.invites, value.attempts].every(Array.isArray))
        return value;
    } catch {
      // Unreadable accounts are treated as none.
    }
    return { accounts: [], links: [], invites: [], attempts: [] };
  }

  /** Changes the latest directory, saves it and tells whoever is watching. */
  function change<Result>(recipe: (draft: Directory) => Result): Result {
    const draft = directory();
    const result = recipe(draft);
    storage.setItem(DEV_DIRECTORY_KEY, JSON.stringify(draft));
    [...watchers].forEach((watcher) => watcher());
    return result;
  }

  function watch(onChange: () => void) {
    const listener = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith(PREFIX)) onChange();
    };
    events.addEventListener('storage', listener);
    watchers.add(onChange);
    return () => {
      events.removeEventListener('storage', listener);
      watchers.delete(onChange);
    };
  }

  const signedInId = () => {
    const id = session.getItem(DEV_SESSION_KEY);
    return directory().accounts.some((account) => account.id === id) ? id : null;
  };

  const sessionListeners = new Set<(userId: string | null) => void>();
  function setSession(id: string | null) {
    if (id) session.setItem(DEV_SESSION_KEY, id);
    else session.removeItem(DEV_SESSION_KEY);
    [...sessionListeners].forEach((listener) => listener(id));
  }

  const accounts: Accounts = {
    onSessionChange(listener) {
      sessionListeners.add(listener);
      // Another tab may clear the accounts.
      const stop = watch(() => listener(signedInId()));
      listener(signedInId());
      return () => {
        sessionListeners.delete(listener);
        stop();
      };
    },

    async signUp({ name, email, password, role, acceptedLimits }) {
      const trimmed = name.trim();
      const address = email.trim().toLowerCase();
      if (!trimmed || trimmed.length > ACCOUNT_NAME_MAX_LENGTH) {
        throw new AccountError('Enter your name.');
      }
      if (!address.includes('@')) throw new AccountError('Enter a valid email address.');
      if (password.length < PASSWORD_MIN_LENGTH) {
        throw new AccountError(`Use at least ${PASSWORD_MIN_LENGTH} characters in the password.`);
      }
      if (role !== 'patient' && role !== 'family') throw new AccountError('Choose who you are.');
      if (acceptedLimits !== true) throw new AccountError('Accept the limits to continue.');
      const id = change((draft) => {
        if (draft.accounts.some((account) => account.email === address)) {
          throw new AccountError('An account with this email already exists. Sign in instead.');
        }
        const account: StoredAccount = {
          id: createId('user'),
          role,
          name: trimmed,
          email: address,
          salt: createId('salt'),
          passwordHash: '',
          limitsAcknowledgedAt: now().toISOString(),
        };
        account.passwordHash = scramble(account.salt + password);
        draft.accounts.push(account);
        return account.id;
      });
      setSession(id);
      return 'signed_in';
    },

    async signIn(email, password) {
      const address = email.trim().toLowerCase();
      const account = directory().accounts.find((candidate) => candidate.email === address);
      if (!account || account.passwordHash !== scramble(account.salt + password)) {
        throw new AccountError('Email or password is not right.');
      }
      setSession(account.id);
    },

    async signOut() {
      setSession(null);
    },

    async resendConfirmation() {},
  };

  const patientOf = (data: Directory, viewer: StoredAccount) =>
    viewer.role === 'patient'
      ? viewer.id
      : data.links.find((link) => link.familyId === viewer.id)?.patientId;

  /** The people the viewer may see: a patient sees their family, family see the patient. */
  function usersFor(data: Directory, viewer: StoredAccount): User[] {
    const patientId = patientOf(data, viewer);
    const user = (account: StoredAccount): User => ({
      id: account.id,
      role: account.role,
      name: account.name,
      ...(account.phone ? { phone: account.phone } : {}),
      ...(account.role === 'family' && patientId ? { patientId } : {}),
    });
    const visible = data.accounts.filter(
      (account) =>
        account.id === viewer.id ||
        account.id === patientId ||
        (viewer.role === 'patient' &&
          data.links.some((link) => link.patientId === viewer.id && link.familyId === account.id)),
    );
    return visible.map(user);
  }

  /**
   * The records of the patient the viewer may see now. Who that is, is looked up
   * on every read and write, so a removed family member loses access at once.
   */
  function openStore(userId: string): DataStore {
    const view = () => {
      const data = directory();
      const viewer = data.accounts.find((account) => account.id === userId);
      return {
        users: viewer ? usersFor(data, viewer) : [],
        patientId: viewer && patientOf(data, viewer),
      };
    };
    return createStore({
      read() {
        const { users, patientId } = view();
        const saved = patientId ? storage.getItem(devPatientKey(patientId)) : null;
        const records: AppData = (saved && parseAppData(saved)) || emptyAppData();
        return JSON.stringify({ ...records, users });
      },
      write(raw) {
        const { patientId } = view();
        // With no patient there is nowhere to keep records.
        if (!patientId) return;
        const records = { ...(JSON.parse(raw) as AppData), users: [] };
        storage.setItem(devPatientKey(patientId), JSON.stringify(records));
      },
      watch,
    });
  }

  function familyLinks(userId: string): FamilyLinks {
    const requireRole = (data: Directory, role: Role) => {
      if (!data.accounts.some((account) => account.id === userId && account.role === role)) {
        throw new Error(`Only a ${role} account can do this.`);
      }
    };

    return {
      async setPhone(phone) {
        change((draft) => {
          requireRole(draft, 'family');
          const number = phone === null ? undefined : normalizePhone(phone);
          if (phone !== null && !number) throw new Error('That is not a phone number.');
          draft.accounts.find((account) => account.id === userId)!.phone = number;
        });
      },

      async deleteAccount() {
        change((draft) => {
          draft.accounts = draft.accounts.filter((account) => account.id !== userId);
          draft.links = draft.links.filter(
            (link) => link.patientId !== userId && link.familyId !== userId,
          );
          draft.invites = draft.invites.filter((invite) => invite.patientId !== userId);
          draft.attempts = draft.attempts.filter((attempt) => attempt.familyId !== userId);
          storage.removeItem(devPatientKey(userId));
        });
        if (session.getItem(DEV_SESSION_KEY) === userId) setSession(null);
      },

      async createInvite() {
        return change((draft) => {
          requireRole(draft, 'patient');
          const code = randomCode();
          const expiresAt = new Date(
            now().getTime() + INVITE_LIFETIME_MINUTES * 60_000,
          ).toISOString();
          draft.invites = draft.invites.filter((invite) => invite.patientId !== userId);
          draft.invites.push({ patientId: userId, code, expiresAt });
          return { code, expiresAt };
        });
      },

      async cancelInvite() {
        change((draft) => {
          draft.invites = draft.invites.filter((invite) => invite.patientId !== userId);
        });
      },

      async listFamily() {
        const data = directory();
        return data.links
          .filter((link) => link.patientId === userId)
          .flatMap((link) => {
            const account = data.accounts.find((candidate) => candidate.id === link.familyId);
            return account
              ? [{ id: account.id, name: account.name, email: account.email, linkedAt: link.linkedAt }]
              : [];
          });
      },

      async removeFamily(familyId) {
        change((draft) => {
          requireRole(draft, 'patient');
          const kept = draft.links.filter(
            (link) => link.patientId !== userId || link.familyId !== familyId,
          );
          if (kept.length === draft.links.length) {
            throw new Error('That family member was not removed.');
          }
          draft.links = kept;
          draft.invites = draft.invites.filter((invite) => invite.patientId !== userId);
        });
      },

      async redeemInvite(code) {
        return change((draft) => {
          if (!draft.accounts.some((a) => a.id === userId && a.role === 'family')) {
            return 'not_family';
          }
          const time = now().getTime();
          draft.attempts = draft.attempts.filter((a) => Date.parse(a.at) > time - 24 * HOUR);
          if (draft.links.some((link) => link.familyId === userId)) return 'already_linked';
          const mine = draft.attempts.filter((a) => a.familyId === userId);
          const lastHour = mine.filter((a) => Date.parse(a.at) > time - HOUR);
          if (mine.length >= ATTEMPTS_PER_DAY || lastHour.length >= ATTEMPTS_PER_HOUR) {
            return 'too_many_attempts';
          }
          const wanted = normalizeInviteCode(code);
          const invite = draft.invites.find(
            (candidate) => candidate.code === wanted && Date.parse(candidate.expiresAt) > time,
          );
          if (!invite) {
            draft.attempts.push({ familyId: userId, at: now().toISOString() });
            return 'invalid_code';
          }
          draft.invites = draft.invites.filter((candidate) => candidate !== invite);
          draft.links.push({
            patientId: invite.patientId,
            familyId: userId,
            linkedAt: now().toISOString(),
          });
          return 'linked';
        });
      },
    };
  }

  return {
    accounts,
    async openSession(userId) {
      return { store: openStore(userId), family: familyLinks(userId) };
    },
  };
}
