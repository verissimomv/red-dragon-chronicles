import {
  computeParallaxOffset,
  getActBackground,
  type ActBackgroundConfig,
  type ParallaxLayerSpec,
} from './backgrounds';
import type {
  BossArchetype,
  BossState,
  CampfireNode,
  Enemy,
  FloatingText,
  Hazard,
  HeartPickup,
  Particle,
  Platform,
  PlayerState,
  Projectile,
  ScrollPickup,
  StageDefinition,
  WeaponId,
  WeaponPickup,
} from './types';

export interface RenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  time: number;
  stage: StageDefinition;
  background?: ActBackgroundConfig;
  player: PlayerState;
  platforms: Platform[];
  hazards: Hazard[];
  enemies: Enemy[];
  projectiles: Projectile[];
  scrolls: ScrollPickup[];
  hearts: HeartPickup[];
  weapons: WeaponPickup[];
  campfires: CampfireNode[];
  floatingTexts: FloatingText[];
  boss: BossState | null;
  particles: Particle[];
  isTitleMode: boolean;
  revealScrolls?: boolean;
}

// Snap coordinates to our 2-unit pixel grid (which equals 1 exact screen pixel at 0.5x internal scale)
function px(v: number): number {
  return Math.round(v * 0.5) * 2;
}

function drawPixelRect(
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

function drawPixelCircle(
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

function drawBandedSky(ctx: CanvasRenderingContext2D, w: number, h: number, bands: string[]): void {
  const bandH = Math.ceil(h / bands.length / 2) * 2;
  for (let i = 0; i < bands.length; i++) {
    const y = i * bandH;
    ctx.fillStyle = bands[i];
    ctx.fillRect(0, y, w + 4, bandH + 2);
    if (i > 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillRect(0, y - 4, w + 4, 4);
      ctx.restore();
    }
  }
}

function drawPixelCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  mainCol: string,
  shadeCol: string
): void {
  const cx = px(x);
  const cy = px(y);
  ctx.fillStyle = shadeCol;
  ctx.fillRect(cx + 4, cy + 12, 64, 10);
  ctx.fillRect(cx + 12, cy + 16, 48, 8);
  ctx.fillStyle = mainCol;
  ctx.fillRect(cx + 8, cy + 6, 56, 12);
  ctx.fillRect(cx + 18, cy, 34, 10);
  ctx.fillRect(cx + 26, cy - 4, 18, 6);
}

function drawPixelPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  bottomY: number,
  snowy: boolean
): void {
  const tx = px(x);
  const by = px(bottomY);
  // Trunk with warm dark outline
  drawPixelRect(ctx, tx - 6, by - 22, 12, 22, '#2d1910');
  drawPixelRect(ctx, tx - 4, by - 20, 8, 20, '#6e4023');
  drawPixelRect(ctx, tx - 2, by - 20, 2, 18, '#8f5832');

  // 3 leafy Stardew-style pine tiers
  const tiers = [
    { y: -20, w: 46, h: 16 },
    { y: -34, w: 38, h: 16 },
    { y: -48, w: 26, h: 16 },
    { y: -58, w: 14, h: 10 },
  ];
  for (const t of tiers) {
    drawPixelRect(ctx, tx - t.w * 0.5 - 2, by + t.y - t.h, t.w + 4, t.h + 2, '#1b2b20');
    drawPixelRect(ctx, tx - t.w * 0.5, by + t.y - t.h + 2, t.w, t.h - 2, snowy ? '#325a52' : '#2f6938');
    drawPixelRect(ctx, tx - t.w * 0.5 + 4, by + t.y - t.h + 2, t.w - 10, 6, snowy ? '#4a7c70' : '#4a8f45');
    if (snowy) {
      drawPixelRect(ctx, tx - t.w * 0.5 + 2, by + t.y - t.h, t.w - 4, 6, '#ebf4fc');
      drawPixelRect(ctx, tx - t.w * 0.5 + 6, by + t.y - t.h + 4, t.w - 12, 2, '#c5dcf0');
    }
  }
}

function findShadowY(x: number, bottomY: number, platforms: Platform[]): number | null {
  let bestY: number | null = null;
  for (const p of platforms) {
    if (p.broken || p.kind === 'breakable_wall') continue;
    if (x >= p.x - 6 && x <= p.x + p.w + 6 && p.y >= bottomY - 12) {
      if (bestY === null || p.y < bestY) {
        bestY = p.y;
      }
    }
  }
  return bestY;
}

function drawContactShadow(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  bottomY: number,
  baseHalfW: number,
  platforms: Platform[]
): void {
  const groundY = findShadowY(centerX, bottomY, platforms);
  if (groundY === null) return;
  const dist = Math.max(0, groundY - bottomY);
  if (dist > 210) return;
  const factor = Math.max(0.25, 1 - dist / 210);
  const w = Math.max(8, px(baseHalfW * 2 * factor));
  ctx.fillStyle = `rgba(26, 14, 12, ${(0.45 * factor).toFixed(2)})`;
  ctx.fillRect(px(centerX - w * 0.5), px(groundY), w, 4);
  ctx.fillRect(px(centerX - w * 0.35), px(groundY + 2), px(w * 0.7), 2);
}

export function renderGameFrame(rc: RenderContext): void {
  const { ctx, width, height, stage, time, isTitleMode } = rc;
  ctx.imageSmoothingEnabled = false;

  const camX = px(rc.cameraX + rc.shakeX);
  const camY = px(rc.cameraY + rc.shakeY);

  ctx.save();
  // 1. Handcrafted Multi-Layered Stardew Pixel-Art Parallax Background (distinct speeds per Act)
  const bg = rc.background ?? getActBackground(stage.id);
  drawParallaxBackground(ctx, width, height, camX, time, bg);

  // 2. World Space Transform
  ctx.save();
  ctx.translate(-camX, -camY);

  // Mid-world environmental landmarks (lanterns, pines, furnaces, Dazibao boards, Maglev rails)
  drawWorldLandmarks(ctx, stage, time, camX, width);

  // 3. Pixel-Art Platforms with 2.5D top edge & dark warm outlines
  for (const p of rc.platforms) {
    if (p.broken) continue;
    if (p.x + p.w < camX - 120 || p.x > camX + width + 120) continue;
    drawPlatformPixel(ctx, p, time);
  }

  // 4. Exit Paifang / Portal Arch
  if (!stage.hasBoss || (rc.boss && rc.boss.defeated)) {
    drawExitGate(ctx, stage.goalX, stage.goalY, stage.id, time);
  }

  // 5. Hazards
  for (const h of rc.hazards) {
    if (h.x + h.w < camX - 120 || h.x > camX + width + 120) continue;
    drawHazard(ctx, h, time);
  }

  // 5b. Act III Collective Campfires
  for (const cf of rc.campfires) {
    if (cf.x < camX - 80 || cf.x > camX + width + 80) continue;
    drawCampfire(ctx, cf, time);
  }

  // 6. Historical Scrolls, Healing Hearts & Era Weapons
  for (const s of rc.scrolls) {
    if (s.collected) continue;
    if (s.x < camX - 80 || s.x > camX + width + 80) continue;
    drawContactShadow(ctx, s.x, s.y + 18, 14, rc.platforms);
    drawScrollPickup(ctx, s, time, Boolean(rc.revealScrolls));
  }
  for (const ht of rc.hearts) {
    if (ht.collected) continue;
    if (ht.x < camX - 80 || ht.x > camX + width + 80) continue;
    drawContactShadow(ctx, ht.x, ht.y + 14, 10, rc.platforms);
    drawHeartPickup(ctx, ht, time);
  }
  for (const wp of rc.weapons) {
    if (wp.collected) continue;
    if (wp.x < camX - 90 || wp.x > camX + width + 90) continue;
    drawContactShadow(ctx, wp.x, wp.y + 20, 16, rc.platforms);
    drawWeaponPickup(ctx, wp, time);
  }

  // 7. Enemies
  for (const e of rc.enemies) {
    if (e.x + e.w < camX - 120 || e.x > camX + width + 120) continue;
    if (e.state !== 'ko') {
      drawContactShadow(ctx, e.x + e.w * 0.5, e.y + e.h, e.w * 0.45, rc.platforms);
    }
    drawEnemy(ctx, e, stage.id, time);
  }

  // 8. Act Boss
  if (rc.boss && (rc.boss.active || rc.boss.action === 'ko')) {
    drawContactShadow(ctx, rc.boss.x + rc.boss.w * 0.5, rc.boss.y + rc.boss.h, 52, rc.platforms);
    drawBoss(ctx, rc.boss, time);
  }

  // 9. Lin (Player) & Dash Afterimages
  if (!rc.player.dead || rc.player.hitFlash > 0) {
    drawContactShadow(ctx, rc.player.x + rc.player.w * 0.5, rc.player.y + rc.player.h, 16, rc.platforms);
    drawPlayerPixel(ctx, rc.player, time, isTitleMode);
  }

  // 10. Projectiles & Floating World Texts
  for (const pr of rc.projectiles) {
    drawProjectile(ctx, pr, time);
  }
  for (const ft of rc.floatingTexts) {
    drawFloatingText(ctx, ft);
  }

  // 11. Pooled Pixel Particles
  drawParticles(ctx, rc.particles);

  ctx.restore();

  // 12. Foreground pixel weather & low HP border warning
  drawForegroundAtmosphere(ctx, width, height, camX, time, stage, rc.player, isTitleMode);

  ctx.restore();
}

function drawParallaxBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camX: number,
  time: number,
  bg: ActBackgroundConfig
): void {
  // 1. Stepped Stardew-style banded pixel sky + gentle horizon atmospheric haze
  drawBandedSky(ctx, w, h, bg.skyBands);
  ctx.fillStyle = bg.horizonMistColor;
  ctx.fillRect(0, px(h * 0.5), w + 4, px(h * 0.28));

  // 2. Celestial Layer (ultra-slow parallax: stars, harvest moon, suns, orbiting satellites)
  const cel = bg.celestial;
  if (cel.hasStars) {
    const starCount = cel.starCount ?? 30;
    for (let i = 0; i < starCount; i++) {
      const sx = px(
        (((i * 173 - camX * (cel.scrollSpeed * 1.4)) % (w + 40)) + (w + 40)) % (w + 40) - 20
      );
      const sy = px(18 + ((i * 59) % Math.floor(h * 0.35)));
      const bright = Math.sin(time * 2.4 + i) > 0.28;
      drawPixelRect(ctx, sx, sy, bright ? 4 : 2, bright ? 4 : 2, bright ? '#fff4cc' : '#b8c0e0');
    }
  }

  const celX = px(w * cel.xRatio - camX * cel.scrollSpeed);
  const celY = px(h * cel.yRatio);

  if (cel.kind === 'harvest_moon') {
    drawPixelCircle(ctx, celX, celY, 64, 'rgba(255, 224, 152, 0.14)');
    drawPixelCircle(ctx, celX, celY, 48, 'rgba(255, 224, 152, 0.22)');
    drawPixelCircle(ctx, celX, celY, 34, cel.primaryColor);
    drawPixelCircle(ctx, celX - 6, celY - 4, 24, '#fff2cc');
    drawPixelRect(ctx, celX + 8, celY - 8, 8, 6, '#e5c17c');
    drawPixelRect(ctx, celX - 10, celY + 10, 10, 6, '#e5c17c');
  } else if (cel.kind === 'starfield_satellites') {
    for (let sat = 0; sat < 2; sat++) {
      const satX = px(((time * (22 + sat * 14) + sat * 420) % (w + 180)) - 90);
      const satY = px(52 + sat * 40 + Math.sin(time * 0.8 + sat) * 8);
      drawPixelRect(ctx, satX - 16, satY - 2, 10, 6, '#38bdf8');
      drawPixelRect(ctx, satX + 8, satY - 2, 10, 6, '#38bdf8');
      drawPixelRect(ctx, satX - 4, satY - 4, 10, 10, '#231c36');
      drawPixelRect(ctx, satX - 2, satY - 2, 6, 6, '#ffd866');
    }
  } else {
    const outerR = cel.kind === 'autumn_sun' ? 68 : 58;
    const innerR = cel.kind === 'autumn_sun' ? 40 : 32;
    drawPixelCircle(ctx, celX, celY, outerR, cel.glowColor);
    drawPixelCircle(ctx, celX, celY, innerR + 10, cel.glowColor);
    drawPixelCircle(ctx, celX, celY, innerR, cel.primaryColor);
    drawPixelCircle(ctx, celX - 6, celY - 4, Math.max(12, innerR - 12), '#fff9e6');
  }

  // 3. Render every Act-specific parallax depth layer in back-to-front order
  for (const layer of bg.layers) {
    drawParallaxLayer(ctx, w, h, camX, time, layer, celX);
  }
}

function drawParallaxLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camX: number,
  time: number,
  layer: ParallaxLayerSpec,
  celX: number
): void {
  const sp = layer.spacing;
  const scrollX = camX * layer.scrollSpeed + time * layer.driftSpeed;
  const off = computeParallaxOffset(camX, layer.scrollSpeed, time, layer.driftSpeed, sp);
  const baseY = px(h * layer.yRatio);

  switch (layer.kind) {
    case 'clouds': {
      const startIdx = Math.floor(scrollX / sp) - 1;
      const count = Math.ceil(w / sp) + 3;
      for (let i = 0; i < count; i++) {
        const worldIdx = startIdx + i;
        const cx = px(worldIdx * sp - scrollX);
        const alt = (Math.abs(worldIdx) % 3) * 18;
        drawPixelCloud(ctx, cx, baseY + alt, layer.primaryColor, layer.secondaryColor);
      }
      break;
    }

    case 'birds': {
      const flap = Math.sin(time * 7.5) > 0 ? -2 : 2;
      for (let bx = -off - 60; bx < w + 140; bx += sp) {
        for (let b = 0; b < 3; b++) {
          const x = px(bx + b * 22);
          const y = px(baseY + b * 8 + Math.sin(time * 3 + b) * 3);
          drawPixelRect(ctx, x - 6, y + flap, 6, 2, layer.primaryColor);
          drawPixelRect(ctx, x, y, 4, 2, layer.secondaryColor);
          drawPixelRect(ctx, x + 4, y + flap, 6, 2, layer.primaryColor);
        }
      }
      break;
    }

    case 'far_hills': {
      drawPixelHills(ctx, w, h, camX * layer.scrollSpeed, baseY, 62, layer.primaryColor, layer.secondaryColor, sp);
      break;
    }

    case 'snow_mountains_far': {
      drawPixelSnowMountains(ctx, w, h, camX * layer.scrollSpeed, baseY, 168, layer.primaryColor, layer.secondaryColor, sp);
      break;
    }

    case 'snow_mountains_mid': {
      drawPixelSnowMountains(ctx, w, h, camX * layer.scrollSpeed, baseY, 118, layer.primaryColor, layer.secondaryColor, sp);
      break;
    }

    case 'snow_foothills': {
      drawPixelHills(ctx, w, h, camX * layer.scrollSpeed, baseY, 54, layer.primaryColor, layer.secondaryColor, sp);
      // Clustered Stardew snowy pine silhouettes along the mid-near ridge
      for (let pxp = -off - 40; pxp < w + 120; pxp += sp) {
        drawPixelPineTree(ctx, pxp + 36, baseY + 6, true);
        drawPixelPineTree(ctx, pxp + 96, baseY + 14, true);
      }
      break;
    }

    case 'snow_foreground_drifts': {
      const driftY = px(h * 0.88);
      drawPixelRect(ctx, 0, driftY, w + 4, h - driftY + 4, layer.primaryColor);
      const startIdx = Math.floor(scrollX / sp) - 1;
      const count = Math.ceil(w / sp) + 3;
      for (let i = 0; i < count; i++) {
        const worldIdx = startIdx + i;
        const dx = px(worldIdx * sp - scrollX);
        // Wind-carved snow mound & red Long March trail marker flag
        drawPixelRect(ctx, dx, driftY - 12, 110, 14, layer.secondaryColor);
        drawPixelRect(ctx, dx + 14, driftY - 18, 76, 8, '#ffffff');
        drawPixelRect(ctx, dx + 150, driftY - 40, 4, 42, '#4a2b1c');
        const flutter = px(Math.sin(time * 8 + worldIdx * 1.7) * 3);
        drawPixelRect(ctx, dx + 154, driftY - 38 + flutter, 18, 10, layer.accentColor ?? '#c83226');
      }
      break;
    }

    case 'canton_warships': {
      const startIdx = Math.floor(scrollX / sp) - 1;
      const count = Math.ceil(w / sp) + 3;
      for (let i = 0; i < count; i++) {
        const worldIdx = startIdx + i;
        const sx = px(worldIdx * sp - scrollX);
        const bob = px(Math.sin(time * 1.6 + worldIdx * 1.3) * 4);
        const sy = baseY + bob;
        drawPixelRect(ctx, sx, sy, 188, 28, '#1a1521');
        drawPixelRect(ctx, sx + 4, sy + 2, 180, 22, layer.primaryColor);
        drawPixelRect(ctx, sx + 6, sy + 2, 176, 4, layer.secondaryColor);
        drawPixelRect(ctx, sx + 10, sy + 18, 168, 6, '#272f45');
        drawPixelCircle(ctx, sx + 94, sy + 16, 18, '#291a16');
        drawPixelCircle(ctx, sx + 94, sy + 16, 14, '#7d4d2e');
        drawPixelCircle(ctx, sx + 94, sy + 16, 6, '#b87a4b');
        drawPixelRect(ctx, sx + 60, sy - 46, 16, 48, '#232030');
        drawPixelRect(ctx, sx + 62, sy - 44, 12, 44, '#4b556e');
        drawPixelRect(ctx, sx + 62, sy - 38, 12, 6, '#d98a36');
        drawPixelRect(ctx, sx + 114, sy - 40, 14, 42, '#232030');
        drawPixelRect(ctx, sx + 116, sy - 38, 10, 38, '#4b556e');
        drawPixelRect(ctx, sx + 116, sy - 32, 10, 6, '#d98a36');
        drawPixelRect(ctx, sx + 34, sy - 64, 4, 64, '#594230');
        drawPixelRect(ctx, sx + 148, sy - 58, 4, 58, '#594230');
        for (let p = 0; p < 5; p++) {
          drawPixelRect(ctx, sx + 22 + p * 30, sy + 8, 10, 8, '#381e12');
          drawPixelRect(ctx, sx + 24 + p * 30, sy + 10, 6, 4, layer.accentColor ?? '#ffd257');
        }
        for (let sm = 0; sm < 3; sm++) {
          const lift = (time * 22 + sm * 24) % 64;
          drawPixelCircle(ctx, sx + 68 + lift * 0.45, sy - 52 - lift * 0.6, 8 + lift * 0.08, 'rgba(196, 206, 224, 0.35)');
        }
      }
      break;
    }

    case 'canton_pagodas': {
      const startIdx = Math.floor(scrollX / sp) - 1;
      const count = Math.ceil(w / sp) + 3;
      for (let i = 0; i < count; i++) {
        const worldIdx = startIdx + i;
        const bx = px(worldIdx * sp - scrollX);
        drawPixelRect(ctx, bx, baseY - 88, 126, 130, '#261818');
        drawPixelRect(ctx, bx + 4, baseY - 84, 118, 124, layer.primaryColor);
        drawPixelRect(ctx, bx + 4, baseY - 84, 118, 6, '#63433d');
        drawPixelRect(ctx, bx - 16, baseY - 94, 158, 10, '#1e273d');
        drawPixelRect(ctx, bx - 10, baseY - 102, 146, 10, layer.secondaryColor);
        drawPixelRect(ctx, bx + 6, baseY - 110, 114, 10, '#415880');
        drawPixelRect(ctx, bx + 28, baseY - 118, 70, 8, '#54709c');
        drawPixelRect(ctx, bx - 22, baseY - 98, 10, 6, '#415880');
        drawPixelRect(ctx, bx + 138, baseY - 98, 10, 6, '#415880');
        for (const wx of [bx + 20, bx + 78]) {
          drawPixelRect(ctx, wx, baseY - 66, 28, 28, '#2e1810');
          drawPixelRect(ctx, wx + 2, baseY - 64, 24, 24, layer.accentColor ?? '#f7b94f');
          drawPixelRect(ctx, wx + 13, baseY - 64, 2, 24, '#6b371b');
          drawPixelRect(ctx, wx + 2, baseY - 53, 24, 2, '#6b371b');
        }
        const sway = px(Math.sin(time * 2.2 + worldIdx * 1.9) * 4);
        drawPixelRect(ctx, bx + 140 + sway, baseY - 88, 2, 24, '#593320');
        drawPixelCircle(ctx, bx + 140 + sway, baseY - 56, 18, 'rgba(255, 135, 66, 0.22)');
        drawPixelRect(ctx, bx + 132 + sway, baseY - 64, 16, 18, '#541212');
        drawPixelRect(ctx, bx + 134 + sway, baseY - 62, 12, 14, '#e33b2d');
        drawPixelRect(ctx, bx + 136 + sway, baseY - 60, 4, 8, '#ff8e53');
        drawPixelRect(ctx, bx + 136 + sway, baseY - 66, 8, 4, '#f5c249');
        drawPixelRect(ctx, bx + 136 + sway, baseY - 48, 8, 4, '#f5c249');
      }
      break;
    }

    case 'canton_water_junks': {
      // Shimmering Pearl River surface + drifting near-shore wooden sampans/junks
      drawPixelRect(ctx, 0, baseY, w + 4, h - baseY + 4, layer.primaryColor);
      drawPixelRect(ctx, 0, baseY, w + 4, 4, layer.secondaryColor);
      drawPixelRect(ctx, 0, baseY + 44, w + 4, h - baseY, '#142740');
      for (let jx = -off - 90; jx < w + 160; jx += sp) {
        const bob = px(Math.sin(time * 2.1 + jx * 0.02) * 3);
        const jy = baseY + 8 + bob;
        // Traditional wooden junk hull + ribbed bamboo sail
        drawPixelRect(ctx, jx, jy, 64, 12, '#1f130f');
        drawPixelRect(ctx, jx + 4, jy + 2, 56, 8, '#5c3724');
        drawPixelRect(ctx, jx + 28, jy - 36, 4, 38, '#3b2114');
        drawPixelRect(ctx, jx + 12, jy - 32, 34, 24, '#7c5338');
        drawPixelRect(ctx, jx + 14, jy - 24, 30, 2, '#3b2114');
        drawPixelRect(ctx, jx + 14, jy - 16, 30, 2, '#3b2114');
        drawPixelRect(ctx, jx + 52, jy - 6, 6, 8, '#ffd257');
      }
      for (let r = 0; r < 11; r++) {
        const ry = baseY + 10 + r * 12;
        const rw = px(38 + ((r * 23) % 58));
        const rx = px(celX - rw * 0.5 + Math.sin(time * 2.2 + r) * 14);
        drawPixelRect(ctx, rx, ry, rw, 4, r % 2 === 0 ? layer.accentColor ?? '#fae1a5' : '#6ea2cc');
      }
      break;
    }

    case 'beijing_gates': {
      for (let gx = -off - 100; gx < w + 220; gx += sp) {
        drawPixelRect(ctx, gx, baseY - 78, 134, 120, '#2a1c26');
        drawPixelRect(ctx, gx + 4, baseY - 74, 126, 114, layer.primaryColor);
        drawPixelRect(ctx, gx - 14, baseY - 88, 162, 12, '#3d2524');
        drawPixelRect(ctx, gx - 6, baseY - 98, 146, 10, layer.secondaryColor);
        drawPixelRect(ctx, gx + 48, baseY - 34, 38, 50, '#1f141c');
        drawPixelRect(ctx, gx + 14, baseY - 68, 22, 34, layer.accentColor ?? '#f7e6bf');
        drawPixelRect(ctx, gx + 18, baseY - 62, 14, 4, '#b82c22');
        drawPixelRect(ctx, gx + 96, baseY - 68, 22, 34, '#c83226');
        drawPixelRect(ctx, gx + 100, baseY - 62, 14, 4, '#ffd859');
      }
      break;
    }

    case 'beijing_viaduct': {
      drawPixelRect(ctx, 0, baseY, w + 4, 10, '#231b26');
      drawPixelRect(ctx, 0, baseY - 74, w + 4, 2, 'rgba(38, 26, 24, 0.7)');
      for (let pxp = -off; pxp < w + 120; pxp += sp) {
        drawPixelRect(ctx, pxp, baseY - 86, 6, 86, layer.primaryColor);
        drawPixelRect(ctx, pxp - 12, baseY - 76, 30, 4, layer.secondaryColor);
        // Brick viaduct support pier
        drawPixelRect(ctx, pxp + 70, baseY + 8, 24, h - baseY, '#2e2028');
      }
      break;
    }

    case 'beijing_rooftops': {
      for (let rx = -off - 80; rx < w + 160; rx += sp) {
        drawPixelRect(ctx, rx, baseY - 30, 120, h - baseY + 40, layer.primaryColor);
        drawPixelRect(ctx, rx - 8, baseY - 36, 136, 8, layer.secondaryColor);
        drawPixelRect(ctx, rx + 24, baseY - 18, 16, 14, layer.accentColor ?? '#ffd470');
        drawPixelRect(ctx, rx + 76, baseY - 18, 16, 14, layer.accentColor ?? '#ffd470');
      }
      break;
    }

    case 'rice_terraces_mid': {
      drawPixelHills(ctx, w, h, camX * layer.scrollSpeed, baseY, 44, layer.primaryColor, layer.secondaryColor, sp);
      // Shimmering Stardew terraced water bands
      for (let rx = -off - 60; rx < w + 120; rx += sp) {
        drawPixelRect(ctx, rx + 18, baseY + 12, 84, 4, layer.accentColor ?? '#c7d96c');
        drawPixelRect(ctx, rx + 42, baseY + 26, 92, 4, '#92bf6b');
      }
      break;
    }

    case 'rice_terraces_near': {
      drawPixelHills(ctx, w, h, camX * layer.scrollSpeed, baseY, 34, layer.primaryColor, layer.secondaryColor, sp);
      break;
    }

    case 'blast_furnaces': {
      const startIdx = Math.floor(scrollX / sp) - 1;
      const count = Math.ceil(w / sp) + 3;
      for (let i = 0; i < count; i++) {
        const worldIdx = startIdx + i;
        const fx = px(worldIdx * sp - scrollX);
        drawPixelRect(ctx, fx + 12, baseY - 118, 66, 120, layer.secondaryColor);
        drawPixelRect(ctx, fx + 16, baseY - 114, 58, 114, layer.primaryColor);
        drawPixelRect(ctx, fx + 88, baseY - 148, 22, 150, layer.secondaryColor);
        drawPixelRect(ctx, fx + 92, baseY - 144, 14, 144, '#59332a');
        const glowCol = Math.sin(time * 5 + worldIdx * 1.5) > 0 ? layer.accentColor ?? '#ffbb45' : '#f26a2e';
        drawPixelRect(ctx, fx + 28, baseY - 48, 34, 24, '#2b120e');
        drawPixelRect(ctx, fx + 32, baseY - 44, 26, 18, glowCol);
        for (let sm = 0; sm < 3; sm++) {
          const lift = (time * 24 + sm * 28) % 82;
          drawPixelCircle(ctx, fx + 100 + lift * 0.35, baseY - 156 - lift * 0.6, 10 + lift * 0.08, 'rgba(92, 58, 52, 0.45)');
        }
      }
      break;
    }

    case 'village_cottages': {
      drawPixelHills(ctx, w, h, camX * layer.scrollSpeed, baseY, 28, layer.primaryColor, layer.secondaryColor, sp * 0.6);
      for (let vx = -off - 80; vx < w + 180; vx += sp) {
        // Cozy Stardew rural cottage with tiled roof & warm lit hearth window
        drawPixelRect(ctx, vx + 30, baseY - 42, 74, 52, '#3d2418');
        drawPixelRect(ctx, vx + 34, baseY - 38, 66, 46, '#d9c298');
        drawPixelRect(ctx, vx + 20, baseY - 50, 94, 12, '#693224');
        drawPixelRect(ctx, vx + 32, baseY - 58, 70, 10, '#8c4430');
        drawPixelRect(ctx, vx + 46, baseY - 26, 16, 16, '#3b1e12');
        drawPixelRect(ctx, vx + 48, baseY - 24, 12, 12, layer.accentColor ?? '#ffe082');
        drawPixelRect(ctx, vx + 74, baseY - 26, 14, 34, '#6e3f23');
      }
      break;
    }

    case 'campus_skyline': {
      for (let cx = -off - 90; cx < w + 180; cx += sp) {
        // Distant university clocktower & lecture dome silhouette
        drawPixelRect(ctx, cx + 20, baseY - 82, 34, 130, layer.primaryColor);
        drawPixelRect(ctx, cx + 14, baseY - 90, 46, 10, layer.secondaryColor);
        drawPixelRect(ctx, cx + 30, baseY - 70, 14, 14, layer.accentColor ?? '#9c4c46');
        drawPixelRect(ctx, cx + 120, baseY - 54, 120, 100, layer.primaryColor);
        drawPixelRect(ctx, cx + 112, baseY - 62, 136, 10, layer.secondaryColor);
      }
      break;
    }

    case 'university_libraries': {
      for (let lx = -off - 100; lx < w + 220; lx += sp) {
        drawPixelRect(ctx, lx, baseY - 118, 168, 160, '#291518');
        drawPixelRect(ctx, lx + 4, baseY - 114, 160, 154, layer.primaryColor);
        drawPixelRect(ctx, lx - 14, baseY - 126, 196, 12, '#2d3345');
        drawPixelRect(ctx, lx + 6, baseY - 138, 156, 12, layer.secondaryColor);
        for (let wx = lx + 18; wx < lx + 146; wx += 34) {
          drawPixelRect(ctx, wx, baseY - 92, 22, 42, '#261414');
          drawPixelRect(ctx, wx + 2, baseY - 90, 18, 38, layer.accentColor ?? '#e3c38a');
          drawPixelRect(ctx, wx + 4, baseY - 82, 14, 4, '#8c3b2b');
          drawPixelRect(ctx, wx + 4, baseY - 70, 14, 4, '#3b5e7a');
          drawPixelRect(ctx, wx + 4, baseY - 58, 14, 4, '#b56e28');
        }
        drawPixelRect(ctx, lx + 190, baseY - 154, 8, 156, '#261414');
        drawPixelRect(ctx, lx + 180, baseY - 150, 28, 10, '#64748b');
        drawPixelRect(ctx, lx + 174, baseY - 152, 8, 14, '#cbd5e1');
        drawPixelRect(ctx, lx + 206, baseY - 152, 8, 14, '#cbd5e1');
      }
      break;
    }

    case 'dazibao_courtyards': {
      for (let dx = -off - 80; dx < w + 180; dx += sp) {
        drawPixelRect(ctx, dx, baseY - 46, 140, 90, layer.primaryColor);
        drawPixelRect(ctx, dx, baseY - 50, 140, 6, '#361a18');
        // Pasted Dazibao posters
        drawPixelRect(ctx, dx + 14, baseY - 38, 28, 28, layer.secondaryColor);
        drawPixelRect(ctx, dx + 18, baseY - 32, 20, 4, layer.accentColor ?? '#c83226');
        drawPixelRect(ctx, dx + 52, baseY - 34, 32, 24, '#f7d999');
        drawPixelRect(ctx, dx + 96, baseY - 38, 26, 26, layer.accentColor ?? '#c83226');
        drawPixelRect(ctx, dx + 100, baseY - 30, 18, 4, '#ffd859');
      }
      break;
    }

    case 'campus_fences': {
      for (let fx = -off - 60; fx < w + 120; fx += sp) {
        drawPixelRect(ctx, fx, baseY - 26, 12, 60, layer.primaryColor);
        drawPixelRect(ctx, fx + 12, baseY - 16, sp - 12, 4, layer.secondaryColor);
        drawPixelRect(ctx, fx + 2, baseY - 34, 8, 8, layer.accentColor ?? '#ffd275');
      }
      break;
    }

    case 'shenzhen_cranes': {
      for (let cx = -off - 100; cx < w + 240; cx += sp) {
        drawPixelRect(ctx, cx + 10, baseY - 146, 72, 160, '#1e354d');
        drawPixelRect(ctx, cx + 14, baseY - 142, 64, 156, layer.primaryColor);
        for (let wy = baseY - 130; wy < baseY - 10; wy += 16) {
          drawPixelRect(ctx, cx + 20, wy, 52, 8, layer.accentColor ?? '#7dd3fc');
        }
        drawPixelRect(ctx, cx + 128, baseY - 166, 12, 170, '#7c2d12');
        drawPixelRect(ctx, cx + 130, baseY - 164, 8, 166, layer.secondaryColor);
        drawPixelRect(ctx, cx + 96, baseY - 160, 120, 10, '#b91c1c');
        drawPixelRect(ctx, cx + 98, baseY - 158, 116, 6, '#fbbf24');
        drawPixelRect(ctx, cx + 194, baseY - 150, 2, 46, '#334155');
        drawPixelRect(ctx, cx + 180, baseY - 104, 30, 16, '#0284c7');
      }
      break;
    }

    case 'port_containers': {
      for (let kx = -off - 80; kx < w + 160; kx += sp) {
        drawPixelRect(ctx, kx, baseY - 28, 72, 32, '#1e293b');
        drawPixelRect(ctx, kx + 2, baseY - 26, 68, 28, layer.primaryColor);
        drawPixelRect(ctx, kx + 76, baseY - 28, 72, 32, '#1e293b');
        drawPixelRect(ctx, kx + 78, baseY - 26, 68, 28, layer.secondaryColor);
        drawPixelRect(ctx, kx + 34, baseY - 58, 72, 30, '#1e293b');
        drawPixelRect(ctx, kx + 36, baseY - 56, 68, 26, layer.accentColor ?? '#eab308');
      }
      break;
    }

    case 'coastal_bay_water': {
      drawPixelRect(ctx, 0, baseY, w + 4, h - baseY + 4, layer.primaryColor);
      drawPixelRect(ctx, 0, baseY, w + 4, 4, layer.secondaryColor);
      for (let wx = -off - 60; wx < w + 120; wx += sp) {
        drawPixelRect(ctx, wx + 20, baseY + 14, 52, 4, layer.secondaryColor);
        drawPixelRect(ctx, wx + 104, baseY + 28, 38, 4, layer.accentColor ?? '#fff1b8');
      }
      break;
    }

    case 'shanghai_landmarks': {
      const startIdx = Math.floor(scrollX / sp) - 1;
      const count = Math.ceil(w / sp) + 3;
      for (let i = 0; i < count; i++) {
        const worldIdx = startIdx + i;
        const tx = px(worldIdx * sp - scrollX);
        drawPixelRect(ctx, tx + 94, h * 0.16, 8, h * 0.7, layer.primaryColor);
        drawPixelCircle(ctx, tx + 98, h * 0.34, 22, layer.primaryColor);
        drawPixelCircle(ctx, tx + 98, h * 0.34, 16, layer.accentColor ?? '#e04f6c');
        drawPixelCircle(ctx, tx + 98, h * 0.54, 28, layer.primaryColor);
        drawPixelCircle(ctx, tx + 98, h * 0.54, 20, '#3a4278');

        drawPixelRect(ctx, tx + 246, h * 0.14, 62, h * 0.76, '#1f2347');
        drawPixelRect(ctx, tx + 250, h * 0.14, 54, h * 0.76, '#2b3261');
        drawPixelRect(ctx, tx + 274, h * 0.14, 6, h * 0.76, '#5eead4');

        drawPixelCircle(ctx, tx + 420, baseY, 36, '#134e4a');
        drawPixelCircle(ctx, tx + 420, baseY, 28, layer.secondaryColor);
        drawPixelRect(ctx, tx + 414, baseY - 16, 12, 4, '#ffffff');
        drawPixelRect(ctx, tx + 418, baseY - 20, 4, 12, '#ffffff');
      }
      break;
    }

    case 'neon_skyscrapers': {
      // Exact world-tile indexing prevents buildings from changing height, popping, or disappearing when scrolling
      const startIdx = Math.floor(scrollX / sp) - 1;
      const count = Math.ceil(w / sp) + 3;
      for (let i = 0; i < count; i++) {
        const worldIdx = startIdx + i;
        const bx = px(worldIdx * sp - scrollX);
        const seed = Math.abs(worldIdx * 79 + 17);
        const bh = px(170 + (seed % 180));
        const bw = 96;
        const by = px(h - bh);

        drawPixelRect(ctx, bx, by, bw, bh, layer.primaryColor);
        drawPixelRect(ctx, bx + 4, by + 4, bw - 8, bh, layer.secondaryColor);
        const roofTrim = ['#5eead4', '#ffd166', '#f472b6', '#7dd3fc'][Math.abs(worldIdx) % 4];
        drawPixelRect(ctx, bx + 2, by, bw - 4, 4, roofTrim);

        // Building-local window grid (row/col) so lit windows never strobe or flicker as camera moves
        const rows = Math.floor((h - 30 - (by + 16)) / 18);
        const cols = 4;
        for (let row = 0; row < rows; row++) {
          const wy = by + 16 + row * 18;
          for (let col = 0; col < cols; col++) {
            const wx = bx + 12 + col * 18;
            const winHash = Math.abs(worldIdx * 11 + row * 13 + col * 7);
            if (winHash % 3 !== 0) {
              drawPixelRect(ctx, wx, wy, 10, 8, (winHash + col) % 2 === 0 ? '#ffe596' : '#80e5ff');
            }
          }
        }
      }
      break;
    }

    case 'maglev_skyway': {
      drawPixelRect(ctx, 0, baseY, w + 4, 12, layer.primaryColor);
      drawPixelRect(ctx, 0, baseY + 2, w + 4, 4, layer.secondaryColor);
      for (let pxp = -off; pxp < w + 120; pxp += sp) {
        drawPixelRect(ctx, pxp, baseY + 12, 16, h - baseY, '#171c38');
      }
      const streakX = px(computeParallaxOffset(-camX, layer.scrollSpeed, time, 420, w + 460) - 220);
      drawPixelRect(ctx, streakX, baseY - 8, 130, 8, '#e2f1ff');
      drawPixelRect(ctx, streakX + 10, baseY - 4, 110, 4, layer.accentColor ?? '#38bdf8');
      break;
    }

    case 'ecotech_promenade': {
      for (let ex = -off - 80; ex < w + 180; ex += sp) {
        // Near-ground solar canopy + glowing jade botanical sky-tree
        drawPixelRect(ctx, ex + 20, baseY - 12, 84, 6, '#38bdf8');
        drawPixelRect(ctx, ex + 58, baseY - 6, 8, 50, '#1e293b');
        drawPixelCircle(ctx, ex + 150, baseY - 18, 18, layer.primaryColor);
        drawPixelCircle(ctx, ex + 150, baseY - 22, 12, layer.secondaryColor);
        drawPixelRect(ctx, ex + 148, baseY - 6, 6, 48, '#3b2418');
        drawPixelRect(ctx, ex + 146, baseY - 22, 8, 4, layer.accentColor ?? '#ffe596');
      }
      break;
    }
  }
}

