import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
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
          borderRadius: 38,
        }}
      >
        <div
          style={{
            position: 'absolute',
            width: 128,
            height: 44,
            borderRadius: '50%',
            border: '4px solid rgba(255, 179, 71, 0.72)',
            transform: 'rotate(-22deg)',
          }}
        />
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 38% 36%, #FFF8E7, #FFB347 58%, #D97706 100%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: 34,
            top: 42,
            width: 12,
            height: 12,
            borderRadius: '50%',
            background: '#6B93D6',
          }}
        />
      </div>
    ),
    { ...size },
  );
}
