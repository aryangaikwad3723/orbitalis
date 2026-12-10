import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import JsonLdBreadcrumb from '@/components/seo/JsonLdBreadcrumb';

export const metadata: Metadata = {
  title: 'Active Spacecraft & Live Telemetry',
  description:
    'Track Voyager 1, Voyager 2, JWST, Juno, Parker Solar Probe, and live NOAA solar wind, NASA DSN dishes, and JPL close-approach asteroids.',
};

export default function MissionsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <JsonLdBreadcrumb
        items={[
          { name: 'Guided Tour', url: '/' },
          { name: 'Active Missions', url: '/missions' },
        ]}
      />
      {children}
    </>
  );
}
