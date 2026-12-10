'use client';

import Link from 'next/link';
import { useStore } from '@/stores/useStore';

export default function ExploreError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const setNoWebGLFallback = useStore((s) => s.setNoWebGLFallback);

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center px-6 text-center bg-[#05060A] text-[#F1F2F4]">
      <p className="text-sm text-[#FFB347]">Free Explore 3D Recovery</p>
      <h1
        className="mt-3 font-[family-name:var(--font-display)] font-bold leading-none"
        style={{ fontSize: 'var(--text-section)' }}
      >
        Orbital canvas paused.
      </h1>
      <p className="mt-4 text-base text-[var(--color-muted)] max-w-md">
        Your browser GPU context reset cleanly. Reload the ephemeris canvas or view the full heliocentric coordinates table.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-pill btn-pill--accent">
          Reload 3D map
        </button>
        <button
          type="button"
          onClick={() => {
            setNoWebGLFallback(true);
            reset();
          }}
          className="btn-pill"
        >
          Open table view
        </button>
        <Link href="/" className="btn-pill">
          Guided Tour
        </Link>
      </div>
    </div>
  );
}
