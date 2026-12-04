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
  /** Absent where the website cannot send email. */
  passwordReset?: PasswordReset;
}

export interface PasswordReset {
  /** Succeeds whether or not an account has this address. */
  request(email: string): Promise<void>;
  /** For the account that the emailed link signed in. */
  setPassword(password: string): Promise<void>;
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

/** International form, as `supabase/migrations` stores it. */
const PHONE = /^\+[1-9]\d{7,14}$/;

/** The number without spaces or punctuation, or `undefined` if it is not one. */
export function normalizePhone(phone: string): string | undefined {
  const compact = phone.replace(/[\s().-]/g, '');
  return PHONE.test(compact) ? compact : undefined;
}

/** What the signed-in account may do to its links and to itself. */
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
  /**
   * Family only. Saves the number, as returned by `normalizePhone`, and records
   * consent to alert calls on it; `null` removes it and withdraws consent.
   */
  setPhone(phone: string | null): Promise<void>;
  /** Removes the signed-in account and, for a patient, their records. */
  deleteAccount(): Promise<void>;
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
