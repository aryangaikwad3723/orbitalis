'use client';

import { useStore } from '@/stores/useStore';
import { formatDistance } from '@/lib/format';

export default function UnitDistance({ km }: { km: number }) {
  const unitSystem = useStore((s) => s.unitSystem);
  return <>{formatDistance(km, unitSystem)}</>;
}
