'use client';

import { useEffect, useRef } from 'react';
import { useStore } from '@/stores/useStore';
import { getPlanets } from '@/lib/data/planets';

const planets = getPlanets();
const PLANET_META = Object.fromEntries(planets.map((p) => [p.slug, p]));

interface ReticleDetail {
  slug: string;
  xPct: number;
  yPct: number;
  visible: boolean;
}

/**
 * Screen-projected 1px optical targeting reticle anchored directly onto the active 3D planet.
 * Updates DOM transform via ref without React re-renders.
 */
export default function PlanetReticleOverlay() {
  const inPlanetsRange = useStore((s) => s.scrollProgress > 0.1 && s.scrollProgress < 0.76);
  const isLoading = useStore((s) => s.isLoading);
  const isExploreMode = useStore((s) => s.isExploreMode);
  const zenMode = useStore((s) => s.zenMode);
  const textOnlyMode = useStore((s) => s.textOnlyMode);
  const noWebGLFallback = useStore((s) => s.noWebGLFallback);

  const reticleRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const onReticle = (e: Event) => {
      const d = (e as CustomEvent<ReticleDetail>).detail;
      const el = reticleRef.current;
      if (!el || !d) return;
      if (!d.visible) {
        el.style.opacity = '0';
        return;
      }
      el.style.opacity = '1';
      el.style.transform = `translate3d(${d.xPct.toFixed(2)}vw, ${d.yPct.toFixed(2)}vh, 0) translate(-50%, -50%)`;
      const meta = PLANET_META[d.slug];
      if (meta && labelRef.current && dotRef.current) {
        labelRef.current.textContent = `${meta.name.toUpperCase()} · ${meta.semiMajorAxisAU} AU`;
        dotRef.current.style.background = meta.color;
      }
    };

    window.addEventListener('scale:reticle', onReticle);
    return () => window.removeEventListener('scale:reticle', onReticle);
  }, []);

  if (isLoading || isExploreMode || zenMode || textOnlyMode || noWebGLFallback) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none hidden md:block transition-opacity duration-500 ${
        inPlanetsRange ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ zIndex: 'var(--z-overlay, 10)' }}
    >
      <div
        ref={reticleRef}
        className="fixed top-0 left-0 transition-opacity duration-300"
        style={{ transform: 'translate3d(50vw, 50vh, 0) translate(-50%, -50%)', willChange: 'transform', opacity: 0 }}
      >
        <div className="relative flex items-center">
          <span className="block w-8 h-8 rounded-full border border-white/25 shadow-[0_0_16px_rgba(255,255,255,0.12)]" />
          <span className="block w-8 h-px bg-white/25 ml-1" />
          <div className="ml-2 flex items-center gap-1.5 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-[#05060A]/70 backdrop-blur-md border border-white/10">
            <span ref={dotRef} className="w-1.5 h-1.5 rounded-full bg-[#FFB347]" />
            <span
              ref={labelRef}
              className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.16em] text-[#F1F2F4]/80"
            >
              EARTH · 1 AU
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
