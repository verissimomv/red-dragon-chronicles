import test from 'node:test';
import assert from 'node:assert/strict';
import { ACT_BACKGROUNDS, computeParallaxOffset, getActBackground } from './backgrounds';
import { RetroAudioEngine } from './audio';
import { BOSS_THEMES, getBossTheme } from './bossThemes';
import {
  CHIBI_HERO_PALETTES,
  CHIBI_PROPORTIONS,
  computeChibiPoseKinematics,
} from './chibiHero';
import {
  BackgroundMusicManager,
  CHIPTUNE_TRACKS,
  DEFAULT_MUSIC_VOLUME,
  computeCrossfadeGains,
  computeEffectiveMusicGain,
  computeLookaheadSteps,
  getTrackForStage,
} from './musicManager';
import { ENDING_ERAS, ENDING_TIMELINE, evaluateEndingState, lerpHexColor } from './endingTimeline';
import {
  STANCE_BURST_PALETTES,
  createCombatImpactBurst,
  createLandingImpactBurst,
  createStanceSwitchBurst,
  getPlayerPivotPoint,
  getSurfaceImpactColors,
} from './impactParticles';
import { HISTORICAL_SCROLLS } from './historicalScrolls';
import {
  ATTACK_EFFECT_FRAMES,
  CANNON_ARTILLERY_FRAMES,
  HERO_FRAMES,
  HERO_PALETTES,
  HOVER_DRONE_FRAMES,
  REBEL_SOLDIER_FRAMES,
  SHIELD_TROOPER_FRAMES,
  getRebelPalette,
  selectAttackEffectKey,
  selectHeroPose,
  type SpriteMatrix,
  type SpritePalette,
} from './metalSlugSprites';
import {
  BLUE_BURST_RING_FRAMES,
  DEBRIS_SHARD_FRAMES,
  DIAMOND_CRYSTAL_FRAMES,
  DUST_SMOKE_FRAMES,
  RED_BURST_RING_FRAMES,
  SLASH_FRAMES,
  SPARK_FRAMES,
  computeParticleSquashStretch,
  getParticleFrameIndex,
  type ParticleSpriteMatrix,
} from './particleSprites';
import { STAGE_META, buildStage } from './levels';
import {
  HISTORICAL_CROSSROADS,
  INSTITUTIONAL_GLOSSARY,
  NARRATIVE_CUTSCENES,
  computeGovernanceModifiers,
} from './narrative';
import {
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  STAGE_MAP_COORDS,
  buildHistoricalMapNodes,
  buildOpeningPanWaypoints,
  buildRouteSegments,
  computeClampedCameraForPoint,
  computeJourneyProgressSummary,
  evaluateOpeningCameraPan,
} from './stageMap';
import { classifyViewportLayout, computeCanvasMetrics } from './viewport';
import { HISTORICAL_WEAPONS } from './weapons';
import {
  DIFFICULTY_LIST,
  PHYSICS,
  applyDamageToPlayer,
  calculateStageClearBonus,
  canBreakWall,
  checkHeartPickup,
  checkScrollPickup,
  checkWeaponPickup,
  clampDt,
  createBlueSupportPlatform,
  createInitialPlayer,
  damageBoss,
  damageEnemy,
  getBossPhase,
  getDifficultyProfile,
  scalePlayerDamage,
  stepPlayerPhysics,
  toggleStance,
} from './rules';
import type { BossState, Enemy, HeartPickup, InputSnapshot, Platform, ScrollPickup, WeaponPickup } from './types';

function emptyInput(): InputSnapshot {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    jumpHeld: false,
    jumpJustPressed: false,
    jumpJustReleased: false,
    dashJustPressed: false,
    stanceJustPressed: false,
    actionJustPressed: false,
  };
}

function makeFloor(): Platform {
  return {
    id: 'floor',
    kind: 'solid',
    x: 0,
    y: 400,
    w: 1200,
    h: 60,
    originX: 0,
    originY: 400,
  };
}

test('clampDt clamps oversized frame delta to 0.05s and rejects NaN/negative', () => {
  assert.equal(clampDt(0.5), PHYSICS.MAX_DT);
  assert.equal(clampDt(0.016), 0.016);
  assert.equal(clampDt(-1), 0);
  assert.equal(clampDt(Number.NaN), 0);
});

test('toggleStance alternates between blue and red', () => {
  assert.equal(toggleStance('blue'), 'red');
  assert.equal(toggleStance('red'), 'blue');
});

test('player lands on floor, jumps, double-jumps, and variable jump cuts upward velocity', () => {
  const player = createInitialPlayer(100, 354);
  let platforms: Platform[] = [makeFloor()];
  let seq = 1;

  // Settle onto floor
  for (let i = 0; i < 6; i++) {
    const res = stepPlayerPhysics(player, emptyInput(), platforms, 0.016, 2000, 0, () => seq++);
    platforms = res.platforms;
  }
  assert.equal(player.grounded, true);
  assert.equal(player.jumpsRemaining, 2);

  // First jump
  const jumpIn = { ...emptyInput(), jumpJustPressed: true, jumpHeld: true };
  const r1 = stepPlayerPhysics(player, jumpIn, platforms, 0.016, 2000, 0, () => seq++);
  assert.equal(r1.events.jumped, true);
  assert.equal(player.grounded, false);
  assert.equal(player.jumpsRemaining, 1);
  assert.ok(player.vy < -400);

  // Variable jump cut
  const vyBeforeCut = player.vy;
  const releaseIn = { ...emptyInput(), jumpJustReleased: true };
  stepPlayerPhysics(player, releaseIn, platforms, 0.016, 2000, 0, () => seq++);
  assert.ok(player.vy > vyBeforeCut);

  // Double jump in mid-air
  const dblIn = { ...emptyInput(), jumpJustPressed: true, jumpHeld: true };
  const r2 = stepPlayerPhysics(player, dblIn, platforms, 0.016, 2000, 0, () => seq++);
  assert.equal(r2.events.doubleJumped, true);
  assert.equal(player.jumpsRemaining, 0);
});

test('Blue Stance creates support platforms up to max cap and expires them after TTL', () => {
  const player = createInitialPlayer(200, 260, 'blue');
  let platforms: Platform[] = [makeFloor()];

  const c1 = createBlueSupportPlatform(player, platforms, 1);
  platforms = c1.platforms;
  assert.equal(platforms.filter((p) => p.kind === 'blue_ether').length, 1);

  const c2 = createBlueSupportPlatform(player, platforms, 2);
  platforms = c2.platforms;
  assert.equal(platforms.filter((p) => p.kind === 'blue_ether').length, 2);

  // Third creation recycles oldest
  const c3 = createBlueSupportPlatform(player, platforms, 3);
  platforms = c3.platforms;
  const blues = platforms.filter((p) => p.kind === 'blue_ether');
  assert.equal(blues.length, PHYSICS.MAX_BLUE_PLATFORMS);
  assert.equal(blues[0].id, 'blue-ether-2');
  assert.equal(blues[1].id, 'blue-ether-3');

  // Stepping past TTL removes expired blue platforms
  for (const b of blues) {
    b.ttl = 0.01;
  }
  const res = stepPlayerPhysics(player, emptyInput(), platforms, 0.02, 2000, 0, () => 99);
  assert.equal(res.platforms.filter((p) => p.kind === 'blue_ether').length, 0);
});

test('Red Stance breaks breakable walls on dash or strike, while Blue Stance cannot', () => {
  const wall: Platform = {
    id: 'wall-1',
    kind: 'breakable_wall',
    x: 150,
    y: 320,
    w: 36,
    h: 80,
    originX: 150,
    originY: 320,
    broken: false,
  };

  const bluePlayer = createInitialPlayer(105, 354, 'blue');
  bluePlayer.dashTimer = 0.1;
  assert.equal(canBreakWall(bluePlayer, wall), false);

  const redPlayer = createInitialPlayer(105, 354, 'red');
  const res = stepPlayerPhysics(
    redPlayer,
    { ...emptyInput(), right: true, dashJustPressed: true },
    [makeFloor(), wall],
    0.04,
    2000,
    0,
    () => 1
  );
  assert.equal(res.events.wallsBroken.length, 1);
  assert.equal(wall.broken, true);
});

