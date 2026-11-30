import type { Particle } from './types';

export interface ParticleSpriteMatrix {
  readonly width: number;
  readonly height: number;
  readonly rows: readonly string[];
}

export type ParticleSpritePalette = Record<string, string>;

function makeMat(rows: readonly string[]): ParticleSpriteMatrix {
  return {
    width: rows[0]?.length ?? 0,
    height: rows.length,
    rows,
  };
}

/**
 * 4-frame SNK Metal Slug billowing dust & smoke puff sequence (14x14):
 * Frame 0: Compact dense puff -> Frame 1: Full cel-shaded cloud ->
 * Frame 2: Breaking curl ring -> Frame 3: Wispy dissipating motes.
 * Tokens: K=outline, W=sunlit cream crown, C=primary color, S=cel shadow.
 */
export const DUST_SMOKE_FRAMES: readonly ParticleSpriteMatrix[] = [
  makeMat([
    '..............',
    '..............',
    '....KKKKKK....',
    '...KWWWWWCK...',
    '..KWWCCCCCSK..',
    '..KWCCCCCSSK..',
    '..KCCCCCSSSK..',
    '..KCCCSSSSSK..',
    '...KSSSSSSK...',
    '....KKKKKK....',
    '..............',
    '..............',
    '..............',
    '..............',
  ]),
  makeMat([
    '....KKKKKK....',
    '..KKWWWWWCK...',
    '.KWWCCCCCCKK..',
    '.KWCCCCCCCWCK.',
    'KWWCCCCCCCSSK.',
    'KWCCCCCCCSSSSK',
    'KCCCCCCCSSSSSK',
    'KCCCCCSSSSSSSK',
    '.KCCSSSSSSSSK.',
    '.KKSSSSSSSSKK.',
    '...KKSSSSKK...',
    '.....KKKK.....',
    '..............',
    '..............',
  ]),
  makeMat([
    '...KKKKKK.....',
    '.KKWWWWWCKK...',
    'KWWCCKKCCWCK..',
    'KWCCK..KCCSSK.',
    'KCCK....KCSSSK',
    'KCSK....KSSSSK',
    'KSSK...KKSSSK.',
    '.KSSKKKSSSSK..',
    '..KKSSSSSKK...',
    '....KKKKK.....',
    '..............',
    '..............',
    '..............',
    '..............',
  ]),
  makeMat([
    '..............',
    '..KKKK........',
    '.KWWCK...KKK..',
    '.KCCSK..KCCSK.',
    '..KKK....KKK..',
    '..............',
    '.KKK......KK..',
    'KCSK.....KSSK.',
    '.KK.......KK..',
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
  ]),
];

/**
 * 4-frame SNK Metal Slug starburst spark sequence (12x12):
 * Frame 0: Hot impact core -> Frame 1: Explosive 8-point starburst ->
 * Frame 2: Crisp 4-point cross twinkle -> Frame 3: Fading diamond glint.
 */
export const SPARK_FRAMES: readonly ParticleSpriteMatrix[] = [
  makeMat([
    '............',
    '............',
    '....KKKK....',
    '...KCCCCK...',
    '..KCWWWWCK..',
    '..KCWWWWCK..',
    '..KCWWWWCK..',
    '...KCCCCK...',
    '....KKKK....',
    '............',
    '............',
    '............',
  ]),
  makeMat([
    '.....KK.....',
    '....KCCK....',
    '.KK.KCCK.KK.',
    '.KCKKWWKKCK.',
    '..KKWWWWKK..',
    'KKCWWWWWWCKK',
    'KKCWWWWWWCKK',
    '..KKWWWWKK..',
    '.KCKKWWKKCK.',
    '.KK.KCCK.KK.',
    '....KCCK....',
    '.....KK.....',
  ]),
  makeMat([
    '.....KK.....',
    '....KSSK....',
    '....KCCK....',
    '....KWWK....',
    '.KKKKWWKKKK.',
    'KSSCCWWCCSSK',
    '.KKKKWWKKKK.',
    '....KWWK....',
    '....KCCK....',
    '....KSSK....',
    '.....KK.....',
    '............',
  ]),
  makeMat([
    '............',
    '............',
    '.....KK.....',
    '....KCCK....',
    '...KCWWCK...',
    '...KCWWCK...',
    '....KCCK....',
    '.....KK.....',
    '............',
    '............',
    '............',
    '............',
  ]),
];

