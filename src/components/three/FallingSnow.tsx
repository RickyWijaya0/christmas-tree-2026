import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { TimelineState } from '../../types/scene';

interface FallingSnowProps {
  timelineRef: React.MutableRefObject<TimelineState>;
  snowTexture: THREE.Texture;
  count: number;
  isPaused: boolean;
}

export const FallingSnow: React.FC<FallingSnowProps> = ({
  timelineRef,
  snowTexture,
  count,
  isPaused,
}) => {
  const { gl } = useThree();
  const pointsRef = useRef<THREE.Points>(null);
  const animTimeRef = useRef(0);

  const { positions, speeds, swayPhases, swayAmps, sizes, alphas } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    const ph = new Float32Array(count);
    const amp = new Float32Array(count);
    const sz = new Float32Array(count);
    const al = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Distribute across near, mid, and far layers around the tree
      const layer = Math.random();
      const spreadRadius = layer < 0.22 ? 6.5 : layer < 0.65 ? 11 : 17;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * spreadRadius;

      pos[i * 3] = Math.cos(angle) * r;
      pos[i * 3 + 1] = Math.random() * 14 - 0.5;
      pos[i * 3 + 2] = Math.sin(angle) * r;

      if (layer < 0.2) {
        // Foreground snowflakes: larger, slightly faster
        sz[i] = 16 + Math.random() * 14;
        spd[i] = 1.05 + Math.random() * 0.7;
        al[i] = 0.55 + Math.random() * 0.35;
      } else if (layer < 0.65) {
        // Midground
        sz[i] = 9 + Math.random() * 9;
        spd[i] = 0.65 + Math.random() * 0.55;
        al[i] = 0.42 + Math.random() * 0.35;
      } else {
        // Far background
        sz[i] = 5 + Math.random() * 5;
        spd[i] = 0.4 + Math.random() * 0.35;
        al[i] = 0.24 + Math.random() * 0.25;
      }

      ph[i] = Math.random() * Math.PI * 2;
      amp[i] = 0.18 + Math.random() * 0.42;
    }

    return {
      positions: pos,
      speeds: spd,
      swayPhases: ph,
      swayAmps: amp,
      sizes: sz,
      alphas: al,
    };
  }, [count]);

  const shaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: snowTexture },
        uOpacity: { value: 0 },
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
          gl_PointSize = clamp(aSize * uPixelRatio * (10.5 / max(1.0, -mvPosition.z)), 2.0, 42.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uOpacity;
        varying float vAlpha;

        void main() {
          vec4 texColor = texture2D(uMap, gl_PointCoord);
          float alpha = texColor.a * vAlpha * uOpacity;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(texColor.rgb, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }, [snowTexture, gl]);

  useFrame((_, delta) => {
    const tl = timelineRef.current;
    const opacity = tl.finaleFactor;
    shaderMaterial.uniforms.uOpacity.value = opacity;

    if (!pointsRef.current || opacity <= 0.005) return;
    if (isPaused) return;

    const dt = Math.min(delta, 0.05);
    animTimeRef.current += dt;
    const t = animTimeRef.current;

    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      arr[idx + 1] -= speeds[i] * dt;
      arr[idx] += Math.sin(t * 0.85 + swayPhases[i]) * swayAmps[i] * dt;
      arr[idx + 2] += Math.cos(t * 0.65 + swayPhases[i] * 1.3) * swayAmps[i] * 0.65 * dt;

      if (arr[idx + 1] < -0.2) {
        arr[idx + 1] = 13.5;
      }
    }
    posAttr.needsUpdate = true;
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
