'use client';

import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  EffectComposer,
  Bloom,
  Noise,
  Vignette,
  ChromaticAberration,
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { useStore } from '@/stores/useStore';
import { Vector2 } from 'three';

function WarpOpticsDriver({
  caOffset,
  useCA,
  bloomRef,
  vignetteRef,
  baseBloom,
  baseVignette,
}: {
  caOffset: Vector2;
  useCA: boolean;
  bloomRef: React.RefObject<ComponentRef<typeof Bloom> | null>;
  vignetteRef: React.RefObject<ComponentRef<typeof Vignette> | null>;
  baseBloom: number;
  baseVignette: number;
}) {
  const targetWarpRef = useRef(0);
  const smoothWarpRef = useRef(0);
  const targetAuRef = useRef(1.0);
  const smoothAuRef = useRef(1.0);

  useEffect(() => {
    const onTelemetry = (e: Event) => {
      const detail = (e as CustomEvent<{ speedNorm?: number; au?: number }>).detail;
      targetWarpRef.current = Math.max(0, Math.min(1, detail?.speedNorm ?? 0));
      if (typeof detail?.au === 'number') {
        targetAuRef.current = Math.max(0, Math.min(45, detail.au));
      }
    };
    window.addEventListener('scale:telemetry', onTelemetry);
    return () => window.removeEventListener('scale:telemetry', onTelemetry);
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(1, delta * 6);
    smoothWarpRef.current += (targetWarpRef.current - smoothWarpRef.current) * dt;
    smoothAuRef.current += (targetAuRef.current - smoothAuRef.current) * dt;

    if (useCA) {
      const w = smoothWarpRef.current;
      caOffset.set(0.0004 + w * 0.0024, 0.0004 + w * 0.0014);
    }

    // Inverse-square solar proximity exposure: warm radiant near Sun, stark deep shadow beyond 10 AU
    const au = smoothAuRef.current;
    const solarHeat = Math.max(0, 1 - au / 0.9);
    const outerChill = Math.max(0, Math.min(1, (au - 8) / 24));
    if (bloomRef.current && 'intensity' in bloomRef.current) {
      bloomRef.current.intensity = baseBloom * (1 + solarHeat * 0.24 - outerChill * 0.14);
    }
    if (vignetteRef.current && 'darkness' in vignetteRef.current) {
      vignetteRef.current.darkness = baseVignette + outerChill * 0.14;
    }
  });

  return null;
}

export default function PostProcessing() {
  const qualityTier = useStore((s) => s.qualityTier);
  const opticsPreset = useStore((s) => s.opticsPreset);
  const caOffset = useMemo(() => new Vector2(0.0004, 0.0004), []);
  const bloomRef = useRef<ComponentRef<typeof Bloom>>(null);
  const vignetteRef = useRef<ComponentRef<typeof Vignette>>(null);

  if (qualityTier === 'low') return null;

  const isOptical = opticsPreset === 'optical';
  const baseBloom = qualityTier === 'ultra' ? 1.35 : qualityTier === 'high' ? 1.0 : 0.7;
  const bloomIntensity = isOptical ? baseBloom * 0.52 : baseBloom;
  const baseVignette = isOptical ? 0.34 : 0.6;
  const useCA = qualityTier === 'ultra' && !isOptical;
  const useGrain = qualityTier === 'ultra' && !isOptical;

  return (
    <>
      <WarpOpticsDriver
        caOffset={caOffset}
        useCA={useCA}
        bloomRef={bloomRef}
        vignetteRef={vignetteRef}
        baseBloom={bloomIntensity}
        baseVignette={baseVignette}
      />
      <EffectComposer key={`${opticsPreset}-${qualityTier}`} multisampling={0}>
        <Bloom
          ref={bloomRef}
          intensity={bloomIntensity}
          luminanceThreshold={isOptical ? 0.9 : 0.82}
          luminanceSmoothing={0.85}
          mipmapBlur
          levels={qualityTier === 'medium' ? 3 : 4}
          resolutionScale={0.5}
        />
        {useGrain ? (
          <Noise
            premultiply
            blendFunction={BlendFunction.ADD}
            opacity={0.03}
          />
        ) : <></>}
        <Vignette
          ref={vignetteRef}
          offset={0.3}
          darkness={baseVignette}
          blendFunction={BlendFunction.NORMAL}
        />
        {useCA ? (
          <ChromaticAberration
            offset={caOffset}
            blendFunction={BlendFunction.NORMAL}
            radialModulation={false}
            modulationOffset={0.5}
          />
        ) : <></>}
      </EffectComposer>
    </>
  );
}
