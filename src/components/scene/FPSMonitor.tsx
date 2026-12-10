'use client';

import { useEffect, useState } from 'react';
import { useStore } from '@/stores/useStore';

/**
 * Dev-only FPS & draw-call HUD (toggle with Shift+D). Zero 3D imports so it stays out of initial bundle.
 */
export default function FPSMonitor() {
  const fps = useStore((s) => s.activeFps);
  const drawCalls = useStore((s) => s.drawCalls);
  const qualityTier = useStore((s) => s.qualityTier);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key.toLowerCase() === 'd') {
        setVisible((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!visible) return null;

  return (
    <aside
      aria-label="Developer performance metrics"
      className="fixed top-20 left-4 sm:left-8 glass px-3 py-1.5 font-mono text-[11px] text-[#8A8F98] pointer-events-none tabular-nums hidden sm:flex items-center gap-3"
      style={{ zIndex: 'var(--z-nav, 30)' }}
    >
      <span>{fps} fps</span>
      <span>{drawCalls} calls</span>
      <span>{qualityTier}</span>
    </aside>
  );
}
