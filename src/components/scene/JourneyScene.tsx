'use client';

import { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getPlanets } from '@/lib/data';
import { useStore, type PlanetSlug } from '@/stores/useStore';
import { preloadTexture } from '@/lib/hooks/useProgressiveTexture';
import Sun from './Sun';
import Stars from './Stars';
import PlanetMesh from './PlanetMesh';
import AsteroidBelt from './AsteroidBelt';
import Comet from './Comet';
import SpaceDust from './SpaceDust';
import PostProcessing from './PostProcessing';
import SceneCanvas from './SceneCanvas';
import SpacecraftMesh from './SpacecraftMesh';
import PlanetMoons from './PlanetMoons';
import MeteorShower from './MeteorShower';
import { KuiperBelt } from './KuiperBelt';

const planets = getPlanets();

// Fixed spatial waypoints spread along alternating Y & AZ so neighboring giants never photobomb behind a foreground limb
export const JOURNEY_WAYPOINTS: Record<string, { pos: [number, number, number]; radius: number; camOffset: [number, number, number] }> = {
  mercury: { pos: [20, -1.2, -8], radius: 0.78, camOffset: [-2.4, 0.8, 3.2] },
  venus: { pos: [38, 4.2, 16], radius: 1.24, camOffset: [-3.2, 1.0, 4.4] },
  earth: { pos: [58, -1.8, -24], radius: 1.36, camOffset: [-3.1, 1.0, 4.3] },
  mars: { pos: [78, 5.2, 26], radius: 0.96, camOffset: [-2.6, 0.9, 3.6] },
  jupiter: { pos: [128, -5.4, -40], radius: 3.6, camOffset: [-7.5, 2.2, 10.2] },
  saturn: { pos: [176, 4.6, 36], radius: 3.1, camOffset: [-6.4, 3.2, 9.2] },
  uranus: { pos: [224, -4.8, -48], radius: 1.95, camOffset: [-4.8, 2.0, 6.4] },
  neptune: { pos: [272, 3.8, 30], radius: 1.9, camOffset: [-4.6, 1.5, 6.2] },
};

const JOURNEY_WAYPOINT_ENTRIES = Object.entries(JOURNEY_WAYPOINTS).map(([slug, wp]) => ({
  slug,
  center: new THREE.Vector3(...wp.pos),
  minDist: wp.radius * 1.9 + 0.6,
}));

const STOPS = [
  { id: 'hero', t: 0.0, cam: [0, 0.35, 19.2] as const, look: [0, 1.95, 0] as const, slug: 'mercury' },
  { id: 'scale-reveal', t: 0.08, cam: [11.5, 1.8, 15.8] as const, look: [16.5, -0.8, -5] as const, slug: 'mercury' },
  { id: 'planet-mercury', t: 0.16, cam: [17.4, -0.7, -5.2] as const, look: [19.1, -1.2, -8.8] as const, slug: 'mercury' },
  { id: 'planet-venus', t: 0.24, cam: [34.8, 4.8, 12.2] as const, look: [36.8, 4.2, 17.0] as const, slug: 'venus' },
  { id: 'planet-earth', t: 0.32, cam: [53.8, -1.2, -20.2] as const, look: [56.2, -1.8, -25.6] as const, slug: 'earth' },
  { id: 'planet-mars', t: 0.40, cam: [75.0, 5.8, 22.4] as const, look: [76.62, 5.2, 26.82] as const, slug: 'mars' },
  { id: 'planet-jupiter', t: 0.48, cam: [118.2, -4.2, -31.2] as const, look: [124.2, -5.4, -44.5] as const, slug: 'jupiter' },
  { id: 'planet-saturn', t: 0.56, cam: [167.2, 7.7, 45.2] as const, look: [179.4, 4.6, 38.2] as const, slug: 'saturn' },
  { id: 'planet-uranus', t: 0.64, cam: [217.5, -3.6, -42.2] as const, look: [221.4, -4.8, -50.6] as const, slug: 'uranus' },
  { id: 'planet-neptune', t: 0.72, cam: [265.6, 4.7, 36.4] as const, look: [274.6, 3.8, 32.4] as const, slug: 'neptune' },
  { id: 'light-travel', t: 0.80, cam: [14, 24, 52] as const, look: [110, 0, 0] as const, slug: 'earth' },
  { id: 'beyond', t: 0.88, cam: [298, 6.5, -24] as const, look: [312, 2.2, -32] as const, slug: 'neptune' },
  { id: 'pale-blue-dot', t: 1.0, cam: [365, 22, -65] as const, look: [58, -1.8, -24] as const, slug: 'earth' },
];

