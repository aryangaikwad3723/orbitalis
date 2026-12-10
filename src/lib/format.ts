import type { UnitSystem } from './types';
import { SPEED_OF_LIGHT_KM_S, AU_KM } from './constants';

export function formatDistance(km: number, unit: UnitSystem = 'metric'): string {
  if (unit === 'imperial') {
    const miles = km * 0.621_371;
    if (miles >= 1e9) return `${(miles / 1e6).toFixed(1)} million mi`;
    if (miles >= 1e6) return `${(miles / 1e6).toFixed(2)} million mi`;
    if (miles >= 1e3) return `${Math.round(miles).toLocaleString()} mi`;
    return `${miles.toFixed(1)} mi`;
  }
  if (km >= AU_KM) return `${(km / AU_KM).toFixed(2)} AU`;
  if (km >= 1e9) return `${(km / 1e6).toFixed(1)} million km`;
  if (km >= 1e6) return `${(km / 1e6).toFixed(2)} million km`;
  if (km >= 1e3) return `${Math.round(km).toLocaleString()} km`;
  return `${km.toFixed(1)} km`;
}

export function formatTemperature(c: number, unit: UnitSystem = 'metric'): string {
  if (unit === 'imperial') {
    return `${Math.round((c * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(c)}°C`;
}

export function formatDuration(hours: number): string {
  const absHours = Math.abs(hours);
  const suffix = hours < 0 ? ' (retrograde)' : '';
  if (absHours < 1) return `${Math.round(absHours * 60)} minutes${suffix}`;
  if (absHours < 48) return `${absHours.toFixed(1)} hours${suffix}`;
  const days = absHours / 24;
  if (days < 365.25) return `${days.toFixed(1)} days${suffix}`;
  return `${(days / 365.25).toFixed(2)} years${suffix}`;
}

export function getLightTravelTime(distanceKm: number): number {
  return distanceKm / SPEED_OF_LIGHT_KM_S;
}

export function formatLightTravelTime(distanceKm: number): string {
  const seconds = getLightTravelTime(distanceKm);
  if (seconds < 60) return `${seconds.toFixed(1)} seconds`;
  if (seconds < 3600) return `${(seconds / 60).toFixed(1)} minutes`;
  if (seconds < 86400) return `${(seconds / 3600).toFixed(2)} hours`;
  return `${(seconds / 86400).toFixed(2)} days`;
}
