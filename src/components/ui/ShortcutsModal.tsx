'use client';

import { useRef } from 'react';
import { useFocusTrap } from '@/lib/hooks/useFocusTrap';
import { IconClose } from './Icons';

const SHORTCUT_ITEMS = [
  { keys: ['/'], alt: ['Ctrl / Cmd', 'K'], label: 'Open global solar system search' },
  { keys: ['←', '→'], label: 'Switch active world & update ambient harmonic' },
  { keys: ['Space'], label: 'Toggle cinematic Auto-Cruise (Tour) or Pause time (Explore)' },
  { keys: ['H'], label: 'Toggle Zen Mode (hide all HUD chrome)' },
  { keys: ['?'], label: 'Toggle this keyboard navigation overlay' },
  { keys: ['Esc'], label: 'Dismiss active dialogs & restore HUD' },
  { keys: ['voyager'], label: 'Easter egg: Play the Golden Record transmission' },
];

export default function ShortcutsModal({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(true, ref);

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 sm:p-6 bg-[#05060A]/80 backdrop-blur-md animate-fade-in"
      style={{ zIndex: 'var(--z-modal, 50)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        className="orbital-panel max-w-lg w-full p-6 sm:p-8"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.18em] text-[#FFB347]">
              Navigation Controls
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-[#F1F2F4]">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/[0.08] hover:bg-white/[0.16] flex items-center justify-center transition-colors"
            aria-label="Close shortcuts dialog"
          >
            <IconClose size={16} />
          </button>
        </div>

        <ul className="mt-5 space-y-3 text-sm">
          {SHORTCUT_ITEMS.map((item) => (
            <li
              key={item.label}
              className="flex flex-wrap items-center justify-between gap-3 py-1.5 border-b border-white/[0.05] last:border-b-0"
            >
              <span className="text-[#D4D8E0]">{item.label}</span>
              <span className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-xs">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 rounded bg-white/[0.08] border border-white/15 text-[#F1F2F4]"
                  >
                    {k}
                  </kbd>
                ))}
                {item.alt && (
                  <>
                    <span className="text-[var(--color-muted)]">or</span>
                    {item.alt.map((k) => (
                      <kbd
                        key={k}
                        className="px-2 py-0.5 rounded bg-white/[0.08] border border-white/15 text-[#F1F2F4]"
                      >
                        {k}
                      </kbd>
                    ))}
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
