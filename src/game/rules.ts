import type {
  BossState,
  DifficultyMode,
  DifficultyProfile,
  Enemy,
  GovernanceModifiers,
  HeartPickup,
  InputSnapshot,
  Platform,
  PlayerState,
  Rect,
  ScrollPickup,
  Stance,
  WeaponId,
  WeaponPickup,
} from './types';
import { HISTORICAL_WEAPONS } from './weapons';

export const PHYSICS = {
  GRAVITY: 1620,
  MAX_FALL_SPEED: 780,
  MOVE_SPEED: 325,
  GROUND_ACCEL: 2450,
  GROUND_DECEL: 2650,
  ICE_ACCEL: 720,
  ICE_DECEL: 380,
  AIR_ACCEL: 1750,
  AIR_DECEL: 900,
  JUMP_VEL: -595,
  DOUBLE_JUMP_VEL: -545,
  VARIABLE_JUMP_CUT: 0.45,
  COYOTE_TIME: 0.11,
  JUMP_BUFFER_TIME: 0.12,
  DASH_SPEED: 740,
  DASH_DURATION: 0.17,
  DASH_COOLDOWN: 0.62,
  ABILITY_COOLDOWN: 0.36,
  ATTACK_DURATION: 0.22,
  INVULN_DURATION: 1.05,
  MAX_BLUE_PLATFORMS: 2,
  BLUE_PLATFORM_TTL: 8.0,
  BLUE_PLATFORM_W: 124,
  BLUE_PLATFORM_H: 18,
  MAX_DT: 0.05,
} as const;

export const DEFAULT_GOVERNANCE_MODS: GovernanceModifiers = {
  redDamageBonus: 0,
  maxHpDelta: 0,
  bluePlatformTtlMult: 1,
  scrollHealsHp: false,
  cooldownMult: 1,
  hazardSpeedMult: 1,
  soundWaveShield: false,
  revealScrolls: false,
  moveSpeedMult: 1,
  dashCooldownMult: 1,
  invulnMult: 1,
  choices: [],
};

export const DIFFICULTY_PROFILES: Record<DifficultyMode, DifficultyProfile> = {
  easy: {
    id: 'easy',
    label: 'Fácil',
    shortLabel: 'Fácil · História',
    subtitle: 'Foco em Conhecimento',
    description:
      '10 vidas, quedas sem dano, pergaminhos iluminados no mapa e chefes reduzidos para curtir toda a história.',
    baseMaxHp: 10,
    playerDamageMult: 1.6,
    enemyDamage: 1,
    bossHeavyDamage: 1,
    pitfallDamage: 0,
    enemyCooldownMult: 1.65,
    enemySpeedMult: 0.75,
    hazardSpeedMult: 0.65,
    bossHpMult: 0.55,
    bossSpeedMult: 0.72,
    invulnMult: 1.85,
    bluePlatformTtlMult: 1.6,
    scrollHealAmount: 2,
    revealScrolls: true,
    heartDropChance: 0.85,
    maxConcurrentAttackers: 2,
    scoreMult: 0.8,
  },
  medium: {
    id: 'medium',
    label: 'Médio',
    shortLabel: 'Médio · Crônica',
    subtitle: 'Gameplay + Narrativa',
    description:
      'Equilíbrio ideal entre ação de plataforma, tática com posturas e imersão histórica com 6 vidas.',
    baseMaxHp: 6,
    playerDamageMult: 1.0,
    enemyDamage: 1,
    bossHeavyDamage: 1,
    pitfallDamage: 1,
    enemyCooldownMult: 1.0,
    enemySpeedMult: 1.0,
    hazardSpeedMult: 1.0,
    bossHpMult: 1.0,
    bossSpeedMult: 1.0,
    invulnMult: 1.0,
    bluePlatformTtlMult: 1.0,
    scrollHealAmount: 0,
    revealScrolls: false,
    heartDropChance: 0.45,
    maxConcurrentAttackers: 3,
    scoreMult: 1.0,
  },
  hard: {
    id: 'hard',
    label: 'Difícil',
    shortLabel: 'Difícil · Desafio',
    subtitle: 'Desafio Máximo',
    description:
      '4 vidas, inimigos e chefes implacáveis, armadilhas rápidas e +50% de pontuação para veteranos.',
    baseMaxHp: 4,
    playerDamageMult: 0.85,
    enemyDamage: 1,
    bossHeavyDamage: 2,
    pitfallDamage: 1,
    enemyCooldownMult: 0.65,
    enemySpeedMult: 1.25,
    hazardSpeedMult: 1.35,
    bossHpMult: 1.35,
    bossSpeedMult: 1.28,
    invulnMult: 0.72,
    bluePlatformTtlMult: 0.75,
    scrollHealAmount: 0,
    revealScrolls: false,
    heartDropChance: 0.22,
    maxConcurrentAttackers: 4,
    scoreMult: 1.5,
  },
};

