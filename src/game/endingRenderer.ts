import {
  ENDING_ERAS,
  lerpHexColor,
  type EndingEraSpec,
  type EndingFrameState,
} from './endingTimeline';

export const ENDING_CANVAS_W = 320;
export const ENDING_CANVAS_H = 180;

const HORIZON_Y = 108;

// 4x4 Bayer ordered dithering matrix (0..15) cached into 17 tiny 8x8 CanvasPatterns for 1-draw-call pixel dissolve
const BAYER_4X4: readonly number[][] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const dissolvePatternCache = new Map<number, CanvasPattern | null>();

function getDissolvePattern(ctx: CanvasRenderingContext2D, level: number): CanvasPattern | null {
  const clamped = Math.max(0, Math.min(16, level));
  if (dissolvePatternCache.has(clamped)) {
    return dissolvePatternCache.get(clamped) ?? null;
  }
  if (typeof document === 'undefined') return null;
  const tile = document.createElement('canvas');
  tile.width = 8;
  tile.height = 8;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  tctx.fillStyle = '#0b0914';
  for (let by = 0; by < 4; by++) {
    for (let bx = 0; bx < 4; bx++) {
      if (BAYER_4X4[by][bx] < clamped) {
        tctx.fillRect(bx * 2, by * 2, 2, 2);
      }
    }
  }
  const pat = ctx.createPattern(tile, 'repeat');
  dissolvePatternCache.set(clamped, pat);
  return pat;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
}

function blendEraColors(a: EndingEraSpec, b: EndingEraSpec, t: number): EndingEraSpec {
  if (t >= 0.999 || a.id === b.id) return b;
  return {
    ...b,
    skyTop: lerpHexColor(a.skyTop, b.skyTop, t),
    skyMid: lerpHexColor(a.skyMid, b.skyMid, t),
    skyLow: lerpHexColor(a.skyLow, b.skyLow, t),
    horizonGlow: lerpHexColor(a.horizonGlow, b.horizonGlow, t),
    waterDeep: lerpHexColor(a.waterDeep, b.waterDeep, t),
    waterLight: lerpHexColor(a.waterLight, b.waterLight, t),
    mountainFar: lerpHexColor(a.mountainFar, b.mountainFar, t),
    mountainNear: lerpHexColor(a.mountainNear, b.mountainNear, t),
    sunCore: lerpHexColor(a.sunCore, b.sunCore, t),
    sunHalo: lerpHexColor(a.sunHalo, b.sunHalo, t),
    accentSpark: lerpHexColor(a.accentSpark, b.accentSpark, t),
  };
}

function drawSkyAndSun(
  ctx: CanvasRenderingContext2D,
  pal: EndingEraSpec,
  sunProgress: number,
  time: number
): { sunX: number; sunY: number } {
  // Smooth 10-band Stardew pixel-art sunrise sky (only 10 fillRects total, rich atmospheric transition)
  const skyBands: Array<{ y: number; h: number; color: string }> = [
    { y: 0, h: 16, color: pal.skyTop },
    { y: 16, h: 14, color: lerpHexColor(pal.skyTop, pal.skyMid, 0.35) },
    { y: 30, h: 14, color: lerpHexColor(pal.skyTop, pal.skyMid, 0.72) },
    { y: 44, h: 14, color: pal.skyMid },
    { y: 58, h: 12, color: lerpHexColor(pal.skyMid, pal.skyLow, 0.38) },
    { y: 70, h: 11, color: lerpHexColor(pal.skyMid, pal.skyLow, 0.74) },
    { y: 81, h: 10, color: pal.skyLow },
    { y: 91, h: 8, color: lerpHexColor(pal.skyLow, pal.horizonGlow, 0.45) },
    { y: 99, h: 5, color: lerpHexColor(pal.skyLow, pal.horizonGlow, 0.78) },
    { y: 104, h: 5, color: pal.horizonGlow },
  ];
  for (const band of skyBands) {
    px(ctx, 0, band.y, ENDING_CANVAS_W, band.h, band.color);
  }

  // Subtle fading pre-dawn stars in upper sky during early eras
  const starAlpha = Math.max(0, 1 - sunProgress * 1.45);
  if (starAlpha > 0.04) {
    ctx.save();
    for (let i = 0; i < 22; i++) {
      const sx = (i * 47 + 19) % ENDING_CANVAS_W;
      const sy = 5 + ((i * 23 + 7) % 44);
      const twinkle = 0.45 + 0.55 * Math.sin(time * 2.4 + i * 1.7);
      ctx.globalAlpha = starAlpha * twinkle;
      px(ctx, sx, sy, i % 5 === 0 ? 2 : 1, 1, '#fff6df');
    }
    ctx.restore();
  }

  // Rising Sun traveling gracefully from eastern horizon into the golden morning sky
  const sunX = 188 + Math.round(sunProgress * 32);
  const sunY = Math.round(HORIZON_Y + 6 - sunProgress * 66);

  // Stepped pixel sun halo rings
  ctx.save();
  ctx.globalAlpha = 0.22;
  drawPixelCircle(ctx, sunX, sunY, 34, pal.sunHalo);
  ctx.globalAlpha = 0.38;
  drawPixelCircle(ctx, sunX, sunY, 24, pal.sunHalo);
  ctx.globalAlpha = 0.65;
  drawPixelCircle(ctx, sunX, sunY, 17, pal.horizonGlow);
  ctx.globalAlpha = 1;
  drawPixelCircle(ctx, sunX, sunY, 13, pal.sunCore);
  drawPixelCircle(ctx, sunX - 2, sunY - 2, 7, '#fffdf0');

  // Radiant pixel sunbeams gently rotating/pulsing at higher elevation
  if (sunProgress > 0.25) {
    ctx.globalAlpha = 0.14 * Math.min(1, (sunProgress - 0.25) * 1.8);
    ctx.fillStyle = pal.sunCore;
    for (let r = 0; r < 6; r++) {
      const angle = (r / 6) * Math.PI - Math.PI + Math.sin(time * 0.45 + r) * 0.04;
      const len = 46 + (r % 2) * 16;
      for (let step = 16; step < len; step += 4) {
        const rx = Math.round(sunX + Math.cos(angle) * step);
        const ry = Math.round(sunY + Math.sin(angle) * step);
        if (ry < HORIZON_Y) {
          ctx.fillRect(rx, ry, 2, 2);
        }
      }
    }
  }
  ctx.restore();

  // Sculpted Wind Waker / Minish Cap sunrise clouds with bright cream crowns & gentle wind curl
  const cloudRim = lerpHexColor(pal.horizonGlow, '#fffdf2', 0.6);
  const cloudBody = lerpHexColor(pal.skyMid, pal.skyLow, 0.45);
  const clouds = [
    { baseX: 28, y: 24, w: 40, speed: 2.2 },
    { baseX: 126, y: 18, w: 50, speed: 1.6 },
    { baseX: 246, y: 30, w: 44, speed: 2.0 },
    { baseX: 84, y: 50, w: 32, speed: 1.2 },
  ];
  for (const c of clouds) {
    const cx = ((c.baseX + time * c.speed) % (ENDING_CANVAS_W + 70)) - 35;
    px(ctx, cx, c.y + 3, c.w, 4, cloudBody);
    px(ctx, cx + 6, c.y, c.w - 14, 4, cloudBody);
    px(ctx, cx + 10, c.y - 2, c.w - 22, 3, cloudBody);
    // Crisp Wind Waker sunlit crown & curling tail
    px(ctx, cx + 11, c.y - 2, c.w - 24, 1, cloudRim);
    px(ctx, cx + 2, c.y + 6, c.w - 4, 2, cloudRim);
    px(ctx, cx - 3, c.y + 5, 4, 1, cloudRim);
  }

  return { sunX, sunY };
}

function drawPixelCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
): void {
  ctx.fillStyle = color;
  for (let dy = -radius; dy <= radius; dy++) {
    const span = Math.floor(Math.sqrt(radius * radius - dy * dy));
    ctx.fillRect(cx - span, cy + dy, span * 2 + 1, 1);
  }
}

function drawWaterAndReflections(
  ctx: CanvasRenderingContext2D,
  pal: EndingEraSpec,
  sunX: number,
  sunProgress: number,
  time: number
): void {
  // Lake / East China Sea basin below horizon
  px(ctx, 0, HORIZON_Y, ENDING_CANVAS_W, ENDING_CANVAS_H - HORIZON_Y, pal.waterDeep);
  px(ctx, 0, HORIZON_Y, ENDING_CANVAS_W, 9, pal.waterLight);
  px(ctx, 0, HORIZON_Y, ENDING_CANVAS_W, 2, pal.horizonGlow);

  // Shimmering pixel sun reflection column across gentle waves
  for (let row = 0; row < 26; row++) {
    const ry = HORIZON_Y + 2 + row * 2;
    const spread = Math.max(4, Math.round(28 - row * 0.7 + sunProgress * 8));
    const sway = Math.round(Math.sin(time * 2.6 + row * 0.85) * (2 + row * 0.14));
    const col = row < 6 ? pal.sunCore : row < 14 ? pal.horizonGlow : pal.sunHalo;
    px(ctx, sunX - Math.floor(spread / 2) + sway, ry, spread, 1, col);
    if (row % 3 === 0) {
      px(ctx, sunX - spread + sway * 2, ry + 1, Math.max(2, Math.floor(spread * 0.45)), 1, pal.waterLight);
    }
  }

  // Subtle horizontal pixel ripples
  ctx.fillStyle = pal.waterLight;
  for (let i = 0; i < 16; i++) {
    const rx = ((i * 53 + Math.floor(time * (4 + (i % 3) * 2))) % (ENDING_CANVAS_W + 40)) - 20;
    const ry = HORIZON_Y + 6 + (i % 7) * 8;
    ctx.fillRect(rx, ry, 10 + (i % 4) * 5, 1);
  }
}

function drawKarstMountains(ctx: CanvasRenderingContext2D, colorFar: string, colorNear: string): void {
  // Classic misty Chinese Guilin/Yellow Mountain distant peaks
  const farPeaks = [
    { x: 0, w: 60, h: 24 },
    { x: 46, w: 54, h: 32 },
    { x: 96, w: 48, h: 20 },
    { x: 146, w: 44, h: 16 },
    { x: 238, w: 52, h: 28 },
    { x: 274, w: 56, h: 22 },
  ];
  ctx.fillStyle = colorFar;
  for (const p of farPeaks) {
    for (let dy = 0; dy < p.h; dy++) {
      const span = Math.round(((dy + 4) / p.h) * (p.w / 2));
      const cx = p.x + Math.floor(p.w / 2);
      ctx.fillRect(cx - span, HORIZON_Y - p.h + dy, span * 2, 1);
    }
  }

  // Lower silhouette ridge framing the right shore
  ctx.fillStyle = colorNear;
  ctx.fillRect(224, HORIZON_Y - 8, 96, 8);
  ctx.fillRect(244, HORIZON_Y - 12, 76, 4);
  ctx.fillRect(0, HORIZON_Y - 6, 94, 6);
}

/**
 * Draws the distinct historical landmark horizon silhouette for each of the 7 Eras of China.
 */
