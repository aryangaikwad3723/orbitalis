import type { MetadataRoute } from 'next';
import { getPlanets } from '@/lib/data';
import beyondRaw from '@/data/beyond.json';
import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ['', '/explore', '/compare', '/missions', '/quiz', '/about'].map(
    (route) => ({
      url: `${SITE_URL}${route}`,
      lastModified: new Date('2026-12-08'),
      changeFrequency: 'monthly' as const,
      priority: route === '' ? 1 : 0.8,
    }),
  );

  const planetRoutes = getPlanets().map((p) => ({
    url: `${SITE_URL}/planet/${p.slug}`,
    lastModified: new Date(p.lastUpdated),
    changeFrequency: 'monthly' as const,
    priority: 0.9,
  }));

  const bodyRoutes = beyondRaw.map((b) => ({
    url: `${SITE_URL}/body/${b.slug}`,
    lastModified: new Date('2026-12-08'),
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));

  return [...staticRoutes, ...planetRoutes, ...bodyRoutes];
}
