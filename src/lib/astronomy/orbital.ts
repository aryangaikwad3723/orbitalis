// Real JPL J2000 Keplerian Orbital Elements (Table 1: 1800 AD - 2050 AD)
// Source: NASA Jet Propulsion Laboratory — "Approximate Positions of the Planets"
// https://ssd.jpl.nasa.gov/planets/approx_pos.html

import type { ScaleMode, Vec3 } from '../types';

export interface OrbitalElements {
  slug: string;
  name: string;
  color: string;
  // Value at J2000.0 (2000-01-01 12:00 TDB) and century rate (/cy)
  a0: number; aDot: number;       // Semi-major axis (AU)
  e0: number; eDot: number;       // Eccentricity
  i0: number; iDot: number;       // Inclination (deg)
  l0: number; lDot: number;       // Mean longitude (deg)
  wBar0: number; wBarDot: number; // Longitude of perihelion (deg)
  omega0: number; omegaDot: number; // Longitude of ascending node (deg)
  radiusKm: number;
}

export const JPL_ORBITAL_ELEMENTS: OrbitalElements[] = [
  {
    slug: 'mercury',
    name: 'Mercury',
    color: '#B5A7A7',
    a0: 0.38709927, aDot: 0.00000037,
    e0: 0.20563593, eDot: 0.00001906,
    i0: 7.00497902, iDot: -0.00594749,
    l0: 252.25032350, lDot: 149472.67411175,
    wBar0: 77.45779628, wBarDot: 0.16047689,
    omega0: 48.33076593, omegaDot: -0.12534081,
    radiusKm: 2439.7,
  },
  {
    slug: 'venus',
    name: 'Venus',
    color: '#E8CDA0',
    a0: 0.72333566, aDot: 0.00000390,
    e0: 0.00677672, eDot: -0.00004107,
    i0: 3.39467605, iDot: -0.00078890,
    l0: 181.97909950, lDot: 58517.81538729,
    wBar0: 131.60246718, wBarDot: 0.00268329,
    omega0: 76.67984255, omegaDot: -0.27769418,
    radiusKm: 6051.8,
  },
  {
    slug: 'earth',
    name: 'Earth',
    color: '#6B93D6',
    a0: 1.00000261, aDot: 0.00000562,
    e0: 0.01671123, eDot: -0.00004392,
    i0: -0.00001531, iDot: -0.01294668,
    l0: 100.46457166, lDot: 35999.37244981,
    wBar0: 102.93768193, wBarDot: 0.32327364,
    omega0: 0.0, omegaDot: 0.0,
    radiusKm: 6371.0,
  },
  {
    slug: 'mars',
    name: 'Mars',
    color: '#C1440E',
    a0: 1.52371034, aDot: 0.00001847,
    e0: 0.09339410, eDot: 0.00007882,
    i0: 1.84969142, iDot: -0.00813131,
    l0: -4.55343205, lDot: 19140.30268499,
    wBar0: -23.94362959, wBarDot: 0.44441088,
    omega0: 49.55953891, omegaDot: -0.29257343,
    radiusKm: 3389.5,
  },
  {
    slug: 'jupiter',
    name: 'Jupiter',
    color: '#C88B3A',
    a0: 5.20288700, aDot: -0.00011607,
    e0: 0.04838624, eDot: -0.00013253,
    i0: 1.30439695, iDot: -0.00183714,
    l0: 34.39644051, lDot: 3034.74612775,
    wBar0: 14.72847983, wBarDot: 0.21252668,
    omega0: 100.47390909, omegaDot: 0.20469106,
    radiusKm: 69911.0,
  },
  {
    slug: 'saturn',
    name: 'Saturn',
    color: '#E4D191',
    a0: 9.53667594, aDot: -0.00125060,
    e0: 0.05386179, eDot: -0.00050991,
    i0: 2.48599187, iDot: 0.00193609,
    l0: 49.95424423, lDot: 1222.49362201,
    wBar0: 92.59887831, wBarDot: -0.41897216,
    omega0: 113.66242448, omegaDot: -0.28867794,
    radiusKm: 58232.0,
  },
  {
    slug: 'uranus',
    name: 'Uranus',
    color: '#73C2D1',
    a0: 19.18916464, aDot: -0.00196176,
    e0: 0.04725744, eDot: -0.00004397,
    i0: 0.77263783, iDot: -0.00242939,
    l0: 313.23810451, lDot: 428.48202785,
    wBar0: 170.95427630, wBarDot: 0.40805281,
    omega0: 74.01692503, omegaDot: 0.04240589,
    radiusKm: 25362.0,
  },
  {
    slug: 'neptune',
    name: 'Neptune',
    color: '#3F54BA',
    a0: 30.06992276, aDot: 0.00026291,
    e0: 0.00859048, eDot: 0.00005105,
    i0: 1.77004347, iDot: 0.00035372,
    l0: -55.12002969, lDot: 218.45945325,
    wBar0: 44.96476227, wBarDot: -0.32241464,
    omega0: 131.78422574, omegaDot: -0.00508664,
    radiusKm: 24622.0,
  },
];

