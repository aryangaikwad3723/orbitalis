'use client';

import { useState, useMemo, useEffect } from 'react';
import type { Planet, Moon, UnitSystem } from '@/lib/types';
import { formatTemperature, formatRadius } from '@/lib/data';
import { soundEngine } from '@/lib/audio/soundEngine';

interface DescentStop {
  depthLabel: string;
  pressureBar: number;
  tempC: number;
  medium: string;
  soundMs: number;
}

function getDescentProfile(planet: Planet): DescentStop[] {
  const { slug } = planet;
  if (slug === 'jupiter' || slug === 'saturn') {
    const baseTemp = slug === 'jupiter' ? -110 : -140;
    return [
      { depthLabel: 'Upper NH₃ clouds · 0.5 bar', pressureBar: 0.5, tempC: baseTemp, medium: 'Ammonia ice cirrus', soundMs: 920 },
      { depthLabel: 'Ammonium hydrosulfide · 5 bar', pressureBar: 5, tempC: baseTemp + 115, medium: 'Dense NH₄SH convective deck', soundMs: 1180 },
      { depthLabel: 'Water-cloud storm base · 22 bar', pressureBar: 22, tempC: baseTemp + 240, medium: 'Superheated H₂O droplets in H₂', soundMs: 1450 },
      { depthLabel: 'Supercritical fluid · 10,000 bar', pressureBar: 10000, tempC: 1950, medium: 'Compressed supercritical H₂/He', soundMs: 4200 },
      { depthLabel: 'Liquid metallic H₂ · 2,000,000 bar', pressureBar: 2000000, tempC: 9800, medium: 'Degenerate proton-electron plasma', soundMs: 11500 },
    ];
  }
  if (slug === 'uranus' || slug === 'neptune') {
    const baseTemp = slug === 'neptune' ? -200 : -195;
    return [
      { depthLabel: 'CH₄ ice haze · 1.2 bar', pressureBar: 1.2, tempC: baseTemp, medium: 'Methane crystals & H₂/He', soundMs: 880 },
      { depthLabel: 'H₂S cloud deck · 8 bar', pressureBar: 8, tempC: baseTemp + 120, medium: 'Hydrogen sulfide cloud layer', soundMs: 1100 },
      { depthLabel: 'Superionic transition · 500 kbar', pressureBar: 500000, tempC: 2600, medium: 'Hot ionic H₂O–NH₃–CH₄ ocean', soundMs: 4900 },
      { depthLabel: 'Diamond rain mantle · 6 Mbar', pressureBar: 6000000, tempC: 5400, medium: 'Crystallizing hydrocarbon mantle', soundMs: 8200 },
    ];
  }
  if (slug === 'venus') {
    return [
      { depthLabel: '65 km UV cloud tops · 0.1 bar', pressureBar: 0.1, tempC: -20, medium: 'Sulfuric acid & H₂O mist', soundMs: 250 },
      { depthLabel: '50 km temperate deck · 1.0 bar', pressureBar: 1.0, tempC: 75, medium: 'Earth-pressure CO₂ winds (360 km/h)', soundMs: 280 },
      { depthLabel: '25 km lower haze · 16 bar', pressureBar: 16, tempC: 280, medium: 'Dense glowing supercritical transition', soundMs: 360 },
      { depthLabel: 'Surface basalt plain · 92 bar', pressureBar: 92, tempC: 464, medium: 'Crushing supercritical CO₂ ocean', soundMs: 410 },
    ];
  }
  if (slug === 'earth') {
    return [
      { depthLabel: 'Thermosphere (ISS) · 418 km', pressureBar: 0.00000001, tempC: -70, medium: 'Rarefied atomic oxygen', soundMs: 310 },
      { depthLabel: 'Stratosphere · 28 km', pressureBar: 0.016, tempC: -44, medium: 'UV-absorbing ozone shield', soundMs: 300 },
      { depthLabel: 'Sea-level biosphere · 0 km', pressureBar: 1.013, tempC: 15, medium: 'N₂ / O₂ breathable atmosphere', soundMs: 340 },
      { depthLabel: 'Mariana Trench (−11 km) · 1,086 bar', pressureBar: 1086, tempC: 2, medium: 'Abyssal liquid water column', soundMs: 1530 },
    ];
  }
  return [
    { depthLabel: 'Exobase · 120 km', pressureBar: 0.000001, tempC: planet.meanTempC - 40, medium: 'Thin solar-sputtered exosphere', soundMs: 220 },
    { depthLabel: 'Midscale dust column · 15 km', pressureBar: planet.slug === 'mars' ? 0.002 : 0.0001, tempC: planet.meanTempC - 15, medium: planet.slug === 'mars' ? 'Fine ferric silicate aerosols' : 'Vacuum thermal radiation', soundMs: 235 },
    { depthLabel: 'Surface datum · 0 km', pressureBar: planet.slug === 'mars' ? 0.006 : 0.000000001, tempC: planet.meanTempC, medium: planet.slug === 'mars' ? '95% CO₂ thin freeze-dried air' : 'Exposed regolith in vacuum', soundMs: 244 },
  ];
}

