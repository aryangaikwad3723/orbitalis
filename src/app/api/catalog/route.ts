import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export type SatelliteGroup = 'stations' | 'science' | 'visual' | 'weather' | 'gnss';

export interface CatalogSatellite {
  noradId: number;
  name: string;
  inclinationDeg: number;
  eccentricity: number;
  meanMotionRevDay: number;
  epoch: string;
  line1?: string;
  line2?: string;
}

export interface CatalogSpacecraft {
  id: string;
  name: string;
  agency: string;
  kind: 'Shuttle' | 'Capsule' | 'Station' | 'Crew Vehicle';
  status: string;
  crewCapacity: number;
  maidenFlight: string;
  inUse: boolean;
  summary: string;
  orbit?: string;
}

export interface CatalogFireball {
  date: string;
  energyKt: number;
  impactEnergyKt: number;
  lat: number | null;
  lon: number | null;
  altitudeKm: number | null;
  velocityKms: number | null;
}

export interface CatalogMeteorShower {
  name: string;
  peakWindow: string;
  zhr: number;
  velocityKms: number;
  parentBody: string;
  radiant: string;
}

export interface CatalogSentryObject {
  des: string;
  fullname: string;
  impactProb: string;
  palermoCum: number;
  torinoMax: number;
  diameterKm: number | null;
  vInfKms: number | null;
  impactsCount: number;
  windowRange: string;
}

export interface CatalogNewsItem {
  id: number | string;
  title: string;
  newsSite: string;
  url: string;
  publishedAt: string;
  summary: string;
}

export interface CatalogNeoFlyby {
  id: string;
  name: string;
  closeApproachTime: string;
  missLunarDistances: number;
  missKm: number;
  velocityKms: number;
  diameterMinM: number;
  diameterMaxM: number;
  hazardous: boolean;
}

export interface SpaceCatalogPayload {
  group: SatelliteGroup;
  query: string;
  satellites: CatalogSatellite[];
  spacecraft: CatalogSpacecraft[];
  fireballs: CatalogFireball[];
  showers: CatalogMeteorShower[];
  sentry: CatalogSentryObject[];
  todayFlybys: CatalogNeoFlyby[];
  news: CatalogNewsItem[];
  sourceMode: 'live' | 'hybrid' | 'offline';
  fetchedAt: string;
}

const VALID_GROUPS: SatelliteGroup[] = ['stations', 'science', 'visual', 'weather', 'gnss'];
const CACHE_TTL_MS = 30 * 60 * 1000;
const CACHE_VERSION = 'v2';
const FETCH_HEADERS = { 'User-Agent': 'Orbitalis-SolarSystem/1.0' };

const CURATED_SHOWERS: CatalogMeteorShower[] = [
  { name: 'Quadrantids', peakWindow: 'Jan 3–4', zhr: 110, velocityKms: 41, parentBody: '2003 EH1 (extinct comet)', radiant: 'Boötes' },
  { name: 'Lyrids', peakWindow: 'Apr 21–22', zhr: 18, velocityKms: 49, parentBody: 'C/1861 G1 Thatcher', radiant: 'Lyra' },
  { name: 'Eta Aquariids', peakWindow: 'May 5–6', zhr: 50, velocityKms: 66, parentBody: '1P/Halley', radiant: 'Aquarius' },
  { name: 'Perseids', peakWindow: 'Aug 12–13', zhr: 100, velocityKms: 59, parentBody: '109P/Swift-Tuttle', radiant: 'Perseus' },
  { name: 'Orionids', peakWindow: 'Oct 21–22', zhr: 20, velocityKms: 66, parentBody: '1P/Halley', radiant: 'Orion' },
  { name: 'Leonids', peakWindow: 'Nov 17–18', zhr: 15, velocityKms: 71, parentBody: '55P/Tempel-Tuttle', radiant: 'Leo' },
  { name: 'Geminids', peakWindow: 'Dec 13–14', zhr: 150, velocityKms: 35, parentBody: '3200 Phaethon (rocky asteroid)', radiant: 'Gemini' },
];

