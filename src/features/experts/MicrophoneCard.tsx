import { Button, Card } from '@/components';

/** Asked once, before the microphone is first used. Typing always works instead. */
export function MicrophoneCard({
  onAgree,
  onDecline,
}: {
  onAgree: () => void;
  onDecline: () => void;
}) {
  return (
    <Card title="Use your microphone?" className="text-left">
      <p>
        Vitalyn listens only while you have pressed the button. Your browser turns your voice into
        text with its own speech service, which may send the audio to its maker. What you say is
        also saved as a note that your family can see.
      </p>
      <p>You can type instead at any time.</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={onAgree}>Use microphone</Button>
        <Button variant="secondary" onClick={onDecline}>
          I will type
        </Button>
      </div>
    </Card>
  );
}
