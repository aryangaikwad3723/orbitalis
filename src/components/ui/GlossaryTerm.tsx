'use client';

import { useState, useId } from 'react';
import glossaryRaw from '@/data/glossary.json';

type GlossaryKey = keyof typeof glossaryRaw;

interface GlossaryTermProps {
  termKey: GlossaryKey;
  children?: React.ReactNode;
}

export default function GlossaryTerm({ termKey, children }: GlossaryTermProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();
  const entry = glossaryRaw[termKey];

  if (!entry) return <>{children}</>;

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-describedby={open ? tooltipId : undefined}
        className="underline decoration-dotted decoration-[var(--color-accent)] underline-offset-4 hover:text-[var(--color-accent)] transition-colors cursor-help"
      >
        {children ?? entry.term}
      </button>

      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="orbital-panel absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3.5 text-left text-sm leading-relaxed text-[var(--color-text)] pointer-events-none"
          style={{ zIndex: 'var(--z-modal, 50)' }}
        >
          <span className="block font-semibold text-[var(--color-accent)] mb-1">
            {entry.term}
          </span>
          <span className="block text-[var(--color-text)]/90">
            {entry.definition}
          </span>
        </span>
      )}
    </span>
  );
}
