import { ImageResponse } from 'next/og';
import { getPlanetBySlug, getPlanets } from '@/lib/data';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export function generateStaticParams() {
  return getPlanets().map((p) => ({ slug: p.slug }));
}

export default async function OGImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const planet = getPlanetBySlug(slug);
  const name = planet?.name ?? 'Solar System';
  const color = planet?.color ?? '#FFB347';
  const sub = planet
    ? `${planet.semiMajorAxisAU} AU from Sun · ${planet.moonCount} moons · ${planet.meanTempC}°C`
    : 'A journey through our Solar System';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#05060A',
          color: '#F2F2EE',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          position: 'relative',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: -80,
            top: 90,
            width: 460,
            height: 460,
            borderRadius: '50%',
            background: `radial-gradient(circle at 35% 35%, ${color}, #05060A 75%)`,
            opacity: 0.9,
          }}
        />
        <div style={{ fontSize: 20, letterSpacing: 6, color: '#8A8F98' }}>
          ORBITALIS · SOLAR SYSTEM
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 108, fontWeight: 700, lineHeight: 1 }}>
            {name}
          </div>
          <div style={{ fontSize: 28, color: '#FFB347' }}>{sub}</div>
        </div>
        <div style={{ fontSize: 20, color: '#8A8F98' }}>
          NASA NSSDC &amp; JPL Ephemeris Data
        </div>
      </div>
    ),
    { ...size },
  );
}
