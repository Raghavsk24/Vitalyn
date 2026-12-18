import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type RefObject,
} from 'react';
import { Link, useNavigate } from 'react-router';
import { PATIENT_EXPERTS_PATH } from '@/app/paths';
import { Button } from '@/components';
import { Input } from '@/components/ui/input';
import { useCurrentUser } from '@/data';
import {
  ConsentCard,
  EXPERTS,
  MicrophoneCard,
  Replied,
  Said,
  useConversation,
  useMicrophoneConsent,
  useVoice,
  type HandOff,
} from '@/features/experts';
import { cn } from '@/lib/utils';

const BARS = [0.35, 0.55, 0.8, 1, 0.7, 1, 0.8, 0.55, 0.35];

/**
 * While listening, lets the microphone's loudness drive the orb. Nothing is
 * recorded or sent. Without a microphone the bars keep their own rhythm.
 */
function useMicrophoneLevel(listening: boolean, target: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = target.current;
    if (!listening || !element || !navigator.mediaDevices?.getUserMedia) return;
    let stopped = false;
    let frame = 0;
    let close = () => {};
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        const release = () => stream.getTracks().forEach((track) => track.stop());
        if (stopped) return release();
        const context = new AudioContext();
        const analyser = context.createAnalyser();
        analyser.fftSize = 256;
        context.createMediaStreamSource(stream).connect(analyser);
        const samples = new Uint8Array(analyser.fftSize);
        const tick = () => {
          analyser.getByteTimeDomainData(samples);
          const power = samples.reduce((sum, value) => sum + ((value - 128) / 128) ** 2, 0);
          const level = Math.min(1, Math.sqrt(power / samples.length) * 6);
          element.style.setProperty('--level', level.toFixed(3));
          frame = requestAnimationFrame(tick);
        };
        tick();
        close = () => {
          release();
          void context.close();
        };
      })
      .catch((error: unknown) => console.warn('The microphone is not available.', error));
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      close();
      element.style.removeProperty('--level');
    };
  }, [listening, target]);
}

/** Patient: the dashboard, which is a talk with Vitalyn. Shown at `/patient`. */
export function VoiceHome() {
  const navigate = useNavigate();
  const [typed, setTyped] = useState('');
  const conversation = useConversation('Vitalyn', (said, answer, spoken) => {
    if (answer.from !== 'gemma') return;
    const expert = EXPERTS.find((item) => item.name === answer.connect);
    if (expert) {
      const handOff: HandOff = { said, spoken };
      navigate(`${PATIENT_EXPERTS_PATH}/${expert.id}`, { state: { handOff } });
    } else {
      // Someone who spoke gets the microphone back after the reply.
      voice.speak(answer.text, spoken ? voice.listen : undefined);
    }
  });
  const voice = useVoice((said) => conversation.ask(said, true));
  const user = useCurrentUser();
  const microphone = useMicrophoneConsent(user?.id);
  const orb = useRef<HTMLButtonElement>(null);
  useMicrophoneLevel(voice.listening, orb);
  useEffect(() => {
    document.title = 'Dashboard - Vitalyn';
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (conversation.busy || !typed.trim()) return;
    voice.cancel();
    conversation.ask(typed.trim());
    setTyped('');
  };

  return (
    <section
      aria-labelledby="voice-title"
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-6 text-center wrap-anywhere"
    >
      <button
        ref={orb}
        type="button"
        aria-pressed={voice.listening}
        aria-label={voice.listening ? 'Stop listening' : 'Start listening'}
        disabled={!voice.supported || conversation.busy}
        onClick={voice.listening ? voice.stop : () => microphone.request(voice.listen)}
        className={cn('orb', (voice.listening || voice.speaking) && 'orb--listening')}
      >
        <span aria-hidden="true" className="orb__ring orb__ring--outer" />
        <span aria-hidden="true" className="orb__ring orb__ring--inner" />
        <span aria-hidden="true" className="orb__core">
          {BARS.map((height, index) => (
            <span
              key={index}
              className="orb__bar"
              style={{ '--height': height, animationDelay: `${index * -0.17}s` } as CSSProperties}
            />
          ))}
        </span>
      </button>
      <div className="flex flex-col items-center gap-3">
        <h1 id="voice-title" className="voice-title">
          Talk to Vitalyn
        </h1>
        <p className="m-0 max-w-md text-balance text-muted-foreground">
          {voice.supported
            ? 'Press the circle and speak. Tell Vitalyn about your day, or about a health problem to reach one of our AI health experts. What you say aloud is saved as a note for your family. Vitalyn gives general information, never a diagnosis.'
            : 'This browser cannot listen. Type to Vitalyn below.'}
        </p>
      </div>
      <p role="status" className="m-0 min-h-6 text-muted-foreground">
        {voice.listening ? voice.heard || 'Listening…' : voice.problem}
      </p>

      {microphone.asking && (
        <MicrophoneCard
          onAgree={() => microphone.accept(voice.listen)}
          onDecline={microphone.decline}
        />
      )}
      {conversation.asking && <ConsentCard onChoose={conversation.choose} />}
      <div aria-live="polite" className="flex w-full flex-col gap-3 text-left">
        {conversation.turns.map((turn, index) => (
          <div key={index} className="flex flex-col gap-3">
            <Said text={turn.said} />
            {!turn.answer ? (
              <p className="m-0 text-muted-foreground">Thinking…</p>
            ) : turn.answer.from === 'gemma' ? (
              <Replied text={turn.answer.text} />
            ) : (
              <p className="m-0 text-muted-foreground">
                {turn.answer.notConfigured
                  ? 'Gemma has no API key on this server.'
                  : turn.answer.failed
                    ? 'Gemma could not be reached.'
                    : 'Gemma is not turned on.'}{' '}
                You can still <Link to={PATIENT_EXPERTS_PATH}>choose a health expert</Link>.
              </p>
            )}
          </div>
        ))}
        {voice.speaking && (
          <Button variant="secondary" className="self-start" onClick={voice.hush}>
            Stop reading aloud
          </Button>
        )}
      </div>

      <form onSubmit={submit} className="flex w-full max-w-md gap-2">
        <Input
          aria-label="Or type to Vitalyn"
          placeholder="Or type to Vitalyn"
          maxLength={500}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={conversation.busy || !typed.trim()}>
          Send
        </Button>
      </form>
    </section>
  );
}
