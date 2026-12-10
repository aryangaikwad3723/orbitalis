'use client';

import Link from 'next/link';

export default function PlanetError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center px-6 text-center bg-[#05060A] text-[#F1F2F4]">
      <p className="text-sm text-[#FFB347]">Planetary Observatory</p>
      <h1
        className="mt-3 font-[family-name:var(--font-display)] font-bold leading-none"
        style={{ fontSize: 'var(--text-section)' }}
      >
        World view interrupted.
      </h1>
      <p className="mt-4 text-base text-[var(--color-muted)] max-w-md">
        Retry rendering this planet or continue browsing across the Solar System tour.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-pill btn-pill--accent">
          Retry world view
        </button>
        <Link href="/compare" className="btn-pill">
          Compare Worlds
        </Link>
      </div>
    </div>
  );
}