export const DIFFICULTY_LIST: DifficultyProfile[] = [
  DIFFICULTY_PROFILES.easy,
  DIFFICULTY_PROFILES.medium,
  DIFFICULTY_PROFILES.hard,
];

export function getDifficultyProfile(mode: DifficultyMode): DifficultyProfile {
  return DIFFICULTY_PROFILES[mode] ?? DIFFICULTY_PROFILES.medium;
}

export function scalePlayerDamage(baseDamage: number, mode: DifficultyMode): number {
  const mult = getDifficultyProfile(mode).playerDamageMult;
  return Math.max(1, Math.round(baseDamage * mult));
}

export function clampDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt < 0) return 0;
  return Math.min(rawDt, PHYSICS.MAX_DT);
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function toggleStance(current: Stance): Stance {
  return current === 'blue' ? 'red' : 'blue';
}

export function createInitialPlayer(spawnX: number, spawnY: number, stance: Stance = 'blue'): PlayerState {
  const scarfPoints = Array.from({ length: 6 }, (_, i) => ({
    x: spawnX - i * 6,
    y: spawnY + 14,
  }));
  return {
    x: spawnX,
    y: spawnY,
    w: 32,
    h: 46,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    ridingPlatformId: null,
    onIce: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpsRemaining: 2,
    maxJumps: 2,
    stance,
    weapon: null,
    weaponCooldown: 0,
    weaponAnimTimer: 0,
    confusionTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDir: 1,
    abilityCooldown: 0,
    attackTimer: 0,
    hp: 6,
    maxHp: 6,
    invulnTimer: 0,
    hitFlash: 0,
    scaleX: 1,
    scaleY: 1,
    walkDist: 0,
    animTimer: 0,
    walkFrame: 0,
    scarfPoints,
    afterimages: [],
    dead: false,
  };
}

export function canBreakWall(player: PlayerState, wall: Platform): boolean {
  if (wall.kind !== 'breakable_wall' || wall.broken) return false;
  if ((player.weapon === 'furnace_hammer' || player.weapon === 'sez_wrench') && player.weaponAnimTimer > 0) {
    return true;
  }
  if (player.stance !== 'red') return false;
  return player.dashTimer > 0 || player.attackTimer > 0;
}

export function createBlueSupportPlatform(
  player: PlayerState,
  existingPlatforms: Platform[],
  idCounter: number,
  ttlMult = 1
): { platforms: Platform[]; created: Platform } {
  const activeBlue = existingPlatforms.filter((p) => p.kind === 'blue_ether');
  let nextPlatforms = existingPlatforms;
  if (activeBlue.length >= PHYSICS.MAX_BLUE_PLATFORMS) {
    const oldestId = activeBlue[0].id;
    nextPlatforms = existingPlatforms.filter((p) => p.id !== oldestId);
  }

  const w = PHYSICS.BLUE_PLATFORM_W;
  const h = PHYSICS.BLUE_PLATFORM_H;
  // Spawn directly centered beneath Lin's feet so Lin lands cleanly and is NEVER pushed back
  const px = Math.round(player.x + player.w * 0.5 - w * 0.5);
  const py = Math.round(player.y + player.h);
  const ttl = PHYSICS.BLUE_PLATFORM_TTL * Math.max(0.5, ttlMult);

  const created: Platform = {
    id: `blue-ether-${idCounter}`,
    kind: 'blue_ether',
    x: px,
    y: py,
    w,
    h,
    originX: px,
    originY: py,
    prevX: px,
    prevY: py,
    oneWay: true,
    ttl,
    maxTtl: ttl,
  };

  return {
    platforms: [...nextPlatforms, created],
    created,
  };
}

