import { useEffect, useRef } from 'react';

/** The soft green and sky shapes behind the app. They drift, and lean towards the pointer. */
export function AppBackdrop() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const follow = (event: PointerEvent) => {
      root.current?.style.setProperty('--px', String(event.clientX / window.innerWidth - 0.5));
      root.current?.style.setProperty('--py', String(event.clientY / window.innerHeight - 0.5));
    };
    window.addEventListener('pointermove', follow, { passive: true });
    return () => window.removeEventListener('pointermove', follow);
  }, []);
  return (
    <div ref={root} aria-hidden="true" className="backdrop">
      {['a', 'b', 'c'].map((layer) => (
        <span key={layer} className={`backdrop__layer backdrop__layer--${layer}`}>
          <span className="backdrop__shape" />
        </span>
      ))}
    </div>
  );
}
