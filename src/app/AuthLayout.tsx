import { Outlet } from 'react-router';

/** Around sign-in and sign-up: the card in the middle of the screen. */
export function AuthLayout() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center px-4 py-8">
      <main id="main" tabIndex={-1} className="w-full max-w-md outline-none">
        <Outlet />
      </main>
    </div>
  );
}
