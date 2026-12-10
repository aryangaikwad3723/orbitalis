'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { LazyMotion, domAnimation, m, AnimatePresence } from 'framer-motion';
import { useStore } from '@/stores/useStore';
import { getPlanets, getAllMoons, getMissions } from '@/lib/data';
import beyondRaw from '@/data/beyond.json';
import { useFocusTrap } from '@/lib/hooks/useFocusTrap';
import { soundEngine } from '@/lib/audio/soundEngine';
import { IconSearch, IconClose, IconArrowRight } from './Icons';

type SearchCategory = 'all' | 'world' | 'moon' | 'mission';

interface SearchEntry {
  title: string;
  subtitle: string;
  href: string;
  color: string;
  kind: Exclude<SearchCategory, 'all'> | 'tool';
}

const CATEGORIES: { id: SearchCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'world', label: 'Worlds' },
  { id: 'moon', label: 'Moons' },
  { id: 'mission', label: 'Missions' },
];

export default function SearchModal() {
  const searchOpen = useStore((s) => s.searchOpen);
  const setSearchOpen = useStore((s) => s.setSearchOpen);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategory>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const entries = useMemo<SearchEntry[]>(() => {
    const planets = getPlanets().map((p) => ({
      title: p.name,
      subtitle: `Planet · ${p.semiMajorAxisAU} AU from Sun`,
      href: `/planet/${p.slug}`,
      color: p.color,
      kind: 'world' as const,
    }));
    const moons = getAllMoons().map((m) => ({
      title: m.name,
      subtitle: `Moon of ${m.planetSlug.charAt(0).toUpperCase() + m.planetSlug.slice(1)}`,
      href: `/planet/${m.planetSlug}?moon=${m.slug}`,
      color: '#B8C1D1',
      kind: 'moon' as const,
    }));
    const missions = getMissions().map((ms) => ({
      title: ms.name,
      subtitle: `${ms.agency} · ${ms.target}`,
      href: `/missions#${ms.slug}`,
      color: '#FFB347',
      kind: 'mission' as const,
    }));
    const beyond = beyondRaw.map((b) => ({
      title: b.name,
      subtitle: `${b.category} · 3D Dossier`,
      href: `/body/${b.slug}`,
      color: b.color,
      kind: 'world' as const,
    }));
    const pages: SearchEntry[] = [
      { title: 'Free Explore (3D Map)', subtitle: 'Live JPL positions & scale modes', href: '/explore', color: '#FFB347', kind: 'tool' },
      { title: 'Compare & Birthday Sky', subtitle: 'Gravity, age, weight & birth date map', href: '/compare', color: '#6B93D6', kind: 'tool' },
      { title: 'Missions Timeline', subtitle: 'Voyager, JWST & spacecraft tracker', href: '/missions', color: '#C1440E', kind: 'tool' },
      { title: 'Satellites, Shuttles, Meteors & Asteroids', subtitle: 'Live CelesTrak TLE, JPL Fireballs & Sentry', href: '/missions#live-catalog', color: '#7DD3FC', kind: 'tool' },
      { title: 'Solar System Quiz', subtitle: '8 sourced questions on scale', href: '/quiz', color: '#E4D191', kind: 'tool' },
      { title: 'Sources & Credits', subtitle: 'NASA, JPL & Solar System Scope', href: '/about', color: '#8A8F98', kind: 'tool' },
    ];
    return [...planets, ...pages, ...moons, ...missions, ...beyond];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const byCat = category === 'all' ? entries : entries.filter((e) => e.kind === category);
    if (!q) return byCat.slice(0, 10);
    const local = byCat
      .filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.subtitle.toLowerCase().includes(q),
      )
      .slice(0, 9);
    const encoded = encodeURIComponent(query.trim());
    return [
      ...local,
      {
        title: `Search "${query.trim()}" in Live Space Catalog`,
        subtitle: 'CelesTrak Satellites & JPL Asteroids / SBDB',
        href: `/missions?tab=asteroids&q=${encoded}#live-catalog`,
        color: '#7DD3FC',
        kind: 'mission' as const,
      },
    ];
  }, [entries, query, category]);

  const safeIndex = Math.min(activeIndex, Math.max(0, filtered.length - 1));
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(searchOpen, dialogRef);

  useEffect(() => {
    if (searchOpen) {
      const id = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(id);
    }
  }, [searchOpen]);

  const navigate = (href: string) => {
    if (
      href.startsWith('/planet/') &&
      typeof window !== 'undefined' &&
      !window.location.pathname.startsWith('/planet/')
    ) {
      useStore
        .getState()
        .setReturnHref(`${window.location.pathname}${window.location.search}`);
    }
    setQuery('');
    setCategory('all');
    setActiveIndex(0);
    setSearchOpen(false);
    router.push(href);
  };

  return (
    <LazyMotion features={domAnimation}>
      <AnimatePresence>
      {searchOpen && (
        <m.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Quick jump search"
          className="fixed inset-0 flex items-start justify-center pt-[14vh] px-4 bg-[#05060A]/80 backdrop-blur-xl"
          style={{ zIndex: 'var(--z-modal, 50)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSearchOpen(false)}
        >
          <m.div
            className="orbital-panel w-full max-w-xl p-5"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 pb-3 border-b border-white/10">
              <IconSearch className="text-[var(--color-muted)] shrink-0" />
              <label htmlFor="orbitalis-quick-search" className="sr-only">
                Search planets, moons, missions, or pages
              </label>
              <input
                ref={inputRef}
                id="orbitalis-quick-search"
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown' && filtered.length > 0) {
                    e.preventDefault();
                    setActiveIndex((prev) => (prev + 1) % filtered.length);
                    soundEngine.playHoverChime();
                    return;
                  }
                  if (e.key === 'ArrowUp' && filtered.length > 0) {
                    e.preventDefault();
                    setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
                    soundEngine.playHoverChime();
                    return;
                  }
                  if (e.key === 'Enter' && filtered[safeIndex]) {
                    navigate(filtered[safeIndex].href);
                  }
                }}
                placeholder="Jump to a world, moon, mission, or tool…"
                className="w-full bg-transparent text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:outline-none text-base"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10"
                aria-label="Close search"
              >
                <IconClose />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter results by category">
              {CATEGORIES.map((cat) => {
                const active = cat.id === category;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCategory(cat.id);
                      setActiveIndex(0);
                    }}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      active
                        ? 'bg-[#FFB347] text-[#05060A] font-semibold'
                        : 'bg-white/[0.06] text-[var(--color-muted)] hover:text-[#F1F2F4]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <ul className="mt-3 max-h-[50vh] overflow-y-auto divide-y divide-white/5" role="listbox" aria-label="Search results">
              {filtered.length === 0 ? (
                <li className="py-8 text-center text-sm text-[var(--color-muted)]">
                  Nothing found in this orbit. Try Saturn, Europa, Voyager, or Compare.
                </li>
              ) : (
                filtered.map((item, idx) => {
                  const selected = idx === safeIndex;
                  return (
                    <li key={`${item.href}-${item.title}`} role="option" aria-selected={selected}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => navigate(item.href)}
                        className={`w-full flex items-center justify-between gap-4 py-3 px-2.5 rounded-lg transition-colors text-left min-h-[44px] ${
                          selected ? 'bg-white/12' : 'hover:bg-white/8'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ background: item.color }}
                          />
                          <span>
                            <span className="block text-sm font-medium text-[var(--color-text)]">
                              {item.title}
                            </span>
                            <span className="block text-sm text-[var(--color-muted)]">
                              {item.subtitle}
                            </span>
                          </span>
                        </span>
                        <IconArrowRight className={`shrink-0 transition-transform ${selected ? 'text-[#FFB347] translate-x-0.5' : 'text-[var(--color-muted)]'}`} />
                      </button>
                    </li>
                  );
                })
              )}
            </ul>

            <p className="mt-3 pt-3 border-t border-white/10 text-sm text-[var(--color-muted)] flex justify-between gap-4">
              <span>Press / or Ctrl+K · Arrows &amp; Enter</span>
              <span>Esc to close</span>
            </p>
          </m.div>
        </m.div>
      )}
      </AnimatePresence>
    </LazyMotion>
  );
}
