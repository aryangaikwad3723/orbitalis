'use client';

import { useEffect, useRef, useState } from 'react';
import type { Planet, UnitSystem } from '@/lib/types';
import { formatTemperature } from '@/lib/data';

interface SkyTheme {
  zenith: string;
  horizon: string;
  groundTop: string;
  groundBottom: string;
  sunGlow: string;
  note: string;
}

const SKY_THEMES: Record<string, SkyTheme> = {
  mercury: {
    zenith: '#020307',
    horizon: '#141215',
    groundTop: '#3E3A38',
    groundBottom: '#161414',
    sunGlow: '#FFF7DF',
    note: 'Airless black sky — the Sun blazes 2.6× wider than from Earth.',
  },
  venus: {
    zenith: '#6E4514',
    horizon: '#C6822E',
    groundTop: '#573311',
    groundBottom: '#231307',
    sunGlow: '#FFE1A3',
    note: 'Crushing 92-bar CO₂ haze diffuses sunlight into a perpetual amber dusk.',
  },
  earth: {
    zenith: '#0C2B5E',
    horizon: '#6EA8E5',
    groundTop: '#1D334A',
    groundBottom: '#0B1420',
    sunGlow: '#FFF8E7',
    note: 'Rayleigh nitrogen-oxygen scattering at 1.00 AU reference brightness.',
  },
  mars: {
    zenith: '#3B2318',
    horizon: '#B86B43',
    groundTop: '#6E341D',
    groundBottom: '#2A120A',
    sunGlow: '#DCE9FF',
    note: 'Fine iron-oxide dust paints daytime butterscotch with a cool blue sunset.',
  },
  jupiter: {
    zenith: '#1B1326',
    horizon: '#9D6D47',
    groundTop: '#543522',
    groundBottom: '#1B0E09',
    sunGlow: '#FFF0D6',
    note: 'Upper ammonia cloud deck (1 bar) — no solid ground beneath the storms.',
  },
  saturn: {
    zenith: '#141622',
    horizon: '#A69062',
    groundTop: '#5C4D31',
    groundBottom: '#1B160E',
    sunGlow: '#FFF2D6',
    note: 'Sunlight drops to 1% of Earth; icy ring arcs span the golden upper sky.',
  },
  uranus: {
    zenith: '#071E2E',
    horizon: '#4B97AD',
    groundTop: '#245869',
    groundBottom: '#0A1E28',
    sunGlow: '#E6FAFF',
    note: 'Methane haze absorbs red wavelengths — the Sun is 1/370th as bright.',
  },
  neptune: {
    zenith: '#04091D',
    horizon: '#1D3E8A',
    groundTop: '#132757',
    groundBottom: '#050B1C',
    sunGlow: '#E8F0FF',
    note: 'At 30 AU, noon is roughly as dim as twilight on Earth.',
  },
};

