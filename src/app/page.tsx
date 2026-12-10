import TourClientBridge from '@/components/sections/TourClientBridge';
import Hero from '@/components/sections/Hero';
import ScaleReveal from '@/components/sections/ScaleReveal';
import PlanetJourney, { type JourneyPlanetSummary } from '@/components/sections/PlanetJourney';
import LightTravelBeam from '@/components/sections/DeferredLightBeam';
import BeyondSection from '@/components/sections/BeyondSection';
import PaleBlueDotFinale from '@/components/sections/DeferredFinale';
import Footer from '@/components/sections/Footer';
import { getPlanets } from '@/lib/data/planets';

export default function HomePage() {
  const journeyPlanets: JourneyPlanetSummary[] = getPlanets().map((p) => ({
    slug: p.slug,
    name: p.name,
    order: p.order,
    color: p.color,
    overview: p.overview,
    distanceFromSunKm: p.distanceFromSunKm,
    semiMajorAxisAU: p.semiMajorAxisAU,
    meanTempC: p.meanTempC,
    rotationHours: p.rotationHours,
    moonCount: p.moonCount,
    fallbackImage: p.fallbackImage,
  }));

  return (
    <>
      <TourClientBridge />
      <div
        id="guided-tour-root"
        className="relative"
        style={{ zIndex: 'var(--z-overlay, 10)' }}
      >
        <Hero />
        <ScaleReveal />
        <PlanetJourney planets={journeyPlanets} />
        <LightTravelBeam />
        <BeyondSection />
        <PaleBlueDotFinale />
        <Footer />
      </div>
    </>
  );
}
