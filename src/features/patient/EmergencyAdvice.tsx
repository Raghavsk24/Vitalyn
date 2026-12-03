import type { User } from '../../data';
import { Card } from '@/components';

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
      <div className="stack">
        <a className="button button--danger button--block" href="tel:911">
          Call 911
        </a>
        {contacts.map((contact) => (
          <a
            key={contact.id}
            className="button button--secondary button--block"
            href={`tel:${contact.phone}`}
          >
            Call {contact.name} (family)
          </a>
        ))}
        <p>This website cannot call for help by itself. You can still see your medicine.</p>
      </div>
    </Card>
  );
}
