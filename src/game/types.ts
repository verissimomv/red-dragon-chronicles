export type GamePhase =
  | 'title'
  | 'cutscene'
  | 'playing'
  | 'paused'
  | 'scroll'
  | 'crossroads'
  | 'stage_clear'
  | 'ending'
  | 'victory'
  | 'gameover';

export type CutsceneId =
  | 'prologue'
  | 't12'
  | 't23'
  | 't34'
  | 't45'
  | 't56'
  | 't67'
  | 'boss_intro'
  | 'epilogue';

export type CutsceneSpeaker =
  | 'narrator'
  | 'wen'
  | 'lin'
  | 'student'
  | 'peasant'
  | 'professor'
  | 'engineer'
  | 'doctor'
  | 'boss';

export interface CutsceneLine {
  speaker: CutsceneSpeaker;
  speakerName: string;
  mood?: string;
  text: string;
}

export interface CutsceneDefinition {
  id: CutsceneId;
  actLabel: string;
  title: string;
  yearLabel: string;
  sceneDescription: string;
  lines: CutsceneLine[];
}

export type CrossroadsId = 'c1_1927' | 'c2_1961' | 'c3_2002';

export type GovernanceChoiceId =
  | 'urban_insurrection'
  | 'peasant_war'
  | 'ideological_mobilization'
  | 'pragmatic_science'
  | 'export_growth'
  | 'harmonious_society';

export interface CrossroadsOption {
  id: GovernanceChoiceId;
  title: string;
  subtitle: string;
  effectSummary: string;
  wenReaction: string;
  accentColor: string;
}

export interface CrossroadsDefinition {
  id: CrossroadsId;
  afterStageId: StageId;
  yearLabel: string;
  title: string;
  dilemma: string;
  options: [CrossroadsOption, CrossroadsOption];
}

export interface GovernanceModifiers {
  redDamageBonus: number;
  maxHpDelta: number;
  bluePlatformTtlMult: number;
  scrollHealsHp: boolean;
  cooldownMult: number;
  hazardSpeedMult: number;
  soundWaveShield: boolean;
  revealScrolls: boolean;
  moveSpeedMult: number;
  dashCooldownMult: number;
  invulnMult: number;
  choices: GovernanceChoiceId[];
}

export interface GlossaryEntry {
  id: string;
  title: string;
  subtitle: string;
  eraTag: string;
  summary: string;
  unlockThreshold: number;
}

export type Stance = 'blue' | 'red';

export type DifficultyMode = 'easy' | 'medium' | 'hard';

export interface DifficultyProfile {
  id: DifficultyMode;
  label: string;
  shortLabel: string;
  subtitle: string;
  description: string;
  baseMaxHp: number;
  playerDamageMult: number;
  enemyDamage: number;
  bossHeavyDamage: number;
  pitfallDamage: number;
  enemyCooldownMult: number;
  enemySpeedMult: number;
  hazardSpeedMult: number;
  bossHpMult: number;
  bossSpeedMult: number;
  invulnMult: number;
  bluePlatformTtlMult: number;
  scrollHealAmount: number;
  revealScrolls: boolean;
  heartDropChance: number;
  maxConcurrentAttackers: number;
  scoreMult: number;
}

export type StageId = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type WeaponId =
  | 'dadao'
  | 'may4_staff'
  | 'long_march_spear'
  | 'furnace_hammer'
  | 'archive_codex'
  | 'sez_wrench'
  | 'shenzhen_emitter';

export interface WeaponDefinition {
  id: WeaponId;
  stageId: StageId;
  name: string;
  shortName: string;
  era: string;
  meaning: string;
  abilityHint: string;
  damage: number;
  cooldown: number;
  accentColor: string;
}

export interface WeaponPickup {
  id: string;
  weaponId: WeaponId;
  x: number;
  y: number;
  collected: boolean;
  bobPhase: number;
}

