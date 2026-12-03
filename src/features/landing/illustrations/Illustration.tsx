import { useId, type ReactNode } from 'react';

/** An inline drawing that screen readers announce as one image with its description. */
export function Illustration({
  label,
  viewBox = '0 0 640 480',
  className = 'h-auto w-full',
  children,
}: {
  label: string;
  viewBox?: string;
  className?: string;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <svg viewBox={viewBox} role="img" aria-labelledby={titleId} className={className}>
      <title id={titleId}>{label}</title>
      {children}
    </svg>
  );
}
