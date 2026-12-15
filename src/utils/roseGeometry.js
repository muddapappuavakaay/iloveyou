import * as THREE from 'three';
import { TOTAL_LANGUAGES, TOTAL_SENTENCES } from '../data/languages.js';

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
export const PETAL_COUNT = 44;

function seededRandom(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates deterministic botanical parameters for all 44 rose petals
 * arranged along a golden-angle spiral from inner core bud to outer guard petals.
 */
export function createPetalSpecs() {
  const specs = [];
  for (let i = 0; i < PETAL_COUNT; i++) {
    const t = i / (PETAL_COUNT - 1);
    const seed = seededRandom(i * 31 + 7);
    const seed2 = seededRandom(i * 59 + 19);

    const azimuth = i * GOLDEN_ANGLE + (seed - 0.5) * 0.12;
    const baseRadius = 0.025 + Math.pow(t, 1.15) * 0.20;
    const baseY = -0.02 - 0.24 * Math.pow(t, 1.1);

    // Inner core rises tall into a bud; outer layers step slightly lower & wider
    const petalHeight = 1.24 - 0.12 * Math.pow(t, 1.3) + (seed2 - 0.5) * 0.05;
    const openAngle = 0.07 + 0.90 * Math.pow(t, 1.02) + (seed - 0.5) * 0.04;
    const halfArc = 1.48 - 0.52 * Math.pow(t, 0.8) + (seed2 - 0.5) * 0.04;
    const recurve = 0.04 + 0.38 * Math.pow(t, 1.15);
    const belly = 0.07 + 0.24 * Math.pow(t, 0.72);

    specs.push({
      index: i,
      t,
      seed,
      azimuth,
      baseRadius,
      baseY,
      petalHeight,
      openAngle,
      halfArc,
      recurve,
      belly,
    });
  }
  return specs;
}

/**
 * Evaluates a 3D point on petal `p` at local coordinates u in [-1, 1], v in [0, 1].
 */
export function evaluatePetalPoint(p, u, v, target = new THREE.Vector3()) {
  const vClamped = Math.max(0.0001, Math.min(1, v));
  const uClamped = Math.max(-1, Math.min(1, u));

  const wEnv = Math.sin(Math.pow(vClamped, 0.56) * Math.PI * 0.90);
  const topArch = 1.0 - 0.22 * uClamped * uClamped * Math.pow(vClamped, 1.5);

  const theta = uClamped * p.halfArc * (0.24 + 0.76 * wEnv);
  const vAngle = p.openAngle * Math.pow(vClamped, 0.96);

  const flare = Math.sin(vAngle) * p.petalHeight;
  const belly = p.belly * Math.sin(vClamped * Math.PI) * (1.0 - 0.5 * uClamped * uClamped);

  const lipT = Math.max(0, (vClamped - 0.66) / 0.34);
  const lipCurl = lipT * lipT * p.recurve * (0.52 + 0.48 * uClamped * uClamped);

  const r = p.baseRadius + flare + belly + lipCurl;

  const rise = Math.cos(vAngle * 0.86) * p.petalHeight * Math.pow(vClamped, 0.84) * topArch;
  const lipDip = -lipCurl * 0.56;
  const ruffle =
    Math.sin(uClamped * Math.PI * 2.5 + p.seed * 6.2831) *
    0.024 *
    vClamped *
    vClamped *
    (0.25 + 0.75 * p.t);

  const y = p.baseY + rise + lipDip + ruffle;

  // Helical spiral twist inside inner rosebud
  const twist = (1.0 - p.t) * 0.34 * vClamped * (1.0 - 0.3 * Math.abs(uClamped));
  const ang = p.azimuth + theta + twist;

  target.set(r * Math.sin(ang), y, r * Math.cos(ang));
  return target;
}

const _pU1 = new THREE.Vector3();
const _pU2 = new THREE.Vector3();
const _pV1 = new THREE.Vector3();
const _pV2 = new THREE.Vector3();

/**
 * Computes position, tangentU, tangentV, and normal on petal `p` at (u, v).
 */
export function evaluatePetalFrame(p, u, v, posOut, tanUOut, tanVOut, normOut) {
  evaluatePetalPoint(p, u, v, posOut);
  const eps = 0.012;
  evaluatePetalPoint(p, Math.min(1, u + eps), v, _pU2);
  evaluatePetalPoint(p, Math.max(-1, u - eps), v, _pU1);
  evaluatePetalPoint(p, u, Math.min(1, v + eps), _pV2);
  evaluatePetalPoint(p, u, Math.max(0.001, v - eps), _pV1);

  tanUOut.subVectors(_pU2, _pU1).normalize();
  tanVOut.subVectors(_pV2, _pV1).normalize();
  normOut.crossVectors(tanUOut, tanVOut).normalize();
  // Re-orthogonalize tanV so quad has zero skew
  tanVOut.crossVectors(normOut, tanUOut).normalize();
}

/**
 * Computes a botanical rose pink color for a given petal layer `t` and petal coordinate `(u, v)`.
 */
function computePetalColor(t, u, v, seed, colorOut) {
  // Deep velvety rose shadow at lower base -> vibrant rose pink -> luminous sakura blush rim
  const deepBase = new THREE.Color('#500724');
  const midRose = new THREE.Color('#db2777');
  const brightPink = new THREE.Color('#f472b6');
  const blushRim = new THREE.Color('#fbcfe8');
  const pearlTip = new THREE.Color('#fff1f5');

  if (v < 0.42) {
    colorOut.lerpColors(deepBase, midRose, v / 0.42);
  } else if (v < 0.80) {
    colorOut.lerpColors(midRose, brightPink, (v - 0.42) / 0.38);
  } else {
    colorOut.lerpColors(brightPink, blushRim, (v - 0.80) / 0.20);
  }

  // Luminous rim highlight along curled upper edge and side borders
  const edgeGlow = Math.pow(Math.abs(u), 3.0) * 0.24 + Math.pow(Math.max(0, v - 0.84) / 0.16, 1.4) * 0.48;
  colorOut.lerp(pearlTip, Math.min(0.68, edgeGlow));

  const layerTint = (t - 0.5) * 0.12 + (seed - 0.5) * 0.04;
  colorOut.offsetHSL(layerTint * 0.03, -t * 0.04, layerTint * 0.10);
  return colorOut;
}

/**
 * Generates a scattered 3D vortex start position for the assembly intro animation.
 */
function computeScatteredStartPos(targetPos, seed1, seed2, seed3, out) {
  const swirlAngle = Math.atan2(targetPos.x, targetPos.z) + (seed1 - 0.5) * 3.8 + 1.4;
  const radius = 3.2 + seed2 * 7.8;
  const height = targetPos.y + (seed3 - 0.5) * 8.5 + (seed1 - 0.5) * 1.5;
  out.set(Math.cos(swirlAngle) * radius, height, Math.sin(swirlAngle) * radius);
  return out;
}

/**
 * Builds exact 22,186 instanced sentence data across the 44 petals,
 * distributing all 117 languages evenly across the rose.
 */
export function generateRoseSentenceInstances(specs) {
  const count = TOTAL_SENTENCES; // 22186

  // Area weights per petal
  const weights = specs.map((p) => {
    const area = p.petalHeight * p.halfArc * (0.55 + 0.65 * p.t);
    // Boost inner core slightly so center spiral stays dense
    return area * (1.15 - 0.2 * p.t);
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const counts = weights.map((w) => Math.floor((w / totalWeight) * count));
  let assigned = counts.reduce((a, b) => a + b, 0);
  let idx = 0;
  while (assigned < count) {
    counts[idx % PETAL_COUNT] += 1;
    assigned += 1;
    idx += 1;
  }

  // Shuffled deterministic language permutation for balanced distribution
  const langOrder = Array.from({ length: TOTAL_LANGUAGES }, (_, k) => k);
  for (let i = langOrder.length - 1; i > 0; i--) {
    const j = Math.floor(seededRandom(i * 101 + 3) * (i + 1));
    [langOrder[i], langOrder[j]] = [langOrder[j], langOrder[i]];
  }

  const targetPositions = new Float32Array(count * 3);
  const startPositions = new Float32Array(count * 3);
  const tangentUs = new Float32Array(count * 3);
  const tangentVs = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const langIndices = new Float32Array(count);
  const phases = new Float32Array(count);
  const delays = new Float32Array(count);
  const scales = new Float32Array(count);
  const petalTs = new Float32Array(count);
  const petalVs = new Float32Array(count);

  const pos = new THREE.Vector3();
  const tanU = new THREE.Vector3();
  const tanV = new THREE.Vector3();
  const norm = new THREE.Vector3();
  const startPos = new THREE.Vector3();
  const col = new THREE.Color();

  let cursor = 0;

  for (let pIdx = 0; pIdx < PETAL_COUNT; pIdx++) {
    const p = specs[pIdx];
    const n = counts[pIdx];
    const nv = Math.max(8, Math.round(Math.sqrt(n * 0.72)));
    const nu = Math.ceil(n / nv);

    let placed = 0;
    for (let iv = 0; iv < nv && placed < n; iv++) {
      for (let iu = 0; iu < nu && placed < n; iu++) {
        const s1 = seededRandom(cursor * 13 + 5);
        const s2 = seededRandom(cursor * 29 + 11);
        const s3 = seededRandom(cursor * 47 + 17);
        const s4 = seededRandom(cursor * 61 + 23);

        const rawU = (iu + 0.15 + s1 * 0.7) / nu;
        const rawV = (iv + 0.15 + s2 * 0.7) / nv;

        // Bias slightly toward upper petal body & rim while keeping lower base covered
        const u = rawU * 2.0 - 1.0;
        const v = Math.pow(rawV, 0.80);

        evaluatePetalFrame(p, u, v, pos, tanU, tanV, norm);
        computePetalColor(p.t, u, v, s3, col);
        computeScatteredStartPos(pos, s1, s2, s4, startPos);

        const i3 = cursor * 3;
        targetPositions[i3] = pos.x;
        targetPositions[i3 + 1] = pos.y;
        targetPositions[i3 + 2] = pos.z;

        startPositions[i3] = startPos.x;
        startPositions[i3 + 1] = startPos.y;
        startPositions[i3 + 2] = startPos.z;

        tangentUs[i3] = tanU.x;
        tangentUs[i3 + 1] = tanU.y;
        tangentUs[i3 + 2] = tanU.z;

        tangentVs[i3] = tanV.x;
        tangentVs[i3 + 1] = tanV.y;
        tangentVs[i3 + 2] = tanV.z;

        colors[i3] = col.r;
        colors[i3 + 1] = col.g;
        colors[i3 + 2] = col.b;

        langIndices[cursor] = langOrder[cursor % TOTAL_LANGUAGES];
        phases[cursor] = s1 * Math.PI * 2;
        // Stagger assembly from inner core outward
        delays[cursor] = p.t * 0.34 + s4 * 0.12;
        // Slightly larger phrases on outer petals, delicate tiny phrases inside bud
        scales[cursor] = (0.72 + 0.42 * p.t) * (0.85 + s3 * 0.38);
        petalTs[cursor] = p.t;
        petalVs[cursor] = v;

        cursor += 1;
        placed += 1;
      }
    }
  }

  return {
    count,
    targetPositions,
    startPositions,
    tangentUs,
    tangentVs,
    colors,
    langIndices,
    phases,
    delays,
    scales,
    petalTs,
    petalVs,
  };
}

/**
 * Generates glowing curved rim & botanical vein line segments for all petals.
 */
export function generateRoseLineSegments(specs) {
  const positions = [];
  const startPositions = [];
  const colors = [];
  const delays = [];

  const rimSteps = 38;
  const sideSteps = 24;
  const veinSteps = 18;
  const veinUs = [-0.55, -0.26, 0, 0.26, 0.55];

  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();
  const sA = new THREE.Vector3();
  const sB = new THREE.Vector3();
  const rimCol = new THREE.Color('#fbcfe8');
  const veinCol = new THREE.Color('#ec4899');

  const pushSegment = (a, b, colA, colB, delay, seedIdx) => {
    const r1 = seededRandom(seedIdx * 17 + 1);
    const r2 = seededRandom(seedIdx * 23 + 2);
    const r3 = seededRandom(seedIdx * 37 + 3);
    computeScatteredStartPos(a, r1, r2, r3, sA);
    computeScatteredStartPos(b, r1, r2, r3, sB);

    positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    startPositions.push(sA.x, sA.y, sA.z, sB.x, sB.y, sB.z);
    colors.push(colA.r, colA.g, colA.b, colB.r, colB.g, colB.b);
    delays.push(delay, delay);
  };

  let segCounter = 0;

  for (let i = 0; i < specs.length; i++) {
    const p = specs[i];
    const delay = p.t * 0.35 + 0.08;

    // Top curved rim (v = 1)
    for (let s = 0; s < rimSteps; s++) {
      const u1 = -1 + (2 * s) / rimSteps;
      const u2 = -1 + (2 * (s + 1)) / rimSteps;
      evaluatePetalPoint(p, u1, 1.0, pA);
      evaluatePetalPoint(p, u2, 1.0, pB);
      pushSegment(pA, pB, rimCol, rimCol, delay, segCounter++);
    }

    // Left and right curved edges (u = -1, u = 1)
    for (const sideU of [-1, 1]) {
      for (let s = 0; s < sideSteps; s++) {
        const v1 = 0.08 + (0.92 * s) / sideSteps;
        const v2 = 0.08 + (0.92 * (s + 1)) / sideSteps;
        evaluatePetalPoint(p, sideU, v1, pA);
        evaluatePetalPoint(p, sideU, v2, pB);
        const c1 = veinCol.clone().lerp(rimCol, v1);
        const c2 = veinCol.clone().lerp(rimCol, v2);
        pushSegment(pA, pB, c1, c2, delay, segCounter++);
      }
    }

    // Subtle interior longitudinal veins
    for (const vu of veinUs) {
      for (let s = 0; s < veinSteps; s++) {
        const v1 = 0.12 + (0.84 * s) / veinSteps;
        const v2 = 0.12 + (0.84 * (s + 1)) / veinSteps;
        evaluatePetalPoint(p, vu, v1, pA);
        evaluatePetalPoint(p, vu, v2, pB);
        const c1 = veinCol.clone().multiplyScalar(0.45);
        const c2 = veinCol.clone().multiplyScalar(0.45);
        pushSegment(pA, pB, c1, c2, delay + 0.04, segCounter++);
      }
    }
  }

  return {
    positions: new Float32Array(positions),
    startPositions: new Float32Array(startPositions),
    colors: new Float32Array(colors),
    delays: new Float32Array(delays),
  };
}

/**
 * Generates glowing shimmer point particles on petal rims, rose heart, and floating aura.
 */
export function generateRoseDustParticles(specs) {
  const rimCount = 3400;
  const auraCount = 1600;
  const total = rimCount + auraCount;

  const targetPositions = new Float32Array(total * 3);
  const startPositions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const delays = new Float32Array(total);
  const isAura = new Float32Array(total);

  const pos = new THREE.Vector3();
  const start = new THREE.Vector3();
  const col = new THREE.Color();

  for (let i = 0; i < total; i++) {
    const r1 = seededRandom(i * 19 + 3);
    const r2 = seededRandom(i * 37 + 9);
    const r3 = seededRandom(i * 53 + 13);
    const r4 = seededRandom(i * 71 + 21);

    if (i < rimCount) {
      const pIdx = Math.floor(r1 * PETAL_COUNT);
      const p = specs[pIdx];
      const onRim = r2 > 0.35;
      const u = (r3 - 0.5) * 2.0;
      const v = onRim ? 0.90 + r4 * 0.10 : 0.18 + r4 * 0.82;
      evaluatePetalPoint(p, u, v, pos);
      pos.x += (r2 - 0.5) * 0.018;
      pos.y += (r3 - 0.5) * 0.018;
      pos.z += (r4 - 0.5) * 0.018;

      col.set(onRim ? '#fbcfe8' : '#ec4899').lerp(new THREE.Color('#ffffff'), onRim ? 0.22 * r4 : 0.05);
      sizes[i] = onRim ? 0.72 + r4 * 0.75 : 0.55 + r4 * 0.65;
      delays[i] = p.t * 0.36 + r4 * 0.12;
      isAura[i] = 0.0;
    } else {
      const angle = r1 * Math.PI * 2;
      const rad = 0.7 + Math.pow(r2, 0.75) * 2.6;
      const y = -2.0 + r3 * 3.8;
      pos.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);

      col.set('#f472b6').multiplyScalar(0.58 + 0.3 * r4);
      sizes[i] = 0.45 + r4 * 0.75;
      delays[i] = 0.2 + r4 * 0.3;
      isAura[i] = 1.0;
    }

    computeScatteredStartPos(pos, r1, r2, r3, start);
    const i3 = i * 3;
    targetPositions[i3] = pos.x;
    targetPositions[i3 + 1] = pos.y;
    targetPositions[i3 + 2] = pos.z;

    startPositions[i3] = start.x;
    startPositions[i3 + 1] = start.y;
    startPositions[i3 + 2] = start.z;

    colors[i3] = col.r;
    colors[i3 + 1] = col.g;
    colors[i3 + 2] = col.b;

    phases[i] = r2 * Math.PI * 2;
  }

  return {
    count: total,
    targetPositions,
    startPositions,
    colors,
    sizes,
    phases,
    delays,
    isAura,
  };
}

/**
 * Shared botanical stem curve attached cleanly to the rose calyx at (0, -0.20, 0).
 */
export function createStemCurve() {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.18, 0.0),
    new THREE.Vector3(0.02, -0.72, 0.03),
    new THREE.Vector3(-0.06, -1.42, 0.05),
    new THREE.Vector3(0.03, -2.14, -0.02),
    new THREE.Vector3(0.08, -2.85, -0.05),
  ]);
}

