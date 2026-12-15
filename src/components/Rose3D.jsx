import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import gsap from 'gsap';
import { createPetalSpecs } from '../utils/roseGeometry';
import Petals from './Petals';
import ParticleSystem from './ParticleSystem';
import Stem from './Stem';
import Leaves from './Leaves';

function RoseSceneContent({
  autoRotate,
  replayTrigger,
  highlightedLangIndex,
  onAssemblyProgress,
}) {
  const roseGroupRef = useRef();
  const controlsRef = useRef();
  const assemblyRef = useRef(0);
  const userInteractingRef = useRef(false);
  const cameraTweenRef = useRef(null);

  const { camera, size } = useThree();
  const petalSpecs = useMemo(() => createPetalSpecs(), []);

  // Compute responsive distance so the entire rose & stem frame cleanly on mobile & desktop
  const aspect = size.width / Math.max(1, size.height);
  const heroDistance = aspect < 0.72 ? 8.8 : aspect < 1.05 ? 7.2 : 6.4;

  useEffect(() => {
    const proxy = { val: 0 };
    assemblyRef.current = 0;
    userInteractingRef.current = false;

    if (onAssemblyProgress) onAssemblyProgress(0);

    const assemblyTween = gsap.to(proxy, {
      val: 1,
      duration: 3.6,
      ease: 'power3.out',
      onUpdate: () => {
        assemblyRef.current = proxy.val;
        if (onAssemblyProgress) onAssemblyProgress(proxy.val);
      },
    });

    // Smooth cinematic camera glide into elevated 3/4 hero framing looking into the rose heart
    if (cameraTweenRef.current) {
      cameraTweenRef.current.kill();
    }
    camera.position.set(1.2, 3.2, heroDistance + 2.8);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, -0.12, 0);
      controlsRef.current.update();
    }

    cameraTweenRef.current = gsap.to(camera.position, {
      x: 0,
      y: 2.08,
      z: heroDistance,
      duration: 3.4,
      ease: 'power2.out',
      onUpdate: () => {
        if (userInteractingRef.current && cameraTweenRef.current) {
          cameraTweenRef.current.kill();
        }
      },
    });

    return () => {
      assemblyTween.kill();
      if (cameraTweenRef.current) cameraTweenRef.current.kill();
    };
  }, [replayTrigger, camera, heroDistance, onAssemblyProgress]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (!roseGroupRef.current) return;

    // Gentle floating vertical oscillation + subtle botanical sway
    roseGroupRef.current.position.y = 0.68 + Math.sin(t * 0.85) * 0.065;
    roseGroupRef.current.rotation.z = Math.sin(t * 0.45) * 0.025;
    roseGroupRef.current.rotation.x = Math.cos(t * 0.38) * 0.02 + 0.04;

    if (autoRotate) {
      roseGroupRef.current.rotation.y += delta * 0.22;
    }
  });

  return (
    <>
      <color attach="background" args={['#000000']} />

      {/* Subtle cinematic lighting */}
      <ambientLight intensity={0.4} color="#fbcfe8" />
      <pointLight position={[0, 1.5, 2.5]} intensity={1.6} color="#f472b6" distance={10} />
      <pointLight position={[-2.5, -1.0, -2.0]} intensity={0.8} color="#22c55e" distance={9} />

      <group ref={roseGroupRef} position={[0, 0.68, 0]}>
        <Petals
          petalSpecs={petalSpecs}
          assemblyRef={assemblyRef}
          highlightedLangIndex={highlightedLangIndex}
        />
        <ParticleSystem petalSpecs={petalSpecs} assemblyRef={assemblyRef} />
        <Stem assemblyRef={assemblyRef} />
        <Leaves assemblyRef={assemblyRef} />
      </group>

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.055}
        enablePan={false}
        minDistance={0.9}
        maxDistance={12.5}
        rotateSpeed={0.75}
        zoomSpeed={0.85}
        target={[0, -0.12, 0]}
        onStart={() => {
          userInteractingRef.current = true;
          if (cameraTweenRef.current) cameraTweenRef.current.kill();
        }}
      />
    </>
  );
}

export default function Rose3D({
  autoRotate,
  replayTrigger,
  highlightedLangIndex,
  onAssemblyProgress,
}) {
  return (
    <div className="canvas-wrapper">
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 44, near: 0.1, far: 60, position: [0, 2.08, 6.4] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
        }}
      >
        <RoseSceneContent
          autoRotate={autoRotate}
          replayTrigger={replayTrigger}
          highlightedLangIndex={highlightedLangIndex}
          onAssemblyProgress={onAssemblyProgress}
        />
      </Canvas>
    </div>
  );
}
