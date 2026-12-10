'use client';

import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '@/stores/useStore';
import { mapOrbitRadiusToScene } from '@/lib/astronomy/orbital';
import type { ScaleMode, Vec3 } from '@/lib/types';

function seeded(i: number) {
  const x = Math.sin(i * 17.13 + 91.7) * 43758.5453;
  return x - Math.floor(x);
}

interface KuiperBeltProps {
  scaleMode?: ScaleMode;
  count?: number;
}

export function KuiperBelt({ scaleMode = 'visual', count }: KuiperBeltProps) {
  const isMobile = useStore((s) => s.isMobile);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const instanceCount = count ?? (isMobile ? 480 : 1200);

  const seeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < instanceCount; i++) {
      // Kuiper Belt spans ~30.5 AU to 49.5 AU beyond Neptune
      const au = 30.5 + seeded(i * 3.7) * 19.0;
      const angle = (i / instanceCount) * Math.PI * 2 + (seeded(i * 5.9) - 0.5) * 0.35;
      const yOffset = (seeded(i * 11.3) - 0.5) * 4.4;
      const size = 0.045 + seeded(i * 19.1) * 0.11;
      const rotX = seeded(i * 23.3) * Math.PI;
      const rotY = seeded(i * 29.7) * Math.PI;
      arr.push({ au, angle, yOffset, size, rotX, rotY });
    }
    return arr;
  }, [instanceCount]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      const r = mapOrbitRadiusToScene(s.au, scaleMode);
      dummy.position.set(Math.cos(s.angle) * r, s.yOffset, Math.sin(s.angle) * r);
      dummy.rotation.set(s.rotX, s.rotY, 0);
      dummy.scale.set(s.size, s.size * 0.78, s.size * 0.9);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [seeds, scaleMode]);

  useFrame((_, delta) => {
    if (reducedMotion || !meshRef.current) return;
    meshRef.current.rotation.y += delta * 0.003;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, instanceCount]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color="#7C94AD"
        emissive="#19283A"
        emissiveIntensity={0.28}
        roughness={0.86}
        metalness={0.1}
      />
    </instancedMesh>
  );
}

interface JupiterTrojansProps {
  jupiterPos: Vec3;
  scaleMode?: ScaleMode;
  count?: number;
}

export function JupiterTrojans({
  jupiterPos,
  scaleMode = 'visual',
  count = 260,
}: JupiterTrojansProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const seeds = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const cluster = i % 2 === 0 ? 1 : -1; // L4 (+60 deg leading) & L5 (-60 deg trailing)
      const angleSpread = (seeded(i * 4.1) - 0.5) * 0.34;
      const auOffset = (seeded(i * 8.3) - 0.5) * 0.45;
      const yOffset = (seeded(i * 13.7) - 0.5) * 1.1;
      const size = 0.04 + seeded(i * 19.9) * 0.085;
      return { cluster, angleSpread, auOffset, yOffset, size };
    });
  }, [count]);

  const jupBaseAngle = Math.atan2(jupiterPos[2], jupiterPos[0]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      const r = mapOrbitRadiusToScene(5.2 + s.auOffset, scaleMode);
      const a = jupBaseAngle + s.cluster * (Math.PI / 3) + s.angleSpread;
      dummy.position.set(Math.cos(a) * r, s.yOffset, Math.sin(a) * r);
      dummy.rotation.set(i * 0.7, i * 1.1, 0);
      dummy.scale.set(s.size, s.size * 0.75, s.size * 0.9);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [seeds, scaleMode, jupBaseAngle]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color="#A68B78"
        emissive="#2D221B"
        emissiveIntensity={0.22}
        roughness={0.92}
        metalness={0.08}
      />
    </instancedMesh>
  );
}

export function HeliopauseShell({ scaleMode = 'visual' }: { scaleMode?: ScaleMode }) {
  const pts = useMemo(() => {
    const r = mapOrbitRadiusToScene(121, scaleMode);
    const out: Vec3[] = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      out.push([Math.cos(a) * r, 0, Math.sin(a) * r]);
    }
    return out;
  }, [scaleMode]);

  return (
    <Line
      points={pts}
      color="#38BDF8"
      lineWidth={0.85}
      transparent
      opacity={0.18}
      dashed
      dashSize={1.8}
      gapSize={1.4}
    />
  );
}
