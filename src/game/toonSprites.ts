import type {
  Enemy,
  HeartPickup,
  Particle,
  Platform,
  PlayerState,
  ScrollPickup,
  WeaponId,
  WeaponPickup,
} from './types';
import { drawMetalSlugEnemy, drawMetalSlugHero } from './metalSlugSprites';
import { drawAnimatedPixelParticle } from './particleSprites';

// Snap to the 2-unit pixel grid (1 exact GBA pixel at 0.5x internal scale)
function px(v: number): number {
  return Math.round(v * 0.5) * 2;
}

function rect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(px(x), px(y), px(w), px(h));
}

function circle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
): void {
  ctx.fillStyle = color;
  const pr = Math.max(2, px(r));
  const step = pr > 22 ? 4 : 2;
  const pcx = px(cx);
  const pcy = px(cy);
  for (let dy = -pr; dy <= pr; dy += step) {
    const span = Math.floor(Math.sqrt(Math.max(0, pr * pr - dy * dy)) * 0.5) * 2;
    if (span > 0) {
      ctx.fillRect(pcx - span, pcy + dy, span * 2 + 2, step);
    }
  }
}

const ditherPatternCache = new Map<string, CanvasPattern | null>();

function getCheckerPattern(ctx: CanvasRenderingContext2D, color: string): CanvasPattern | null {
  if (ditherPatternCache.has(color)) {
    return ditherPatternCache.get(color) ?? null;
  }
  if (typeof document === 'undefined') return null;
  const tile = document.createElement('canvas');
  tile.width = 4;
  tile.height = 4;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  tctx.fillStyle = color;
  tctx.fillRect(0, 0, 2, 2);
  tctx.fillRect(2, 2, 2, 2);
  const pat = ctx.createPattern(tile, 'repeat');
  ditherPatternCache.set(color, pat);
  return pat;
}

/**
 * Subtle classic SNK / Metal Slug ordered checkerboard pixel dithering strip (1-draw-call CanvasPattern!).
 */
function drawDitherStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  rows: number,
  color: string
): void {
  const pat = getCheckerPattern(ctx, color);
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(px(x), px(y), px(w), rows * 2);
  } else {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = color;
    ctx.fillRect(px(x), px(y), px(w), rows * 2);
    ctx.restore();
  }
}

/**
 * Minish Cap / Metal Slug crisp 4-point twinkling pixel star sparkle with optional dark outline.
 */
export function drawToonSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  outlineColor?: string
): void {
  const x = px(cx);
  const y = px(cy);
  const s = Math.max(2, px(size));
  if (outlineColor) {
    ctx.fillStyle = outlineColor;
    ctx.fillRect(x - 2, y - s - 2, 4, s * 2 + 6);
    ctx.fillRect(x - s - 2, y - 2, s * 2 + 6, 4);
  }
  ctx.fillStyle = color;
  ctx.fillRect(x - 1, y - s, 2, s * 2 + 2);
  ctx.fillRect(x - s, y - 1, s * 2 + 2, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 1, y - 1, 2, 2);
}

/**
 * Wind Waker / Minish Cap sculpted cumulus cloud with crisp sunlit top, soft shadow belly & trailing curl.
 */
export function drawToonCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  mainCol: string,
  shadeCol: string,
  rimCol = '#fffdf2'
): void {
  const cx = px(x);
  const cy = px(y);
  // Crisp hue-shifted shadow underbelly
  rect(ctx, cx + 6, cy + 16, 68, 8, shadeCol);
  rect(ctx, cx + 14, cy + 20, 52, 6, shadeCol);
  // Fluffy overlapping toon puffs
  rect(ctx, cx + 2, cy + 10, 76, 10, mainCol);
  rect(ctx, cx + 10, cy + 2, 56, 12, mainCol);
  rect(ctx, cx + 22, cy - 6, 30, 10, mainCol);
  rect(ctx, cx + 48, cy + 4, 22, 10, mainCol);
  // Cel-shaded sunlit crown highlights
  rect(ctx, cx + 24, cy - 6, 22, 4, rimCol);
  rect(ctx, cx + 12, cy + 2, 16, 4, rimCol);
  rect(ctx, cx + 52, cy + 4, 12, 4, rimCol);
  // Small Wind Waker wind-curl tail on left
  rect(ctx, cx - 8, cy + 14, 10, 4, mainCol);
  rect(ctx, cx - 12, cy + 12, 6, 4, rimCol);
}

/**
 * Minish Cap lush rounded multi-cluster pixel tree (vibrant sunlit emerald or crisp alpine snow-pine).
 */
