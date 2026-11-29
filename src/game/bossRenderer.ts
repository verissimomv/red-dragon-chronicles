import { getBossTheme, type BossThemeSpec } from './bossThemes';
import { drawToonSparkle } from './toonSprites';
import type { BossState, Projectile } from './types';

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
 * Renders each of the 7 Act Bosses with a bespoke Stardew-Valley pixel-art silhouette
 * tailored to its historical era and symbolic enemy identity.
 */
export function drawThemedBoss(ctx: CanvasRenderingContext2D, boss: BossState, time: number): void {
  ctx.save();
  if (boss.action === 'ko') {
    ctx.globalAlpha = Math.max(0.2, boss.actionTimer / 1.5);
  }
  const flash = boss.hitFlash > 0;
  const theme = getBossTheme(boss.archetype);

  const bx = px(boss.x);
  const by = px(boss.y);
  const cx = px(boss.x + boss.w * 0.5);
  const cy = px(boss.y + boss.h * 0.5);

  // Attack telegraphs tinted to boss theme
  if (boss.action === 'telegraph_dash') {
    for (let tx = Math.min(cx, boss.targetX); tx < Math.max(cx, boss.targetX); tx += 20) {
      rect(ctx, tx, cy - 2, 10, 4, theme.glow);
    }
  } else if (boss.action === 'telegraph_slam') {
    circle(ctx, cx, cy, 64 + px(Math.sin(time * 24) * 6), theme.shieldOuter);
  } else if (boss.action === 'telegraph_barrage') {
    circle(ctx, bx + 6, cy, 18 + px(Math.sin(time * 26) * 4), theme.shieldOuter);
  }

  // Act V Gravity Distortion Aura
  if (boss.archetype === 'megaphone_monolith' && (boss.gravityDistortTimer ?? 0) > 0) {
    const pulse = px(Math.sin(time * 12) * 8);
    circle(ctx, cx, cy, 90 + pulse, 'rgba(192, 38, 211, 0.22)');
    circle(ctx, cx, cy, 68 - pulse * 0.5, 'rgba(244, 63, 94, 0.16)');
  }

  // Dispatch bespoke silhouette + custom trailing segments per boss archetype
  switch (boss.archetype) {
    case 'nemesis_ironclad':
      drawNemesisIronclad(ctx, boss, theme, flash, time);
      break;
    case 'warlord_train':
      drawWarlordTrain(ctx, boss, theme, flash, time);
      break;
    case 'siege_fortress':
      drawSiegeFortress(ctx, boss, theme, flash, time);
      break;
    case 'steel_drought_colossus':
      drawSteelDroughtColossus(ctx, boss, theme, flash, time);
      break;
    case 'megaphone_monolith':
      drawMegaphoneMonolith(ctx, boss, theme, flash, time);
      break;
    case 'protectionism_wall':
      drawProtectionismWall(ctx, boss, theme, flash, time);
      break;
    case 'civilization_core':
      drawCivilizationCore(ctx, boss, theme, flash, time);
      break;
  }

  // Era-themed Wind Waker cel-shaded active shield aura (requires Red Stance Ruptura Carmim to break)
  if (boss.shieldActive) {
    const shimmer = px(Math.sin(time * 10) * 4);
    circle(ctx, cx, cy, 74 + shimmer, theme.shieldOuter);
    circle(ctx, cx, cy, 64, theme.shieldInner);
    // 4 crisp Minish Cap twinkling star-crested shield nodes orbiting the barrier
    for (let n = 0; n < 4; n++) {
      const ang = time * 2.4 + n * (Math.PI * 0.5);
      const nx = cx + Math.cos(ang) * 66;
      const ny = cy + Math.sin(ang) * 52;
      rect(ctx, nx - 6, ny - 6, 12, 12, theme.outline);
      rect(ctx, nx - 4, ny - 4, 8, 8, theme.trim);
      drawToonSparkle(ctx, nx, ny, 5, '#fff9db');
    }
  }

  // Expressive Wind Waker hit-impact 4-point star flash when boss is struck
  if (flash) {
    drawToonSparkle(ctx, cx - 18, cy - 16, 8, '#ffe066');
    drawToonSparkle(ctx, cx + 22, cy + 8, 6, '#ffffff');
  }

  ctx.restore();
}

/**
 * ACT I: Encouraçado Nemesis — British Victorian Steam Ironclad Warship
 */
