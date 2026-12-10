'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import type {
  SatelliteGroup,
  SpaceCatalogPayload,
} from '@/app/api/catalog/route';
import type { SbdbSummary } from '@/app/api/sbdb/route';

type CatalogTab = 'satellites' | 'shuttles' | 'meteors' | 'asteroids' | 'news';

interface UpcomingLaunch {
  id: string;
  name: string;
  provider: string;
  net: string;
  pad: string;
  status: string;
}

const SATELLITE_GROUPS: Array<{ id: SatelliteGroup; label: string }> = [
  { id: 'stations', label: 'Space Stations' },
  { id: 'science', label: 'Science' },
  { id: 'visual', label: 'Brightest' },
  { id: 'weather', label: 'Weather' },
  { id: 'gnss', label: 'GPS / GNSS' },
];

function formatCountdown(targetIso: string, nowMs: number): string {
  const target = Date.parse(targetIso);
  if (Number.isNaN(target) || nowMs <= 0) return 'Scheduled';
  const diffSec = Math.floor((target - nowMs) / 1000);
  if (diffSec <= 0) return 'T+ Launched / Window Passed';
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `T− ${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

export default function LiveSpaceCatalogSection({
  launches = [],
}: {
  launches?: UpcomingLaunch[];
}) {
  const [tab, setTab] = useState<CatalogTab>('satellites');
  const [group, setGroup] = useState<SatelliteGroup>('stations');
  const [satQuery, setSatQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [catalog, setCatalog] = useState<SpaceCatalogPayload | null>(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [sbdbQuery, setSbdbQuery] = useState('101955');
  const [sbdbData, setSbdbData] = useState<SbdbSummary | null>(null);
  const [sbdbLoading, setSbdbLoading] = useState(false);
  const [nowMs, setNowMs] = useState(0);

  const catalogKey = `${group}:${submittedQuery.trim()}`;
  const loading = loadedKey !== catalogKey && !catalog;

  useEffect(() => {
    queueMicrotask(() => setNowMs(Date.now()));
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Sync optional ?tab=...&q=... URL parameters cleanly after mount without blocking SSR
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('tab') as CatalogTab | null;
    const q = params.get('q');
    queueMicrotask(() => {
      if (t && ['satellites', 'shuttles', 'meteors', 'asteroids', 'news'].includes(t)) {
        setTab(t);
      }
      if (q) {
        if (t === 'asteroids') setSbdbQuery(q);
        else {
          setSatQuery(q);
          setSubmittedQuery(q);
        }
      }
    });
  }, []);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({ group });
    if (submittedQuery.trim()) qs.set('q', submittedQuery.trim());
    fetch(`/api/catalog?${qs.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: SpaceCatalogPayload | null) => {
        if (!active || !json) return;
        setCatalog(json);
        setLoadedKey(`${group}:${submittedQuery.trim()}`);
      })
      .catch(() => {
        if (active) setLoadedKey(`${group}:${submittedQuery.trim()}`);
      });
    return () => {
      active = false;
    };
  }, [group, submittedQuery]);

  const lookupSbdb = useCallback(async (sstr: string) => {
    if (!sstr.trim()) return;
    setSbdbLoading(true);
    try {
      const res = await fetch(`/api/sbdb?sstr=${encodeURIComponent(sstr.trim())}`);
      if (!res.ok) return;
      const json: SbdbSummary = await res.json();
      setSbdbData(json);
    } catch {
      // Ignore offline error
    } finally {
      setSbdbLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab !== 'asteroids' || sbdbData) return;
    let active = true;
    fetch(`/api/sbdb?sstr=${encodeURIComponent(sbdbQuery.trim() || '101955')}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: SbdbSummary | null) => {
        if (active && json) setSbdbData(json);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [tab, sbdbData, sbdbQuery]);

  const handleForceRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const qs = new URLSearchParams({ group, refresh: '1' });
      if (submittedQuery.trim()) qs.set('q', submittedQuery.trim());
      const res = await fetch(`/api/catalog?${qs.toString()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const json: SpaceCatalogPayload = await res.json();
      setCatalog(json);
    } catch {
      // Keep prior snapshot
    } finally {
      setRefreshing(false);
    }
  }, [group, submittedQuery]);

  return (
    <section
      id="live-catalog"
      className="mt-16 scroll-mt-24 orbital-panel p-6 sm:p-8"
      aria-label="Live Satellites, Shuttles, Meteors and Asteroids Explorer"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="text-sm text-[#FFB347]">Public Space APIs · CelesTrak · JPL CNEOS · NeoWs · LL2 · SNAPI</p>
          <h2
            className="mt-1 font-[family-name:var(--font-display)] font-bold text-[#F1F2F4]"
            style={{ fontSize: 'var(--text-subheading)' }}
          >
            Satellites, Shuttles, Meteors &amp; Asteroids
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {catalog && (
            <span className="inline-flex items-center gap-2 text-xs px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[var(--color-muted)]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  catalog.sourceMode === 'live' ? 'bg-[#4ADE80] animate-pulse' : 'bg-[#FFB347]'
                }`}
                aria-hidden="true"
              />
              Feed: {catalog.sourceMode.toUpperCase()} · {catalog.fetchedAt.slice(0, 16).replace('T', ' ')} UTC
            </span>
          )}
          <button
            type="button"
            onClick={() => void handleForceRefresh()}
            disabled={refreshing}
            className="text-xs px-3 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#7DD3FC] transition-colors"
          >
            {refreshing ? 'Refreshing…' : 'Refresh feed'}
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Space catalog categories">
        {(
          [
            ['satellites', 'Satellites (TLE)'],
            ['shuttles', 'Shuttles & Stations'],
            ['meteors', 'Meteors & Fireballs'],
            ['asteroids', 'Asteroids & Sentry Risk'],
            ['news', 'Spaceflight News'],
          ] as const
        ).map(([id, label]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={`px-4 py-2 rounded-full text-sm font-medium min-h-[42px] transition-colors ${
                active
                  ? 'bg-[#FFB347] text-[#05060A] font-semibold'
                  : 'bg-white/[0.05] text-[var(--color-muted)] hover:text-[#F1F2F4]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* 1. Satellites Tab */}
      {tab === 'satellites' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {SATELLITE_GROUPS.map((g) => {
                const active = group === g.id && !submittedQuery;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setSubmittedQuery('');
                      setSatQuery('');
                      setGroup(g.id);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#7DD3FC]/25 text-[#7DD3FC]'
                        : 'bg-white/[0.05] text-[var(--color-muted)] hover:text-[#F1F2F4]'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>

            <form
              className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto"
              onSubmit={(e) => {
                e.preventDefault();
                setSubmittedQuery(satQuery);
              }}
            >
              <input
                type="search"
                value={satQuery}
                onChange={(e) => setSatQuery(e.target.value)}
                placeholder="Search NORAD or name (e.g. JWST, STARLINK)"
                className="flex-1 min-w-0 sm:w-64 px-3.5 py-2 rounded-full bg-[#05060A] text-sm text-[#F1F2F4] placeholder:text-[var(--color-muted)] border border-white/10"
                aria-label="Search satellite TLEs"
              />
              <button type="submit" className="btn-pill text-xs">
                Search
              </button>
            </form>
          </div>

          {loading && !catalog ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" aria-label="Loading satellite catalog">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-28 rounded-xl bg-white/[0.04] border border-white/[0.06] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(catalog?.satellites ?? []).map((sat) => (
                <div
                  key={`${sat.noradId}-${sat.name}`}
                  className="p-4 rounded-xl bg-[#05060A]/80 border border-white/[0.08] hover:border-white/20 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <svg width="24" height="24" viewBox="0 0 24 24" className="shrink-0 text-[#7DD3FC]" aria-hidden="true">
                        <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.35" />
                        <ellipse
                          cx="12"
                          cy="12"
                          rx="10"
                          ry="4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.2"
                          transform={`rotate(${Math.round(sat.inclinationDeg) - 90} 12 12)`}
                        />
                      </svg>
                      <h3 className="text-sm font-medium text-[#F1F2F4] truncate">{sat.name}</h3>
                    </div>
                    <span className="text-xs text-[#7DD3FC] tabular-nums shrink-0">NORAD {sat.noradId}</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="block text-[var(--color-muted)]">Inclination</span>
                      <span className="text-[#F1F2F4] tabular-nums">{sat.inclinationDeg}°</span>
                    </div>
                    <div>
                      <span className="block text-[var(--color-muted)]">Orbits/day</span>
                      <span className="text-[#F1F2F4] tabular-nums">{sat.meanMotionRevDay}</span>
                    </div>
                    <div>
                      <span className="block text-[var(--color-muted)]">Eccentricity</span>
                      <span className="text-[#F1F2F4] tabular-nums">{sat.eccentricity}</span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-[var(--color-muted)] truncate tabular-nums">
                    Epoch: {sat.epoch}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. Shuttles & Stations Tab */}
      {tab === 'shuttles' && (
        <div className="mt-6 space-y-5">
          {launches.length > 0 && (
            <div className="p-4 rounded-xl bg-[#0F172A]/85 border border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-medium text-[#7DD3FC]">Upcoming Launch Windows (Live T− Countdown)</h3>
                <span className="text-xs text-[var(--color-muted)]">Launch Library 2</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {launches.slice(0, 3).map((ln) => (
                  <div key={ln.id} className="p-3 rounded-lg bg-[#05060A]/90">
                    <p className="text-xs font-medium text-[#FFB347] tabular-nums">
                      {formatCountdown(ln.net, nowMs)}
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#F1F2F4] line-clamp-1">{ln.name}</p>
                    <p className="mt-0.5 text-xs text-[var(--color-muted)] line-clamp-1">
                      {ln.provider} · {ln.pad} · {ln.status}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(catalog?.spacecraft ?? []).map((sc) => (
              <div key={sc.id} className="p-4 rounded-xl bg-[#05060A]/80 border border-white/[0.08] hover:border-white/20 transition-colors">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#F1F2F4]">{sc.name}</h3>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#FFB347]/15 text-[#FFB347]">
                    {sc.kind} · {sc.inUse ? 'Active' : 'Historic'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#7DD3FC]">
                  {sc.agency} · {sc.status}
                </p>
                <p className="mt-2 text-sm text-[#F1F2F4]/80 leading-relaxed">{sc.summary}</p>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--color-muted)] tabular-nums">
                  <div className="flex flex-wrap gap-4">
                    <span>First flight: {sc.maidenFlight}</span>
                    {sc.crewCapacity > 0 && <span>Crew capacity: {sc.crewCapacity}</span>}
                    {sc.orbit && <span>Orbit: {sc.orbit}</span>}
                  </div>
                  {(sc.id === 'iss-station' || /iss/i.test(sc.name)) && (
                    <Link href="/explore?focus=iss" className="text-[#7DD3FC] underline underline-offset-4">
                      Track ISS in 3D →
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Meteors & Fireballs Tab */}
      {tab === 'meteors' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <h3 className="text-sm font-medium text-[#F1F2F4]">
              NASA JPL CNEOS Recent Atmospheric Fireballs (Bolides)
            </h3>
            <div className="space-y-2.5 max-h-[26rem] overflow-y-auto pr-1">
              {(catalog?.fireballs ?? []).map((fb, i) => (
                <div key={`${fb.date}-${i}`} className="p-3.5 rounded-xl bg-[#05060A]/80 border border-white/[0.08] hover:border-white/20 transition-colors flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#F1F2F4] tabular-nums">{fb.date} UTC</p>
                    <p className="text-xs text-[var(--color-muted)] tabular-nums">
                      {fb.lat !== null && fb.lon !== null
                        ? `${fb.lat.toFixed(1)}°, ${fb.lon.toFixed(1)}°`
                        : 'Global sensor'}
                      {fb.altitudeKm !== null ? ` · Alt ${fb.altitudeKm} km` : ''}
                      {fb.velocityKms !== null ? ` · ${fb.velocityKms} km/s` : ''}
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="block text-sm font-semibold text-[#F97316]">
                      {fb.impactEnergyKt} kt TNT
                    </span>
                    <span className="text-xs text-[var(--color-muted)]">{fb.energyKt} kt radiated</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-sm font-medium text-[#F1F2F4]">Major Annual Meteor Showers</h3>
            <div className="space-y-2.5">
              {(catalog?.showers ?? []).map((sh) => (
                <div key={sh.name} className="p-3.5 rounded-xl bg-[#05060A]/80 border border-white/[0.08] hover:border-white/20 transition-colors">
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="text-sm font-medium text-[#FFB347]">{sh.name}</span>
                    <span className="text-xs text-[#F1F2F4] tabular-nums">ZHR ~{sh.zhr}/hr</span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--color-muted)]">
                    Peak: {sh.peakWindow} · Radiant: {sh.radiant} · {sh.velocityKms} km/s
                  </p>
                  <p className="mt-0.5 text-xs text-[#F1F2F4]/75">Parent: {sh.parentBody}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. Asteroids & Sentry Risk Tab */}
      {tab === 'asteroids' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-2.5">
            <h3 className="text-sm font-medium text-[#F1F2F4]">
              JPL Sentry Earth Impact Monitoring Watchlist (Click to inspect orbit)
            </h3>
            <div className="space-y-2 max-h-[26rem] overflow-y-auto pr-1">
              {(catalog?.sentry ?? []).map((obj) => (
                <button
                  key={obj.des}
                  type="button"
                  onClick={() => {
                    setSbdbQuery(obj.des);
                    void lookupSbdb(obj.des);
                  }}
                  className="w-full text-left p-3.5 rounded-xl bg-[#05060A]/80 border border-white/[0.08] hover:border-white/20 hover:bg-white/[0.06] transition-all"
                >
                  <div className="flex flex-wrap justify-between items-baseline gap-2">
                    <span className="text-sm font-medium text-[#F1F2F4]">{obj.fullname}</span>
                    <span className="text-xs text-[#FFB347] tabular-nums">
                      Torino {obj.torinoMax} · Palermo {obj.palermoCum.toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--color-muted)] tabular-nums">
                    Window: {obj.windowRange} · Impacts modeled: {obj.impactsCount}
                    {obj.diameterKm ? ` · ~${(obj.diameterKm * 1000).toFixed(0)} m` : ''}
                    {obj.vInfKms ? ` · ${obj.vInfKms.toFixed(1)} km/s` : ''}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-sm font-medium text-[#F1F2F4]">
              NASA JPL Small-Body Database (SBDB) Lookup
            </h3>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void lookupSbdb(sbdbQuery);
              }}
            >
              <input
                type="search"
                value={sbdbQuery}
                onChange={(e) => setSbdbQuery(e.target.value)}
                placeholder="Bennu, Apophis, Ceres, Halley, 433"
                className="flex-1 px-3.5 py-2 rounded-full bg-[#05060A] text-sm text-[#F1F2F4] border border-white/10"
                aria-label="Small body designation lookup"
              />
              <button type="submit" className="btn-pill text-xs">
                Inspect
              </button>
            </form>

            {sbdbLoading ? (
              <div className="h-44 rounded-xl bg-white/[0.04] border border-white/[0.08] animate-pulse" aria-label="Querying JPL Small-Body Database" />
            ) : sbdbData ? (
              <div className="p-4 rounded-xl bg-[#05060A]/80 border border-white/[0.1] space-y-2.5 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold text-[#F1F2F4]">{sbdbData.fullname}</span>
                  <span className="text-xs text-[#7DD3FC]">{sbdbData.orbitClass}</span>
                </div>
                <div className="flex gap-2 text-xs">
                  {sbdbData.neo && <span className="px-2 py-0.5 rounded-full bg-white/10 text-[#F1F2F4]">NEO</span>}
                  {sbdbData.pha && (
                    <span className="px-2 py-0.5 rounded-full bg-[#F97316]/20 text-[#F97316]">
                      Potentially Hazardous
                    </span>
                  )}
                </div>
                <dl className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div>
                    <dt className="text-[var(--color-muted)]">Semi-major axis</dt>
                    <dd className="text-[#F1F2F4] tabular-nums">{sbdbData.semiMajorAxisAU ?? '—'} AU</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-muted)]">Eccentricity</dt>
                    <dd className="text-[#F1F2F4] tabular-nums">{sbdbData.eccentricity ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-muted)]">Perihelion</dt>
                    <dd className="text-[#F1F2F4] tabular-nums">{sbdbData.perihelionAU ?? '—'} AU</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-muted)]">Inclination</dt>
                    <dd className="text-[#F1F2F4] tabular-nums">{sbdbData.inclinationDeg ?? '—'}°</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-muted)]">Orbital period</dt>
                    <dd className="text-[#F1F2F4] tabular-nums">{sbdbData.orbitalPeriodYears ?? '—'} yr</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-muted)]">Diameter / H mag</dt>
                    <dd className="text-[#F1F2F4] tabular-nums">
                      {sbdbData.diameterKm ? `${sbdbData.diameterKm} km` : `H ${sbdbData.absoluteMagnitudeH ?? '—'}`}
                    </dd>
                  </div>
                </dl>
                {sbdbData.semiMajorAxisAU && (
                  <div className="pt-2">
                    <Link
                      href={`/explore?sstr=${encodeURIComponent(sbdbData.designation)}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F97316] text-[#05060A] text-xs font-semibold hover:bg-[#FB923C] transition-colors"
                    >
                      Plot Keplerian orbit in 3D →
                    </Link>
                  </div>
                )}
              </div>
            ) : null}

            {(catalog?.todayFlybys?.length ?? 0) > 0 && (
              <div className="pt-2 space-y-2">
                <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted)]">
                  Today&apos;s NASA NeoWs Flybys
                </h4>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {(catalog?.todayFlybys ?? []).slice(0, 6).map((neo) => (
                    <button
                      key={neo.id}
                      type="button"
                      onClick={() => {
                        setSbdbQuery(neo.name);
                        void lookupSbdb(neo.name);
                      }}
                      className="w-full text-left p-2.5 rounded-lg bg-[#05060A]/80 border border-white/[0.08] hover:border-white/20 hover:bg-white/[0.06] transition-all"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-[#F1F2F4] truncate">{neo.name}</span>
                        <span className={`text-xs tabular-nums ${neo.hazardous ? 'text-[#F97316]' : 'text-[#7DD3FC]'}`}>
                          {neo.missLunarDistances.toFixed(1)} LD
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[var(--color-muted)] tabular-nums">
                        {neo.diameterMinM}–{neo.diameterMaxM} m · {neo.velocityKms.toFixed(1)} km/s
                        {neo.hazardous ? ' · PHA' : ''}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Spaceflight News Tab */}
      {tab === 'news' && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {(catalog?.news ?? []).map((item) => (
            <a
              key={String(item.id)}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-4 rounded-xl bg-[#05060A] hover:bg-white/[0.06] transition-colors block"
            >
              <div className="flex justify-between items-baseline gap-2 text-xs text-[#FFB347]">
                <span>{item.newsSite}</span>
                <span className="tabular-nums">{item.publishedAt.slice(0, 10)}</span>
              </div>
              <h3 className="mt-1.5 text-sm font-medium text-[#F1F2F4] leading-snug">{item.title}</h3>
              {item.summary && (
                <p className="mt-1.5 text-xs text-[var(--color-muted)] line-clamp-2 leading-relaxed">
                  {item.summary}
                </p>
              )}
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
