import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Compare Worlds, Gravity Well & Birthday Sky — Orbitalis';

export default function CompareOGImage() {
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
            right: 90,
            top: 120,
            width: 340,
            height: 340,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 35%, #E8B872, #C88B3A 60%, #05060A 85%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: 60,
            top: 290,
            width: 34,
            height: 34,
            borderRadius: '50%',
            background: '#6B93D6',
          }}
        />
        <div style={{ fontSize: 20, letterSpacing: 6, color: '#8A8F98' }}>
          ORBITALIS · COMPARE &amp; BIRTHDAY SKY
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 640 }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 0.96 }}>
            Compare Worlds
          </div>
          <div style={{ fontSize: 28, color: '#FFB347' }}>
            True planet radii, escape-velocity wells &amp; 1850–2050 planetary charts
          </div>
        </div>
        <div style={{ fontSize: 20, color: '#8A8F98' }}>
          Proportional scaling · Gravity calculator · Shareable Birth Charts
        </div>
      </div>
    ),
    { ...size },
  );
}
