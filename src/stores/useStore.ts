'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { soundEngine } from '@/lib/audio/soundEngine';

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
export type ScaleMode = 'visual' | 'trueDistance' | 'trueSize';
export type QualityTier = 'low' | 'medium' | 'high' | 'ultra';
export type UnitSystem = 'metric' | 'imperial';
export type OpticsPreset = 'cinema' | 'optical';
export type SpectralMode = 'natural' | 'spectral';
export type SpectrumBand = 'visible' | 'infrared' | 'xray' | 'radio';

export interface AppState {
  currentPlanet: PlanetSlug;
  activePlanetIndex: number;
  scrollProgress: number;

  scaleMode: ScaleMode;
  qualityTier: QualityTier;
  unitSystem: UnitSystem;
  opticsPreset: OpticsPreset;
  heroSpectralMode: 'visible' | 'euv';
  spectrumBand: SpectrumBand;
  gyroEnabled: boolean;

  visitedPlanets: string[];
  exploredExtras: string[];

  soundEnabled: boolean;
  soundVolume: number;
  isMuted: boolean;
  voiceOverEnabled: boolean;

  isLoading: boolean;
  loadProgress: number;

  isExploreMode: boolean;
  isMobile: boolean;
  showUI: boolean;
  menuOpen: boolean;
  searchOpen: boolean;
  goldenRecordOpen: boolean;
  noWebGLFallback: boolean;
  textOnlyMode: boolean;
  zenMode: boolean;
  autoCruise: boolean;
  returnHref: string | null;

  timeSpeed: number;
  isTimePaused: boolean;
  currentDateMs: number;
  activeFps: number;
  drawCalls: number;

  reducedMotion: boolean;
}

export interface AppActions {
  setCurrentPlanet: (slug: PlanetSlug) => void;
  setScrollProgress: (progress: number) => void;
  setScaleMode: (mode: ScaleMode) => void;
  setUnitSystem: (unit: UnitSystem) => void;
  toggleUnitSystem: () => void;
  toggleSound: () => void;
  setVoiceOverEnabled: (enabled: boolean) => void;
  setLoadProgress: (progress: number) => void;
  setLoading: (loading: boolean) => void;
  toggleExploreMode: () => void;
  setExploreMode: (explore: boolean) => void;
  setQualityTier: (tier: QualityTier) => void;
  setTimeSpeed: (speed: number) => void;
  toggleTimePaused: () => void;
  setCurrentDateMs: (ms: number) => void;
  setCurrentDate: (date: Date) => void;
  setReducedMotion: (reduced: boolean) => void;
  setIsMobile: (mobile: boolean) => void;
  setMetrics: (fps: number, drawCalls: number) => void;
  nextPlanet: () => void;
  prevPlanet: () => void;
  toggleMenu: () => void;
  setMenuOpen: (open: boolean) => void;
  toggleSearch: () => void;
  setSearchOpen: (open: boolean) => void;
  setGoldenRecordOpen: (open: boolean) => void;
  setNoWebGLFallback: (fallback: boolean) => void;
  setReturnHref: (href: string | null) => void;
  toggleTextOnlyMode: () => void;
  toggleZenMode: () => void;
  setZenMode: (zen: boolean) => void;
  toggleAutoCruise: () => void;
  setAutoCruise: (cruise: boolean) => void;
  setOpticsPreset: (preset: OpticsPreset) => void;
  toggleOpticsPreset: () => void;
  setHeroSpectralMode: (mode: 'visible' | 'euv') => void;
  setSpectrumBand: (band: SpectrumBand) => void;
  toggleGyroEnabled: () => void;
  setGyroEnabled: (enabled: boolean) => void;
  markPlanetVisited: (slug: string) => void;
  markExtraExplored: (id: string) => void;
}

export type StoreState = AppState & AppActions;

