import { Link, Outlet } from 'react-router';
import { PRIVACY_PATH } from './paths';

/** Around sign-in and sign-up: the card in the middle, the safety notice beneath it. */
export function AuthLayout() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-4 py-8">
      <main id="main" tabIndex={-1} className="w-full max-w-md outline-none">
        <Outlet />
      </main>
      <aside
        aria-label="Safety notice"
        className="max-w-md text-center text-sm text-muted-foreground"
      >
        Vitalyn is not a medical device and gives no medical advice. It cannot contact emergency
        services. In an emergency, call 911.
      </aside>
      <Link className="inline-flex min-h-12 items-center text-sm underline" to={PRIVACY_PATH}>
        Privacy
      </Link>
    </div>
  );
}
