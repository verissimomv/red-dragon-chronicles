import test from 'node:test';
import assert from 'node:assert/strict';
import { ACT_BACKGROUNDS, computeParallaxOffset, getActBackground } from './backgrounds';
import { BOSS_THEMES, getBossTheme } from './bossThemes';
import { ENDING_ERAS, ENDING_TIMELINE, evaluateEndingState, lerpHexColor } from './endingTimeline';
import { HISTORICAL_SCROLLS } from './historicalScrolls';
import { STAGE_META, buildStage } from './levels';
import {
  HISTORICAL_CROSSROADS,
  INSTITUTIONAL_GLOSSARY,
  NARRATIVE_CUTSCENES,
  computeGovernanceModifiers,
} from './narrative';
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





