'use client';

import dynamic from 'next/dynamic';

const PaleBlueDotFinale = dynamic(() => import('./PaleBlueDotFinale'), {
  ssr: false,
  loading: () => (
    <section
      id="pale-blue-dot"
      className="relative min-h-[100dvh] flex items-center justify-center px-6 sm:px-12 py-24"
      aria-label="Pale Blue Dot finale"
    >
      <div className="orbital-panel max-w-6xl w-full p-8 text-center text-sm font-[family-name:var(--font-mono)] text-[#8A8F98]">
        Aligning Voyager 1 · 40.5 AU frame…
      </div>
    </section>
  ),
});

export default function DeferredFinale() {
  return <PaleBlueDotFinale />;
}