export interface StepPlayerEvents {
  jumped: boolean;
  doubleJumped: boolean;
  landed: boolean;
  landingSpeed: number;
  landingPlatformKind: Platform['kind'] | null;
  dashed: boolean;
  stanceToggled: boolean;
  bluePlatformCreated: boolean;
  redStrikeFired: boolean;
  weaponFired: WeaponId | null;
  wallsBroken: Platform[];
}

export function stepPlayerPhysics(
  player: PlayerState,
  input: InputSnapshot,
  platforms: Platform[],
  dt: number,
  worldWidth: number,
  windForceX: number,
  nextPlatformId: () => number,
  mods: GovernanceModifiers = DEFAULT_GOVERNANCE_MODS,
  gravityMult = 1
): { platforms: Platform[]; events: StepPlayerEvents } {
  const events: StepPlayerEvents = {
    jumped: false,
    doubleJumped: false,
    landed: false,
    landingSpeed: 0,
    landingPlatformKind: null,
    dashed: false,
    stanceToggled: false,
    bluePlatformCreated: false,
    redStrikeFired: false,
    weaponFired: null,
    wallsBroken: [],
  };

  let activePlatforms = platforms;

  // Carry player cleanly with any moving platform they were riding BEFORE collision resolution
  if (player.grounded && player.ridingPlatformId) {
    const ridden = activePlatforms.find((p) => p.id === player.ridingPlatformId && !p.broken);
    if (ridden) {
      const platDx = ridden.x - (ridden.prevX ?? ridden.x);
      const platDy = ridden.y - (ridden.prevY ?? ridden.y);
      player.x = Math.max(12, Math.min(worldWidth - 12 - player.w, player.x + platDx));
      player.y += platDy;
    } else {
      player.ridingPlatformId = null;
    }
  }

  // Cooldowns & timers
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.abilityCooldown = Math.max(0, player.abilityCooldown - dt);
  player.weaponCooldown = Math.max(0, player.weaponCooldown - dt);
  player.weaponAnimTimer = Math.max(0, player.weaponAnimTimer - dt);
  player.confusionTimer = Math.max(0, player.confusionTimer - dt);
  player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  player.hitFlash = Math.max(0, player.hitFlash - dt);
  player.attackTimer = Math.max(0, player.attackTimer - dt);

  // Relax squash & stretch smoothly
  player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 14);
  player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 14);

  // Stance toggle ('E') with snappy GBA chibi squash-pop feedback
  if (input.stanceJustPressed) {
    player.stance = toggleStance(player.stance);
    player.scaleX = 1.22;
    player.scaleY = 0.84;
    events.stanceToggled = true;
  }

  // Direction facing (opium smoke confusion in Act I briefly inverts left/right!)
  const rawAxis = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveAxis = player.confusionTimer > 0 ? -rawAxis : rawAxis;
  if (moveAxis !== 0 && player.dashTimer <= 0) {
    player.facing = moveAxis > 0 ? 1 : -1;
  }

  // Coyote & Jump Buffer
  if (player.grounded) {
    player.coyoteTimer = PHYSICS.COYOTE_TIME;
    player.jumpsRemaining = player.maxJumps;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    player.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  // Action ability ('F' / 'C')
  if (input.actionJustPressed && player.abilityCooldown <= 0) {
    player.abilityCooldown = PHYSICS.ABILITY_COOLDOWN * mods.cooldownMult;
    if (player.stance === 'blue') {
      const res = createBlueSupportPlatform(player, activePlatforms, nextPlatformId(), mods.bluePlatformTtlMult);
      activePlatforms = res.platforms;
      events.bluePlatformCreated = true;
      player.scaleX = 0.88;
      player.scaleY = 1.14;
      // Snap cleanly onto newly conjured Ordem Jade platform if falling
      if (player.vy > 0) {
        player.vy = 0;
      }
    } else {
      player.attackTimer = PHYSICS.ATTACK_DURATION;
      events.redStrikeFired = true;
      if (player.weapon && player.weaponCooldown <= 0) {
        const wDef = HISTORICAL_WEAPONS[player.weapon];
        player.weaponCooldown = wDef.cooldown * mods.cooldownMult;
        player.weaponAnimTimer = 0.24;
        events.weaponFired = player.weapon;
      }
      player.scaleX = 1.18;
      player.scaleY = 0.88;
    }
  }

  // Dedicated Historical Weapon attack ('X' / 'J' / 'Z') usable in EITHER stance!
  if (input.weaponJustPressed && player.weaponCooldown <= 0) {
    if (player.weapon) {
      const wDef = HISTORICAL_WEAPONS[player.weapon];
      player.weaponCooldown = wDef.cooldown * mods.cooldownMult;
      player.weaponAnimTimer = 0.26;
      player.attackTimer = Math.max(player.attackTimer, 0.22);
      events.weaponFired = player.weapon;
      player.scaleX = 1.18;
      player.scaleY = 0.88;
      if (player.weapon === 'long_march_spear' && !player.grounded) {
        player.vx = player.facing * Math.max(Math.abs(player.vx), 260);
        player.vy = Math.min(player.vy, -80);
      }
    } else {
      player.weaponCooldown = PHYSICS.ABILITY_COOLDOWN * mods.cooldownMult;
      player.attackTimer = PHYSICS.ATTACK_DURATION;
      events.redStrikeFired = true;
    }
  }

  // Dash ('Shift')
  if (input.dashJustPressed && player.dashCooldown <= 0 && player.dashTimer <= 0) {
    player.dashTimer = PHYSICS.DASH_DURATION;
    player.dashCooldown = PHYSICS.DASH_COOLDOWN * mods.dashCooldownMult;
    player.dashDir = moveAxis !== 0 ? (moveAxis > 0 ? 1 : -1) : player.facing;
    player.facing = player.dashDir;
    player.vy = 0;
    player.vx = player.dashDir * PHYSICS.DASH_SPEED;
    player.scaleX = 1.28;
    player.scaleY = 0.78;
    events.dashed = true;

    if (player.stance === 'blue' && !player.grounded && player.abilityCooldown <= 0) {
      const res = createBlueSupportPlatform(player, activePlatforms, nextPlatformId(), mods.bluePlatformTtlMult);
      activePlatforms = res.platforms;
      events.bluePlatformCreated = true;
      player.abilityCooldown = PHYSICS.ABILITY_COOLDOWN * mods.cooldownMult;
    }
  }

  // Jump execution (buffered + coyote + double jump)
  if (player.jumpBufferTimer > 0) {
    if (player.coyoteTimer > 0) {
      player.vy = PHYSICS.JUMP_VEL;
      player.grounded = false;
      player.ridingPlatformId = null;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.jumpsRemaining = Math.max(0, player.maxJumps - 1);
      player.dashTimer = 0;
      player.scaleX = 0.84;
      player.scaleY = 1.2;
      events.jumped = true;
    } else if (player.jumpsRemaining > 0) {
      player.vy = PHYSICS.DOUBLE_JUMP_VEL;
      player.jumpBufferTimer = 0;
      player.jumpsRemaining -= 1;
      player.dashTimer = 0;
      player.scaleX = 0.82;
      player.scaleY = 1.22;
      events.doubleJumped = true;
    }
  }

  // Variable jump height cut
  if (input.jumpJustReleased && player.vy < -120) {
    player.vy *= PHYSICS.VARIABLE_JUMP_CUT;
  }

  // Horizontal movement
  if (player.dashTimer > 0) {
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    player.vx = player.dashDir * PHYSICS.DASH_SPEED;
    player.vy = 0;
  } else {
    const moveSpeed = PHYSICS.MOVE_SPEED * mods.moveSpeedMult;
    const targetVx = moveAxis * moveSpeed;
    const accel = player.grounded
      ? player.onIce
        ? PHYSICS.ICE_ACCEL
        : PHYSICS.GROUND_ACCEL
      : PHYSICS.AIR_ACCEL;
    const decel = player.grounded
      ? player.onIce
        ? PHYSICS.ICE_DECEL
        : PHYSICS.GROUND_DECEL
      : PHYSICS.AIR_DECEL;
    const rate = moveAxis !== 0 ? accel : decel;

    if (player.vx < targetVx) {
      player.vx = Math.min(targetVx, player.vx + rate * dt);
    } else if (player.vx > targetVx) {
      player.vx = Math.max(targetVx, player.vx - rate * dt);
    }

    // Apply Stage 3 blizzard wind push
    if (windForceX !== 0) {
      player.vx += windForceX * dt;
      const maxSpeed = moveSpeed * 1.4;
      if (player.vx > maxSpeed) player.vx = maxSpeed;
      if (player.vx < -maxSpeed) player.vx = -maxSpeed;
    }

    // Gravity (with optional low-gravity distortion from Act V Monolith Boss)
    player.vy = Math.min(PHYSICS.MAX_FALL_SPEED, player.vy + PHYSICS.GRAVITY * gravityMult * dt);
  }

  // Red strike OR Furnace Hammer / SEZ Wrench hitbox check against breakable walls
  const isWallBreakerWeapon =
    (player.weapon === 'furnace_hammer' || player.weapon === 'sez_wrench') && player.weaponAnimTimer > 0;
  if ((player.stance === 'red' && (player.attackTimer > 0 || player.dashTimer > 0)) || isWallBreakerWeapon) {
    const reach = isWallBreakerWeapon ? 64 : 46;
    const strikeRect: Rect = {
      x: player.facing === 1 ? player.x + player.w - 4 : player.x - reach + 4,
      y: player.y - 4,
      w: reach,
      h: player.h + 8,
    };
    for (const p of activePlatforms) {
      if (p.kind === 'breakable_wall' && !p.broken && rectsOverlap(strikeRect, p)) {
        p.broken = true;
        events.wallsBroken.push(p);
      }
    }
  }

  // Horizontal integration & seam-safe solid collision with 14px top-edge step-up forgiveness
  const prevTop = player.y;
  const prevBottom = player.y + player.h;
  player.x += player.vx * dt;
  if (player.x < 12) {
    player.x = 12;
    if (player.vx < 0) player.vx = 0;
  }
  if (player.x + player.w > worldWidth - 12) {
    player.x = worldWidth - 12 - player.w;
    if (player.vx > 0) player.vx = 0;
  }

  const horizProbe: Rect = {
    x: player.x,
    y: player.y + 4,
    w: player.w,
    h: Math.max(8, player.h - 10),
  };
  for (const p of activePlatforms) {
    if (p.broken || p.oneWay) continue;
    // Never push player backwards on top-corner grazes (<= 14px below top edge while descending/level)
    if (player.vy >= -40 && player.y + player.h - p.y <= 14) continue;
    if (rectsOverlap(horizProbe, p)) {
      if (canBreakWall(player, p)) {
        p.broken = true;
        events.wallsBroken.push(p);
        continue;
      }
      if (player.vx > 0) {
        player.x = p.x - player.w;
        horizProbe.x = player.x;
        player.vx = 0;
      } else if (player.vx < 0) {
        player.x = p.x + p.w;
        horizProbe.x = player.x;
        player.vx = 0;
      }
    }
  }

  // Vertical integration & true SWEPT platform landing (ZERO tunneling & ZERO floating-platform pushback)
  const wasGrounded = player.grounded;
  player.grounded = false;
  player.ridingPlatformId = null;
  player.onIce = false;
  player.y += player.vy * dt;

  const nextTop = player.y;
  const nextBottom = player.y + player.h;
  const dropThrough = input.down && input.jumpJustPressed;

  if (player.vy >= 0) {
    let bestLandPlatform: Platform | null = null;
    for (const p of activePlatforms) {
      if (p.broken) continue;
      if (player.x + 2 >= p.x + p.w || player.x + player.w - 2 <= p.x) continue;

      const prevPlatTop = p.prevY ?? p.y;
      if (p.oneWay) {
        if (dropThrough) continue;
        const crossedTop = prevBottom <= prevPlatTop + 18 && nextBottom >= p.y - 1;
        if (crossedTop) {
          if (!bestLandPlatform || p.y < bestLandPlatform.y) {
            bestLandPlatform = p;
          }
        }
      } else {
        const crossedTop = prevBottom <= prevPlatTop + 18 && nextBottom >= p.y - 1;
        const embeddedTop = nextBottom > p.y && prevBottom <= p.y + Math.min(26, p.h * 0.55);
        if (crossedTop || embeddedTop) {
          if (!bestLandPlatform || p.y < bestLandPlatform.y) {
            bestLandPlatform = p;
          }
        }
      }
    }

    // Ground stickiness for descending moving platforms if we didn't jump
    if (!bestLandPlatform && wasGrounded && !events.jumped && !dropThrough) {
      for (const p of activePlatforms) {
        if (p.broken) continue;
        if (player.x + 2 >= p.x + p.w || player.x + player.w - 2 <= p.x) continue;
        const gapBelow = p.y - nextBottom;
        if (gapBelow >= -2 && gapBelow <= 12) {
          if (!bestLandPlatform || p.y < bestLandPlatform.y) {
            bestLandPlatform = p;
          }
        }
      }
    }

    if (bestLandPlatform) {
      player.y = bestLandPlatform.y - player.h;
      if (!wasGrounded && player.vy > 110) {
        const impactVy = player.vy;
        const squash = Math.min(0.28, 0.14 + (impactVy / PHYSICS.MAX_FALL_SPEED) * 0.14);
        events.landed = true;
        events.landingSpeed = impactVy;
        events.landingPlatformKind = bestLandPlatform.kind;
        player.scaleX = 1 + squash;
        player.scaleY = 1 - squash * 0.85;
      }
      player.vy = 0;
      player.grounded = true;
      player.ridingPlatformId = bestLandPlatform.id;
      player.onIce = Boolean(bestLandPlatform.icy);
      if (bestLandPlatform.kind === 'chain_bridge') {
        bestLandPlatform.sag = Math.min(10, (bestLandPlatform.sag ?? 0) + dt * 50);
      }
    }
  } else {
    for (const p of activePlatforms) {
      if (p.broken || p.oneWay) continue;
      if (player.x + 2 >= p.x + p.w || player.x + player.w - 2 <= p.x) continue;
      const prevPlatBottom = (p.prevY ?? p.y) + p.h;
      if (prevTop >= prevPlatBottom - 12 && nextTop <= p.y + p.h) {
        player.y = p.y + p.h;
        player.vy = 0;
        break;
      }
    }
  }

  // Update walk animation timer (deltaTime) & 4-frame circular walk cycle when moving on ground; reset to 0 when idle/airborne
  if (player.grounded && Math.abs(player.vx) > 0.1) {
    const speedRatio = Math.max(0.65, Math.min(1.5, Math.abs(player.vx) / PHYSICS.MOVE_SPEED));
    player.animTimer += dt * speedRatio;
    player.walkFrame = (Math.floor(player.animTimer * 10) % 4) + 1;
    player.walkDist += Math.abs(player.vx) * dt;
  } else {
    player.animTimer = 0;
    player.walkFrame = 0;
  }

  // Decay Blue Ether platforms & Chain bridge sag
  activePlatforms = activePlatforms.filter((p) => {
    if (p.kind === 'chain_bridge' && p.sag) {
      p.sag = Math.max(0, p.sag - dt * 24);
    }
    if (p.kind === 'blue_ether' && p.ttl !== undefined) {
      p.ttl -= dt;
      return p.ttl > 0;
    }
    return true;
  });

  return { platforms: activePlatforms, events };
}

