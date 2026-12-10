'use client';

import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/stores/useStore';
import { soundEngine } from '@/lib/audio/soundEngine';

export interface ProbeTelemetryDetail {
  au: number;
  lightMin: number;
  speedNorm: number;
  pan?: number;
}

function getSpacecraftWhisper(au: number, speedNorm: number, imperial: boolean): string {
  const pct = Math.min(99, Math.round(speedNorm * 100));
  if (pct > 3) {
    const val = pct * 0.42 * (imperial ? 0.621371 : 1);
    return `Cruise · ${val.toFixed(1)}M ${imperial ? 'mph' : 'km/h'}`;
  }
  if (au < 0.55) return imperial ? 'Parker Solar · 119 mi/s' : 'Parker Solar · 192 km/s';
  if (au >= 0.85 && au <= 1.25) return 'ISS + JWST (L2)';
  if (au >= 1.35 && au <= 2.2) return 'Perseverance + MRO';
  if (au >= 4.5 && au <= 7.0) return 'Juno Polar Orbit';
  if (au >= 8.0 && au <= 14.0) return imperial ? 'Cassini Legacy · 870M mi' : 'Cassini Legacy · 1.4B km';
  if (au >= 26.0 && au <= 45.0) return 'New Horizons · Kuiper';
  if (au > 45.0) return 'Voyager 1 · Interstellar';
  return 'Deep Space · Station-keep';
}

/**
 * Diegetic spacecraft cockpit telemetry along the bottom-left edge while gliding through space.
 * Updates DOM textContent directly via custom events to avoid React re-renders during 60fps scroll.
 */
export default function ProbeHUD() {
  const visible = useStore((s) => s.scrollProgress > 0.03 && s.scrollProgress < 0.75);
  const currentPlanet = useStore((s) => s.currentPlanet);
  const unitSystem = useStore((s) => s.unitSystem);
  const isLoading = useStore((s) => s.isLoading);
  const isExploreMode = useStore((s) => s.isExploreMode);
  const zenMode = useStore((s) => s.zenMode);
  const autoCruise = useStore((s) => s.autoCruise);
  const toggleAutoCruise = useStore((s) => s.toggleAutoCruise);
  const gyroEnabled = useStore((s) => s.gyroEnabled);
  const toggleGyroEnabled = useStore((s) => s.toggleGyroEnabled);
  const isMobile = useStore((s) => s.isMobile);
  const [photonSec, setPhotonSec] = useState<number | null>(null);

  const auRef = useRef<HTMLSpanElement>(null);
  const delayRef = useRef<HTMLSpanElement>(null);
  const velRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const onPhotonTick = (e: Event) => {
      const sec = (e as CustomEvent<{ elapsedSec: number | null }>).detail?.elapsedSec;
      setPhotonSec(typeof sec === 'number' ? sec : null);
    };
    window.addEventListener('scale:photonTick', onPhotonTick);
    return () => window.removeEventListener('scale:photonTick', onPhotonTick);
  }, []);

  useEffect(() => {
    const onTelemetry = (e: Event) => {
      const detail = (e as CustomEvent<ProbeTelemetryDetail>).detail;
      if (!detail) return;
      soundEngine.setTravelVelocity(detail.speedNorm);
      document.documentElement.style.setProperty(
        '--warp-intensity',
        Math.min(1, detail.speedNorm * 1.35).toFixed(3),
      );
      if (typeof detail.pan === 'number') {
        soundEngine.setSpatialPan(detail.pan);
      }
      const imperial = useStore.getState().unitSystem === 'imperial';
      if (auRef.current) auRef.current.textContent = `${detail.au.toFixed(2)} AU`;
      if (delayRef.current) {
        delayRef.current.textContent =
          detail.lightMin >= 60
            ? `+${(detail.lightMin / 60).toFixed(2)}h light`
            : `+${detail.lightMin.toFixed(1)}m light`;
      }
      if (velRef.current) {
        velRef.current.textContent = getSpacecraftWhisper(detail.au, detail.speedNorm, imperial);
      }
    };

    window.addEventListener('scale:telemetry', onTelemetry);
    return () => window.removeEventListener('scale:telemetry', onTelemetry);
  }, []);

  if (isLoading || isExploreMode || zenMode) return null;

  return (
    <aside
      aria-label="Spacecraft telemetry"
      className={`fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-5 sm:left-8 hidden md:flex items-center gap-4 text-xs font-[family-name:var(--font-mono)] tabular-nums transition-opacity duration-500 bg-[#05060A]/80 backdrop-blur-md border border-white/10 px-4 py-2 rounded-full ${
        visible ? 'opacity-95 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      style={{ zIndex: 'var(--z-panels, 20)' }}
    >
      <div className="flex items-center gap-2 text-[#F1F2F4]/85">
        <span className="w-1.5 h-1.5 rounded-full bg-[#FFB347]" />
        <span className="capitalize text-[#F1F2F4]">{currentPlanet}</span>
      </div>
      <span ref={auRef} className="text-[#FFB347]">0.39 AU</span>
      <span ref={delayRef} className="text-[var(--color-muted)]">+3.2m light</span>
      <span ref={velRef} className="text-[var(--color-muted)]">
        {unitSystem === 'imperial' ? 'Parker Solar · 119 mi/s' : 'Parker Solar · 192 km/s'}
      </span>
      <button
        type="button"
        onClick={toggleAutoCruise}
        className={`ml-1 px-2.5 py-0.5 rounded-full transition-colors ${
          autoCruise ? 'bg-[#FFB347] text-[#05060A] font-semibold' : 'bg-white/8 text-[#F1F2F4]/80 hover:bg-white/16'
        }`}
        title="Toggle cinematic auto-cruise (Space)"
      >
        {autoCruise ? 'Cruising' : 'Space · Cruise'}
      </button>
      <button
        type="button"
        onClick={() =>
          window.dispatchEvent(new CustomEvent('scale:photonMode', { detail: { active: photonSec === null } }))
        }
        className={`px-2.5 py-0.5 rounded-full transition-colors ${
          photonSec !== null ? 'bg-[#7DD3FC] text-[#05060A] font-semibold' : 'bg-white/8 text-[#F1F2F4]/80 hover:bg-white/16'
        }`}
        title="Lock camera to a real-time 1x speed-of-light photon leaving the Sun"
      >
        {photonSec !== null
          ? `1× c · ${Math.floor(photonSec / 60)}:${String(Math.floor(photonSec % 60)).padStart(2, '0')}`
          : '1× Photon'}
      </button>
      {isMobile && (
        <button
          type="button"
          onClick={() => {
            const devOrient = window.DeviceOrientationEvent as unknown as {
              requestPermission?: () => Promise<'granted' | 'denied'>;
            };
            if (typeof devOrient?.requestPermission === 'function') {
              devOrient.requestPermission().then((res) => {
                if (res === 'granted') toggleGyroEnabled();
              }).catch(() => {});
            } else {
              toggleGyroEnabled();
            }
          }}
          className={`px-2.5 py-0.5 rounded-full transition-colors ${
            gyroEnabled ? 'bg-[#4ADE80] text-[#05060A] font-semibold' : 'bg-white/8 text-[#F1F2F4]/80'
          }`}
        >
          Gyro
        </button>
      )}
    </aside>
  );
}
