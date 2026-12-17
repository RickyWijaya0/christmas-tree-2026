import { QualityProfile } from '../types/scene';

export function detectQualityProfile(width: number, height: number): QualityProfile {
  const isMobile = width < 768 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency
    ? navigator.hardwareConcurrency
    : 4;
  const memory = typeof navigator !== 'undefined' && 'deviceMemory' in navigator
    ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4
    : 4;

  const isSmallScreen = Math.min(width, height) < 430;
  const isLowEnd = (isMobile && (cores <= 4 || memory <= 3)) || isSmallScreen;

  if (isLowEnd) {
    return {
      tier: 'low',
      isMobile: true,
      dpr: [1, 1.5],
      pineSpraysPerTierScale: 0.65,
      snowCount: 550,
      goldenParticleCount: 160,
      lightCount: 130,
      ornamentCount: 80,
      enableShadows: false,
    };
  }

  if (isMobile) {
    return {
      tier: 'medium',
      isMobile: true,
      dpr: [1, 1.75],
      pineSpraysPerTierScale: 0.8,
      snowCount: 850,
      goldenParticleCount: 220,
      lightCount: 160,
      ornamentCount: 95,
      enableShadows: true,
    };
  }

  return {
    tier: 'high',
    isMobile: false,
    dpr: [1, 2],
    pineSpraysPerTierScale: 1,
    snowCount: 1450,
    goldenParticleCount: 340,
    lightCount: 210,
    ornamentCount: 120,
    enableShadows: true,
  };
}
