'use client';

import { useState, useEffect, useRef } from 'react';
import { useStore } from '@/stores/useStore';
import GlossaryTerm from '@/components/ui/GlossaryTerm';
import { soundEngine } from '@/lib/audio/soundEngine';

const SCALE_STOPS = [
  {
    id: 'sun',
    label: 'Sun',
    object: '14 cm bowling ball',
    distanceM: 0,
    diameterMm: 140,
    sizeLabel: '140 mm',
    color: '#FFB347',
  },
  {
    id: 'mercury',
    label: 'Mercury',
    object: 'Half grain of sand',
    distanceM: 5.8,
    diameterMm: 0.5,
    sizeLabel: '0.5 mm',
    color: '#B5A7A7',
  },
  {
    id: 'earth',
    label: 'Earth',
    object: '1.3 mm peppercorn',
    distanceM: 15.0,
    diameterMm: 1.3,
    sizeLabel: '1.3 mm',
    color: '#6B93D6',
  },
  {
    id: 'jupiter',
    label: 'Jupiter',
    object: '14.3 mm walnut',
    distanceM: 78.0,
    diameterMm: 14.3,
    sizeLabel: '14.3 mm',
    color: '#C88B3A',
  },
  {
    id: 'neptune',
    label: 'Neptune',
    object: '4.9 mm blueberry',
    distanceM: 451.0,
    diameterMm: 4.9,
    sizeLabel: '4.9 mm',
    color: '#3F54BA',
  },
];

const ALL_VOID_MARKERS = [
  { label: 'Sun', distanceM: 0, au: 0, color: '#FFB347' },
  { label: 'Mercury', distanceM: 5.8, au: 0.39, color: '#B5A7A7' },
  { label: 'Venus', distanceM: 10.8, au: 0.72, color: '#E8CDA0' },
  { label: 'Earth', distanceM: 15.0, au: 1.0, color: '#6B93D6' },
  { label: 'Mars', distanceM: 22.8, au: 1.52, color: '#C1440E' },
  { label: 'Jupiter', distanceM: 78.0, au: 5.2, color: '#C88B3A' },
  { label: 'Saturn', distanceM: 143.0, au: 9.54, color: '#E4D191' },
  { label: 'Uranus', distanceM: 287.0, au: 19.2, color: '#73C2D1' },
  { label: 'Neptune', distanceM: 451.0, au: 30.07, color: '#3F54BA' },
];

