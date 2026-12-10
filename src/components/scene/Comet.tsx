'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '@/stores/useStore';
import {
  computeOrbitPathAU,
  computePlanetPositionAU,
  mapPositionAUToScene,
  type OrbitalElements,
} from '@/lib/astronomy/orbital';
import type { ScaleMode } from '@/lib/types';

export interface CometSpec {
  id: string;
  name: string;
  periodYears: string;
  perihelionAU: string;
  aphelionAU: string;
  summary: string;
  accent: string;
  bilobed?: boolean;
  elements?: OrbitalElements;
}

export const COMET_DEFS: Record<string, CometSpec> = {
  halley: {
    id: 'halley',
    name: '1P/Halley',
    periodYears: '75.3 yr (retrograde)',
    perihelionAU: '0.586 AU',
    aphelionAU: '35.1 AU',
    summary:
      'Iconic short-period comet returning to the inner Solar System every ~75 years (next perihelion 2061).',
    accent: '#6CC4FF',
    elements: {
      slug: 'earth', // placeholder OrbitElements compat
      name: '1P/Halley',
      color: '#6CC4FF',
      radiusKm: 5.5,
      a0: 17.834,
      aDot: 0,
      e0: 0.9671,
      eDot: 0,
      i0: 162.26,
      iDot: 0,
      l0: 38.38,
      lDot: 477.7,
      wBar0: 169.75,
      wBarDot: 0,
      omega0: 58.42,
      omegaDot: 0,
    },
  },
  neowise: {
    id: 'neowise',
    name: 'C/2020 F3 (NEOWISE)',
    periodYears: '~6,766 yr',
    perihelionAU: '0.295 AU',
    aphelionAU: '~710 AU',
    summary:
      'Long-period comet famed for its distinct bifurcated blue ionized sodium/plasma stream and broad golden dust fan.',
    accent: '#F6D186',
  },
  churyumov: {
    id: 'churyumov',
    name: '67P/Churyumov–Gerasimenko',
    periodYears: '6.44 yr',
    perihelionAU: '1.24 AU',
    aphelionAU: '5.68 AU',
    summary:
      'Contact-binary bilobed comet orbited and landed on by ESA’s Rosetta & Philae mission.',
    accent: '#8FD6FF',
    bilobed: true,
    elements: {
      slug: 'mars',
      name: '67P',
      color: '#8FD6FF',
      radiusKm: 2,
      a0: 3.463,
      aDot: 0,
      e0: 0.641,
      eDot: 0,
      i0: 7.04,
      iDot: 0,
      l0: 210,
      lDot: 5589,
      wBar0: 62.9,
      wBarDot: 0,
      omega0: 50.1,
      omegaDot: 0,
    },
  },
};

const comaVertexShader = /* glsl */ `
varying vec3 vNormalView;
varying vec3 vViewPos;

void main() {
  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
  vViewPos = -mvPos.xyz;
  vNormalView = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mvPos;
}
`;

const comaFragmentShader = /* glsl */ `
uniform vec3 uColor;
varying vec3 vNormalView;
varying vec3 vViewPos;

void main() {
  vec3 N = normalize(vNormalView);
  vec3 V = normalize(vViewPos);
  float center = pow(max(dot(N, V), 0.0), 2.3);
  gl_FragColor = vec4(uColor * (0.85 + 0.55 * center), center * 0.72);
}
`;

const tailVertexShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalView;
varying vec3 vViewPos;

void main() {
  vUv = uv;
  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
  vViewPos = -mvPos.xyz;
  vNormalView = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mvPos;
}
`;

const tailFragmentShader = /* glsl */ `
uniform vec3 uColorInner;
uniform vec3 uColorOuter;
uniform float uTime;
uniform float uOpacity;
uniform float uIsIon;

varying vec2 vUv;
varying vec3 vNormalView;
varying vec3 vViewPos;

