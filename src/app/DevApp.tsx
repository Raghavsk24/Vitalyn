/** The development server without Supabase: accounts kept in this browser. */
import { useState } from 'react';
import { createLocalBackend } from '@/data/local/backend';
import { AccountsApp } from './AccountsApp';
import { SHELL_WIDTH } from './shellClasses';

export default function DevApp() {
  const [backend] = useState(() => createLocalBackend());
  return (
    <>
      <div className="border-b bg-info py-2 text-info-foreground">
        <div className={SHELL_WIDTH}>
          <strong>Development only:</strong> accounts are kept unprotected in this browser. Do not
          use a real password or real health information.
        </div>
      </div>
      <AccountsApp backend={backend} />
    </>
  );
}
