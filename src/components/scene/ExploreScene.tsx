'use client';

import { useMemo, useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getPlanets } from '@/lib/data';
import {
  JPL_ORBITAL_ELEMENTS,
  PLUTO_ELEMENTS,
  computePlanetPositionAU,
  computeOrbitPathAU,
  mapPositionAUToScene,
  mapOrbitRadiusToScene,
  mapPlanetRadiusToScene,
  mapSunRadiusToScene,
  distanceBetweenAU,
  type OrbitalElements,
} from '@/lib/astronomy/orbital';
import type { SbdbSummary } from '@/app/api/sbdb/route';
import { propagateTleState } from '@/lib/astronomy/tle';
import { useStore, type PlanetSlug } from '@/stores/useStore';
import type { Vec3 } from '@/lib/types';
import SceneCanvas from './SceneCanvas';
import Sun from './Sun';
import Stars from './Stars';
import PlanetMesh from './PlanetMesh';
import PlanetMoons from './PlanetMoons';
import AsteroidBelt from './AsteroidBelt';
import Comet, { COMET_DEFS } from './Comet';
import SpacecraftMesh, { SPACECRAFT_SPECS, type SpacecraftSpec } from './SpacecraftMesh';
import MeteorShower from './MeteorShower';
import { KuiperBelt, JupiterTrojans, HeliopauseShell } from './KuiperBelt';
import PostProcessing from './PostProcessing';

const planets = getPlanets();

export interface ExploreLayers {
  moons: boolean;
  spacecraft: boolean;
  comets: boolean;
  belts: boolean;
  labels: boolean;
  compass: boolean;
  skyGrid: boolean;
}

export interface HohmannMetrics {
  deltaVKms: number;
  transitDays: number;
  transferAU: number;
  requiredPhaseDeg: number;
  currentPhaseDeg: number;
  windowDeltaDeg: number;
  isOptimalWindow: boolean;
}

const AU_KM_CONST = 149_597_870.7;
const MU_SUN_KM3_S2 = 1.3271244e11;

function wrapSignedDeg(deg: number): number {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

export function computeHohmannMetrics(
  fromSlug: PlanetSlug,
  toSlug: PlanetSlug,
  dateObj: Date = new Date(),
): HohmannMetrics | null {
  const el1 = JPL_ORBITAL_ELEMENTS.find((e) => e.slug === fromSlug);
  const el2 = JPL_ORBITAL_ELEMENTS.find((e) => e.slug === toSlug);
  if (!el1 || !el2 || fromSlug === toSlug) return null;
  const r1Km = el1.a0 * AU_KM_CONST;
  const r2Km = el2.a0 * AU_KM_CONST;
  const aTransKm = (r1Km + r2Km) * 0.5;
  const v1 = Math.sqrt(MU_SUN_KM3_S2 / r1Km);
  const v2 = Math.sqrt(MU_SUN_KM3_S2 / r2Km);
  const dv1 = Math.abs(v1 * (Math.sqrt((2 * r2Km) / (r1Km + r2Km)) - 1));
  const dv2 = Math.abs(v2 * (1 - Math.sqrt((2 * r1Km) / (r1Km + r2Km))));
  const halfPeriodSec = Math.PI * Math.sqrt(Math.pow(aTransKm, 3) / MU_SUN_KM3_S2);
  const transitDays = halfPeriodSec / 86400;

  // Synodic launch-window phase geometry
  const p1 = computePlanetPositionAU(el1, dateObj);
  const p2 = computePlanetPositionAU(el2, dateObj);
  const targetPeriodDays = 365.256 * Math.pow(el2.a0, 1.5);
  const targetMeanMotionDegPerDay = 360 / targetPeriodDays;
  const requiredPhaseDeg = wrapSignedDeg(180 - targetMeanMotionDegPerDay * transitDays);
  const currentPhaseDeg = wrapSignedDeg(p2.longitudeDeg - p1.longitudeDeg);
  const windowDeltaDeg = Math.abs(wrapSignedDeg(currentPhaseDeg - requiredPhaseDeg));

  return {
    deltaVKms: dv1 + dv2,
    transitDays,
    transferAU: (el1.a0 + el2.a0) * 0.5,
    requiredPhaseDeg,
    currentPhaseDeg,
    windowDeltaDeg,
    isOptimalWindow: windowDeltaDeg <= 14,
  };
}

export function findNextLaunchWindowMs(
  fromSlug: PlanetSlug,
  toSlug: PlanetSlug,
  startMs: number,
): number | null {
  const el1 = JPL_ORBITAL_ELEMENTS.find((e) => e.slug === fromSlug);
  const el2 = JPL_ORBITAL_ELEMENTS.find((e) => e.slug === toSlug);
  if (!el1 || !el2 || fromSlug === toSlug) return null;

  const dayMs = 86_400_000;
  let bestMs = startMs;
  let bestDelta = 999;
  // Scan up to 900 days (covers Earth-Mars 780-day synodic cycle and all faster inner/outer pairs)
  for (let d = 1; d <= 900; d += 2) {
    const candidateMs = startMs + d * dayMs;
    const m = computeHohmannMetrics(fromSlug, toSlug, new Date(candidateMs));
    if (m && m.windowDeltaDeg < bestDelta) {
      bestDelta = m.windowDeltaDeg;
      bestMs = candidateMs;
      if (bestDelta < 1.2) break;
    }
  }
  return bestMs;
}

export interface InspectableTarget {
  id: string;
  kind: 'spacecraft' | 'comet' | 'dwarf' | 'neo';
  title: string;
  subtitle: string;
  metricA: string;
  metricB: string;
  summary: string;
  accent: string;
  scenePos: Vec3;
}

export interface LightPingResult {
  fromLabel: string;
  toLabel: string;
  distanceAU: number;
  lightSeconds: number;
}

export interface SatelliteTleInput {
  name: string;
  noradId: number;
  line1: string;
  line2: string;
}

const AUTOPILOT_STOPS: PlanetSlug[] = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'neptune'];

