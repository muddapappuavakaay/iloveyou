import * as THREE from 'three';

/**
 * Shared GLSL shader snippets for assembly vortex interpolation and particle glow.
 */
const ASSEMBLY_GLSL = /* glsl */ `
  vec3 computeAssembledPosition(vec3 startPos, vec3 targetPos, float assembly, float delay, float phase, float breathStrength, float petalT, float time, out float easeOut) {
    float span = max(0.22, 1.0 - delay);
    float localT = clamp((assembly - delay) / span, 0.0, 1.0);
    easeOut = 1.0 - pow(1.0 - localT, 3.0);

    vec3 pos = mix(startPos, targetPos, easeOut);

    // Swirling vortex path during assembly flight
    float swirl = (1.0 - easeOut) * (1.0 - easeOut) * 1.9;
    float cs = cos(swirl);
    float sn = sin(swirl);
    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;

    // Gentle organic petal breathing once assembled
    if (breathStrength > 0.0) {
      float breath = sin(time * 1.15 - petalT * 2.4 + phase * 0.25) * breathStrength * (0.3 + 0.7 * petalT) * easeOut;
      vec3 radial = normalize(vec3(targetPos.x, 0.0, targetPos.z) + vec3(0.0001));
      pos += radial * breath + vec3(0.0, cos(time * 0.9 + petalT * 1.8) * (breathStrength * 0.55) * easeOut, 0.0);
    }

    return pos;
  }
`;