export function checkScrollPickup(player: PlayerState, scrolls: ScrollPickup[]): ScrollPickup | null {
  for (const s of scrolls) {
    if (s.collected) continue;
    const pickupRect: Rect = { x: s.x - 20, y: s.y - 24, w: 40, h: 48 };
    if (rectsOverlap(player, pickupRect)) {
      s.collected = true;
      return s;
    }
  }
  return null;
}

export function checkHeartPickup(
  player: PlayerState,
  hearts: HeartPickup[]
): { heart: HeartPickup; healed: number; bonusScore: number } | null {
  for (const h of hearts) {
    if (h.collected) continue;
    const pickupRect: Rect = { x: h.x - 18, y: h.y - 18, w: 36, h: 36 };
    if (rectsOverlap(player, pickupRect)) {
      h.collected = true;
      const before = player.hp;
      player.hp = Math.min(player.maxHp, player.hp + h.healAmount);
      const healed = player.hp - before;
      return { heart: h, healed, bonusScore: healed === 0 ? 100 : 50 };
    }
  }
  return null;
}

export function checkWeaponPickup(player: PlayerState, weapons: WeaponPickup[]): WeaponPickup | null {
  for (const w of weapons) {
    if (w.collected) continue;
    const pickupRect: Rect = { x: w.x - 24, y: w.y - 24, w: 48, h: 48 };
    if (rectsOverlap(player, pickupRect)) {
      w.collected = true;
      player.weapon = w.weaponId;
      return w;
    }
  }
  return null;
}

