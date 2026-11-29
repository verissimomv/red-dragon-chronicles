import type { Particle, Platform, Stance } from './types';

export interface ImpactParticleSpec {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  secondaryColor?: string;
  outlineColor?: string;
  maxLife: number;
  gravity: number;
  drag?: number;
  expandRate?: number;
  kind: Particle['kind'];
}

export type CombatImpactVariant =
  | 'enemy_hit'
  | 'enemy_ko'
  | 'shield_break'
  | 'player_hurt'
  | 'boss_hit'
  | 'boss_slam'
  | 'wall_break'
  | 'weapon_swing';

export interface CombatImpactOptions {
  accentColor?: string;
  dir?: 1 | -1;
  heavy?: boolean;
}

export interface SurfaceImpactPalette {
  dust: string;
  accent: string;
  outline: string;
}

/**
 * Returns Wind Waker / Minish Cap cel-shaded dust & pebble colors tuned to each ground surface.
 */
export function getSurfaceImpactColors(surfaceKind?: Platform['kind'] | null): SurfaceImpactPalette {
  switch (surfaceKind) {
    case 'rice_terrace':
      return { dust: '#e9f5d0', accent: '#65c466', outline: '#1e3a24' };
    case 'snow_rock':
    case 'ice':
      return { dust: '#f0f9ff', accent: '#7dd3fc', outline: '#1e3a5f' };
    case 'wood_pier':
    case 'chain_bridge':
      return { dust: '#f5e4c8', accent: '#d99a5b', outline: '#3b2010' };
    case 'furnace_deck':
      return { dust: '#ffe4c4', accent: '#ff7b29', outline: '#3b150e' };
    case 'neon_deck':
    case 'maglev_train':
      return { dust: '#d8f8ff', accent: '#38bdf8', outline: '#142442' };
    case 'blue_ether':
      return { dust: '#cffafe', accent: '#5eead4', outline: '#0e3b5c' };
    case 'stone_wall':
    case 'red_brick':
    case 'breakable_wall':
    case 'solid':
    default:
      return { dust: '#f1ebe0', accent: '#d6c3a5', outline: '#2a2233' };
  }
}

/**
 * Signature multi-layered Minish Cap / Wind Waker particle burst when toggling
 * between Ordem Jade (blue) and Ruptura Carmim (red).
 *
 * Composition:
 *  - 2 concentric crisp expanding shockwave rings (outer primary + inner radiant rim)
 *  - 8 symmetrical 4-point star sparkles snapping radially outward with quick drag
 *  - 6 rising/diagonal geometric elemental diamonds
 *  - 4 horizontal Wind Waker cel-smoke swirls for tactile comic weight
 */
