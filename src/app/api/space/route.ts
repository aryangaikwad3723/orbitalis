import { NextResponse } from 'next/server';

export interface LiveSpaceSnapshot {
  fetchedAt: string;
  isOfflineSnapshot: boolean;
  iss: {
    latitude: number;
    longitude: number;
    altitudeKm: number;
    velocityKmh: number;
    visibility: string;
    live: boolean;
  };
  apod: {
    title: string;
    date: string;
    explanation: string;
    url: string;
    copyright?: string;
    live: boolean;
  };
  launches: Array<{
    id: string;
    name: string;
    provider: string;
    net: string;
    pad: string;
    status: string;
  }>;
  launchesLive: boolean;
  marsWeather: {
    sol: string;
    terrestrialDate: string;
    minTempC: number;
    maxTempC: number;
    pressurePa: number;
    season: string;
    rover: string;
    live: boolean;
  };
  spaceWeather: {
    kpIndex: number;
    solarWindKms: number;
    updatedAt: string;
    live: boolean;
  };
  nearEarthAsteroids: Array<{
    designation: string;
    closeApproachDate: string;
    missDistanceAU: number;
    velocityKms: number;
  }>;
  nearEarthLive: boolean;
  dsnLinks: Array<{
    dish: string;
    spacecraft: string;
  }>;
  dsnLive: boolean;
  satellites: Array<{
    name: string;
    noradId: number;
    line1: string;
    line2: string;
    live: boolean;
  }>;
  astronauts: {
    count: number;
    names: string[];
    live: boolean;
  };
  isroSpacecraftCount: number;
  epicEarth: {
    caption: string;
    date: string;
    imageUrl: string;
    live: boolean;
  };
}

// Quiet, honest snapshot fallback when an upstream feed is unreachable or offline
const OFFLINE_SNAPSHOT: LiveSpaceSnapshot = {
  fetchedAt: '2026-12-02T12:00:00Z',
  isOfflineSnapshot: true,
  iss: {
    latitude: 21.18,
    longitude: -9.43,
    altitudeKm: 415.1,
    velocityKmh: 27600.7,
    visibility: 'daylight',
    live: false,
  },
  apod: {
    title: 'Pale Blue Dot Revisited',
    date: '2020-02-12',
    explanation:
      'Captured by Voyager 1 from 6 billion kilometres away in 1990, Earth occupies less than a single pixel across a ray of scattered sunlight.',
    url: '/images/pale-blue-dot.jpg',
    copyright: 'NASA / JPL-Caltech',
    live: false,
  },
  launches: [
    {
      id: 'snapshot-1',
      name: 'Artemis II · Orion Crew Flight Test',
      provider: 'NASA / SLS',
      net: '2026-04-01T00:00:00Z',
      pad: 'Kennedy Space Center, LC-39B',
      status: 'Offline snapshot',
    },
  ],
  launchesLive: false,
  marsWeather: {
    sol: '4350',
    terrestrialDate: 'Curiosity REMS · Gale Crater',
    minTempC: -74,
    maxTempC: -8,
    pressurePa: 742,
    season: 'Southern Autumn',
    rover: 'Curiosity (REMS)',
    live: false,
  },
  spaceWeather: {
    kpIndex: 2.3,
    solarWindKms: 428,
    updatedAt: 'Snapshot',
    live: false,
  },
  nearEarthAsteroids: [
    {
      designation: '2026 WK1',
      closeApproachDate: '2026-12-03',
      missDistanceAU: 0.0136,
      velocityKms: 6.3,
    },
    {
      designation: '2026 WY4',
      closeApproachDate: '2026-12-03',
      missDistanceAU: 0.0098,
      velocityKms: 11.8,
    },
  ],
  nearEarthLive: false,
  dsnLinks: [
    { dish: 'Goldstone DSS23', spacecraft: 'JNO (Juno)' },
    { dish: 'Madrid DSS63', spacecraft: 'VGR1 (Voyager 1)' },
  ],
  dsnLive: false,
  satellites: [
    {
      name: 'ISS (ZARYA)',
      noradId: 25544,
      line1: '1 25544U 98067A   26335.50000000  .00016717  00000+0  30150-3 0  9995',
      line2: '2 25544  51.6416  90.1234 0006703 130.5360 325.0288 15.50087421',
      live: false,
    },
    {
      name: 'CSS (TIANGONG)',
      noradId: 48274,
      line1: '1 48274U 21035A   26335.50000000  .00021000  00000+0  21500-3 0  9991',
      line2: '2 48274  41.4745 142.3310 0004120  98.1120 261.9940 15.61142010',
      live: false,
    },
    {
      name: 'Hubble Space Telescope (HST)',
      noradId: 20580,
      line1: '1 20580U 90037B   26335.47251833  .00004693  00000+0  13810-3 0  9993',
      line2: '2 20580  28.4694  81.1422 0002819 321.1456 204.1290 15.16310948',
      live: false,
    },
  ],
  astronauts: {
    count: 7,
    names: ['ISS Expedition Crew'],
    live: false,
  },
  isroSpacecraftCount: 112,
  epicEarth: {
    caption: 'Sunlit Earth observed by NOAA/NASA DSCOVR from L1',
    date: '2026-11-29',
    imageUrl: '/images/earth-blue-marble.jpg',
    live: false,
  },
};

