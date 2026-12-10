// ─── Solar System Scale — Data Access Utilities ──────────────────────────────
// Pure functions for accessing planet, moon, and mission data, plus unit
// formatting helpers. All data is imported statically so there are no async
// boundaries at runtime.

import type { Planet, Moon, Mission, SunData, UnitSystem } from '../types';
import { SPEED_OF_LIGHT_KM_S, AU_KM } from '../constants';

import planetsRaw from '../../data/planets.json';
import moonsRaw from '../../data/moons.json';
import missionsRaw from '../../data/missions.json';

// Cast the imported JSON arrays to their typed counterparts
const planets = planetsRaw as unknown as Planet[];
const moons = moonsRaw as unknown as Moon[];
const missions = missionsRaw as unknown as Mission[];

// ─── Planet Accessors ────────────────────────────────────────────────────────

/** All planets in orbital order (Mercury → Neptune). */
export function getPlanets(): Planet[] {
  return planets;
}

/** Look up a single planet by its slug. Returns `undefined` if not found. */
export function getPlanetBySlug(slug: string): Planet | undefined {
  return planets.find((p) => p.slug === slug);
}

// ─── Moon Accessors ──────────────────────────────────────────────────────────

/** All moons for a given planet slug. Returns an empty array if none. */
export function getMoonsByPlanet(slug: string): Moon[] {
  return moons.filter((m) => m.planetSlug === slug);
}

/** All moons across every planet. */
export function getAllMoons(): Moon[] {
  return moons;
}

/** Look up a single moon by slug. */
export function getMoonBySlug(slug: string): Moon | undefined {
  return moons.find((m) => m.slug === slug);
}

// ─── Mission Accessors ───────────────────────────────────────────────────────

/** All tracked missions. */
export function getMissions(): Mission[] {
  return missions;
}

/** Look up a mission by its slug. */
export function getMissionBySlug(slug: string): Mission | undefined {
  return missions.find((m) => m.slug === slug);
}

/** Filter missions by their operational status. */
export function getMissionsByStatus(
  status: Mission['status'],
): Mission[] {
  return missions.filter((m) => m.status === status);
}

// ─── Formatting Helpers ──────────────────────────────────────────────────────

/**
 * Format a distance in km to a human-readable string.
 * - metric: km, million km, AU
 * - imperial: miles, million miles
 */
export function formatDistance(km: number, unit: UnitSystem = 'metric'): string {
  if (unit === 'imperial') {
    const miles = km * 0.621_371;
    if (miles >= 1e9) return `${(miles / 1e6).toFixed(1)} million mi`;
    if (miles >= 1e6) return `${(miles / 1e6).toFixed(2)} million mi`;
    if (miles >= 1e3) return `${Math.round(miles).toLocaleString()} mi`;
    return `${miles.toFixed(1)} mi`;
  }

  // metric
  if (km >= AU_KM) return `${(km / AU_KM).toFixed(2)} AU`;
  if (km >= 1e9) return `${(km / 1e6).toFixed(1)} million km`;
  if (km >= 1e6) return `${(km / 1e6).toFixed(2)} million km`;
  if (km >= 1e3) return `${Math.round(km).toLocaleString()} km`;
  return `${km.toFixed(1)} km`;
}

/**
 * Format a temperature in °C to the user's preferred unit.
 */
export function formatTemperature(c: number, unit: UnitSystem = 'metric'): string {
  if (unit === 'imperial') {
    const f = c * 9 / 5 + 32;
    return `${Math.round(f)}°F`;
  }
  return `${Math.round(c)}°C`;
}

/**
 * Format a duration in hours to a human-readable string.
 * Automatically picks hours, days, or years.
 */
export function formatDuration(hours: number): string {
  const absHours = Math.abs(hours);
  const isRetrograde = hours < 0;
  const suffix = isRetrograde ? ' (retrograde)' : '';

  if (absHours < 1) {
    return `${Math.round(absHours * 60)} minutes${suffix}`;
  }
  if (absHours < 48) {
    return `${absHours.toFixed(1)} hours${suffix}`;
  }
  const days = absHours / 24;
  if (days < 365.25) {
    return `${days.toFixed(1)} days${suffix}`;
  }
  const years = days / 365.25;
  return `${years.toFixed(2)} years${suffix}`;
}