export default function ScaleReveal() {
  const [selectedId, setSelectedId] = useState('earth');
  const [voidMeters, setVoidMeters] = useState(15);
  const unitSystem = useStore((s) => s.unitSystem);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selected = SCALE_STOPS.find((s) => s.id === selectedId) ?? SCALE_STOPS[2];

  const voidAu = (voidMeters / 15) * 1.0;
  const voidLightMin = voidAu * 8.317;
  const nearestMarker = ALL_VOID_MARKERS.reduce((best, m) =>
    Math.abs(m.distanceM - voidMeters) < Math.abs(best.distanceM - voidMeters) ? m : best,
  );
  const voidDeltaM = Math.abs(nearestMarker.distanceM - voidMeters);
  const inDeepVoid = voidDeltaM > 4.5;

  const distDisplay =
    unitSystem === 'imperial'
      ? `${(selected.distanceM * 3.28084).toFixed(1)} ft`
      : `${selected.distanceM.toFixed(1)} m`;

  const walkMinutes = Math.max(0, Math.round((selected.distanceM / 83.3) * 10) / 10);

  // Draw true 1:1 diameter ratio (Sun = 100px vs selected world in exact scale mm)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 460;
    const h = canvas.clientHeight || 176;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Sun visual diameter in px: 108px represents 140mm -> 0.771 px/mm
    const pxPerMm = 108 / 140;
    const sunR = 52;
    const sunX = 76;
    const cy = h * 0.5;

    // Subtle distance scale ruler with graduations
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sunX + sunR + 12, cy);
    ctx.lineTo(w - 22, cy);
    ctx.stroke();

    for (let tick = 0; tick <= 10; tick++) {
      const rx = sunX + sunR + 18 + (tick / 10) * (w - sunX - sunR - 44);
      ctx.strokeStyle = tick % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)';
      ctx.beginPath();
      ctx.moveTo(rx, cy - (tick % 2 === 0 ? 5 : 2.5));
      ctx.lineTo(rx, cy + (tick % 2 === 0 ? 5 : 2.5));
      ctx.stroke();
    }

    // Soft outer solar corona veil + crisp photosphere disk
    const corona = ctx.createRadialGradient(sunX, cy, sunR * 0.85, sunX, cy, sunR * 1.48);
    corona.addColorStop(0, 'rgba(255,179,71,0.34)');
    corona.addColorStop(0.55, 'rgba(255,120,24,0.12)');
    corona.addColorStop(1, 'rgba(255,107,0,0)');
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(sunX, cy, sunR * 1.48, 0, Math.PI * 2);
    ctx.fill();

    const coreGrad = ctx.createRadialGradient(sunX - 14, cy - 14, 6, sunX, cy, sunR);
    coreGrad.addColorStop(0, '#FFFDF7');
    coreGrad.addColorStop(0.45, '#FFD37A');
    coreGrad.addColorStop(0.88, '#F58A1F');
    coreGrad.addColorStop(1, '#CC580C');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(sunX, cy, sunR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 224, 150, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sunX, cy, sunR, 0, Math.PI * 2);
    ctx.stroke();

    // True scaled planet spot on the right
    if (selected.id !== 'sun') {
      const targetX = Math.max(sunX + sunR + 40, sunX + sunR + ((selected.distanceM / 451) ** 0.42) * (w - sunX - sunR - 82));
      const trueR = Math.max(0.7, (selected.diameterMm * pxPerMm) / 2);

      // Segmented optical targeting reticle arcs + caliper hairlines
      ctx.strokeStyle = `${selected.color}99`;
      ctx.lineWidth = 1.25;
      for (let q = 0; q < 4; q++) {
        const a0 = q * (Math.PI / 2) + 0.22;
        ctx.beginPath();
        ctx.arc(targetX, cy, 18, a0, a0 + Math.PI / 2 - 0.44);
        ctx.stroke();
      }

      ctx.strokeStyle = `${selected.color}44`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(targetX - 28, cy);
      ctx.lineTo(targetX - 20, cy);
      ctx.moveTo(targetX + 20, cy);
      ctx.lineTo(targetX + 28, cy);
      ctx.moveTo(targetX, cy - 28);
      ctx.lineTo(targetX, cy - 20);
      ctx.moveTo(targetX, cy + 20);
      ctx.lineTo(targetX, cy + 28);
      ctx.stroke();

      ctx.fillStyle = selected.color;
      ctx.beginPath();
      ctx.arc(targetX, cy, trueR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#B8C0CC';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`True size: ${selected.sizeLabel}`, targetX, cy + 44);
    }

    ctx.fillStyle = '#A5ABB6';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Sun · 140 mm', sunX, cy + sunR + 24);
  }, [selected]);

  return (
    <section
      id="scale-reveal"
      className="relative min-h-[100dvh] flex flex-col justify-center px-6 sm:px-12 py-24 sm:py-28"
      aria-label="Scale reveal"
    >
      <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div
          className="lg:col-span-6 relative rounded-2xl bg-[#05060A]/62 backdrop-blur-md border border-white/[0.07] p-6 sm:p-8"
          data-reveal=""
        >
          <h2
            className="font-[family-name:var(--font-display)] font-bold leading-[1.02] tracking-[-0.02em] text-[#F1F2F4]"
            style={{
              fontSize: 'var(--text-section)',
              textWrap: 'balance',
            }}
          >
            One bowling ball.
            <br />
            One pea, 15 m out.
          </h2>
          <p className="mt-4 text-base font-medium text-[#F1F2F4] max-w-xl leading-snug">
            If the Sun were a ball, Earth would be a pea 15 m away.
          </p>
          <p className="mt-3 text-base text-[#F1F2F4]/80 max-w-lg leading-relaxed">
            Every textbook compresses the <GlossaryTerm termKey="au">astronomical unit</GlossaryTerm> so all eight worlds fit on one page. Look at the true diameter ratio inside the reticle: Earth is thinner than a pencil mark beside the Sun.
          </p>
        </div>

        <div className="lg:col-span-6 orbital-panel p-5 sm:p-8 overflow-hidden" data-reveal="">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 w-60 h-60 rounded-full opacity-25 blur-3xl transition-colors duration-500"
            style={{ background: `radial-gradient(circle, ${selected.color}, transparent 70%)` }}
          />
          <div className="relative flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/[0.08] text-[10px] font-[family-name:var(--font-mono)] tracking-[0.18em] uppercase text-[#8A8F98]">
            <span>Optical Scale Bench · 1 : 9.97×10⁹</span>
            <span className="text-[#FFB347]">{selected.label}</span>
          </div>

          <div className="relative flex flex-wrap gap-2 mb-4" role="tablist" aria-label="Select model world">
            {SCALE_STOPS.map((stop) => {
              const active = stop.id === selectedId;
              return (
                <button
                  key={stop.id}
                  type="button"
                  role="tab"
                  data-sfx="custom"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedId(stop.id);
                    setVoidMeters(stop.distanceM);
                    soundEngine.playPlanetPass(stop.id);
                  }}
                  className={`px-3.5 py-2 rounded-full text-sm font-medium transition-all duration-200 min-h-[40px] flex items-center gap-2 border ${
                    active
                      ? 'bg-white/[0.14] text-[#F1F2F4] border-white/25 shadow-[0_4px_18px_rgba(0,0,0,0.4)]'
                      : 'bg-white/[0.04] text-[#B8C0CC] border-white/[0.06] hover:bg-white/[0.09] hover:text-white'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full transition-transform duration-200"
                    style={{
                      background: stop.color,
                      boxShadow: active ? `0 0 10px ${stop.color}` : 'none',
                    }}
                  />
                  {stop.label}
                </button>
              );
            })}
          </div>

          {/* 1:1 optical size comparison canvas */}
          <div className="relative rounded-xl bg-[#05060A]/65 border border-white/[0.07] p-2">
            <canvas
              ref={canvasRef}
              className="w-full h-40 sm:h-44 block"
              aria-label={`True scale ratio between the Sun bowling ball model and ${selected.label}`}
            />
          </div>

          <div className="relative mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3">
              <span className="font-[family-name:var(--font-display)] text-xl sm:text-2xl font-bold tabular-nums text-[#F1F2F4]">
                {distDisplay}
              </span>
              <span className="block text-[11px] uppercase tracking-wider text-[var(--color-muted)] mt-1">
                Model distance
              </span>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3">
              <span className="text-xs sm:text-sm font-semibold text-[#F1F2F4] block leading-tight">
                {selected.object}
              </span>
              <span className="block text-[11px] text-[var(--color-muted)] mt-1 tabular-nums">
                Ø {selected.sizeLabel}
              </span>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3 text-right">
              <span className="text-sm font-semibold tabular-nums text-[#FFB347] block">
                {selected.distanceM === 0 ? 'Origin' : `${walkMinutes} min walk`}
              </span>
              <span className="block text-[11px] uppercase tracking-wider text-[var(--color-muted)] mt-1">
                Walking pace
              </span>
            </div>
          </div>

          {/* Interactive True-Void Proportional Scrubber (Sun = 14 cm at 0 m -> Neptune at 451 m) */}
          <div className="relative mt-5 pt-4 border-t border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <label htmlFor="true-void-scrubber" className="text-xs sm:text-sm font-medium text-[#F1F2F4]">
                Walk the true void (0 – 451 m proportional scale)
              </label>
              <span className="font-[family-name:var(--font-mono)] text-xs text-[#FFB347] tabular-nums px-2.5 py-0.5 rounded-full bg-[#FFB347]/10 border border-[#FFB347]/25">
                {voidAu.toFixed(2)} AU · {voidLightMin.toFixed(1)}m light
              </span>
            </div>

            <div className="relative pt-1 pb-2">
              <div className="relative h-2 rounded-full bg-white/[0.06] mb-2.5 overflow-hidden border border-white/[0.06]">
                <div
                  className="h-full bg-gradient-to-r from-[#FFB347]/75 to-[#7DD3FC]/70 transition-all duration-75"
                  style={{ width: `${(voidMeters / 451) * 100}%` }}
                />
                {ALL_VOID_MARKERS.map((m) => (
                  <button
                    key={m.label}
                    type="button"
                    data-sfx="custom"
                    title={`Jump to ${m.label} (${m.distanceM} m)`}
                    aria-label={`Jump void scrubber to ${m.label}`}
                    onClick={() => {
                      setVoidMeters(m.distanceM);
                      soundEngine.playPlanetPass(m.label.toLowerCase());
                    }}
                    className="absolute top-0 bottom-0 w-1 -translate-x-1/2 hover:scale-y-125 transition-transform"
                    style={{
                      left: `${(m.distanceM / 451) * 100}%`,
                      background: m.color,
                    }}
                  />
                ))}
              </div>
              <input
                id="true-void-scrubber"
                type="range"
                min={0}
                max={451}
                step={0.5}
                value={voidMeters}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setVoidMeters(val);
                  soundEngine.playScrollNotch((val / 15) * 1.0);
                }}
                aria-label="Walk the proportional solar system void from 0 to 451 metres"
                className="orbital-slider"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-muted)] tabular-nums">
              <span className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: nearestMarker.color }}
                />
                {inDeepVoid
                  ? `Empty vacuum — ${(voidDeltaM * 9.97).toFixed(0)}M km from ${nearestMarker.label}`
                  : `Passing ${nearestMarker.label} (${nearestMarker.au} AU)`}
              </span>
              <span className="font-[family-name:var(--font-mono)]">
                {unitSystem === 'imperial'
                  ? `${(voidMeters * 3.28084).toFixed(0)} ft`
                  : `${voidMeters.toFixed(1)} m`}{' '}
                from Sun
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
