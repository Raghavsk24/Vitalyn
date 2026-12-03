import type { ReactElement } from 'react';
import { Navigate } from 'react-router';
import { useCurrentUser } from '@/data';
import { HOME_PATH } from './paths';

/** Sends someone who is already signed in to their own home. */
export function SignedOutOnly({ children }: { children: ReactElement }) {
  const user = useCurrentUser();
  return user ? <Navigate to={HOME_PATH[user.role]} replace /> : children;
}
