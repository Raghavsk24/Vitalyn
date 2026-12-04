/** The website on a Supabase project, in a file of its own so the client loads separately. */
import { createClient } from '@supabase/supabase-js';
import { useState } from 'react';
import { DatabaseApp } from './DatabaseApp';

export default function SupabaseApp({ url, publishableKey }: { url: string; publishableKey: string }) {
  const [client] = useState(() => createClient(url, publishableKey));
  return <DatabaseApp client={client} />;
}