test('Historical scroll pickup collects once and returns its scroll payload', () => {
  const player = createInitialPlayer(300, 340);
  const scroll: ScrollPickup = {
    id: 's1-1',
    x: 315,
    y: 360,
    collected: false,
    bobPhase: 0,
    data: {
      id: 's1-1',
      stageId: 0,
      index: 1,
      year: '1839',
      title: 'Lin Zexu',
      eraLabel: 'Fase 1',
      summary: 'Resumo',
      fact: 'Fato',
    },
  };

  const first = checkScrollPickup(player, [scroll]);
  assert.ok(first !== null);
  assert.equal(scroll.collected, true);

  const second = checkScrollPickup(player, [scroll]);
  assert.equal(second, null);
});

test('Player damage reduces HP to 0 and reaches dead state without hidden HP clamp', () => {
  const player = createInitialPlayer(100, 300);
  player.hp = 2;

  const hit1 = applyDamageToPlayer(player, 1, -120);
  assert.equal(hit1, true);
  assert.equal(player.hp, 1);
  assert.equal(player.dead, false);

  // Blocked during invulnerability window
  assert.equal(applyDamageToPlayer(player, 1, -120), false);

  player.invulnTimer = 0;
  const hit2 = applyDamageToPlayer(player, 1, -120);
  assert.equal(hit2, true);
  assert.equal(player.hp, 0);
  assert.equal(player.dead, true);
});

test('Shielded enemy requires Red breaker to shatter shield before taking lethal damage', () => {
  const enemy: Enemy = {
    id: 'en-1',
    archetype: 'shielded_enforcer',
    x: 400,
    y: 350,
    w: 38,
    h: 50,
    vx: 0,
    vy: 0,
    originX: 400,
    originY: 350,
    patrolMinX: 350,
    patrolMaxX: 500,
    facing: -1,
    hp: 3,
    maxHp: 3,
    state: 'patrol',
    stateTimer: 0,
    cooldown: 0,
    hitFlash: 0,
    shielded: true,
    koTimer: 0,
    koRotation: 0,
    animPhase: 0,
  };

  const blueBounce = damageEnemy(enemy, 2, 'blue', false, 1);
  assert.equal(blueBounce.hit, false);
  assert.equal(enemy.shielded, true);

  const redBreak = damageEnemy(enemy, 2, 'red', true, 1);
  assert.equal(redBreak.shieldBroken, true);
  assert.equal(enemy.shielded, false);

  const killShot = damageEnemy(enemy, 3, 'red', true, 1);
  assert.equal(killShot.killed, true);
  assert.equal(enemy.state, 'ko');
});

test('Act Boss transitions through phases, shield break, and defeat', () => {
  const boss: BossState = {
    active: true,
    defeated: false,
    archetype: 'civilization_core',
    name: 'Núcleo do Estado-Civilização',
    subtitle: 'Síntese Histórica · Horizonte 2035',
    x: 2800,
    y: 260,
    w: 112,
    h: 88,
    vx: 0,
    vy: 0,
    hp: 36,
    maxHp: 36,
    phase: 1,
    shieldActive: false,
    shieldHp: 0,
    action: 'hover',
    actionTimer: 1,
    targetX: 2800,
    targetY: 260,
    hitFlash: 0,
    animTime: 0,
    segments: [],
  };

  assert.equal(getBossPhase(36, 36), 1);
  assert.equal(getBossPhase(20, 36), 2);
  assert.equal(getBossPhase(10, 36), 3);

  // Deal enough damage to cross into Phase 2 (<= 23 HP)
  const r1 = damageBoss(boss, 14, 'red', true);
  assert.equal(r1.phaseChanged, true);
  assert.equal(boss.phase, 2);
  assert.equal(boss.shieldActive, true);

  // Blue attack bounces off shield
  const bounce = damageBoss(boss, 3, 'blue', false);
  assert.equal(bounce.dealt, 0);

  // Red breaker breaks shield
  const brk = damageBoss(boss, 4, 'red', true);
  assert.equal(brk.shieldBroken, true);
  assert.equal(boss.shieldActive, false);

  // Defeat boss
  boss.hp = 3;
  const fin = damageBoss(boss, 4, 'red', true);
  assert.equal(fin.defeated, true);
  assert.equal(boss.defeated, true);
  assert.equal(boss.action, 'ko');
});

test('calculateStageClearBonus rewards scrolls, low damage, and fast clear', () => {
  const high = calculateStageClearBonus(3, 0, 45);
  const low = calculateStageClearBonus(0, 4, 180);
  assert.ok(high > low);
  assert.ok(high >= 2000);
});

test('Narrative contains all 9 cutscenes, 3 governance crossroads, 4 institutional glossary entries, 7 acts, 21 scrolls, and 7 weapons', () => {
  const ids = ['prologue', 't12', 't23', 't34', 't45', 't56', 't67', 'boss_intro', 'epilogue'] as const;
  for (const id of ids) {
    const act = NARRATIVE_CUTSCENES[id];
    assert.ok(act, `Missing cutscene ${id}`);
    assert.ok(act.lines.length >= 2, `Expected lines in ${id}`);
  }
  assert.ok(NARRATIVE_CUTSCENES.prologue.lines.some((l) => l.text.includes('Ordem Jade')));
  assert.ok(NARRATIVE_CUTSCENES.prologue.lines.some((l) => l.text.includes('Ruptura Carmim')));
  assert.ok(NARRATIVE_CUTSCENES.boss_intro.lines.some((l) => l.speakerName === 'Núcleo do Estado-Civilização'));
  assert.ok(NARRATIVE_CUTSCENES.epilogue.lines.some((l) => l.text.includes('Pergaminhos da História Moderna')));

  assert.equal(Object.keys(HISTORICAL_CROSSROADS).length, 3);
  assert.equal(INSTITUTIONAL_GLOSSARY.length, 4);
  assert.equal(STAGE_META.length, 7);
  assert.equal(Object.keys(HISTORICAL_WEAPONS).length, 7);

  let totalScrolls = 0;
  for (let s = 0; s < 7; s++) {
    const st = buildStage(s as 0 | 1 | 2 | 3 | 4 | 5 | 6);
    assert.equal(st.hasBoss, true);
    assert.ok(st.bossConfig);
    assert.equal(HISTORICAL_SCROLLS[st.id].length, 3);
    totalScrolls += st.scrolls.length;
    // Every moving platform must be oneWay so it never pushes the player backwards!
    for (const p of st.platforms) {
      if (p.moveAxis) {
        assert.equal(p.oneWay, true, `Moving platform ${p.id} in Act ${s + 1} must be oneWay`);
      }
    }
  }
  assert.equal(totalScrolls, 21);
});

test('computeGovernanceModifiers applies real gameplay modifiers for all 6 dilemma choices', () => {
  const modsA = computeGovernanceModifiers(['urban_insurrection', 'pragmatic_science', 'harmonious_society']);
  assert.equal(modsA.redDamageBonus, 1);
  assert.equal(modsA.maxHpDelta, 1); // -1 + 2
  assert.equal(modsA.soundWaveShield, true);
  assert.equal(modsA.revealScrolls, true);
  assert.ok(modsA.invulnMult > 1);

  const modsB = computeGovernanceModifiers(['peasant_war', 'ideological_mobilization', 'export_growth']);
  assert.ok(modsB.bluePlatformTtlMult > 1.4);
  assert.equal(modsB.scrollHealsHp, true);
  assert.ok(modsB.cooldownMult < 0.8);
  assert.ok(modsB.moveSpeedMult > 1.1);
});

test('Opium confusion inverts horizontal input cleanly and solid top-corner forgiveness prevents sideways pushback', () => {
  const confusedPlayer = createInitialPlayer(300, 354);
  confusedPlayer.confusionTimer = 1.5;
  stepPlayerPhysics(
    confusedPlayer,
    { ...emptyInput(), right: true },
    [makeFloor()],
    0.05,
    2000,
    0,
    () => 1
  );
  assert.ok(confusedPlayer.vx < 0, 'Holding right while confused must move left');

  // Jump clipping top 8px of a solid ledge should step up cleanly onto the ledge instead of throwing player backwards!
  const ledge: Platform = {
    id: 'solid-ledge',
    kind: 'wood_pier',
    x: 200,
    y: 380,
    w: 140,
    h: 60,
    originX: 200,
    originY: 380,
  };
  const jumper = createInitialPlayer(166, 340); // bottom = 386 -> 6px below ledge top (within 14px step-up tolerance!)
  jumper.vx = 240;
  jumper.vy = 20;
  stepPlayerPhysics(
    jumper,
    { ...emptyInput(), right: true },
    [ledge],
    0.04,
    2000,
    0,
    () => 1
  );
  assert.ok(jumper.x > 166, 'Player must NOT be thrown backwards when grazing top edge of a platform');
  assert.equal(jumper.y + jumper.h, ledge.y);
});

