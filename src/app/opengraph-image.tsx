import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Orbitalis — Interactive 3D Solar System Explorer';

export default function RootOGImage() {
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
            right: -120,
            top: 40,
            width: 560,
            height: 560,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 38% 38%, #FFF8E7, #FFB347 45%, #05060A 78%)',
            opacity: 0.92,
          }}
        />
        <div style={{ fontSize: 22, letterSpacing: 8, color: '#8A8F98' }}>
          ORBITALIS · INTERACTIVE 3D SOLAR SYSTEM
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 680 }}>
          <div style={{ fontSize: 112, fontWeight: 700, lineHeight: 0.94 }}>
            Our Solar System
          </div>
          <div style={{ fontSize: 30, color: '#FFB347' }}>
            From the Sun out to Voyager 1 · Real ephemeris &amp; live telemetry
          </div>
        </div>
        <div style={{ fontSize: 20, color: '#8A8F98' }}>
          JPL Horizons · NASA Stereo &amp; PDS · Sun to 166 AU
        </div>
      </div>
    ),
    { ...size },
  );
}