export function applyDamageToPlayer(
  player: PlayerState,
  amount: number,
  knockbackX: number,
  invulnMult = 1
): boolean {
  if (player.dead || player.invulnTimer > 0 || amount <= 0) return false;
  player.hp = Math.max(0, player.hp - amount);
  player.invulnTimer = PHYSICS.INVULN_DURATION * Math.max(0.5, invulnMult);
  player.hitFlash = 0.14;
  player.vx = knockbackX;
  player.vy = -290;
  player.grounded = false;
  player.ridingPlatformId = null;
  player.dashTimer = 0;
  if (player.hp <= 0) {
    player.dead = true;
  }
  return true;
}

export function getBossPhase(hp: number, maxHp: number): 1 | 2 | 3 {
  const ratio = maxHp > 0 ? hp / maxHp : 0;
  if (ratio > 0.66) return 1;
  if (ratio > 0.33) return 2;
  return 3;
}

export function damageBoss(
  boss: BossState,
  rawDamage: number,
  stance: Stance,
  isBreakerAttack: boolean
): { dealt: number; shieldBroken: boolean; phaseChanged: boolean; defeated: boolean } {
  if (!boss.active || boss.defeated || boss.action === 'ko') {
    return { dealt: 0, shieldBroken: false, phaseChanged: false, defeated: false };
  }

  let shieldBroken = false;
  if (boss.shieldActive) {
    if (stance === 'red' && isBreakerAttack) {
      boss.shieldHp = Math.max(0, boss.shieldHp - rawDamage);
      boss.hitFlash = 0.08;
      if (boss.shieldHp <= 0) {
        boss.shieldActive = false;
        shieldBroken = true;
        boss.action = 'vulnerable';
        boss.actionTimer = 3.2;
      }
      return { dealt: 0, shieldBroken, phaseChanged: false, defeated: false };
    }
    return { dealt: 0, shieldBroken: false, phaseChanged: false, defeated: false };
  }

  const prevPhase = boss.phase;
  const dealt = Math.max(1, rawDamage);
  boss.hp = Math.max(0, boss.hp - dealt);
  boss.hitFlash = 0.1;

  const nextPhase = getBossPhase(boss.hp, boss.maxHp);
  const phaseChanged = nextPhase !== prevPhase && boss.hp > 0;
  if (phaseChanged) {
    boss.phase = nextPhase;
    boss.shieldActive = true;
    boss.shieldHp = nextPhase === 2 ? 3 : 4;
  }

  const defeated = boss.hp <= 0;
  if (defeated) {
    boss.defeated = true;
    boss.action = 'ko';
    boss.actionTimer = 1.4;
  }

  return { dealt, shieldBroken, phaseChanged, defeated };
}

