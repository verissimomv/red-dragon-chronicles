import { HISTORICAL_SCROLLS } from './historicalScrolls';
import type {
  CampfireNode,
  Enemy,
  Hazard,
  HeartPickup,
  Platform,
  ScrollPickup,
  StageDefinition,
  StageId,
  WeaponId,
  WeaponPickup,
} from './types';

function makePlatform(
  id: string,
  kind: Platform['kind'],
  x: number,
  y: number,
  w: number,
  h: number,
  extra: Partial<Platform> = {}
): Platform {
  // CRITICAL: Every moving or suspended platform is automatically oneWay=true
  // so jumping onto its edge or riding it NEVER throws the player backwards!
  const autoOneWay = Boolean(extra.moveAxis) || extra.oneWay;
  return {
    id,
    kind,
    x,
    y,
    w,
    h,
    originX: x,
    originY: y,
    prevX: x,
    prevY: y,
    ...extra,
    oneWay: autoOneWay,
  };
}

function makeEnemy(
  id: string,
  archetype: Enemy['archetype'],
  x: number,
  y: number,
  patrolMinX: number,
  patrolMaxX: number,
  hp = 3,
  shielded = false
): Enemy {
  const dims =
    archetype === 'naval_cannon'
      ? { w: 48, h: 36 }
      : archetype === 'hover_orbiter'
      ? { w: 36, h: 36 }
      : archetype === 'shielded_enforcer'
      ? { w: 40, h: 50 }
      : { w: 34, h: 46 };
  return {
    id,
    archetype,
    x,
    y,
    w: dims.w,
    h: dims.h,
    vx: 0,
    vy: 0,
    originX: x,
    originY: y,
    patrolMinX,
    patrolMaxX,
    facing: -1,
    hp,
    maxHp: hp,
    state: 'patrol',
    stateTimer: 0,
    cooldown: 1.2,
    hitFlash: 0,
    shielded,
    koTimer: 0,
    koRotation: 0,
    animPhase: Math.random() * Math.PI * 2,
  };
}

function makeScrolls(stageId: StageId, coords: Array<[number, number]>): ScrollPickup[] {
  const list = HISTORICAL_SCROLLS[stageId];
  return list.map((data, i) => ({
    id: data.id,
    data,
    x: coords[i][0],
    y: coords[i][1],
    collected: false,
    bobPhase: i * 1.4,
  }));
}

function makeHearts(stageId: StageId, coords: Array<[number, number]>): HeartPickup[] {
  return coords.map(([x, y], i) => ({
    id: `s${stageId + 1}-heart-${i + 1}`,
    x,
    y,
    healAmount: 1,
    collected: false,
    bobPhase: i * 1.9,
  }));
}

function makeWeaponPickup(stageId: StageId, weaponId: WeaponId, x: number, y: number): WeaponPickup[] {
  return [
    {
      id: `s${stageId + 1}-weapon-${weaponId}`,
      weaponId,
      x,
      y,
      collected: false,
      bobPhase: 0.4,
    },
  ];
}