function drawNemesisIronclad(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  t: BossThemeSpec,
  flash: boolean,
  time: number
): void {
  const bx = px(boss.x);
  const by = px(boss.y);
  const body = flash ? '#ffffff' : t.primary;
  const hi = flash ? '#ffffff' : t.secondary;
  const optic = boss.action === 'vulnerable' ? t.vulnerableGlow : t.glow;

  // Trailing steam-wake gunboat escort barges
  for (let i = boss.segments.length - 1; i >= 0; i--) {
    const s = boss.segments[i];
    const bw = Math.max(24, 42 - i * 3);
    const bh = Math.max(16, 26 - i * 2);
    rect(ctx, s.x - bw * 0.5 - 2, s.y - bh * 0.5 - 2, bw + 4, bh + 4, t.outline);
    rect(ctx, s.x - bw * 0.5, s.y - bh * 0.5, bw, bh, flash ? '#ffffff' : i % 2 === 0 ? '#3e4c6b' : '#2f3a52');
    rect(ctx, s.x - bw * 0.5, s.y - bh * 0.5, bw, 4, t.trim);
    // Mini gun turret & glowing porthole
    rect(ctx, s.x - 4, s.y - bh * 0.5 - 8, 10, 8, '#1e293b');
    rect(ctx, s.x - 10, s.y - bh * 0.5 - 6, 8, 4, '#64748b');
    rect(ctx, s.x - 4, s.y, 6, 4, optic);
  }

  // Twin tall Victorian smokestacks with billowing pixel steam
  for (const [fx, fh] of [
    [bx + 36, 30],
    [bx + 64, 24],
  ] as const) {
    rect(ctx, fx - 2, by - fh - 2, 18, fh + 14, t.outline);
    rect(ctx, fx, by - fh, 14, fh + 10, '#2a3347');
    rect(ctx, fx, by - fh + 6, 14, 6, t.trim);
    rect(ctx, fx - 2, by - fh, 18, 4, '#1b2030');
    // Rising steam puff
    const lift = (time * 28 + fx) % 34;
    circle(ctx, fx + 8 + lift * 0.4, by - fh - 6 - lift * 0.55, 6 + lift * 0.08, 'rgba(218, 228, 242, 0.45)');
  }

  // Upper wooden naval deck & captain's bridge
  rect(ctx, bx + 16, by + 2, boss.w - 22, 16, t.outline);
  rect(ctx, bx + 18, by + 4, boss.w - 26, 12, t.accent);
  rect(ctx, bx + 20, by + 6, boss.w - 30, 4, '#b57445');

  // Heavy riveted ironclad hull + angled brass ramming prow on left
  rect(ctx, bx - 16, by + 24, 22, 24, t.outline);
  rect(ctx, bx - 12, by + 26, 18, 20, t.trim);
  rect(ctx, bx - 22, by + 32, 12, 10, t.outline);
  rect(ctx, bx - 18, by + 34, 8, 6, '#ffe596');

  rect(ctx, bx - 2, by + 16, boss.w + 8, boss.h - 18, t.outline);
  rect(ctx, bx + 2, by + 20, boss.w, boss.h - 26, body);
  rect(ctx, bx + 4, by + 20, boss.w - 4, 8, hi);
  // Crimson waterline keel stripe
  rect(ctx, bx + 4, by + boss.h - 14, boss.w - 4, 8, '#8c231c');

  // Forward naval cannon barrel aiming left
  rect(ctx, bx - 18, by + 12, 34, 14, t.outline);
  rect(ctx, bx - 16, by + 14, 30, 10, '#273045');
  rect(ctx, bx - 16, by + 14, 6, 10, t.trim);
  if (boss.action === 'telegraph_barrage' || boss.action === 'barrage') {
    circle(ctx, bx - 18, by + 19, 8, '#ff9233');
  }

  // Brass glowing portholes
  for (let p = 0; p < 3; p++) {
    const pxPos = bx + 12 + p * 18;
    rect(ctx, pxPos, by + 30, 10, 10, t.outline);
    rect(ctx, pxPos + 2, by + 32, 6, 6, optic);
  }

  // Animated spinning side paddlewheel
  const wheelX = bx + boss.w - 26;
  const wheelY = by + boss.h - 24;
  circle(ctx, wheelX, wheelY, 20, t.outline);
  circle(ctx, wheelX, wheelY, 16, '#6e3f23');
  const spokeShift = Math.floor(time * 8) % 2 === 0;
  if (spokeShift) {
    rect(ctx, wheelX - 14, wheelY - 2, 28, 4, t.trim);
    rect(ctx, wheelX - 2, wheelY - 14, 4, 28, t.trim);
  } else {
    rect(ctx, wheelX - 10, wheelY - 10, 20, 4, t.trim);
    rect(ctx, wheelX - 10, wheelY + 6, 20, 4, t.trim);
  }
  circle(ctx, wheelX, wheelY, 6, t.outline);
  circle(ctx, wheelX, wheelY, 4, '#ffd257');
}

/**
 * ACT II: O Trem Blindado do Warlord — Armored Warlord Steam Locomotive + Coupled Artillery Cars
 */
