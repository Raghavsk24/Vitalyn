import { Button, Card } from '@/components';

/** Asked once, before anything the patient says leaves for Google. */
export function ConsentCard({ onChoose }: { onChoose: (consent: 'yes' | 'no') => void }) {
  return (
    <Card title="Use Gemma for replies?" className="text-left">
      <p>
        What you say here would be sent to Google, which may keep it, have people read it and use it
        to improve its products. Leave out names and other personal details.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onChoose('yes')}>Use Gemma</Button>
        <Button variant="secondary" onClick={() => onChoose('no')}>
          Keep basic replies
        </Button>
      </div>
    </Card>
  );
}
