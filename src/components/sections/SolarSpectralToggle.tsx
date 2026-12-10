'use client';

import { useStore } from '@/stores/useStore';

export default function SolarSpectralToggle() {
  const mode = useStore((s) => s.heroSpectralMode);
  const setMode = useStore((s) => s.setHeroSpectralMode);
  const unitSystem = useStore((s) => s.unitSystem);

  const isEuv = mode === 'euv';

  return (
    <button
      type="button"
      onClick={() => setMode(isEuv ? 'visible' : 'euv')}
      className="hidden sm:inline-flex items-center gap-2 text-xs font-[family-name:var(--font-mono)] tabular-nums px-4 py-2 rounded-full bg-[#0B0D14]/78 backdrop-blur-xl border border-white/12 text-[#B8C0CC] hover:text-[#F1F2F4] hover:border-white/25 transition-all"
      aria-pressed={isEuv}
      title="Switch solar photosphere spectrum between visible white light and SDO 171 Å ultraviolet"
    >
      <span
        className="w-2 h-2 rounded-full"
        style={{ background: isEuv ? '#38BDF8' : '#FFB347' }}
      />
      <span>
        {isEuv
          ? 'SDO EUV · 171 Å Corona'
          : unitSystem === 'imperial'
            ? '5,778 K · c = 186,282 mi/s · 171 Å EUV'
            : '5,778 K · c = 299,792 km/s · 171 Å EUV'}
      </span>
    </button>
  );
}
