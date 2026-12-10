'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Navigation from '@/components/ui/Navigation';
import PageTransition from '@/components/layout/PageTransition';
import { useStore } from '@/stores/useStore';
import { useReducedMotion } from '@/lib/hooks/useReducedMotion';
import { useIsMobile } from '@/lib/hooks/useIsMobile';

const SoundToggle = dynamic(() => import('@/components/ui/SoundToggle'), { ssr: false });
const CustomCursor = dynamic(() => import('@/components/ui/CustomCursor'), { ssr: false });
const FPSMonitor = dynamic(() => import('@/components/scene/FPSMonitor'), { ssr: false });
const SearchModal = dynamic(() => import('@/components/ui/SearchModal'), { ssr: false });
const GoldenRecordModal = dynamic(() => import('@/components/ui/GoldenRecordModal'), { ssr: false });
const ShortcutsModal = dynamic(() => import('@/components/ui/ShortcutsModal'), { ssr: false });

const WORLD_ACCENTS: Record<string, string> = {
  mercury: '#B5A7A7',
  venus: '#E8CDA0',
  earth: '#6B93D6',
  mars: '#E06D44',
  jupiter: '#D99B4E',
  saturn: '#E4D191',
  uranus: '#73C2D1',
  neptune: '#5B7CFA',
};

