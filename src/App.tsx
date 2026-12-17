import React, { useCallback, useEffect, useState } from 'react';
import { ChristmasScene } from './components/three/ChristmasScene';
import { ExperienceOverlay } from './components/ui/ExperienceOverlay';
import { QualityProfile } from './types/scene';
import { detectQualityProfile } from './utils/deviceQuality';
import { christmasAudio } from './utils/christmasAudio';

const noopPhase = () => {};

export const App: React.FC = () => {
  const [quality, setQuality] = useState<QualityProfile>(() =>
    detectQualityProfile(window.innerWidth, window.innerHeight)
  );
  const [introComplete, setIntroComplete] = useState(false);

  useEffect(() => {
    let resizeTimer: number | undefined;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        setQuality(detectQualityProfile(window.innerWidth, window.innerHeight));
      }, 220);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Auto-start background Christmas music (with seamless unlock on first touch/click/key)
  useEffect(() => {
    let cancelled = false;
    christmasAudio.setVolume(0.55);

    const removeUnlockListeners = () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('touchstart', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };

    const tryStartAudio = async (fromGesture: boolean) => {
      if (cancelled || christmasAudio.getIsPlaying()) {
        removeUnlockListeners();
        return;
      }
      const started = await christmasAudio.play(fromGesture);
      if (started) {
        removeUnlockListeners();
      }
    };

    const handleGesture = () => {
      void tryStartAudio(true);
    };

    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('touchstart', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });

    // Try playing immediately if the browser allows autoplay without a gesture
    void tryStartAudio(false);

    return () => {
      cancelled = true;
      removeUnlockListeners();
      christmasAudio.dispose();
    };
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroComplete(true);
  }, []);

  return (
    <main className="app-root">
      <ChristmasScene
        quality={quality}
        isPaused={false}
        skipSignal={0}
        replaySignal={0}
        onIntroComplete={handleIntroComplete}
        onPhaseChange={noopPhase}
      />

      <ExperienceOverlay introComplete={introComplete} />
    </main>
  );
};

export default App;