export interface HeartPickup {
  id: string;
  x: number;
  y: number;
  healAmount: number;
  collected: boolean;
  bobPhase: number;
  vy?: number;
  fromEnemyDrop?: boolean;
}

export interface CampfireNode {
  id: string;
  x: number;
  y: number;
  lit: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Platform extends Rect {
  id: string;
  kind:
    | 'solid'
    | 'wood_pier'
    | 'rail_car'
    | 'snow_rock'
    | 'chain_bridge'
    | 'rice_terrace'
    | 'furnace_deck'
    | 'plaza_stone'
    | 'port_crane'
    | 'maglev_train'
    | 'neon_deck'
    | 'blue_ether'
    | 'breakable_wall';
  oneWay?: boolean;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  movePhase?: number;
  originX: number;
  originY: number;
  prevX?: number;
  prevY?: number;
  vx?: number;
  vy?: number;
  broken?: boolean;
  hp?: number;
  ttl?: number;
  maxTtl?: number;
  sag?: number;
  icy?: boolean;
  hasDazibao?: boolean;
}

export type HazardKind =
  | 'opium_smoke'
  | 'icicle'
  | 'furnace_vent'
  | 'sound_wave'
  | 'inflation_wave'
  | 'laser_gate'
  | 'wind_zone';

export interface Hazard extends Rect {
  id: string;
  kind: HazardKind;
  phase: number;
  cycleDuration: number;
  activeDuration: number;
  telegraphDuration: number;
  state: 'idle' | 'telegraph' | 'active';
  windForce?: number;
  originY?: number;
  vy?: number;
  fallen?: boolean;
  respawnTimer?: number;
  suppressedTimer?: number;
}

export type EnemyArchetype =
  | 'naval_cannon'
  | 'patrol_charger'
  | 'hover_orbiter'
  | 'shielded_enforcer';

export interface Enemy extends Rect {
  id: string;
  archetype: EnemyArchetype;
  x: number;
  y: number;
  vx: number;
  vy: number;
  originX: number;
  originY: number;
  patrolMinX: number;
  patrolMaxX: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  state: 'patrol' | 'telegraph' | 'attack' | 'recover' | 'stunned' | 'ko';
  stateTimer: number;
  cooldown: number;
  hitFlash: number;
  shielded: boolean;
  koTimer: number;
  koRotation: number;
  animPhase: number;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  fromPlayer: boolean;
  damage: number;
  kind:
    | 'cannonball'
    | 'opium_orb'
    | 'snow_shard'
    | 'ember'
    | 'laser_bolt'
    | 'red_wave'
    | 'boss_orb'
    | 'boss_beam'
    | 'pamphlet_wave'
    | 'spear_thrust'
    | 'hammer_wave'
    | 'codex_pulse'
    | 'sez_arc'
    | 'photon_beam';
  gravity: number;
  life: number;
  maxLife: number;
  piercing?: boolean;
  breaker?: boolean;
  bossArchetype?: BossArchetype;
}

export interface HistoricalScrollData {
  id: string;
  stageId: StageId;
  index: 1 | 2 | 3;
  year: string;
  title: string;
  eraLabel: string;
  summary: string;
  fact: string;
}

export interface ScrollPickup {
  id: string;
  data: HistoricalScrollData;
  x: number;
  y: number;
  collected: boolean;
  bobPhase: number;
}

export type BossArchetype =
  | 'nemesis_ironclad'
  | 'warlord_train'
  | 'siege_fortress'
  | 'steel_drought_colossus'
  | 'megaphone_monolith'
  | 'protectionism_wall'
  | 'civilization_core';

export interface BossState {
  active: boolean;
  defeated: boolean;
  archetype: BossArchetype;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  shieldActive: boolean;
  shieldHp: number;
  action: 'hover' | 'telegraph_dash' | 'dash_sweep' | 'telegraph_barrage' | 'barrage' | 'telegraph_slam' | 'slam' | 'vulnerable' | 'ko';
  actionTimer: number;
  targetX: number;
  targetY: number;
  hitFlash: number;
  animTime: number;
  gravityDistortTimer?: number;
  segments: Array<{ x: number; y: number }>;
}

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  ridingPlatformId: string | null;
  onIce: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsRemaining: number;
  maxJumps: number;
  stance: Stance;
  weapon: WeaponId | null;
  weaponCooldown: number;
  weaponAnimTimer: number;
  confusionTimer: number;
  dashTimer: number;
  dashCooldown: number;
  dashDir: 1 | -1;
  abilityCooldown: number;
  attackTimer: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  hitFlash: number;
  scaleX: number;
  scaleY: number;
  walkDist: number;
  animTimer: number;
  walkFrame: number;
  scarfPoints: Array<{ x: number; y: number }>;
  afterimages: Array<{ x: number; y: number; facing: 1 | -1; stance: Stance; alpha: number }>;
  dead: boolean;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  secondaryColor?: string;
  outlineColor?: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag?: number;
  expandRate?: number;
  stanceTag?: Stance;
  pivotLocked?: boolean;
  pivotOffsetY?: number;
  kind: 'spark' | 'smoke' | 'snow' | 'petal' | 'shard' | 'ring' | 'diamond' | 'slash';
}

