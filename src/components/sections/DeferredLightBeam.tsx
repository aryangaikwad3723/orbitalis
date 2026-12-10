'use client';

import dynamic from 'next/dynamic';

const LightTravelBeam = dynamic(() => import('./LightTravelBeam'), {
  ssr: false,
  loading: () => (
    <section
      id="light-travel"
      className="relative min-h-[100dvh] flex items-center justify-center px-6 sm:px-12 py-28 sm:py-36"
      aria-label="Speed of light travel beam"
    >
      <div className="orbital-panel max-w-6xl w-full p-8 text-center text-sm font-[family-name:var(--font-mono)] text-[#8A8F98]">
        Calibrating live photon wavefront observatory…
      </div>
    </section>
  ),
});

export default function DeferredLightBeam() {
  return <LightTravelBeam />;
}
