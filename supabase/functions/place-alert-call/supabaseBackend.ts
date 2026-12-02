/**
 * `CallBackend` over Supabase's REST APIs, using the schema in
 * `supabase/migrations`. Not yet run against a real project.
 */
import type { CallBackend, Claim, StoredCall } from './backend.ts';
import type { SupabaseSettings } from './config.ts';

type Query = Record<string, string>;

export function createSupabaseBackend(
  { url, anonKey, serviceRoleKey }: SupabaseSettings,
  fetcher: typeof fetch,
): CallBackend {
  const base = url.replace(/\/+$/, '');
  const asUser = (token: string) => ({ apikey: anonKey, Authorization: `Bearer ${token}` });
  /** Bypasses row-level security: use only after the caller has been authorised. */
  const asService = { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` };

  async function request<Row>(
    table: string,
    query: Query,
    headers: Record<string, string>,
    update?: { call: StoredCall },
  ): Promise<Row[]> {
    const response = await fetcher(`${base}/rest/v1/${table}?${new URLSearchParams(query)}`, {
      method: update ? 'PATCH' : 'GET',
      headers: update
        ? { ...headers, 'Content-Type': 'application/json', Prefer: 'return=representation' }
        : headers,
      ...(update ? { body: JSON.stringify(update) } : {}),
    });
    if (!response.ok) throw new Error(`Database request on ${table} failed: ${response.status}`);
    return (await response.json()) as Row[];
  }

  /** Calls a database function that only the service role may run. */
  async function rpc<Result>(name: string, args: Record<string, string>): Promise<Result> {
    const response = await fetcher(`${base}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { ...asService, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    if (!response.ok) throw new Error(`Database function ${name} failed: ${response.status}`);
    return (await response.json()) as Result;
  }

  return {
    async isSignedIn(token) {
      const response = await fetcher(`${base}/auth/v1/user`, { headers: asUser(token) });
      if (response.status === 401 || response.status === 403) return false;
      if (!response.ok) throw new Error(`Sign-in check failed: ${response.status}`);
      const user = (await response.json()) as { id?: unknown };
      return typeof user.id === 'string';
    },

    async findAlert(token, alertId) {
      // Row-level security returns only alerts of the user or a linked patient.
      const rows = await request<{
        patient_id: string;
        type: 'missed_dose' | 'red_flag';
        acknowledged_at: string | null;
        call: unknown;
      }>(
        'alerts',
        { select: 'patient_id,type,acknowledged_at,call', id: `eq.${alertId}` },
        asUser(token),
      );
      const [row, ...others] = rows;
      // Alert ids are unique per patient only; refuse to guess between two.
      if (!row || others.length > 0) return null;
      return {
        patientId: row.patient_id,
        type: row.type,
        acknowledged: row.acknowledged_at !== null,
        hasCall: row.call !== null,
      };
    },

    getRecipient: (patientId) => rpc<string | null>('call_recipient', { p_patient: patientId }),

    claimCall: (patientId, alertId) =>
      rpc<Claim>('claim_alert_call', { p_patient: patientId, p_alert_id: alertId }),

    async recordCall(patientId, alertId, call) {
      await request(
        'alerts',
        {
          patient_id: `eq.${patientId}`,
          id: `eq.${alertId}`,
          'call->>status': 'eq.queued',
          'call->>at': `eq.${call.at}`,
        },
        asService,
        { call },
      );
    },
  };
}