function drawWarlordTrain(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  t: BossThemeSpec,
  flash: boolean,
  time: number
): void {
  const bx = px(boss.x);
  const by = px(boss.y);
  const body = flash ? '#ffffff' : t.primary;
  const hi = flash ? '#ffffff' : t.secondary;
  const optic = boss.action === 'vulnerable' ? t.vulnerableGlow : t.glow;

  // Coupled armored artillery boxcars trailing behind locomotive
  for (let i = boss.segments.length - 1; i >= 0; i--) {
    const s = boss.segments[i];
    const cw = Math.max(30, 44 - i * 2);
    const ch = 34;
    // Coupling bar
    if (i > 0) {
      const prev = boss.segments[i - 1];
      rect(ctx, Math.min(s.x, prev.x), s.y + 4, Math.abs(prev.x - s.x), 4, '#1c1412');
    }
    rect(ctx, s.x - cw * 0.5 - 2, s.y - ch * 0.5 - 2, cw + 4, ch + 4, t.outline);
    rect(ctx, s.x - cw * 0.5, s.y - ch * 0.5, cw, ch, flash ? '#ffffff' : i % 2 === 0 ? '#4d413b' : '#3d332f');
    // Warlord crimson armor stripe
    rect(ctx, s.x - cw * 0.5, s.y - 4, cw, 6, t.trim);
    // Gun slit & roof turret
    rect(ctx, s.x - 6, s.y - ch * 0.5 - 8, 12, 8, t.outline);
    rect(ctx, s.x - 12, s.y - ch * 0.5 - 6, 8, 4, '#78716c');
    rect(ctx, s.x - 4, s.y - 12, 8, 4, optic);
    // Boxcar wheels
    circle(ctx, s.x - cw * 0.25, s.y + ch * 0.5 + 2, 7, t.outline);
    circle(ctx, s.x - cw * 0.25, s.y + ch * 0.5 + 2, 4, t.trim);
    circle(ctx, s.x + cw * 0.25, s.y + ch * 0.5 + 2, 7, t.outline);
    circle(ctx, s.x + cw * 0.25, s.y + ch * 0.5 + 2, 4, t.trim);
  }

  // Flared steam locomotive chimney puffing coal smoke
  rect(ctx, bx + 14, by - 22, 20, 30, t.outline);
  rect(ctx, bx + 16, by - 20, 16, 26, '#2b2422');
  rect(ctx, bx + 12, by - 24, 24, 6, t.trim);
  const puff = (time * 32) % 36;
  circle(ctx, bx + 24 + puff * 0.6, by - 28 - puff * 0.5, 7 + puff * 0.08, 'rgba(92, 74, 70, 0.55)');

  // Engineer armored cab on rear right
  rect(ctx, bx + boss.w - 40, by - 12, 44, boss.h + 4, t.outline);
  rect(ctx, bx + boss.w - 36, by - 8, 36, boss.h - 4, body);
  rect(ctx, bx + boss.w - 42, by - 14, 48, 6, t.trim);
  rect(ctx, bx + boss.w - 30, by + 2, 22, 12, '#171214');
  rect(ctx, bx + boss.w - 26, by + 4, 14, 8, optic);

  // Main cylindrical steel boiler barrel
  rect(ctx, bx, by + 10, boss.w - 32, boss.h - 22, t.outline);
  rect(ctx, bx + 4, by + 14, boss.w - 38, boss.h - 30, body);
  rect(ctx, bx + 6, by + 14, boss.w - 42, 8, hi);
  // Crimson warlord boiler bands + rivets
  rect(ctx, bx + 16, by + 14, 6, boss.h - 30, t.trim);
  rect(ctx, bx + 42, by + 14, 6, boss.h - 30, t.trim);

  // Heavy slanted iron cowcatcher plow on front left
  rect(ctx, bx - 16, by + 34, 18, 28, t.outline);
  rect(ctx, bx - 22, by + 46, 22, 16, t.outline);
  rect(ctx, bx - 14, by + 38, 14, 22, '#78716c');
  rect(ctx, bx - 18, by + 48, 16, 12, t.accent);
  rect(ctx, bx - 14, by + 42, 14, 4, t.outline);
  rect(ctx, bx - 14, by + 50, 14, 4, t.outline);

  // Blazing front furnace headlamp
  rect(ctx, bx - 10, by + 16, 14, 16, t.outline);
  rect(ctx, bx - 8, by + 18, 10, 12, optic);
  rect(ctx, bx - 6, by + 20, 4, 6, '#ffffff');

  // Spinning spoked iron locomotive wheels + animated connecting rod
  const rodOffset = px(Math.sin(time * 12) * 4);
  for (const wx of [bx + 18, bx + 46, bx + 78]) {
    circle(ctx, wx, by + boss.h - 8, 12, t.outline);
    circle(ctx, wx, by + boss.h - 8, 8, t.trim);
    circle(ctx, wx, by + boss.h - 8, 4, '#292220');
  }
  rect(ctx, bx + 14 + rodOffset, by + boss.h - 10, 68, 4, '#e2e8f0');
}

/**
 * ACT III: A Fortaleza de Cerco — Alpine Snow-Capped Heavy Siege Tank & Chained Blockhouses
 */
