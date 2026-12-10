'use client';

import { useRef, useMemo, useEffect, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Planet, Moon } from '@/lib/types';
import { useStore } from '@/stores/useStore';
import { useProgressiveTexture } from '@/lib/hooks/useProgressiveTexture';
import SceneCanvas from './SceneCanvas';
import PlanetMesh from './PlanetMesh';
import Stars from './Stars';
import PostProcessing from './PostProcessing';
import SpacecraftMesh from './SpacecraftMesh';

interface PlanetDetailSceneProps {
  planet: Planet;
  moons: Moon[];
  selectedMoonSlug: string | null;
  onSelectMoon: (slug: string | null) => void;
  sunAzimuthDeg?: number;
  issCoords?: { latitude: number; longitude: number } | null;
  fireballs?: Array<{ date: string; lat: number | null; lon: number | null; energyKt: number }>;
  spectral?: boolean;
  showMagnetosphere?: boolean;
  zoomStepReq?: { dir: -1 | 1; nonce: number } | null;
  resetViewNonce?: number;
}

function getMoonOrbitParams(index: number, planetRadius: number) {
  const baseAngle = index * 2.1 + 0.6;
  const dist = planetRadius * (planetRadius > 1.5 ? 2.65 : 2.1) + index * 0.72;
  const tiltY = Math.sin(index * 1.3) * 0.14;
  const speed = 0.085 / (1 + index * 0.45);
  return { baseAngle, dist, tiltY, speed };
}

function getMoonOrbitPosition(
  index: number,
  planetRadius: number,
  elapsed: number,
): [number, number, number] {
  const { baseAngle, dist, tiltY, speed } = getMoonOrbitParams(index, planetRadius);
  const a = baseAngle + elapsed * speed;
  return [
    Math.cos(a) * dist,
    Math.sin(a) * dist * tiltY,
    Math.sin(a) * dist,
  ];
}

