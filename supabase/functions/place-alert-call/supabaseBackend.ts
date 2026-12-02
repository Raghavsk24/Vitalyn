/**
 * `CallBackend` over Supabase's REST APIs, using the schema in
 * `supabase/migrations`. Not yet run against a real project.
 */
import type { CallBackend, StoredCall } from './backend.ts';
import type { SupabaseSettings } from './config.ts';

const DEFAULT_COOLDOWN_MINUTES = 30;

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

    async getCallTarget(patientId) {
      const [links, settings] = await Promise.all([
        request<{ family_id: string }>(
          'care_links',
          { select: 'family_id', patient_id: `eq.${patientId}`, order: 'created_at.asc' },
          asService,
        ),
        request<{ call_cooldown_minutes: number }>(
          'settings',
          { select: 'call_cooldown_minutes', patient_id: `eq.${patientId}` },
          asService,
        ),
      ]);
      const ids = links.map((link) => link.family_id);
      const profiles = ids.length
        ? await request<{ id: string; phone: string | null }>(
            'profiles',
            { select: 'id,phone', id: `in.(${ids.join(',')})`, role: 'eq.family' },
            asService,
          )
        : [];
      return {
        phones: ids.flatMap((id) => profiles.find((profile) => profile.id === id)?.phone ?? []),
        cooldownMinutes: settings[0]?.call_cooldown_minutes ?? DEFAULT_COOLDOWN_MINUTES,
      };
    },

    async hasCallSince(patientId, since, redFlagsOnly) {
      const rows = await request(
        'alerts',
        {
          select: 'id',
          patient_id: `eq.${patientId}`,
          ...(redFlagsOnly ? { type: 'eq.red_flag' } : {}),
          'call->>status': 'in.(queued,failed)',
          'call->>at': `gte.${since}`,
          limit: '1',
        },
        asService,
      );
      return rows.length > 0;
    },

    async claimCall(patientId, alertId, call) {
      // A filtered update is a single statement, so only one request can win.
      const rows = await request(
        'alerts',
        {
          patient_id: `eq.${patientId}`,
          id: `eq.${alertId}`,
          call: 'is.null',
          acknowledged_at: 'is.null',
        },
        asService,
        { call },
      );
      return rows.length === 1;
    },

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
