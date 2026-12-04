import type { ReactElement, ReactNode } from 'react';
import { Navigate, Route } from 'react-router';
import {
  ForgotPasswordPage,
  PrivacyPage,
  ResetPasswordPage,
  SignUpPage,
} from '@/features/auth';
import { LandingPage } from '@/features/landing';
import { AuthLayout } from './AuthLayout';

export interface PublicRoutesOptions {
  /** The layout around every page except the landing, sign-in and sign-up pages. */
  shell: ReactElement;
  /** The sign-in screen. */
  login: ReactElement;
  /** The sign-up screen, when it needs more than the page itself. */
  signup?: ReactElement;
  /** Further routes inside the shell. */
  children: ReactNode;
}

/**
 * The route table shared by signed-in and signed-out visitors, to be placed
 * inside `<Routes>`: the pages anyone can open, plus whatever is added.
 */
export function publicRoutes({
  shell,
  login,
  signup = <SignUpPage />,
  children,
}: PublicRoutesOptions) {
  return (
    <>
      <Route index element={<LandingPage />} />
      <Route element={<AuthLayout />}>
        <Route path="login" element={login} />
        <Route path="signup" element={signup} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
      </Route>
      <Route element={shell}>
        <Route path="privacy" element={<PrivacyPage />} />
        {children}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </>
  );
}
