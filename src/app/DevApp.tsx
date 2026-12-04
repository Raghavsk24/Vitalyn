/** The development server without Supabase: accounts kept in this browser. */
import { useState } from 'react';
import { createLocalBackend } from '@/data/local/backend';
import { AccountsApp } from './AccountsApp';

export default function DevApp() {
  const [backend] = useState(() => createLocalBackend());
  return <AccountsApp backend={backend} />;
}
