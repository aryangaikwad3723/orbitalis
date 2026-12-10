import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Active Spacecraft & Live Telemetry — Orbitalis';

export default function MissionsOGImage() {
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
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 20, letterSpacing: 6, color: '#8A8F98' }}>
          ORBITALIS · MISSIONS &amp; LIVE TELEMETRY
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 780 }}>
          <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 0.96 }}>
            Robots in the void.
          </div>
          <div style={{ fontSize: 28, color: '#FFB347' }}>
            Voyager 1 at 166 AU · JWST · Parker Solar · Live NOAA &amp; JPL Feeds
          </div>
        </div>
        <div style={{ fontSize: 20, color: '#8A8F98' }}>
          Deep Space Network · ISS Orbit · Mars Curiosity Weather
        </div>
      </div>
    ),
    { ...size },
  );
}