function drawSiegeFortress(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  t: BossThemeSpec,
  flash: boolean,
  time: number
): void {
  const bx = px(boss.x);
  const by = px(boss.y);
  const body = flash ? '#ffffff' : t.primary;
  const hi = flash ? '#ffffff' : t.secondary;
  const optic = boss.action === 'vulnerable' ? t.vulnerableGlow : t.glow;

  // Chained snow-capped pillbox turret pods trailing behind
  for (let i = boss.segments.length - 1; i >= 0; i--) {
    const s = boss.segments[i];
    const sz = Math.max(22, 34 - i * 2);
    // Steel encirclement chain link to previous
    if (i > 0) {
      const prev = boss.segments[i - 1];
      rect(ctx, (s.x + prev.x) * 0.5 - 6, (s.y + prev.y) * 0.5 - 2, 12, 4, '#94a3b8');
    }
    rect(ctx, s.x - sz * 0.5 - 2, s.y - sz * 0.5 - 2, sz + 4, sz + 4, t.outline);
    rect(ctx, s.x - sz * 0.5, s.y - sz * 0.5, sz, sz, flash ? '#ffffff' : '#475569');
    // Snow cap on pillbox roof
    rect(ctx, s.x - sz * 0.5, s.y - sz * 0.5, sz, 6, t.trim);
    // Pillbox firing slit
    rect(ctx, s.x - sz * 0.35, s.y - 2, sz * 0.7, 6, '#0f172a');
    rect(ctx, s.x - 4, s.y, 8, 2, optic);
  }

  // Heavy top siege artillery turret + long barrel aiming left
  rect(ctx, bx + 20, by - 14, 56, 26, t.outline);
  rect(ctx, bx + 24, by - 10, 48, 18, hi);
  // Snowdrift piled on turret roof
  rect(ctx, bx + 22, by - 14, 50, 6, t.trim);
  rect(ctx, bx + 30, by - 18, 26, 6, '#ffffff');
  // Heavy siege cannon barrel
  rect(ctx, bx - 22, by - 4, 48, 12, t.outline);
  rect(ctx, bx - 20, by - 2, 44, 8, '#475569');
  rect(ctx, bx - 24, by - 6, 8, 16, '#1e293b');

  // Sloped alpine armored fortress hull
  rect(ctx, bx - 6, by + 10, boss.w + 12, boss.h - 24, t.outline);
  rect(ctx, bx - 2, by + 14, boss.w + 4, boss.h - 32, body);
  rect(ctx, bx, by + 14, boss.w, 8, t.trim); // Frost-crusted armor ledge
  // Armor rivets & steel plates
  rect(ctx, bx + 8, by + 28, 6, 6, '#94a3b8');
  rect(ctx, bx + boss.w - 14, by + 28, 6, 6, '#94a3b8');

  // Recessed armored bunker observation slit with fierce crimson searchlight eye
  rect(ctx, bx + 12, by + 26, 46, 16, '#0f172a');
  const scanX = px(Math.sin(time * 4) * 8);
  rect(ctx, bx + 24 + scanX, by + 30, 16, 8, optic);
  rect(ctx, bx + 28 + scanX, by + 32, 6, 4, '#ffffff');

  // Animated heavy tank caterpillar treads underneath + icicles
  rect(ctx, bx - 8, by + boss.h - 20, boss.w + 16, 20, t.outline);
  rect(ctx, bx - 4, by + boss.h - 16, boss.w + 8, 12, '#1e293b');
  const treadShift = Math.floor(time * 16) % 12;
  for (let tx = bx - 2 + (treadShift % 12); tx < bx + boss.w; tx += 12) {
    rect(ctx, tx, by + boss.h - 16, 6, 12, '#64748b');
  }
  // Hanging icicles on hull edges
  rect(ctx, bx + 6, by + boss.h, 4, 8, '#bae6fd');
  rect(ctx, bx + boss.w - 14, by + boss.h, 4, 10, '#e0f2fe');
}

/**
 * ACT IV: O Colosso de Aço e Seca — Molten Brick Blast-Furnace Golem
 */