function drawPixelHills(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  offset: number,
  baseY: number,
  amp: number,
  fillCol: string,
  topCol: string,
  step: number
): void {
  const startIdx = Math.floor(offset / step) - 1;
  const count = Math.ceil(w / step) + 3;
  for (let i = 0; i < count; i++) {
    const idx = startIdx + i;
    const x = px(idx * step - offset);
    const peakH = px(amp * (0.45 + ((Math.abs(idx * 29) % 100) / 100) * 0.6));
    const y = px(baseY - peakH);
    drawPixelRect(ctx, x - 20, y + 14, step + 40, h - y, fillCol);
    drawPixelRect(ctx, x, y + 6, step, 12, fillCol);
    drawPixelRect(ctx, x + 16, y, step - 32, 8, topCol);
  }
}

function drawPixelSnowMountains(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  offset: number,
  baseY: number,
  amp: number,
  rockCol: string,
  snowCol: string,
  step: number
): void {
  const startIdx = Math.floor(offset / step) - 1;
  const count = Math.ceil(w / step) + 3;
  for (let i = 0; i < count; i++) {
    const idx = startIdx + i;
    const x = px(idx * step - offset);
    const peakH = px(amp * (0.55 + ((Math.abs(idx * 37) % 100) / 100) * 0.55));
    const peakX = px(x + step * 0.5);
    const peakY = px(baseY - peakH);

    // Stepped chunky pixel pyramid mountain
    const layers = 14;
    for (let l = 0; l < layers; l++) {
      const frac = (l + 1) / layers;
      const lw = px(step * 1.15 * frac);
      const ly = px(peakY + frac * (h - peakY));
      const lh = Math.ceil((h - peakY) / layers / 2) * 2 + 2;
      drawPixelRect(ctx, peakX - lw * 0.5, ly - lh, lw, lh + 2, l < 4 ? snowCol : rockCol);
    }
  }
}

