import type { PlayerState, Stance } from './types';

/**
 * True Chibi (28x28 logical pixel grid, 2 canvas units per logical px = 56x56 world px)
 * anatomy proportions:
 * - Head: 13px (46.4% ≈ 45%) — wide expressive young Chinese hero head, crisp eyes & bandana
 * - Torso & Backpack: 8px (28.6% ≈ 30%) — compact wide martial vest, belt & explorer pack
 * - Legs & Boots: 7px (25.0%) — short sturdy chibi legs with BOTH boots facing strictly forward (+X)
 */
export const CHIBI_PROPORTIONS = {
  totalHeightPx: 28,
  headHeightPx: 13,
  torsoHeightPx: 8,
  legsHeightPx: 7,
  logicalPixelUnit: 2,
  hipCenterX: 0,
  hipTopY: -7,
} as const;

export interface ChibiLegState {
  /** Foot X offset in logical pixels relative to central hip anchor (0) */
  readonly footX: number;
  /** Vertical elevation above ground line y=0 in logical pixels (0 = planted flat on hitbox bottom) */
  readonly liftY: number;
  /** Toe direction in local hero space: ALWAYS +1 (facing right, mirrored once by player.facing) */
  readonly toeDir: 1;
}

export interface ChibiPoseKinematics {
  readonly walkFrame: 0 | 1 | 2 | 3 | 4;
  readonly bodyBobY: number;
  readonly headBreathY: number;
  readonly armSwingX: number;
  readonly armRaised: boolean;
  readonly attacking: boolean;
  readonly dashing: boolean;
  readonly hurting: boolean;
  readonly airborne: boolean;
  readonly frontLeg: ChibiLegState;
  readonly backLeg: ChibiLegState;
}

export interface ChibiPalette {
  readonly outline: string;
  readonly skinHi: string;
  readonly skinMid: string;
  readonly skinShade: string;
  readonly eyeWhite: string;
  readonly hairHi: string;
  readonly hairMid: string;
  readonly hairDark: string;
  readonly bandanaHi: string;
  readonly bandanaMid: string;
  readonly bandanaDark: string;
  readonly vestHi: string;
  readonly vestMid: string;
  readonly vestDark: string;
  readonly collar: string;
  readonly packHi: string;
  readonly packMid: string;
  readonly packDark: string;
  readonly belt: string;
  readonly buckle: string;
  // Foreground leg & boot tones
  readonly frontPantHi: string;
  readonly frontPantMid: string;
  readonly frontBootHi: string;
  readonly frontBootMid: string;
  // Rear leg & boot tones (~27% darker for crisp limb separation during walk crossing)
  readonly backPantHi: string;
  readonly backPantMid: string;
  readonly backBootHi: string;
  readonly backBootMid: string;
}