const CURATED_SHUTTLES: CatalogSpacecraft[] = [
  {
    id: 'shuttle-fleet',
    name: 'Space Shuttle Orbiters (Columbia · Challenger · Discovery · Atlantis · Endeavour)',
    agency: 'NASA',
    kind: 'Shuttle',
    status: 'Retired (1981–2011 · 135 flights)',
    crewCapacity: 8,
    maidenFlight: '1981-04-12',
    inUse: false,
    summary: 'Reusable winged orbiter fleet that deployed Hubble, Chandra, Galileo, and assembled the International Space Station.',
  },
  {
    id: 'iss-station',
    name: 'International Space Station (ISS)',
    agency: 'NASA / Roscosmos / ESA / JAXA / CSA',
    kind: 'Station',
    status: 'Operational (~408 km LEO)',
    crewCapacity: 7,
    maidenFlight: '1998-11-20',
    inUse: true,
    orbit: '51.6° · ~92.9 min',
    summary: 'Modular orbital research laboratory continuously inhabited since November 2000.',
  },
  {
    id: 'tiangong-station',
    name: 'Tiangong Space Station (CSS)',
    agency: 'CMSA',
    kind: 'Station',
    status: 'Operational (~390 km LEO)',
    crewCapacity: 3,
    maidenFlight: '2021-04-29',
    inUse: true,
    orbit: '41.5° · ~92.3 min',
    summary: 'Three-module Chinese low-Earth-orbit station conducting microgravity, Earth observation, and crewed operations.',
  },
  {
    id: 'orion-mpcv',
    name: 'Orion MPCV (Artemis)',
    agency: 'NASA / ESA',
    kind: 'Capsule',
    status: 'Operational (Lunar / Deep Space)',
    crewCapacity: 4,
    maidenFlight: '2022-11-16',
    inUse: true,
    orbit: 'Lunar DRO / Cis-lunar',
    summary: 'Deep-space crew capsule built for lunar flybys, Gateway rendezvous, and high-speed atmospheric reentry.',
  },
  {
    id: 'crew-dragon',
    name: 'Crew Dragon (C2)',
    agency: 'SpaceX',
    kind: 'Capsule',
    status: 'Operational (Commercial Crew)',
    crewCapacity: 4,
    maidenFlight: '2020-05-30',
    inUse: true,
    orbit: 'LEO / ISS',
    summary: 'Reusable commercial crew spacecraft servicing ISS rotations and private orbital flights.',
  },
  {
    id: 'soyuz-ms',
    name: 'Soyuz MS',
    agency: 'Roscosmos',
    kind: 'Crew Vehicle',
    status: 'Operational',
    crewCapacity: 3,
    maidenFlight: '2016-07-07',
    inUse: true,
    orbit: 'LEO / ISS',
    summary: 'Three-module crew transport capsule and emergency lifeboat for the International Space Station.',
  },
  {
    id: 'starship-hls',
    name: 'Starship / HLS',
    agency: 'SpaceX',
    kind: 'Shuttle',
    status: 'Orbital Flight Testing',
    crewCapacity: 100,
    maidenFlight: '2023-04-20',
    inUse: true,
    orbit: 'Super-Heavy Reusable',
    summary: 'Two-stage fully reusable stainless-steel orbital launch vehicle and Artemis lunar lander.',
  },
];

