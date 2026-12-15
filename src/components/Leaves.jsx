import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { generateLeavesGeometryData } from '../utils/roseGeometry';
import { createGlowingLineMaterial, createGlowingParticleMaterial } from '../utils/shaders';

export default function Leaves({ assemblyRef }) {
  const { gl } = useThree();
  const leavesData = useMemo(() => generateLeavesGeometryData(), []);

  const particleGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(leavesData.particles.targetPositions, 3));
    geo.setAttribute('aStartPos', new THREE.BufferAttribute(leavesData.particles.startPositions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(leavesData.particles.colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(leavesData.particles.sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(leavesData.particles.phases, 1));
    geo.setAttribute('aDelay', new THREE.BufferAttribute(leavesData.particles.delays, 1));
    return geo;
  }, [leavesData]);

  const lineGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(leavesData.lines.positions, 3));
    geo.setAttribute('aStartPos', new THREE.BufferAttribute(leavesData.lines.startPositions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(leavesData.lines.colors, 3));
    geo.setAttribute('aDelay', new THREE.BufferAttribute(leavesData.lines.delays, 1));
    return geo;
  }, [leavesData]);

  const particleMat = useMemo(
    () =>
      createGlowingParticleMaterial({
        pixelRatio: Math.min(gl.getPixelRatio(), 2),
        baseSize: 22.0,
        breathStrength: 0.0,
      }),
    [gl]
  );

  const lineMat = useMemo(
    () => createGlowingLineMaterial({ opacity: 0.36, breathStrength: 0.0 }),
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
    <group name="rose-leaves">
      <points geometry={particleGeo} material={particleMat} frustumCulled={false} />
      <lineSegments geometry={lineGeo} material={lineMat} frustumCulled={false} />
    </group>
  );
}