function drawEraLandscape(
  ctx: CanvasRenderingContext2D,
  eraIndex: number,
  pal: EndingEraSpec,
  time: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const dark = pal.mountainNear;
  const mid = pal.mountainFar;

  if (eraIndex === 0) {
    // 1839 · Império e Cantão: Curved multi-tier Qing pagoda, harbor junk ships, warm red lanterns
    // Pagoda on right peninsula
    const px0 = 248;
    px(ctx, px0 + 10, HORIZON_Y - 38, 12, 38, dark);
    // 3 curved pagoda eaves
    px(ctx, px0 + 2, HORIZON_Y - 14, 28, 3, dark);
    px(ctx, px0 + 1, HORIZON_Y - 15, 3, 2, dark);
    px(ctx, px0 + 28, HORIZON_Y - 15, 3, 2, dark);
    px(ctx, px0 + 5, HORIZON_Y - 25, 22, 3, dark);
    px(ctx, px0 + 4, HORIZON_Y - 26, 2, 2, dark);
    px(ctx, px0 + 26, HORIZON_Y - 26, 2, 2, dark);
    px(ctx, px0 + 8, HORIZON_Y - 35, 16, 3, dark);
    px(ctx, px0 + 15, HORIZON_Y - 43, 2, 8, dark);
    // Glowing pagoda windows & hanging red lanterns
    px(ctx, px0 + 14, HORIZON_Y - 10, 4, 4, '#ffd98a');
    px(ctx, px0 + 14, HORIZON_Y - 21, 4, 3, '#ffd98a');
    px(ctx, px0 + 4, HORIZON_Y - 11, 2, 3, '#e03e2d');
    px(ctx, px0 + 26, HORIZON_Y - 11, 2, 3, '#e03e2d');

    // Traditional wooden junk sailboats gliding on the harbor
    const j1x = 124 + Math.round(Math.sin(time * 0.5) * 4);
    px(ctx, j1x, HORIZON_Y + 4, 24, 4, dark);
    px(ctx, j1x - 2, HORIZON_Y + 2, 4, 3, dark);
    px(ctx, j1x + 22, HORIZON_Y + 1, 4, 4, dark);
    px(ctx, j1x + 11, HORIZON_Y - 14, 1, 18, dark);
    px(ctx, j1x + 5, HORIZON_Y - 12, 12, 13, '#47304d');
    px(ctx, j1x + 5, HORIZON_Y - 9, 12, 1, dark);
    px(ctx, j1x + 5, HORIZON_Y - 5, 12, 1, dark);
    px(ctx, j1x + 2, HORIZON_Y + 2, 2, 2, '#f97316');

    const j2x = 204 - Math.round(Math.sin(time * 0.4 + 1) * 3);
    px(ctx, j2x, HORIZON_Y + 9, 16, 3, dark);
    px(ctx, j2x + 7, HORIZON_Y - 3, 1, 12, dark);
    px(ctx, j2x + 3, HORIZON_Y - 2, 8, 9, '#3d2a45');
  } else if (eraIndex === 1) {
    // 1919 · A República: Beijing classical archway gate, iron railway bridge & puffing steam train
    // Archway gate on right shore
    px(ctx, 244, HORIZON_Y - 22, 54, 22, dark);
    px(ctx, 240, HORIZON_Y - 26, 62, 5, '#422238');
    px(ctx, 246, HORIZON_Y - 31, 50, 5, dark);
    px(ctx, 255, HORIZON_Y - 11, 8, 11, pal.horizonGlow);
    px(ctx, 268, HORIZON_Y - 11, 8, 11, pal.horizonGlow);
    px(ctx, 281, HORIZON_Y - 11, 8, 11, pal.horizonGlow);

    // Iron railway trestle bridge spanning across mid-horizon
    px(ctx, 92, HORIZON_Y - 8, 154, 3, dark);
    for (let bx = 104; bx <= 236; bx += 22) {
      px(ctx, bx, HORIZON_Y - 5, 4, 14, dark);
      px(ctx, bx - 6, HORIZON_Y - 13, 16, 1, mid);
      px(ctx, bx - 6, HORIZON_Y - 13, 1, 5, mid);
      px(ctx, bx + 9, HORIZON_Y - 13, 1, 5, mid);
    }

    // Animated steam train moving right across the bridge
    const trainX = 104 + Math.floor((time * 22) % 116);
    // Cars
    px(ctx, trainX - 28, HORIZON_Y - 15, 13, 7, '#3b2436');
    px(ctx, trainX - 13, HORIZON_Y - 15, 13, 7, '#3b2436');
    px(ctx, trainX - 25, HORIZON_Y - 13, 3, 2, '#ffd859');
    px(ctx, trainX - 19, HORIZON_Y - 13, 3, 2, '#ffd859');
    px(ctx, trainX - 10, HORIZON_Y - 13, 3, 2, '#ffd859');
    // Locomotive
    px(ctx, trainX + 2, HORIZON_Y - 16, 16, 8, '#1e1624');
    px(ctx, trainX + 13, HORIZON_Y - 21, 3, 5, '#1e1624');
    px(ctx, trainX + 18, HORIZON_Y - 13, 2, 2, '#fff1bd');
    // Drifting steam puffs
    const puffOff = Math.floor(time * 8) % 6;
    px(ctx, trainX + 10 - puffOff, HORIZON_Y - 25, 5, 3, '#f6d8c4');
    px(ctx, trainX + 4 - puffOff, HORIZON_Y - 28, 7, 3, '#e2b8b0');

    // May 4th crimson banners on left rise
    px(ctx, 114, HORIZON_Y - 22, 1, 14, dark);
    px(ctx, 115, HORIZON_Y - 21, 9, 5, '#c83226');
    px(ctx, 117, HORIZON_Y - 19, 5, 1, '#ffe885');
  } else if (eraIndex === 2) {
    // 1935 · A Longa Marcha: Snow-capped Sichuan peaks with alpenglow, Luding chain bridge & campfires
    const peaks = [
      { cx: 120, h: 42, hw: 38 },
      { cx: 174, h: 34, hw: 34 },
      { cx: 266, h: 50, hw: 48 },
    ];
    for (const pk of peaks) {
      for (let dy = 0; dy < pk.h; dy++) {
        const span = Math.round(((dy + 1) / pk.h) * pk.hw);
        const y = HORIZON_Y - pk.h + dy;
        ctx.fillStyle = dy < pk.h * 0.36 ? '#f5e6e0' : dy < pk.h * 0.48 ? '#b39eb5' : dark;
        ctx.fillRect(pk.cx - span, y, span * 2, 1);
        // Alpenglow sunlight on sunward edge
        if (dy < pk.h * 0.42) {
          ctx.fillStyle = '#ffd1a9';
          ctx.fillRect(pk.cx, y, Math.max(1, Math.floor(span * 0.85)), 1);
        }
      }
    }
    // Luding suspension iron chain bridge dipping softly across valley
    for (let x = 96; x < 232; x += 2) {
      const norm = (x - 164) / 68;
      const sag = Math.round((1 - norm * norm) * 7);
      px(ctx, x, HORIZON_Y - 8 + sag, 2, 2, '#1c2436');
      if (x % 8 === 0) {
        px(ctx, x, HORIZON_Y - 12 + sag, 1, 5, '#3b4d6b');
      }
    }
    // Warm flickering campfires in mountain camp
    const flicker = Math.sin(time * 12) > 0 ? 1 : 0;
    px(ctx, 232, HORIZON_Y - 5 - flicker, 4, 4 + flicker, '#f97316');
    px(ctx, 233, HORIZON_Y - 4, 2, 2, '#fef08a');
    px(ctx, 246, HORIZON_Y - 4, 3, 3 + flicker, '#f97316');
    px(ctx, 247, HORIZON_Y - 3, 1, 2, '#fef08a');
  } else if (eraIndex === 3) {
    // 1949 · O Campo e a Forja: Sunlit emerald rice terraces, village eaves, irrigation dam & steelworks
    // Layered green rice terraces descending on the left-center hillside
    const terraceColors = ['#3c6e38', '#4f8a42', '#64a34b', '#30572f'];
    for (let t = 0; t < 4; t++) {
      const ty = HORIZON_Y - 22 + t * 6;
      const tw = 74 + t * 14;
      px(ctx, 88, ty, tw, 6, terraceColors[t]);
      px(ctx, 88, ty, tw, 1, '#a7d977');
    }
    // Stone irrigation dam in mid-valley
    px(ctx, 168, HORIZON_Y - 10, 44, 12, '#5a6369');
    px(ctx, 174, HORIZON_Y - 7, 5, 9, '#93c5fd');
    px(ctx, 187, HORIZON_Y - 7, 5, 9, '#93c5fd');
    px(ctx, 200, HORIZON_Y - 7, 5, 9, '#93c5fd');

    // Brick blast furnaces & factory silhouette on right
    px(ctx, 228, HORIZON_Y - 24, 22, 24, '#3d2424');
    px(ctx, 254, HORIZON_Y - 18, 30, 18, '#3d2424');
    px(ctx, 233, HORIZON_Y - 40, 5, 16, '#4d2b28');
    px(ctx, 243, HORIZON_Y - 36, 4, 12, '#4d2b28');
    px(ctx, 266, HORIZON_Y - 34, 5, 16, '#4d2b28');
    // Warm furnace ember windows & rising smoke
    px(ctx, 234, HORIZON_Y - 12, 6, 4, '#f97316');
    px(ctx, 260, HORIZON_Y - 10, 6, 3, '#fbbf24');
    const sm = Math.floor(time * 6) % 8;
    px(ctx, 234 + Math.floor(sm / 2), HORIZON_Y - 44 - (sm % 3), 6, 3, '#d9b89c');
    px(ctx, 267 + Math.floor(sm / 2), HORIZON_Y - 38 - (sm % 3), 5, 3, '#d9b89c');
  } else if (eraIndex === 4) {
    // 1971 · Memória Preservada: University library & clock tower + rising golden memory pages/sparks
    // University courtyard building & pitched classical roof
    px(ctx, 224, HORIZON_Y - 26, 76, 26, '#38212e');
    px(ctx, 218, HORIZON_Y - 30, 88, 5, '#261722');
    // Clock tower rising cleanly in center of library
    px(ctx, 254, HORIZON_Y - 46, 16, 18, '#38212e');
    px(ctx, 251, HORIZON_Y - 50, 22, 4, '#261722');
    px(ctx, 259, HORIZON_Y - 41, 6, 6, '#ffe89c');
    px(ctx, 261, HORIZON_Y - 39, 2, 3, '#38212e');
    // Illuminated warm library study windows
    for (let wx = 232; wx <= 286; wx += 11) {
      px(ctx, wx, HORIZON_Y - 18, 5, 8, '#f5c77e');
    }
    // Floating preserved book-pages & golden lantern sparks ascending gently over water
    for (let i = 0; i < 10; i++) {
      const fx = 104 + i * 16 + Math.round(Math.sin(time * 1.4 + i) * 4);
      const fy = HORIZON_Y - 8 - (((time * 9 + i * 13) % 52));
      px(ctx, fx, fy, 3, 2, i % 2 === 0 ? '#fff2cc' : '#fca5a5');
    }
  } else if (eraIndex === 5) {
    // 1988 · O Laboratório Costeiro: Shenzhen port gantry cranes, cargo ship & rising coastal towers
    // Rising modern buildings on right shore
    const towers = [
      { x: 222, w: 14, h: 30 },
      { x: 238, w: 18, h: 42 },
      { x: 258, w: 16, h: 52 },
      { x: 276, w: 20, h: 36 },
      { x: 298, w: 18, h: 28 },
    ];
    for (const tw of towers) {
      px(ctx, tw.x, HORIZON_Y - tw.h, tw.w, tw.h, '#1d364f');
      // Sunlit glass edge + lit window grids
      px(ctx, tw.x, HORIZON_Y - tw.h, 2, tw.h, '#4a7a9e');
      for (let wy = HORIZON_Y - tw.h + 4; wy < HORIZON_Y - 4; wy += 5) {
        px(ctx, tw.x + 4, wy, tw.w - 7, 2, '#ffd480');
      }
    }
    // Signature orange Shenzhen port gantry cranes along mid-harbor
    for (const cx of [130, 168, 200]) {
      px(ctx, cx, HORIZON_Y - 26, 3, 26, '#d97706');
      px(ctx, cx - 10, HORIZON_Y - 26, 26, 3, '#ea580c');
      px(ctx, cx + 10, HORIZON_Y - 23, 1, 10, '#334155');
      px(ctx, cx + 7, HORIZON_Y - 13, 7, 4, '#0284c7');
    }
    // Container ship gliding smoothly in bay
    const shipX = 114 + Math.round(Math.sin(time * 0.4) * 5);
    px(ctx, shipX, HORIZON_Y + 6, 36, 5, '#1e293b');
    px(ctx, shipX + 4, HORIZON_Y + 2, 7, 4, '#dc2626');
    px(ctx, shipX + 12, HORIZON_Y + 2, 7, 4, '#0284c7');
    px(ctx, shipX + 20, HORIZON_Y + 2, 7, 4, '#f59e0b');
    px(ctx, shipX + 28, HORIZON_Y - 1, 5, 7, '#f8fafc');
  } else {
    // 2035 · O Horizonte 2035: Futuristic Shanghai skyline (Oriental Pearl), Maglev viaduct, solar farm & cranes
    // Iconic Oriental Pearl Tower + gleaming supertall spires on right
    px(ctx, 232, HORIZON_Y - 62, 3, 62, '#1d3a5c');
    drawPixelCircle(ctx, 233, HORIZON_Y - 22, 6, '#e04f6c');
    drawPixelCircle(ctx, 233, HORIZON_Y - 46, 4, '#f472b6');
    px(ctx, 233, HORIZON_Y - 72, 1, 12, '#5eead4');

    const futureTowers = [
      { x: 248, w: 14, h: 56, trim: '#5eead4' },
      { x: 266, w: 18, h: 68, trim: '#38bdf8' },
      { x: 288, w: 16, h: 48, trim: '#ffd859' },
      { x: 306, w: 14, h: 38, trim: '#5eead4' },
    ];
    for (const ft of futureTowers) {
      px(ctx, ft.x, HORIZON_Y - ft.h, ft.w, ft.h, '#162d4d');
      px(ctx, ft.x + Math.floor(ft.w / 2), HORIZON_Y - ft.h, 2, ft.h, ft.trim);
      for (let wy = HORIZON_Y - ft.h + 5; wy < HORIZON_Y - 6; wy += 6) {
        px(ctx, ft.x + 3, wy, ft.w - 6, 1, '#fff3bf');
      }
    }

    // Clean energy wind turbines gently turning on far left coastal bank
    for (const tx of [108, 126, 144]) {
      px(ctx, tx, HORIZON_Y - 22, 1, 22, '#e2f1ff');
      const ang = time * 2.2 + tx;
      for (let b = 0; b < 3; b++) {
        const a = ang + (b * Math.PI * 2) / 3;
        px(ctx, tx + Math.round(Math.cos(a) * 5), HORIZON_Y - 22 + Math.round(Math.sin(a) * 5), 2, 2, '#f8fafc');
      }
    }

    // Elevated Maglev viaduct + high-speed white bullet train gliding across horizon!
    px(ctx, 88, HORIZON_Y - 8, 232, 3, '#1b3554');
    px(ctx, 88, HORIZON_Y - 6, 232, 1, '#5eead4');
    for (let px1 = 98; px1 < 230; px1 += 24) {
      px(ctx, px1, HORIZON_Y - 5, 3, 10, '#162b45');
    }
    const magX = 88 + Math.floor((time * 64) % 210);
    px(ctx, magX, HORIZON_Y - 12, 34, 4, '#f8fafc');
    px(ctx, magX + 3, HORIZON_Y - 11, 26, 1, '#38bdf8');
    px(ctx, magX - 10, HORIZON_Y - 10, 10, 1, '#5eead4');

    // Graceful flock of white pixel cranes soaring across the sunlit morning sky
    for (let c = 0; c < 4; c++) {
      const bx = 138 + c * 15 + Math.round(Math.sin(time * 0.8 + c) * 6);
      const by = 40 + c * 4 + Math.round(Math.cos(time * 1.4 + c) * 2);
      const flap = Math.sin(time * 7 + c * 1.3) > 0 ? -1 : 1;
      px(ctx, bx, by, 3, 1, '#fffdf5');
      px(ctx, bx - 2, by + flap, 2, 1, '#fffdf5');
      px(ctx, bx + 3, by + flap, 2, 1, '#fffdf5');
    }
  }

  ctx.restore();
}

