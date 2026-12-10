import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import beyondRaw from '@/data/beyond.json';
import SmallBodyDetailView from '@/components/sections/SmallBodyDetailView';
import JsonLdBreadcrumb from '@/components/seo/JsonLdBreadcrumb';

export function generateStaticParams() {
  return beyondRaw.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const body = beyondRaw.find((b) => b.slug === slug);
  if (!body) return { title: 'Small body not found' };

  return {
    title: `${body.name} — ${body.category}`,
    description: `${body.summary} Mean distance: ${body.distanceAU} AU.`,
    openGraph: {
      title: `${body.name} — Orbitalis`,
      description: body.summary,
    },
  };
}

export default async function SmallBodyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const idx = beyondRaw.findIndex((b) => b.slug === slug);
  if (idx === -1) notFound();

  const body = beyondRaw[idx];
  const prevBody = beyondRaw[(idx - 1 + beyondRaw.length) % beyondRaw.length];
  const nextBody = beyondRaw[(idx + 1) % beyondRaw.length];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: `${body.name} Small-Body Dossier — Orbitalis`,
    description: body.summary,
    creator: { '@type': 'Organization', name: 'NASA JPL / Orbitalis by Aryan Gaikwad' },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <JsonLdBreadcrumb
        items={[
          { name: 'Home', url: '/' },
          { name: body.name, url: `/body/${body.slug}` },
        ]}
      />
      <SmallBodyDetailView body={body} prevBody={prevBody} nextBody={nextBody} />
    </>
  );
}