export function AtmosphericDescentProbe({
  planet,
  unitSystem,
}: {
  planet: Planet;
  unitSystem: UnitSystem;
}) {
  const [depthPct, setDepthPct] = useState(35);
  const stops = useMemo(() => getDescentProfile(planet), [planet]);
  const activeIdx = Math.min(
    stops.length - 1,
    Math.floor((depthPct / 100) * (stops.length - 0.01)),
  );
  const stop = stops[activeIdx];
  const speedText =
    unitSystem === 'imperial'
      ? `${Math.round(stop.soundMs * 3.28084).toLocaleString()} ft/s`
      : `${stop.soundMs.toLocaleString()} m/s`;

  return (
    <div className="mb-6 p-4 rounded-xl bg-[#05060A]/80 border border-white/[0.08] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-[#F1F2F4]">
          Atmospheric descent probe
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => soundEngine.playMagnetospherePulse(planet.slug)}
            className="text-xs px-2.5 py-1 rounded-full bg-white/8 hover:bg-white/16 text-[#7DD3FC] transition-colors"
            title={`Synthesize ${planet.name} plasma/radio signature`}
          >
            Listen to plasma
          </button>
          <span className="text-sm text-[#FFB347] tabular-nums">{stop.depthLabel}</span>
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={depthPct}
        onChange={(e) => {
          const val = Number(e.target.value);
          setDepthPct(val);
          soundEngine.playScrollNotch((val / 100) * 30);
        }}
        aria-label={`Atmospheric descent depth probe for ${planet.name}`}
        className="orbital-slider"
      />
      <div className="grid grid-cols-3 gap-3 text-sm tabular-nums">
        <div>
          <span className="block text-[var(--color-muted)]">Pressure</span>
          <span className="text-[#F1F2F4] font-medium">
            {stop.pressureBar >= 1000
              ? `${(stop.pressureBar / 1000).toLocaleString()} kbar`
              : stop.pressureBar < 0.01
                ? `${stop.pressureBar.toExponential(1)} bar`
                : `${stop.pressureBar} bar`}
          </span>
        </div>
        <div>
          <span className="block text-[var(--color-muted)]">Temperature</span>
          <span className="text-[#F1F2F4] font-medium">
            {formatTemperature(stop.tempC, unitSystem)}
          </span>
        </div>
        <div>
          <span className="block text-[var(--color-muted)]">Sound speed</span>
          <span className="text-[#F1F2F4] font-medium">{speedText}</span>
        </div>
      </div>
      <p className="text-sm text-[#F1F2F4]/80">{stop.medium}</p>
    </div>
  );
}

