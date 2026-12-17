import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { TimelineState } from '../../types/scene';

interface MagicalParticlesProps {
  timelineRef: React.MutableRefObject<TimelineState>;
  glowTexture: THREE.Texture;
  count: number;
  isPaused: boolean;
}

export const MagicalParticles: React.FC<MagicalParticlesProps> = ({
  timelineRef,
  glowTexture,
  count,
  isPaused,
}) => {
  const { gl } = useThree();
  const pointsRef = useRef<THREE.Points>(null);
  const animTimeRef = useRef(0);

  const { positions, baseRadii, baseAngles, baseY, speeds, sizes, phases, roles } =
    useMemo(() => {
      const pos = new Float32Array(count * 3);
      const rad = new Float32Array(count);
      const ang = new Float32Array(count);
      const yArr = new Float32Array(count);
      const spd = new Float32Array(count);
      const sz = new Float32Array(count);
      const ph = new Float32Array(count);
      const rls = new Uint8Array(count); // 0 = ambient golden dust, 1 = growth-ring / star sparkles

      for (let i = 0; i < count; i++) {
        const isSparkle = i % 3 === 0 ? 1 : 0;
        rls[i] = isSparkle;

        const y = Math.random() * 7.4;
        const treeProfileR = Math.max(0.28, 2.55 * (1 - y / 7.4));
        const r = isSparkle
          ? treeProfileR * (0.75 + Math.random() * 0.45)
          : 0.7 + Math.random() * 4.8;
        const a = Math.random() * Math.PI * 2;

        rad[i] = r;
        ang[i] = a;
        yArr[i] = y;
        spd[i] = 0.2 + Math.random() * 0.48;
        sz[i] = isSparkle ? 14 + Math.random() * 14 : 8 + Math.random() * 12;
        ph[i] = Math.random() * Math.PI * 2;

        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = Math.sin(a) * r;
      }

      return {
        positions: pos,
        baseRadii: rad,
        baseAngles: ang,
        baseY: yArr,
        speeds: spd,
        sizes: sz,
        phases: ph,
        roles: rls,
      };
    }, [count]);

  const alphas = useMemo(() => new Float32Array(count).fill(0), [count]);

  const shaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: glowTexture },
        uColor: { value: new THREE.Color('#ffd978') },
        uPixelRatio: { value: Math.min(2, gl.getPixelRatio()) },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aAlpha;
        varying float vAlpha;
        uniform float uPixelRatio;

        void main() {
          vAlpha = aAlpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * uPixelRatio * (11.0 / max(1.0, -mvPosition.z)), 2.0, 46.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uColor;
        varying float vAlpha;

        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          float alpha = tex.a * vAlpha;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(uColor * (0.85 + tex.rgb * 0.45), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }, [glowTexture, gl]);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    if (!isPaused) {
      animTimeRef.current += Math.min(delta, 0.05);
    }
    const t = animTimeRef.current;
    const tl = timelineRef.current;

    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const alphaAttr = pointsRef.current.geometry.attributes.aAlpha as THREE.BufferAttribute;
    const posArr = posAttr.array as Float32Array;
    const alphaArr = alphaAttr.array as Float32Array;

    const activeGrowthY = 0.62 + tl.treeGrowth * 5.6;
    const isGrowing = tl.treeGrowth > 0.01 && tl.treeGrowth < 0.99;
    const isStarBurst = tl.starReveal > 0.05 && tl.starReveal < 0.98;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const ph = phases[i];
      const twinkle = 0.45 + 0.55 * Math.sin(t * (2.1 + speeds[i] * 2.5) + ph);

      if (roles[i] === 1 && isGrowing) {
        // Swirling golden sparkles clinging around the rising growth tier
        const localY = activeGrowthY + Math.sin(t * 2.5 + ph) * 0.55;
        const tHeight = Math.max(0, Math.min(1, (localY - 0.62) / 5.56));
        const ringR = (2.45 * Math.pow(1 - tHeight * 0.94, 0.86) + 0.35) * (0.88 + 0.25 * Math.sin(ph));
        const ang = baseAngles[i] + t * (0.9 + speeds[i]);

        posArr[idx] = Math.cos(ang) * ringR;
        posArr[idx + 1] = localY;
        posArr[idx + 2] = Math.sin(ang) * ringR;
        alphaArr[i] = Math.min(1, twinkle * 0.95);
      } else if (roles[i] === 1 && isStarBurst) {
        // Bursting golden sparks radiating near the star apex
        const burstP = tl.starReveal;
        const burstR = 0.15 + burstP * (1.2 + (i % 5) * 0.28);
        const ang = baseAngles[i] + t * 0.6;
        const elev = Math.sin(ph * 2) * 0.9;
        posArr[idx] = Math.cos(ang) * burstR;
        posArr[idx + 1] = 6.48 + elev * burstP;
        posArr[idx + 2] = Math.sin(ang) * burstR;
        alphaArr[i] = (1 - burstP * 0.6) * twinkle;
      } else {
        // Serene floating golden dust motes around the tree
        const ang = baseAngles[i] + t * speeds[i] * 0.24;
        const yFloat = (baseY[i] + t * speeds[i] * 0.32) % 7.5;
        const rPulse = baseRadii[i] + Math.sin(t * 0.7 + ph) * 0.18;

        posArr[idx] = Math.cos(ang) * rPulse;
        posArr[idx + 1] = yFloat;
        posArr[idx + 2] = Math.sin(ang) * rPulse;

        const baseVis = tl.introComplete
          ? 0.72
          : Math.max(0.28, tl.emberGlow * 0.75);
        alphaArr[i] = baseVis * twinkle * 0.82;
      }
    }

    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} material={shaderMaterial} frustumCulled={false}>
      <bufferGeometry key={count}>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aSize"
          count={count}
          array={sizes}
          itemSize={1}
        />
        <bufferAttribute
          attach="attributes-aAlpha"
          count={count}
          array={alphas}
          itemSize={1}
        />
      </bufferGeometry>
    </points>
  );
};
