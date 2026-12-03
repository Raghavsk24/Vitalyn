import { Button } from '@/components/ui/button';
import type { User } from '@/data';

const LINK = 'h-auto w-full py-2 text-center whitespace-normal';

/** Large buttons that start a phone call: 911, then family with a phone number. */
export function CallLinks({ contacts }: { contacts: readonly User[] }) {
  return (
    <div className="flex flex-col gap-2">
      <Button asChild variant="destructive" className={LINK}>
        <a href="tel:911">Call 911</a>
      </Button>
      {contacts.map((contact) => (
        <Button key={contact.id} asChild variant="outline" className={LINK}>
          <a href={`tel:${contact.phone}`}>Call {contact.name} (family)</a>
        </Button>
      ))}
    </div>
  );
}
