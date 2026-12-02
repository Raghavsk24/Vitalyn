import type { CallStatus, User } from '../../data';

export { CALL_MESSAGE } from '../../../supabase/functions/place-alert-call/message';

export interface Recipient {
  name: string;
  phone: string;
}

export interface CallRequest {
  alertId: string;
  /**
   * Who to call and what to say, for showing and mocking. A caller backed by the
   * server function must send only `alertId`: the server picks both itself.
   */
  recipient: Recipient;
  message: string;
}

export interface CallResult {
  status: Exclude<CallStatus, 'cooldown'>;
  detail?: string;
}

export interface Caller {
  placeCall(request: CallRequest): Promise<CallResult>;
}

/** The caller the website uses. It never contacts anyone. */
export const mockCaller: Caller = {
  async placeCall({ recipient }) {
    return {
      status: 'mocked',
      detail: `Mocked call to ${recipient.name}. No real call was placed.`,
    };
  },
};

/** The first family member linked to the patient who has a phone number. */
export function findRecipient(users: readonly User[]): Recipient | null {
  const patients = new Set(users.filter((user) => user.role === 'patient').map((user) => user.id));
  for (const user of users) {
    if (user.role !== 'family' || !user.patientId || !patients.has(user.patientId)) continue;
    const phone = user.phone?.trim();
    if (phone) return { name: user.name, phone };
  }
  return null;
}
