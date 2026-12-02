/** What the function needs from the database. Implemented in `supabaseBackend.ts`. */

export interface AlertRecord {
  patientId: string;
  type: 'missed_dose' | 'red_flag';
  acknowledged: boolean;
  /** True once any call decision has been written for the alert. */
  hasCall: boolean;
}

export interface CallTarget {
  /** Phone numbers of the patient's linked family members, oldest link first. */
  phones: string[];
  cooldownMinutes: number;
}

export interface StoredCall {
  status: 'queued' | 'failed' | 'cooldown';
  at: string;
  detail: string;
}

export interface CallBackend {
  /** True when `token` belongs to a signed-in user. */
  isSignedIn(token: string): Promise<boolean>;
  /** The alert, only if the owner of `token` may see it. */
  findAlert(token: string, alertId: string): Promise<AlertRecord | null>;
  getCallTarget(patientId: string): Promise<CallTarget>;
  /**
   * Whether a call was requested for this patient at or after `since`,
   * optionally counting only calls about red flags.
   */
  hasCallSince(patientId: string, since: string, redFlagsOnly: boolean): Promise<boolean>;
  /**
   * Writes `call` only if the alert has none and is unacknowledged, as one
   * atomic step. False when someone else got there first.
   */
  claimCall(patientId: string, alertId: string, call: StoredCall): Promise<boolean>;
  /** Replaces the claim made at `call.at` with its result. */
  recordCall(patientId: string, alertId: string, call: StoredCall): Promise<void>;
}