export default function ClientShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const isMobile = useIsMobile();

  const currentPlanet = useStore((s) => s.currentPlanet);
  const searchOpen = useStore((s) => s.searchOpen);
  const goldenRecordOpen = useStore((s) => s.goldenRecordOpen);
  const zenMode = useStore((s) => s.zenMode);
  const setReducedMotion = useStore((s) => s.setReducedMotion);
  const setIsMobile = useStore((s) => s.setIsMobile);
  const nextPlanet = useStore((s) => s.nextPlanet);
  const prevPlanet = useStore((s) => s.prevPlanet);
  const toggleSearch = useStore((s) => s.toggleSearch);
  const toggleTimePaused = useStore((s) => s.toggleTimePaused);
  const toggleZenMode = useStore((s) => s.toggleZenMode);
  const setZenMode = useStore((s) => s.setZenMode);
  const toggleAutoCruise = useStore((s) => s.toggleAutoCruise);
  const setSearchOpen = useStore((s) => s.setSearchOpen);
  const setMenuOpen = useStore((s) => s.setMenuOpen);
  const setGoldenRecordOpen = useStore((s) => s.setGoldenRecordOpen);
  const setNoWebGLFallback = useStore((s) => s.setNoWebGLFallback);

  const bufferRef = useRef('');
  const soundModRef = useRef<typeof import('@/lib/audio/soundEngine').soundEngine | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    const onOpenShortcuts = () => setShortcutsOpen((o) => !o);
    window.addEventListener('orbitalis:shortcuts', onOpenShortcuts);
    return () => window.removeEventListener('orbitalis:shortcuts', onOpenShortcuts);
  }, []);

  useEffect(() => {
    const getSound = async () => {
      if (soundModRef.current) return soundModRef.current;
      const { soundEngine } = await import('@/lib/audio/soundEngine');
      soundModRef.current = soundEngine;
      return soundEngine;
    };

    const onPointerOver = (e: PointerEvent) => {
      if (!useStore.getState().soundEnabled) return;
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        'a, button, [role="button"], [role="tab"], .beyond-card',
      );
      if (!target) return;
      const from = e.relatedTarget as Node | null;
      if (from && target.contains(from)) return;
      if (soundModRef.current) {
        soundModRef.current.playHoverChime();
      } else {
        void getSound().then((s) => s.playHoverChime());
      }
    };

    const onClick = (e: MouseEvent) => {
      if (!useStore.getState().soundEnabled) return;
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        'a, button, [role="button"], [role="tab"]',
      );
      if (!target) return;
      if (target.dataset.sfx === 'custom') return;
      const variant = target.classList.contains('btn-pill--accent') ? 'primary' : 'nav';
      if (soundModRef.current) {
        soundModRef.current.playUiClick(variant);
      } else {
        void getSound().then((s) => s.playUiClick(variant));
      }
    };

    document.addEventListener('pointerover', onPointerOver, { passive: true });
    document.addEventListener('click', onClick, { passive: true });
    return () => {
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('click', onClick);
    };
  }, []);

  useEffect(() => {
    const accent = WORLD_ACCENTS[currentPlanet] ?? '#FFB347';
    document.documentElement.style.setProperty('--world-accent', accent);
  }, [currentPlanet]);

  useEffect(() => {
    setReducedMotion(reducedMotion);
  }, [reducedMotion, setReducedMotion]);

  useEffect(() => {
    setIsMobile(isMobile);
  }, [isMobile, setIsMobile]);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) setNoWebGLFallback(true);
    } catch {
      setNoWebGLFallback(true);
    }
  }, [setNoWebGLFallback]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggleSearch();
        return;
      }

      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMenuOpen(false);
        setGoldenRecordOpen(false);
        setShortcutsOpen(false);
        setZenMode(false);
        return;
      }

      if (isInput) return;

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        toggleSearch();
        return;
      }

      if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        toggleZenMode();
        return;
      }

      if (e.key === ' ') {
        if (window.location.pathname === '/explore') {
          e.preventDefault();
          toggleTimePaused();
        } else if (window.location.pathname === '/') {
          e.preventDefault();
          toggleAutoCruise();
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        nextPlanet();
        if (window.location.pathname.startsWith('/planet/')) {
          const slug = useStore.getState().currentPlanet;
          router.push(`/planet/${slug}`);
        }
        return;
      }

      if (e.key === 'ArrowLeft') {
        prevPlanet();
        if (window.location.pathname.startsWith('/planet/')) {
          const slug = useStore.getState().currentPlanet;
          router.push(`/planet/${slug}`);
        }
        return;
      }

      if (/^[a-z]$/i.test(e.key)) {
        bufferRef.current = (bufferRef.current + e.key.toLowerCase()).slice(-7);
        if (bufferRef.current === 'voyager') {
          bufferRef.current = '';
          setGoldenRecordOpen(true);
          import('@/lib/audio/soundEngine')
            .then(({ soundEngine }) => soundEngine.playGoldenRecordChord())
            .catch(() => {});
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    nextPlanet,
    prevPlanet,
    router,
    setGoldenRecordOpen,
    setMenuOpen,
    setSearchOpen,
    setZenMode,
    toggleAutoCruise,
    toggleSearch,
    toggleTimePaused,
    toggleZenMode,
  ]);

  const worldAccent = WORLD_ACCENTS[currentPlanet] ?? '#FFB347';

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-56 transition-colors duration-1000"
        style={{
          zIndex: 1,
          background: `radial-gradient(65% 100% at 50% 0%, ${worldAccent}14 0%, transparent 100%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-opacity duration-200"
        style={{
          zIndex: 2,
          opacity: 'calc(var(--warp-intensity, 0) * 0.85)',
          boxShadow: 'inset 0 0 110px rgba(56, 189, 248, 0.22), inset 0 0 220px rgba(255, 179, 71, 0.14)',
        }}
      />
      <CustomCursor />
      {!zenMode && <Navigation />}
      {!zenMode && <SoundToggle />}
      {zenMode && (
        <button
          type="button"
          onClick={() => setZenMode(false)}
          className="fixed bottom-6 right-6 px-3.5 py-2 rounded-full bg-[#0B0D14]/75 hover:bg-[#0B0D14] text-xs font-[family-name:var(--font-mono)] text-[#F1F2F4]/80 border border-white/12 transition-opacity"
          style={{ zIndex: 'var(--z-nav, 30)' }}
        >
          H · Restore HUD
        </button>
      )}
      {searchOpen && <SearchModal />}
      {goldenRecordOpen && <GoldenRecordModal />}
      {shortcutsOpen && <ShortcutsModal onClose={() => setShortcutsOpen(false)} />}
      {process.env.NODE_ENV === 'development' && <FPSMonitor />}
      <main id="main-content" className="flex-1 w-full overflow-x-clip">
        <PageTransition>{children}</PageTransition>
      </main>
    </>
  );
}
