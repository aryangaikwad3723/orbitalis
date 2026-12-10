'use client';

import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useProgressiveTexture } from '@/lib/hooks/useProgressiveTexture';
import { useStore } from '@/stores/useStore';

// Real celestial RA (hours 0..24) & Dec (degrees -90..+90) segments for iconic constellations
const CONSTELLATION_SEGMENTS: Array<[[number, number], [number, number]]> = [
  // Orion
  [[5.92, 7.4], [5.42, 6.3]], // Betelgeuse -> Bellatrix
  [[5.42, 6.3], [5.53, -0.3]], // Bellatrix -> Mintaka
  [[5.53, -0.3], [5.6, -1.2]], // Belt
  [[5.6, -1.2], [5.68, -1.9]],
  [[5.68, -1.9], [5.92, 7.4]], // Alnitak -> Betelgeuse
  [[5.53, -0.3], [5.24, -8.2]], // Mintaka -> Rigel
  [[5.68, -1.9], [5.79, -9.7]], // Alnitak -> Saiph
  // Ursa Major (Big Dipper)
  [[11.06, 61.75], [11.03, 56.38]],
  [[11.03, 56.38], [11.9, 53.7]],
  [[11.9, 53.7], [12.26, 57.03]],
  [[12.26, 57.03], [11.06, 61.75]],
  [[12.26, 57.03], [12.9, 55.96]],
  [[12.9, 55.96], [13.4, 54.93]],
  [[13.4, 54.93], [13.79, 49.31]],
  // Cassiopeia
  [[0.15, 59.15], [0.68, 56.54]],
  [[0.68, 56.54], [0.95, 60.72]],
  [[0.95, 60.72], [1.43, 60.24]],
  [[1.43, 60.24], [1.91, 63.67]],
  // Cygnus (Northern Cross)
  [[20.69, 45.28], [20.37, 40.26]],
  [[20.37, 40.26], [19.51, 27.96]],
  [[19.75, 45.13], [20.37, 40.26]],
  [[20.37, 40.26], [20.77, 33.97]],
  // Scorpius
  [[16.49, -26.43], [16.0, -22.62]],
  [[16.49, -26.43], [16.84, -34.29]],
  [[16.84, -34.29], [17.56, -37.1]],
  [[17.56, -37.1], [17.62, -42.99]],
  [[17.62, -42.99], [17.56, -37.3]],
  // Leo
  [[10.14, 11.97], [10.33, 19.84]],
  [[10.33, 19.84], [11.24, 20.52]],
  [[11.24, 20.52], [11.82, 14.57]],
  [[11.82, 14.57], [11.23, 15.43]],
  [[11.23, 15.43], [10.14, 11.97]],
];

function raDecToCartesian(raHours: number, decDeg: number, r: number): [number, number, number] {
  const ra = (raHours / 24) * Math.PI * 2;
  const dec = (decDeg * Math.PI) / 180;
  return [
    r * Math.cos(dec) * Math.cos(ra),
    r * Math.sin(dec),
    r * Math.cos(dec) * Math.sin(ra),
  ];
}

const STAR_COUNT = 5500;
const MILKY_WAY_EXTRA = 2400;

function seeded(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
  return x - Math.floor(x);
}

const starVertexShader = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform float uWarp;

attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;

varying vec3 vColor;
varying float vAlpha;
varying float vWarp;
varying vec2 vRadial;

void main() {
  vColor = aColor;
  float twinkle = 0.72 + 0.28 * sin(uTime * 1.3 + aPhase * 6.28318);
  vAlpha = twinkle * (1.0 + uWarp * 0.35);
  vWarp = uWarp;

  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  vec2 ndc = gl_Position.xy / max(0.001, gl_Position.w);
  float rLen = length(ndc);
  vRadial = rLen > 0.001 ? ndc / rLen : vec2(0.0, 1.0);

  float boost = 1.0 + uWarp * 1.35;
  gl_PointSize = clamp(aSize * boost * uPixelRatio * (260.0 / max(20.0, -mvPosition.z)), 1.0, 18.0);
}
`;

const starFragmentShader = /* glsl */ `
uniform float uBand;
varying vec3 vColor;
varying float vAlpha;
varying float vWarp;
varying vec2 vRadial;

