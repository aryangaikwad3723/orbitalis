import type { Vec3 } from '@/lib/types';

export interface ParsedTle {
  inclinationDeg: number;
  raanDeg: number;
  eccentricity: number;
  argPerigeeDeg: number;
  meanAnomalyDeg: number;
  meanMotionRevDay: number;
  epochMs: number;
}

const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);

function wrapDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function parseTleElements(line1?: string, line2?: string): ParsedTle {
  let epochMs = Date.UTC(2026, 0, 1);
  if (line1 && line1.length >= 32) {
    const yy = Number.parseInt(line1.slice(18, 20), 10);
    const doy = Number.parseFloat(line1.slice(20, 32));
    if (Number.isFinite(yy) && Number.isFinite(doy)) {
      const year = yy >= 57 ? 1900 + yy : 2000 + yy;
      epochMs = Date.UTC(year, 0, 1) + (doy - 1) * 86400 * 1000;
    }
  }

  const inclinationDeg = Number.parseFloat(line2?.slice(8, 16) ?? '') || 51.64;
  const raanDeg = Number.parseFloat(line2?.slice(17, 25) ?? '') || 90;
  const eccDigits = line2?.slice(26, 33).trim() ?? '';
  const eccentricity = eccDigits ? Math.min(0.8, Number.parseFloat(`0.${eccDigits}`) || 0.0005) : 0.0005;
  const argPerigeeDeg = Number.parseFloat(line2?.slice(34, 42) ?? '') || 0;
  const meanAnomalyDeg = Number.parseFloat(line2?.slice(43, 51) ?? '') || 0;
  const meanMotionRevDay = Number.parseFloat(line2?.slice(52, 63) ?? '') || 15.5;

  return {
    inclinationDeg,
    raanDeg,
    eccentricity,
    argPerigeeDeg,
    meanAnomalyDeg,
    meanMotionRevDay,
    epochMs,
  };
}

/** Propagates a Keplerian TLE position at `dateMs` relative to Earth's center in scene units. */
export function propagateTleState(
  line1: string | undefined,
  line2: string | undefined,
  dateMs: number,
  orbitRadius: number,
): {
  pos: Vec3;
  lat: number;
  lon: number;
  ringPts: Vec3[];
} {
  const el = parseTleElements(line1, line2);
  const dtDays = (dateMs - el.epochMs) / 86400000;
  const mDeg = wrapDeg(el.meanAnomalyDeg + el.meanMotionRevDay * dtDays * 360);
  const mRad = (mDeg * Math.PI) / 180;

  // Two Newton iterations for low-to-moderate LEO eccentricity
  let E = mRad;
  for (let i = 0; i < 3; i++) {
    E = E - (E - el.eccentricity * Math.sin(E) - mRad) / (1 - el.eccentricity * Math.cos(E));
  }
  const trueAnomaly =
    2 *
    Math.atan2(
      Math.sqrt(1 + el.eccentricity) * Math.sin(E / 2),
      Math.sqrt(1 - el.eccentricity) * Math.cos(E / 2),
    );

  // Nodal precession ~ -5 deg/day in LEO approximated slowly
  const raanRad = ((el.raanDeg - dtDays * 2.5) * Math.PI) / 180;
  const incRad = (el.inclinationDeg * Math.PI) / 180;
  const argPRad = (el.argPerigeeDeg * Math.PI) / 180;

  const projectAngle = (nu: number): Vec3 => {
    const u = argPRad + nu;
    const xOrb = orbitRadius * Math.cos(u);
    const yOrb = orbitRadius * Math.sin(u);
    const xEci = xOrb * Math.cos(raanRad) - yOrb * Math.cos(incRad) * Math.sin(raanRad);
    const yEci = xOrb * Math.sin(raanRad) + yOrb * Math.cos(incRad) * Math.cos(raanRad);
    const zEci = yOrb * Math.sin(incRad);
    // Map ECI -> Three.js Y-up: X = xEci, Y = zEci (north), Z = -yEci
    return [xEci, zEci, -yEci];
  };

  const pos = projectAngle(trueAnomaly);
  const lat = (Math.asin(Math.max(-1, Math.min(1, pos[1] / orbitRadius))) * 180) / Math.PI;
  const eciLonDeg = (Math.atan2(-pos[2], pos[0]) * 180) / Math.PI;
  const daysSinceJ2000 = (dateMs - J2000_MS) / 86400000;
  const gmstDeg = wrapDeg(280.46061837 + 360.98564736629 * daysSinceJ2000);
  const rawLon = wrapDeg(eciLonDeg - gmstDeg);
  const lon = rawLon > 180 ? rawLon - 360 : rawLon;

  const ringPts: Vec3[] = [];
  for (let k = 0; k <= 48; k++) {
    ringPts.push(projectAngle((k / 48) * Math.PI * 2));
  }

  return { pos, lat, lon, ringPts };
}
