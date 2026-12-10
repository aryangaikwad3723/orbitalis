'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  formatDistance,
  formatTemperature,
  formatDuration,
  formatLightTravelTime,
} from '@/lib/format';
import { useStore, type PlanetSlug } from '@/stores/useStore';
import { setCursorLabel } from '@/components/ui/CustomCursor';
import { IconArrowRight } from '@/components/ui/Icons';

export interface JourneyPlanetSummary {
  slug: string;
  name: string;
  order: number;
  color: string;
  overview: string;
  distanceFromSunKm: number;
  semiMajorAxisAU: number;
  meanTempC: number;
  rotationHours: number;
  moonCount: number;
  fallbackImage?: string;
}

const PLATE_SLUGS = new Set(['mercury', 'mars', 'saturn', 'neptune']);

const VOID_CHAPTER_AFTER: Record<string, { distance: string; line: string }> = {
  mars: {
    distance: '550 MILLION KM OF EMPTY VACUUM',
    line: 'Across the asteroid belt, the average rock cannot see its nearest neighbour.',
  },
  saturn: {
    distance: '1.44 BILLION KM OF OUTER DARK',
    line: 'Out here, the Sun shrinks to a bright cold star — 1/368th as warm as home.',
  },
};

const WORLD_EPITHETS: Record<string, string> = {
  mercury: 'Scorched iron core in a 3:2 tidal spin',
  venus: 'Runaway greenhouse under crushing sulfuric skies',
  earth: 'Liquid water, magnetic shield, fragile blue film',
  mars: 'Frozen desert canyons and the tallest volcano known',
  jupiter: 'Colossal storm dynamo holding 1,321 Earths inside',
  saturn: 'Ice-ring cathedral lighter than liquid water',
  uranus: 'Sideways ice giant rolling along its orbit',
  neptune: 'Supersonic methane winds at the edge of sunlight',
};

function AnimatedNumber({
  target,
  active,
  format,
}: {
  target: number;
  active: boolean;
  format: (val: number) => string;
}) {
  const [val, setVal] = useState(target);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!active || hasAnimated.current || reducedMotion) {
      return;
    }
    hasAnimated.current = true;
    const start = performance.now();
    const duration = 750;
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(target * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else setVal(target);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, target, reducedMotion]);

  return <span className="tabular-nums">{format(val)}</span>;
}