export function buildStage(stageId: StageId): StageDefinition {
  // =========================================================================
  // ATO I (1839–1900): O Eclipse de Cantão · Boss: Encouraçado Nemesis
  // =========================================================================
  if (stageId === 0) {
    const platforms: Platform[] = [
      makePlatform('s1-p1', 'wood_pier', 0, 500, 620, 180),
      makePlatform('s1-p2', 'wood_pier', 320, 408, 150, 20, { oneWay: true }),
      // Floating barge (oneWay: true via autoOneWay -> NEVER pushes player backwards!)
      makePlatform('s1-p3', 'wood_pier', 690, 480, 230, 34, {
        moveAxis: 'y',
        moveRange: 14,
        moveSpeed: 1.5,
        movePhase: 0,
      }),
      makePlatform('s1-p4', 'wood_pier', 990, 470, 540, 210),
      makePlatform('s1-w1', 'breakable_wall', 1240, 356, 38, 114, { broken: false }),
      makePlatform('s1-p5', 'wood_pier', 1100, 340, 130, 20, { oneWay: true }),
      makePlatform('s1-p6', 'wood_pier', 1610, 485, 440, 195),
      makePlatform('s1-p7', 'wood_pier', 1700, 368, 150, 20, { oneWay: true }),
      makePlatform('s1-p8', 'wood_pier', 1920, 308, 150, 20, { oneWay: true }),
      // Floating harbor pontoon
      makePlatform('s1-p9', 'wood_pier', 2130, 465, 220, 34, {
        moveAxis: 'x',
        moveRange: 50,
        moveSpeed: 1.2,
        movePhase: 0.6,
      }),
      // Boss Arena Quay: Encouraçado Nemesis
      makePlatform('s1-boss-floor', 'wood_pier', 2460, 510, 1080, 170),
      makePlatform('s1-boss-l', 'wood_pier', 2590, 390, 150, 20, { oneWay: true }),
      makePlatform('s1-boss-r', 'wood_pier', 3250, 390, 150, 20, { oneWay: true }),
    ];

    const hazards: Hazard[] = [
      {
        id: 's1-h1',
        kind: 'opium_smoke',
        x: 1670,
        y: 426,
        w: 220,
        h: 58,
        phase: 0,
        cycleDuration: 5.0,
        activeDuration: 3.0,
        telegraphDuration: 0.7,
        state: 'active',
      },
      {
        id: 's1-h2',
        kind: 'opium_smoke',
        x: 2800,
        y: 452,
        w: 170,
        h: 58,
        phase: 1.6,
        cycleDuration: 5.4,
        activeDuration: 2.5,
        telegraphDuration: 0.8,
        state: 'idle',
      },
    ];

    const enemies: Enemy[] = [
      makeEnemy('s1-e1', 'patrol_charger', 1080, 424, 1010, 1210, 3),
      makeEnemy('s1-e2', 'naval_cannon', 1460, 434, 1460, 1460, 4),
      makeEnemy('s1-e3', 'hover_orbiter', 1840, 285, 1720, 1980, 2),
      makeEnemy('s1-e4', 'shielded_enforcer', 1960, 435, 1890, 2020, 3, true),
    ];

    return {
      id: 0,
      numberLabel: 'ATO I',
      years: '1839–1900',
      title: 'O Eclipse de Cantão',
      subtitle: 'Guerras do Ópio, Taiping e Boxers',
      worldWidth: 3580,
      worldHeight: 680,
      spawnX: 90,
      spawnY: 448,
      goalX: 3440,
      goalY: 430,
      hasBoss: true,
      bossArenaX: 2490,
      bossConfig: {
        archetype: 'nemesis_ironclad',
        name: 'Encouraçado Nemesis',
        subtitle: 'Torres de Extraterritorialidade · 1841',
        maxHp: 22,
      },
      palette: {
        skyTop: '#161730',
        skyMid: '#26284a',
        skyBottom: '#3a3b61',
        accent: '#e85d3f',
        fog: 'rgba(130, 180, 155, 0.24)',
      },
      platforms,
      hazards,
      enemies,
      scrolls: makeScrolls(0, [
        [395, 368],
        [1995, 268],
        [2665, 350],
      ]),
      hearts: makeHearts(0, [
        [1165, 302],
        [1775, 330],
        [3325, 350],
      ]),
      weapons: makeWeaponPickup(0, 'dadao', 525, 462),
    };
  }

  // =========================================================================
  // ATO II (1911–1927): A República Fragmentada · Boss: Trem Blindado do Warlord
  // =========================================================================
  if (stageId === 1) {
    const platforms: Platform[] = [
      makePlatform('s2-p1', 'plaza_stone', 0, 500, 520, 180),
      makePlatform('s2-p2', 'plaza_stone', 320, 400, 150, 20, { oneWay: true }),
      // Moving armored railway cars (all oneWay=true!)
      makePlatform('s2-rc1', 'rail_car', 610, 465, 230, 34, {
        moveAxis: 'x',
        moveRange: 85,
        moveSpeed: 1.35,
        movePhase: 0,
      }),
      makePlatform('s2-p3', 'plaza_stone', 960, 465, 480, 215),
      makePlatform('s2-w1', 'breakable_wall', 1200, 351, 38, 114, { broken: false }),
      makePlatform('s2-p4', 'plaza_stone', 1050, 345, 135, 20, { oneWay: true }),
      makePlatform('s2-rc2', 'rail_car', 1550, 430, 240, 34, {
        moveAxis: 'x',
        moveRange: 105,
        moveSpeed: 1.6,
        movePhase: 1.4,
      }),
      makePlatform('s2-p5', 'plaza_stone', 1930, 445, 440, 235),
      makePlatform('s2-p6', 'plaza_stone', 2060, 325, 160, 20, { oneWay: true }),
      // Boss Arena: Armored Warlord Railway Yard
      makePlatform('s2-boss-floor', 'plaza_stone', 2460, 510, 1080, 170),
      makePlatform('s2-boss-l', 'rail_car', 2620, 388, 160, 24, { oneWay: true }),
      makePlatform('s2-boss-r', 'rail_car', 3200, 388, 160, 24, { oneWay: true }),
    ];

    const hazards: Hazard[] = [
      {
        id: 's2-h1',
        kind: 'furnace_vent',
        x: 1320,
        y: 350,
        w: 44,
        h: 115,
        phase: 0,
        cycleDuration: 4.4,
        activeDuration: 1.4,
        telegraphDuration: 0.75,
        state: 'idle',
      },
    ];

    const enemies: Enemy[] = [
      makeEnemy('s2-e1', 'patrol_charger', 1050, 419, 980, 1170, 3),
      makeEnemy('s2-e2', 'hover_orbiter', 1650, 305, 1520, 1780, 3),
      makeEnemy('s2-e3', 'shielded_enforcer', 2140, 395, 2000, 2310, 4, true),
      makeEnemy('s2-e4', 'naval_cannon', 2310, 409, 2310, 2310, 4),
    ];

    return {
      id: 1,
      numberLabel: 'ATO II',
      years: '1911–1927',
      title: 'A República Fragmentada',
      subtitle: 'Revolução Xinhai, 4 de Maio e Warlords',
      worldWidth: 3580,
      worldHeight: 680,
      spawnX: 90,
      spawnY: 448,
      goalX: 3440,
      goalY: 430,
      hasBoss: true,
      bossArenaX: 2490,
      bossConfig: {
        archetype: 'warlord_train',
        name: 'Trem Blindado do Warlord',
        subtitle: 'Locomotiva da Fragmentação · 1924',
        maxHp: 24,
      },
      palette: {
        skyTop: '#241e33',
        skyMid: '#59333c',
        skyBottom: '#a65d4e',
        accent: '#f5b83d',
        fog: 'rgba(235, 180, 120, 0.20)',
      },
      platforms,
      hazards,
      enemies,
      scrolls: makeScrolls(1, [
        [395, 360],
        [1115, 305],
        [2140, 285],
      ]),
      hearts: makeHearts(1, [
        [1280, 428],
        [2000, 408],
        [2700, 348],
      ]),
      weapons: makeWeaponPickup(1, 'may4_staff', 445, 462),
    };
  }

  // =========================================================================
  // ATO III (1927–1949): A Longa Marcha e o Cadinho · Boss: Fortaleza de Cerco
  // =========================================================================
  if (stageId === 2) {
    const platforms: Platform[] = [
      makePlatform('s3-p1', 'snow_rock', 0, 500, 500, 180, { icy: false }),
      makePlatform('s3-p2', 'snow_rock', 575, 455, 250, 225, { icy: true }),
      // Luding Suspension Chain Bridge (seamless overlapping oneWay segments!)
      makePlatform('s3-cb1', 'chain_bridge', 815, 452, 165, 20, { oneWay: true }),
      makePlatform('s3-cb2', 'chain_bridge', 970, 456, 165, 20, { oneWay: true }),
      makePlatform('s3-cb3', 'chain_bridge', 1125, 452, 165, 20, { oneWay: true }),
      makePlatform('s3-p3', 'snow_rock', 1280, 445, 460, 235, { icy: true }),
      makePlatform('s3-w1', 'breakable_wall', 1525, 331, 40, 114, { broken: false }),
      makePlatform('s3-p4', 'snow_rock', 1355, 325, 145, 22, { oneWay: true }),
      // Second high ridge & chain bridge
      makePlatform('s3-p5', 'snow_rock', 1825, 395, 210, 285, { icy: true }),
      makePlatform('s3-cb4', 'chain_bridge', 2025, 402, 175, 20, { oneWay: true }),
      makePlatform('s3-cb5', 'chain_bridge', 2190, 406, 175, 20, { oneWay: true }),
      // Boss Arena: Siege Fortress in Sichuan/Yan'an Pass
      makePlatform('s3-boss-floor', 'snow_rock', 2460, 510, 1080, 170, { icy: false }),
      makePlatform('s3-boss-l', 'chain_bridge', 2600, 390, 160, 20, { oneWay: true }),
      makePlatform('s3-boss-r', 'chain_bridge', 3220, 390, 160, 20, { oneWay: true }),
    ];

    const hazards: Hazard[] = [
      {
        id: 's3-wind1',
        kind: 'wind_zone',
        x: 820,
        y: 160,
        w: 460,
        h: 340,
        phase: 0,
        cycleDuration: 5.5,
        activeDuration: 2.4,
        telegraphDuration: 0.8,
        state: 'idle',
        windForce: -290,
      },
      {
        id: 's3-ice1',
        kind: 'icicle',
        x: 1410,
        y: 190,
        originY: 190,
        w: 22,
        h: 44,
        phase: 0,
        cycleDuration: 4.0,
        activeDuration: 1.5,
        telegraphDuration: 0.65,
        state: 'idle',
        vy: 0,
        fallen: false,
        respawnTimer: 0,
      },
      {
        id: 's3-ice2',
        kind: 'icicle',
        x: 1920,
        y: 170,
        originY: 170,
        w: 22,
        h: 44,
        phase: 1.2,
        cycleDuration: 4.0,
        activeDuration: 1.5,
        telegraphDuration: 0.65,
        state: 'idle',
        vy: 0,
        fallen: false,
        respawnTimer: 0,
      },
    ];

    const enemies: Enemy[] = [
      makeEnemy('s3-e1', 'patrol_charger', 670, 409, 595, 800, 3),
      makeEnemy('s3-e2', 'hover_orbiter', 1040, 330, 900, 1200, 3),
      makeEnemy('s3-e3', 'shielded_enforcer', 1620, 395, 1580, 1710, 4, true),
      makeEnemy('s3-e4', 'naval_cannon', 1940, 359, 1940, 1940, 4),
    ];

    const campfires: CampfireNode[] = [
      { id: 's3-fire-1', x: 760, y: 455, lit: false },
      { id: 's3-fire-2', x: 1685, y: 445, lit: false },
      { id: 's3-fire-3', x: 2535, y: 510, lit: false },
    ];

    return {
      id: 2,
      numberLabel: 'ATO III',
      years: '1927–1949',
      title: 'A Longa Marcha e o Cadinho',
      subtitle: 'Montanhas Nevadas, Luding e Yan\'an',
      worldWidth: 3580,
      worldHeight: 680,
      spawnX: 90,
      spawnY: 448,
      goalX: 3440,
      goalY: 430,
      hasBoss: true,
      bossArenaX: 2490,
      bossConfig: {
        archetype: 'siege_fortress',
        name: 'Fortaleza de Cerco',
        subtitle: 'Guerra Total e Resistência · 1945',
        maxHp: 26,
      },
      palette: {
        skyTop: '#243652',
        skyMid: '#4c7199',
        skyBottom: '#a7c6e0',
        accent: '#d9483b',
        fog: 'rgba(225, 240, 255, 0.25)',
      },
      platforms,
      hazards,
      enemies,
      scrolls: makeScrolls(2, [
        [700, 412],
        [1425, 282],
        [2110, 355],
      ]),
      hearts: makeHearts(2, [
        [1055, 412],
        [1910, 355],
        [2680, 350],
      ]),
      weapons: makeWeaponPickup(2, 'long_march_spear', 425, 462),
      campfires,
    };
  }

  // =========================================================================
  // ATO IV (1949–1965): O Campo e a Forja · Boss: Colosso de Aço e Seca
  // =========================================================================
  if (stageId === 3) {
    const platforms: Platform[] = [
      makePlatform('s4-p1', 'rice_terrace', 0, 500, 450, 180),
      makePlatform('s4-p2', 'rice_terrace', 450, 455, 270, 225),
      makePlatform('s4-p3', 'rice_terrace', 720, 410, 300, 270),
      makePlatform('s4-p4', 'rice_terrace', 560, 320, 145, 20, { oneWay: true }),
      // Blast Furnace Complex
      makePlatform('s4-p5', 'furnace_deck', 1100, 465, 560, 215),
      makePlatform('s4-p6', 'furnace_deck', 1245, 355, 160, 20, { oneWay: true }),
      makePlatform('s4-w1', 'breakable_wall', 1460, 351, 40, 114, { broken: false }),
      // Moving steel dike/crucible elevator (oneWay=true!)
      makePlatform('s4-p7', 'furnace_deck', 1745, 430, 190, 28, {
        moveAxis: 'y',
        moveRange: 58,
        moveSpeed: 1.55,
        movePhase: 0.4,
      }),
      makePlatform('s4-p8', 'rice_terrace', 2020, 425, 360, 255),
      // Boss Arena: Colosso de Aço e Seca
      makePlatform('s4-boss-floor', 'furnace_deck', 2460, 510, 1080, 170),
      makePlatform('s4-boss-l', 'rice_terrace', 2600, 390, 160, 22, { oneWay: true }),
      makePlatform('s4-boss-r', 'furnace_deck', 3220, 390, 160, 22, { oneWay: true }),
    ];

    const hazards: Hazard[] = [
      {
        id: 's4-f1',
        kind: 'furnace_vent',
        x: 1210,
        y: 350,
        w: 44,
        h: 115,
        phase: 0,
        cycleDuration: 4.2,
        activeDuration: 1.4,
        telegraphDuration: 0.75,
        state: 'idle',
      },
      {
        id: 's4-f2',
        kind: 'furnace_vent',
        x: 1565,
        y: 350,
        w: 44,
        h: 115,
        phase: 1.8,
        cycleDuration: 4.2,
        activeDuration: 1.4,
        telegraphDuration: 0.75,
        state: 'idle',
      },
    ];

    const enemies: Enemy[] = [
      makeEnemy('s4-e1', 'patrol_charger', 830, 364, 740, 990, 3),
      makeEnemy('s4-e2', 'hover_orbiter', 1390, 270, 1260, 1590, 3),
      makeEnemy('s4-e3', 'shielded_enforcer', 2160, 375, 2050, 2320, 4, true),
    ];

    return {
      id: 3,
      numberLabel: 'ATO IV',
      years: '1949–1965',
      title: 'O Campo e a Forja',
      subtitle: 'Reforma Agrária, Comunas e Altos-Fornos',
      worldWidth: 3580,
      worldHeight: 680,
      spawnX: 90,
      spawnY: 448,
      goalX: 3440,
      goalY: 430,
      hasBoss: true,
      bossArenaX: 2490,
      bossConfig: {
        archetype: 'steel_drought_colossus',
        name: 'Colosso de Aço e Seca',
        subtitle: 'Voluntarismo e Limites Materiais · 1960',
        maxHp: 28,
      },
      palette: {
        skyTop: '#4a2b3d',
        skyMid: '#944a3a',
        skyBottom: '#de9049',
        accent: '#f0a63a',
        fog: 'rgba(232, 134, 72, 0.2)',
      },
      platforms,
      hazards,
      enemies,
      scrolls: makeScrolls(3, [
        [630, 278],
        [1525, 420],
        [2220, 382],
      ]),
      hearts: makeHearts(3, [
        [1320, 315],
        [2090, 386],
        [2680, 350],
      ]),
      weapons: makeWeaponPickup(3, 'furnace_hammer', 930, 372),
    };
  }

  // =========================================================================
  // ATO V (1966–1976): O Turbilhão Vermelho · Boss: Monólito dos Megafones
  // =========================================================================
  if (stageId === 4) {
    const platforms: Platform[] = [
      makePlatform('s5-p1', 'plaza_stone', 0, 505, 500, 175, { hasDazibao: true }),
      // Multi-tiered library & archive rescue ledges (vertical exploration!)
      makePlatform('s5-p2', 'plaza_stone', 320, 395, 160, 20, { oneWay: true }),
      makePlatform('s5-p3', 'plaza_stone', 555, 310, 170, 20, { oneWay: true }),
      makePlatform('s5-p4', 'plaza_stone', 560, 495, 460, 185, { hasDazibao: true }),
      makePlatform('s5-p5', 'plaza_stone', 820, 235, 180, 20, { oneWay: true }),
      makePlatform('s5-p6', 'plaza_stone', 1100, 475, 490, 205, { hasDazibao: true }),
      makePlatform('s5-w1', 'breakable_wall', 1350, 361, 38, 114, { broken: false }),
      makePlatform('s5-p7', 'plaza_stone', 1170, 355, 155, 20, { oneWay: true }),
      // Floating Dazibao scaffold elevator (oneWay=true!)
      makePlatform('s5-p8', 'plaza_stone', 1675, 415, 190, 24, {
        moveAxis: 'y',
        moveRange: 75,
        moveSpeed: 1.5,
        movePhase: 0.2,
      }),
      makePlatform('s5-p9', 'plaza_stone', 1960, 445, 420, 235, { hasDazibao: true }),
      makePlatform('s5-p10', 'plaza_stone', 2070, 325, 170, 20, { oneWay: true }),
      // Boss Arena: Monólito dos Megafones (distorts gravity!)
      makePlatform('s5-boss-floor', 'plaza_stone', 2460, 510, 1080, 170, { hasDazibao: true }),
      makePlatform('s5-boss-l', 'plaza_stone', 2600, 375, 160, 20, { oneWay: true }),
      makePlatform('s5-boss-c', 'plaza_stone', 2920, 285, 160, 20, { oneWay: true }),
      makePlatform('s5-boss-r', 'plaza_stone', 3230, 375, 160, 20, { oneWay: true }),
    ];

    const hazards: Hazard[] = [
      {
        id: 's5-sw1',
        kind: 'sound_wave',
        x: 680,
        y: 385,
        w: 170,
        h: 110,
        phase: 0,
        cycleDuration: 4.5,
        activeDuration: 1.8,
        telegraphDuration: 0.8,
        state: 'idle',
      },
      {
        id: 's5-sw2',
        kind: 'sound_wave',
        x: 1410,
        y: 365,
        w: 165,
        h: 110,
        phase: 1.8,
        cycleDuration: 4.4,
        activeDuration: 1.7,
        telegraphDuration: 0.8,
        state: 'idle',
      },
      {
        id: 's5-sw3',
        kind: 'sound_wave',
        x: 2130,
        y: 335,
        w: 170,
        h: 110,
        phase: 0.8,
        cycleDuration: 4.3,
        activeDuration: 1.6,
        telegraphDuration: 0.75,
        state: 'idle',
      },
    ];

    const enemies: Enemy[] = [
      makeEnemy('s5-e1', 'hover_orbiter', 760, 260, 620, 920, 3),
      makeEnemy('s5-e2', 'shielded_enforcer', 1240, 425, 1130, 1320, 4, true),
      makeEnemy('s5-e3', 'patrol_charger', 2080, 399, 1980, 2320, 3),
    ];

    return {
      id: 4,
      numberLabel: 'ATO V',
      years: '1966–1976',
      title: 'O Turbilhão Vermelho',
      subtitle: 'Bibliotecas Sitiadas, Dazibao e Memória',
      worldWidth: 3580,
      worldHeight: 680,
      spawnX: 90,
      spawnY: 452,
      goalX: 3440,
      goalY: 430,
      hasBoss: true,
      bossArenaX: 2490,
      bossConfig: {
        archetype: 'megaphone_monolith',
        name: 'Monólito dos Megafones',
        subtitle: 'Tempestade Sonora e Distorção · 1969',
        maxHp: 30,
      },
      palette: {
        skyTop: '#2e161c',
        skyMid: '#6b2226',
        skyBottom: '#b84b39',
        accent: '#ffd859',
        fog: 'rgba(220, 80, 60, 0.22)',
      },
      platforms,
      hazards,
      enemies,
      scrolls: makeScrolls(4, [
        [910, 195], // High library attic scroll!
        [1465, 435], // Behind Dazibao barricade
        [2155, 285], // High archive scaffold
      ]),
      hearts: makeHearts(4, [
        [635, 272],
        [1240, 315],
        [3000, 245],
      ]),
      weapons: makeWeaponPickup(4, 'archive_codex', 400, 356),
    };
  }

  // =========================================================================
  // ATO VI (1978–2008): O Laboratório Costeiro · Boss: Muro do Protecionismo
  // =========================================================================
  if (stageId === 5) {
    const platforms: Platform[] = [
      // Transition from family rice paddies to Shenzhen port cranes!
      makePlatform('s6-p1', 'rice_terrace', 0, 500, 480, 180),
      makePlatform('s6-p2', 'port_crane', 580, 460, 220, 30, {
        moveAxis: 'x',
        moveRange: 105,
        moveSpeed: 1.65,
        movePhase: 0,
      }),
      makePlatform('s6-p3', 'port_crane', 970, 445, 480, 235),
      makePlatform('s6-w1', 'breakable_wall', 1235, 331, 38, 114, { broken: false }),
      makePlatform('s6-p4', 'port_crane', 1065, 325, 150, 20, { oneWay: true }),
      // Export gantry crane moving smoothly
      makePlatform('s6-p5', 'port_crane', 1565, 415, 230, 30, {
        moveAxis: 'x',
        moveRange: 120,
        moveSpeed: 1.9,
        movePhase: 1.3,
      }),
      makePlatform('s6-p6', 'neon_deck', 1970, 430, 410, 250),
      makePlatform('s6-p7', 'port_crane', 2085, 310, 160, 20, { oneWay: true }),
      // Boss Arena: WTO Port Terminal · Muro do Protecionismo
      makePlatform('s6-boss-floor', 'neon_deck', 2460, 510, 1080, 170),
      makePlatform('s6-boss-l', 'port_crane', 2600, 385, 160, 22, { oneWay: true }),
      makePlatform('s6-boss-r', 'port_crane', 3220, 385, 160, 22, { oneWay: true }),
    ];

    const hazards: Hazard[] = [
      {
        id: 's6-inf1',
        kind: 'inflation_wave',
        x: 1110,
        y: 345,
        w: 95,
        h: 100,
        phase: 0,
        cycleDuration: 4.1,
        activeDuration: 1.4,
        telegraphDuration: 0.75,
        state: 'idle',
      },
      {
        id: 's6-inf2',
        kind: 'inflation_wave',
        x: 2140,
        y: 330,
        w: 95,
        h: 100,
        phase: 1.6,
        cycleDuration: 4.0,
        activeDuration: 1.4,
        telegraphDuration: 0.75,
        state: 'idle',
      },
    ];

    const enemies: Enemy[] = [
      makeEnemy('s6-e1', 'hover_orbiter', 750, 315, 610, 910, 3),
      makeEnemy('s6-e2', 'shielded_enforcer', 1315, 395, 1280, 1410, 4, true),
      makeEnemy('s6-e3', 'patrol_charger', 2190, 384, 2000, 2320, 4),
    ];

    return {
      id: 5,
      numberLabel: 'ATO VI',
      years: '1978–2008',
      title: 'O Laboratório Costeiro',
      subtitle: 'Shenzhen, Hong Kong (1997) e OMC (2001)',
      worldWidth: 3580,
      worldHeight: 680,
      spawnX: 90,
      spawnY: 448,
      goalX: 3440,
      goalY: 430,
      hasBoss: true,
      bossArenaX: 2490,
      bossConfig: {
        archetype: 'protectionism_wall',
        name: 'Muro do Protecionismo',
        subtitle: 'Tarifas e Transferência Tecnológica · 2001',
        maxHp: 32,
      },
      palette: {
        skyTop: '#162845',
        skyMid: '#2a5478',
        skyBottom: '#e08d58',
        accent: '#38bdf8',
        fog: 'rgba(56, 189, 248, 0.18)',
      },
      platforms,
      hazards,
      enemies,
      scrolls: makeScrolls(5, [
        [1140, 282],
        [1680, 345],
        [2165, 268],
      ]),
      hearts: makeHearts(5, [
        [1020, 408],
        [2310, 392],
        [2680, 345],
      ]),
      weapons: makeWeaponPickup(5, 'sez_wrench', 385, 462),
    };
  }

  // =========================================================================
  // ATO VII (2012–2035): O Horizonte 2035 · Boss Final: Núcleo do Estado-Civilização
  // =========================================================================
  const platforms: Platform[] = [
    makePlatform('s7-p1', 'neon_deck', 0, 500, 480, 180),
    // Maglev bullet train platform #1 (oneWay=true -> ZERO pushback!)
    makePlatform('s7-m1', 'maglev_train', 600, 455, 220, 34, {
      moveAxis: 'x',
      moveRange: 110,
      moveSpeed: 1.5,
      movePhase: 0,
    }),
    makePlatform('s7-p2', 'neon_deck', 990, 435, 450, 245),
    makePlatform('s7-w1', 'breakable_wall', 1245, 321, 38, 114, { broken: false }),
    makePlatform('s7-p3', 'neon_deck', 1080, 315, 145, 20, { oneWay: true }),
    // Maglev bullet train platform #2 (oneWay=true!)
    makePlatform('s7-m2', 'maglev_train', 1580, 410, 230, 34, {
      moveAxis: 'x',
      moveRange: 130,
      moveSpeed: 1.85,
      movePhase: 1.5,
    }),
    makePlatform('s7-p4', 'neon_deck', 2020, 425, 360, 255),
    makePlatform('s7-p5', 'neon_deck', 2110, 300, 150, 20, { oneWay: true }),
    // Final Boss Arena: Shanghai 2035 Maglev Grand Terminal
    makePlatform('s7-boss-floor', 'neon_deck', 2480, 515, 1080, 165),
    makePlatform('s7-boss-l', 'neon_deck', 2600, 385, 150, 20, { oneWay: true }),
    makePlatform('s7-boss-c', 'maglev_train', 2945, 340, 160, 24, {
      oneWay: true,
      moveAxis: 'x',
      moveRange: 75,
      moveSpeed: 1.4,
      movePhase: 0,
    }),
    makePlatform('s7-boss-r', 'neon_deck', 3290, 385, 150, 20, { oneWay: true }),
  ];

  const hazards: Hazard[] = [
    {
      id: 's7-l1',
      kind: 'laser_gate',
      x: 1120,
      y: 335,
      w: 18,
      h: 100,
      phase: 0,
      cycleDuration: 4.0,
      activeDuration: 1.4,
      telegraphDuration: 0.7,
      state: 'idle',
    },
    {
      id: 's7-l2',
      kind: 'laser_gate',
      x: 2180,
      y: 325,
      w: 18,
      h: 100,
      phase: 1.6,
      cycleDuration: 3.8,
      activeDuration: 1.3,
      telegraphDuration: 0.7,
      state: 'idle',
    },
  ];

  const enemies: Enemy[] = [
    makeEnemy('s7-e1', 'hover_orbiter', 760, 315, 620, 920, 3),
    makeEnemy('s7-e2', 'shielded_enforcer', 1320, 385, 1290, 1410, 4, true),
    makeEnemy('s7-e3', 'hover_orbiter', 1730, 260, 1590, 1910, 3),
    makeEnemy('s7-e4', 'patrol_charger', 2240, 379, 2050, 2340, 3),
  ];

  return {
    id: 6,
    numberLabel: 'ATO VII',
    years: '2012–2035',
    title: 'O Horizonte 2035',
    subtitle: 'Maglev 350 km/h, Telemedicina e Energia Solar',
    worldWidth: 3600,
    worldHeight: 680,
    spawnX: 90,
    spawnY: 448,
    goalX: 3460,
    goalY: 435,
    hasBoss: true,
    bossArenaX: 2500,
    bossConfig: {
      archetype: 'civilization_core',
      name: 'Núcleo do Estado-Civilização',
      subtitle: 'Inovação, Bem-Estar e Ordem · 2035',
      maxHp: 38,
    },
    palette: {
      skyTop: '#161833',
      skyMid: '#292854',
      skyBottom: '#423668',
      accent: '#2dd4bf',
      fog: 'rgba(56, 189, 248, 0.16)',
    },
    platforms,
    hazards,
    enemies,
    scrolls: makeScrolls(6, [
      [1150, 272],
      [1675, 335],
      [2185, 258],
    ]),
    hearts: makeHearts(6, [
      [1045, 396],
      [2325, 386],
      [2675, 346],
    ]),
    weapons: makeWeaponPickup(6, 'shenzhen_emitter', 385, 462),
  };
}

