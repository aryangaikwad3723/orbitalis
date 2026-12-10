'use client';

import { useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';

const ProbeHUD = dynamic(() => import('@/components/ui/ProbeHUD'), { ssr: false });
const PlanetReticleOverlay = dynamic(() => import('@/components/ui/PlanetReticleOverlay'), { ssr: false });

const JourneyScene = dynamic(() => import('@/components/scene/JourneyScene'), {
  ssr: false,
});
const JourneyScrollDriver = dynamic(
  () => import('@/components/sections/JourneyScrollDriver'),
  { ssr: false },
);

const emptySubscribe = () => () => {};

export default function TourClientBridge() {
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  return (
    <>
      <ProbeHUD />
      <PlanetReticleOverlay />
      {hydrated && (
        <>
          <JourneyScrollDriver />
          <JourneyScene />
        </>
      )}
    </>
  );
}
