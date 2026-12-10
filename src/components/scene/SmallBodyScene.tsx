'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '@/stores/useStore';
import { useProgressiveTexture } from '@/lib/hooks/useProgressiveTexture';
import SceneCanvas from './SceneCanvas';
import Stars from './Stars';
import PostProcessing from './PostProcessing';

export interface SmallBodyEntry {
  slug: string;
  name: string;
  category: string;
  distanceAU: number;
  radiusKm: number;
  lightTimeHours: number;
  color: string;
  summary: string;
  fact: string;
  source: { label: string; url: string };
}

function SmallBodyMeshGroup({
  body,
  sunPos,
}: {
  body: SmallBodyEntry;
  sunPos: [number, number, number];
}) {
  const tex = useProgressiveTexture('/textures/2k_moon.jpg');
  const meshRef = useRef<THREE.Group>(null);
  const reducedMotion = useStore((s) => s.reducedMotion);

  const beltSeeds = useMemo(() => {
    if (body.slug !== 'asteroid-belt') return [];
    const pts: Array<{ pos: [number, number, number]; scale: number }> = [];
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2 + (i % 7) * 0.08;
      const r = 1.9 + ((i * 37) % 100) / 85;
      const y = (((i * 19) % 100) / 100 - 0.5) * 0.35;
      pts.push({
        pos: [Math.cos(a) * r, y, Math.sin(a) * r],
        scale: 0.03 + ((i * 13) % 10) * 0.005,
      });
    }
    return pts;
  }, [body.slug]);

  useFrame((_, delta) => {
    if (!meshRef.current || reducedMotion) return;
    meshRef.current.rotation.y += delta * (body.slug === 'haumea' ? 0.55 : 0.14);
  });

  const isComet = body.slug === 'halley' || body.slug === 'churyumov';
  const isAsteroid = body.slug === 'bennu' || body.slug === 'vesta';

  return (
    <>
      <ambientLight intensity={0.04} />
      <directionalLight position={sunPos} intensity={3.1} color="#FFF6E8" />
      <Stars />

      {body.slug === 'asteroid-belt' ? (
        <group ref={meshRef} rotation={[0.25, 0, 0.08]}>
          {beltSeeds.map((rock, idx) => (
            <mesh key={idx} position={rock.pos} scale={rock.scale}>
              <dodecahedronGeometry args={[1, 0]} />
              <meshStandardMaterial color={body.color} roughness={0.9} metalness={0.1} />
            </mesh>
          ))}
        </group>
      ) : (
        <group ref={meshRef}>
          {body.slug === 'churyumov' ? (
            <group>
              <mesh position={[-0.62, 0.12, 0]} scale={[1.0, 0.82, 0.85]}>
                <icosahedronGeometry args={[0.92, 1]} />
                <meshStandardMaterial map={tex ?? undefined} color={body.color} roughness={0.95} />
              </mesh>
              <mesh position={[0.68, -0.08, 0.12]} scale={[0.78, 0.7, 0.72]}>
                <icosahedronGeometry args={[0.78, 1]} />
                <meshStandardMaterial map={tex ?? undefined} color={body.color} roughness={0.95} />
              </mesh>
            </group>
          ) : isAsteroid ? (
            <mesh scale={body.slug === 'bennu' ? [1.02, 0.94, 1.0] : [1.08, 0.88, 1.02]}>
              <icosahedronGeometry args={[1.65, 2]} />
              <meshStandardMaterial map={tex ?? undefined} color={body.color} roughness={0.92} flatShading />
            </mesh>
          ) : (
            <mesh scale={body.slug === 'haumea' ? [1.35, 0.78, 0.95] : [1, 1, 1]}>
              <sphereGeometry args={[1.75, 48, 48]} />
              <meshStandardMaterial
                map={tex ?? undefined}
                color={body.color}
                roughness={body.slug === 'pluto' || body.slug === 'eris' ? 0.72 : 0.86}
                metalness={0.04}
              />
            </mesh>
          )}

          {body.slug === 'haumea' && (
            <mesh rotation={[Math.PI / 2.2, 0.15, 0]}>
              <ringGeometry args={[2.35, 2.58, 64]} />
              <meshBasicMaterial color="#E2E8F0" side={THREE.DoubleSide} transparent opacity={0.38} />
            </mesh>
          )}

          {(body.slug === 'pluto' || body.slug === 'eris') && (
            <mesh position={[2.85, 0.25, -0.6]}>
              <sphereGeometry args={[body.slug === 'pluto' ? 0.42 : 0.22, 24, 24]} />
              <meshStandardMaterial map={tex ?? undefined} color="#9CA3AF" roughness={0.88} />
            </mesh>
          )}

          {isComet && (
            <group>
              <mesh>
                <sphereGeometry args={[1.95, 32, 32]} />
                <meshBasicMaterial color="#7DD3FC" transparent opacity={0.14} depthWrite={false} />
              </mesh>
              <mesh position={[-3.4, 0.35, -0.6]} rotation={[0, 0, Math.PI / 2 - 0.1]}>
                <coneGeometry args={[1.25, 6.2, 24, 1, true]} />
                <meshBasicMaterial
                  color="#38BDF8"
                  transparent
                  opacity={0.16}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>
          )}
        </group>
      )}

      <OrbitControls
        makeDefault
        enablePan={false}
        enableRotate
        enableZoom
        minDistance={3.2}
        maxDistance={14}
        enableDamping
        dampingFactor={0.07}
      />
      <PostProcessing />
    </>
  );
}

export default function SmallBodyScene({
  body,
  sunAzimuthDeg = 140,
}: {
  body: SmallBodyEntry;
  sunAzimuthDeg?: number;
}) {
  const sunPos = useMemo<[number, number, number]>(() => {
    const rad = (sunAzimuthDeg * Math.PI) / 180;
    return [Math.cos(rad) * 18, 4, Math.sin(rad) * 18];
  }, [sunAzimuthDeg]);

  return (
    <SceneCanvas cameraPosition={[0, 1.1, 6.2]} fov={42}>
      <SmallBodyMeshGroup body={body} sunPos={sunPos} />
    </SceneCanvas>
  );
}