void main() {
  vec2 cxy = 2.0 * gl_PointCoord - 1.0;
  cxy.y = -cxy.y;
  // Compress perpendicular axis and elongate along radial velocity vector during warp
  float along = dot(cxy, vRadial);
  vec2 perpVec = cxy - vRadial * along;
  float stretch = 1.0 + vWarp * 2.4;
  vec2 warped = perpVec * (1.0 + vWarp * 0.75) + vRadial * (along / stretch);
  float r2 = dot(warped, warped);
  if (r2 > 1.0) discard;

  // Soft circular Gaussian point sprite that stretches into crisp streaks under high scroll velocity
  float glow = exp(-r2 * 5.2);
  float core = exp(-r2 * 18.0);
  float bandDim = uBand > 2.5 ? 0.35 : uBand > 0.5 && uBand < 1.5 ? 0.68 : 1.0;
  vec3 tint = uBand > 0.5 && uBand < 1.5
    ? vec3(1.0, 0.72, 0.48)
    : uBand >= 1.5 && uBand < 2.5
      ? vec3(0.65, 0.88, 1.0)
      : vColor;
  float alpha = clamp((glow * 0.65 + core * 0.55) * vAlpha * bandDim, 0.0, 1.0);
  gl_FragColor = vec4(tint * (0.9 + core * 0.45), alpha);
}
`;

const SPECTRAL_COLORS = [
  new THREE.Color('#CADBFF'), // O/B blue-white
  new THREE.Color('#EEF2FF'), // A pure white
  new THREE.Color('#FFF4E6'), // G solar white-gold
  new THREE.Color('#FFD2A1'), // K warm amber
];

export default function Stars({ showConstellations = false }: { showConstellations?: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);
  const starMatRef = useRef<THREE.ShaderMaterial>(null);
  const warpTargetRef = useRef(0);
  const warpSmoothRef = useRef(0);
  const milkyWayTex = useProgressiveTexture('/textures/2k_stars_milky_way.jpg');

  useEffect(() => {
    const onTelemetry = (e: Event) => {
      const speedNorm = (e as CustomEvent<{ speedNorm?: number }>).detail?.speedNorm ?? 0;
      warpTargetRef.current = Math.max(0, Math.min(1, speedNorm));
    };
    window.addEventListener('scale:telemetry', onTelemetry);
    return () => window.removeEventListener('scale:telemetry', onTelemetry);
  }, []);

  const initialUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1 },
      uWarp: { value: 0 },
      uBand: { value: 0 },
    }),
    [],
  );

  const { positions, sizes, phases, colors } = useMemo(() => {
    const totalCount = STAR_COUNT + MILKY_WAY_EXTRA;
    const pos = new Float32Array(totalCount * 3);
    const szs = new Float32Array(totalCount);
    const ph = new Float32Array(totalCount);
    const cols = new Float32Array(totalCount * 3);

    for (let i = 0; i < STAR_COUNT; i++) {
      const r = 240 + seeded(i * 6 + 1) * 760;
      const theta = seeded(i * 6 + 2) * Math.PI * 2;
      const phi = Math.acos(2 * seeded(i * 6 + 3) - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);
      szs[i] = 1.2 + Math.pow(seeded(i * 6 + 4), 2.4) * 3.8;
      ph[i] = seeded(i * 6 + 5);

      const cIdx = Math.floor(seeded(i * 6 + 6) * SPECTRAL_COLORS.length);
      const col = SPECTRAL_COLORS[cIdx];
      cols[i * 3] = col.r;
      cols[i * 3 + 1] = col.g;
      cols[i * 3 + 2] = col.b;
    }

    // Tilted Milky Way galactic plane
    const tilt = 0.42;
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    for (let i = 0; i < MILKY_WAY_EXTRA; i++) {
      const idx = STAR_COUNT + i;
      const r = 340 + seeded(idx * 6 + 1) * 580;
      const theta = seeded(idx * 6 + 2) * Math.PI * 2;
      const yFlat = (seeded(idx * 6 + 3) - 0.5) * 32;
      const xRaw = r * Math.cos(theta);
      const zRaw = r * Math.sin(theta);

      pos[idx * 3] = xRaw;
      pos[idx * 3 + 1] = yFlat * ct - zRaw * st;
      pos[idx * 3 + 2] = yFlat * st + zRaw * ct;
      szs[idx] = 0.9 + seeded(idx * 6 + 4) * 2.2;
      ph[idx] = seeded(idx * 6 + 5);

      const col = SPECTRAL_COLORS[i % 3];
      cols[idx * 3] = col.r * 0.9;
      cols[idx * 3 + 1] = col.g * 0.9;
      cols[idx * 3 + 2] = col.b;
    }

    return { positions: pos, sizes: szs, phases: ph, colors: cols };
  }, []);

  const constellationGeo = useMemo(() => {
    const r = 920;
    const verts: number[] = [];
    // Constellation stick-figure segments
    for (const [a, b] of CONSTELLATION_SEGMENTS) {
      const p1 = raDecToCartesian(a[0], a[1], r);
      const p2 = raDecToCartesian(b[0], b[1], r);
      verts.push(...p1, ...p2);
    }
    // Celestial RA meridian lines every 4h + equator & +/- 30 deg parallels
    for (let h = 0; h < 24; h += 4) {
      for (let d = -75; d < 75; d += 15) {
        verts.push(...raDecToCartesian(h, d, r), ...raDecToCartesian(h, d + 15, r));
      }
    }
    for (const dec of [-30, 0, 30]) {
      for (let h = 0; h < 24; h += 1) {
        verts.push(...raDecToCartesian(h, dec, r), ...raDecToCartesian((h + 1) % 24, dec, r));
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    return geo;
  }, []);

  useEffect(() => () => constellationGeo.dispose(), [constellationGeo]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    warpSmoothRef.current +=
      (warpTargetRef.current - warpSmoothRef.current) * Math.min(1, delta * 5);

    if (starMatRef.current) {
      const band = useStore.getState().spectrumBand;
      starMatRef.current.uniforms.uTime.value = t;
      starMatRef.current.uniforms.uWarp.value = warpSmoothRef.current;
      starMatRef.current.uniforms.uBand.value =
        band === 'infrared' ? 1 : band === 'xray' ? 2 : band === 'radio' ? 3 : 0;
    }

    if (pointsRef.current) {
      pointsRef.current.rotation.y = t * 0.0018;
    }
  });

  return (
    <>
      {/* Subtle 360-degree Milky Way galactic band dome behind everything */}
      {milkyWayTex && (
        <mesh rotation={[0.42, 0.25, 0.14]} scale={1}>
          <sphereGeometry args={[1250, 32, 32]} />
          <meshBasicMaterial
            key={milkyWayTex.uuid}
            map={milkyWayTex}
            side={THREE.BackSide}
            transparent
            opacity={0.34}
            color="#9EA8C7"
            depthWrite={false}
          />
        </mesh>
      )}

      {showConstellations && (
        <lineSegments geometry={constellationGeo} raycast={() => null}>
          <lineBasicMaterial color="#7DD3FC" transparent opacity={0.14} depthWrite={false} />
        </lineSegments>
      )}

      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
          <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
          <bufferAttribute attach="attributes-aColor" args={[colors, 3]} />
        </bufferGeometry>
        <shaderMaterial
          ref={starMatRef}
          vertexShader={starVertexShader}
          fragmentShader={starFragmentShader}
          uniforms={initialUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </>
  );
}