/**
 * Draws the Foreground Cliff Overlook where the Blue & Red Protagonists stand gazing at China's dawn.
 */
function drawOverlookCliff(ctx: CanvasRenderingContext2D, pal: EndingEraSpec, time: number): void {
  const rim = lerpHexColor(pal.horizonGlow, '#d98a4a', 0.45);
  const rockDark = '#1b1421';
  const rockMid = '#2c2130';
  const grassDark = '#293d2b';
  const grassLight = lerpHexColor('#4c7542', pal.horizonGlow, 0.32);

  // Stepped pixel cliff jutting out on the lower-left foreground
  px(ctx, 0, 144, 128, 36, rockDark);
  px(ctx, 128, 152, 22, 28, rockDark);
  px(ctx, 150, 162, 18, 18, rockDark);
  px(ctx, 0, 144, 124, 6, rockMid);
  px(ctx, 124, 152, 20, 6, rockMid);

  // Lush pixel meadow top & warm sunlit cliff edge
  px(ctx, 0, 140, 122, 5, grassDark);
  px(ctx, 0, 139, 118, 2, grassLight);
  px(ctx, 114, 140, 10, 3, rim);
  px(ctx, 124, 148, 20, 4, grassDark);
  px(ctx, 124, 147, 18, 2, grassLight);

  // Swaying foreground grass tufts catching sunrise breeze
  const sway = Math.round(Math.sin(time * 3.1));
  for (const gx of [12, 26, 42, 98, 112, 132]) {
    const gy = gx > 120 ? 147 : 139;
    px(ctx, gx + sway, gy - 3, 1, 3, grassLight);
    px(ctx, gx + 2, gy - 2, 1, 2, rim);
  }

  // Carved stone milestone lantern on far-left overlook edge
  px(ctx, 16, 129, 6, 10, '#3a2d36');
  px(ctx, 15, 127, 8, 2, '#57424a');
  px(ctx, 17, 131, 4, 3, '#ffd859');
}

