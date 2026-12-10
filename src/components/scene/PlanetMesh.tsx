'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Planet } from '@/lib/types';
import { useProgressiveTexture } from '@/lib/hooks/useProgressiveTexture';
import { useStore, type PlanetSlug } from '@/stores/useStore';
import { fillMoonShadowSpheres } from './PlanetMoons';
import {
  atmosphereVertexShader,
  atmosphereFragmentShader,
  earthVertexShader,
  earthFragmentShader,
  jupiterVertexShader,
  jupiterFragmentShader,
  saturnBodyVertexShader,
  saturnBodyFragmentShader,
  saturnRingVertexShader,
  saturnRingFragmentShader,
  texturedBodyVertexShader,
  texturedBodyFragmentShader,
  auroraVertexShader,
  auroraFragmentShader,
} from '@/shaders/planetShaders';

interface PlanetMeshProps {
  planet: Planet;
  position?: [number, number, number];
  radius?: number;
  sunPosition?: [number, number, number];
  lod?: 'hero' | 'medium' | 'far';
  auroraKp?: number;
  spectral?: boolean;
  onClick?: () => void;
  onPointerOver?: () => void;
  onPointerOut?: () => void;
}

export default function PlanetMesh({
  planet,
  position = [0, 0, 0],
  radius = 1,
  sunPosition = [0, 0, 0],
  lod = 'medium',
  auroraKp = 2.0,
  spectral = false,
  onClick,
  onPointerOver,
  onPointerOut,
}: PlanetMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const earthMatRef = useRef<THREE.ShaderMaterial>(null);
  const auroraMatRef = useRef<THREE.ShaderMaterial>(null);
  const jupiterMatRef = useRef<THREE.ShaderMaterial>(null);
  const saturnBodyMatRef = useRef<THREE.ShaderMaterial>(null);
  const saturnRingMatRef = useRef<THREE.ShaderMaterial>(null);
  const rockyMatRef = useRef<THREE.ShaderMaterial>(null);
  const atmoMatRef = useRef<THREE.ShaderMaterial>(null);
  const centerWorldRef = useRef(new THREE.Vector3(...position));

  const reducedMotion = useStore((s) => s.reducedMotion);
  const qualityTier = useStore((s) => s.qualityTier);

  const segments = useMemo(() => {
    if (lod === 'far' || qualityTier === 'low') return 24;
    if (lod === 'hero') return 64;
    return 44;
  }, [lod, qualityTier]);

  const mapTex = useProgressiveTexture(planet.textureMap);
  const nightTex = useProgressiveTexture(planet.textureNight, {
    enabled: planet.slug === 'earth',
  });
  const cloudsTex = useProgressiveTexture(planet.textureClouds, {
    enabled: planet.slug === 'earth' || planet.slug === 'venus',
  });
  const ringTex = useProgressiveTexture(planet.textureRing, {
    enabled: planet.slug === 'saturn',
  });

  const sunVec = useMemo(() => new THREE.Vector3(...sunPosition), [sunPosition]);
  const initialCenter = useMemo(() => new THREE.Vector3(...position), [position]);

  const tiltRad = (planet.axialTiltDeg * Math.PI) / 180;
  const ringInner = radius * 1.25;
  const ringOuter = radius * 2.35;

  // Compute Saturn's ring normal in world space from its axial tilt
  const ringNormalWorld = useMemo(() => {
    return new THREE.Vector3(0, 1, 0)
      .applyEuler(new THREE.Euler(0, 0, tiltRad))
      .normalize();
  }, [tiltRad]);

  const moonShadowVecs = useMemo(
    () => [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()],
    [],
  );

  const earthUniforms = useMemo(
    () => ({
      uDayMap: { value: mapTex },
      uNightMap: { value: nightTex },
      uCloudsMap: { value: cloudsTex },
      uHasClouds: { value: cloudsTex ? 1 : 0 },
      uCloudOffset: { value: 0 },
      uSunPos: { value: sunVec },
      uSpectral: { value: 0 },
      uSpectrumBand: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const jupiterUniforms = useMemo(
    () => ({
      uMap: { value: mapTex },
      uTime: { value: 0 },
      uSunPos: { value: sunVec },
      uSpectral: { value: 0 },
      uSpectrumBand: { value: 0 },
      uMoonShadows: { value: moonShadowVecs },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const saturnBodyUniforms = useMemo(
    () => ({
      uMap: { value: mapTex },
      uRingMap: { value: ringTex },
      uSunPos: { value: sunVec },
      uRingNormalWorld: { value: ringNormalWorld },
      uPlanetCenterWorld: { value: initialCenter },
      uRingInnerRadius: { value: ringInner },
      uRingOuterRadius: { value: ringOuter },
      uSpectral: { value: 0 },
      uSpectrumBand: { value: 0 },
      uMoonShadows: { value: moonShadowVecs },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const saturnRingUniforms = useMemo(
    () => ({
      uRingMap: { value: ringTex },
      uSunPos: { value: sunVec },
      uPlanetCenterWorld: { value: initialCenter },
      uPlanetRadius: { value: radius },
      uInnerRadius: { value: ringInner },
      uOuterRadius: { value: ringOuter },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const atmoUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(planet.color) },
      uSunPos: { value: sunVec },
      uIntensity: { value: planet.slug === 'earth' ? 0.65 : 0.42 },
      uPower: { value: 3.2 },
    }),
    [planet.color, planet.slug, sunVec],
  );

  const rockyUniforms = useMemo(
    () => ({
      uMap: { value: mapTex },
      uSunPos: { value: sunVec },
      uTint: { value: new THREE.Color('#FFFFFF') },
      uBumpStrength: {
        value: planet.slug === 'mercury' ? 0.24 : planet.slug === 'mars' ? 0.28 : 0.0,
      },
      uWrap: {
        value:
          planet.slug === 'mercury'
            ? 0.0
            : planet.slug === 'mars'
              ? 0.06
              : 0.22,
      },
      uRimColor: { value: new THREE.Color(planet.color) },
      uSpectral: { value: 0 },
      uSpectrumBand: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const auroraUniforms = useMemo(
    () => ({
      uSunPos: { value: sunVec },
      uTime: { value: 0 },
      uKp: { value: auroraKp },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // Sync updated textures and world positions to shader material uniforms
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const speedFactor = planet.rotationHours < 0 ? -1 : 1;
    const baseSpin = Math.min(0.35, 24 / Math.max(8, Math.abs(planet.rotationHours))) * 0.25;

    if (!reducedMotion && bodyRef.current) {
      bodyRef.current.rotation.y += delta * baseSpin * speedFactor;
    }
    if (!reducedMotion && cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * (baseSpin * 1.38) * speedFactor;
    }

    if (groupRef.current) {
      groupRef.current.getWorldPosition(centerWorldRef.current);
    }

    const specTarget = spectral ? 1 : 0;
    const blend = reducedMotion ? 1 : 1 - Math.exp(-6.0 * Math.min(delta, 0.05));
    const band = useStore.getState().spectrumBand;
    const bandNum = band === 'infrared' ? 1 : band === 'xray' ? 2 : band === 'radio' ? 3 : 0;

    if (planet.slug === 'jupiter' || planet.slug === 'saturn') {
      const elapsedForMoons = reducedMotion ? 0 : t;
      fillMoonShadowSpheres(
        planet.slug as PlanetSlug,
        radius,
        centerWorldRef.current,
        elapsedForMoons,
        moonShadowVecs,
      );
    }

    if (planet.slug === 'earth' && earthMatRef.current) {
      earthMatRef.current.uniforms.uDayMap.value = mapTex;
      earthMatRef.current.uniforms.uNightMap.value = nightTex;
      earthMatRef.current.uniforms.uCloudsMap.value = cloudsTex;
      earthMatRef.current.uniforms.uHasClouds.value = cloudsTex ? 1 : 0;
      const bodyY = bodyRef.current?.rotation.y ?? 0;
      const cloudY = cloudsRef.current?.rotation.y ?? 0;
      earthMatRef.current.uniforms.uCloudOffset.value = (cloudY - bodyY) / (Math.PI * 2);
      earthMatRef.current.uniforms.uSunPos.value.copy(sunVec);
      earthMatRef.current.uniforms.uSpectral.value +=
        (specTarget - earthMatRef.current.uniforms.uSpectral.value) * blend;
      earthMatRef.current.uniforms.uSpectrumBand.value = bandNum;
    }
    if (planet.slug === 'earth' && auroraMatRef.current) {
      auroraMatRef.current.uniforms.uSunPos.value.copy(sunVec);
      auroraMatRef.current.uniforms.uTime.value = reducedMotion ? 0 : t;
      auroraMatRef.current.uniforms.uKp.value = spectral ? Math.max(auroraKp, 7.6) : auroraKp;
    } else if (planet.slug === 'jupiter' && jupiterMatRef.current) {
      jupiterMatRef.current.uniforms.uMap.value = mapTex;
      jupiterMatRef.current.uniforms.uTime.value = reducedMotion ? 0 : t;
      jupiterMatRef.current.uniforms.uSunPos.value.copy(sunVec);
      jupiterMatRef.current.uniforms.uSpectral.value +=
        (specTarget - jupiterMatRef.current.uniforms.uSpectral.value) * blend;
      jupiterMatRef.current.uniforms.uSpectrumBand.value = bandNum;
    } else if (planet.slug === 'saturn') {
      if (saturnBodyMatRef.current) {
        saturnBodyMatRef.current.uniforms.uMap.value = mapTex;
        saturnBodyMatRef.current.uniforms.uRingMap.value = ringTex;
        saturnBodyMatRef.current.uniforms.uSunPos.value.copy(sunVec);
        saturnBodyMatRef.current.uniforms.uPlanetCenterWorld.value.copy(centerWorldRef.current);
        saturnBodyMatRef.current.uniforms.uRingInnerRadius.value = ringInner;
        saturnBodyMatRef.current.uniforms.uRingOuterRadius.value = ringOuter;
        saturnBodyMatRef.current.uniforms.uSpectral.value +=
          (specTarget - saturnBodyMatRef.current.uniforms.uSpectral.value) * blend;
        saturnBodyMatRef.current.uniforms.uSpectrumBand.value = bandNum;
      }
      if (saturnRingMatRef.current) {
        saturnRingMatRef.current.uniforms.uRingMap.value = ringTex;
        saturnRingMatRef.current.uniforms.uSunPos.value.copy(sunVec);
        saturnRingMatRef.current.uniforms.uPlanetCenterWorld.value.copy(centerWorldRef.current);
        saturnRingMatRef.current.uniforms.uPlanetRadius.value = radius;
        saturnRingMatRef.current.uniforms.uInnerRadius.value = ringInner;
        saturnRingMatRef.current.uniforms.uOuterRadius.value = ringOuter;
      }
    } else if (rockyMatRef.current) {
      rockyMatRef.current.uniforms.uMap.value = mapTex;
      rockyMatRef.current.uniforms.uSunPos.value.copy(sunVec);
      rockyMatRef.current.uniforms.uSpectral.value +=
        (specTarget - rockyMatRef.current.uniforms.uSpectral.value) * blend;
      rockyMatRef.current.uniforms.uSpectrumBand.value = bandNum;
    }

    if (atmoMatRef.current) {
      atmoMatRef.current.uniforms.uSunPos.value.copy(sunVec);
    }
  });

  const hasAtmosphere = planet.slug !== 'mercury';

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      {/* Axial tilt group */}
      <group rotation={[0, 0, tiltRad]}>
        {/* Planet sphere */}
        <mesh ref={bodyRef} castShadow receiveShadow>
          <sphereGeometry args={[radius, segments, segments]} />

          {planet.slug === 'earth' && mapTex && nightTex ? (
            <shaderMaterial
              ref={earthMatRef}
              vertexShader={earthVertexShader}
              fragmentShader={earthFragmentShader}
              uniforms={earthUniforms}
            />
          ) : planet.slug === 'jupiter' && mapTex ? (
            <shaderMaterial
              ref={jupiterMatRef}
              vertexShader={jupiterVertexShader}
              fragmentShader={jupiterFragmentShader}
              uniforms={jupiterUniforms}
            />
          ) : planet.slug === 'saturn' && mapTex && ringTex ? (
            <shaderMaterial
              ref={saturnBodyMatRef}
              vertexShader={saturnBodyVertexShader}
              fragmentShader={saturnBodyFragmentShader}
              uniforms={saturnBodyUniforms}
            />
          ) : mapTex ? (
            <shaderMaterial
              ref={rockyMatRef}
              vertexShader={texturedBodyVertexShader}
              fragmentShader={texturedBodyFragmentShader}
              uniforms={rockyUniforms}
            />
          ) : (
            <meshStandardMaterial
              color={planet.color}
              roughness={planet.slug === 'mercury' || planet.slug === 'mars' ? 0.92 : 0.72}
              metalness={0.02}
            />
          )}
        </mesh>

        {/* Independent faster cloud shell for Earth and Venus */}
        {(planet.slug === 'earth' || planet.slug === 'venus') && cloudsTex && (
          <mesh ref={cloudsRef}>
            <sphereGeometry args={[radius * 1.015, segments, segments]} />
            <meshStandardMaterial
              map={cloudsTex}
              transparent
              opacity={planet.slug === 'earth' ? 0.42 : 0.78}
              depthWrite={false}
              blending={planet.slug === 'earth' ? THREE.AdditiveBlending : THREE.NormalBlending}
            />
          </mesh>
        )}

        {/* Fresnel atmosphere rim glow */}
        {hasAtmosphere && (
          <mesh>
            <sphereGeometry args={[radius * 1.09, Math.min(44, segments), Math.min(44, segments)]} />
            <shaderMaterial
              ref={atmoMatRef}
              vertexShader={atmosphereVertexShader}
              fragmentShader={atmosphereFragmentShader}
              uniforms={atmoUniforms}
              transparent
              side={THREE.BackSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Polar aurora oval (live Kp index modulated) */}
        {planet.slug === 'earth' && (
          <mesh>
            <sphereGeometry args={[radius * 1.028, 36, 36]} />
            <shaderMaterial
              ref={auroraMatRef}
              vertexShader={auroraVertexShader}
              fragmentShader={auroraFragmentShader}
              uniforms={auroraUniforms}
              transparent
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        )}

        {/* Saturn Rings with analytical planet shadow & ring shadow */}
        {planet.slug === 'saturn' && ringTex && (
          <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[ringInner, ringOuter, 96]} />
            <shaderMaterial
              ref={saturnRingMatRef}
              vertexShader={saturnRingVertexShader}
              fragmentShader={saturnRingFragmentShader}
              uniforms={saturnRingUniforms}
              transparent
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Uranus tenuous vertical rings */}
        {planet.slug === 'uranus' && (
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[radius * 1.55, radius * 1.72, 72]} />
            <meshBasicMaterial
              color="#9DDCE8"
              transparent
              opacity={0.22}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}
