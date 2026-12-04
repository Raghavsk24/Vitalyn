import { Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useParams } from 'react-router';
import { PATIENT_EXPERTS_PATH } from '@/app/paths';
import { BackButton, Button, Card, Page } from '@/components';
import { Input } from '@/components/ui/input';
import { useCurrentUser } from '@/data';
import { cn } from '@/lib/utils';
import { Doctor } from './Doctor';
import { askExpert, EXPERTS, type Expert, type ExpertReply } from './experts';
import {
  askGemma,
  gemmaEnabled,
  readConsent,
  saveConsent,
  type ExpertMessage,
} from './gemma';
import { useVoice } from './useVoice';

/** One thing the patient said, and the answer once there is one. */
interface Turn {
  problem: string;
  answer?: { text: string } | { reply: ExpertReply; fallback: boolean };
}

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
  const [turns, setTurns] = useState<Turn[]>([]);
  /** Said before the patient had chosen whether to use Gemma. */
  const [waiting, setWaiting] = useState<string>();
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const finish = (problem: string, answer: NonNullable<Turn['answer']>) => {
    setTurns((current) => [...current.filter((turn) => turn.answer), { problem, answer }]);
    voice.speak(
      'text' in answer
        ? answer.text
        : `Here is what you can do. ${answer.reply.steps.join(' ')} Who to talk to: ${answer.reply.referral}`,
    );
  };
  const basic = (problem: string, fallback = false) =>
    finish(problem, { reply: askExpert(expert, problem, user?.name ?? 'The patient'), fallback });

  const gemma = async (problem: string) => {
    const messages: ExpertMessage[] = turns.flatMap((turn) =>
      turn.answer && 'text' in turn.answer
        ? [
            { from: 'patient', text: turn.problem },
            { from: 'doctor', text: turn.answer.text },
          ]
        : [],
    );
    messages.push({ from: 'patient', text: problem });
    setBusy(true);
    setTurns((current) => [...current, { problem }]);
    try {
      const text = await askGemma({ expert: expert.name, messages });
      if (mounted.current) finish(problem, { text });
    } catch (error) {
      console.warn('Gemma did not answer.', error);
      if (mounted.current) basic(problem, true);
    }
    if (mounted.current) setBusy(false);
  };

  const ask = (problem: string) => {
    if (busy) return;
    if (!gemmaEnabled() || !user) return basic(problem);
    const consent = readConsent(user.id);
    if (consent === 'yes') void gemma(problem);
    else if (consent === 'no') basic(problem);
    else setWaiting(problem);
  };
  const choose = (consent: 'yes' | 'no') => {
    const problem = waiting!;
    saveConsent(user!.id, consent);
    setWaiting(undefined);
    if (consent === 'yes') void gemma(problem);
    else basic(problem);
  };
  const voice = useVoice(ask);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (busy || !typed.trim()) return;
    ask(typed.trim());
    setTyped('');
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-5 text-center wrap-anywhere">
      <BackButton to={PATIENT_EXPERTS_PATH} label="Back to all experts" />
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
          <Button key={text} variant="secondary" className="rounded-full" disabled={busy} onClick={() => ask(text)}>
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
        <Button type="submit" variant="secondary" disabled={busy || !typed.trim()}>
          Send
        </Button>
      </form>

      {waiting !== undefined && (
        <Card title="Use Gemma for replies?" className="text-left">
          <p>
            What you say here would be sent to Google, which may keep it, have people read it and use
            it to improve its products. Leave out names and other personal details.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => choose('yes')}>Use Gemma</Button>
            <Button variant="secondary" onClick={() => choose('no')}>
              Keep basic replies
            </Button>
          </div>
        </Card>
      )}

      <div aria-live="polite" className="flex w-full flex-col gap-3 text-left">
        {turns.map((turn, index) => (
          <div key={index} className="flex flex-col gap-3">
            <p className="m-0 self-end rounded-2xl bg-accent px-4 py-3">{turn.problem}</p>
            {!turn.answer ? (
              <p className="m-0 text-muted-foreground">Thinking…</p>
            ) : 'text' in turn.answer ? (
              <p className="m-0 self-start rounded-2xl border bg-card px-4 py-3 whitespace-pre-line">
                {turn.answer.text}
              </p>
            ) : (
              <>
                {turn.answer.fallback && (
                  <p className="m-0 text-muted-foreground">
                    Gemma could not be reached, so here is the basic advice.
                  </p>
                )}
                <Reply reply={turn.answer.reply} />
              </>
            )}
          </div>
        ))}
        {voice.speaking && (
          <Button variant="secondary" className="self-start" onClick={voice.hush}>
            Stop reading aloud
          </Button>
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
