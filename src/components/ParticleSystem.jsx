import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { generateRoseDustParticles } from '../utils/roseGeometry';
import { createGlowingParticleMaterial } from '../utils/shaders';

export default function ParticleSystem({ petalSpecs, assemblyRef }) {
  const { gl } = useThree();
  const dustData = useMemo(() => generateRoseDustParticles(petalSpecs), [petalSpecs]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(dustData.targetPositions, 3));
    geo.setAttribute('aStartPos', new THREE.BufferAttribute(dustData.startPositions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(dustData.colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(dustData.sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(dustData.phases, 1));
    geo.setAttribute('aDelay', new THREE.BufferAttribute(dustData.delays, 1));
    geo.setAttribute('aIsAura', new THREE.BufferAttribute(dustData.isAura, 1));
    return geo;
  }, [dustData]);

  const material = useMemo(
    () =>
      createGlowingParticleMaterial({
        pixelRatio: Math.min(gl.getPixelRatio(), 2),
        baseSize: 13.0,
        breathStrength: 0.016,
        auraDrift: true,
      }),
    [gl]
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.getElapsedTime();
    material.uniforms.uAssembly.value = assemblyRef.current;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
