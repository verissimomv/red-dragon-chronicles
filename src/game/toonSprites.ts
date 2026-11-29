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

/**
 * Minish Cap 4-point twinkling pixel star sparkle.
 */
export function drawToonSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
): void {
  const x = px(cx);
  const y = px(cy);
  const s = Math.max(2, px(size));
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
    // Warm sunlit cedar planks with crisp bevel, woodgrain, brass bolts & heavy pilings
    rect(ctx, x, y, w, h, '#6b3c21');
    rect(ctx, x, y, w, 14, '#a86538');
    rect(ctx, x, y, w, 6, '#d99357');
    rect(ctx, x, y, w, 2, '#f5c78e');
    rect(ctx, x, y + 14, w, 4, '#472514');
    for (let pxPos = x + 28; pxPos < x + w - 6; pxPos += 34) {
      rect(ctx, pxPos, y, 2, 16, '#3d1e0f');
      rect(ctx, pxPos - 8, y + 6, 4, 4, '#ffd859'); // brass nail
      rect(ctx, pxPos - 8, y + 8, 4, 2, '#a16207');
    }
    if (h > 42) {
      for (const pilX of [x + 18, x + w - 40]) {
        rect(ctx, pilX, y + 18, 22, h - 18, '#361b0e');
        rect(ctx, pilX + 2, y + 18, 18, h - 18, '#61341c');
        rect(ctx, pilX + 4, y + 18, 6, h - 18, '#874c2a');
        // Coiled harbor mooring rope band
        rect(ctx, pilX, y + 26, 22, 6, '#d9b06c');
        rect(ctx, pilX, y + 28, 22, 2, '#8c6239');
      }
    }
  } else if (p.kind === 'snow_rock') {
    // Minish Cap sculpted alpine cliff masonry with hue-shifted slate shadows & fluffy scalloped snowdrifts
    rect(ctx, x, y, w, h, '#4f698a');
    for (let ry = y + 16; ry < y + h - 8; ry += 22) {
      rect(ctx, x, ry, w, 2, '#2d3f59');
      rect(ctx, x, ry + 2, w, 2, '#7494bd');
      for (let rx = x + (ry % 44 === 0 ? 18 : 36); rx < x + w - 12; rx += 42) {
        rect(ctx, rx, ry, 2, 22, '#2d3f59');
        rect(ctx, rx + 2, ry + 4, 4, 12, '#6483ab');
      }
    }
    // Rounded fluffy Minish snow cap with cyan underside shadow & sparkle
    rect(ctx, x, y, w, 10, '#f5fbff');
    rect(ctx, x, y, w, 4, '#ffffff');
    rect(ctx, x, y + 8, w, 4, '#b8dcf7');
    for (let sx = x + 4; sx < x + w - 14; sx += 20) {
      rect(ctx, sx, y + 10, 12, 6, '#f5fbff');
      rect(ctx, sx + 2, y + 14, 8, 4, '#95c5eb');
    }
  } else if (p.kind === 'rice_terrace') {
    // Signature Minish Cap emerald-meadow platform! Scalloped overhanging grass, sunlit lime rim, tiny daisies & warm cobblestone wall!
    rect(ctx, x, y, w, h, '#8f5932');
    // Warm beveled Minish cobblestone/earth blocks
    for (let ry = y + 18; ry < y + h - 6; ry += 20) {
      rect(ctx, x, ry, w, 2, '#57311b');
      rect(ctx, x, ry + 2, w, 2, '#b37646');
      for (let rx = x + (ry % 40 === 0 ? 14 : 32); rx < x + w - 10; rx += 36) {
        rect(ctx, rx, ry, 2, 20, '#57311b');
        rect(ctx, rx + 4, ry + 6, 10, 4, '#a66b3c');
      }
    }
    // Lush 3-tone Minish Cap grass turf + scalloped overhang lip
    rect(ctx, x, y, w, 12, '#34993d');
    rect(ctx, x, y, w, 6, '#67d147');
    rect(ctx, x, y, w, 2, '#b6f768');
    for (let gx = x + 2; gx < x + w - 12; gx += 16) {
      // Scalloped hanging grass tuft with deep forest outline
      rect(ctx, gx, y + 12, 12, 4, '#1b592c');
      rect(ctx, gx + 2, y + 10, 8, 4, '#34993d');
      rect(ctx, gx + 4, y + 14, 4, 4, '#1b592c');
      // Animated swaying grass blades & tiny Minish meadow wildflowers
      const sway = px(Math.sin(time * 2.8 + gx * 0.08) * 2);
      rect(ctx, gx + 4 + sway, y - 6, 2, 6, '#67d147');
      if (gx % 48 === 0) {
        // Tiny pink/white/gold daisy blossom
        const flowerCol = gx % 96 === 0 ? '#fff3bf' : '#ff9ecd';
        rect(ctx, gx + 2 + sway, y - 10, 6, 4, flowerCol);
        rect(ctx, gx + 4 + sway, y - 10, 2, 2, '#ffd43b');
      }
    }
  } else if (p.kind === 'furnace_deck') {
    rect(ctx, x, y, w, h, '#5c3932');
    rect(ctx, x, y, w, 10, '#9e6552');
    rect(ctx, x, y, w, 4, '#d99a79');
    for (let fx = x + 16; fx < x + w - 26; fx += 52) {
      rect(ctx, fx, y + 16, 26, 10, '#29120e');
      rect(ctx, fx + 2, y + 18, 22, 6, '#ff7b29');
      rect(ctx, fx + 6, y + 20, 14, 2, '#fff099');
    }
  } else if (p.kind === 'plaza_stone') {
    // Minish Cap Hyrule-Town sunlit limestone paving with beveled flagstones
    rect(ctx, x, y, w, h, '#b8a282');
    rect(ctx, x, y, w, 10, '#ede0c7');
    rect(ctx, x, y, w, 4, '#fffaf0');
    for (let ry = y + 16; ry < y + h - 6; ry += 18) {
      rect(ctx, x, ry, w, 2, '#78654e');
      rect(ctx, x, ry + 2, w, 2, '#d9c8ab');
      for (let rx = x + (ry % 36 === 0 ? 18 : 34); rx < x + w - 12; rx += 38) {
        rect(ctx, rx, ry, 2, 18, '#78654e');
      }
    }
  } else {
    // Act VI / VII sleek sunlit cyber-skyway deck with luminous jade rail & beveled navy armor
    rect(ctx, x, y, w, h, '#283863');
    rect(ctx, x, y, w, 10, '#4f6aa6');
    rect(ctx, x, y, w, 4, '#5eead4');
    rect(ctx, x, y, w, 2, '#ccfbf1');
    for (let nx = x + 16; nx < x + w - 22; nx += 44) {
      rect(ctx, nx, y + 16, 22, 6, '#182242');
      rect(ctx, nx + 2, y + 18, 18, 2, '#ff7597');
    }
  }
}

