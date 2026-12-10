import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  getPlanets,
  getPlanetBySlug,
  getMoonsByPlanet,
  getMissions,
  getPrevPlanet,
  getNextPlanet,
} from '@/lib/data';
import PlanetDetailView from '@/components/sections/PlanetDetailView';
import JsonLdBreadcrumb from '@/components/seo/JsonLdBreadcrumb';

export function generateStaticParams() {
  return getPlanets().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const planet = getPlanetBySlug(slug);
  if (!planet) return { title: 'World not found' };

  return {
    title: planet.name,
    description: `${planet.overview} Distance: ${planet.semiMajorAxisAU} AU. Gravity: ${planet.gravity} m/s².`,
    openGraph: {
      title: `${planet.name} — Orbitalis`,
      description: planet.overview,
    },
  };
}

export default async function PlanetDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const planet = getPlanetBySlug(slug);
  if (!planet) notFound();

  const moons = getMoonsByPlanet(planet.slug);
  const relatedMissions = getMissions().filter(
    (m) =>
      m.target.toLowerCase().includes(planet.name.toLowerCase()) ||
      m.description.toLowerCase().includes(planet.name.toLowerCase()),
  );
  const prevPlanet = getPrevPlanet(planet.slug);
  const nextPlanet = getNextPlanet(planet.slug);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: `${planet.name} Planetary Fact Sheet — Orbitalis`,
    description: planet.overview,
    creator: { '@type': 'Organization', name: 'NASA NSSDC / Orbitalis by Aryan Gaikwad' },
    dateModified: planet.lastUpdated,
  };

  return (
    <>
      <JsonLdBreadcrumb
        items={[
          { name: 'Guided Tour', url: '/' },
          { name: planet.name, url: `/planet/${planet.slug}` },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PlanetDetailView
        planet={planet}
        moons={moons}
        missions={relatedMissions}
        prevPlanet={prevPlanet}
        nextPlanet={nextPlanet}
      />
    </>
  );
}
