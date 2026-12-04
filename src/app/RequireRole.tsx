import { Navigate, Outlet } from 'react-router';
import { useCurrentUser, type Role } from '@/data';
import { HOME_PATH, LOGIN_PATH } from './paths';

/**
 * Sends signed-out visitors to sign-in, and other roles to their own home.
 * `data-screen` gives patient screens their larger text and targets.
 */
export function RequireRole({ role }: { role: Role }) {
  const user = useCurrentUser();
  if (!user) return <Navigate to={LOGIN_PATH} replace />;
  if (user.role !== role) return <Navigate to={HOME_PATH[user.role]} replace />;
  return (
    <div data-screen={role} className="flex min-w-0 flex-1 flex-col">
      <Outlet />
    </div>
  );
}
