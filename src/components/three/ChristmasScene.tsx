import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { IntroPhase, QualityProfile, TimelineState } from '../../types/scene';
import {
  createGlowTexture,
  createPineBoughTexture,
  createSnowflakeTexture,
  createTreeSkirtTexture,
  createWarmStudioEnvTexture,
} from '../../utils/proceduralTextures';
import { ChristmasTreeModel } from './ChristmasTreeModel';
import { FallingSnow } from './FallingSnow';
import { MagicalParticles } from './MagicalParticles';
import { CinematicCameraRig } from './CinematicCameraRig';

export const INTRO_TOTAL_DURATION = 10.6; // ~10.6 seconds total choreographed intro

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function computeTimelineFromElapsed(elapsed: number): TimelineState {
  // Scene 1: 0.0s - 1.8s (The Beginning: dark atmosphere + golden base ember)
  // Scene 2: 1.4s - 6.2s (The Tree Growing: progressive bottom-to-top layer growth)
  // Scene 3: 5.8s - 8.5s (Decoration Reveal: ornaments, ribbons, gifts, blinking lights)
  // Scene 4: 8.2s - 9.9s (Christmas Star Reveal: star shines + burst at apex)
  // Scene 5: 9.6s - 10.6s+ (Grand Finale: snow, rotation, greeting)

  const emberGlow = clamp01(elapsed / 1.35);
  const treeGrowth = clamp01((elapsed - 1.4) / 4.8);
  const decorReveal = clamp01((elapsed - 5.8) / 2.6);
  const lightsReveal = clamp01((elapsed - 6.3) / 2.2);
  const starReveal = clamp01((elapsed - 8.2) / 1.7);
  const finaleFactor = clamp01((elapsed - 9.6) / 1.2);

  let phase: IntroPhase = 'beginning';
  if (elapsed >= 9.6) phase = 'finale';
  else if (elapsed >= 8.2) phase = 'star_reveal';
  else if (elapsed >= 5.8) phase = 'decorating';
  else if (elapsed >= 1.4) phase = 'growing';

  return {
    elapsed,
    phase,
    introComplete: elapsed >= INTRO_TOTAL_DURATION,
    emberGlow,
    treeGrowth,
    decorReveal,
    lightsReveal,
    starReveal,
    finaleFactor,
  };
}

interface SceneContentProps {
  quality: QualityProfile;
  isPaused: boolean;
  skipSignal: number;
  replaySignal: number;
  onIntroComplete: () => void;
  onPhaseChange: (phase: IntroPhase) => void;
}

