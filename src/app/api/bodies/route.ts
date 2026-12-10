import { NextRequest, NextResponse } from 'next/server';
import moonsRaw from '@/data/moons.json';
import beyondRaw from '@/data/beyond.json';

export const dynamic = 'force-dynamic';

export interface SolarSystemArchiveBody {
  id: string;
  name: string;
  bodyType: string;
  aroundPlanet: string | null;
  meanRadiusKm: number | null;
  gravityMs2: number | null;
  densityGcm3: number | null;
  avgTempK: number | null;
  orbitalPeriodDays: number | null;
  semiMajorAxisKm: number | null;
  discoveredBy: string | null;
  discoveryDate: string | null;
}

const CACHE_TTL_MS = 60 * 60 * 1000;
let bodiesCache: { list: SolarSystemArchiveBody[]; source: 'live' | 'fallback'; timestamp: number } | null = null;

const MINOR_MOONS_ARCHIVE: SolarSystemArchiveBody[] = [
  { id: 'phoebe', name: 'Phoebe', bodyType: 'Moon', aroundPlanet: 'saturn', meanRadiusKm: 106.5, gravityMs2: 0.049, densityGcm3: 1.638, avgTempK: 75, orbitalPeriodDays: -550.56, semiMajorAxisKm: 12952000, discoveredBy: 'W. H. Pickering', discoveryDate: '1899' },
  { id: 'pan', name: 'Pan', bodyType: 'Moon', aroundPlanet: 'saturn', meanRadiusKm: 14.1, gravityMs2: 0.002, densityGcm3: 0.42, avgTempK: 78, orbitalPeriodDays: 0.575, semiMajorAxisKm: 133584, discoveredBy: 'M. R. Showalter', discoveryDate: '1990' },
  { id: 'atlas', name: 'Atlas', bodyType: 'Moon', aroundPlanet: 'saturn', meanRadiusKm: 15.1, gravityMs2: 0.002, densityGcm3: 0.46, avgTempK: 80, orbitalPeriodDays: 0.602, semiMajorAxisKm: 137670, discoveredBy: 'R. Terrile (Voyager 1)', discoveryDate: '1980' },
  { id: 'prometheus', name: 'Prometheus', bodyType: 'Moon', aroundPlanet: 'saturn', meanRadiusKm: 43.1, gravityMs2: 0.006, densityGcm3: 0.48, avgTempK: 74, orbitalPeriodDays: 0.613, semiMajorAxisKm: 139380, discoveredBy: 'S. A. Collins (Voyager 1)', discoveryDate: '1980' },
  { id: 'janus', name: 'Janus', bodyType: 'Moon', aroundPlanet: 'saturn', meanRadiusKm: 89.5, gravityMs2: 0.016, densityGcm3: 0.63, avgTempK: 76, orbitalPeriodDays: 0.695, semiMajorAxisKm: 151460, discoveredBy: 'A. Dollfus', discoveryDate: '1966' },
  { id: 'epimetheus', name: 'Epimetheus', bodyType: 'Moon', aroundPlanet: 'saturn', meanRadiusKm: 58.1, gravityMs2: 0.011, densityGcm3: 0.64, avgTempK: 78, orbitalPeriodDays: 0.694, semiMajorAxisKm: 151410, discoveredBy: 'R. Walker', discoveryDate: '1966' },
  { id: 'metis', name: 'Metis', bodyType: 'Moon', aroundPlanet: 'jupiter', meanRadiusKm: 21.5, gravityMs2: 0.005, densityGcm3: 0.86, avgTempK: 123, orbitalPeriodDays: 0.295, semiMajorAxisKm: 128000, discoveredBy: 'S. P. Synnott (Voyager 1)', discoveryDate: '1979' },
  { id: 'adrastea', name: 'Adrastea', bodyType: 'Moon', aroundPlanet: 'jupiter', meanRadiusKm: 8.2, gravityMs2: 0.002, densityGcm3: 0.86, avgTempK: 122, orbitalPeriodDays: 0.298, semiMajorAxisKm: 129000, discoveredBy: 'D. Jewitt & G. Danielson', discoveryDate: '1979' },
  { id: 'himalia', name: 'Himalia', bodyType: 'Moon', aroundPlanet: 'jupiter', meanRadiusKm: 69.8, gravityMs2: 0.062, densityGcm3: 2.6, avgTempK: 124, orbitalPeriodDays: 250.56, semiMajorAxisKm: 11461000, discoveredBy: 'C. D. Perrine', discoveryDate: '1904' },
  { id: 'puck', name: 'Puck', bodyType: 'Moon', aroundPlanet: 'uranus', meanRadiusKm: 81.0, gravityMs2: 0.028, densityGcm3: 1.3, avgTempK: 64, orbitalPeriodDays: 0.762, semiMajorAxisKm: 86004, discoveredBy: 'S. P. Synnott (Voyager 2)', discoveryDate: '1985' },
  { id: 'sycorax', name: 'Sycorax', bodyType: 'Moon', aroundPlanet: 'uranus', meanRadiusKm: 75.0, gravityMs2: 0.025, densityGcm3: 1.3, avgTempK: 65, orbitalPeriodDays: -1288.3, semiMajorAxisKm: 12179000, discoveredBy: 'B. Gladman et al.', discoveryDate: '1997' },
  { id: 'larissa', name: 'Larissa', bodyType: 'Moon', aroundPlanet: 'neptune', meanRadiusKm: 97.0, gravityMs2: 0.03, densityGcm3: 1.2, avgTempK: 51, orbitalPeriodDays: 0.555, semiMajorAxisKm: 73548, discoveredBy: 'H. J. Reitsema et al.', discoveryDate: '1981' },
  { id: 'galatea', name: 'Galatea', bodyType: 'Moon', aroundPlanet: 'neptune', meanRadiusKm: 87.4, gravityMs2: 0.025, densityGcm3: 0.75, avgTempK: 51, orbitalPeriodDays: 0.429, semiMajorAxisKm: 61953, discoveredBy: 'S. P. Synnott (Voyager 2)', discoveryDate: '1989' },
];

