import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createLanguageAtlasTexture } from '../utils/textAtlas';
import { generateRoseLineSegments, generateRoseSentenceInstances } from '../utils/roseGeometry';
import { createGlowingLineMaterial, createSentencePetalMaterial } from '../utils/shaders';

export default function Petals({ petalSpecs, assemblyRef, highlightedLangIndex }) {
  const meshRef = useRef();
  const linesRef = useRef();

  const atlasTexture = useMemo(() => createLanguageAtlasTexture(), []);
  const sentenceData = useMemo(() => generateRoseSentenceInstances(petalSpecs), [petalSpecs]);
  const lineData = useMemo(() => generateRoseLineSegments(petalSpecs), [petalSpecs]);

  const sentenceGeometry = useMemo(() => {
    const base = new THREE.PlaneGeometry(0.096, 0.048);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.attributes.position = base.attributes.position;
    geo.attributes.uv = base.attributes.uv;
    geo.instanceCount = sentenceData.count;

    geo.setAttribute('aStartPos', new THREE.InstancedBufferAttribute(sentenceData.startPositions, 3));
    geo.setAttribute('aTargetPos', new THREE.InstancedBufferAttribute(sentenceData.targetPositions, 3));
    geo.setAttribute('aTangentU', new THREE.InstancedBufferAttribute(sentenceData.tangentUs, 3));
    geo.setAttribute('aTangentV', new THREE.InstancedBufferAttribute(sentenceData.tangentVs, 3));
    geo.setAttribute('aColor', new THREE.InstancedBufferAttribute(sentenceData.colors, 3));
    geo.setAttribute('aLangIndex', new THREE.InstancedBufferAttribute(sentenceData.langIndices, 1));
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(sentenceData.phases, 1));
    geo.setAttribute('aDelay', new THREE.InstancedBufferAttribute(sentenceData.delays, 1));
    geo.setAttribute('aScale', new THREE.InstancedBufferAttribute(sentenceData.scales, 1));
    geo.setAttribute('aPetalT', new THREE.InstancedBufferAttribute(sentenceData.petalTs, 1));
    geo.setAttribute('aPetalV', new THREE.InstancedBufferAttribute(sentenceData.petalVs, 1));
    base.dispose();
    return geo;
  }, [sentenceData]);

  const lineGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(lineData.positions, 3));
    geo.setAttribute('aStartPos', new THREE.BufferAttribute(lineData.startPositions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(lineData.colors, 3));
    geo.setAttribute('aDelay', new THREE.BufferAttribute(lineData.delays, 1));
    return geo;
  }, [lineData]);

  const sentenceMaterial = useMemo(() => createSentencePetalMaterial(atlasTexture), [atlasTexture]);
  const lineMaterial = useMemo(
    () => createGlowingLineMaterial({ opacity: 0.14, breathStrength: 0.018 }),
    []
  );

  useEffect(() => {
    return () => {
      atlasTexture.dispose();
      sentenceGeometry.dispose();
      lineGeometry.dispose();
      sentenceMaterial.dispose();
      lineMaterial.dispose();
    };
  }, [atlasTexture, sentenceGeometry, lineGeometry, sentenceMaterial, lineMaterial]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const assembly = assemblyRef.current;

    sentenceMaterial.uniforms.uTime.value = t;
    sentenceMaterial.uniforms.uAssembly.value = assembly;
    sentenceMaterial.uniforms.uHighlightLang.value =
      highlightedLangIndex !== null && highlightedLangIndex !== undefined ? highlightedLangIndex : -1.0;

    lineMaterial.uniforms.uTime.value = t;
    lineMaterial.uniforms.uAssembly.value = assembly;
  });

  return (
    <group name="rose-petals">
      <mesh
        ref={meshRef}
        geometry={sentenceGeometry}
        material={sentenceMaterial}
        frustumCulled={false}
      />
      <lineSegments
        ref={linesRef}
        geometry={lineGeometry}
        material={lineMaterial}
        frustumCulled={false}
      />
    </group>
  );
}
