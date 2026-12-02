/** Everything the function reads from its environment. Secrets live nowhere else. */
import type { AgentPhoneCredentials } from './agentphone.ts';

export type Env = (name: string) => string | undefined;

export interface Config {
  /** False means dry run: nothing is called and nothing is written. */
  liveCalls: boolean;
  agentPhone: AgentPhoneCredentials | null;
  /** The website's origin, for browser requests. */
  allowedOrigin?: string;
}

export interface SupabaseSettings {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
}

const read = (env: Env, name: string) => env(name)?.trim() || undefined;

export function readConfig(env: Env): Config {
  const apiKey = read(env, 'AGENTPHONE_API_KEY');
  const agentId = read(env, 'AGENTPHONE_AGENT_ID');
  const allowedOrigin = read(env, 'VITALYN_ALLOWED_ORIGIN');
  return {
    // Only the exact word turns real calls on, so a typo stays a dry run.
    liveCalls: read(env, 'AGENTPHONE_LIVE_CALLS') === 'true',
    agentPhone: apiKey && agentId ? { apiKey, agentId } : null,
    ...(allowedOrigin ? { allowedOrigin } : {}),
  };
}

export function readSupabaseSettings(env: Env): SupabaseSettings | null {
  const url = read(env, 'SUPABASE_URL');
  const anonKey = read(env, 'SUPABASE_ANON_KEY');
  const serviceRoleKey = read(env, 'SUPABASE_SERVICE_ROLE_KEY');
  return url && anonKey && serviceRoleKey ? { url, anonKey, serviceRoleKey } : null;
}
