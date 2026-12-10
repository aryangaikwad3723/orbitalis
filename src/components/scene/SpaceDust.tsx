'use client';

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '@/stores/useStore';

const DUST_COUNT = 700;

function seeded(seed: number): number {
  const x = Math.sin(seed * 78.233 + 19.19) * 43758.5453;
  return x - Math.floor(x);
}

const dustVertexShader = /* glsl */ `
uniform vec3 uCamPos;
uniform float uTime;
uniform float uBoxSize;

attribute float aSize;

varying float vAlpha;

void main() {
  float halfBox = uBoxSize * 0.5;
  // Toroidal wrap around the moving camera so microscopic space dust continuously streams past
  vec3 wrapped = mod(position - uCamPos + halfBox, uBoxSize) - halfBox + uCamPos;
  float dist = length(wrapped - uCamPos);
  vAlpha = smoothstep(halfBox, halfBox * 0.25, dist) * smoothstep(1.2, 4.5, dist) * 0.45;

  vec4 mvPosition = modelViewMatrix * vec4(wrapped, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = clamp(aSize * (55.0 / max(1.0, -mvPosition.z)), 0.8, 3.2);
}
`;

const dustFragmentShader = /* glsl */ `
varying float vAlpha;

void main() {
  vec2 cxy = 2.0 * gl_PointCoord - 1.0;
  float r2 = dot(cxy, cxy);
  if (r2 > 1.0) discard;
  float soft = exp(-r2 * 4.5);
  gl_FragColor = vec4(0.95, 0.88, 0.78, soft * vAlpha);
}
`;

export default function SpaceDust() {
  const { camera } = useThree();
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const reducedMotion = useStore((s) => s.reducedMotion);

  const uniforms = useMemo(
    () => ({
      uCamPos: { value: new THREE.Vector3() },
      uTime: { value: 0 },
      uBoxSize: { value: 44 },
    }),
    [],
  );

  const { positions, sizes } = useMemo(() => {
    const pos = new Float32Array(DUST_COUNT * 3);
    const sz = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i++) {
      pos[i * 3] = (seeded(i * 4 + 1) - 0.5) * 44;
      pos[i * 3 + 1] = (seeded(i * 4 + 2) - 0.5) * 44;
      pos[i * 3 + 2] = (seeded(i * 4 + 3) - 0.5) * 44;
      sz[i] = 0.8 + seeded(i * 4 + 4) * 1.8;
    }
    return { positions: pos, sizes: sz };
  }, []);

  useFrame((state) => {
    if (!matRef.current || reducedMotion) return;
    matRef.current.uniforms.uCamPos.value.copy(camera.position);
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
  });

  if (reducedMotion) return null;

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        vertexShader={dustVertexShader}
        fragmentShader={dustFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