function drawWorldLandmarks(
  ctx: CanvasRenderingContext2D,
  stage: StageDefinition,
  time: number,
  camX: number,
  viewW: number
): void {
  if (stage.id === 0) {
    // Cozy Canton Harbor wooden lantern posts & stacked wooden tea crates
    const lanternXs = [180, 520, 1140, 1680, 2220, 3160, 3420];
    for (const lx of lanternXs) {
      if (lx < camX - 80 || lx > camX + viewW + 80) continue;
      const baseY = lx > 2100 && lx < 2700 ? 430 : lx > 3000 ? 450 : lx > 950 && lx < 1600 ? 470 : 500;
      drawPixelRect(ctx, lx, baseY - 122, 10, 122, '#2d180f');
      drawPixelRect(ctx, lx + 2, baseY - 120, 6, 120, '#6e4023');
      drawPixelRect(ctx, lx - 2, baseY - 124, 38, 8, '#2d180f');
      drawPixelRect(ctx, lx, baseY - 122, 34, 4, '#8c5530');
      const sway = px(Math.sin(time * 2.4 + lx * 0.03) * 4);
      drawPixelCircle(ctx, lx + 28 + sway, baseY - 102, 24, 'rgba(255, 166, 77, 0.22)');
      drawPixelRect(ctx, lx + 20 + sway, baseY - 114, 16, 22, '#471210');
      drawPixelRect(ctx, lx + 22 + sway, baseY - 112, 12, 18, '#e33b2d');
      drawPixelRect(ctx, lx + 24 + sway, baseY - 110, 4, 12, '#ff9854');
      drawPixelRect(ctx, lx + 22 + sway, baseY - 116, 12, 4, '#f5c249');
      drawPixelRect(ctx, lx + 22 + sway, baseY - 94, 12, 4, '#f5c249');
    }
    // Decorative stacked tea crates near starting pier
    drawPixelCrate(ctx, 240, 472);
    drawPixelCrate(ctx, 270, 472);
    drawPixelCrate(ctx, 254, 444);
  }

  if (stage.id === 1) {
    // Act II: May 4th Student Noticeboards & Railway Signal Posts
    const banners = [240, 1080, 2120];
    for (const bx of banners) {
      if (bx < camX - 120 || bx > camX + viewW + 120) continue;
      const by = bx > 1800 ? 440 : 480;
      drawPixelRect(ctx, bx, by - 96, 6, 96, '#2e1810');
      drawPixelRect(ctx, bx + 6, by - 92, 54, 24, '#381210');
      drawPixelRect(ctx, bx + 8, by - 90, 50, 20, '#f7e6bf');
      drawPixelRect(ctx, bx + 14, by - 84, 38, 4, '#b82c22');
      drawPixelRect(ctx, bx + 14, by - 76, 28, 4, '#2b1910');
    }
  }

  if (stage.id === 2) {
    // Act III: Stardew-Winter snowy pine trees & Luding chain bridge anchor towers!
    const trees = [
      [180, 500],
      [430, 500],
      [640, 450],
      [1310, 445],
      [1680, 445],
      [1890, 390],
      [2190, 335],
    ];
    for (const [tx, ty] of trees) {
      if (tx < camX - 80 || tx > camX + viewW + 80) continue;
      drawPixelPineTree(ctx, tx, ty, true);
    }

    const anchors = [
      [840, 450],
      [1270, 445],
      [2260, 335],
      [2680, 355],
    ];
    for (const [ax, ay] of anchors) {
      if (ax < camX - 100 || ax > camX + viewW + 100) continue;
      drawPixelRect(ctx, ax - 10, ay - 96, 20, 96, '#2b1810');
      drawPixelRect(ctx, ax - 8, ay - 94, 16, 94, '#734529');
      drawPixelRect(ctx, ax - 12, ay - 100, 24, 8, '#edf5fc');
      const fl = px(Math.sin(time * 7 + ax) * 4);
      drawPixelRect(ctx, ax + 10, ay - 88, 28, 12, '#4a1212');
      drawPixelRect(ctx, ax + 12, ay - 86 + fl * 0.5, 24, 8, '#d93829');
    }

    drawPixelCable(ctx, 840, 368, 1270, 363);
    drawPixelCable(ctx, 2260, 253, 2680, 273);
  }

  if (stage.id === 3) {
    // Act IV: Lush Stardew-style trees along rice terraces & brick blast furnaces
    const trees = [
      [160, 500],
      [510, 455],
      [980, 410],
    ];
    for (const [tx, ty] of trees) {
      if (tx < camX - 80 || tx > camX + viewW + 80) continue;
      drawPixelPineTree(ctx, tx, ty, false);
    }

    const furnaces = [1180, 1550, 2140];
    for (const fx of furnaces) {
      if (fx < camX - 140 || fx > camX + viewW + 140) continue;
      const fy = fx > 2000 ? 410 : 465;
      drawPixelRect(ctx, fx + 4, fy - 142, 86, 142, '#2b1512');
      drawPixelRect(ctx, fx + 8, fy - 138, 78, 138, '#7a3f2f');
      drawPixelRect(ctx, fx + 14, fy - 148, 66, 12, '#592c21');
      for (let by = fy - 130; by < fy - 60; by += 14) {
        drawPixelRect(ctx, fx + 8, by, 78, 2, '#4a2219');
      }
      const hot = Math.sin(time * 6 + fx) > 0 ? '#ffd859' : '#f78131';
      drawPixelRect(ctx, fx + 24, fy - 50, 46, 38, '#26100d');
      drawPixelRect(ctx, fx + 28, fy - 46, 38, 32, '#d93829');
      drawPixelRect(ctx, fx + 34, fy - 38, 26, 22, hot);
    }
  }

  if (stage.id === 4) {
    // Act V: Dazibao Civic Poster Stands & Megaphone Pylons
    const posterBoards = [240, 860, 1520, 2320];
    for (const pxPos of posterBoards) {
      if (pxPos < camX - 140 || pxPos > camX + viewW + 140) continue;
      const py = pxPos > 2000 ? 465 : 500;
      drawPixelRect(ctx, pxPos + 12, py - 34, 12, 34, '#361b0e');
      drawPixelRect(ctx, pxPos + 110, py - 34, 12, 34, '#361b0e');
      drawPixelRect(ctx, pxPos, py - 122, 134, 92, '#361b0e');
      drawPixelRect(ctx, pxPos + 4, py - 118, 126, 84, '#9c5b2e');
      drawPixelRect(ctx, pxPos + 8, py - 114, 118, 76, '#6e3d1e');
      const sheets = [
        { dx: 12, dy: -110, w: 32, h: 66, bg: '#f7e9c8', ink: '#b52820' },
        { dx: 50, dy: -108, w: 34, h: 68, bg: '#e35d42', ink: '#fff4d1' },
        { dx: 90, dy: -110, w: 32, h: 64, bg: '#f7d577', ink: '#2b1910' },
      ];
      for (const sh of sheets) {
        drawPixelRect(ctx, pxPos + sh.dx, py + sh.dy, sh.w, sh.h, sh.bg);
        drawPixelRect(ctx, pxPos + sh.dx + 4, py + sh.dy + 6, sh.w - 8, 6, sh.ink);
        drawPixelRect(ctx, pxPos + sh.dx + 8, py + sh.dy + 18, 4, 34, sh.ink);
        drawPixelRect(ctx, pxPos + sh.dx + 18, py + sh.dy + 18, 4, 36, sh.ink);
      }
    }
  }

  if (stage.id === 5) {
    // Act VI: Coastal Shenzhen Shipping Containers
    const containers = [
      { x: 1020, y: 422, col: '#0284c7' },
      { x: 1940, y: 402, col: '#dc2626' },
      { x: 2040, y: 402, col: '#d97706' },
    ];
    for (const c of containers) {
      if (c.x < camX - 120 || c.x > camX + viewW + 120) continue;
      drawPixelRect(ctx, c.x, c.y, 88, 38, '#1e293b');
      drawPixelRect(ctx, c.x + 2, c.y + 2, 84, 34, c.col);
      for (let rx = c.x + 12; rx < c.x + 80; rx += 12) {
        drawPixelRect(ctx, rx, c.y + 4, 4, 30, 'rgba(0,0,0,0.18)');
      }
    }
  }

  if (stage.id === 6) {
    // Act VII: Maglev pixel guideways + solar arrays
    drawPixelMaglevTrack(ctx, 430, 488, 570, time);
    drawPixelMaglevTrack(ctx, 1390, 438, 630, time);
  }
}

function drawCampfire(ctx: CanvasRenderingContext2D, cf: CampfireNode, time: number): void {
  const cx = px(cf.x);
  const cy = px(cf.y);
  // Stone ring & crossed logs
  drawPixelRect(ctx, cx - 20, cy - 8, 40, 8, '#334155');
  drawPixelRect(ctx, cx - 16, cy - 10, 32, 6, '#64748b');
  drawPixelRect(ctx, cx - 14, cy - 14, 28, 6, '#5c3317');
  drawPixelRect(ctx, cx - 10, cy - 18, 20, 6, '#854d25');

  if (cf.lit) {
    const fl = px(Math.sin(time * 16 + cf.x) * 4);
    drawPixelCircle(ctx, cx, cy - 22, 26, 'rgba(251, 146, 60, 0.25)');
    drawPixelRect(ctx, cx - 10, cy - 30 + fl * 0.5, 20, 18, '#dc2626');
    drawPixelRect(ctx, cx - 8, cy - 36 + fl, 16, 20, '#f97316');
    drawPixelRect(ctx, cx - 4, cy - 28 + fl * 0.5, 8, 12, '#fef08a');
  } else {
    // Unlit prompt spark
    const pulse = Math.sin(time * 5) > 0 ? '#ffd859' : '#fb923c';
    drawPixelRect(ctx, cx - 4, cy - 28, 8, 4, pulse);
  }
}

