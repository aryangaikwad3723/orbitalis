import Link from 'next/link';
import OrbitalisWordmark from '@/components/ui/OrbitalisWordmark';
import { GITHUB_URL } from '@/lib/site';
import FooterControls from './FooterControls';

const FOOTER_DESTINATIONS = [
  { href: '/', label: 'Guided Tour', meta: '8 Worlds · Scroll', color: '#FFB347' },
  { href: '/explore', label: 'Free Explore 3D', meta: 'Real-time JPL Map', color: '#7DD3FC' },
  { href: '/compare', label: 'Compare & Sky', meta: '1850–2050 Chart', color: '#6B93D6' },
  { href: '/missions', label: 'Active Missions', meta: 'Live TLE & Asteroids', color: '#C1440E' },
  { href: '/quiz', label: 'Cosmic Quiz', meta: '8 Scale Proofs', color: '#E4D191' },
  { href: '/about', label: 'Credits & Passport', meta: 'NASA Provenance', color: '#B5A7A7' },
] as const;

const FOOTER_CREDITS = [
  ['Solar System OpenData', 'Open API', 'https://api.le-systeme-solaire.net/en/'],
  ['NASA JPL SSD', 'J2000 & SBDB', 'https://ssd.jpl.nasa.gov/planets/approx_pos.html'],
  ['CelesTrak & SNAPI', 'TLE & News', 'https://celestrak.org/'],
  ['Solar System Scope', 'CC BY 4.0', 'https://www.solarsystemscope.com/textures/'],
  ['NASA Image Archive', 'Public Domain', 'https://images.nasa.gov/'],
  ['ISAS / JAXA Hinode', 'EUV 171Å', 'https://commons.wikimedia.org/wiki/File:Solar_flare_from_Hinode_in_Ca_II_H_line_2012-03-06.webm'],
] as const;

