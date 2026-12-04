import type { ReactElement, ReactNode } from 'react';
import { Navigate, Route } from 'react-router';
import {
  ForgotPasswordPage,
  ResetPasswordPage,
  SignUpPage,
} from '@/features/auth';
import { LandingPage } from '@/features/landing';
import { AuthLayout } from './AuthLayout';

export interface PublicRoutesOptions {
  /** The sign-in screen. */
  login: ReactElement;
  /** The sign-up screen, when it needs more than the page itself. */
  signup?: ReactElement;
  /** Further routes. */
  children: ReactNode;
}

/**
 * The route table shared by signed-in and signed-out visitors, to be placed
 * inside `<Routes>`: the pages anyone can open, plus whatever is added.
 */
export function publicRoutes({ login, signup = <SignUpPage />, children }: PublicRoutesOptions) {
  return (
    <>
      <Route index element={<LandingPage />} />
      <Route element={<AuthLayout />}>
        <Route path="login" element={login} />
        <Route path="signup" element={signup} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
      </Route>
      {children}
      <Route path="*" element={<Navigate to="/" replace />} />
    </>
  );
}