function drawPixelCrate(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  drawPixelRect(ctx, x, y, 28, 28, '#2b160c');
  drawPixelRect(ctx, x + 2, y + 2, 24, 24, '#a66737');
  drawPixelRect(ctx, x + 4, y + 4, 20, 20, '#854d25');
  drawPixelRect(ctx, x + 4, y + 12, 20, 4, '#5e3418');
  drawPixelRect(ctx, x + 12, y + 4, 4, 20, '#5e3418');
}

function drawPixelCable(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number): void {
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = x1 + (x2 - x1) * t;
    const sag = Math.sin(t * Math.PI) * 38;
    const cy = y1 + (y2 - y1) * t + sag;
    drawPixelRect(ctx, cx, cy, 8, 4, '#29303d');
    drawPixelRect(ctx, cx, cy, 8, 2, '#7d8fa6');
  }
}

function drawPixelMaglevTrack(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, time: number): void {
  drawPixelRect(ctx, x, y, w, 12, '#1a203b');
  drawPixelRect(ctx, x + 2, y + 2, w - 4, 8, '#323f6e');
  const shift = px((time * 120) % 64);
  for (let gx = x + shift; gx < x + w - 24; gx += 64) {
    drawPixelRect(ctx, gx, y + 4, 28, 4, '#5eead4');
  }
}

function drawPlatformPixel(ctx: CanvasRenderingContext2D, p: Platform, time: number): void {
  const sag = p.sag ?? 0;
  const x = px(p.x);
  const y = px(p.y + sag);
  const w = px(p.w);
  const h = px(p.h);

  if (p.kind === 'blue_ether') {
    // Ordem Jade (Blue) crafted pixel jade-crystal bridge
    const ttlRatio = p.ttl !== undefined && p.maxTtl ? Math.max(0.2, p.ttl / p.maxTtl) : 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, ttlRatio * 1.35);
    drawPixelRect(ctx, x - 2, y - 2, w + 4, h + 4, '#0c3b52');
    drawPixelRect(ctx, x, y, w, h, '#1d8fb8');
    drawPixelRect(ctx, x + 2, y, w - 4, 6, '#8ce8ff');
    // Pixel jade runes along face
    for (let rx = x + 10; rx < x + w - 14; rx += 22) {
      drawPixelRect(ctx, rx, y + 8, 10, 4, '#cffafe');
    }
    // Countdown bar
    drawPixelRect(ctx, x + 4, y + h - 4, Math.max(2, (w - 8) * ttlRatio), 2, '#ffffff');
    ctx.restore();
    return;
  }

  if (p.kind === 'breakable_wall') {
    // Ruptura Carmim (Red) fractured brick barricade
    drawPixelRect(ctx, x, y, w, h, '#2e0d11');
    drawPixelRect(ctx, x + 2, y + 2, w - 4, h - 4, '#6e2328');
    // Pixel brick courses
    for (let by = y + 14; by < y + h - 4; by += 14) {
      drawPixelRect(ctx, x + 2, by, w - 4, 2, '#3d1216');
    }
    // Pulsing vermilion cracks
    const crackCol = Math.sin(time * 7) > 0 ? '#ff6947' : '#ffd166';
    drawPixelRect(ctx, x + 8, y + 16, 4, 16, crackCol);
    drawPixelRect(ctx, x + 12, y + 28, 10, 4, crackCol);
    drawPixelRect(ctx, x + 20, y + 32, 4, 24, crackCol);
    drawPixelRect(ctx, x + 12, y + 54, 12, 4, crackCol);
    drawPixelRect(ctx, x + 10, y + 58, 4, 28, crackCol);
    // Crimson diamond seal
    drawPixelRect(ctx, x + w * 0.5 - 6, y + h * 0.5 - 6, 12, 12, '#380e12');
    drawPixelRect(ctx, x + w * 0.5 - 4, y + h * 0.5 - 4, 8, 8, '#f03e3e');
    return;
  }

  if (p.kind === 'maglev_train') {
    // Chunky pixel-art Maglev bullet train platform
    drawPixelRect(ctx, x + 14, y + h, w - 28, 6, 'rgba(94, 234, 212, 0.55)');
    drawPixelRect(ctx, x, y + 6, w, h - 6, '#1e2540');
    drawPixelRect(ctx, x + 10, y, w - 20, h, '#1e2540');
    drawPixelRect(ctx, x + 12, y + 2, w - 24, h - 6, '#f0f5fa');
    drawPixelRect(ctx, x + 4, y + 8, w - 8, h - 12, '#dce8f5');
    // Cobalt high-speed stripe
    drawPixelRect(ctx, x + 6, y + h - 12, w - 12, 6, '#0284c7');
    // Pixel cabin windows
    for (let wx = x + 24; wx < x + w - 32; wx += 24) {
      drawPixelRect(ctx, wx, y + 6, 16, 10, '#1e293b');
      drawPixelRect(ctx, wx + 2, y + 8, 12, 4, '#67e8f9');
    }
    // Warm pixel headlights
    drawPixelRect(ctx, x + 2, y + 14, 6, 6, '#fef08a');
    drawPixelRect(ctx, x + w - 8, y + 14, 6, 6, '#fef08a');
    return;
  }

  if (p.kind === 'rail_car') {
    // Act II Warlord armored flatbed railcar
    drawPixelRect(ctx, x - 2, y - 2, w + 4, h + 4, '#1c1917');
    drawPixelRect(ctx, x, y, w, h, '#475569');
    drawPixelRect(ctx, x, y, w, 6, '#94a3b8');
    drawPixelRect(ctx, x + 4, y + h - 8, w - 8, 4, '#b91c1c');
    for (let rx = x + 14; rx < x + w - 12; rx += 22) {
      drawPixelRect(ctx, rx, y + 10, 4, 4, '#cbd5e1');
    }
    // Iron rail wheels
    drawPixelCircle(ctx, x + 22, y + h + 4, 8, '#1e293b');
    drawPixelCircle(ctx, x + w - 22, y + h + 4, 8, '#1e293b');
    return;
  }

  if (p.kind === 'port_crane') {
    // Act VI Shenzhen yellow/red coastal gantry crane platform
    drawPixelRect(ctx, x - 2, y - 2, w + 4, h + 4, '#29150c');
    drawPixelRect(ctx, x, y, w, h, '#d97706');
    drawPixelRect(ctx, x, y, w, 6, '#fcd34d');
    for (let cxPos = x + 10; cxPos < x + w - 12; cxPos += 24) {
      drawPixelRect(ctx, cxPos, y + 8, 12, Math.max(4, h - 12), '#7c2d12');
    }
    return;
  }

  if (p.kind === 'chain_bridge') {
    // Luding iron chain pixel bridge
    drawPixelRect(ctx, x, y + 6, w, 4, '#2b3240');
    drawPixelRect(ctx, x, y + 6, w, 2, '#9eb1c7');
    for (let bx = x + 2; bx < x + w - 10; bx += 18) {
      drawPixelRect(ctx, bx, y, 16, 14, '#2b160d');
      drawPixelRect(ctx, bx + 2, y + 2, 12, 10, '#8f5832');
      drawPixelRect(ctx, bx + 2, y + 2, 12, 4, '#b87a4b');
      drawPixelRect(ctx, bx + 4, y - 2, 8, 4, '#edf5fc');
    }
    return;
  }

  // Stardew-style pixel-outlined solid platforms with authentic tile detail
  const outline = '#24130d';
  drawPixelRect(ctx, x - 2, y - 2, w + 4, h + 4, outline);

  if (p.kind === 'wood_pier') {
    drawPixelRect(ctx, x, y, w, h, '#59331d');
    drawPixelRect(ctx, x, y, w, 12, '#8f5732');
    drawPixelRect(ctx, x, y, w, 4, '#ba7c49');
    // Timber plank seams & nails
    for (let pxPos = x + 28; pxPos < x + w; pxPos += 36) {
      drawPixelRect(ctx, pxPos, y, 2, 14, '#361d10');
      drawPixelRect(ctx, pxPos - 6, y + 6, 2, 2, '#2b160c');
    }
    if (h > 42) {
      drawPixelRect(ctx, x + 20, y + 16, 18, h - 16, '#3b2113');
      drawPixelRect(ctx, x + 24, y + 16, 6, h - 16, '#59331d');
      drawPixelRect(ctx, x + w - 38, y + 16, 18, h - 16, '#3b2113');
      drawPixelRect(ctx, x + w - 34, y + 16, 6, h - 16, '#59331d');
    }
  } else if (p.kind === 'snow_rock') {
    drawPixelRect(ctx, x, y, w, h, '#485c73');
    // Pixel rock bricks
    for (let ry = y + 18; ry < y + h - 8; ry += 22) {
      drawPixelRect(ctx, x, ry, w, 2, '#303f52');
      for (let rx = x + ((ry % 44 === 0) ? 18 : 36); rx < x + w - 12; rx += 42) {
        drawPixelRect(ctx, rx, ry, 2, 22, '#303f52');
      }
    }
    // Fluffy Stardew-Winter snow cap overhang
    drawPixelRect(ctx, x, y, w, 10, '#f0f7ff');
    drawPixelRect(ctx, x, y + 8, w, 4, '#bfd9f2');
    for (let sx = x + 6; sx < x + w - 14; sx += 22) {
      drawPixelRect(ctx, sx, y + 12, 12, 4, '#bfd9f2');
    }
  } else if (p.kind === 'rice_terrace') {
    // Stardew Valley farm soil + lush terraced grass & tiny golden rice/wildflowers!
    drawPixelRect(ctx, x, y, w, h, '#784c2c');
    // Terraced earth bricks
    for (let ry = y + 18; ry < y + h - 6; ry += 20) {
      drawPixelRect(ctx, x, ry, w, 2, '#54321c');
      for (let rx = x + ((ry % 40 === 0) ? 16 : 34); rx < x + w - 10; rx += 38) {
        drawPixelRect(ctx, rx, ry, 2, 20, '#54321c');
      }
    }
    // Lush Stardew pixel grass turf
    drawPixelRect(ctx, x, y, w, 10, '#5a9938');
    drawPixelRect(ctx, x, y, w, 4, '#88c94b');
    for (let gx = x + 6; gx < x + w - 10; gx += 18) {
      drawPixelRect(ctx, gx, y + 10, 10, 4, '#3d7026');
      // Swaying pixel rice stalks & occasional tiny yellow blossoms
      const sway = px(Math.sin(time * 2.5 + gx * 0.1) * 2);
      drawPixelRect(ctx, gx + 4 + sway, y - 8, 2, 8, '#7cc242');
      if (gx % 54 === 0) {
        drawPixelRect(ctx, gx + 4 + sway, y - 10, 4, 4, '#ffd859');
      }
    }
  } else if (p.kind === 'furnace_deck') {
    drawPixelRect(ctx, x, y, w, h, '#4f3530');
    drawPixelRect(ctx, x, y, w, 8, '#8a5d4f');
    drawPixelRect(ctx, x, y, w, 4, '#b88369');
    for (let fx = x + 18; fx < x + w - 26; fx += 56) {
      drawPixelRect(ctx, fx, y + 16, 26, 8, '#261310');
      drawPixelRect(ctx, fx + 2, y + 18, 22, 4, '#f5842c');
    }
  } else if (p.kind === 'plaza_stone') {
    drawPixelRect(ctx, x, y, w, h, '#9e8b70');
    drawPixelRect(ctx, x, y, w, 8, '#d9c8ab');
    drawPixelRect(ctx, x, y, w, 4, '#f0e4cc');
    for (let ry = y + 14; ry < y + h - 6; ry += 18) {
      drawPixelRect(ctx, x, ry, w, 2, '#6b5b47');
    }
  } else {
    // Stage 4 warm pixel skyway steel deck
    drawPixelRect(ctx, x, y, w, h, '#283254');
    drawPixelRect(ctx, x, y, w, 8, '#4e608f');
    drawPixelRect(ctx, x, y, w, 4, '#5eead4');
    for (let nx = x + 18; nx < x + w - 22; nx += 48) {
      drawPixelRect(ctx, nx, y + 16, 22, 4, '#fb7185');
    }
  }
}

