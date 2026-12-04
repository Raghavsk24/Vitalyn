import { useEffect, useRef, useState } from 'react';
import { useCurrentUser } from '@/data';
import {
  askGemma,
  gemmaEnabled,
  readConsent,
  saveConsent,
  type ExpertMessage,
  type GemmaReply,
} from './gemma';

export type Answer =
  | ({ from: 'gemma' } & GemmaReply)
  /** No model was used: it is off or declined, or `failed` to answer. */
  | { from: 'basic'; failed: boolean };

/** One thing the patient said, and the answer once there is one. */
export interface Turn {
  said: string;
  answer?: Answer;
}

/**
 * A talk with Vitalyn or one health expert. Nothing goes to Gemma until the
 * patient has agreed. `spoken` marks what was said aloud rather than typed.
 */
export function useConversation(
  expert: string,
  onAnswer: (said: string, answer: Answer, spoken: boolean) => void,
) {
  const user = useCurrentUser();
  const [turns, setTurns] = useState<Turn[]>([]);
  /** Said before the patient had chosen whether to use Gemma. */
  const [waiting, setWaiting] = useState<{ said: string; spoken: boolean }>();
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const finish = (said: string, answer: Answer, spoken: boolean) => {
    setTurns((current) => [...current.filter((turn) => turn.answer), { said, answer }]);
    onAnswer(said, answer, spoken);
  };

  const gemma = async (said: string, spoken: boolean) => {
    const messages: ExpertMessage[] = turns.flatMap((turn) =>
      turn.answer?.from === 'gemma'
        ? [
            { from: 'patient', text: turn.said },
            { from: 'doctor', text: turn.answer.text },
          ]
        : [],
    );
    messages.push({ from: 'patient', text: said });
    setBusy(true);
    setTurns((current) => [...current, { said }]);
    let answer: Answer;
    try {
      answer = { from: 'gemma', ...(await askGemma({ expert, messages })) };
    } catch (error) {
      console.warn('Gemma did not answer.', error);
      answer = { from: 'basic', failed: true };
    }
    if (!mounted.current) return;
    setBusy(false);
    finish(said, answer, spoken);
  };

  const respond = (said: string, spoken: boolean, consent: 'yes' | 'no') => {
    if (consent === 'yes') void gemma(said, spoken);
    else finish(said, { from: 'basic', failed: false }, spoken);
  };

  return {
    turns,
    busy,
    asking: waiting !== undefined,
    ask(said: string, spoken = false) {
      if (busy) return;
      if (!gemmaEnabled() || !user) return respond(said, spoken, 'no');
      const consent = readConsent(user.id);
      if (consent) respond(said, spoken, consent);
      else setWaiting({ said, spoken });
    },
    choose(consent: 'yes' | 'no') {
      if (!waiting || !user) return;
      saveConsent(user.id, consent);
      setWaiting(undefined);
      respond(waiting.said, waiting.spoken, consent);
    },
  };
}
