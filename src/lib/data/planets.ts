// Lightweight planet-only data & formatting helpers (keeps moons.json & missions.json out of /)
import type { Planet, SunData } from '../types';
import planetsRaw from '../../data/planets.json';
export {
  formatDistance,
  formatTemperature,
  formatDuration,
  getLightTravelTime,
  formatLightTravelTime,
} from '../format';

const planets = planetsRaw as unknown as Planet[];

export { SPEED_OF_LIGHT_KM_S } from '../constants';

export function getPlanets(): Planet[] {
  return planets;
}

export function getPlanetBySlug(slug: string): Planet | undefined {
  return planets.find((p) => p.slug === slug);
}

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
    textureMap: '/textures/2k_sun.jpg',
  };
}