export function drawToonTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  bottomY: number,
  snowy: boolean
): void {
  const tx = px(x);
  const by = px(bottomY);

  // Ground shadow puddle
  ctx.fillStyle = 'rgba(20, 18, 36, 0.32)';
  ctx.fillRect(tx - 20, by - 2, 40, 4);

  // Gnarled Minish Cap trunk with root flare & cel highlight
  rect(ctx, tx - 10, by - 6, 20, 6, '#2a1612');
  rect(ctx, tx - 8, by - 28, 16, 26, '#2a1612');
  rect(ctx, tx - 6, by - 26, 12, 24, '#7c4728');
  rect(ctx, tx - 4, by - 26, 4, 22, '#ab693b');
  rect(ctx, tx + 2, by - 24, 4, 22, '#572f19');
  rect(ctx, tx - 8, by - 4, 4, 4, '#ab693b');

  if (snowy) {
    // Sculpted GBA snow-laden alpine pine with hue-shifted teal shadows & cream snow caps
    const tiers = [
      { y: -22, w: 50, h: 16 },
      { y: -36, w: 40, h: 16 },
      { y: -50, w: 28, h: 16 },
      { y: -62, w: 16, h: 12 },
    ];
    for (const t of tiers) {
      rect(ctx, tx - t.w * 0.5 - 2, by + t.y - t.h, t.w + 4, t.h + 4, '#182936');
      rect(ctx, tx - t.w * 0.5, by + t.y - t.h + 2, t.w, t.h, '#285e5e');
      rect(ctx, tx - t.w * 0.5 + 4, by + t.y - t.h + 2, t.w - 10, 8, '#3f8a7d');
      // Thick rounded Minish snowdrift on boughs
      rect(ctx, tx - t.w * 0.5 + 2, by + t.y - t.h, t.w - 4, 6, '#f2fbff');
      rect(ctx, tx - t.w * 0.5 + 6, by + t.y - t.h + 4, t.w - 12, 4, '#b8ddf7');
    }
  } else {
    // Lush Minish Cap rounded leaf-cluster canopy (hue-shifted deep teal shadow -> vibrant emerald -> sunlit chartreuse)
    // Outer dark forest outline
    circle(ctx, tx, by - 44, 24, '#132e22');
    circle(ctx, tx - 14, by - 34, 16, '#132e22');
    circle(ctx, tx + 14, by - 34, 16, '#132e22');
    // Deep shadow canopy base
    circle(ctx, tx, by - 42, 22, '#1e6338');
    circle(ctx, tx - 14, by - 34, 14, '#1e6338');
    circle(ctx, tx + 14, by - 34, 14, '#1e6338');
    // Vibrant Minish mid-leaf domes
    circle(ctx, tx - 2, by - 46, 18, '#3aa644');
    circle(ctx, tx - 14, by - 38, 11, '#3aa644');
    circle(ctx, tx + 12, by - 38, 11, '#3aa644');
    // Sunlit chartreuse top leaf puffs
    circle(ctx, tx - 4, by - 52, 11, '#84db4b');
    circle(ctx, tx - 14, by - 42, 6, '#84db4b');
    circle(ctx, tx + 10, by - 42, 6, '#84db4b');
    // Tiny warm golden sunlight flecks & occasional red-blossom fruit
    rect(ctx, tx - 10, by - 56, 6, 4, '#d9ff78');
    rect(ctx, tx + 6, by - 46, 4, 4, '#ff6b6b');
    rect(ctx, tx - 16, by - 36, 4, 4, '#ffd859');
  }
}

/**
 * Minish Cap / Wind Waker Toon GBA Platform Renderer with rich bevels, scalloped grass, wildflowers,
 * carved stonework, woodgrain bolts, crystal facets, and bombable-wall cracks.
 */