/**
 * 3-frame directional kinetic slash streak sequence (14x8) — aligned & stretched along velocity!
 */
export const SLASH_FRAMES: readonly ParticleSpriteMatrix[] = [
  makeMat([
    '....KKKKKKKK..',
    '..KKCCCCCCCCK.',
    'KKCCWWWWWWWWCK',
    'KCCWWWWWWWWWSK',
    'KKCCWWWWWWWWCK',
    '..KKCCCCCCCCK.',
    '....KKKKKKKK..',
    '..............',
  ]),
  makeMat([
    '......KKKKKK..',
    '...KKKSSSSSSK.',
    '.KKSSCCCCCCCK.',
    'KSSCCWWWWWWCK.',
    '.KKSSCCCCCCCK.',
    '...KKKSSSSSSK.',
    '......KKKKKK..',
    '..............',
  ]),
  makeMat([
    '..............',
    '.....KKKKKK...',
    '..KKKSSSSSSK..',
    '.KSSCCCCCCCK..',
    '..KKKSSSSSSK..',
    '.....KKKKKK...',
    '..............',
    '..............',
  ]),
];

/**
 * 4-frame spinning faceted Ordem Jade elemental diamond sequence (10x10).
 */
export const DIAMOND_CRYSTAL_FRAMES: readonly ParticleSpriteMatrix[] = [
  makeMat([
    '....KK....',
    '...KWWK...',
    '..KWWCCK..',
    '.KWWCCCCK.',
    'KWWCCCCSSK',
    'KCCCCCCSSK',
    '.KCCCCSSK.',
    '..KCCSSK..',
    '...KSSK...',
    '....KK....',
  ]),
  makeMat([
    '....KK....',
    '...KWWK...',
    '...KWWK...',
    '..KWCCCK..',
    '..KWCCSK..',
    '..KCCSSK..',
    '..KCSSSK..',
    '...KSSK...',
    '...KSSK...',
    '....KK....',
  ]),
  makeMat([
    '....KK....',
    '....KWK...',
    '...KWWK...',
    '...KWCK...',
    '...KCSK...',
    '...KCSK...',
    '...KSSK...',
    '....KSK...',
    '....KK....',
    '..........',
  ]),
  makeMat([
    '..........',
    '....KK....',
    '...KWWK...',
    '..KWWCCK..',
    '..KCCSSK..',
    '...KSSK...',
    '....KK....',
    '..........',
    '..........',
    '..........',
  ]),
];

/**
 * 4-frame tumbling geometric debris shard sequence (10x10) for combat hits, wall breaks & landings.
 */
export const DEBRIS_SHARD_FRAMES: readonly ParticleSpriteMatrix[] = [
  makeMat([
    '..........',
    '...KKKK...',
    '..KWWWWK..',
    '.KWCCCCSK.',
    '.KCCCCSSK.',
    '..KSSSSK..',
    '...KKKK...',
    '..........',
    '..........',
    '..........',
  ]),
  makeMat([
    '..........',
    '....KKK...',
    '...KWWCK..',
    '..KWWCCSK.',
    '..KCCSSSK.',
    '...KSSSK..',
    '....KKK...',
    '..........',
    '..........',
    '..........',
  ]),
  makeMat([
    '..........',
    '..........',
    '..KKKKKK..',
    '.KWWWWCCK.',
    '.KCCCCSSK.',
    '..KSSSSK..',
    '...KKKK...',
    '..........',
    '..........',
    '..........',
  ]),
  makeMat([
    '..........',
    '..........',
    '...KKKK...',
    '..KWCCSK..',
    '..KCSSSK..',
    '...KKKK...',
    '..........',
    '..........',
    '..........',
    '..........',
  ]),
];

