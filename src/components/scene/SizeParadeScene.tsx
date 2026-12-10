'use client';

import { OrbitControls } from '@react-three/drei';
import { getPlanets } from '@/lib/data';
import SceneCanvas from './SceneCanvas';
import PlanetMesh from './PlanetMesh';
import Sun from './Sun';
import Stars from './Stars';
import PostProcessing from './PostProcessing';

const planets = getPlanets();

const PARADE_LAYOUT = (() => {
  const earthScale = 0.28 / 6371;
  let cursorX = -6.5;
  return planets.map((p) => {
    const r = Math.max(0.11, p.radiusKm * earthScale);
    const pad = Math.max(0.7, r * 1.45);
    cursorX += pad;
    const x = cursorX;
    cursorX += pad;
    return { planet: p, radius: r, x };
  });
})();

export default function SizeParadeScene({
  selectedSlug,
  onSelectSlug,
}: {
  selectedSlug: string;
  onSelectSlug: (slug: string) => void;
}) {
  const layout = PARADE_LAYOUT;

  return (
    <div className="relative w-full h-[360px] sm:h-[420px] rounded-2xl overflow-hidden bg-[#05060A] border border-white/10">
      <SceneCanvas cameraPosition={[2.5, 2.4, 15.5]} fov={42}>
        <ambientLight intensity={0.08} />
        <directionalLight position={[-25, 8, 18]} intensity={3.0} color="#FFF6E8" />
        <Stars />

        {/* Colossal 1:1 scaled Sun horizon sphere on the far left */}
        <Sun scale={30.6} position={[-39.5, 0, -4]} />

        {layout.map(({ planet, radius, x }) => {
          const active = planet.slug === selectedSlug;
          return (
            <group key={planet.slug}>
              <PlanetMesh
                planet={planet}
                position={[x, 0, 0]}
                radius={radius}
                sunPosition={[-39.5, 0, -4]}
                lod="medium"
                onClick={() => onSelectSlug(planet.slug)}
              />
              {active && (
                <mesh position={[x, -radius - 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[radius * 0.8, radius * 1.05, 32]} />
                  <meshBasicMaterial color="#FFB347" transparent opacity={0.85} />
                </mesh>
              )}
            </group>
          );
        })}

        <OrbitControls
          enableDamping
          dampingFactor={0.07}
          minDistance={3}
          maxDistance={32}
          target={[2.5, 0, 0]}
        />
        <PostProcessing />
      </SceneCanvas>
      <div className="pointer-events-none absolute bottom-3 left-4 bg-[#05060A]/80 backdrop-blur-md rounded-full px-3 py-1 text-xs font-[family-name:var(--font-mono)] text-[#8A8F98]">
        1:1 True Diameter Studio Lineup · Drag to orbit · Click any world
      </div>
    </div>
  );
}