export function drawToonPlatform(ctx: CanvasRenderingContext2D, p: Platform, time: number): void {
  const sag = p.sag ?? 0;
  const x = px(p.x);
  const y = px(p.y + sag);
  const w = px(p.w);
  const h = px(p.h);

  if (p.kind === 'blue_ether') {
    // Minish Cap Magical Jade-Crystal Bridge with faceted turquoise gem body & Wind Waker swirl runes
    const ttlRatio = p.ttl !== undefined && p.maxTtl ? Math.max(0.22, p.ttl / p.maxTtl) : 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, ttlRatio * 1.35);
    rect(ctx, x - 2, y - 2, w + 4, h + 4, '#0c3654');
    rect(ctx, x, y, w, h, '#1995c9');
    rect(ctx, x + 2, y, w - 4, 6, '#9cf0ff');
    rect(ctx, x + 2, y, w - 4, 2, '#f0ffff');
    rect(ctx, x + 2, y + h - 6, w - 4, 4, '#0e6191');
    // Faceted Wind Waker jade swirl glyphs
    for (let rx = x + 10; rx < x + w - 16; rx += 24) {
      rect(ctx, rx, y + 6, 12, 2, '#d8fbff');
      rect(ctx, rx + 10, y + 6, 2, 6, '#d8fbff');
      rect(ctx, rx + 4, y + 10, 8, 2, '#7ce8ff');
    }
    // Crisp countdown crystal meter
    rect(ctx, x + 4, y + h - 4, Math.max(4, (w - 8) * ttlRatio), 2, '#ffffff');
    // Twinkling magic sparkle at edge
    if (Math.sin(time * 8 + x) > 0.2) {
      drawToonSparkle(ctx, x + 8, y - 4, 4, '#a5f3fc');
    }
    ctx.restore();
    return;
  }

  if (p.kind === 'breakable_wall') {
    // Minish Cap "Bombable / Breakable" cracked crimson masonry block with glowing vermilion seams!
    rect(ctx, x - 2, y - 2, w + 4, h + 4, '#290c14');
    rect(ctx, x, y, w, h, '#7d2932');
    rect(ctx, x + 2, y + 2, w - 4, 6, '#b54545');
    // Beveled stone masonry courses
    for (let by = y + 14; by < y + h - 4; by += 14) {
      rect(ctx, x + 2, by, w - 4, 2, '#40111a');
      rect(ctx, x + 2, by + 2, w - 4, 2, '#9c363e');
      const offset = (by % 28 === 0) ? 10 : 20;
      if (offset < w - 6) rect(ctx, x + offset, by - 12, 2, 12, '#40111a');
    }
    // Bold Wind Waker glowing crimson-gold fault cracks
    const crackCol = Math.sin(time * 8) > 0 ? '#ffe066' : '#ff6b4a';
    rect(ctx, x + 8, y + 14, 4, 18, '#290c14');
    rect(ctx, x + 10, y + 14, 2, 16, crackCol);
    rect(ctx, x + 10, y + 28, 12, 4, '#290c14');
    rect(ctx, x + 12, y + 28, 10, 2, crackCol);
    rect(ctx, x + 18, y + 32, 4, 24, '#290c14');
    rect(ctx, x + 20, y + 32, 2, 22, crackCol);
    // Center ruby rupture seal
    rect(ctx, x + w * 0.5 - 8, y + h * 0.5 - 8, 16, 16, '#290c14');
    rect(ctx, x + w * 0.5 - 6, y + h * 0.5 - 6, 12, 12, '#e03131');
    rect(ctx, x + w * 0.5 - 4, y + h * 0.5 - 4, 6, 6, '#ff922b');
    rect(ctx, x + w * 0.5 - 2, y + h * 0.5 - 2, 2, 2, '#fff9db');
    return;
  }

  if (p.kind === 'maglev_train') {
    // Sleek cel-shaded Toon Maglev bullet train with aqua hover glow & crisp reflections
    rect(ctx, x + 12, y + h, w - 24, 6, 'rgba(94, 234, 212, 0.55)');
    rect(ctx, x + 20, y + h + 4, w - 40, 2, 'rgba(204, 251, 241, 0.7)');
    rect(ctx, x - 2, y + 6, w + 4, h - 4, '#162040');
    rect(ctx, x + 8, y - 2, w - 16, h + 4, '#162040');
    rect(ctx, x + 10, y, w - 20, h - 2, '#f5fbff');
    rect(ctx, x + 2, y + 8, w - 4, h - 10, '#d8ebfa');
    rect(ctx, x + 12, y + 2, w - 24, 4, '#ffffff');
    // Vibrant Wind Waker ocean-blue aerodynamic stripe
    rect(ctx, x + 4, y + h - 12, w - 8, 6, '#0ea5e9');
    rect(ctx, x + 6, y + h - 10, w - 12, 2, '#7dd3fc');
    for (let wx = x + 22; wx < x + w - 30; wx += 24) {
      rect(ctx, wx, y + 6, 16, 10, '#172554');
      rect(ctx, wx + 2, y + 8, 12, 6, '#38bdf8');
      rect(ctx, wx + 2, y + 8, 6, 2, '#e0f7ff');
    }
    rect(ctx, x + 2, y + 14, 6, 6, '#fef08a');
    rect(ctx, x + w - 8, y + 14, 6, 6, '#fef08a');
    return;
  }

  if (p.kind === 'rail_car') {
    rect(ctx, x - 2, y - 2, w + 4, h + 4, '#1e1b26');
    rect(ctx, x, y, w, h, '#4f627d');
    rect(ctx, x, y, w, 6, '#a5bbd6');
    rect(ctx, x, y, w, 2, '#e2eefc');
    rect(ctx, x, y + h - 6, w, 6, '#334155');
    rect(ctx, x + 4, y + h - 10, w - 8, 4, '#dc2626');
    for (let rx = x + 14; rx < x + w - 12; rx += 22) {
      rect(ctx, rx, y + 10, 4, 4, '#e2e8f0');
      rect(ctx, rx, y + 12, 4, 2, '#334155');
    }
    circle(ctx, x + 22, y + h + 4, 8, '#1e1b26');
    circle(ctx, x + 22, y + h + 4, 4, '#94a3b8');
    circle(ctx, x + w - 22, y + h + 4, 8, '#1e1b26');
    circle(ctx, x + w - 22, y + h + 4, 4, '#94a3b8');
    return;
  }

  if (p.kind === 'port_crane') {
    rect(ctx, x - 2, y - 2, w + 4, h + 4, '#36190d');
    rect(ctx, x, y, w, h, '#e88317');
    rect(ctx, x, y, w, 6, '#ffe066');
    rect(ctx, x, y, w, 2, '#fff9db');
    for (let cxPos = x + 10; cxPos < x + w - 12; cxPos += 24) {
      rect(ctx, cxPos, y + 8, 12, Math.max(4, h - 12), '#8c2d19');
      rect(ctx, cxPos + 2, y + 8, 4, Math.max(2, h - 14), '#b8421f');
    }
    return;
  }

  if (p.kind === 'chain_bridge') {
    // Minish Cap suspension wood-and-iron bridge with snow tufts & cel highlights
    rect(ctx, x, y + 6, w, 6, '#232b3d');
    rect(ctx, x, y + 6, w, 2, '#b0c8e0');
    for (let bx = x + 2; bx < x + w - 10; bx += 18) {
      rect(ctx, bx, y, 16, 14, '#2b160d');
      rect(ctx, bx + 2, y + 2, 12, 10, '#a16236');
      rect(ctx, bx + 2, y + 2, 12, 4, '#d99357');
      rect(ctx, bx + 4, y - 2, 8, 4, '#f2fbff');
    }
    return;
  }

  // Colored Minish Cap outer ink outline
  const outline =
    p.kind === 'snow_rock'
      ? '#1e2c45'
      : p.kind === 'neon_deck'
      ? '#131b38'
      : p.kind === 'rice_terrace'
      ? '#261812'
      : '#29150d';
  rect(ctx, x - 2, y - 2, w + 4, h + 4, outline);

  if (p.kind === 'wood_pier') {
    // Metal Slug weathered harbor cedar planks with iron brackets, rivets, dithered shadow & heavy pilings
    rect(ctx, x, y, w, h, '#5e341c');
    rect(ctx, x, y, w, 14, '#a86538');
    rect(ctx, x, y, w, 6, '#d99357');
    rect(ctx, x, y, w, 2, '#f5c78e');
    rect(ctx, x, y + 14, w, 4, '#381c0e');
    drawDitherStrip(ctx, x + 2, y + 18, w - 4, 2, '#381c0e');
    for (let pxPos = x + 28; pxPos < x + w - 6; pxPos += 34) {
      rect(ctx, pxPos, y, 2, 16, '#2e160c');
      // Iron strap bracket + brass rivet
      rect(ctx, pxPos - 10, y + 4, 8, 8, '#3b4252');
      rect(ctx, pxPos - 8, y + 6, 4, 4, '#ffd859');
      rect(ctx, pxPos - 8, y + 8, 4, 2, '#a16207');
    }
    if (h > 42) {
      for (const pilX of [x + 18, x + w - 40]) {
        rect(ctx, pilX, y + 18, 22, h - 18, '#2b140a');
        rect(ctx, pilX + 2, y + 18, 18, h - 18, '#61341c');
        rect(ctx, pilX + 4, y + 18, 6, h - 18, '#874c2a');
        // Coiled harbor mooring rope band + weathered iron collar
        rect(ctx, pilX, y + 26, 22, 6, '#d9b06c');
        rect(ctx, pilX, y + 28, 22, 2, '#8c6239');
        rect(ctx, pilX, y + 40, 22, 4, '#475569');
      }
    }
  } else if (p.kind === 'snow_rock') {
    // Sculpted alpine cliff masonry with ordered dithering shadows & fluffy scalloped snowdrifts
    rect(ctx, x, y, w, h, '#4f698a');
    drawDitherStrip(ctx, x + 2, y + 14, w - 4, 2, '#2d3f59');
    for (let ry = y + 18; ry < y + h - 8; ry += 22) {
      rect(ctx, x, ry, w, 2, '#23324a');
      rect(ctx, x, ry + 2, w, 2, '#7494bd');
      for (let rx = x + (ry % 44 === 0 ? 18 : 36); rx < x + w - 12; rx += 42) {
        rect(ctx, rx, ry, 2, 22, '#23324a');
        rect(ctx, rx + 2, ry + 4, 4, 12, '#6483ab');
      }
    }
    rect(ctx, x, y, w, 10, '#f5fbff');
    rect(ctx, x, y, w, 4, '#ffffff');
    rect(ctx, x, y + 8, w, 4, '#b8dcf7');
    for (let sx = x + 4; sx < x + w - 14; sx += 20) {
      rect(ctx, sx, y + 10, 12, 6, '#f5fbff');
      rect(ctx, sx + 2, y + 14, 8, 4, '#95c5eb');
    }
  } else if (p.kind === 'rice_terrace') {
    // Lush emerald-meadow platform with Metal Slug textured earth masonry, ordered dithering & swaying wildflowers
    rect(ctx, x, y, w, h, '#87512c');
    drawDitherStrip(ctx, x + 2, y + 14, w - 4, 2, '#4f2915');
    for (let ry = y + 20; ry < y + h - 6; ry += 20) {
      rect(ctx, x, ry, w, 2, '#4f2915');
      rect(ctx, x, ry + 2, w, 2, '#b37646');
      for (let rx = x + (ry % 40 === 0 ? 14 : 32); rx < x + w - 10; rx += 36) {
        rect(ctx, rx, ry, 2, 20, '#4f2915');
        rect(ctx, rx + 4, ry + 6, 10, 4, '#a66b3c');
      }
    }
    rect(ctx, x, y, w, 12, '#2f8f38');
    rect(ctx, x, y, w, 6, '#67d147');
    rect(ctx, x, y, w, 2, '#b6f768');
    for (let gx = x + 2; gx < x + w - 12; gx += 16) {
      rect(ctx, gx, y + 12, 12, 4, '#184f26');
      rect(ctx, gx + 2, y + 10, 8, 4, '#2f8f38');
      rect(ctx, gx + 4, y + 14, 4, 4, '#184f26');
      const sway = px(Math.sin(time * 2.8 + gx * 0.08) * 2);
      rect(ctx, gx + 4 + sway, y - 6, 2, 6, '#67d147');
      if (gx % 48 === 0) {
        const flowerCol = gx % 96 === 0 ? '#fff3bf' : '#ff9ecd';
        rect(ctx, gx + 2 + sway, y - 10, 6, 4, flowerCol);
        rect(ctx, gx + 4 + sway, y - 10, 2, 2, '#ffd43b');
      }
    }
  } else if (p.kind === 'furnace_deck') {
    // Metal Slug industrial riveted steel catwalk with hazard stripes & glowing furnace grates!
    rect(ctx, x, y, w, h, '#4f322d');
    rect(ctx, x, y, w, 10, '#915c4a');
    rect(ctx, x, y, w, 4, '#d99a79');
    rect(ctx, x, y + 10, w, 2, '#24110e');
    drawDitherStrip(ctx, x + 2, y + 12, w - 4, 2, '#2e1612');
    for (let fx = x + 12; fx < x + w - 26; fx += 48) {
      // Industrial hazard chevron accent + glowing molten vent
      rect(ctx, fx, y + 2, 8, 6, '#f59e0b');
      rect(ctx, fx + 4, y + 2, 4, 6, '#24110e');
      rect(ctx, fx + 4, y + 16, 26, 10, '#24100c');
      rect(ctx, fx + 6, y + 18, 22, 6, '#ff7b29');
      rect(ctx, fx + 10, y + 20, 14, 2, '#fff099');
    }
  } else if (p.kind === 'plaza_stone') {
    // Detailed flagstone paving with crisp bevels & dithered under-edge
    rect(ctx, x, y, w, h, '#b39b7a');
    rect(ctx, x, y, w, 10, '#ede0c7');
    rect(ctx, x, y, w, 4, '#fffaf0');
    drawDitherStrip(ctx, x + 2, y + 10, w - 4, 2, '#78654e');
    for (let ry = y + 16; ry < y + h - 6; ry += 18) {
      rect(ctx, x, ry, w, 2, '#695640');
      rect(ctx, x, ry + 2, w, 2, '#d9c8ab');
      for (let rx = x + (ry % 36 === 0 ? 18 : 34); rx < x + w - 12; rx += 38) {
        rect(ctx, rx, ry, 2, 18, '#695640');
      }
    }
  } else {
    // Act VI / VII armored high-tech skyway deck with rivets, luminous jade rail & mechanical panel seams
    rect(ctx, x, y, w, h, '#243359');
    rect(ctx, x, y, w, 10, '#4a66a3');
    rect(ctx, x, y, w, 4, '#5eead4');
    rect(ctx, x, y, w, 2, '#ccfbf1');
    drawDitherStrip(ctx, x + 2, y + 10, w - 4, 2, '#141c38');
    for (let nx = x + 16; nx < x + w - 22; nx += 44) {
      rect(ctx, nx, y + 16, 22, 6, '#141c38');
      rect(ctx, nx + 2, y + 18, 18, 2, '#ff7597');
      rect(ctx, nx - 6, y + 14, 4, 4, '#7dd3fc');
    }
  }
}

