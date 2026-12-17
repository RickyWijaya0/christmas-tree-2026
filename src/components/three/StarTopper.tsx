import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { TimelineState } from '../../types/scene';

interface StarTopperProps {
  timelineRef: React.MutableRefObject<TimelineState>;
  glowTexture: THREE.Texture;
  isPaused: boolean;
}

function createStarGeometry(): THREE.BufferGeometry {
  // Sculpted 3D 8-ray luxury Bethlehem/Christmas star with raised faceted center
  const shape = new THREE.Shape();
  const points = 10; // 5 outer + 5 inner
  const outerR = 0.42;
  const innerR = 0.16;

  for (let i = 0; i < points; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / points) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 0.08,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.045,
    bevelThickness: 0.06,
  };

  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geo.center();
  return geo;
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export const StarTopper: React.FC<StarTopperProps> = ({
  timelineRef,
  glowTexture,
  isPaused,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const starMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const haloSpriteRef = useRef<THREE.Sprite>(null);
  const ray1Ref = useRef<THREE.Mesh>(null);
  const ray2Ref = useRef<THREE.Mesh>(null);
  const burstRingRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const starGeo = useMemo(() => createStarGeometry(), []);
  const animTimeRef = useRef(0);

  useFrame((_, delta) => {
    const tl = timelineRef.current;
    if (!isPaused) {
      animTimeRef.current += delta;
    }
    const t = animTimeRef.current;
    const reveal = tl.starReveal;

    if (!groupRef.current) return;

    if (reveal <= 0.001) {
      groupRef.current.visible = false;
      return;
    }
    groupRef.current.visible = true;

    const popScale = easeOutBack(Math.min(1, reveal * 1.15));
    const pulse = 1 + Math.sin(t * 2.6) * 0.055;
    groupRef.current.scale.setScalar(popScale * pulse);
    groupRef.current.rotation.y = Math.sin(t * 0.85) * 0.25;

    // Brighten star material & light
    const flare = Math.sin(Math.min(1, reveal) * Math.PI) * 1.25;
    const steadyGlow = 1.65 + Math.sin(t * 3.1) * 0.25 + flare;

    if (starMatRef.current) {
      starMatRef.current.emissiveIntensity = steadyGlow * Math.min(1, reveal * 1.3);
      starMatRef.current.opacity = Math.min(1, reveal * 1.5);
    }

    if (haloSpriteRef.current) {
      const haloScale = (2.15 + Math.sin(t * 2.4) * 0.24 + flare * 0.9) * Math.min(1, reveal * 1.2);
      haloSpriteRef.current.scale.set(haloScale, haloScale, 1);
      (haloSpriteRef.current.material as THREE.SpriteMaterial).opacity =
        Math.min(0.88, (0.62 + flare * 0.25) * reveal);
    }

    if (ray1Ref.current && ray2Ref.current) {
      const rayOpacity = Math.min(0.45, (0.28 + flare * 0.18) * reveal);
      (ray1Ref.current.material as THREE.MeshBasicMaterial).opacity = rayOpacity;
      (ray2Ref.current.material as THREE.MeshBasicMaterial).opacity = rayOpacity * 0.85;
      ray1Ref.current.rotation.z = t * 0.18;
      ray2Ref.current.rotation.z = -t * 0.14 + Math.PI / 4;
    }

    // Expanding magical golden shockwave burst during Scene 4 reveal
    if (burstRingRef.current) {
      if (reveal > 0.05 && reveal < 0.98) {
        burstRingRef.current.visible = true;
        const burstP = (reveal - 0.05) / 0.93;
        const ringScale = 0.2 + burstP * 3.2;
        burstRingRef.current.scale.setScalar(ringScale);
        (burstRingRef.current.material as THREE.MeshBasicMaterial).opacity =
          (1 - burstP) * 0.65;
      } else {
        burstRingRef.current.visible = false;
      }
    }

    if (lightRef.current) {
      lightRef.current.intensity = (2.6 + Math.sin(t * 3.2) * 0.35 + flare * 1.8) * reveal;
    }
  });

  return (
    <group ref={groupRef} position={[0, 6.48, 0]}>
      {/* Sculpted Golden 3D Star */}
      <mesh geometry={starGeo}>
        <meshStandardMaterial
          ref={starMatRef}
          color="#ffe694"
          emissive="#ffbe3b"
          emissiveIntensity={1.6}
          metalness={0.88}
          roughness={0.14}
          transparent
        />
      </mesh>

      {/* Secondary small inner diamond jewel */}
      <mesh scale={0.28} rotation={[0, 0, Math.PI / 4]}>
        <octahedronGeometry args={[0.45, 0]} />
        <meshBasicMaterial color="#fff8e1" />
      </mesh>

      {/* Soft luminous golden halo */}
      <sprite ref={haloSpriteRef} scale={[2.2, 2.2, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#ffd770"
          transparent
          opacity={0.75}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {/* Subtle crossed golden light rays */}
      <mesh ref={ray1Ref}>
        <planeGeometry args={[2.4, 0.22]} />
        <meshBasicMaterial
          map={glowTexture}
          color="#ffe8a3"
          transparent
          opacity={0.3}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={ray2Ref}>
        <planeGeometry args={[2.1, 0.18]} />
        <meshBasicMaterial
          map={glowTexture}
          color="#ffd269"
          transparent
          opacity={0.26}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Scene 4 golden burst ring */}
      <mesh ref={burstRingRef} visible={false}>
        <ringGeometry args={[0.88, 1.0, 48]} />
        <meshBasicMaterial
          color="#ffe599"
          transparent
          opacity={0.5}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Warm apex illumination */}
      <pointLight
        ref={lightRef}
        color="#ffd479"
        intensity={2.8}
        distance={10}
        decay={2}
      />
    </group>
  );
};
