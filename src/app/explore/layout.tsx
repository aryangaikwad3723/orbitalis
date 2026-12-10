import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import JsonLdBreadcrumb from '@/components/seo/JsonLdBreadcrumb';

export const metadata: Metadata = {
  title: 'Free Explore 3D',
  description:
    'Interactive J2000 3D Solar System explorer with live spacecraft trajectories, natural satellites, dual-tail comets, Kuiper Belt, and speed-of-light measurement.',
};

export default function ExploreLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <JsonLdBreadcrumb
        items={[
          { name: 'Guided Tour', url: '/' },
          { name: 'Free Explore 3D', url: '/explore' },
        ]}
      />
      {children}
    </>
  );
}
