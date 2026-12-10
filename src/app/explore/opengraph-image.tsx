import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Free Explore 3D — Live JPL Ephemeris Sandbox';

export default function ExploreOGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#05060A',
          color: '#F1F2F4',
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
            right: 80,
            top: 95,
            width: 440,
            height: 440,
            borderRadius: '50%',
            border: '2px solid rgba(255, 179, 71, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: 240,
              height: 240,
              borderRadius: '50%',
              border: '2px solid rgba(107, 147, 214, 0.55)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: 'radial-gradient(circle, #FFF8E7, #FFB347)',
              }}
            />
          </div>
        </div>
        <div style={{ fontSize: 20, letterSpacing: 6, color: '#8A8F98' }}>
          ORBITALIS · FREE EXPLORE SANDBOX
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 620 }}>
          <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 0.96 }}>
            Free Explore 3D
          </div>
          <div style={{ fontSize: 28, color: '#FFB347' }}>
            Hohmann transfers, light-speed ping &amp; time-lapse from 1950–2050
          </div>
        </div>
        <div style={{ fontSize: 20, color: '#8A8F98' }}>
          Real orbital mechanics · Kuiper Belt · Spacecraft trajectories
        </div>
      </div>
    ),
    { ...size },
  );
}