/**
 * Generates glowing botanical stem, receptacle calyx, 5 sepals, and subtle thorns.
 */
export function generateStemGeometryData() {
  const curve = createStemCurve();

  const pPos = [];
  const pStart = [];
  const pCol = [];
  const pSize = [];
  const pPhase = [];
  const pDelay = [];

  const linePos = [];
  const lineStart = [];
  const lineCol = [];
  const lineDelay = [];

  const stemDark = new THREE.Color('#14532d');
  const stemMid = new THREE.Color('#22c55e');
  const stemGlow = new THREE.Color('#86efac');
  const sepalTip = new THREE.Color('#bbf7d0');
  const tmpStart = new THREE.Vector3();
  const tmpCol = new THREE.Color();

  const pushParticle = (pt, col, size, delay, seedIdx) => {
    const r1 = seededRandom(seedIdx * 11 + 2);
    const r2 = seededRandom(seedIdx * 23 + 5);
    const r3 = seededRandom(seedIdx * 41 + 7);
    computeScatteredStartPos(pt, r1, r2, r3, tmpStart);
    pPos.push(pt.x, pt.y, pt.z);
    pStart.push(tmpStart.x, tmpStart.y, tmpStart.z);
    pCol.push(col.r, col.g, col.b);
    pSize.push(size);
    pPhase.push(r1 * Math.PI * 2);
    pDelay.push(delay);
  };

  const pushLine = (a, b, cA, cB, delay, seedIdx) => {
    const r1 = seededRandom(seedIdx * 13 + 1);
    const r2 = seededRandom(seedIdx * 29 + 3);
    const r3 = seededRandom(seedIdx * 43 + 9);
    const sA = new THREE.Vector3();
    const sB = new THREE.Vector3();
    computeScatteredStartPos(a, r1, r2, r3, sA);
    computeScatteredStartPos(b, r1, r2, r3, sB);
    linePos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    lineStart.push(sA.x, sA.y, sA.z, sB.x, sB.y, sB.z);
    lineCol.push(cA.r, cA.g, cA.b, cB.r, cB.g, cB.b);
    lineDelay.push(delay, delay);
  };

  // 1. Stem cylinder particles & longitudinal glowing fibers
  const rings = 95;
  const perRing = 20;
  let idx = 0;

  const frames = curve.computeFrenetFrames(rings, false);
  const fiberStrands = 10;
  const prevStrandPts = new Array(fiberStrands);

  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const center = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Swell gently into receptacle near t=0..0.09
    const calyxBulge = t < 0.1 ? Math.sin((t / 0.1) * Math.PI) * 0.13 : 0;
    const radius = 0.058 * (1 - 0.18 * t) + calyxBulge;

    for (let j = 0; j < perRing; j++) {
      const s = seededRandom(idx * 17 + 4);
      const ang = (j / perRing) * Math.PI * 2 + s * 0.35;
      const radialJitter = radius * (0.85 + 0.25 * s);
      const pt = center
        .clone()
        .addScaledVector(N, Math.cos(ang) * radialJitter)
        .addScaledVector(B, Math.sin(ang) * radialJitter);

      tmpCol.lerpColors(stemMid, stemDark, t * 0.45 + s * 0.25);
      if (s > 0.72) tmpCol.lerp(stemGlow, 0.45);
      pushParticle(pt, tmpCol, 0.85 + s * 0.7, 0.05 + t * 0.25, idx++);
    }

    // Fiber lines
    for (let f = 0; f < fiberStrands; f++) {
      const ang = (f / fiberStrands) * Math.PI * 2 + t * 0.8;
      const pt = center
        .clone()
        .addScaledVector(N, Math.cos(ang) * radius)
        .addScaledVector(B, Math.sin(ang) * radius);
      if (prevStrandPts[f]) {
        const cA = stemMid.clone().lerp(stemGlow, 0.25);
        pushLine(prevStrandPts[f], pt, cA, cA, 0.05 + t * 0.22, idx++);
      }
      prevStrandPts[f] = pt;
    }
  }

  // 2. Five green sepals flaring gracefully under the outer rose petals
  const sepalCount = 5;
  for (let sIdx = 0; sIdx < sepalCount; sIdx++) {
    const baseAng = (sIdx / sepalCount) * Math.PI * 2 + 0.35;
    const sepalParticles = 140;
    for (let k = 0; k < sepalParticles; k++) {
      const r1 = seededRandom(idx * 7 + 3);
      const r2 = seededRandom(idx * 19 + 8);
      const v = Math.pow(r1, 0.75); // base -> tip
      const u = (r2 - 0.5) * 2.0; // -1..1 width

      const width = (1 - v) * (0.11 + 0.08 * Math.sin(v * Math.PI));
      const len = 0.62;
      const rad = 0.14 + v * len;
      const y = -0.28 - 0.12 * Math.sin(v * Math.PI * 0.75) - 0.12 * v * v;
      const ang = baseAng + u * width * 1.8;

      const pt = new THREE.Vector3(Math.sin(ang) * rad, y, Math.cos(ang) * rad);
      tmpCol.lerpColors(stemMid, sepalTip, v * 0.65);
      pushParticle(pt, tmpCol, 0.9 + r2 * 0.7, 0.12 + v * 0.18, idx++);
    }

    // Sepal center rib & outer edges
    const ribSteps = 12;
    for (const edgeU of [-1, 0, 1]) {
      let prev = null;
      for (let r = 0; r <= ribSteps; r++) {
        const v = r / ribSteps;
        const width = (1 - v) * (0.11 + 0.08 * Math.sin(v * Math.PI));
        const rad = 0.14 + v * 0.62;
        const y = -0.28 - 0.12 * Math.sin(v * Math.PI * 0.75) - 0.12 * v * v;
        const ang = baseAng + edgeU * width * 1.8;
        const pt = new THREE.Vector3(Math.sin(ang) * rad, y, Math.cos(ang) * rad);
        if (prev) {
          pushLine(prev, pt, stemMid, sepalTip, 0.14 + v * 0.15, idx++);
        }
        prev = pt;
      }
    }
  }

  // 3. Subtle botanical thorns along the stem
  const thornPositions = [0.22, 0.42, 0.61, 0.80];
  thornPositions.forEach((tt, tIdx) => {
    const origin = curve.getPointAt(tt);
    const angle = tIdx * 2.2 + 0.6;
    const dir = new THREE.Vector3(Math.cos(angle), 0.38, Math.sin(angle)).normalize();
    const thornLen = 0.13;
    for (let k = 0; k < 24; k++) {
      const frac = k / 23;
      const pt = origin.clone().addScaledVector(dir, frac * thornLen);
      const jitter = (1 - frac) * 0.02;
      pt.x += (seededRandom(idx * 5) - 0.5) * jitter;
      pt.z += (seededRandom(idx * 9) - 0.5) * jitter;
      tmpCol.lerpColors(stemDark, stemGlow, frac * 0.7);
      pushParticle(pt, tmpCol, 0.85, 0.18 + tt * 0.15, idx++);
    }
  });

  return {
    particles: {
      count: pPos.length / 3,
      targetPositions: new Float32Array(pPos),
      startPositions: new Float32Array(pStart),
      colors: new Float32Array(pCol),
      sizes: new Float32Array(pSize),
      phases: new Float32Array(pPhase),
      delays: new Float32Array(pDelay),
    },
    lines: {
      positions: new Float32Array(linePos),
      startPositions: new Float32Array(lineStart),
      colors: new Float32Array(lineCol),
      delays: new Float32Array(lineDelay),
    },
  };
}

