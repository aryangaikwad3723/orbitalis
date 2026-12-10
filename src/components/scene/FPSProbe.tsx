'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useStore } from '@/stores/useStore';

/**
 * R3F inner probe: lives in its own module so FPSMonitor UI never pulls
 * Three.js / React Three Fiber into the initial layout JS bundle.
 */
export default function FPSProbe() {
  const setMetrics = useStore((s) => s.setMetrics);
  const setQualityTier = useStore((s) => s.setQualityTier);
  const qualityTier = useStore((s) => s.qualityTier);
  const { gl } = useThree();

  const frames = useRef(0);
  const lastSample = useRef(0);
  const mountTimeRef = useRef(0);
  const lowStreak = useRef(0);
  const highStreak = useRef(0);

  useEffect(() => {
    const t = performance.now();
    lastSample.current = t;
    mountTimeRef.current = t;
  }, []);

  useFrame(() => {
    frames.current += 1;
    const now = performance.now();
    const elapsed = now - lastSample.current;
    if (elapsed >= 750) {
      const currentFps = Math.round((frames.current * 1000) / elapsed);
      setMetrics(currentFps, gl.info.render.calls);
      frames.current = 0;
      lastSample.current = now;

      // Ignore the first 2.0s of shader compile & texture decode so transient load stalls do not lock low quality
      if (now - mountTimeRef.current < 2000) return;

      if (currentFps < 36) {
        highStreak.current = 0;
        lowStreak.current += currentFps < 26 ? 2 : 1;
        if (lowStreak.current >= 2) {
          lowStreak.current = 0;
          if (qualityTier === 'ultra') setQualityTier('high');
          else if (qualityTier === 'high') setQualityTier('medium');
          else if (qualityTier === 'medium') setQualityTier('low');
        }
      } else if (currentFps >= 54) {
        lowStreak.current = 0;
        highStreak.current += 1;
        if (highStreak.current >= 4 && qualityTier === 'low') {
          highStreak.current = 0;
          setQualityTier('medium');
        }
      } else {
        lowStreak.current = 0;
        highStreak.current = 0;
      }
    }
  });

  return null;
}
