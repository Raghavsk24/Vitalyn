import { useState } from 'react';

const key = (userId: string) => `vitalyn.microphone.${userId}`;

/**
 * The patient's agreement to use the microphone, asked once before the first
 * time and kept in this browser. Typing and the buttons never need it. Without
 * a signed-in user nothing is remembered, so it is asked every time.
 */
export function useMicrophoneConsent(userId: string | undefined) {
  const [agreed, setAgreed] = useState(
    () => userId !== undefined && window.localStorage.getItem(key(userId)) === 'yes',
  );
  const [asking, setAsking] = useState(false);

  return {
    asking,
    /** Runs `start` now if the patient already agreed; otherwise shows the question. */
    request(start: () => void) {
      if (agreed) start();
      else setAsking(true);
    },
    accept(start: () => void) {
      if (userId !== undefined) window.localStorage.setItem(key(userId), 'yes');
      setAgreed(true);
      setAsking(false);
      start();
    },
    decline() {
      setAsking(false);
    },
  };
}