function PlanetStop({ planet, index }: { planet: JourneyPlanetSummary; index: number }) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const unitSystem = useStore((s) => s.unitSystem);
  const setCurrentPlanet = useStore((s) => s.setCurrentPlanet);
  const noWebGLFallback = useStore((s) => s.noWebGLFallback);
  const textOnlyMode = useStore((s) => s.textOnlyMode);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            setCurrentPlanet(planet.slug as PlanetSlug);
            if (
              typeof navigator !== 'undefined' &&
              'vibrate' in navigator &&
              (navigator as unknown as { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive
            ) {
              try {
                navigator.vibrate(10);
              } catch {
                // ignore blocked vibration
              }
            }
          }
        }
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [planet.slug, setCurrentPlanet]);

  const alignRight = index % 2 === 1;
  const showFallbackImage = (noWebGLFallback || textOnlyMode) && planet.fallbackImage;
  const showArchivalPlate = PLATE_SLUGS.has(planet.slug) && planet.fallbackImage && !showFallbackImage;
  const isGiant = planet.slug === 'jupiter' || planet.slug === 'saturn' || planet.slug === 'uranus' || planet.slug === 'neptune';
  const voidAfter = VOID_CHAPTER_AFTER[planet.slug];

  return (
    <>
      <article
        id={`planet-${planet.slug}`}
        ref={ref}
        className={`relative flex items-center px-6 sm:px-10 md:px-12 ${
          isGiant
            ? 'min-h-[106dvh] pt-16 pb-24 sm:py-24'
            : 'min-h-[100dvh] pt-16 pb-24 sm:py-20'
        }`}
        aria-label={planet.name}
      >
        <div className="max-w-6xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-center relative z-10">
          {showFallbackImage && (
            <div className={`md:col-span-6 ${alignRight ? 'md:order-1' : 'md:order-2'}`}>
              <figure className="overflow-hidden rounded-2xl bg-[#0B0D14]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={planet.fallbackImage!}
                  alt={`${planet.name} photographed by NASA spacecraft`}
                  width={960}
                  height={720}
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
              </figure>
            </div>
          )}

          <div
            className={`md:col-span-6 lg:col-span-5 ${
              showFallbackImage
                ? alignRight
                  ? 'md:order-2'
                  : 'md:order-1'
                : alignRight
                  ? 'md:col-start-7 lg:col-start-8'
                  : 'md:col-start-1'
            }`}
          >
            {/* Open-void spatial typography (no opaque dark box wall over the 3D universe) */}
            <div
              className="relative py-4 sm:py-6"
              style={{ textShadow: '0 2px 24px rgba(5, 6, 10, 0.92)' }}
              data-reveal=""
            >
              <p className="font-[family-name:var(--font-mono)] text-xs tracking-[0.2em] uppercase text-[var(--color-muted)] flex items-center gap-2.5 tabular-nums">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: planet.color, boxShadow: `0 0 12px ${planet.color}` }}
                />
                <span>0{planet.order} / 08 · {planet.semiMajorAxisAU} AU</span>
              </p>

              <h2
                className="mt-2 font-[family-name:var(--font-display)] font-bold leading-[0.94] tracking-[-0.03em] text-[#F1F2F4]"
                style={{ fontSize: 'var(--text-section)' }}
              >
                {planet.name}
              </h2>

              <p className="mt-1.5 font-[family-name:var(--font-serif)] italic text-lg sm:text-xl text-[#FFF0D6]/85">
                {WORLD_EPITHETS[planet.slug] ?? ''}
              </p>

              <p className="mt-4 text-base text-[#F1F2F4]/88 leading-relaxed max-w-md">
                {planet.overview}
              </p>

              {/* Jupiter signature proportional volume bar */}
              {planet.slug === 'jupiter' && (
                <div className="mt-4 max-w-md">
                  <div className="flex items-center justify-between font-[family-name:var(--font-mono)] text-[11px] text-[#FFB347] mb-1.5 tabular-nums">
                    <span>VOLUME COMPARISON</span>
                    <span>1,321 × EARTH</span>
                  </div>
                  <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-[#C88B3A] w-full rounded-full" />
                  </div>
                </div>
              )}

              {/* Open hairline telemetry grid (no boxed background) */}
              <dl className="mt-5 pt-4 border-t border-white/12 grid grid-cols-2 gap-x-6 gap-y-3.5 max-w-md">
                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-wider text-[var(--color-muted)]">
                    Sun distance
                  </dt>
                  <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                    <AnimatedNumber
                      target={planet.distanceFromSunKm}
                      active={inView}
                      format={(v) => formatDistance(Math.round(v), unitSystem)}
                    />
                  </dd>
                </div>

                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-wider text-[var(--color-muted)]">
                    Mean temp
                  </dt>
                  <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                    <AnimatedNumber
                      target={planet.meanTempC}
                      active={inView}
                      format={(v) => formatTemperature(v, unitSystem)}
                    />
                  </dd>
                </div>

                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-wider text-[var(--color-muted)]">
                    Day length
                  </dt>
                  <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                    {formatDuration(planet.rotationHours)}
                  </dd>
                </div>

                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-wider text-[var(--color-muted)]">
                    Light travel
                  </dt>
                  <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                    {formatLightTravelTime(planet.distanceFromSunKm)}
                  </dd>
                </div>
              </dl>

              {showArchivalPlate && (
                <figure className="mt-5 max-w-md group">
                  <div className="overflow-hidden rounded-xl border border-white/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={planet.fallbackImage!}
                      alt={`${planet.name} photographed by NASA`}
                      width={480}
                      height={200}
                      decoding="async"
                      className="w-full h-24 sm:h-28 object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                  <figcaption className="mt-2 flex items-center justify-between font-[family-name:var(--font-mono)] text-[11px] text-[var(--color-muted)]">
                    <span>NASA ARCHIVE PLATE</span>
                    <span className="text-[#F1F2F4]/80 tabular-nums">
                      {planet.moonCount} {planet.moonCount === 1 ? 'MOON' : 'MOONS'}
                    </span>
                  </figcaption>
                </figure>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-5">
                <Link
                  href={`/planet/${planet.slug}`}
                  data-cursor="Inspect"
                  onClick={() => useStore.getState().setReturnHref(`/#planet-${planet.slug}`)}
                  onMouseEnter={() => setCursorLabel('View')}
                  onMouseLeave={() => setCursorLabel('')}
                  className="btn-pill text-sm font-medium border border-white/14"
                >
                  Enter {planet.name} orbit
                  <IconArrowRight size={14} />
                </Link>
                {!showArchivalPlate && (
                  <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--color-muted)] tabular-nums">
                    {planet.moonCount} {planet.moonCount === 1 ? 'moon' : 'moons'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </article>

      {voidAfter && (
        <div
          aria-label="Interplanetary void"
          className="relative min-h-[58dvh] flex flex-col items-center justify-center px-6 text-center pointer-events-none"
        >
          <div className="max-w-lg" data-reveal="">
            <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.26em] text-[#FFB347]/75">
              {voidAfter.distance}
            </p>
            <p className="mt-3 font-[family-name:var(--font-serif)] italic text-2xl sm:text-3xl text-[#F1F2F4]/75 leading-snug">
              {voidAfter.line}
            </p>
          </div>
        </div>
      )}
    </>
  );
}

export default function PlanetJourney({ planets }: { planets: JourneyPlanetSummary[] }) {
  const currentPlanet = useStore((s) => s.currentPlanet);
  const setCurrentPlanet = useStore((s) => s.setCurrentPlanet);
  const inMobileBand = useStore((s) => s.scrollProgress > 0.11 && s.scrollProgress < 0.72);
  const zenMode = useStore((s) => s.zenMode);
  const [inOuterSections, setInOuterSections] = useState(false);

  useEffect(() => {
    const targets = ['light-travel', 'beyond', 'pale-blue-dot']
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (targets.length === 0 || !('IntersectionObserver' in window)) return;

    const visibleSet = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visibleSet.add(e.target.id);
          else visibleSet.delete(e.target.id);
        }
        setInOuterSections(visibleSet.size > 0);
      },
      { threshold: 0.05 },
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const showMobileDock = !zenMode && inMobileBand && !inOuterSections;

  const jumpToPlanet = (slug: PlanetSlug) => {
    setCurrentPlanet(slug);
    window.dispatchEvent(new CustomEvent('scale:scrollTo', { detail: { id: `planet-${slug}` } }));
  };

  return (
    <section
      aria-label="Journey through the eight planets"
      className={`relative transition-opacity duration-500 ${zenMode ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      {planets.map((planet, index) => (
        <PlanetStop key={planet.slug} planet={planet} index={index} />
      ))}

      {/* Mobile floating planet dock (shown only while traversing planets; unmounted elsewhere) */}
      {showMobileDock && (
        <nav
          aria-label="Mobile planet switcher"
          className="md:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 right-20 rounded-2xl bg-[#05060A]/92 border border-white/12 backdrop-blur-xl shadow-[0_-8px_24px_rgba(5,6,10,0.92)] px-1.5 py-1 grid grid-cols-8 gap-0.5 transition-[transform,opacity] duration-300"
          style={{ zIndex: 'var(--z-nav, 30)' }}
        >
          {planets.map((p) => {
            const active = currentPlanet === p.slug;
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => jumpToPlanet(p.slug as PlanetSlug)}
                className="min-h-[44px] flex flex-col items-center justify-center rounded-full"
                aria-label={`Jump to ${p.name}`}
                style={{
                  background: active ? 'rgba(255,255,255,0.16)' : 'transparent',
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: p.color }}
                />
                <span className="text-sm font-medium mt-0.5 text-[#F1F2F4]/85">
                  {p.name.slice(0, 2)}
                </span>
              </button>
            );
          })}
        </nav>
      )}
    </section>
  );
}
