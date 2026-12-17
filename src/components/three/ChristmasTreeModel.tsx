import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { QualityProfile, TimelineState } from '../../types/scene';
import { generateChristmasTreeData } from '../../utils/treeGenerator';
import { StarTopper } from './StarTopper';

interface ChristmasTreeModelProps {
  timelineRef: React.MutableRefObject<TimelineState>;
  quality: QualityProfile;
  pineTexture: THREE.Texture;
  glowTexture: THREE.Texture;
  skirtTexture: THREE.Texture;
  isPaused: boolean;
  isUserInteracting: boolean;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export const ChristmasTreeModel: React.FC<ChristmasTreeModelProps> = ({
  timelineRef,
  quality,
  pineTexture,
  glowTexture,
  skirtTexture,
  isPaused,
  isUserInteracting,
}) => {
  const { camera } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const trunkRef = useRef<THREE.Mesh>(null);
  const standRef = useRef<THREE.Group>(null);
  const emberSpriteRef = useRef<THREE.Sprite>(null);
  const emberLightRef = useRef<THREE.PointLight>(null);

  const spraysMeshRef = useRef<THREE.InstancedMesh>(null);
  const stemsMeshRef = useRef<THREE.InstancedMesh>(null);
  const ornamentsMeshRef = useRef<THREE.InstancedMesh>(null);
  const ornamentCapsMeshRef = useRef<THREE.InstancedMesh>(null);
  const bulbsMeshRef = useRef<THREE.InstancedMesh>(null);
  const halosMeshRef = useRef<THREE.InstancedMesh>(null);

  const goldRibbonRef = useRef<THREE.Mesh>(null);
  const crimsonRibbonRef = useRef<THREE.Mesh>(null);
  const giftRefs = useRef<(THREE.Group | null)[]>([]);

  const treeData = useMemo(
    () =>
      generateChristmasTreeData(
        quality.pineSpraysPerTierScale,
        quality.ornamentCount,
        quality.lightCount
      ),
    [quality.pineSpraysPerTierScale, quality.ornamentCount, quality.lightCount]
  );

  // Geometries
  const sprayGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1, 1);
    // Pivot at bottom center of each pine spray so unfurling grows naturally outward from stem
    geo.translate(0, 0.48, 0);
    return geo;
  }, []);

  const stemGeo = useMemo(() => new THREE.CylinderGeometry(0.45, 1, 1, 6), []);
  const ornamentGeo = useMemo(() => new THREE.SphereGeometry(1, 20, 16), []);
  const capGeo = useMemo(() => new THREE.CylinderGeometry(0.28, 0.34, 0.3, 8), []);
  const bulbGeo = useMemo(() => new THREE.SphereGeometry(0.036, 10, 8), []);
  const haloGeo = useMemo(() => new THREE.PlaneGeometry(0.28, 0.28), []);

  const goldRibbonGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(treeData.goldRibbonPoints);
    return new THREE.TubeGeometry(curve, 140, 0.026, 6, false);
  }, [treeData.goldRibbonPoints]);

  const crimsonRibbonGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(treeData.crimsonRibbonPoints);
    return new THREE.TubeGeometry(curve, 140, 0.022, 6, false);
  }, [treeData.crimsonRibbonPoints]);

  const goldRibbonTotalIndices = useMemo(
    () => (goldRibbonGeo.index ? goldRibbonGeo.index.count : 0),
    [goldRibbonGeo]
  );
  const crimsonRibbonTotalIndices = useMemo(
    () => (crimsonRibbonGeo.index ? crimsonRibbonGeo.index.count : 0),
    [crimsonRibbonGeo]
  );

  // Dispose procedural geometries on unmount or re-generation
  React.useEffect(() => {
    return () => {
      sprayGeo.dispose();
      stemGeo.dispose();
      ornamentGeo.dispose();
      capGeo.dispose();
      bulbGeo.dispose();
      haloGeo.dispose();
    };
  }, [sprayGeo, stemGeo, ornamentGeo, capGeo, bulbGeo, haloGeo]);

  React.useEffect(() => {
    return () => {
      goldRibbonGeo.dispose();
      crimsonRibbonGeo.dispose();
    };
  }, [goldRibbonGeo, crimsonRibbonGeo]);

  // Reusable math objects (zero GC churn inside useFrame)
  const dummyObj = useMemo(() => new THREE.Object3D(), []);
  const tempVec = useMemo(() => new THREE.Vector3(), []);
  const tempScale = useMemo(() => new THREE.Vector3(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);
  const zeroMat = useMemo(() => new THREE.Matrix4().makeScale(0, 0, 0), []);
  const animTimeRef = useRef(0);
  const treeRotationRef = useRef(0);

  // Initialize instanced meshes cleanly with zero scale & instance colors
  useLayoutEffect(() => {
    if (spraysMeshRef.current) {
      for (let i = 0; i < treeData.pineSprays.length; i++) {
        spraysMeshRef.current.setMatrixAt(i, zeroMat);
        spraysMeshRef.current.setColorAt(i, treeData.pineSprays[i].color);
      }
      spraysMeshRef.current.instanceMatrix.needsUpdate = true;
      if (spraysMeshRef.current.instanceColor) {
        spraysMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (stemsMeshRef.current) {
      for (let i = 0; i < treeData.branchStems.length; i++) {
        stemsMeshRef.current.setMatrixAt(i, zeroMat);
      }
      stemsMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (ornamentsMeshRef.current && ornamentCapsMeshRef.current) {
      for (let i = 0; i < treeData.ornaments.length; i++) {
        ornamentsMeshRef.current.setMatrixAt(i, zeroMat);
        ornamentsMeshRef.current.setColorAt(i, treeData.ornaments[i].color);
        ornamentCapsMeshRef.current.setMatrixAt(i, zeroMat);
      }
      ornamentsMeshRef.current.instanceMatrix.needsUpdate = true;
      ornamentCapsMeshRef.current.instanceMatrix.needsUpdate = true;
      if (ornamentsMeshRef.current.instanceColor) {
        ornamentsMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (bulbsMeshRef.current && halosMeshRef.current) {
      for (let i = 0; i < treeData.fairyLights.length; i++) {
        bulbsMeshRef.current.setMatrixAt(i, zeroMat);
        bulbsMeshRef.current.setColorAt(i, treeData.fairyLights[i].color);
        halosMeshRef.current.setMatrixAt(i, zeroMat);
        halosMeshRef.current.setColorAt(i, treeData.fairyLights[i].color);
      }
      bulbsMeshRef.current.instanceMatrix.needsUpdate = true;
      halosMeshRef.current.instanceMatrix.needsUpdate = true;
      if (bulbsMeshRef.current.instanceColor) bulbsMeshRef.current.instanceColor.needsUpdate = true;
      if (halosMeshRef.current.instanceColor) halosMeshRef.current.instanceColor.needsUpdate = true;
    }

    // Start ribbons hidden
    goldRibbonGeo.setDrawRange(0, 0);
    crimsonRibbonGeo.setDrawRange(0, 0);
  }, [treeData, zeroMat, goldRibbonGeo, crimsonRibbonGeo]);

  useFrame((_, delta) => {
    const tl = timelineRef.current;
    if (!isPaused) {
      animTimeRef.current += delta;
    }
    const time = animTimeRef.current;

    // 1. Continuous smooth 3D tree rotation (engages gently into Finale, pauses if user dragging or paused)
    if (rootGroupRef.current) {
      if (!isPaused && tl.finaleFactor > 0.01 && !isUserInteracting) {
        treeRotationRef.current += delta * 0.22 * tl.finaleFactor;
      }
      rootGroupRef.current.rotation.y = treeRotationRef.current;
    }

    // 2. Scene 1 Base Ember Light
    if (emberSpriteRef.current && emberLightRef.current) {
      const emberFadeOut = 1 - clamp01((tl.treeGrowth - 0.5) * 2) * 0.45;
      const emberIntensity = tl.emberGlow * emberFadeOut;
      const pulse = 1 + Math.sin(time * 3.5) * 0.12;
      emberSpriteRef.current.scale.setScalar(1.35 * emberIntensity * pulse);
      (emberSpriteRef.current.material as THREE.SpriteMaterial).opacity =
        Math.min(0.85, emberIntensity * 0.72);
      emberLightRef.current.intensity = 2.4 * tl.emberGlow;
    }

    // 3. Base Stand & Trunk Growth (bottom-to-top)
    if (standRef.current) {
      const standScale = easeOutCubic(clamp01(tl.emberGlow * 1.4));
      standRef.current.scale.setScalar(Math.max(0.0001, standScale));
    }
    if (trunkRef.current) {
      const trunkProgress = easeOutCubic(clamp01(tl.treeGrowth * 1.08));
      const trunkHeight = 5.95;
      trunkRef.current.visible = trunkProgress > 0.005;
      trunkRef.current.scale.set(
        Math.max(0.01, Math.min(1, trunkProgress * 1.8)),
        Math.max(0.001, trunkProgress),
        Math.max(0.01, Math.min(1, trunkProgress * 1.8))
      );
      trunkRef.current.position.y = (trunkHeight * trunkProgress) / 2;
    }

    // 4. Progressive Branch Stems Growth (bottom-to-top)
    if (stemsMeshRef.current) {
      const stems = treeData.branchStems;
      for (let i = 0; i < stems.length; i++) {
        const s = stems[i];
        const localP = clamp01((tl.treeGrowth - s.heightT * 0.82) / 0.18);
        if (localP <= 0.001) {
          stemsMeshRef.current.setMatrixAt(i, zeroMat);
        } else {
          const eased = easeOutCubic(localP);
          tempScale.set(s.scale.x * eased, s.scale.y * eased, s.scale.z * eased);
          dummyObj.position.copy(s.position);
          dummyObj.quaternion.copy(s.quaternion);
          dummyObj.scale.copy(tempScale);
          dummyObj.updateMatrix();
          stemsMeshRef.current.setMatrixAt(i, dummyObj.matrix);
        }
      }
      stemsMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 5. Progressive Pine Foliage Sprays (bottom-to-top layer unfurling!)
    if (spraysMeshRef.current) {
      const sprays = treeData.pineSprays;
      for (let i = 0; i < sprays.length; i++) {
        const sp = sprays[i];
        const localP = clamp01((tl.treeGrowth - sp.heightT * 0.84) / 0.16);
        if (localP <= 0.001) {
          spraysMeshRef.current.setMatrixAt(i, zeroMat);
        } else {
          const eased = easeOutCubic(localP);
          // Unfurl outward from inner branch origin toward final resting coordinates
          tempVec.lerpVectors(sp.innerOrigin, sp.position, 0.35 + 0.65 * eased);
          dummyObj.position.copy(tempVec);
          dummyObj.quaternion.copy(sp.quaternion);
          dummyObj.scale.set(
            sp.scale.x * eased,
            sp.scale.y * eased,
            sp.scale.z * eased
          );
          dummyObj.updateMatrix();
          spraysMeshRef.current.setMatrixAt(i, dummyObj.matrix);
        }
      }
      spraysMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 6. Ribbons Progressive Bottom-to-Top Reveal in Scene 3
    if (goldRibbonRef.current && crimsonRibbonRef.current) {
      const ribbonP = easeOutCubic(clamp01(tl.decorReveal * 1.15));
      goldRibbonRef.current.visible = ribbonP > 0.005;
      crimsonRibbonRef.current.visible = ribbonP > 0.005;
      goldRibbonGeo.setDrawRange(
        0,
        Math.floor((goldRibbonTotalIndices * ribbonP) / 3) * 3
      );
      crimsonRibbonGeo.setDrawRange(
        0,
        Math.floor((crimsonRibbonTotalIndices * clamp01((ribbonP - 0.08) / 0.92)) / 3) * 3
      );
    }

    // 7. Ornaments Progressive Reveal in Scene 3
    if (ornamentsMeshRef.current && ornamentCapsMeshRef.current) {
      const orns = treeData.ornaments;
      for (let i = 0; i < orns.length; i++) {
        const o = orns[i];
        const localP = clamp01((tl.decorReveal - o.heightT * 0.72) / 0.28);
        if (localP <= 0.001) {
          ornamentsMeshRef.current.setMatrixAt(i, zeroMat);
          ornamentCapsMeshRef.current.setMatrixAt(i, zeroMat);
        } else {
          const eased = easeOutBack(localP);
          const sway = Math.sin(time * 1.4 + o.phase) * 0.008;
          dummyObj.position.set(
            o.position.x + sway,
            o.position.y,
            o.position.z
          );
          dummyObj.rotation.set(0, o.phase, 0);
          dummyObj.scale.setScalar(o.radius * eased);
          dummyObj.updateMatrix();
          ornamentsMeshRef.current.setMatrixAt(i, dummyObj.matrix);

          // Tiny gold ornament cap
          dummyObj.position.set(
            o.position.x + sway,
            o.position.y + o.radius * eased * 0.96,
            o.position.z
          );
          dummyObj.scale.setScalar(o.radius * 0.85 * eased);
          dummyObj.updateMatrix();
          ornamentCapsMeshRef.current.setMatrixAt(i, dummyObj.matrix);
        }
      }
      ornamentsMeshRef.current.instanceMatrix.needsUpdate = true;
      ornamentCapsMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 8. Gift Boxes Reveal around base
    for (let i = 0; i < treeData.gifts.length; i++) {
      const gGroup = giftRefs.current[i];
      if (!gGroup) continue;
      const g = treeData.gifts[i];
      const localP = clamp01((tl.decorReveal - g.revealDelay * 0.55) / 0.45);
      if (localP <= 0.001) {
        gGroup.visible = false;
      } else {
        gGroup.visible = true;
        const eased = easeOutBack(localP);
        gGroup.scale.setScalar(eased);
      }
    }

    // 9. Blinking Christmas Fairy Lights & Billboard Glow Halos
    if (bulbsMeshRef.current && halosMeshRef.current) {
      const lights = treeData.fairyLights;
      // Compute local-space camera quaternion relative to rotating root tree group
      const invRootQuat = rootGroupRef.current
        ? rootGroupRef.current.quaternion.clone().invert()
        : new THREE.Quaternion();
      const billboardQuat = invRootQuat.multiply(camera.quaternion);

      for (let i = 0; i < lights.length; i++) {
        const l = lights[i];
        const revealP = clamp01((tl.lightsReveal - l.heightT * 0.68) / 0.32);
        if (revealP <= 0.001) {
          bulbsMeshRef.current.setMatrixAt(i, zeroMat);
          halosMeshRef.current.setMatrixAt(i, zeroMat);
          continue;
        }

        // Independent multi-speed blinking pattern (warm shimmer + twinkle pulse)
        const wave = 0.5 + 0.5 * Math.sin(time * l.speed + l.phase);
        const sparkleBoost = Math.pow(wave, 2.2);
        const brightness = (0.28 + 0.72 * sparkleBoost) * revealP * l.baseIntensity;

        // Bulb mesh
        dummyObj.position.copy(l.position);
        dummyObj.rotation.set(0, 0, 0);
        dummyObj.scale.setScalar(0.65 + 0.55 * brightness);
        dummyObj.updateMatrix();
        bulbsMeshRef.current.setMatrixAt(i, dummyObj.matrix);

        tempColor.copy(l.color).multiplyScalar(0.35 + brightness * 1.45);
        bulbsMeshRef.current.setColorAt(i, tempColor);

        // Soft glowing halo billboard
        dummyObj.position.copy(l.position);
        dummyObj.quaternion.copy(billboardQuat);
        const haloScale = (0.55 + 1.05 * sparkleBoost) * revealP;
        dummyObj.scale.setScalar(haloScale);
        dummyObj.updateMatrix();
        halosMeshRef.current.setMatrixAt(i, dummyObj.matrix);

        tempColor.copy(l.color).multiplyScalar(brightness * 0.95);
        halosMeshRef.current.setColorAt(i, tempColor);
      }

      bulbsMeshRef.current.instanceMatrix.needsUpdate = true;
      halosMeshRef.current.instanceMatrix.needsUpdate = true;
      if (bulbsMeshRef.current.instanceColor) bulbsMeshRef.current.instanceColor.needsUpdate = true;
      if (halosMeshRef.current.instanceColor) halosMeshRef.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group ref={rootGroupRef}>
      {/* Scene 1 Base Magical Ember */}
      <sprite ref={emberSpriteRef} position={[0, 0.35, 0]} scale={[0.01, 0.01, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#ffcf6e"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <pointLight
        ref={emberLightRef}
        position={[0, 0.55, 0]}
        color="#ffbe55"
        intensity={0}
        distance={6.5}
        decay={2}
      />

      {/* Luxury Tree Skirt & Brass Base */}
      <group ref={standRef}>
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={quality.enableShadows}>
          <circleGeometry args={[2.35, 48]} />
          <meshStandardMaterial
            map={skirtTexture}
            roughness={0.82}
            metalness={0.12}
          />
        </mesh>

        {/* Ornate Brushed Brass Stand Collar */}
        <mesh position={[0, 0.14, 0]} castShadow={quality.enableShadows}>
          <cylinderGeometry args={[0.24, 0.42, 0.28, 24]} />
          <meshStandardMaterial color="#d4aa4c" metalness={0.88} roughness={0.24} />
        </mesh>
        <mesh position={[0, 0.29, 0]}>
          <torusGeometry args={[0.24, 0.032, 12, 24]} />
          <meshStandardMaterial color="#f5d47a" metalness={0.92} roughness={0.18} />
        </mesh>
      </group>

      {/* Tapered Trunk */}
      <mesh ref={trunkRef} position={[0, 2.9, 0]} castShadow={quality.enableShadows}>
        <cylinderGeometry args={[0.045, 0.22, 5.95, 14]} />
        <meshStandardMaterial color="#3b2516" roughness={0.95} metalness={0.04} />
      </mesh>

      {/* Instanced Inner Branch Stems */}
      <instancedMesh
        key={`stems-${treeData.branchStems.length}`}
        ref={stemsMeshRef}
        args={[stemGeo, undefined, treeData.branchStems.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#3a2618" roughness={0.92} metalness={0.05} />
      </instancedMesh>

      {/* Instanced Botanical Pine Needle Sprays */}
      <instancedMesh
        key={`sprays-${treeData.pineSprays.length}`}
        ref={spraysMeshRef}
        args={[sprayGeo, undefined, treeData.pineSprays.length]}
        castShadow={quality.enableShadows}
        receiveShadow={quality.enableShadows}
        frustumCulled={false}
      >
        <meshStandardMaterial
          map={pineTexture}
          alphaTest={0.35}
          side={THREE.DoubleSide}
          roughness={0.78}
          metalness={0.04}
        />
      </instancedMesh>

      {/* Spiraling Decorative Ribbons */}
      <mesh ref={goldRibbonRef} geometry={goldRibbonGeo} visible={false}>
        <meshStandardMaterial
          color="#f2c967"
          emissive="#543807"
          emissiveIntensity={0.28}
          metalness={0.88}
          roughness={0.22}
        />
      </mesh>
      <mesh ref={crimsonRibbonRef} geometry={crimsonRibbonGeo} visible={false}>
        <meshStandardMaterial
          color="#9e1426"
          emissive="#2b040a"
          emissiveIntensity={0.25}
          metalness={0.45}
          roughness={0.34}
        />
      </mesh>

      {/* Instanced Ornaments + Brass Caps */}
      <instancedMesh
        key={`ornaments-${treeData.ornaments.length}`}
        ref={ornamentsMeshRef}
        args={[ornamentGeo, undefined, treeData.ornaments.length]}
        castShadow={quality.enableShadows}
        frustumCulled={false}
      >
        <meshStandardMaterial metalness={0.84} roughness={0.18} envMapIntensity={1.45} />
      </instancedMesh>
      <instancedMesh
        key={`caps-${treeData.ornaments.length}`}
        ref={ornamentCapsMeshRef}
        args={[capGeo, undefined, treeData.ornaments.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#e8c166" metalness={0.92} roughness={0.2} />
      </instancedMesh>

      {/* Instanced Fairy Light Bulbs + Additive Glow Halos */}
      <instancedMesh
        key={`bulbs-${treeData.fairyLights.length}`}
        ref={bulbsMeshRef}
        args={[bulbGeo, undefined, treeData.fairyLights.length]}
        frustumCulled={false}
      >
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh
        key={`halos-${treeData.fairyLights.length}`}
        ref={halosMeshRef}
        args={[haloGeo, undefined, treeData.fairyLights.length]}
        frustumCulled={false}
      >
        <meshBasicMaterial
          map={glowTexture}
          transparent
          opacity={0.92}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Luxury Wrapped Gifts Around the Base */}
      {treeData.gifts.map((gift, idx) => {
        const [w, h, d] = gift.size;
        return (
          <group
            key={idx}
            ref={(el) => {
              giftRefs.current[idx] = el;
            }}
            position={gift.position}
            rotation={[0, gift.rotationY, 0]}
            visible={false}
          >
            {/* Gift Box */}
            <mesh castShadow={quality.enableShadows} receiveShadow={quality.enableShadows}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={gift.boxColor} roughness={0.42} metalness={0.22} />
            </mesh>
            {/* Cross Satin Ribbons */}
            <mesh position={[0, 0.004, 0]}>
              <boxGeometry args={[w + 0.012, h + 0.012, 0.065]} />
              <meshStandardMaterial color={gift.ribbonColor} metalness={0.78} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.004, 0]}>
              <boxGeometry args={[0.065, h + 0.012, d + 0.012]} />
              <meshStandardMaterial color={gift.ribbonColor} metalness={0.78} roughness={0.22} />
            </mesh>
            {/* Bow Loop Top */}
            <mesh position={[-0.045, h / 2 + 0.032, 0]} rotation={[0, 0, 0.45]}>
              <torusGeometry args={[0.048, 0.015, 8, 16]} />
              <meshStandardMaterial color={gift.ribbonColor} metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0.045, h / 2 + 0.032, 0]} rotation={[0, 0, -0.45]}>
              <torusGeometry args={[0.048, 0.015, 8, 16]} />
              <meshStandardMaterial color={gift.ribbonColor} metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        );
      })}

      {/* Golden Christmas Star Topper */}
      <StarTopper timelineRef={timelineRef} glowTexture={glowTexture} isPaused={isPaused} />
    </group>
  );
};
