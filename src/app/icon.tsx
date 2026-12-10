import { ImageResponse } from 'next/og';

export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#05060A',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          borderRadius: 112,
        }}
      >
        <div
          style={{
            position: 'absolute',
            width: 396,
            height: 124,
            borderRadius: '50%',
            border: '12px solid rgba(255, 179, 71, 0.78)',
            transform: 'rotate(-22deg)',
          }}
        />
        <div
          style={{
            width: 212,
            height: 212,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 42% 38%, #FFF8E7 0%, #FFB347 55%, #D97706 100%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: 98,
            top: 128,
            width: 28,
            height: 28,
            borderRadius: '50%',
            background: '#6B93D6',
          }}
        />
      </div>
    ),
    { ...size },
  );
}
