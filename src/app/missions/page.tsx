'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { getMissions, formatTemperature } from '@/lib/data';
import { useStore } from '@/stores/useStore';
import { IconArrowLeft, IconArrowRight } from '@/components/ui/Icons';
import type { LiveSpaceSnapshot } from '@/app/api/space/route';
import LiveSpaceCatalogSection from '@/components/sections/LiveSpaceCatalogSection';

const EXPLORE_FOCUS_MAP: Record<string, string> = {
  'voyager-1': '/explore?focus=voyager1',
  'voyager-2': '/explore?focus=voyager2',
  'parker-solar-probe': '/explore?focus=parker',
  'james-webb': '/explore?focus=jwst',
  'juno': '/explore?focus=juno',
  'new-horizons': '/explore?focus=newhorizons',
};

const missions = getMissions();

export default function MissionsPage() {
  const trackRef = useRef<HTMLDivElement>(null);
  const unitSystem = useStore((s) => s.unitSystem);
  const [liveData, setLiveData] = useState<LiveSpaceSnapshot | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string>('voyager-1');

  const fetchSnapshot = useCallback(async () => {
    setSyncing(true);
    try {
      const r = await fetch('/api/space', { cache: 'no-store' });
      if (!r.ok) return;
      const json: LiveSpaceSnapshot = await r.json();
      setLiveData(json);
      setSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch {
      // Quietly retain previous telemetry snapshot
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/space')
      .then((r) => (r.ok ? r.json() : null))
      .then((json: LiveSpaceSnapshot | null) => {
        if (!active || !json) return;
        setLiveData(json);
        setSyncedAt(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const scrollTrack = (dir: -1 | 1) => {
    trackRef.current?.scrollBy({ left: dir * 360, behavior: 'smooth' });
  };

  // Missions with tracked AU coordinates for the outer map
  const plotted = missions.filter((m) => typeof m.distanceFromEarthAU === 'number');

  return (
    <div className="min-h-[100dvh] pt-28 pb-24 px-6 sm:px-12 max-w-6xl mx-auto">
      <header className="flex flex-wrap items-end justify-between gap-6 mb-12">
        <div>
          <h1
            className="font-[family-name:var(--font-display)] font-bold leading-[1.02] tracking-[-0.025em]"
            style={{ fontSize: 'var(--text-section)' }}
          >
            Robots in the void.
          </h1>
          <p className="mt-4 text-[var(--color-muted)] max-w-xl">
            From Parker grazing the solar corona to Voyager 1 drifting beyond 163 AU in interstellar space.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            className="glass w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10"
            aria-label="Scroll missions left"
          >
            <IconArrowLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => scrollTrack(1)}
            className="glass w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10"
            aria-label="Scroll missions right"
          >
            <IconArrowRight size={16} />
          </button>
        </div>
      </header>

      {/* Horizontal Scroll Timeline */}
      <section aria-label="Mission timeline" className="mb-16">
        <div
          ref={trackRef}
          className="flex gap-6 overflow-x-auto pb-6 snap-x snap-mandatory"
        >
          {missions.map((m) => {
            const active = selectedSlug === m.slug;
            return (
              <article
                id={m.slug}
                key={m.slug}
                onClick={() => setSelectedSlug(m.slug)}
                className={`snap-start shrink-0 w-[300px] sm:w-[340px] orbital-panel p-6 cursor-pointer transition-all duration-300 hover:-translate-y-1 ${
                  active ? 'border-[#FFB347]/50 shadow-[0_12px_36px_-12px_rgba(255,179,71,0.28)]' : ''
                }`}
              >
                <div className="flex items-center justify-between text-xs font-[family-name:var(--font-mono)]">
                  <span className="text-[#FFB347] tabular-nums">{m.launchYear}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 capitalize text-[var(--color-muted)]">{m.status}</span>
                </div>
                <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold">
                  {m.name}
                </h2>
                <p className="mt-1 text-sm text-[var(--color-muted)]">
                  {m.agency} · Target: {m.target}
                </p>
                <p className="mt-4 text-sm text-[#F1F2F4]/80 leading-relaxed">
                  {m.description}
                </p>
                {m.distanceFromEarthAU !== undefined && (
                  <p className="mt-4 text-sm text-[#F1F2F4] tabular-nums">
                    Approx. {m.distanceFromEarthAU} AU from Earth
                  </p>
                )}
                <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <Link
                    href={
                      EXPLORE_FOCUS_MAP[m.slug] ??
                      `/explore?focus=${encodeURIComponent(m.target.toLowerCase())}`
                    }
                    className="px-3 py-1 rounded-full bg-[#7DD3FC]/12 hover:bg-[#7DD3FC]/24 text-[#7DD3FC] border border-[#7DD3FC]/25 transition-colors font-medium"
                  >
                    Inspect in 3D →
                  </Link>
                  <span className="font-[family-name:var(--font-mono)] text-[var(--color-muted)]">{m.target}</span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Where each spacecraft is now (clean vertical logarithmic bars) */}
      <section className="orbital-panel p-6 sm:p-8 mb-16" aria-label="Current spacecraft distance map">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
              Where they are now
            </h2>
            <p className="text-sm text-[var(--color-muted)] mt-1">
              Logarithmic distance from the inner Solar System past Neptune (30 AU) and the Heliopause (121 AU).
            </p>
          </div>
          <span className="text-sm text-[var(--color-muted)] tabular-nums">
            1 AU = 149.6M km
          </span>
        </div>

        <div className="space-y-3">
          {[...plotted]
            .sort((a, b) => (b.distanceFromEarthAU ?? 0) - (a.distanceFromEarthAU ?? 0))
            .map((m) => {
              const au = Math.max(0.01, m.distanceFromEarthAU ?? 0.01);
              const pct = Math.max(3, Math.min(100, (Math.log10(au + 1) / Math.log10(180)) * 100));
              const active = selectedSlug === m.slug;
              const lightHours = (au * 499) / 3600;
              const lightLabel =
                lightHours >= 1
                  ? `${lightHours.toFixed(1)}h light`
                  : `${((au * 499) / 60).toFixed(1)}m light`;
              return (
                <button
                  key={m.slug}
                  type="button"
                  onClick={() => setSelectedSlug(m.slug)}
                  className="w-full text-left grid grid-cols-12 items-center gap-3 py-2 px-3 rounded-xl transition-colors hover:bg-white/[0.04]"
                  style={{
                    background: active ? 'rgba(255, 179, 71, 0.08)' : undefined,
                  }}
                >
                  <span className="col-span-5 sm:col-span-4 flex items-center gap-2 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ background: active ? '#FFB347' : '#8A8F98' }}
                    />
                    <span className={`text-sm font-medium truncate ${active ? 'text-[#FFB347]' : 'text-[#F1F2F4]'}`}>
                      {m.name}
                    </span>
                  </span>
                  <span className="col-span-4 sm:col-span-5 h-2 rounded-full bg-white/[0.07] overflow-hidden relative">
                    <span
                      className="block h-full rounded-full transition-[width,background-color] duration-500"
                      style={{
                        width: `${pct.toFixed(2)}%`,
                        background: active ? '#FFB347' : 'rgba(242, 242, 238, 0.55)',
                      }}
                    />
                  </span>
                  <span className="col-span-3 text-right text-xs tabular-nums text-[var(--color-muted)]">
                    <span className="text-[#F1F2F4] font-medium">{au} AU</span>{' '}
                    <span className="hidden sm:inline">· {lightLabel}</span>
                  </span>
                </button>
              );
            })}
        </div>
      </section>

      {/* Live Telemetry Strip (never blocks page, quiet offline snapshot fallback) */}
      <section className="orbital-panel p-6 sm:p-8 scroll-mt-24" aria-label="Live space telemetry">
        <div className="mb-6">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
            Live sky, weather &amp; deep space telemetry
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p className="text-sm text-[var(--color-muted)]">
              {liveData?.isOfflineSnapshot
                ? 'Offline snapshot fallback'
                : liveData
                  ? `Live NASA / NOAA / JPL feeds${syncedAt ? ` · Synced ${syncedAt}` : ''}`
                  : 'Syncing feeds…'}
            </p>
            <button
              type="button"
              onClick={() => void fetchSnapshot()}
              disabled={syncing}
              className="btn-pill text-sm"
            >
              {syncing ? 'Syncing…' : 'Sync live feeds'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-sm">
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:border-white/20 transition-colors">
            <h3 className="text-xs font-[family-name:var(--font-mono)] text-[var(--color-muted)] flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${liveData?.iss.live ? 'bg-[#4ADE80]' : 'bg-[#FFB347]'}`} aria-hidden="true" />
              ISS Orbit &amp; TLE {!liveData?.iss.live && '· offline snapshot'}
            </h3>
            <p className="mt-2 text-base font-medium tabular-nums">
              {liveData ? `${liveData.iss.latitude.toFixed(2)}°, ${liveData.iss.longitude.toFixed(2)}°` : '—'}
            </p>
            <p className="mt-1 text-sm text-[var(--color-muted)] tabular-nums">
              {liveData
                ? unitSystem === 'imperial'
                  ? `${Math.round(liveData.iss.altitudeKm * 0.621371)} mi alt · ${Math.round(liveData.iss.velocityKmh * 0.621371).toLocaleString()} mph`
                  : `${Math.round(liveData.iss.altitudeKm)} km alt · ${Math.round(liveData.iss.velocityKmh).toLocaleString()} km/h`
                : 'Loading telemetry'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:border-white/20 transition-colors">
            <h3 className="text-xs font-[family-name:var(--font-mono)] text-[var(--color-muted)] flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${liveData?.spaceWeather.live ? 'bg-[#4ADE80]' : 'bg-[#FFB347]'}`} aria-hidden="true" />
              NOAA Space Weather {!liveData?.spaceWeather.live && '· snapshot'}
            </h3>
            <p className="mt-2 text-base font-medium tabular-nums">
              {liveData
                ? unitSystem === 'imperial'
                  ? `Kp ${liveData.spaceWeather.kpIndex.toFixed(1)} · ${Math.round(liveData.spaceWeather.solarWindKms * 0.621371)} mi/s`
                  : `Kp ${liveData.spaceWeather.kpIndex.toFixed(1)} · ${liveData.spaceWeather.solarWindKms} km/s`
                : '—'}
            </p>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              {liveData
                ? liveData.spaceWeather.kpIndex >= 5
                  ? 'Geomagnetic storm (expanded polar aurora)'
                  : 'Quiet solar wind modulating Earth’s polar ovals'
                : 'Loading SWPC solar wind'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:border-white/20 transition-colors">
            <h3 className="text-xs font-[family-name:var(--font-mono)] text-[var(--color-muted)] flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${liveData?.dsnLive ? 'bg-[#4ADE80]' : 'bg-[#FFB347]'}`} aria-hidden="true" />
              NASA Deep Space Network {!liveData?.dsnLive && '· snapshot'}
            </h3>
            <p className="mt-2 text-base font-medium truncate">
              {liveData?.dsnLinks[0] ? `${liveData.dsnLinks[0].spacecraft} ↔ ${liveData.dsnLinks[0].dish}` : '—'}
            </p>
            <p className="mt-1 text-sm text-[var(--color-muted)] truncate">
              {liveData?.dsnLinks.length
                ? liveData.dsnLinks.slice(1, 3).map((d) => `${d.spacecraft} (${d.dish})`).join(' · ') || 'Active antenna lock'
                : 'Querying Goldstone, Madrid & Canberra'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:border-white/20 transition-colors">
            <h3 className="text-xs font-[family-name:var(--font-mono)] text-[var(--color-muted)] flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${liveData?.nearEarthLive ? 'bg-[#4ADE80]' : 'bg-[#FFB347]'}`} aria-hidden="true" />
              JPL Close-Approach NEO {!liveData?.nearEarthLive && '· snapshot'}
            </h3>
            <p className="mt-2 text-base font-medium tabular-nums truncate">
              {liveData?.nearEarthAsteroids[0]
                ? `${liveData.nearEarthAsteroids[0].designation} · ${liveData.nearEarthAsteroids[0].missDistanceAU.toFixed(4)} AU`
                : '—'}
            </p>
            <p className="mt-1 text-sm text-[var(--color-muted)] tabular-nums">
              {liveData?.nearEarthAsteroids[0]
                ? `${liveData.nearEarthAsteroids[0].closeApproachDate} · ${(
                    liveData.nearEarthAsteroids[0].velocityKms * (unitSystem === 'imperial' ? 0.621371 : 1)
                  ).toFixed(1)} ${unitSystem === 'imperial' ? 'mi/s' : 'km/s'}`
                : 'Loading JPL CAD ephemeris'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:border-white/20 transition-colors">
            <h3 className="text-xs font-[family-name:var(--font-mono)] text-[var(--color-muted)] flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${liveData?.marsWeather.live ? 'bg-[#4ADE80]' : 'bg-[#FFB347]'}`} aria-hidden="true" />
              Mars Weather (Curiosity) {!liveData?.marsWeather.live && '· snapshot'}
            </h3>
            <p className="mt-2 text-base font-medium tabular-nums">
              {liveData
                ? `${formatTemperature(liveData.marsWeather.minTempC, unitSystem)} to ${formatTemperature(liveData.marsWeather.maxTempC, unitSystem)}`
                : '—'}
            </p>
            <p className="mt-1 text-sm text-[var(--color-muted)] tabular-nums">
              {liveData ? `Sol ${liveData.marsWeather.sol} · ${liveData.marsWeather.pressurePa} Pa` : 'Loading rover feed'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:border-white/20 transition-colors">
            <h3 className="text-xs font-[family-name:var(--font-mono)] text-[var(--color-muted)] flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${liveData?.launchesLive ? 'bg-[#4ADE80]' : 'bg-[#FFB347]'}`} aria-hidden="true" />
              Launch &amp; Crew {!liveData?.launchesLive && '· snapshot'}
            </h3>
            <p className="mt-2 font-medium text-[#F1F2F4] line-clamp-1">
              {liveData?.launches[0]?.name ?? '—'}
            </p>
            <p className="mt-1 text-sm text-[var(--color-muted)] tabular-nums truncate">
              {liveData
                ? `${liveData.astronauts.count} in orbit · ${liveData.isroSpacecraftCount} ISRO craft · ${liveData.satellites.length} TLE${liveData.satellites.length === 1 ? '' : 's'}`
                : 'Loading crew & launch window'}
            </p>
          </div>
        </div>

        {liveData && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
            <div className="rounded-xl overflow-hidden bg-[#05060A]/80 border border-white/[0.08] flex flex-col">
              {liveData.epicEarth.imageUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={liveData.epicEarth.imageUrl}
                  alt="Full-disk Earth photographed by DSCOVR EPIC at L1"
                  className="w-full h-52 object-contain bg-[#05060A] p-2"
                  loading="lazy"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              )}
              <div className="p-4">
                <p className="text-sm text-[#FFB347] tabular-nums">
                  DSCOVR EPIC · Sun–Earth L1 · {liveData.epicEarth.date}
                </p>
                <p className="mt-1 text-sm text-[var(--color-muted)] leading-relaxed">
                  {liveData.epicEarth.caption}
                </p>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden bg-[#05060A]/80 border border-white/[0.08] flex flex-col justify-between">
              {liveData.apod.url && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={liveData.apod.url}
                  alt={liveData.apod.title}
                  className="w-full h-52 object-cover"
                  loading="lazy"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              )}
              <div className="p-4">
                <p className="text-sm text-[#FFB347] tabular-nums">
                  NASA Astronomy Picture of the Day · {liveData.apod.date}
                </p>
                <p className="mt-1 text-sm font-medium text-[#F1F2F4]">{liveData.apod.title}</p>
                <p className="mt-1 text-sm text-[var(--color-muted)] leading-relaxed line-clamp-2">
                  {liveData.apod.explanation}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      <LiveSpaceCatalogSection launches={liveData?.launches ?? []} />
    </div>
  );
}
