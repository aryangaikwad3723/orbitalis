'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useStore, type PlanetSlug, type ScaleMode, type SpectrumBand } from '@/stores/useStore';
import { getPlanets } from '@/lib/data';
import {
  JPL_ORBITAL_ELEMENTS,
  computePlanetPositionAU,
  distanceBetweenAU,
} from '@/lib/astronomy/orbital';
import { AU_KM, KM_TO_MI, SPEED_OF_LIGHT_KM_S } from '@/lib/constants';
import type { LiveSpaceSnapshot } from '@/app/api/space/route';
import type { SbdbSummary } from '@/app/api/sbdb/route';
import type { SpaceCatalogPayload, CatalogFireball } from '@/app/api/catalog/route';
import {
  computeHohmannMetrics,
  findNextLaunchWindowMs,
  type ExploreLayers,
  type InspectableTarget,
  type SatelliteTleInput,
} from '@/components/scene/ExploreScene';
import { soundEngine } from '@/lib/audio/soundEngine';
import type { Vec3 } from '@/lib/types';
import { IconPlay, IconPause, IconArrowRight, IconShare } from '@/components/ui/Icons';

const ExploreScene = dynamic(() => import('@/components/scene/ExploreScene'), {
  ssr: false,
});

const planets = getPlanets();

const SPEED_OPTIONS = [
  { label: 'Real time', value: 1 },
  { label: '1 day / s', value: 86400 },
  { label: '1 mo / s', value: 86400 * 30 },
  { label: '1 yr / s', value: 86400 * 365 },
];

const SCALE_OPTIONS: Array<{ id: ScaleMode; label: string; hint: string }> = [
  { id: 'visual', label: 'Visual', hint: 'Compressed distances & clear worlds' },
  { id: 'trueDistance', label: 'True distance', hint: 'Proportional orbital spacing' },
  { id: 'trueSize', label: 'True size', hint: 'Proportional world diameters' },
];

const LAYER_META: Array<{ key: keyof ExploreLayers; label: string }> = [
  { key: 'spacecraft', label: 'Craft' },
  { key: 'moons', label: 'Moons' },
  { key: 'comets', label: 'Comets' },
  { key: 'belts', label: 'Belts' },
  { key: 'compass', label: 'Compass' },
  { key: 'skyGrid', label: 'Sky Grid' },
  { key: 'labels', label: 'Labels' },
];

const QUICK_OBJECTS = [
  { id: 'parker', label: 'Parker' },
  { id: 'iss', label: 'ISS' },
  { id: 'jwst', label: 'JWST' },
  { id: 'juno', label: 'Juno' },
  { id: 'halley', label: '1P/Halley' },
  { id: 'pluto', label: 'Pluto' },
  { id: 'voyager1', label: 'Voyager 1' },
];

const NOTABLE_ALIGNMENTS: Array<{
  id: string;
  label: string;
  iso: string;
  focus: PlanetSlug;
  slugs: PlanetSlug[];
  summary: string;
}> = [
  {
    id: 'voyager-1977',
    label: '1977 Grand Tour',
    iso: '1977-09-05',
    focus: 'jupiter',
    slugs: ['jupiter', 'saturn', 'uranus', 'neptune'],
    summary: 'Voyager 2 launch geometry enabling the once-per-176-year outer gas giant gravity assist.',
  },
  {
    id: 'eclipse-2024',
    label: '2024 Solar Eclipse',
    iso: '2024-04-08',
    focus: 'earth',
    slugs: ['mercury', 'venus', 'earth'],
    summary: 'Total solar eclipse path with inner terrestrial worlds clustered inside 1 AU.',
  },
  {
    id: 'conj-2026',
    label: '2026 Venus–Jupiter',
    iso: '2026-06-09',
    focus: 'jupiter',
    slugs: ['venus', 'jupiter'],
    summary: 'Apparent Venus–Jupiter evening conjunction along adjacent orbital sectors.',
  },
  {
    id: 'syzygy-2040',
    label: '2040 Great Alignment',
    iso: '2040-09-08',
    focus: 'mars',
    slugs: ['mercury', 'venus', 'mars', 'jupiter', 'saturn'],
    summary: 'Five-planet naked-eye heliocentric grouping across a narrow ecliptic arc.',
  },
];

function formatLightDelay(sec: number): string {
  if (sec < 60) return `${sec.toFixed(1)}s light`;
  const mins = sec / 60;
  if (mins < 60) return `${mins.toFixed(1)}m light`;
  const hrs = Math.floor(mins / 60);
  const remM = Math.round(mins % 60);
  return `${hrs}h ${remM}m light`;
}

