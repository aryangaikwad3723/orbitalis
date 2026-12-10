// ─── Solar System Scale — Type Definitions ───────────────────────────────────

export interface Source {
  label: string;
  url: string;
}

export interface Planet {
  name: string;
  slug: string;
  color: string;
  colorHex: string;
  radiusKm: number;
  massKg: number;
  semiMajorAxisAU: number;
  orbitalPeriodDays: number;
  rotationHours: number;
  axialTiltDeg: number;
  gravity: number;
  meanTempC: number;
  albedo?: number;
  atmosphere: string[];
  moonCount: number;
  composition: Record<string, number>;
  funFact: string;
  sources: Source[];
  lastUpdated: string;
  order: number;
  textureMap: string;
  textureNight?: string;
  textureClouds?: string;
  textureRing?: string;
  fallbackImage?: string;
  overview: string;
  distanceFromSunKm: number;
  orbitalVelocityKms?: number;
  escapeVelocityKms?: number;
  densityGcm3?: number;
  eccentricity?: number;
  perihelionAU?: number;
  aphelionAU?: number;
  solarIrradianceWm2?: number;
  surfacePressureBar?: string;
  landmarks?: Array<{ name: string; kind: string; detail: string }>;
}

export interface Moon {
  name: string;
  slug: string;
  planetSlug: string;
  radiusKm: number;
  orbitalPeriodDays: number;
  distanceFromPlanetKm: number;
  discoveryYear: number;
  discoverer: string;
  funFact: string;
  gravityMs2?: number;
  meanTempC?: number;
  densityGcm3?: number;
  tidallyLocked?: boolean;
  subsurfaceOcean?: boolean;
  features?: string[];
}

export type MissionStatus = 'active' | 'completed' | 'enroute';

export interface Mission {
  name: string;
  slug: string;
  agency: string;
  launchYear: number;
  status: MissionStatus;
  target: string;
  description: string;
  distanceFromEarthAU?: number;
  currentPositionAU?: { x: number; y: number; z: number };
  sources: Source[];
}

export type ScaleMode = 'visual' | 'trueDistance' | 'trueSize';
export type QualityTier = 'low' | 'medium' | 'high' | 'ultra';
export type UnitSystem = 'metric' | 'imperial';

export interface CameraTarget {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}

export interface SunData {
  name: string;
  radiusKm: number;
  massKg: number;
  surfaceTempK: number;
  coreTempK: number;
  luminosityW: number;
  spectralType: string;
  ageYears: number;
  color: string;
  colorHex: string;
  textureMap: string;
}

export type Vec3 = [number, number, number];
export type UnitFormatter = (value: number, unit: UnitSystem) => string;
