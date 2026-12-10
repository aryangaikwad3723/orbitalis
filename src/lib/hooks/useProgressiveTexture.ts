'use client';

import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { useStore } from '@/stores/useStore';

const textureCache = new Map<string, THREE.Texture>();
const loader = typeof window !== 'undefined' ? new THREE.TextureLoader() : null;

function resolvePath(base2kPath: string, tier: 'blur' | '1k' | '2k'): string {
  if (tier === '2k') return base2kPath;
  return base2kPath.replace('/textures/2k_', `/textures/${tier}_`);
}

function loadCached(url: string, isSRGB = true): Promise<THREE.Texture> {
  const existing = textureCache.get(url);
  if (existing) return Promise.resolve(existing);

  return new Promise((resolve, reject) => {
    if (!loader) {
      reject(new Error('No TextureLoader in SSR'));
      return;
    }
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        textureCache.set(url, tex);
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

/**
 * Progressive texture hook:
 * 1. Immediately loads tiny 64px blur placeholder so meshes never render flat
 * 2. Upgrades to 1K (mobile / low tier) or 2K (desktop) once ready
 */
export function useProgressiveTexture(
  path2k?: string,
  options: { srgb?: boolean; enabled?: boolean } = {},
): THREE.Texture | null {
  const { srgb = true, enabled = true } = options;
  const isMobile = useStore((s) => s.isMobile);
  const qualityTier = useStore((s) => s.qualityTier);
  const [texture, setTexture] = useState<THREE.Texture | null>(() => {
    if (!path2k) return null;
    const target = resolvePath(path2k, isMobile || qualityTier === 'low' ? '1k' : '2k');
    return textureCache.get(target) ?? textureCache.get(resolvePath(path2k, 'blur')) ?? null;
  });

  useEffect(() => {
    if (!path2k || !enabled) return;
    let cancelled = false;

    const targetTier = isMobile || qualityTier === 'low' ? '1k' : '2k';
    const blurUrl = resolvePath(path2k, 'blur');
    const hiUrl = resolvePath(path2k, targetTier);

    // Step 1: fast blur placeholder
    loadCached(blurUrl, srgb)
      .then((tex) => {
        if (!cancelled && !textureCache.has(hiUrl)) {
          setTexture(tex);
        }
      })
      .catch(() => {});

    // Step 2: full target resolution
    loadCached(hiUrl, srgb)
      .then((tex) => {
        if (!cancelled) setTexture(tex);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [path2k, isMobile, qualityTier, srgb, enabled]);

  return texture;
}

/** Preload only the next planet's textures cleanly ahead of camera arrival */
export function preloadTexture(path2k: string, isMobile: boolean) {
  const url = resolvePath(path2k, isMobile ? '1k' : '2k');
  void loadCached(url, true).catch(() => {});
}
