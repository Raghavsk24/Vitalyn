import { useEffect, useRef } from 'react';

/** Scrolls back to the top of the page's content. */
export function scrollToContent(): HTMLElement | null {
  const main = document.getElementById('main');
  // Optional call: not every environment implements scrolling.
  main?.scrollIntoView?.({ block: 'start' });
  return main;
}

/**
 * For a step that replaces the previous one: scrolls to the top of the page's
 * content and moves keyboard and screen reader focus to the step's heading.
 */
export function useScreenFocus<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T>(null);
  // Only on arrival: `enabled` is read once.
  const onArrival = useRef(enabled);
  useEffect(() => {
    if (onArrival.current) focusHeading(ref.current);
  }, []);
  return ref;
}

export function focusHeading(heading: HTMLElement | null): void {
  scrollToContent();
  heading?.focus({ preventScroll: true });
}
