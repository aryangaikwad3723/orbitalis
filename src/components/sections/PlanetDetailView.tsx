'use client';

import { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Image from 'next/image';
import type { Planet, Moon, Mission } from '@/lib/types';
import {
  formatDistance,
  formatTemperature,
  formatDuration,
  formatRadius,
  formatMass,
  formatLightTravelTime,
} from '@/lib/data';
import { useStore, type PlanetSlug } from '@/stores/useStore';
import { setCursorLabel } from '@/components/ui/CustomCursor';
import GlossaryTerm from '@/components/ui/GlossaryTerm';
import { soundEngine } from '@/lib/audio/soundEngine';
import {
  AtmosphericDescentProbe,
  EarthTerminatorGroundTrack,
  MoonResonanceAndScale,
} from '@/components/sections/PlanetObservatoryPanels';
import SurfaceHorizonOverlay from '@/components/sections/SurfaceHorizonOverlay';
import { IconArrowLeft, IconArrowRight, IconShare, IconClose } from '@/components/ui/Icons';

const PlanetDetailScene = dynamic(
  () => import('@/components/scene/PlanetDetailScene'),
  { ssr: false },
);

type TabKey = 'overview' | 'atmosphere' | 'moons' | 'missions';

interface CoreLayer {
  id: string;
  label: string;
  radiusPct: string;
  summary: string;
  fill: string;
  r: number;
}

function getCoreLayers(planet: Planet): CoreLayer[] {
  if (planet.slug === 'mercury') {
    return [
      { id: 'crust', label: 'Silicate crust', radiusPct: 'Surface – 35 km', summary: 'Ancient cratered silicate shell scarred by contraction scarps.', fill: '#57534E', r: 96 },
      { id: 'mantle', label: 'Thin silicate mantle', radiusPct: '35 – 420 km', summary: 'Surprisingly shallow rocky mantle surrounding an oversize iron heart.', fill: '#8C6239', r: 82 },
      { id: 'core', label: 'Massive iron-nickel core', radiusPct: '85% of radius', summary: 'Partially molten iron dynamo generating a weak global magnetosphere.', fill: '#FFB347', r: 62 },
    ];
  }
  if (planet.slug === 'jupiter' || planet.slug === 'saturn') {
    return [
      { id: 'envelope', label: 'Molecular H₂/He envelope', radiusPct: 'Outer 20–35%', summary: 'Banded ammonia jet streams transitioning continuously into supercritical fluid.', fill: planet.color, r: 96 },
      { id: 'metallic', label: 'Liquid metallic hydrogen', radiusPct: 'Mid deep interior', summary: 'Extreme megabar pressure strips electrons, powering the intense dynamo field.', fill: '#64748B', r: 68 },
      { id: 'core', label: 'Dilute rock & ice core', radiusPct: '~15–20 Earth masses', summary: 'Dense primordial seed of silicates, metals, and high-pressure water.', fill: '#F59E0B', r: 34 },
    ];
  }
  if (planet.slug === 'uranus' || planet.slug === 'neptune') {
    return [
      { id: 'envelope', label: 'H₂/He/CH₄ atmosphere', radiusPct: 'Outer ~20%', summary: 'Methane clouds absorbing red sunlight to cast signature blue-cyan hues.', fill: planet.color, r: 96 },
      { id: 'ionic', label: 'Hot H₂O-NH₃-CH₄ mantle', radiusPct: '20% – 80% depth', summary: 'Dense electrically conducting superionic "ice" mantle creating off-center magnetic fields.', fill: '#1D4ED8', r: 72 },
      { id: 'core', label: 'Rocky silicate core', radiusPct: 'Inner ~20%', summary: 'Compact iron-rock nucleus compressed above 7,000 K.', fill: '#94A3B8', r: 32 },
    ];
  }
  return [
    { id: 'crust', label: 'Rock & crust lithosphere', radiusPct: 'Outer shell', summary: 'Basaltic and granitic plates shaped by volcanism, impacts, or tectonics.', fill: planet.color, r: 96 },
    { id: 'mantle', label: 'Convecting silicate mantle', radiusPct: '~45% – 95% depth', summary: 'High-pressure magnesium-iron silicates creeping over geological epochs.', fill: '#9A3412', r: 72 },
    { id: 'core', label: 'Iron-nickel core', radiusPct: 'Inner ~35–55%', summary: 'Dense metallic center driving core heat flow and dynamo physics.', fill: '#F59E0B', r: 38 },
  ];
}

function MoonQuerySync({ moons, onMatch }: { moons: Moon[]; onMatch: (slug: string) => void }) {
  const searchParams = useSearchParams();
  const lastAppliedRef = useRef<string | null>(null);

  useEffect(() => {
    const m = searchParams.get('moon');
    if (m && m !== lastAppliedRef.current && moons.some((item) => item.slug === m)) {
      lastAppliedRef.current = m;
      onMatch(m);
    }
  }, [searchParams, moons, onMatch]);

  return null;
}

interface PlanetDetailViewProps {
  planet: Planet;
  moons: Moon[];
  missions: Mission[];
  prevPlanet: Planet;
  nextPlanet: Planet;
}

export default function PlanetDetailView({
  planet,
  moons,
  missions,
  prevPlanet,
  nextPlanet,
}: PlanetDetailViewProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [selectedMoonSlug, setSelectedMoonSlug] = useState<string | null>(null);
  const [captionText, setCaptionText] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [sunAzimuthDeg, setSunAzimuthDeg] = useState(140);
  const [spectral, setSpectral] = useState(false);
  const [showMagnetosphere, setShowMagnetosphere] = useState(false);
  const [surfaceView, setSurfaceView] = useState(false);
  const [issCoords, setIssCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [syncingIss, setSyncingIss] = useState(false);
  const [earthFireballs, setEarthFireballs] = useState<
    Array<{ date: string; lat: number | null; lon: number | null; energyKt: number }>
  >([]);
  const [earthCrew, setEarthCrew] = useState<{ count: number; names: string[] } | null>(null);
  const [marsWeather, setMarsWeather] = useState<{
    sol: string;
    terrestrialDate: string;
    minTempC: number;
    maxTempC: number;
    pressurePa: number;
    season: string;
    rover: string;
  } | null>(null);
  const [archiveMoonQuery, setArchiveMoonQuery] = useState('');
  const [archiveMoons, setArchiveMoons] = useState<
    Array<{
      id: string;
      name: string;
      meanRadiusKm: number | null;
      orbitalPeriodDays: number | null;
      gravityMs2: number | null;
      discoveredBy: string | null;
      discoveryDate: string | null;
    }> | null
  >(null);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [activeCoreLayerId, setActiveCoreLayerId] = useState<string>('core');
  const [zoomStepReq, setZoomStepReq] = useState<{ dir: -1 | 1; nonce: number } | null>(null);
  const [resetViewNonce, setResetViewNonce] = useState(0);

  const router = useRouter();
  const unitSystem = useStore((s) => s.unitSystem);
  const setCurrentPlanet = useStore((s) => s.setCurrentPlanet);
  const markPlanetVisited = useStore((s) => s.markPlanetVisited);
  const returnHref = useStore((s) => s.returnHref);
  const setReturnHref = useStore((s) => s.setReturnHref);
  const menuOpen = useStore((s) => s.menuOpen);
  const searchOpen = useStore((s) => s.searchOpen);
  const goldenRecordOpen = useStore((s) => s.goldenRecordOpen);
  const noWebGLFallback = useStore((s) => s.noWebGLFallback);
  const textOnlyMode = useStore((s) => s.textOnlyMode);

  useEffect(() => {
    setCurrentPlanet(planet.slug as PlanetSlug);
    markPlanetVisited(planet.slug);
  }, [planet.slug, setCurrentPlanet, markPlanetVisited]);

  const handleClose = useCallback(() => {
    if (returnHref) {
      const dest = returnHref;
      setReturnHref(null);
      router.push(dest);
      return;
    }
    if (typeof window !== 'undefined' && document.referrer) {
      try {
        const ref = new URL(document.referrer);
        if (ref.origin === window.location.origin && !ref.pathname.startsWith('/planet/')) {
          router.push(`${ref.pathname}${ref.search}${ref.hash}`);
          return;
        }
      } catch {
        // ignore malformed referrer
      }
    }
    router.push(`/#planet-${planet.slug}`);
  }, [planet.slug, returnHref, router, setReturnHref]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !menuOpen && !searchOpen && !goldenRecordOpen) {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose, menuOpen, searchOpen, goldenRecordOpen]);

  const closeDestLabel = returnHref?.startsWith('/explore')
    ? 'Return to Free Explore'
    : returnHref === '/about'
      ? 'Return to Passport'
      : returnHref?.startsWith('/compare')
        ? 'Return to Compare'
        : returnHref?.startsWith('/missions')
          ? 'Return to Missions'
          : returnHref?.startsWith('/quiz')
            ? 'Return to Quiz'
            : 'Return to Tour';

  const fetchEarthIss = useCallback(async () => {
    if (planet.slug !== 'earth') return;
    setSyncingIss(true);
    try {
      const res = await fetch('/api/space', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const lat = Number(data?.iss?.latitude);
      const lon = Number(data?.iss?.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        setIssCoords({ latitude: lat, longitude: lon });
      }
    } catch {
      // ignore offline snapshot fallback
    } finally {
      setSyncingIss(false);
    }
  }, [planet.slug]);

  useEffect(() => {
    if (planet.slug !== 'earth' && planet.slug !== 'mars') return;
    let active = true;
    fetch('/api/space')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (planet.slug === 'earth') {
          const lat = Number(data?.iss?.latitude);
          const lon = Number(data?.iss?.longitude);
          if (Number.isFinite(lat) && Number.isFinite(lon)) {
            setIssCoords({ latitude: lat, longitude: lon });
          }
          if (typeof data?.astronauts?.count === 'number') {
            setEarthCrew({
              count: data.astronauts.count,
              names: Array.isArray(data.astronauts.names) ? data.astronauts.names : [],
            });
          }
        }
        if (planet.slug === 'mars' && data?.marsWeather) {
          setMarsWeather(data.marsWeather);
        }
      })
      .catch(() => {});

    if (planet.slug === 'earth') {
      fetch('/api/catalog?group=stations')
        .then((res) => (res.ok ? res.json() : null))
        .then((cat) => {
          if (!active || !cat || !Array.isArray(cat.fireballs)) return;
          setEarthFireballs(cat.fireballs);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [planet.slug]);

  const handleSelectMoonFromQuery = useCallback((slug: string) => {
    setSelectedMoonSlug(slug);
    setActiveTab('moons');
  }, []);

  const selectedMoon = moons.find((m) => m.slug === selectedMoonSlug) ?? null;
  const coreLayers = getCoreLayers(planet);
  const selectedLayer = coreLayers.find((l) => l.id === activeCoreLayerId) ?? coreLayers[coreLayers.length - 1];

  const handleVoiceOver = () => {
    if (captionText) {
      soundEngine.stopNarration();
      setCaptionText(null);
      return;
    }
    const script = `${planet.name}. ${planet.overview} ${planet.funFact}`;
    setCaptionText(script);
    soundEngine.speakCaption(script, () => setCaptionText(null));
  };

  const handleShareCard = async () => {
    // Draw a crisp 1200x630 shareable PNG planet card on canvas
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#05060A';
      ctx.fillRect(0, 0, 1200, 630);

      const grad = ctx.createRadialGradient(880, 315, 20, 880, 315, 260);
      grad.addColorStop(0, planet.color);
      grad.addColorStop(1, '#05060A');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(880, 315, 240, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#8A8F98';
      ctx.font = '600 18px monospace';
      ctx.fillText('SCALE · SOLAR SYSTEM', 64, 78);

      ctx.fillStyle = '#F1F2F4';
      ctx.font = 'bold 84px sans-serif';
      ctx.fillText(planet.name, 64, 180);

      ctx.font = '24px sans-serif';
      ctx.fillStyle = '#C9CCD2';
      ctx.fillText(
        `${formatDistance(planet.distanceFromSunKm, unitSystem)} from the Sun · ${formatLightTravelTime(planet.distanceFromSunKm)} at light speed`,
        64,
        240,
      );

      ctx.fillStyle = '#FFB347';
      ctx.font = '22px monospace';
      ctx.fillText(
        `Radius: ${formatRadius(planet.radiusKm, unitSystem)}   |   Gravity: ${planet.gravity} m/s²   |   Temp: ${formatTemperature(planet.meanTempC, unitSystem)}`,
        64,
        545,
      );

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `scale-${planet.slug}.png`;
      a.click();
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2500);
      } catch {
        // clipboard permission ignored
      }
    }
  };

  const showStaticFallback = noWebGLFallback || textOnlyMode;

  return (
    <div className="min-h-[100dvh] pt-20 pb-12 px-4 sm:px-8 flex flex-col">
      {/* Main split: 60% 3D viewport left, 40% glass stat panel right (bottom sheet on mobile) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch max-w-[1600px] w-full mx-auto">
        {/* Left 60% (7 cols on 12-col grid) */}
        <div className="lg:col-span-7 flex flex-col">
          <div
            className="relative flex-1 min-h-[46dvh] lg:min-h-[72dvh] rounded-2xl overflow-hidden bg-[#05060A] overscroll-contain touch-none select-none cursor-grab active:cursor-grabbing"
            onMouseEnter={() => setCursorLabel('Drag')}
            onMouseLeave={() => setCursorLabel('')}
            onDoubleClick={() => setResetViewNonce((n) => n + 1)}
          >
            {showStaticFallback && planet.fallbackImage ? (
              <div className="relative w-full h-full min-h-[46dvh] flex items-center justify-center p-6">
                <Image
                  src={planet.fallbackImage}
                  alt={`${planet.name} spacecraft photograph`}
                  fill
                  className="object-contain"
                  priority
                />
              </div>
            ) : (
              <PlanetDetailScene
                planet={planet}
                moons={moons}
                selectedMoonSlug={selectedMoonSlug}
                onSelectMoon={setSelectedMoonSlug}
                sunAzimuthDeg={sunAzimuthDeg}
                issCoords={issCoords}
                fireballs={earthFireballs}
                spectral={spectral}
                showMagnetosphere={showMagnetosphere}
                zoomStepReq={zoomStepReq}
                resetViewNonce={resetViewNonce}
              />
            )}

            {surfaceView && (
              <SurfaceHorizonOverlay
                planet={planet}
                unitSystem={unitSystem}
                sunAzimuthDeg={sunAzimuthDeg}
                onExit={() => setSurfaceView(false)}
              />
            )}

            <Suspense fallback={null}>
              <MoonQuerySync moons={moons} onMatch={handleSelectMoonFromQuery} />
            </Suspense>

            {/* Top-left hint, zoom controls & moon reset button */}
            <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <span className="bg-[#05060A]/85 rounded-full px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm text-[var(--color-muted)] pointer-events-none">
                {selectedMoon ? (
                  `Focused on ${selectedMoon.name}`
                ) : showStaticFallback ? (
                  `${planet.name} archival plate`
                ) : (
                  <>
                    Drag<span className="hidden sm:inline"> to rotate · Scroll</span> to zoom
                  </>
                )}
              </span>
              <div className="flex items-center gap-1.5 pointer-events-auto">
                {selectedMoon && (
                  <button
                    type="button"
                    onClick={() => setSelectedMoonSlug(null)}
                    className="btn-pill text-sm"
                  >
                    Return to {planet.name}
                  </button>
                )}
                {!showStaticFallback && (
                  <div
                    className="flex items-center bg-[#05060A]/85 rounded-full p-0.5 gap-0.5"
                    role="group"
                    aria-label="Viewport zoom and reset controls"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setZoomStepReq((prev) => ({ dir: 1, nonce: (prev?.nonce ?? 0) + 1 }))
                      }
                      aria-label={`Zoom in on ${planet.name}`}
                      title="Zoom in"
                      className="w-8 h-8 rounded-full text-base font-medium text-[#F1F2F4] hover:bg-white/12 flex items-center justify-center transition-colors"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setZoomStepReq((prev) => ({ dir: -1, nonce: (prev?.nonce ?? 0) + 1 }))
                      }
                      aria-label={`Zoom out from ${planet.name}`}
                      title="Zoom out"
                      className="w-8 h-8 rounded-full text-base font-medium text-[#F1F2F4] hover:bg-white/12 flex items-center justify-center transition-colors"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMoonSlug(null);
                        setResetViewNonce((n) => n + 1);
                      }}
                      aria-label="Reset camera view"
                      title="Reset view (or double-click canvas)"
                      className="px-2.5 h-8 rounded-full text-xs text-[var(--color-muted)] hover:text-[#F1F2F4] hover:bg-white/12 transition-colors"
                    >
                      Reset
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom solar terminator angle scrubber, spectral lens & live Earth ISS coordinate badge */}
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
                <label className="bg-[#05060A]/85 rounded-full px-3.5 py-1.5 flex items-center gap-3 text-sm text-[#F1F2F4]">
                  <span className="text-[var(--color-muted)] whitespace-nowrap">Sun angle</span>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={sunAzimuthDeg}
                    onChange={(e) => setSunAzimuthDeg(Number(e.target.value))}
                    aria-label="Solar illumination azimuth angle"
                    className="w-24 sm:w-28 accent-[#FFB347]"
                  />
                  <span className="tabular-nums text-[#FFB347] w-10 text-right">{sunAzimuthDeg}°</span>
                </label>

                <button
                  type="button"
                  onClick={() => setSpectral((s) => !s)}
                  aria-pressed={spectral}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                    spectral
                      ? 'bg-[#38BDF8] text-[#05060A] font-semibold'
                      : 'bg-[#05060A]/85 text-[var(--color-muted)] hover:text-[#F1F2F4]'
                  }`}
                >
                  {planet.slug === 'mars'
                    ? 'MOLA Elevation'
                    : planet.slug === 'earth'
                      ? 'Aurora + Night'
                      : 'Spectral Lens'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = !showMagnetosphere;
                    setShowMagnetosphere(next);
                    if (next) soundEngine.playMagnetospherePulse(planet.slug);
                  }}
                  aria-pressed={showMagnetosphere}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                    showMagnetosphere
                      ? 'bg-[#4ADE80] text-[#05060A] font-semibold'
                      : 'bg-[#05060A]/85 text-[var(--color-muted)] hover:text-[#F1F2F4]'
                  }`}
                >
                  Magnetosphere
                </button>

                <button
                  type="button"
                  onClick={() => setSurfaceView((v) => !v)}
                  aria-pressed={surfaceView}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                    surfaceView
                      ? 'bg-[#FFB347] text-[#05060A] font-semibold'
                      : 'bg-[#05060A]/85 text-[var(--color-muted)] hover:text-[#F1F2F4]'
                  }`}
                >
                  Surface Sky
                </button>
              </div>

              {planet.slug === 'earth' && issCoords && (
                <span className="bg-[#05060A]/85 rounded-full px-3.5 py-1.5 text-sm text-[#7DD3FC] tabular-nums pointer-events-none">
                  ISS live · {issCoords.latitude.toFixed(1)}°, {issCoords.longitude.toFixed(1)}°
                </span>
              )}
            </div>

            {/* Live voice-over caption banner */}
            {captionText && (
              <div
                role="status"
                aria-live="polite"
                className="absolute bottom-16 left-4 right-4 bg-[#0B0D14]/95 rounded-2xl p-4 text-sm text-[#F1F2F4]"
              >
                {captionText}
              </div>
            )}
          </div>

          {planet.slug === 'earth' && (
            <EarthTerminatorGroundTrack
              issCoords={issCoords}
              onSync={() => void fetchEarthIss()}
              syncing={syncingIss}
              fireballs={earthFireballs}
            />
          )}
        </div>

        {/* Right 40% (5 cols) — Glassmorphic telemetry panel */}
        <section
          className="lg:col-span-5 orbital-panel p-6 sm:p-8 flex flex-col justify-between"
          aria-label={`${planet.name} telemetry and details`}
        >
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1
                  className="font-[family-name:var(--font-display)] font-bold leading-none text-[#F1F2F4]"
                  style={{ fontSize: 'var(--text-section)' }}
                >
                  {planet.name}
                </h1>
                <p className="mt-2 text-sm text-[var(--color-muted)]">
                  World {planet.order} of 8 · Updated {planet.lastUpdated}
                </p>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label={`Close and ${closeDestLabel.toLowerCase()}`}
                title={`${closeDestLabel} (Esc)`}
                className="btn-pill text-sm shrink-0"
              >
                <IconClose size={14} />
                <span>Close</span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleVoiceOver}
                className="btn-pill text-sm"
              >
                {captionText ? 'Stop audio' : 'Listen'}
              </button>
              <button
                type="button"
                onClick={() => soundEngine.playMagnetospherePulse(planet.slug)}
                className="btn-pill text-sm"
                  title="Hear Voyager / Cassini style plasma radio waves"
                >
                  Plasma audio
                </button>
                <button
                  type="button"
                  onClick={handleShareCard}
                  className="btn-pill text-sm"
                  aria-label={`Share ${planet.name} card`}
                >
                  <IconShare size={14} />
                  {shareCopied ? 'Saved & copied' : 'Share card'}
                </button>
              </div>

            {/* 4 Tabs: Overview, Atmosphere, Moons, Missions */}
            <div
              className="mt-6 flex flex-wrap gap-2 pb-3"
              role="tablist"
              aria-label="Planet information tabs"
            >
              {(['overview', 'atmosphere', 'moons', 'missions'] as const).map((tab) => {
                const active = activeTab === tab;
                const label =
                  tab === 'moons'
                    ? `Moons (${planet.moonCount})`
                    : tab.charAt(0).toUpperCase() + tab.slice(1);
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3.5 py-2 rounded-full text-sm font-medium min-h-[44px] transition-colors ${
                      active
                        ? 'bg-[#FFB347] text-[#05060A] font-semibold'
                        : 'text-[var(--color-muted)] hover:text-[#F1F2F4] bg-white/[0.04]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Tab Panels */}
            <div className="mt-4">
              {activeTab === 'overview' && (
                <div>
                  <p className="text-base text-[#F1F2F4]/90 leading-relaxed">
                    {planet.overview}
                  </p>

                  <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <dt className="text-sm text-[var(--color-muted)]">
                        Mean radius
                      </dt>
                      <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                        {formatRadius(planet.radiusKm, unitSystem)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-[var(--color-muted)]">
                        Distance from Sun
                      </dt>
                      <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                        {formatDistance(planet.distanceFromSunKm, unitSystem)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-[var(--color-muted)]">
                        Day length
                      </dt>
                      <dd className="mt-0.5 text-base font-medium text-[#F1F2F4]">
                        {formatDuration(planet.rotationHours)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-[var(--color-muted)]">
                        Year length
                      </dt>
                      <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                        {planet.orbitalPeriodDays.toLocaleString()} Earth days
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-[var(--color-muted)]">
                        Mean temp
                      </dt>
                      <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                        {formatTemperature(planet.meanTempC, unitSystem)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-[var(--color-muted)]">
                        Surface gravity
                      </dt>
                      <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                        {planet.gravity} m/s²
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-[var(--color-muted)]">
                        Mass
                      </dt>
                      <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                        {formatMass(planet.massKg, unitSystem)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-[var(--color-muted)]">
                        Light time · <GlossaryTerm termKey="obliquity">Tilt</GlossaryTerm>
                      </dt>
                      <dd className="mt-0.5 text-base font-medium text-[#F1F2F4] tabular-nums">
                        {formatLightTravelTime(planet.distanceFromSunKm)} · {planet.axialTiltDeg}°
                      </dd>
                    </div>
                  </dl>

                  {(planet.orbitalVelocityKms || planet.escapeVelocityKms || planet.densityGcm3 || planet.surfacePressureBar) && (
                    <div className="mt-5 p-4 rounded-xl bg-white/[0.03] grid grid-cols-2 gap-3 text-sm">
                      {planet.orbitalVelocityKms !== undefined && (
                        <div>
                          <span className="block text-xs text-[var(--color-muted)]">Orbital velocity</span>
                          <span className="font-medium text-[#F1F2F4] tabular-nums">{planet.orbitalVelocityKms} km/s</span>
                        </div>
                      )}
                      {planet.escapeVelocityKms !== undefined && (
                        <div>
                          <span className="block text-xs text-[var(--color-muted)]">Escape velocity</span>
                          <span className="font-medium text-[#F1F2F4] tabular-nums">{planet.escapeVelocityKms} km/s</span>
                        </div>
                      )}
                      {planet.densityGcm3 !== undefined && (
                        <div>
                          <span className="block text-xs text-[var(--color-muted)]">Bulk density</span>
                          <span className="font-medium text-[#F1F2F4] tabular-nums">{planet.densityGcm3} g/cm³</span>
                        </div>
                      )}
                      {planet.eccentricity !== undefined && (
                        <div>
                          <span className="block text-xs text-[var(--color-muted)]">Eccentricity</span>
                          <span className="font-medium text-[#F1F2F4] tabular-nums">{planet.eccentricity}</span>
                        </div>
                      )}
                      {planet.perihelionAU !== undefined && planet.aphelionAU !== undefined && (
                        <div>
                          <span className="block text-xs text-[var(--color-muted)]">Perihelion – Aphelion</span>
                          <span className="font-medium text-[#F1F2F4] tabular-nums">{planet.perihelionAU} – {planet.aphelionAU} AU</span>
                        </div>
                      )}
                      {planet.solarIrradianceWm2 !== undefined && (
                        <div>
                          <span className="block text-xs text-[var(--color-muted)]">Solar irradiance</span>
                          <span className="font-medium text-[#F1F2F4] tabular-nums">{planet.solarIrradianceWm2.toLocaleString()} W/m²</span>
                        </div>
                      )}
                      {planet.surfacePressureBar && (
                        <div className="col-span-2">
                          <span className="block text-xs text-[var(--color-muted)]">Surface / Cloud-top pressure</span>
                          <span className="font-medium text-[#F1F2F4]">{planet.surfacePressureBar}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {planet.slug === 'earth' && (earthCrew || earthFireballs.length > 0) && (
                    <div className="mt-4 p-4 rounded-xl bg-[#0F1B2E]/80 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-[#7DD3FC]">Live orbital status</span>
                        <Link href="/missions#live-catalog" className="text-xs text-[#FFB347] underline underline-offset-4">
                          Satellites &amp; Meteors catalog →
                        </Link>
                      </div>
                      {earthCrew && (
                        <p className="mt-1.5 text-[#F1F2F4]/85">
                          <span className="tabular-nums font-medium">{earthCrew.count}</span> humans currently in orbit
                          {earthCrew.names.length > 0 ? `: ${earthCrew.names.slice(0, 4).join(', ')}${earthCrew.names.length > 4 ? '…' : ''}` : ''}.
                        </p>
                      )}
                    </div>
                  )}

                  {planet.slug === 'mars' && marsWeather && (
                    <div className="mt-4 p-4 rounded-xl bg-[#24130D]/80 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#FFB347]">Gale Crater Live Weather ({marsWeather.rover})</span>
                        <span className="text-xs text-[var(--color-muted)] tabular-nums">Sol {marsWeather.sol}</span>
                      </div>
                      <p className="mt-1.5 text-[#F1F2F4]/85 tabular-nums">
                        {marsWeather.minTempC}°C to {marsWeather.maxTempC}°C · {marsWeather.pressurePa} Pa · {marsWeather.season}
                      </p>
                    </div>
                  )}

                  {planet.landmarks && planet.landmarks.length > 0 && (
                    <div className="mt-5 space-y-2.5">
                      <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted)]">
                        Notable Landmarks &amp; Features
                      </h2>
                      {planet.landmarks.map((lm) => (
                        <div key={lm.name} className="p-3 rounded-xl bg-white/[0.04]">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-sm font-medium text-[#F1F2F4]">{lm.name}</span>
                            <span className="text-xs text-[#FFB347]">{lm.kind}</span>
                          </div>
                          <p className="mt-1 text-xs text-[#F1F2F4]/75 leading-relaxed">{lm.detail}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <blockquote className="mt-6 p-4 rounded-xl bg-white/[0.04] text-sm text-[#F1F2F4]/85 leading-relaxed">
                    {planet.funFact}
                  </blockquote>
                </div>
              )}

              {activeTab === 'atmosphere' && (
                <div>
                  <h2 className="text-sm font-medium text-[#F1F2F4] mb-3">
                    Primary atmospheric gases
                  </h2>
                  <ul className="flex flex-wrap gap-2 mb-6">
                    {planet.atmosphere.map((gas) => (
                      <li
                        key={gas}
                        className="px-3 py-1.5 rounded-full bg-white/[0.06] text-sm text-[#F1F2F4]/90"
                      >
                        {gas}
                      </li>
                    ))}
                  </ul>

                  <h2 className="text-sm font-medium text-[#F1F2F4] mb-3">
                    Concentric core cutaway
                  </h2>
                  <div className="mb-6 p-4 rounded-xl bg-[#05060A]/75 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-5 flex justify-center">
                      <svg viewBox="0 0 220 220" className="w-36 h-36" aria-label={`${planet.name} interior layers diagram`}>
                        {coreLayers.map((layer) => {
                          const isSelected = layer.id === selectedLayer.id;
                          return (
                            <circle
                              key={layer.id}
                              cx="110"
                              cy="110"
                              r={layer.r}
                              fill={layer.fill}
                              fillOpacity={isSelected ? 0.92 : 0.42}
                              stroke={isSelected ? '#F1F2F4' : 'rgba(5,6,10,0.65)'}
                              strokeWidth={isSelected ? 2.5 : 1.5}
                              className="cursor-pointer transition-[fill,stroke,opacity]"
                              onClick={() => setActiveCoreLayerId(layer.id)}
                              onMouseEnter={() => setActiveCoreLayerId(layer.id)}
                            />
                          );
                        })}
                      </svg>
                    </div>
                    <div className="sm:col-span-7 space-y-2">
                      <div className="flex flex-wrap gap-1.5">
                        {coreLayers.map((layer) => {
                          const isSelected = layer.id === selectedLayer.id;
                          return (
                            <button
                              key={layer.id}
                              type="button"
                              onClick={() => setActiveCoreLayerId(layer.id)}
                              className={`px-2.5 py-1 rounded-full text-sm transition-colors ${
                                isSelected
                                  ? 'bg-[#FFB347] text-[#05060A] font-semibold'
                                  : 'bg-white/[0.06] text-[var(--color-muted)] hover:text-[#F1F2F4]'
                              }`}
                            >
                              {layer.label.split(' ')[0]}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-sm font-medium text-[#F1F2F4]">{selectedLayer.label}</p>
                      <p className="text-sm text-[#FFB347] tabular-nums">{selectedLayer.radiusPct}</p>
                      <p className="text-sm text-[#F1F2F4]/80 leading-relaxed">{selectedLayer.summary}</p>
                    </div>
                  </div>

                  <AtmosphericDescentProbe planet={planet} unitSystem={unitSystem} />

                  <h2 className="text-sm font-medium text-[#F1F2F4] mb-3">
                    Interior bulk composition
                  </h2>
                  <div className="space-y-3">
                    {Object.entries(planet.composition).map(([element, pct]) => (
                      <div key={element}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="capitalize text-[#F1F2F4]/85">
                            {element.replace(/_/g, ' ')}
                          </span>
                          <span className="tabular-nums text-[#FFB347]">{pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, background: planet.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'moons' && (
                <div>
                  <MoonResonanceAndScale
                    planet={planet}
                    moons={moons}
                    selectedMoon={selectedMoon}
                    unitSystem={unitSystem}
                  />
                  {moons.length === 0 ? (
                    <p className="text-sm text-[var(--color-muted)] py-6">
                      {planet.name} orbits the Sun alone with no natural moons.
                    </p>
                  ) : (
                    <>
                      {selectedMoon && (
                        <div className="mb-4 p-4 rounded-xl bg-[#FFB347]/10 border border-[#FFB347]/25">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold text-[#F1F2F4]">{selectedMoon.name} — Moon Dossier</h3>
                            <div className="flex flex-wrap gap-1.5 text-xs">
                              {selectedMoon.subsurfaceOcean && (
                                <span className="px-2 py-0.5 rounded-full bg-[#38BDF8]/20 text-[#7DD3FC]">
                                  Subsurface ocean
                                </span>
                              )}
                              {selectedMoon.tidallyLocked && (
                                <span className="px-2 py-0.5 rounded-full bg-white/10 text-[#F1F2F4]/80">
                                  Tidally locked
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <span className="block text-[var(--color-muted)]">Orbit period</span>
                              <span className="text-[#F1F2F4] font-medium tabular-nums">{selectedMoon.orbitalPeriodDays} d</span>
                            </div>
                            <div>
                              <span className="block text-[var(--color-muted)]">Orbit distance</span>
                              <span className="text-[#F1F2F4] font-medium tabular-nums">
                                {selectedMoon.distanceFromPlanetKm.toLocaleString()} km
                              </span>
                            </div>
                            {selectedMoon.gravityMs2 !== undefined && (
                              <div>
                                <span className="block text-[var(--color-muted)]">Gravity</span>
                                <span className="text-[#F1F2F4] font-medium tabular-nums">{selectedMoon.gravityMs2} m/s²</span>
                              </div>
                            )}
                            {selectedMoon.meanTempC !== undefined && (
                              <div>
                                <span className="block text-[var(--color-muted)]">Mean temp</span>
                                <span className="text-[#F1F2F4] font-medium tabular-nums">
                                  {formatTemperature(selectedMoon.meanTempC, unitSystem)}
                                </span>
                              </div>
                            )}
                            {selectedMoon.densityGcm3 !== undefined && (
                              <div>
                                <span className="block text-[var(--color-muted)]">Density</span>
                                <span className="text-[#F1F2F4] font-medium tabular-nums">{selectedMoon.densityGcm3} g/cm³</span>
                              </div>
                            )}
                          </div>
                          {selectedMoon.features && selectedMoon.features.length > 0 && (
                            <p className="mt-2.5 text-xs text-[#F1F2F4]/80">
                              <span className="text-[var(--color-muted)]">Surface features: </span>
                              {selectedMoon.features.join(' · ')}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="space-y-3 max-h-[42vh] overflow-y-auto pr-1">
                        <p className="text-sm text-[var(--color-muted)]">
                          Click a moon to inspect its dossier and fly the 3D camera into orbit ({moons.length} profiled of {planet.moonCount} known).
                        </p>
                        {planet.moonCount > moons.length && (
                          <form
                            className="flex gap-2"
                            onSubmit={async (e) => {
                              e.preventDefault();
                              setArchiveLoading(true);
                              try {
                                const qs = new URLSearchParams({ planet: planet.slug });
                                if (archiveMoonQuery.trim()) qs.set('q', archiveMoonQuery.trim());
                                const res = await fetch(`/api/bodies?${qs.toString()}`);
                                if (!res.ok) return;
                                const data = await res.json();
                                setArchiveMoons(Array.isArray(data?.bodies) ? data.bodies : []);
                              } finally {
                                setArchiveLoading(false);
                              }
                            }}
                          >
                            <input
                              type="search"
                              value={archiveMoonQuery}
                              onChange={(e) => setArchiveMoonQuery(e.target.value)}
                              placeholder={`Search all ${planet.moonCount} ${planet.name} moons…`}
                              aria-label={`Search full ${planet.name} moon archive`}
                              className="flex-1 px-3 py-1.5 rounded-full bg-[#05060A] text-xs text-[#F1F2F4] border border-white/10"
                            />
                            <button type="submit" disabled={archiveLoading} className="btn-pill text-xs">
                              {archiveLoading ? 'Searching…' : 'Archive'}
                            </button>
                          </form>
                        )}
                        {archiveMoons && (
                          <div className="p-3 rounded-xl bg-[#0F172A]/85 space-y-2">
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-[#7DD3FC] font-medium">
                                Solar System OpenData ({archiveMoons.length} matched)
                              </span>
                              <button
                                type="button"
                                onClick={() => setArchiveMoons(null)}
                                className="text-[var(--color-muted)] hover:text-[#F1F2F4]"
                              >
                                Close
                              </button>
                            </div>
                            {archiveMoons.length === 0 ? (
                              <p className="text-xs text-[var(--color-muted)]">
                                No matching moon found in the Solar System archive. Try a blank search to browse indexed moons.
                              </p>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                                {archiveMoons.map((am) => (
                                  <div key={am.id} className="p-2 rounded-lg bg-[#05060A] text-xs">
                                    <div className="font-medium text-[#F1F2F4]">{am.name}</div>
                                    <div className="text-[var(--color-muted)] tabular-nums">
                                      {am.meanRadiusKm ? `r ≈ ${Math.round(am.meanRadiusKm)} km` : 'Minor moon'}
                                      {am.orbitalPeriodDays ? ` · ${am.orbitalPeriodDays.toFixed(1)} d` : ''}
                                    </div>
                                    {am.discoveryDate && (
                                      <div className="text-[11px] text-[#FFB347]/80 truncate">
                                        {am.discoveryDate} {am.discoveredBy ? `· ${am.discoveredBy}` : ''}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                        {moons.map((m) => {
                          const active = selectedMoonSlug === m.slug;
                          return (
                            <button
                              key={m.slug}
                              type="button"
                              onClick={() => setSelectedMoonSlug(active ? null : m.slug)}
                              className="w-full text-left p-4 rounded-xl transition-colors"
                              style={{
                                background: active ? 'rgba(255,179,71,0.16)' : 'rgba(255,255,255,0.04)',
                              }}
                            >
                              <div className="flex justify-between items-baseline gap-2">
                                <span className="font-medium text-[#F1F2F4]">{m.name}</span>
                                <span className="text-sm text-[#FFB347] tabular-nums">
                                  r = {formatRadius(m.radiusKm, unitSystem)} · {m.orbitalPeriodDays} d
                                </span>
                              </div>
                              <p className="mt-1.5 text-sm text-[#F1F2F4]/75 leading-relaxed">
                                {m.funFact}
                              </p>
                              <p className="mt-2 text-xs text-[var(--color-muted)] tabular-nums">
                                {m.distanceFromPlanetKm.toLocaleString()} km from {planet.name} ·{' '}
                                {m.discoveryYear === 0 ? 'Known in antiquity' : `${m.discoveryYear} · ${m.discoverer}`}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {activeTab === 'missions' && (
                <div className="space-y-4">
                  {missions.length === 0 ? (
                    <p className="text-sm text-[var(--color-muted)]">
                      No dedicated featured mission listed yet — check{' '}
                      <Link href="/missions" className="text-[#FFB347] underline">
                        all active Solar System missions
                      </Link>
                      .
                    </p>
                  ) : (
                    missions.map((ms) => (
                      <div key={ms.slug} className="p-4 rounded-xl bg-white/[0.04]">
                        <div className="flex flex-wrap justify-between items-baseline gap-2">
                          <h3 className="font-medium text-[#F1F2F4]">{ms.name}</h3>
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#FFB347]/15 text-[#FFB347] tabular-nums">
                            {ms.status} · {ms.agency} · {ms.launchYear}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-[#F1F2F4]/80 leading-relaxed">
                          {ms.description}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-muted)]">
                          {ms.distanceFromEarthAU !== undefined && (
                            <span className="tabular-nums">Range record: {ms.distanceFromEarthAU} AU</span>
                          )}
                          {ms.sources?.length > 0 && (
                            <a
                              href={ms.sources[0].url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#7DD3FC] underline underline-offset-4 hover:text-[#F1F2F4]"
                            >
                              {ms.sources[0].label}
                            </a>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                  <div className="pt-2">
                    <Link href="/missions#live-catalog" className="text-sm text-[#FFB347] underline underline-offset-4">
                      Explore live Satellites, Shuttles, Meteors &amp; Asteroids →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sources + Prev / Next navigation */}
          <div className="mt-8 pt-5">
            <div className="flex flex-wrap gap-3 text-sm text-[var(--color-muted)] mb-5">
              <span>Sources:</span>
              {planet.sources.map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F1F2F4]/85 underline underline-offset-4 hover:text-[#FFB347]"
                >
                  {s.label}
                </a>
              ))}
            </div>

            <div className="flex items-center justify-between gap-4">
              <Link href={`/planet/${prevPlanet.slug}`} className="btn-pill text-sm">
                <IconArrowLeft size={15} />
                {prevPlanet.name}
              </Link>
              <Link href={`/planet/${nextPlanet.slug}`} className="btn-pill text-sm">
                {nextPlanet.name}
                <IconArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
