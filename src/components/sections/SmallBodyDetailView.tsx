'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useStore } from '@/stores/useStore';
import { AU_KM } from '@/lib/constants';
import { formatDistance, formatRadius } from '@/lib/data';
import type { SbdbSummary } from '@/app/api/sbdb/route';
import type { SmallBodyEntry } from '@/components/scene/SmallBodyScene';
import { IconArrowLeft, IconArrowRight } from '@/components/ui/Icons';
import { soundEngine } from '@/lib/audio/soundEngine';

const SmallBodyScene = dynamic(
  () => import('@/components/scene/SmallBodyScene'),
  { ssr: false },
);

const SBDB_DESIGNATION_MAP: Record<string, string> = {
  pluto: '134340',
  ceres: '1',
  eris: '136199',
  haumea: '136108',
  makemake: '136472',
  vesta: '4',
  bennu: '101955',
  halley: '1P',
  churyumov: '67P',
};

export default function SmallBodyDetailView({
  body,
  prevBody,
  nextBody,
}: {
  body: SmallBodyEntry;
  prevBody: SmallBodyEntry;
  nextBody: SmallBodyEntry;
}) {
  const unitSystem = useStore((s) => s.unitSystem);
  const noWebGLFallback = useStore((s) => s.noWebGLFallback);
  const textOnlyMode = useStore((s) => s.textOnlyMode);
  const [sunAzimuthDeg, setSunAzimuthDeg] = useState(140);
  const [sbdb, setSbdb] = useState<SbdbSummary | null>(null);

  const sstr = SBDB_DESIGNATION_MAP[body.slug];

  useEffect(() => {
    if (!sstr) return;
    let active = true;
    fetch(`/api/sbdb?sstr=${encodeURIComponent(sstr)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SbdbSummary | null) => {
        if (active && data) setSbdb(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [sstr]);

  const exploreHref =
    body.slug === 'pluto'
      ? '/explore?focus=pluto'
      : body.slug === 'halley'
        ? '/explore?focus=halley'
        : body.slug === 'churyumov'
          ? '/explore?focus=churyumov'
          : sstr
            ? `/explore?sstr=${encodeURIComponent(sstr)}`
            : '/explore?focus=mars';

  const lightTimeLabel =
    body.lightTimeHours >= 1
      ? `${body.lightTimeHours.toFixed(2)} hours`
      : `${Math.round(body.lightTimeHours * 60)} minutes`;

  return (
    <div className="min-h-[100dvh] pt-24 pb-16 px-4 sm:px-8 flex flex-col">
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch max-w-[1600px] w-full mx-auto">
        <div className="lg:col-span-7 flex flex-col">
          <div className="relative flex-1 min-h-[46dvh] lg:min-h-[70dvh] rounded-2xl overflow-hidden bg-[#05060A]">
            {noWebGLFallback || textOnlyMode ? (
              <div className="w-full h-full flex items-center justify-center p-8 text-center">
                <p className="text-sm text-[var(--color-muted)]">{body.summary}</p>
              </div>
            ) : (
              <SmallBodyScene body={body} sunAzimuthDeg={sunAzimuthDeg} />
            )}

            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <label className="bg-[#05060A]/85 rounded-full px-3.5 py-1.5 flex items-center gap-3 text-sm text-[#F1F2F4] pointer-events-auto">
                <span className="text-[var(--color-muted)]">Sun angle</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={sunAzimuthDeg}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setSunAzimuthDeg(val);
                    soundEngine.playScrollNotch((val / 360) * 28);
                  }}
                  aria-label="Solar illumination azimuth angle"
                  className="orbital-slider w-24 sm:w-28"
                />
                <span className="tabular-nums text-[#FFB347] w-10 text-right">{sunAzimuthDeg}°</span>
              </label>
            </div>
          </div>
        </div>

        <section
          className="lg:col-span-5 orbital-panel p-6 sm:p-8 flex flex-col justify-between overflow-hidden"
          aria-label={`${body.name} dossier`}
        >
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-[#FFB347]">{body.category}</p>
                <h1
                  className="mt-1 font-[family-name:var(--font-display)] font-bold leading-none text-[#F1F2F4]"
                  style={{ fontSize: 'var(--text-section)' }}
                >
                  {body.name}
                </h1>
              </div>
              <Link href="/#beyond" className="btn-pill text-sm shrink-0">
                Back to Tour
              </Link>
            </div>

            <p className="mt-5 text-base text-[#F1F2F4]/90 leading-relaxed">{body.summary}</p>

            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-sm text-[var(--color-muted)]">Mean distance</dt>
                <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                  {body.distanceAU} AU · {formatDistance(body.distanceAU * AU_KM, unitSystem)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--color-muted)]">Mean radius</dt>
                <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                  {formatRadius(body.radiusKm, unitSystem)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--color-muted)]">One-way light time</dt>
                <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                  {lightTimeLabel}
                </dd>
              </div>
              {sbdb?.orbitClass && (
                <div>
                  <dt className="text-sm text-[var(--color-muted)]">JPL Orbit Class</dt>
                  <dd className="mt-0.5 text-base font-medium text-[#7DD3FC]">{sbdb.orbitClass}</dd>
                </div>
              )}
            </dl>

            {sbdb && (
              <div className="mt-5 p-4 rounded-xl bg-white/[0.03] grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="block text-xs text-[var(--color-muted)]">Semi-major axis</span>
                  <span className="font-medium text-[#F1F2F4] tabular-nums">
                    {sbdb.semiMajorAxisAU ?? `${body.distanceAU}`} AU
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-[var(--color-muted)]">Eccentricity</span>
                  <span className="font-medium text-[#F1F2F4] tabular-nums">
                    {sbdb.eccentricity ?? '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-[var(--color-muted)]">Inclination</span>
                  <span className="font-medium text-[#F1F2F4] tabular-nums">
                    {sbdb.inclinationDeg ?? '—'}°
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-[var(--color-muted)]">Orbital period</span>
                  <span className="font-medium text-[#F1F2F4] tabular-nums">
                    {sbdb.orbitalPeriodYears ?? '—'} yr
                  </span>
                </div>
              </div>
            )}

            <blockquote className="mt-6 p-4 rounded-xl bg-white/[0.04] text-sm text-[#F1F2F4]/85 leading-relaxed">
              {body.fact}
            </blockquote>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href={exploreHref}
                className="px-4 py-2 rounded-full bg-[#FFB347] text-[#05060A] text-sm font-semibold hover:bg-[#FFC36A] transition-colors"
              >
                Plot Keplerian orbit in 3D →
              </Link>
              {sstr && (
                <Link
                  href={`/missions?tab=asteroids&q=${encodeURIComponent(sstr)}#live-catalog`}
                  className="btn-pill text-sm"
                >
                  Open in JPL SBDB Catalog
                </Link>
              )}
            </div>
          </div>

          <div className="mt-8 pt-5">
            <div className="flex flex-wrap gap-3 text-sm text-[var(--color-muted)] mb-5">
              <span>Source:</span>
              <a
                href={body.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#F1F2F4]/85 underline underline-offset-4 hover:text-[#FFB347]"
              >
                {body.source.label}
              </a>
            </div>
            <div className="flex items-center justify-between gap-4">
              <Link href={`/body/${prevBody.slug}`} className="btn-pill text-sm">
                <IconArrowLeft size={15} />
                {prevBody.name}
              </Link>
              <Link href={`/body/${nextBody.slug}`} className="btn-pill text-sm">
                {nextBody.name}
                <IconArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