function ExploreRig({
  focusSlug,
  customFocus,
  autopilot,
  onStopAutopilot,
}: {
  focusSlug: PlanetSlug | null;
  customFocus: { key: string; pos: Vec3; distance: number } | null;
  autopilot: boolean;
  onStopAutopilot: () => void;
}) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const scaleMode = useStore((s) => s.scaleMode);
  const isTimePaused = useStore((s) => s.isTimePaused);
  const timeSpeed = useStore((s) => s.timeSpeed);
  const setCurrentDateMs = useStore((s) => s.setCurrentDateMs);
  const setCurrentPlanet = useStore((s) => s.setCurrentPlanet);
  const reducedMotion = useStore((s) => s.reducedMotion);

  const smoothTarget = useRef(new THREE.Vector3(0, 0, 0));
  const lastFocus = useRef<string | null>(null);
  const lastCustomKey = useRef<string | null>(null);
  const lastScale = useRef(scaleMode);
  const movingCam = useRef(false);
  const camGoal = useRef(new THREE.Vector3(0, 48, 82));
  const autoTimer = useRef(0);
  const autoIdxRef = useRef(-1);
  const pendingDeltaMsRef = useRef(0);
  const lastDateCommitRef = useRef(0);

  useEffect(() => {
    const dom = gl.domElement;
    const stopCam = () => {
      movingCam.current = false;
      if (autopilot) onStopAutopilot();
    };
    dom.addEventListener('pointerdown', stopCam, { passive: true });
    dom.addEventListener('wheel', stopCam, { passive: true });
    return () => {
      dom.removeEventListener('pointerdown', stopCam);
      dom.removeEventListener('wheel', stopCam);
    };
  }, [gl, autopilot, onStopAutopilot]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const liveDateMs = useStore.getState().currentDateMs;
    if (!isTimePaused && !reducedMotion) {
      pendingDeltaMsRef.current += delta * timeSpeed * 1000;
      const now = performance.now();
      const minCommitMs = timeSpeed <= 1 ? 250 : 48;
      if (now - lastDateCommitRef.current >= minCommitMs) {
        lastDateCommitRef.current = now;
        const advance = pendingDeltaMsRef.current;
        pendingDeltaMsRef.current = 0;
        setCurrentDateMs(liveDateMs + advance);
      }
    }

    if (!controlsRef.current) return;

    if (autopilot && !reducedMotion) {
      autoTimer.current += dt;
      const stopIdx = Math.floor(autoTimer.current / 5.5) % AUTOPILOT_STOPS.length;
      const slug = AUTOPILOT_STOPS[stopIdx];
      const el = JPL_ORBITAL_ELEMENTS.find((e) => e.slug === slug);
      if (el) {
        if (autoIdxRef.current !== stopIdx) {
          autoIdxRef.current = stopIdx;
          setCurrentPlanet(slug);
        }
        const ephem = computePlanetPositionAU(el, new Date(liveDateMs));
        const pos = mapPositionAUToScene(ephem.positionAU, scaleMode);
        const r = mapPlanetRadiusToScene(el.radiusKm, scaleMode);
        const offset = Math.max(4.8, r * 5.0);
        const sweep = autoTimer.current * 0.24;
        smoothTarget.current.set(...pos);
        camGoal.current.set(
          pos[0] + Math.cos(sweep) * offset,
          pos[1] + offset * 0.42,
          pos[2] + Math.sin(sweep) * offset,
        );
        const alpha = 1 - Math.exp(-1.9 * dt);
        controlsRef.current.target.lerp(smoothTarget.current, alpha);
        camera.position.lerp(camGoal.current, alpha);
        controlsRef.current.update();
      }
      return;
    }
    autoIdxRef.current = -1;

    if (customFocus && lastCustomKey.current !== customFocus.key) {
      lastCustomKey.current = customFocus.key;
      lastFocus.current = null;
      const [x, y, z] = customFocus.pos;
      const d = customFocus.distance;
      smoothTarget.current.set(x, y, z);
      camGoal.current.set(x + d, y + d * 0.42, z + d);
      movingCam.current = true;
    } else if (
      focusSlug &&
      !customFocus &&
      (lastFocus.current !== focusSlug || lastScale.current !== scaleMode)
    ) {
      lastCustomKey.current = null;
      lastFocus.current = focusSlug;
      lastScale.current = scaleMode;
      const el = JPL_ORBITAL_ELEMENTS.find((e) => e.slug === focusSlug);
      if (el) {
        const ephem = computePlanetPositionAU(el, new Date(liveDateMs));
        const pos = mapPositionAUToScene(ephem.positionAU, scaleMode);
        const r = mapPlanetRadiusToScene(el.radiusKm, scaleMode);
        smoothTarget.current.set(...pos);
        const offset = Math.max(4.5, r * 5.2);
        camGoal.current.set(pos[0] + offset, pos[1] + offset * 0.45, pos[2] + offset);
        movingCam.current = true;
      }
    }

    if (movingCam.current) {
      const alpha = reducedMotion ? 1 : 1 - Math.exp(-4.5 * dt);
      controlsRef.current.target.lerp(smoothTarget.current, alpha);
      camera.position.lerp(camGoal.current, alpha);
      controlsRef.current.update();
      if (camera.position.distanceTo(camGoal.current) < 0.25) {
        movingCam.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      rotateSpeed={0.9}
      zoomSpeed={1.2}
      minDistance={1.2}
      maxDistance={3400}
      onStart={() => {
        movingCam.current = false;
        if (autopilot) onStopAutopilot();
      }}
    />
  );
}

function HohmannTransferArc({
  fromSlug,
  toSlug,
  dateObj,
  scaleMode,
}: {
  fromSlug: PlanetSlug;
  toSlug: PlanetSlug;
  dateObj: Date;
  scaleMode: 'visual' | 'trueDistance' | 'trueSize';
}) {
  const craftRef = useRef<THREE.Mesh>(null);
  const reducedMotion = useStore((s) => s.reducedMotion);

  const { points, curveVectors, targetAtArrival, isOptimal } = useMemo(() => {
    const el1 = JPL_ORBITAL_ELEMENTS.find((e) => e.slug === fromSlug);
    const el2 = JPL_ORBITAL_ELEMENTS.find((e) => e.slug === toSlug);
    if (!el1 || !el2 || fromSlug === toSlug) {
      return {
        points: [] as Vec3[],
        curveVectors: [] as THREE.Vector3[],
        targetAtArrival: null as Vec3 | null,
        isOptimal: false,
      };
    }
    const p1 = computePlanetPositionAU(el1, dateObj);
    const startAngle = Math.atan2(p1.positionAU[2], p1.positionAU[0]);
    const r1 = el1.a0;
    const r2 = el2.a0;
    const a = (r1 + r2) * 0.5;
    const e = Math.abs(r2 - r1) / (r1 + r2);
    const sign = r1 <= r2 ? 1 : -1;

    const pts: Vec3[] = [];
    const vecs: THREE.Vector3[] = [];
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const phi = (i / steps) * Math.PI;
      const rAU = (a * (1 - e * e)) / (1 + sign * e * Math.cos(phi));
      const theta = startAngle + phi;
      const posAU: Vec3 = [Math.cos(theta) * rAU, 0, Math.sin(theta) * rAU];
      const mapped = mapPositionAUToScene(posAU, scaleMode);
      pts.push(mapped);
      vecs.push(new THREE.Vector3(mapped[0], mapped[1], mapped[2]));
    }

    const metrics = computeHohmannMetrics(fromSlug, toSlug, dateObj);
    const arrivalDate = new Date(dateObj.getTime() + (metrics?.transitDays ?? 200) * 86_400_000);
    const p2Arrival = computePlanetPositionAU(el2, arrivalDate);
    const targetArrivalScene = mapPositionAUToScene(p2Arrival.positionAU, scaleMode);

    return {
      points: pts,
      curveVectors: vecs,
      targetAtArrival: targetArrivalScene,
      isOptimal: Boolean(metrics?.isOptimalWindow),
    };
  }, [fromSlug, toSlug, dateObj, scaleMode]);

  useFrame(({ clock }) => {
    if (!craftRef.current || curveVectors.length < 2) return;
    const u = reducedMotion ? 0.5 : (clock.getElapsedTime() * 0.22) % 1;
    const f = u * (curveVectors.length - 1);
    const i0 = Math.floor(f);
    const i1 = Math.min(curveVectors.length - 1, i0 + 1);
    craftRef.current.position.lerpVectors(curveVectors[i0], curveVectors[i1], f - i0);
  });

  if (points.length < 2) return null;
  const arrival = points[points.length - 1];
  const arcColor = isOptimal ? '#4ADE80' : '#38BDF8';
  const craftColor = isOptimal ? '#86EFAC' : '#7DD3FC';

  return (
    <group>
      <Line
        points={points}
        color={arcColor}
        lineWidth={isOptimal ? 2.2 : 1.8}
        transparent
        opacity={0.86}
        dashed
        dashSize={1.1}
        gapSize={0.55}
      />
      <mesh position={arrival}>
        <ringGeometry args={[0.38, 0.52, 24]} />
        <meshBasicMaterial color={arcColor} side={THREE.DoubleSide} transparent opacity={0.85} />
      </mesh>
      {targetAtArrival && (
        <mesh position={targetAtArrival} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.52, 0.72, 24]} />
          <meshBasicMaterial color="#FFB347" side={THREE.DoubleSide} transparent opacity={0.75} />
        </mesh>
      )}
      <mesh ref={craftRef} position={points[0]}>
        <sphereGeometry args={[0.32, 14, 14]} />
        <meshBasicMaterial color={craftColor} toneMapped={false} />
      </mesh>
    </group>
  );
}