function drawSteelDroughtColossus(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  t: BossThemeSpec,
  flash: boolean,
  time: number
): void {
  const bx = px(boss.x);
  const by = px(boss.y);
  const body = flash ? '#ffffff' : t.primary;
  const hi = flash ? '#ffffff' : t.secondary;
  const flicker = Math.sin(time * 10) > 0;
  const furnaceFire = boss.action === 'vulnerable' ? t.vulnerableGlow : flicker ? '#fef08a' : '#f97316';

  // Orbiting molten slag boulders trailing sparks
  for (let i = boss.segments.length - 1; i >= 0; i--) {
    const s = boss.segments[i];
    const r = Math.max(13, 22 - i * 2);
    circle(ctx, s.x, s.y, r + 3, t.outline);
    circle(ctx, s.x, s.y, r, flash ? '#ffffff' : '#572214');
    // Glowing magma fissure across boulder
    rect(ctx, s.x - r * 0.6, s.y - 2, r * 1.2, 4, '#f97316');
    rect(ctx, s.x - 4, s.y - r * 0.4, 4, r * 0.8, '#fef08a');
  }

  // Twin brick kiln shoulder smokestacks belching embers
  for (const fx of [bx + 10, bx + boss.w - 28]) {
    rect(ctx, fx - 2, by - 22, 22, 34, t.outline);
    rect(ctx, fx, by - 20, 18, 30, '#632617');
    rect(ctx, fx - 2, by - 22, 22, 6, '#3d150c');
    // Glowing furnace flue glow
    rect(ctx, fx + 4, by - 24, 10, 4, furnaceFire);
    const lift = (time * 36 + fx) % 30;
    rect(ctx, fx + 6 + px(Math.sin(time * 6 + fx) * 4), by - 26 - lift, 4, 4, '#fde047');
  }

  // Jagged forged-iron crown in center
  rect(ctx, bx + 34, by - 10, 32, 16, t.outline);
  rect(ctx, bx + 38, by - 8, 24, 12, '#3b1c14');
  rect(ctx, bx + 42, by - 14, 6, 8, t.trim);
  rect(ctx, bx + 52, by - 14, 6, 8, t.trim);

  // Massive cracked red-brick blast-furnace golem torso
  rect(ctx, bx - 6, by + 4, boss.w + 12, boss.h - 6, t.outline);
  rect(ctx, bx - 2, by + 8, boss.w + 4, boss.h - 14, body);
  // Brick courses + glowing molten lava cracks
  for (let row = by + 16; row < by + boss.h - 12; row += 12) {
    rect(ctx, bx - 2, row, boss.w + 4, 2, '#451a10');
  }
  rect(ctx, bx + 4, by + 8, boss.w - 8, 8, hi);
  // Glowing lava crack veins on flanks
  rect(ctx, bx + 6, by + 20, 4, 28, '#f97316');
  rect(ctx, bx + boss.w - 10, by + 24, 4, 26, '#f97316');

  // Heavy angry stone brow + twin blazing ember eyes
  rect(ctx, bx + 12, by + 18, 48, 12, '#24100b');
  rect(ctx, bx + 16, by + 22, 12, 6, furnaceFire);
  rect(ctx, bx + 42, by + 22, 12, 6, furnaceFire);

  // Huge roaring open blast-furnace mouth in chest with iron grate bars
  rect(ctx, bx + 14, by + 38, 66, 28, '#1c0a06');
  rect(ctx, bx + 18, by + 42, 58, 20, '#dc2626');
  rect(ctx, bx + 22, by + 44, 50, 14, '#f97316');
  rect(ctx, bx + 28, by + 46, 38, 8, furnaceFire);
  // Vertical iron furnace grate bars
  for (const gx of [bx + 28, bx + 44, bx + 60]) {
    rect(ctx, gx, by + 38, 4, 28, '#29120c');
  }
}

/**
 * ACT V: O Monólito dos Megafones — Brutalist Propaganda Broadcast Tower & Giant Megaphones
 */
function drawMegaphoneMonolith(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  t: BossThemeSpec,
  flash: boolean,
  time: number
): void {
  const bx = px(boss.x);
  const by = px(boss.y);
  const body = flash ? '#ffffff' : t.primary;
  const hi = flash ? '#ffffff' : t.secondary;
  const optic = boss.action === 'vulnerable' ? t.vulnerableGlow : t.glow;

  // Floating satellite loudspeaker drones & crimson ribbons
  for (let i = boss.segments.length - 1; i >= 0; i--) {
    const s = boss.segments[i];
    const sz = Math.max(18, 28 - i * 2);
    rect(ctx, s.x - sz * 0.5 - 2, s.y - sz * 0.5 - 2, sz + 4, sz + 4, t.outline);
    rect(ctx, s.x - sz * 0.5, s.y - sz * 0.5, sz, sz, flash ? '#ffffff' : '#3b1f36');
    // Mini megaphone bell pointing left
    rect(ctx, s.x - sz * 0.5 - 8, s.y - 6, 8, 12, t.trim);
    rect(ctx, s.x - 4, s.y - 4, 8, 8, optic);
    // Fluttering Dazibao paper strip
    const flut = px(Math.sin(time * 9 + i) * 4);
    rect(ctx, s.x + sz * 0.5, s.y + flut, 12, 6, i % 2 === 0 ? t.accent : t.trim);
  }

  // Top broadcast antenna spire & twin angled roof megaphones
  rect(ctx, bx + boss.w * 0.5 - 4, by - 32, 8, 36, t.outline);
  rect(ctx, bx + boss.w * 0.5 - 2, by - 30, 4, 32, '#94a3b8');
  circle(ctx, bx + boss.w * 0.5, by - 32, 6, Math.floor(time * 8) % 2 === 0 ? '#f43f5e' : '#fde047');

  // Roof dual horns
  rect(ctx, bx + 14, by - 14, 24, 16, t.outline);
  rect(ctx, bx + 16, by - 12, 20, 12, t.trim);
  rect(ctx, bx + boss.w - 38, by - 14, 24, 16, t.outline);
  rect(ctx, bx + boss.w - 36, by - 12, 20, 12, t.trim);

  // Brutalist tall monolith concrete & crimson banner body
  rect(ctx, bx, by + 2, boss.w, boss.h - 2, t.outline);
  rect(ctx, bx + 4, by + 6, boss.w - 8, boss.h - 10, body);
  rect(ctx, bx + 4, by + 6, boss.w - 8, 10, hi);
  // Crimson central propaganda banner strip
  rect(ctx, bx + boss.w - 28, by + 10, 18, boss.h - 18, t.trim);
  rect(ctx, bx + boss.w - 24, by + 18, 10, 4, '#fde047');
  rect(ctx, bx + boss.w - 24, by + 28, 10, 4, '#fde047');
  // Pasted Dazibao paper poster on lower flank
  rect(ctx, bx + 32, by + 48, 26, 20, t.accent);
  rect(ctx, bx + 36, by + 52, 18, 4, '#b82c22');
  rect(ctx, bx + 36, by + 60, 14, 2, '#3b1f10');

  // GIANT left-pointing directional horn megaphone mouth
  rect(ctx, bx - 22, by + 14, 34, 42, t.outline);
  rect(ctx, bx - 18, by + 18, 28, 34, t.trim);
  rect(ctx, bx - 22, by + 16, 10, 38, '#fde047');
  rect(ctx, bx - 14, by + 24, 16, 22, '#240b18');
  rect(ctx, bx - 10, by + 28, 10, 14, optic);

  // Animated concentric pixel soundwave arcs radiating left from megaphone
  const wavePhase = (time * 36) % 28;
  rect(ctx, bx - 28 - wavePhase, by + 22, 4, 26, 'rgba(253, 224, 71, 0.8)');
  rect(ctx, bx - 38 - wavePhase, by + 16, 4, 38, 'rgba(244, 63, 94, 0.55)');
}