export const CHIBI_HERO_PALETTES: Record<Stance | 'flash', ChibiPalette> = {
  blue: {
    outline: '#1f1a14',
    skinHi: '#ffecd1',
    skinMid: '#f2c69c',
    skinShade: '#cf9266',
    eyeWhite: '#fffdf4',
    hairHi: '#5a688c',
    hairMid: '#24273d',
    hairDark: '#121321',
    bandanaHi: '#a5f3fc',
    bandanaMid: '#22b8cf',
    bandanaDark: '#0f6a8a',
    vestHi: '#74d4ff',
    vestMid: '#2684cc',
    vestDark: '#164b7d',
    collar: '#f5edd6',
    packHi: '#c9b47c',
    packMid: '#9c8652',
    packDark: '#695833',
    belt: '#5e3b20',
    buckle: '#ffd859',
    frontPantHi: '#d8c890',
    frontPantMid: '#b2a16a',
    frontBootHi: '#a67446',
    frontBootMid: '#7a512d',
    backPantHi: '#9e9066',
    backPantMid: '#7c7048',
    backBootHi: '#785230',
    backBootMid: '#54361d',
  },
  red: {
    outline: '#211912',
    skinHi: '#ffecd1',
    skinMid: '#f2c69c',
    skinShade: '#cf9266',
    eyeWhite: '#fffdf4',
    hairHi: '#5a688c',
    hairMid: '#24273d',
    hairDark: '#121321',
    bandanaHi: '#ffe066',
    bandanaMid: '#e0352b',
    bandanaDark: '#871816',
    vestHi: '#ff6e54',
    vestMid: '#cf2a24',
    vestDark: '#7a1516',
    collar: '#f5edd6',
    packHi: '#c9b47c',
    packMid: '#9c8652',
    packDark: '#695833',
    belt: '#5e3b20',
    buckle: '#ffd859',
    frontPantHi: '#d8c890',
    frontPantMid: '#b2a16a',
    frontBootHi: '#a67446',
    frontBootMid: '#7a512d',
    backPantHi: '#9e9066',
    backPantMid: '#7c7048',
    backBootHi: '#785230',
    backBootMid: '#54361d',
  },
  flash: {
    outline: '#3d2a1d',
    skinHi: '#ffffff',
    skinMid: '#fffbe6',
    skinShade: '#ffe8b0',
    eyeWhite: '#ffffff',
    hairHi: '#ffffff',
    hairMid: '#fffbe6',
    hairDark: '#ffe8b0',
    bandanaHi: '#ffffff',
    bandanaMid: '#fffbe6',
    bandanaDark: '#ffe8b0',
    vestHi: '#ffffff',
    vestMid: '#fffbe6',
    vestDark: '#ffe8b0',
    collar: '#ffffff',
    packHi: '#ffffff',
    packMid: '#fffbe6',
    packDark: '#ffe8b0',
    belt: '#ffe8b0',
    buckle: '#ffffff',
    frontPantHi: '#ffffff',
    frontPantMid: '#fffbe6',
    frontBootHi: '#fffbe6',
    frontBootMid: '#ffe8b0',
    backPantHi: '#ffe8b0',
    backPantMid: '#ffd180',
    backBootHi: '#ffe8b0',
    backBootMid: '#ffd180',
  },
};

/**
 * Pure animation state evaluator for our Chibi protagonist:
 * - Frame 0 (Idle): both feet side-by-side (2px X depth stagger), planted flat on ground (liftY=0), both pointing +X.
 * - Frames 1..4 (Running): circular/pendular step arc alternating left/right legs with 2-3px foot lift
 *   on passing phase and 1px vertical head/torso bobbing per step.
 * - Airborne / Dash / Attack: cohesive grounded or tucked poses with BOTH boots always facing +X.
 */
