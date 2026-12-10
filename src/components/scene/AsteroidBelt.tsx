'use client';

import { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '@/stores/useStore';
import { mapOrbitRadiusToScene } from '@/lib/astronomy/orbital';
import type { ScaleMode } from '@/lib/types';

interface AsteroidBeltProps {
  scaleMode?: ScaleMode;
  count?: number;
}

export default function AsteroidBelt({ scaleMode = 'visual', count }: AsteroidBeltProps) {
  const isMobile = useStore((s) => s.isMobile);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const instanceCount = count ?? (isMobile ? 420 : 1000);

  const seeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < instanceCount; i++) {
      // Pseudo-deterministic spread across 2.15 - 3.25 AU
      const t = i * 1.61803398875;
      const au = 2.15 + ((Math.sin(t * 13.7) * 0.5 + 0.5) * 1.1);
      const angle = (i / instanceCount) * Math.PI * 2 + (Math.cos(t * 7.3) * 0.2);
      const yOffset = (Math.sin(t * 29.1)) * 1.4;
      const size = 0.03 + ((Math.sin(t * 51.3) * 0.5 + 0.5) * 0.09);
      const rotX = Math.sin(t * 3.1) * Math.PI;
      const rotY = Math.cos(t * 5.7) * Math.PI;
      arr.push({ au, angle, yOffset, size, rotX, rotY });
    }
    return arr;
  }, [instanceCount]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      const r = mapOrbitRadiusToScene(s.au, scaleMode);
      dummy.position.set(
        Math.cos(s.angle) * r,
        s.yOffset,
        Math.sin(s.angle) * r,
      );
      dummy.rotation.set(s.rotX, s.rotY, 0);
      dummy.scale.set(s.size, s.size * 0.72, s.size * 0.85);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [seeds, scaleMode]);

  useFrame((_, delta) => {
    if (reducedMotion || !meshRef.current) return;
    meshRef.current.rotation.y += delta * 0.012;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, instanceCount]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#8E877E" roughness={0.92} metalness={0.08} />
    </instancedMesh>
  );
}
