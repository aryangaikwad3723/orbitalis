'use client';

import { useEffect, useState, useRef } from 'react';
import { LazyMotion, domAnimation, m, AnimatePresence } from 'framer-motion';
import { useStore } from '@/stores/useStore';
import { useFocusTrap } from '@/lib/hooks/useFocusTrap';
import { soundEngine } from '@/lib/audio/soundEngine';
import { IconClose } from './Icons';

// Voyager 1 moves ~16.999 km/s away from the Sun (~3.59 AU/yr)
const BASE_VOYAGER_KM = 24_700_000_000;
const BASE_EPOCH_MS = Date.UTC(2025, 0, 1);
const CHORD_FREQS = [130.81, 196.0, 246.94, 293.66, 329.63, 523.25];

export default function GoldenRecordModal() {
  const open = useStore((s) => s.goldenRecordOpen);
  const setOpen = useStore((s) => s.setGoldenRecordOpen);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const unitSystem = useStore((s) => s.unitSystem);
  const markExtraExplored = useStore((s) => s.markExtraExplored);
  const [liveKm, setLiveKm] = useState(BASE_VOYAGER_KM);
  const [resonating, setResonating] = useState(false);
  const spectrumRef = useRef<HTMLCanvasElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(open, dialogRef);

  useEffect(() => {
    if (open) {
      markExtraExplored('golden-record');
    }
  }, [open, markExtraExplored]);

  useEffect(() => {
    if (!open) return;
    const tick = () => {
      const elapsedSec = (Date.now() - BASE_EPOCH_MS) / 1000;
      setLiveKm(Math.round(BASE_VOYAGER_KM + elapsedSec * 16.999));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const canvas = spectrumRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const t = (now - start) * 0.001;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth || 320;
      const h = canvas.clientHeight || 42;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const bars = 28;
      const gap = 3;
      const barW = (w - gap * (bars - 1)) / bars;
      for (let i = 0; i < bars; i++) {
        const freq = CHORD_FREQS[i % CHORD_FREQS.length];
        const phase = i * 0.42;
        const energy = resonating && !reducedMotion
          ? 0.25 + 0.75 * Math.abs(Math.sin(t * (freq * 0.015) + phase) * Math.cos(t * 2.1 + i * 0.2))
          : 0.14 + 0.12 * Math.abs(Math.sin((reducedMotion ? 0.4 : t * 0.9) + i * 0.35));
        const bh = Math.max(4, energy * (h - 6));
        const x = i * (barW + gap);
        const y = (h - bh) * 0.5;
        ctx.fillStyle = resonating ? '#FFB347' : 'rgba(255, 179, 71, 0.35)';
        ctx.fillRect(x, y, barW, bh);
      }
      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [open, resonating, reducedMotion]);

  return (
    <LazyMotion features={domAnimation}>
      <AnimatePresence>
      {open && (
        <m.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Voyager Golden Record"
          className="fixed inset-0 flex items-center justify-center p-4 bg-[#05060A]/85 backdrop-blur-xl"
          style={{ zIndex: 'var(--z-modal, 50)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
        >
          <m.div
            className="orbital-panel max-w-xl w-full p-6 sm:p-8 relative"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10"
              aria-label="Close Golden Record modal"
            >
              <IconClose />
            </button>

            <div className="flex flex-col sm:flex-row gap-6 items-center">
              {/* Geometric engraved Pulsar Map & Record motif (SVG) */}
              <div className={`shrink-0 w-36 h-36 rounded-full bg-[#FFB347]/10 flex items-center justify-center relative transition-transform duration-700 ${resonating ? 'scale-105' : ''}`}>
                {resonating && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[#FFB347]/20 animate-ping"
                  />
                )}
                <svg viewBox="0 0 120 120" className="w-28 h-28 text-[#FFB347]" fill="none" stroke="currentColor" strokeWidth="1.2">
                  <circle cx="60" cy="60" r="52" opacity="0.4" />
                  <circle cx="60" cy="60" r="36" opacity="0.6" />
                  <circle cx="60" cy="60" r="14" />
                  {/* Pulsar map rays */}
                  <line x1="60" y1="60" x2="18" y2="28" />
                  <line x1="60" y1="60" x2="102" y2="34" />
                  <line x1="60" y1="60" x2="96" y2="96" />
                  <line x1="60" y1="60" x2="24" y2="88" />
                  <line x1="60" y1="60" x2="60" y2="10" />
                  <line x1="60" y1="60" x2="10" y2="62" />
                </svg>
              </div>

              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#F1F2F4]">
                  The Golden Record
                </h2>
                <p className="mt-2 text-sm text-[var(--color-text)]/85 leading-relaxed">
                  A gold-plated copper phonograph carried aboard Voyager 1 and 2 — greetings in 55 languages, whales, thunder, and Bach drifting out into interstellar dark.
                </p>
                <p className="mt-3 text-sm text-[#FFB347] tabular-nums">
                  Voyager 1 ·{' '}
                  {unitSystem === 'imperial'
                    ? `${Math.round(liveKm * 0.621371).toLocaleString()} mi`
                    : `${liveKm.toLocaleString()} km`}{' '}
                  from Earth
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
              <canvas
                ref={spectrumRef}
                className="w-full h-10 block"
                aria-label="Harmonic Golden Record frequency spectrum"
              />
            </div>

            <div className="mt-5 pt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playGoldenRecordChord();
                  setResonating(true);
                  setTimeout(() => setResonating(false), 3200);
                }}
                className="btn-pill btn-pill--accent"
              >
                {resonating ? 'Resonating chord…' : 'Resonate harmonic chord'}
              </button>
              <a
                href="https://voyager.jpl.nasa.gov/golden-record/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[var(--color-muted)] hover:text-[#F1F2F4] underline underline-offset-4"
              >
                NASA JPL Golden Record archive
              </a>
            </div>
          </m.div>
        </m.div>
      )}
      </AnimatePresence>
    </LazyMotion>
  );
}