// Pluto (JPL Keplerian approximation 1800-2050, plus extra term ignored for visual simplicity)
export const PLUTO_ELEMENTS: OrbitalElements = {
  slug: 'pluto',
  name: 'Pluto',
  color: '#D5C3B3',
  a0: 39.48211675, aDot: -0.00031596,
  e0: 0.24882730, eDot: 0.00005170,
  i0: 17.14001206, iDot: 0.00004818,
  l0: 238.92903833, lDot: 145.20780515,
  wBar0: 224.06891629, wBarDot: -0.04062942,
  omega0: 110.30393684, omegaDot: -0.01183482,
  radiusKm: 1188.3,
};

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);

/** Julian centuries past J2000.0 */
export function julianCenturiesFromDate(date: Date): number {
  const daysSinceJ2000 = (date.getTime() - J2000_MS) / 86_400_000;
  return daysSinceJ2000 / 36525.0;
}

/** Solve Kepler's Equation M = E - e*sin(E) via Newton-Raphson */
function solveEccentricAnomaly(Mrad: number, e: number): number {
  let E = Mrad + e * Math.sin(Mrad);
  for (let i = 0; i < 8; i++) {
    const dE = (E - e * Math.sin(E) - Mrad) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-8) break;
  }
  return E;
}

export interface PlanetEphemeris {
  slug: string;
  name: string;
  color: string;
  /** Heliocentric ecliptic coordinates in AU (Three.js: x=eclX, y=eclZ, z=-eclY) */
  positionAU: Vec3;
  /** Heliocentric distance in AU */
  distanceAU: number;
  /** Heliocentric ecliptic longitude in degrees [0, 360) */
  longitudeDeg: number;
}

/**
 * Computes heliocentric Three.js coordinates in AU for a given OrbitalElements at a Date.
 * Ecliptic plane maps to Three.js XZ plane (Y is ecliptic north).
 */
export function computePlanetPositionAU(
  el: OrbitalElements,
  date: Date,
): PlanetEphemeris {
  const T = julianCenturiesFromDate(date);
  const a = el.a0 + el.aDot * T;
  const e = el.e0 + el.eDot * T;
  const I = (el.i0 + el.iDot * T) * DEG2RAD;
  const L = el.l0 + el.lDot * T;
  const wBar = el.wBar0 + el.wBarDot * T;
  const omega = (el.omega0 + el.omegaDot * T) * DEG2RAD;
  const w = (wBar - (el.omega0 + el.omegaDot * T)) * DEG2RAD;

  // Mean anomaly normalized to [-180, 180] deg
  let M = (L - wBar) % 360;
  if (M > 180) M -= 360;
  if (M < -180) M += 360;
  const Mrad = M * DEG2RAD;

  const E = solveEccentricAnomaly(Mrad, e);
  const xPrime = a * (Math.cos(E) - e);
  const yPrime = a * Math.sqrt(1 - e * e) * Math.sin(E);

  const cosO = Math.cos(omega);
  const sinO = Math.sin(omega);
  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cosI = Math.cos(I);
  const sinI = Math.sin(I);

  const xEcl =
    (cosO * cosW - sinO * sinW * cosI) * xPrime +
    (-cosO * sinW - sinO * cosW * cosI) * yPrime;
  const yEcl =
    (sinO * cosW + cosO * sinW * cosI) * xPrime +
    (-sinO * sinW + cosO * cosW * cosI) * yPrime;
  const zEcl = sinW * sinI * xPrime + cosW * sinI * yPrime;

  const r = Math.sqrt(xEcl * xEcl + yEcl * yEcl + zEcl * zEcl);
  let lonDeg = Math.atan2(yEcl, xEcl) * RAD2DEG;
  if (lonDeg < 0) lonDeg += 360;

  return {
    slug: el.slug,
    name: el.name,
    color: el.color,
    // Map ecliptic plane to XZ, ecliptic north to +Y
    positionAU: [xEcl, zEcl, -yEcl],
    distanceAU: r,
    longitudeDeg: lonDeg,
  };
}