function DetailCameraFocus({
  planetSlug,
  planetRadius,
  isSaturn,
  moons,
  selectedMoonSlug,
  simTimeRef,
  zoomStepReq,
  resetViewNonce,
}: {
  planetSlug: string;
  planetRadius: number;
  isSaturn: boolean;
  moons: Moon[];
  selectedMoonSlug: string | null;
  simTimeRef: MutableRefObject<number>;
  zoomStepReq?: { dir: -1 | 1; nonce: number } | null;
  resetViewNonce?: number;
}) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const defaultCamY = isSaturn ? planetRadius * 1.45 : 0.65;
  const defaultCamZ = isSaturn ? planetRadius * 5.7 : planetRadius * 3.25;
  const targetGoal = useRef(new THREE.Vector3(0, 0, 0));
  const camGoal = useRef(new THREE.Vector3(0, defaultCamY, defaultCamZ));
  const transitioning = useRef(false);
  const prevMoonRef = useRef<string | null>(selectedMoonSlug);
  const prevPlanetRef = useRef<string>(planetSlug);
  const lastZoomNonceRef = useRef<number>(0);
  const lastResetNonceRef = useRef<number>(resetViewNonce ?? 0);

  const minDistance = selectedMoonSlug
    ? 0.45
    : isSaturn
      ? planetRadius * 2.15
      : planetRadius * 1.42;
  const maxDistance = selectedMoonSlug ? 9 : isSaturn ? 22 : 18;

  // Cancel scripted camera fly-to immediately if the user grabs or wheels the canvas
  useEffect(() => {
    const dom = gl.domElement;
    const cancelTransition = () => {
      transitioning.current = false;
    };
    dom.addEventListener('pointerdown', cancelTransition, { passive: true });
    dom.addEventListener('wheel', cancelTransition, { passive: true });
    return () => {
      dom.removeEventListener('pointerdown', cancelTransition);
      dom.removeEventListener('wheel', cancelTransition);
    };
  }, [gl]);

  // Fly camera only when moon selection, planet slug, or explicit reset changes (never override initial controls!)
  useEffect(() => {
    const moonChanged = prevMoonRef.current !== selectedMoonSlug;
    const planetChanged = prevPlanetRef.current !== planetSlug;
    const resetClicked = (resetViewNonce ?? 0) !== lastResetNonceRef.current;

    if (!moonChanged && !planetChanged && !resetClicked) return;

    prevMoonRef.current = selectedMoonSlug;
    prevPlanetRef.current = planetSlug;
    lastResetNonceRef.current = resetViewNonce ?? 0;

    if (!selectedMoonSlug) {
      targetGoal.current.set(0, 0, 0);
      camGoal.current.set(0, defaultCamY, defaultCamZ);
      transitioning.current = true;
      return;
    }
    const idx = moons.findIndex((m) => m.slug === selectedMoonSlug);
    if (idx === -1) return;
    const pos = getMoonOrbitPosition(idx, planetRadius, simTimeRef.current);
    targetGoal.current.set(...pos);
    camGoal.current.set(pos[0] + 0.7, pos[1] + 0.35, pos[2] + 1.1);
    transitioning.current = true;
  }, [selectedMoonSlug, planetSlug, resetViewNonce, moons, planetRadius, defaultCamY, defaultCamZ, simTimeRef]);

  // Apply explicit UI + / - zoom steps smoothly
  useEffect(() => {
    if (!zoomStepReq || zoomStepReq.nonce === lastZoomNonceRef.current || !controlsRef.current) return;
    lastZoomNonceRef.current = zoomStepReq.nonce;
    transitioning.current = false;

    const target = controlsRef.current.target;
    const offset = camera.position.clone().sub(target);
    const curDist = offset.length();
    const factor = zoomStepReq.dir > 0 ? 0.78 : 1.28;
    const nextDist = Math.max(minDistance, Math.min(maxDistance, curDist * factor));
    offset.normalize().multiplyScalar(nextDist);
    camera.position.copy(target).add(offset);
    controlsRef.current.update();
  }, [zoomStepReq, camera, minDistance, maxDistance]);

  useFrame((_, delta) => {
    if (!transitioning.current || !controlsRef.current) return;
    const alpha = reducedMotion ? 1 : 1 - Math.exp(-5.0 * Math.min(delta, 0.05));
    controlsRef.current.target.lerp(targetGoal.current, alpha);
    camera.position.lerp(camGoal.current, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(camGoal.current) < 0.04 &&
      controlsRef.current.target.distanceTo(targetGoal.current) < 0.02
    ) {
      transitioning.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableRotate
      enableZoom
      rotateSpeed={0.9}
      zoomSpeed={1.2}
      minDistance={minDistance}
      maxDistance={maxDistance}
      autoRotate={!reducedMotion && !selectedMoonSlug}
      autoRotateSpeed={0.35}
      enableDamping
      dampingFactor={0.07}
      onStart={() => {
        transitioning.current = false;
      }}
    />
  );
}

function OrbitingDetailMoon({
  moon,
  idx,
  planetRadius,
  moonTex,
  selected,
  simTimeRef,
  onSelectMoon,
}: {
  moon: Moon;
  idx: number;
  planetRadius: number;
  moonTex: THREE.Texture | null;
  selected: boolean;
  simTimeRef: MutableRefObject<number>;
  onSelectMoon: (slug: string | null) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { dist, tiltY } = useMemo(
    () => getMoonOrbitParams(idx, planetRadius),
    [idx, planetRadius],
  );
  const initialPos = useMemo(
    () => getMoonOrbitPosition(idx, planetRadius, 0),
    [idx, planetRadius],
  );
  const orbitLine = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      pts.push([Math.cos(a) * dist, Math.sin(a) * dist * tiltY, Math.sin(a) * dist]);
    }
    return pts;
  }, [dist, tiltY]);

  useFrame(() => {
    if (!groupRef.current) return;
    const [x, y, z] = getMoonOrbitPosition(idx, planetRadius, simTimeRef.current);
    groupRef.current.position.set(x, y, z);
  });

  const moonRadius = Math.max(0.08, Math.min(0.24, Math.pow(moon.radiusKm / 2600, 0.45) * 0.2));
  const tint =
    moon.slug === 'io'
      ? '#F2CE63'
      : moon.slug === 'titan'
        ? '#E7A652'
        : moon.slug === 'europa'
          ? '#ECE8DF'
          : '#EAECEF';

  return (
    <group>
      <Line
        points={orbitLine}
        color={selected ? '#FFB347' : '#8BA4C7'}
        lineWidth={0.6}
        transparent
        opacity={selected ? 0.35 : 0.12}
      />
      <group ref={groupRef} position={initialPos}>
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            onSelectMoon(moon.slug);
          }}
        >
          <sphereGeometry args={[moonRadius, 28, 28]} />
          <meshStandardMaterial
            key={moonTex ? 'moon-tex' : 'moon-solid'}
            map={moonTex ?? undefined}
            color={selected ? '#FFB347' : moonTex ? tint : '#C7C9D1'}
            roughness={0.84}
            emissive={selected ? '#FFB347' : moon.slug === 'io' ? '#5E2405' : '#000000'}
            emissiveIntensity={selected ? 0.35 : moon.slug === 'io' ? 0.16 : 0}
          />
        </mesh>
      </group>
    </group>
  );
}

