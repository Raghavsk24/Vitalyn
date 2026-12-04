/** Supabase Edge Function entry point. Wiring only; the logic is in `handler.ts`. */
import { createHandler } from './handler.ts';

// The part of the Deno runtime used here, so this file also checks outside Deno.
declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Promise<Response>): unknown;
};

const env = (name: string) => Deno.env.get(name)?.trim() || undefined;
const url = env('SUPABASE_URL');
const anonKey = env('SUPABASE_ANON_KEY');

Deno.serve(
  createHandler({
    apiKey: env('GEMINI_API_KEY'),
    model: env('GEMMA_MODEL'),
    // The live website, unless another origin is set.
    allowedOrigin: env('VITALYN_ALLOWED_ORIGIN') ?? 'https://vitalyn-gamma.vercel.app',
    // Without the settings to check a session, everyone is turned away.
    isSignedIn: async (token) => {
      if (!url || !anonKey) return false;
      const response = await fetch(`${url}/auth/v1/user`, {
        headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
      });
      return response.ok;
    },
    fetch,
  }),
);
