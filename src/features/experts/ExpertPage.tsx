import { Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { PATIENT_EXPERTS_PATH } from '@/app/paths';
import { BackButton, Button, Card, Page } from '@/components';
import { Input } from '@/components/ui/input';
import { useCurrentUser } from '@/data';
import { cn } from '@/lib/utils';
import { ConsentCard } from './ConsentCard';
import { MicrophoneCard } from './MicrophoneCard';
import { useMicrophoneConsent } from './useMicrophoneConsent';
import { Doctor } from './Doctor';
import { askExpert, EXPERTS, type Expert, type ExpertReply } from './experts';
import type { HandOff } from './handOff';
import { useConversation } from './useConversation';
import { Replied, Said } from './Bubbles';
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
  const location = useLocation();
  const navigate = useNavigate();
  /** Set when Vitalyn sent the patient here with what they had said. */
  const [handOff] = useState(() => (location.state as { handOff?: HandOff } | null)?.handOff);

  const conversation = useConversation(expert.name, (_said, answer, spoken) => {
    if (answer.from === 'gemma') {
      // Someone who spoke gets the microphone back after the reply.
      voice.speak(answer.text, spoken ? voice.listen : undefined);
    } else {
      voice.speak(
        `Here is what you can do. ${expert.steps.join(' ')} Who to talk to: ${expert.referral}`,
      );
    }
  });
  const { turns, busy } = conversation;
  const voice = useVoice((said) => conversation.ask(said, true));
  const microphone = useMicrophoneConsent(user?.id);
  const ask = (said: string) => {
    voice.cancel();
    conversation.ask(said);
  };

  const received = useRef(false);
  useEffect(() => {
    if (!handOff || received.current) return;
    received.current = true;
    // Cleared, so a reload does not send it again.
    navigate(location.pathname, { replace: true, state: null });
    // Vitalyn already saved what was said.
    conversation.ask(handOff.said, handOff.spoken, false);
    // Only on arrival.
  }, []);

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
      {handOff && <p className="m-0 text-muted-foreground">Vitalyn connected you to this expert.</p>}
      <p className="m-0 text-sm text-muted-foreground">
        Replies are general information, not a diagnosis. What you say aloud is saved as a note for
        your family.
      </p>

      {voice.supported ? (
        <Button
          className="rounded-full px-8"
          onClick={voice.listening ? voice.stop : () => microphone.request(voice.listen)}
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

      {microphone.asking && (
        <MicrophoneCard
          onAgree={() => microphone.accept(voice.listen)}
          onDecline={microphone.decline}
        />
      )}
      {conversation.asking && <ConsentCard onChoose={conversation.choose} />}

      <div aria-live="polite" className="flex w-full flex-col gap-3 text-left">
        {turns.map((turn, index) => (
          <div key={index} className="flex flex-col gap-3">
            <Said text={turn.said} />
            {!turn.answer ? (
              <p className="m-0 text-muted-foreground">Thinking…</p>
            ) : turn.answer.from === 'gemma' ? (
              <Replied text={turn.answer.text} />
            ) : (
              <>
                {(turn.answer.failed || turn.answer.notConfigured) && (
                  <p className="m-0 text-muted-foreground">
                    {turn.answer.notConfigured
                      ? 'Gemma has no API key on this server, so here is the basic advice.'
                      : 'Gemma could not be reached, so here is the basic advice.'}
                  </p>
                )}
                <Advice reply={askExpert(expert, turn.said, user?.name ?? 'The patient')} />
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

function Advice({ reply }: { reply: ExpertReply }) {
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
