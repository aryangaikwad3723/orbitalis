import OrbitalisWordmark from '@/components/ui/OrbitalisWordmark';
import SolarSpectralToggle from './SolarSpectralToggle';
import HeroSoundInvite from './HeroSoundInvite';

export default function Hero() {
  return (
    <section
      className="relative min-h-[100dvh] flex flex-col justify-between px-6 sm:px-12 pt-16 sm:pt-22 pb-14 sm:pb-10 overflow-hidden"
      aria-label="Eight worlds. One star."
    >
      {/* Clean headline composition above the 3D Sun horizon */}
      <div className="relative z-10 max-w-5xl w-full mx-auto text-center pt-1 sm:pt-4 px-4">
        <OrbitalisWordmark variant="hero" className="mb-2 sm:mb-3" />
        <h1
          className="font-[family-name:var(--font-display)] font-bold leading-[0.94] tracking-[-0.03em] text-[#F1F2F4]"
          style={{
            fontSize: 'var(--text-hero)',
            textWrap: 'balance',
          }}
        >
          <span className="line-mask">
            <span className="block animate-slide-up">Eight worlds.</span>
          </span>
          <span className="line-mask">
            <span className="block animate-slide-up delay-100 font-[family-name:var(--font-serif)] italic font-normal tracking-[-0.015em] text-[#FFF0D6]">
              One star.
            </span>
          </span>
        </h1>

        <p className="mt-3 sm:mt-4 text-sm sm:text-base text-[#F1F2F4]/85 max-w-md mx-auto animate-fade-in delay-200 font-light">
          A quiet journey across 4.5 billion kilometres of mostly empty space.
        </p>

        <div className="mt-3.5 sm:mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 animate-fade-in delay-300">
          <a href="#scale-reveal" data-cursor="Explore" className="btn-pill btn-pill--accent">
            Begin the journey
          </a>
          <HeroSoundInvite />
        </div>
      </div>

      {/* Bottom coordinate & animated orbital scroll beacon rail */}
      <div className="relative z-10 max-w-6xl w-full mx-auto pt-4 flex flex-wrap items-end justify-center sm:justify-between gap-4">
        <div className="sm:w-1/3 flex justify-start">
          <SolarSpectralToggle />
        </div>

        <a
          href="#scale-reveal"
          className="group relative flex flex-col items-center gap-2 text-[#F1F2F4] hover:text-[#FFB347] transition-colors"
          aria-label="Scroll to begin the journey"
        >
          <span className="relative inline-flex items-center gap-2.5 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.22em] uppercase px-5 py-2 rounded-full bg-[#0B0D14]/78 backdrop-blur-xl border border-white/15 group-hover:border-[#FFB347]/55 shadow-[0_8px_32px_rgba(0,0,0,0.65),0_0_24px_rgba(255,179,71,0.08)] group-hover:shadow-[0_8px_32px_rgba(0,0,0,0.7),0_0_26px_rgba(255,179,71,0.24)] transition-all duration-300">
            <span className="relative flex h-2 w-2 shrink-0 items-center justify-center" aria-hidden="true">
              <span className="scroll-beacon-pulse absolute inline-flex h-full w-full rounded-full bg-[#FFB347]" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#FFB347]" />
            </span>
            <span>Scroll to travel</span>
            <svg
              width="11"
              height="11"
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden="true"
              className="scroll-chevron-drift text-[#FFB347]"
            >
              <path
                d="M2.5 4.5L6 8L9.5 4.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>

          <span
            aria-hidden="true"
            className="relative flex flex-col items-center h-9 w-4 overflow-hidden"
          >
            <span className="block w-px h-full bg-gradient-to-b from-[#FFB347]/70 via-white/25 to-transparent" />
            <span className="scroll-photon-drop absolute top-0 w-[3px] h-3 rounded-full bg-gradient-to-b from-[#FFF8E7] via-[#FFB347] to-transparent shadow-[0_0_8px_#FFB347]" />
          </span>
        </a>

        <div className="hidden sm:flex sm:w-1/3 justify-end pr-14">
          <p className="font-[family-name:var(--font-mono)] text-xs text-[#A5ABB6] tabular-nums px-3.5 py-2 rounded-full bg-[#0B0D14]/75 backdrop-blur-xl border border-white/10">
            0.00 AU · Sol · J2000
          </p>
        </div>
      </div>
    </section>
  );
}
