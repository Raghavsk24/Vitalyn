import { useEffect } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

/**
 * The public front page, shown at `/` without the app shell. It must not read
 * app data: on the live site no data store exists for signed-out visitors.
 */
export function LandingPage() {
  useEffect(() => {
    document.title = 'Vitalyn';
  }, []);

  return (
    <main id="main" className="mx-auto flex w-full max-w-2xl flex-col items-start gap-4 px-4 py-12">
      <h1 className="text-3xl font-bold">Vitalyn</h1>
      <p>
        Vitalyn helps adults aged 65 and older keep up with their medicines and lets their family
        see how they are doing.
      </p>
      <p className="text-muted-foreground">
        The full front page is coming soon. Vitalyn is an early product, not a medical device. It
        gives no medical advice and cannot contact emergency services.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button asChild size="lg">
          <Link to="/login">Sign in</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link to="/signup">Sign up</Link>
        </Button>
      </div>
      <Link className="inline-flex min-h-12 items-center underline" to="/privacy">
        Privacy
      </Link>
    </main>
  );
}
