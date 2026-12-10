'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '@/stores/useStore';

export type SpacecraftKind =
  | 'voyager'
  | 'jwst'
  | 'iss'
  | 'parker'
  | 'juno'
  | 'newhorizons';

export interface SpacecraftSpec {
  id: string;
  kind: SpacecraftKind;
  name: string;
  agency: string;
  launched: string;
  location: string;
  distanceLabel: string;
  speedKms: string;
  summary: string;
  accent: string;
}

export const SPACECRAFT_SPECS: Record<string, SpacecraftSpec> = {
  voyager1: {
    id: 'voyager1',
    kind: 'voyager',
    name: 'Voyager 1',
    agency: 'NASA / JPL',
    launched: 'Sep 5, 1977',
    location: 'Interstellar Space',
    distanceLabel: '166.3 AU (~24.9B km)',
    speedKms: '17.0 km/s',
    summary:
      'Farthest human-made object from Earth, carrying the Golden Record beyond the heliopause.',
    accent: '#FFD166',
  },
  voyager2: {
    id: 'voyager2',
    kind: 'voyager',
    name: 'Voyager 2',
    agency: 'NASA / JPL',
    launched: 'Aug 20, 1977',
    location: 'Interstellar Space',
    distanceLabel: '138.4 AU (~20.7B km)',
    speedKms: '15.4 km/s',
    summary:
      'Only spacecraft to complete the Grand Tour of Jupiter, Saturn, Uranus, and Neptune.',
    accent: '#90E0EF',
  },
  jwst: {
    id: 'jwst',
    kind: 'jwst',
    name: 'James Webb (JWST)',
    agency: 'NASA / ESA / CSA',
    launched: 'Dec 25, 2021',
    location: 'Sun–Earth L2 Halo Orbit',
    distanceLabel: '1.01 AU (1.5M km past Earth)',
    speedKms: '1.0 km/s relative',
    summary:
      '6.5m gold-coated beryllium segmented mirror shielded behind five silver Kapton sunshield layers.',
    accent: '#F6C453',
  },
  iss: {
    id: 'iss',
    kind: 'iss',
    name: 'International Space Station',
    agency: 'NASA / Roscosmos / ESA / JAXA / CSA',
    launched: 'Nov 20, 1998',
    location: 'Low Earth Orbit (408 km)',
    distanceLabel: '0.000003 AU above Earth',
    speedKms: '7.66 km/s',
    summary:
      'Orbital research laboratory with a 109-meter truss and eight photovoltaic solar wings.',
    accent: '#7DD3FC',
  },
  parker: {
    id: 'parker',
    kind: 'parker',
    name: 'Parker Solar Probe',
    agency: 'NASA / JHU APL',
    launched: 'Aug 12, 2018',
    location: 'Inner Solar Corona',
    distanceLabel: '~0.046 AU perihelion',
    speedKms: '192 km/s (fastest craft)',
    summary:
      'Skims within 6.1 million km of the Sun behind an 11.4 cm carbon-composite thermal shield.',
    accent: '#FF9E44',
  },
  juno: {
    id: 'juno',
    kind: 'juno',
    name: 'Juno',
    agency: 'NASA / JPL',
    launched: 'Aug 5, 2011',
    location: 'Polar Jovian Orbit',
    distanceLabel: '~5.2 AU (Jupiter)',
    speedKms: '58 km/s perijove',
    summary:
      'Three-bladed solar pinwheel probing Jupiter’s gravity field, aurorae, and deep atmosphere.',
    accent: '#70B5FF',
  },
  newhorizons: {
    id: 'newhorizons',
    kind: 'newhorizons',
    name: 'New Horizons',
    agency: 'NASA / SwRI',
    launched: 'Jan 19, 2006',
    location: 'Kuiper Belt',
    distanceLabel: '~61 AU',
    speedKms: '13.6 km/s',
    summary:
      'Revealed nitrogen glaciers on Pluto and explored pristine Kuiper Belt object Arrokoth.',
    accent: '#B5C7FF',
  },
};