/**
 * Minish Cap / Wind Waker Toon Link-inspired Protagonist (Lin) with expressive cat-shaped eyes,
 * fluttering cap/headband tails, 3-tone cel-shaded tunic, squash-and-stretch & swirling toon slash arcs!
 */
export function drawToonPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  time: number,
  isTitleMode: boolean
): void {
  // Vibrant cel-shaded Wind Waker dash afterimages
  for (const ghost of player.afterimages) {
    ctx.save();
    ctx.globalAlpha = ghost.alpha * 0.48;
    const gCol = ghost.stance === 'blue' ? '#5eead4' : '#ff6b6b';
    circle(ctx, ghost.x + player.w * 0.5, ghost.y + player.h * 0.52, 14, gCol);
    ctx.restore();
  }

  // Flowing multi-segmented Minish scarf / wind-ribbon with colored outline & bright highlight
  if (player.scarfPoints.length > 1) {
    const scarfOut = player.stance === 'blue' ? '#0d3b66' : '#5c1118';
    const scarfMain = player.stance === 'blue' ? '#38bdf8' : '#e63946';
    const scarfTip = player.stance === 'blue' ? '#a5f3fc' : '#ffd859';
    for (let i = player.scarfPoints.length - 1; i >= 0; i--) {
      const pt = player.scarfPoints[i];
      const sz = i === player.scarfPoints.length - 1 ? 6 : 8;
      rect(ctx, pt.x - sz * 0.5 - 2, pt.y - sz * 0.5 - 2, sz + 4, sz + 4, scarfOut);
      rect(ctx, pt.x - sz * 0.5, pt.y - sz * 0.5, sz, sz, i >= player.scarfPoints.length - 2 ? scarfTip : scarfMain);
    }
  }

  if (!isTitleMode && player.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0) {
    return;
  }

  const cx = px(player.x + player.w * 0.5);
  const bottomY = px(player.y + player.h);
  const f = player.facing;
  const flash = player.hitFlash > 0;
  const isBlue = player.stance === 'blue';

  // Subtle Minish Cap squash-and-stretch anchored at feet!
  ctx.save();
  const sx = player.scaleX || 1;
  const sy = player.scaleY || 1;
  if (Math.abs(sx - 1) > 0.01 || Math.abs(sy - 1) > 0.01) {
    ctx.translate(cx, bottomY);
    ctx.scale(sx, sy);
    ctx.translate(-cx, -bottomY);
  }

  // Hue-shifted Minish Cap colored outlines & vibrant 3-tone cel palettes
  const outline = isBlue ? '#142342' : '#380f16';
  const tunicShade = flash ? '#ffffff' : isBlue ? '#155e99' : '#961e22';
  const tunicMain = flash ? '#ffffff' : isBlue ? '#2998de' : '#db3530';
  const tunicHi = flash ? '#ffffff' : isBlue ? '#70d6ff' : '#ff725e';
  const sashCol = flash ? '#ffffff' : isBlue ? '#a5f3fc' : '#ffe066';
  const bandCol = isBlue ? '#5eead4' : '#ff922b';
  const skinBase = flash ? '#ffffff' : '#ffdbb8';
  const skinShade = flash ? '#ffffff' : '#e8b389';

  const moving = player.grounded && Math.abs(player.vx) > 12;
  const stride = moving ? px(Math.sin(player.walkDist * 0.1) * 6) : 0;
  const runBob = moving ? px(Math.abs(Math.cos(player.walkDist * 0.1)) * 2) : 0;
  const airLift = !player.grounded ? 4 : 0;
  const yBase = bottomY - runBob;

  // 1. Cuffed adventure boots (Minish Cap rich chestnut leather + cream cuff)
  rect(ctx, cx - 10 - stride, bottomY - 12 - airLift, 10, 12, outline);
  rect(ctx, cx - 8 - stride, bottomY - 10 - airLift, 6, 8, '#6e3d20');
  rect(ctx, cx - 8 - stride, bottomY - 10 - airLift, 6, 2, '#d49a6a');

  rect(ctx, cx + 2 + stride, bottomY - 12, 10, 12, outline);
  rect(ctx, cx + 4 + stride, bottomY - 10, 6, 8, '#8a4f28');
  rect(ctx, cx + 4 + stride, bottomY - 10, 6, 2, '#f0c492');

  // 2. Back arm (animated swing)
  const armSwing = moving ? px(Math.cos(player.walkDist * 0.1) * 4) : 0;
  rect(ctx, cx - f * 10 - 4, yBase - 28 + armSwing, 8, 12, outline);
  rect(ctx, cx - f * 10 - 2, yBase - 26 + armSwing, 4, 8, tunicShade);
  rect(ctx, cx - f * 10 - 2, yBase - 20 + armSwing, 4, 4, skinBase);

  // 3. Flared Minish-style martial tunic skirt & 3-tone cel torso
  rect(ctx, cx - 14, yBase - 20, 28, 10, outline);
  rect(ctx, cx - 12, yBase - 18, 24, 6, tunicShade);
  rect(ctx, cx - 10, yBase - 18, 16, 4, tunicMain);

  rect(ctx, cx - 12, yBase - 34, 24, 18, outline);
  rect(ctx, cx - 10, yBase - 32, 20, 14, tunicMain);
  // Crisp cel-shaded highlight on front shoulder & deep shadow on back
  rect(ctx, f === 1 ? cx - 4 : cx - 10, yBase - 32, 12, 10, tunicHi);
  rect(ctx, f === 1 ? cx - 10 : cx + 4, yBase - 30, 6, 12, tunicShade);
  // Golden-trimmed collar & waist sash with belt buckle
  rect(ctx, cx - 6, yBase - 32, 12, 4, '#fff4cc');
  rect(ctx, cx - 10, yBase - 22, 20, 4, sashCol);
  rect(ctx, cx + f * 2 - 2, yBase - 22, 4, 4, '#ffd43b');

  // 4. Expressive Wind Waker / Minish Cap Chibi Head (larger, super lively silhouette!)
  const headY = yBase - 54;
  // Trailing Minish adventure cap / headband ribbon tail fluttering behind head
  const tailBob = px(Math.sin(time * 9) * 2);
  rect(ctx, cx - f * 14 - 4, headY + 6 + tailBob, 10, 8, outline);
  rect(ctx, cx - f * 14 - 2, headY + 8 + tailBob, 6, 4, bandCol);

  // Rounded chibi head outline
  rect(ctx, cx - 12, headY + 2, 24, 20, outline);
  rect(ctx, cx - 10, headY, 20, 22, outline);
  // Warm sunlit face & chin cel-shadow
  rect(ctx, cx - 10, headY + 6, 20, 14, skinBase);
  rect(ctx, cx - 8, headY + 18, 16, 2, skinShade);
  // Expressive pointed Toon elf/anime ear peeking on back side
  rect(ctx, cx - f * 10 - (f === 1 ? 4 : 0), headY + 10, 4, 4, skinBase);
  // Rosy Wind Waker cheek blush
  rect(ctx, cx + (f === 1 ? 4 : -8), headY + 16, 4, 2, '#ff9e8a');

  // Sweeping voluminous Toon hair with golden-violet cel highlight
  const hairDark = '#1d162b';
  const hairMid = '#302445';
  const hairHi = '#564378';
  rect(ctx, cx - 12, headY, 24, 8, hairDark);
  rect(ctx, cx - 10, headY + 2, 20, 4, hairMid);
  rect(ctx, cx - 6, headY + 2, 10, 2, hairHi);
  // Swept front bang tuft & sideburns
  rect(ctx, cx + (f === 1 ? -12 : 6), headY + 4, 6, 10, hairDark);
  rect(ctx, cx + (f === 1 ? 4 : -10), headY + 4, 6, 6, hairDark);
  rect(ctx, cx + (f === 1 ? 8 : -12), headY + 6, 4, 4, hairMid);

  // Iconic glowing Stance Headband (Ordem Jade / Ruptura Carmim) with gold crest gem
  rect(ctx, cx - 10, headY + 4, 20, 4, bandCol);
  rect(ctx, cx + (f === 1 ? 4 : -8), headY + 4, 4, 4, '#fff9db');

  // BIG EXPRESSIVE WIND WAKER / TOON LINK EYES! (White sclera + crisp iris + sparkling catchlight + determined brow)
  const eyeFrontX = f === 1 ? cx + 2 : cx - 8;
  const eyeBackX = f === 1 ? cx - 6 : cx + 2;
  // Front eye
  rect(ctx, eyeFrontX, headY + 10, 6, 6, '#ffffff');
  rect(ctx, eyeFrontX + (f === 1 ? 2 : 0), headY + 10, 4, 6, '#14111f');
  rect(ctx, eyeFrontX + (f === 1 ? 2 : 2), headY + 10, 2, 2, '#ffffff'); // sparkle catchlight!
  // Determined cel eyebrow
  rect(ctx, eyeFrontX, headY + 8, 6, 2, hairDark);
  // Back eye (partially visible in 3/4 Toon profile)
  rect(ctx, eyeBackX, headY + 10, 4, 6, '#ffffff');
  rect(ctx, eyeBackX + (f === 1 ? 2 : 0), headY + 10, 2, 6, '#14111f');
  rect(ctx, eyeBackX, headY + 8, 4, 2, hairDark);

  // 5. Front arm
  rect(ctx, cx + f * 6 - 2, yBase - 28 - armSwing, 8, 12, outline);
  rect(ctx, cx + f * 6, yBase - 26 - armSwing, 4, 8, tunicHi);
  rect(ctx, cx + f * 6, yBase - 20 - armSwing, 4, 4, skinBase);

  // 6. Wind Waker Cel-Shaded Swirl Weapon Arc OR Ruptura Carmim Breaker Slash!
  if (player.weapon && player.weaponAnimTimer > 0) {
    const ax = cx + f * 26;
    // Crisp Wind Waker crescent energy sweep behind weapon!
    ctx.save();
    ctx.globalAlpha = 0.72;
    circle(ctx, ax, yBase - 28, 18, isBlue ? '#70d6ff' : '#ff922b');
    circle(ctx, ax - f * 6, yBase - 28, 13, '#fffdf0');
    ctx.restore();

    if (player.weapon === 'dadao') {
      rect(ctx, ax - 8, yBase - 48, 16, 44, '#f59e0b');
      rect(ctx, ax - 4 + f * 6, yBase - 44, 10, 36, '#fff9db');
      drawToonSparkle(ctx, ax + f * 8, yBase - 44, 6, '#ffe066');
    } else if (player.weapon === 'may4_staff') {
      rect(ctx, ax - 6, yBase - 48, 14, 40, '#fff4d6');
      rect(ctx, ax - 2, yBase - 42, 8, 10, '#db3530');
    } else if (player.weapon === 'long_march_spear') {
      const sx2 = f === 1 ? cx + 8 : cx - 64;
      rect(ctx, sx2, yBase - 30, 56, 8, '#381c0e');
      rect(ctx, sx2 + (f === 1 ? 36 : 4), yBase - 32, 16, 12, '#e03131');
      rect(ctx, sx2 + (f === 1 ? 46 : 0), yBase - 30, 14, 8, '#ffffff');
    } else if (player.weapon === 'furnace_hammer') {
      rect(ctx, ax - 10, yBase - 38, 22, 28, '#29150c');
      rect(ctx, ax - 8, yBase - 36, 18, 24, '#ff7b29');
      rect(ctx, ax - 4, yBase - 30, 10, 14, '#fff9db');
    } else if (player.weapon === 'archive_codex') {
      circle(ctx, ax, yBase - 28, 16, 'rgba(45, 212, 191, 0.55)');
      rect(ctx, ax - 8, yBase - 36, 16, 16, '#fff9db');
      drawToonSparkle(ctx, ax, yBase - 28, 6, '#5eead4');
    } else if (player.weapon === 'sez_wrench') {
      rect(ctx, ax - 8, yBase - 34, 20, 14, '#38bdf8');
      rect(ctx, ax - 4, yBase - 30, 12, 6, '#fff9db');
    } else {
      rect(ctx, ax - 6, yBase - 34, 16, 16, '#ffd43b');
      rect(ctx, ax - 2 + f * 6, yBase - 30, 14, 8, '#5eead4');
      drawToonSparkle(ctx, ax + f * 10, yBase - 26, 6, '#ffffff');
    }
  } else if (!isBlue && (player.attackTimer > 0 || player.dashTimer > 0)) {
    const ax = cx + f * 22;
    rect(ctx, ax - 6, yBase - 42, 10, 36, '#e03131');
    rect(ctx, ax - 2 + f * 4, yBase - 36, 6, 24, '#fff3bf');
    drawToonSparkle(ctx, ax + f * 6, yBase - 36, 6, '#ffe066');
  }

  ctx.restore();
}