/**
 * SNK Metal Slug Young Chinese Protagonist (Lin):
 * Renders grounded 34x32 Metal Slug tactical pixel matrices with synchronized
 * squash-and-stretch and hand-anchored 2-frame pixel-art weapon & martial strike animations!
 */
export function drawToonPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  time: number,
  isTitleMode: boolean
): void {
  drawMetalSlugHero(ctx, player, time, isTitleMode);
}

/**
 * SNK Metal Slug Expressive Enemies:
 * Rebel Army Soldiers, Heavy Shield Troopers, Mini-UFO Drones & Field Cannon + Rebel Gunner!
 */
export function drawToonEnemy(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  stageId: number,
  time: number
): void {
  drawMetalSlugEnemy(ctx, e, stageId, time);
}

/**
 * Glossy Minish Cap Heart Recovery pickup with bright ruby cel shine & twinkling star.
 */
export function drawToonHeart(ctx: CanvasRenderingContext2D, h: HeartPickup, time: number): void {
  const bob = px(Math.sin(time * 4.4 + h.bobPhase) * 5);
  const cx = px(h.x);
  const cy = px(h.y + bob);

  circle(ctx, cx, cy, 20, 'rgba(255, 107, 129, 0.28)');
  // Rich plum-crimson outline
  rect(ctx, cx - 10, cy - 10, 8, 4, '#4a0e1a');
  rect(ctx, cx + 2, cy - 10, 8, 4, '#4a0e1a');
  rect(ctx, cx - 12, cy - 6, 24, 10, '#4a0e1a');
  rect(ctx, cx - 10, cy + 4, 20, 4, '#4a0e1a');
  rect(ctx, cx - 6, cy + 8, 12, 4, '#4a0e1a');
  rect(ctx, cx - 2, cy + 12, 4, 4, '#4a0e1a');

  // Vibrant jewel-ruby 3-tone fill
  rect(ctx, cx - 8, cy - 8, 6, 6, '#ff3b4e');
  rect(ctx, cx + 2, cy - 8, 6, 6, '#ff3b4e');
  rect(ctx, cx - 10, cy - 4, 20, 6, '#f0293e');
  rect(ctx, cx - 8, cy + 2, 16, 4, '#c91832');
  rect(ctx, cx - 4, cy + 6, 8, 4, '#c91832');
  rect(ctx, cx - 2, cy + 10, 4, 2, '#991128');
  // Glossy Minish Cap specular glint
  rect(ctx, cx - 8, cy - 6, 4, 2, '#ffd6de');
  rect(ctx, cx - 8, cy - 4, 2, 4, '#ffffff');
  if (Math.sin(time * 6 + h.bobPhase) > 0.35) {
    drawToonSparkle(ctx, cx + 10, cy - 10, 4, '#fff5f7');
  }
}

