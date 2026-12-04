/** The picture's own clock. It runs by itself and stands still under reduced motion. */
import { useEffect, useState } from 'react';
import { useReducedMotion } from '../motion';
import { DAYS, TimeOfDay, type Dose } from './schedule';

/** One dose from start to finish, with how long each step lasts. */
const STEPS = [
  ['wait', 2200],
  ['reach', 900],
  ['grab', 500],
  ['mouth', 900],
  ['swallow', 700],
  ['drink', 1500],
  ['rest', 3200],
] as const;

export type Phase = (typeof STEPS)[number][0];

const TIMES = Object.values(TimeOfDay);

/** Walks through the week: morning, then evening, then the next day. */
export function useDay() {
  const reduced = useReducedMotion();
  const [tick, setTick] = useState(0);
  const step = tick % STEPS.length;
  const index = Math.floor(tick / STEPS.length) % (DAYS.length * TIMES.length);

  useEffect(() => {
    if (reduced) return;
    const timer = setTimeout(() => setTick(tick + 1), STEPS[step]![1]);
    return () => clearTimeout(timer);
  }, [tick, step, reduced]);

  const dose: Dose = { day: Math.floor(index / TIMES.length), time: TIMES[index % TIMES.length]! };
  return { dose, index, phase: STEPS[step]![0] as Phase };
}

/** Counts up through `length` items, one every `ms`. */
export function useCycle(length: number, ms: number) {
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const timer = setTimeout(() => setAt((at + 1) % length), ms);
    return () => clearTimeout(timer);
  }, [at, length, ms, reduced]);
  return at;
}
