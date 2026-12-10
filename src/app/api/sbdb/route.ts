import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface SbdbSummary {
  designation: string;
  fullname: string;
  orbitClass: string;
  neo: boolean;
  pha: boolean;
  eccentricity: string | null;
  semiMajorAxisAU: string | null;
  perihelionAU: string | null;
  inclinationDeg: string | null;
  ascendingNodeDeg: string | null;
  argPeriapsisDeg: string | null;
  orbitalPeriodYears: string | null;
  diameterKm: string | null;
  absoluteMagnitudeH: string | null;
  source: 'live' | 'fallback';
}

const CURATED_SBDB_FALLBACKS: Record<string, Omit<SbdbSummary, 'source'>> = {
  '101955': {
    designation: '101955',
    fullname: '101955 Bennu (1999 RQ36)',
    orbitClass: 'Apollo',
    neo: true,
    pha: true,
    eccentricity: '0.20375',
    semiMajorAxisAU: '1.1264',
    perihelionAU: '0.8969',
    inclinationDeg: '6.0349',
    ascendingNodeDeg: '2.061',
    argPeriapsisDeg: '66.223',
    orbitalPeriodYears: '1.20',
    diameterKm: '0.49',
    absoluteMagnitudeH: '20.6',
  },
  '99942': {
    designation: '99942',
    fullname: '99942 Apophis (2004 MN4)',
    orbitClass: 'Aten',
    neo: true,
    pha: true,
    eccentricity: '0.1912',
    semiMajorAxisAU: '0.9224',
    perihelionAU: '0.7461',
    inclinationDeg: '3.331',
    ascendingNodeDeg: '204.45',
    argPeriapsisDeg: '126.40',
    orbitalPeriodYears: '0.89',
    diameterKm: '0.37',
    absoluteMagnitudeH: '19.7',
  },
  '1': {
    designation: '1',
    fullname: '1 Ceres',
    orbitClass: 'Main-belt Asteroid',
    neo: false,
    pha: false,
    eccentricity: '0.0758',
    semiMajorAxisAU: '2.7691',
    perihelionAU: '2.559',
    inclinationDeg: '10.593',
    ascendingNodeDeg: '80.305',
    argPeriapsisDeg: '73.597',
    orbitalPeriodYears: '4.60',
    diameterKm: '939.4',
    absoluteMagnitudeH: '3.34',
  },
  '4': {
    designation: '4',
    fullname: '4 Vesta',
    orbitClass: 'Main-belt Asteroid',
    neo: false,
    pha: false,
    eccentricity: '0.0887',
    semiMajorAxisAU: '2.3618',
    perihelionAU: '2.152',
    inclinationDeg: '7.142',
    ascendingNodeDeg: '103.85',
    argPeriapsisDeg: '151.19',
    orbitalPeriodYears: '3.63',
    diameterKm: '525.4',
    absoluteMagnitudeH: '3.20',
  },
  '29075': {
    designation: '29075',
    fullname: '29075 (1950 DA)',
    orbitClass: 'Apollo',
    neo: true,
    pha: true,
    eccentricity: '0.5078',
    semiMajorAxisAU: '1.6986',
    perihelionAU: '0.836',
    inclinationDeg: '12.17',
    ascendingNodeDeg: '356.7',
    argPeriapsisDeg: '224.6',
    orbitalPeriodYears: '2.21',
    diameterKm: '1.3',
    absoluteMagnitudeH: '17.1',
  },
  '1p': {
    designation: '1P',
    fullname: '1P/Halley',
    orbitClass: 'Halley-type Comet',
    neo: false,
    pha: false,
    eccentricity: '0.9671',
    semiMajorAxisAU: '17.834',
    perihelionAU: '0.586',
    inclinationDeg: '162.26',
    ascendingNodeDeg: '58.42',
    argPeriapsisDeg: '111.33',
    orbitalPeriodYears: '75.3',
    diameterKm: '11.0',
    absoluteMagnitudeH: '4.0',
  },
};

const CACHE_TTL_MS = 30 * 60 * 1000;
const sbdbCache = new Map<string, { data: SbdbSummary; timestamp: number }>();

export async function GET(request: NextRequest) {
  const sstr = (request.nextUrl.searchParams.get('sstr') ?? '').trim().slice(0, 48);
  if (!sstr) {
    return NextResponse.json({ error: 'Missing sstr query parameter' }, { status: 400 });
  }

  const key = sstr.toLowerCase();
  const cached = sbdbCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return NextResponse.json(cached.data, {
      headers: { 'Cache-Control': 's-maxage=1800, stale-while-revalidate=3600' },
    });
  }

  try {
    const res = await fetch(
      `https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=${encodeURIComponent(sstr)}&phys-par=1`,
      {
        headers: { 'User-Agent': 'Orbitalis-SolarSystem/1.0' },
        signal: AbortSignal.timeout(4500),
      },
    );

    if (res.ok) {
      const json = (await res.json()) as {
        object?: {
          des?: string;
          fullname?: string;
          neo?: boolean;
          pha?: boolean;
          orbit_class?: { name?: string };
        };
        orbit?: {
          elements?: Array<{ name?: string; value?: string }>;
        };
        phys_par?: Array<{ name?: string; value?: string }>;
      };

      const el = (name: string) =>
        json.orbit?.elements?.find((e) => e.name === name)?.value ?? null;
      const phys = (name: string) =>
        json.phys_par?.find((p) => p.name === name)?.value ?? null;

      const summary: SbdbSummary = {
        designation: json.object?.des ?? sstr,
        fullname: json.object?.fullname ?? sstr,
        orbitClass: json.object?.orbit_class?.name ?? 'Small Body',
        neo: Boolean(json.object?.neo),
        pha: Boolean(json.object?.pha),
        eccentricity: el('e'),
        semiMajorAxisAU: el('a'),
        perihelionAU: el('q'),
        inclinationDeg: el('i'),
        ascendingNodeDeg: el('om'),
        argPeriapsisDeg: el('w'),
        orbitalPeriodYears: el('per_y'),
        diameterKm: phys('diameter'),
        absoluteMagnitudeH: phys('H'),
        source: 'live',
      };

      sbdbCache.set(key, { data: summary, timestamp: Date.now() });
      return NextResponse.json(summary, {
        headers: { 'Cache-Control': 's-maxage=1800, stale-while-revalidate=3600' },
      });
    }
  } catch {
    // Fall through to structured offline fallback below.
  }

  const curatedKey =
    key.includes('bennu') || key === '101955'
      ? '101955'
      : key.includes('apophis') || key === '99942'
        ? '99942'
        : key.includes('ceres') || key === '1'
          ? '1'
          : key.includes('vesta') || key === '4'
            ? '4'
            : key.includes('1950 da') || key === '29075'
              ? '29075'
              : key.includes('halley') || key === '1p'
                ? '1p'
                : null;

  if (curatedKey && CURATED_SBDB_FALLBACKS[curatedKey]) {
    return NextResponse.json({
      ...CURATED_SBDB_FALLBACKS[curatedKey],
      source: 'fallback',
    } satisfies SbdbSummary);
  }

  return NextResponse.json({
    designation: sstr,
    fullname: sstr,
    orbitClass: 'Near-Earth Object',
    neo: true,
    pha: false,
    eccentricity: null,
    semiMajorAxisAU: null,
    perihelionAU: null,
    inclinationDeg: null,
    ascendingNodeDeg: null,
    argPeriapsisDeg: null,
    orbitalPeriodYears: null,
    diameterKm: null,
    absoluteMagnitudeH: null,
    source: 'fallback',
  } satisfies SbdbSummary);
}