test('Moving vertical & horizontal platforms carry player without sideways ejection or falling through', () => {
  const player = createInitialPlayer(140, 354);
  const lift: Platform = {
    id: 'lift-1',
    kind: 'furnace_deck',
    x: 100,
    y: 400,
    w: 160,
    h: 28,
    originX: 100,
    originY: 400,
    prevX: 100,
    prevY: 400,
    moveAxis: 'y',
    moveRange: 40,
    moveSpeed: 2,
  };

  // Land on lift
  for (let i = 0; i < 4; i++) {
    stepPlayerPhysics(player, emptyInput(), [lift], 0.016, 2000, 0, () => 1);
  }
  assert.equal(player.grounded, true);
  assert.equal(player.ridingPlatformId, 'lift-1');

  // Move lift UP while player walks right (previously caused sideways ejection off platform!)
  for (let i = 0; i < 12; i++) {
    lift.prevX = lift.x;
    lift.prevY = lift.y;
    lift.y -= 3; // moving UP 3px per step
    stepPlayerPhysics(player, { ...emptyInput(), right: true }, [lift], 0.016, 2000, 0, () => 1);
    assert.equal(player.grounded, true, `Player lost ground while lift moved up at frame ${i}`);
    assert.ok(player.x >= 100 && player.x + player.w <= 260, 'Player was ejected sideways off rising platform');
  }

  // Move lift DOWN while player stands still
  for (let i = 0; i < 12; i++) {
    lift.prevX = lift.x;
    lift.prevY = lift.y;
    lift.y += 4; // moving DOWN 4px per step
    stepPlayerPhysics(player, emptyInput(), [lift], 0.016, 2000, 0, () => 1);
    assert.equal(player.grounded, true, `Player fell off descending platform at frame ${i}`);
    assert.equal(player.y + player.h, lift.y);
  }
});

test('Fast falling onto thin oneWay chain_bridge never tunnels through at max dt and fall speed', () => {
  const player = createInitialPlayer(140, 350);
  player.vy = PHYSICS.MAX_FALL_SPEED; // 780 px/s -> moves 39px in 0.05s > 20px bridge thickness!
  const bridge: Platform = {
    id: 'cb-1',
    kind: 'chain_bridge',
    x: 100,
    y: 400,
    w: 165,
    h: 20,
    originX: 100,
    originY: 400,
    prevX: 100,
    prevY: 400,
    oneWay: true,
  };

  stepPlayerPhysics(player, emptyInput(), [bridge], PHYSICS.MAX_DT, 2000, 0, () => 1);
  assert.equal(player.grounded, true);
  assert.equal(player.y + player.h, bridge.y);
});

test('Heart pickup heals injured player up to maxHp and grants bonus score when already full', () => {
  const player = createInitialPlayer(200, 340);
  player.hp = 4;

  const h1: HeartPickup = { id: 'h1', x: 215, y: 360, healAmount: 1, collected: false, bobPhase: 0 };
  const r1 = checkHeartPickup(player, [h1]);
  assert.ok(r1 !== null);
  assert.equal(r1.healed, 1);
  assert.equal(player.hp, 5);
  assert.equal(h1.collected, true);

  // Full HP heart gives bonus score without exceeding maxHp
  player.hp = player.maxHp;
  const h2: HeartPickup = { id: 'h2', x: 215, y: 360, healAmount: 1, collected: false, bobPhase: 0 };
  const r2 = checkHeartPickup(player, [h2]);
  assert.ok(r2 !== null);
  assert.equal(r2.healed, 0);
  assert.equal(r2.bonusScore, 100);
  assert.equal(player.hp, player.maxHp);
});

test('Historical weapon pickup equips era weapon and furnace_hammer breaks walls on swing', () => {
  const player = createInitialPlayer(110, 354, 'blue');
  const wp: WeaponPickup = { id: 'w1', weaponId: 'furnace_hammer', x: 120, y: 370, collected: false, bobPhase: 0 };
  const picked = checkWeaponPickup(player, [wp]);
  assert.ok(picked !== null);
  assert.equal(player.weapon, 'furnace_hammer');

  const wall: Platform = {
    id: 'wall-hammer',
    kind: 'breakable_wall',
    x: 155,
    y: 320,
    w: 38,
    h: 80,
    originX: 155,
    originY: 320,
    broken: false,
  };
  const step = stepPlayerPhysics(
    player,
    { ...emptyInput(), weaponJustPressed: true },
    [makeFloor(), wall],
    0.016,
    2000,
    0,
    () => 1
  );
  assert.equal(step.events.weaponFired, 'furnace_hammer');
  assert.equal(step.events.wallsBroken.length, 1);
  assert.equal(wall.broken, true);
});

test('Difficulty modes (easy, medium, hard) scale HP, pitfall safety, scroll beacons, player damage, and clear bonus', () => {
  assert.equal(DIFFICULTY_LIST.length, 3);
  const easy = getDifficultyProfile('easy');
  const med = getDifficultyProfile('medium');
  const hard = getDifficultyProfile('hard');

  assert.equal(easy.baseMaxHp, 10);
  assert.equal(easy.pitfallDamage, 0);
  assert.equal(easy.revealScrolls, true);
  assert.ok(easy.bossHpMult < med.bossHpMult);

  assert.equal(med.baseMaxHp, 6);
  assert.equal(med.pitfallDamage, 1);

  assert.equal(hard.baseMaxHp, 4);
  assert.equal(hard.bossHeavyDamage, 2);
  assert.ok(hard.bossHpMult > med.bossHpMult);

  assert.ok(scalePlayerDamage(3, 'easy') > scalePlayerDamage(3, 'medium'));
  assert.ok(scalePlayerDamage(3, 'hard') >= 1);

  const easyScore = calculateStageClearBonus(3, 0, 50, 'easy');
  const medScore = calculateStageClearBonus(3, 0, 50, 'medium');
  const hardScore = calculateStageClearBonus(3, 0, 50, 'hard');
  assert.ok(easyScore < medScore && medScore < hardScore);
});

test('All 7 Acts define multi-layered Stardew parallax backgrounds with strictly increasing scroll speeds', () => {
  assert.equal(Object.keys(ACT_BACKGROUNDS).length, 7);
  for (const stageId of [0, 1, 2, 3, 4, 5, 6] as const) {
    const bg = getActBackground(stageId);
    assert.equal(bg.stageId, stageId);
    assert.ok(bg.skyBands.length >= 6, `Act ${stageId + 1} should have rich 6-band pixel sky`);
    assert.ok(bg.layers.length >= 5, `Act ${stageId + 1} should have at least 5 parallax layers`);
    let prevSpeed = bg.celestial.scrollSpeed;
    for (const layer of bg.layers) {
      assert.ok(
        layer.scrollSpeed > prevSpeed,
        `Act ${stageId + 1} layer ${layer.id} scrollSpeed (${layer.scrollSpeed}) must exceed previous (${prevSpeed})`
      );
      prevSpeed = layer.scrollSpeed;
    }
  }

  // Verify parallax wrapping handles positive, negative, and drift offsets cleanly
  const wrappedNeg = computeParallaxOffset(-120, 0.5, 0, 0, 200);
  assert.equal(wrappedNeg, 140);
  const wrappedDrift = computeParallaxOffset(100, 0.2, 10, 8, 100);
  assert.equal(wrappedDrift, 0);
});

