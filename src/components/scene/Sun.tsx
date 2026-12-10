'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  sunVertexShader,
  sunFragmentShader,
  sunCoronaVertexShader,
  sunCoronaFragmentShader,
  sunFlareVertexShader,
  sunFlareFragmentShader,
} from '@/shaders/sunShaders';
import { useStore } from '@/stores/useStore';
import { useProgressiveTexture } from '@/lib/hooks/useProgressiveTexture';

interface OccluderBody {
  pos: [number, number, number];
  radius: number;
}

interface SunProps {
  scale?: number;
  position?: [number, number, number];
  allowSpectralSwitch?: boolean;
  occluders?: OccluderBody[];
}

const SUN_PALETTES = {
  visible: {
    core: new THREE.Color('#FFF0C2'),
    mid: new THREE.Color('#FF9424'),
    edge: new THREE.Color('#A81D00'),
    corona: new THREE.Color('#FFA233'),
    flare: new THREE.Color('#FFD296'),
  },
  euv: {
    core: new THREE.Color('#E0F2FE'),
    mid: new THREE.Color('#38BDF8'),
    edge: new THREE.Color('#1E3A8A'),
    corona: new THREE.Color('#60A5FA'),
    flare: new THREE.Color('#93C5FD'),
  },
};

export default function Sun({
  scale = 1,
  position = [0, 0, 0],
  allowSpectralSwitch = false,
  occluders,
}: SunProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const sunMatRef = useRef<THREE.ShaderMaterial>(null);
  const coronaMatRef = useRef<THREE.ShaderMaterial>(null);
  const flareMatRef = useRef<THREE.ShaderMaterial>(null);
  const occlusionSmoothRef = useRef(1);
  const sunWorldPos = useMemo(() => new THREE.Vector3(...position), [position]);
  const rayDir = useMemo(() => new THREE.Vector3(), []);
  const toBody = useMemo(() => new THREE.Vector3(), []);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const heroSpectralMode = useStore((s) => s.heroSpectralMode);
  const sunTex = useProgressiveTexture('/textures/2k_sun.jpg');
  const activeMode = allowSpectralSwitch ? heroSpectralMode : 'visible';

  const initialUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uNoiseScale: { value: 2.1 },
      uDisplacement: { value: 0.028 },
      uColorCore: { value: new THREE.Color('#FFF0C2') },
      uColorMid: { value: new THREE.Color('#FF9424') },
      uColorEdge: { value: new THREE.Color('#A81D00') },
    }),
    [],
  );

  const initialCoronaUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color('#FFA233') },
      uOpacity: { value: 0.52 },
      uTime: { value: 0 },
    }),
    [],
  );

  const initialFlareUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color('#FFD296') },
      uTime: { value: 0 },
      uOcclusion: { value: 1 },
    }),
    [],
  );

  useFrame((state, delta) => {
    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    const targetPal = SUN_PALETTES[activeMode];
    const blendAlpha = reducedMotion ? 1 : 1 - Math.exp(-5.0 * Math.min(delta, 0.05));

    if (sunMatRef.current) {
      sunMatRef.current.uniforms.uTime.value = t;
      (sunMatRef.current.uniforms.uColorCore.value as THREE.Color).lerp(targetPal.core, blendAlpha);
      (sunMatRef.current.uniforms.uColorMid.value as THREE.Color).lerp(targetPal.mid, blendAlpha);
      (sunMatRef.current.uniforms.uColorEdge.value as THREE.Color).lerp(targetPal.edge, blendAlpha);
    }
    if (flareMatRef.current) {
      flareMatRef.current.uniforms.uTime.value = t;
      (flareMatRef.current.uniforms.uColor.value as THREE.Color).lerp(targetPal.flare, blendAlpha);

      let occTarget = 1;
      if (occluders && occluders.length > 0) {
        rayDir.copy(sunWorldPos).sub(state.camera.position);
        const sunDist = rayDir.length();
        if (sunDist > 0.001) {
          rayDir.divideScalar(sunDist);
          for (const body of occluders) {
            toBody.set(body.pos[0], body.pos[1], body.pos[2]).sub(state.camera.position);
            const proj = toBody.dot(rayDir);
            if (proj > 0 && proj < sunDist) {
              const perpSq = toBody.lengthSq() - proj * proj;
              const hitR = body.radius * 1.15;
              if (perpSq < hitR * hitR) {
                const depth = 1 - Math.sqrt(Math.max(0, perpSq)) / hitR;
                occTarget = Math.min(occTarget, 1 - depth * 0.88);
              }
            }
          }
        }
      }
      occlusionSmoothRef.current += (occTarget - occlusionSmoothRef.current) * Math.min(1, delta * 10);
      flareMatRef.current.uniforms.uOcclusion.value = occlusionSmoothRef.current;
    }

    if (meshRef.current && !reducedMotion) {
      meshRef.current.rotation.y = t * 0.02;
    }
    if (glowRef.current) {
      const pulse = reducedMotion ? 1 : 1 + Math.sin(t * 0.7) * 0.03;
      glowRef.current.scale.setScalar(scale * 1.9 * pulse);
      if (coronaMatRef.current) {
        coronaMatRef.current.uniforms.uTime.value = t;
        (coronaMatRef.current.uniforms.uColor.value as THREE.Color).lerp(targetPal.corona, blendAlpha);
        coronaMatRef.current.uniforms.uOpacity.value = reducedMotion
          ? 0.48
          : (activeMode === 'euv' ? 0.62 : 0.48) + Math.sin(t * 0.9) * 0.04;
      }
    }
  });

  return (
    <group position={position}>
      {/* Photosphere with multi-octave plasma convection & sunspots */}
      <mesh ref={meshRef} scale={scale}>
        <icosahedronGeometry args={[1, 48]} />
        <shaderMaterial
          ref={sunMatRef}
          vertexShader={sunVertexShader}
          fragmentShader={sunFragmentShader}
          uniforms={initialUniforms}
          toneMapped={false}
        />
      </mesh>

      {/* Photographic SDO photosphere detail blended cleanly into convective plasma */}
      {sunTex && (
        <mesh scale={scale * 1.003}>
          <sphereGeometry args={[1, 40, 40]} />
          <meshBasicMaterial
            key={sunTex.uuid}
            map={sunTex}
            transparent
            opacity={0.48}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Soft rayed volumetric corona fading smoothly to zero in open vacuum */}
      <mesh ref={glowRef} scale={scale * 1.9}>
        <sphereGeometry args={[1, 48, 48]} />
        <shaderMaterial
          ref={coronaMatRef}
          vertexShader={sunCoronaVertexShader}
          fragmentShader={sunCoronaFragmentShader}
          uniforms={initialCoronaUniforms}
          transparent
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Billboarded optical diffraction & anamorphic lens glare */}
      <mesh scale={[scale * 6.5, scale * 6.5, 1]}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          ref={flareMatRef}
          vertexShader={sunFlareVertexShader}
          fragmentShader={sunFlareFragmentShader}
          uniforms={initialFlareUniforms}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          depthTest={false}
          toneMapped={false}
        />
      </mesh>

      {/* Primary solar illumination */}
      <pointLight color="#FFF6E8" intensity={4.2} distance={1500} decay={0.28} />
    </group>
  );
}