export function EarthTerminatorGroundTrack({
  issCoords,
  onSync,
  syncing,
  fireballs = [],
}: {
  issCoords: { latitude: number; longitude: number } | null;
  onSync: () => void;
  syncing: boolean;
  fireballs?: Array<{ date: string; lat: number | null; lon: number | null; energyKt: number }>;
}) {
  const [utcMin, setUtcMin] = useState(720);
  const [selectedFireballIdx, setSelectedFireballIdx] = useState<number | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      const now = new Date();
      setUtcMin(now.getUTCHours() * 60 + now.getUTCMinutes());
    });
  }, []);

  const { nightPath, groundTrack, issPt } = useMemo(() => {
    const W = 360;
    const H = 180;
    // Solar declination approximation & UTC sub-solar longitude
    const subsolarLon = -((utcMin / 60 - 12) * 15);
    const declRad = (18 * Math.PI) / 180;
    const tanDecl = Math.tan(declRad);

    const pts: string[] = [];
    for (let x = 0; x <= 360; x += 6) {
      const lon = x - 180;
      const dLonRad = ((lon - subsolarLon) * Math.PI) / 180;
      const latRad = Math.atan(-Math.cos(dLonRad) / tanDecl);
      const latDeg = (latRad * 180) / Math.PI;
      const py = 90 - latDeg;
      pts.push(`${x},${py.toFixed(1)}`);
    }
    const nightPoly = `M 0,${H} L ${pts.join(' L ')} L ${W},${H} Z`;

    // Sinusoidal 51.6 deg ISS inclination ground track anchored on live ISS coords (breaks cleanly at +/-180 deg)
    const lat0 = issCoords?.latitude ?? 34;
    const lon0 = issCoords?.longitude ?? -80;
    const inc = 51.6;
    const phase0 = Math.asin(Math.max(-0.99, Math.min(0.99, lat0 / inc)));
    const trackSegs: string[] = [];
    let prevX: number | null = null;
    for (let k = -24; k <= 24; k++) {
      const u = k / 24; // +- 45 minutes (~ half orbit)
      const px = ((((lon0 + u * 170) + 180) % 360) + 360) % 360;
      const lat = Math.sin(phase0 + u * Math.PI) * inc;
      const py = 90 - lat;
      const cmd = prevX === null || Math.abs(px - prevX) > 180 ? 'M' : 'L';
      trackSegs.push(`${cmd} ${px.toFixed(1)},${py.toFixed(1)}`);
      prevX = px;
    }

    return {
      nightPath: nightPoly,
      groundTrack: trackSegs.join(' '),
      issPt: {
        x: Math.max(4, Math.min(356, lon0 + 180)),
        y: Math.max(4, Math.min(176, 90 - lat0)),
      },
    };
  }, [utcMin, issCoords]);

  return (
    <div className="mt-4 rounded-xl bg-[#0B0D14]/92 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-sm font-medium text-[#F1F2F4]">
          Live Solar Terminator &amp; ISS ±45m Track
        </span>
        <button
          type="button"
          onClick={onSync}
          disabled={syncing}
          className="text-sm text-[#7DD3FC] hover:text-[#F1F2F4] transition-colors"
        >
          {syncing ? 'Syncing…' : 'Sync live ISS'}
        </button>
      </div>
      <svg
        viewBox="0 0 360 180"
        className="w-full h-36 rounded-lg bg-[#0E1629] block"
        role="img"
        aria-label="Equirectangular day-night terminator and live ISS orbital ground track"
      >
        <line x1="0" y1="90" x2="360" y2="90" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 4" />
        <line x1="180" y1="0" x2="180" y2="180" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 4" />
        <path d={nightPath} fill="rgba(5, 6, 10, 0.72)" />
        <path
          d={groundTrack}
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.6"
          strokeDasharray="4 3"
          strokeOpacity="0.85"
        />
        <circle cx={issPt.x} cy={issPt.y} r="7" fill="none" stroke="#7DD3FC" strokeWidth="1.2" />
        <circle cx={issPt.x} cy={issPt.y} r="2.8" fill="#FFB347" />
        {fireballs
          .filter((f): f is { date: string; lat: number; lon: number; energyKt: number } => f.lat !== null && f.lon !== null)
          .slice(0, 12)
          .map((fb, idx) => {
            const cx = Math.max(4, Math.min(356, fb.lon + 180));
            const cy = Math.max(4, Math.min(176, 90 - fb.lat));
            const active = selectedFireballIdx === idx;
            return (
              <g
                key={`${fb.date}-${idx}`}
                className="cursor-pointer"
                onClick={() => setSelectedFireballIdx(active ? null : idx)}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={active ? 6 : 3.5}
                  fill="#F97316"
                  fillOpacity={active ? 0.95 : 0.72}
                  stroke={active ? '#F1F2F4' : '#FFB347'}
                  strokeWidth={active ? 1.5 : 0.8}
                />
              </g>
            );
          })}
      </svg>
      {fireballs.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-muted)]">
          <span>
            {selectedFireballIdx !== null && fireballs[selectedFireballIdx]
              ? `Bolide ${fireballs[selectedFireballIdx].date.split(' ')[0]} · ${fireballs[selectedFireballIdx].energyKt} kt rad`
              : `${fireballs.filter((f) => f.lat !== null && f.lon !== null).length} recent CNEOS fireballs plotted (click amber dot)`}
          </span>
          <span className="text-[#F97316]">Orange dots = Meteors</span>
        </div>
      )}
    </div>
  );
}