/**
 * Minish Cap radiant Golden Imperial Scroll pickup with orbiting pixel star sparkles.
 */
export function drawToonScroll(
  ctx: CanvasRenderingContext2D,
  s: ScrollPickup,
  time: number,
  revealBeacon = false
): void {
  const bob = px(Math.sin(time * 3.4 + s.bobPhase) * 6);
  const cx = px(s.x);
  const cy = px(s.y + bob);

  if (revealBeacon) {
    rect(ctx, cx - 4, 0, 8, cy - 22, 'rgba(255, 224, 102, 0.16)');
    rect(ctx, cx - 2, 0, 4, cy - 22, 'rgba(255, 243, 191, 0.34)');
  }

  circle(ctx, cx, cy, 26, 'rgba(255, 214, 92, 0.28)');
  rect(ctx, cx - 14, cy - 18, 28, 36, '#3d1c0c');
  rect(ctx, cx - 12, cy - 14, 24, 28, '#fff1cc');
  rect(ctx, cx - 10, cy - 12, 8, 24, '#fffdf2');
  rect(ctx, cx + 6, cy - 12, 4, 24, '#e6c587');
  // Lacquered vermilion rollers & gold caps
  rect(ctx, cx - 18, cy - 20, 36, 8, '#3d1010');
  rect(ctx, cx - 16, cy - 18, 32, 4, '#e03131');
  rect(ctx, cx - 18, cy + 12, 36, 8, '#3d1010');
  rect(ctx, cx - 16, cy + 14, 32, 4, '#e03131');
  for (const [gx, gy] of [
    [cx - 18, cy - 18],
    [cx + 14, cy - 18],
    [cx - 18, cy + 14],
    [cx + 14, cy + 14],
  ]) {
    rect(ctx, gx, gy, 4, 4, '#ffe066');
  }
  rect(ctx, cx - 12, cy - 2, 24, 6, '#e03131');
  rect(ctx, cx - 4, cy - 4, 8, 10, '#ffd43b');
  rect(ctx, cx - 2, cy - 2, 4, 4, '#fff9db');

  // Orbiting Minish Cap star sparkle
  const ox = cx + px(Math.cos(time * 3 + s.bobPhase) * 20);
  const oy = cy + px(Math.sin(time * 3 + s.bobPhase) * 16);
  drawToonSparkle(ctx, ox, oy, 4, '#ffe066');
}

