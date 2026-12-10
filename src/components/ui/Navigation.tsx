'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useStore, type PlanetSlug } from '@/stores/useStore';
import { PLANET_NAV_ITEMS as planets } from '@/lib/constants';
import { IconSearch, IconClose } from './Icons';
import OrbitalisWordmark from './OrbitalisWordmark';

const MenuOverlay = dynamic(() => import('./MenuOverlay'), { ssr: false });

export default function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const currentPlanet = useStore((s) => s.currentPlanet);
  const menuOpen = useStore((s) => s.menuOpen);
  const unitSystem = useStore((s) => s.unitSystem);
  const toggleMenu = useStore((s) => s.toggleMenu);
  const toggleSearch = useStore((s) => s.toggleSearch);
  const toggleUnitSystem = useStore((s) => s.toggleUnitSystem);
  const setCurrentPlanet = useStore((s) => s.setCurrentPlanet);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  const isExploreRoute = pathname === '/explore';
  const showDotNav = pathname === '/' || isExploreRoute || pathname.startsWith('/planet/');

  const handleDotClick = (slug: PlanetSlug) => {
    setCurrentPlanet(slug);
    if (pathname === '/') {
      window.dispatchEvent(new CustomEvent('scale:scrollTo', { detail: { id: `planet-${slug}` } }));
    } else if (pathname.startsWith('/planet/')) {
      router.push(`/planet/${slug}`);
    }
  };

  const handleSwitchMode = () => {
    if (isExploreRoute) {
      router.push(`/#planet-${currentPlanet}`);
    } else {
      router.push('/explore');
    }
  };

  return (
    <>
      <header className="contents">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 h-24 bg-gradient-to-b from-[#05060A]/92 via-[#05060A]/55 to-transparent transition-opacity duration-300"
          style={{ zIndex: 'calc(var(--z-nav, 30) - 1)', opacity: scrolled || isExploreRoute ? 1 : 0 }}
        />
        <Link
          href="/"
          className="fixed top-4 left-3 sm:left-8 pointer-events-auto bg-[#0B0D14]/78 backdrop-blur-xl border border-white/12 px-2.5 sm:px-3.5 rounded-full min-h-[44px] flex items-center"
          style={{ zIndex: 'var(--z-nav, 30)' }}
          aria-label="Orbitalis home"
        >
          <OrbitalisWordmark variant="nav" />
        </Link>

        {showDotNav && (
          <nav
            className="fixed top-4 left-1/2 -translate-x-1/2 pointer-events-auto hidden lg:flex items-center gap-2.5 bg-[#0B0D14]/78 backdrop-blur-xl border border-white/12 px-4 py-2 rounded-full"
            style={{ zIndex: 'var(--z-nav, 30)' }}
            aria-label="Planet quick jump"
          >
            {planets.map((p) => {
              const active = currentPlanet === p.slug;
              return (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => handleDotClick(p.slug as PlanetSlug)}
                  className="group relative w-6 h-6 flex items-center justify-center rounded-full"
                  aria-label={`Jump to ${p.name}`}
                >
                  <span
                    className="block rounded-full transition-transform duration-300"
                    style={{
                      width: active ? 10 : 6,
                      height: active ? 10 : 6,
                      background: active ? p.color : 'rgba(241,242,244,0.3)',
                      boxShadow: active ? `0 0 10px ${p.color}` : 'none',
                    }}
                  />
                  <span className="pointer-events-none absolute top-full mt-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-sm px-2 py-0.5 rounded bg-[#0B0D14] text-[#F1F2F4] whitespace-nowrap">
                    {p.name}
                  </span>
                </button>
              );
            })}
          </nav>
        )}

        <div
          className="fixed top-4 right-3 sm:right-8 pointer-events-auto flex items-center gap-1.5 sm:gap-2"
          style={{ zIndex: 'var(--z-nav, 30)' }}
        >
          <button
            type="button"
            onClick={toggleUnitSystem}
            className="bg-[#0B0D14]/78 backdrop-blur-xl border border-white/12 px-3 h-11 text-sm tabular-nums text-[var(--color-muted)] hover:text-[#F1F2F4] transition-colors rounded-full hidden sm:inline-flex items-center"
            aria-label={`Switch to ${unitSystem === 'metric' ? 'imperial' : 'metric'} units`}
            title="Toggle km / mi"
          >
            {unitSystem === 'metric' ? 'km · °C' : 'mi · °F'}
          </button>

          <button
            type="button"
            onClick={toggleSearch}
            className="bg-[#0B0D14]/78 backdrop-blur-xl border border-white/12 w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/15 transition-colors"
            aria-label="Search (press / or Cmd+K)"
            title="Search (/ or Cmd+K)"
          >
            <IconSearch size={16} />
          </button>

          <button
            type="button"
            onClick={handleSwitchMode}
            className="btn-pill border border-white/12 !px-3.5 sm:!px-5 text-xs sm:text-sm whitespace-nowrap"
          >
            {isExploreRoute ? (
              <>
                <span className="hidden sm:inline">Guided </span>Tour
              </>
            ) : (
              <>
                <span className="hidden sm:inline">Free </span>Explore
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleMenu}
            className="bg-[#0B0D14]/78 backdrop-blur-xl border border-white/12 w-11 h-11 flex flex-col items-center justify-center gap-1.5 rounded-full hover:bg-white/15 transition-colors"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? (
              <IconClose size={18} />
            ) : (
              <>
                <span className="block w-4 h-[1.5px] bg-current" />
                <span className="block w-4 h-[1.5px] bg-current" />
              </>
            )}
          </button>
        </div>
      </header>

      {menuOpen && <MenuOverlay />}
    </>
  );
}
