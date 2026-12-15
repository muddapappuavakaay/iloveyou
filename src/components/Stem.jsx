import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { generateStemGeometryData } from '../utils/roseGeometry';
import { createGlowingLineMaterial, createGlowingParticleMaterial } from '../utils/shaders';

export default function Stem({ assemblyRef }) {
  const { gl } = useThree();
  const stemData = useMemo(() => generateStemGeometryData(), []);

  const particleGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(stemData.particles.targetPositions, 3));
    geo.setAttribute('aStartPos', new THREE.BufferAttribute(stemData.particles.startPositions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(stemData.particles.colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(stemData.particles.sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(stemData.particles.phases, 1));
    geo.setAttribute('aDelay', new THREE.BufferAttribute(stemData.particles.delays, 1));
    return geo;
  }, [stemData]);

  const lineGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(stemData.lines.positions, 3));
    geo.setAttribute('aStartPos', new THREE.BufferAttribute(stemData.lines.startPositions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(stemData.lines.colors, 3));
    geo.setAttribute('aDelay', new THREE.BufferAttribute(stemData.lines.delays, 1));
    return geo;
  }, [stemData]);

  const particleMat = useMemo(
    () =>
      createGlowingParticleMaterial({
        pixelRatio: Math.min(gl.getPixelRatio(), 2),
        baseSize: 24.0,
        breathStrength: 0.0,
      }),
    [gl]
  );

  const lineMat = useMemo(
    () => createGlowingLineMaterial({ opacity: 0.34, breathStrength: 0.0 }),
    []
  );

  useEffect(() => {
    return () => {
      particleGeo.dispose();
      lineGeo.dispose();
      particleMat.dispose();
      lineMat.dispose();
    };
  }, [particleGeo, lineGeo, particleMat, lineMat]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const assembly = assemblyRef.current;

    particleMat.uniforms.uTime.value = t;
    particleMat.uniforms.uAssembly.value = assembly;

    lineMat.uniforms.uTime.value = t;
    lineMat.uniforms.uAssembly.value = assembly;
  });

  return (
    <group name="rose-stem">
      <points geometry={particleGeo} material={particleMat} frustumCulled={false} />
      <lineSegments geometry={lineGeo} material={lineMat} frustumCulled={false} />
    </group>
  );
}