export function createSentencePetalMaterial(atlasTexture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAssembly: { value: 0 },
      uAtlas: { value: atlasTexture },
      uHighlightLang: { value: -1.0 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aStartPos;
      attribute vec3 aTargetPos;
      attribute vec3 aTangentU;
      attribute vec3 aTangentV;
      attribute vec3 aColor;
      attribute float aLangIndex;
      attribute float aPhase;
      attribute float aDelay;
      attribute float aScale;
      attribute float aPetalT;
      attribute float aPetalV;

      uniform float uTime;
      uniform float uAssembly;
      uniform float uHighlightLang;

      varying vec2 vUv;
      varying vec3 vColor;
      varying float vPhase;
      varying float vAlpha;
      varying float vLangIndex;
      varying float vHighlight;

      ${ASSEMBLY_GLSL}

      void main() {
        float ease = 0.0;
        vec3 center = computeAssembledPosition(
          aStartPos,
          aTargetPos,
          uAssembly,
          aDelay,
          aPhase,
          0.018,
          aPetalT,
          uTime,
          ease
        );

        // Compute tangent frame; flip horizontal reading direction if viewed from inner face
        vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
        vec3 surfNorm = normalize(cross(aTangentU, aTangentV));
        vec3 viewNorm = normalize(normalMatrix * surfNorm);
        float facing = dot(viewNorm, -mvCenter.xyz);
        vec3 tanU = facing >= 0.0 ? aTangentU : -aTangentU;

        // While scattered in mid-air, shrink slightly and smoothly grow as it settles
        float sizeScale = aScale * (0.45 + 0.55 * ease);

        bool hasHighlight = uHighlightLang >= -0.5;
        bool isMatch = hasHighlight && abs(aLangIndex - uHighlightLang) < 0.5;
        vHighlight = isMatch ? 1.0 : (hasHighlight ? -1.0 : 0.0);
        if (isMatch) {
          sizeScale *= 1.45;
        }

        vec3 vertexOffset = tanU * (position.x * sizeScale) + aTangentV * (position.y * sizeScale);
        vec3 finalPos = center + vertexOffset;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(finalPos, 1.0);

        // Map UV into 8x16 language atlas
        float col = mod(aLangIndex, 8.0);
        float row = floor(aLangIndex / 8.0);
        vec2 cellScale = vec2(1.0 / 8.0, 1.0 / 16.0);
        vec2 cellOffset = vec2(col * cellScale.x, 1.0 - (row + 1.0) * cellScale.y);
        vUv = cellOffset + uv * cellScale;

        vColor = aColor;
        vPhase = aPhase;
        vLangIndex = aLangIndex;
        // Fade petal bases smoothly so upper lips stand out clearly across overlapping layers
        float rimProfile = 0.16 + 0.84 * smoothstep(0.08, 0.78, aPetalV);
        vAlpha = (0.34 + 0.44 * aPetalT) * rimProfile * (0.25 + 0.75 * ease);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform float uTime;

      varying vec2 vUv;
      varying vec3 vColor;
      varying float vPhase;
      varying float vAlpha;
      varying float vHighlight;

      void main() {
        vec4 tex = texture2D(uAtlas, vUv);
        if (tex.a < 0.03) discard;

        float shimmer = 0.78 + 0.28 * sin(uTime * 2.3 + vPhase * 2.0);
        vec3 col = vColor * tex.rgb * shimmer * 1.12;
        float alpha = tex.a * vAlpha;

        if (vHighlight > 0.5) {
          float pulse = 1.35 + 0.45 * sin(uTime * 4.5 + vPhase);
          col = mix(col, vec3(1.0, 0.92, 0.96), 0.55) * pulse;
          alpha = min(1.0, alpha * 1.6);
        } else if (vHighlight < -0.5) {
          col *= 0.42;
          alpha *= 0.45;
        }

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

export function createGlowingLineMaterial({ opacity = 0.24, breathStrength = 0.018 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAssembly: { value: 0 },
      uOpacity: { value: opacity },
      uBreath: { value: breathStrength },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aStartPos;
      attribute vec3 aColor;
      attribute float aDelay;

      uniform float uTime;
      uniform float uAssembly;
      uniform float uBreath;

      varying vec3 vColor;
      varying float vEase;

      ${ASSEMBLY_GLSL}

      void main() {
        float ease = 0.0;
        vec3 pos = computeAssembledPosition(
          aStartPos,
          position,
          uAssembly,
          aDelay,
          0.0,
          uBreath,
          0.5,
          uTime,
          ease
        );

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        vColor = aColor;
        vEase = ease;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uTime;

      varying vec3 vColor;
      varying float vEase;

      void main() {
        float pulse = 0.85 + 0.15 * sin(uTime * 1.8);
        gl_FragColor = vec4(vColor * pulse, uOpacity * pow(vEase, 1.6));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export function createGlowingParticleMaterial({
  pixelRatio = 1,
  baseSize = 26.0,
  breathStrength = 0.0,
  auraDrift = false,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAssembly: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uBaseSize: { value: baseSize },
      uBreath: { value: breathStrength },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aStartPos;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aDelay;
      ${auraDrift ? 'attribute float aIsAura;' : ''}

      uniform float uTime;
      uniform float uAssembly;
      uniform float uPixelRatio;
      uniform float uBaseSize;
      uniform float uBreath;

      varying vec3 vColor;
      varying float vPhase;
      varying float vEase;

      ${ASSEMBLY_GLSL}

      void main() {
        float ease = 0.0;
        vec3 pos = computeAssembledPosition(
          aStartPos,
          position,
          uAssembly,
          aDelay,
          aPhase,
          uBreath,
          0.5,
          uTime,
          ease
        );

        ${
          auraDrift
            ? `
        if (aIsAura > 0.5) {
          pos.y += sin(uTime * 0.7 + aPhase) * 0.16 * ease;
          pos.x += cos(uTime * 0.5 + aPhase * 1.3) * 0.12 * ease;
          pos.z += sin(uTime * 0.6 + aPhase * 0.9) * 0.12 * ease;
        }`
            : ''
        }

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float twinkle = 0.82 + 0.36 * sin(uTime * 2.8 + aPhase * 3.0);
        gl_PointSize = aSize * uBaseSize * uPixelRatio * twinkle * (1.0 / max(0.5, -mvPosition.z));

        vColor = aColor;
        vPhase = aPhase;
        vEase = ease;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;

      varying vec3 vColor;
      varying float vPhase;
      varying float vEase;

      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = length(c) * 2.0;
        if (d > 1.0) discard;

        float core = exp(-d * d * 5.2);
        float halo = smoothstep(1.0, 0.0, d) * 0.42;
        float glow = core + halo;

        float shimmer = 0.78 + 0.34 * sin(uTime * 3.2 + vPhase * 2.4);
        gl_FragColor = vec4(vColor * shimmer, glow * (0.25 + 0.75 * vEase));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}