/**
 * Format a mass in kg to a human-readable string.
 */
export function formatMass(kg: number, unit: UnitSystem = 'metric'): string {
  if (unit === 'imperial') {
    const lbs = kg * 2.204_62;
    return `${lbs.toExponential(3)} lb`;
  }
  return `${kg.toExponential(3)} kg`;
}

/**
 * Format a radius in km to the user's preferred unit.
 */
export function formatRadius(km: number, unit: UnitSystem = 'metric'): string {
  if (unit === 'imperial') {
    const miles = km * 0.621_371;
    return `${Math.round(miles).toLocaleString()} mi`;
  }
  return `${Math.round(km).toLocaleString()} km`;
}

// ─── Light-Travel Time ───────────────────────────────────────────────────────

/** Re-exported for convenience. */
export { SPEED_OF_LIGHT_KM_S } from '../constants';

/**
 * Calculate one-way light-travel time for a given distance.
 * @param distanceKm Distance in kilometres
 * @returns Time in seconds
 */
export function getLightTravelTime(distanceKm: number): number {
  return distanceKm / SPEED_OF_LIGHT_KM_S;
}

/**
 * Format light-travel time as a human-readable string.
 */
export function formatLightTravelTime(distanceKm: number): string {
  const seconds = getLightTravelTime(distanceKm);
  if (seconds < 60) return `${seconds.toFixed(1)} seconds`;
  if (seconds < 3600) return `${(seconds / 60).toFixed(1)} minutes`;
  if (seconds < 86400) return `${(seconds / 3600).toFixed(2)} hours`;
  return `${(seconds / 86400).toFixed(2)} days`;
}

// ─── Sun Data ────────────────────────────────────────────────────────────────

/**
 * Returns physical data for the Sun. Sourced from NASA Sun Fact Sheet:
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html
 */
export function getSunData(): SunData {
  return {
    name: 'Sun',
    radiusKm: 695_700,
    massKg: 1.989_1e30,
    surfaceTempK: 5_778,
    coreTempK: 15_700_000,
    luminosityW: 3.828e26,
    spectralType: 'G2V',
    ageYears: 4.603e9,
    color: '#FFF5E1',
    colorHex: '0xFFF5E1',
    textureMap: '/textures/sun.jpg',
  };
}

// ─── Computed Helpers ────────────────────────────────────────────────────────

/**
 * Convert AU to km.
 */
export function auToKm(au: number): number {
  return au * AU_KM;
}

/**
 * Convert km to AU.
 */
export function kmToAu(km: number): number {
  return km / AU_KM;
}

/**
 * Calculate orbital velocity in km/s using the vis-viva equation
 * (circular orbit approximation).
 * @param semiMajorAxisAU Semi-major axis in AU
 */
export function orbitalVelocity(semiMajorAxisAU: number): number {
  const r = semiMajorAxisAU * AU_KM * 1000; // metres
  const GM_SUN = 1.327_124_4e20; // m³/s² (standard gravitational parameter of the Sun)
  return Math.sqrt(GM_SUN / r) / 1000; // km/s
}

/**
 * Get the index of a planet by slug (0-based, Mercury = 0).
 * Returns -1 if not found.
 */
export function getPlanetIndex(slug: string): number {
  return planets.findIndex((p) => p.slug === slug);
}

/**
 * Get the next planet in orbital order (wraps around).
 */
export function getNextPlanet(currentSlug: string): Planet {
  const idx = getPlanetIndex(currentSlug);
  return planets[(idx + 1) % planets.length];
}

/**
 * Get the previous planet in orbital order (wraps around).
 */
export function getPrevPlanet(currentSlug: string): Planet {
  const idx = getPlanetIndex(currentSlug);
  return planets[(idx - 1 + planets.length) % planets.length];
}