/**
 * ACT VI: O Muro do Protecionismo — Shenzhen Port Gantry Crane & Interlocking Cargo Container Bastion
 */
function drawProtectionismWall(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  t: BossThemeSpec,
  flash: boolean,
  time: number
): void {
  const bx = px(boss.x);
  const by = px(boss.y);
  const body = flash ? '#ffffff' : t.primary;
  const optic = boss.action === 'vulnerable' ? t.vulnerableGlow : t.glow;

  // Trailing floating customs cargo containers linked by amber tariff laser beams
  for (let i = boss.segments.length - 1; i >= 0; i--) {
    const s = boss.segments[i];
    const cw = Math.max(28, 40 - i * 2);
    const ch = 26;
    if (i > 0) {
      const prev = boss.segments[i - 1];
      rect(ctx, Math.min(s.x, prev.x), s.y - 2, Math.abs(prev.x - s.x), 4, '#f59e0b');
    }
    const cCol = flash ? '#ffffff' : i % 3 === 0 ? '#1d4ed8' : i % 3 === 1 ? '#b91c1c' : '#d97706';
    rect(ctx, s.x - cw * 0.5 - 2, s.y - ch * 0.5 - 2, cw + 4, ch + 4, t.outline);
    rect(ctx, s.x - cw * 0.5, s.y - ch * 0.5, cw, ch, cCol);
    // Corrugated steel container ribs
    for (let rx = s.x - cw * 0.5 + 6; rx < s.x + cw * 0.5 - 4; rx += 8) {
      rect(ctx, rx, s.y - ch * 0.5 + 2, 2, ch - 4, 'rgba(15, 23, 42, 0.35)');
    }
    rect(ctx, s.x - cw * 0.5, s.y - ch * 0.5, cw, 4, t.trim);
  }

  // Towering Shenzhen Port Gantry Crane Boom overhanging the top + dangling cargo hook
  rect(ctx, bx + boss.w - 22, by - 30, 14, 38, t.outline);
  rect(ctx, bx + boss.w - 20, by - 28, 10, 34, '#d97706');
  rect(ctx, bx - 18, by - 28, boss.w + 30, 12, t.outline);
  rect(ctx, bx - 16, by - 26, boss.w + 26, 8, t.accent);
  rect(ctx, bx - 14, by - 24, boss.w + 22, 4, t.trim);
  // Steel winch cable & swinging crane hook on left
  const hookSway = px(Math.sin(time * 4.5) * 4);
  rect(ctx, bx - 10 + hookSway, by - 16, 2, 22, '#cbd5e1');
  rect(ctx, bx - 14 + hookSway, by + 4, 10, 6, t.trim);

  // Stacked interlocking corrugated shipping containers forming the fortress wall
  rect(ctx, bx - 4, by + 4, boss.w + 8, boss.h - 4, t.outline);
  // Top crimson cargo container
  rect(ctx, bx, by + 8, boss.w, 28, flash ? '#ffffff' : t.accent);
  // Lower cobalt blue cargo container
  rect(ctx, bx, by + 38, boss.w, boss.h - 42, body);
  // Corrugated vertical ribs
  for (let rx = bx + 10; rx < bx + boss.w - 6; rx += 12) {
    rect(ctx, rx, by + 10, 2, 24, 'rgba(17, 29, 46, 0.35)');
    rect(ctx, rx, by + 40, 2, boss.h - 46, 'rgba(17, 29, 46, 0.35)');
  }

  // Yellow-and-black industrial customs hazard caution stripe across middle
  rect(ctx, bx - 2, by + 32, boss.w + 4, 10, '#111827');
  for (let hx = bx; hx < bx + boss.w - 6; hx += 16) {
    rect(ctx, hx, by + 34, 8, 6, '#fbbf24');
  }

  // Customs laser scanner eye visor on front left
  rect(ctx, bx + 6, by + 46, 36, 18, '#0f172a');
  const beamY = px(Math.sin(time * 9) * 4);
  rect(ctx, bx + 10, by + 52 + beamY, 28, 6, optic);
  rect(ctx, bx + 14, by + 54 + beamY, 16, 2, '#ffffff');

  // Blinking amber trade-barrier beacon on top right
  circle(ctx, bx + boss.w - 14, by - 32, 6, Math.floor(time * 6) % 2 === 0 ? '#fbbf24' : '#38bdf8');
}