/**
 * Draws the Blue (Ordem Jade) & Red (Ruptura Carmim) protagonists gazing side-by-side at the eastern horizon,
 * transmuting seamlessly through all 7 eras of Chinese history.
 */
function drawProtagonist(
  ctx: CanvasRenderingContext2D,
  role: 'blue' | 'red',
  x: number,
  y: number,
  eraIndex: number,
  time: number,
  sunRim: string
): void {
  const isBlue = role === 'blue';
  const main = isBlue ? '#2884bf' : '#c83226';
  const bright = isBlue ? '#56c7ff' : '#f25749';
  const deep = isBlue ? '#163f63' : '#731919';
  const trim = isBlue ? '#a5f3fc' : '#ffd859';
  const outline = '#1f1a13';
  const skin = '#f2c69c';
  const skinHi = '#ffecd1';
  const skinShade = '#cf9266';
  const hair = '#24273d';
  const hairHi = '#5a688c';
  const hairShade = '#121321';

  const breath = Math.sin(time * 2.2 + (isBlue ? 0 : 1.1)) > 0.65 ? 1 : 0;
  const scarfWave1 = Math.round(Math.sin(time * 5.2 + (isBlue ? 0 : 1.6)) * 1.4);
  const scarfWave2 = Math.round(Math.sin(time * 5.2 - 1.0 + (isBlue ? 0 : 1.6)) * 2.0);

  // Ground shadow
  px(ctx, x - 2, y + 21, 15, 2, 'rgba(12, 8, 18, 0.55)');

  // Olive-khaki tactical backpack peeking behind shoulder (signature Metal Slug silhouette!)
  px(ctx, x - 3, y + 7 + breath, 4, 8, outline);
  px(ctx, x - 2, y + 8 + breath, 2, 6, '#9b8d57');
  px(ctx, x - 2, y + 8 + breath, 2, 2, '#d4c48a');

  // Metal Slug tactical combat-crouch cargo trousers & heavy laced boots facing right
  px(ctx, x + 1, y + 15, 4, 4, outline);
  px(ctx, x + 2, y + 15, 2, 3, '#9b8d57');
  px(ctx, x + 6, y + 15, 4, 4, outline);
  px(ctx, x + 7, y + 15, 2, 3, '#d4c48a');
  // Heavy combat boots
  px(ctx, x, y + 18, 5, 4, outline);
  px(ctx, x + 1, y + 19, 3, 2, '#593c22');
  px(ctx, x + 6, y + 18, 5, 4, outline);
  px(ctx, x + 7, y + 19, 3, 2, '#8c643b');

  // --- ERA-SPECIFIC BODY / COAT / PROP TRANSMUTATION ---
  if (eraIndex === 0) {
    // 1839 Qing Era: Flowing traditional long Changshan robe + bamboo scroll (Blue) / Dadao hilt (Red)
    px(ctx, x, y + 6 + breath, 11, 13, outline);
    px(ctx, x + 1, y + 7 + breath, 9, 11, main);
    px(ctx, x + 8, y + 7 + breath, 2, 11, bright);
    px(ctx, x + 1, y + 13 + breath, 9, 2, trim); // sash
    if (isBlue) {
      px(ctx, x + 10, y + 11 + breath, 3, 2, '#f6e4bc'); // bamboo scroll
    } else {
      px(ctx, x - 2, y + 3 + breath, 2, 11, '#dce3d5'); // dadao blade over shoulder
      px(ctx, x - 2, y + 13 + breath, 2, 2, '#ffd859');
    }
  } else if (eraIndex === 1) {
    // 1919 Republic / May 4th: Zhongshan scholar jacket + pockets + banner staff
    px(ctx, x, y + 7 + breath, 11, 9, outline);
    px(ctx, x + 1, y + 8 + breath, 9, 7, main);
    px(ctx, x + 8, y + 8 + breath, 2, 7, bright);
    px(ctx, x + 3, y + 8 + breath, 5, 1, '#f8fafc');
    px(ctx, x + 2, y + 11 + breath, 2, 2, deep);
    px(ctx, x + 6, y + 11 + breath, 2, 2, deep);
    if (!isBlue) {
      px(ctx, x + 11, y - 5, 1, 26, '#e2e8f0');
      px(ctx, x + 12, y - 4, 8, 5, '#d93829');
      px(ctx, x + 14 + (scarfWave1 > 0 ? 1 : 0), y - 2, 4, 1, '#ffd859');
    }
  } else if (eraIndex === 2) {
    // 1935 Long March: Quilted mountain winter greatcoat + warm lantern / walking staff
    px(ctx, x - 1, y + 6 + breath, 13, 12, outline);
    px(ctx, x, y + 7 + breath, 11, 10, deep);
    px(ctx, x + 2, y + 7 + breath, 7, 10, main);
    px(ctx, x + 9, y + 7 + breath, 2, 10, bright);
    px(ctx, x, y + 12 + breath, 11, 2, '#5c3a21');
    if (isBlue) {
      px(ctx, x + 11, y + 4, 1, 17, '#784421');
    } else {
      px(ctx, x + 10, y + 12 + breath, 3, 4, '#f97316');
      px(ctx, x + 11, y + 13 + breath, 1, 2, '#fef08a');
    }
  } else if (eraIndex === 3) {
    // 1949 Campo e Forja: Rolled-sleeve rural tunic (Blue) / Forge apron & hammer (Red)
    px(ctx, x, y + 7 + breath, 11, 9, outline);
    px(ctx, x + 1, y + 8 + breath, 9, 7, main);
    px(ctx, x + 8, y + 8 + breath, 2, 7, bright);
    if (isBlue) {
      px(ctx, x + 2, y + 12 + breath, 7, 3, '#c99e63');
    } else {
      px(ctx, x + 2, y + 9 + breath, 6, 7, '#3f2e26');
      px(ctx, x - 2, y + 4 + breath, 2, 9, '#784421');
      px(ctx, x - 4, y + 3 + breath, 5, 3, '#94a3b8');
    }
  } else if (eraIndex === 4) {
    // 1971 Memory Guardians: Scholarly trenchcoat + book satchel / archival box
    px(ctx, x, y + 6 + breath, 11, 12, outline);
    px(ctx, x + 1, y + 7 + breath, 9, 10, deep);
    px(ctx, x + 3, y + 7 + breath, 7, 10, main);
    px(ctx, x + 8, y + 7 + breath, 2, 10, bright);
    px(ctx, x + 1, y + 8 + breath, 2, 7, '#a16207');
    if (isBlue) {
      px(ctx, x + 10, y + 12 + breath, 3, 4, '#f6e4bc');
    } else {
      px(ctx, x + 9, y + 11 + breath, 4, 4, '#d97706');
    }
  } else if (eraIndex === 5) {
    // 1988 Coastal Reform: Crisp modern architect blazer / port engineer safety vest
    px(ctx, x, y + 7 + breath, 11, 9, outline);
    px(ctx, x + 1, y + 8 + breath, 9, 7, main);
    px(ctx, x + 8, y + 8 + breath, 2, 7, bright);
    if (isBlue) {
      px(ctx, x + 4, y + 8 + breath, 3, 7, '#f1f5f9');
      px(ctx, x + 10, y + 11 + breath, 4, 2, '#e0f2fe');
    } else {
      px(ctx, x + 2, y + 9 + breath, 7, 6, '#f59e0b');
      px(ctx, x + 2, y + 11 + breath, 7, 1, '#fef08a');
    }
  } else {
    // 2035 Horizon: Sleek Neo-Imperial Cyber-Hanfu cloak with luminous jade / crimson-gold holo-trim
    px(ctx, x - 1, y + 6 + breath, 13, 13, outline);
    px(ctx, x, y + 7 + breath, 11, 11, main);
    px(ctx, x + 8, y + 7 + breath, 3, 11, bright);
    px(ctx, x, y + 15 + breath, 11, 2, trim);
    px(ctx, x + 9, y + 8 + breath, 1, 8, '#fffdf0');
    px(ctx, x + 12, y + 6 + Math.round(Math.sin(time * 4) * 1.5), 2, 2, trim);
  }

  // Youthful arm detail along torso side
  px(ctx, x + 4, y + 9 + breath, 4, 5, outline);
  px(ctx, x + 5, y + 10 + breath, 2, 3, skin);
  px(ctx, x + 5, y + 10 + breath, 1, 2, skinHi);

  // Young Chinese Expressive Profile (clean refined features, sleek dark eyes & jet-black hair!)
  px(ctx, x + 1, y - 3 + breath, 10, 10, outline);
  px(ctx, x + 2, y - 2 + breath, 8, 8, skin);
  px(ctx, x + 2, y + 3 + breath, 3, 3, skinShade); // soft cheek shadow
  px(ctx, x + 8, y - 1 + breath, 2, 6, skinHi);
  px(ctx, x + 9, y + 2 + breath, 1, 1, sunRim); // subtle sunlit nose tip
  px(ctx, x + 7, y + 1 + breath, 2, 2, outline); // sleek dark East Asian eye
  px(ctx, x + 8, y + 1 + breath, 1, 1, '#fffdf4'); // crisp catchlight
  px(ctx, x + 7, y + 4 + breath, 2, 1, skinShade); // serene youthful expression

  // Sleek layered jet-black hair with cool sheen
  px(ctx, x + 1, y - 3 + breath, 9, 3, hair);
  px(ctx, x + 3, y - 3 + breath, 5, 1, hairHi);
  px(ctx, x + 1, y + breath, 3, 5, hairShade);

  if (eraIndex === 0) {
    px(ctx, x + 2, y - 3 + breath, 7, 2, deep);
    px(ctx, x - 1, y + 5 + breath, 2, 4, hairShade);
  } else if (eraIndex === 1) {
    px(ctx, x + 1, y - 3 + breath, 9, 2, deep);
    px(ctx, x + 9, y - 2 + breath, 3, 1, outline);
  } else if (eraIndex === 2) {
    px(ctx, x - 1, y - 2 + breath, 14, 2, isBlue ? '#c99e63' : '#4a5568');
    px(ctx, x + 2, y - 4 + breath, 8, 2, isBlue ? '#a67a3d' : '#64748b');
  } else if (eraIndex === 3) {
    if (isBlue) {
      px(ctx, x - 2, y - 2 + breath, 16, 2, '#e6b85c');
      px(ctx, x + 2, y - 4 + breath, 8, 2, '#c99238');
    } else {
      px(ctx, x + 1, y - 3 + breath, 9, 2, '#731919');
      px(ctx, x + 5, y - 3 + breath, 3, 1, '#ffd859');
    }
  } else if (eraIndex === 4) {
    px(ctx, x + 8, y + 1 + breath, 2, 1, '#e0f2fe');
  } else if (eraIndex === 5) {
    if (!isBlue) {
      px(ctx, x, y - 4 + breath, 11, 3, '#facc15');
      px(ctx, x + 9, y - 2 + breath, 3, 1, '#eab308');
    } else {
      px(ctx, x + 2, y - 3 + breath, 7, 2, '#2884bf');
    }
  } else {
    px(ctx, x + 1, y - 1 + breath, 9, 1, trim);
    px(ctx, x + 8, y + 1 + breath, 2, 1, '#5eead4');
  }

  // Iconic Metal Slug headband + twin fluttering bandana tails trailing in the sunrise wind!
  px(ctx, x + 1, y - 1 + breath, 9, 2, bright);
  px(ctx, x - 4, y - 1 + breath + scarfWave1, 5, 2, bright);
  px(ctx, x - 8, y + breath + scarfWave2, 5, 2, main);
  px(ctx, x - 10, y + 1 + breath + scarfWave2, 3, 1, trim);
}

