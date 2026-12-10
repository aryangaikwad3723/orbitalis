import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = '8-Question Solar System Quiz — Orbitalis';

export default function QuizOGImage() {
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
          ORBITALIS · SOLAR SYSTEM QUIZ
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 760 }}>
          <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 0.96 }}>
            8 Sourced Challenges
          </div>
          <div style={{ fontSize: 28, color: '#FFB347' }}>
            Test your intuition against verified NASA planetary fact sheets
          </div>
        </div>
        <div style={{ fontSize: 20, color: '#8A8F98' }}>
          Interactive visual scale proofs · Streak tracker · PNG result cards
        </div>
      </div>
    ),
    { ...size },
  );
}
