'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { Preload, AdaptiveDpr, AdaptiveEvents } from '@react-three/drei';
import { type ReactNode, Suspense, Component, useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrameLoop } from '@/lib/hooks/useFrameLoop';
import { CAMERA_DEFAULTS } from '@/lib/constants';
import FPSProbe from './FPSProbe';
import { useStore } from '@/stores/useStore';

interface SceneCanvasProps {
  children: ReactNode;
  className?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
  preserveDrawingBuffer?: boolean;
}

class WebGLErrorBoundary extends Component<
  { children: ReactNode; onFail: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onFail: () => void }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function AdaptiveViewportFov({ baseFov }: { baseFov: number }) {
  const lastKeyRef = useRef('');
  useFrame((state) => {
    const cam = state.camera;
    if (!(cam instanceof THREE.PerspectiveCamera)) return;
    const key = `${state.size.width}x${state.size.height}:${baseFov}`;
    if (lastKeyRef.current === key) return;
    lastKeyRef.current = key;
    const aspect = state.size.width / Math.max(1, state.size.height);
    const portraitBoost = aspect < 0.85 ? Math.min(14, (0.85 - aspect) * 28) : 0;
    const nextFov = baseFov + portraitBoost;
    if (Math.abs(cam.fov - nextFov) > 0.25) {
      cam.fov = nextFov;
      cam.updateProjectionMatrix();
    }
  });
  return null;
}

function SceneInner({ children, baseFov }: { children: ReactNode; baseFov: number }) {
  return (
    <>
      <AdaptiveViewportFov baseFov={baseFov} />
      <AdaptiveDpr pixelated />
      <AdaptiveEvents />
      <FPSProbe />
      <Preload all />
      {children}
    </>
  );
}

export default function SceneCanvas({
  children,
  className = '',
  cameraPosition = CAMERA_DEFAULTS.position,
  fov = CAMERA_DEFAULTS.fov,
  preserveDrawingBuffer = false,
}: SceneCanvasProps) {
  const frameLoop = useFrameLoop();
  const noWebGLFallback = useStore((s) => s.noWebGLFallback);
  const textOnlyMode = useStore((s) => s.textOnlyMode);
  const qualityTier = useStore((s) => s.qualityTier);
  const setNoWebGLFallback = useStore((s) => s.setNoWebGLFallback);

  const [contextLost, setContextLost] = useState(false);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  if (noWebGLFallback || textOnlyMode || contextLost) {
    return null;
  }

  return (
    <WebGLErrorBoundary onFail={() => setNoWebGLFallback(true)}>
      <Canvas
        className={className}
        frameloop={frameLoop}
        dpr={qualityTier === 'ultra' ? [1, 1.75] : qualityTier === 'low' ? [1, 1.1] : [1, 1.35]}
        camera={{
          fov,
          near: CAMERA_DEFAULTS.near,
          far: CAMERA_DEFAULTS.far,
          position: cameraPosition,
        }}
        gl={{
          antialias: qualityTier === 'low',
          alpha: true,
          powerPreference: 'high-performance',
          stencil: false,
          preserveDrawingBuffer,
        }}
        style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.domElement.style.touchAction = 'none';
          gl.domElement.style.overscrollBehavior = 'contain';
          window.dispatchEvent(new Event('scale:scene-ready'));

          // Ignore forced context loss triggered intentionally by R3F during route unmounts
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            if (!unmountedRef.current) {
              setContextLost(true);
            }
          });
          gl.domElement.addEventListener('webglcontextrestored', () => {
            if (!unmountedRef.current) {
              setContextLost(false);
            }
          });
        }}
      >
        <Suspense fallback={null}>
          <SceneInner baseFov={fov}>{children}</SceneInner>
        </Suspense>
      </Canvas>
    </WebGLErrorBoundary>
  );
}
