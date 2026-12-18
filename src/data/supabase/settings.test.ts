import { describe, expect, it, vi } from 'vitest';
import { readSupabaseSettings } from './settings';

const URL_OK = 'https://abcd.supabase.co';
const KEY_OK = 'sb_publishable_abc123';

const jwt = (role: string) =>
  `header.${btoa(JSON.stringify({ role })).replace(/=+$/, '')}.signature`;

function read(env: Record<string, string | undefined>) {
  const problem = vi.fn();
  const result = readSupabaseSettings(env, problem);
  return { result, problem };
}

describe('readSupabaseSettings', () => {
  it('returns the settings, trimmed and reduced to the project address', () => {
    const { result, problem } = read({
      VITE_SUPABASE_URL: ` ${URL_OK}/rest/v1/\n`,
      VITE_SUPABASE_PUBLISHABLE_KEY: `${KEY_OK}\n`,
    });
    expect(result).toEqual({ url: URL_OK, publishableKey: KEY_OK });
    expect(problem).not.toHaveBeenCalled();
  });

  it('accepts a legacy anon key and a local http address', () => {
    expect(
      read({ VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_PUBLISHABLE_KEY: jwt('anon') })
        .result,
    ).toEqual({ url: 'http://127.0.0.1:54321', publishableKey: jwt('anon') });
  });

  it.each([
    [undefined, undefined],
    ['', KEY_OK],
    [URL_OK, ''],
    ['  ', '  '],
  ])('is not set up, and silent, when a value is empty (%j, %j)', (url, key) => {
    const { result, problem } = read({ VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key });
    expect(result).toBeNull();
    expect(problem).not.toHaveBeenCalled();
  });

  it.each(['abcd.supabase.co', 'not a url', 'http://abcd.supabase.co'])(
    'refuses the address %j and says why',
    (url) => {
      const { result, problem } = read({
        VITE_SUPABASE_URL: url,
        VITE_SUPABASE_PUBLISHABLE_KEY: KEY_OK,
      });
      expect(result).toBeNull();
      expect(problem).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['sb_secret_abc123', jwt('service_role')])('never uses the secret key %j', (key) => {
    const { result, problem } = read({ VITE_SUPABASE_URL: URL_OK, VITE_SUPABASE_PUBLISHABLE_KEY: key });
    expect(result).toBeNull();
    expect(problem).toHaveBeenCalledWith(expect.stringContaining('secret key'));
  });
});
