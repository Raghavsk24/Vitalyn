import { Link } from 'react-router';
import { PRIVACY_PATH } from '@/app/paths';
import { cn } from '@/lib/utils';
import { Reveal } from '../motion';
import { AccountActions, Brand, CONTAINER, TEXT_LINK } from './shared';

export function CallToAction() {
  return (
    <section aria-labelledby="start-heading" className="border-t bg-sky">
      <Reveal className={cn(CONTAINER, 'flex flex-col items-center gap-4 py-12 text-center sm:py-16')}>
        <h2 id="start-heading" className="text-3xl font-bold text-balance sm:text-4xl">
          Start with this week
        </h2>
        <p className="max-w-xl text-lg">
          Create an account for yourself, or to look out for someone in your family.
        </p>
        <AccountActions className="w-full justify-center" />
      </Reveal>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t">
      <div className={cn(CONTAINER, 'flex flex-col gap-3 py-8 sm:flex-row sm:items-center sm:justify-between')}>
        <div className="flex flex-col gap-1">
          <Brand className="text-lg" />
          <p className="text-base text-muted-foreground">
            An early product, not a medical device. No medical advice and no emergency calls.
          </p>
        </div>
        <Link to={PRIVACY_PATH} className={cn(TEXT_LINK, '-ml-2 self-start underline sm:self-auto')}>
          Privacy
        </Link>
      </div>
    </footer>
  );
}
