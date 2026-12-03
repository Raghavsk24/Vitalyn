/** Chooses how the website runs and mounts what every screen shares. */
import { createClient } from '@supabase/supabase-js';
import { MotionConfig } from 'motion/react';
import { lazy, Suspense } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { AccountsApp } from './AccountsApp';
import { DatabaseApp } from './database/DatabaseApp';

// A production build replaces `DEV` with `false`, which leaves the development
// accounts out of it.
const DevApp = import.meta.env.DEV ? lazy(() => import('./DevApp')) : null;

function chooseApp() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (url && key) return <DatabaseApp client={createClient(url, key)} />;
  if (DevApp) {
    return (
      <Suspense fallback={<p role="status">Loading…</p>}>
        <DevApp />
      </Suspense>
    );
  }
  // Not set up: the public pages work, and nothing is stored.
  return <AccountsApp backend={null} />;
}

const app = chooseApp();

export function Root() {
  return (
    // Motion animations follow the visitor's reduced-motion setting.
    <MotionConfig reducedMotion="user">
      {app}
      <Toaster />
    </MotionConfig>
  );
}