function SceneLabelSprite({
  text,
  position,
  color = '#F1F2F4',
  pill = true,
  scale = 1,
}: {
  text: string;
  position: Vec3;
  color?: string;
  pill?: boolean;
  scale?: number;
}) {
  const { tex, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const padX = 22;
    const h = 52;
    const ctx = canvas.getContext('2d');
    let textW = text.length * 16;
    if (ctx) {
      ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
      textW = Math.ceil(ctx.measureText(text).width);
    }
    const w = Math.max(96, textW + padX * 2);
    canvas.width = w;
    canvas.height = h;
    if (ctx) {
      ctx.clearRect(0, 0, w, h);
      if (pill) {
        ctx.fillStyle = 'rgba(5, 6, 10, 0.85)';
        ctx.beginPath();
        ctx.roundRect(1.5, 1.5, w - 3, h - 3, (h - 3) / 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2 + 1);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return { tex: texture, aspect: w / h };
  }, [text, color, pill]);

  useEffect(() => () => tex.dispose(), [tex]);

  const spriteH = 0.88 * scale;
  return (
    <sprite position={position} scale={[spriteH * aspect, spriteH, 1]} raycast={() => null}>
      <spriteMaterial map={tex} transparent depthTest={false} sizeAttenuation />
    </sprite>
  );
}

function EclipticCompassRing({ scaleMode }: { scaleMode: 'visual' | 'trueDistance' | 'trueSize' }) {
  const radius = mapOrbitRadiusToScene(33.5, scaleMode);
  const { circle, ticks } = useMemo(() => {
    const pts: Vec3[] = [];
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * Math.PI * 2;
      pts.push([Math.cos(a) * radius, 0, Math.sin(a) * radius]);
    }
    const labels: { pos: Vec3; label: string; line: [Vec3, Vec3] }[] = [];
    const cardinalNames: Record<number, string> = {
      0: '0° γ Equinox',
      90: '90°',
      180: '180°',
      270: '270°',
    };
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      const inner = radius * (deg % 90 === 0 ? 0.94 : 0.97);
      const outer = radius * 1.02;
      labels.push({
        pos: [Math.cos(rad) * (radius * 1.07), 0.3, Math.sin(rad) * (radius * 1.07)],
        label: cardinalNames[deg] ?? '',
        line: [
          [Math.cos(rad) * inner, 0, Math.sin(rad) * inner],
          [Math.cos(rad) * outer, 0, Math.sin(rad) * outer],
        ],
      });
    }
    return { circle: pts, ticks: labels };
  }, [radius]);

  return (
    <group>
      <Line points={circle} color="#8A8F98" lineWidth={0.75} transparent opacity={0.28} />
      {ticks.map((t, idx) => (
        <group key={idx}>
          <Line points={t.line} color="#8A8F98" lineWidth={0.85} transparent opacity={0.35} />
          {t.label && (
            <SceneLabelSprite
              text={t.label}
              position={t.pos}
              color="#8A8F98"
              pill={false}
              scale={1.45}
            />
          )}
        </group>
      ))}
    </group>
  );
}

function GravitySlingshotProbe({
  nonce,
  earthPos,
  jupiterPos,
  bodies,
}: {
  nonce: number;
  earthPos: Vec3;
  jupiterPos: Vec3;
  bodies: Array<{ name: string; pos: Vec3; massFactor: number; minR: number }>;
}) {
  const probeRef = useRef<THREE.Mesh>(null);
  const trailLineRef = useRef<THREE.Line | null>(null);
  const posRef = useRef(new THREE.Vector3(...earthPos));
  const velRef = useRef(new THREE.Vector3(0, 0, 0));
  const peakSpeedRef = useRef(0);
  const lastEmitRef = useRef(0);
  const trailPts = useMemo(() => {
    const arr = new Float32Array(120 * 3);
    for (let i = 0; i < 120; i++) {
      arr[i * 3] = earthPos[0];
      arr[i * 3 + 1] = earthPos[1];
      arr[i * 3 + 2] = earthPos[2];
    }
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce]);
  const trailGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(trailPts, 3));
    return geo;
  }, [trailPts]);

  useEffect(() => () => trailGeo.dispose(), [trailGeo]);

  useEffect(() => {
    // Launch tangential outward from Earth aimed toward Jupiter's gravity well
    const start = new THREE.Vector3(...earthPos);
    const jup = new THREE.Vector3(...jupiterPos);
    const dir = jup.sub(start);
    if (dir.lengthSq() < 0.01) dir.set(1, 0, 0);
    dir.normalize();
    // Slight lead angle so probe grazes Jupiter's well cleanly
    const tangent = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(0.32);
    posRef.current.copy(start).addScaledVector(dir, 1.4);
    velRef.current.copy(dir).add(tangent).normalize().multiplyScalar(11.5);
    peakSpeedRef.current = 11.5;
  }, [nonce, earthPos, jupiterPos]);

  useFrame((_, delta) => {
    const dt = Math.min(0.035, delta);
    const p = posRef.current;
    const v = velRef.current;

    // Symplectic Euler under Sun + planetary N-body gravity
    const rSunSq = Math.max(4, p.lengthSq());
    const rSun = Math.sqrt(rSunSq);
    p.addScaledVector(v, dt * 0.5);
    v.addScaledVector(p, (-260 / (rSunSq * rSun)) * dt);

    let nearestName = 'Sun';
    let nearestDist = rSun;

    for (const b of bodies) {
      const dx = b.pos[0] - p.x;
      const dy = b.pos[1] - p.y;
      const dz = b.pos[2] - p.z;
      const dSq = Math.max(b.minR * b.minR * 1.4, dx * dx + dy * dy + dz * dz);
      const d = Math.sqrt(dSq);
      if (d < nearestDist) {
        nearestDist = d;
        nearestName = b.name;
      }
      const accel = (b.massFactor * dt) / (dSq * d);
      v.x += dx * accel;
      v.y += dy * accel;
      v.z += dz * accel;
    }
    p.addScaledVector(v, dt * 0.5);

    const speed = v.length();
    if (speed > peakSpeedRef.current) peakSpeedRef.current = speed;

    if (probeRef.current) probeRef.current.position.copy(p);

    // Shift trail buffer back
    const attr = trailGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    arr.copyWithin(0, 3);
    arr[(120 - 1) * 3] = p.x;
    arr[(120 - 1) * 3 + 1] = p.y;
    arr[(120 - 1) * 3 + 2] = p.z;
    attr.needsUpdate = true;

    const now = performance.now();
    if (now - lastEmitRef.current > 120) {
      lastEmitRef.current = now;
      window.dispatchEvent(
        new CustomEvent('scale:slingshot', {
          detail: {
            speedKms: speed * 3.1,
            peakKms: peakSpeedRef.current * 3.1,
            nearestName,
          },
        }),
      );
    }
  });

  const lineObj = useMemo(() => {
    const mat = new THREE.LineBasicMaterial({ color: '#F472B6', transparent: true, opacity: 0.85 });
    return new THREE.Line(trailGeo, mat);
  }, [trailGeo]);

  useEffect(() => () => (lineObj.material as THREE.Material).dispose(), [lineObj]);

  return (
    <group>
      <primitive ref={trailLineRef} object={lineObj} />
      <mesh ref={probeRef} position={earthPos}>
        <sphereGeometry args={[0.28, 12, 12]} />
        <meshBasicMaterial color="#F9A8D4" toneMapped={false} />
      </mesh>
    </group>
  );
}

function SignalEchoWave({
  fromPos,
  toPos,
  nonce,
}: {
  fromPos: Vec3;
  toPos: Vec3;
  nonce: number;
}) {
  const pulseRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0);
  const fromVec = useMemo(() => new THREE.Vector3(...fromPos), [fromPos]);
  const toVec = useMemo(() => new THREE.Vector3(...toPos), [toPos]);

  useEffect(() => {
    progressRef.current = 0;
  }, [nonce]);

  useFrame((_, delta) => {
    progressRef.current = (progressRef.current + Math.min(delta, 0.05) * 0.35) % 1;
    const p = progressRef.current;
    if (pulseRef.current) {
      pulseRef.current.position.lerpVectors(fromVec, toVec, p);
    }
    if (ringRef.current) {
      ringRef.current.position.lerpVectors(fromVec, toVec, p);
      ringRef.current.scale.setScalar(0.8 + Math.sin(p * Math.PI) * 1.4);
    }
  });

  return (
    <group>
      <Line points={[fromPos, toPos]} color="#FFB347" lineWidth={1.6} transparent opacity={0.68} />
      <mesh ref={pulseRef} position={fromPos}>
        <sphereGeometry args={[0.32, 14, 14]} />
        <meshBasicMaterial color="#FFF3D1" toneMapped={false} />
      </mesh>
      <mesh ref={ringRef} position={fromPos} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.58, 24]} />
        <meshBasicMaterial color="#FFB347" side={THREE.DoubleSide} transparent opacity={0.75} />
      </mesh>
    </group>
  );
}

