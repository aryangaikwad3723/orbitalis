'use client';

interface OrbitalisWordmarkProps {
  variant?: 'nav' | 'hero' | 'footer';
  className?: string;
}

const LETTERS = ['O', 'r', 'b', 'i', 't', 'a', 'l', 'i', 's'];

function OrbitalMorphEmblem({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      <circle
        cx="18"
        cy="18"
        r="12"
        stroke="rgba(255, 179, 71, 0.38)"
        strokeWidth="1.1"
        strokeDasharray="4 3"
        className="orbitalis-glyph-outer"
      />
      <circle
        cx="18"
        cy="18"
        r="13.5"
        stroke="rgba(125, 211, 252, 0.58)"
        strokeWidth="1.2"
        strokeDasharray="32 14"
        className="orbitalis-glyph-inner"
      />
      <circle cx="18" cy="18" r="2.7" fill="#FFB347" />
      <g className="orbitalis-orbit-spin">
        <circle cx="30" cy="18" r="1.7" fill="#FFF8E7" />
      </g>
    </svg>
  );
}

export default function OrbitalisWordmark({
  variant = 'nav',
  className = '',
}: OrbitalisWordmarkProps) {
  if (variant === 'hero') {
    return (
      <div
        className={`orbitalis-brand inline-flex flex-col items-center gap-1.5 select-none ${className}`}
      >
        <div className="inline-flex items-center gap-3">
          <OrbitalMorphEmblem size={30} />
          <span
            className="font-[family-name:var(--font-serif)] italic font-normal leading-none tracking-[0.03em] transition-[letter-spacing] duration-500"
            style={{ fontSize: 'clamp(2.1rem, 4.4vw, 3.25rem)' }}
          >
            {LETTERS.map((ch, idx) => (
              <span
                key={`${ch}-${idx}`}
                className="orbitalis-char orbitalis-text-gradient px-[0.04em] -mx-[0.03em]"
                style={{
                  animationDelay: `${idx * 45}ms`,
                  backgroundPosition: `${idx * 12}% 50%`,
                }}
              >
                {ch}
              </span>
            ))}
          </span>
        </div>
      </div>
    );
  }

  const isFooter = variant === 'footer';

  return (
    <span
      className={`orbitalis-brand inline-flex items-center ${
        isFooter ? 'gap-2.5' : 'gap-1.5 sm:gap-2.5'
      } select-none ${className}`}
    >
      <OrbitalMorphEmblem size={isFooter ? 28 : 20} />
      <span
        className={`font-[family-name:var(--font-serif)] italic font-normal leading-none tracking-[0.02em] transition-[letter-spacing] duration-500 orbitalis-text-gradient ${
          isFooter ? 'text-3xl sm:text-4xl' : 'text-[21px] sm:text-[26px]'
        }`}
      >
        Orbitalis
      </span>
    </span>
  );
}