export default function ExplorePage() {
  const currentPlanet = useStore((s) => s.currentPlanet);
  const setCurrentPlanet = useStore((s) => s.setCurrentPlanet);
  const scaleMode = useStore((s) => s.scaleMode);
  const setScaleMode = useStore((s) => s.setScaleMode);
  const isTimePaused = useStore((s) => s.isTimePaused);
  const toggleTimePaused = useStore((s) => s.toggleTimePaused);
  const timeSpeed = useStore((s) => s.timeSpeed);
  const setTimeSpeed = useStore((s) => s.setTimeSpeed);
  const currentDateMs = useStore((s) => s.currentDateMs);
  const setCurrentDateMs = useStore((s) => s.setCurrentDateMs);
  const unitSystem = useStore((s) => s.unitSystem);
  const opticsPreset = useStore((s) => s.opticsPreset);
  const setOpticsPreset = useStore((s) => s.setOpticsPreset);
  const spectrumBand = useStore((s) => s.spectrumBand);
  const setSpectrumBand = useStore((s) => s.setSpectrumBand);
  const zenMode = useStore((s) => s.zenMode);
  const toggleZenMode = useStore((s) => s.toggleZenMode);
  const noWebGLFallback = useStore((s) => s.noWebGLFallback);
  const textOnlyMode = useStore((s) => s.textOnlyMode);

  const [focusSlug, setFocusSlug] = useState<PlanetSlug | null>(currentPlanet);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [selectedObject, setSelectedObject] = useState<InspectableTarget | null>(null);
  const [customFocus, setCustomFocus] = useState<{ key: string; pos: Vec3; distance: number } | null>(
    null,
  );
  const [flyTargetReq, setFlyTargetReq] = useState<{ id: string; nonce: number } | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [posterSaved, setPosterSaved] = useState(false);
  const [measureMode, setMeasureMode] = useState(false);
  const [measureA, setMeasureA] = useState<{
    id: string;
    label: string;
    posAU: Vec3;
    scenePos: Vec3;
  } | null>(null);
  const [measureB, setMeasureB] = useState<{
    id: string;
    label: string;
    posAU: Vec3;
    scenePos: Vec3;
  } | null>(null);

  const [layers, setLayers] = useState<ExploreLayers>({
    spacecraft: true,
    moons: true,
    comets: true,
    belts: true,
    compass: true,
    labels: true,
    skyGrid: true,
  });
  const [autopilot, setAutopilot] = useState(false);
  const [dsnActive, setDsnActive] = useState(false);
  const [dockTab, setDockTab] = useState<'targets' | 'tools' | null>(null);
  const [signalDraft, setSignalDraft] = useState('HELLO');
  const [signalEcho, setSignalEcho] = useState<{
    text: string;
    targetSlug: PlanetSlug;
    lightSec: number;
    nonce: number;
  } | null>(null);
  const [slingshotNonce, setSlingshotNonce] = useState<number | null>(null);
  const [slingshotStats, setSlingshotStats] = useState<{
    speedKms: number;
    peakKms: number;
    nearestName: string;
  } | null>(null);
  const [transferEnabled, setTransferEnabled] = useState(false);

  useEffect(() => {
    const onSlingshot = (e: Event) => {
      const d = (e as CustomEvent<{ speedKms: number; peakKms: number; nearestName: string }>).detail;
      if (d) setSlingshotStats(d);
    };
    window.addEventListener('scale:slingshot', onSlingshot);
    return () => window.removeEventListener('scale:slingshot', onSlingshot);
  }, []);
  const [transferFrom, setTransferFrom] = useState<PlanetSlug>('earth');
  const [transferTo, setTransferTo] = useState<PlanetSlug>('mars');
  const [activeAlignmentId, setActiveAlignmentId] = useState<string>('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [liveData, setLiveData] = useState<LiveSpaceSnapshot | null>(null);
  const [earthFireballs, setEarthFireballs] = useState<CatalogFireball[]>([]);
  const [sbdbOrbit, setSbdbOrbit] = useState<SbdbSummary | null>(null);
  const [sbdbInput, setSbdbInput] = useState('');
  const [sbdbBusy, setSbdbBusy] = useState(false);
  const urlHydratedRef = useRef(false);

  useEffect(() => {
    queueMicrotask(() => {
      const sp = new URLSearchParams(window.location.search);
      const qDate = sp.get('date');
      const qFocus = sp.get('focus');
      const qScale = sp.get('scale') as ScaleMode | null;
      const qTransfer = sp.get('transfer');
      const qAlign = sp.get('align');
      const qSstr = sp.get('sstr');

      if (qDate && !Number.isNaN(Date.parse(qDate))) {
        setCurrentDateMs(Date.parse(qDate));
      } else {
        setCurrentDateMs(Date.now());
      }
      if (qFocus) {
        if (planets.some((p) => p.slug === qFocus)) {
          setCurrentPlanet(qFocus as PlanetSlug);
          setFocusSlug(qFocus as PlanetSlug);
        } else {
          setFlyTargetReq({ id: qFocus, nonce: Date.now() });
        }
      }
      if (qScale && (qScale === 'visual' || qScale === 'trueDistance' || qScale === 'trueSize')) {
        setScaleMode(qScale);
      }
      if (qTransfer && qTransfer.includes('-')) {
        const [from, to] = qTransfer.split('-') as [PlanetSlug, PlanetSlug];
        if (planets.some((p) => p.slug === from) && planets.some((p) => p.slug === to)) {
          setTransferFrom(from);
          setTransferTo(to);
          setTransferEnabled(true);
        }
      }
      if (qAlign && NOTABLE_ALIGNMENTS.some((a) => a.id === qAlign)) {
        setActiveAlignmentId(qAlign);
      }
      if (qSstr?.trim()) {
        fetch(`/api/sbdb?sstr=${encodeURIComponent(qSstr.trim())}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((sbdb: SbdbSummary | null) => {
            if (!sbdb) return;
            setSbdbOrbit(sbdb);
            setFlyTargetReq({ id: 'sbdb', nonce: Date.now() });
          })
          .catch(() => {});
      }
      urlHydratedRef.current = true;
    });
  }, [setCurrentDateMs, setCurrentPlanet, setScaleMode]);

  useEffect(() => {
    let active = true;
    fetch('/api/space')
      .then((r) => r.json())
      .then((json: LiveSpaceSnapshot) => {
        if (active) setLiveData(json);
      })
      .catch(() => {});
    fetch('/api/catalog?group=stations')
      .then((r) => (r.ok ? r.json() : null))
      .then((cat: SpaceCatalogPayload | null) => {
        if (active && cat?.fireballs) setEarthFireballs(cat.fireballs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const dateObj = useMemo(() => new Date(currentDateMs), [currentDateMs]);
  const isoDateInput = useMemo(() => {
    try {
      return dateObj.toISOString().slice(0, 10);
    } catch {
      return '2026-12-03';
    }
  }, [dateObj]);

  const buildExploreParams = useCallback(
    (includeDate: boolean) => {
      const sp = new URLSearchParams();
      if (includeDate) sp.set('date', isoDateInput);
      sp.set('focus', currentPlanet);
      sp.set('scale', scaleMode);
      if (transferEnabled) sp.set('transfer', `${transferFrom}-${transferTo}`);
      if (activeAlignmentId) sp.set('align', activeAlignmentId);
      if (sbdbOrbit?.designation) sp.set('sstr', sbdbOrbit.designation);
      return sp.toString();
    },
    [isoDateInput, currentPlanet, scaleMode, transferEnabled, transferFrom, transferTo, activeAlignmentId, sbdbOrbit],
  );

  // Avoid calling history.replaceState on every simulated day tick (which cancels in-flight Next.js navigation).
  const discreteQueryKey = `${currentPlanet}|${scaleMode}|${transferEnabled ? `${transferFrom}-${transferTo}` : ''}|${activeAlignmentId}|${sbdbOrbit?.designation ?? ''}|${isTimePaused ? isoDateInput : 'live'}`;
  useEffect(() => {
    if (!urlHydratedRef.current || typeof window === 'undefined') return;
    if (window.location.pathname !== '/explore') return;
    const qs = buildExploreParams(isTimePaused);
    window.history.replaceState(window.history.state, '', `/explore?${qs}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discreteQueryKey]);

  const activeAlignment = useMemo(
    () => NOTABLE_ALIGNMENTS.find((a) => a.id === activeAlignmentId) ?? null,
    [activeAlignmentId],
  );

  const applyAlignment = (id: string) => {
    setActiveAlignmentId(id);
    const match = NOTABLE_ALIGNMENTS.find((a) => a.id === id);
    if (!match) return;
    setCurrentDateMs(Date.parse(`${match.iso}T12:00:00Z`));
    setSelectedObject(null);
    setCustomFocus(null);
    setCurrentPlanet(match.focus);
    setFocusSlug(match.focus);
    setMobileSheetOpen(false);
  };

  const shareExploreUrl = () => {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/explore?${buildExploreParams(true)}`
        : '';
    if (typeof navigator !== 'undefined' && navigator.clipboard && shareUrl) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const activePlanet = planets.find((p) => p.slug === currentPlanet) ?? planets[2];
  const activeEphem = useMemo(() => {
    const el = JPL_ORBITAL_ELEMENTS.find((e) => e.slug === activePlanet.slug)!;
    return computePlanetPositionAU(el, dateObj);
  }, [activePlanet.slug, dateObj]);

  const handleSelectPlanet = (slug: PlanetSlug) => {
    setSelectedObject(null);
    setCustomFocus(null);
    setCurrentPlanet(slug);
    setFocusSlug(slug);
    setMobileSheetOpen(false);
  };

  const handleSelectObject = useCallback((obj: InspectableTarget) => {
    setSelectedObject(obj);
    setCustomFocus({
      key: `${obj.id}-${Date.now()}`,
      pos: obj.scenePos,
      distance: obj.kind === 'spacecraft' ? 3.2 : 5.4,
    });
    setMobileSheetOpen(false);
  }, []);

  const handleQuickObject = (id: string) => {
    setFlyTargetReq((prev) => ({ id, nonce: (prev?.nonce ?? 0) + 1 }));
    setMobileSheetOpen(false);
  };

  const toggleLayer = (key: keyof ExploreLayers) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePickMeasureNode = useCallback(
    (node: { id: string; label: string; posAU: Vec3; scenePos: Vec3 }) => {
      if (!measureA || (measureA && measureB)) {
        setMeasureA(node);
        setMeasureB(null);
      } else if (measureA.id !== node.id) {
        setMeasureB(node);
        const au = distanceBetweenAU(measureA.posAU, node.posAU);
        soundEngine.playLightPingChirp(au);
      }
    },
    [measureA, measureB],
  );

  const measureMetrics = useMemo(() => {
    if (!measureA || !measureB) return null;
    const au = distanceBetweenAU(measureA.posAU, measureB.posAU);
    const sec = (au * AU_KM) / SPEED_OF_LIGHT_KM_S;
    return { au, sec };
  }, [measureA, measureB]);

  const hohmannMetrics = useMemo(
    () => (transferEnabled ? computeHohmannMetrics(transferFrom, transferTo, dateObj) : null),
    [transferEnabled, transferFrom, transferTo, dateObj],
  );

  const jumpToLaunchWindow = () => {
    const nextMs = findNextLaunchWindowMs(transferFrom, transferTo, currentDateMs);
    if (nextMs) {
      setCurrentDateMs(nextMs);
      soundEngine.playTick(760);
    }
  };

  const capturePosterPng = () => {
    const webglCanvas = document.querySelector('canvas');
    if (!webglCanvas) return;
    const out = document.createElement('canvas');
    out.width = 1600;
    out.height = 900;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#05060A';
    ctx.fillRect(0, 0, 1600, 900);
    ctx.drawImage(webglCanvas, 0, 0, 1600, 900);

    // Subtle editorial caption bar
    ctx.fillStyle = 'rgba(5, 6, 10, 0.82)';
    ctx.fillRect(0, 816, 1600, 84);
    ctx.fillStyle = '#F1F2F4';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('ORBITALIS · SOLAR SYSTEM OBSERVATORY', 48, 868);

    ctx.fillStyle = '#FFB347';
    ctx.font = '20px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      `${isoDateInput} · ${activePlanet.name} (${activeEphem.distanceAU.toFixed(3)} AU) · Kp ${(liveData?.spaceWeather.kpIndex ?? 2.0).toFixed(1)}`,
      1552,
      866,
    );

    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `orbitalis-system-${isoDateInput}.png`;
    a.click();
    setPosterSaved(true);
    setTimeout(() => setPosterSaved(false), 2400);
  };

  const sendSignalEcho = () => {
    const target = currentPlanet === 'earth' ? 'mars' : currentPlanet;
    const earthEl = JPL_ORBITAL_ELEMENTS.find((e) => e.slug === 'earth')!;
    const tgtEl = JPL_ORBITAL_ELEMENTS.find((e) => e.slug === target) ?? earthEl;
    const pEarth = computePlanetPositionAU(earthEl, dateObj);
    const pTgt = computePlanetPositionAU(tgtEl, dateObj);
    const au = distanceBetweenAU(pEarth.positionAU, pTgt.positionAU);
    const lightSec = (au * AU_KM) / SPEED_OF_LIGHT_KM_S;
    const text = (signalDraft.trim() || 'PING').toUpperCase().slice(0, 18);
    setSignalEcho({ text, targetSlug: target, lightSec, nonce: Date.now() });
    soundEngine.playLightPingChirp(au);
  };

  const satellitesList: SatelliteTleInput[] = liveData?.satellites ?? [];

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#05060A]">
      <h1 className="sr-only">Interactive 3D Solar System Explorer</h1>

      {noWebGLFallback || textOnlyMode ? (
        <div className="h-full overflow-y-auto pt-24 pb-32 px-6 max-w-5xl mx-auto">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold mb-6">
            Heliocentric positions on {isoDateInput}
          </h2>
          <div className="bg-[#0B0D14]/90 rounded-2xl overflow-x-auto p-4">
            <table className="w-full text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-white/10 text-[var(--color-muted)]">
                  <th className="py-2 pr-4">World</th>
                  <th className="py-2 pr-4">Distance (AU)</th>
                  <th className="py-2 pr-4">Ecliptic Lon</th>
                  <th className="py-2">Detail</th>
                </tr>
              </thead>
              <tbody>
                {JPL_ORBITAL_ELEMENTS.map((el) => {
                  const ep = computePlanetPositionAU(el, dateObj);
                  return (
                    <tr key={el.slug} className="border-b border-white/5">
                      <td className="py-3 pr-4 font-sans font-medium">{el.name}</td>
                      <td className="py-3 pr-4">{ep.distanceAU.toFixed(4)} AU</td>
                      <td className="py-3 pr-4">{ep.longitudeDeg.toFixed(2)}°</td>
                      <td className="py-3">
                        <Link href={`/planet/${el.slug}`} className="text-[#FFB347] underline">
                          Open
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="h-full w-full" data-cursor="Drag">
          <ExploreScene
            focusSlug={focusSlug}
            hoveredSlug={hoveredSlug}
            setHoveredSlug={setHoveredSlug}
            onSelectPlanet={handleSelectPlanet}
            onSelectObject={handleSelectObject}
            customFocus={customFocus}
            layers={layers}
            auroraKp={liveData?.spaceWeather.kpIndex ?? 2.2}
            neoCount={liveData?.nearEarthAsteroids.length ?? 4}
            satellites={satellitesList}
            pingPair={{ fromId: measureA?.id ?? null, toId: measureB?.id ?? null }}
            measureMode={measureMode}
            onPickMeasureNode={handlePickMeasureNode}
            flyTargetReq={flyTargetReq}
            onResolveFlyTarget={handleSelectObject}
            transferPair={transferEnabled ? { fromSlug: transferFrom, toSlug: transferTo } : null}
            alignmentSlugs={activeAlignment?.slugs ?? null}
            autopilot={autopilot}
            onStopAutopilot={() => setAutopilot(false)}
            dsnActive={dsnActive}
            signalEcho={signalEcho}
            slingshotNonce={slingshotNonce}
            sbdbOrbit={sbdbOrbit}
            fireballs={earthFireballs}
          />
        </div>
      )}

      {!zenMode && (
      <>
      {/* Desktop Cockpit Popover Trays (keeps 85%+ of viewport pure 3D cosmos) */}
      {dockTab === 'targets' && (
        <aside
          aria-label="Targets and alignments"
          className="fixed left-4 bottom-36 hidden md:flex flex-col gap-3 w-80 glass-strong p-3.5 shadow-2xl"
          style={{ zIndex: 'var(--z-panels, 20)' }}
        >
          <div className="flex items-center justify-between">
            <span className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-wider text-[var(--color-muted)]">
              Worlds &amp; Vessels
            </span>
            <button
              type="button"
              onClick={() => setDockTab(null)}
              className="text-xs text-[var(--color-muted)] hover:text-[#F1F2F4]"
              aria-label="Close targets tray"
            >
              ×
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {planets.map((p) => {
              const active = !selectedObject && currentPlanet === p.slug;
              return (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => {
                    handleSelectPlanet(p.slug as PlanetSlug);
                    setDockTab(null);
                  }}
                  onMouseEnter={() => setHoveredSlug(p.slug)}
                  onMouseLeave={() => setHoveredSlug(null)}
                  className={`px-2 py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 transition-colors ${
                    active ? 'bg-white/16 text-[#F1F2F4] font-semibold' : 'bg-white/5 text-[#F1F2F4]/80 hover:bg-white/12'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: p.color }} />
                  <span className="truncate">{p.name}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Spacecraft and comets quick focus">
            {QUICK_OBJECTS.map((obj) => (
              <button
                key={obj.id}
                type="button"
                onClick={() => {
                  handleQuickObject(obj.id);
                  setDockTab(null);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] transition-colors ${
                  selectedObject?.id === obj.id
                    ? 'bg-[#FFB347] text-[#05060A] font-semibold'
                    : 'bg-white/6 text-[#F1F2F4]/85 hover:bg-white/14'
                }`}
              >
                {obj.label}
              </button>
            ))}
          </div>
          <form
            className="flex gap-1.5"
            onSubmit={async (e) => {
              e.preventDefault();
              const q = sbdbInput.trim();
              if (!q) return;
              setSbdbBusy(true);
              try {
                const res = await fetch(`/api/sbdb?sstr=${encodeURIComponent(q)}`);
                if (!res.ok) return;
                const sbdb: SbdbSummary = await res.json();
                setSbdbOrbit(sbdb);
                setFlyTargetReq({ id: 'sbdb', nonce: Date.now() });
                setDockTab(null);
              } finally {
                setSbdbBusy(false);
              }
            }}
          >
            <input
              type="search"
              value={sbdbInput}
              onChange={(e) => setSbdbInput(e.target.value)}
              placeholder="Plot asteroid (e.g. Apophis, Bennu)"
              aria-label="Plot SBDB asteroid or comet in 3D"
              className="flex-1 min-w-0 bg-white/8 border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#F1F2F4] placeholder:text-[var(--color-muted)]"
            />
            <button
              type="submit"
              disabled={sbdbBusy}
              className="px-2.5 py-1 rounded-lg bg-[#F97316] text-[#05060A] text-xs font-semibold hover:bg-[#FB923C]"
            >
              {sbdbBusy ? '…' : 'Plot'}
            </button>
          </form>
          <label className="block text-[11px] text-[var(--color-muted)]">
            Notable alignments
            <select
              aria-label="Notable ephemeris alignments"
              value={activeAlignmentId}
              onChange={(e) => {
                applyAlignment(e.target.value);
                setDockTab(null);
              }}
              className="mt-1 w-full bg-white/8 border border-white/12 rounded-lg px-2.5 py-1.5 text-xs text-[#F1F2F4]"
            >
              <option value="" className="bg-[#0B0D14]">Free simulation</option>
              {NOTABLE_ALIGNMENTS.map((a) => (
                <option key={a.id} value={a.id} className="bg-[#0B0D14]">
                  {a.label}
                </option>
              ))}
            </select>
          </label>
        </aside>
      )}

      {dockTab === 'tools' && (
        <aside
          aria-label="Scene layers and flight tools"
          className="fixed left-4 bottom-36 hidden md:flex flex-col gap-3 w-72 glass-strong p-3.5 shadow-2xl"
          style={{ zIndex: 'var(--z-panels, 20)' }}
        >
          <div className="flex items-center justify-between">
            <span className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-wider text-[var(--color-muted)]">
              Layers &amp; Instruments
            </span>
            <button
              type="button"
              onClick={() => setDockTab(null)}
              className="text-xs text-[var(--color-muted)] hover:text-[#F1F2F4]"
              aria-label="Close tools tray"
            >
              ×
            </button>
          </div>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Celestial layer toggles">
            {LAYER_META.map((item) => {
              const on = layers[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleLayer(item.key)}
                  aria-pressed={on}
                  className={`px-2.5 py-1 rounded-full text-[11px] transition-colors ${
                    on
                      ? 'bg-white/16 text-[#F1F2F4]'
                      : 'text-[var(--color-muted)] hover:text-[#F1F2F4] opacity-60'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMeasureMode((m) => !m);
                if (measureMode) {
                  setMeasureA(null);
                  setMeasureB(null);
                }
                setDockTab(null);
              }}
              aria-pressed={measureMode}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                measureMode
                  ? 'bg-[#FFB347] text-[#05060A] font-semibold'
                  : 'bg-white/10 text-[#F1F2F4] hover:bg-white/20'
              }`}
            >
              {measureMode ? 'Measuring…' : 'Light Ping'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAutopilot((a) => !a);
                setSelectedObject(null);
                setCustomFocus(null);
                setDockTab(null);
              }}
              aria-pressed={autopilot}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                autopilot
                  ? 'bg-[#FFB347] text-[#05060A] font-semibold'
                  : 'bg-white/10 text-[#F1F2F4] hover:bg-white/20'
              }`}
            >
              {autopilot ? 'Autopilot On' : 'Autopilot'}
            </button>
            <button
              type="button"
              onClick={capturePosterPng}
              className="px-2.5 py-1.5 rounded-lg text-[11px] bg-white/10 text-[#F1F2F4] hover:bg-white/20 flex items-center justify-center gap-1"
              title="Download high-res system snapshot PNG"
            >
              <IconShare size={12} />
              {posterSaved ? 'Saved' : 'Poster'}
            </button>
            <button
              type="button"
              onClick={shareExploreUrl}
              className="px-2.5 py-1.5 rounded-lg text-[11px] bg-white/10 text-[#F1F2F4] hover:bg-white/20 flex items-center justify-center gap-1"
              title="Copy shareable URL for current date, focus & scale"
            >
              {linkCopied ? 'Copied' : 'Share view'}
            </button>
            <button
              type="button"
              onClick={() => setOpticsPreset(opticsPreset === 'cinema' ? 'optical' : 'cinema')}
              className="px-2.5 py-1.5 rounded-lg text-[11px] bg-white/10 text-[#F1F2F4] hover:bg-white/20 flex items-center justify-center"
              title="Switch post-processing between Cinema HDR and Crisp Optical lens"
            >
              Optics: {opticsPreset === 'cinema' ? 'HDR' : 'Crisp'}
            </button>
            <button
              type="button"
              onClick={() => {
                setSlingshotNonce((n) => (n ? null : Date.now()));
                setSlingshotStats(null);
                soundEngine.playTick(720);
                setDockTab(null);
              }}
              aria-pressed={Boolean(slingshotNonce)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                slingshotNonce
                  ? 'bg-[#F472B6] text-[#05060A] font-semibold'
                  : 'bg-white/10 text-[#F1F2F4] hover:bg-white/20'
              }`}
              title="Launch an N-body Newtonian gravity-assist probe toward Jupiter"
            >
              {slingshotNonce ? 'Slingshot: Live' : 'Slingshot'}
            </button>
          </div>
          <div className="pt-2 border-t border-white/10 flex flex-col gap-1.5">
            <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--color-muted)]">
              Observatory Spectrum
            </span>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { id: 'visible', label: 'Visible' },
                  { id: 'infrared', label: 'IR' },
                  { id: 'xray', label: 'X-Ray' },
                  { id: 'radio', label: 'Radio' },
                ] as Array<{ id: SpectrumBand; label: string }>
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSpectrumBand(b.id)}
                  aria-pressed={spectrumBand === b.id}
                  className={`px-2 py-1 rounded-md text-[11px] transition-colors ${
                    spectrumBand === b.id
                      ? 'bg-[#38BDF8] text-[#05060A] font-semibold'
                      : 'bg-white/6 text-[#F1F2F4]/80 hover:bg-white/14'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
          <div className="pt-2 border-t border-white/10 flex flex-col gap-1.5">
            <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--color-muted)]">
              Light-Speed Signal Echo (Earth → {currentPlanet === 'earth' ? 'Mars' : activePlanet.name})
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                maxLength={18}
                value={signalDraft}
                onChange={(e) => setSignalDraft(e.target.value)}
                aria-label="Transmission text for light-speed signal echo"
                className="flex-1 min-w-0 bg-white/6 border border-white/12 rounded-lg px-2.5 py-1 text-xs font-[family-name:var(--font-mono)] text-[#F1F2F4]"
                placeholder="HELLO"
              />
              <button
                type="button"
                onClick={sendSignalEcho}
                className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#FFB347] text-[#05060A] hover:bg-[#FFC36A] transition-colors"
              >
                Send
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Compact Desktop Cockpit Strip above bottom bar */}
      <div
        className="fixed left-4 bottom-24 hidden md:flex flex-wrap items-center gap-1.5"
        style={{ zIndex: 'var(--z-panels, 20)' }}
      >
        <div className="glass-strong p-1 flex items-center gap-1 rounded-full">
          <button
            type="button"
            onClick={() => setDockTab((t) => (t === 'targets' ? null : 'targets'))}
            aria-expanded={dockTab === 'targets'}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              dockTab === 'targets' ? 'bg-white/18 text-[#F1F2F4]' : 'text-[#F1F2F4]/85 hover:bg-white/10'
            }`}
          >
            Targets
          </button>
          <button
            type="button"
            onClick={() => setDockTab((t) => (t === 'tools' ? null : 'tools'))}
            aria-expanded={dockTab === 'tools'}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              dockTab === 'tools' ? 'bg-white/18 text-[#F1F2F4]' : 'text-[#F1F2F4]/85 hover:bg-white/10'
            }`}
          >
            Layers
          </button>
          <button
            type="button"
            onClick={() => setTransferEnabled((v) => !v)}
            aria-pressed={transferEnabled}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              transferEnabled ? 'bg-[#38BDF8] text-[#05060A] font-semibold' : 'text-[#F1F2F4]/85 hover:bg-white/10'
            }`}
          >
            Hohmann
          </button>
          <button
            type="button"
            onClick={() => {
              setDsnActive((v) => !v);
              soundEngine.playLightPingChirp(20);
            }}
            aria-pressed={dsnActive}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              dsnActive ? 'bg-[#22D3EE] text-[#05060A] font-semibold' : 'text-[#F1F2F4]/85 hover:bg-white/10'
            }`}
          >
            {dsnActive ? 'DSN: Live' : 'DSN'}
          </button>
          <button
            type="button"
            onClick={toggleZenMode}
            className="px-3 py-1.5 rounded-full text-xs font-[family-name:var(--font-mono)] text-[var(--color-muted)] hover:text-[#F1F2F4] hover:bg-white/10 transition-colors"
            title="Hide all interface panels (press H)"
          >
            Hide HUD
          </button>
        </div>
      </div>

      {/* Mobile Compact Drawer Trigger (< md) */}
      <div
        className="md:hidden fixed left-4 top-20 flex items-center gap-2"
        style={{ zIndex: 'var(--z-panels, 20)' }}
      >
        <button
          type="button"
          onClick={() => setMobileSheetOpen((o) => !o)}
          className="glass px-3.5 py-2 text-xs font-medium min-h-[40px] flex items-center gap-2 text-[#F1F2F4]"
          aria-expanded={mobileSheetOpen}
        >
          <span>Targets &amp; Layers</span>
          <span className="text-[#FFB347]">{activePlanet.name}</span>
        </button>
      </div>

      {mobileSheetOpen && (
        <div
          className="md:hidden fixed inset-x-4 top-32 max-h-[calc(100dvh-22rem)] glass-strong p-4 overflow-y-auto flex flex-col gap-3"
          style={{ zIndex: 'var(--z-panels, 20)' }}
        >
          <div className="flex flex-wrap gap-1.5">
            {planets.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => handleSelectPlanet(p.slug as PlanetSlug)}
                className={`px-3 py-1.5 rounded-full text-xs min-h-[36px] ${
                  currentPlanet === p.slug ? 'bg-white/20 text-[#F1F2F4] font-semibold' : 'bg-white/5 text-[#8A8F98]'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_OBJECTS.map((obj) => (
              <button
                key={obj.id}
                type="button"
                onClick={() => handleQuickObject(obj.id)}
                className="px-2.5 py-1.5 rounded-lg text-xs bg-white/10 text-[#F1F2F4]"
              >
                {obj.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LAYER_META.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleLayer(item.key)}
                aria-pressed={layers[item.key]}
                className={`px-2.5 py-1.5 rounded-lg text-xs ${
                  layers[item.key] ? 'bg-[#FFB347] text-[#05060A] font-semibold' : 'bg-white/5 text-[#8A8F98]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setMeasureMode((m) => !m)}
              className={`px-2.5 py-1.5 rounded-lg text-xs ${
                measureMode ? 'bg-[#FFB347] text-[#05060A] font-semibold' : 'bg-white/10 text-[#F1F2F4]'
              }`}
            >
              Light Ping
            </button>
            <button
              type="button"
              onClick={() => setTransferEnabled((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-xs ${
                transferEnabled ? 'bg-[#38BDF8] text-[#05060A] font-semibold' : 'bg-white/10 text-[#F1F2F4]'
              }`}
            >
              Hohmann
            </button>
            <button
              type="button"
              onClick={() => {
                setAutopilot((a) => !a);
                setMobileSheetOpen(false);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs ${
                autopilot ? 'bg-[#FFB347] text-[#05060A] font-semibold' : 'bg-white/10 text-[#F1F2F4]'
              }`}
            >
              {autopilot ? 'Autopilot On' : 'Autopilot'}
            </button>
          </div>
        </div>
      )}

      {/* Hohmann Transfer Trajectory HUD */}
      {transferEnabled && (
        <div
          className="fixed inset-x-4 sm:inset-x-auto sm:right-4 top-32 sm:top-44 sm:max-w-xs glass-strong px-4 py-2.5 text-sm text-[#F1F2F4] flex flex-wrap items-center gap-2 shadow-lg"
          style={{ zIndex: 'var(--z-panels, 20)' }}
        >
          <select
            aria-label="Hohmann origin world"
            value={transferFrom}
            onChange={(e) => setTransferFrom(e.target.value as PlanetSlug)}
            className="bg-white/10 rounded-full px-3 py-1 text-sm text-[#F1F2F4]"
          >
            {planets.map((p) => (
              <option key={p.slug} value={p.slug} className="bg-[#0B0D14]">
                {p.name}
              </option>
            ))}
          </select>
          <span className="text-[#38BDF8]">→</span>
          <select
            aria-label="Hohmann destination world"
            value={transferTo}
            onChange={(e) => setTransferTo(e.target.value as PlanetSlug)}
            className="bg-white/10 rounded-full px-3 py-1 text-sm text-[#F1F2F4]"
          >
            {planets.map((p) => (
              <option key={p.slug} value={p.slug} className="bg-[#0B0D14]">
                {p.name}
              </option>
            ))}
          </select>
          {hohmannMetrics ? (
            <>
              <span className="text-sm tabular-nums text-[#7DD3FC]">
                Δv{' '}
                {unitSystem === 'imperial'
                  ? `${(hohmannMetrics.deltaVKms * KM_TO_MI).toFixed(2)} mi/s`
                  : `${hohmannMetrics.deltaVKms.toFixed(2)} km/s`}{' '}
                · {Math.round(hohmannMetrics.transitDays)}d coast
              </span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full tabular-nums font-medium ${
                  hohmannMetrics.isOptimalWindow
                    ? 'bg-[#4ADE80]/20 text-[#4ADE80]'
                    : 'bg-white/8 text-[#FFB347]'
                }`}
              >
                {hohmannMetrics.isOptimalWindow
                  ? 'Launch Window Open'
                  : `Phase Δ ${Math.round(hohmannMetrics.windowDeltaDeg)}°`}
              </span>
              {!hohmannMetrics.isOptimalWindow && (
                <button
                  type="button"
                  onClick={jumpToLaunchWindow}
                  className="text-xs px-2.5 py-1 rounded-full bg-[#38BDF8]/20 hover:bg-[#38BDF8]/30 text-[#7DD3FC] transition-colors"
                >
                  Next window
                </button>
              )}
            </>
          ) : (
            <span className="text-sm text-[var(--color-muted)]">Select two different worlds</span>
          )}
          <button
            type="button"
            onClick={() => setTransferEnabled(false)}
            className="text-sm text-[var(--color-muted)] hover:text-[#F1F2F4] pl-1"
            aria-label="Close Hohmann transfer planner"
          >
            ×
          </button>
        </div>
      )}

      {/* Custom Plotted SBDB Asteroid / Comet Pill */}
      {sbdbOrbit && (
        <div
          className="fixed left-4 top-32 md:top-20 max-w-[calc(100vw-2rem)] sm:max-w-xs glass-strong px-3.5 py-1.5 text-xs text-[#F97316] flex items-center gap-2.5 shadow-lg"
          style={{ zIndex: 'var(--z-panels, 20)' }}
        >
          <span className="font-medium truncate max-w-[14rem]">
            Orbit: {sbdbOrbit.fullname}
          </span>
          <button
            type="button"
            onClick={() => setFlyTargetReq({ id: 'sbdb', nonce: Date.now() })}
            className="text-[#F1F2F4] underline"
          >
            Focus
          </button>
          <button
            type="button"
            onClick={() => {
              setSbdbOrbit(null);
              setSelectedObject(null);
              setCustomFocus(null);
            }}
            className="text-[var(--color-muted)] hover:text-[#F1F2F4]"
            aria-label="Clear plotted SBDB orbit"
          >
            ×
          </button>
        </div>
      )}

      {/* DSN Live Telemetry Strip */}
      {dsnActive && liveData && liveData.dsnLinks.length > 0 && (
        <div
          className="fixed left-4 top-20 hidden sm:flex flex-wrap items-center gap-3 glass-strong px-3.5 py-2 text-[11px] tabular-nums text-[#F1F2F4]"
          style={{ zIndex: 'var(--z-panels, 20)' }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] animate-pulse" />
          <span className="text-[#67E8F9] font-medium">DSN Links</span>
          {liveData.dsnLinks.slice(0, 3).map((link, idx) => (
            <span key={idx} className="text-[var(--color-muted)]">
              <strong className="text-[#F1F2F4]">{link.dish}</strong> → {link.spacecraft}
            </span>
          ))}
        </div>
      )}

      {/* N-Body Slingshot Live Readout */}
      {slingshotNonce && slingshotStats && (
        <div
          className="fixed left-4 top-32 glass-strong px-3.5 py-1.5 text-xs font-[family-name:var(--font-mono)] text-[#F9A8D4] flex items-center gap-3 whitespace-nowrap"
          style={{ zIndex: 'var(--z-panels, 20)' }}
        >
          <span>
            PROBE {slingshotStats.speedKms.toFixed(1)} km/s (peak {slingshotStats.peakKms.toFixed(1)}) · Near {slingshotStats.nearestName}
          </span>
          <button
            type="button"
            onClick={() => setSlingshotNonce(Date.now())}
            className="text-[11px] text-[#F1F2F4] underline"
          >
            Relaunch
          </button>
          <button
            type="button"
            onClick={() => {
              setSlingshotNonce(null);
              setSlingshotStats(null);
            }}
            className="text-[var(--color-muted)] hover:text-[#F1F2F4]"
            aria-label="Stop slingshot probe"
          >
            ×
          </button>
        </div>
      )}

      {/* Active Signal Echo Banner */}
      {signalEcho && (
        <div
          className={`fixed left-4 ${
            dsnActive ? 'top-32' : 'top-20'
          } glass-strong px-4 py-1.5 text-xs font-[family-name:var(--font-mono)] text-[#F1F2F4] flex items-center gap-3 whitespace-nowrap`}
          style={{ zIndex: 'var(--z-panels, 20)' }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#FFB347] animate-pulse" />
          <span>
            TX &ldquo;<strong className="text-[#FFB347]">{signalEcho.text}</strong>&rdquo; →{' '}
            <span className="capitalize">{signalEcho.targetSlug}</span> · {formatLightDelay(signalEcho.lightSec)} one-way
          </span>
          <button
            type="button"
            onClick={() => setSignalEcho(null)}
            className="text-[var(--color-muted)] hover:text-[#F1F2F4]"
            aria-label="Clear signal echo"
          >
            ×
          </button>
        </div>
      )}

      {/* Light Ping Measurement Readout */}
      {measureMode && (
        <div
          className="fixed top-32 sm:top-20 left-1/2 -translate-x-1/2 glass-strong px-4 py-2 text-xs text-[#F1F2F4] flex items-center gap-3 whitespace-nowrap"
          style={{ zIndex: 'var(--z-panels, 20)' }}
        >
          {measureMetrics && measureA && measureB ? (
            <span className="tabular-nums">
              <strong className="text-[#FFB347]">{measureA.label}</strong> ↔{' '}
              <strong className="text-[#FFB347]">{measureB.label}</strong> ·{' '}
              {measureMetrics.au.toFixed(3)} AU · {formatLightDelay(measureMetrics.sec)} (one-way)
            </span>
          ) : (
            <span className="text-[#FFB347]">
              {measureA
                ? `Origin: ${measureA.label} — click second planet or spacecraft`
                : 'Light Ping active: click any two bodies in space'}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setMeasureMode(false);
              setMeasureA(null);
              setMeasureB(null);
            }}
            className="text-[var(--color-muted)] hover:text-[#F1F2F4]"
          >
            Done
          </button>
        </div>
      )}

      {/* Top-right inspector chip: drops cleanly below Targets button on mobile screens */}
      <div
        className={`fixed glass px-3.5 sm:px-4 py-2.5 sm:py-3 ${
          selectedObject
            ? 'inset-x-4 top-32 sm:inset-x-auto sm:right-4 sm:top-20 sm:max-w-xs flex items-center gap-3'
            : 'hidden sm:flex right-4 top-20 max-w-xs items-center gap-4'
        }`}
        style={{ zIndex: 'var(--z-panels, 20)' }}
      >
        {selectedObject ? (
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-3">
              <p className="font-medium text-sm truncate" style={{ color: selectedObject.accent }}>
                {selectedObject.title}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedObject(null);
                  setCustomFocus(null);
                }}
                className="text-[11px] text-[var(--color-muted)] hover:text-[#F1F2F4] shrink-0"
              >
                Reset
              </button>
            </div>
            <p className="text-[11px] text-[var(--color-muted)] tabular-nums mt-0.5 truncate">
              {selectedObject.metricA} · {selectedObject.metricB}
            </p>
            <p className="mt-1.5 text-xs text-[#D4D6DC] leading-relaxed line-clamp-2">
              {selectedObject.summary}
            </p>
          </div>
        ) : (
          <>
            <div>
              <p className="font-medium text-sm text-[#F1F2F4]">{activePlanet.name}</p>
              <p className="text-xs text-[var(--color-muted)] tabular-nums">
                {activeEphem.distanceAU.toFixed(3)} AU · {activeEphem.longitudeDeg.toFixed(1)}° lon
              </p>
              {liveData?.spaceWeather.live && (
                <p className="text-[11px] text-[var(--color-muted)] tabular-nums mt-0.5">
                  Kp {liveData.spaceWeather.kpIndex.toFixed(1)} · Wind{' '}
                  {unitSystem === 'imperial'
                    ? `${Math.round(liveData.spaceWeather.solarWindKms * KM_TO_MI)} mi/s`
                    : `${liveData.spaceWeather.solarWindKms} km/s`}
                </p>
              )}
              {activeAlignment && (
                <p className="text-[11px] text-[#FFB347] mt-1 max-w-[14rem] leading-snug">
                  {activeAlignment.label} ({activeAlignment.iso})
                </p>
              )}
            </div>
            <Link
              href={`/planet/${activePlanet.slug}`}
              onClick={() =>
                useStore
                  .getState()
                  .setReturnHref(`${window.location.pathname}${window.location.search}`)
              }
              className="btn-pill text-xs shrink-0"
            >
              Inspect
              <IconArrowRight size={14} />
            </Link>
          </>
        )}
      </div>

      {/* Hovered object / orbit toast */}
      {hoveredSlug && !measureMode && (
        <div
          className="fixed top-20 left-1/2 -translate-x-1/2 glass px-4 py-1.5 text-xs text-[#FFB347] pointer-events-none whitespace-nowrap"
          style={{ zIndex: 'var(--z-panels, 20)' }}
        >
          {hoveredSlug.charAt(0).toUpperCase() + hoveredSlug.slice(1)}
        </div>
      )}

      {/* Bottom scrubber & scale toggle bar */}
      <div
        className="fixed bottom-4 left-3 sm:left-4 right-[4.5rem] sm:right-24 glass-strong px-3 sm:px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3"
        style={{ zIndex: 'var(--z-panels, 20)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleTimePaused}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0"
            aria-label={isTimePaused ? 'Play time simulation' : 'Pause time simulation'}
          >
            {isTimePaused ? <IconPlay size={16} /> : <IconPause size={16} />}
          </button>

          <input
            type="date"
            aria-label="Simulation date"
            value={isoDateInput}
            onChange={(e) => {
              const parsed = Date.parse(e.target.value);
              if (!Number.isNaN(parsed)) setCurrentDateMs(parsed);
            }}
            className="bg-white/5 border border-white/15 rounded-full px-2.5 sm:px-3 py-1.5 text-xs tabular-nums text-[#F1F2F4] min-h-[38px] max-w-[132px] sm:max-w-none"
          />

          <label className="hidden xl:flex items-center gap-2 bg-white/5 rounded-full px-3 py-1.5 text-xs text-[var(--color-muted)]">
            <span className="font-[family-name:var(--font-mono)] text-[11px] tabular-nums text-[#FFB347]">
              {isoDateInput.slice(0, 4)}
            </span>
            <input
              type="range"
              min={1850}
              max={2050}
              value={Number.parseInt(isoDateInput.slice(0, 4), 10) || 2026}
              onChange={(e) => {
                const yr = Number(e.target.value);
                soundEngine.playScrollNotch((yr - 1850) * 0.17);
                setCurrentDateMs(Date.parse(`${yr}-${isoDateInput.slice(5) || '07-20'}T12:00:00Z`));
              }}
              aria-label="Century ephemeris year scrubber"
              className="orbital-slider w-28"
            />
          </label>

          <button
            type="button"
            onClick={() => setCurrentDateMs(Date.now())}
            className="btn-pill !px-3 sm:!px-4 text-xs"
          >
            Right now
          </button>

          <div className="hidden lg:flex items-center gap-1 bg-white/5 rounded-full p-1">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTimeSpeed(opt.value)}
                className={`px-3 py-1.5 rounded-full text-xs tabular-nums transition-colors ${
                  timeSpeed === opt.value
                    ? 'bg-[#FFB347] text-[#05060A] font-semibold'
                    : 'text-[var(--color-muted)] hover:text-[#F1F2F4]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3-Way Scale Mode Toggle */}
        <div
          className="flex flex-wrap sm:flex-nowrap items-center gap-1 bg-white/5 rounded-2xl sm:rounded-full p-1 w-full sm:w-auto justify-between sm:justify-start"
          role="group"
          aria-label="Scale mode"
        >
          {SCALE_OPTIONS.map((opt) => {
            const active = scaleMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScaleMode(opt.id)}
                title={opt.hint}
                className={`px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-medium min-h-[34px] sm:min-h-[36px] transition-colors flex-1 sm:flex-none text-center ${
                  active
                    ? 'bg-[#F1F2F4] text-[#05060A] font-semibold'
                    : 'text-[var(--color-muted)] hover:text-[#F1F2F4]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
      </>
      )}
    </div>
  );
}