export default function SurfaceHorizonOverlay({
  planet,
  unitSystem,
  sunAzimuthDeg,
  onExit,
}: {
  planet: Planet;
  unitSystem: UnitSystem;
  sunAzimuthDeg: number;
  onExit: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [lookOffset, setLookOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const theme = SKY_THEMES[planet.slug] ?? SKY_THEMES.earth;

  const sunRatio = 1 / planet.semiMajorAxisAU;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;

    const render = (now: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth || 720;
      const h = canvas.clientHeight || 480;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const horizonY = h * 0.62 + lookOffset.y * 0.35;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, theme.zenith);
      skyGrad.addColorStop(1, theme.horizon);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY);

      // Stars visible on airless / outer worlds
      if (planet.slug === 'mercury' || planet.slug === 'mars' || planet.slug === 'uranus' || planet.slug === 'neptune') {
        ctx.fillStyle = planet.slug === 'mercury' ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.35)';
        for (let i = 0; i < 85; i++) {
          const sx = ((i * 293 + lookOffset.x * 0.6) % w + w) % w;
          const sy = (i * 157) % (horizonY * 0.85);
          ctx.fillRect(sx, sy, 1.3, 1.3);
        }
      }

      // Saturn's colossal ring arch across the sky
      if (planet.slug === 'saturn') {
        ctx.save();
        ctx.strokeStyle = 'rgba(228, 209, 145, 0.35)';
        for (let r = 0; r < 6; r++) {
          ctx.lineWidth = 4 - r * 0.4;
          ctx.beginPath();
          ctx.ellipse(w * 0.5 + lookOffset.x * 0.4, horizonY + 120, w * 0.72, h * (0.48 + r * 0.03), -0.18, Math.PI * 1.05, Math.PI * 1.95);
          ctx.stroke();
        }
        ctx.restore();
      }

      // True proportional angular Sun disk (Earth ref = 10 px radius)
      const sunX = (((sunAzimuthDeg / 360) * w + lookOffset.x) % w + w) % w;
      const sunY = horizonY - h * 0.24;
      const sunR = Math.max(1.8, Math.min(44, 10 * sunRatio));

      const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 7);
      halo.addColorStop(0, theme.sunGlow);
      halo.addColorStop(0.25, `${theme.sunGlow}55`);
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = theme.sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();

      // Procedural distant mountain/cloud-deck ridge
      const groundGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      groundGrad.addColorStop(0, theme.groundTop);
      groundGrad.addColorStop(1, theme.groundBottom);
      ctx.fillStyle = groundGrad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, horizonY);
      for (let x = 0; x <= w; x += 24) {
        const ridge =
          Math.sin((x - lookOffset.x) * 0.012 + planet.order) * 14 +
          Math.cos((x - lookOffset.x) * 0.035) * 6;
        ctx.lineTo(x, horizonY + ridge);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Subtle atmospheric wind dust particles
      const t = now * 0.001;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < 22; i++) {
        const px = ((i * 117 + t * (28 + (i % 5) * 12)) % w + w) % w;
        const py = horizonY - 40 + ((i * 43) % (h - horizonY + 40));
        ctx.fillRect(px, py, 2.2, 1);
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [planet.slug, planet.order, theme, sunAzimuthDeg, lookOffset, sunRatio]);

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col justify-between bg-[#05060A] select-none cursor-grab active:cursor-grabbing"
      onPointerDown={(e) => {
        dragRef.current = { active: true, x: e.clientX - lookOffset.x, y: e.clientY - lookOffset.y };
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        setLookOffset({
          x: e.clientX - dragRef.current.x,
          y: Math.max(-90, Math.min(90, e.clientY - dragRef.current.y)),
        });
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerLeave={() => {
        dragRef.current.active = false;
      }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
        aria-label={`Simulated surface horizon sky view from ${planet.name}`}
      />

      <div className="relative z-10 p-4 flex items-center justify-between gap-3 pointer-events-none">
        <div className="bg-[#05060A]/80 backdrop-blur-md rounded-full px-3.5 py-1.5 text-xs font-[family-name:var(--font-mono)] text-[#F1F2F4]">
          SURFACE SKY · {planet.name.toUpperCase()} · SUN {sunRatio.toFixed(2)}× EARTH SIZE
        </div>
        <button
          type="button"
          onClick={onExit}
          className="btn-pill text-xs pointer-events-auto"
        >
          Return to orbit
        </button>
      </div>

      <div className="relative z-10 p-4 flex flex-wrap items-end justify-between gap-3 pointer-events-none">
        <p className="max-w-md bg-[#05060A]/80 backdrop-blur-md rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#F1F2F4]/90">
          {theme.note}
        </p>
        <div className="bg-[#05060A]/80 backdrop-blur-md rounded-full px-3.5 py-1.5 font-[family-name:var(--font-mono)] text-xs text-[#FFB347] tabular-nums">
          {formatTemperature(planet.meanTempC, unitSystem)} · {planet.gravity} m/s²
        </div>
      </div>
    </div>
  );
}
