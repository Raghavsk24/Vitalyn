/** Reads the Supabase settings the website was built with, and refuses unusable ones. */

export type SupabaseSettings = { url: string; publishableKey: string };

/** The role claim of a legacy JWT key, if the key is one. */
function jwtRole(key: string): string | undefined {
  const payload = key.split('.')[1];
  if (!payload) return undefined;
  try {
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const role = (JSON.parse(json) as { role?: unknown }).role;
    return typeof role === 'string' ? role : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The project URL and publishable key from the build's variables, or `null` when
 * either is empty or wrong. Values pasted into Vercel often carry a stray space
 * or newline, or a path such as `/rest/v1`; a secret or `service_role` key would
 * be published to every visitor, so it is never used. `problem` says why.
 */
export function readSupabaseSettings(
  env: { VITE_SUPABASE_URL?: string; VITE_SUPABASE_PUBLISHABLE_KEY?: string },
  problem: (message: string) => void = (message) => console.error(message),
): SupabaseSettings | null {
  const rawUrl = env.VITE_SUPABASE_URL?.trim();
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!rawUrl || !key) return null;

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    problem('VITE_SUPABASE_URL is not a web address, so accounts are off.');
    return null;
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) {
    problem('VITE_SUPABASE_URL must start with https://, so accounts are off.');
    return null;
  }
  if (key.startsWith('sb_secret_') || jwtRole(key) === 'service_role') {
    problem('VITE_SUPABASE_PUBLISHABLE_KEY is a secret key, so accounts are off. Use the publishable key.');
    return null;
  }
  // The client adds its own paths to the project address.
  return { url: url.origin, publishableKey: key };
}
