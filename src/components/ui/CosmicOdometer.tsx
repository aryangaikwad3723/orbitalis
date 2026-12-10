'use client';

import { useEffect, useState } from 'react';
import { useStore } from '@/stores/useStore';

export default function CosmicOdometer({ variant = 'voyager' }: { variant?: 'voyager' | 'earth' }) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const unitSystem = useStore((s) => s.unitSystem);

  useEffect(() => {
    const start = performance.now();
    const id = setInterval(() => {
      setElapsedSec((performance.now() - start) / 1000);
    }, 250);
    return () => clearInterval(id);
  }, []);

  const rateKmS = variant === 'voyager' ? 17.0 : 29.78;
  const distKm = elapsedSec * rateKmS;
  const formatted =
    unitSystem === 'imperial'
      ? `${Math.round(distKm * 0.621371).toLocaleString()} mi`
      : `${Math.round(distKm).toLocaleString()} km`;

  return (
    <p className="font-[family-name:var(--font-mono)] text-xs text-[#FFB347]/90 tabular-nums">
      {variant === 'voyager'
        ? `Voyager 1 drifted +${formatted} farther since you opened this page`
        : `Earth orbited +${formatted} around the Sun since you opened this page`}
    </p>
  );
}
