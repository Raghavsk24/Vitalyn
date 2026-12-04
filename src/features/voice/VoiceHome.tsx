import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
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

/** Patient: the dashboard, which is the voice agent and nothing else. Shown at `/patient`. */
export function VoiceHome() {
  const [listening, setListening] = useState(false);
  const orb = useRef<HTMLButtonElement>(null);
  useMicrophoneLevel(listening, orb);
  useEffect(() => {
    document.title = 'Dashboard - Vitalyn';
  }, []);

  return (
    <section
      aria-labelledby="voice-title"
      className="flex min-h-[calc(100svh-15rem)] flex-col items-center justify-center gap-10 text-center"
    >
      <button
        ref={orb}
        type="button"
        aria-pressed={listening}
        aria-label={listening ? 'Stop listening' : 'Start listening'}
        onClick={() => setListening(!listening)}
        className={cn('orb', listening && 'orb--listening')}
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
        <p className="m-0 max-w-md text-lg text-balance text-muted-foreground">
          Give updates on your day, receive a diagnosis from one of our AI health experts, or contact
          a family member.
        </p>
      </div>
    </section>
  );
}
