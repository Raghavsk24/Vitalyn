/**
 * Supabase Edge Function entry point. Wiring only; the logic is in `handler.ts`.
 * Deploy it yourself (see the README). It stays a dry run unless `AGENTPHONE_LIVE_CALLS` is `true`.
 */
import { readConfig, readSupabaseSettings } from './config.ts';
import { createHandler } from './handler.ts';
import { createSupabaseBackend } from './supabaseBackend.ts';

// The part of the Deno runtime used here, so this file also checks outside Deno.
declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Promise<Response>): unknown;
};

const env = (name: string) => Deno.env.get(name);
const supabase = readSupabaseSettings(env);

Deno.serve(
  createHandler({
    config: readConfig(env),
    backend: supabase ? createSupabaseBackend(supabase, fetch) : null,
    fetch,
  }),
);