/**
 * 4-frame Ordem Jade (Blue) Crystalline Octagonal Stance-Switch Burst Ring (24x24):
 * Precision faceted jade geometry with corner sparkles!
 */
export const BLUE_BURST_RING_FRAMES: readonly ParticleSpriteMatrix[] = [
  makeMat([
    '........................',
    '........................',
    '........................',
    '.........KKKKKK.........',
    '.......KKWWWWWWKK.......',
    '.....KKWWCCCCCCWWKK.....',
    '....KWWCCKKKKKKCCWWK....',
    '...KWCCKK......KKCCWK...',
    '...KWCK..........KCWK...',
    '..KWWCK..........KCWWK..',
    '..KWWCK..........KCWWK..',
    '..KWCCK..........KCCWK..',
    '..KWCCK..........KCCWK..',
    '..KSSCK..........KCSSK..',
    '..KSSCK..........KCSSK..',
    '...KSCK..........KCSK...',
    '...KSSCKK......KKCSSK...',
    '....KSSCCKKKKKKCCSSK....',
    '.....KKSSCCCCCCSSKK.....',
    '.......KKSSSSSSKK.......',
    '.........KKKKKK.........',
    '........................',
    '........................',
    '........................',
  ]),
  makeMat([
    '...........KK...........',
    '..........KWWK..........',
    '.......KKKKWWKKKK.......',
    '.....KKWWCCCCCCWWKK.....',
    '....KWWCCKKKKKKCCWWK....',
    '...KWCCKK......KKCCWK...',
    '..KWCCK..........KCCWK..',
    '..KCCK............KCCK..',
    '.KWWCK............KCWWK.',
    '.KWCK..............KCWK.',
    'KKWWK..............KWWKK',
    'KWWCK..............KCWWK',
    'KSSCK..............KCSSK',
    'KKSSK..............KSSKK',
    '.KSCK..............KCSK.',
    '.KSSCK............KCSSK.',
    '..KSSK............KSSK..',
    '..KSSCK..........KCSSK..',
    '...KSSCKK......KKCSSK...',
    '....KSSCCKKKKKKCCSSK....',
    '.....KKSSCCCCCCSSKK.....',
    '.......KKKKWWKKKK.......',
    '..........KWWK..........',
    '...........KK...........',
  ]),
  makeMat([
    '..........KKKK..........',
    '.........KWWWWK.........',
    '......KKK.KKKK.KKK......',
    '....KKWWK......KWWKK....',
    '...KWWCK........KCWWK...',
    '..KWWCK..........KCWWK..',
    '..KCCK............KCCK..',
    '........................',
    '.KWWK..............KWWK.',
    'KWWCK..............KCWWK',
    'KWCK................KCWK',
    'KSCK................KCSK',
    'KSSCK..............KCSSK',
    '.KSSK..............KSSK.',
    '........................',
    '..KSSK............KSSK..',
    '..KSSCK..........KCSSK..',
    '...KSSCK........KCSSK...',
    '....KKSSK......KSSKK....',
    '......KKK.KKKK.KKK......',
    '.........KWWWWK.........',
    '..........KKKK..........',
    '........................',
    '........................',
  ]),
  makeMat([
    '...........KK...........',
    '..........KWWK..........',
    '...........KK...........',
    '....KK............KK....',
    '...KWWK..........KWWK...',
    '....KK............KK....',
    '........................',
    '........................',
    '........................',
    '.KK..................KK.',
    'KWWK................KWWK',
    '.KK..................KK.',
    '........................',
    '........................',
    '........................',
    '....KK............KK....',
    '...KSSK..........KSSK...',
    '....KK............KK....',
    '...........KK...........',
    '..........KWWK..........',
    '...........KK...........',
    '........................',
    '........................',
    '........................',
  ]),
];

/**
 * 4-frame Ruptura Carmim (Red) Explosive Jagged Metal Slug Detonation Ring (24x24):
 * Spiky SNK impact detonation ring radiating fiery shockwaves!
 */
