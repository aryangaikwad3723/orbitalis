import Link from 'next/link';
import beyondRaw from '@/data/beyond.json';
import { AU_KM } from '@/lib/constants';
import CosmicOdometer from '@/components/ui/CosmicOdometer';
import UnitDistance from '@/components/ui/UnitDistance';

export default function BeyondSection() {

  return (
    <section
      id="beyond"
      className="relative min-h-[100dvh] flex flex-col justify-center px-6 sm:px-12 py-24 sm:py-32"
      aria-label="Beyond the eight planets"
    >
      <div className="max-w-6xl w-full mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6" data-reveal="">
            <h2
              className="font-[family-name:var(--font-display)] font-bold leading-[1.02] tracking-[-0.02em] text-[#F1F2F4]"
              style={{ fontSize: 'var(--text-section)' }}
            >
              Beyond
              <br />
              Neptune.
            </h2>
            <p className="mt-5 text-[#F1F2F4]/85 max-w-md leading-relaxed">
              Where the ice begins. Past the eight major orbits stretch dwarf worlds, ancient comet reservoirs, and a quiet debris disk whose rocks barely see one another.
            </p>
            <div className="mt-4">
              <CosmicOdometer variant="voyager" />
            </div>
          </div>

          <figure className="lg:col-span-6 orbital-panel overflow-hidden group" data-reveal="">
            <div className="relative overflow-hidden">
              <div className="pointer-events-none absolute top-3 left-3 z-10 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#05060A]/80 backdrop-blur-md border border-white/15 text-[11px] font-[family-name:var(--font-mono)] tracking-wider uppercase text-[#F1F2F4]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D5C3B3]" aria-hidden="true" />
                New Horizons · 39.48 AU
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/pluto-new-horizons.jpg"
                alt="Pluto photographed in true colour by NASA New Horizons in 2015"
                width={800}
                height={600}
                decoding="async"
                className="w-full h-56 sm:h-64 object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
            </div>
            <figcaption className="px-5 py-3 text-xs font-[family-name:var(--font-mono)] text-[var(--color-muted)] flex items-center justify-between gap-2 border-t border-white/[0.08]">
              <span>Pluto · Tombaugh Regio</span>
              <span>NASA / JHUAPL / SwRI (PIA19952)</span>
            </figcaption>
          </figure>
        </div>

        {/* Aesthetic glassmorphic specimen cards with animated orbit rings & radial illumination */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {beyondRaw.map((body) => (
            <article
              key={body.slug}
              className="beyond-card orbital-panel p-5 sm:p-6 flex flex-col justify-between overflow-hidden group transition-all duration-300 hover:-translate-y-1.5 hover:border-white/25"
              data-reveal=""
            >
              {/* Soft planet-colored ambient glow in card corner */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full opacity-25 group-hover:opacity-60 transition-opacity duration-500 blur-2xl"
                style={{ background: body.color }}
              />

              <div className="relative">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-[10px] font-[family-name:var(--font-mono)] uppercase tracking-wider text-[#9CA3AF]">
                      {body.category.split('·')[0].trim()}
                    </span>
                    <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold text-[#F1F2F4] leading-tight group-hover:text-white transition-colors">
                      {body.name}
                    </h3>
                  </div>

                  {/* Miniature lit celestial orb with morphing orbital halo */}
                  <div className="relative w-12 h-12 shrink-0 flex items-center justify-center" aria-hidden="true">
                    <span
                      className="beyond-specimen-ring absolute inset-0 rounded-full border"
                      style={{ borderColor: `${body.color}66` }}
                    />
                    <span
                      className="w-7 h-7 rounded-full shadow-lg transition-transform duration-300 group-hover:scale-110"
                      style={{
                        background: `radial-gradient(circle at 32% 30%, #FFFFFFCC 0%, ${body.color} 48%, #090B11 94%)`,
                        boxShadow: `0 0 18px ${body.color}44`,
                      }}
                    />
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs font-[family-name:var(--font-mono)] tabular-nums">
                  <span className="text-[#FFB347]">{body.distanceAU} AU</span>
                  <span className="text-white/20">·</span>
                  <span className="text-[#B8C0CC]">
                    <UnitDistance km={body.distanceAU * AU_KM} />
                  </span>
                  <span className="text-white/20">·</span>
                  <span className="text-[#8A8F98]">{body.lightTimeHours}h light</span>
                </div>

                <p className="mt-3 text-sm text-[#F1F2F4]/85 leading-relaxed">
                  {body.summary}
                </p>

                <div
                  className="mt-3.5 rounded-r-lg bg-white/[0.03] border-l-2 pl-3 pr-2.5 py-2 text-xs text-[#9CA3AF] leading-relaxed"
                  style={{ borderColor: `${body.color}99` }}
                >
                  {body.fact}{' '}
                  <a
                    href={body.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-[#F1F2F4]/85 hover:text-[#FFB347] underline underline-offset-4 ml-1"
                  >
                    {body.source.label}
                  </a>
                </div>
              </div>

              <div className="relative mt-5 pt-3.5 border-t border-white/[0.08] flex flex-wrap items-center gap-2 text-xs font-medium">
                <Link
                  href={`/body/${body.slug}`}
                  className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-[#F1F2F4] border border-white/10 transition-colors"
                >
                  3D Dossier
                </Link>
                <Link
                  href={
                    body.slug === 'pluto'
                      ? '/explore?focus=pluto'
                      : body.slug === 'halley'
                        ? '/explore?focus=halley'
                        : body.slug === 'churyumov'
                          ? '/explore?focus=churyumov'
                          : body.slug === 'ceres'
                            ? '/explore?sstr=1'
                            : body.slug === 'vesta'
                              ? '/explore?sstr=4'
                              : body.slug === 'bennu'
                                ? '/explore?sstr=101955'
                                : '/explore?focus=neptune'
                  }
                  className="px-3 py-1.5 rounded-full bg-[#FFB347]/15 hover:bg-[#FFB347]/28 text-[#FFB347] border border-[#FFB347]/30 transition-colors"
                >
                  Plot in 3D →
                </Link>
                {(body.slug === 'ceres' ||
                  body.slug === 'vesta' ||
                  body.slug === 'bennu' ||
                  body.slug === 'halley') && (
                  <Link
                    href={`/missions?tab=asteroids&q=${encodeURIComponent(
                      body.slug === 'bennu'
                        ? '101955'
                        : body.slug === 'ceres'
                          ? '1'
                          : body.slug === 'vesta'
                            ? '4'
                            : '1P',
                    )}#live-catalog`}
                    className="px-3 py-1.5 rounded-full bg-[#7DD3FC]/12 hover:bg-[#7DD3FC]/25 text-[#7DD3FC] border border-[#7DD3FC]/25 transition-colors"
                  >
                    SBDB Orbit
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
