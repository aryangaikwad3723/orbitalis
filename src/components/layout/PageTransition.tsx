'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from '@/stores/useStore';

const ROUTE_LABELS: Record<string, string> = {
  '/': '00 · GUIDED TOUR',
  '/explore': '01 · FREE EXPLORE 3D',
  '/compare': '02 · BIRTHDAY SKY',
  '/missions': '03 · ACTIVE MISSIONS',
  '/quiz': '04 · KNOWLEDGE QUIZ',
  '/about': '05 · SOURCES & PASSPORT',
};

export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reducedMotion = useStore((s) => s.reducedMotion);
  const prevPathRef = useRef(pathname);
  const [curtainPhase, setCurtainPhase] = useState<'idle' | 'show' | 'exit'>('idle');

  useEffect(() => {
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    if (reducedMotion) {
      queueMicrotask(() => setCurtainPhase('idle'));
      return;
    }

    let exitTimer = 0;
    let doneTimer = 0;
    const rafId = requestAnimationFrame(() => {
      setCurtainPhase('show');
      exitTimer = window.setTimeout(() => setCurtainPhase('exit'), 90);
      doneTimer = window.setTimeout(() => setCurtainPhase('idle'), 460);
    });

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [pathname, reducedMotion]);

  const label = pathname.startsWith('/planet/')
    ? `WORLD · ${pathname.replace('/planet/', '').toUpperCase()}`
    : (ROUTE_LABELS[pathname] ?? 'ORBITALIS · OBSERVATORY');

  return (
    <div key={pathname} className="relative animate-fade-in">
      {curtainPhase !== 'idle' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-[#05060A] flex items-center justify-center transition-[opacity,transform] duration-350 ease-[cubic-bezier(0.76,0,0.24,1)]"
          style={{
            zIndex: 'var(--z-modal, 50)',
            transformOrigin: 'top center',
            opacity: curtainPhase === 'exit' ? 0 : 0.92,
            transform: curtainPhase === 'exit' ? 'scaleY(0)' : 'scaleY(1)',
          }}
        >
          <span className="font-[family-name:var(--font-mono)] text-xs tracking-[0.22em] text-[#FFB347]">
            {label}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}