interface SpacecraftMeshProps {
  kind: SpacecraftKind;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  pointAt?: [number, number, number];
  orbitCenter?: [number, number, number];
  orbitRadius?: number;
  orbitSpeed?: number;
  orbitTilt?: number;
  initialAngle?: number;
  spinSpeed?: number;
  beaconColor?: string;
  onSelect?: () => void;
  onHoverChange?: (hovered: boolean) => void;
}

const HEX_MIRROR_OFFSETS: ReadonlyArray<[number, number]> = (() => {
  const pts: Array<[number, number]> = [];
  const pitch = 0.21;
  for (let q = -2; q <= 2; q++) {
    for (let r = -2; r <= 2; r++) {
      if (q === 0 && r === 0) continue; // center baffling hole
      const s = -q - r;
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(s)) <= 2) {
        const x = pitch * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
        const y = pitch * ((3 / 2) * r);
        pts.push([x * 0.62, y * 0.62]);
      }
    }
  }
  return pts;
})();

function VoyagerCraft({ beaconColor }: { beaconColor: string }) {
  return (
    <group>
      {/* 3.7m High-Gain Parabolic Dish */}
      <mesh position={[0, 0.12, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.92, 0.26, 28, 1, true]} />
        <meshStandardMaterial
          color="#E5E9F0"
          emissive="#404856"
          emissiveIntensity={0.22}
          roughness={0.34}
          metalness={0.32}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Secondary sub-reflector & tripod */}
      <mesh position={[0, 0.44, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.04, 14]} />
        <meshStandardMaterial color="#D8DCE6" metalness={0.6} roughness={0.28} />
      </mesh>
      {[0, 1, 2].map((idx) => {
        const a = (idx * Math.PI * 2) / 3;
        return (
          <mesh
            key={idx}
            position={[Math.cos(a) * 0.24, 0.24, Math.sin(a) * 0.24]}
            rotation={[Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55]}
          >
            <cylinderGeometry args={[0.015, 0.015, 0.54, 6]} />
            <meshStandardMaterial color="#8E9BAE" metalness={0.55} roughness={0.38} />
          </mesh>
        );
      })}
      {/* Decagonal Gold MLI Bus + Golden Record */}
      <mesh position={[0, -0.14, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.24, 10]} />
        <meshStandardMaterial
          color="#D4AF37"
          emissive="#4A3506"
          emissiveIntensity={0.28}
          roughness={0.26}
          metalness={0.62}
        />
      </mesh>
      <mesh position={[0.43, -0.14, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 0.02, 16]} />
        <meshStandardMaterial
          color="#FFD75E"
          emissive="#8F6B14"
          emissiveIntensity={0.4}
          metalness={0.7}
          roughness={0.2}
        />
      </mesh>
      {/* RTG power boom */}
      <mesh position={[-0.78, -0.22, 0]} rotation={[0, 0, Math.PI / 2 + 0.16]}>
        <cylinderGeometry args={[0.045, 0.06, 1.15, 10]} />
        <meshStandardMaterial color="#2C323B" emissive="#12151B" emissiveIntensity={0.2} metalness={0.5} roughness={0.45} />
      </mesh>
      {/* Long magnetometer lattice boom */}
      <mesh position={[1.15, -0.18, 0]} rotation={[0, 0, Math.PI / 2 - 0.06]}>
        <cylinderGeometry args={[0.018, 0.025, 1.95, 6]} />
        <meshStandardMaterial color="#B5C0CF" emissive="#323946" emissiveIntensity={0.2} metalness={0.6} roughness={0.3} />
      </mesh>
      {/* Dual plasma wave whip antennas */}
      <mesh position={[0.25, -0.45, 0.55]} rotation={[0.92, 0, 0.35]}>
        <cylinderGeometry args={[0.01, 0.01, 1.3, 5]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[0.25, -0.45, -0.55]} rotation={[-0.92, 0, 0.35]}>
        <cylinderGeometry args={[0.01, 0.01, 1.3, 5]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.5} roughness={0.3} />
      </mesh>
      {/* Telemetry status beacon */}
      <mesh position={[0, -0.28, 0]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshBasicMaterial color={beaconColor} toneMapped={false} />
      </mesh>
    </group>
  );
}

