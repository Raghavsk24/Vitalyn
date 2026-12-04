/**
 * Speech in and out, using what the browser provides. Recognition is done by the
 * browser's own speech service, which may send the audio to its maker.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

interface Recognition {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionClass = new () => Recognition;

function recognitionClass(): RecognitionClass | undefined {
  const scope = window as unknown as {
    SpeechRecognition?: RecognitionClass;
    webkitSpeechRecognition?: RecognitionClass;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

export function useVoice(onHeard: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  /** What has been picked up so far in this turn. */
  const [heard, setHeard] = useState('');
  const [problem, setProblem] = useState('');
  const active = useRef<Recognition | null>(null);
  const deliver = useRef(onHeard);
  /** The reply being read aloud, until something else takes its place. */
  const reading = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(() => {
    deliver.current = onHeard;
  });

  const hush = useCallback(() => {
    reading.current = null;
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  /** `then` runs only if the whole text was read. */
  const speak = useCallback((text: string, then?: () => void) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.onstart = () => setSpeaking(true);
    utterance.onerror = () => setSpeaking(false);
    utterance.onend = () => {
      setSpeaking(false);
      if (reading.current !== utterance) return;
      reading.current = null;
      then?.();
    };
    reading.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, []);

  /** Stops listening and reading, and drops whatever was half heard. */
  const cancel = useCallback(() => {
    const recognition = active.current;
    if (recognition) {
      recognition.onend = null;
      recognition.abort();
      active.current = null;
      setListening(false);
      setHeard('');
    }
    hush();
  }, [hush]);

  const listen = () => {
    const Speech = recognitionClass();
    if (!Speech || active.current) return;
    hush();
    setProblem('');
    let said = '';
    const recognition = new Speech();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      said = Array.from(event.results, (result) => result[0]!.transcript).join('');
      setHeard(said);
    };
    recognition.onerror = () => setProblem('I could not hear you. Try again, or type it below.');
    recognition.onend = () => {
      active.current = null;
      setListening(false);
      setHeard('');
      if (said.trim()) deliver.current(said.trim());
    };
    try {
      recognition.start();
    } catch (error) {
      console.warn('Listening could not start.', error);
      setProblem('I could not hear you. Try again, or type it below.');
      return;
    }
    active.current = recognition;
    setListening(true);
  };

  useEffect(
    () => () => {
      reading.current = null;
      const recognition = active.current;
      if (recognition) {
        recognition.onend = null;
        recognition.abort();
      }
      window.speechSynthesis?.cancel();
    },
    [],
  );

  return {
    supported: recognitionClass() !== undefined,
    listening,
    speaking,
    heard,
    problem,
    listen,
    stop: () => active.current?.stop(),
    speak,
    hush,
    cancel,
  };
}
