import { Mic, Square } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { PATIENT_EXPERTS_PATH } from '@/app/paths';
import { Button, Card, Page } from '@/components';
import { Input } from '@/components/ui/input';
import { useCurrentUser } from '@/data';
import { cn } from '@/lib/utils';
import { Doctor } from './Doctor';
import { askExpert, EXPERTS, type Expert, type ExpertReply } from './experts';
import { useVoice } from './useVoice';

/** Patient: talking to one expert. Shown at `/patient/experts/:expertId`. */
export function ExpertPage() {
  const { expertId } = useParams();
  const expert = EXPERTS.find((item) => item.id === expertId);
  if (!expert) return <Navigate to={PATIENT_EXPERTS_PATH} replace />;
  // Keyed, so nothing said to one expert carries over to another.
  return <Conversation key={expert.id} expert={expert} />;
}

function Conversation({ expert }: { expert: Expert }) {
  const user = useCurrentUser();
  const [typed, setTyped] = useState('');
  const [turn, setTurn] = useState<{ problem: string; reply: ExpertReply } | null>(null);
  const ask = (problem: string) => {
    const reply = askExpert(expert, problem, user?.name ?? 'The patient');
    setTurn({ problem, reply });
    voice.speak(
      `Here is what you can do. ${reply.steps.join(' ')} Who to talk to: ${reply.referral}`,
    );
  };
  const voice = useVoice(ask);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!typed.trim()) return;
    ask(typed.trim());
    setTyped('');
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-5 text-center wrap-anywhere">
      <Link className="inline-flex min-h-12 items-center self-start underline" to={PATIENT_EXPERTS_PATH}>
        Back to all experts
      </Link>
      <div className={cn('doctor', voice.listening && 'doctor--listening')}>
        <Doctor expertId={expert.id} talking={voice.speaking} className="size-52" />
      </div>
      <Page title={expert.name} />

      {voice.supported ? (
        <Button
          className="rounded-full px-8"
          onClick={voice.listening ? voice.stop : voice.listen}
        >
          {voice.listening ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
          {voice.listening ? 'Stop talking' : 'Start talking'}
        </Button>
      ) : (
        <p className="m-0">This browser cannot listen. Type your problem below.</p>
      )}
      <p role="status" className="m-0 min-h-6 text-muted-foreground">
        {voice.listening ? voice.heard || 'Listening…' : voice.problem}
      </p>

      <div className="flex flex-wrap justify-center gap-2">
        {expert.problems.map((text) => (
          <Button key={text} variant="secondary" className="rounded-full" onClick={() => ask(text)}>
            {text}
          </Button>
        ))}
      </div>
      <form onSubmit={submit} className="flex w-full gap-2">
        <Input
          aria-label="Or type your problem"
          placeholder="Or type your problem"
          maxLength={500}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={!typed.trim()}>
          Send
        </Button>
      </form>

      <div aria-live="polite" className="flex w-full flex-col gap-3 text-left">
        {turn && (
          <>
            <p className="m-0 self-end rounded-2xl bg-accent px-4 py-3">{turn.problem}</p>
            <Reply reply={turn.reply} />
            {voice.speaking && (
              <Button variant="secondary" className="self-start" onClick={voice.hush}>
                Stop reading aloud
              </Button>
            )}
          </>
        )}
      </div>
      <p className="m-0 text-muted-foreground">{expert.urgent}</p>
    </div>
  );
}

function Reply({ reply }: { reply: ExpertReply }) {
  return (
    <Card tone="info" title="What to do">
      <ul>
        {reply.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ul>
      <p>
        <strong>Who to talk to:</strong> {reply.referral}
      </p>
    </Card>
  );
}