function JWSTCraft({ beaconColor }: { beaconColor: string }) {
  const diamondGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 1.35);
    shape.lineTo(0.86, 0.08);
    shape.lineTo(0, -1.05);
    shape.lineTo(-0.86, 0.08);
    shape.closePath();
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  return (
    <group>
      {/* 5-Layer Kapton Silver Sunshield */}
      {[0, 1, 2, 3, 4].map((layer) => (
        <mesh
          key={layer}
          geometry={diamondGeo}
          position={[0, -0.18 - layer * 0.045, 0]}
          scale={1 - layer * 0.03}
        >
          <meshStandardMaterial
            color={layer === 4 ? '#9A78B8' : '#CBD5E1'}
            emissive={layer === 4 ? '#2E1E42' : '#334155'}
            emissiveIntensity={0.22}
            roughness={0.25}
            metalness={0.62}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {/* 18-Segment Gold Beryllium Primary Mirror */}
      <group position={[0, 0.38, -0.12]} rotation={[0.08, 0, 0]}>
        {HEX_MIRROR_OFFSETS.map(([mx, my], idx) => (
          <mesh key={idx} position={[mx, my, 0]} rotation={[Math.PI / 2, Math.PI / 6, 0]}>
            <cylinderGeometry args={[0.115, 0.115, 0.035, 6]} />
            <meshStandardMaterial
              color="#F5C542"
              emissive="#6E4F07"
              emissiveIntensity={0.34}
              roughness={0.18}
              metalness={0.72}
            />
          </mesh>
        ))}
        {/* Secondary mirror & tripod struts */}
        <mesh position={[0, 0, 0.72]}>
          <cylinderGeometry args={[0.075, 0.075, 0.04, 16]} />
          <meshStandardMaterial color="#F5C542" metalness={0.75} roughness={0.2} />
        </mesh>
        {[
          [0, 0.42, 0.36, -0.52, 0],
          [-0.36, -0.32, 0.36, 0.4, -0.42],
          [0.36, -0.32, 0.36, 0.4, 0.42],
        ].map(([sx, sy, sz, rx, rz], idx) => (
          <mesh key={idx} position={[sx * 0.5, sy * 0.5, sz]} rotation={[rx, 0, rz]}>
            <cylinderGeometry args={[0.015, 0.015, 0.85, 6]} />
            <meshStandardMaterial color="#1E2430" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 0.38, 0.68]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color={beaconColor} toneMapped={false} />
      </mesh>
    </group>
  );
}

function ISSCraft({ beaconColor }: { beaconColor: string }) {
  return (
    <group>
      {/* Main integrated truss structure */}
      <mesh>
        <boxGeometry args={[2.1, 0.08, 0.09]} />
        <meshStandardMaterial color="#CBD5E1" emissive="#334155" emissiveIntensity={0.22} metalness={0.55} roughness={0.36} />
      </mesh>
      {/* Pressurized core modules */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 1.15, 14]} />
        <meshStandardMaterial color="#EDF2F7" emissive="#3D4654" emissiveIntensity={0.2} metalness={0.35} roughness={0.35} />
      </mesh>
      {/* Cross lab modules (Columbus & Kibo) */}
      <mesh position={[0, 0, 0.16]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.075, 0.075, 0.68, 12]} />
        <meshStandardMaterial color="#E2E8F0" emissive="#333C4A" emissiveIntensity={0.2} metalness={0.38} roughness={0.34} />
      </mesh>
      {/* 8 Iconic Copper-Gold Photovoltaic Solar Array Wings */}
      {[-0.92, -0.68, 0.68, 0.92].map((wx) => (
        <group key={wx} position={[wx, 0, 0]}>
          <mesh position={[0, 0, 0.44]}>
            <boxGeometry args={[0.18, 0.015, 0.72]} />
            <meshStandardMaterial
              color="#C88A3B"
              emissive="#4A2E0D"
              emissiveIntensity={0.28}
              roughness={0.24}
              metalness={0.58}
            />
          </mesh>
          <mesh position={[0, 0, -0.44]}>
            <boxGeometry args={[0.18, 0.015, 0.72]} />
            <meshStandardMaterial
              color="#C88A3B"
              emissive="#4A2E0D"
              emissiveIntensity={0.28}
              roughness={0.24}
              metalness={0.58}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.11, 0]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshBasicMaterial color={beaconColor} toneMapped={false} />
      </mesh>
    </group>
  );
}

function ParkerCraft({ beaconColor }: { beaconColor: string }) {
  return (
    <group>
      {/* White Ceramic + Carbon-Composite Hexagonal Sun-Facing Heat Shield */}
      <mesh position={[0, 0, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.62, 0.56, 0.09, 6]} />
        <meshStandardMaterial
          color="#F7FAFC"
          emissive="#FF9442"
          emissiveIntensity={0.36}
          roughness={0.42}
          metalness={0.18}
        />
      </mesh>
      {/* Spacecraft bus shielded behind TPS */}
      <mesh position={[0, 0, -0.18]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.24, 0.2, 0.68, 8]} />
        <meshStandardMaterial color="#D4AF37" emissive="#422E07" emissiveIntensity={0.26} metalness={0.58} roughness={0.3} />
      </mesh>
      {/* Angled cooling solar wings tucked in umbra */}
      <mesh position={[0.38, 0, -0.35]} rotation={[0, 0.38, 0.15]}>
        <boxGeometry args={[0.46, 0.16, 0.02]} />
        <meshStandardMaterial color="#4A8FE7" emissive="#163059" emissiveIntensity={0.3} metalness={0.5} roughness={0.25} />
      </mesh>
      <mesh position={[-0.38, 0, -0.35]} rotation={[0, -0.38, -0.15]}>
        <boxGeometry args={[0.46, 0.16, 0.02]} />
        <meshStandardMaterial color="#4A8FE7" emissive="#163059" emissiveIntensity={0.3} metalness={0.5} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.25, -0.4]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color={beaconColor} toneMapped={false} />
      </mesh>
    </group>
  );
}

function JunoCraft({ beaconColor }: { beaconColor: string }) {
  return (
    <group>
      {/* Central Hexagonal Titanium-Shielded Vault */}
      <mesh>
        <cylinderGeometry args={[0.28, 0.28, 0.24, 6]} />
        <meshStandardMaterial color="#D6B148" emissive="#4A360B" emissiveIntensity={0.28} metalness={0.58} roughness={0.28} />
      </mesh>
      {/* High-gain dish */}
      <mesh position={[0, 0.18, 0]}>
        <cylinderGeometry args={[0.22, 0.08, 0.08, 16]} />
        <meshStandardMaterial color="#E2E8F0" emissive="#334155" emissiveIntensity={0.22} roughness={0.32} metalness={0.3} />
      </mesh>
      {/* 3 Iconic 9-Meter Solar Pinwheel Blades (120 degrees apart) */}
      {[0, 1, 2].map((idx) => {
        const a = (idx * Math.PI * 2) / 3;
        return (
          <group key={idx} rotation={[0, a, 0]}>
            <mesh position={[0.92, 0, 0]}>
              <boxGeometry args={[1.38, 0.025, 0.34]} />
              <meshStandardMaterial
                color="#3B6EA8"
                emissive="#142C4A"
                emissiveIntensity={0.34}
                metalness={0.54}
                roughness={0.24}
              />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.24, 0]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color={beaconColor} toneMapped={false} />
      </mesh>
    </group>
  );
}

function NewHorizonsCraft({ beaconColor }: { beaconColor: string }) {
  return (
    <group>
      {/* Triangular Gold MLI Spacecraft Body */}
      <mesh>
        <cylinderGeometry args={[0.38, 0.34, 0.24, 3]} />
        <meshStandardMaterial color="#D9B44A" emissive="#49350B" emissiveIntensity={0.28} metalness={0.58} roughness={0.28} />
      </mesh>
      {/* 2.1m White Parabolic Dish */}
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.56, 0.16, 22, 1, true]} />
        <meshStandardMaterial color="#EDF2F7" emissive="#384152" emissiveIntensity={0.22} side={THREE.DoubleSide} roughness={0.34} metalness={0.3} />
      </mesh>
      {/* Side RTG Cylinder */}
      <mesh position={[-0.48, -0.04, 0]} rotation={[0, 0, Math.PI / 2 - 0.18]}>
        <cylinderGeometry args={[0.06, 0.075, 0.58, 10]} />
        <meshStandardMaterial color="#2D333E" emissive="#15181F" emissiveIntensity={0.24} metalness={0.45} roughness={0.42} />
      </mesh>
      {/* LORRI Optical Telescope */}
      <mesh position={[0.34, 0.02, 0.22]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.26, 12]} />
        <meshStandardMaterial color="#B8C2D1" metalness={0.55} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.15, 0]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color={beaconColor} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function SpacecraftMesh({
  kind,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  pointAt,
  orbitCenter,
  orbitRadius = 0,
  orbitSpeed = 0.25,
  orbitTilt = 0.15,
  initialAngle = 0,
  spinSpeed = 0.08,
  beaconColor = '#7DD3FC',
  onSelect,
  onHoverChange,
}: SpacecraftMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Group>(null);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const targetVec = useMemo(
    () => (pointAt ? new THREE.Vector3(...pointAt) : null),
    [pointAt],
  );

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    if (orbitCenter && orbitRadius > 0) {
      const t = reducedMotion ? 0 : state.clock.elapsedTime;
      const angle = initialAngle + t * orbitSpeed;
      const ox = Math.cos(angle) * orbitRadius;
      const oz = Math.sin(angle) * orbitRadius;
      const oy = Math.sin(angle) * orbitRadius * Math.sin(orbitTilt);
      groupRef.current.position.set(
        orbitCenter[0] + ox,
        orbitCenter[1] + oy,
        orbitCenter[2] + oz,
      );
    }
    if (targetVec) {
      groupRef.current.lookAt(targetVec);
    }
    if (!reducedMotion && innerRef.current && spinSpeed !== 0) {
      innerRef.current.rotation.y += delta * spinSpeed;
    }
  });

  return (
    <group
      ref={groupRef}
      position={orbitCenter && orbitRadius > 0 ? undefined : position}
      rotation={pointAt ? undefined : rotation}
      scale={scale}
      onClick={
        onSelect
          ? (e) => {
              e.stopPropagation();
              onSelect();
            }
          : undefined
      }
      onPointerOver={
        onHoverChange
          ? (e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverChange(true);
            }
          : undefined
      }
      onPointerOut={
        onHoverChange
          ? () => {
              document.body.style.cursor = 'default';
              onHoverChange(false);
            }
          : undefined
      }
    >
      <group ref={innerRef}>
        {kind === 'voyager' && <VoyagerCraft beaconColor={beaconColor} />}
        {kind === 'jwst' && <JWSTCraft beaconColor={beaconColor} />}
        {kind === 'iss' && <ISSCraft beaconColor={beaconColor} />}
        {kind === 'parker' && <ParkerCraft beaconColor={beaconColor} />}
        {kind === 'juno' && <JunoCraft beaconColor={beaconColor} />}
        {kind === 'newhorizons' && <NewHorizonsCraft beaconColor={beaconColor} />}
      </group>
    </group>
  );
}
