'use client';

import { useState, useEffect, useRef } from 'react';
import { PLANET_NAV_ITEMS as planets, SPEED_OF_LIGHT_KM_S } from '@/lib/constants';
import { useStore } from '@/stores/useStore';
import { IconPlay, IconPause } from '@/components/ui/Icons';
import { soundEngine } from '@/lib/audio/soundEngine';

const NEPTUNE_KM = 4_495_060_000;

function formatTimer(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function LightTravelBeam() {
  const [running, setRunning] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 100 | 500>(1);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [inView, setInView] = useState(false);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const unitSystem = useStore((s) => s.unitSystem);
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const lastTime = useRef<number>(0);
  const lastCrossedRef = useRef<number>(-1);

  const maxLightSec = NEPTUNE_KM / SPEED_OF_LIGHT_KM_S;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!running || reducedMotion || !inView) return;
    lastTime.current = performance.now();
    const tick = (now: number) => {
      if (document.hidden) {
        lastTime.current = now;
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const dt = (now - lastTime.current) / 1000;
      lastTime.current = now;
      setElapsedSec((prev) => {
        const next = prev + dt * speedMultiplier;
        return next > maxLightSec ? 0 : next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running, speedMultiplier, maxLightSec, reducedMotion, inView]);

  const distanceKm = elapsedSec * SPEED_OF_LIGHT_KM_S;
  const pct = Math.min(1, distanceKm / NEPTUNE_KM);

  // Trigger a soft celestial chime as the traveling photon crosses a planetary orbit
  useEffect(() => {
    if (!running || !inView) return;
    let passedIdx = -1;
    for (let i = 0; i < planets.length; i++) {
      if (distanceKm >= planets[i].distanceFromSunKm) passedIdx = i;
    }
    if (passedIdx > lastCrossedRef.current && passedIdx >= 0) {
      soundEngine.playPlanetPass(planets[passedIdx].slug);
    }
    lastCrossedRef.current = passedIdx;
  }, [distanceKm, running, inView]);

  // Render subtle wavefront ripples & linear light-cone beam across scaled Solar System
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 960;
    const h = canvas.clientHeight || 144;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const startX = 28;
    const endX = w - 28;
    const span = endX - startX;
    const cy = h * 0.48;

    // Fine astronomical scale ticks along the vacuum baseline
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let t = 0; t <= 30; t++) {
      const tx = startX + (t / 30) * span;
      const tickH = t % 5 === 0 ? 7 : 3;
      ctx.beginPath();
      ctx.moveTo(tx, cy - tickH);
      ctx.lineTo(tx, cy + tickH);
      ctx.stroke();
    }

    // Hairline vacuum baseline
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(startX, cy);
    ctx.lineTo(endX, cy);
    ctx.stroke();

    // Expanding subtle solar wave pulses
    const wavePhase = (elapsedSec * 0.45) % 1;
    for (let k = 0; k < 3; k++) {
      const p = (wavePhase + k * 0.33) % 1;
      ctx.strokeStyle = `rgba(255, 179, 71, ${(1 - p) * 0.28})`;
      ctx.beginPath();
      ctx.arc(startX, cy, 8 + p * 42, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    }

    // Active beam up to photon front
    const headX = startX + pct * span;
    const beamGrad = ctx.createLinearGradient(startX, cy, Math.max(startX + 4, headX), cy);
    beamGrad.addColorStop(0, 'rgba(255,179,71,0.18)');
    beamGrad.addColorStop(0.75, 'rgba(255,179,71,0.72)');
    beamGrad.addColorStop(1, '#FFF8E7');
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(startX, cy);
    ctx.lineTo(headX, cy);
    ctx.stroke();

    // Subtle soft atmospheric aura around beam
    const auraGrad = ctx.createLinearGradient(startX, cy, Math.max(startX + 4, headX), cy);
    auraGrad.addColorStop(0, 'rgba(255,179,71,0.02)');
    auraGrad.addColorStop(1, 'rgba(255,179,71,0.18)');
    ctx.strokeStyle = auraGrad;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(startX, cy);
    ctx.lineTo(headX, cy);
    ctx.stroke();

    // Solar origin dot & ring
    ctx.fillStyle = '#FFB347';
    ctx.beginPath();
    ctx.arc(startX, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Planet checkpoints on true linear AU span
    for (let i = 0; i < planets.length; i++) {
      const p = planets[i];
      const px = startX + (p.distanceFromSunKm / NEPTUNE_KM) * span;
      const reached = distanceKm >= p.distanceFromSunKm;
      if (reached) {
        ctx.strokeStyle = `${p.color}55`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, cy, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = reached ? p.color : '#161A26';
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(px, cy, reached ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (i >= 4 || i === 0) {
        ctx.fillStyle = reached ? '#F1F2F4' : '#747A86';
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.name, px, i % 2 === 0 ? cy - 16 : cy + 24);
      }
    }

    // Glowing photon head + precision vertical targeting crosshair
    ctx.strokeStyle = 'rgba(255, 248, 231, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(headX, cy - 22);
    ctx.lineTo(headX, cy - 7);
    ctx.moveTo(headX, cy + 7);
    ctx.lineTo(headX, cy + 22);
    ctx.stroke();

    const headGlow = ctx.createRadialGradient(headX, cy, 0, headX, cy, 20);
    headGlow.addColorStop(0, 'rgba(255,248,231,0.98)');
    headGlow.addColorStop(0.3, 'rgba(255,179,71,0.6)');
    headGlow.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = headGlow;
    ctx.beginPath();
    ctx.arc(headX, cy, 20, 0, Math.PI * 2);
    ctx.fill();
  }, [elapsedSec, distanceKm, pct]);

  const distanceText =
    unitSystem === 'imperial'
      ? `${Math.round(distanceKm * 0.621371).toLocaleString()} mi`
      : `${Math.round(distanceKm).toLocaleString()} km`;

  return (
    <section
      ref={sectionRef}
      id="light-travel"
      className="relative min-h-[100dvh] flex flex-col justify-center px-6 sm:px-12 py-28 sm:py-36"
      aria-label="Speed of light travel beam"
    >
      <div className="max-w-6xl w-full mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-10">
          <div className="lg:col-span-7" data-reveal="">
            <h2
              className="font-[family-name:var(--font-display)] font-bold leading-[1.02] tracking-[-0.02em] text-[#F1F2F4]"
              style={{ fontSize: 'var(--text-section)' }}
            >
              Light speed
              <br />
              in the void.
            </h2>
            <p className="mt-5 text-base font-medium text-[#F1F2F4] max-w-xl leading-snug">
              8 minutes 20 seconds to Earth. 4 hours 10 minutes to Neptune.
            </p>
            <p className="mt-3 text-base text-[#F1F2F4]/80 max-w-lg leading-relaxed">
              Even at {unitSystem === 'imperial' ? '186,282 miles every second' : '299,792 kilometres every second'}, sunlight looks almost stationary across the empty ocean between worlds.
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:items-end gap-4" data-reveal="">
            <div className="relative w-full max-w-xs overflow-hidden rounded-xl border border-white/14 bg-[#0B0D14] group shadow-[0_16px_44px_-18px_rgba(255,179,71,0.28)]">
              <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#05060A]/80 backdrop-blur-md border border-white/12 text-[10px] font-[family-name:var(--font-mono)] tracking-wider uppercase text-[#FFB347]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FFB347] animate-pulse" aria-hidden="true" />
                Hinode · EUV 171Å
              </div>
              {reducedMotion ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src="/videos/solar-flare-from-hinode-in-ca-ii-poster.jpg"
                  alt="Solar chromosphere flare photographed by Hinode observatory"
                  width={854}
                  height={428}
                  className="w-full h-28 object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <video
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  poster="/videos/solar-flare-from-hinode-in-ca-ii-poster.jpg"
                  width={854}
                  height={428}
                  aria-label="Hinode spacecraft observation of solar flare photon origin"
                  className="w-full h-28 object-cover block transition-transform duration-700 group-hover:scale-105"
                >
                  <source src="/videos/solar-flare-from-hinode-in-ca-ii.webm" type="video/webm" />
                </video>
              )}
            </div>
            <div className="sm:text-right">
              <div className="text-3xl font-bold tabular-nums text-[#FFB347] font-[family-name:var(--font-display)] tracking-tight">
                {formatTimer(elapsedSec)}
              </div>
              <p className="text-xs font-[family-name:var(--font-mono)] text-[var(--color-muted)] tabular-nums mt-0.5">
                {distanceText} travelled · {speedMultiplier}× c
              </p>
            </div>
          </div>
        </div>

        {/* Glassmorphic Photon Wavefront Observatory */}
        <div className="orbital-panel p-5 sm:p-8 overflow-hidden" data-reveal="">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-16 w-72 h-72 rounded-full opacity-35 blur-3xl"
            style={{ background: 'radial-gradient(circle, rgba(255,179,71,0.35), transparent 70%)' }}
          />
          <div className="relative flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-white/[0.08] text-[11px] font-[family-name:var(--font-mono)] tracking-wider uppercase text-[#8A8F98]">
            <span>Photon Telemetry · Linear 0 – 30.07 AU</span>
            <span className="text-[#FFB347] tabular-nums">{(pct * 100).toFixed(2)}% to Neptune</span>
          </div>

          <canvas
            ref={canvasRef}
            className="relative w-full h-36 block"
            aria-label="Real-time photon wavefront across the Solar System"
          />

          <div className="relative mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setRunning((r) => !r);
                  soundEngine.playUiClick('toggle');
                }}
                className="btn-pill text-sm border border-white/12"
              >
                {running ? <IconPause size={14} /> : <IconPlay size={14} />}
                {running ? 'Pause photon' : 'Resume photon'}
              </button>
              <button
                type="button"
                data-sfx="custom"
                onClick={() => {
                  lastCrossedRef.current = -1;
                  setElapsedSec(0);
                  soundEngine.playPhotonLaunch();
                }}
                className="btn-pill text-sm border border-white/12"
              >
                Reset to Sun
              </button>
              <button
                type="button"
                data-sfx="custom"
                onClick={() => {
                  soundEngine.playPhotonLaunch();
                  window.dispatchEvent(new CustomEvent('scale:photonMode', { detail: { active: true } }));
                }}
                className="btn-pill btn-pill--accent text-sm shadow-[0_0_24px_rgba(255,179,71,0.28)]"
              >
                Follow 1× live photon
              </button>
            </div>

            <div
              className="inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.04] border border-white/10"
              role="group"
              aria-label="Photon playback speed"
            >
              {([1, 100, 500] as const).map((mult) => (
                <button
                  key={mult}
                  type="button"
                  onClick={() => setSpeedMultiplier(mult)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm tabular-nums min-h-[40px] transition-all ${
                    speedMultiplier === mult
                      ? 'bg-[#FFB347] text-[#05060A] font-bold shadow-[0_0_16px_rgba(255,179,71,0.35)]'
                      : 'text-[var(--color-muted)] hover:text-white'
                  }`}
                >
                  {mult === 1 ? '1× Real time' : `${mult}×`}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mt-7 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {planets.map((p) => {
              const sec = p.distanceFromSunKm / SPEED_OF_LIGHT_KM_S;
              const mins = Math.round(sec / 60);
              const label =
                mins >= 60
                  ? `${Math.floor(mins / 60)}h ${mins % 60}m`
                  : `${(sec / 60).toFixed(1)}m`;
              const reached = distanceKm >= p.distanceFromSunKm;
              return (
                <button
                  key={p.slug}
                  type="button"
                  data-sfx="custom"
                  onClick={() => {
                    setElapsedSec(sec);
                    soundEngine.playPlanetPass(p.slug);
                  }}
                  className={`group relative overflow-hidden rounded-xl border p-3.5 text-left transition-all duration-300 hover:-translate-y-0.5 ${
                    reached
                      ? 'border-white/25 bg-white/[0.06]'
                      : 'border-white/[0.08] bg-[#05060A]/65 hover:border-white/20 hover:bg-white/[0.05]'
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-6 -right-6 w-16 h-16 rounded-full opacity-0 group-hover:opacity-60 transition-opacity duration-300 blur-xl"
                    style={{ background: p.color }}
                  />
                  <span className="relative flex items-center justify-between gap-1.5 text-sm font-medium text-[#F1F2F4]">
                    <span className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 transition-transform duration-300 group-hover:scale-125"
                        style={{
                          background: p.color,
                          boxShadow: reached ? `0 0 10px ${p.color}` : 'none',
                        }}
                      />
                      {p.name}
                    </span>
                    {reached && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80]" title="Reached by photon" />
                    )}
                  </span>
                  <span className="relative block mt-1.5 font-[family-name:var(--font-mono)] text-xs text-[#FFB347] tabular-nums">
                    {label}
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] transition-all duration-300"
                    style={{
                      background: reached ? p.color : 'rgba(255,255,255,0.06)',
                      opacity: reached ? 0.85 : 0.4,
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