export function computeAllPlanetPositionsAU(date: Date): PlanetEphemeris[] {
  return JPL_ORBITAL_ELEMENTS.map((el) => computePlanetPositionAU(el, date));
}

/** Generate points along a full Keplerian orbit path for rendering orbit lines */
export function computeOrbitPathAU(
  el: OrbitalElements,
  date: Date,
  segments = 160,
): Vec3[] {
  const T = julianCenturiesFromDate(date);
  const a = el.a0 + el.aDot * T;
  const e = el.e0 + el.eDot * T;
  const I = (el.i0 + el.iDot * T) * DEG2RAD;
  const wBar = el.wBar0 + el.wBarDot * T;
  const omega = (el.omega0 + el.omegaDot * T) * DEG2RAD;
  const w = (wBar - (el.omega0 + el.omegaDot * T)) * DEG2RAD;

  const cosO = Math.cos(omega);
  const sinO = Math.sin(omega);
  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cosI = Math.cos(I);
  const sinI = Math.sin(I);

  const pts: Vec3[] = [];
  for (let s = 0; s <= segments; s++) {
    const E = (s / segments) * Math.PI * 2;
    const xPrime = a * (Math.cos(E) - e);
    const yPrime = a * Math.sqrt(1 - e * e) * Math.sin(E);

    const xEcl =
      (cosO * cosW - sinO * sinW * cosI) * xPrime +
      (-cosO * sinW - sinO * cosW * cosI) * yPrime;
    const yEcl =
      (sinO * cosW + cosO * sinW * cosI) * xPrime +
      (-sinO * sinW + cosO * cosW * cosI) * yPrime;
    const zEcl = sinW * sinI * xPrime + cosW * sinI * yPrime;

    pts.push([xEcl, zEcl, -yEcl]);
  }
  return pts;
}

/**
 * Logarithmic + linear mapping between the three required scale modes:
 * - visual: comfortable compressed distances + legible planets
 * - trueDistance: realistic proportional AU spacing (log-compressed slightly or true scene AU) with visible marker spheres
 * - trueSize: proportional planet diameters relative to the Sun (compressed distances so all fit in view)
 */
export function mapOrbitRadiusToScene(distanceAU: number, mode: ScaleMode): number {
  if (mode === 'trueDistance') {
    // 1 AU = 42 scene units (Earth = 42, Neptune = ~1263) — reveals true emptiness!
    return 6 + distanceAU * 42;
  }
  if (mode === 'trueSize') {
    // Log-compressed orbit so you can line up true relative planet sizes
    return 14 + Math.log2(1 + distanceAU) * 26;
  }
  // visual mode: smooth artistic spacing
  return 10 + Math.pow(distanceAU, 0.62) * 14;
}

export function mapPlanetRadiusToScene(radiusKm: number, mode: ScaleMode): number {
  const earthRatio = radiusKm / 6371;
  if (mode === 'trueSize') {
    // Sun scene radius = ~10.9 (since Sun is 109x Earth -> scaled to 0.1 * 109 = 10.9; Earth = 0.25)
    return Math.max(0.08, earthRatio * 0.35);
  }
  if (mode === 'trueDistance') {
    // Keep planets gently findable in trueDistance while feeling tiny in the void
    return 0.35 + Math.pow(earthRatio, 0.38) * 0.35;
  }
  // visual mode
  return 0.48 + Math.pow(earthRatio, 0.45) * 0.85;
}

export function mapSunRadiusToScene(mode: ScaleMode): number {
  if (mode === 'trueSize') return 109 * 0.35 * 0.38; // ~14.5 vs Earth 0.35 (visual cue for 109x!)
  if (mode === 'trueDistance') return 3.2;
  return 3.8;
}

export function mapPositionAUToScene(posAU: Vec3, mode: ScaleMode): Vec3 {
  const rAU = Math.sqrt(posAU[0] * posAU[0] + posAU[1] * posAU[1] + posAU[2] * posAU[2]);
  if (rAU < 1e-6) return [0, 0, 0];
  const rScene = mapOrbitRadiusToScene(rAU, mode);
  const k = rScene / rAU;
  return [posAU[0] * k, posAU[1] * k, posAU[2] * k];
}

/** Distance in AU between two heliocentric AU points */
export function distanceBetweenAU(a: Vec3, b: Vec3): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
