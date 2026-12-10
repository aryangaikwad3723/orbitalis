'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import type { Planet, UnitSystem } from '@/lib/types';
import { useStore } from '@/stores/useStore';
import { soundEngine } from '@/lib/audio/soundEngine';

interface ProbeTrailPt {
  x: number;
  y: number;
}

export default function GravityWellSimulator({
  planet,
  unitSystem,
}: {
  planet: Planet;
  unitSystem: UnitSystem;
}) {
  const reducedMotion = useStore((s) => s.reducedMotion);
  // Compute real escape velocity sqrt(2 * g * R_meters) in km/s
  const vEscKms = Math.sqrt(2 * planet.gravity * (planet.radiusKm * 1000)) / 1000;
  const [launchKms, setLaunchKms] = useState(12);
  const [statusLabel, setStatusLabel] = useState('Set speed and fire probe across the potential funnel');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const simRef = useRef<{
    running: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    trail: ProbeTrailPt[];
    outcome: 'idle' | 'flying' | 'orbit' | 'impact' | 'escaped';
  }>({
    running: false,
    x: 0.72,
    y: 0.14,
    vx: 0,
    vy: 0,
    trail: [],
    outcome: 'idle',
  });

  const wellDepth = Math.min(1.0, Math.max(0.2, vEscKms / 62));

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 560;
    const h = canvas.clientHeight || 250;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.36;
    const scaleX = w * 0.42;
    const scaleY = h * 0.22;

    const project = (nx: number, ny: number) => {
      const r = Math.hypot(nx, ny);
      const dip = (wellDepth * 0.62) / (r + 0.14);
      return {
        sx: cx + nx * scaleX,
        sy: cy + ny * scaleY + Math.min(h * 0.52, dip * 36),
      };
    };

    // Warped spacetime funnel rings & radial geodesics
    ctx.strokeStyle = 'rgba(255,255,255,0.11)';
    ctx.lineWidth = 1;
    [0.2, 0.4, 0.65, 0.92].forEach((rad) => {
      ctx.beginPath();
      for (let a = 0; a <= 64; a++) {
        const th = (a / 64) * Math.PI * 2;
        const p = project(Math.cos(th) * rad, Math.sin(th) * rad);
        if (a === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();
    });

    for (let k = 0; k < 12; k++) {
      const th = (k / 12) * Math.PI * 2;
      ctx.beginPath();
      for (let s = 0; s <= 16; s++) {
        const rad = 0.08 + (s / 16) * 0.86;
        const p = project(Math.cos(th) * rad, Math.sin(th) * rad);
        if (s === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();
    }

    // Center world mass seated in gravity throat
    const coreP = project(0, 0);
    ctx.fillStyle = planet.color;
    ctx.beginPath();
    ctx.arc(coreP.sx, coreP.sy, 11, 0, Math.PI * 2);
    ctx.fill();

    // Probe trail
    const st = simRef.current;
    if (st.trail.length > 1) {
      ctx.strokeStyle =
        st.outcome === 'escaped'
          ? '#4ADE80'
          : st.outcome === 'impact'
            ? '#F87171'
            : '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      st.trail.forEach((pt, idx) => {
        const pp = project(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(pp.sx, pp.sy);
        else ctx.lineTo(pp.sx, pp.sy);
      });
      ctx.stroke();
    }

    const head = project(st.x, st.y);
    ctx.fillStyle = '#FFF8E7';
    ctx.beginPath();
    ctx.arc(head.sx, head.sy, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }, [planet.color, wellDepth]);

  useEffect(() => {
    simRef.current = {
      running: false,
      x: 0.72,
      y: 0.14,
      vx: 0,
      vy: 0,
      trail: [{ x: 0.72, y: 0.14 }],
      outcome: 'idle',
    };
    renderFrame();
    return () => cancelAnimationFrame(rafRef.current);
  }, [planet.slug, renderFrame]);

  const fireProbe = () => {
    cancelAnimationFrame(rafRef.current);
    soundEngine.playGravityWellOutcome('launch');
    const ratio = launchKms / vEscKms;
    // Normalized 2D central force constant mu so circular velocity at r0=0.73 is sqrt(mu / r0) = v_esc / sqrt(2)
    const r0 = 0.73;
    const mu = 0.24;
    const vCircular = Math.sqrt(mu / r0);
    const vLaunch = vCircular * Math.SQRT2 * ratio;

    simRef.current = {
      running: true,
      x: r0,
      y: 0.0,
      vx: -vLaunch * 0.12,
      vy: vLaunch * 0.99,
      trail: [{ x: r0, y: 0.0 }],
      outcome: 'flying',
    };
    setStatusLabel('Probe coasting through gravity well…');

    if (reducedMotion) {
      // Advance deterministically 160 steps without rAF animation loop
      const st = simRef.current;
      for (let i = 0; i < 160; i++) {
        const r = Math.hypot(st.x, st.y);
        if (r < 0.09) {
          st.outcome = 'impact';
          break;
        }
        if (r > 1.05) {
          st.outcome = 'escaped';
          break;
        }
        const f = -mu / Math.pow(r + 0.02, 3);
        st.vx += f * st.x * 0.02;
        st.vy += f * st.y * 0.02;
        st.x += st.vx * 0.02;
        st.y += st.vy * 0.02;
        st.trail.push({ x: st.x, y: st.y });
      }
      if (st.outcome === 'flying') st.outcome = 'orbit';
      st.running = false;
      if (st.outcome !== 'idle') {
        soundEngine.playGravityWellOutcome(st.outcome);
      }
      setStatusLabel(
        st.outcome === 'escaped'
          ? `Escaped ${planet.name} gravity well (${launchKms.toFixed(1)} ≥ ${vEscKms.toFixed(1)} km/s)`
          : st.outcome === 'impact'
            ? `Captured inward (${launchKms.toFixed(1)} km/s below orbital velocity)`
            : `Entered bound orbit around ${planet.name}`,
      );
      renderFrame();
      return;
    }

    let steps = 0;
    const step = () => {
      const st = simRef.current;
      if (!st.running) return;
      const dt = 0.025;
      for (let k = 0; k < 2; k++) {
        const r = Math.hypot(st.x, st.y);
        if (r < 0.085) {
          st.running = false;
          st.outcome = 'impact';
          soundEngine.playGravityWellOutcome('impact');
          setStatusLabel(`Suborbital impact on ${planet.name} (${launchKms.toFixed(1)} km/s)`);
          break;
        }
        if (r > 1.06) {
          st.running = false;
          st.outcome = 'escaped';
          soundEngine.playGravityWellOutcome('escaped');
          setStatusLabel(`Escaped ${planet.name} gravity well — hyperbolic trajectory`);
          break;
        }
        const aFactor = -mu / Math.pow(r + 0.015, 3);
        st.vx += aFactor * st.x * dt;
        st.vy += aFactor * st.y * dt;
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        st.trail.push({ x: st.x, y: st.y });
      }
      steps++;
      if (st.running && steps > 260) {
        st.running = false;
        st.outcome = 'orbit';
        soundEngine.playGravityWellOutcome('orbit');
        setStatusLabel(`Stable bound orbit captured (${launchKms.toFixed(1)} < ${vEscKms.toFixed(1)} km/s)`);
      }
      renderFrame();
      if (st.running) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const displayEsc =
    unitSystem === 'imperial'
      ? `${(vEscKms * 0.621371).toFixed(2)} mi/s`
      : `${vEscKms.toFixed(2)} km/s`;
  const displayLaunch =
    unitSystem === 'imperial'
      ? `${(launchKms * 0.621371).toFixed(1)} mi/s`
      : `${launchKms.toFixed(1)} km/s`;

  return (
    <section className="orbital-panel p-6 sm:p-8 mb-14" aria-label="Escape velocity gravity well simulator">
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
            {planet.name} gravity well &amp; escape simulator
          </h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            True escape threshold: <span className="text-[#FFB347] tabular-nums">{displayEsc}</span>. Fire a test probe to feel orbital capture versus escape.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setLaunchKms(Math.max(2, Number((vEscKms * 0.45).toFixed(1))))}
            className="px-3 py-1.5 rounded-full bg-white/[0.06] text-sm text-[var(--color-muted)] hover:text-[#F1F2F4]"
          >
            Low burn
          </button>
          <button
            type="button"
            onClick={() => setLaunchKms(Math.min(70, Number((vEscKms * 1.04).toFixed(1))))}
            className="px-3 py-1.5 rounded-full bg-white/[0.06] text-sm text-[var(--color-muted)] hover:text-[#F1F2F4]"
          >
            Match escape
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 rounded-xl bg-[#05060A]/85 border border-white/[0.08] p-3">
          <canvas
            ref={canvasRef}
            className="w-full h-60 block"
            aria-label={`Interactive gravity well funnel simulation around ${planet.name}`}
          />
        </div>
        <div className="lg:col-span-5 space-y-4">
          <label className="block space-y-2 text-sm">
            <span className="flex justify-between">
              <span className="text-[var(--color-muted)]">Launch speed</span>
              <span className="text-[#38BDF8] tabular-nums font-medium">{displayLaunch}</span>
            </span>
            <input
              type="range"
              min={2}
              max={70}
              step={0.5}
              value={launchKms}
              onChange={(e) => {
                const val = Number(e.target.value);
                setLaunchKms(val);
                soundEngine.playScrollNotch((val / 70) * 30);
              }}
              aria-label="Probe launch speed"
              className="orbital-slider w-full"
            />
          </label>
          <div className="flex flex-wrap gap-3 items-center">
            <button type="button" onClick={fireProbe} className="btn-pill btn-pill--accent text-sm">
              Launch probe
            </button>
            <span className="text-sm text-[var(--color-muted)]">{statusLabel}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
