'use client';

import { useRef, useMemo, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { useStore, type PlanetSlug } from '@/stores/useStore';
import { useProgressiveTexture } from '@/lib/hooks/useProgressiveTexture';
import {
  texturedBodyVertexShader,
  texturedBodyFragmentShader,
  atmosphereVertexShader,
  atmosphereFragmentShader,
} from '@/shaders/planetShaders';

interface SystemMoonDef {
  name: string;
  orbitFactor: number; // multiplier on planetRadius
  radiusFactor: number; // multiplier on planetRadius
  speed: number; // rad/sec (or relative epoch rate)
  tiltRad: number;
  phase0: number;
  tint: string;
  rim: string;
  hasHaze?: boolean;
  hazeColor?: string;
  irregular?: boolean;
}

const PLANETARY_MOONS: Partial<Record<PlanetSlug, SystemMoonDef[]>> = {
  earth: [
    {
      name: 'Moon',
      orbitFactor: 2.65,
      radiusFactor: 0.22,
      speed: 0.08,
      tiltRad: 0.36,
      phase0: -0.35,
      tint: '#E4E7EC',
      rim: '#BAC6D8',
    },
  ],
  mars: [
    {
      name: 'Phobos',
      orbitFactor: 1.85,
      radiusFactor: 0.085,
      speed: 0.72,
      tiltRad: 0.04,
      phase0: 0.3,
      tint: '#B59E92',
      rim: '#9E7F6F',
      irregular: true,
    },
    {
      name: 'Deimos',
      orbitFactor: 2.55,
      radiusFactor: 0.065,
      speed: 0.38,
      tiltRad: 0.07,
      phase0: 2.6,
      tint: '#A8978A',
      rim: '#8A7A6C',
      irregular: true,
    },
  ],
  jupiter: [
    {
      name: 'Io',
      orbitFactor: 1.85,
      radiusFactor: 0.11,
      speed: 0.62,
      tiltRad: 0.03,
      phase0: 0.5,
      tint: '#F2C963',
      rim: '#FF7833',
    },
    {
      name: 'Europa',
      orbitFactor: 2.35,
      radiusFactor: 0.095,
      speed: 0.44,
      tiltRad: 0.02,
      phase0: 2.1,
      tint: '#ECE7DD',
      rim: '#A6C8EB',
    },
    {
      name: 'Ganymede',
      orbitFactor: 3.05,
      radiusFactor: 0.14,
      speed: 0.29,
      tiltRad: 0.04,
      phase0: 4.0,
      tint: '#C8BFAF',
      rim: '#9E9689',
    },
    {
      name: 'Callisto',
      orbitFactor: 3.85,
      radiusFactor: 0.13,
      speed: 0.18,
      tiltRad: 0.06,
      phase0: 5.3,
      tint: '#948B80',
      rim: '#736B62',
    },
  ],
  saturn: [
    {
      name: 'Enceladus',
      orbitFactor: 2.7,
      radiusFactor: 0.085,
      speed: 0.46,
      tiltRad: 0.03,
      phase0: 1.4,
      tint: '#F4F8FF',
      rim: '#8FD6FF',
    },
    {
      name: 'Titan',
      orbitFactor: 3.55,
      radiusFactor: 0.165,
      speed: 0.22,
      tiltRad: 0.08,
      phase0: 3.9,
      tint: '#E8A856',
      rim: '#F59E42',
      hasHaze: true,
      hazeColor: '#F39C38',
    },
  ],
  uranus: [
    {
      name: 'Titania',
      orbitFactor: 2.35,
      radiusFactor: 0.11,
      speed: 0.31,
      tiltRad: 1.35,
      phase0: 1.1,
      tint: '#CFD6DF',
      rim: '#88C8DA',
    },
  ],
  neptune: [
    {
      name: 'Triton',
      orbitFactor: 2.45,
      radiusFactor: 0.135,
      speed: -0.26, // retrograde capture orbit
      tiltRad: 0.42,
      phase0: 2.4,
      tint: '#DDD5D2',
      rim: '#9BB9FF',
    },
  ],
};

export function fillMoonShadowSpheres(
  slug: PlanetSlug,
  planetRadius: number,
  planetCenter: THREE.Vector3,
  elapsed: number,
  out: THREE.Vector4[],
) {
  const defs = PLANETARY_MOONS[slug];
  for (let i = 0; i < 3; i++) {
    const def = defs?.[i];
    if (!def) {
      out[i].set(0, 0, 0, 0);
      continue;
    }
    const orbitR = planetRadius * def.orbitFactor;
    const moonR = Math.max(0.03, planetRadius * def.radiusFactor);
    const angle = def.phase0 + elapsed * def.speed;
    out[i].set(
      planetCenter.x + Math.cos(angle) * orbitR,
      planetCenter.y + Math.sin(angle) * orbitR * Math.sin(def.tiltRad),
      planetCenter.z + Math.sin(angle) * orbitR * Math.cos(def.tiltRad),
      moonR,
    );
  }
}

function seeded(i: number) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface OrbitingMoonBodyProps {
  def: SystemMoonDef;
  planetRadius: number;
  sunVec: THREE.Vector3;
  moonTex: THREE.Texture | null;
  dateMs?: number;
  showOrbit: boolean;
}

function OrbitingMoonBody({
  def,
  planetRadius,
  sunVec,
  moonTex,
  dateMs,
  showOrbit,
}: OrbitingMoonBodyProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Mesh>(null);
  const bodyMatRef = useRef<THREE.ShaderMaterial>(null);
  const hazeMatRef = useRef<THREE.ShaderMaterial>(null);
  const reducedMotion = useStore((s) => s.reducedMotion);

  const orbitR = planetRadius * def.orbitFactor;
  const moonR = Math.max(0.03, planetRadius * def.radiusFactor);

  const uniforms = useMemo(
    () => ({
      uMap: { value: moonTex },
      uSunPos: { value: sunVec },
      uTint: { value: new THREE.Color(def.tint) },
      uBumpStrength: { value: 0.42 },
      uWrap: { value: def.hasHaze ? 0.18 : 0.02 },
      uRimColor: { value: new THREE.Color(def.rim) },
      uSpectral: { value: 0 },
      uSpectrumBand: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [def.tint, def.rim, def.hasHaze],
  );

  const hazeUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(def.hazeColor ?? '#F39C38') },
      uSunPos: { value: sunVec },
      uIntensity: { value: 0.72 },
      uPower: { value: 2.4 },
    }),
    [def.hazeColor, sunVec],
  );

  const orbitPts = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    const segs = 64;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push([
        Math.cos(a) * orbitR,
        Math.sin(a) * orbitR * Math.sin(def.tiltRad),
        Math.sin(a) * orbitR * Math.cos(def.tiltRad),
      ]);
    }
    return pts;
  }, [orbitR, def.tiltRad]);

  useFrame((state) => {
    const elapsed =
      dateMs !== undefined
        ? (dateMs / 86_400_000) * 1.4
        : reducedMotion
          ? 0
          : state.clock.elapsedTime;
    const angle = def.phase0 + elapsed * def.speed;
    if (groupRef.current) {
      groupRef.current.position.set(
        Math.cos(angle) * orbitR,
        Math.sin(angle) * orbitR * Math.sin(def.tiltRad),
        Math.sin(angle) * orbitR * Math.cos(def.tiltRad),
      );
    }
    if (bodyRef.current) {
      // Tidally locked facing parent planet center
      bodyRef.current.rotation.y = -angle;
    }
    if (bodyMatRef.current) {
      bodyMatRef.current.uniforms.uMap.value = moonTex;
      bodyMatRef.current.uniforms.uSunPos.value.copy(sunVec);
    }
    if (hazeMatRef.current) {
      hazeMatRef.current.uniforms.uSunPos.value.copy(sunVec);
    }
  });

  return (
    <group>
      {showOrbit && (
        <Line
          points={orbitPts}
          color={def.rim}
          lineWidth={0.6}
          transparent
          opacity={0.14}
        />
      )}
      <group ref={groupRef}>
        <mesh
          ref={bodyRef}
          scale={def.irregular ? [moonR * 1.32, moonR * 0.85, moonR] : moonR}
        >
          <sphereGeometry args={[1, 20, 20]} />
          <shaderMaterial
            ref={bodyMatRef}
            vertexShader={texturedBodyVertexShader}
            fragmentShader={texturedBodyFragmentShader}
            uniforms={uniforms}
          />
        </mesh>
        {def.hasHaze && (
          <mesh scale={moonR * 1.14}>
            <sphereGeometry args={[1, 18, 18]} />
            <shaderMaterial
              ref={hazeMatRef}
              vertexShader={atmosphereVertexShader}
              fragmentShader={atmosphereFragmentShader}
              uniforms={hazeUniforms}
              transparent
              side={THREE.BackSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

function SaturnRingIceSparkles({
  planetRadius,
  tiltRad,
  count = 200,
}: {
  planetRadius: number;
  tiltRad: number;
  count?: number;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const reducedMotion = useStore((s) => s.reducedMotion);

  const particles = useMemo(() => {
    const inner = planetRadius * 1.28;
    const outer = planetRadius * 2.32;
    return Array.from({ length: count }, (_, i) => {
      const rNorm = seeded(i * 3.1);
      // Skip the Cassini Division gap (~0.62 - 0.67)
      const adjusted = rNorm > 0.61 && rNorm < 0.67 ? rNorm + 0.08 : rNorm;
      const r = inner + adjusted * (outer - inner);
      const angle = seeded(i * 5.7) * Math.PI * 2;
      const size = planetRadius * (0.002 + seeded(i * 7.3) * 0.0042);
      const yOff = (seeded(i * 11.1) - 0.5) * planetRadius * 0.012;
      return { r, angle, size, yOff };
    });
  }, [count, planetRadius]);

  useLayoutEffect(() => {
    if (!meshRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      dummy.position.set(Math.cos(p.angle) * p.r, p.yOff, Math.sin(p.angle) * p.r);
      dummy.rotation.set(p.angle, p.angle * 0.7, 0);
      dummy.scale.setScalar(p.size);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [particles]);

  useFrame((_, delta) => {
    if (!reducedMotion && meshRef.current) {
      meshRef.current.rotation.y += delta * 0.025;
    }
  });

  return (
    <group rotation={[0, 0, tiltRad]}>
      <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial
          color="#F5EFE3"
          transparent
          opacity={0.38}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}

interface PlanetMoonsProps {
  slug: PlanetSlug;
  center: [number, number, number];
  planetRadius: number;
  axialTiltDeg?: number;
  sunPosition?: [number, number, number];
  showOrbits?: boolean;
  dateMs?: number;
  ringSparkles?: boolean;
}

export default function PlanetMoons({
  slug,
  center,
  planetRadius,
  axialTiltDeg = 26.7,
  sunPosition = [0, 0, 0],
  showOrbits = true,
  dateMs,
  ringSparkles = true,
}: PlanetMoonsProps) {
  const moons = PLANETARY_MOONS[slug];
  const moonTex = useProgressiveTexture('/textures/2k_moon.jpg');

  const sunWorld = useMemo(() => new THREE.Vector3(...sunPosition), [sunPosition]);

  if (!moons && slug !== 'saturn') return null;

  return (
    <group position={center}>
      {moons?.map((def) => (
        <OrbitingMoonBody
          key={def.name}
          def={def}
          planetRadius={planetRadius}
          sunVec={sunWorld}
          moonTex={moonTex}
          dateMs={dateMs}
          showOrbit={showOrbits}
        />
      ))}
      {slug === 'saturn' && ringSparkles && (
        <SaturnRingIceSparkles
          planetRadius={planetRadius}
          tiltRad={(axialTiltDeg * Math.PI) / 180}
        />
      )}
    </group>
  );
}