export function MoonResonanceAndScale({
  planet,
  selectedMoon,
  unitSystem,
}: {
  planet: Planet;
  moons: Moon[];
  selectedMoon: Moon | null;
  unitSystem: UnitSystem;
}) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (planet.slug !== 'jupiter') return;
    const id = setInterval(() => setTick((v) => v + 0.08), 50);
    return () => clearInterval(id);
  }, [planet.slug]);

  const compareMoon = selectedMoon;
  const earthRatioPct = compareMoon ? Math.max(2, (compareMoon.radiusKm / 6371) * 100) : 0;

  return (
    <div className="space-y-4 mb-4">
      {compareMoon && (
        <div className="p-3.5 rounded-xl bg-[#05060A]/80">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-[#F1F2F4] font-medium">
              {compareMoon.name} vs Earth diameter
            </span>
            <span className="text-[#FFB347] tabular-nums">
              {(compareMoon.radiusKm / 6371 * 100).toFixed(1)}% of Earth
            </span>
          </div>
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 180 48" className="w-40 h-12 shrink-0" aria-hidden="true">
              <circle cx="30" cy="24" r="18" fill="#6B93D6" />
              <circle cx="115" cy="24" r={Math.max(2.2, (compareMoon.radiusKm / 6371) * 18)} fill="#D4D6DC" />
            </svg>
            <p className="text-sm text-[var(--color-muted)] tabular-nums">
              {formatRadius(compareMoon.radiusKm, unitSystem)} radius ({earthRatioPct.toFixed(0)}% scale)
            </p>
          </div>
        </div>
      )}

      {planet.slug === 'jupiter' && (
        <div className="p-3.5 rounded-xl bg-[#05060A]/80 flex items-center gap-4">
          <svg viewBox="0 0 96 96" className="w-20 h-20 shrink-0" aria-label="4:2:1 Laplace orbital resonance of Io, Europa, and Ganymede">
            <circle cx="48" cy="48" r="6" fill="#C88B3A" />
            <circle cx="48" cy="48" r="16" fill="none" stroke="rgba(255,255,255,0.12)" />
            <circle cx="48" cy="48" r="27" fill="none" stroke="rgba(255,255,255,0.12)" />
            <circle cx="48" cy="48" r="39" fill="none" stroke="rgba(255,255,255,0.12)" />
            <circle cx={48 + Math.cos(tick * 4) * 16} cy={48 + Math.sin(tick * 4) * 16} r="2.8" fill="#FACC15" />
            <circle cx={48 + Math.cos(tick * 2 + 1) * 27} cy={48 + Math.sin(tick * 2 + 1) * 27} r="2.6" fill="#E2E8F0" />
            <circle cx={48 + Math.cos(tick + 2) * 39} cy={48 + Math.sin(tick + 2) * 39} r="3.4" fill="#94A3B8" />
          </svg>
          <div>
            <p className="text-sm font-medium text-[#F1F2F4]">4 : 2 : 1 Laplace Resonance</p>
            <p className="mt-1 text-sm text-[var(--color-muted)] leading-relaxed">
              For every 1 orbit of Ganymede, Europa completes 2 and Io completes 4 — flexing Io&apos;s interior into Solar System volcanism.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