/**
 * Draws a shimmering pixel-art transmutation aura wrapping both protagonists when morphing eras.
 */
function drawTransmutationAura(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  pulse: number,
  sparkColor: string,
  time: number
): void {
  if (pulse <= 0.02) return;
  ctx.save();

  // Delicate vertical shimmer threads wrapping each hero's silhouette (no boxy rectangle!)
  const heroCenters = [centerX - 13, centerX + 11];
  for (let h = 0; h < heroCenters.length; h++) {
    const hx = heroCenters[h];
    const tint = h === 0 ? '#56c7ff' : '#ff6b57';
    ctx.globalAlpha = pulse * 0.22;
    px(ctx, hx - 5, baseY - 2, 10, 22, tint);
    ctx.globalAlpha = pulse * 0.32;
    px(ctx, hx - 2, baseY - 6, 4, 26, '#fff8d6');
    // Subtle vertical light scan bar sweeping upward as attire morphs
    const scanY = baseY + 18 - Math.floor(((time * 38) % 24));
    ctx.globalAlpha = pulse * 0.65;
    px(ctx, hx - 6, scanY, 12, 1, '#fffdf0');
  }

  // Rising sparkling pixel motes (azure + crimson + gold) drifting organically skyward
  const palette = ['#56c7ff', '#ff6b57', '#ffe885', sparkColor, '#ffffff'];
  ctx.globalAlpha = Math.min(1, pulse * 0.95);
  for (let i = 0; i < 20; i++) {
    const drift = Math.round(Math.sin(time * 4 + i * 1.3) * 3);
    const pxX = centerX - 24 + ((i * 19) % 48) + drift;
    const rise = (time * 32 + i * 11) % 36;
    const pxY = baseY + 20 - rise;
    px(ctx, pxX, pxY, i % 4 === 0 ? 2 : 1, 1, palette[i % palette.length]);
  }
  ctx.restore();
}