export function createStanceSwitchBurst(
  cx: number,
  cy: number,
  nextStance: Stance
): ImpactParticleSpec[] {
  const isBlue = nextStance === 'blue';
  const primary = isBlue ? '#29b6f6' : '#f03e3e';
  const secondary = isBlue ? '#a5f3fc' : '#ffe066';
  const gemColor = isBlue ? '#2dd4bf' : '#ff7b29';
  const smokeColor = isBlue ? '#e0f7ff' : '#fff0db';
  const outline = isBlue ? '#12264a' : '#3d0e16';

  const specs: ImpactParticleSpec[] = [];

  // 1. Primary outer expanding cel-shaded shockwave ring
  specs.push({
    x: cx,
    y: cy,
    vx: 0,
    vy: 0,
    size: 12,
    color: primary,
    secondaryColor: '#ffffff',
    outlineColor: outline,
    maxLife: 0.34,
    gravity: 0,
    expandRate: 155,
    kind: 'ring',
  });

  // 2. Inner contrasting geometric burst ring (tighter & snappier)
  specs.push({
    x: cx,
    y: cy,
    vx: 0,
    vy: 0,
    size: 7,
    color: secondary,
    secondaryColor: '#ffffff',
    outlineColor: outline,
    maxLife: 0.24,
    gravity: 0,
    expandRate: 112,
    kind: 'ring',
  });

  // 3. 8-point symmetrical radial star-sparkle ring (alternating speed & tone)
  const starCount = 8;
  for (let i = 0; i < starCount; i++) {
    const angle = (i / starCount) * Math.PI * 2 + (isBlue ? 0 : Math.PI / 8);
    const fast = i % 2 === 0;
    const speed = fast ? 245 : 170;
    specs.push({
      x: cx + Math.cos(angle) * 8,
      y: cy + Math.sin(angle) * 8,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 18,
      size: fast ? 7 : 5,
      color: fast ? secondary : primary,
      secondaryColor: '#ffffff',
      outlineColor: outline,
      maxLife: fast ? 0.42 : 0.34,
      gravity: 40,
      drag: 3.6,
      kind: 'spark',
    });
  }

  // 4. 6 crisp geometric elemental diamonds fanning outward & slightly upward
  const diamondAngles = [-2.6, -2.05, -1.05, -0.55, 0.32, 2.82];
  for (let i = 0; i < diamondAngles.length; i++) {
    const angle = diamondAngles[i];
    const speed = 135 + (i % 2) * 55;
    specs.push({
      x: cx + Math.cos(angle) * 6,
      y: cy + Math.sin(angle) * 6,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 35,
      size: i % 2 === 0 ? 8 : 6,
      color: i % 2 === 0 ? gemColor : primary,
      secondaryColor: secondary,
      outlineColor: outline,
      maxLife: 0.46,
      gravity: 160,
      drag: 2.2,
      kind: 'diamond',
    });
  }

  // 5. 4 crisp Wind Waker cel-smoke puffs kicking symmetrically outward
  const smokeOffsets: Array<[number, number, number, number]> = [
    [-12, 8, -110, -28],
    [12, 8, 110, -28],
    [-8, -10, -78, -68],
    [8, -10, 78, -68],
  ];
  for (const [ox, oy, vx, vy] of smokeOffsets) {
    specs.push({
      x: cx + ox,
      y: cy + oy,
      vx,
      vy,
      size: 9,
      color: smokeColor,
      secondaryColor: secondary,
      outlineColor: outline,
      maxLife: 0.36,
      gravity: -20,
      drag: 4.5,
      kind: 'smoke',
    });
  }

  return specs;
}

/**
 * Directional Wind Waker landing dust puffs & surface-tinted debris scaled cleanly to fall velocity.
 */
export function createLandingImpactBurst(
  footX: number,
  footY: number,
  fallSpeed: number,
  surfaceKind?: Platform['kind'] | null
): ImpactParticleSpec[] {
  const clampedSpeed = Math.max(0, Number.isFinite(fallSpeed) ? fallSpeed : 0);
  const intensity = Math.max(0, Math.min(1, (clampedSpeed - 110) / 560));
  const pal = getSurfaceImpactColors(surfaceKind);
  const specs: ImpactParticleSpec[] = [];

  // Pairs of lateral left/right Wind Waker dust puffs hugging the ground
  const puffPairs = intensity > 0.65 ? 3 : intensity > 0.25 ? 2 : 1;
  for (let i = 0; i < puffPairs; i++) {
    const spread = 1 + i * 0.48;
    const vxMag = (78 + intensity * 95) * spread;
    const vyLift = -(26 + intensity * 38 + i * 10);
    const sz = Math.round(7 + intensity * 4 - i);

    for (const side of [-1, 1] as const) {
      specs.push({
        x: footX + side * (6 + i * 5),
        y: footY - 3,
        vx: side * vxMag,
        vy: vyLift,
        size: Math.max(5, sz),
        color: pal.dust,
        secondaryColor: '#ffffff',
        outlineColor: pal.outline,
        maxLife: 0.32 + intensity * 0.14,
        gravity: -15,
        drag: 5.2,
        kind: 'smoke',
      });
    }
  }

  // Surface-tinted geometric pebbles / grass / ice / energy specks bouncing up & out
  const speckCount = intensity > 0.55 ? 6 : intensity > 0.2 ? 4 : 2;
  for (let i = 0; i < speckCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tier = Math.floor(i / 2);
    const vx = side * (65 + tier * 52 + intensity * 60);
    const vy = -(95 + tier * 42 + intensity * 90);
    const isEnergySurface =
      surfaceKind === 'neon_deck' || surfaceKind === 'maglev_train' || surfaceKind === 'blue_ether';
    specs.push({
      x: footX + side * (4 + tier * 4),
      y: footY - 4,
      vx,
      vy,
      size: 4 + (tier === 0 ? 1 : 0),
      color: i % 3 === 0 ? '#ffffff' : pal.accent,
      secondaryColor: '#ffffff',
      outlineColor: pal.outline,
      maxLife: 0.28 + intensity * 0.14,
      gravity: isEnergySurface ? 140 : 480,
      drag: 1.8,
      kind: isEnergySurface ? 'spark' : 'shard',
    });
  }

  // Heavy landing adds a crisp expanding ground shockwave ring
  if (intensity >= 0.45) {
    specs.push({
      x: footX,
      y: footY - 2,
      vx: 0,
      vy: 0,
      size: 8,
      color: pal.accent,
      secondaryColor: '#ffffff',
      outlineColor: pal.outline,
      maxLife: 0.24,
      gravity: 0,
      expandRate: 120 + intensity * 45,
      kind: 'ring',
    });
  }

  return specs;
}