export const STAGE_META: Array<{
  id: StageId;
  numberLabel: string;
  years: string;
  title: string;
  subtitle: string;
  bossName: string;
}> = [
  {
    id: 0,
    numberLabel: 'ATO I',
    years: '1839–1900',
    title: 'O Eclipse de Cantão',
    subtitle: 'Guerras do Ópio, Taiping e Boxers',
    bossName: 'Encouraçado Nemesis',
  },
  {
    id: 1,
    numberLabel: 'ATO II',
    years: '1911–1927',
    title: 'A República Fragmentada',
    subtitle: 'Revolução Xinhai, 4 de Maio e Warlords',
    bossName: 'Trem Blindado do Warlord',
  },
  {
    id: 2,
    numberLabel: 'ATO III',
    years: '1927–1949',
    title: 'A Longa Marcha e o Cadinho',
    subtitle: 'Montanhas Nevadas, Luding e Yan\'an',
    bossName: 'Fortaleza de Cerco',
  },
  {
    id: 3,
    numberLabel: 'ATO IV',
    years: '1949–1965',
    title: 'O Campo e a Forja',
    subtitle: 'Reforma Agrária, Comunas e Altos-Fornos',
    bossName: 'Colosso de Aço e Seca',
  },
  {
    id: 4,
    numberLabel: 'ATO V',
    years: '1966–1976',
    title: 'O Turbilhão Vermelho',
    subtitle: 'Bibliotecas Sitiadas e Cartazes Dazibao',
    bossName: 'Monólito dos Megafones',
  },
  {
    id: 5,
    numberLabel: 'ATO VI',
    years: '1978–2008',
    title: 'O Laboratório Costeiro',
    subtitle: 'Shenzhen, Hong Kong (1997) e OMC',
    bossName: 'Muro do Protecionismo',
  },
  {
    id: 6,
    numberLabel: 'ATO VII',
    years: '2012–2035',
    title: 'O Horizonte 2035',
    subtitle: 'Maglev 350 km/h, IA Rural e Energia Verde',
    bossName: 'Núcleo do Estado-Civilização',
  },
];