export function damageEnemy(
  enemy: Enemy,
  damage: number,
  stance: Stance,
  isBreakerAttack: boolean,
  knockDir: 1 | -1
): { hit: boolean; shieldBroken: boolean; killed: boolean } {
  if (enemy.state === 'ko') return { hit: false, shieldBroken: false, killed: false };

  if (enemy.shielded) {
    if (stance === 'red' && isBreakerAttack) {
      enemy.shielded = false;
      enemy.state = 'stunned';
      enemy.stateTimer = 1.1;
      enemy.hitFlash = 0.1;
      enemy.vx = knockDir * 140;
      return { hit: true, shieldBroken: true, killed: false };
    }
    return { hit: false, shieldBroken: false, killed: false };
  }

  enemy.hp = Math.max(0, enemy.hp - damage);
  enemy.hitFlash = 0.09;
  enemy.vx = knockDir * 180;
  if (enemy.hp <= 0) {
    enemy.state = 'ko';
    enemy.koTimer = 0.42;
    enemy.vy = -240;
    return { hit: true, shieldBroken: false, killed: true };
  }
  return { hit: true, shieldBroken: false, killed: false };
}

export function calculateStageClearBonus(
  scrollsCollected: number,
  damageTaken: number,
  clearTimeSec: number,
  difficulty: DifficultyMode = 'medium'
): number {
  const scrollBonus = scrollsCollected * 400;
  const noHitBonus = damageTaken === 0 ? 500 : Math.max(0, 300 - damageTaken * 75);
  const speedBonus = Math.max(0, Math.round(350 - clearTimeSec * 2));
  const raw = 600 + scrollBonus + noHitBonus + speedBonus;
  return Math.round(raw * getDifficultyProfile(difficulty).scoreMult);
}
