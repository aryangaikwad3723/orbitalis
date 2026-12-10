'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '@/stores/useStore';
import { getPlanets } from '@/lib/data/planets';
import { useFocusTrap } from '@/lib/hooks/useFocusTrap';
import { soundEngine } from '@/lib/audio/soundEngine';
import { IconClose } from './Icons';

const planets = getPlanets();
const VOLUME_LEVELS = [1, 0.6, 0.3] as const;

export default function MenuOverlay() {
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const unitSystem = useStore((s) => s.unitSystem);
  const opticsPreset = useStore((s) => s.opticsPreset);
  const soundEnabled = useStore((s) => s.soundEnabled);
  const textOnlyMode = useStore((s) => s.textOnlyMode);
  const visitedPlanets = useStore((s) => s.visitedPlanets);
  const setMenuOpen = useStore((s) => s.setMenuOpen);
  const toggleUnitSystem = useStore((s) => s.toggleUnitSystem);
  const toggleOpticsPreset = useStore((s) => s.toggleOpticsPreset);
  const toggleTextOnlyMode = useStore((s) => s.toggleTextOnlyMode);
  const [volumeLevel, setVolumeLevel] = useState<number>(() => soundEngine.getMasterVolume());

  const cycleVolume = () => {
    const idx = VOLUME_LEVELS.findIndex((v) => Math.abs(v - volumeLevel) < 0.08);
    const next = VOLUME_LEVELS[(idx + 1) % VOLUME_LEVELS.length];
    soundEngine.setMasterVolume(next);
    setVolumeLevel(next);
    if (!soundEnabled) useStore.getState().toggleSound();
  };

  useFocusTrap(true, menuRef);

  return (
    <div
      ref={menuRef}
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      className="fixed inset-0 bg-[#05060A]/96 backdrop-blur-2xl flex flex-col justify-between p-6 sm:p-12 overflow-y-auto animate-fade-in"
      style={{ zIndex: 'var(--z-modal, 50)' }}
    >
      <div className="flex items-center justify-between">
        <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-[0.22em] uppercase">
          Orbitalis · {visitedPlanets.length}/8 worlds
        </span>
        <button
          type="button"
          onClick={() => setMenuOpen(false)}
          className="bg-white/[0.08] hover:bg-white/[0.16] w-11 h-11 flex items-center justify-center rounded-full transition-colors"
          aria-label="Close menu"
        >
          <IconClose />
        </button>
      </div>

      <nav className="my-auto grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl w-full mx-auto">
        <ul className="flex flex-col gap-3">
          {[
            { label: 'Guided Tour', href: '/' },
            { label: 'Free Explore', href: '/explore' },
            { label: 'Compare & Sky', href: '/compare' },
            { label: 'Missions', href: '/missions' },
            { label: 'Quiz', href: '/quiz' },
            { label: 'Credits & Passport', href: '/about' },
          ].map((item) => {
            const active = pathname === item.href;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`font-[family-name:var(--font-display)] text-3xl sm:text-5xl font-bold transition-colors inline-flex items-center gap-4 py-1 ${
                    active ? 'text-[#FFB347]' : 'hover:text-[#FFB347]'
                  }`}
                >
                  {active && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FFB347] shadow-[0_0_12px_#FFB347]" aria-hidden="true" />
                  )}
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-col justify-end">
          <p className="text-sm text-[var(--color-muted)] mb-4">
            Jump directly to a world
          </p>
          <div className="flex flex-wrap gap-2">
            {planets.map((p) => {
              const visited = visitedPlanets.includes(p.slug);
              return (
                <Link
                  key={p.slug}
                  href={`/planet/${p.slug}`}
                  onClick={() => {
                    if (
                      typeof window !== 'undefined' &&
                      !window.location.pathname.startsWith('/planet/')
                    ) {
                      useStore
                        .getState()
                        .setReturnHref(`${window.location.pathname}${window.location.search}`);
                    }
                    setMenuOpen(false);
                  }}
                  className="btn-pill text-sm"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: p.color }}
                  />
                  {p.name}
                  {visited && <span className="text-[#FFB347]">✓</span>}
                </Link>
              );
            })}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleUnitSystem}
              className="btn-pill text-sm"
            >
              Units: {unitSystem === 'metric' ? 'Metric (km, °C)' : 'Imperial (mi, °F)'}
            </button>
            <button
              type="button"
              onClick={toggleOpticsPreset}
              className="btn-pill text-sm"
            >
              Optics: {opticsPreset === 'cinema' ? 'Cinema HDR' : 'Optical Crisp'}
            </button>
            <button
              type="button"
              onClick={cycleVolume}
              className="btn-pill text-sm"
              title="Cycle procedural audio level (100% / 60% / 30%)"
            >
              Audio: {Math.round(volumeLevel * 100)}%
            </button>
            <button
              type="button"
              onClick={toggleTextOnlyMode}
              className="btn-pill text-sm"
            >
              {textOnlyMode ? 'View: Photo Mode (Restore 3D)' : 'View: 3D WebGL'}
            </button>
          </div>
        </div>
      </nav>

      <p className="text-sm text-[var(--color-muted)] flex flex-wrap items-center gap-2">
        <span>Shortcuts:</span>
        <kbd className="px-2 py-0.5 rounded bg-white/[0.08] border border-white/12 text-[#F1F2F4] text-xs font-[family-name:var(--font-mono)]">←</kbd>
        <kbd className="px-2 py-0.5 rounded bg-white/[0.08] border border-white/12 text-[#F1F2F4] text-xs font-[family-name:var(--font-mono)]">→</kbd>
        <span>Worlds ·</span>
        <kbd className="px-2 py-0.5 rounded bg-white/[0.08] border border-white/12 text-[#F1F2F4] text-xs font-[family-name:var(--font-mono)]">/</kbd>
        <span>Search ·</span>
        <kbd className="px-2 py-0.5 rounded bg-white/[0.08] border border-white/12 text-[#F1F2F4] text-xs font-[family-name:var(--font-mono)]">?</kbd>
        <span>Overlay · Type &ldquo;voyager&rdquo;</span>
      </p>
    </div>
  );
}
