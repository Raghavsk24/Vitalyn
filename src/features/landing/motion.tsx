/** Motion on the landing page. Everything here stops for people who ask for less of it. */
import { useInView } from 'motion/react';
import * as m from 'motion/react-m';
import { createContext, useContext, useRef, useSyncExternalStore, type ReactNode } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
  const list = window.matchMedia(QUERY);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
}

/** Follows the visitor's setting, including changes made while the page is open. */
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches);
}

/** True while the looping background and illustration movement may run. */
export const AmbientMotion = createContext(false);
export const useAmbientMotion = () => useContext(AmbientMotion);

/** Fades its content up once, when it scrolls into view. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -40px 0px' });
  const reduced = useReducedMotion();
  const shown = reduced || inView;
  return (
    <m.div
      ref={ref}
      data-reveal={shown ? 'shown' : 'waiting'}
      className={className}
      initial={reduced ? false : { opacity: 0, y: 16 }}
      animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
      transition={reduced ? { duration: 0 } : { duration: 0.45, delay, ease: 'easeOut' }}
    >
      {children}
    </m.div>
  );
}

/**
 * A slow back-and-forth drift. `as="g"` moves part of an illustration. At rest
 * it sits exactly where it is drawn.
 */
export function Drift({
  as = 'div',
  x = 0,
  y = 0,
  opacity,
  seconds = 8,
  delay = 0,
  className,
  children,
}: {
  as?: 'div' | 'g';
  x?: number;
  y?: number;
  /** The faintest point of a pulse. */
  opacity?: number;
  seconds?: number;
  delay?: number;
  className?: string;
  children?: ReactNode;
}) {
  const moving = useAmbientMotion();
  const Part = as === 'g' ? m.g : m.div;
  const fade = opacity === undefined ? undefined : moving ? [1, opacity, 1] : 1;
  return (
    <Part
      className={className}
      data-drift={moving ? 'on' : 'off'}
      initial={false}
      animate={{
        x: moving ? [0, x, 0] : 0,
        y: moving ? [0, y, 0] : 0,
        ...(fade === undefined ? {} : { opacity: fade }),
      }}
      transition={
        moving
          ? { duration: seconds, delay, repeat: Infinity, ease: 'easeInOut' }
          : { duration: 0 }
      }
    >
      {children}
    </Part>
  );
}