export const RED_BURST_RING_FRAMES: readonly ParticleSpriteMatrix[] = [
  makeMat([
    '........................',
    '...........KK...........',
    '..........KCCK..........',
    '.....KK..KCCCCK..KK.....',
    '....KCCKKCWWWWCKKCCK....',
    '....KCCCWWKKKKWWCCCK....',
    '...KCCWWKK....KKWWCCK...',
    '..KCCWWK........KWWCCK..',
    '...KWWK..........KWWK...',
    '.KKCWWK..........KWWCKK.',
    'KCCCWWK..........KWWCCCK',
    'KCCCWWK..........KWWCCCK',
    'KSSSWWK..........KWWSSSK',
    '.KKSSWK..........KWSSKK.',
    '...KSSK..........KSSK...',
    '..KSSWWK........KWWSSK..',
    '...KSSWWKK....KKWWSSK...',
    '....KSSSWWKKKKWWSSSK....',
    '....KSSKKCWWWWCKKSSK....',
    '.....KK..KSSSSK..KK.....',
    '..........KSSK..........',
    '...........KK...........',
    '........................',
    '........................',
  ]),
  makeMat([
    '...........KK...........',
    '..........KWWK..........',
    '..KK.....KCCCCK.....KK..',
    '..KCK...KCCWWCCK...KCK..',
    '...KCKKKCCKKKKCCKKKCK...',
    '....KCCKK......KKCCK....',
    '...KCCK..........KCCK...',
    '..KWWCK..........KCWWK..',
    '..KWWK............KWWK..',
    '.KCWWK............KWWCK.',
    'KCCWWK............KWWCCK',
    'KWWCCK............KCCWWK',
    'KSSCCK............KCCSSK',
    'KSSWWK............KWWSSK',
    '.KSWWK............KWWSK.',
    '..KSSK............KSSK..',
    '..KSSCK..........KCSSK..',
    '...KSSK..........KSSK...',
    '....KSSKK......KKSSK....',
    '...KSKKKSSKKKKSSKKKSK...',
    '..KSK...KSSWWSSK...KSK..',
    '..KK.....KSSSSK.....KK..',
    '..........KWWK..........',
    '...........KK...........',
  ]),
  makeMat([
    '...........KK...........',
    '..........KCCK..........',
    '.KK.......KWWK.......KK.',
    'KCCK.......KK.......KCCK',
    '.KKK................KKK.',
    '....KK............KK....',
    '...KCCK..........KCCK...',
    '....KK............KK....',
    '........................',
    '.KK..................KK.',
    'KCCK................KCCK',
    'KWWK................KWWK',
    'KSSK................KSSK',
    '.KK..................KK.',
    '........................',
    '....KK............KK....',
    '...KSSK..........KSSK...',
    '....KK............KK....',
    '.KKK................KKK.',
    'KSSK.......KK.......KSSK',
    '.KK.......KWWK.......KK.',
    '..........KSSK..........',
    '...........KK...........',
    '........................',
  ]),
  makeMat([
    '..........KK............',
    '.........KCCK...........',
    '..........KK............',
    '..KK..............KK....',
    '.KWWK............KWWK...',
    '..KK..............KK....',
    '........................',
    '........................',
    '........................',
    'KK...................KK.',
    'KCK.................KCCK',
    'KK...................KK.',
    '........................',
    '........................',
    '........................',
    '..KK..............KK....',
    '.KSSK............KSSK...',
    '..KK..............KK....',
    '..........KK............',
    '.........KSSK...........',
    '..........KK............',
    '........................',
    '........................',
    '........................',
  ]),
];

/**
 * Pure lifecycle-to-frame-index mapper: advances strictly 0 -> frameCount - 1 as life drains.
 */
export function getParticleFrameIndex(life: number, maxLife: number, frameCount: number): number {
  if (frameCount <= 1 || maxLife <= 0) return 0;
  const progress = Math.max(0, Math.min(0.9999, 1 - life / maxLife));
  return Math.min(frameCount - 1, Math.floor(progress * frameCount));
}

export interface ParticleSquashStretch {
  scaleX: number;
  scaleY: number;
  rotation: number;
}