/**
 * ACT VII: O Núcleo do Estado-Civilização — Neo-Imperial Cybernetic Red Dragon (2035)
 */
function drawCivilizationCore(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  t: BossThemeSpec,
  flash: boolean,
  time: number
): void {
  const bx = px(boss.x);
  const by = px(boss.y);
  const cx = px(boss.x + boss.w * 0.5);
  const cy = px(boss.y + boss.h * 0.5);
  const body = flash ? '#ffffff' : t.primary;
  const hi = flash ? '#ffffff' : t.secondary;
  const optic = boss.action === 'vulnerable' ? t.vulnerableGlow : t.glow;

  // Rotating Bagua / Quantum Photonic Halo behind the Cyber-Dragon head
  for (let h = 0; h < 8; h++) {
    const ang = time * 1.4 + h * (Math.PI / 4);
    const hx = cx + Math.cos(ang) * 56;
    const hy = cy + Math.sin(ang) * 48;
    rect(ctx, hx - 4, hy - 4, 8, 8, h % 2 === 0 ? t.trim : t.accent);
  }

  // Undulating Crimson & Gold Scaled Cyber-Dragon Body Coils
  for (let i = boss.segments.length - 1; i >= 0; i--) {
    const s = boss.segments[i];
    const rad = Math.max(13, 25 - i * 2);
    // Luminous jade dorsal spine fin above each coil
    rect(ctx, s.x - 4, s.y - rad - 8, 8, 10, t.outline);
    rect(ctx, s.x - 2, s.y - rad - 6, 4, 8, i % 2 === 0 ? t.accent : t.trim);
    // Scaled coil body
    circle(ctx, s.x, s.y, rad + 3, t.outline);
    circle(ctx, s.x, s.y, rad, flash ? '#ffffff' : i % 2 === 0 ? '#b82520' : '#d93829');
    // Golden imperial scale plate & jade energy core
    rect(ctx, s.x - rad * 0.5, s.y + rad * 0.25, rad, 6, t.trim);
    circle(ctx, s.x, s.y - 2, Math.max(5, rad * 0.3), optic);
    // Golden tail plume on final segment
    if (i === boss.segments.length - 1) {
      rect(ctx, s.x + rad - 2, s.y - 10, 16, 6, t.trim);
      rect(ctx, s.x + rad + 2, s.y - 2, 18, 6, t.accent);
      rect(ctx, s.x + rad - 2, s.y + 6, 14, 6, t.trim);
    }
  }

  // Sweeping Golden Imperial Dragon Horns
  rect(ctx, bx + 48, by - 14, 16, 22, t.outline);
  rect(ctx, bx + 52, by - 12, 10, 18, t.trim);
  rect(ctx, bx + 60, by - 26, 22, 16, t.outline);
  rect(ctx, bx + 64, by - 24, 16, 12, '#ffe596');
  rect(ctx, bx + 78, by - 32, 12, 10, t.trim);

  // Flowing Jade-Gold Whisker Mane
  const whiskerWave = px(Math.sin(time * 8) * 4);
  rect(ctx, bx - 16, by + 34 + whiskerWave, 20, 4, t.trim);
  rect(ctx, bx - 22, by + 40 - whiskerWave, 16, 4, t.accent);

  // Sculpted Cyber-Dragon Upper Cranium & Snout
  rect(ctx, bx - 12, by + 12, 34, 28, t.outline);
  rect(ctx, bx - 8, by + 16, 28, 20, hi);
  rect(ctx, bx - 10, by + 12, 24, 6, t.trim); // Golden nose ridge

  rect(ctx, bx + 10, by + 4, boss.w - 6, boss.h - 22, t.outline);
  rect(ctx, bx + 14, by + 8, boss.w - 14, boss.h - 30, body);
  rect(ctx, bx + 16, by + 8, boss.w - 18, 8, t.trim); // Imperial forehead crest

  // Articulated Lower Dragon Jaw (opens dramatically during barrage / slam!)
  const jawDrop =
    boss.action === 'telegraph_barrage' || boss.action === 'barrage' || boss.action === 'slam' ? 10 : 0;
  rect(ctx, bx - 6, by + 44 + jawDrop, 58, 18, t.outline);
  rect(ctx, bx - 2, by + 48 + jawDrop, 50, 10, '#801b1b');
  rect(ctx, bx, by + 44 + jawDrop, 8, 6, '#fff9ec'); // Fangs
  rect(ctx, bx + 18, by + 44 + jawDrop, 8, 6, '#fff9ec');
  if (jawDrop > 0) {
    circle(ctx, bx + 8, by + 44, 10, t.accent);
    circle(ctx, bx + 8, by + 44, 5, '#ffffff');
  }

  // Glowing Jade-Cyan Quantum Dragon Visor Eye
  rect(ctx, bx + 16, by + 20, 32, 16, '#14182e');
  rect(ctx, bx + 20, by + 24, 24, 8, optic);
  rect(ctx, bx + 22, by + 24, 8, 4, '#ffffff');
}

