import * as THREE from 'three';
import { LANGUAGES } from '../data/languages.js';

export const ATLAS_COLS = 8;
export const ATLAS_ROWS = 16;
export const ATLAS_SIZE = 2048;

const FONT_STACK =
  '"Cormorant Garamond", "Segoe UI", "Nirmala UI", "Malgun Gothic", "Meiryo", "Microsoft YaHei", "Leelawadee UI", "Sylfaen", "Ebrima", sans-serif';

/**
 * Generates a 2048x2048 CanvasTexture atlas containing all 117 "I Love You" phrases.
 * Each cell is 256x128 px (2:1 aspect) with crisp white typography and a subtle glow.
 */
export function createLanguageAtlasTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_SIZE;
  canvas.height = ATLAS_SIZE;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);

  const cellW = ATLAS_SIZE / ATLAS_COLS; // 256
  const cellH = ATLAS_SIZE / ATLAS_ROWS; // 128
  const maxTextW = cellW - 22;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  LANGUAGES.forEach((entry, index) => {
    const col = index % ATLAS_COLS;
    const row = Math.floor(index / ATLAS_COLS);
    const cx = col * cellW + cellW * 0.5;
    const cy = row * cellH + cellH * 0.5;

    let fontSize = 38;
    ctx.font = `500 ${fontSize}px ${FONT_STACK}`;
    let measured = ctx.measureText(entry.phrase).width;

    while (measured > maxTextW && fontSize > 16) {
      fontSize -= 2;
      ctx.font = `500 ${fontSize}px ${FONT_STACK}`;
      measured = ctx.measureText(entry.phrase).width;
    }

    // Soft outer glow pass for luminous petal appearance
    ctx.save();
    ctx.shadowColor = 'rgba(255, 210, 230, 0.9)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fillText(entry.phrase, cx, cy);

    // Crisp inner core pass
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(entry.phrase, cx, cy);
    ctx.restore();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  return texture;
}

/**
 * Returns [uOffset, vOffset, uScale, vScale] in WebGL UV space (origin bottom-left)
 * for a given language index [0..116].
 */
export function getAtlasCellUV(index) {
  const col = index % ATLAS_COLS;
  const row = Math.floor(index / ATLAS_COLS);
  const uScale = 1 / ATLAS_COLS;
  const vScale = 1 / ATLAS_ROWS;
  const uOffset = col * uScale;
  const vOffset = 1 - (row + 1) * vScale;
  return [uOffset, vOffset, uScale, vScale];
}
