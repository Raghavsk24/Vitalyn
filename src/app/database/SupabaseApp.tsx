/** The website on a Supabase project, in a file of its own so the client loads separately. */
import { createClient } from '@supabase/supabase-js';
import { useState } from 'react';
import { setExpertTransport } from '@/features/experts/gemma';
import { DatabaseApp } from './DatabaseApp';

export default function SupabaseApp({ url, publishableKey }: { url: string; publishableKey: string }) {
  const [client] = useState(() => {
    const created = createClient(url, publishableKey);
    // Sends the signed-in session along, which the function requires.
    setExpertTransport(async (body) => {
      const { data, error } = await created.functions.invoke('expert-reply', { body });
      if (error) throw error;
      return data;
    });
    return created;
  });
  return <DatabaseApp client={client} />;
}