/**
 * Renders era-themed Boss Projectiles ('boss_orb' and 'boss_beam' shockwaves)
 * tailored to each Act's boss archetype.
 */
export function drawThemedBossProjectile(
  ctx: CanvasRenderingContext2D,
  pr: Projectile,
  time: number
): void {
  const x = px(pr.x);
  const y = px(pr.y);
  const arch = pr.bossArchetype ?? 'civilization_core';
  const t = getBossTheme(arch);
  const isWave = pr.kind === 'boss_beam';

  if (arch === 'nemesis_ironclad') {
    if (isWave) {
      // Foaming harbor shockwave crest
      rect(ctx, x - 16, y - 10, 32, 18, '#161421');
      rect(ctx, x - 14, y - 8, 28, 14, '#2b6cb0');
      rect(ctx, x - 12, y - 8, 24, 6, '#e0f2fe');
    } else {
      // Flaming Victorian brass naval shell
      circle(ctx, x, y, pr.radius + 2, '#161421');
      circle(ctx, x, y, pr.radius, '#334155');
      circle(ctx, x - 2, y - 2, Math.max(3, pr.radius - 4), '#fb923c');
      rect(ctx, x + 4, y - 4, 6, 4, '#fef08a');
    }
    return;
  }

  if (arch === 'warlord_train') {
    if (isWave) {
      // Railway spark surge
      rect(ctx, x - 18, y - 8, 36, 16, '#1c1412');
      rect(ctx, x - 14, y - 6, 28, 12, '#c83226');
      rect(ctx, x - 10, y - 2, 20, 4, '#fde047');
    } else {
      // Artillery warhead shell
      rect(ctx, x - 12, y - 8, 24, 16, '#1c1412');
      rect(ctx, x - 10, y - 6, 20, 12, '#b91c1c');
      rect(ctx, x - 6, y - 2, 12, 4, '#fde047');
    }
    return;
  }

  if (arch === 'siege_fortress') {
    if (isWave) {
      // Glacial frost spike wave
      rect(ctx, x - 16, y - 12, 32, 20, '#141e2b');
      rect(ctx, x - 12, y - 10, 24, 16, '#38bdf8');
      rect(ctx, x - 6, y - 14, 12, 8, '#f0f9ff');
    } else {
      // Frosted siege mortar round
      circle(ctx, x, y, pr.radius + 2, '#141e2b');
      circle(ctx, x, y, pr.radius, '#38bdf8');
      rect(ctx, x - 4, y - 4, 8, 8, '#f0f9ff');
    }
    return;
  }

  if (arch === 'steel_drought_colossus') {
    if (isWave) {
      // Molten volcanic ground fissure
      rect(ctx, x - 18, y - 12, 36, 20, '#24100b');
      rect(ctx, x - 14, y - 10, 28, 16, '#ea580c');
      rect(ctx, x - 10, y - 6, 20, 8, '#fef08a');
    } else {
      // Molten blast-furnace slag fireball
      circle(ctx, x, y, pr.radius + 2, '#24100b');
      circle(ctx, x, y, pr.radius, '#ea580c');
      circle(ctx, x, y, Math.max(4, pr.radius - 4), '#fef08a');
    }
    return;
  }

  if (arch === 'megaphone_monolith') {
    // Pulsing concentric propaganda sonic ring
    const pulse = px(Math.sin(time * 20) * 2);
    circle(ctx, x, y, pr.radius + 4 + pulse, '#c026d3');
    circle(ctx, x, y, pr.radius, '#1e1024');
    circle(ctx, x, y, Math.max(4, pr.radius - 3), '#fde047');
    return;
  }

  if (arch === 'protectionism_wall') {
    // Amber-cyan tariff laser bolt / customs barrier pulse
    rect(ctx, x - 16, y - 7, 32, 14, '#111d2e');
    rect(ctx, x - 14, y - 5, 28, 10, '#f59e0b');
    rect(ctx, x - 10, y - 2, 20, 4, '#7dd3fc');
    return;
  }

  // Act VII: Civilization Core — Jade-Gold Photonic Energy Orb / Wave
  if (isWave) {
    rect(ctx, x - 20, y - 10, 40, 18, '#240b14');
    rect(ctx, x - 16, y - 8, 32, 14, '#0d9488');
    rect(ctx, x - 12, y - 4, 24, 6, '#fef08a');
  } else {
    circle(ctx, x, y, pr.radius + 3, '#240b14');
    circle(ctx, x, y, pr.radius + 1, t.trim);
    circle(ctx, x, y, Math.max(4, pr.radius - 2), t.accent);
    rect(ctx, x - 2, y - 2, 4, 4, '#ffffff');
  }
}