function drawToonWeaponIcon(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  cx: number,
  cy: number,
  facing: 1 | -1
): void {
  if (weaponId === 'dadao') {
    rect(ctx, cx - 14 * facing, cy + 6, 12, 6, '#381210');
    rect(ctx, cx - 12 * facing, cy + 8, 8, 4, '#e03131');
    rect(ctx, cx - 4, cy - 2, 10, 8, '#ffd43b');
    rect(ctx, cx + 2 * facing - 6, cy - 16, 16, 20, '#1e2742');
    rect(ctx, cx + 4 * facing - 4, cy - 14, 12, 16, '#dbeafe');
    rect(ctx, cx + 6 * facing - 2, cy - 14, 6, 12, '#ffffff');
  } else if (weaponId === 'may4_staff') {
    rect(ctx, cx - 14, cy - 14, 4, 28, '#381c0e');
    rect(ctx, cx - 10, cy - 12, 22, 16, '#fff4d6');
    rect(ctx, cx - 8, cy - 8, 18, 4, '#db3530');
    rect(ctx, cx - 8, cy - 2, 14, 4, '#3b1f10');
  } else if (weaponId === 'long_march_spear') {
    rect(ctx, cx - 20, cy + 2, 34, 6, '#381c0e');
    rect(ctx, cx - 18, cy + 4, 30, 2, '#c97d3b');
    rect(ctx, cx + 6, cy - 2, 8, 12, '#e03131');
    rect(ctx, cx + 12, cy - 4, 12, 10, '#1e2742');
    rect(ctx, cx + 14, cy - 2, 10, 6, '#f8fafc');
  } else if (weaponId === 'furnace_hammer') {
    rect(ctx, cx - 12, cy + 2, 20, 6, '#381c0e');
    rect(ctx, cx - 10, cy + 4, 16, 2, '#c97d3b');
    rect(ctx, cx + 2, cy - 14, 18, 22, '#24130d');
    rect(ctx, cx + 4, cy - 12, 14, 18, '#64748b');
    rect(ctx, cx + 14, cy - 12, 4, 18, '#ff7b29');
    rect(ctx, cx + 16, cy - 8, 2, 10, '#fff9db');
  } else if (weaponId === 'archive_codex') {
    rect(ctx, cx - 12, cy - 12, 24, 24, '#241630');
    rect(ctx, cx - 10, cy - 10, 20, 20, '#0d9488');
    rect(ctx, cx - 6, cy - 6, 12, 12, '#fff3bf');
    rect(ctx, cx - 2, cy - 10, 4, 20, '#ffd43b');
  } else if (weaponId === 'sez_wrench') {
    rect(ctx, cx - 14, cy - 4, 26, 8, '#1e2742');
    rect(ctx, cx - 12, cy - 2, 22, 4, '#38bdf8');
    rect(ctx, cx + 6, cy - 10, 10, 20, '#ffd43b');
    rect(ctx, cx + 10, cy - 4, 6, 8, '#1e2742');
  } else {
    rect(ctx, cx - 14, cy - 6, 28, 12, '#172554');
    rect(ctx, cx - 12, cy - 4, 24, 8, '#0d9488');
    rect(ctx, cx - 6, cy - 8, 12, 16, '#ffd43b');
    rect(ctx, cx - 2, cy - 4, 12, 8, '#5eead4');
    rect(ctx, cx + 4, cy - 2, 6, 4, '#ffffff');
  }
}