function drawHazard(ctx: CanvasRenderingContext2D, h: Hazard, time: number): void {
  if (h.kind === 'opium_smoke') {
    if (h.state === 'idle') return;
    const isTelegraph = h.state === 'telegraph';
    ctx.save();
    ctx.globalAlpha = isTelegraph ? 0.42 : 0.85;
    const puffs = Math.max(4, Math.floor(h.w / 34));
    for (let i = 0; i < puffs; i++) {
      const cx = px(h.x + (i + 0.5) * (h.w / puffs) + Math.sin(time * 2.4 + i) * 6);
      const cy = px(h.y + h.h * 0.55 + Math.cos(time * 2.0 + i * 1.3) * 6);
      const rad = 18 + (i % 3) * 4;
      drawPixelCircle(ctx, cx, cy, rad, isTelegraph ? '#86efac' : '#34a87d');
      drawPixelCircle(ctx, cx - 2, cy - 2, rad * 0.6, isTelegraph ? '#dcfce7' : '#a855f7');
    }
    ctx.restore();
    return;
  }

  if (h.kind === 'wind_zone') {
    if (h.state === 'idle') return;
    const isTelegraph = h.state === 'telegraph';
    for (let i = 0; i < 9; i++) {
      const ly = px(h.y + ((i * 36) % h.h));
      const speed = isTelegraph ? 170 : 440;
      const lx = px(h.x + h.w - (((time * speed + i * 87) % h.w)));
      drawPixelRect(
        ctx,
        Math.max(h.x, lx - (isTelegraph ? 24 : 58)),
        ly,
        isTelegraph ? 22 : 54,
        4,
        isTelegraph ? 'rgba(224, 242, 254, 0.35)' : 'rgba(240, 249, 255, 0.85)'
      );
    }
    return;
  }

  if (h.kind === 'icicle') {
    if (h.fallen) return;
    const jitter = h.state === 'telegraph' ? px(Math.sin(time * 55) * 4) : 0;
    const ix = px(h.x + jitter);
    const iy = px(h.y);
    drawPixelRect(ctx, ix, iy, 22, 12, '#3b648f');
    drawPixelRect(ctx, ix + 2, iy + 2, 18, 10, h.state === 'telegraph' ? '#fef08a' : '#dbeafe');
    drawPixelRect(ctx, ix + 4, iy + 12, 14, 14, '#93c5fd');
    drawPixelRect(ctx, ix + 8, iy + 26, 6, 14, '#e0f2fe');
    return;
  }

  if (h.kind === 'furnace_vent') {
    drawPixelRect(ctx, h.x - 4, h.y + h.h - 10, h.w + 8, 12, '#291512');
    if (h.state === 'telegraph') {
      drawPixelRect(ctx, h.x + 4, h.y + h.h - 22, h.w - 8, 12, Math.sin(time * 24) > 0 ? '#ffd859' : '#f97316');
    } else if (h.state === 'active') {
      const fl = px(Math.sin(time * 28) * 6);
      drawPixelRect(ctx, h.x + 2, h.y + fl, h.w - 4, h.h - fl, '#d93829');
      drawPixelRect(ctx, h.x + 8, h.y + 10 + fl, h.w - 16, h.h - 10 - fl, '#f97316');
      drawPixelRect(ctx, h.x + 14, h.y + 24 + fl, h.w - 28, h.h - 24 - fl, '#fef08a');
    }
    return;
  }

  if (h.kind === 'sound_wave') {
    if (h.state === 'idle') return;
    const isTelegraph = h.state === 'telegraph';
    const cx = px(h.x + h.w * 0.5);
    const cy = px(h.y + h.h * 0.5);
    ctx.save();
    ctx.globalAlpha = isTelegraph ? 0.36 : 0.78;
    const pulse = px(((time * 42) % 24));
    drawPixelCircle(ctx, cx, cy, Math.min(h.w, h.h) * 0.45 + pulse * 0.3, isTelegraph ? '#fcd34d' : '#c026d3');
    drawPixelCircle(ctx, cx, cy, Math.min(h.w, h.h) * 0.25, isTelegraph ? '#fef08a' : '#f43f5e');
    // Pixel megaphone emblem center
    drawPixelRect(ctx, cx - 8, cy - 6, 16, 12, '#1e1b2e');
    drawPixelRect(ctx, cx - 6, cy - 4, 12, 8, '#fde047');
    ctx.restore();
    return;
  }

  if (h.kind === 'inflation_wave') {
    if (h.state === 'idle') return;
    const isTelegraph = h.state === 'telegraph';
    ctx.save();
    ctx.globalAlpha = isTelegraph ? 0.35 : 0.82;
    for (let bar = 0; bar < 5; bar++) {
      const bx = px(h.x + (bar / 5) * h.w);
      const bh = px(h.h * (0.35 + ((bar * 37 + Math.floor(time * 8)) % 65) / 100));
      drawPixelRect(ctx, bx + 2, h.y + h.h - bh, Math.max(8, h.w / 5 - 4), bh, isTelegraph ? '#fde047' : '#ef4444');
      drawPixelRect(ctx, bx + 2, h.y + h.h - bh, Math.max(8, h.w / 5 - 4), 4, '#fef08a');
    }
    ctx.restore();
    return;
  }

  if (h.kind === 'laser_gate') {
    drawPixelRect(ctx, h.x - 4, h.y - 6, h.w + 8, 10, '#2a3352');
    drawPixelRect(ctx, h.x - 4, h.y + h.h - 4, h.w + 8, 10, '#2a3352');
    if (h.state === 'telegraph') {
      for (let ly = h.y; ly < h.y + h.h; ly += 12) {
        drawPixelRect(ctx, h.x + h.w * 0.5 - 2, ly, 4, 6, '#fda4af');
      }
    } else if (h.state === 'active') {
      drawPixelRect(ctx, h.x, h.y, h.w, h.h, 'rgba(244, 63, 94, 0.45)');
      drawPixelRect(ctx, h.x + h.w * 0.5 - 4, h.y, 8, h.h, '#fff1f2');
    }
  }
}

function drawScrollPickup(
  ctx: CanvasRenderingContext2D,
  s: ScrollPickup,
  time: number,
  revealBeacon = false
): void {
  const bob = px(Math.sin(time * 3.2 + s.bobPhase) * 6);
  const cx = px(s.x);
  const cy = px(s.y + bob);

  if (revealBeacon) {
    drawPixelRect(ctx, cx - 2, 0, 4, cy - 22, 'rgba(255, 216, 89, 0.28)');
  }

  // Cozy golden pixel sparkle halo
  drawPixelCircle(ctx, cx, cy, 24, 'rgba(255, 214, 92, 0.24)');
  // Pixel scroll outline + parchment body
  drawPixelRect(ctx, cx - 14, cy - 18, 28, 36, '#381c0e');
  drawPixelRect(ctx, cx - 12, cy - 14, 24, 28, '#f7e6bf');
  drawPixelRect(ctx, cx - 10, cy - 12, 6, 24, '#fff5db');
  // Red lacquer rollers
  drawPixelRect(ctx, cx - 18, cy - 20, 36, 8, '#381210');
  drawPixelRect(ctx, cx - 16, cy - 18, 32, 4, '#c83226');
  drawPixelRect(ctx, cx - 18, cy + 12, 36, 8, '#381210');
  drawPixelRect(ctx, cx - 16, cy + 14, 32, 4, '#c83226');
  // Gold end-caps & ribbon seal
  drawPixelRect(ctx, cx - 18, cy - 18, 4, 4, '#ffd452');
  drawPixelRect(ctx, cx + 14, cy - 18, 4, 4, '#ffd452');
  drawPixelRect(ctx, cx - 18, cy + 14, 4, 4, '#ffd452');
  drawPixelRect(ctx, cx + 14, cy + 14, 4, 4, '#ffd452');
  drawPixelRect(ctx, cx - 12, cy - 2, 24, 6, '#c83226');
  drawPixelRect(ctx, cx - 4, cy - 4, 8, 10, '#ffd452');
}

function drawHeartPickup(ctx: CanvasRenderingContext2D, h: HeartPickup, time: number): void {
  const bob = px(Math.sin(time * 4.2 + h.bobPhase) * 5);
  const cx = px(h.x);
  const cy = px(h.y + bob);

  // Soft rose glow halo
  drawPixelCircle(ctx, cx, cy, 18, 'rgba(251, 113, 133, 0.25)');
  // Crisp Stardew-style pixel heart with warm dark outline
  drawPixelRect(ctx, cx - 10, cy - 10, 8, 4, '#3b1012');
  drawPixelRect(ctx, cx + 2, cy - 10, 8, 4, '#3b1012');
  drawPixelRect(ctx, cx - 12, cy - 6, 24, 10, '#3b1012');
  drawPixelRect(ctx, cx - 10, cy + 4, 20, 4, '#3b1012');
  drawPixelRect(ctx, cx - 6, cy + 8, 12, 4, '#3b1012');
  drawPixelRect(ctx, cx - 2, cy + 12, 4, 4, '#3b1012');

  // Inner vibrant ruby red fill
  drawPixelRect(ctx, cx - 8, cy - 8, 6, 6, '#e03131');
  drawPixelRect(ctx, cx + 2, cy - 8, 6, 6, '#e03131');
  drawPixelRect(ctx, cx - 10, cy - 4, 20, 6, '#e03131');
  drawPixelRect(ctx, cx - 8, cy + 2, 16, 4, '#c92a2a');
  drawPixelRect(ctx, cx - 4, cy + 6, 8, 4, '#c92a2a');
  drawPixelRect(ctx, cx - 2, cy + 10, 4, 2, '#a61e1e');
  // Specular pixel sparkle
  drawPixelRect(ctx, cx - 8, cy - 6, 4, 2, '#ffc9c9');
  drawPixelRect(ctx, cx - 8, cy - 4, 2, 2, '#fff5f5');
}

function drawWeaponIconPixel(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  cx: number,
  cy: number,
  facing: 1 | -1
): void {
  if (weaponId === 'dadao') {
    drawPixelRect(ctx, cx - 14 * facing, cy + 6, 12, 6, '#381210');
    drawPixelRect(ctx, cx - 12 * facing, cy + 8, 8, 4, '#c83226');
    drawPixelRect(ctx, cx - 4, cy - 2, 10, 8, '#ffd452');
    drawPixelRect(ctx, cx + 2 * facing - 6, cy - 16, 16, 20, '#2b3240');
    drawPixelRect(ctx, cx + 4 * facing - 4, cy - 14, 12, 16, '#dbeafe');
    drawPixelRect(ctx, cx + 6 * facing - 2, cy - 14, 6, 12, '#ffffff');
  } else if (weaponId === 'may4_staff') {
    // Printing press banner staff of May 4th
    drawPixelRect(ctx, cx - 14, cy - 14, 4, 28, '#381c0e');
    drawPixelRect(ctx, cx - 10, cy - 12, 22, 16, '#f7e6bf');
    drawPixelRect(ctx, cx - 8, cy - 8, 18, 4, '#b82c22');
    drawPixelRect(ctx, cx - 8, cy - 2, 14, 4, '#3b1f10');
  } else if (weaponId === 'long_march_spear') {
    drawPixelRect(ctx, cx - 20, cy + 2, 34, 6, '#381c0e');
    drawPixelRect(ctx, cx - 18, cy + 4, 30, 2, '#a66737');
    drawPixelRect(ctx, cx + 6, cy - 2, 8, 12, '#dc2626');
    drawPixelRect(ctx, cx + 12, cy - 4, 12, 10, '#1e293b');
    drawPixelRect(ctx, cx + 14, cy - 2, 10, 6, '#e2e8f0');
  } else if (weaponId === 'furnace_hammer') {
    drawPixelRect(ctx, cx - 12, cy + 2, 20, 6, '#381c0e');
    drawPixelRect(ctx, cx - 10, cy + 4, 16, 2, '#9c5b2e');
    drawPixelRect(ctx, cx + 2, cy - 14, 18, 22, '#24130d');
    drawPixelRect(ctx, cx + 4, cy - 12, 14, 18, '#57534e');
    drawPixelRect(ctx, cx + 14, cy - 12, 4, 18, '#fb923c');
    drawPixelRect(ctx, cx + 16, cy - 8, 2, 10, '#fef08a');
  } else if (weaponId === 'archive_codex') {
    // Illuminated Archivist Codex book
    drawPixelRect(ctx, cx - 12, cy - 12, 24, 24, '#3b1c0e');
    drawPixelRect(ctx, cx - 10, cy - 10, 20, 20, '#0f766e');
    drawPixelRect(ctx, cx - 6, cy - 6, 12, 12, '#fef08a');
    drawPixelRect(ctx, cx - 2, cy - 10, 4, 20, '#ffd452');
  } else if (weaponId === 'sez_wrench') {
    // Shenzhen Engineering Electric Wrench
    drawPixelRect(ctx, cx - 14, cy - 4, 26, 8, '#1e293b');
    drawPixelRect(ctx, cx - 12, cy - 2, 22, 4, '#38bdf8');
    drawPixelRect(ctx, cx + 6, cy - 10, 10, 20, '#fbbf24');
    drawPixelRect(ctx, cx + 10, cy - 4, 6, 8, '#1e293b');
  } else {
    // Photonic Emitter 2035
    drawPixelRect(ctx, cx - 14, cy - 6, 28, 12, '#172554');
    drawPixelRect(ctx, cx - 12, cy - 4, 24, 8, '#0f766e');
    drawPixelRect(ctx, cx - 6, cy - 8, 12, 16, '#ffd452');
    drawPixelRect(ctx, cx - 2, cy - 4, 12, 8, '#5eead4');
    drawPixelRect(ctx, cx + 4, cy - 2, 6, 4, '#ffffff');
  }
}

