'use client';

import { useStore } from '@/stores/useStore';

export default function HeroSoundInvite() {
  const soundEnabled = useStore((s) => s.soundEnabled);
  const toggleSound = useStore((s) => s.toggleSound);

  return (
    <button
      type="button"
      onClick={toggleSound}
      className={`btn-pill text-xs font-[family-name:var(--font-mono)] tracking-wide border transition-all ${
        soundEnabled
          ? 'border-[#4ADE80]/40 bg-[#4ADE80]/10 text-[#F1F2F4] shadow-[0_0_24px_rgba(74,222,128,0.18)]'
          : 'border-[#FFB347]/35 bg-[#0B0D14]/75 hover:border-[#FFB347]/65 shadow-[0_0_24px_rgba(255,179,71,0.12)]'
      }`}
      aria-pressed={soundEnabled}
      title="Unlock procedural spatial soundscape and UI SFX"
    >
      <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
        {!soundEnabled && (
          <span className="scroll-beacon-pulse absolute inline-flex h-full w-full rounded-full bg-[#FFB347]" />
        )}
        <span
          className={`relative w-2 h-2 rounded-full ${
            soundEnabled ? 'bg-[#4ADE80] shadow-[0_0_8px_#4ADE80]' : 'bg-[#FFB347]'
          }`}
        />
      </span>
      {soundEnabled ? 'Sound · Spatial On' : 'Enter with sound'}
    </button>
  );
}
