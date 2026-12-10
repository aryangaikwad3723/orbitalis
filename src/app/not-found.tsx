import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center px-6 text-center">
      <div className="orbital-panel max-w-xl w-full p-8 sm:p-12 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none -top-20 -right-16 absolute w-56 h-56 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #FFB347, transparent 70%)' }}
        />
        <p className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.2em] text-[#FFB347]">
          404 · Beyond the Heliopause
        </p>
        <h1
          className="mt-4 font-[family-name:var(--font-display)] font-bold leading-none"
          style={{ fontSize: 'clamp(2.75rem, 7vw, 5.25rem)' }}
        >
          Lost in space.
        </h1>
        <p className="mt-5 text-[var(--color-muted)] max-w-md mx-auto">
          No known world orbits at these coordinates. Return inward toward the Sun or jump straight into the 3D map.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-pill btn-pill--accent">
            Return to the Sun
          </Link>
          <Link href="/explore" className="btn-pill">
            Free Explore 3D
          </Link>
        </div>
      </div>
    </div>
  );
}