/**
 * Computes coherent SNK Metal Slug squash-and-stretch matching the character design:
 * - Landing / horizontal dust puffs squash wide along the floor and stretch softly as they rise
 * - Fast sparks & slashes stretch cleanly along their travel vector
 * - Stance-switch rings compress briefly at ignition then snap radially outward!
 */
export function computeParticleSquashStretch(pt: Particle): ParticleSquashStretch {
  const progress = pt.maxLife > 0 ? Math.max(0, Math.min(1, 1 - pt.life / pt.maxLife)) : 0;
  const speed = Math.hypot(pt.vx, pt.vy);

  if (pt.kind === 'ring') {
    // Punchy ignition squash (wider than tall at frame 0), snapping to crisp expansion!
    const snap = Math.max(0, 1 - progress * 4.2);
    const growth = Math.max(0.75, Math.min(2.4, pt.size / 18));
    // Ground-level pivot energy ripple squashes flat along the floor plane right under Lin's boots
    if (pt.pivotLocked && pt.pivotOffsetY === 0) {
      return {
        scaleX: growth * (1.42 + snap * 0.24),
        scaleY: growth * (0.44 - snap * 0.06),
        rotation: 0,
      };
    }
    return {
      scaleX: growth * (1 + snap * 0.22),
      scaleY: growth * (1 - snap * 0.16),
      rotation: 0,
    };
  }

  if (pt.kind === 'slash') {
    const stretch = Math.min(1.85, 1.05 + speed * 0.0022);
    return {
      scaleX: stretch,
      scaleY: Math.max(0.68, 1 - (stretch - 1) * 0.35),
      rotation: Math.atan2(pt.vy, pt.vx),
    };
  }

  if (pt.kind === 'spark') {
    const stretch = speed > 140 ? Math.min(1.45, 1 + (speed - 140) * 0.0016) : 1;
    const pop = progress < 0.2 ? 1.15 : 1;
    return {
      scaleX: stretch * pop,
      scaleY: (1 / Math.sqrt(stretch)) * pop,
      rotation: speed > 140 ? Math.atan2(pt.vy, pt.vx) : 0,
    };
  }

  if (pt.kind === 'smoke') {
    // Ground-skimming horizontal dust squashes wide; rising smoke puffs stretch softly upward!
    const horizBias = Math.abs(pt.vx) > Math.abs(pt.vy) * 1.15;
    const puffGrow = 0.85 + progress * 0.45;
    if (horizBias) {
      return { scaleX: puffGrow * 1.22, scaleY: puffGrow * 0.82, rotation: 0 };
    }
    return { scaleX: puffGrow * 0.92, scaleY: puffGrow * 1.12, rotation: 0 };
  }

  if (pt.kind === 'diamond') {
    const pulse = 1 + Math.sin(progress * Math.PI * 3) * 0.12;
    return { scaleX: pulse, scaleY: 2 - pulse, rotation: 0 };
  }

  // Debris shards stretch slightly with high velocity
  const shardStretch = speed > 180 ? 1.18 : 1;
  return { scaleX: shardStretch, scaleY: 1 / shardStretch, rotation: 0 };
}

const particleCanvasCache = new Map<string, HTMLCanvasElement>();

function getOrBakeParticleFrame(
  cacheKey: string,
  matrix: ParticleSpriteMatrix,
  palette: ParticleSpritePalette
): HTMLCanvasElement | null {
  const cached = particleCanvasCache.get(cacheKey);
  if (cached) return cached;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = matrix.width;
  canvas.height = matrix.height;
  const pctx = canvas.getContext('2d');
  if (!pctx) return null;

  for (let y = 0; y < matrix.height; y++) {
    const row = matrix.rows[y];
    for (let x = 0; x < matrix.width; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      pctx.fillStyle = col;
      pctx.fillRect(x, y, 1, 1);
    }
  }
  particleCanvasCache.set(cacheKey, canvas);
  return canvas;
}

