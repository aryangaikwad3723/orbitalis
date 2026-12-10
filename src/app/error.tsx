'use client';

import Link from 'next/link';
import { useStore } from '@/stores/useStore';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const toggleTextOnlyMode = useStore((s) => s.toggleTextOnlyMode);

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center px-6 text-center bg-[#05060A] text-[#F1F2F4]">
      <div className="orbital-panel max-w-xl w-full p-8 sm:p-12">
        <p className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.2em] text-[#FFB347]">
          Telemetry Interruption
        </p>
        <h1
          className="mt-3 font-[family-name:var(--font-display)] font-bold leading-none"
          style={{ fontSize: 'var(--text-section)' }}
        >
          View reset required.
        </h1>
        <p className="mt-4 text-base text-[var(--color-muted)] max-w-md mx-auto leading-relaxed">
          An unexpected rendering error interrupted this scene. Retry immediately or switch to archival text and photography mode.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn-pill btn-pill--accent">
            Retry scene
          </button>
          <button type="button" onClick={toggleTextOnlyMode} className="btn-pill">
            Switch to photo mode
          </button>
          <Link href="/" className="btn-pill">
            Return to Sun
          </Link>
        </div>
      </div>
    </div>
  );
}