const SceneContent: React.FC<SceneContentProps> = ({
  quality,
  isPaused,
  skipSignal,
  replaySignal,
  onIntroComplete,
  onPhaseChange,
}) => {
  const { scene } = useThree();
  const [isUserInteracting, setIsUserInteracting] = useState(false);

  const timelineRef = useRef<TimelineState>(computeTimelineFromElapsed(0));
  const lastPhaseRef = useRef<IntroPhase>('beginning');
  const completedNotifiedRef = useRef(false);
  const innerTreeLightRef = useRef<THREE.PointLight>(null);

  // Synthesize & cache procedural textures once, dispose cleanly on unmount
  const textures = useMemo(() => {
    const pine = createPineBoughTexture();
    const glow = createGlowTexture();
    const snow = createSnowflakeTexture();
    const skirt = createTreeSkirtTexture();
    const env = createWarmStudioEnvTexture();
    return { pine, glow, snow, skirt, env };
  }, []);

  useEffect(() => {
    scene.environment = textures.env;
    return () => {
      scene.environment = null;
      textures.pine.dispose();
      textures.glow.dispose();
      textures.snow.dispose();
      textures.skirt.dispose();
      textures.env.dispose();
    };
  }, [scene, textures]);

  // Handle Skip Intro button
  useEffect(() => {
    if (skipSignal === 0) return;
    timelineRef.current = computeTimelineFromElapsed(INTRO_TOTAL_DURATION + 0.5);
    if (lastPhaseRef.current !== 'finale') {
      lastPhaseRef.current = 'finale';
      onPhaseChange('finale');
    }
    if (!completedNotifiedRef.current) {
      completedNotifiedRef.current = true;
      onIntroComplete();
    }
  }, [skipSignal, onIntroComplete, onPhaseChange]);

  // Handle Replay Intro
  useEffect(() => {
    if (replaySignal === 0) return;
    timelineRef.current = computeTimelineFromElapsed(0);
    lastPhaseRef.current = 'beginning';
    completedNotifiedRef.current = false;
    onPhaseChange('beginning');
  }, [replaySignal, onPhaseChange]);

  useFrame((_, delta) => {
    const tl = timelineRef.current;
    if (!isPaused && !tl.introComplete) {
      const nextElapsed = tl.elapsed + Math.min(delta, 0.05);
      const nextState = computeTimelineFromElapsed(nextElapsed);
      timelineRef.current = nextState;

      if (nextState.phase !== lastPhaseRef.current) {
        lastPhaseRef.current = nextState.phase;
        onPhaseChange(nextState.phase);
      }

      if (nextState.introComplete && !completedNotifiedRef.current) {
        completedNotifiedRef.current = true;
        onIntroComplete();
      }
    }

    // Warm internal tree glow scales with lights reveal
    if (innerTreeLightRef.current) {
      innerTreeLightRef.current.intensity = 2.6 * timelineRef.current.lightsReveal;
    }
  });

  return (
    <>
      <color attach="background" args={['#03060f']} />
      <fog attach="fog" args={['#03060f', 12, 34]} />

      {/* Atmospheric Night & Golden Key Lighting */}
      <ambientLight intensity={0.28} color="#28385c" />
      <hemisphereLight args={['#3b5380', '#0a0b12', 0.42]} />

      <directionalLight
        position={[5.5, 9, 6.5]}
        intensity={1.65}
        color="#ffe6bd"
        castShadow={quality.enableShadows}
        shadow-mapSize-width={quality.isMobile ? 1024 : 2048}
        shadow-mapSize-height={quality.isMobile ? 1024 : 2048}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={8}
        shadow-camera-bottom={-1}
        shadow-bias={-0.0005}
      />

      {/* Cool moonlight rim from behind for rich silhouette separation */}
      <directionalLight
        position={[-6, 7, -6]}
        intensity={0.75}
        color="#6a95d6"
      />

      {/* Warm internal Christmas glow inside the boughs */}
      <pointLight
        ref={innerTreeLightRef}
        position={[0, 2.8, 0]}
        color="#ffbb55"
        intensity={0}
        distance={9}
        decay={2}
      />

      {/* Subtle distant starry backdrop */}
      <Sparkles
        count={quality.isMobile ? 75 : 140}
        scale={[26, 16, 20]}
        position={[0, 6, -4]}
        size={1.6}
        speed={0.18}
        opacity={0.45}
        color="#dbe9ff"
      />

      {/* Dark luxury floor catching soft shadows & golden tree glow */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow={quality.enableShadows}
      >
        <circleGeometry args={[18, 64]} />
        <meshStandardMaterial
          color="#060a14"
          roughness={0.68}
          metalness={0.22}
        />
      </mesh>

      {/* Subtle floor golden reflection halo directly beneath the tree */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <planeGeometry args={[8.5, 8.5]} />
        <meshBasicMaterial
          map={textures.glow}
          color="#d99f3b"
          transparent
          opacity={0.16}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Main 3D Christmas Tree + Gifts + Star */}
      <ChristmasTreeModel
        timelineRef={timelineRef}
        quality={quality}
        pineTexture={textures.pine}
        glowTexture={textures.glow}
        skirtTexture={textures.skirt}
        isPaused={isPaused}
        isUserInteracting={isUserInteracting}
      />

      {/* Magical Floating Particles & Growth-Ring Sparkles */}
      <MagicalParticles
        timelineRef={timelineRef}
        glowTexture={textures.glow}
        count={quality.goldenParticleCount}
        isPaused={isPaused}
      />

      {/* Multi-depth Falling Snow */}
      <FallingSnow
        timelineRef={timelineRef}
        snowTexture={textures.snow}
        count={quality.snowCount}
        isPaused={isPaused}
      />

      {/* Responsive & Choreographed Camera Rig */}
      <CinematicCameraRig
        timelineRef={timelineRef}
        replaySignal={replaySignal}
        onUserInteractChange={setIsUserInteracting}
      />
    </>
  );
};

interface ChristmasSceneProps {
  quality: QualityProfile;
  isPaused: boolean;
  skipSignal: number;
  replaySignal: number;
  onIntroComplete: () => void;
  onPhaseChange: (phase: IntroPhase) => void;
}

export const ChristmasScene: React.FC<ChristmasSceneProps> = ({
  quality,
  isPaused,
  skipSignal,
  replaySignal,
  onIntroComplete,
  onPhaseChange,
}) => {
  return (
    <div className="canvas-wrapper">
      <Canvas
        shadows={quality.enableShadows}
        dpr={quality.dpr}
        camera={{ position: [0, 1.45, 5.8], fov: 46, near: 0.1, far: 60 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.12,
        }}
      >
        <SceneContent
          quality={quality}
          isPaused={isPaused}
          skipSignal={skipSignal}
          replaySignal={replaySignal}
          onIntroComplete={onIntroComplete}
          onPhaseChange={onPhaseChange}
        />
      </Canvas>
    </div>
  );
};
