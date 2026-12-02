import { createClient } from '@supabase/supabase-js';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { DatabaseApp } from './app/database/DatabaseApp';
import { createBrowserStore } from './data';
import './ui/global.css';
import './app/app.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Without Supabase settings the website runs as the offline demo.
const app =
  url && key ? (
    <DatabaseApp client={createClient(url, key)} />
  ) : (
    <App store={createBrowserStore()} />
  );

createRoot(document.getElementById('root')!).render(
  <StrictMode>{app}</StrictMode>,
);
