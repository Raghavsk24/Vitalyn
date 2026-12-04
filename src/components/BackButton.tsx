import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';

/** A round arrow that goes up one screen; `label` says where to. */
export function BackButton({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      aria-label={label}
      title={label}
      className="inline-flex size-12 shrink-0 items-center justify-center self-start rounded-full border bg-card shadow-soft hover:border-green hover:bg-accent"
    >
      <ArrowLeft aria-hidden="true" className="size-5" />
    </Link>
  );
}