export function computeChibiPoseKinematics(
  player: Pick<
    PlayerState,
    'vx' | 'vy' | 'grounded' | 'walkFrame' | 'dashTimer' | 'attackTimer' | 'weaponAnimTimer' | 'hitFlash'
  >,
  time: number
): ChibiPoseKinematics {
  const hurting = player.hitFlash > 0;
  const dashing = player.dashTimer > 0;
  const attacking = Math.max(player.attackTimer, player.weaponAnimTimer) > 0;
  const airborne = !player.grounded;

  // Frame 0 when idle or airborne; Frames 1..4 when moving on ground
  const movingOnGround = player.grounded && Math.abs(player.vx) > 0.1;
  const rawFrame = movingOnGround ? player.walkFrame : 0;
  const walkFrame: 0 | 1 | 2 | 3 | 4 =
    rawFrame === 1 || rawFrame === 2 || rawFrame === 3 || rawFrame === 4 ? rawFrame : 0;

  if (hurting) {
    return {
      walkFrame: 0,
      bodyBobY: 0,
      headBreathY: 0,
      armSwingX: -2,
      armRaised: true,
      attacking: false,
      dashing: false,
      hurting: true,
      airborne,
      frontLeg: { footX: 2, liftY: airborne ? 2 : 0, toeDir: 1 },
      backLeg: { footX: -2, liftY: airborne ? 1 : 0, toeDir: 1 },
    };
  }

  if (dashing) {
    return {
      walkFrame: 0,
      bodyBobY: 1,
      headBreathY: 0,
      armSwingX: 3,
      armRaised: false,
      attacking: false,
      dashing: true,
      hurting: false,
      airborne,
      frontLeg: { footX: 3, liftY: airborne ? 2 : 1, toeDir: 1 },
      backLeg: { footX: -3, liftY: airborne ? 1 : 0, toeDir: 1 },
    };
  }

  if (attacking) {
    return {
      walkFrame: 0,
      bodyBobY: 1,
      headBreathY: 0,
      armSwingX: 4,
      armRaised: true,
      attacking: true,
      dashing: false,
      hurting: false,
      airborne,
      frontLeg: { footX: 2, liftY: airborne ? 2 : 0, toeDir: 1 },
      backLeg: { footX: -2, liftY: airborne ? 2 : 0, toeDir: 1 },
    };
  }

  if (airborne) {
    const rising = player.vy < 40;
    return {
      walkFrame: 0,
      bodyBobY: rising ? -1 : 0,
      headBreathY: 0,
      armSwingX: rising ? 2 : -1,
      armRaised: rising,
      attacking: false,
      dashing: false,
      hurting: false,
      airborne: true,
      frontLeg: { footX: 2, liftY: rising ? 3 : 1, toeDir: 1 },
      backLeg: { footX: -1, liftY: rising ? 2 : 2, toeDir: 1 },
    };
  }

  // Circular / Pendular 4-Frame Walk/Run Cycle (Frames 1..4)
  switch (walkFrame) {
    case 1:
      // Contact A: Front bright leg planted forward on ground, Back dark leg pushing behind (1px heel lift)
      return {
        walkFrame: 1,
        bodyBobY: 0,
        headBreathY: 0,
        armSwingX: -2,
        armRaised: false,
        attacking: false,
        dashing: false,
        hurting: false,
        airborne: false,
        frontLeg: { footX: 3, liftY: 0, toeDir: 1 },
        backLeg: { footX: -3, liftY: 1, toeDir: 1 },
      };
    case 2:
      // Passing A: Front leg supporting directly under hip, Back leg arcing forward lifted 3px + 1px body bob!
      return {
        walkFrame: 2,
        bodyBobY: 1,
        headBreathY: 0,
        armSwingX: 0,
        armRaised: false,
        attacking: false,
        dashing: false,
        hurting: false,
        airborne: false,
        frontLeg: { footX: -1, liftY: 0, toeDir: 1 },
        backLeg: { footX: 2, liftY: 3, toeDir: 1 },
      };
    case 3:
      // Contact B (mirrored): Back dark leg planted forward on ground, Front bright leg pushing behind (1px lift)
      return {
        walkFrame: 3,
        bodyBobY: 0,
        headBreathY: 0,
        armSwingX: 2,
        armRaised: false,
        attacking: false,
        dashing: false,
        hurting: false,
        airborne: false,
        frontLeg: { footX: -3, liftY: 1, toeDir: 1 },
        backLeg: { footX: 3, liftY: 0, toeDir: 1 },
      };
    case 4:
      // Passing B: Back leg supporting directly under hip, Front leg arcing forward lifted 3px + 1px body bob!
      return {
        walkFrame: 4,
        bodyBobY: 1,
        headBreathY: 0,
        armSwingX: 0,
        armRaised: false,
        attacking: false,
        dashing: false,
        hurting: false,
        airborne: false,
        frontLeg: { footX: 2, liftY: 3, toeDir: 1 },
        backLeg: { footX: -1, liftY: 0, toeDir: 1 },
      };
    default: {
      // Frame 0 (Idle): Both feet side-by-side (3px X stagger for clean 3/4 depth), planted flat on y=0, both pointing +X!
      const breath = Math.sin(time * 4.2) > 0.25 ? 1 : 0;
      return {
        walkFrame: 0,
        bodyBobY: 0,
        headBreathY: breath,
        armSwingX: 0,
        armRaised: false,
        attacking: false,
        dashing: false,
        hurting: false,
        airborne: false,
        frontLeg: { footX: -2, liftY: 0, toeDir: 1 },
        backLeg: { footX: 1, liftY: 0, toeDir: 1 },
      };
    }
  }
}

/**
 * Helper to draw an integer-snapped logical pixel rectangle inside the single-flipped character container.
 * 1 logical pixel = `u` (2) canvas units; y=0 is exact hitbox ground line (`player.y + player.h`).
 */
