/** The website on a Supabase project, in a file of its own so the client loads separately. */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { useState } from 'react';
import {
  alertCallsEnabled,
  setAlertCallService,
  type ServiceResponse,
} from '@/features/alerts/callService';
import { expertRefusal, setExpertTransport } from '@/features/experts/gemma';
import { DatabaseApp } from './DatabaseApp';

/** Sends only the alert id. A refusal such as 422 or 502 still carries the function's answer. */
async function callFunction(client: SupabaseClient, alertId: string): Promise<ServiceResponse> {
  const { data, error } = await client.functions.invoke('place-alert-call', { body: { alertId } });
  if (!error) return { status: 200, body: data };
  const context = (error as { context?: unknown }).context;
  if (!(context instanceof Response)) throw error;
  return { status: context.status, body: await context.json().catch(() => null) };
}

export default function SupabaseApp({ url, publishableKey }: { url: string; publishableKey: string }) {
  const [client] = useState(() => {
    const created = createClient(url, publishableKey);
    // Sends the signed-in session along, which the function requires. On the
    // development server `VITE_EXPERT_AI_LOCAL=true` keeps using the local
    // `/api/expert-reply` route, so no function needs deploying to try the replies.
    if (!(import.meta.env.DEV && import.meta.env.VITE_EXPERT_AI_LOCAL === 'true')) {
      setExpertTransport(async (body) => {
        const { data, error } = await created.functions.invoke('expert-reply', { body });
        if (error) {
          const context = (error as { context?: unknown }).context;
          throw context instanceof Response ? expertRefusal(context.status) : error;
        }
        return data;
      });
    }
    // Real phone calls: the function does the deciding, the website only asks.
    setAlertCallService(alertCallsEnabled() ? (alertId) => callFunction(created, alertId) : null);
    return created;
  });
  return <DatabaseApp client={client} />;
}