let cache: { data: LiveSpaceSnapshot; expiresAt: number } | null = null;
const CACHE_TTL_MS = 1000 * 60 * 10; // 10 minutes

async function fetchTextWithTimeout(url: string, ms = 3800) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Orbitalis-SolarSystem/1.0' },
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJsonWithTimeout(url: string, ms = 3800) {
  const txt = await fetchTextWithTimeout(url, ms);
  return JSON.parse(txt);
}

const DSN_LABELS: Record<string, string> = {
  VGR1: 'VGR1 (Voyager 1)',
  VGR2: 'VGR2 (Voyager 2)',
  JWST: 'JWST',
  JNO: 'JNO (Juno)',
  MRO: 'MRO (Mars)',
  NHPC: 'NHPC (New Horizons)',
  SPP: 'SPP (Parker Solar)',
  KPLO: 'KPLO (Danuri)',
};

export async function GET() {
  if (cache && Date.now() < cache.expiresAt) {
    return NextResponse.json(cache.data, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
    });
  }

  const snapshot: LiveSpaceSnapshot = structuredClone(OFFLINE_SNAPSHOT);
  snapshot.fetchedAt = new Date().toISOString();

  const nasaKey = process.env.NASA_API_KEY || 'DEMO_KEY';

  // Fetch all verified zero-key / public feeds concurrently without blocking on any failure
  const [
    issRes,
    apodRes,
    ll2Res,
    marsRes,
    kpRes,
    windRes,
    cadRes,
    dsnRes,
    hstRes,
    issTleRes,
    tiangongTleRes,
    astrosRes,
    isroRes,
    epicRes,
  ] = await Promise.allSettled([
    fetchJsonWithTimeout('https://api.wheretheiss.at/v1/satellites/25544'),
    fetchJsonWithTimeout(`https://api.nasa.gov/planetary/apod?api_key=${encodeURIComponent(nasaKey)}`),
    fetchJsonWithTimeout('https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=3'),
    fetchJsonWithTimeout('https://mars.nasa.gov/rss/api/?feed=weather&category=msl&feedtype=json'),
    fetchJsonWithTimeout('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json'),
    fetchJsonWithTimeout('https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json'),
    fetchJsonWithTimeout('https://ssd-api.jpl.nasa.gov/cad.api?dist-max=0.05&date-min=now&sort=date'),
    fetchTextWithTimeout('https://eyes.nasa.gov/dsn/data/dsn.xml'),
    fetchJsonWithTimeout('https://tle.ivanstanojevic.me/api/tle/20580'),
    fetchJsonWithTimeout('https://tle.ivanstanojevic.me/api/tle/25544'),
    fetchJsonWithTimeout('https://tle.ivanstanojevic.me/api/tle/48274'),
    fetchJsonWithTimeout('http://api.open-notify.org/astros.json', 2800),
    fetchJsonWithTimeout('https://isro.vercel.app/api/spacecrafts'),
    fetchJsonWithTimeout('https://epic.gsfc.nasa.gov/api/natural'),
  ]);

  let anyLive = false;

  if (issRes.status === 'fulfilled' && typeof issRes.value?.latitude === 'number') {
    anyLive = true;
    snapshot.iss = {
      latitude: Number(issRes.value.latitude),
      longitude: Number(issRes.value.longitude),
      altitudeKm: Number(issRes.value.altitude),
      velocityKmh: Number(issRes.value.velocity),
      visibility: String(issRes.value.visibility ?? 'unknown'),
      live: true,
    };
  }

  if (apodRes.status === 'fulfilled' && apodRes.value?.url && apodRes.value?.media_type === 'image') {
    anyLive = true;
    snapshot.apod = {
      title: String(apodRes.value.title),
      date: String(apodRes.value.date),
      explanation: String(apodRes.value.explanation).slice(0, 260) + '…',
      url: String(apodRes.value.url),
      copyright: apodRes.value.copyright ? String(apodRes.value.copyright) : 'NASA APOD',
      live: true,
    };
  }

  if (ll2Res.status === 'fulfilled' && Array.isArray(ll2Res.value?.results)) {
    anyLive = true;
    snapshot.launches = ll2Res.value.results.slice(0, 3).map((item: Record<string, unknown>) => ({
      id: String(item.id ?? Math.random()),
      name: String(item.name ?? 'Upcoming launch'),
      provider: String((item.launch_service_provider as { name?: string } | undefined)?.name ?? 'Launch Provider'),
      net: String(item.net ?? ''),
      pad: String(((item.pad as { location?: { name?: string } } | undefined)?.location?.name) ?? 'Orbital Launch Site'),
      status: String((item.status as { abbrev?: string } | undefined)?.abbrev ?? 'TBD'),
    }));
    snapshot.launchesLive = true;
  }

  if (marsRes.status === 'fulfilled' && Array.isArray(marsRes.value?.soles) && marsRes.value.soles.length > 0) {
    const latest = marsRes.value.soles[0] as Record<string, string>;
    const minT = Number(latest.min_temp);
    const maxT = Number(latest.max_temp);
    if (!Number.isNaN(minT) && !Number.isNaN(maxT)) {
      anyLive = true;
      snapshot.marsWeather = {
        sol: String(latest.sol ?? 'Latest'),
        terrestrialDate: String(latest.terrestrial_date ?? ''),
        minTempC: minT,
        maxTempC: maxT,
        pressurePa: Number(latest.pressure) || 740,
        season: String(latest.season ?? 'Martian season'),
        rover: 'Curiosity (REMS)',
        live: true,
      };
    }
  }

  if (kpRes.status === 'fulfilled' && Array.isArray(kpRes.value) && kpRes.value.length > 0) {
    const last = kpRes.value[kpRes.value.length - 1] as { Kp?: number; time_tag?: string };
    const kpVal = Number(last?.Kp);
    if (!Number.isNaN(kpVal)) {
      anyLive = true;
      snapshot.spaceWeather.kpIndex = kpVal;
      snapshot.spaceWeather.updatedAt = String(last.time_tag ?? snapshot.spaceWeather.updatedAt);
      snapshot.spaceWeather.live = true;
    }
  }

  if (windRes.status === 'fulfilled' && Array.isArray(windRes.value) && windRes.value[0]) {
    const speed = Number((windRes.value[0] as { proton_speed?: number }).proton_speed);
    if (!Number.isNaN(speed)) {
      anyLive = true;
      snapshot.spaceWeather.solarWindKms = speed;
      snapshot.spaceWeather.live = true;
    }
  }

  if (cadRes.status === 'fulfilled' && Array.isArray(cadRes.value?.data)) {
    const rows = (cadRes.value.data as string[][]).slice(0, 6).map((row) => ({
      designation: String(row[0] ?? 'NEO'),
      closeApproachDate: String(row[3] ?? '').split(' ')[0] || 'Upcoming',
      missDistanceAU: Number(row[4]) || 0.02,
      velocityKms: Number(row[7]) || 10,
    }));
    if (rows.length > 0) {
      anyLive = true;
      snapshot.nearEarthAsteroids = rows;
      snapshot.nearEarthLive = true;
    }
  }

  if (dsnRes.status === 'fulfilled' && typeof dsnRes.value === 'string') {
    const dishMatches = [...dsnRes.value.matchAll(/<dish\s+name="([^"]+)"[^>]*>([\s\S]*?)<\/dish>/g)];
    const activeLinks: Array<{ dish: string; spacecraft: string }> = [];
    for (const dm of dishMatches) {
      const dish = dm[1];
      const inner = dm[2];
      const tgt = inner.match(/<target\s+name="([^"]+)"/);
      if (tgt && tgt[1] !== 'DSN') {
        activeLinks.push({
          dish,
          spacecraft: DSN_LABELS[tgt[1]] ?? tgt[1],
        });
      }
    }
    if (activeLinks.length > 0) {
      anyLive = true;
      snapshot.dsnLinks = activeLinks.slice(0, 6);
      snapshot.dsnLive = true;
    }
  }

  const tleCandidates = [
    { res: issTleRes, defaultName: 'ISS (ZARYA)', defaultId: 25544 },
    { res: tiangongTleRes, defaultName: 'CSS (TIANGONG)', defaultId: 48274 },
    { res: hstRes, defaultName: 'HST (Hubble)', defaultId: 20580 },
  ];
  const liveSats = tleCandidates
    .filter(
      (c): c is { res: PromiseFulfilledResult<{ name?: string; satelliteId?: number; line1?: string; line2?: string }>; defaultName: string; defaultId: number } =>
        c.res.status === 'fulfilled' && Boolean(c.res.value?.line1),
    )
    .map((c) => ({
      name: String(c.res.value.name ?? c.defaultName),
      noradId: Number(c.res.value.satelliteId ?? c.defaultId),
      line1: String(c.res.value.line1),
      line2: String(c.res.value.line2 ?? ''),
      live: true,
    }));
  if (liveSats.length > 0) {
    anyLive = true;
    const liveIds = new Set(liveSats.map((s) => s.noradId));
    snapshot.satellites = [
      ...liveSats,
      ...snapshot.satellites.filter((s) => !liveIds.has(s.noradId)),
    ];
  }

  if (astrosRes.status === 'fulfilled' && Array.isArray(astrosRes.value?.people)) {
    anyLive = true;
    snapshot.astronauts = {
      count: Number(astrosRes.value.number ?? astrosRes.value.people.length),
      names: (astrosRes.value.people as Array<{ name?: string }>)
        .slice(0, 10)
        .map((p) => String(p.name ?? 'Crew')),
      live: true,
    };
  }

  if (isroRes.status === 'fulfilled' && Array.isArray(isroRes.value?.spacecrafts)) {
    anyLive = true;
    snapshot.isroSpacecraftCount = isroRes.value.spacecrafts.length;
  }

  if (epicRes.status === 'fulfilled' && Array.isArray(epicRes.value) && epicRes.value[0]?.image) {
    const item = epicRes.value[0] as { image: string; date: string; caption?: string };
    const datePart = String(item.date).split(' ')[0];
    const [y, m, d] = datePart.split('-');
    if (y && m && d) {
      anyLive = true;
      snapshot.epicEarth = {
        caption: String(item.caption ?? 'DSCOVR EPIC Earth view').slice(0, 120),
        date: datePart,
        imageUrl: `https://epic.gsfc.nasa.gov/archive/natural/${y}/${m}/${d}/jpg/${item.image}.jpg`,
        live: true,
      };
    }
  }

  snapshot.isOfflineSnapshot = !anyLive;
  cache = { data: snapshot, expiresAt: Date.now() + CACHE_TTL_MS };

  return NextResponse.json(snapshot, {
    headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
  });
}