/**
 * Minish Cap / Wind Waker expressive Toon GBA enemies with bold eyes, metallic cel shines,
 * crested shields & cartoonish telegraph cues.
 */
export function drawToonEnemy(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  stageId: number,
  time: number
): void {
  ctx.save();
  const ex = px(e.x);
  const ey = px(e.y);
  const cx = px(e.x + e.w * 0.5);

  if (e.state === 'ko') {
    ctx.globalAlpha = Math.max(0, e.koTimer / 0.42);
  }
  const flash = e.hitFlash > 0;

  if (e.archetype === 'naval_cannon') {
    // Minish Cap brass-and-oak wheeled cannon with curved cel gleam & sparkling fuse!
    rect(ctx, ex + 4, ey + 14, e.w - 8, 18, '#2b160d');
    rect(ctx, ex + 6, ey + 16, e.w - 12, 14, flash ? '#ffffff' : '#8f5530');
    rect(ctx, ex + 8, ey + 16, e.w - 16, 4, flash ? '#ffffff' : '#c98650');
    const bx = e.facing === -1 ? ex - 6 : ex + 16;
    rect(ctx, bx, ey + 4, 38, 16, '#141829');
    rect(ctx, bx + 2, ey + 6, 34, 12, flash ? '#ffffff' : '#4a5a78');
    rect(ctx, bx + 4, ey + 6, 28, 4, flash ? '#ffffff' : '#8fa5c9'); // metallic cel sheen
    // Brass muzzle ring
    rect(ctx, e.facing === -1 ? bx + 2 : bx + 30, ey + 4, 6, 16, '#ffd43b');
    rect(ctx, e.facing === -1 ? bx + 2 : bx + 30, ey + 6, 6, 4, '#fff9db');
    // Spoked wooden carriage wheel
    circle(ctx, cx, ey + 28, 11, '#2b160d');
    circle(ctx, cx, ey + 28, 7, '#c98650');
    circle(ctx, cx, ey + 28, 3, '#ffd43b');
    if (e.state === 'telegraph') {
      drawToonSparkle(ctx, cx + e.facing * 24, ey + 6, Math.sin(time * 36) > 0 ? 8 : 6, '#ffe066');
    }
  } else if (e.archetype === 'hover_orbiter') {
    // Wind Waker magical lantern-construct / spirit orb with expressive glowing eye & fluttering charms
    const hy = px(Math.sin(time * 4.8 + e.animPhase) * 6);
    const col =
      stageId === 0
        ? '#34d399'
        : stageId === 1
        ? '#fbbf24'
        : stageId === 2
        ? '#7dd3fc'
        : stageId === 3
        ? '#fb923c'
        : stageId === 4
        ? '#e879f9'
        : '#38bdf8';
    // Fluttering paper talisman tails underneath
    const sway = px(Math.sin(time * 8 + e.animPhase) * 3);
    rect(ctx, cx - 8 + sway, ey + 30 + hy, 6, 10, '#fff4d6');
    rect(ctx, cx + 2 - sway, ey + 30 + hy, 6, 10, '#ff8787');
    // Outer brass/slate shell with cel highlight
    circle(ctx, cx, ey + 18 + hy, 18, '#1a152e');
    circle(ctx, cx, ey + 18 + hy, 14, flash ? '#ffffff' : '#434f6e');
    circle(ctx, cx - 4, ey + 12 + hy, 6, flash ? '#ffffff' : '#7b8eb8');
    // Expressive glowing Toon eye
    circle(ctx, cx + e.facing * 4, ey + 18 + hy, 8, '#14111f');
    circle(ctx, cx + e.facing * 4, ey + 18 + hy, 6, e.state === 'telegraph' ? '#fff9db' : col);
    rect(ctx, cx + e.facing * 4 - 2, ey + 15 + hy, 2, 2, '#ffffff');
  } else if (e.archetype === 'shielded_enforcer') {
    // Minish Cap Darknut-inspired crested guard with golden plumed helm & dragon-emblem shield
    rect(ctx, cx - 4, ey - 8, 10, 10, '#4a1218');
    rect(ctx, cx - 2, ey - 6, 6, 6, '#ff6b4a'); // crimson crest plume
    rect(ctx, ex + 4, ey + 2, e.w - 8, e.h - 2, '#1d1626');
    rect(ctx, ex + 6, ey + 14, e.w - 12, e.h - 16, flash ? '#ffffff' : '#5e6f8f');
    rect(ctx, ex + 8, ey + 16, 8, e.h - 22, flash ? '#ffffff' : '#9ab0d4'); // cel sheen
    rect(ctx, ex + 6, ey + 2, e.w - 12, 14, flash ? '#ffffff' : '#c92a2a');
    rect(ctx, ex + 8, ey + 4, e.w - 16, 4, flash ? '#ffffff' : '#ff6b6b');
    // Glowing fierce visor eyes
    rect(ctx, e.facing === 1 ? ex + 18 : ex + 8, ey + 8, 10, 4, '#14111f');
    rect(ctx, e.facing === 1 ? ex + 20 : ex + 10, ey + 8, 6, 4, '#ffe066');
    if (e.shielded) {
      const sx = e.facing === 1 ? ex + e.w - 6 : ex - 10;
      rect(ctx, sx, ey + 2, 16, e.h - 4, '#380e14');
      rect(ctx, sx + 2, ey + 4, 12, e.h - 8, '#e03131');
      rect(ctx, sx + 4, ey + 6, 4, e.h - 14, '#ff8787');
      rect(ctx, sx + 4, ey + 14, 8, 16, '#ffd43b');
      rect(ctx, sx + 6, ey + 16, 4, 10, '#fff9db');
    }
  } else {
    // Expressive Minish Cap patrol charger with big angry Wind Waker eyes, crested cap & bouncy stride
    const crouch = e.state === 'telegraph' ? 6 : 0;
    const stride = px(Math.sin(time * 10 + e.animPhase) * 4);
    rect(ctx, ex + 6, ey + e.h - 12, 8, 12, '#1a1524');
    rect(ctx, ex + e.w - 14, ey + e.h - 12 + stride * 0.5, 8, 12, '#1a1524');
    rect(ctx, ex + 4, ey + 2 + crouch, e.w - 8, e.h - 12 - crouch, '#241414');
    const bodyCol = stageId === 0 || stageId === 4 ? '#b83d2b' : '#4f6d94';
    const hiCol = stageId === 0 || stageId === 4 ? '#eb6b4e' : '#80a6d4';
    rect(ctx, ex + 6, ey + 16 + crouch, e.w - 12, e.h - 28 - crouch, flash ? '#ffffff' : bodyCol);
    rect(ctx, ex + 8, ey + 16 + crouch, 6, e.h - 32 - crouch, flash ? '#ffffff' : hiCol);
    // Helmet & face
    rect(ctx, ex + 6, ey + 4 + crouch, e.w - 12, 12, flash ? '#ffffff' : '#323f5c');
    rect(ctx, ex + 8, ey + 4 + crouch, e.w - 16, 4, flash ? '#ffffff' : '#6b7fa8');
    // Big angry Wind Waker eyes
    const eyeX = e.facing === 1 ? ex + 16 : ex + 8;
    rect(ctx, eyeX, ey + 8 + crouch, 8, 6, '#ffffff');
    rect(ctx, eyeX + (e.facing === 1 ? 4 : 0), ey + 10 + crouch, 4, 4, '#e03131');
    rect(ctx, eyeX, ey + 8 + crouch, 8, 2, '#14111f'); // furrowed brow
    if (e.state === 'telegraph') {
      rect(ctx, cx - 4, ey - 26, 8, 14, '#29150d');
      rect(ctx, cx - 2, ey - 24, 4, 10, '#ffe066');
      rect(ctx, cx - 4, ey - 10, 8, 6, '#29150d');
      rect(ctx, cx - 2, ey - 8, 4, 2, '#ffe066');
    }
  }
  ctx.restore();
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
 * Wind Waker billowy cel-shaded smoke swirls & Minish Cap 4-point star sparkles for particles.
 */
export function drawToonParticle(ctx: CanvasRenderingContext2D, pt: Particle): void {
  if (!pt.active) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, pt.alpha);
  const sz = Math.max(2, px(pt.size));
  if (pt.kind === 'ring') {
    const r = Math.min(28, pt.size);
    circle(ctx, pt.x, pt.y, r + 2, '#1d162b');
    circle(ctx, pt.x, pt.y, r, pt.color);
    circle(ctx, pt.x - 2, pt.y - 2, Math.max(2, r * 0.5), '#fffdf0');
  } else if (pt.kind === 'smoke') {
    // Iconic Wind Waker puffy cartoon smoke swirl!
    const r = Math.max(4, Math.min(14, sz));
    circle(ctx, pt.x, pt.y, r + 2, 'rgba(34, 24, 48, 0.55)');
    circle(ctx, pt.x, pt.y, r, pt.color);
    circle(ctx, pt.x - 2, pt.y - 2, Math.max(2, r * 0.55), '#fffdf5');
  } else if (pt.kind === 'spark') {
    drawToonSparkle(ctx, pt.x, pt.y, Math.max(3, sz * 0.8), pt.color);
  } else {
    rect(ctx, pt.x - sz * 0.5, pt.y - sz * 0.5, sz, sz, pt.color);
  }
  ctx.restore();
}