void main() {
  vec3 N = normalize(vNormalView);
  vec3 V = normalize(vViewPos);
  // Volumetric cylinder silhouette feathering so zero hard wall shows
  float limb = pow(abs(dot(N, V)), 1.65);

  // Smooth fade-in from coma (vUv.y = 0) and exponential taper to zero at tail tip (vUv.y = 1)
  float startFade = smoothstep(0.0, 0.08, vUv.y);
  float endFade = pow(max(1.0 - vUv.y, 0.0), uIsIon > 0.5 ? 1.55 : 1.95);

  // Fine solar-wind plasma striation / dust shear texture
  float filament = uIsIon > 0.5
    ? 0.72 + 0.28 * sin(vUv.y * 16.0 - uTime * 2.2 + sin(vUv.x * 12.566) * 2.0)
    : 0.85 + 0.15 * sin(vUv.y * 7.0 - uTime * 0.8 + vUv.x * 6.283);

  vec3 col = mix(uColorInner, uColorOuter, vUv.y);
  float alpha = limb * startFade * endFade * filament * uOpacity;

  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
}
`;

const UP_AXIS = new THREE.Vector3(0, 1, 0);

const EPOCH_2026 = new Date(Date.UTC(2026, 0, 1));

interface CometProps {
  position?: [number, number, number];
  sunPosition?: [number, number, number];
  velocityDir?: [number, number, number];
  scale?: number;
  bilobed?: boolean;
  orbitElements?: OrbitalElements;
  scaleMode?: ScaleMode;
  dateMs?: number;
  showOrbit?: boolean;
  onSelect?: () => void;
  onHoverChange?: (hovered: boolean) => void;
}

export default function Comet({
  position = [0, 0, 0],
  sunPosition = [0, 0, 0],
  velocityDir = [0.6, 0.12, 0.78],
  scale = 1,
  bilobed = false,
  orbitElements,
  scaleMode = 'visual',
  dateMs,
  showOrbit = false,
  onSelect,
  onHoverChange,
}: CometProps) {
  const rootRef = useRef<THREE.Group>(null);
  const nucleusRef = useRef<THREE.Group>(null);
  const ionTailRef = useRef<THREE.Mesh>(null);
  const dustTailRef = useRef<THREE.Mesh>(null);
  const ionMatRef = useRef<THREE.ShaderMaterial>(null);
  const dustMatRef = useRef<THREE.ShaderMaterial>(null);
  const reducedMotion = useStore((s) => s.reducedMotion);

  const worldPos = useMemo(() => {
    if (orbitElements && dateMs !== undefined) {
      const eph = computePlanetPositionAU(orbitElements, new Date(dateMs));
      return mapPositionAUToScene(eph.positionAU, scaleMode);
    }
    return position;
  }, [orbitElements, dateMs, scaleMode, position]);

  const orbitPts = useMemo(() => {
    if (!showOrbit || !orbitElements) return null;
    const ptsAU = computeOrbitPathAU(orbitElements, EPOCH_2026, 140);
    return ptsAU.map((p) => mapPositionAUToScene(p, scaleMode));
  }, [showOrbit, orbitElements, scaleMode]);

  // Pre-build open cone/cylinder geometries anchored at origin (y=0) extending along +Y (y=1)
  const { ionGeo, dustGeo } = useMemo(() => {
    const ion = new THREE.CylinderGeometry(0.46, 0.08, 1, 20, 10, true);
    ion.translate(0, 0.5, 0);
    const dust = new THREE.CylinderGeometry(1.15, 0.14, 1, 20, 10, true);
    dust.translate(0, 0.5, 0);
    return { ionGeo: ion, dustGeo: dust };
  }, []);

  const comaUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color('#B5ECFF') },
    }),
    [],
  );

  const ionUniforms = useMemo(
    () => ({
      uColorInner: { value: new THREE.Color('#BCEBFF') },
      uColorOuter: { value: new THREE.Color('#2E7BD6') },
      uTime: { value: 0 },
      uOpacity: { value: 0.62 },
      uIsIon: { value: 1.0 },
    }),
    [],
  );

  const dustUniforms = useMemo(
    () => ({
      uColorInner: { value: new THREE.Color('#FFF0CF') },
      uColorOuter: { value: new THREE.Color('#C99A5B') },
      uTime: { value: 0 },
      uOpacity: { value: 0.42 },
      uIsIon: { value: 0.0 },
    }),
    [],
  );

  const velVec = useMemo(() => new THREE.Vector3(...velocityDir).normalize(), [velocityDir]);
  const sunVec = useMemo(() => new THREE.Vector3(...sunPosition), [sunPosition]);
  const scratchRef = useRef({
    pos: new THREE.Vector3(),
    antiSun: new THREE.Vector3(),
    dustDir: new THREE.Vector3(),
  });

  useFrame((state, delta) => {
    const t = reducedMotion ? 0 : state.clock.elapsedTime;

    if (ionMatRef.current) ionMatRef.current.uniforms.uTime.value = t;
    if (dustMatRef.current) dustMatRef.current.uniforms.uTime.value = t;

    if (!reducedMotion && nucleusRef.current) {
      nucleusRef.current.rotation.y += delta * 0.28;
      nucleusRef.current.rotation.x += delta * 0.11;
    }

    if (rootRef.current) {
      const s = scratchRef.current;
      rootRef.current.getWorldPosition(s.pos);
      s.antiSun.copy(s.pos).sub(sunVec);
      if (s.antiSun.lengthSq() < 0.0001) s.antiSun.set(1, 0, 0);
      s.antiSun.normalize();

      // Dust tail lags radially behind orbital velocity relative to radial plasma pressure
      s.dustDir.copy(s.antiSun).multiplyScalar(0.84).addScaledVector(velVec, -0.42).normalize();

      if (ionTailRef.current) {
        ionTailRef.current.quaternion.setFromUnitVectors(UP_AXIS, s.antiSun);
      }
      if (dustTailRef.current) {
        dustTailRef.current.quaternion.setFromUnitVectors(UP_AXIS, s.dustDir);
      }
    }
  });

  return (
    <>
      {orbitPts && (
        <Line
          points={orbitPts}
          color="#6CC4FF"
          lineWidth={0.75}
          transparent
          opacity={0.22}
          dashed
          dashSize={0.6}
          gapSize={0.4}
        />
      )}
      <group
        ref={rootRef}
        position={worldPos}
        scale={scale}
        onClick={
          onSelect
            ? (e) => {
                e.stopPropagation();
                onSelect();
              }
            : undefined
        }
        onPointerOver={
          onHoverChange
            ? (e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHoverChange(true);
              }
            : undefined
        }
        onPointerOut={
          onHoverChange
            ? () => {
                document.body.style.cursor = 'default';
                onHoverChange(false);
              }
            : undefined
        }
      >
        {/* Icy rock nucleus (single or ESA 67P contact-binary bilobed) */}
        <group ref={nucleusRef}>
          {bilobed ? (
            <>
              <mesh position={[-0.08, 0, 0]} scale={[1.1, 0.85, 0.92]}>
                <dodecahedronGeometry args={[0.14, 1]} />
                <meshStandardMaterial color="#8E9AAE" emissive="#222C3B" emissiveIntensity={0.3} roughness={0.88} />
              </mesh>
              <mesh position={[0.09, 0.03, 0.02]} scale={[0.78, 0.72, 0.75]}>
                <dodecahedronGeometry args={[0.12, 1]} />
                <meshStandardMaterial color="#7C879B" emissive="#1D2634" emissiveIntensity={0.3} roughness={0.9} />
              </mesh>
            </>
          ) : (
            <mesh scale={[1.15, 0.82, 0.9]}>
              <dodecahedronGeometry args={[0.16, 1]} />
              <meshStandardMaterial color="#9BA8BD" emissive="#263344" emissiveIntensity={0.28} roughness={0.85} />
            </mesh>
          )}
        </group>

        {/* Sublimating cyan ice-gas coma */}
        <mesh>
          <sphereGeometry args={[0.48, 22, 22]} />
          <shaderMaterial
            vertexShader={comaVertexShader}
            fragmentShader={comaFragmentShader}
            uniforms={comaUniforms}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        {/* Straight blue ionized solar-wind plasma tail */}
        <mesh ref={ionTailRef} geometry={ionGeo} scale={[1, 6.2, 1]}>
          <shaderMaterial
            ref={ionMatRef}
            vertexShader={tailVertexShader}
            fragmentShader={tailFragmentShader}
            uniforms={ionUniforms}
            transparent
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        {/* Curved warm pale-gold silicate dust fan */}
        <mesh ref={dustTailRef} geometry={dustGeo} scale={[1, 4.4, 1]}>
          <shaderMaterial
            ref={dustMatRef}
            vertexShader={tailVertexShader}
            fragmentShader={tailFragmentShader}
            uniforms={dustUniforms}
            transparent
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
    </>
  );
}
