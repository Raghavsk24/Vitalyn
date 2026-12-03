import type { ReactNode } from 'react';
import { Card } from './Card';
import { StatusBadge } from './StatusBadge';

export interface PlaceholderProps {
  title: string;
  children?: ReactNode;
}

/** Marks something that is not built yet, so nobody mistakes it for working. */
export function Placeholder({ title, children }: PlaceholderProps) {
  return (
    <Card title={title} className="border-dashed">
      <p>
        <StatusBadge tone="info">Coming soon</StatusBadge>
      </p>
      {children}
    </Card>
  );
}
