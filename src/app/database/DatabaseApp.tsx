/** The website running on Supabase: real accounts and a remote store. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { useState } from 'react';
import { createSupabaseBackend } from '@/data/supabase/accounts';
import { AccountsApp } from '../AccountsApp';

export function DatabaseApp({ client }: { client: SupabaseClient }) {
  const [backend] = useState(() => createSupabaseBackend(client));
  return <AccountsApp backend={backend} />;
}
