import { Card } from '@/components';
import type { User } from '@/data';
import { CallLinks } from './CallLinks';

export interface EmergencyAdviceProps {
  /** Family members with a phone number. */
  contacts: readonly User[];
  /** Announce at once: use when it appears in response to an answer. */
  announce?: boolean;
}

/** What to do after reporting a fall, dizziness or chest pain. Never blocks anything. */
export function EmergencyAdvice({ contacts, announce }: EmergencyAdviceProps) {
  return (
    <Card tone="danger" title="Get help now" role={announce ? 'alert' : undefined}>
      <p>
        <strong>You reported a fall, dizziness or chest pain. Call 911 or someone nearby.</strong>
      </p>
      <CallLinks contacts={contacts} />
      <p className="mt-3">
        This website cannot call for help by itself. You can still see your medicine.
      </p>
    </Card>
  );
}
