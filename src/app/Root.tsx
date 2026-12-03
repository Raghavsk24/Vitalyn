/** Chooses how the website runs and mounts what every screen shares. */
import { createClient } from '@supabase/supabase-js';
import { MotionConfig } from 'motion/react';
import { Toaster } from '@/components/ui/sonner';
import { createBrowserStore } from '@/data';
import { App } from './App';
import { DatabaseApp } from './database/DatabaseApp';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Without Supabase settings the website runs as the offline demo.
const app =
  url && key ? (
    <DatabaseApp client={createClient(url, key)} />
  ) : (
    <App store={createBrowserStore()} />
  );

export function Root() {
  return (
    // Motion animations follow the visitor's reduced-motion setting.
    <MotionConfig reducedMotion="user">
      {app}
      <Toaster />
    </MotionConfig>
  );
}