function LiveISSMarker({
  planetRadius,
  issCoords,
}: {
  planetRadius: number;
  issCoords: { latitude: number; longitude: number };
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const reducedMotion = useStore((s) => s.reducedMotion);

  const { surfacePos, orbitPos } = useMemo(() => {
    const phi = ((90 - issCoords.latitude) * Math.PI) / 180;
    const theta = ((issCoords.longitude + 180) * Math.PI) / 180;
    const rSurf = planetRadius * 1.02;
    const rOrb = planetRadius * 1.15;
    const nx = -Math.cos(theta) * Math.sin(phi);
    const ny = Math.cos(phi);
    const nz = Math.sin(theta) * Math.sin(phi);
    return {
      surfacePos: [nx * rSurf, ny * rSurf, nz * rSurf] as [number, number, number],
      orbitPos: [nx * rOrb, ny * rOrb, nz * rOrb] as [number, number, number],
    };
  }, [planetRadius, issCoords.latitude, issCoords.longitude]);

  useFrame(({ clock }) => {
    if (!ringRef.current || reducedMotion) return;
    const pulse = 1 + Math.sin(clock.getElapsedTime() * 3.2) * 0.28;
    ringRef.current.scale.setScalar(pulse);
  });

  return (
    <group>
      <Line
        points={[surfacePos, orbitPos]}
        color="#38BDF8"
        lineWidth={1}
        transparent
        opacity={0.7}
      />
      <group position={orbitPos}>
        <mesh>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshBasicMaterial color="#38BDF8" />
        </mesh>
        <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.075, 0.095, 24]} />
          <meshBasicMaterial color="#7DD3FC" side={THREE.DoubleSide} transparent opacity={0.85} />
        </mesh>
      </group>
    </group>
  );
}