export interface StageDefinition {
  id: StageId;
  numberLabel: string;
  years: string;
  title: string;
  subtitle: string;
  worldWidth: number;
  worldHeight: number;
  spawnX: number;
  spawnY: number;
  goalX: number;
  goalY: number;
  hasBoss: boolean;
  bossArenaX?: number;
  bossConfig?: {
    archetype: BossArchetype;
    name: string;
    subtitle: string;
    maxHp: number;
  };
  palette: {
    skyTop: string;
    skyMid: string;
    skyBottom: string;
    accent: string;
    fog: string;
  };
  platforms: Platform[];
  hazards: Hazard[];
  enemies: Enemy[];
  scrolls: ScrollPickup[];
  hearts: HeartPickup[];
  weapons: WeaponPickup[];
  campfires?: CampfireNode[];
}

export interface InputSnapshot {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
  dashJustPressed: boolean;
  stanceJustPressed: boolean;
  actionJustPressed: boolean;
  weaponJustPressed?: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  difficulty: DifficultyMode;
  stageId: StageId;
  stageTitle: string;
  stageYears: string;
  hp: number;
  maxHp: number;
  stance: Stance;
  weapon: WeaponDefinition | null;
  weaponReady: boolean;
  confused: boolean;
  lowGravity: boolean;
  dashReady: boolean;
  dashCooldownPct: number;
  abilityReady: boolean;
  bluePlatformsActive: number;
  scrollsCollected: number;
  scrollsTotal: number;
  totalScrollsAcrossRun: number;
  collectedScrollIds: string[];
  governanceChoices: GovernanceChoiceId[];
  score: number;
  bestScore: number;
  elapsedTime: number;
  progressPct: number;
  highestUnlockedStage: StageId;
  completedStageIds: StageId[];
  muted: boolean;
  musicVolume: number;
  musicTrackTitle: string;
  pickupToast: { title: string; subtitle: string; accent: string } | null;
  activeScroll: HistoricalScrollData | null;
  activeCutscene: CutsceneDefinition | null;
  activeCrossroads: CrossroadsDefinition | null;
  boss: {
    active: boolean;
    archetype: BossArchetype;
    name: string;
    subtitle: string;
    hp: number;
    maxHp: number;
    phase: 1 | 2 | 3;
    shieldActive: boolean;
  } | null;
  lastSummary: {
    stageTitle: string;
    stageYears: string;
    score: number;
    bestScore: number;
    scrollsCollected: number;
    scrollsTotal: number;
    totalScrolls: number;
    clearTime: number;
    damageTaken: number;
    progressPct: number;
    bossHpPct: number | null;
    isFinalVictory: boolean;
  } | null;
}
