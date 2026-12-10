'use client';

import { useState } from 'react';
import Link from 'next/link';
import { getPlanets } from '@/lib/data';
import { useStore } from '@/stores/useStore';
import { IconShare } from '@/components/ui/Icons';

const planets = getPlanets();
const EXTRA_MILESTONES = [
  { id: 'pale-blue-dot', label: 'Pale Blue Dot Reticle', href: '/#pale-blue-dot-finale' },
  { id: 'golden-record', label: 'Voyager Golden Record', href: '/' },
];

export default function ExpeditionPassport() {
  const visitedPlanets = useStore((s) => s.visitedPlanets);
  const exploredExtras = useStore((s) => s.exploredExtras);
  const [downloaded, setDownloaded] = useState(false);

  const totalStamps = planets.length + EXTRA_MILESTONES.length;
  const collectedStamps = visitedPlanets.length + exploredExtras.length;
  const pct = Math.round((collectedStamps / totalStamps) * 100);

  const exportCertificate = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#05060A';
    ctx.fillRect(0, 0, 1200, 630);

    // Subtle radial solar horizon glow
    const glow = ctx.createRadialGradient(960, 120, 20, 960, 120, 440);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.16)');
    glow.addColorStop(1, 'rgba(5, 6, 10, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1200, 630);

    // Precision outer frame & corner reticle brackets
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, 28, 1144, 574);

    // Subtle stars
    ctx.fillStyle = 'rgba(241, 242, 244, 0.45)';
    for (let i = 0; i < 110; i++) {
      const x = ((i * 383) % 1120) + 40;
      const y = ((i * 197) % 550) + 40;
      ctx.fillRect(x, y, 1.5, 1.5);
    }

    ctx.fillStyle = '#FFB347';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText('SCALE · GRAND TOUR PASSPORT · J2000', 64, 88);

    ctx.fillStyle = '#F1F2F4';
    ctx.font = 'italic 48px "Instrument Serif", Georgia, serif';
    ctx.fillText('Solar System Expedition Certificate', 64, 152);

    ctx.fillStyle = '#8A8F98';
    ctx.font = '20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `Confirmed log: ${visitedPlanets.length} / ${planets.length} planetary dossiers · ${exploredExtras.length} / 2 archival milestones (${pct}%)`,
      64,
      198,
    );

    // Connecting orbital arc baseline
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(110, 340);
    ctx.lineTo(110 + (planets.length - 1) * 136, 340);
    ctx.stroke();

    // 8 planet orbital badge row
    planets.forEach((p, idx) => {
      const cx = 110 + idx * 136;
      const cy = 340;
      const visited = visitedPlanets.includes(p.slug);

      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.fillStyle = visited ? 'rgba(255,179,71,0.12)' : 'rgba(255,255,255,0.03)';
      ctx.fill();
      ctx.strokeStyle = visited ? p.color : 'rgba(255,255,255,0.16)';
      ctx.lineWidth = visited ? 2.5 : 1.25;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fillStyle = visited ? p.color : 'rgba(255,255,255,0.15)';
      ctx.fill();

      ctx.fillStyle = visited ? '#F1F2F4' : '#8A8F98';
      ctx.font = '600 15px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.name, cx, cy + 68);
      ctx.fillStyle = visited ? '#4ADE80' : '#8A8F98';
      ctx.font = '12px "JetBrains Mono", monospace';
      ctx.fillText(visited ? 'LOGGED' : 'UNVISITED', cx, cy + 88);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#8A8F98';
    ctx.font = '14px "JetBrains Mono", monospace';
    ctx.fillText(`ISSUED ${new Date().toISOString().slice(0, 10)} · 4.5B KM EXPEDITION`, 64, 548);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `scale-grand-tour-passport-${collectedStamps}of${totalStamps}.png`;
    a.click();
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2400);
  };

  return (
    <section
      aria-label="Solar System Grand Tour Passport"
      className="orbital-panel p-6 sm:p-8 mb-14"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-sm text-[#FFB347] uppercase tracking-wider font-medium">
            Grand Tour Passport
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold mt-1">
            Expedition Stamp Ledger · {collectedStamps} / {totalStamps} ({pct}%)
          </h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Every planetary dossier visited and archival milestone opened in this browser is permanently stamped here.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCertificate}
          className="btn-pill btn-pill--accent text-sm shrink-0"
        >
          <IconShare size={14} />
          {downloaded ? 'Certificate saved' : 'Download PNG Certificate'}
        </button>
      </div>

      {/* 8 planetary world stamps */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {planets.map((p) => {
          const visited = visitedPlanets.includes(p.slug);
          return (
            <Link
              key={p.slug}
              href={`/planet/${p.slug}`}
              onClick={() => useStore.getState().setReturnHref('/about')}
              className={`rounded-xl px-4 py-3 flex items-center justify-between gap-2 transition-colors ${
                visited ? 'bg-white/[0.08] hover:bg-white/[0.12]' : 'bg-white/[0.03] hover:bg-white/[0.07]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ background: visited ? p.color : 'rgba(255,255,255,0.22)' }}
                />
                <span className="text-sm font-medium text-[#F1F2F4] truncate">{p.name}</span>
              </span>
              <span className={`text-sm shrink-0 ${visited ? 'text-[#4ADE80] font-semibold' : 'text-[var(--color-muted)]'}`}>
                {visited ? '✓' : '○'}
              </span>
            </Link>
          );
        })}
      </div>

      {/* 2 archival landmarks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {EXTRA_MILESTONES.map((item) => {
          const done = exploredExtras.includes(item.id);
          return (
            <Link
              key={item.id}
              href={item.href}
              className={`rounded-xl px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                done ? 'bg-white/[0.08]' : 'bg-white/[0.03] hover:bg-white/[0.06]'
              }`}
            >
              <span className="text-sm text-[#F1F2F4]">{item.label}</span>
              <span className={`text-sm ${done ? 'text-[#FFB347] font-semibold' : 'text-[var(--color-muted)]'}`}>
                {done ? 'Unlocked ✓' : 'Visit on Home'}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