function buildFallbackArchive(): SolarSystemArchiveBody[] {
  const fromMoons: SolarSystemArchiveBody[] = moonsRaw.map((m) => ({
    id: m.slug,
    name: m.name,
    bodyType: 'Moon',
    aroundPlanet: m.planetSlug,
    meanRadiusKm: m.radiusKm,
    gravityMs2: m.gravityMs2 ?? null,
    densityGcm3: m.densityGcm3 ?? null,
    avgTempK: typeof m.meanTempC === 'number' ? Math.round(m.meanTempC + 273.15) : null,
    orbitalPeriodDays: m.orbitalPeriodDays,
    semiMajorAxisKm: m.distanceFromPlanetKm,
    discoveredBy: m.discoverer,
    discoveryDate: m.discoveryYear === 0 ? 'Antiquity' : String(m.discoveryYear),
  }));

  const fromBeyond: SolarSystemArchiveBody[] = beyondRaw.map((b) => ({
    id: b.slug,
    name: b.name,
    bodyType: b.category.split('·')[0].trim(),
    aroundPlanet: 'sun',
    meanRadiusKm: b.radiusKm,
    gravityMs2: null,
    densityGcm3: null,
    avgTempK: null,
    orbitalPeriodDays: null,
    semiMajorAxisKm: Math.round(b.distanceAU * 149597870.7),
    discoveredBy: 'NASA / IAU Archive',
    discoveryDate: null,
  }));

  return [...fromMoons, ...MINOR_MOONS_ARCHIVE, ...fromBeyond];
}

async function getArchiveBodies(): Promise<{ list: SolarSystemArchiveBody[]; source: 'live' | 'fallback' }> {
  if (bodiesCache && bodiesCache.source === 'live' && Date.now() - bodiesCache.timestamp < CACHE_TTL_MS) {
    return { list: bodiesCache.list, source: bodiesCache.source };
  }

  try {
    const res = await fetch(
      'https://api.le-systeme-solaire.net/rest/bodies/?filter[]=isPlanet,eq,false',
      {
        headers: { 'User-Agent': 'Orbitalis-SolarSystem/1.0' },
        signal: AbortSignal.timeout(4500),
      },
    );
    if (res.ok) {
      const json = (await res.json()) as {
        bodies?: Array<{
          id?: string;
          englishName?: string;
          bodyType?: string;
          aroundPlanet?: { planet?: string } | null;
          meanRadius?: number;
          gravity?: number;
          density?: number;
          avgTemp?: number;
          sideralOrbit?: number;
          semimajorAxis?: number;
          discoveredBy?: string;
          discoveryDate?: string;
        }>;
      };
      if (Array.isArray(json.bodies) && json.bodies.length > 0) {
        const list: SolarSystemArchiveBody[] = json.bodies.map((b) => ({
          id: String(b.id ?? b.englishName ?? 'body'),
          name: String(b.englishName ?? b.id ?? 'Body'),
          bodyType: String(b.bodyType ?? 'Small Body'),
          aroundPlanet: b.aroundPlanet?.planet ? String(b.aroundPlanet.planet).toLowerCase() : null,
          meanRadiusKm: typeof b.meanRadius === 'number' && b.meanRadius > 0 ? b.meanRadius : null,
          gravityMs2: typeof b.gravity === 'number' && b.gravity > 0 ? b.gravity : null,
          densityGcm3: typeof b.density === 'number' && b.density > 0 ? b.density : null,
          avgTempK: typeof b.avgTemp === 'number' && b.avgTemp > 0 ? b.avgTemp : null,
          orbitalPeriodDays: typeof b.sideralOrbit === 'number' ? b.sideralOrbit : null,
          semiMajorAxisKm: typeof b.semimajorAxis === 'number' && b.semimajorAxis > 0 ? b.semimajorAxis : null,
          discoveredBy: b.discoveredBy || null,
          discoveryDate: b.discoveryDate || null,
        }));
        bodiesCache = { list, source: 'live', timestamp: Date.now() };
        return { list, source: 'live' };
      }
    }
  } catch {
    // Fall back gracefully to curated archive
  }

  const fallback = buildFallbackArchive();
  bodiesCache = { list: fallback, source: 'fallback', timestamp: Date.now() };
  return { list: fallback, source: 'fallback' };
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const planet = (searchParams.get('planet') ?? '').trim().toLowerCase();
  const q = (searchParams.get('q') ?? '').trim().toLowerCase();

  const { list, source } = await getArchiveBodies();

  let filtered = list;
  if (planet) {
    const planetMap: Record<string, string> = {
      earth: 'terre',
      mercury: 'mercure',
      venus: 'venus',
      mars: 'mars',
      jupiter: 'jupiter',
      saturn: 'saturne',
      uranus: 'uranus',
      neptune: 'neptune',
    };
    const fr = planetMap[planet] ?? planet;
    filtered = filtered.filter(
      (b) => b.aroundPlanet === planet || b.aroundPlanet === fr,
    );
  }
  if (q) {
    filtered = filtered.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.bodyType.toLowerCase().includes(q) ||
        (b.discoveredBy?.toLowerCase().includes(q) ?? false),
    );
  }

  return NextResponse.json(
    {
      total: filtered.length,
      source,
      bodies: filtered.slice(0, 40),
    },
    { headers: { 'Cache-Control': 's-maxage=3600, stale-while-revalidate=7200' } },
  );
}
