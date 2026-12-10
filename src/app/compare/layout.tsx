import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import JsonLdBreadcrumb from '@/components/seo/JsonLdBreadcrumb';

export const metadata: Metadata = {
  title: 'Compare Worlds & Birthday Sky',
  description:
    'Compare planet diameters, gravity, and temperatures against Earth, compute your weight across worlds, and generate your JPL Birthday Sky card.',
};

export default function CompareLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <JsonLdBreadcrumb
        items={[
          { name: 'Guided Tour', url: '/' },
          { name: 'Compare & Birthday Sky', url: '/compare' },
        ]}
      />
      {children}
    </>
  );
}