const OFFLINE_CATALOG: Omit<SpaceCatalogPayload, 'group' | 'query' | 'fetchedAt'> = {
  satellites: [
    { noradId: 25544, name: 'ISS (ZARYA)', inclinationDeg: 51.64, eccentricity: 0.0006, meanMotionRevDay: 15.5, epoch: '2026-01-01T00:00:00Z' },
    { noradId: 48274, name: 'CSS (TIANHE)', inclinationDeg: 41.47, eccentricity: 0.0004, meanMotionRevDay: 15.61, epoch: '2026-01-01T00:00:00Z' },
    { noradId: 20580, name: 'HST (HUBBLE)', inclinationDeg: 28.47, eccentricity: 0.0003, meanMotionRevDay: 15.19, epoch: '2026-01-01T00:00:00Z' },
    { noradId: 43013, name: 'NOAA-20 (JPSS-1)', inclinationDeg: 98.74, eccentricity: 0.0001, meanMotionRevDay: 14.19, epoch: '2026-01-01T00:00:00Z' },
    { noradId: 25994, name: 'TERRA (EOS AM-1)', inclinationDeg: 98.18, eccentricity: 0.0001, meanMotionRevDay: 14.61, epoch: '2026-01-01T00:00:00Z' },
  ],
  spacecraft: [
    ...CURATED_SHUTTLES,
    {
      id: 'crew-dragon',
      name: 'Crew Dragon (C2)',
      agency: 'SpaceX',
      kind: 'Capsule',
      status: 'Operational',
      crewCapacity: 4,
      maidenFlight: '2020-05-30',
      inUse: true,
      summary: 'Reusable commercial crew spacecraft servicing ISS rotations and private orbital flights.',
    },
    {
      id: 'soyuz-ms',
      name: 'Soyuz MS',
      agency: 'Roscosmos',
      kind: 'Crew Vehicle',
      status: 'Operational',
      crewCapacity: 3,
      maidenFlight: '2016-07-07',
      inUse: true,
      summary: 'Three-module crew transport capsule and emergency lifeboat for the International Space Station.',
    },
    {
      id: 'orion-mpc',
      name: 'Orion MPCV',
      agency: 'NASA / ESA',
      kind: 'Capsule',
      status: 'Active (Artemis)',
      crewCapacity: 4,
      maidenFlight: '2022-11-16',
      inUse: true,
      summary: 'Deep-space crew capsule built for lunar flybys, Gateway rendezvous, and high-speed atmospheric reentry.',
    },
  ],
  fireballs: [
    { date: '2024-05-18 22:46:50', energyKt: 0.14, impactEnergyKt: 0.36, lat: 40.3, lon: -6.9, altitudeKm: 55.0, velocityKms: 41.0 },
    { date: '2023-02-13 02:59:21', energyKt: 0.08, impactEnergyKt: 0.19, lat: 49.7, lon: 0.5, altitudeKm: 32.4, velocityKms: 14.1 },
    { date: '2018-12-18 23:48:20', energyKt: 49.0, impactEnergyKt: 173.0, lat: 56.9, lon: 172.4, altitudeKm: 25.6, velocityKms: 32.0 },
    { date: '2013-02-15 03:20:33', energyKt: 375.0, impactEnergyKt: 440.0, lat: 54.8, lon: 61.1, altitudeKm: 23.3, velocityKms: 18.6 },
  ],
  showers: CURATED_SHOWERS,
  sentry: [
    { des: '101955', fullname: '101955 Bennu (1999 RQ36)', impactProb: '0.00057', palermoCum: -1.59, torinoMax: 0, diameterKm: 0.49, vInfKms: 5.99, impactsCount: 157, windowRange: '2178-2290' },
    { des: '29075', fullname: '29075 (1950 DA)', impactProb: '0.00038', palermoCum: -0.93, torinoMax: 0, diameterKm: 1.3, vInfKms: 14.1, impactsCount: 1, windowRange: '2880-2880' },
    { des: '2023 DW', fullname: '(2023 DW)', impactProb: '0.000018', palermoCum: -3.1, torinoMax: 0, diameterKm: 0.049, vInfKms: 13.7, impactsCount: 2, windowRange: '2046-2054' },
    { des: '2000 SG344', fullname: '(2000 SG344)', impactProb: '0.0027', palermoCum: -2.79, torinoMax: 0, diameterKm: 0.037, vInfKms: 1.36, impactsCount: 193, windowRange: '2069-2122' },
  ],
  news: [
    {
      id: 'offline-1',
      title: 'Live Spaceflight News feed cached offline until external connectivity responds',
      newsSite: 'Orbitalis Telemetry Cache',
      url: 'https://www.nasa.gov/missions/',
      publishedAt: '2026-01-01T00:00:00Z',
      summary: 'Curated NASA/ESA/JPL mission telemetry remains available when Spaceflight News API is unreachable.',
    },
  ],
  todayFlybys: [
    {
      id: '2099942',
      name: '99942 Apophis (Reference)',
      closeApproachTime: '2029-04-13 21:46',
      missLunarDistances: 0.1,
      missKm: 38012,
      velocityKms: 7.42,
      diameterMinM: 310,
      diameterMaxM: 370,
      hazardous: true,
    },
  ],
  sourceMode: 'offline',
};

let coreCache: { version: string; data: Omit<SpaceCatalogPayload, 'group' | 'query' | 'satellites'>; timestamp: number } | null = null;
const satCache = new Map<string, { data: CatalogSatellite[]; timestamp: number }>();

async function fetchJson<T>(url: string, timeoutMs = 4500): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: FETCH_HEADERS,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function parseSignedCoord(raw: string | null, dir: string | null): number | null {
  if (!raw) return null;
  const val = Number.parseFloat(raw);
  if (!Number.isFinite(val)) return null;
  return dir === 'S' || dir === 'W' ? -val : val;
}