test('Viewport layout classifier & canvas metrics keep mobile portrait handheld split, mobile landscape touch controls, and 1:1 square pixels', () => {
  // Portrait iPhone (390x844) -> handheld split-screen with touch controls
  const portrait = classifyViewportLayout(390, 844, true);
  assert.equal(portrait.mode, 'mobile-portrait');
  assert.equal(portrait.useHandheldSplit, true);
  assert.equal(portrait.showTouchControls, true);

  // Landscape iPhone (844x390) -> full-bleed landscape mobile with touch controls still visible
  const landscape = classifyViewportLayout(844, 390, false);
  assert.equal(landscape.mode, 'mobile-landscape');
  assert.equal(landscape.useHandheldSplit, false);
  assert.equal(landscape.showTouchControls, true);

  // Desktop (1280x720) -> desktop layout without touch controls
  const desktop = classifyViewportLayout(1280, 720, false);
  assert.equal(desktop.mode, 'desktop');
  assert.equal(desktop.useHandheldSplit, false);
  assert.equal(desktop.showTouchControls, false);

  // Canvas metrics preserve exact aspect ratio (1:1 square pixels, no sky seam) across all containers
  for (const [w, h] of [
    [390, 844],
    [390, 390],
    [844, 390],
    [1280, 720],
  ] as const) {
    const m = computeCanvasMetrics(w, h, 680, 0.5);
    const containerAspect = w / h;
    const canvasAspect = m.canvasW / m.canvasH;
    const logicalAspect = m.logicalW / m.logicalH;
    assert.ok(
      Math.abs(canvasAspect - containerAspect) < 0.02,
      `Canvas aspect ${canvasAspect} drifted from container aspect ${containerAspect} for ${w}x${h}`
    );
    assert.ok(
      Math.abs(logicalAspect - containerAspect) < 0.02,
      `Logical aspect ${logicalAspect} drifted from container aspect ${containerAspect} for ${w}x${h}`
    );
  }
});

test('All 7 Act Bosses define unique era-themed palettes, labels, and segment profiles matching each Act', () => {
  assert.equal(Object.keys(BOSS_THEMES).length, 7);
  const seenLabels = new Set<string>();
  const seenPrimaries = new Set<string>();
  for (const stageId of [0, 1, 2, 3, 4, 5, 6] as const) {
    const stage = buildStage(stageId);
    assert.ok(stage.bossConfig, `Act ${stageId + 1} must define bossConfig`);
    const theme = getBossTheme(stage.bossConfig.archetype);
    assert.equal(theme.stageId, stageId);
    assert.ok(theme.themeLabel.length > 5);
    assert.ok(theme.segmentSpacing >= 24);
    assert.ok(!seenLabels.has(theme.themeLabel), `Duplicate boss theme label: ${theme.themeLabel}`);
    assert.ok(!seenPrimaries.has(theme.primary), `Duplicate boss primary color: ${theme.primary}`);
    seenLabels.add(theme.themeLabel);
    seenPrimaries.add(theme.primary);
  }
});