function DsnTelemetryBeams({
  earthPos,
  targets,
}: {
  earthPos: Vec3;
  targets: Array<{ id: string; pos: Vec3 }>;
}) {
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const earthVec = useMemo(() => new THREE.Vector3(...earthPos), [earthPos]);
  const targetVecs = useMemo(() => targets.map((t) => new THREE.Vector3(...t.pos)), [targets]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    targetVecs.forEach((tv, idx) => {
      const m = pulseRefs.current[idx];
      if (!m) return;
      const phase = reducedMotion ? 0.5 : (t * 0.42 + idx * 0.23) % 1;
      m.position.lerpVectors(earthVec, tv, phase);
    });
  });

  return (
    <group>
      {targets.map((tgt, idx) => (
        <group key={tgt.id}>
          <Line
            points={[earthPos, tgt.pos]}
            color="#22D3EE"
            lineWidth={1.1}
            transparent
            opacity={0.38}
            dashed
            dashSize={0.75}
            gapSize={0.65}
          />
          <mesh
            ref={(el) => {
              pulseRefs.current[idx] = el;
            }}
            position={earthPos}
          >
            <sphereGeometry args={[0.2, 10, 10]} />
            <meshBasicMaterial color="#67E8F9" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function PhotonPingBeam({ fromPos, toPos }: { fromPos: Vec3; toPos: Vec3 }) {
  const pulseRef = useRef<THREE.Mesh>(null);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const fromVec = useMemo(() => new THREE.Vector3(...fromPos), [fromPos]);
  const toVec = useMemo(() => new THREE.Vector3(...toPos), [toPos]);

  useFrame((state) => {
    if (!pulseRef.current) return;
    if (reducedMotion) {
      pulseRef.current.position.lerpVectors(fromVec, toVec, 0.5);
      return;
    }
    const p = (state.clock.elapsedTime * 0.65) % 1;
    pulseRef.current.position.lerpVectors(fromVec, toVec, p);
  });

  return (
    <group>
      <Line
        points={[fromPos, toPos]}
        color="#FFB347"
        lineWidth={1.6}
        transparent
        opacity={0.78}
        dashed
        dashSize={0.9}
        gapSize={0.45}
      />
      <mesh ref={pulseRef} position={fromPos}>
        <sphereGeometry args={[0.28, 14, 14]} />
        <meshBasicMaterial color="#FFF4D6" toneMapped={false} />
      </mesh>
    </group>
  );
}

function makeSpacecraftTarget(spec: SpacecraftSpec, pos: Vec3): InspectableTarget {
  return {
    id: spec.id,
    kind: 'spacecraft',
    title: spec.name,
    subtitle: `${spec.agency} · ${spec.launched}`,
    metricA: spec.distanceLabel,
    metricB: spec.speedKms,
    summary: spec.summary,
    accent: spec.accent,
    scenePos: pos,
  };
}

function AnimatedExploreWorld({
  hoveredSlug,
  setHoveredSlug,
  onSelectPlanet,
  onSelectObject,
  layers,
  auroraKp,
  neoCount,
  satellites,
  pingPair,
  measureMode,
  onPickMeasureNode,
  flyTargetReq,
  onResolveFlyTarget,
  transferPair,
  alignmentSlugs,
  dsnActive,
  signalEcho,
  slingshotNonce,
  sbdbOrbit = null,
  fireballs = [],
}: {
  hoveredSlug: string | null;
  setHoveredSlug: (slug: string | null) => void;
  onSelectPlanet: (slug: PlanetSlug) => void;
  onSelectObject: (obj: InspectableTarget) => void;
  layers: ExploreLayers;
  auroraKp: number;
  neoCount: number;
  satellites: SatelliteTleInput[];
  pingPair: { fromId: string | null; toId: string | null };
  measureMode: boolean;
  onPickMeasureNode: (node: {
    id: string;
    label: string;
    posAU: Vec3;
    scenePos: Vec3;
  }) => void;
  flyTargetReq: { id: string; nonce: number } | null;
  onResolveFlyTarget: (obj: InspectableTarget) => void;
  transferPair: { fromSlug: PlanetSlug; toSlug: PlanetSlug } | null;
  alignmentSlugs?: PlanetSlug[] | null;
  dsnActive?: boolean;
  signalEcho?: { text: string; targetSlug: PlanetSlug; nonce: number } | null;
  slingshotNonce?: number | null;
  sbdbOrbit?: SbdbSummary | null;
  fireballs?: Array<{ date: string; lat: number | null; lon: number | null; energyKt: number }>;
}) {
  const scaleMode = useStore((s) => s.scaleMode);
  const currentDateMs = useStore((s) => s.currentDateMs);
  const currentPlanet = useStore((s) => s.currentPlanet);
  const reducedMotion = useStore((s) => s.reducedMotion);

  const dateObj = useMemo(() => new Date(currentDateMs), [currentDateMs]);
  const sunScaleRef = useRef(mapSunRadiusToScene(scaleMode));
  const [sunScale, setSunScale] = useState(() => mapSunRadiusToScene(scaleMode));

  const orbits = useMemo(() => {
    const epochRef = new Date(2026, 0, 1);
    return JPL_ORBITAL_ELEMENTS.map((el) => {
      const ptsAU = computeOrbitPathAU(el, epochRef, 140);
      const ptsScene = ptsAU.map((p) => mapPositionAUToScene(p, scaleMode));
      return { slug: el.slug, name: el.name, color: el.color, pts: ptsScene };
    });
  }, [scaleMode]);

  const plutoOrbit = useMemo(() => {
    const ptsAU = computeOrbitPathAU(PLUTO_ELEMENTS, new Date(2026, 0, 1), 160);
    return ptsAU.map((p) => mapPositionAUToScene(p, scaleMode));
  }, [scaleMode]);

  const plutoPos = useMemo(() => {
    const eph = computePlanetPositionAU(PLUTO_ELEMENTS, dateObj);
    return { posAU: eph.positionAU, scenePos: mapPositionAUToScene(eph.positionAU, scaleMode) };
  }, [dateObj, scaleMode]);

  const planetPositions = useMemo(() => {
    return planets.map((planet) => {
      const el = JPL_ORBITAL_ELEMENTS.find((e) => e.slug === planet.slug)!;
      const ephem = computePlanetPositionAU(el, dateObj);
      const scenePos = mapPositionAUToScene(ephem.positionAU, scaleMode);
      const sceneRadius = mapPlanetRadiusToScene(planet.radiusKm, scaleMode);
      return {
        planet,
        posAU: ephem.positionAU,
        scenePos,
        sceneRadius,
        distanceAU: ephem.distanceAU,
      };
    });
  }, [dateObj, scaleMode]);

  const earthEntry = planetPositions.find((p) => p.planet.slug === 'earth') ?? planetPositions[2];
  const jupiterEntry = planetPositions.find((p) => p.planet.slug === 'jupiter') ?? planetPositions[4];

  const craftPositions = useMemo(() => {
    const rParker = mapOrbitRadiusToScene(0.28, scaleMode);
    const rVoyager1 = mapOrbitRadiusToScene(126, scaleMode);
    const rVoyager2 = mapOrbitRadiusToScene(108, scaleMode);
    const rNewHorizons = mapOrbitRadiusToScene(56, scaleMode);

    const earthDir = new THREE.Vector3(...earthEntry.scenePos).normalize();
    const jwstPos: Vec3 = [
      earthEntry.scenePos[0] + earthDir.x * Math.max(2.1, earthEntry.sceneRadius * 2.2),
      earthEntry.scenePos[1] + 0.55,
      earthEntry.scenePos[2] + earthDir.z * Math.max(2.1, earthEntry.sceneRadius * 2.2),
    ];

    const issPos: Vec3 = [
      earthEntry.scenePos[0] + Math.max(1.15, earthEntry.sceneRadius * 1.48),
      earthEntry.scenePos[1],
      earthEntry.scenePos[2],
    ];
    const junoPos: Vec3 = [
      jupiterEntry.scenePos[0] + Math.max(2.1, jupiterEntry.sceneRadius * 1.72),
      jupiterEntry.scenePos[1],
      jupiterEntry.scenePos[2],
    ];

    return {
      parker: [rParker * 0.85, 0.7, -rParker * 0.52] as Vec3,
      iss: issPos,
      jwst: jwstPos,
      juno: junoPos,
      voyager1: [rVoyager1 * 0.64, 18, -rVoyager1 * 0.76] as Vec3,
      voyager2: [-rVoyager2 * 0.72, -14, rVoyager2 * 0.68] as Vec3,
      newhorizons: [rNewHorizons * 0.9, 5, rNewHorizons * 0.42] as Vec3,
    };
  }, [scaleMode, earthEntry, jupiterEntry]);

  const halleyEph = useMemo(
    () => computePlanetPositionAU(COMET_DEFS.halley.elements!, dateObj),
    [dateObj],
  );
  const halleyScenePos = useMemo(
    () => mapPositionAUToScene(halleyEph.positionAU, scaleMode),
    [halleyEph, scaleMode],
  );
  const churyumovEph = useMemo(
    () => computePlanetPositionAU(COMET_DEFS.churyumov.elements!, dateObj),
    [dateObj],
  );
  const churyumovScenePos = useMemo(
    () => mapPositionAUToScene(churyumovEph.positionAU, scaleMode),
    [churyumovEph, scaleMode],
  );

  // Live Keplerian-propagated TLE orbit rings & active satellite markers around Earth
  const tleTracks = useMemo(() => {
    const issTle = satellites.find((s) => s.noradId === 25544);
    const cssTle = satellites.find((s) => s.noradId === 48274);
    const hstTle = satellites.find((s) => s.noradId === 20580) ?? satellites[0];
    return {
      iss: propagateTleState(issTle?.line1, issTle?.line2, currentDateMs, Math.max(1.15, earthEntry.sceneRadius * 1.48)),
      css: propagateTleState(cssTle?.line1, cssTle?.line2, currentDateMs, Math.max(1.09, earthEntry.sceneRadius * 1.41)),
      hst: propagateTleState(hstTle?.line1, hstTle?.line2, currentDateMs, Math.max(1.32, earthEntry.sceneRadius * 1.66)),
      issName: issTle?.name ?? 'ISS (ZARYA)',
      cssName: cssTle?.name ?? 'CSS (TIANGONG)',
      hstName: hstTle?.name ?? 'HST (Hubble)',
    };
  }, [satellites, earthEntry.sceneRadius, currentDateMs]);

  // Custom SBDB Keplerian orbit & live small-body marker (Bennu, Apophis, Ceres, Halley, Sentry NEOs)
  const sbdbComputed = useMemo(() => {
    if (!sbdbOrbit?.semiMajorAxisAU) return null;
    const a0 = Number.parseFloat(sbdbOrbit.semiMajorAxisAU);
    const e0 = Math.min(0.96, Math.max(0, Number.parseFloat(sbdbOrbit.eccentricity ?? '0.15') || 0.15));
    if (!Number.isFinite(a0) || a0 <= 0) return null;
    const i0 = Number.parseFloat(sbdbOrbit.inclinationDeg ?? '6') || 6;
    const omega0 = Number.parseFloat(sbdbOrbit.ascendingNodeDeg ?? '48') || 48;
    const argP = Number.parseFloat(sbdbOrbit.argPeriapsisDeg ?? '75') || 75;
    const perY = Number.parseFloat(sbdbOrbit.orbitalPeriodYears ?? String(Math.pow(a0, 1.5))) || Math.pow(a0, 1.5);
    const elements: OrbitalElements = {
      slug: `sbdb-${sbdbOrbit.designation}`,
      name: sbdbOrbit.fullname,
      color: '#F97316',
      a0,
      aDot: 0,
      e0,
      eDot: 0,
      i0,
      iDot: 0,
      l0: omega0 + argP + 35,
      lDot: 36000 / Math.max(0.2, perY),
      wBar0: omega0 + argP,
      wBarDot: 0,
      omega0,
      omegaDot: 0,
      radiusKm: (Number.parseFloat(sbdbOrbit.diameterKm ?? '1') || 1) * 0.5,
    };
    const pathAU = computeOrbitPathAU(elements, new Date(2026, 0, 1), 180);
    const ptsScene = pathAU.map((p) => mapPositionAUToScene(p, scaleMode));
    const eph = computePlanetPositionAU(elements, dateObj);
    const posScene = mapPositionAUToScene(eph.positionAU, scaleMode);
    return {
      elements,
      ptsScene,
      posAU: eph.positionAU,
      posScene,
      distanceAU: eph.distanceAU,
    };
  }, [sbdbOrbit, scaleMode, dateObj]);

  // Earth CNEOS Fireball pins mapped onto Earth's sphere in ExploreScene
  const earthFireballPins = useMemo(() => {
    return fireballs
      .filter(
        (f): f is { date: string; lat: number; lon: number; energyKt: number } =>
          f.lat !== null && f.lon !== null,
      )
      .slice(0, 10)
      .map((f) => {
        const phi = ((90 - f.lat) * Math.PI) / 180;
        const theta = ((f.lon + 180) * Math.PI) / 180;
        const r = earthEntry.sceneRadius * 1.07;
        return {
          key: `${f.date}-${f.lat}-${f.lon}`,
          pos: [
            -Math.cos(theta) * Math.sin(phi) * r,
            Math.cos(phi) * r,
            Math.sin(theta) * Math.sin(phi) * r,
          ] as Vec3,
        };
      });
  }, [fireballs, earthEntry.sceneRadius]);

  // Resolve target-jump requests from UI buttons (e.g. clicking "Voyager 1" or "Halley" pill)
  const lastHandledNonce = useRef(-1);
  useEffect(() => {
    if (!flyTargetReq || flyTargetReq.nonce === lastHandledNonce.current) return;
    lastHandledNonce.current = flyTargetReq.nonce;
    const id = flyTargetReq.id;
    if (id === 'pluto') {
      onResolveFlyTarget({
        id: 'pluto',
        kind: 'dwarf',
        title: 'Pluto (Dwarf Planet)',
        subtitle: 'Kuiper Belt · 17.1° inclination',
        metricA: '39.48 AU semi-major axis',
        metricB: '247.9 Earth years',
        summary: 'Nitrogen-glacier dwarf world in an eccentric 17° inclined Kuiper resonance orbit.',
        accent: '#C9B8E8',
        scenePos: plutoPos.scenePos,
      });
    } else if (id === 'halley') {
      onResolveFlyTarget({
        id: 'halley',
        kind: 'comet',
        title: COMET_DEFS.halley.name,
        subtitle: 'Halley-type Periodic Comet',
        metricA: `${COMET_DEFS.halley.perihelionAU} – ${COMET_DEFS.halley.aphelionAU}`,
        metricB: COMET_DEFS.halley.periodYears,
        summary: COMET_DEFS.halley.summary,
        accent: COMET_DEFS.halley.accent,
        scenePos: halleyScenePos,
      });
    } else if (id === 'churyumov') {
      onResolveFlyTarget({
        id: 'churyumov',
        kind: 'comet',
        title: COMET_DEFS.churyumov.name,
        subtitle: 'Jupiter-family Bilobed Comet',
        metricA: `${COMET_DEFS.churyumov.perihelionAU} – ${COMET_DEFS.churyumov.aphelionAU}`,
        metricB: COMET_DEFS.churyumov.periodYears,
        summary: COMET_DEFS.churyumov.summary,
        accent: COMET_DEFS.churyumov.accent,
        scenePos: churyumovScenePos,
      });
    } else if (id === 'sbdb' && sbdbOrbit && sbdbComputed) {
      onResolveFlyTarget({
        id: `sbdb-${sbdbOrbit.designation}`,
        kind: 'comet',
        title: sbdbOrbit.fullname,
        subtitle: `${sbdbOrbit.orbitClass}${sbdbOrbit.pha ? ' · Potentially Hazardous' : ''}`,
        metricA: `${sbdbOrbit.semiMajorAxisAU ?? '—'} AU semi-major · e=${sbdbOrbit.eccentricity ?? '—'}`,
        metricB: `${sbdbOrbit.orbitalPeriodYears ?? '—'} yr · inc ${sbdbOrbit.inclinationDeg ?? '—'}°`,
        summary: `NASA JPL SBDB Keplerian orbit (${sbdbComputed.distanceAU.toFixed(3)} AU from Sun at selected date).`,
        accent: '#F97316',
        scenePos: sbdbComputed.posScene,
      });
    } else if (id in SPACECRAFT_SPECS && id in craftPositions) {
      const spec = SPACECRAFT_SPECS[id];
      const pos = craftPositions[id as keyof typeof craftPositions];
      onResolveFlyTarget(makeSpacecraftTarget(spec, pos));
    }
  }, [flyTargetReq, craftPositions, halleyScenePos, churyumovScenePos, plutoPos, sbdbOrbit, sbdbComputed, onResolveFlyTarget]);

  const neoMarkers = useMemo(() => {
    const count = Math.min(6, Math.max(2, neoCount));
    const ex = earthEntry.scenePos[0];
    const ey = earthEntry.scenePos[1];
    const ez = earthEntry.scenePos[2];
    const spread = Math.max(2.6, earthEntry.sceneRadius * 3.8);
    return Array.from({ length: count }, (_, idx) => {
      const a = idx * 1.45 + 0.4;
      const dist = spread + idx * 0.85;
      return [ex + Math.cos(a) * dist, ey + Math.sin(idx * 2.1) * 0.65, ez + Math.sin(a) * dist] as Vec3;
    });
  }, [earthEntry, neoCount]);

  // Lookup positions for photon beam ping
  const resolveNodePos = (id: string | null): Vec3 | null => {
    if (!id) return null;
    if (id === 'sun') return [0, 0, 0];
    if (id === 'pluto') return plutoPos.scenePos;
    if (id === 'halley') return halleyScenePos;
    const pMatch = planetPositions.find((p) => p.planet.slug === id);
    if (pMatch) return pMatch.scenePos;
    if (id in craftPositions) return craftPositions[id as keyof typeof craftPositions];
    return null;
  };

  const pingFromPos = resolveNodePos(pingPair.fromId);
  const pingToPos = resolveNodePos(pingPair.toId);

  useFrame((_, delta) => {
    const targetSun = mapSunRadiusToScene(scaleMode);
    if (Math.abs(sunScaleRef.current - targetSun) > 0.01) {
      const alpha = reducedMotion ? 1 : 1 - Math.exp(-5 * Math.min(delta, 0.05));
      sunScaleRef.current += (targetSun - sunScaleRef.current) * alpha;
      setSunScale(sunScaleRef.current);
    }
  });

  const craftScale = scaleMode === 'trueDistance' ? 0.8 : 0.48;
  const sunOccluders = useMemo(
    () => planetPositions.map((p) => ({ pos: p.scenePos, radius: p.sceneRadius })),
    [planetPositions],
  );
  const dsnTargets = useMemo(
    () =>
      dsnActive
        ? [
            { id: 'parker', pos: craftPositions.parker },
            { id: 'jwst', pos: craftPositions.jwst },
            { id: 'juno', pos: craftPositions.juno },
            { id: 'newhorizons', pos: craftPositions.newhorizons },
            { id: 'voyager1', pos: craftPositions.voyager1 },
            { id: 'voyager2', pos: craftPositions.voyager2 },
          ]
        : [],
    [dsnActive, craftPositions],
  );

  const signalTargetEntry = signalEcho
    ? planetPositions.find((p) => p.planet.slug === signalEcho.targetSlug)
    : null;
  const slingshotBodies = useMemo(
    () =>
      planetPositions.map((p) => ({
        name: p.planet.name,
        pos: p.scenePos,
        massFactor: Math.max(0.8, (p.planet.massKg / 5.9722e24) * 0.42),
        minR: Math.max(0.5, p.sceneRadius),
      })),
    [planetPositions],
  );

  return (
    <>
      <group
        onClick={
          measureMode
            ? (e) => {
                e.stopPropagation();
                onPickMeasureNode({ id: 'sun', label: 'Sun', posAU: [0, 0, 0], scenePos: [0, 0, 0] });
              }
            : undefined
        }
      >
        <Sun scale={sunScale} position={[0, 0, 0]} occluders={sunOccluders} />
      </group>

      {/* Live Deep Space Network telemetry pulses from Earth */}
      {dsnActive && dsnTargets.length > 0 && (
        <DsnTelemetryBeams earthPos={earthEntry.scenePos} targets={dsnTargets} />
      )}

      {/* Active photon beam between measured bodies */}
      {pingFromPos && pingToPos && <PhotonPingBeam fromPos={pingFromPos} toPos={pingToPos} />}

      {/* Deep-Space Signal Echo transmission */}
      {signalEcho && signalTargetEntry && (
        <SignalEchoWave
          fromPos={earthEntry.scenePos}
          toPos={signalTargetEntry.scenePos}
          nonce={signalEcho.nonce}
        />
      )}

      {/* N-Body Gravity Slingshot Sandbox Probe */}
      {typeof slingshotNonce === 'number' && slingshotNonce > 0 && (
        <GravitySlingshotProbe
          nonce={slingshotNonce}
          earthPos={earthEntry.scenePos}
          jupiterPos={jupiterEntry.scenePos}
          bodies={slingshotBodies}
        />
      )}

      {/* Hohmann Transfer Ellipse */}
      {transferPair && (
        <HohmannTransferArc
          fromSlug={transferPair.fromSlug}
          toSlug={transferPair.toSlug}
          dateObj={dateObj}
          scaleMode={scaleMode}
        />
      )}

      {/* Ecliptic Degree Compass Ring */}
      {layers.compass && <EclipticCompassRing scaleMode={scaleMode} />}

      {/* Syzygy / Planetary Alignment Rays */}
      {alignmentSlugs && alignmentSlugs.length > 0 && (
        <group>
          {alignmentSlugs.map((slug) => {
            const match = planetPositions.find((p) => p.planet.slug === slug);
            if (!match) return null;
            return (
              <Line
                key={`align-${slug}`}
                points={[[0, 0, 0], match.scenePos]}
                color="#FFB347"
                lineWidth={1.35}
                dashed
                dashSize={0.85}
                gapSize={0.5}
                transparent
                opacity={0.78}
              />
            );
          })}
        </group>
      )}

      {/* Elliptical JPL Orbit Lines */}
      {orbits.map((orb) => {
        const isHovered = hoveredSlug === orb.slug;
        const isCurrent = currentPlanet === orb.slug;
        return (
          <group key={orb.slug}>
            <Line
              points={orb.pts}
              color={isHovered || isCurrent ? orb.color : '#FFFFFF'}
              lineWidth={isHovered ? 2.2 : isCurrent ? 1.5 : 0.8}
              transparent
              opacity={isHovered ? 0.9 : isCurrent ? 0.55 : 0.18}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredSlug(orb.slug);
              }}
              onPointerOut={() => setHoveredSlug(null)}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPlanet(orb.slug as PlanetSlug);
              }}
            />
          </group>
        );
      })}

      {/* Pluto Inclined (17 deg) Dwarf Planet Orbit */}
      {layers.belts && (
        <group>
          <Line
            points={plutoOrbit}
            color="#B8A9C9"
            lineWidth={0.75}
            transparent
            opacity={hoveredSlug === 'Pluto' ? 0.72 : 0.16}
            dashed
            dashSize={1.2}
            gapSize={0.8}
          />
          <mesh
            position={plutoPos.scenePos}
            onClick={(e) => {
              e.stopPropagation();
              if (measureMode) {
                onPickMeasureNode({
                  id: 'pluto',
                  label: 'Pluto',
                  posAU: plutoPos.posAU,
                  scenePos: plutoPos.scenePos,
                });
                return;
              }
              onSelectObject({
                id: 'pluto',
                kind: 'dwarf',
                title: 'Pluto (Dwarf Planet)',
                subtitle: 'Kuiper Belt · 17.1° inclination',
                metricA: '39.48 AU semi-major axis',
                metricB: '247.9 Earth years',
                summary:
                  'Nitrogen-glacier dwarf world in an eccentric 17° inclined Kuiper resonance orbit with Charon.',
                accent: '#C9B8E8',
                scenePos: plutoPos.scenePos,
              });
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              setHoveredSlug('Pluto');
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'default';
              setHoveredSlug(null);
            }}
          >
            <sphereGeometry args={[Math.max(0.18, mapPlanetRadiusToScene(1188, scaleMode)), 20, 20]} />
            <meshStandardMaterial color="#D6C8B8" emissive="#2C2520" emissiveIntensity={0.28} roughness={0.86} />
          </mesh>
          {layers.labels && hoveredSlug === 'Pluto' && (
            <SceneLabelSprite
              text="Pluto"
              position={[plutoPos.scenePos[0], plutoPos.scenePos[1] + 0.9, plutoPos.scenePos[2]]}
              color="#D6C8B8"
            />
          )}
        </group>
      )}

      {/* 8 Planets + Moons + Live TLE Earth Orbital Rings */}
      {planetPositions.map(({ planet, posAU, scenePos, sceneRadius }) => {
        const isHovered = hoveredSlug === planet.slug;
        const isMeasured = pingPair.fromId === planet.slug || pingPair.toId === planet.slug;
        return (
          <group key={planet.slug}>
            <PlanetMesh
              planet={planet}
              position={scenePos}
              radius={sceneRadius}
              sunPosition={[0, 0, 0]}
              lod="medium"
              auroraKp={planet.slug === 'earth' ? auroraKp : undefined}
              onClick={() => {
                if (measureMode) {
                  onPickMeasureNode({
                    id: planet.slug,
                    label: planet.name,
                    posAU,
                    scenePos,
                  });
                  return;
                }
                onSelectPlanet(planet.slug as PlanetSlug);
              }}
              onPointerOver={() => setHoveredSlug(planet.slug)}
              onPointerOut={() => setHoveredSlug(null)}
            />
            {planet.slug === 'earth' && layers.spacecraft && (
              <group position={scenePos}>
                <Line
                  points={tleTracks.iss.ringPts}
                  color="#7DD3FC"
                  lineWidth={0.7}
                  transparent
                  opacity={0.34}
                />
                <mesh
                  position={tleTracks.iss.pos}
                  onPointerOver={() => setHoveredSlug(`${tleTracks.issName} (${tleTracks.iss.lat.toFixed(1)}°, ${tleTracks.iss.lon.toFixed(1)}°)`)}
                  onPointerOut={() => setHoveredSlug(null)}
                >
                  <sphereGeometry args={[0.045, 10, 10]} />
                  <meshBasicMaterial color="#7DD3FC" />
                </mesh>
                <Line
                  points={tleTracks.css.ringPts}
                  color="#F472B6"
                  lineWidth={0.65}
                  transparent
                  opacity={0.3}
                />
                <mesh
                  position={tleTracks.css.pos}
                  onPointerOver={() => setHoveredSlug(`${tleTracks.cssName} (${tleTracks.css.lat.toFixed(1)}°, ${tleTracks.css.lon.toFixed(1)}°)`)}
                  onPointerOut={() => setHoveredSlug(null)}
                >
                  <sphereGeometry args={[0.04, 10, 10]} />
                  <meshBasicMaterial color="#F472B6" />
                </mesh>
                <Line
                  points={tleTracks.hst.ringPts}
                  color="#FCD34D"
                  lineWidth={0.6}
                  transparent
                  opacity={0.26}
                  dashed
                  dashSize={0.2}
                  gapSize={0.14}
                />
                <mesh
                  position={tleTracks.hst.pos}
                  onPointerOver={() => setHoveredSlug(`${tleTracks.hstName} (${tleTracks.hst.lat.toFixed(1)}°, ${tleTracks.hst.lon.toFixed(1)}°)`)}
                  onPointerOut={() => setHoveredSlug(null)}
                >
                  <sphereGeometry args={[0.04, 10, 10]} />
                  <meshBasicMaterial color="#FCD34D" />
                </mesh>
                {earthFireballPins.map((pin) => (
                  <mesh key={pin.key} position={pin.pos}>
                    <sphereGeometry args={[0.04, 8, 8]} />
                    <meshBasicMaterial color="#F97316" />
                  </mesh>
                ))}
              </group>
            )}
            {layers.moons && (
              <PlanetMoons
                slug={planet.slug as PlanetSlug}
                center={scenePos}
                planetRadius={sceneRadius}
                axialTiltDeg={planet.axialTiltDeg}
                dateMs={currentDateMs}
                showOrbits={isHovered || currentPlanet === planet.slug}
                ringSparkles={planet.slug === 'saturn'}
              />
            )}
            {layers.labels && (isHovered || currentPlanet === planet.slug || isMeasured) && (
              <SceneLabelSprite
                text={planet.name}
                position={[scenePos[0], scenePos[1] + sceneRadius + 1.1, scenePos[2]]}
                scale={Math.max(1, sceneRadius * 0.65)}
              />
            )}
          </group>
        );
      })}

      {/* Robotic Spacecraft & Orbital Labs */}
      {layers.spacecraft && (
        <group>
          <SpacecraftMesh
            kind="parker"
            position={craftPositions.parker}
            pointAt={[0, 0, 0]}
            scale={craftScale}
            beaconColor="#FF9E44"
            onHoverChange={(h) => setHoveredSlug(h ? 'Parker Solar Probe' : null)}
            onSelect={() => {
              if (measureMode) {
                onPickMeasureNode({
                  id: 'parker',
                  label: 'Parker Solar Probe',
                  posAU: [0.24, 0, -0.15],
                  scenePos: craftPositions.parker,
                });
                return;
              }
              onSelectObject(makeSpacecraftTarget(SPACECRAFT_SPECS.parker, craftPositions.parker));
            }}
          />
          <SpacecraftMesh
            kind="iss"
            orbitCenter={earthEntry.scenePos}
            orbitRadius={Math.max(1.15, earthEntry.sceneRadius * 1.48)}
            orbitSpeed={0.34}
            orbitTilt={0.85}
            scale={Math.max(0.1, earthEntry.sceneRadius * 0.13)}
            beaconColor="#7DD3FC"
            onHoverChange={(h) => setHoveredSlug(h ? 'ISS (Orbiting Earth)' : null)}
            onSelect={() => {
              if (measureMode) {
                onPickMeasureNode({
                  id: 'iss',
                  label: 'ISS',
                  posAU: earthEntry.posAU,
                  scenePos: craftPositions.iss,
                });
                return;
              }
              onSelectObject(makeSpacecraftTarget(SPACECRAFT_SPECS.iss, craftPositions.iss));
            }}
          />
          <SpacecraftMesh
            kind="jwst"
            position={craftPositions.jwst}
            pointAt={[0, 0, 0]}
            scale={craftScale * 0.85}
            beaconColor="#F6C453"
            onHoverChange={(h) => setHoveredSlug(h ? 'James Webb (L2)' : null)}
            onSelect={() => {
              if (measureMode) {
                onPickMeasureNode({
                  id: 'jwst',
                  label: 'JWST (L2)',
                  posAU: [earthEntry.posAU[0] * 1.01, earthEntry.posAU[1], earthEntry.posAU[2] * 1.01],
                  scenePos: craftPositions.jwst,
                });
                return;
              }
              onSelectObject(makeSpacecraftTarget(SPACECRAFT_SPECS.jwst, craftPositions.jwst));
            }}
          />
          <SpacecraftMesh
            kind="juno"
            orbitCenter={jupiterEntry.scenePos}
            orbitRadius={Math.max(2.1, jupiterEntry.sceneRadius * 1.72)}
            orbitSpeed={0.22}
            orbitTilt={1.36}
            scale={Math.max(0.14, jupiterEntry.sceneRadius * 0.08)}
            beaconColor="#70B5FF"
            onHoverChange={(h) => setHoveredSlug(h ? 'Juno (Jupiter Polar Orbit)' : null)}
            onSelect={() => {
              if (measureMode) {
                onPickMeasureNode({
                  id: 'juno',
                  label: 'Juno',
                  posAU: jupiterEntry.posAU,
                  scenePos: craftPositions.juno,
                });
                return;
              }
              onSelectObject(makeSpacecraftTarget(SPACECRAFT_SPECS.juno, craftPositions.juno));
            }}
          />
          <SpacecraftMesh
            kind="newhorizons"
            position={craftPositions.newhorizons}
            pointAt={earthEntry.scenePos}
            scale={craftScale * 1.1}
            beaconColor="#B5C7FF"
            onHoverChange={(h) => setHoveredSlug(h ? 'New Horizons' : null)}
            onSelect={() => {
              if (measureMode) {
                onPickMeasureNode({
                  id: 'newhorizons',
                  label: 'New Horizons',
                  posAU: [50.4, 0, 23.5],
                  scenePos: craftPositions.newhorizons,
                });
                return;
              }
              onSelectObject(
                makeSpacecraftTarget(SPACECRAFT_SPECS.newhorizons, craftPositions.newhorizons),
              );
            }}
          />
          <SpacecraftMesh
            kind="voyager"
            position={craftPositions.voyager1}
            pointAt={earthEntry.scenePos}
            scale={craftScale * 1.35}
            beaconColor="#FFD166"
            onHoverChange={(h) => setHoveredSlug(h ? 'Voyager 1' : null)}
            onSelect={() => {
              if (measureMode) {
                onPickMeasureNode({
                  id: 'voyager1',
                  label: 'Voyager 1',
                  posAU: [106, 20, -126],
                  scenePos: craftPositions.voyager1,
                });
                return;
              }
              onSelectObject(makeSpacecraftTarget(SPACECRAFT_SPECS.voyager1, craftPositions.voyager1));
            }}
          />
          <SpacecraftMesh
            kind="voyager"
            position={craftPositions.voyager2}
            pointAt={earthEntry.scenePos}
            scale={craftScale * 1.35}
            beaconColor="#90E0EF"
            onHoverChange={(h) => setHoveredSlug(h ? 'Voyager 2' : null)}
            onSelect={() => {
              if (measureMode) {
                onPickMeasureNode({
                  id: 'voyager2',
                  label: 'Voyager 2',
                  posAU: [-99, -18, 93],
                  scenePos: craftPositions.voyager2,
                });
                return;
              }
              onSelectObject(makeSpacecraftTarget(SPACECRAFT_SPECS.voyager2, craftPositions.voyager2));
            }}
          />
        </group>
      )}

      {/* Dual-tail elliptical comets + subtle meteor streaks + JPL NEOs */}
      {layers.comets && (
        <group>
          <Comet
            orbitElements={COMET_DEFS.halley.elements}
            scaleMode={scaleMode}
            dateMs={currentDateMs}
            showOrbit
            scale={scaleMode === 'trueDistance' ? 1.8 : 1.15}
            onHoverChange={(h) => setHoveredSlug(h ? 'Comet 1P/Halley' : null)}
            onSelect={() => {
              if (measureMode) {
                onPickMeasureNode({
                  id: 'halley',
                  label: '1P/Halley',
                  posAU: halleyEph.positionAU,
                  scenePos: halleyScenePos,
                });
                return;
              }
              onSelectObject({
                id: 'halley',
                kind: 'comet',
                title: COMET_DEFS.halley.name,
                subtitle: 'Halley-type Periodic Comet',
                metricA: `${COMET_DEFS.halley.perihelionAU} – ${COMET_DEFS.halley.aphelionAU}`,
                metricB: COMET_DEFS.halley.periodYears,
                summary: COMET_DEFS.halley.summary,
                accent: COMET_DEFS.halley.accent,
                scenePos: halleyScenePos,
              });
            }}
          />
          <Comet
            orbitElements={COMET_DEFS.churyumov.elements}
            scaleMode={scaleMode}
            dateMs={currentDateMs}
            showOrbit
            bilobed
            scale={scaleMode === 'trueDistance' ? 1.4 : 0.92}
            onHoverChange={(h) => setHoveredSlug(h ? 'Comet 67P/C–G' : null)}
            onSelect={() =>
              onSelectObject({
                id: 'churyumov',
                kind: 'comet',
                title: COMET_DEFS.churyumov.name,
                subtitle: 'Jupiter-family Bilobed Comet',
                metricA: `${COMET_DEFS.churyumov.perihelionAU} – ${COMET_DEFS.churyumov.aphelionAU}`,
                metricB: COMET_DEFS.churyumov.periodYears,
                summary: COMET_DEFS.churyumov.summary,
                accent: COMET_DEFS.churyumov.accent,
                scenePos: churyumovScenePos,
              })
            }
          />
          <MeteorShower center={[0, 0, 0]} spread={65} count={14} scale={0.9} />

          {neoMarkers.map((pos, idx) => (
            <mesh
              key={idx}
              position={pos}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredSlug('Near-Earth Asteroid (JPL CAD)');
              }}
              onPointerOut={() => setHoveredSlug(null)}
            >
              <dodecahedronGeometry args={[0.11, 0]} />
              <meshStandardMaterial color="#E69F73" emissive="#5E290F" emissiveIntensity={0.45} roughness={0.85} />
            </mesh>
          ))}
        </group>
      )}

      {/* Custom SBDB Plotted Asteroid / Comet Keplerian Orbit */}
      {sbdbOrbit && sbdbComputed && (
        <group>
          <Line
            points={sbdbComputed.ptsScene}
            color="#F97316"
            lineWidth={1.6}
            dashed
            dashSize={1.1}
            gapSize={0.6}
            transparent
            opacity={0.86}
          />
          <mesh
            position={sbdbComputed.posScene}
            onClick={(e) => {
              e.stopPropagation();
              onSelectObject({
                id: `sbdb-${sbdbOrbit.designation}`,
                kind: 'comet',
                title: sbdbOrbit.fullname,
                subtitle: `${sbdbOrbit.orbitClass}${sbdbOrbit.pha ? ' · Potentially Hazardous' : ''}`,
                metricA: `${sbdbOrbit.semiMajorAxisAU ?? '—'} AU semi-major · e=${sbdbOrbit.eccentricity ?? '—'}`,
                metricB: `${sbdbOrbit.orbitalPeriodYears ?? '—'} yr · inc ${sbdbOrbit.inclinationDeg ?? '—'}°`,
                summary: `NASA JPL SBDB Keplerian orbit (${sbdbComputed.distanceAU.toFixed(3)} AU from Sun at selected date).`,
                accent: '#F97316',
                scenePos: sbdbComputed.posScene,
              });
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              setHoveredSlug(sbdbOrbit.fullname);
            }}
            onPointerOut={() => {
              document.body.style.cursor = '';
              setHoveredSlug(null);
            }}
          >
            <dodecahedronGeometry args={[0.38, 0]} />
            <meshStandardMaterial color="#F97316" emissive="#FBBF24" emissiveIntensity={0.6} roughness={0.65} />
          </mesh>
        </group>
      )}

      {/* Asteroid Belt, Jupiter L4/L5 Trojans, Kuiper Belt & Heliopause ring */}
      {layers.belts && (
        <group>
          <AsteroidBelt scaleMode={scaleMode} />
          <JupiterTrojans jupiterPos={jupiterEntry.scenePos} scaleMode={scaleMode} count={240} />
          <KuiperBelt scaleMode={scaleMode} count={900} />
          <HeliopauseShell scaleMode={scaleMode} />
        </group>
      )}
    </>
  );
}

