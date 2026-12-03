import { domAnimation, LazyMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { AmbientMotion, useReducedMotion } from './motion';
import { CallToAction, Footer } from './sections/Closing';
import { FamilySection } from './sections/FamilySection';
import { Header } from './sections/Header';
import { Hero } from './sections/Hero';
import { HowItWorks } from './sections/HowItWorks';
import { LimitsSection } from './sections/LimitsSection';
import { OrganizerSection } from './sections/OrganizerSection';
import { VoiceSection } from './sections/VoiceSection';

/**
 * The public front page, shown at `/` without the app shell. It must not read
 * app data: on the live site no data store exists for signed-out visitors.
 */
export function LandingPage() {
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    document.title = 'Vitalyn';
  }, []);

  // LazyMotion loads only the animation features this page uses.
  return (
    <LazyMotion features={domAnimation} strict>
      <AmbientMotion value={!reduced && !paused}>
        <div className="text-base leading-relaxed">
          <Header />
          <main id="main" tabIndex={-1} className="outline-none">
            <Hero paused={paused} onTogglePause={() => setPaused((value) => !value)} />
            <HowItWorks />
            <OrganizerSection />
            <VoiceSection />
            <FamilySection />
            <LimitsSection />
            <CallToAction />
          </main>
          <Footer />
        </div>
      </AmbientMotion>
    </LazyMotion>
  );
}