/**
 * Minish Cap beveled treasure shrine pedestal for Era Weapons.
 */
export function drawToonWeaponPickup(
  ctx: CanvasRenderingContext2D,
  wp: WeaponPickup,
  time: number
): void {
  const bob = px(Math.sin(time * 3.6 + wp.bobPhase) * 5);
  const cx = px(wp.x);
  const cy = px(wp.y + bob);

  const glowMap: Record<WeaponId, string> = {
    dadao: 'rgba(255, 192, 66, 0.34)',
    may4_staff: 'rgba(250, 204, 21, 0.34)',
    long_march_spear: 'rgba(248, 113, 113, 0.34)',
    furnace_hammer: 'rgba(251, 146, 60, 0.36)',
    archive_codex: 'rgba(45, 212, 191, 0.36)',
    sez_wrench: 'rgba(56, 189, 248, 0.36)',
    shenzhen_emitter: 'rgba(94, 234, 212, 0.40)',
  };
  circle(ctx, cx, cy, 28, glowMap[wp.weaponId]);
  // Gold-framed Minish chest/medallion frame
  rect(ctx, cx - 22, cy - 22, 44, 44, '#241630');
  rect(ctx, cx - 20, cy - 20, 40, 40, '#e5a93c');
  rect(ctx, cx - 18, cy - 18, 36, 4, '#fff3bf');
  rect(ctx, cx - 16, cy - 16, 32, 32, '#241c38');
  for (const [kx, ky] of [
    [cx - 20, cy - 20],
    [cx + 16, cy - 20],
    [cx - 20, cy + 16],
    [cx + 16, cy + 16],
  ]) {
    rect(ctx, kx, ky, 4, 4, '#fff9db');
  }

  drawToonWeaponIcon(ctx, wp.weaponId, cx, cy, 1);
  if (Math.sin(time * 5 + wp.bobPhase) > 0.25) {
    drawToonSparkle(ctx, cx + 18, cy - 18, 5, '#fff9db');
  }
}