function CameraRig() {
  const reducedMotion = useStore((s) => s.reducedMotion);
  const isMobile = useStore((s) => s.isMobile);
  const gyroEnabled = useStore((s) => s.gyroEnabled);
  const activePlanetIndex = useStore((s) => s.activePlanetIndex);
  const setCurrentPlanet = useStore((s) => s.setCurrentPlanet);

  const currentLook = useRef(new THREE.Vector3(0, 1.95, 0));
  const currentPos = useRef(new THREE.Vector3(0, 0.35, 19.2));
  const prevPos = useRef(new THREE.Vector3(0, 0.35, 19.2));
  const smoothFov = useRef(44);
  const pointerTarget = useRef({ x: 0, y: 0 });
  const pointerSmooth = useRef({ x: 0, y: 0 });
  const lastTelemetryEmit = useRef(0);
  const lastReticleEmit = useRef(0);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLook = useMemo(() => new THREE.Vector3(), []);
  const tmpPushRef = useRef(new THREE.Vector3());
  const tmpLookParallaxRef = useRef(new THREE.Vector3());
  const tmpProjRef = useRef(new THREE.Vector3());
  const stopThresholdsRef = useRef<number[]>(STOPS.map((s) => s.t));

  const { posCurve, lookCurve } = useMemo(() => {
    const pPts = STOPS.map((s) => new THREE.Vector3(...s.cam));
    const lPts = STOPS.map((s) => new THREE.Vector3(...s.look));
    return {
      posCurve: new THREE.CatmullRomCurve3(pPts, false, 'catmullrom', 0.45),
      lookCurve: new THREE.CatmullRomCurve3(lPts, false, 'catmullrom', 0.45),
    };
  }, []);

  // Measure actual DOM vertical scroll fractions of each section so planet framing matches page scroll 1:1
  useEffect(() => {
    const measureStops = () => {
      const root = document.getElementById('guided-tour-root');
      if (!root) return;
      const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight);
      const measured = STOPS.map((stop, idx) => {
        if (idx === 0) return 0;
        if (idx === STOPS.length - 1) return 1;
        const el = document.getElementById(stop.id);
        if (!el) return stop.t;
        const rect = el.getBoundingClientRect();
        const centerY = rect.top + window.scrollY + Math.min(rect.height, window.innerHeight) * 0.5 - window.innerHeight * 0.5;
        return Math.max(0.01, Math.min(0.99, centerY / maxScroll));
      });
      // Guarantee monotonic ordering
      for (let i = 1; i < measured.length; i++) {
        if (measured[i] <= measured[i - 1]) {
          measured[i] = Math.min(1, measured[i - 1] + 0.01);
        }
      }
      measured[measured.length - 1] = 1;
      stopThresholdsRef.current = measured;
    };

    const rafId = requestAnimationFrame(measureStops);
    window.addEventListener('resize', measureStops);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measureStops);
    };
  }, []);

  // Subtle cockpit mouse-look parallax & mobile gyroscope porthole
  useEffect(() => {
    if (reducedMotion) return;
    if (gyroEnabled) {
      const onOrient = (e: DeviceOrientationEvent) => {
        const g = typeof e.gamma === 'number' ? e.gamma : 0;
        const b = typeof e.beta === 'number' ? e.beta : 45;
        pointerTarget.current.x = Math.max(-1.2, Math.min(1.2, g / 32));
        pointerTarget.current.y = Math.max(-1.2, Math.min(1.2, (b - 45) / 32));
      };
      window.addEventListener('deviceorientation', onOrient, { passive: true });
      return () => window.removeEventListener('deviceorientation', onOrient);
    }
    if (isMobile) return;
    const onMove = (e: PointerEvent) => {
      pointerTarget.current.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerTarget.current.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    const onLeave = () => {
      pointerTarget.current.x = 0;
      pointerTarget.current.y = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, [reducedMotion, isMobile, gyroEnabled]);

  // Preload only the next planet texture cleanly
  useEffect(() => {
    const next = planets[(activePlanetIndex + 1) % planets.length];
    if (next) preloadTexture(next.textureMap, isMobile);
  }, [activePlanetIndex, isMobile]);

  useFrame((state, delta) => {
    const cam = state.camera;
    const t = Math.max(0, Math.min(1, useStore.getState().scrollProgress));
    const ts = stopThresholdsRef.current;

    // Map scroll progress t through measured section thresholds to uniform spline parameter u in [0, 1]
    let splineU = 0;
    const segments = STOPS.length - 1;
    if (t >= 1) {
      splineU = 1;
    } else if (t > 0) {
      for (let i = 0; i < segments; i++) {
        const a = ts[i];
        const b = ts[i + 1];
        if (t <= b || i === segments - 1) {
          const span = Math.max(0.0001, b - a);
          const local = Math.max(0, Math.min(1, (t - a) / span));
          // Slight smooth dwell easing around waypoints
          const eased = local * local * (3 - 2 * local);
          splineU = (i + eased) / segments;
          break;
        }
      }
    }

    posCurve.getPoint(splineU, tmpPos);
    lookCurve.getPoint(splineU, tmpLook);

    // Zero-allocation planet clip guard: ensure camera never comes inside any planet sphere
    for (let i = 0; i < JOURNEY_WAYPOINT_ENTRIES.length; i++) {
      const wp = JOURNEY_WAYPOINT_ENTRIES[i];
      const dist = tmpPos.distanceTo(wp.center);
      if (dist < wp.minDist) {
        tmpPushRef.current.copy(tmpPos).sub(wp.center).normalize().multiplyScalar(wp.minDist);
        tmpPos.copy(wp.center).add(tmpPushRef.current);
      }
    }

    const damp = reducedMotion ? 1 : 1 - Math.exp(-6.5 * Math.min(delta, 0.05));
    currentPos.current.lerp(tmpPos, damp);
    currentLook.current.lerp(tmpLook, damp);

    const dt = Math.max(0.008, Math.min(delta, 0.05));
    const speed = currentPos.current.distanceTo(prevPos.current) / dt;
    prevPos.current.copy(currentPos.current);

    if (!reducedMotion && cam instanceof THREE.PerspectiveCamera) {
      const targetFov = 44 + Math.min(8.5, speed * 0.14);
      smoothFov.current += (targetFov - smoothFov.current) * damp;
      if (Math.abs(cam.fov - smoothFov.current) > 0.04) {
        cam.fov = smoothFov.current;
        cam.updateProjectionMatrix();
      }
    }

    cam.position.copy(currentPos.current);
    // Apply subtle damped cockpit parallax from pointer or mobile gyroscope
    if (!reducedMotion && (!isMobile || gyroEnabled)) {
      const pDamp = 1 - Math.exp(-4.5 * Math.min(delta, 0.05));
      pointerSmooth.current.x += (pointerTarget.current.x - pointerSmooth.current.x) * pDamp;
      pointerSmooth.current.y += (pointerTarget.current.y - pointerSmooth.current.y) * pDamp;
      const mult = gyroEnabled ? 1.15 : 0.55;
      cam.position.x += pointerSmooth.current.x * mult;
      cam.position.y -= pointerSmooth.current.y * (mult * 0.7);
      tmpLookParallaxRef.current.set(
        currentLook.current.x + pointerSmooth.current.x * 0.25,
        currentLook.current.y - pointerSmooth.current.y * 0.18,
        currentLook.current.z,
      );
      cam.lookAt(tmpLookParallaxRef.current);
    } else {
      cam.lookAt(currentLook.current);
    }

    // Screen-projected 3D reticle coordinate for active planet (~30Hz throttled, zero Vector allocation)
    const now = performance.now();
    const activeSlug = useStore.getState().currentPlanet;
    if (now - lastReticleEmit.current > 32) {
      lastReticleEmit.current = now;
      const activeWp = JOURNEY_WAYPOINTS[activeSlug];
      if (activeWp) {
        tmpProjRef.current.set(activeWp.pos[0], activeWp.pos[1], activeWp.pos[2]).project(cam);
        const visible =
          tmpProjRef.current.z > -1 &&
          tmpProjRef.current.z < 1 &&
          Math.abs(tmpProjRef.current.x) <= 1.05 &&
          Math.abs(tmpProjRef.current.y) <= 1.05;
        window.dispatchEvent(
          new CustomEvent('scale:reticle', {
            detail: {
              slug: activeSlug,
              xPct: (tmpProjRef.current.x * 0.5 + 0.5) * 100,
              yPct: (-tmpProjRef.current.y * 0.5 + 0.5) * 100,
              visible,
            },
          }),
        );
      }
    }

    if (now - lastTelemetryEmit.current > 85) {
      lastTelemetryEmit.current = now;
      const au = Math.max(0, Math.min(40.5, Math.pow(Math.max(0, t), 1.75) * 40.5));
      const lightMin = (au * 149597870) / (299792 * 60);
      const wpPos = JOURNEY_WAYPOINTS[activeSlug]?.pos;
      let pan = 0;
      if (wpPos) {
        tmpProjRef.current.set(wpPos[0], wpPos[1], wpPos[2]).project(cam);
        pan = Math.max(-0.85, Math.min(0.85, tmpProjRef.current.x));
      }
      window.dispatchEvent(
        new CustomEvent('scale:telemetry', {
          detail: {
            au,
            lightMin,
            speedNorm: Math.min(1, speed / 45),
            pan,
          },
        }),
      );
    }

    // Sync nearest stop planet slug gently while scrolling
    if (t >= ts[1] && t <= ts[10]) {
      let closest = STOPS[2];
      let bestDiff = 99;
      for (let i = 2; i <= 9; i++) {
        const diff = Math.abs(t - ts[i]);
        if (diff < bestDiff) {
          bestDiff = diff;
          closest = STOPS[i];
        }
      }
      if (bestDiff < 0.055 && useStore.getState().currentPlanet !== closest.slug) {
        setCurrentPlanet(closest.slug as PlanetSlug);
      }
    }
  });

  return null;
}

/** Sunbeam + tiny Earth pixel highlight during the Pale Blue Dot finale */
function PaleBlueDotHighlight() {
  const active = useStore((s) => s.scrollProgress >= 0.85);
  const pixelMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rayMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(() => {
    if (!active) return;
    const p = useStore.getState().scrollProgress;
    const opacity = Math.min(1, Math.max(0, (p - 0.85) / 0.1)) * 0.65;
    if (pixelMatRef.current) pixelMatRef.current.opacity = opacity;
    if (rayMatRef.current) rayMatRef.current.opacity = opacity * 0.22;
  });

  if (!active) return null;

  return (
    <group position={JOURNEY_WAYPOINTS.earth.pos}>
      <mesh>
        <sphereGeometry args={[0.45, 16, 16]} />
        <meshBasicMaterial
          ref={pixelMatRef}
          color="#7FB5FF"
          transparent
          opacity={0.4}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Scattered sunlight ray across Voyager's lens */}
      <mesh rotation={[0, 0.6, 0.4]}>
        <planeGeometry args={[120, 0.35]} />
        <meshBasicMaterial
          ref={rayMatRef}
          color="#FFB347"
          transparent
          opacity={0.1}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

const JOURNEY_OCCLUDERS = planets.map((p) => ({
  pos: JOURNEY_WAYPOINTS[p.slug].pos,
  radius: JOURNEY_WAYPOINTS[p.slug].radius,
}));

export default function JourneyScene() {
  const isLoading = useStore((s) => s.isLoading);
  const noWebGLFallback = useStore((s) => s.noWebGLFallback);
  const textOnlyMode = useStore((s) => s.textOnlyMode);

  if (noWebGLFallback || textOnlyMode) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 pointer-events-none"
      style={{
        zIndex: 'var(--z-scene, 0)',
        opacity: isLoading ? 0 : 1,
        transition: 'opacity 0.9s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      aria-hidden="true"
    >
      <SceneCanvas cameraPosition={[0, 0.35, 19.2]} fov={44}>
        <ambientLight intensity={0.018} />
        <Sun scale={1.95} position={[0, -0.55, 0]} allowSpectralSwitch occluders={JOURNEY_OCCLUDERS} />
        <Stars />
        <SpaceDust />

        {planets.map((planet) => {
          const wp = JOURNEY_WAYPOINTS[planet.slug];
          return (
            <PlanetMesh
              key={planet.slug}
              planet={planet}
              position={wp.pos}
              radius={wp.radius}
              sunPosition={[0, 0, 0]}
              lod="hero"
              auroraKp={2.4}
            />
          );
        })}

        {/* Orbiting natural satellites & Saturn ring ice glints */}
        <PlanetMoons slug="earth" center={JOURNEY_WAYPOINTS.earth.pos} planetRadius={JOURNEY_WAYPOINTS.earth.radius} showOrbits={false} />
        <PlanetMoons slug="mars" center={JOURNEY_WAYPOINTS.mars.pos} planetRadius={JOURNEY_WAYPOINTS.mars.radius} showOrbits={false} />
        <PlanetMoons slug="jupiter" center={JOURNEY_WAYPOINTS.jupiter.pos} planetRadius={JOURNEY_WAYPOINTS.jupiter.radius} showOrbits={false} />
        <PlanetMoons slug="saturn" center={JOURNEY_WAYPOINTS.saturn.pos} planetRadius={JOURNEY_WAYPOINTS.saturn.radius} showOrbits={false} ringSparkles />

        {/* Robotic fleet along the solar arc */}
        <SpacecraftMesh
          kind="parker"
          position={[4.85, 1.1, 3.5]}
          pointAt={[0, 0, 0]}
          scale={0.3}
          beaconColor="#FF9E44"
        />
        <SpacecraftMesh
          kind="iss"
          orbitCenter={JOURNEY_WAYPOINTS.earth.pos}
          orbitRadius={1.96}
          orbitSpeed={0.34}
          orbitTilt={0.78}
          scale={0.14}
          beaconColor="#7DD3FC"
        />
        <SpacecraftMesh
          kind="jwst"
          position={[
            JOURNEY_WAYPOINTS.earth.pos[0] + 3.4,
            JOURNEY_WAYPOINTS.earth.pos[1] - 1.0,
            JOURNEY_WAYPOINTS.earth.pos[2] - 2.5,
          ]}
          pointAt={[0, 0, 0]}
          scale={0.28}
          beaconColor="#F6C453"
        />
        <SpacecraftMesh
          kind="juno"
          orbitCenter={JOURNEY_WAYPOINTS.jupiter.pos}
          orbitRadius={5.2}
          orbitSpeed={0.22}
          orbitTilt={1.38}
          scale={0.22}
          beaconColor="#70B5FF"
        />
        <SpacecraftMesh
          kind="newhorizons"
          position={[304, 4.1, -29]}
          pointAt={JOURNEY_WAYPOINTS.earth.pos}
          scale={0.42}
          beaconColor="#B5C7FF"
        />
        <SpacecraftMesh
          kind="voyager"
          position={[357, 19.8, -60]}
          pointAt={JOURNEY_WAYPOINTS.earth.pos}
          scale={0.55}
          beaconColor="#FFD166"
        />

        {/* Belts, dual-tail comets & subtle shooting meteor streaks */}
        <AsteroidBelt scaleMode="visual" count={520} />
        <KuiperBelt scaleMode="visual" count={420} />
        <MeteorShower center={[24, 0.5, -2]} spread={24} count={12} scale={0.75} />
        <MeteorShower center={JOURNEY_WAYPOINTS.earth.pos} spread={6.5} count={7} scale={0.3} />

        <Comet
          position={[16, 4.2, 20]}
          sunPosition={[0, 0, 0]}
          velocityDir={[-0.72, 0.18, 0.66]}
          scale={0.9}
        />
        <Comet
          position={[104, 3.0, -16]}
          sunPosition={[0, 0, 0]}
          velocityDir={[0.68, -0.08, 0.72]}
          scale={1.05}
          bilobed
        />
        <Comet
          position={[310, 2.2, -30]}
          sunPosition={[0, 0, 0]}
          velocityDir={[0.45, 0.14, 0.88]}
          scale={1.55}
        />

        <PaleBlueDotHighlight />
        <CameraRig />
        <PostProcessing />
      </SceneCanvas>
    </div>
  );
}