/**
 * Pixel-art Bayer ordered dissipation into the deep dark obsidian backdrop (#0b0914),
 * with ascending embers drifting softly into darkness.
 */
function drawDarkDissipation(
  ctx: CanvasRenderingContext2D,
  dissipateProgress: number,
  time: number
): void {
  if (dissipateProgress <= 0.001) return;

  // Fast ordered Bayer pixel erosion into #0b0914 using cached 8x8 CanvasPattern (6 bands = 6 draw calls!)
  const darkHex = '#0b0914';
  if (dissipateProgress >= 0.995) {
    px(ctx, 0, 0, ENDING_CANVAS_W, ENDING_CANVAS_H, darkHex);
  } else {
    const bandCount = 6;
    const bandH = Math.ceil(ENDING_CANVAS_H / bandCount);
    for (let b = 0; b < bandCount; b++) {
      const y = b * bandH;
      const verticalBias = (1 - b / bandCount) * 0.24;
      const localP = Math.max(0, Math.min(1, dissipateProgress * 1.18 - 0.08 + verticalBias));
      const level = Math.round(localP * 16);
      if (level >= 16) {
        px(ctx, 0, y, ENDING_CANVAS_W, bandH, darkHex);
      } else if (level > 0) {
        const pat = getDissolvePattern(ctx, level);
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(0, y, ENDING_CANVAS_W, bandH);
        } else {
          ctx.save();
          ctx.globalAlpha = localP;
          px(ctx, 0, y, ENDING_CANVAS_W, bandH, darkHex);
          ctx.restore();
        }
      }
    }
  }

  // Dissolving light motes rising from the fading protagonists & sun into the dark sky
  const sparkAlpha = Math.sin(Math.min(1, dissipateProgress) * Math.PI);
  if (sparkAlpha > 0.03) {
    ctx.save();
    ctx.globalAlpha = sparkAlpha * 0.9;
    const sparkCols = ['#56c7ff', '#f25749', '#ffe596', '#fffaf0'];
    for (let i = 0; i < 28; i++) {
      const sx = 24 + ((i * 39 + Math.floor(Math.sin(i * 3.1) * 18)) % (ENDING_CANVAS_W - 48));
      const sy = 154 - (((dissipateProgress * 110 + i * 19 + time * 8) % 146));
      px(ctx, sx, sy, i % 5 === 0 ? 2 : 1, 1, sparkCols[i % sparkCols.length]);
    }
    ctx.restore();
  }
}

