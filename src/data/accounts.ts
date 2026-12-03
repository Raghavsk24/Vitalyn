/**
 * Accounts and family linking. Supabase implements these in `./supabase`; the
 * development server uses `./local`, which keeps everything in the browser.
 */
import type { DataStore } from './store';
import type { IsoDateTime, Role } from './types';

export const ACCOUNT_NAME_MAX_LENGTH = 80;
export const PASSWORD_MIN_LENGTH = 8;
export const INVITE_LIFETIME_MINUTES = 30;
export const INVITE_CODE_LENGTH = 10;
/** Thirty-two characters without I, L, O and U, which are easy to misread. */
export const INVITE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** A code as it is compared: no spaces or dashes, look-alike letters read as digits. */
export function normalizeInviteCode(code: string): string {
  return code.replace(/[\s-]/g, '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1');
}

/** `ABCDE-FGHJK`, which is easier to read out. */
export function formatInviteCode(code: string): string {
  const half = INVITE_CODE_LENGTH / 2;
  return `${code.slice(0, half)}-${code.slice(half)}`;
}

export interface SignUpDetails {
  name: string;
  email: string;
  password: string;
  role: Role;
  /** The person must accept the product limits to get an account. */
  acceptedLimits: true;
}

/** `confirm_email`: the account works once the link sent by email is opened. */
export type SignUpResult = 'signed_in' | 'confirm_email';

/** A refusal with a message that can be shown to the person. */
export class AccountError extends Error {
  readonly code?: 'email_not_confirmed';

  constructor(message: string, code?: 'email_not_confirmed') {
    super(message);
    this.name = 'AccountError';
    this.code = code;
  }
}

export interface Accounts {
  /** Calls `listener` with the signed-in account id, or `null`, at once and on changes. */
  onSessionChange(listener: (userId: string | null) => void): () => void;
  signUp(details: SignUpDetails): Promise<SignUpResult>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  resendConfirmation(email: string): Promise<void>;
}

export interface Invite {
  /** Shown once; it cannot be read again. */
  code: string;
  expiresAt: IsoDateTime;
}

export type RedeemOutcome =
  | 'linked'
  /** Wrong, used, replaced or expired. */
  | 'invalid_code'
  | 'too_many_attempts'
  /** A family account follows one patient. */
  | 'already_linked'
  | 'not_family';

export interface LinkedFamily {
  id: string;
  name: string;
  email: string;
  linkedAt: IsoDateTime;
}

/** Linking, for the signed-in account. */
export interface FamilyLinks {
  /** Patients only. Replaces any earlier code. */
  createInvite(): Promise<Invite>;
  cancelInvite(): Promise<void>;
  /** The family linked to the signed-in patient. */
  listFamily(): Promise<LinkedFamily[]>;
  /** Patients only. Access ends at once. */
  removeFamily(familyId: string): Promise<void>;
  /** Family only. */
  redeemInvite(code: string): Promise<RedeemOutcome>;
}

export interface OpenSession {
  /** The patient's data as the signed-in account may see it. */
  store: DataStore;
  family: FamilyLinks;
}

export interface AccountBackend {
  accounts: Accounts;
  openSession(userId: string, onSyncError: (error: unknown) => void): Promise<OpenSession>;
}
