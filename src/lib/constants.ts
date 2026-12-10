// ─── Solar System Scale — Project Constants ───────────────────────────────────

// ─── Planet Slugs (orbital order) ────────────────────────────────────────────

export const PLANET_SLUGS = [
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
] as const;

export type PlanetSlug = (typeof PLANET_SLUGS)[number];

export const PLANET_NAV_ITEMS: Array<{
  slug: PlanetSlug;
  name: string;
  color: string;
  distanceFromSunKm: number;
}> = [
  { slug: 'mercury', name: 'Mercury', color: '#B5A7A7', distanceFromSunKm: 57_909_227 },
  { slug: 'venus', name: 'Venus', color: '#E8CDA0', distanceFromSunKm: 108_209_475 },
  { slug: 'earth', name: 'Earth', color: '#6B93D6', distanceFromSunKm: 149_598_262 },
  { slug: 'mars', name: 'Mars', color: '#E06D44', distanceFromSunKm: 227_943_824 },
  { slug: 'jupiter', name: 'Jupiter', color: '#D99B4E', distanceFromSunKm: 778_340_821 },
  { slug: 'saturn', name: 'Saturn', color: '#E4D191', distanceFromSunKm: 1_426_666_422 },
  { slug: 'uranus', name: 'Uranus', color: '#73C2D1', distanceFromSunKm: 2_870_658_186 },
  { slug: 'neptune', name: 'Neptune', color: '#5B7CFA', distanceFromSunKm: 4_498_396_441 },
];

// ─── Z-Index Layers ──────────────────────────────────────────────────────────

export const Z_INDEX = {
  scene: 0,
  overlay: 10,
  panels: 20,
  nav: 30,
  cursor: 40,
  modal: 50,
} as const;

// ─── Camera Defaults ─────────────────────────────────────────────────────────

export const CAMERA_DEFAULTS = {
  /** Default field of view in degrees */
  fov: 45,
  /** Near clipping plane */
  near: 0.1,
  /** Far clipping plane */
  far: 100000,
  /** Default position [x, y, z] */
  position: [0, 5, 20] as [number, number, number],
  /** Default look-at target [x, y, z] */
  lookAt: [0, 0, 0] as [number, number, number],
  /** Orbit controls damping factor */
  dampingFactor: 0.05,
  /** Minimum zoom distance */
  minDistance: 2,
  /** Maximum zoom distance */
  maxDistance: 50000,
  /** Auto-rotate speed (degrees per second, 0 = off) */
  autoRotateSpeed: 0.3,
} as const;

// ─── Animation Defaults ──────────────────────────────────────────────────────

export const ANIMATION_DEFAULTS = {
  /** Default easing curve (CSS / GSAP compatible) */
  easing: 'power2.out',
  /** Default tween duration in seconds */
  duration: 1.2,
  /** Stagger delay between sequential planet animations in seconds */
  stagger: 0.08,
  /** Planet transition duration in seconds */
  planetTransition: 1.6,
  /** Camera fly-to duration in seconds */
  cameraFly: 2.0,
  /** Fade in/out duration in seconds */
  fade: 0.4,
} as const;

// ─── Responsive Breakpoints (px) ─────────────────────────────────────────────

export const BREAKPOINTS = {
  /** Small phones */
  xs: 480,
  /** Large phones / small tablets */
  sm: 640,
  /** Tablets */
  md: 768,
  /** Small desktops */
  lg: 1024,
  /** Standard desktops */
  xl: 1280,
  /** Large desktops / ultra-wide */
  xxl: 1536,
} as const;

// ─── NASA API & Data Endpoints ───────────────────────────────────────────────

export const NASA_ENDPOINTS = {
  /** Astronomy Picture of the Day */
  apod: 'https://api.nasa.gov/planetary/apod',
  /** Near-Earth Object API */
  neows: 'https://api.nasa.gov/neo/rest/v1/neo/browse',
  /** Planetary fact sheets (base URL) */
  factSheets: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/',
  /** JPL Horizons ephemeris system */
  horizons: 'https://ssd.jpl.nasa.gov/api/horizons.api',
  /** Solar System Dynamics small-body database */
  sbdb: 'https://ssd-api.jpl.nasa.gov/sbdb.api',
  /** NASA Image and Video Library */
  images: 'https://images-api.nasa.gov',
  /** DONKI space weather */
  donki: 'https://api.nasa.gov/DONKI',
} as const;

// ─── Physics Constants ───────────────────────────────────────────────────────

/** Speed of light in km/s */
export const SPEED_OF_LIGHT_KM_S = 299_792.458;

/** Gravitational constant in m³ kg⁻¹ s⁻² */
export const GRAVITATIONAL_CONSTANT = 6.674_30e-11;

/** 1 Astronomical Unit in kilometres */
export const AU_KM = 149_597_870.7;

/** Kilometres to statute miles conversion factor */
export const KM_TO_MI = 0.621_371;

// ─── Scene Scale Factors ─────────────────────────────────────────────────────

export const SCALE_FACTORS = {
  /** km → scene units for visual mode */
  visualRadius: 1 / 6371,
  /** AU → scene units for visual orbital distance */
  visualOrbit: 8,
  /** km → scene units for true-size mode */
  trueSizeRadius: 1 / 6371,
  /** AU → scene units for true-distance mode */
  trueDistanceOrbit: 100,
} as const;

// ─── Time Simulation ─────────────────────────────────────────────────────────

export const TIME_DEFAULTS = {
  /** Minimum time-speed multiplier */
  minSpeed: 0,
  /** Maximum time-speed multiplier */
  maxSpeed: 100_000,
  /** Default time-speed multiplier */
  defaultSpeed: 1,
  /** Milliseconds per simulation tick */
  tickMs: 16,
} as const;

// ─── Quality Presets ─────────────────────────────────────────────────────────

export const QUALITY_PRESETS = {
  low: {
    textureResolution: 1024,
    shadowMapSize: 512,
    antialias: false,
    bloomEnabled: false,
    particleCount: 500,
  },
  medium: {
    textureResolution: 2048,
    shadowMapSize: 1024,
    antialias: true,
    bloomEnabled: true,
    particleCount: 2000,
  },
  high: {
    textureResolution: 4096,
    shadowMapSize: 2048,
    antialias: true,
    bloomEnabled: true,
    particleCount: 5000,
  },
  ultra: {
    textureResolution: 8192,
    shadowMapSize: 4096,
    antialias: true,
    bloomEnabled: true,
    particleCount: 10000,
  },
} as const;
