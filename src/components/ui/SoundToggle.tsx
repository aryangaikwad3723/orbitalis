'use client';

import { useEffect, useRef } from 'react';
import { useStore } from '@/stores/useStore';
import { soundEngine } from '@/lib/audio/soundEngine';

export default function SoundToggle() {
  const soundEnabled = useStore((s) => s.soundEnabled);
  const toggleSound = useStore((s) => s.toggleSound);
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!soundEnabled) return;
    let raf = 0;
    const tick = () => {
      if (barRef.current) {
        const lvl = soundEngine.getAudioLevel();
        barRef.current.style.transform = `scaleX(${(0.25 + lvl * 0.75).toFixed(3)})`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [soundEnabled]);

  return (
    <button
      type="button"
      onClick={toggleSound}
      className="bg-[#0B0D14]/82 backdrop-blur-xl border border-white/12 fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-6 w-11 h-11 flex items-center justify-center rounded-full transition-transform duration-150 hover:scale-105 hover:bg-white/15 active:scale-95"
      style={{ zIndex: 'var(--z-nav, 30)' }}
      aria-label={soundEnabled ? 'Mute ambient sound' : 'Enable ambient sound'}
      title={soundEnabled ? 'Mute sound' : 'Enable sound'}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        {soundEnabled ? (
          <>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </>
        ) : (
          <line x1="23" y1="9" x2="17" y2="15" />
        )}
      </svg>
      {soundEnabled && (
        <span
          ref={barRef}
          aria-hidden="true"
          className="absolute bottom-1.5 left-3 right-3 h-px bg-[#FFB347] origin-center transition-transform duration-75"
        />
      )}
    </button>
  );
}