function pRect(
  ctx: CanvasRenderingContext2D,
  lx: number,
  ly: number,
  lw: number,
  lh: number,
  color: string,
  u = CHIBI_PROPORTIONS.logicalPixelUnit
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(lx) * u, Math.round(ly) * u, Math.round(lw) * u, Math.round(lh) * u);
}

/**
 * Draws a single short, sturdy Chibi leg + RIGHT-FACING boot anchored cleanly under the hip center.
 * Both front and rear legs share this exact right-facing boot geometry (flat heel on left [fx-2],
 * distinct forward toe cap protruding right [fx+1..+2]), eliminating any backward-pointing boot or "V" splay!
 */
function drawRightFacingChibiLeg(
  ctx: CanvasRenderingContext2D,
  leg: ChibiLegState,
  hipTopY: number,
  pantHi: string,
  pantMid: string,
  bootHi: string,
  bootMid: string,
  outline: string
): void {
  const footBottomY = -leg.liftY; // y=0 touches exact ground baseline
  const fx = leg.footX;
  const hipX = Math.round(fx * 0.4); // Anchor thigh smoothly under central waist without horizontal break!
  const thighTopY = hipTopY;
  const bootTopY = footBottomY - 3; // 3px tall sturdy chibi boot
  const thighH = Math.max(2, bootTopY - thighTopY + 1);

  // 1. Short Chibi thigh / trouser column (4px wide incl. 1px outer outline, tapering cleanly into ankle)
  pRect(ctx, hipX - 2, thighTopY, 4, Math.min(2, thighH), outline);
  pRect(ctx, hipX - 1, thighTopY, 1, Math.min(2, thighH), pantMid);
  pRect(ctx, hipX, thighTopY, 1, Math.min(2, thighH), pantHi);

  const shinY = thighTopY + 1;
  const shinH = Math.max(2, bootTopY - shinY + 1);
  pRect(ctx, fx - 2, shinY, 4, shinH, outline);
  pRect(ctx, fx - 1, shinY, 1, shinH, pantMid);
  pRect(ctx, fx, shinY, 1, shinH, pantHi);

  // 2. Right-Facing Chibi Boot (flat vertical heel at fx-2, rounded protruding forward toe cap at fx+1..+2!)
  pRect(ctx, fx - 2, bootTopY, 4, 3, outline); // ankle & flat left heel
  pRect(ctx, fx - 2, footBottomY - 2, 5, 2, outline); // forward-pointing boot sole & toe silhouette (+X!)
  // Inner boot shading (darker heel on left, bright toe cap protruding right)
  pRect(ctx, fx - 1, bootTopY, 1, 2, bootMid);
  pRect(ctx, fx, bootTopY, 1, 2, bootHi);
  pRect(ctx, fx + 1, footBottomY - 2, 1, 1, bootHi); // unmistakable right-pointing boot toe!
}

/**
 * Renders our Chibi Young Chinese Hero (Lin) inside ONE SINGLE horizontal-flip container
 * (`ctx.translate(cx, bottomY); ctx.scale(facing * sx, sy);`), oriented facing RIGHT (+X) by default.
 * All body parts (head, bandana, backpack, torso, arms, seamless pelvis, 25%-darker rear leg & boot,
 * bright front leg & boot) flip cohesively together with zero waist seam and exact ground alignment!
 */