function announcePlanet(slug: string) {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('planet-announcer');
  if (el) {
    el.textContent = `Now viewing ${slug.charAt(0).toUpperCase() + slug.slice(1)}`;
  }
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      currentPlanet: 'earth',
      activePlanetIndex: 2,
      scrollProgress: 0,
      scaleMode: 'visual',
      qualityTier: 'high',
      unitSystem: 'metric',
      opticsPreset: 'cinema',
      heroSpectralMode: 'visible',
      spectrumBand: 'visible',
      gyroEnabled: false,
      visitedPlanets: [],
      exploredExtras: [],
      soundEnabled: false,
      soundVolume: 0.5,
      isMuted: true,
      voiceOverEnabled: false,
      isLoading: false,
      loadProgress: 100,
      isExploreMode: false,
      isMobile: false,
      showUI: true,
      menuOpen: false,
      searchOpen: false,
      goldenRecordOpen: false,
      noWebGLFallback: false,
      textOnlyMode: false,
      zenMode: false,
      autoCruise: false,
      returnHref: null,
      timeSpeed: 86400, // 1 day per second default in Explore
      isTimePaused: false,
      // Deterministic SSR epoch avoids React #418 hydration mismatches; live clock syncs in Explore useEffect
      currentDateMs: Date.UTC(2026, 11, 2, 12, 0, 0),
      activeFps: 60,
      drawCalls: 0,
      reducedMotion: false,

      setCurrentPlanet: (slug) => {
        const prev = get().currentPlanet;
        const idx = PLANET_SLUGS.indexOf(slug);
        soundEngine.setPlanet(slug);
        if (prev !== slug) {
          soundEngine.playPlanetPass(slug);
        }
        announcePlanet(slug);
        set({
          currentPlanet: slug,
          activePlanetIndex: idx === -1 ? get().activePlanetIndex : idx,
        });
      },

      setScrollProgress: (progress) =>
        set({ scrollProgress: Math.max(0, Math.min(1, progress)) }),

      setScaleMode: (mode) => {
        soundEngine.playTick(540);
        set({ scaleMode: mode });
      },

      setUnitSystem: (unit) => set({ unitSystem: unit }),

      toggleUnitSystem: () => {
        soundEngine.playUiClick('toggle');
        set((s) => ({
          unitSystem: s.unitSystem === 'metric' ? 'imperial' : 'metric',
        }));
      },

      toggleSound: () =>
        set((s) => {
          const next = !s.soundEnabled;
          soundEngine.setEnabled(next);
          if (next) soundEngine.setPlanet(s.currentPlanet);
          return { soundEnabled: next, isMuted: !next };
        }),

      setVoiceOverEnabled: (enabled) => {
        if (!enabled) soundEngine.stopNarration();
        set({ voiceOverEnabled: enabled });
      },

      setLoadProgress: (progress) =>
        set({ loadProgress: Math.max(0, Math.min(100, progress)) }),

      setLoading: (loading) => set({ isLoading: loading }),

      toggleExploreMode: () => {
        soundEngine.playTick(620);
        set((s) => ({ isExploreMode: !s.isExploreMode }));
      },

      setExploreMode: (explore) => set({ isExploreMode: explore }),

      setQualityTier: (tier) => set({ qualityTier: tier }),

      setTimeSpeed: (speed) => set({ timeSpeed: speed }),

      toggleTimePaused: () => set((s) => ({ isTimePaused: !s.isTimePaused })),

      setCurrentDateMs: (ms) => set({ currentDateMs: ms }),

      setCurrentDate: (date) => set({ currentDateMs: date.getTime() }),

      setReducedMotion: (reduced) => set({ reducedMotion: reduced }),

      setIsMobile: (mobile) => set({ isMobile: mobile }),

      setMetrics: (fps, drawCalls) => set({ activeFps: fps, drawCalls }),

      nextPlanet: () =>
        set((s) => {
          const next = (s.activePlanetIndex + 1) % PLANET_SLUGS.length;
          const slug = PLANET_SLUGS[next];
          soundEngine.setPlanet(slug);
          soundEngine.playTick(720);
          announcePlanet(slug);
          return { activePlanetIndex: next, currentPlanet: slug };
        }),

      prevPlanet: () =>
        set((s) => {
          const prev =
            (s.activePlanetIndex - 1 + PLANET_SLUGS.length) % PLANET_SLUGS.length;
          const slug = PLANET_SLUGS[prev];
          soundEngine.setPlanet(slug);
          soundEngine.playTick(580);
          announcePlanet(slug);
          return { activePlanetIndex: prev, currentPlanet: slug };
        }),

      toggleMenu: () =>
        set((s) => {
          const next = !s.menuOpen;
          soundEngine.playOverlayTransition(next);
          return { menuOpen: next, searchOpen: false };
        }),

      setMenuOpen: (open) => {
        soundEngine.playOverlayTransition(open);
        set({ menuOpen: open });
      },

      toggleSearch: () =>
        set((s) => {
          const next = !s.searchOpen;
          soundEngine.playOverlayTransition(next);
          return { searchOpen: next, menuOpen: false };
        }),

      setSearchOpen: (open) => {
        soundEngine.playOverlayTransition(open);
        set({ searchOpen: open });
      },

      setGoldenRecordOpen: (open) => {
        soundEngine.playOverlayTransition(open);
        set({ goldenRecordOpen: open });
      },

      setNoWebGLFallback: (fallback) => set({ noWebGLFallback: fallback }),

      setReturnHref: (href) => set({ returnHref: href }),

      toggleTextOnlyMode: () =>
        set((s) => ({ textOnlyMode: !s.textOnlyMode })),

      toggleZenMode: () =>
        set((s) => ({ zenMode: !s.zenMode, menuOpen: false, searchOpen: false })),

      setZenMode: (zen) => set({ zenMode: zen }),

      toggleAutoCruise: () =>
        set((s) => ({ autoCruise: !s.autoCruise })),

      setAutoCruise: (cruise) => set({ autoCruise: cruise }),

      setOpticsPreset: (preset) => set({ opticsPreset: preset }),

      toggleOpticsPreset: () =>
        set((s) => ({ opticsPreset: s.opticsPreset === 'cinema' ? 'optical' : 'cinema' })),

      setHeroSpectralMode: (mode) => set({ heroSpectralMode: mode }),

      setSpectrumBand: (band) => set({ spectrumBand: band }),

      toggleGyroEnabled: () => set((s) => ({ gyroEnabled: !s.gyroEnabled })),

      setGyroEnabled: (enabled) => set({ gyroEnabled: enabled }),

      markPlanetVisited: (slug) =>
        set((s) =>
          s.visitedPlanets.includes(slug)
            ? s
            : { visitedPlanets: [...s.visitedPlanets, slug] },
        ),

      markExtraExplored: (id) =>
        set((s) =>
          s.exploredExtras.includes(id)
            ? s
            : { exploredExtras: [...s.exploredExtras, id] },
        ),
    }),
    {
      name: 'scale-settings',
      partialize: (state) => ({
        soundEnabled: state.soundEnabled,
        unitSystem: state.unitSystem,
        textOnlyMode: state.textOnlyMode,
        opticsPreset: state.opticsPreset,
        visitedPlanets: state.visitedPlanets,
        exploredExtras: state.exploredExtras,
      }),
    },
  ),
);
