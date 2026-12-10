import Link from 'next/link';
import creditsJson from '@/../public/images/credits.json';
import JsonLdBreadcrumb from '@/components/seo/JsonLdBreadcrumb';
import ExpeditionPassport from '@/components/sections/ExpeditionPassport';
import { GITHUB_URL } from '@/lib/site';

export const metadata = {
  title: 'Credits & Sources',
  description: 'Planetary datasets, NASA imagery provenance, and orbital ephemeris sources for Orbitalis.',
};

export default function AboutPage() {
  return (
    <div className="min-h-[100dvh] pt-28 pb-24 px-6 sm:px-12 max-w-5xl mx-auto">
      <JsonLdBreadcrumb
        items={[
          { name: 'Guided Tour', url: '/' },
          { name: 'Credits & Sources', url: '/about' },
        ]}
      />
      <header className="mb-14">
        <h1
          className="font-[family-name:var(--font-display)] font-bold leading-[1.02] tracking-[-0.025em]"
          style={{ fontSize: 'var(--text-section)' }}
        >
          Sources, credits &amp; telemetry.
        </h1>
        <p className="mt-4 text-[var(--color-muted)] max-w-2xl">
          Every radius, gravity figure, orbital coordinate, and spacecraft photograph on Orbitalis is traced to public astronomical archives.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
        <section className="orbital-panel p-6 sm:p-7">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold mb-3">
            Orbital &amp; Physical Data
          </h2>
          <ul className="space-y-2.5 text-sm text-[#F1F2F4]/85">
            <li>
              <a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[#FFB347]">
                NASA NSSDC Planetary Fact Sheets
              </a>{' '}
              — radii, mass, gravity, rotation, temperatures, and atmospheres.
            </li>
            <li>
              <a href="https://ssd.jpl.nasa.gov/planets/approx_pos.html" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[#FFB347]">
                NASA JPL Solar System Dynamics (Table 1: J2000)
              </a>{' '}
              — Keplerian orbital elements and rates used for real-time positions and Birthday Sky.
            </li>
          </ul>
        </section>

        <section className="orbital-panel p-6 sm:p-7">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold mb-3">
            Planetary Textures &amp; Live Feeds
          </h2>
          <ul className="space-y-2.5 text-sm text-[#F1F2F4]/85">
            <li>
              <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[#FFB347]">
                Solar System Scope Textures (CC BY 4.0)
              </a>{' '}
              — 2K equirectangular planetary &amp; ring maps, downscaled to 1K on mobile.
            </li>
            <li>
              <a href="https://api.le-systeme-solaire.net/en/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[#FFB347]">
                Solar System OpenData (Le Système Solaire)
              </a>{' '}
              — live physical &amp; orbital body search API (`/api/bodies`).
            </li>
            <li>
              Zero-key live telemetry APIs: NOAA SWPC (Kp &amp; solar wind), NASA JPL SSD (SBDB, CAD &amp; Sentry Earth impact monitoring), NASA NeoWs, NASA Eyes Deep Space Network, DSCOVR EPIC, NASA APOD, Mars Curiosity REMS, CelesTrak / Ivan Stanojevic NORAD TLEs, WhereTheISS.at, Open Notify, ISRO spacecraft registry, Launch Library 2, and Spaceflight News API v4 (SNAPI).
            </li>
            <li>
              Solar Chromosphere Flare Footage &amp; Procedural 3D: &ldquo;Solar flare from Hinode in Ca II H line 2012-03-06&rdquo; by ISAS, JAXA, NAOJ, NASA, STFC, ESA, NSC (Public Domain via Wikimedia Commons). All 3D meshes, rings, particle belts, and SVG icons are procedural or original works; web fonts are self-hosted.
            </li>
          </ul>
        </section>
      </div>

      <section className="orbital-panel p-6 sm:p-8 mb-14">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold mb-6">
          NASA Public-Domain Spacecraft Imagery
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          {creditsJson.map((item) => (
            <div key={item.nasaId} className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] hover:border-white/20 transition-colors">
              <p className="text-sm font-medium text-[#FFB347] tabular-nums">{item.nasaId}</p>
              <p className="mt-1 font-medium text-[#F1F2F4]">{item.title}</p>
              <p className="mt-1 text-sm text-[var(--color-muted)]">{item.center} · {item.date}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
        <section id="disclaimer" className="orbital-panel p-6 sm:p-7 scroll-mt-24">
          <p className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#FFB347]">
            Educational Notice
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold mb-3">
            Free Educational Project &amp; Scale Clarification
          </h2>
          <p className="text-sm text-[#F1F2F4]/85 leading-relaxed">
            Orbitalis is a free, non-commercial educational experience built for public astronomy outreach. In the Guided Tour and Free Explore &ldquo;Visual&rdquo; mode, planetary diameters, orbital distances, and time-lapse speeds are simplified so worlds stay legible on screen; switch to &ldquo;True distance&rdquo; or &ldquo;True size&rdquo; in `/explore` (or the Optical Scale Bench on `/`) to inspect unscaled proportions.
          </p>
        </section>

        <section id="privacy" className="orbital-panel p-6 sm:p-7 scroll-mt-24">
          <p className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#7DD3FC]">
            Privacy &amp; Embeds Audit
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold mb-3">
            Zero Analytics Tracking or External Font CDNs
          </h2>
          <p className="text-sm text-[#F1F2F4]/85 leading-relaxed">
            This deployment runs zero third-party analytics scripts (no Google Analytics, ad pixels, or tracking cookies), and all fonts (`Space Grotesk`, `Instrument Serif`, `Plus Jakarta Sans`, `JetBrains Mono`) are self-hosted locally. Audio mute state, unit choice, quality tier, and Expedition Passport stamps stay locally inside your browser&apos;s `localStorage`. If privacy-friendly analytics are enabled later, a Privacy Policy will accompany them.
          </p>
        </section>
      </div>

      <ExpeditionPassport />

      <div className="orbital-panel p-6 sm:p-7 mb-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4ADE80]">
            Project Attribution
          </p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-lg font-bold text-[#F1F2F4]">
            Designed &amp; Developed by Aryan Gaikwad
          </p>
        </div>
        <a
          href={GITHUB_URL || 'https://github.com'}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-pill text-sm border border-white/14"
          title={GITHUB_URL ? 'Open source repository on GitHub' : 'Set NEXT_PUBLIC_GITHUB_URL to link directly to repository'}
        >
          GitHub Repository ↗
        </a>
      </div>

      <div className="flex flex-wrap gap-4">
        <Link href="/" className="btn-pill btn-pill--accent">Return to Guided Tour</Link>
        <Link href="/explore" className="btn-pill">Open Free Explore</Link>
      </div>
    </div>
  );
}