/**
 * Minish Cap / Wind Waker ornate Paifang Shrine Portal with swirling golden-aqua vortex & curved eaves.
 */
export function drawToonExitGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  stageId: number,
  time: number
): void {
  const gx = px(x);
  const gy = px(y);
  const pillarCol = stageId >= 5 ? '#0ea5e9' : '#d62828';
  const pillarHi = stageId >= 5 ? '#7dd3fc' : '#ff6b6b';
  const roofCol = stageId >= 5 ? '#2dd4bf' : '#f59f00';
  const roofHi = stageId >= 5 ? '#99f6e4' : '#ffe066';

  // Swirling Wind Waker magic portal vortex
  const pulse = Math.sin(time * 5.5) > 0 ? '#fff3bf' : '#ffd43b';
  rect(ctx, gx + 10, gy + 8, 38, 72, 'rgba(255, 214, 92, 0.36)');
  rect(ctx, gx + 16, gy + 14, 26, 60, pulse);
  circle(ctx, gx + 29, gy + 44 + px(Math.sin(time * 4) * 6), 10, '#ffffff');
  drawToonSparkle(ctx, gx + 29, gy + 24, 5, '#ffffff');

  // Carved Paifang pillars with cel highlight & stone plinth
  rect(ctx, gx - 2, gy + 72, 16, 10, '#2e1610');
  rect(ctx, gx, gy + 74, 12, 6, '#d9c8ab');
  rect(ctx, gx + 44, gy + 72, 16, 10, '#2e1610');
  rect(ctx, gx + 46, gy + 74, 12, 6, '#d9c8ab');

  rect(ctx, gx, gy, 12, 74, '#2e120e');
  rect(ctx, gx + 2, gy + 2, 8, 70, pillarCol);
  rect(ctx, gx + 2, gy + 2, 4, 70, pillarHi);
  rect(ctx, gx + 46, gy, 12, 74, '#2e120e');
  rect(ctx, gx + 48, gy + 2, 8, 70, pillarCol);
  rect(ctx, gx + 48, gy + 2, 4, 70, pillarHi);

  // Upturned Minish pagoda roof eaves with golden ridge ornament
  rect(ctx, gx - 16, gy - 6, 90, 14, '#2e120e');
  rect(ctx, gx - 14, gy - 4, 86, 10, roofCol);
  rect(ctx, gx - 12, gy - 4, 82, 4, roofHi);
  rect(ctx, gx - 20, gy - 10, 8, 6, roofHi);
  rect(ctx, gx + 70, gy - 10, 8, 6, roofHi);
  rect(ctx, gx - 6, gy - 14, 70, 10, '#2e120e');
  rect(ctx, gx - 4, gy - 12, 66, 6, roofHi);
  rect(ctx, gx + 24, gy - 20, 10, 8, '#ffe066');
}

/**
 * Multi-Frame SNK Metal Slug Pixel-Art Particle Renderer:
 * Cycles through dedicated pixel-art frames for dust, sparks, slashes, crystals,
 * debris shards, and stance-switch bursts with coherent velocity/lifecycle squash-and-stretch!
 */
export function drawToonParticle(ctx: CanvasRenderingContext2D, pt: Particle): void {
  drawAnimatedPixelParticle(ctx, pt);
}
