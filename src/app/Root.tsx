/** Chooses how the website runs and mounts what every screen shares. */
import { MotionConfig } from 'motion/react';
import { lazy, Suspense } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { readSupabaseSettings } from '@/data/supabase/settings';
import { AccountsApp } from './AccountsApp';

const SupabaseApp = lazy(() => import('./database/SupabaseApp'));
// A production build replaces `DEV` with `false`, which leaves the development
// accounts out of it.
const DevApp = import.meta.env.DEV ? lazy(() => import('./DevApp')) : null;

function chooseApp() {
  const settings = readSupabaseSettings({
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  });
  if (settings) return <SupabaseApp url={settings.url} publishableKey={settings.publishableKey} />;
  if (DevApp) return <DevApp />;
  // Not set up: the public pages work, and nothing is stored.
  return <AccountsApp backend={null} />;
}

const app = chooseApp();

export function Root() {
  return (
    // Motion animations follow the visitor's reduced-motion setting.
    <MotionConfig reducedMotion="user">
      <Suspense fallback={<p role="status">Loading…</p>}>{app}</Suspense>
      <Toaster />
    </MotionConfig>
  );
}
