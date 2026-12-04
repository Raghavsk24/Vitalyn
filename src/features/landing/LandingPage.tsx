import { domAnimation, LazyMotion } from 'motion/react';
import { useEffect } from 'react';
import { Footer } from './sections/Footer';
import { Header } from './sections/Header';
import { Hero } from './sections/Hero';
import { Placeholder } from './sections/Placeholder';

/**
 * The public front page, shown at `/` without the app shell. It must not read
 * app data: on the live site no data store exists for signed-out visitors.
 */
export function LandingPage() {
  useEffect(() => {
    document.title = 'Vitalyn';
  }, []);

  // LazyMotion loads only the animation features this page uses.
  return (
    <LazyMotion features={domAnimation} strict>
      <div className="text-base leading-relaxed">
        <Header />
        <main id="main" tabIndex={-1} className="outline-none">
          <Hero />
          <Placeholder id="problem" title="Problem" />
          <Placeholder id="how-it-works" title="How it Works" />
          <Placeholder id="demo" title="Demo" />
        </main>
        <Footer />
      </div>
    </LazyMotion>
  );
}
