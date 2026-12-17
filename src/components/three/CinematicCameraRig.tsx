import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { TimelineState } from '../../types/scene';

interface CinematicCameraRigProps {
  timelineRef: React.MutableRefObject<TimelineState>;
  replaySignal: number;
  onUserInteractChange: (interacting: boolean) => void;
}

export const CinematicCameraRig: React.FC<CinematicCameraRigProps> = ({
  timelineRef,
  replaySignal,
  onUserInteractChange,
}) => {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const userTookOverRef = useRef(false);
  const introBlendRef = useRef(true);

  const aspect = size.width / Math.max(1, size.height);

  // Compute ideal resting camera distance & vertical offset so the full tree + star + greeting fit cleanly
  const framing = useMemo(() => {
    const isPortrait = aspect < 0.85;
    const isLandscapeMobile = size.height < 480 && aspect > 1.2;

    if (isPortrait) {
      // Portrait smartphone: pull back slightly more & shift target up slightly to leave space for bottom/top HUD
      const dist = THREE.MathUtils.clamp(9.8 / Math.max(0.45, aspect), 11.2, 16.5);
      return {
        finalPos: new THREE.Vector3(0, 3.65, dist),
        finalTarget: new THREE.Vector3(0, 3.38, 0),
        minDist: 6.8,
        maxDist: 20,
      };
    }

    if (isLandscapeMobile) {
      return {
        finalPos: new THREE.Vector3(0, 3.5, 11.2),
        finalTarget: new THREE.Vector3(0, 3.3, 0),
        minDist: 6.0,
        maxDist: 17,
      };
    }

    // Tablet & Desktop
    const dist = aspect < 1.3 ? 11.4 : 10.2;
    return {
      finalPos: new THREE.Vector3(0, 3.6, dist),
      finalTarget: new THREE.Vector3(0, 3.45, 0),
      minDist: 5.5,
      maxDist: 17,
    };
  }, [aspect, size.height]);

  // Reset camera takeover when replaying intro
  useEffect(() => {
    if (replaySignal > 0) {
      userTookOverRef.current = false;
      introBlendRef.current = true;
    }
  }, [replaySignal]);

  // Reset camera cleanly if user hasn't manually moved it when viewport resizes
  useEffect(() => {
    if (!userTookOverRef.current && timelineRef.current.introComplete) {
      camera.position.copy(framing.finalPos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(framing.finalTarget);
        controlsRef.current.update();
      }
    }
  }, [framing, camera, timelineRef]);

  const startPos = useMemo(() => new THREE.Vector3(0, 1.45, 5.8), []);
  const startTarget = useMemo(() => new THREE.Vector3(0, 0.7, 0), []);
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const tl = timelineRef.current;

    if (tl.introComplete) {
      // If skip intro was triggered mid-sequence, snap once cleanly to final framing
      if (introBlendRef.current && !userTookOverRef.current) {
        camera.position.lerp(framing.finalPos, 0.14);
        if (controlsRef.current) {
          controlsRef.current.target.lerp(framing.finalTarget, 0.14);
          controlsRef.current.update();
        }
        if (camera.position.distanceTo(framing.finalPos) < 0.04) {
          introBlendRef.current = false;
        }
      }
      return;
    }

    // Reset blend flag if replaying intro
    introBlendRef.current = true;
    if (userTookOverRef.current) return;

    // Choreographed intro sweep from base ember -> full tree reveal
    const sweepProgress = Math.min(1, tl.elapsed / 9.4);
    const eased = 1 - Math.pow(1 - sweepProgress, 2.4);

    desiredPos.lerpVectors(startPos, framing.finalPos, eased);
    // Subtle graceful arc during climb
    desiredPos.x += Math.sin(sweepProgress * Math.PI) * 0.9;
    desiredTarget.lerpVectors(startTarget, framing.finalTarget, eased);

    camera.position.lerp(desiredPos, 0.08);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget, 0.08);
      controlsRef.current.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableZoom={true}
      enableDamping={true}
      dampingFactor={0.055}
      rotateSpeed={0.68}
      zoomSpeed={0.7}
      minDistance={framing.minDist}
      maxDistance={framing.maxDist}
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI * 0.495}
      onStart={() => {
        userTookOverRef.current = true;
        introBlendRef.current = false;
        onUserInteractChange(true);
      }}
      onEnd={() => {
        onUserInteractChange(false);
      }}
    />
  );
};