/**
 * Renders subtle twinkling stars on the dark obsidian canvas during the "Obrigado por jogar" screen.
 */
function drawThankYouBackdropStars(
  ctx: CanvasRenderingContext2D,
  opacity: number,
  time: number
): void {
  px(ctx, 0, 0, ENDING_CANVAS_W, ENDING_CANVAS_H, '#0b0914');
  if (opacity <= 0.01) return;
  ctx.save();
  for (let i = 0; i < 36; i++) {
    const sx = (i * 59 + 13) % ENDING_CANVAS_W;
    const sy = (i * 31 + 11) % ENDING_CANVAS_H;
    const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(time * 1.4 + i * 2.1));
    ctx.globalAlpha = opacity * twinkle * 0.7;
    const col = i % 7 === 0 ? '#56c7ff' : i % 9 === 0 ? '#f25749' : '#ffe8a3';
    px(ctx, sx, sy, i % 6 === 0 ? 2 : 1, 1, col);
  }
  ctx.restore();
}

export function renderEndingFrame(ctx: CanvasRenderingContext2D, state: EndingFrameState): void {
  ctx.imageSmoothingEnabled = false;

  // After full dissipation, render the quiet starry obsidian backdrop behind "Obrigado por jogar"
  if (state.stage === 'thank_you' || state.stage === 'fade_to_title' || state.stage === 'done') {
    drawThankYouBackdropStars(ctx, state.thankYouOpacity, state.elapsed);
    return;
  }

  const prevEra = ENDING_ERAS[state.prevEraIndex] ?? ENDING_ERAS[0];
  const currEra = ENDING_ERAS[state.eraIndex] ?? ENDING_ERAS[0];
  const pal = blendEraColors(prevEra, currEra, state.eraBlend);

  // 1. Sunrise sky, clouds & steadily ascending pixel sun
  const { sunX } = drawSkyAndSun(ctx, pal, state.sunProgress, state.elapsed);

  // 2. Shimmering lake/sea & golden sun reflection
  drawWaterAndReflections(ctx, pal, sunX, state.sunProgress, state.elapsed);

  // 3. Distant karst peaks framing the basin
  drawKarstMountains(ctx, pal.mountainFar, pal.mountainNear);

  // 4. Era horizon silhouettes cross-dissolving smoothly
  if (state.prevEraIndex !== state.eraIndex && state.eraBlend < 0.99) {
    drawEraLandscape(ctx, state.prevEraIndex, prevEra, state.elapsed, 1 - state.eraBlend);
    drawEraLandscape(ctx, state.eraIndex, currEra, state.elapsed, state.eraBlend);
  } else {
    drawEraLandscape(ctx, state.eraIndex, currEra, state.elapsed, 1);
  }

  // 5. Foreground rocky meadow overlook
  drawOverlookCliff(ctx, pal, state.elapsed);

  // 6. Both Protagonists (Azul & Vermelho) gazing together toward the rising sun & transmuting across eras
  const heroEra = state.eraBlend < 0.45 ? state.prevEraIndex : state.eraIndex;
  const sunRim = lerpHexColor(pal.sunCore, '#ffffff', 0.35);

  if (state.transmutePulse > 0.02) {
    drawTransmutationAura(ctx, 73, 120, state.transmutePulse * 0.7, pal.accentSpark, state.elapsed);
  }

  // Protagonista Azul (Ordem Jade) on the left, Protagonista Vermelho (Ruptura Carmim) beside them
  drawProtagonist(ctx, 'blue', 54, 118, heroEra, state.elapsed, sunRim);
  drawProtagonist(ctx, 'red', 78, 118, heroEra, state.elapsed, sunRim);

  if (state.transmutePulse > 0.02) {
    drawTransmutationAura(ctx, 73, 120, state.transmutePulse, pal.accentSpark, state.elapsed);
  }

  // 7. Initial fade-in from deep night
  if (state.fadeInAlpha < 0.999) {
    ctx.save();
    ctx.globalAlpha = 1 - state.fadeInAlpha;
    px(ctx, 0, 0, ENDING_CANVAS_W, ENDING_CANVAS_H, '#0b0914');
    ctx.restore();
  }

  // 8. Pixel dissipation into dark obsidian backdrop at the close of Act VII's sunrise journey
  if (state.dissipateProgress > 0.001) {
    drawDarkDissipation(ctx, state.dissipateProgress, state.elapsed);
  }
}