/**
 * Stylized Minish Cap / Wind Waker combat impact particle bursts for hits, KOs,
 * shield shatters, player damage, boss hits/slams, wall breaks, and weapon swings.
 */
export function createCombatImpactBurst(
  cx: number,
  cy: number,
  variant: CombatImpactVariant,
  options: CombatImpactOptions = {}
): ImpactParticleSpec[] {
  const dir = options.dir ?? 1;
  const specs: ImpactParticleSpec[] = [];

  if (variant === 'enemy_hit') {
    const col = options.accentColor ?? '#ffd43b';
    const outline = '#2d1414';
    specs.push({
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      size: 8,
      color: col,
      secondaryColor: '#fffdf0',
      outlineColor: outline,
      maxLife: 0.22,
      gravity: 0,
      expandRate: 135,
      kind: 'ring',
    });
    // 3 directional slash streaks shooting along impact vector
    for (const dy of [-0.45, 0, 0.45]) {
      specs.push({
        x: cx,
        y: cy,
        vx: dir * (240 + Math.abs(dy) * 70),
        vy: dy * 190 - 20,
        size: 8,
        color: '#fff9db',
        secondaryColor: col,
        outlineColor: outline,
        maxLife: 0.2,
        gravity: 40,
        drag: 4.5,
        kind: 'slash',
      });
    }
    // 6 crisp star impact sparks
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + 0.3;
      const spd = 120 + (i % 2) * 85;
      specs.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd + dir * 45,
        vy: Math.sin(angle) * spd - 35,
        size: i % 2 === 0 ? 6 : 4,
        color: i % 2 === 0 ? col : '#ff8787',
        secondaryColor: '#ffffff',
        outlineColor: outline,
        maxLife: 0.3,
        gravity: 260,
        drag: 2.2,
        kind: 'spark',
      });
    }
    return specs;
  }

  if (variant === 'enemy_ko') {
    // Classic Wind Waker enemy-defeat billowy cel-smoke cloud + star explosion!
    const col = options.accentColor ?? '#ffe066';
    const outline = '#261430';
    specs.push({
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      size: 12,
      color: col,
      secondaryColor: '#ffffff',
      outlineColor: outline,
      maxLife: 0.32,
      gravity: 0,
      expandRate: 165,
      kind: 'ring',
    });
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      specs.push({
        x: cx + Math.cos(angle) * 6,
        y: cy + Math.sin(angle) * 6,
        vx: Math.cos(angle) * 115,
        vy: Math.sin(angle) * 95 - 24,
        size: 11,
        color: i % 2 === 0 ? '#fff4e6' : '#e5d4ff',
        secondaryColor: '#ffffff',
        outlineColor: outline,
        maxLife: 0.48,
        gravity: -25,
        drag: 3.8,
        kind: 'smoke',
      });
    }
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.2;
      const spd = 165 + (i % 2) * 80;
      specs.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 45,
        size: i % 2 === 0 ? 7 : 5,
        color: i % 2 === 0 ? col : '#ff6b6b',
        secondaryColor: '#ffffff',
        outlineColor: outline,
        maxLife: 0.4,
        gravity: 240,
        drag: 2.0,
        kind: 'spark',
      });
    }
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      specs.push({
        x: cx,
        y: cy,
        vx: side * (95 + i * 28),
        vy: -(160 + i * 32),
        size: 6,
        color: '#ff922b',
        secondaryColor: '#fff9db',
        outlineColor: outline,
        maxLife: 0.44,
        gravity: 520,
        kind: 'diamond',
      });
    }
    return specs;
  }

  if (variant === 'shield_break') {
    const col = options.accentColor ?? '#f03e3e';
    const outline = '#380e14';
    specs.push({
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      size: 10,
      color: col,
      secondaryColor: '#ffe066',
      outlineColor: outline,
      maxLife: 0.3,
      gravity: 0,
      expandRate: 185,
      kind: 'ring',
    });
    specs.push({
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      size: 6,
      color: '#ffe066',
      secondaryColor: '#ffffff',
      outlineColor: outline,
      maxLife: 0.22,
      gravity: 0,
      expandRate: 130,
      kind: 'ring',
    });
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const spd = 160 + (i % 2) * 95;
      specs.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 65,
        size: i % 2 === 0 ? 8 : 6,
        color: i % 2 === 0 ? col : '#ffd43b',
        secondaryColor: '#fff9db',
        outlineColor: outline,
        maxLife: 0.46,
        gravity: 480,
        kind: i % 2 === 0 ? 'diamond' : 'shard',
      });
    }
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + 0.25;
      specs.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * 230,
        vy: Math.sin(angle) * 230,
        size: 6,
        color: '#fff3bf',
        secondaryColor: '#ffffff',
        outlineColor: outline,
        maxLife: 0.3,
        gravity: 80,
        drag: 3.4,
        kind: 'spark',
      });
    }
    return specs;
  }

  if (variant === 'player_hurt') {
    const outline = '#3d0e16';
    specs.push({
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      size: 10,
      color: '#ff5252',
      secondaryColor: '#fff5f5',
      outlineColor: outline,
      maxLife: 0.28,
      gravity: 0,
      expandRate: 160,
      kind: 'ring',
    });
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const spd = 140 + (i % 2) * 85;
      specs.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 30,
        size: i % 2 === 0 ? 6 : 5,
        color: i % 2 === 0 ? '#ff6b6b' : '#ffe066',
        secondaryColor: '#ffffff',
        outlineColor: outline,
        maxLife: 0.34,
        gravity: 220,
        drag: 2.6,
        kind: 'spark',
      });
    }
    for (const side of [-1, 1] as const) {
      specs.push({
        x: cx + side * 8,
        y: cy + 4,
        vx: side * 95,
        vy: -45,
        size: 9,
        color: '#ffe3e3',
        secondaryColor: '#ffffff',
        outlineColor: outline,
        maxLife: 0.36,
        gravity: -10,
        drag: 4.0,
        kind: 'smoke',
      });
    }
    return specs;
  }

  if (variant === 'boss_hit') {
    const col = options.accentColor ?? '#ffd43b';
    const heavy = Boolean(options.heavy);
    const outline = '#24132e';
    specs.push({
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      size: heavy ? 14 : 10,
      color: col,
      secondaryColor: '#ffffff',
      outlineColor: outline,
      maxLife: heavy ? 0.36 : 0.26,
      gravity: 0,
      expandRate: heavy ? 195 : 155,
      kind: 'ring',
    });
    const count = heavy ? 12 : 8;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const spd = (heavy ? 210 : 155) + (i % 3) * 55;
      specs.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 35,
        size: i % 2 === 0 ? 7 : 5,
        color: i % 2 === 0 ? col : '#fff3bf',
        secondaryColor: '#ffffff',
        outlineColor: outline,
        maxLife: 0.38,
        gravity: 210,
        drag: 2.2,
        kind: i % 3 === 0 ? 'diamond' : 'spark',
      });
    }
    for (let i = 0; i < (heavy ? 5 : 3); i++) {
      const angle = (i / (heavy ? 5 : 3)) * Math.PI * 2 + 0.5;
      specs.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * 260,
        vy: Math.sin(angle) * 260,
        size: 9,
        color: '#ffffff',
        secondaryColor: col,
        outlineColor: outline,
        maxLife: 0.22,
        gravity: 0,
        drag: 4.2,
        kind: 'slash',
      });
    }
    return specs;
  }

  if (variant === 'boss_slam') {
    const col = options.accentColor ?? '#ff922b';
    const outline = '#2b1610';
    specs.push({
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      size: 14,
      color: col,
      secondaryColor: '#fff9db',
      outlineColor: outline,
      maxLife: 0.34,
      gravity: 0,
      expandRate: 210,
      kind: 'ring',
    });
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      specs.push({
        x: cx + side * (16 + tier * 14),
        y: cy - 4,
        vx: side * (135 + tier * 65),
        vy: -(45 + tier * 24),
        size: 11 - tier,
        color: '#f8ebd8',
        secondaryColor: '#ffffff',
        outlineColor: outline,
        maxLife: 0.48,
        gravity: -15,
        drag: 3.8,
        kind: 'smoke',
      });
    }
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      specs.push({
        x: cx + side * (8 + tier * 10),
        y: cy - 6,
        vx: side * (110 + tier * 48),
        vy: -(165 + (i % 3) * 65),
        size: 6,
        color: i % 2 === 0 ? col : '#ffd43b',
        secondaryColor: '#ffffff',
        outlineColor: outline,
        maxLife: 0.45,
        gravity: 540,
        kind: i % 2 === 0 ? 'shard' : 'spark',
      });
    }
    return specs;
  }

  if (variant === 'wall_break') {
    const col = options.accentColor ?? '#ef4444';
    const outline = '#2e1214';
    specs.push({
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      size: 14,
      color: '#ffe066',
      secondaryColor: '#ffffff',
      outlineColor: outline,
      maxLife: 0.3,
      gravity: 0,
      expandRate: 185,
      kind: 'ring',
    });
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const spd = 120 + (i % 3) * 75;
      specs.push({
        x: cx + Math.cos(angle) * 8,
        y: cy + Math.sin(angle) * 8,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 95,
        size: i % 2 === 0 ? 8 : 6,
        color: i % 3 === 0 ? '#ffd43b' : col,
        secondaryColor: '#fff3bf',
        outlineColor: outline,
        maxLife: 0.52,
        gravity: 580,
        kind: 'shard',
      });
    }
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + 0.3;
      specs.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * 105,
        vy: Math.sin(angle) * 85 - 20,
        size: 10,
        color: '#f5e6d8',
        secondaryColor: '#ffffff',
        outlineColor: outline,
        maxLife: 0.42,
        gravity: -20,
        drag: 4.0,
        kind: 'smoke',
      });
    }
    return specs;
  }

  // 'weapon_swing'
  const col = options.accentColor ?? '#ffd859';
  const outline = '#241630';
  for (let i = 0; i < 3; i++) {
    const spread = (i - 1) * 0.45;
    specs.push({
      x: cx + dir * 10,
      y: cy + (i - 1) * 8,
      vx: dir * (210 + i * 30),
      vy: spread * 140,
      size: 7,
      color: '#fffdf0',
      secondaryColor: col,
      outlineColor: outline,
      maxLife: 0.18,
      gravity: 20,
      drag: 5.0,
      kind: 'slash',
    });
  }
  for (let i = 0; i < 5; i++) {
    const spread = (i - 2) * 0.32;
    specs.push({
      x: cx + dir * 14,
      y: cy + (i - 2) * 6,
      vx: dir * (135 + (i % 2) * 65),
      vy: spread * 120 - 20,
      size: i % 2 === 0 ? 6 : 4,
      color: i % 2 === 0 ? col : '#ffffff',
      secondaryColor: '#ffffff',
      outlineColor: outline,
      maxLife: 0.28,
      gravity: 110,
      drag: 3.0,
      kind: 'spark',
    });
  }
  return specs;
}