function isJadeOrCoolColor(hex: string): boolean {
  const clean = hex.toLowerCase();
  return (
    clean.includes('10b9') ||
    clean.includes('34d3') ||
    clean.includes('6ee7') ||
    clean.includes('0596') ||
    clean.includes('a7f3') ||
    clean.includes('d1fa') ||
    clean.includes('29b6') ||
    clean.includes('38bd') ||
    clean.includes('5eea') ||
    clean.includes('7dd3') ||
    clean.includes('2dd4') ||
    clean.includes('a5f3') ||
    clean.includes('e0f7') ||
    clean.includes('cff') ||
    clean.includes('0ea5') ||
    clean.includes('2684')
  );
}

function px(v: number): number {
  return Math.round(v * 0.5) * 2;
}

/**
 * Renders any active particle by cycling through its dedicated multi-frame SNK Metal Slug
 * pixel-art sprite sequence with velocity/lifecycle squash-and-stretch and zero vector blur!
 */
export function drawAnimatedPixelParticle(ctx: CanvasRenderingContext2D, pt: Particle): void {
  if (!pt.active) return;

  const outline = pt.outlineColor ?? '#1f1a13';
  const primary = pt.color;
  const secondary = pt.secondaryColor ?? '#d6c8b8';
  const palette: ParticleSpritePalette = {
    K: outline,
    W: '#fffdf4',
    C: primary,
    S: secondary,
  };

  let frames: readonly ParticleSpriteMatrix[];
  let groupKey: string;
  let baseUnit = 2;

  if (pt.kind === 'ring') {
    const isJadeRing =
      pt.stanceTag !== undefined ? pt.stanceTag === 'blue' : isJadeOrCoolColor(primary);
    frames = isJadeRing ? BLUE_BURST_RING_FRAMES : RED_BURST_RING_FRAMES;
    groupKey = isJadeRing ? 'ring_jade' : 'ring_crimson';
    baseUnit = 2;
  } else if (pt.kind === 'smoke') {
    frames = DUST_SMOKE_FRAMES;
    groupKey = 'smoke';
    baseUnit = Math.max(1.5, Math.min(2.6, pt.size * 0.24));
  } else if (pt.kind === 'spark') {
    frames = SPARK_FRAMES;
    groupKey = 'spark';
    baseUnit = Math.max(1.5, Math.min(2.4, pt.size * 0.34));
  } else if (pt.kind === 'slash') {
    frames = SLASH_FRAMES;
    groupKey = 'slash';
    baseUnit = Math.max(1.8, Math.min(2.8, pt.size * 0.34));
  } else if (pt.kind === 'diamond') {
    frames = DIAMOND_CRYSTAL_FRAMES;
    groupKey = 'diamond';
    baseUnit = Math.max(1.6, Math.min(2.4, pt.size * 0.32));
  } else {
    frames = DEBRIS_SHARD_FRAMES;
    groupKey = 'shard';
    baseUnit = Math.max(1.5, Math.min(2.3, pt.size * 0.32));
  }

  const frameIdx = getParticleFrameIndex(pt.life, pt.maxLife, frames.length);
  const matrix = frames[frameIdx];
  const cacheKey = `${groupKey}_${frameIdx}_${primary}_${secondary}_${outline}`;
  const sprite = getOrBakeParticleFrame(cacheKey, matrix, palette);
  if (!sprite) return;

  const ss = computeParticleSquashStretch(pt);
  const drawW = Math.round(matrix.width * baseUnit);
  const drawH = Math.round(matrix.height * baseUnit);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = Math.max(0, Math.min(1, pt.alpha));
  ctx.translate(px(pt.x), px(pt.y));
  if (Math.abs(ss.rotation) > 0.01) {
    ctx.rotate(ss.rotation);
  }
  if (Math.abs(ss.scaleX - 1) > 0.01 || Math.abs(ss.scaleY - 1) > 0.01) {
    ctx.scale(ss.scaleX, ss.scaleY);
  }
  ctx.drawImage(sprite, Math.round(-drawW * 0.5), Math.round(-drawH * 0.5), drawW, drawH);
  ctx.restore();
}
