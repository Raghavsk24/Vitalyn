import { Navigate, Outlet } from 'react-router';
import { useCurrentUser, type Role } from '../data';
import { HOME_PATH } from './paths';

/** Sends signed-out visitors to sign-in, and other roles to their own home. */
export function RequireRole({ role }: { role: Role }) {
  const user = useCurrentUser();
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== role) return <Navigate to={HOME_PATH[user.role]} replace />;
  return <Outlet />;
}