test('Pixel-art sunrise ending timeline steps through all 7 eras, triggers transmutation pulses, dissipates into dark, shows Obrigado por jogar, and completes', () => {
  assert.equal(ENDING_ERAS.length, 7);
  const years = new Set(ENDING_ERAS.map((e) => e.year));
  assert.equal(years.size, 7);
  assert.equal(ENDING_ERAS[0].year, '1839');
  assert.equal(ENDING_ERAS[6].year, '2035');

  // Fade-in starts at Era 0 with low sun
  const start = evaluateEndingState(0.2);
  assert.equal(start.stage, 'fade_in');
  assert.equal(start.eraIndex, 0);
  assert.equal(start.dissipateProgress, 0);
  assert.equal(start.thankYouOpacity, 0);
  assert.equal(start.done, false);

  // Sun rises monotonically across all 7 eras and transmutation triggers at era boundaries
  let prevSun = start.sunProgress;
  for (let i = 0; i < 7; i++) {
    const midT = i * ENDING_TIMELINE.eraDuration + 1.8;
    const mid = evaluateEndingState(midT);
    assert.equal(mid.eraIndex, i, `Expected eraIndex ${i} at t=${midT}`);
    assert.ok(mid.sunProgress >= prevSun, `Sun should rise monotonically across era ${i}`);
    prevSun = mid.sunProgress;

    if (i > 0) {
      const morphT = i * ENDING_TIMELINE.eraDuration + 0.42;
      const morph = evaluateEndingState(morphT);
      assert.equal(morph.prevEraIndex, i - 1);
      assert.equal(morph.eraIndex, i);
      assert.ok(morph.transmutePulse > 0.7, `Expected strong transmutation pulse entering era ${i}`);
    }
  }

  // Dark dissipation phase ramps 0 -> 1 smoothly
  const dissMid = evaluateEndingState(ENDING_TIMELINE.dissipateStart + ENDING_TIMELINE.dissipateDuration * 0.5);
  assert.equal(dissMid.stage, 'dissipate');
  assert.ok(dissMid.dissipateProgress > 0.3 && dissMid.dissipateProgress < 0.7);
  assert.equal(dissMid.thankYouOpacity, 0);

  // "Obrigado por jogar" emerges cleanly after full dissipation
  const thanks = evaluateEndingState(ENDING_TIMELINE.thankYouStart + 2.2);
  assert.equal(thanks.stage, 'thank_you');
  assert.equal(thanks.dissipateProgress, 1);
  assert.ok(thanks.thankYouOpacity > 0.95);
  assert.equal(thanks.done, false);

  // Fade out to Title Screen & completion
  const fadeOut = evaluateEndingState(ENDING_TIMELINE.fadeToTitleStart + 0.7);
  assert.equal(fadeOut.stage, 'fade_to_title');
  assert.ok(fadeOut.thankYouOpacity > 0.1 && fadeOut.thankYouOpacity < 0.9);

  const done = evaluateEndingState(ENDING_TIMELINE.totalDuration + 0.1);
  assert.equal(done.stage, 'done');
  assert.equal(done.done, true);

  // Verify chained lerpHexColor returns valid #rrggbb hex and never collapses to black
  const midColor = lerpHexColor('#204080', '#80c0ff', 0.5);
  assert.match(midColor, /^#[0-9a-f]{6}$/);
  const chainedColor = lerpHexColor(midColor, '#ffe699', 0.5);
  assert.match(chainedColor, /^#[0-9a-f]{6}$/);
  assert.notEqual(chainedColor, '#000000');
});

test('Impact particle bursts differentiate Blue vs Red stance switch, scale landing dust by fall velocity & surface, and cover combat impacts', () => {
  // 1. Stance-switch bursts emit color-coded Jade-green (Ordem Jade) & Crimson-red (Ruptura Carmim) at exact player pivot
  const pivotPlayer = createInitialPlayer(184, 256);
  const pivot = getPlayerPivotPoint(pivotPlayer);
  assert.equal(pivot.x, pivotPlayer.x + pivotPlayer.w * 0.5);
  assert.equal(pivot.y, pivotPlayer.y + pivotPlayer.h);

  const jadeBurst = createStanceSwitchBurst(pivot.x, pivot.y, 'blue');
  const crimsonBurst = createStanceSwitchBurst(pivot.x, pivot.y, 'red');
  assert.ok(jadeBurst.length >= 18, 'Ordem Jade stance burst should have multi-layer pivot particles');
  assert.ok(crimsonBurst.length >= 18, 'Ruptura Carmim stance burst should have multi-layer pivot particles');

  const jadeRings = jadeBurst.filter((p) => p.kind === 'ring');
  const crimsonRings = crimsonBurst.filter((p) => p.kind === 'ring');
  assert.equal(jadeRings.length, 3, 'Ordem Jade emits 2 core rings + 1 ground-pivot ripple');
  assert.equal(crimsonRings.length, 3, 'Ruptura Carmim emits 2 core rings + 1 ground-pivot ripple');
  assert.equal(jadeRings[0].color, STANCE_BURST_PALETTES.blue.primary);
  assert.equal(crimsonRings[0].color, STANCE_BURST_PALETTES.red.primary);
  assert.equal(STANCE_BURST_PALETTES.blue.primary, '#10b981');
  assert.equal(STANCE_BURST_PALETTES.red.primary, '#dc2626');
  assert.ok(jadeRings.every((r) => r.pivotLocked && r.stanceTag === 'blue' && r.x === pivot.x));
  assert.ok(crimsonRings.every((r) => r.pivotLocked && r.stanceTag === 'red' && r.x === pivot.x));
  const jadeGroundRipple = jadeRings.find((r) => r.pivotOffsetY === 0);
  assert.ok(jadeGroundRipple && jadeGroundRipple.y === pivot.y, 'Ground ripple locks strictly at player bottom-center pivot');
  assert.ok((crimsonRings[0].expandRate ?? 0) > (jadeRings[0].expandRate ?? 0), 'Crimson burst expands faster than Jade');

  assert.ok(jadeBurst.some((p) => p.kind === 'diamond'), 'Ordem Jade emits crystalline Jade-green diamonds');
  assert.ok(crimsonBurst.some((p) => p.kind === 'slash'), 'Ruptura Carmim emits explosive Crimson-red slashes');

  const rippleSquash = computeParticleSquashStretch({
    active: true,
    x: pivot.x,
    y: pivot.y,
    vx: 0,
    vy: 0,
    size: 16,
    color: STANCE_BURST_PALETTES.blue.accent,
    alpha: 1,
    life: 0.35,
    maxLife: 0.42,
    gravity: 0,
    stanceTag: 'blue',
    pivotLocked: true,
    pivotOffsetY: 0,
    kind: 'ring',
  });
  assert.ok(rippleSquash.scaleX > rippleSquash.scaleY * 2, 'Ground-pivot ripple squashes flat on floor plane');

  // 2. Landing dust scales with fall velocity and tints to platform surface
  const lightLand = createLandingImpactBurst(150, 400, 160, 'wood_pier');
  const heavyLand = createLandingImpactBurst(150, 400, 680, 'rice_terrace');
  assert.ok(heavyLand.length > lightLand.length, 'Heavy landing emits more puffs & debris than light hop');
  assert.ok(heavyLand.some((p) => p.kind === 'ring'), 'Heavy landing adds ground impact shockwave ring');
  assert.ok(lightLand.some((p) => p.vx < 0) && lightLand.some((p) => p.vx > 0), 'Landing dust fans symmetrically left and right');
  assert.notEqual(getSurfaceImpactColors('rice_terrace').accent, getSurfaceImpactColors('snow_rock').accent);

  // 3. stepPlayerPhysics reports landingSpeed and landingPlatformKind on landing
  const jumper = createInitialPlayer(140, 310);
  jumper.vy = 520;
  const terrace: Platform = {
    id: 'rt-1',
    kind: 'rice_terrace',
    x: 0,
    y: 400,
    w: 600,
    h: 50,
    originX: 0,
    originY: 400,
  };
  let landedEvent = null;
  for (let i = 0; i < 6; i++) {
    const step = stepPlayerPhysics(jumper, emptyInput(), [terrace], 0.025, 2000, 0, () => 1);
    if (step.events.landed) {
      landedEvent = step.events;
      break;
    }
  }
  assert.ok(landedEvent !== null, 'Falling player should emit landed event');
  assert.ok(landedEvent.landingSpeed >= 520);
  assert.equal(landedEvent.landingPlatformKind, 'rice_terrace');

  // 4. All combat impact variants emit valid non-empty bursts
  for (const variant of [
    'enemy_hit',
    'enemy_ko',
    'shield_break',
    'player_hurt',
    'boss_hit',
    'boss_slam',
    'wall_break',
    'weapon_swing',
  ] as const) {
    const burst = createCombatImpactBurst(300, 260, variant, { dir: 1, heavy: true });
    assert.ok(burst.length >= 6, `Combat variant ${variant} should emit rich particle burst`);
    assert.ok(burst.every((p) => p.maxLife > 0 && Number.isFinite(p.vx) && Number.isFinite(p.vy)));
  }
});

test('Metal Slug pixel-art sprites keep grounded foot alignment, young Chinese hero palettes, and coherent attack animations', () => {
  const getLowestDrawnRow = (mat: SpriteMatrix): number => {
    for (let r = mat.rows.length - 1; r >= 0; r--) {
      if (/[^.\s]/.test(mat.rows[r])) return r;
    }
    return -1;
  };

  const assertMatrixGroup = (
    groupName: string,
    frames: Record<string, SpriteMatrix>,
    palette: SpritePalette,
    minPixels = 100
  ) => {
    const entries = Object.entries(frames);
    assert.ok(entries.length > 0, `${groupName} should have frames`);
    for (const [poseName, mat] of entries) {
      assert.equal(mat.rows.length, mat.height, `${groupName}.${poseName} row count mismatch`);
      let drawnPixels = 0;
      for (let r = 0; r < mat.rows.length; r++) {
        const row = mat.rows[r];
        assert.equal(
          row.length,
          mat.width,
          `${groupName}.${poseName} row ${r} has length ${row.length}, expected ${mat.width}`
        );
        for (let c = 0; c < row.length; c++) {
          const ch = row[c];
          if (ch === '.' || ch === ' ') continue;
          assert.ok(
            palette[ch],
            `${groupName}.${poseName} uses unmapped palette token '${ch}' at (${c},${r})`
          );
          drawnPixels++;
        }
      }
      assert.ok(drawnPixels >= minPixels, `${groupName}.${poseName} has only ${drawnPixels} drawn pixels`);
    }
  };

  assertMatrixGroup('HERO_FRAMES(blue)', HERO_FRAMES, HERO_PALETTES.blue, 140);
  assertMatrixGroup('HERO_FRAMES(red)', HERO_FRAMES, HERO_PALETTES.red, 140);
  assertMatrixGroup('HERO_FRAMES(flash)', HERO_FRAMES, HERO_PALETTES.flash, 140);
  assertMatrixGroup('ATTACK_EFFECT_FRAMES(blue)', ATTACK_EFFECT_FRAMES, HERO_PALETTES.blue, 24);
  assertMatrixGroup('ATTACK_EFFECT_FRAMES(red)', ATTACK_EFFECT_FRAMES, HERO_PALETTES.red, 24);

  const rebelPal = getRebelPalette(0, false);
  assertMatrixGroup('REBEL_SOLDIER_FRAMES', REBEL_SOLDIER_FRAMES, rebelPal, 140);
  assertMatrixGroup('SHIELD_TROOPER_FRAMES', SHIELD_TROOPER_FRAMES, rebelPal, 140);
  assertMatrixGroup('HOVER_DRONE_FRAMES', HOVER_DRONE_FRAMES, rebelPal, 120);
  assertMatrixGroup('CANNON_ARTILLERY_FRAMES', CANNON_ARTILLERY_FRAMES, rebelPal, 120);

  // Strict foot-baseline grounding invariant: zero leg floating or vertical pop across grounded poses!
  for (const pose of [
    'idle_0',
    'idle_1',
    'run_0',
    'run_1',
    'run_2',
    'run_3',
    'run_4',
    'run_5',
    'dash',
    'strike_windup',
    'strike_follow',
    'ranged_fire',
  ] as const) {
    assert.equal(
      getLowestDrawnRow(HERO_FRAMES[pose]),
      30,
      `Grounded hero pose '${pose}' must plant supporting boot on exact row 30`
    );
  }
  // Idle must stand vertically with TWO separate grounded boot clusters symmetrically under the torso
  const idleSoleRow = HERO_FRAMES.idle_0.rows[30];
  const bootClusters = idleSoleRow.match(/K+/g) ?? [];
  assert.equal(bootClusters.length, 2, 'Idle pose must have both boots planted separately on ground row 30');
  for (const pose of ['idle', 'run_0', 'run_1', 'telegraph'] as const) {
    assert.equal(
      getLowestDrawnRow(REBEL_SOLDIER_FRAMES[pose]),
      29,
      `Grounded rebel pose '${pose}' must plant supporting boot on exact row 29`
    );
  }

  // Young Chinese hero identity: consistent dark hair across Blue & Red stances + distinct stance vest/bandana!
  assert.equal(HERO_PALETTES.blue.h, HERO_PALETTES.red.h);
  assert.equal(HERO_PALETTES.blue.s, HERO_PALETTES.red.s);
  assert.notEqual(HERO_PALETTES.blue.v, HERO_PALETTES.red.v);
  assert.notEqual(HERO_PALETTES.blue.b, HERO_PALETTES.red.b);

  // Coherent 6-frame run cycle, aerial jump/fall, immediate ground return, & attack poses
  const p = createInitialPlayer(100, 300);
  p.grounded = true;
  p.vx = 0;
  assert.match(selectHeroPose(p, 0.2), /^idle_/);
  p.vx = 180;
  const seenRunPoses = new Set<string>();
  for (let step = 0; step < 6; step++) {
    p.walkDist = step * 10;
    seenRunPoses.add(selectHeroPose(p, 0.2));
  }
  assert.equal(seenRunPoses.size, 6, 'Run cycle must cycle through all 6 distinct run frames');
  p.grounded = false;
  p.vy = -240;
  assert.equal(selectHeroPose(p, 0.2), 'jump_up');
  p.vy = 260;
  assert.equal(selectHeroPose(p, 0.2), 'jump_fall');
  // Returning to ground with vx=0 snaps immediately back to idle (never frozen in jump!)
  p.grounded = true;
  p.vx = 0;
  p.vy = 0;
  assert.match(selectHeroPose(p, 0.2), /^idle_/);
  p.attackTimer = 0.2;
  assert.equal(selectHeroPose(p, 0.2), 'strike_windup');
  assert.equal(selectAttackEffectKey(null, 0, 0.2, 'red'), 'red_slash_0');
  p.attackTimer = 0.08;
  assert.equal(selectHeroPose(p, 0.2), 'strike_follow');
  assert.equal(selectAttackEffectKey(null, 0, 0.08, 'red'), 'red_slash_1');
  p.weapon = 'shenzhen_emitter';
  p.weaponAnimTimer = 0.2;
  assert.equal(selectHeroPose(p, 0.2), 'ranged_fire');
  assert.equal(selectAttackEffectKey('shenzhen_emitter', 0.2, 0.2, 'blue'), 'emitter_0');
  p.dashTimer = 0.1;
  assert.equal(selectHeroPose(p, 0.2), 'dash');
  p.hitFlash = 0.1;
  assert.equal(selectHeroPose(p, 0.2), 'hurt');
});

test('Pixel-art particle sprite module cycles frames across lifecycle and computes coherent squash-and-stretch', () => {
  const validTokens = new Set(['K', 'W', 'C', 'S', '.', ' ']);
  const groups: Array<[string, readonly ParticleSpriteMatrix[]]> = [
    ['DUST_SMOKE_FRAMES', DUST_SMOKE_FRAMES],
    ['SPARK_FRAMES', SPARK_FRAMES],
    ['SLASH_FRAMES', SLASH_FRAMES],
    ['DIAMOND_CRYSTAL_FRAMES', DIAMOND_CRYSTAL_FRAMES],
    ['DEBRIS_SHARD_FRAMES', DEBRIS_SHARD_FRAMES],
    ['BLUE_BURST_RING_FRAMES', BLUE_BURST_RING_FRAMES],
    ['RED_BURST_RING_FRAMES', RED_BURST_RING_FRAMES],
  ];

  for (const [name, seq] of groups) {
    assert.ok(seq.length >= 3, `${name} should have at least 3 animation frames`);
    for (let i = 0; i < seq.length; i++) {
      const m = seq[i];
      assert.equal(m.rows.length, m.height, `${name}[${i}] height mismatch`);
      let lit = 0;
      for (let r = 0; r < m.rows.length; r++) {
        assert.equal(m.rows[r].length, m.width, `${name}[${i}] row ${r} width mismatch`);
        for (const ch of m.rows[r]) {
          assert.ok(validTokens.has(ch), `${name}[${i}] invalid token '${ch}'`);
          if (ch !== '.' && ch !== ' ') lit++;
        }
      }
      assert.ok(lit >= 12, `${name}[${i}] should draw visible pixels`);
    }
  }

  // Lifecycle frame cycling advances monotonically 0 -> 1 -> 2 -> 3
  assert.equal(getParticleFrameIndex(1.0, 1.0, 4), 0);
  assert.equal(getParticleFrameIndex(0.7, 1.0, 4), 1);
  assert.equal(getParticleFrameIndex(0.4, 1.0, 4), 2);
  assert.equal(getParticleFrameIndex(0.05, 1.0, 4), 3);

  // Horizontal landing dust squashes wider than tall; fast slash stretches along velocity!
  const landingDust = computeParticleSquashStretch({
    active: true,
    x: 100,
    y: 400,
    vx: 140,
    vy: -20,
    size: 8,
    color: '#fff',
    alpha: 1,
    life: 0.3,
    maxLife: 0.4,
    gravity: 0,
    kind: 'smoke',
  });
  assert.ok(landingDust.scaleX > landingDust.scaleY, 'Horizontal landing dust should squash wider than tall');

  const fastSlash = computeParticleSquashStretch({
    active: true,
    x: 100,
    y: 300,
    vx: 300,
    vy: 0,
    size: 8,
    color: '#ff6b54',
    alpha: 1,
    life: 0.25,
    maxLife: 0.3,
    gravity: 0,
    kind: 'slash',
  });
  assert.ok(fastSlash.scaleX > 1.3 && fastSlash.scaleY < 1, 'Fast slash should stretch along travel axis');

  const burstRing = computeParticleSquashStretch({
    active: true,
    x: 100,
    y: 300,
    vx: 0,
    vy: 0,
    size: 20,
    color: '#29b6f6',
    alpha: 1,
    life: 0.44,
    maxLife: 0.45,
    gravity: 0,
    kind: 'ring',
  });
  assert.ok(burstRing.scaleX > burstRing.scaleY, 'Stance burst ring should squash briefly at ignition');
});

test('Historical interactive map models all 7 Acts, highlights current frontier vs completed replayable stages, and tracks route/scroll progress', () => {
  // 1. All 7 coordinates sit safely inside the 920x420 cartographic viewBox
  for (const id of [0, 1, 2, 3, 4, 5, 6] as const) {
    const c = STAGE_MAP_COORDS[id];
    assert.ok(c.x > 60 && c.x < MAP_VIEWBOX_WIDTH - 60, `Act ${id + 1} x=${c.x} must stay inside safe map margin`);
    assert.ok(c.y > 60 && c.y < MAP_VIEWBOX_HEIGHT - 60, `Act ${id + 1} y=${c.y} must stay inside safe map margin`);
    assert.ok(c.regionName.length > 3);
  }

  // 2. Fresh save on Title Screen: Act I current & playable, 0 completed, Acts II-VII locked
  const freshNodes = buildHistoricalMapNodes({
    currentStageId: 0,
    highestUnlockedStage: 0,
    completedStageIds: [],
    collectedScrollIds: [],
    isPlaying: false,
  });
  assert.equal(freshNodes.length, 7);
  assert.equal(freshNodes[0].status, 'current');
  assert.equal(freshNodes[0].playable, true);
  assert.equal(freshNodes[0].isCompleted, false);
  assert.equal(freshNodes[0].isReplayable, false);
  for (let i = 1; i < 7; i++) {
    assert.equal(freshNodes[i].status, 'locked');
    assert.equal(freshNodes[i].playable, false);
  }
  const freshSummary = computeJourneyProgressSummary(freshNodes);
  assert.equal(freshSummary.completedCount, 0);
  assert.equal(freshSummary.unlockedCount, 1);
  assert.equal(freshSummary.percentComplete, 0);
  assert.equal(freshSummary.totalScrolls, 21);

  // 3. Mid-campaign (Acts I-III completed, Act IV unlocked frontier, 5 scrolls collected)
  const midNodes = buildHistoricalMapNodes({
    currentStageId: 0,
    highestUnlockedStage: 3,
    completedStageIds: [0, 1, 2],
    collectedScrollIds: [
      HISTORICAL_SCROLLS[0][0].id,
      HISTORICAL_SCROLLS[0][1].id,
      HISTORICAL_SCROLLS[1][0].id,
      HISTORICAL_SCROLLS[1][1].id,
      HISTORICAL_SCROLLS[2][0].id,
    ],
    isPlaying: false,
  });
  assert.equal(midNodes[0].status, 'completed');
  assert.equal(midNodes[0].isReplayable, true);
  assert.equal(midNodes[0].scrollsCollected, 2);
  assert.equal(midNodes[1].status, 'completed');
  assert.equal(midNodes[1].isReplayable, true);
  assert.equal(midNodes[1].scrollsCollected, 2);
  assert.equal(midNodes[2].status, 'completed');
  assert.equal(midNodes[2].scrollsCollected, 1);
  assert.equal(midNodes[3].status, 'current');
  assert.equal(midNodes[3].playable, true);
  assert.equal(midNodes[3].isCompleted, false);
  assert.equal(midNodes[4].status, 'locked');

  const midSummary = computeJourneyProgressSummary(midNodes);
  assert.equal(midSummary.completedCount, 3);
  assert.equal(midSummary.unlockedCount, 4);
  assert.equal(midSummary.percentComplete, 43);
  assert.equal(midSummary.totalScrollsCollected, 5);

  const midRoutes = buildRouteSegments(midNodes);
  assert.equal(midRoutes.length, 6);
  assert.equal(midRoutes[0].state, 'traversed'); // I -> II
  assert.equal(midRoutes[1].state, 'traversed'); // II -> III
  assert.equal(midRoutes[2].state, 'traversed'); // III -> IV (IV unlocked & III completed)
  assert.equal(midRoutes[3].state, 'active');    // IV (current) -> V
  assert.equal(midRoutes[4].state, 'locked');    // V -> VI
  assert.equal(midRoutes[5].state, 'locked');    // VI -> VII

  // 4. Actively replaying completed Act II while Act IV remains unlocked frontier
  const replayNodes = buildHistoricalMapNodes({
    currentStageId: 1,
    highestUnlockedStage: 3,
    completedStageIds: [0, 1, 2],
    collectedScrollIds: [HISTORICAL_SCROLLS[0][0].id, HISTORICAL_SCROLLS[1][0].id],
    isPlaying: true,
  });
  assert.equal(replayNodes[1].status, 'current');
  assert.equal(replayNodes[1].isCurrent, true);
  assert.equal(replayNodes[1].isCompleted, true);
  assert.equal(replayNodes[1].isReplayable, true);
  assert.equal(replayNodes[3].status, 'unlocked');
  assert.equal(replayNodes[3].playable, true);
});

test('Historical map opening camera-pan stays strictly clamped inside parchment bounds and tours chronological waypoints into overview', () => {
  const scale = 1.62;
  const maxOffset = 50 * (1 - 1 / scale);

  // 1. Clamping invariant across all 7 Acts and extreme corners prevents exposing blank space outside map edges
  for (const [x, y] of [
    [0, 0],
    [MAP_VIEWBOX_WIDTH, 0],
    [0, MAP_VIEWBOX_HEIGHT],
    [MAP_VIEWBOX_WIDTH, MAP_VIEWBOX_HEIGHT],
    ...Object.values(STAGE_MAP_COORDS).map((c) => [c.x, c.y] as [number, number]),
  ]) {
    const cam = computeClampedCameraForPoint(x, y, scale);
    assert.ok(Math.abs(cam.txPct) <= maxOffset + 1e-6, `txPct ${cam.txPct} exceeded clamp ${maxOffset}`);
    assert.ok(Math.abs(cam.tyPct) <= maxOffset + 1e-6, `tyPct ${cam.tyPct} exceeded clamp ${maxOffset}`);
  }

  // 2. Waypoints always trace chronological China progression starting at Act I
  assert.deepEqual(buildOpeningPanWaypoints(0), [0]);
  assert.deepEqual(buildOpeningPanWaypoints(3), [0, 1, 2, 3]);
  assert.deepEqual(buildOpeningPanWaypoints(6), [0, 1, 2, 3, 4, 5, 6]);

  // 3. Multi-stage sweep (Acts I -> II -> III -> IV) pans smoothly across all waypoints then settles to overview
  const waypoints = buildOpeningPanWaypoints(3);
  const start = evaluateOpeningCameraPan(waypoints, 0);
  assert.equal(start.phase, 'panning');
  assert.equal(start.activeStageId, 0);
  assert.equal(start.done, false);
  assert.ok(start.scale > 1.5);

  const visited = new Set<number>();
  let sawSettling = false;
  for (let ms = 0; ms <= start.totalDurationMs; ms += 80) {
    const state = evaluateOpeningCameraPan(waypoints, ms);
    visited.add(state.activeStageId);
    if (state.phase === 'settling') sawSettling = true;
    assert.ok(state.scale >= 1 && state.scale <= 1.65);
  }
  assert.deepEqual([...visited].sort(), [0, 1, 2, 3]);
  assert.equal(sawSettling, true);

  const end = evaluateOpeningCameraPan(waypoints, start.totalDurationMs + 50);
  assert.equal(end.phase, 'overview');
  assert.equal(end.scale, 1);
  assert.equal(end.txPct, 0);
  assert.equal(end.tyPct, 0);
  assert.equal(end.activeStageId, 3);
  assert.equal(end.done, true);

  // 4. Fresh save (Act I only) still performs a gentle zoom-in & pull-back settle cleanly
  const freshMid = evaluateOpeningCameraPan([0], 500);
  assert.equal(freshMid.phase, 'panning');
  assert.ok(freshMid.scale > 1.4);
  const freshEnd = evaluateOpeningCameraPan([0], freshMid.totalDurationMs + 50);
  assert.equal(freshEnd.phase, 'overview');
  assert.equal(freshEnd.scale, 1);
  assert.equal(freshEnd.done, true);
});

test('Chibi protagonist enforces 28x28 proportions (~45% head / 30% torso / 25% legs), deltaTime walkFrame cycle, circular foot lift, 25% darker rear leg, and same-direction boots', () => {
  // 1. True Chibi anatomical proportions on 28px logical grid
  const headRatio = CHIBI_PROPORTIONS.headHeightPx / CHIBI_PROPORTIONS.totalHeightPx;
  const torsoRatio = CHIBI_PROPORTIONS.torsoHeightPx / CHIBI_PROPORTIONS.totalHeightPx;
  const legsRatio = CHIBI_PROPORTIONS.legsHeightPx / CHIBI_PROPORTIONS.totalHeightPx;
  assert.equal(CHIBI_PROPORTIONS.totalHeightPx, 28);
  assert.ok(headRatio >= 0.42 && headRatio <= 0.48, `Head ratio ${headRatio} should be ~45%`);
  assert.ok(torsoRatio >= 0.27 && torsoRatio <= 0.32, `Torso ratio ${torsoRatio} should be ~30%`);
  assert.ok(legsRatio >= 0.22 && legsRatio <= 0.27, `Legs ratio ${legsRatio} should be ~25%`);

  // 2. Game loop updates animTimer & walkFrame (1..4) with deltaTime when moving on ground, and resets to 0 when stopped
  const floor = makeFloor();
  const p = createInitialPlayer(140, 354);
  for (let i = 0; i < 4; i++) {
    stepPlayerPhysics(p, emptyInput(), [floor], 0.016, 2000, 0, () => 1);
  }
  assert.equal(p.grounded, true);
  assert.equal(p.animTimer, 0);
  assert.equal(p.walkFrame, 0);

  const seenWalkFrames = new Set<number>();
  for (let i = 0; i < 36; i++) {
    stepPlayerPhysics(p, { ...emptyInput(), right: true }, [floor], 0.016, 2000, 0, () => 1);
    if (Math.abs(p.vx) > 0.1) {
      assert.ok(p.animTimer > 0, 'animTimer must advance with deltaTime while running');
      seenWalkFrames.add(p.walkFrame);
    }
  }
  assert.deepEqual([...seenWalkFrames].sort(), [1, 2, 3, 4], 'Running must cycle through walk frames 1..4');

  // Stopping resets animTimer and walkFrame cleanly to 0
  p.vx = 0;
  stepPlayerPhysics(p, emptyInput(), [floor], 0.016, 2000, 0, () => 1);
  assert.equal(p.animTimer, 0);
  assert.equal(p.walkFrame, 0);

  // 3. Idle pose: both boots planted flat on hitbox bottom (liftY=0), side-by-side (2-3px stagger), BOTH facing right (+1)
  const idlePose = computeChibiPoseKinematics(p, 0);
  assert.equal(idlePose.walkFrame, 0);
  assert.equal(idlePose.frontLeg.liftY, 0);
  assert.equal(idlePose.backLeg.liftY, 0);
  const idleFootGap = Math.abs(idlePose.frontLeg.footX - idlePose.backLeg.footX);
  assert.ok(idleFootGap >= 2 && idleFootGap <= 3, `Idle feet stagger should be 2-3px (got ${idleFootGap})`);
  assert.equal(idlePose.frontLeg.toeDir, 1);
  assert.equal(idlePose.backLeg.toeDir, 1);

  // 4. Running frames 1..4: circular step arc lifts advancing foot 2-3px, adds 1px vertical body bob, and BOTH toes always face +1
  p.vx = 200;
  for (const wf of [1, 2, 3, 4] as const) {
    p.walkFrame = wf;
    const pose = computeChibiPoseKinematics(p, 0);
    assert.equal(pose.frontLeg.toeDir, 1, `Front boot must point forward on frame ${wf}`);
    assert.equal(pose.backLeg.toeDir, 1, `Back boot must point forward on frame ${wf}`);
    if (wf === 2 || wf === 4) {
      assert.equal(pose.bodyBobY, 1, `Passing frame ${wf} must apply 1px vertical head/torso bob`);
      const liftedFoot = wf === 2 ? pose.backLeg : pose.frontLeg;
      const plantedFoot = wf === 2 ? pose.frontLeg : pose.backLeg;
      assert.ok(liftedFoot.liftY >= 2 && liftedFoot.liftY <= 3, `Advancing foot must lift 2-3px on passing frame ${wf}`);
      assert.equal(plantedFoot.liftY, 0, `Supporting foot must stay planted flat on ground on frame ${wf}`);
    }
  }

  // 5. Rear leg palette is ~25% darker than front leg palette in both stances
  const lum = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b;
  };
  for (const stance of ['blue', 'red'] as const) {
    const pal = CHIBI_HERO_PALETTES[stance];
    const pantRatio = lum(pal.backPantHi) / lum(pal.frontPantHi);
    const bootRatio = lum(pal.backBootHi) / lum(pal.frontBootHi);
    assert.ok(pantRatio >= 0.68 && pantRatio <= 0.78, `${stance} rear trouser should be ~25% darker (got ratio ${pantRatio.toFixed(2)})`);
    assert.ok(bootRatio >= 0.66 && bootRatio <= 0.78, `${stance} rear boot should be ~25% darker (got ratio ${bootRatio.toFixed(2)})`);
  }
});

test('BackgroundMusicManager defines unique chiptune tracks for all 7 stages, schedules seamless 32-step loops, crossfades smoothly, and links volume to mute state', () => {
  // 1. All 7 historical stages map 1-to-1 to distinct stage-specific 32-step chiptune tracks
  const stageTracks = ([0, 1, 2, 3, 4, 5, 6] as const).map((id) => getTrackForStage(id));
  assert.equal(new Set(stageTracks).size, 7, 'Every one of the 7 stages must have its own unique chiptune track');

  const allTrackIds = Object.keys(CHIPTUNE_TRACKS) as Array<keyof typeof CHIPTUNE_TRACKS>;
  assert.equal(allTrackIds.length, 10, 'Should have title + 7 stage tracks + boss + ending');
  const melodies = new Set<string>();
  for (const id of allTrackIds) {
    const spec = CHIPTUNE_TRACKS[id];
    assert.equal(spec.lead.length, 32, `${id} lead must be 32 steps`);
    assert.equal(spec.bass.length, 32, `${id} bass must be 32 steps`);
    assert.equal(spec.arp.length, 32, `${id} arp must be 32 steps`);
    assert.ok(spec.bpm >= 80 && spec.bpm <= 170, `${id} BPM ${spec.bpm} should be in playable chiptune range`);
    assert.ok(spec.title.length > 3);
    melodies.add(spec.lead.join(','));
  }
  assert.equal(melodies.size, 10, 'Every track must have a distinct melody');

  // 2. Seamless lookahead looping across the 31 -> 0 wraparound boundary with exact step timing
  const stepSec = 0.25;
  const pass1 = computeLookaheadSteps(10.0, 9.95, 0.4, stepSec, 30, 32);
  assert.deepEqual(
    pass1.events.map((e) => e.stepIndex),
    [30, 31],
    'Lookahead pass 1 should schedule steps 30 and 31'
  );
  assert.equal(pass1.nextStep, 0, 'Step index must wrap seamlessly from 31 to 0');
  assert.ok(Math.abs(pass1.nextNoteTime - 10.5) < 1e-9, 'Next note timestamp must advance without drift');

  const pass2 = computeLookaheadSteps(pass1.nextNoteTime, 10.45, 0.4, stepSec, pass1.nextStep, 32);
  assert.deepEqual(
    pass2.events.map((e) => e.stepIndex),
    [0, 1],
    'Lookahead pass 2 should continue seamlessly on steps 0 and 1'
  );
  assert.ok(Math.abs(pass2.events[0].time - (pass1.events[1].time + stepSec)) < 1e-9, 'Zero gap across loop wrap');

  // 3. Equal-power crossfade maintains smooth energy across stage transitions
  const cfStart = computeCrossfadeGains(0);
  const cfMid = computeCrossfadeGains(0.5);
  const cfEnd = computeCrossfadeGains(1);
  assert.ok(Math.abs(cfStart.outgoing - 1) < 1e-6 && Math.abs(cfStart.incoming) < 1e-6);
  assert.ok(Math.abs(cfEnd.outgoing) < 1e-6 && Math.abs(cfEnd.incoming - 1) < 1e-6);
  const midPower = cfMid.outgoing * cfMid.outgoing + cfMid.incoming * cfMid.incoming;
  assert.ok(Math.abs(midPower - 1) < 1e-6, 'Equal-power crossfade must hold constant loudness at midpoint');

  // 4. Effective gain computation links user volume, mute state, and pause ducking
  const fullGain = computeEffectiveMusicGain({ volume: 0.8, muted: false, paused: false });
  const pausedGain = computeEffectiveMusicGain({ volume: 0.8, muted: false, paused: true });
  const mutedGain = computeEffectiveMusicGain({ volume: 0.8, muted: true, paused: false });
  assert.ok(fullGain > 0);
  assert.ok(pausedGain > 0 && pausedGain < fullGain, 'Paused state should smoothly duck music gain');
  assert.equal(mutedGain, 0, 'Muted state must force effective music gain to 0');

  // 5. BackgroundMusicManager + RetroAudioEngine bidirectional mute <-> volume synchronization & stage transitions
  const mgr = new BackgroundMusicManager(0.8);
  assert.equal(mgr.getCurrentTrack(), 'title');
  mgr.transitionToStage(0);
  assert.equal(mgr.getCurrentTrack(), 'stage0');
  assert.equal(mgr.getState().trackTitle, 'Porto de Cantão');
  mgr.transitionToStage(5);
  assert.equal(mgr.getCurrentTrack(), 'stage5');
  assert.equal(mgr.getState().trackTitle, 'Neon de Shenzhen');
  mgr.transitionTo('boss');
  assert.equal(mgr.getCurrentTrack(), 'boss');

  const engineAudio = new RetroAudioEngine();
  engineAudio.setMusicVolume(0.6);
  assert.equal(engineAudio.isMuted(), false);
  assert.ok(Math.abs(engineAudio.getMusicVolume() - 0.6) < 1e-6);
  engineAudio.setMuted(true);
  assert.equal(engineAudio.isMuted(), true);
  assert.ok(Math.abs(engineAudio.getMusicVolume() - 0.6) < 1e-6, 'Muting must preserve user volume preference');
  // Raising volume above 0 while muted automatically unmutes
  engineAudio.setMusicVolume(0.45);
  assert.equal(engineAudio.isMuted(), false, 'Adjusting volume > 0 while muted must unmute cleanly');
  assert.ok(Math.abs(engineAudio.getMusicVolume() - 0.45) < 1e-6);
  // Dragging volume to 0 then explicitly unmuting restores audible default volume
  engineAudio.setMusicVolume(0);
  engineAudio.setMuted(true);
  engineAudio.setMuted(false);
  assert.equal(engineAudio.isMuted(), false);
  assert.equal(engineAudio.getMusicVolume(), DEFAULT_MUSIC_VOLUME);
});



