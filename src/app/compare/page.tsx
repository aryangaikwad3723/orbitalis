'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { LazyMotion, domAnimation, m } from 'framer-motion';
import { getPlanets, formatTemperature, formatRadius } from '@/lib/data';
import {
  JPL_ORBITAL_ELEMENTS,
  computeAllPlanetPositionsAU,
} from '@/lib/astronomy/orbital';
import { useStore } from '@/stores/useStore';
import { IconShare, IconPlay, IconPause } from '@/components/ui/Icons';
import { soundEngine } from '@/lib/audio/soundEngine';
import GravityWellSimulator from '@/components/sections/GravityWellSimulator';

const SizeParadeScene = dynamic(() => import('@/components/scene/SizeParadeScene'), {
  ssr: false,
});

const planets = getPlanets();
const EARTH = planets.find((p) => p.slug === 'earth')!;

export default function ComparePage() {
  const [selectedSlug, setSelectedSlug] = useState('jupiter');
  const [earthWeight, setEarthWeight] = useState(70);
  const [earthAge, setEarthAge] = useState(25);
  const [birthDate, setBirthDate] = useState('1999-07-20');
  const [isPlayingSky, setIsPlayingSky] = useState(false);
  const [showSizeParade3D, setShowSizeParade3D] = useState(false);
  const [cardSaved, setCardSaved] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const urlReadyRef = useRef(false);

  const unitSystem = useStore((s) => s.unitSystem);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const target = planets.find((p) => p.slug === selectedSlug) ?? planets[4];

  useEffect(() => {
    queueMicrotask(() => {
      const sp = new URLSearchParams(window.location.search);
      const qWorld = sp.get('world');
      const qBirth = sp.get('birth');
      const qWeight = sp.get('weight');
      const qAge = sp.get('age');
      if (qWorld && planets.some((p) => p.slug === qWorld)) setSelectedSlug(qWorld);
      if (qBirth && /^\d{4}-\d{2}-\d{2}$/.test(qBirth)) setBirthDate(qBirth);
      if (qWeight) {
        const w = Number(qWeight);
        if (Number.isFinite(w) && w >= 1 && w <= 1000) setEarthWeight(w);
      }
      if (qAge) {
        const a = Number(qAge);
        if (Number.isFinite(a) && a >= 1 && a <= 120) setEarthAge(a);
      }
      urlReadyRef.current = true;
    });
  }, []);

  useEffect(() => {
    if (!urlReadyRef.current || typeof window === 'undefined') return;
    if (window.location.pathname !== '/compare') return;
    const sp = new URLSearchParams();
    sp.set('world', selectedSlug);
    sp.set('birth', birthDate);
    sp.set('weight', String(earthWeight));
    sp.set('age', String(earthAge));
    window.history.replaceState(window.history.state, '', `/compare?${sp.toString()}`);
  }, [selectedSlug, birthDate, earthWeight, earthAge]);

  const copyComparisonUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  useEffect(() => {
    if (!isPlayingSky || reducedMotion) return;
    const id = setInterval(() => {
      setBirthDate((prev) => {
        const y = Number.parseInt(prev.slice(0, 4), 10) || 1999;
        const nextY = y >= 2050 ? 1850 : y + 1;
        return `${nextY}${prev.slice(4) || '-07-20'}`;
      });
    }, 95);
    return () => clearInterval(id);
  }, [isPlayingSky, reducedMotion]);

  const birthPositions = useMemo(() => {
    const parsed = new Date(`${birthDate}T12:00:00Z`);
    const safeDate = Number.isNaN(parsed.getTime()) ? new Date('1999-07-20T12:00:00Z') : parsed;
    return computeAllPlanetPositionsAU(safeDate);
  }, [birthDate]);

  const metrics = [
    {
      label: 'Surface gravity',
      targetVal: `${target.gravity} m/s²`,
      earthVal: `${EARTH.gravity} m/s²`,
      targetPct: Math.min(100, (target.gravity / 25) * 100),
      earthPct: (EARTH.gravity / 25) * 100,
    },
    {
      label: 'Radius',
      targetVal: formatRadius(target.radiusKm, unitSystem),
      earthVal: formatRadius(EARTH.radiusKm, unitSystem),
      targetPct: Math.min(100, (target.radiusKm / 70000) * 100),
      earthPct: (EARTH.radiusKm / 70000) * 100,
    },
    {
      label: 'Day length (abs)',
      targetVal: `${Math.abs(target.rotationHours).toFixed(1)} h`,
      earthVal: `${EARTH.rotationHours.toFixed(1)} h`,
      targetPct: Math.min(100, (Math.log10(Math.abs(target.rotationHours) + 1) / 3.8) * 100),
      earthPct: (Math.log10(EARTH.rotationHours + 1) / 3.8) * 100,
    },
    {
      label: 'Mean temperature',
      targetVal: formatTemperature(target.meanTempC, unitSystem),
      earthVal: formatTemperature(EARTH.meanTempC, unitSystem),
      targetPct: Math.min(100, Math.max(4, ((target.meanTempC + 220) / 700) * 100)),
      earthPct: ((EARTH.meanTempC + 220) / 700) * 100,
    },
  ];

  const downloadBirthdayCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#05060A';
    ctx.fillRect(0, 0, 1200, 630);

    // Editorial frame & warm solar corona gradient
    const glow = ctx.createRadialGradient(860, 315, 10, 860, 315, 320);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.22)');
    glow.addColorStop(1, 'rgba(5, 6, 10, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1200, 630);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, 28, 1144, 574);

    // Subtle stars
    ctx.fillStyle = 'rgba(242,242,238,0.45)';
    for (let i = 0; i < 120; i++) {
      const x = ((i * 397) % 1180) + 10;
      const y = ((i * 211) % 610) + 10;
      ctx.fillRect(x, y, 1.5, 1.5);
    }

    const cx = 860;
    const cy = 315;
    // Ecliptic crosshair axes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 265, cy);
    ctx.lineTo(cx + 265, cy);
    ctx.moveTo(cx, cy - 265);
    ctx.lineTo(cx, cy + 265);
    ctx.stroke();

    // Sun
    ctx.fillStyle = '#FFB347';
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();

    // Orbits and planet positions
    birthPositions.forEach((ep, idx) => {
      const r = 34 + idx * 30;
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      const rad = (ep.longitudeDeg * Math.PI) / 180;
      const px = cx + Math.cos(rad) * r;
      const py = cy - Math.sin(rad) * r;
      ctx.fillStyle = ep.color;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#8A8F98';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText('ORBITALIS · HELIOCENTRIC BIRTHDAY SKY', 64, 82);

    ctx.fillStyle = '#F1F2F4';
    ctx.font = 'italic 64px "Instrument Serif", Georgia, serif';
    ctx.fillText(birthDate, 64, 166);

    ctx.font = '20px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#C9CCD2';
    ctx.fillText('Exact heliocentric planet alignment on your day of birth.', 64, 218);

    // Compact longitude legend on left
    ctx.font = '13px "JetBrains Mono", monospace';
    birthPositions.slice(0, 8).forEach((bp, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const lx = 64 + col * 220;
      const ly = 290 + row * 34;
      ctx.fillStyle = bp.color;
      ctx.beginPath();
      ctx.arc(lx + 5, ly - 4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F1F2F4';
      ctx.fillText(`${bp.name.padEnd(8, ' ')} ${bp.longitudeDeg.toFixed(1)}°`, lx + 16, ly);
    });

    ctx.fillStyle = '#FFB347';
    ctx.font = '14px "JetBrains Mono", monospace';
    ctx.fillText('COMPUTED FROM NASA JPL J2000 ORBITAL ELEMENTS', 64, 548);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `orbitalis-birthday-sky-${birthDate}.png`;
    a.click();
    setCardSaved(true);
    setTimeout(() => setCardSaved(false), 2500);
  };

  return (
    <LazyMotion features={domAnimation}>
      <div className="min-h-[100dvh] pt-28 pb-24 px-6 sm:px-12 max-w-6xl mx-auto">
      <header className="mb-14">
        <h1
          className="font-[family-name:var(--font-display)] font-bold leading-[1.02] tracking-[-0.025em]"
          style={{ fontSize: 'var(--text-section)' }}
        >
          Compare worlds &amp; your birthday sky.
        </h1>
        <p className="mt-4 text-[var(--color-muted)] max-w-xl">
          Measure any planet directly against Earth, calculate your planetary weight and age, and reconstruct where every planet stood on the day you were born.
        </p>
      </header>

      {/* 1. Planet vs Earth animated comparison bars */}
      <section className="orbital-panel p-6 sm:p-8 mb-14" aria-label="Planet versus Earth comparison">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
              {showSizeParade3D ? '3D Volumetric Size Parade' : `${target.name} vs Earth`}
            </h2>
            <button
              type="button"
              onClick={() => setShowSizeParade3D((v) => !v)}
              aria-pressed={showSizeParade3D}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                showSizeParade3D
                  ? 'bg-[#FFB347] text-[#05060A] font-semibold'
                  : 'bg-white/8 text-[#F1F2F4]/85 hover:bg-white/15'
              }`}
            >
              {showSizeParade3D ? '2D Ratios' : '3D Size Parade'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {planets
              .filter((p) => p.slug !== 'earth')
              .map((p) => {
                const active = selectedSlug === p.slug;
                return (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => setSelectedSlug(p.slug)}
                    className="px-3.5 py-2 rounded-full text-sm font-medium min-h-[40px] flex items-center gap-2 transition-colors"
                    style={{
                      background: active ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.05)',
                    }}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                    {p.name}
                  </button>
                );
              })}
          </div>
        </div>

        {showSizeParade3D && (
          <div className="mb-8">
            <SizeParadeScene selectedSlug={selectedSlug} onSelectSlug={setSelectedSlug} />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* True proportional visual diameter comparison */}
          <div className="lg:col-span-5 rounded-xl bg-[#05060A]/85 p-6 flex flex-col items-center justify-center">
            {(() => {
              const maxR = Math.max(target.radiusKm, EARTH.radiusKm);
              const tRadiusPx = Math.max(6, (target.radiusKm / maxR) * 82);
              const eRadiusPx = Math.max(5, (EARTH.radiusKm / maxR) * 82);
              const diameterRatio = (target.radiusKm / EARTH.radiusKm).toFixed(2);
              const volumeRatio = Math.pow(target.radiusKm / EARTH.radiusKm, 3);
              const volLabel =
                volumeRatio >= 1
                  ? `${Math.round(volumeRatio).toLocaleString()}×`
                  : `${volumeRatio.toFixed(2)}×`;
              return (
                <>
                  <svg viewBox="0 0 340 200" className="w-full max-w-[340px] h-auto" role="img" aria-label={`True size ratio between ${target.name} and Earth`}>
                    <defs>
                      <radialGradient id="target-sphere" cx="35%" cy="32%" r="68%">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
                        <stop offset="45%" stopColor={target.color} />
                        <stop offset="100%" stopColor="#05060A" />
                      </radialGradient>
                      <radialGradient id="earth-sphere" cx="35%" cy="32%" r="68%">
                        <stop offset="0%" stopColor="#CBE1FF" />
                        <stop offset="45%" stopColor="#6B93D6" />
                        <stop offset="100%" stopColor="#05060A" />
                      </radialGradient>
                    </defs>
                    {target.slug === 'saturn' && (
                      <ellipse
                        cx="125"
                        cy="98"
                        rx={tRadiusPx * 1.95}
                        ry={tRadiusPx * 0.42}
                        fill="none"
                        stroke="#E4D191"
                        strokeWidth="6"
                        strokeOpacity="0.45"
                        transform="rotate(-18 125 98)"
                      />
                    )}
                    <circle cx="125" cy="98" r={tRadiusPx} fill="url(#target-sphere)" />
                    <circle cx="272" cy="98" r={eRadiusPx} fill="url(#earth-sphere)" />
                    <text x="125" y="186" textAnchor="middle" fill="#F1F2F4" fontSize="11">
                      {target.name}
                    </text>
                    <text x="272" y="186" textAnchor="middle" fill="#6B93D6" fontSize="11">
                      Earth
                    </text>
                  </svg>
                  <p className="mt-2 text-xs text-[var(--color-muted)] tabular-nums text-center">
                    {diameterRatio}× Earth diameter · {volLabel} Earth volume
                  </p>
                </>
              );
            })()}
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-8">
            {metrics.map((metric) => (
              <div key={metric.label} className="space-y-3">
                <div className="flex justify-between text-xs text-[var(--color-muted)]">
                  <span>{metric.label}</span>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{target.name}</span>
                    <span className="tabular-nums">{metric.targetVal}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                    <m.div
                      className="h-full rounded-full"
                      style={{ background: target.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${metric.targetPct}%` }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-1 text-[var(--color-muted)]">
                    <span>Earth</span>
                    <span className="tabular-nums">{metric.earthVal}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <m.div
                      className="h-full rounded-full bg-[#6B93D6]"
                      initial={{ width: 0 }}
                      animate={{ width: `${metric.earthPct}%` }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Spacetime Curvature & Escape Velocity Simulator */}
      <GravityWellSimulator planet={target} unitSystem={unitSystem} />

      {/* 2. Your Weight & Age across all 8 planets */}
      <section className="orbital-panel p-6 sm:p-8 mb-14" aria-label="Weight and age calculator">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
              Your weight &amp; age everywhere
            </h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              Adjusted by surface gravity ratio (g / 9.807) and orbital year length.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex flex-col text-sm text-[var(--color-muted)] gap-1.5">
              Earth weight ({unitSystem === 'metric' ? 'kg' : 'lb'})
              <input
                type="number"
                min={1}
                max={1000}
                value={earthWeight}
                onChange={(e) => setEarthWeight(Math.max(1, Number(e.target.value) || 1))}
                className="bg-white/6 border border-white/15 rounded-xl px-3.5 py-2 text-sm text-[#F1F2F4] w-32 min-h-[44px]"
              />
            </label>
            <label className="flex flex-col text-sm text-[var(--color-muted)] gap-1.5">
              Earth age (years)
              <input
                type="number"
                min={0.1}
                max={130}
                step={0.5}
                value={earthAge}
                onChange={(e) => setEarthAge(Math.max(0.1, Number(e.target.value) || 1))}
                className="bg-white/6 border border-white/15 rounded-xl px-3.5 py-2 text-sm text-[#F1F2F4] w-32 min-h-[44px]"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {planets.map((p) => {
            const planetWeight = (earthWeight * (p.gravity / 9.807)).toFixed(1);
            const planetAge = ((earthAge * 365.256) / p.orbitalPeriodDays).toFixed(2);
            return (
              <div
                key={p.slug}
                className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:border-white/20 transition-colors"
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />
                  <span className="font-medium text-sm">{p.name}</span>
                </div>
                <p className="text-base font-bold tabular-nums text-[#F1F2F4]">
                  {planetWeight} {unitSystem === 'metric' ? 'kg' : 'lb'}
                </p>
                <p className="mt-1 text-sm text-[var(--color-muted)] tabular-nums">
                  {planetAge} {p.name} yrs
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Your Birthday Sky */}
      <section className="orbital-panel p-6 sm:p-8" aria-label="Birthday sky planetary alignment">
        {showSizeParade3D && (
          <div className="mb-8">
            <SizeParadeScene selectedSlug={selectedSlug} onSelectSlug={setSelectedSlug} />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold">
              Your birthday sky
            </h2>
            <p className="mt-3 text-sm text-[#F1F2F4]/80 leading-relaxed">
              Enter any date between 1800 and 2050 to reconstruct the exact heliocentric positions of all eight planets from NASA JPL orbital elements.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <label htmlFor="birthday-input" className="sr-only">
                Birth date
              </label>
              <input
                id="birthday-input"
                type="date"
                value={birthDate}
                onChange={(e) => {
                  setIsPlayingSky(false);
                  setBirthDate(e.target.value);
                }}
                className="bg-white/6 border border-white/15 rounded-full px-4 py-2.5 text-sm tabular-nums text-[#F1F2F4] min-h-[44px]"
              />
              <button
                type="button"
                onClick={downloadBirthdayCard}
                className="btn-pill btn-pill--accent text-sm"
              >
                <IconShare size={14} />
                {cardSaved ? 'Saved PNG card' : 'Save shareable card'}
              </button>
              <button
                type="button"
                onClick={copyComparisonUrl}
                className="btn-pill text-sm"
              >
                {linkCopied ? 'Copied link' : 'Share URL'}
              </button>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between gap-2 text-sm text-[var(--color-muted)] mb-2">
                <label htmlFor="century-scrubber">Scrub year (1850–2050)</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlayingSky((p) => !p)}
                    aria-label={isPlayingSky ? 'Pause century orbit playback' : 'Play century orbit playback'}
                    className="px-3 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-sm text-[#F1F2F4] inline-flex items-center gap-1.5 transition-colors"
                  >
                    {isPlayingSky ? <IconPause size={12} /> : <IconPlay size={12} />}
                    <span>{isPlayingSky ? 'Pause' : 'Play orbits'}</span>
                  </button>
                  <span className="text-[#FFB347] tabular-nums">{birthDate.slice(0, 4)}</span>
                </div>
              </div>
              <input
                id="century-scrubber"
                type="range"
                min={1850}
                max={2050}
                value={Number.parseInt(birthDate.slice(0, 4), 10) || 1999}
                onChange={(e) => {
                  setIsPlayingSky(false);
                  const yr = Number(e.target.value);
                  soundEngine.playScrollNotch((yr - 1850) * 0.17);
                  const mmdd = birthDate.slice(4) || '-07-20';
                  setBirthDate(`${e.target.value}${mmdd}`);
                }}
                className="orbital-slider w-full"
              />
            </div>

            <ul className="mt-6 grid grid-cols-2 gap-2 text-sm tabular-nums text-[var(--color-muted)]">
              {birthPositions.map((bp) => (
                <li key={bp.slug} className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: bp.color }} />
                  <span className="text-[#F1F2F4]">{bp.name}:</span> {bp.longitudeDeg.toFixed(1)}°
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 flex justify-center">
            <svg
              viewBox="0 0 420 420"
              className="w-full max-w-[420px] h-auto"
              role="img"
              aria-label={`Heliocentric planetary chart for ${birthDate}`}
            >
              <defs>
                <radialGradient id="birthday-sun-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFF8E7" />
                  <stop offset="45%" stopColor="#FFB347" />
                  <stop offset="100%" stopColor="#FFB347" stopOpacity="0" />
                </radialGradient>
              </defs>
              <line x1="16" y1="210" x2="404" y2="210" stroke="rgba(255,255,255,0.06)" strokeDasharray="2 4" />
              <line x1="210" y1="16" x2="210" y2="404" stroke="rgba(255,255,255,0.06)" strokeDasharray="2 4" />
              <circle cx="210" cy="210" r="22" fill="url(#birthday-sun-glow)" opacity="0.55" />
              <circle cx="210" cy="210" r="9" fill="#FFB347" />
              {JPL_ORBITAL_ELEMENTS.map((el, idx) => {
                const ep = birthPositions[idx];
                const r = 24 + idx * 22;
                const rad = (ep.longitudeDeg * Math.PI) / 180;
                const px = Number((210 + Math.cos(rad) * r).toFixed(2));
                const py = Number((210 - Math.sin(rad) * r).toFixed(2));
                const tx = Number((px + 8).toFixed(2));
                const ty = Number((py + 4).toFixed(2));
                return (
                  <g key={el.slug}>
                    <circle
                      cx="210"
                      cy="210"
                      r={r}
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="1"
                    />
                    <circle cx={px} cy={py} r="10" fill={el.color} opacity="0.16" />
                    <circle cx={px} cy={py} r="5.5" fill={el.color} />
                    <text
                      x={tx}
                      y={ty}
                      fill="#F1F2F4"
                      fontSize="11"
                    >
                      {el.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </section>
      </div>
    </LazyMotion>
  );
}