export function drawChibiHeroBody(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  time: number,
  paletteOverride?: Stance | 'flash'
): ChibiPoseKinematics {
  const pal = CHIBI_HERO_PALETTES[paletteOverride ?? (player.hitFlash > 0 ? 'flash' : player.stance)];
  const pose = computeChibiPoseKinematics(player, time);
  const bob = pose.bodyBobY;
  const headY = -28 + bob + pose.headBreathY;
  const torsoY = -15 + bob;
  const hipTopY = CHIBI_PROPORTIONS.hipTopY + bob;

  // === LAYER 1: Back Arm (subtle depth behind torso) ===
  const backArmX = 2 - Math.round(pose.armSwingX * 0.5);
  pRect(ctx, backArmX, torsoY + 2, 3, 5, pal.outline);
  pRect(ctx, backArmX + 1, torsoY + 3, 1, 2, pal.vestDark);
  pRect(ctx, backArmX + 1, torsoY + 5, 1, 1, pal.skinShade);

  // === LAYER 2: Rear Leg & Right-Facing Boot (~27% darker for crisp crossing separation) ===
  drawRightFacingChibiLeg(
    ctx,
    pose.backLeg,
    hipTopY,
    pal.backPantHi,
    pal.backPantMid,
    pal.backBootHi,
    pal.backBootMid,
    pal.outline
  );

  // === LAYER 3: Front Leg & Right-Facing Boot (foreground brightness) ===
  drawRightFacingChibiLeg(
    ctx,
    pose.frontLeg,
    hipTopY,
    pal.frontPantHi,
    pal.frontPantMid,
    pal.frontBootHi,
    pal.frontBootMid,
    pal.outline
  );

  // === LAYER 4: Seamless Hip / Pelvis Bridge (ELIMINATES any vertical or horizontal waist cut!) ===
  // Fuses upper thighs directly beneath torso center with 1px outer silhouette ONLY on left (-4) and right (+4)
  pRect(ctx, -4, hipTopY, 1, 2, pal.outline);
  pRect(ctx, 4, hipTopY, 1, 2, pal.outline);
  pRect(ctx, -3, hipTopY, 7, 2, pal.frontPantMid);
  pRect(ctx, -1, hipTopY, 5, 2, pal.frontPantHi);

  // === LAYER 5: Compact Explorer Backpack (anchored flush behind torso) ===
  pRect(ctx, -8, torsoY + 1, 5, 7, pal.outline);
  pRect(ctx, -7, torsoY + 2, 3, 5, pal.packMid);
  pRect(ctx, -7, torsoY + 2, 2, 2, pal.packHi);
  pRect(ctx, -7, torsoY + 6, 3, 1, pal.packDark);
  pRect(ctx, -6, torsoY + 4, 2, 1, pal.buckle);

  // === LAYER 6: Compact Wide Chibi Torso, Tactical Martial Vest & Waist Belt (~30% height = 8px) ===
  pRect(ctx, -4, torsoY, 9, 8, pal.outline);
  pRect(ctx, -3, torsoY + 1, 7, 6, pal.vestMid);
  pRect(ctx, -2, torsoY + 1, 5, 2, pal.vestHi);
  pRect(ctx, -3, torsoY + 5, 7, 2, pal.vestDark);
  // Crisp 1px leather belt & golden clasp sitting cleanly along torso bottom (row torsoY + 7 = -8)
  pRect(ctx, -3, torsoY + 7, 7, 1, pal.belt);
  pRect(ctx, 1, torsoY + 7, 2, 1, pal.buckle);
  // Cream martial collar V-neck at upper chest
  pRect(ctx, 0, torsoY + 1, 3, 2, pal.collar);
  pRect(ctx, 1, torsoY + 1, 1, 1, pal.skinMid);

  // === LAYER 7: Articulated Front Arm & Bandana Wrist Wrap ===
  if (pose.attacking || pose.dashing) {
    // Extended forward strike / thrust arm
    pRect(ctx, 1, torsoY + 2, 8, 4, pal.outline);
    pRect(ctx, 2, torsoY + 3, 2, 2, pal.vestHi);
    pRect(ctx, 4, torsoY + 3, 2, 2, pal.bandanaMid);
    pRect(ctx, 6, torsoY + 3, 2, 2, pal.skinHi);
  } else {
    const ax = -1 + pose.armSwingX;
    const ay = torsoY + (pose.armRaised ? 1 : 2);
    pRect(ctx, ax, ay, 4, 5, pal.outline);
    pRect(ctx, ax + 1, ay + 1, 2, 2, pal.skinMid);
    pRect(ctx, ax + 1, ay + 2, 2, 1, pal.bandanaMid); // stance wrist wrap
    pRect(ctx, ax + 1, ay + 3, 2, 1, pal.skinHi); // fist
  }

  // === LAYER 8: Wide Expressive Chibi Head (~45% height = 13px, 14px wide) ===
  // Twin animated flowing bandana tails behind head (-X)
  const tailWave = pose.dashing ? 0 : Math.round(Math.sin(time * 12 + pose.walkFrame * 1.4));
  pRect(ctx, -12, headY + 4 + tailWave, 6, 3, pal.outline);
  pRect(ctx, -11, headY + 5 + tailWave, 5, 1, pal.bandanaHi);
  pRect(ctx, -11, headY + 6 + (tailWave > 0 ? 1 : 0), 4, 2, pal.outline);
  pRect(ctx, -10, headY + 6 + (tailWave > 0 ? 1 : 0), 3, 1, pal.bandanaMid);

  // Rounded chibi cranium 1px outer silhouette (width 14px: x=-7..+6, height 13px: headY..headY+12)
  pRect(ctx, -5, headY, 10, 1, pal.outline);
  pRect(ctx, -6, headY + 1, 12, 2, pal.outline);
  pRect(ctx, -7, headY + 3, 14, 8, pal.outline);
  pRect(ctx, -6, headY + 11, 12, 2, pal.outline);
  pRect(ctx, -4, headY + 12, 9, 1, pal.outline);

  // Sleek dark young Chinese hair dome & sideburns
  pRect(ctx, -5, headY + 1, 10, 4, pal.hairMid);
  pRect(ctx, -6, headY + 3, 12, 3, pal.hairDark);
  pRect(ctx, -4, headY + 1, 6, 2, pal.hairHi); // crisp cel hair highlight
  pRect(ctx, -6, headY + 6, 3, 4, pal.hairDark); // back hair & ear sideburn

  // Highlighted Stance Bandana wrapped cleanly across forehead
  pRect(ctx, -6, headY + 4, 12, 2, pal.bandanaMid);
  pRect(ctx, -4, headY + 4, 8, 1, pal.bandanaHi);
  pRect(ctx, -6, headY + 5, 3, 1, pal.bandanaDark);

  // Warm youthful East Asian Chibi Face (wide cheeks, clear jaw, zero clutter)
  pRect(ctx, -3, headY + 6, 9, 6, pal.skinMid);
  pRect(ctx, -2, headY + 6, 8, 4, pal.skinHi);
  pRect(ctx, -3, headY + 10, 8, 2, pal.skinShade);
  pRect(ctx, -1, headY + 11, 6, 1, pal.skinMid);
  // Subtle ear detail
  pRect(ctx, -4, headY + 8, 1, 2, pal.skinShade);

  // Expressive Chibi Eyes looking strictly RIGHT (+X)
  if (pose.hurting) {
    // Wide startled eyes & open recoil mouth
    pRect(ctx, 0, headY + 7, 2, 3, pal.eyeWhite);
    pRect(ctx, 1, headY + 8, 1, 1, pal.outline);
    pRect(ctx, 4, headY + 7, 2, 3, pal.eyeWhite);
    pRect(ctx, 5, headY + 8, 1, 1, pal.outline);
    pRect(ctx, 2, headY + 11, 2, 1, '#8a1e24');
  } else {
    // Determined young hero eyebrows
    pRect(ctx, 0, headY + 6, 2, 1, pal.hairDark);
    pRect(ctx, 4, headY + 6, 2, 1, pal.hairDark);
    // Left (near) expressive eye (2x3px)
    pRect(ctx, 0, headY + 7, 2, 3, pal.outline);
    pRect(ctx, 0, headY + 7, 1, 1, pal.eyeWhite); // crisp eye sparkle
    // Right (far) expressive eye (2x3px)
    pRect(ctx, 4, headY + 7, 2, 3, pal.outline);
    pRect(ctx, 4, headY + 7, 1, 1, pal.eyeWhite); // crisp eye sparkle
    // Subtle confident mouth (or fierce battle shout when attacking)
    if (pose.attacking) {
      pRect(ctx, 2, headY + 10, 2, 2, '#8a1e24');
      pRect(ctx, 2, headY + 10, 2, 1, pal.eyeWhite);
    } else {
      pRect(ctx, 2, headY + 11, 2, 1, pal.skinShade);
    }
  }

  return pose;
}
