import { MicOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { StatusBadge } from '@/components';

/**
 * Marks where the voice agent will go. It is only text: nothing here can be
 * tapped, and the page never asks for or uses the microphone.
 */
export function VoiceSoon({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-3 rounded-md border border-dashed border-input bg-muted p-3">
      <h3 className="mb-1 flex flex-wrap items-center gap-2">
        <MicOff aria-hidden="true" className="size-5 shrink-0" />
        {title}
        <StatusBadge tone="info">Coming soon</StatusBadge>
      </h3>
      <p className="mb-0">{children}</p>
    </div>
  );
}
