'use client';

export default function FooterControls() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent('orbitalis:shortcuts'))}
      className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-full text-xs font-[family-name:var(--font-mono)] bg-white/[0.05] hover:bg-white/[0.12] border border-white/12 text-[#D4D8E0] hover:text-white transition-all"
      title="View keyboard shortcuts (?)"
    >
      <kbd className="text-[#FFB347]">?</kbd>
      <span>Shortcuts</span>
    </button>
  );
}
