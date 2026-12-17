import * as THREE from 'three';

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PineSprayData {
  position: THREE.Vector3;
  innerOrigin: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: THREE.Vector3;
  heightT: number;
  color: THREE.Color;
}

export interface BranchStemData {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: THREE.Vector3;
  heightT: number;
}

export interface OrnamentData {
  position: THREE.Vector3;
  radius: number;
  heightT: number;
  color: THREE.Color;
  metalness: number;
  roughness: number;
  phase: number;
}

export interface FairyLightData {
  position: THREE.Vector3;
  heightT: number;
  color: THREE.Color;
  speed: number;
  phase: number;
  baseIntensity: number;
}

export interface GiftBoxData {
  position: THREE.Vector3;
  rotationY: number;
  size: [number, number, number];
  boxColor: string;
  ribbonColor: string;
  revealDelay: number;
}

export interface GeneratedTreeData {
  pineSprays: PineSprayData[];
  branchStems: BranchStemData[];
  ornaments: OrnamentData[];
  fairyLights: FairyLightData[];
  goldRibbonPoints: THREE.Vector3[];
  crimsonRibbonPoints: THREE.Vector3[];
  gifts: GiftBoxData[];
  treeBaseY: number;
  treeTopY: number;
}

export function generateChristmasTreeData(
  pineScale = 1,
  targetOrnamentCount = 120,
  targetLightCount = 210
): GeneratedTreeData {
  const rand = createRng(20261224);

  const treeBaseY = 0.62;
  const treeTopY = 6.18;
  const totalHeight = treeTopY - treeBaseY;
  const tierCount = 20;

  const pineSprays: PineSprayData[] = [];
  const branchStems: BranchStemData[] = [];
  const ornamentCandidates: { pos: THREE.Vector3; t: number; dist: number }[] = [];
  const lightCandidates: { pos: THREE.Vector3; t: number }[] = [];

  const up = new THREE.Vector3(0, 1, 0);
  const pinePalette = [
    new THREE.Color('#13462e'),
    new THREE.Color('#19583a'),
    new THREE.Color('#0f3a26'),
    new THREE.Color('#1e6341'),
    new THREE.Color('#246f4a'),
  ];

  // Build organic tiers from bottom to top
  for (let tier = 0; tier < tierCount; tier++) {
    const t = tier / (tierCount - 1);
    const tierY = treeBaseY + t * totalHeight;

    // Realistic Norway spruce silhouette with slight fullness at bottom-mid
    const baseRadius = 2.38 * Math.pow(1 - t * 0.94, 0.86) + 0.14;
    const branchesInTier = Math.max(
      5,
      Math.round((13 - t * 8) * (0.85 + pineScale * 0.15))
    );
    const tierAngleOffset = tier * 2.39996; // Golden angle stagger avoids vertical seams

    for (let b = 0; b < branchesInTier; b++) {
      const angle =
        tierAngleOffset +
        (b / branchesInTier) * Math.PI * 2 +
        (rand() - 0.5) * 0.28;

      const branchLen = baseRadius * (0.84 + rand() * 0.32);
      const dirX = Math.cos(angle);
      const dirZ = Math.sin(angle);
      const branchDir = new THREE.Vector3(dirX, 0, dirZ);

      // Gravity droop in middle + gentle upward curl at bough tip
      const droopAmount = (0.28 + rand() * 0.18) * (1 - t * 0.68);
      const startY = tierY + (rand() - 0.5) * 0.12;

      // Woody inner branch stem
      const stemMid = new THREE.Vector3(
        dirX * branchLen * 0.44,
        startY - droopAmount * 0.38,
        dirZ * branchLen * 0.44
      );
      const stemEnd = new THREE.Vector3(
        dirX * branchLen * 0.88,
        startY - droopAmount * 0.72,
        dirZ * branchLen * 0.88
      );
      const stemVec = stemEnd.clone().sub(new THREE.Vector3(0, startY, 0));
      const stemQuat = new THREE.Quaternion().setFromUnitVectors(
        up,
        stemVec.clone().normalize()
      );
      const stemRadius = 0.042 * (1 - t * 0.65);

      branchStems.push({
        position: stemMid,
        quaternion: stemQuat,
        scale: new THREE.Vector3(stemRadius, stemVec.length() * 0.92, stemRadius),
        heightT: t,
      });

      // Populate dense crossed pine needle sprays along each bough
      const spraysAlongBranch = Math.max(
        3,
        Math.round((6 - t * 2.5) * (0.72 + pineScale * 0.28))
      );

      for (let s = 0; s < spraysAlongBranch; s++) {
        const u = 0.2 + (s / (spraysAlongBranch - 1 || 1)) * 0.82;
        const sag = Math.sin(u * Math.PI * 0.85) * droopAmount;
        const tipLift = Math.pow(u, 2.4) * 0.11;

        const basePos = new THREE.Vector3(
          dirX * branchLen * u,
          startY - sag + tipLift,
          dirZ * branchLen * u
        );

        // Create 2 or 3 intersecting spray cards per cluster for 3D volumetric needles
        const cardsInCluster = pineScale >= 0.8 ? 3 : 2;
        for (let c = 0; c < cardsInCluster; c++) {
          const lateralSign = c === 0 ? 0 : c === 1 ? -1 : 1;
          const lateralAngle = angle + lateralSign * (0.48 + rand() * 0.22);
          const sprayDir = new THREE.Vector3(
            Math.cos(lateralAngle),
            0.22 - u * 0.26 + (rand() - 0.5) * 0.18,
            Math.sin(lateralAngle)
          ).normalize();

          const q = new THREE.Quaternion().setFromUnitVectors(up, sprayDir);
          // Roll the card around its spine so it catches light from all directions
          const rollQuat = new THREE.Quaternion().setFromAxisAngle(
            up,
            (c - 1) * 0.95 + (rand() - 0.5) * 0.65
          );
          q.multiply(rollQuat);

          const sprayW = (0.46 + (1 - t) * 0.34) * (0.85 + rand() * 0.3);
          const sprayH = sprayW * (1.06 + rand() * 0.22);

          const offsetPos = basePos
            .clone()
            .addScaledVector(
              new THREE.Vector3(-dirZ, 0, dirX),
              lateralSign * 0.08 * (1 - t * 0.5)
            );

          const baseColor = pinePalette[Math.floor(rand() * pinePalette.length)].clone();
          // Slightly brighten outer tips for lush sunlit realism
          baseColor.offsetHSL(0, 0, (u - 0.4) * 0.045);

          pineSprays.push({
            position: offsetPos,
            innerOrigin: new THREE.Vector3(0, startY, 0),
            quaternion: q,
            scale: new THREE.Vector3(sprayW, sprayH, 1),
            heightT: Math.min(1, Math.max(0, t + (rand() - 0.5) * 0.03)),
            color: baseColor,
          });
        }

        // Collect outer-tip ornament & fairy light candidates
        if (u > 0.62 && t > 0.04 && t < 0.93) {
          ornamentCandidates.push({
            pos: basePos.clone().add(new THREE.Vector3(0, -0.09, 0)),
            t,
            dist: branchLen * u,
          });
        }
        if (u > 0.38 && t > 0.03 && t < 0.97) {
          lightCandidates.push({
            pos: basePos.clone().add(
              new THREE.Vector3(
                (rand() - 0.5) * 0.14,
                0.04 + (rand() - 0.5) * 0.08,
                (rand() - 0.5) * 0.14
              )
            ),
            t,
          });
        }
      }

      // Add a little extra tip tuft in direction of the branch
      const tipPos = branchDir
        .clone()
        .multiplyScalar(branchLen * 1.02)
        .add(new THREE.Vector3(0, startY - droopAmount * 0.42 + 0.06, 0));
      lightCandidates.push({ pos: tipPos, t });
    }
  }

  // Crown apex dense foliage tuft below the star
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const crownDir = new THREE.Vector3(
      Math.cos(a) * 0.35,
      1,
      Math.sin(a) * 0.35
    ).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(up, crownDir);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(up, a));
    pineSprays.push({
      position: new THREE.Vector3(Math.cos(a) * 0.05, treeTopY - 0.18, Math.sin(a) * 0.05),
      innerOrigin: new THREE.Vector3(0, treeTopY - 0.35, 0),
      quaternion: q,
      scale: new THREE.Vector3(0.36, 0.48, 1),
      heightT: 0.98,
      color: pinePalette[1].clone(),
    });
  }

  // Select evenly distributed luxury ornaments
  const shuffledOrnaments = [...ornamentCandidates].sort(() => rand() - 0.5);
  const ornamentStyles = [
    { color: '#f2c75c', metalness: 0.92, roughness: 0.14 }, // Brushed 24k gold
    { color: '#b8172b', metalness: 0.72, roughness: 0.16 }, // Deep ruby red
    { color: '#d4a13e', metalness: 0.94, roughness: 0.18 }, // Antique gold
    { color: '#f4e8d1', metalness: 0.45, roughness: 0.22 }, // Champagne pearl
    { color: '#146b47', metalness: 0.78, roughness: 0.16 }, // Emerald jewel
  ];

  const ornaments: OrnamentData[] = [];
  const minOrnamentDistSq = 0.22 * 0.22;

  for (const cand of shuffledOrnaments) {
    if (ornaments.length >= targetOrnamentCount) break;
    let tooClose = false;
    for (const existing of ornaments) {
      if (existing.position.distanceToSquared(cand.pos) < minOrnamentDistSq) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const style = ornamentStyles[Math.floor(rand() * ornamentStyles.length)];
    const sizeScale = 1 - cand.t * 0.35;
    ornaments.push({
      position: cand.pos,
      radius: (0.085 + rand() * 0.036) * sizeScale,
      heightT: cand.t,
      color: new THREE.Color(style.color),
      metalness: style.metalness,
      roughness: style.roughness,
      phase: rand() * Math.PI * 2,
    });
  }

  // Select twinkling fairy lights across the tree
  const shuffledLights = [...lightCandidates].sort(() => rand() - 0.5);
  const lightPalette = [
    '#fff0c7', // Warm white (weighted more heavily for luxury warmth)
    '#fff0c7',
    '#ffd166', // Golden amber
    '#ffd166',
    '#ff4757', // Ruby red
    '#4ea8ff', // Sapphire ice blue
    '#34e08b', // Emerald green
  ];

  const fairyLights: FairyLightData[] = [];
  for (let i = 0; i < Math.min(targetLightCount, shuffledLights.length); i++) {
    const cand = shuffledLights[i];
    const hex = lightPalette[Math.floor(rand() * lightPalette.length)];
    fairyLights.push({
      position: cand.pos,
      heightT: cand.t,
      color: new THREE.Color(hex),
      speed: 1.5 + rand() * 3.1,
      phase: rand() * Math.PI * 2,
      baseIntensity: 0.78 + rand() * 0.35,
    });
  }

  // Spiraling organic satin ribbons
  const buildRibbonPoints = (turns: number, angleOffset: number, radialBias: number) => {
    const pts: THREE.Vector3[] = [];
    const steps = 110;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = treeBaseY + 0.16 + t * (totalHeight - 0.58);
      const baseR = 2.38 * Math.pow(1 - t * 0.94, 0.86) + 0.14;
      // Gentle scalloped wave so the ribbon drapes naturally across boughs
      const drapeWave = Math.sin(t * turns * Math.PI * 6) * 0.08 * (1 - t * 0.6);
      const r = baseR * radialBias + drapeWave;
      const theta = angleOffset + t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(theta) * r, y - Math.abs(drapeWave) * 0.4, Math.sin(theta) * r));
    }
    return pts;
  };

  const goldRibbonPoints = buildRibbonPoints(4.4, 0.2, 0.96);
  const crimsonRibbonPoints = buildRibbonPoints(4.1, Math.PI + 0.35, 0.92);

  // Wrapped luxury gifts around the tree base
  const gifts: GiftBoxData[] = [
    {
      position: new THREE.Vector3(1.22, 0.21, 0.78),
      rotationY: 0.42,
      size: [0.54, 0.4, 0.48],
      boxColor: '#8d1424',
      ribbonColor: '#f3cb6b',
      revealDelay: 0.15,
    },
    {
      position: new THREE.Vector3(-1.18, 0.24, 0.84),
      rotationY: -0.35,
      size: [0.58, 0.46, 0.52],
      boxColor: '#114732',
      ribbonColor: '#f3cb6b',
      revealDelay: 0.28,
    },
    {
      position: new THREE.Vector3(0.32, 0.17, 1.48),
      rotationY: 0.18,
      size: [0.46, 0.32, 0.42],
      boxColor: '#d9ad48',
      ribbonColor: '#8d1424',
      revealDelay: 0.42,
    },
    {
      position: new THREE.Vector3(-0.56, 0.15, 1.38),
      rotationY: 0.78,
      size: [0.38, 0.28, 0.38],
      boxColor: '#f0e2c8',
      ribbonColor: '#b51d30',
      revealDelay: 0.52,
    },
    {
      position: new THREE.Vector3(1.38, 0.18, -0.68),
      rotationY: -0.62,
      size: [0.48, 0.34, 0.44],
      boxColor: '#162844',
      ribbonColor: '#f3cb6b',
      revealDelay: 0.62,
    },
    {
      position: new THREE.Vector3(-1.34, 0.19, -0.76),
      rotationY: 0.54,
      size: [0.5, 0.36, 0.45],
      boxColor: '#9f192b',
      ribbonColor: '#f5ead6',
      revealDelay: 0.72,
    },
    {
      position: new THREE.Vector3(-0.18, 0.22, -1.45),
      rotationY: 0.12,
      size: [0.52, 0.42, 0.48],
      boxColor: '#c99b35',
      ribbonColor: '#114732',
      revealDelay: 0.82,
    },
  ];

  return {
    pineSprays,
    branchStems,
    ornaments,
    fairyLights,
    goldRibbonPoints,
    crimsonRibbonPoints,
    gifts,
    treeBaseY,
    treeTopY,
  };
}