export default function Footer() {
  const cutRadius = 'clamp(96px, 14.5vw, 210px)';
  const cutMask = `radial-gradient(circle at 84% 0%, transparent ${cutRadius}, #000 calc(${cutRadius} + 1.5px))`;

  return (
    <footer
      className="relative overflow-hidden px-6 sm:px-12 pt-32 sm:pt-36 pb-10"
      style={{ zIndex: 'var(--z-overlay, 10)' }}
    >
      {/* Sweeping upper-right semi-circle cutout backdrop letting the deep-space starfield peek through */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090D18]/96 via-[#06070D] to-[#040508]"
        style={{
          maskImage: cutMask,
          WebkitMaskImage: cutMask,
        }}
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FFB347]/45 to-transparent" />
      </div>

      {/* Luminous crescent rim + slow orbiting satellite track tracing the upper-right bay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-[84%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#FFB347]/55 shadow-[0_0_52px_rgba(255,179,71,0.22),inset_0_-12px_32px_rgba(56,189,248,0.16)]"
        style={{
          width: `calc(${cutRadius} * 2)`,
          height: `calc(${cutRadius} * 2)`,
        }}
      />
      <div
        aria-hidden="true"
        className="orbitalis-orbit-spin pointer-events-none absolute top-0 left-[84%] rounded-full border border-dashed border-[#7DD3FC]/25"
        style={{
          width: `calc(${cutRadius} * 2 + 46px)`,
          height: `calc(${cutRadius} * 2 + 46px)`,
          marginLeft: `calc(-1 * (${cutRadius} + 23px))`,
          marginTop: `calc(-1 * (${cutRadius} + 23px))`,
          animationDuration: '32s',
        }}
      >
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#7DD3FC] shadow-[0_0_10px_#7DD3FC]" />
      </div>

      {/* Soft ambient horizon aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-[32%] -translate-x-1/2 w-[520px] h-48 rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, #FFB347 0%, #38BDF8 45%, transparent 75%)' }}
      />

      {/* Top Editorial Bento Grid */}
      <div className="relative max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Brand & Closing Thesis */}
        <div className="lg:col-span-5">
          <OrbitalisWordmark variant="footer" />
          <p className="mt-4 font-[family-name:var(--font-serif)] italic text-2xl sm:text-3xl text-[#FFF0D6]/90 leading-snug max-w-md">
            Four billion kilometres of quiet, mapped.
          </p>
          <p className="mt-3 text-sm text-[#9CA3AF] max-w-sm leading-relaxed">
            Every radius, light-minute, and heliocentric arc is sourced directly from NASA NSSDC Fact Sheets and JPL Horizons J2000 ephemerides.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/explore"
              className="btn-pill btn-pill--accent text-sm shadow-[0_0_24px_rgba(255,179,71,0.22)]"
            >
              Free Explore 3D →
            </Link>
            <FooterControls />
          </div>
        </div>

        {/* Right 2x3 Destinations Bento + Telemetry Pill Strip */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.18em] text-[var(--color-muted)]">
              Explore Destinations
            </h3>
            <span className="hidden sm:inline font-[family-name:var(--font-mono)] text-[11px] text-[#7DD3FC]/80">
              40.5 AU · J2000 · SOL
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {FOOTER_DESTINATIONS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.09] bg-white/[0.025] hover:bg-white/[0.06] hover:border-white/25 p-4 transition-all duration-300 hover:-translate-y-0.5"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-8 -right-8 w-20 h-20 rounded-full opacity-0 group-hover:opacity-45 transition-opacity duration-500 blur-xl"
                  style={{ background: item.color }}
                />
                <div className="relative flex items-center justify-between gap-2">
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full transition-transform duration-300 group-hover:scale-125"
                    style={{ background: item.color, boxShadow: `0 0 8px ${item.color}66` }}
                  />
                  <span className="text-xs text-[var(--color-muted)] group-hover:text-[#F1F2F4] group-hover:translate-x-0.5 transition-all">
                    →
                  </span>
                </div>
                <span className="relative mt-2.5 block font-[family-name:var(--font-display)] text-sm font-semibold text-[#F1F2F4] group-hover:text-white">
                  {item.label}
                </span>
                <span className="relative mt-0.5 block font-[family-name:var(--font-mono)] text-[11px] text-[#8A8F98]">
                  {item.meta}
                </span>
              </Link>
            ))}
          </div>

          {/* Compact Telemetry & Source Badges */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#05060A]/70 backdrop-blur-md p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.16em] text-[var(--color-muted)] mr-1">
                API &amp; Media Credits
              </span>
              {FOOTER_CREDITS.map(([label, tag, href]) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] hover:border-white/20 text-xs text-[#D4D8E0] hover:text-[#FFB347] transition-all"
                >
                  <span>{label}</span>
                  <span className="font-[family-name:var(--font-mono)] text-[10px] text-[#7DD3FC]/80">
                    {tag}
                  </span>
                </a>
              ))}
            </div>
            <p className="text-[11px] text-[#8A8F98] leading-relaxed">
              Free educational astronomy project. Visual-mode planetary sizes, speeds, and scales are simplified for interactive visualization alongside JPL &amp; NSSDC data. Zero analytics tracking; self-hosted assets.{' '}
              <Link href="/about#disclaimer" className="text-[#D4D8E0] hover:text-[#FFB347] underline underline-offset-4">
                Full credits &amp; privacy
              </Link>
              .
            </p>
          </div>
        </div>
      </div>

      {/* Oversized Colophon Display Watermark */}
      <div
        aria-hidden="true"
        className="relative max-w-6xl w-full mx-auto mt-10 -mb-2 sm:-mb-5 select-none pointer-events-none overflow-hidden text-center"
      >
        <span
          className="block font-[family-name:var(--font-display)] font-bold tracking-[0.22em] uppercase text-transparent bg-clip-text bg-gradient-to-b from-white/[0.075] via-white/[0.025] to-transparent leading-[0.88]"
          style={{ fontSize: 'clamp(2.5rem, 11.5vw, 8.75rem)' }}
        >
          ORBITALIS
        </span>
      </div>

      {/* Signature Strip */}
      <div className="relative max-w-6xl w-full mx-auto pt-6 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-[var(--color-muted)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 text-[#B8C0CC]">
            <span className="w-2 h-2 rounded-full bg-[#4ADE80] animate-pulse" aria-hidden="true" />
            Designed &amp; Developed by Aryan Gaikwad
          </span>
          <a
            href={GITHUB_URL || 'https://github.com'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-xs font-[family-name:var(--font-mono)] text-[#F1F2F4] hover:text-[#FFB347] transition-colors"
            title={GITHUB_URL ? 'View source on GitHub' : 'Set NEXT_PUBLIC_GITHUB_URL to link directly to repository'}
          >
            GitHub ↗
          </a>
        </div>
        <span className="inline-flex flex-wrap items-center gap-2 font-[family-name:var(--font-mono)] text-xs">
          <span>Shortcuts:</span>
          <kbd className="px-2 py-0.5 rounded bg-white/[0.07] border border-white/12 text-[#F1F2F4]">/</kbd>
          <span>Search</span>
          <kbd className="px-2 py-0.5 rounded bg-white/[0.07] border border-white/12 text-[#F1F2F4]">←</kbd>
          <kbd className="px-2 py-0.5 rounded bg-white/[0.07] border border-white/12 text-[#F1F2F4]">→</kbd>
          <span>Worlds</span>
        </span>
      </div>
    </footer>
  );
}