function drawWeaponPickup(ctx: CanvasRenderingContext2D, wp: WeaponPickup, time: number): void {
  const bob = px(Math.sin(time * 3.4 + wp.bobPhase) * 5);
  const cx = px(wp.x);
  const cy = px(wp.y + bob);

  const glowMap: Record<WeaponId, string> = {
    dadao: 'rgba(245, 158, 11, 0.28)',
    may4_staff: 'rgba(234, 179, 8, 0.28)',
    long_march_spear: 'rgba(239, 68, 68, 0.28)',
    furnace_hammer: 'rgba(251, 146, 60, 0.30)',
    archive_codex: 'rgba(45, 212, 191, 0.30)',
    sez_wrench: 'rgba(56, 189, 248, 0.30)',
    shenzhen_emitter: 'rgba(94, 234, 212, 0.32)',
  };
  drawPixelCircle(ctx, cx, cy, 26, glowMap[wp.weaponId]);

  drawPixelRect(ctx, cx - 22, cy - 22, 44, 44, '#381c0e');
  drawPixelRect(ctx, cx - 20, cy - 20, 40, 40, '#c97d3b');
  drawPixelRect(ctx, cx - 16, cy - 16, 32, 32, '#2d1a14');
  drawPixelRect(ctx, cx - 20, cy - 20, 4, 4, '#ffd859');
  drawPixelRect(ctx, cx + 16, cy - 20, 4, 4, '#ffd859');
  drawPixelRect(ctx, cx - 20, cy + 16, 4, 4, '#ffd859');
  drawPixelRect(ctx, cx + 16, cy + 16, 4, 4, '#ffd859');

  drawWeaponIconPixel(ctx, wp.weaponId, cx, cy, 1);
}

function drawFloatingText(ctx: CanvasRenderingContext2D, ft: FloatingText): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
  ctx.font = 'bold 14px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  const tx = px(ft.x);
  const ty = px(ft.y);
  ctx.fillStyle = '#24130d';
  ctx.fillText(ft.text, tx + 2, ty + 2);
  ctx.fillStyle = ft.color;
  ctx.fillText(ft.text, tx, ty);
  ctx.restore();
}

function drawExitGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  stageId: number,
  time: number
): void {
  const gx = px(x);
  const gy = px(y);
  const pillarCol = stageId >= 5 ? '#0284c7' : '#b82920';
  const roofCol = stageId >= 5 ? '#5eead4' : '#e6a235';

  // Glowing golden exit portal
  const pulse = Math.sin(time * 5) > 0 ? '#ffe885' : '#ffba42';
  drawPixelRect(ctx, gx + 10, gy + 8, 38, 72, 'rgba(255, 194, 71, 0.38)');
  drawPixelRect(ctx, gx + 18, gy + 16, 22, 56, pulse);

  // Carved Paifang pixel pillars
  drawPixelRect(ctx, gx, gy, 12, 80, '#2e120e');
  drawPixelRect(ctx, gx + 2, gy + 2, 8, 76, pillarCol);
  drawPixelRect(ctx, gx + 46, gy, 12, 80, '#2e120e');
  drawPixelRect(ctx, gx + 48, gy + 2, 8, 76, pillarCol);

  // Stepped pixel pagoda arch roof
  drawPixelRect(ctx, gx - 14, gy - 4, 86, 12, '#2e120e');
  drawPixelRect(ctx, gx - 12, gy - 2, 82, 8, roofCol);
  drawPixelRect(ctx, gx - 4, gy - 12, 66, 10, '#2e120e');
  drawPixelRect(ctx, gx - 2, gy - 10, 62, 6, '#f5c249');
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, stageId: number, time: number): void {
  ctx.save();
  const ex = px(e.x);
  const ey = px(e.y);
  const cx = px(e.x + e.w * 0.5);

  if (e.state === 'ko') {
    ctx.globalAlpha = Math.max(0, e.koTimer / 0.42);
  }
  const flash = e.hitFlash > 0;

  if (e.archetype === 'naval_cannon') {
    drawPixelRect(ctx, ex + 4, ey + 14, e.w - 8, 18, '#231610');
    drawPixelRect(ctx, ex + 6, ey + 16, e.w - 12, 14, flash ? '#ffffff' : '#6e4226');
    const bx = e.facing === -1 ? ex - 6 : ex + 16;
    drawPixelRect(ctx, bx, ey + 6, 36, 14, '#161b26');
    drawPixelRect(ctx, bx + 2, ey + 8, 32, 10, flash ? '#ffffff' : '#434f66');
    drawPixelRect(ctx, e.facing === -1 ? bx + 2 : bx + 28, ey + 6, 6, 14, '#e6a235');
    drawPixelCircle(ctx, cx, ey + 28, 10, '#29150c');
    drawPixelCircle(ctx, cx, ey + 28, 6, '#a66737');
    if (e.state === 'telegraph') {
      drawPixelCircle(ctx, cx + e.facing * 24, ey + 6, Math.sin(time * 36) > 0 ? 8 : 6, '#fef08a');
    }
  } else if (e.archetype === 'hover_orbiter') {
    const hy = px(Math.sin(time * 4.5 + e.animPhase) * 6);
    const col =
      stageId === 0
        ? '#34d399'
        : stageId === 1
        ? '#f59e0b'
        : stageId === 2
        ? '#93c5fd'
        : stageId === 3
        ? '#fb923c'
        : stageId === 4
        ? '#e879f9'
        : '#38bdf8';
    drawPixelCircle(ctx, cx, ey + 18 + hy, 18, '#1e1624');
    drawPixelCircle(ctx, cx, ey + 18 + hy, 14, flash ? '#ffffff' : '#374151');
    drawPixelCircle(ctx, cx + e.facing * 4, ey + 18 + hy, 7, e.state === 'telegraph' ? '#fef08a' : col);
  } else if (e.archetype === 'shielded_enforcer') {
    drawPixelRect(ctx, ex + 4, ey + 2, e.w - 8, e.h - 2, '#231410');
    drawPixelRect(ctx, ex + 6, ey + 14, e.w - 12, e.h - 16, flash ? '#ffffff' : '#576278');
    drawPixelRect(ctx, ex + 8, ey + 4, e.w - 16, 10, flash ? '#ffffff' : '#a82820');
    drawPixelRect(ctx, e.facing === 1 ? ex + 20 : ex + 10, ey + 6, 8, 4, '#ffd859');
    if (e.shielded) {
      const sx = e.facing === 1 ? ex + e.w - 6 : ex - 8;
      drawPixelRect(ctx, sx, ey + 4, 14, e.h - 6, '#380e12');
      drawPixelRect(ctx, sx + 2, ey + 6, 10, e.h - 10, '#c83226');
      drawPixelRect(ctx, sx + 4, ey + 14, 6, 16, '#ffd859');
    }
  } else {
    const crouch = e.state === 'telegraph' ? 6 : 0;
    const stride = px(Math.sin(time * 9 + e.animPhase) * 4);
    drawPixelRect(ctx, ex + 6, ey + e.h - 12, 8, 12, '#1f1924');
    drawPixelRect(ctx, ex + e.w - 14, ey + e.h - 12 + stride * 0.5, 8, 12, '#1f1924');
    drawPixelRect(ctx, ex + 4, ey + 2 + crouch, e.w - 8, e.h - 12 - crouch, '#26140f');
    drawPixelRect(ctx, ex + 6, ey + 14 + crouch, e.w - 12, e.h - 26 - crouch, flash ? '#ffffff' : stageId === 0 || stageId === 4 ? '#8c3726' : '#52627a');
    drawPixelRect(ctx, ex + 8, ey + 4 + crouch, e.w - 16, 10, flash ? '#ffffff' : '#323a4d');
    drawPixelRect(ctx, e.facing === 1 ? ex + 18 : ex + 10, ey + 6 + crouch, 6, 4, '#ff7575');
    if (e.state === 'telegraph') {
      drawPixelRect(ctx, cx - 2, ey - 22, 6, 12, '#ffd859');
      drawPixelRect(ctx, cx - 2, ey - 8, 6, 4, '#ffd859');
    }
  }
  ctx.restore();
}

const BOSS_PALETTES: Record<BossArchetype, { primary: string; trim: string; eye: string; segA: string; segB: string }> = {
  nemesis_ironclad: { primary: '#3a4663', trim: '#d98a2b', eye: '#fbbf24', segA: '#475569', segB: '#94a3b8' },
  warlord_train: { primary: '#57463e', trim: '#c83226', eye: '#f97316', segA: '#4b5563', segB: '#b91c1c' },
  siege_fortress: { primary: '#334155', trim: '#93c5fd', eye: '#ef4444', segA: '#475569', segB: '#cbd5e1' },
  steel_drought_colossus: { primary: '#7c2d12', trim: '#f59e0b', eye: '#fef08a', segA: '#9a3412', segB: '#fb923c' },
  megaphone_monolith: { primary: '#581c87', trim: '#f43f5e', eye: '#fde047', segA: '#7e22ce', segB: '#e11d48' },
  protectionism_wall: { primary: '#1e3a5f', trim: '#fbbf24', eye: '#38bdf8', segA: '#1d4ed8', segB: '#f59e0b' },
  civilization_core: { primary: '#9c2222', trim: '#d98a2b', eye: '#5eead4', segA: '#b52820', segB: '#d98a2b' },
};

function drawBoss(ctx: CanvasRenderingContext2D, boss: BossState, time: number): void {
  ctx.save();
  if (boss.action === 'ko') {
    ctx.globalAlpha = Math.max(0.2, boss.actionTimer / 1.5);
  }
  const flash = boss.hitFlash > 0;
  const pal = BOSS_PALETTES[boss.archetype];

  // Trailing articulated body segments (steam cars, ironclad hull, dragon coils, etc.)
  for (let i = boss.segments.length - 1; i >= 0; i--) {
    const seg = boss.segments[i];
    const rad = Math.max(14, 26 - i * 2);
    drawPixelCircle(ctx, seg.x, seg.y, rad + 4, '#241014');
    drawPixelCircle(ctx, seg.x, seg.y, rad, flash ? '#ffffff' : i % 2 === 0 ? pal.segA : pal.segB);
    drawPixelCircle(ctx, seg.x, seg.y, Math.max(6, rad * 0.35), pal.eye);
  }

  const bx = px(boss.x);
  const by = px(boss.y);
  const cx = px(boss.x + boss.w * 0.5);
  const cy = px(boss.y + boss.h * 0.5);

  if (boss.action === 'telegraph_dash') {
    for (let tx = Math.min(cx, boss.targetX); tx < Math.max(cx, boss.targetX); tx += 20) {
      drawPixelRect(ctx, tx, cy - 2, 10, 4, '#fb7185');
    }
  } else if (boss.action === 'telegraph_slam') {
    drawPixelCircle(ctx, cx, cy, 62 + px(Math.sin(time * 24) * 6), 'rgba(255, 214, 92, 0.32)');
  }

  // Gravity distortion aura for Act V Megaphone Monolith
  if (boss.archetype === 'megaphone_monolith' && (boss.gravityDistortTimer ?? 0) > 0) {
    drawPixelCircle(ctx, cx, cy, 88 + px(Math.sin(time * 12) * 8), 'rgba(192, 38, 211, 0.22)');
  }

  // Main Boss Chassis
  drawPixelRect(ctx, bx - 4, by + 6, boss.w + 8, boss.h - 10, '#241014');
  drawPixelRect(ctx, bx, by + 10, boss.w, boss.h - 18, flash ? '#ffffff' : pal.primary);
  drawPixelRect(ctx, bx + 4, by + 12, boss.w - 8, 12, pal.trim);

  // Archetype Silhouette Crown (smokestacks, megaphones, imperial horns, etc.)
  if (boss.archetype === 'nemesis_ironclad' || boss.archetype === 'warlord_train') {
    drawPixelRect(ctx, bx + 36, by - 16, 16, 24, '#1e293b');
    drawPixelRect(ctx, bx + 64, by - 12, 14, 20, '#1e293b');
    drawPixelRect(ctx, bx + 38, by - 10, 12, 4, '#f59e0b');
  } else if (boss.archetype === 'megaphone_monolith') {
    drawPixelRect(ctx, bx - 10, by + 16, 18, 36, '#f43f5e');
    drawPixelRect(ctx, bx + 40, by - 16, 32, 22, '#fbbf24');
  } else {
    drawPixelRect(ctx, bx + 54, by - 10, 14, 18, pal.trim);
    drawPixelRect(ctx, bx + 68, by - 22, 16, 16, '#ffd452');
  }

  // Glowing core optic eye
  drawPixelRect(ctx, bx + 16, by + 26, 26, 16, '#171c33');
  drawPixelRect(ctx, bx + 20, by + 30, 18, 8, boss.action === 'vulnerable' ? '#5eead4' : pal.eye);

  if (boss.shieldActive) {
    drawPixelCircle(ctx, cx, cy, 74, 'rgba(239, 68, 68, 0.25)');
    drawPixelCircle(ctx, cx, cy, 68, 'rgba(255, 212, 82, 0.14)');
  }
  ctx.restore();
}

