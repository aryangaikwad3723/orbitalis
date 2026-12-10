'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/stores/useStore';
import { soundEngine } from '@/lib/audio/soundEngine';
import CosmicOdometer from '@/components/ui/CosmicOdometer';

/**
 * SIGNATURE MOMENT #5: Pale Blue Dot finale
 * From Voyager 1's 40.5 AU distance, Earth shrinks to less than a single pixel.
 */
export default function PaleBlueDotFinale() {
  const [zoomed, setZoomed] = useState(false);
  const [viewMode, setViewMode] = useState<'archival' | 'live3d'>('archival');
  const setGoldenRecordOpen = useStore((s) => s.setGoldenRecordOpen);
  const markExtraExplored = useStore((s) => s.markExtraExplored);
  const unitSystem = useStore((s) => s.unitSystem);

  return (
    <section
      id="pale-blue-dot"
      className="relative min-h-[115dvh] flex flex-col justify-center px-6 sm:px-12 py-36 sm:py-52"
      aria-label="Pale Blue Dot finale"
    >
      <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left interactive Voyager archival sunbeam plate / live 3D telephoto lens */}
        <div className="lg:col-span-6" data-reveal="">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0B0D14]/65 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#0B0D14]/90 border-b border-white/10">
              <div className="flex items-center gap-1 bg-white/5 rounded-full p-0.5" role="tablist" aria-label="Pale Blue Dot optical source">
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'archival'}
                  onClick={() => setViewMode('archival')}
                  className={`px-3 py-1 rounded-full text-xs transition-colors ${
                    viewMode === 'archival' ? 'bg-white/15 text-[#F1F2F4] font-medium' : 'text-[var(--color-muted)] hover:text-[#F1F2F4]'
                  }`}
                >
                  1990 JPL Frame
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'live3d'}
                  onClick={() => {
                    setViewMode('live3d');
                    markExtraExplored('pale-blue-dot');
                  }}
                  className={`px-3 py-1 rounded-full text-xs transition-colors ${
                    viewMode === 'live3d' ? 'bg-[#6B93D6]/30 text-[#92BFFF] font-medium' : 'text-[var(--color-muted)] hover:text-[#F1F2F4]'
                  }`}
                >
                  Live 3D Optics
                </button>
              </div>
              <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--color-muted)] tabular-nums">
                {viewMode === 'live3d' ? '1500 mm NAC · 0.12 px' : 'PIA00452'}
              </span>
            </div>

            <div className="relative aspect-[4/3] w-full overflow-hidden">
              {viewMode === 'archival' ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src="/images/pale-blue-dot.jpg"
                  alt="The Pale Blue Dot — Earth photographed by Voyager 1 from 6 billion kilometres away"
                  width={960}
                  height={720}
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transform: zoomed ? 'scale(3.6) translate(-6%, -1%)' : 'scale(1)',
                  }}
                />
              ) : (
                <div
                  className="w-full h-full relative transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transform: zoomed ? 'scale(2.4)' : 'scale(1)',
                  }}
                >
                  {/* Transparent aperture exposing the live 3D Voyager-to-Earth sunbeam behind */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 50%, transparent 28%, rgba(5,6,10,0.45) 80%, rgba(5,6,10,0.78) 100%)',
                    }}
                  />
                  {/* Corner optical framing brackets */}
                  <div aria-hidden="true" className="absolute inset-5 border border-white/15 pointer-events-none" />
                  <div
                    aria-hidden="true"
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#92BFFF] shadow-[0_0_16px_#6B93D6]"
                  />
                  <span className="absolute left-4 bottom-3 font-[family-name:var(--font-mono)] text-[11px] text-[#92BFFF]/90">
                    EARTH · 0.12 PX IN SUNBEAM
                  </span>
                </div>
              )}

              {/* Optical reticle overlay */}
              <svg
                aria-hidden="true"
                viewBox="0 0 80 80"
                className={`w-16 h-16 absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-all duration-700 ${
                  viewMode === 'live3d' ? 'left-1/2 top-1/2' : 'left-[56%] top-[48%]'
                }`}
                fill="none"
              >
                <circle cx="40" cy="40" r="22" stroke="#6B93D6" strokeOpacity="0.75" strokeWidth="1" />
                <line x1="8" y1="40" x2="18" y2="40" stroke="#6B93D6" strokeOpacity="0.55" strokeWidth="1" />
                <line x1="62" y1="40" x2="72" y2="40" stroke="#6B93D6" strokeOpacity="0.55" strokeWidth="1" />
                <circle cx="40" cy="40" r="1.5" fill="#92BFFF" />
              </svg>
            </div>

            <div className="p-4 flex flex-wrap items-center justify-between gap-3 bg-[#0B0D14]/95">
              <button
                type="button"
                onClick={() => {
                  setZoomed((z) => !z);
                  markExtraExplored('pale-blue-dot');
                }}
                className="btn-pill text-sm"
              >
                {zoomed ? 'Reset 40.5 AU view' : 'Locate 1px Earth'}
              </button>
              <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--color-muted)] tabular-nums">
                Voyager 1 · {unitSystem === 'imperial' ? '3.7 billion mi away' : '6 billion km away'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Carl Sagan reflection & Golden Record */}
        <div className="lg:col-span-6 mt-6 lg:mt-0" data-reveal="">
          <h2
            className="font-[family-name:var(--font-display)] font-bold leading-[1.02] tracking-[-0.02em] text-[#F1F2F4]"
            style={{ fontSize: 'var(--text-section)' }}
          >
            Look at that dot.
            <br />
            That&apos;s home.
          </h2>

          <p className="mt-6 text-base text-[#F1F2F4]/85 max-w-lg leading-relaxed">
            Look again at that dot. That&apos;s here. That&apos;s home. On February 14, 1990, Voyager 1 photographed Earth across 6 billion kilometres of void (NASA / JPL PIA00452) — our whole planet fit inside 0.12 of a pixel.
          </p>

          <div className="mt-4">
            <CosmicOdometer variant="earth" />
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/explore" className="btn-pill btn-pill--accent">
              Open Free Explore 3D
            </Link>
            <Link href="/compare" className="btn-pill">
              Your Birthday Sky
            </Link>
            <button
              type="button"
              onClick={() => {
                setGoldenRecordOpen(true);
                soundEngine.playGoldenRecordChord();
              }}
              className="btn-pill"
            >
              Play Golden Record
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