function MagnetosphereAndCoreOverlay({
  planet,
  planetRadius,
}: {
  planet: Planet;
  planetRadius: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const reducedMotion = useStore((s) => s.reducedMotion);

  const coreRatio =
    planet.slug === 'mercury'
      ? 0.85
      : planet.slug === 'jupiter' || planet.slug === 'saturn'
        ? 0.68
        : planet.slug === 'uranus' || planet.slug === 'neptune'
          ? 0.72
          : 0.52;

  const fieldColor =
    planet.slug === 'jupiter'
      ? '#FFB347'
      : planet.slug === 'saturn'
        ? '#FDE68A'
        : planet.slug === 'uranus' || planet.slug === 'neptune'
          ? '#38BDF8'
          : planet.slug === 'earth'
            ? '#4ADE80'
            : '#94A3B8';

  // Uranus (~59 deg) and Neptune (~47 deg) have famously off-axis magnetic dipoles
  const magTiltRad =
    planet.slug === 'uranus'
      ? (59 * Math.PI) / 180
      : planet.slug === 'neptune'
        ? (47 * Math.PI) / 180
        : ((planet.axialTiltDeg + 11) * Math.PI) / 180;

  const dipoleLoops = useMemo(() => {
    const loops: Array<Array<[number, number, number]>> = [];
    const shells = planet.slug === 'mars' || planet.slug === 'venus' ? [1.45] : [1.85, 2.55];
    const azimuthCount = 6;

    for (const L of shells) {
      for (let aIdx = 0; aIdx < azimuthCount; aIdx++) {
        const phi = (aIdx / azimuthCount) * Math.PI * 2;
        const pts: Array<[number, number, number]> = [];
        const steps = 36;
        for (let i = 0; i <= steps; i++) {
          const lat = -Math.PI * 0.44 + (i / steps) * (Math.PI * 0.88);
          const r = planetRadius * L * Math.cos(lat) * Math.cos(lat);
          const clampedR = Math.max(planetRadius * 0.92, r);
          const x = clampedR * Math.cos(lat) * Math.cos(phi);
          const y = clampedR * Math.sin(lat);
          const z = clampedR * Math.cos(lat) * Math.sin(phi);
          pts.push([x, y, z]);
        }
        loops.push(pts);
      }
    }
    return loops;
  }, [planet.slug, planetRadius]);

  useFrame((_, delta) => {
    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y += Math.min(delta, 0.05) * 0.14;
    }
  });

  return (
    <group ref={groupRef} rotation={[0, 0, magTiltRad]}>
      {/* Dipole magnetic field flux loops */}
      {dipoleLoops.map((pts, idx) => (
        <Line
          key={idx}
          points={pts}
          color={fieldColor}
          lineWidth={1.1}
          transparent
          opacity={planet.slug === 'mars' || planet.slug === 'venus' ? 0.25 : 0.48}
        />
      ))}

      {/* Interior dynamo / metallic core radius holographic x-ray lattice */}
      <mesh renderOrder={4}>
        <sphereGeometry args={[planetRadius * coreRatio, 24, 18]} />
        <meshBasicMaterial
          color="#FFB347"
          wireframe
          transparent
          opacity={0.14}
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function LiveFireballMarkers({
  planetRadius,
  fireballs,
}: {
  planetRadius: number;
  fireballs: Array<{ date: string; lat: number | null; lon: number | null; energyKt: number }>;
}) {
  const markers = useMemo(() => {
    return fireballs
      .filter(
        (f): f is { date: string; lat: number; lon: number; energyKt: number } =>
          f.lat !== null && f.lon !== null,
      )
      .slice(0, 12)
      .map((f) => {
        const phi = ((90 - f.lat) * Math.PI) / 180;
        const theta = ((f.lon + 180) * Math.PI) / 180;
        const nx = -Math.cos(theta) * Math.sin(phi);
        const ny = Math.cos(phi);
        const nz = Math.sin(theta) * Math.sin(phi);
        const rSurf = planetRadius * 1.006;
        const rPeak = planetRadius * (1.035 + Math.min(0.06, Math.log10(Math.max(0.1, f.energyKt) + 1) * 0.03));
        return {
          key: `${f.date}-${f.lat}-${f.lon}`,
          surf: [nx * rSurf, ny * rSurf, nz * rSurf] as [number, number, number],
          peak: [nx * rPeak, ny * rPeak, nz * rPeak] as [number, number, number],
        };
      });
  }, [planetRadius, fireballs]);

  if (markers.length === 0) return null;

  return (
    <group>
      {markers.map((m) => (
        <group key={m.key}>
          <Line points={[m.surf, m.peak]} color="#F97316" lineWidth={1.2} transparent opacity={0.85} />
          <mesh position={m.peak}>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshBasicMaterial color="#FBBF24" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function DetailSceneWorld({
  planet,
  moons,
  selectedMoonSlug,
  onSelectMoon,
  isSaturn,
  planetRadius,
  sunPos,
  issCoords,
  fireballs = [],
  spectral = false,
  showMagnetosphere = false,
  zoomStepReq,
  resetViewNonce,
}: PlanetDetailSceneProps & {
  isSaturn: boolean;
  planetRadius: number;
  sunPos: [number, number, number];
}) {
  const moonTex = useProgressiveTexture('/textures/2k_moon.jpg');
  const reducedMotion = useStore((s) => s.reducedMotion);
  const simTimeRef = useRef(0);

  useFrame((_, delta) => {
    if (!reducedMotion && !selectedMoonSlug) {
      simTimeRef.current += Math.min(delta, 0.05);
    }
  });

  return (
    <>
      <ambientLight intensity={0.025} />
      <directionalLight position={sunPos} intensity={3.2} color="#FFF6E8" />
      <Stars />

      <PlanetMesh
        planet={planet}
        position={[0, 0, 0]}
        radius={planetRadius}
        sunPosition={sunPos}
        lod="hero"
        spectral={spectral}
      />

      {showMagnetosphere && (
        <MagnetosphereAndCoreOverlay planet={planet} planetRadius={planetRadius} />
      )}

      {planet.slug === 'earth' && (
        <SpacecraftMesh
          kind="iss"
          orbitCenter={[0, 0, 0]}
          orbitRadius={planetRadius * 1.42}
          orbitSpeed={0.32}
          orbitTilt={0.88}
          scale={0.14}
          beaconColor="#7DD3FC"
        />
      )}
      {planet.slug === 'earth' && issCoords && (
        <LiveISSMarker planetRadius={planetRadius} issCoords={issCoords} />
      )}
      {planet.slug === 'earth' && fireballs.length > 0 && (
        <LiveFireballMarkers planetRadius={planetRadius} fireballs={fireballs} />
      )}
      {planet.slug === 'jupiter' && (
        <SpacecraftMesh
          kind="juno"
          orbitCenter={[0, 0, 0]}
          orbitRadius={planetRadius * 1.65}
          orbitSpeed={0.28}
          orbitTilt={1.38}
          scale={0.15}
          beaconColor="#70B5FF"
        />
      )}

      {moons.map((moon, idx) => (
        <OrbitingDetailMoon
          key={moon.slug}
          moon={moon}
          idx={idx}
          planetRadius={planetRadius}
          moonTex={moonTex}
          selected={selectedMoonSlug === moon.slug}
          simTimeRef={simTimeRef}
          onSelectMoon={onSelectMoon}
        />
      ))}

      <DetailCameraFocus
        planetSlug={planet.slug}
        planetRadius={planetRadius}
        isSaturn={isSaturn}
        moons={moons}
        selectedMoonSlug={selectedMoonSlug}
        simTimeRef={simTimeRef}
        zoomStepReq={zoomStepReq}
        resetViewNonce={resetViewNonce}
      />
      <PostProcessing />
    </>
  );
}

export default function PlanetDetailScene({
  planet,
  moons,
  selectedMoonSlug,
  onSelectMoon,
  sunAzimuthDeg = 140,
  issCoords = null,
  fireballs = [],
  spectral = false,
  showMagnetosphere = false,
  zoomStepReq = null,
  resetViewNonce = 0,
}: PlanetDetailSceneProps) {
  const isSaturn = planet.slug === 'saturn';
  const planetRadius = isSaturn ? 1.48 : 2.05;
  const sunPos = useMemo<[number, number, number]>(() => {
    const rad = (sunAzimuthDeg * Math.PI) / 180;
    return [Math.cos(rad) * 21.5, 4, Math.sin(rad) * 21.5];
  }, [sunAzimuthDeg]);

  return (
    <SceneCanvas
      cameraPosition={[
        0,
        isSaturn ? planetRadius * 1.45 : 0.65,
        isSaturn ? planetRadius * 5.7 : planetRadius * 3.25,
      ]}
      fov={42}
    >
      <DetailSceneWorld
        planet={planet}
        moons={moons}
        selectedMoonSlug={selectedMoonSlug}
        onSelectMoon={onSelectMoon}
        isSaturn={isSaturn}
        planetRadius={planetRadius}
        sunPos={sunPos}
        issCoords={issCoords}
        fireballs={fireballs}
        spectral={spectral}
        showMagnetosphere={showMagnetosphere}
        zoomStepReq={zoomStepReq}
        resetViewNonce={resetViewNonce}
      />
    </SceneCanvas>
  );
}
