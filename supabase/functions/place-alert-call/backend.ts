/** What the function needs from the database. Implemented in `supabaseBackend.ts`. */

export interface AlertRecord {
  patientId: string;
  type: 'missed_dose' | 'red_flag';
  acknowledged: boolean;
  /** True once any call decision has been written for the alert. */
  hasCall: boolean;
}

export interface StoredCall {
  status: 'queued' | 'failed';
  at: string;
  detail: string;
}

/** The database's decision about one alert's call. */
export type Claim =
  /** The call is recorded as requested; dial `phone`, then record the result under `at`. */
  | { outcome: 'claimed'; at: string; phone: string }
  | {
      outcome:
        | 'not_found'
        | 'acknowledged'
        | 'already_claimed'
        | 'unsupported'
        | 'cooldown'
        | 'no_recipient';
    };

export interface CallBackend {
  /** True when `token` belongs to a signed-in user. */
  isSignedIn(token: string): Promise<boolean>;
  /** The alert, only if the owner of `token` may see it. */
  findAlert(token: string, alertId: string): Promise<AlertRecord | null>;
  /** The number with verified consent that would be dialled, if there is one. */
  getRecipient(patientId: string): Promise<string | null>;
  /**
   * Decides and records the call of an alert in one transaction, applying the
   * cooldown, the daily cap, consent and the alert's source.
   */
  claimCall(patientId: string, alertId: string): Promise<Claim>;
  /** Replaces the claim made at `call.at` with its result. */
  recordCall(patientId: string, alertId: string, call: StoredCall): Promise<void>;
}
