'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '@/stores/useStore';

function seeded(i: number) {
  const x = Math.sin(i * 41.31 + 19.73) * 43758.5453;
  return x - Math.floor(x);
}

const meteorVertexShader = /* glsl */ `
attribute vec3 instanceColor;
varying vec2 vUv;
varying vec3 vColor;

void main() {
  vUv = uv;
  vColor = instanceColor;
  vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPos;
}
`;

const meteorFragmentShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vColor;

void main() {
  // vUv.y runs 0 (tail end) -> 1 (bright vaporizing bolide tip)
  float tailTaper = pow(clamp(vUv.y, 0.0, 1.0), 2.4);
  float headFlash = smoothstep(0.84, 1.0, vUv.y);
  vec3 col = mix(vColor * vec3(1.0, 0.65, 0.35), vec3(1.0, 0.97, 0.92), headFlash);
  gl_FragColor = vec4(col, tailTaper * 0.92);
}
`;

interface MeteorSpec {
  origin: THREE.Vector3;
  dir: THREE.Vector3;
  quat: THREE.Quaternion;
  speed: number;
  length: number;
  radius: number;
  period: number;
  offset: number;
  travelSpan: number;
}

const UP = new THREE.Vector3(0, 1, 0);

interface MeteorShowerProps {
  center?: [number, number, number];
  spread?: number;
  count?: number;
  scale?: number;
}

export default function MeteorShower({
  center = [0, 0, 0],
  spread = 85,
  count = 16,
  scale = 1,
}: MeteorShowerProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const reducedMotion = useStore((s) => s.reducedMotion);

  const { geometry, meteors } = useMemo(() => {
    // Tapered thin needle cylinder from y=-1 (trail) to y=0 (bright head)
    const geo = new THREE.CylinderGeometry(0.025, 0.002, 1, 6, 1, true);
    geo.translate(0, -0.5, 0);

    const list: MeteorSpec[] = [];
    for (let i = 0; i < count; i++) {
      const origin = new THREE.Vector3(
        center[0] + (seeded(i * 3.1) - 0.5) * spread * 2,
        center[1] + (seeded(i * 7.7) - 0.5) * spread * 0.36,
        center[2] + (seeded(i * 11.3) - 0.5) * spread * 2,
      );
      const dir = new THREE.Vector3(
        seeded(i * 13.7) - 0.5,
        (seeded(i * 17.9) - 0.5) * 0.25,
        seeded(i * 23.1) - 0.5,
      ).normalize();

      const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir);
      list.push({
        origin,
        dir,
        quat,
        speed: 14 + seeded(i * 29.3) * 18,
        length: (2.2 + seeded(i * 31.7) * 3.6) * scale,
        radius: (0.65 + seeded(i * 37.9) * 0.65) * scale,
        period: 6.5 + seeded(i * 43.3) * 10.5,
        offset: seeded(i * 47.7) * 16,
        travelSpan: (16 + seeded(i * 53.1) * 20) * scale,
      });
    }

    const palette = [
      new THREE.Color('#E8F5FF'),
      new THREE.Color('#FFD29D'),
      new THREE.Color('#8CD8FF'),
      new THREE.Color('#FFF4DE'),
    ];
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('instanceColor', new THREE.InstancedBufferAttribute(colors, 3));

    return { geometry: geo, meteors: list };
  }, [center, spread, count, scale]);

  const scratchRef = useRef({
    dummy: new THREE.Object3D(),
    tmpPos: new THREE.Vector3(),
  });

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    if (reducedMotion) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const t = state.clock.elapsedTime;
    const { dummy, tmpPos } = scratchRef.current;

    for (let i = 0; i < meteors.length; i++) {
      const m = meteors[i];
      const phase = ((t + m.offset) % m.period) / m.period;
      // Active streak occupies first 28% of period, invisible the remaining 72%
      if (phase > 0.28) {
        dummy.position.copy(m.origin);
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      const p = phase / 0.28; // 0..1
      const env = Math.sin(p * Math.PI);
      tmpPos.copy(m.origin).addScaledVector(m.dir, (p - 0.5) * m.travelSpan);
      dummy.position.copy(tmpPos);
      dummy.quaternion.copy(m.quat);
      dummy.scale.set(m.radius * env, m.length * (0.4 + 0.6 * env), m.radius * env);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, count]} frustumCulled={false}>
      <shaderMaterial
        vertexShader={meteorVertexShader}
        fragmentShader={meteorFragmentShader}
        transparent
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  );
}
