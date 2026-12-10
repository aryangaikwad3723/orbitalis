'use client';

import { useRef, useEffect, useState } from 'react';
import { useStore } from '@/stores/useStore';
import { useIsMobile } from '@/lib/hooks/useIsMobile';

const CURSOR_SIZE = 16;
const CURSOR_GROW = 64;
const CURSOR_LINK = 28;

type CursorLabel = '' | 'Explore' | 'Drag' | 'View' | 'Play' | 'Inspect';

let _setCursorLabel: ((label: CursorLabel) => void) | null = null;

export function setCursorLabel(label: CursorLabel) {
  _setCursorLabel?.(label);
}

export default function CustomCursor() {
  const isMobile = useIsMobile();
  const reducedMotion = useStore((s) => s.reducedMotion);
  const [label, setLabel] = useState<CursorLabel>('');
  const [hoverInteractive, setHoverInteractive] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [visible, setVisible] = useState(false);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const posRef = useRef({ x: -100, y: -100 });
  const mouseRef = useRef({ x: -100, y: -100 });
  const magnetRef = useRef({ x: 0, y: 0 });
  const sizeRef = useRef(CURSOR_SIZE);
  const rafRef = useRef(0);

  const isExpanded = label !== '';
  const size = isExpanded ? CURSOR_GROW : hoverInteractive ? CURSOR_LINK : CURSOR_SIZE;

  useEffect(() => {
    sizeRef.current = size;
  }, [size]);

  useEffect(() => {
    _setCursorLabel = setLabel;
    return () => {
      _setCursorLabel = null;
    };
  }, []);

  useEffect(() => {
    if (isMobile || reducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      setVisible((v) => (v ? v : true));

      const target = e.target as HTMLElement | null;
      const customEl = target?.closest<HTMLElement>('[data-cursor]');
      const interactiveEl = target?.closest<HTMLElement>('a, button, [role="button"], input[type="range"]');

      if (customEl?.dataset.cursor) {
        const val = customEl.dataset.cursor as CursorLabel;
        setLabel((prev) => (prev === val ? prev : val));
      } else {
        setLabel((prev) => (prev === '' ? prev : ''));
      }

      setHoverInteractive(Boolean(interactiveEl));

      if (interactiveEl && interactiveEl.classList.contains('btn-pill')) {
        const rect = interactiveEl.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        magnetRef.current.x = (cx - e.clientX) * 0.2;
        magnetRef.current.y = (cy - e.clientY) * 0.2;
      } else {
        magnetRef.current.x = 0;
        magnetRef.current.y = 0;
      }
    };

    const handleMouseDown = () => setPressed(true);
    const handleMouseUp = () => setPressed(false);
    const handleMouseLeave = () => setVisible(false);
    const handleMouseEnter = () => setVisible(true);

    document.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mousedown', handleMouseDown, { passive: true });
    document.addEventListener('mouseup', handleMouseUp, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    const tick = () => {
      const tx = mouseRef.current.x + magnetRef.current.x;
      const ty = mouseRef.current.y + magnetRef.current.y;
      posRef.current.x += (tx - posRef.current.x) * 0.2;
      posRef.current.y += (ty - posRef.current.y) * 0.2;
      if (wrapperRef.current) {
        const half = sizeRef.current / 2;
        wrapperRef.current.style.transform = `translate3d(${posRef.current.x - half}px, ${posRef.current.y - half}px, 0)`;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [isMobile, reducedMotion]);

  if (isMobile || reducedMotion) return null;

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 mix-blend-difference"
      style={{
        zIndex: 'var(--z-cursor, 40)',
        opacity: visible ? 1 : 0,
        transition: 'opacity 0.2s ease',
      }}
    >
      <div
        className="rounded-full border border-white/75 flex items-center justify-center transition-[width,height,background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          width: size,
          height: size,
          transform: pressed ? 'scale(0.84)' : 'scale(1)',
          background: isExpanded
            ? 'rgba(255,255,255,0.14)'
            : hoverInteractive
              ? 'rgba(255,255,255,0.16)'
              : 'rgba(255,255,255,0.06)',
        }}
      >
        {isExpanded ? (
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-white">
            {label}
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="block rounded-full bg-white/85"
            style={{ width: 3, height: 3 }}
          />
        )}
      </div>
    </div>
  );
}