export { distanceBetweenAU };

export default function ExploreScene({
  focusSlug,
  hoveredSlug,
  setHoveredSlug,
  onSelectPlanet,
  onSelectObject,
  customFocus,
  layers,
  auroraKp,
  neoCount,
  satellites,
  pingPair,
  measureMode,
  onPickMeasureNode,
  flyTargetReq,
  onResolveFlyTarget,
  transferPair = null,
  alignmentSlugs = null,
  autopilot = false,
  onStopAutopilot,
  dsnActive = false,
  signalEcho = null,
  slingshotNonce = null,
  sbdbOrbit = null,
  fireballs = [],
}: {
  focusSlug: PlanetSlug | null;
  hoveredSlug: string | null;
  setHoveredSlug: (slug: string | null) => void;
  onSelectPlanet: (slug: PlanetSlug) => void;
  onSelectObject: (obj: InspectableTarget) => void;
  customFocus: { key: string; pos: Vec3; distance: number } | null;
  layers: ExploreLayers;
  auroraKp: number;
  neoCount: number;
  satellites: SatelliteTleInput[];
  pingPair: { fromId: string | null; toId: string | null };
  measureMode: boolean;
  onPickMeasureNode: (node: {
    id: string;
    label: string;
    posAU: Vec3;
    scenePos: Vec3;
  }) => void;
  flyTargetReq: { id: string; nonce: number } | null;
  onResolveFlyTarget: (obj: InspectableTarget) => void;
  transferPair?: { fromSlug: PlanetSlug; toSlug: PlanetSlug } | null;
  alignmentSlugs?: PlanetSlug[] | null;
  autopilot?: boolean;
  onStopAutopilot?: () => void;
  dsnActive?: boolean;
  signalEcho?: { text: string; targetSlug: PlanetSlug; nonce: number } | null;
  slingshotNonce?: number | null;
  sbdbOrbit?: SbdbSummary | null;
  fireballs?: Array<{ date: string; lat: number | null; lon: number | null; energyKt: number }>;
}) {
  return (
    <SceneCanvas cameraPosition={[0, 48, 82]} fov={48} preserveDrawingBuffer>
      <ambientLight intensity={0.025} />
      <Stars showConstellations={layers.skyGrid} />
      <AnimatedExploreWorld
        hoveredSlug={hoveredSlug}
        setHoveredSlug={setHoveredSlug}
        onSelectPlanet={onSelectPlanet}
        onSelectObject={onSelectObject}
        layers={layers}
        auroraKp={auroraKp}
        neoCount={neoCount}
        satellites={satellites}
        pingPair={pingPair}
        measureMode={measureMode}
        onPickMeasureNode={onPickMeasureNode}
        flyTargetReq={flyTargetReq}
        onResolveFlyTarget={onResolveFlyTarget}
        transferPair={transferPair}
        alignmentSlugs={alignmentSlugs}
        dsnActive={dsnActive}
        signalEcho={signalEcho}
        slingshotNonce={slingshotNonce}
        sbdbOrbit={sbdbOrbit}
        fireballs={fireballs}
      />
      <ExploreRig
        focusSlug={focusSlug}
        customFocus={customFocus}
        autopilot={autopilot}
        onStopAutopilot={onStopAutopilot ?? (() => {})}
      />
      <PostProcessing />
    </SceneCanvas>
  );
}
