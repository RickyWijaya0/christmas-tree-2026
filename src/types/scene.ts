export type IntroPhase =
  | 'beginning'     // Scene 1: 0.0s - 1.8s
  | 'growing'       // Scene 2: 1.5s - 6.2s
  | 'decorating'    // Scene 3: 5.8s - 8.4s
  | 'star_reveal'   // Scene 4: 8.1s - 9.8s
  | 'finale';       // Scene 5: 9.6s+

export interface TimelineState {
  elapsed: number;
  phase: IntroPhase;
  introComplete: boolean;
  /** 0 -> 1: Base ember light awakening */
  emberGlow: number;
  /** 0 -> 1: Bottom-to-top progressive tree growth */
  treeGrowth: number;
  /** 0 -> 1: Ornaments & ribbons reveal */
  decorReveal: number;
  /** 0 -> 1: Lights illumination */
  lightsReveal: number;
  /** 0 -> 1: Top star emergence & flare */
  starReveal: number;
  /** 0 -> 1: Finale snow & rotation engagement */
  finaleFactor: number;
}

export interface QualityProfile {
  tier: 'low' | 'medium' | 'high';
  isMobile: boolean;
  dpr: [number, number];
  pineSpraysPerTierScale: number;
  snowCount: number;
  goldenParticleCount: number;
  lightCount: number;
  ornamentCount: number;
  enableShadows: boolean;
}