async function getSatellites(group: SatelliteGroup, query: string, refresh = false): Promise<{ list: CatalogSatellite[]; live: boolean }> {
  const key = `${group}:${query.toLowerCase()}`;
  const cached = satCache.get(key);
  if (!refresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return { list: cached.data, live: true };
  }

  if (query.trim()) {
    const tleRes = await fetchJson<{
      member?: Array<{ satelliteId?: number; name?: string; line1?: string; line2?: string; date?: string }>;
    }>(`https://tle.ivanstanojevic.me/api/tle/?search=${encodeURIComponent(query.trim())}`);
    const list: CatalogSatellite[] = (tleRes?.member ?? []).slice(0, 24).map((m) => {
      const line2 = m.line2 ?? '';
      const inc = Number.parseFloat(line2.slice(8, 16)) || 0;
      const eccRaw = line2.slice(26, 33).trim();
      const ecc = eccRaw ? Number.parseFloat(`0.${eccRaw}`) : 0;
      const mm = Number.parseFloat(line2.slice(52, 63)) || 0;
      return {
        noradId: m.satelliteId ?? 0,
        name: m.name ?? 'Unknown',
        inclinationDeg: Number(inc.toFixed(2)),
        eccentricity: Number(ecc.toFixed(6)),
        meanMotionRevDay: Number(mm.toFixed(2)),
        epoch: m.date ?? 'Live TLE',
        line1: m.line1,
        line2: m.line2,
      };
    });
    if (list.length > 0) {
      satCache.set(key, { data: list, timestamp: Date.now() });
      return { list, live: true };
    }
  }

  const gp = await fetchJson<
    Array<{
      NORAD_CAT_ID?: number;
      OBJECT_NAME?: string;
      INCLINATION?: number;
      ECCENTRICITY?: number;
      MEAN_MOTION?: number;
      EPOCH?: string;
      TLE_LINE1?: string;
      TLE_LINE2?: string;
    }>
  >(`https://celestrak.org/NORAD/elements/gp.php?GROUP=${group}&FORMAT=JSON`);

  if (Array.isArray(gp) && gp.length > 0) {
    const list: CatalogSatellite[] = gp.slice(0, 24).map((g) => ({
      noradId: Number(g.NORAD_CAT_ID ?? 0),
      name: String(g.OBJECT_NAME ?? 'Satellite'),
      inclinationDeg: Number((g.INCLINATION ?? 0).toFixed(2)),
      eccentricity: Number((g.ECCENTRICITY ?? 0).toFixed(6)),
      meanMotionRevDay: Number((g.MEAN_MOTION ?? 0).toFixed(2)),
      epoch: String(g.EPOCH ?? '').slice(0, 19),
      line1: g.TLE_LINE1,
      line2: g.TLE_LINE2,
    }));
    satCache.set(key, { data: list, timestamp: Date.now() });
    return { list, live: true };
  }

  const fallback = query.trim()
    ? OFFLINE_CATALOG.satellites.filter((s) =>
        s.name.toLowerCase().includes(query.toLowerCase()) || String(s.noradId).includes(query),
      )
    : OFFLINE_CATALOG.satellites;

  return { list: fallback, live: false };
}