function drawPlayerPixel(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  time: number,
  isTitleMode: boolean
): void {
  // Tinted pixel dash afterimages
  for (const ghost of player.afterimages) {
    ctx.save();
    ctx.globalAlpha = ghost.alpha * 0.5;
    drawPixelRect(
      ctx,
      ghost.x + 4,
      ghost.y + 6,
      player.w - 8,
      player.h - 6,
      ghost.stance === 'blue' ? '#5eead4' : '#f43f5e'
    );
    ctx.restore();
  }

  // Flowing chunky pixel scarf
  if (player.scarfPoints.length > 1) {
    const scarfCol = player.stance === 'blue' ? '#38bdf8' : '#e03e2d';
    for (let i = 0; i < player.scarfPoints.length; i++) {
      const pt = player.scarfPoints[i];
      drawPixelRect(ctx, pt.x - 4, pt.y - 4, 8, 8, '#2b120e');
      drawPixelRect(ctx, pt.x - 2, pt.y - 2, 4, 4, scarfCol);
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

  const outline = '#24130d';
  const tunicMain = flash ? '#ffffff' : isBlue ? '#2872a8' : '#b83227';
  const tunicHi = flash ? '#ffffff' : isBlue ? '#56b4e9' : '#e35d42';
  const sashCol = flash ? '#ffffff' : isBlue ? '#99f6e4' : '#ffd452';
  const bandCol = isBlue ? '#5eead4' : '#ff6b4a';

  // Stepping boots synced to walkDist
  const stride = player.grounded && Math.abs(player.vx) > 12 ? px(Math.sin(player.walkDist * 0.09) * 6) : 0;
  const airLift = !player.grounded ? 4 : 0;

  // Back & front boots with outline
  drawPixelRect(ctx, cx - 10 - stride, bottomY - 14 - airLift, 10, 14, outline);
  drawPixelRect(ctx, cx - 8 - stride, bottomY - 12 - airLift, 6, 10, '#4a3022');
  drawPixelRect(ctx, cx + 2 + stride, bottomY - 14, 10, 14, outline);
  drawPixelRect(ctx, cx + 4 + stride, bottomY - 12, 6, 10, '#5e3c29');

  // Martial tunic body (Stardew-proportioned chunky pixel art!)
  drawPixelRect(ctx, cx - 12, bottomY - 34, 24, 22, outline);
  drawPixelRect(ctx, cx - 10, bottomY - 32, 20, 18, tunicMain);
  drawPixelRect(ctx, cx - 8, bottomY - 32, 8, 14, tunicHi);
  // Belt / sash
  drawPixelRect(ctx, cx - 10, bottomY - 20, 20, 4, sashCol);

  // Expressive Stardew-style pixel head & hair
  drawPixelRect(ctx, cx - 10, bottomY - 50, 20, 18, outline);
  drawPixelRect(ctx, cx - 8, bottomY - 46, 16, 12, flash ? '#ffffff' : '#f7d2b0');
  // Cheek warmth
  drawPixelRect(ctx, cx + (f === 1 ? 2 : -6), bottomY - 38, 4, 2, '#f0a689');
  // Hair cap & bangs
  drawPixelRect(ctx, cx - 10, bottomY - 50, 20, 6, '#261b26');
  drawPixelRect(ctx, cx - 10, bottomY - 46, 4, 8, '#261b26');
  drawPixelRect(ctx, cx + 6, bottomY - 46, 4, 6, '#261b26');
  // Stance Headband (Ordem Jade / Ruptura Carmim)
  drawPixelRect(ctx, cx - 8, bottomY - 46, 16, 4, bandCol);
  // Crisp pixel eye
  drawPixelRect(ctx, cx + (f === 1 ? 2 : -6), bottomY - 42, 4, 4, '#1b141a');

  // Equipped Historical Weapon swing/thrust visual OR Red Stance Breaker Slash Arc
  if (player.weapon && player.weaponAnimTimer > 0) {
    const ax = cx + f * 26;
    if (player.weapon === 'dadao') {
      drawPixelRect(ctx, ax - 8, bottomY - 46, 16, 42, '#f59e0b');
      drawPixelRect(ctx, ax - 4 + f * 6, bottomY - 42, 10, 34, '#fef08a');
    } else if (player.weapon === 'may4_staff') {
      drawPixelRect(ctx, ax - 6, bottomY - 46, 14, 38, '#f7e6bf');
      drawPixelRect(ctx, ax - 2, bottomY - 40, 8, 10, '#b82c22');
    } else if (player.weapon === 'long_march_spear') {
      const sx = f === 1 ? cx + 8 : cx - 64;
      drawPixelRect(ctx, sx, bottomY - 28, 56, 8, '#381c0e');
      drawPixelRect(ctx, sx + (f === 1 ? 36 : 4), bottomY - 30, 16, 12, '#dc2626');
      drawPixelRect(ctx, sx + (f === 1 ? 46 : 0), bottomY - 28, 14, 8, '#f8fafc');
    } else if (player.weapon === 'furnace_hammer') {
      drawPixelRect(ctx, ax - 10, bottomY - 36, 22, 28, '#29150c');
      drawPixelRect(ctx, ax - 8, bottomY - 34, 18, 24, '#fb923c');
      drawPixelRect(ctx, ax - 4, bottomY - 28, 10, 14, '#fef08a');
    } else if (player.weapon === 'archive_codex') {
      drawPixelCircle(ctx, ax, bottomY - 26, 16, 'rgba(45, 212, 191, 0.45)');
      drawPixelRect(ctx, ax - 8, bottomY - 34, 16, 16, '#fef08a');
    } else if (player.weapon === 'sez_wrench') {
      drawPixelRect(ctx, ax - 8, bottomY - 32, 20, 14, '#38bdf8');
      drawPixelRect(ctx, ax - 4, bottomY - 28, 12, 6, '#fde047');
    } else {
      drawPixelRect(ctx, ax - 6, bottomY - 32, 16, 16, '#ffd452');
      drawPixelRect(ctx, ax - 2 + f * 6, bottomY - 28, 14, 8, '#5eead4');
    }
  } else if (!isBlue && (player.attackTimer > 0 || player.dashTimer > 0)) {
    const ax = cx + f * 20;
    drawPixelRect(ctx, ax - 4, bottomY - 40, 8, 34, '#ef4444');
    drawPixelRect(ctx, ax - 2 + f * 4, bottomY - 34, 6, 22, '#fef08a');
  }
}

function drawProjectile(ctx: CanvasRenderingContext2D, pr: Projectile, _time: number): void {
  const x = px(pr.x);
  const y = px(pr.y);
  if (pr.kind === 'cannonball') {
    drawPixelCircle(ctx, x, y, pr.radius + 2, '#1c1917');
    drawPixelCircle(ctx, x, y, pr.radius, '#44403c');
    drawPixelRect(ctx, x - 4, y - 4, 4, 4, '#fb923c');
  } else if (pr.kind === 'red_wave') {
    drawPixelCircle(ctx, x, y, pr.radius + 2, '#dc2626');
    drawPixelCircle(ctx, x, y, pr.radius - 3, '#fef08a');
  } else if (pr.kind === 'pamphlet_wave') {
    drawPixelRect(ctx, x - 14, y - 10, 28, 20, '#381c0e');
    drawPixelRect(ctx, x - 12, y - 8, 24, 16, '#f7e6bf');
    drawPixelRect(ctx, x - 8, y - 4, 16, 4, '#c83226');
    drawPixelRect(ctx, x - 8, y + 2, 12, 2, '#3b1f10');
  } else if (pr.kind === 'spear_thrust') {
    drawPixelRect(ctx, x - 18, y - 6, 36, 12, '#7f1d1d');
    drawPixelRect(ctx, x - 14, y - 4, 28, 8, '#ef4444');
    drawPixelRect(ctx, x + (pr.vx >= 0 ? 4 : -14), y - 2, 12, 4, '#ffffff');
  } else if (pr.kind === 'hammer_wave') {
    drawPixelRect(ctx, x - 16, y - 14, 32, 24, '#7c2d12');
    drawPixelRect(ctx, x - 12, y - 10, 24, 18, '#f97316');
    drawPixelRect(ctx, x - 6, y - 6, 12, 10, '#fef08a');
  } else if (pr.kind === 'codex_pulse') {
    drawPixelCircle(ctx, x, y, pr.radius + 2, '#0f766e');
    drawPixelCircle(ctx, x, y, pr.radius - 3, '#5eead4');
    drawPixelRect(ctx, x - 4, y - 4, 8, 8, '#fef08a');
  } else if (pr.kind === 'sez_arc') {
    drawPixelRect(ctx, x - 18, y - 6, 36, 12, '#0284c7');
    drawPixelRect(ctx, x - 14, y - 4, 28, 8, '#38bdf8');
    drawPixelRect(ctx, x - 8, y - 2, 16, 4, '#fef08a');
  } else if (pr.kind === 'photon_beam') {
    drawPixelRect(ctx, x - 22, y - 6, 44, 12, '#0f766e');
    drawPixelRect(ctx, x - 18, y - 4, 36, 8, '#5eead4');
    drawPixelRect(ctx, x - 12, y - 2, 24, 4, '#ffffff');
  } else {
    const col =
      pr.kind === 'boss_orb' || pr.kind === 'boss_beam'
        ? '#f43f5e'
        : pr.kind === 'snow_shard'
        ? '#93c5fd'
        : pr.kind === 'opium_orb'
        ? '#a855f7'
        : '#38bdf8';
    drawPixelCircle(ctx, x, y, pr.radius + 2, '#1e1624');
    drawPixelCircle(ctx, x, y, pr.radius, col);
    drawPixelRect(ctx, x - 2, y - 2, 4, 4, '#ffffff');
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const pt of particles) {
    if (!pt.active) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.alpha);
    const sz = Math.max(2, px(pt.size));
    if (pt.kind === 'ring') {
      drawPixelCircle(ctx, pt.x, pt.y, Math.min(28, pt.size), pt.color);
    } else {
      drawPixelRect(ctx, pt.x - sz * 0.5, pt.y - sz * 0.5, sz, sz, pt.color);
    }
    ctx.restore();
  }
}

function drawForegroundAtmosphere(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camX: number,
  time: number,
  stage: StageDefinition,
  player: PlayerState,
  isTitleMode: boolean
): void {
  if (stage.id === 2) {
    // Act III: Sichuan falling pixel snowflakes
    for (let i = 0; i < 34; i++) {
      const sx = px((((i * 97 - time * 72 - camX * 0.65) % (w + 40)) + (w + 40)) % (w + 40) - 20);
      const sy = px((((i * 53 + time * 84) % (h + 20)) + (h + 20)) % (h + 20) - 10);
      drawPixelRect(ctx, sx, sy, i % 3 === 0 ? 4 : 2, i % 3 === 0 ? 4 : 2, '#ffffff');
    }
  } else if (stage.id === 3) {
    // Act IV: Warm furnace embers
    for (let i = 0; i < 20; i++) {
      const sx = px((((i * 131 + Math.sin(time + i) * 28 - camX * 0.55) % (w + 40)) + (w + 40)) % (w + 40) - 20);
      const sy = px(h - (((i * 71 + time * 48) % (h + 20))));
      drawPixelRect(ctx, sx, sy, 4, 4, i % 2 === 0 ? '#ff9f43' : '#ffd859');
    }
  } else if (stage.id === 4) {
    // Act V: Blowing torn Dazibao papers
    for (let i = 0; i < 14; i++) {
      const sx = px((((i * 143 - time * 95 - camX * 0.55) % (w + 40)) + (w + 40)) % (w + 40) - 20);
      const sy = px(80 + ((i * 67 + Math.sin(time * 2 + i) * 34) % (h - 140)));
      drawPixelRect(ctx, sx, sy, 8, 6, i % 2 === 0 ? '#f7e6bf' : '#fca5a5');
    }
  } else if (stage.id === 0) {
    // Act I: Soft golden lantern motes drifting over Canton harbor
    for (let i = 0; i < 14; i++) {
      const sx = px((((i * 149 + Math.sin(time * 0.8 + i) * 32 - camX * 0.5) % (w + 40)) + (w + 40)) % (w + 40) - 20);
      const sy = px(180 + ((i * 61 + Math.cos(time + i) * 24) % 340));
      drawPixelRect(ctx, sx, sy, 4, 4, 'rgba(255, 224, 130, 0.65)');
    }
  }

  // Opium confusion purple border indicator
  if (!isTitleMode && player.confusionTimer > 0) {
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.65)';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  }

  // Low HP crimson frame flash
  if (!isTitleMode && player.hp > 0 && player.hp <= 2 && Math.sin(time * 7) > 0) {
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
  }
}
