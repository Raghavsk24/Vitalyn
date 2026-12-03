import type { ReactElement, ReactNode } from 'react';
import { Navigate, Route } from 'react-router';
import { PrivacyPage, SignUpPage } from '@/features/auth';
import { LandingPage } from '@/features/landing';

export interface PublicRoutesOptions {
  /** The layout around every page except the landing page. */
  shell: ReactElement;
  /** The sign-in screen, which differs with and without a server. */
  login: ReactElement;
  /** Further routes inside the shell. */
  children: ReactNode;
}

/**
 * The route table shared by both modes, to be placed inside `<Routes>`: the
 * pages anyone can open, plus whatever the mode adds.
 */
export function publicRoutes({ shell, login, children }: PublicRoutesOptions) {
  return (
    <>
      <Route index element={<LandingPage />} />
      <Route element={shell}>
        <Route path="login" element={login} />
        <Route path="signup" element={<SignUpPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        {children}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </>
  );
}