async function getCoreCatalog(refresh = false): Promise<Omit<SpaceCatalogPayload, 'group' | 'query' | 'satellites'>> {
  if (!refresh && coreCache && coreCache.version === CACHE_VERSION && Date.now() - coreCache.timestamp < CACHE_TTL_MS) {
    return coreCache.data;
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const nasaKey = process.env.NASA_API_KEY || 'DEMO_KEY';

  const [fireballRes, sentryRes, craftRes, stationRes, newsRes, neowsRes] = await Promise.all([
    fetchJson<{ fields?: string[]; data?: Array<Array<string | null>> }>(
      'https://ssd-api.jpl.nasa.gov/fireball.api?limit=20',
    ),
    fetchJson<{
      data?: Array<{
        des?: string;
        fullname?: string;
        ip?: string;
        ps_cum?: string;
        ts_max?: string;
        diameter?: string;
        v_inf?: string;
        n_imp?: number;
        range?: string;
      }>;
    }>('https://ssd-api.jpl.nasa.gov/sentry.api'),
    fetchJson<{
      results?: Array<{
        id?: number;
        name?: string;
        agency?: { name?: string };
        human_rated?: boolean;
        capability?: string;
        maiden_flight?: string;
        in_use?: boolean;
      }>;
    }>('https://ll.thespacedevs.com/2.2.0/config/spacecraft/?limit=15&mode=list'),
    fetchJson<{
      results?: Array<{
        id?: number;
        name?: string;
        status?: { name?: string };
        orbit?: string;
        founded?: string;
        owners?: Array<{ abbrev?: string; name?: string }>;
        description?: string;
      }>;
    }>('https://ll.thespacedevs.com/2.2.0/spacestation/?status=1&limit=8'),
    fetchJson<{
      results?: Array<{
        id?: number;
        title?: string;
        news_site?: string;
        url?: string;
        published_at?: string;
        summary?: string;
      }>;
    }>('https://api.spaceflightnewsapi.net/v4/articles/?limit=8'),
    fetchJson<{
      near_earth_objects?: Record<
        string,
        Array<{
          id?: string;
          name?: string;
          is_potentially_hazardous_asteroid?: boolean;
          estimated_diameter?: { meters?: { estimated_diameter_min?: number; estimated_diameter_max?: number } };
          close_approach_data?: Array<{
            close_approach_date_full?: string;
            close_approach_date?: string;
            relative_velocity?: { kilometers_per_second?: string };
            miss_distance?: { lunar?: string; kilometers?: string };
          }>;
        }>
      >;
    }>(
      `https://api.nasa.gov/neo/rest/v1/feed?start_date=${todayIso}&end_date=${todayIso}&api_key=${encodeURIComponent(nasaKey)}`,
    ),
  ]);

  let liveCount = 0;

  let fireballs = OFFLINE_CATALOG.fireballs;
  if (fireballRes?.fields && Array.isArray(fireballRes.data) && fireballRes.data.length > 0) {
    liveCount++;
    const idx = (name: string) => fireballRes.fields!.indexOf(name);
    fireballs = fireballRes.data
      .map((row) => ({
        date: row[idx('date')] ?? 'Unknown',
        energyKt: Number.parseFloat(row[idx('energy')] ?? '0') || 0,
        impactEnergyKt: Number.parseFloat(row[idx('impact-e')] ?? '0') || 0,
        lat: parseSignedCoord(row[idx('lat')], row[idx('lat-dir')]),
        lon: parseSignedCoord(row[idx('lon')], row[idx('lon-dir')]),
        altitudeKm: row[idx('alt')] ? Number.parseFloat(row[idx('alt')]!) : null,
        velocityKms: row[idx('vel')] ? Number.parseFloat(row[idx('vel')]!) : null,
      }))
      .slice(0, 20);
  }

  let sentry = OFFLINE_CATALOG.sentry;
  if (Array.isArray(sentryRes?.data) && sentryRes.data.length > 0) {
    liveCount++;
    sentry = [...sentryRes.data]
      .sort((a, b) => Number.parseFloat(b.ps_cum ?? '-99') - Number.parseFloat(a.ps_cum ?? '-99'))
      .slice(0, 20)
      .map((s) => ({
        des: s.des ?? '',
        fullname: s.fullname ?? s.des ?? 'NEO',
        impactProb: s.ip ?? '0',
        palermoCum: Number.parseFloat(s.ps_cum ?? '0') || 0,
        torinoMax: Number.parseInt(s.ts_max ?? '0', 10) || 0,
        diameterKm: s.diameter ? Number.parseFloat(s.diameter) : null,
        vInfKms: s.v_inf ? Number.parseFloat(s.v_inf) : null,
        impactsCount: Number(s.n_imp ?? 0),
        windowRange: s.range ?? '',
      }));
  }

  let spacecraft = OFFLINE_CATALOG.spacecraft;
  const liveCrafts: CatalogSpacecraft[] = [...CURATED_SHUTTLES];
  if (Array.isArray(stationRes?.results) && stationRes.results.length > 0) {
    liveCount++;
    for (const st of stationRes.results) {
      if (!st.name || /international space station|tiangong/i.test(st.name)) continue;
      liveCrafts.push({
        id: `st-${st.id ?? st.name}`,
        name: st.name,
        agency: st.owners?.map((o) => o.abbrev || o.name).filter(Boolean).join(' / ') || 'Multinational',
        kind: 'Station',
        status: st.status?.name ?? 'Active',
        crewCapacity: 4,
        maidenFlight: st.founded ?? 'Unknown',
        inUse: true,
        orbit: st.orbit ?? 'LEO',
        summary: st.description?.slice(0, 180) ?? 'Active orbital station.',
      });
    }
  }
  if (Array.isArray(craftRes?.results) && craftRes.results.length > 0) {
    liveCount++;
    for (const sc of craftRes.results) {
      if (!sc.name) continue;
      if (/crew dragon|soyuz ms|orion|starship/i.test(sc.name)) continue;
      liveCrafts.push({
        id: `sc-${sc.id ?? sc.name}`,
        name: sc.name,
        agency: sc.agency?.name ?? 'Launch Provider',
        kind: sc.human_rated ? 'Capsule' : 'Crew Vehicle',
        status: sc.in_use ? 'Operational' : 'Retired / Development',
        crewCapacity: sc.human_rated ? 4 : 0,
        maidenFlight: sc.maiden_flight ?? 'TBD',
        inUse: Boolean(sc.in_use),
        summary: sc.capability ?? 'Orbital spacecraft configuration tracked via Launch Library 2.',
      });
    }
  }
  if (liveCrafts.length > CURATED_SHUTTLES.length) {
    spacecraft = liveCrafts;
  }

  let news = OFFLINE_CATALOG.news;
  if (Array.isArray(newsRes?.results) && newsRes.results.length > 0) {
    liveCount++;
    news = newsRes.results.map((a) => ({
      id: a.id ?? a.title ?? 'news',
      title: a.title ?? 'Spaceflight Update',
      newsSite: a.news_site ?? 'SNAPI',
      url: a.url ?? 'https://spaceflightnewsapi.net',
      publishedAt: a.published_at ?? '',
      summary: (a.summary ?? '').slice(0, 220),
    }));
  }

  let todayFlybys = OFFLINE_CATALOG.todayFlybys;
  const rawDayList = neowsRes?.near_earth_objects ? Object.values(neowsRes.near_earth_objects).flat() : [];
  if (rawDayList.length > 0) {
    liveCount++;
    todayFlybys = rawDayList
      .map((neo) => {
        const ca = neo.close_approach_data?.[0];
        return {
          id: neo.id ?? neo.name ?? 'neo',
          name: (neo.name ?? 'NEO').replace(/[()]/g, '').trim(),
          closeApproachTime: ca?.close_approach_date_full ?? ca?.close_approach_date ?? todayIso,
          missLunarDistances: Number.parseFloat(ca?.miss_distance?.lunar ?? '0') || 0,
          missKm: Math.round(Number.parseFloat(ca?.miss_distance?.kilometers ?? '0') || 0),
          velocityKms: Number.parseFloat(ca?.relative_velocity?.kilometers_per_second ?? '0') || 0,
          diameterMinM: Math.round(neo.estimated_diameter?.meters?.estimated_diameter_min ?? 0),
          diameterMaxM: Math.round(neo.estimated_diameter?.meters?.estimated_diameter_max ?? 0),
          hazardous: Boolean(neo.is_potentially_hazardous_asteroid),
        };
      })
      .sort((a, b) => a.missLunarDistances - b.missLunarDistances)
      .slice(0, 10);
  }

  const data: Omit<SpaceCatalogPayload, 'group' | 'query' | 'satellites'> = {
    spacecraft,
    fireballs,
    showers: CURATED_SHOWERS,
    sentry,
    todayFlybys,
    news,
    sourceMode: liveCount >= 3 ? 'live' : liveCount > 0 ? 'hybrid' : 'offline',
    fetchedAt: new Date().toISOString(),
  };

  coreCache = { version: CACHE_VERSION, data, timestamp: Date.now() };
  return data;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawGroup = (searchParams.get('group') ?? 'stations').toLowerCase() as SatelliteGroup;
  const group: SatelliteGroup = VALID_GROUPS.includes(rawGroup) ? rawGroup : 'stations';
  const query = (searchParams.get('q') ?? '').slice(0, 48);
  const refresh = searchParams.get('refresh') === '1';

  const [core, satResult] = await Promise.all([
    getCoreCatalog(refresh),
    getSatellites(group, query, refresh),
  ]);

  const payload: SpaceCatalogPayload = {
    ...core,
    group,
    query,
    satellites: satResult.list,
    sourceMode: core.sourceMode === 'offline' && satResult.live ? 'hybrid' : core.sourceMode,
  };

  return NextResponse.json(payload, {
    headers: {
      'Cache-Control': refresh ? 'no-store' : 's-maxage=900, stale-while-revalidate=1800',
    },
  });
}