/**
 * Generates 3 compound rose leaves (petiole + 3 serrated leaflets each)
 * seamlessly attached to the stem curve.
 */
export function generateLeavesGeometryData() {
  const curve = createStemCurve();

  const pPos = [];
  const pStart = [];
  const pCol = [];
  const pSize = [];
  const pPhase = [];
  const pDelay = [];

  const linePos = [];
  const lineStart = [];
  const lineCol = [];
  const lineDelay = [];

  const leafDeep = new THREE.Color('#15803d');
  const leafMid = new THREE.Color('#22c55e');
  const leafBright = new THREE.Color('#86efac');
  const leafRim = new THREE.Color('#bbf7d0');
  const tmpStart = new THREE.Vector3();
  const tmpCol = new THREE.Color();

  let seedCounter = 1;

  const pushParticle = (pt, col, size, delay) => {
    const r1 = seededRandom(seedCounter * 13 + 3);
    const r2 = seededRandom(seedCounter * 29 + 7);
    const r3 = seededRandom(seedCounter * 43 + 11);
    seedCounter++;
    computeScatteredStartPos(pt, r1, r2, r3, tmpStart);
    pPos.push(pt.x, pt.y, pt.z);
    pStart.push(tmpStart.x, tmpStart.y, tmpStart.z);
    pCol.push(col.r, col.g, col.b);
    pSize.push(size);
    pPhase.push(r1 * Math.PI * 2);
    pDelay.push(delay);
  };

  const pushLine = (a, b, cA, cB, delay) => {
    const r1 = seededRandom(seedCounter * 17 + 5);
    const r2 = seededRandom(seedCounter * 31 + 9);
    const r3 = seededRandom(seedCounter * 53 + 13);
    seedCounter++;
    const sA = new THREE.Vector3();
    const sB = new THREE.Vector3();
    computeScatteredStartPos(a, r1, r2, r3, sA);
    computeScatteredStartPos(b, r1, r2, r3, sB);
    linePos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    lineStart.push(sA.x, sA.y, sA.z, sB.x, sB.y, sB.z);
    lineCol.push(cA.r, cA.g, cA.b, cB.r, cB.g, cB.b);
    lineDelay.push(delay, delay);
  };

  /**
   * Builds a single serrated rose leaflet in 3D space starting at `origin` along basis `(forward, side, up)`.
   */
  const buildLeaflet = (origin, forward, side, up, length, maxWidth, baseDelay) => {
    const sampleLeaflet = (u, v) => {
      // Serrated elliptical rose leaf silhouette
      const baseEnv = Math.sin(Math.pow(v, 0.65) * Math.PI) * (1.0 - 0.15 * v);
      const serration = 1.0 + 0.08 * Math.sin(v * Math.PI * 10.0) * Math.pow(Math.abs(u), 1.5);
      const w = baseEnv * maxWidth * serration;
      const archY = Math.sin(v * Math.PI * 0.85) * 0.08 - v * v * 0.14;
      const vFold = Math.abs(u) * 0.04 * Math.sin(v * Math.PI);

      return origin
        .clone()
        .addScaledVector(forward, v * length)
        .addScaledVector(side, u * w)
        .addScaledVector(up, archY + vFold);
    };

    // Dense glowing surface particles
    const nv = 24;
    const nu = 16;
    for (let iv = 0; iv < nv; iv++) {
      for (let iu = 0; iu < nu; iu++) {
        const s1 = seededRandom(seedCounter * 7 + 1);
        const s2 = seededRandom(seedCounter * 19 + 3);
        const v = (iv + 0.2 + s1 * 0.6) / nv;
        const u = ((iu + 0.2 + s2 * 0.6) / nu) * 2.0 - 1.0;

        const pt = sampleLeaflet(u, v);
        const isEdge = Math.abs(u) > 0.78 || v > 0.9;
        tmpCol.lerpColors(leafDeep, leafMid, v * 0.7 + Math.abs(u) * 0.3);
        if (isEdge) tmpCol.lerp(leafRim, 0.55);
        else if (Math.abs(u) < 0.12) tmpCol.lerp(leafBright, 0.45); // glowing midrib

        pushParticle(pt, tmpCol, isEdge ? 1.05 : 0.8 + s1 * 0.5, baseDelay + v * 0.14);
      }
    }

    // Outer serrated boundary lines
    const edgeSteps = 22;
    for (const sideSign of [-1, 1]) {
      let prev = null;
      for (let s = 0; s <= edgeSteps; s++) {
        const v = s / edgeSteps;
        const pt = sampleLeaflet(sideSign, v);
        if (prev) {
          pushLine(prev, pt, leafMid, leafRim, baseDelay + 0.05);
        }
        prev = pt;
      }
    }

    // Midrib line
    let prevMid = null;
    for (let s = 0; s <= 14; s++) {
      const v = s / 14;
      const pt = sampleLeaflet(0, v);
      if (prevMid) {
        pushLine(prevMid, pt, leafBright, leafRim, baseDelay + 0.03);
      }
      prevMid = pt;
    }

    // Diagonal lateral veins
    for (let k = 1; k <= 5; k++) {
      const vStart = k * 0.15;
      const vEnd = Math.min(0.95, vStart + 0.16);
      for (const sideSign of [-1, 1]) {
        const p0 = sampleLeaflet(0, vStart);
        const p1 = sampleLeaflet(sideSign * 0.5, (vStart + vEnd) * 0.5);
        const p2 = sampleLeaflet(sideSign * 0.92, vEnd);
        pushLine(p0, p1, leafMid, leafBright, baseDelay + 0.07);
        pushLine(p1, p2, leafMid, leafBright, baseDelay + 0.09);
      }
    }
  };

  // Three lush compound leaves arranged harmoniously around the stem
  const leafConfigs = [
    { stemT: 0.28, yaw: 0.45, pitch: 0.28, scale: 0.96, delay: 0.16 },
    { stemT: 0.49, yaw: 2.55, pitch: 0.22, scale: 1.08, delay: 0.22 },
    { stemT: 0.70, yaw: -1.45, pitch: 0.18, scale: 1.0, delay: 0.28 },
  ];

  leafConfigs.forEach((cfg) => {
    const attachPt = curve.getPointAt(cfg.stemT);
    const forward = new THREE.Vector3(Math.cos(cfg.yaw), cfg.pitch, Math.sin(cfg.yaw)).normalize();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3().crossVectors(worldUp, forward).normalize();
    const up = new THREE.Vector3().crossVectors(forward, side).normalize();

    // Petiole (leaf stalk) connecting stem to leaflets
    const petioleLen = 0.42 * cfg.scale;
    let prevPet = null;
    for (let s = 0; s <= 12; s++) {
      const f = s / 12;
      const pt = attachPt
        .clone()
        .addScaledVector(forward, f * petioleLen)
        .addScaledVector(up, Math.sin(f * Math.PI) * 0.04);
      pushParticle(pt, leafMid, 0.95, cfg.delay);
      if (prevPet) {
        pushLine(prevPet, pt, leafMid, leafBright, cfg.delay);
      }
      prevPet = pt;
    }

    const tipOrigin = attachPt.clone().addScaledVector(forward, petioleLen);

    // Terminal center leaflet
    buildLeaflet(
      tipOrigin,
      forward.clone().addScaledVector(up, -0.15).normalize(),
      side,
      up,
      0.72 * cfg.scale,
      0.27 * cfg.scale,
      cfg.delay + 0.04
    );

    // Two lateral leaflets branching left & right
    const midOrigin = attachPt.clone().addScaledVector(forward, petioleLen * 0.65);
    for (const sSign of [-1, 1]) {
      const latFwd = forward
        .clone()
        .multiplyScalar(0.45)
        .addScaledVector(side, sSign * 0.88)
        .addScaledVector(up, -0.06)
        .normalize();
      const latSide = new THREE.Vector3().crossVectors(up, latFwd).normalize();
      const latUp = new THREE.Vector3().crossVectors(latFwd, latSide).normalize();

      buildLeaflet(
        midOrigin,
        latFwd,
        latSide,
        latUp,
        0.52 * cfg.scale,
        0.20 * cfg.scale,
        cfg.delay + 0.06
      );
    }
  });

  return {
    particles: {
      count: pPos.length / 3,
      targetPositions: new Float32Array(pPos),
      startPositions: new Float32Array(pStart),
      colors: new Float32Array(pCol),
      sizes: new Float32Array(pSize),
      phases: new Float32Array(pPhase),
      delays: new Float32Array(pDelay),
    },
    lines: {
      positions: new Float32Array(linePos),
      startPositions: new Float32Array(lineStart),
      colors: new Float32Array(lineCol),
      delays: new Float32Array(lineDelay),
    },
  };
}
