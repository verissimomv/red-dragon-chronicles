import { RetroAudioEngine } from './audio';
import { getActBackground, type ActBackgroundConfig } from './backgrounds';
import { getBossTheme } from './bossThemes';
import {
  createCombatImpactBurst,
  createLandingImpactBurst,
  createStanceSwitchBurst,
  getPlayerPivotPoint,
  type ImpactParticleSpec,
} from './impactParticles';
import { buildStage } from './levels';
import {
  HISTORICAL_CROSSROADS,
  NARRATIVE_CUTSCENES,
  computeGovernanceModifiers,
} from './narrative';
import { renderGameFrame } from './renderer';
import {
  PHYSICS,
  applyDamageToPlayer,
  calculateStageClearBonus,
  checkHeartPickup,
  checkScrollPickup,
  checkWeaponPickup,
  clampDt,
  createInitialPlayer,
  damageBoss,
  damageEnemy,
  getDifficultyProfile,
  rectsOverlap,
  scalePlayerDamage,
  stepPlayerPhysics,
} from './rules';
import { computeCanvasMetrics } from './viewport';
import { HISTORICAL_WEAPONS } from './weapons';
import type {
  BossState,
  CampfireNode,
  CrossroadsDefinition,
  CrossroadsId,
  CutsceneDefinition,
  CutsceneId,
  DifficultyMode,
  Enemy,
  FloatingText,
  GamePhase,
  GovernanceChoiceId,
  GovernanceModifiers,
  Hazard,
  HeartPickup,
  HudSnapshot,
  InputSnapshot,
  Particle,
  Platform,
  PlayerState,
  Projectile,
  ScrollPickup,
  StageDefinition,
  StageId,
  Stance,
  WeaponId,
  WeaponPickup,
} from './types';

const PARTICLE_POOL_SIZE = 340;
const BEST_SCORE_KEY = 'rdc_1839_2035_best_score';
const UNLOCKED_STAGE_KEY = 'rdc_1839_2035_unlocked_stage';
const COMPLETED_STAGES_KEY = 'rdc_1839_2035_completed_stages';
const COLLECTED_SCROLLS_KEY = 'rdc_1839_2035_scrolls';
const DIFFICULTY_KEY = 'rdc_1839_2035_difficulty';

export class RedDragonEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio = new RetroAudioEngine();
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private viewW = 1280;
  private viewH = 720;
  private logicalW = 1208;
  private readonly logicalH = 680;
  private lastHudKey = '';
  private needsRender = true;
  private resizeObserver: ResizeObserver | null = null;

  private phase: GamePhase = 'title';
  private difficulty: DifficultyMode = 'medium';
  private stageId: StageId = 0;
  private stage: StageDefinition;
  private activeBackground: ActBackgroundConfig = getActBackground(0);
  private platforms: Platform[] = [];
  private hazards: Hazard[] = [];
  private enemies: Enemy[] = [];
  private scrolls: ScrollPickup[] = [];
  private hearts: HeartPickup[] = [];
  private weapons: WeaponPickup[] = [];
  private campfires: CampfireNode[] = [];
  private floatingTexts: FloatingText[] = [];
  private projectiles: Projectile[] = [];
  private player: PlayerState;
  private boss: BossState | null = null;

  private particles: Particle[] = [];
  private particleCursor = 0;

  private cameraX = 0;
  private cameraY = 0;
  private trauma = 0;
  private hitstopTimer = 0;
  private defeatDelayTimer = 0;
  private elapsedTime = 0;
  private totalTime = 0;
  private score = 0;
  private bestScore = 0;
  private highestUnlockedStage: StageId = 0;
  private completedStageIds = new Set<StageId>();
  private overlayPaused = false;
  private damageTakenInStage = 0;
  private totalScrollsAcrossRun = 0;
  private collectedScrollIds = new Set<string>();
  private governanceChoices: GovernanceChoiceId[] = [];
  private governanceMods: GovernanceModifiers = computeGovernanceModifiers([]);
  private activeScroll: HudSnapshot['activeScroll'] = null;
  private activeCutscene: CutsceneDefinition | null = null;
  private activeCrossroads: CrossroadsDefinition | null = null;
  private pendingNextStage: StageId | null = null;
  private onCutsceneDone: (() => void) | null = null;
  private bossIntroPlayed = false;
  private pickupToast: HudSnapshot['pickupToast'] = null;
  private pickupToastTimer = 0;
  private lastSummary: HudSnapshot['lastSummary'] = null;

  private seqId = 1;
  private hudEmitTimer = 0;

  // Input state
  private heldKeys = new Set<string>();
  private justPressedKeys = new Set<string>();
  private justReleasedKeys = new Set<string>();

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = ctx;
    this.onHudUpdate = onHudUpdate;

    // Pre-allocate zero-GC particle ring buffer
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        color: '#ffffff',
        alpha: 0,
        life: 0,
        maxLife: 0.5,
        gravity: 0,
        kind: 'spark',
      });
    }

    this.loadPersistence();
    this.stage = buildStage(0);
    this.player = createInitialPlayer(this.stage.spawnX, this.stage.spawnY);
    this.loadStageEntities(0);

    this.bindEvents();
    this.resize();
    this.emitHud(true);
  }

  private loadPersistence(): void {
    try {
      const savedBest = Number(window.localStorage.getItem(BEST_SCORE_KEY) || '0');
      if (Number.isFinite(savedBest) && savedBest > 0) this.bestScore = savedBest;
      const savedStage = Number(window.localStorage.getItem(UNLOCKED_STAGE_KEY) || '0');
      if (savedStage >= 0 && savedStage <= 6) {
        this.highestUnlockedStage = savedStage as StageId;
      }
      const savedCompleted = window.localStorage.getItem(COMPLETED_STAGES_KEY);
      if (savedCompleted) {
        const parsed = JSON.parse(savedCompleted);
        if (Array.isArray(parsed)) {
          for (const rawId of parsed) {
            const num = Number(rawId);
            if (Number.isInteger(num) && num >= 0 && num <= 6) {
              this.completedStageIds.add(num as StageId);
            }
          }
        }
      }
      for (let id = 0; id < this.highestUnlockedStage; id++) {
        this.completedStageIds.add(id as StageId);
      }
      const savedScrolls = window.localStorage.getItem(COLLECTED_SCROLLS_KEY);
      if (savedScrolls) {
        const parsed = JSON.parse(savedScrolls);
        if (Array.isArray(parsed)) {
          for (const id of parsed) {
            if (typeof id === 'string') this.collectedScrollIds.add(id);
          }
          this.totalScrollsAcrossRun = this.collectedScrollIds.size;
        }
      }
      const savedDiff = window.localStorage.getItem(DIFFICULTY_KEY);
      if (savedDiff === 'easy' || savedDiff === 'medium' || savedDiff === 'hard') {
        this.difficulty = savedDiff;
      }
    } catch {
      // Ignore storage failures
    }
  }

  private savePersistence(): void {
    try {
      window.localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      window.localStorage.setItem(UNLOCKED_STAGE_KEY, String(this.highestUnlockedStage));
      window.localStorage.setItem(
        COMPLETED_STAGES_KEY,
        JSON.stringify([...this.completedStageIds].sort((a, b) => a - b))
      );
      window.localStorage.setItem(COLLECTED_SCROLLS_KEY, JSON.stringify([...this.collectedScrollIds]));
      window.localStorage.setItem(DIFFICULTY_KEY, this.difficulty);
    } catch {
      // Ignore storage failures
    }
  }

  private getEffectiveMods(): GovernanceModifiers {
    const diff = getDifficultyProfile(this.difficulty);
    return {
      ...this.governanceMods,
      bluePlatformTtlMult: this.governanceMods.bluePlatformTtlMult * diff.bluePlatformTtlMult,
      hazardSpeedMult: this.governanceMods.hazardSpeedMult * diff.hazardSpeedMult,
      invulnMult: this.governanceMods.invulnMult * diff.invulnMult,
      revealScrolls: this.governanceMods.revealScrolls || diff.revealScrolls,
    };
  }

  public setDifficulty(mode: DifficultyMode): void {
    if (this.difficulty === mode) return;
    this.difficulty = mode;
    this.savePersistence();

    // Update current player max HP & scale boss HP smoothly if changed mid-session
    const diff = getDifficultyProfile(mode);
    const nextMaxHp = Math.max(3, Math.min(12, diff.baseMaxHp + this.governanceMods.maxHpDelta));
    const hpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
    this.player.maxHp = nextMaxHp;
    this.player.hp = Math.max(1, Math.min(nextMaxHp, Math.round(hpRatio * nextMaxHp)));

    if (this.boss && !this.boss.defeated && this.stage.bossConfig) {
      const nextBossMax = Math.max(10, Math.round(this.stage.bossConfig.maxHp * diff.bossHpMult));
      const bossRatio = this.boss.maxHp > 0 ? this.boss.hp / this.boss.maxHp : 1;
      this.boss.maxHp = nextBossMax;
      this.boss.hp = Math.max(1, Math.min(nextBossMax, Math.round(bossRatio * nextBossMax)));
    }

    this.emitHud(true);
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = clampDt(rawDt);
      this.update(dt);
      const isLivePhase = this.phase === 'playing' || this.phase === 'title';
      if (isLivePhase || this.needsRender) {
        this.render();
        this.needsRender = false;
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
    this.audio.destroy();
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
    if (rect.width < 40 || rect.height < 40) return;
    this.viewW = Math.max(160, Math.floor(rect.width));
    this.viewH = Math.max(160, Math.floor(rect.height));
    // Authentic Stardew Valley pixel-art resolution: 340px virtual vertical pixels (2 world units = 1 crisp square pixel)
    const metrics = computeCanvasMetrics(this.viewW, this.viewH, this.logicalH, 0.5);
    this.logicalW = metrics.logicalW;
    this.canvas.width = metrics.canvasW;
    this.canvas.height = metrics.canvasH;
    const scaleX = metrics.canvasW / metrics.logicalW;
    const scaleY = metrics.canvasH / metrics.logicalH;
    this.ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.needsRender = true;
  }

  public getActiveBackground(): ActBackgroundConfig {
    return this.activeBackground;
  }

  private loadStageEntities(stageId: StageId, jumpToBoss = false): void {
    this.stageId = stageId;
    this.stage = buildStage(stageId);
    this.activeBackground = getActBackground(stageId);
    this.platforms = this.stage.platforms;
    this.hazards = this.stage.hazards;
    this.enemies = this.stage.enemies;
    this.scrolls = this.stage.scrolls;
    this.hearts = this.stage.hearts;
    this.weapons = this.stage.weapons;
    this.campfires = this.stage.campfires ?? [];
    this.floatingTexts = [];
    this.projectiles = [];
    this.damageTakenInStage = 0;
    this.elapsedTime = 0;
    this.activeScroll = null;
    this.activeCrossroads = null;
    this.pickupToast = null;
    this.pickupToastTimer = 0;
    this.bossIntroPlayed = jumpToBoss;
    this.defeatDelayTimer = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;

    for (const pt of this.particles) pt.active = false;

    const spawnX = jumpToBoss && this.stage.bossArenaX ? this.stage.bossArenaX + 60 : this.stage.spawnX;
    const spawnY = jumpToBoss && this.stage.bossArenaX ? 440 : this.stage.spawnY;
    const carriedWeapon = this.player ? this.player.weapon : null;
    this.player = createInitialPlayer(spawnX, spawnY, 'blue');

    // Apply Difficulty + Governance Crossroads Max Estabilidade (HP) modifiers cleanly
    const diff = getDifficultyProfile(this.difficulty);
    const adjustedMaxHp = Math.max(3, Math.min(12, diff.baseMaxHp + this.governanceMods.maxHpDelta));
    this.player.maxHp = adjustedMaxHp;
    this.player.hp = adjustedMaxHp;

    if (jumpToBoss && stageId === 6) {
      this.player.weapon = 'shenzhen_emitter';
    } else if (stageId > 0 && carriedWeapon) {
      this.player.weapon = carriedWeapon;
    }

    if (this.stage.hasBoss && this.stage.bossConfig) {
      const bx = 3160;
      const by = 240;
      const cfg = this.stage.bossConfig;
      const scaledBossHp = Math.max(10, Math.round(cfg.maxHp * diff.bossHpMult));
      this.boss = {
        active: jumpToBoss,
        defeated: false,
        archetype: cfg.archetype,
        name: cfg.name,
        subtitle: cfg.subtitle,
        x: bx,
        y: by,
        w: 112,
        h: 86,
        vx: 0,
        vy: 0,
        hp: scaledBossHp,
        maxHp: scaledBossHp,
        phase: 1,
        shieldActive: false,
        shieldHp: 0,
        action: 'hover',
        actionTimer: 1.4 / diff.bossSpeedMult,
        targetX: bx,
        targetY: by,
        hitFlash: 0,
        animTime: 0,
        gravityDistortTimer: 0,
        segments: Array.from({ length: 7 }, (_, i) => ({ x: bx + 95 + i * 26, y: by + 40 })),
      };
    } else {
      this.boss = null;
    }

    this.cameraX = Math.max(0, Math.min(this.stage.worldWidth - this.logicalW, spawnX - this.logicalW * 0.25));
    this.cameraY = 0;
  }

  public startGame(stageId: StageId = 0, jumpToBoss = false, skipPrologue = false): void {
    this.audio.unlock();
    this.clearInputs();
    if (stageId === 0) {
      this.score = 0;
      this.governanceChoices = [];
      this.governanceMods = computeGovernanceModifiers([]);
    }
    if (stageId > this.highestUnlockedStage) {
      this.highestUnlockedStage = stageId;
      this.savePersistence();
    }
    this.loadStageEntities(stageId, jumpToBoss);

    if (stageId === 0 && !skipPrologue && !jumpToBoss) {
      this.openCutscene('prologue', () => {
        this.setPhase('playing');
        this.audio.setTrackForStage(0);
        this.audio.setPaused(false);
        this.emitHud(true);
      });
      return;
    }

    this.setPhase('playing');
    if (jumpToBoss && this.stage.hasBoss) {
      this.audio.setTrack('boss');
    } else {
      this.audio.setTrackForStage(stageId);
    }
    this.audio.setPaused(false);
    this.emitHud(true);
  }

  public replayStage(stageId: StageId): void {
    this.overlayPaused = false;
    this.startGame(stageId, false, true);
  }

  public setOverlayPaused(paused: boolean): void {
    this.overlayPaused = paused;
    if (paused) {
      this.clearInputs();
    }
  }

  public openCutscene(id: CutsceneId, onDone?: () => void): void {
    this.audio.unlock();
    this.clearInputs();
    this.activeCutscene = NARRATIVE_CUTSCENES[id];
    this.onCutsceneDone =
      onDone ??
      (() => {
        if (id === 'epilogue') {
          this.openEnding();
        } else {
          this.setPhase('playing');
          this.audio.setTrackForStage(this.stageId);
          this.audio.setPaused(false);
          this.emitHud(true);
        }
      });
    this.setPhase('cutscene');
    this.audio.setPaused(true);
    if (id === 'prologue') {
      this.audio.playOceanWave();
    } else {
      this.audio.playDialogueBlip(440);
    }
    this.emitHud(true);
  }

  public completeCutscene(): void {
    if (this.phase !== 'cutscene') return;
    const cb = this.onCutsceneDone;
    this.activeCutscene = null;
    this.onCutsceneDone = null;
    this.clearInputs();
    if (cb) {
      cb();
    } else {
      this.setPhase('playing');
      this.audio.setPaused(false);
      this.emitHud(true);
    }
  }

  public playDialogueBlip(pitchHz = 420): void {
    this.audio.unlock();
    this.audio.playDialogueBlip(pitchHz);
  }

  public restartStage(): void {
    this.audio.unlock();
    this.clearInputs();
    this.loadStageEntities(this.stageId, false);
    this.setPhase('playing');
    this.audio.setTrackForStage(this.stageId);
    this.audio.setPaused(false);
    this.emitHud(true);
  }

  public openCrossroads(id: CrossroadsId, nextStageAfter?: StageId): void {
    this.audio.unlock();
    this.clearInputs();
    this.activeCrossroads = HISTORICAL_CROSSROADS[id];
    this.pendingNextStage = nextStageAfter ?? ((this.stageId + 1 <= 6 ? this.stageId + 1 : 6) as StageId);
    this.setPhase('crossroads');
    this.audio.setPaused(true);
    this.audio.playDialogueBlip(390);
    this.emitHud(true);
  }

  public selectCrossroadsChoice(choiceId: GovernanceChoiceId): void {
    if (this.phase !== 'crossroads' || !this.activeCrossroads) return;
    const chosenOpt = this.activeCrossroads.options.find((o) => o.id === choiceId);
    this.governanceChoices = [...this.governanceChoices, choiceId];
    this.governanceMods = computeGovernanceModifiers(this.governanceChoices);
    const next = this.pendingNextStage ?? ((Math.min(6, this.stageId + 1)) as StageId);
    this.activeCrossroads = null;
    this.pendingNextStage = null;
    this.audio.playSfx('scroll');
    this.beginTransitionToStage(next, chosenOpt?.wenReaction);
  }

  private beginTransitionToStage(next: StageId, wenReaction?: string): void {
    const transitionMap: Partial<Record<StageId, CutsceneId>> = {
      1: 't12',
      2: 't23',
      3: 't34',
      4: 't45',
      5: 't56',
      6: 't67',
    };
    const cutsceneId = transitionMap[next];
    this.loadStageEntities(next, false);
    if (cutsceneId) {
      this.openCutscene(cutsceneId, () => {
        this.setPhase('playing');
        this.audio.setTrackForStage(next);
        this.audio.setPaused(false);
        if (wenReaction) {
          this.pickupToast = {
            title: 'Decisão Histórica Aplicada',
            subtitle: wenReaction,
            accent: '#ffd859',
          };
          this.pickupToastTimer = 5.5;
        }
        this.emitHud(true);
      });
    } else {
      this.startGame(next, false, true);
    }
  }

  public nextStage(): void {
    if (this.stageId < 6) {
      const next = (this.stageId + 1) as StageId;
      if (next > this.highestUnlockedStage) {
        this.highestUnlockedStage = next;
        this.savePersistence();
      }
      // Encruzilhadas Históricas at the end of Acts II (1), IV (3), and VI (5)!
      const crossroadsMap: Partial<Record<StageId, CrossroadsId>> = {
        1: 'c1_1927',
        3: 'c2_1961',
        5: 'c3_2002',
      };
      const crId = crossroadsMap[this.stageId];
      if (crId) {
        this.openCrossroads(crId, next);
        return;
      }
      this.beginTransitionToStage(next);
    } else {
      this.startGame(0, false, false);
    }
  }

  public openEnding(): void {
    this.audio.unlock();
    this.clearInputs();
    this.activeCutscene = null;
    this.activeCrossroads = null;
    this.onCutsceneDone = null;
    this.setPhase('ending');
    this.audio.setTrack('ending');
    this.audio.setPaused(false);
    this.emitHud(true);
  }

  public returnToTitle(): void {
    this.clearInputs();
    this.activeCutscene = null;
    this.activeCrossroads = null;
    this.onCutsceneDone = null;
    this.loadStageEntities(0, false);
    this.setPhase('title');
    this.audio.setTrack('title');
    this.audio.setPaused(false);
    this.emitHud(true);
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.clearInputs();
      this.setPhase('paused');
      this.audio.setPaused(true);
      this.emitHud(true);
    } else if (this.phase === 'paused') {
      this.clearInputs();
      this.setPhase('playing');
      this.audio.setPaused(false);
      this.emitHud(true);
    }
  }

  public dismissScroll(): void {
    if (this.phase !== 'scroll') return;
    this.activeScroll = null;
    this.clearInputs();
    this.setPhase('playing');
    this.audio.setPaused(false);
    this.emitHud(true);
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitHud(true);
  }

  public setMusicVolume(volume: number): void {
    this.audio.unlock();
    this.audio.setMusicVolume(volume);
    this.emitHud(true);
  }

  public triggerTouchAction(action: 'jump' | 'dash' | 'stance' | 'ability' | 'weapon'): void {
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    if (action === 'jump') this.justPressedKeys.add('Space');
    if (action === 'dash') this.justPressedKeys.add('ShiftLeft');
    if (action === 'stance') this.justPressedKeys.add('KeyE');
    if (action === 'ability') this.justPressedKeys.add('KeyF');
    if (action === 'weapon') this.justPressedKeys.add('KeyX');
  }

  public setTouchDirection(dir: 'left' | 'right', active: boolean): void {
    this.audio.unlock();
    const code = dir === 'left' ? 'ArrowLeft' : 'ArrowRight';
    if (active) this.heldKeys.add(code);
    else this.heldKeys.delete(code);
  }

  public setTouchJump(active: boolean): void {
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    if (active) {
      if (!this.heldKeys.has('Space')) {
        this.justPressedKeys.add('Space');
      }
      this.heldKeys.add('Space');
    } else {
      if (this.heldKeys.has('Space')) {
        this.heldKeys.delete('Space');
        this.justReleasedKeys.add('Space');
      }
    }
  }

  private setPhase(phase: GamePhase): void {
    this.phase = phase;
    this.needsRender = true;
    const bodyState =
      phase === 'title'
        ? 'title'
        : phase === 'playing'
        ? 'playing'
        : phase === 'paused' || phase === 'scroll' || phase === 'cutscene' || phase === 'crossroads'
        ? 'paused'
        : 'gameover';
    document.body.dataset.state = bodyState;
  }

  private clearInputs(): void {
    this.heldKeys.clear();
    this.justPressedKeys.clear();
    this.justReleasedKeys.clear();
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      [
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'KeyE',
        'KeyF',
        'KeyJ',
        'KeyC',
        'KeyX',
        'KeyZ',
        'ShiftLeft',
        'ShiftRight',
      ].includes(code)
    ) {
      e.preventDefault();
    }

    this.audio.unlock();

    if (code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }

    if (this.phase === 'title') {
      if ((code === 'Enter' || code === 'Space') && !e.repeat) {
        e.preventDefault();
        e.stopPropagation();
        this.startGame(0, false, false);
      }
      return;
    }

    if (this.phase === 'cutscene' || this.phase === 'crossroads') {
      return;
    }

    if (this.phase === 'scroll') {
      if ((code === 'Enter' || code === 'Space' || code === 'Escape') && !e.repeat) {
        this.dismissScroll();
      }
      return;
    }

    if (this.phase === 'paused') {
      if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
        this.togglePause();
      }
      return;
    }

    if (this.phase === 'stage_clear') {
      if ((code === 'Enter' || code === 'Space') && !e.repeat) {
        this.nextStage();
      }
      return;
    }

    if (this.phase === 'gameover' || this.phase === 'victory') {
      if ((code === 'Enter' || code === 'Space') && !e.repeat) {
        if (this.phase === 'victory') this.startGame(0, false);
        else this.restartStage();
      }
      return;
    }

    if (this.phase === 'playing') {
      if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
        this.togglePause();
        return;
      }
      if (code === 'KeyR' && !e.repeat) {
        this.restartStage();
        return;
      }
      if (!this.heldKeys.has(code)) {
        this.justPressedKeys.add(code);
      }
      this.heldKeys.add(code);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    if (this.heldKeys.has(code)) {
      this.heldKeys.delete(code);
      this.justReleasedKeys.add(code);
    }
  };

  private handleBlur = (): void => {
    this.clearInputs();
  };

  private handleResize = (): void => {
    this.resize();
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    document.addEventListener('visibilitychange', this.handleBlur);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => {
        this.resize();
      });
      this.resizeObserver.observe(this.canvas.parentElement);
    }
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleBlur);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  private sampleInput(): InputSnapshot {
    const jp = this.justPressedKeys;
    const jr = this.justReleasedKeys;
    const h = this.heldKeys;

    const snap: InputSnapshot = {
      left: h.has('ArrowLeft') || h.has('KeyA'),
      right: h.has('ArrowRight') || h.has('KeyD'),
      up: h.has('ArrowUp') || h.has('KeyW'),
      down: h.has('ArrowDown') || h.has('KeyS'),
      jumpHeld: h.has('Space') || h.has('ArrowUp') || h.has('KeyW'),
      jumpJustPressed: jp.has('Space') || jp.has('ArrowUp') || jp.has('KeyW'),
      jumpJustReleased: jr.has('Space') || jr.has('ArrowUp') || jr.has('KeyW'),
      dashJustPressed: jp.has('ShiftLeft') || jp.has('ShiftRight') || jp.has('KeyK'),
      stanceJustPressed: jp.has('KeyE'),
      actionJustPressed: jp.has('KeyF') || jp.has('KeyC'),
      weaponJustPressed: jp.has('KeyX') || jp.has('KeyJ') || jp.has('KeyZ'),
    };

    jp.clear();
    jr.clear();
    return snap;
  }

  private emitStanceSwitchEffect(nextStance: Stance): void {
    const pivot = getPlayerPivotPoint(this.player);
    this.emitImpactSpecs(createStanceSwitchBurst(pivot.x, pivot.y, nextStance));
  }

  private emitImpactSpecs(specs: ImpactParticleSpec[]): void {
    for (const s of specs) {
      const pt = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      pt.active = true;
      pt.x = s.x;
      pt.y = s.y;
      pt.vx = s.vx;
      pt.vy = s.vy;
      pt.size = s.size;
      pt.color = s.color;
      pt.secondaryColor = s.secondaryColor;
      pt.outlineColor = s.outlineColor;
      pt.alpha = 1;
      pt.maxLife = s.maxLife;
      pt.life = s.maxLife;
      pt.gravity = s.gravity;
      pt.drag = s.drag ?? 0;
      pt.expandRate = s.expandRate ?? 130;
      pt.stanceTag = s.stanceTag;
      pt.pivotLocked = s.pivotLocked;
      pt.pivotOffsetY = s.pivotOffsetY;
      pt.kind = s.kind;
    }
  }

  private spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    speedMin: number,
    speedMax: number,
    kind: Particle['kind'] = 'spark',
    gravity = 360
  ): void {
    for (let i = 0; i < count; i++) {
      const pt = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const angle = Math.random() * Math.PI * 2;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(angle) * speed;
      pt.vy = Math.sin(angle) * speed - 40;
      pt.size = kind === 'smoke' ? 8 + Math.random() * 8 : kind === 'ring' ? 12 : 3 + Math.random() * 4;
      pt.color = color;
      pt.secondaryColor = undefined;
      pt.outlineColor = undefined;
      pt.alpha = 1;
      pt.maxLife = kind === 'smoke' ? 0.52 : kind === 'ring' ? 0.25 : 0.32 + Math.random() * 0.24;
      pt.life = pt.maxLife;
      pt.gravity = gravity;
      pt.drag = kind === 'smoke' ? 3.2 : 0;
      pt.expandRate = 135;
      pt.stanceTag = undefined;
      pt.pivotLocked = undefined;
      pt.pivotOffsetY = undefined;
      pt.kind = kind;
    }
  }

  private updateParticles(dt: number): void {
    const pivot = getPlayerPivotPoint(this.player);
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      if (pt.pivotLocked) {
        pt.x = pivot.x;
        pt.y = pivot.y + (pt.pivotOffsetY ?? 0);
      }
      if (pt.kind === 'ring') {
        pt.size += dt * (pt.expandRate ?? 135);
      } else {
        if (pt.drag && pt.drag > 0) {
          const damp = Math.max(0, 1 - pt.drag * dt);
          pt.vx *= damp;
          pt.vy *= damp;
        }
        pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
      pt.alpha = Math.min(1, (pt.life / pt.maxLife) * 1.15);
    }
  }

  private update(dt: number): void {
    this.totalTime += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    if (this.phase === 'title') {
      // Smooth live parallax panorama pan of Canton Harbor at night
      const maxPan = Math.max(200, this.stage.worldWidth - this.logicalW);
      this.cameraX = ((this.totalTime * 32) % (maxPan * 0.45));
      this.cameraY = 0;
      this.updateScarf(dt);
      this.updateParticles(dt);
      return;
    }

    if (this.phase !== 'playing' || this.overlayPaused) {
      return;
    }

    // Visual hitstop freeze keeps particles & trauma alive while pausing simulation physics
    this.updateParticles(dt);
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Brief beat after fatal hit before Game Over modal
    if (this.defeatDelayTimer > 0) {
      this.defeatDelayTimer -= dt;
      if (this.defeatDelayTimer <= 0) {
        this.finalizeGameOver();
      }
      return;
    }

    this.elapsedTime += dt;
    const input = this.sampleInput();

    // 1. Update Moving Platforms & record prevX/prevY for exact player riding carry
    for (const p of this.platforms) {
      p.prevX = p.x;
      p.prevY = p.y;
      if (!p.moveAxis || !p.moveRange || !p.moveSpeed) continue;
      const offset = Math.sin(this.elapsedTime * p.moveSpeed + (p.movePhase ?? 0)) * p.moveRange;
      if (p.moveAxis === 'x') p.x = p.originX + offset;
      else p.y = p.originY + offset;
      p.vx = dt > 0 ? (p.x - p.prevX) / dt : 0;
      p.vy = dt > 0 ? (p.y - p.prevY) / dt : 0;
    }

    // Update pickup toast timer & floating world texts
    if (this.pickupToastTimer > 0) {
      this.pickupToastTimer -= dt;
      if (this.pickupToastTimer <= 0) {
        this.pickupToast = null;
        this.emitHud(true);
      }
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 36 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // 2. Update Hazards & Compute Wind Push
    let windForceX = 0;
    for (const h of this.hazards) {
      this.updateHazard(h, dt);
      if (h.kind === 'wind_zone' && h.state === 'active' && rectsOverlap(this.player, h)) {
        windForceX += h.windForce ?? -260;
      }
    }

    // 3. Step Player Physics & Stance Mechanics (with Difficulty + Governance Modifiers & Monolith Low-Gravity)
    const effectiveMods = this.getEffectiveMods();
    const gravityMult =
      this.boss && this.boss.active && (this.boss.gravityDistortTimer ?? 0) > 0 ? 0.54 : 1;
    const { platforms: nextPlatforms, events } = stepPlayerPhysics(
      this.player,
      input,
      this.platforms,
      dt,
      this.stage.worldWidth,
      windForceX,
      () => this.seqId++,
      effectiveMods,
      gravityMult
    );
    this.platforms = nextPlatforms;

    // Handle player action audio + specialized pivot-locked stance-switch & impact bursts
    if (events.stanceToggled) {
      this.emitStanceSwitchEffect(this.player.stance);
      this.trauma = Math.min(1, this.trauma + 0.14);
      this.audio.playSfx(this.player.stance === 'blue' ? 'stance_blue' : 'stance_red');
      this.emitHud(true);
    }
    if (events.jumped) {
      this.audio.playSfx('jump');
      this.emitImpactSpecs(
        createLandingImpactBurst(this.player.x + this.player.w * 0.5, this.player.y + this.player.h, 190, 'solid')
      );
    }
    if (events.doubleJumped) {
      this.audio.playSfx('double_jump');
      const col = this.player.stance === 'blue' ? '#7dd3fc' : '#fbbf24';
      this.spawnParticles(this.player.x + 16, this.player.y + this.player.h, 1, col, 0, 0, 'ring', 0);
      this.spawnParticles(this.player.x + 16, this.player.y + this.player.h, 8, col, 60, 160, 'spark', 140);
    }
    if (events.landed) {
      this.audio.playSfx('land');
      this.emitImpactSpecs(
        createLandingImpactBurst(
          this.player.x + this.player.w * 0.5,
          this.player.y + this.player.h,
          events.landingSpeed,
          events.landingPlatformKind
        )
      );
      if (events.landingSpeed > 520) {
        this.trauma = Math.min(1, this.trauma + 0.16);
      }
    }
    if (events.dashed) {
      this.audio.playSfx('dash');
      this.emitImpactSpecs(
        createCombatImpactBurst(
          this.player.x + this.player.w * 0.5,
          this.player.y + this.player.h * 0.5,
          'weapon_swing',
          {
            accentColor: this.player.stance === 'blue' ? '#38bdf8' : '#ff6b4a',
            dir: this.player.facing,
          }
        )
      );
    }
    if (events.bluePlatformCreated) {
      this.audio.playSfx('blue_platform');
      this.spawnParticles(this.player.x + 16, this.player.y + this.player.h + 8, 12, '#7dd3fc', 60, 180, 'spark', 40);
      this.emitHud(true);
    }
    if (events.weaponFired) {
      this.executeHistoricalWeapon(events.weaponFired);
    } else if (events.redStrikeFired) {
      this.audio.playSfx('red_strike');
      this.projectiles.push({
        id: this.seqId++,
        x: this.player.x + this.player.w * 0.5 + this.player.facing * 24,
        y: this.player.y + 22,
        vx: this.player.facing * 560,
        vy: 0,
        radius: 13,
        fromPlayer: true,
        damage: scalePlayerDamage(3 + this.governanceMods.redDamageBonus, this.difficulty),
        kind: 'red_wave',
        gravity: 0,
        life: 0.32,
        maxLife: 0.32,
        breaker: true,
      });
      this.emitImpactSpecs(
        createCombatImpactBurst(
          this.player.x + this.player.w * 0.5 + this.player.facing * 18,
          this.player.y + 22,
          'weapon_swing',
          { accentColor: '#ff7b29', dir: this.player.facing }
        )
      );
    }
    if (events.wallsBroken.length > 0) {
      this.audio.playSfx('wall_break');
      this.hitstopTimer = 0.055;
      this.trauma = Math.min(1, this.trauma + 0.52);
      this.score += 150 * events.wallsBroken.length;
      for (const wall of events.wallsBroken) {
        this.emitImpactSpecs(
          createCombatImpactBurst(wall.x + wall.w * 0.5, wall.y + wall.h * 0.5, 'wall_break', {
            accentColor: '#ef4444',
          })
        );
      }
      this.emitHud(true);
    }

    // Dash afterimages & scarf physics
    if (this.player.dashTimer > 0) {
      this.player.afterimages.push({
        x: this.player.x,
        y: this.player.y,
        facing: this.player.facing,
        stance: this.player.stance,
        alpha: 0.9,
      });
    }
    for (let i = this.player.afterimages.length - 1; i >= 0; i--) {
      this.player.afterimages[i].alpha -= dt * 5.2;
      if (this.player.afterimages[i].alpha <= 0) {
        this.player.afterimages.splice(i, 1);
      }
    }
    this.updateScarf(dt);

    // 4. Pitfall recovery / damage (Fácil mode rescues with 0 damage!)
    const diff = getDifficultyProfile(this.difficulty);
    if (this.player.y > this.stage.worldHeight + 60) {
      if (diff.pitfallDamage > 0) {
        this.hurtPlayer(diff.pitfallDamage, -this.player.facing * 120);
      } else {
        this.audio.playSfx('blue_platform');
        this.player.invulnTimer = Math.max(this.player.invulnTimer, 1.0);
      }
      if (!this.player.dead) {
        // Respawn safely on nearest previous solid platform
        const safe = this.findSafeRespawnPlatform();
        this.player.x = safe.x + Math.min(40, safe.w * 0.25);
        this.player.y = safe.y - this.player.h - 4;
        this.player.vx = 0;
        this.player.vy = 0;
        if (diff.pitfallDamage === 0) {
          this.addFloatingText(this.player.x + 16, this.player.y - 12, 'RESGATE DE MESTRE WEN!', '#7dd3fc');
          this.spawnParticles(this.player.x + 16, this.player.y + 24, 14, '#7dd3fc', 60, 180, 'spark', 40);
        }
      }
    }

    // 5. Hazard collisions (Opium confusion in Act I, Sound Wave Shield in Act V, etc.)
    for (const h of this.hazards) {
      if (h.kind === 'wind_zone' || h.state !== 'active' || h.fallen) continue;
      if (rectsOverlap(this.player, h)) {
        if (h.kind === 'sound_wave' && this.governanceMods.soundWaveShield) {
          h.suppressedTimer = 2.0;
          h.state = 'idle';
          this.addFloatingText(this.player.x + 16, this.player.y - 12, 'ESCUDO CIENTÍFICO!', '#2dd4bf');
          this.spawnParticles(this.player.x + 16, this.player.y + 20, 10, '#2dd4bf', 70, 180, 'spark', 40);
          continue;
        }
        if (h.kind === 'opium_smoke') {
          this.player.confusionTimer = this.difficulty === 'easy' ? 1.5 : 2.6;
          this.addFloatingText(this.player.x + 16, this.player.y - 14, 'CONTROLES INVERTIDOS!', '#c084fc');
        }
        const knock = this.player.x < h.x + h.w * 0.5 ? -210 : 210;
        this.hurtPlayer(diff.enemyDamage, knock);
      }
    }

    // 5b. Act III Collective Campfires (warmth & recovery)
    for (const cf of this.campfires) {
      if (cf.lit) continue;
      const cfRect = { x: cf.x - 26, y: cf.y - 42, w: 52, h: 46 };
      if (rectsOverlap(this.player, cfRect)) {
        cf.lit = true;
        this.audio.playSfx('heal');
        this.score += 150;
        if (this.player.hp < this.player.maxHp) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
          this.addFloatingText(cf.x, cf.y - 38, 'FOGUEIRA ACESA! +1 VIDA', '#ffd859');
        } else {
          this.addFloatingText(cf.x, cf.y - 38, 'FOGUEIRA ACESA! +150', '#ffd859');
        }
        this.spawnParticles(cf.x, cf.y - 16, 18, '#fb923c', 70, 210, 'spark', -60);
        this.emitHud(true);
      }
    }

    // 6. Scroll, Heart & Historical Weapon Pickups
    const picked = checkScrollPickup(this.player, this.scrolls);
    if (picked) {
      this.audio.playSfx('scroll');
      this.score += 300;
      if (!this.collectedScrollIds.has(picked.data.id)) {
        this.collectedScrollIds.add(picked.data.id);
        this.totalScrollsAcrossRun = this.collectedScrollIds.size;
        this.savePersistence();
      }
      const scrollHeal = (this.governanceMods.scrollHealsHp ? 1 : 0) + diff.scrollHealAmount;
      if (scrollHeal > 0 && this.player.hp < this.player.maxHp) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + scrollHeal);
      }
      this.spawnParticles(picked.x, picked.y, 18, '#fbbf24', 60, 210, 'spark', 120);
      this.activeScroll = picked.data;
      this.clearInputs();
      this.setPhase('scroll');
      this.audio.setPaused(true);
      this.emitHud(true);
      return;
    }

    // Update enemy-dropped hearts falling gently onto platforms
    for (const ht of this.hearts) {
      if (ht.collected || !ht.fromEnemyDrop) continue;
      ht.vy = (ht.vy ?? 0) + 640 * dt;
      ht.y += ht.vy * dt;
      for (const p of this.platforms) {
        if (p.broken || p.kind === 'breakable_wall') continue;
        if (ht.x >= p.x && ht.x <= p.x + p.w && ht.y + 12 >= p.y && ht.y <= p.y + 24 && (ht.vy ?? 0) > 0) {
          ht.y = p.y - 16;
          ht.vy = 0;
          ht.fromEnemyDrop = false;
          break;
        }
      }
    }

    const heartRes = checkHeartPickup(this.player, this.hearts);
    if (heartRes) {
      this.audio.playSfx('heal');
      this.score += heartRes.bonusScore;
      this.spawnParticles(heartRes.heart.x, heartRes.heart.y, 14, '#fb7185', 60, 190, 'spark', 80);
      this.addFloatingText(
        heartRes.heart.x,
        heartRes.heart.y - 12,
        heartRes.healed > 0 ? `+${heartRes.healed} VIDA` : '+100 PTS',
        heartRes.healed > 0 ? '#fda4af' : '#ffd859'
      );
      this.emitHud(true);
    }

    const weaponPicked = checkWeaponPickup(this.player, this.weapons);
    if (weaponPicked) {
      const def = HISTORICAL_WEAPONS[weaponPicked.weaponId];
      this.audio.playSfx('weapon_pickup');
      this.score += 250;
      this.spawnParticles(weaponPicked.x, weaponPicked.y, 20, def.accentColor, 80, 240, 'spark', 90);
      this.addFloatingText(weaponPicked.x, weaponPicked.y - 18, def.shortName.toUpperCase(), def.accentColor);
      this.pickupToast = {
        title: `Arma Histórica: ${def.name} [X / J]`,
        subtitle: `${def.meaning} ${def.abilityHint}`,
        accent: def.accentColor,
      };
      this.pickupToastTimer = 5.2;
      this.emitHud(true);
    }

    // 7. Update Enemies & Combat
    this.updateEnemies(dt);

    // 8. Boss Encounter Activation & AI (every Act has its own thematic Boss; Act VII plays Boss Intro Cutscene!)
    if (this.boss) {
      if (!this.boss.active && !this.boss.defeated && this.stage.bossArenaX && this.player.x >= this.stage.bossArenaX) {
        if (this.stageId === 6 && !this.bossIntroPlayed) {
          this.bossIntroPlayed = true;
          this.openCutscene('boss_intro', () => {
            if (this.boss) this.boss.active = true;
            this.setPhase('playing');
            this.audio.setTrack('boss');
            this.audio.setPaused(false);
            this.trauma = 0.45;
            this.emitHud(true);
          });
          return;
        }
        this.boss.active = true;
        this.audio.setTrack('boss');
        this.trauma = 0.42;
        this.pickupToast = {
          title: `Chefe da Era: ${this.boss.name}`,
          subtitle: this.boss.subtitle,
          accent: '#ef4444',
        };
        this.pickupToastTimer = 3.8;
        this.emitHud(true);
      }
      if (this.boss.active || this.boss.action === 'ko') {
        this.updateBoss(dt);
      }
    }

    // 9. Update Projectiles
    this.updateProjectiles(dt);

    // 10. Check Stage Exit Goal
    const canExit = !this.stage.hasBoss || Boolean(this.boss?.defeated);
    if (canExit) {
      const goalRect = { x: this.stage.goalX, y: this.stage.goalY, w: 56, h: 80 };
      if (rectsOverlap(this.player, goalRect)) {
        this.completeStage();
        return;
      }
    }

    // 11. Smooth Camera Follow (locks cleanly in Boss Arena)
    let targetCamX = this.player.x - this.logicalW * 0.36;
    if (this.boss && this.boss.active && !this.boss.defeated && this.stage.bossArenaX) {
      targetCamX = Math.max(this.stage.bossArenaX - 20, Math.min(this.stage.worldWidth - this.logicalW, targetCamX));
    }
    targetCamX = Math.max(0, Math.min(Math.max(0, this.stage.worldWidth - this.logicalW), targetCamX));
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 7.5);
    this.cameraY = 0;

    // Diff-gated HUD snapshot emit (only triggers React state when discrete HUD values change)
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.1) {
      this.hudEmitTimer = 0;
      this.emitHud(false);
    }
  }

  private updateScarf(dt: number): void {
    const anchorX = this.player.x + this.player.w * 0.5 - this.player.facing * 6;
    const anchorY = this.player.y + 16;
    const pts = this.player.scarfPoints;
    pts[0].x = anchorX;
    pts[0].y = anchorY;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const wave = Math.sin(this.totalTime * 11 - i * 0.8) * 2.2;
      const targetX = prev.x - this.player.facing * 7;
      const targetY = prev.y + wave;
      pts[i].x += (targetX - pts[i].x) * Math.min(1, dt * 18);
      pts[i].y += (targetY - pts[i].y) * Math.min(1, dt * 18);
    }
  }

  private findSafeRespawnPlatform(): Platform {
    let best = this.platforms[0];
    for (const p of this.platforms) {
      if (p.broken || p.kind === 'breakable_wall' || p.kind === 'blue_ether') continue;
      if (p.x <= this.player.x + 20 && p.w >= 110) {
        if (p.x > best.x) best = p;
      }
    }
    return best;
  }

  private updateHazard(h: Hazard, dt: number): void {
    if (h.kind === 'icicle') {
      if (h.fallen) {
        h.respawnTimer = (h.respawnTimer ?? 0) - dt;
        if (h.respawnTimer <= 0) {
          h.fallen = false;
          h.y = h.originY ?? 180;
          h.vy = 0;
          h.state = 'idle';
        }
        return;
      }
      const distX = Math.abs(this.player.x + 16 - (h.x + h.w * 0.5));
      if (h.state === 'idle' && distX < 130 && this.player.y > h.y) {
        h.state = 'telegraph';
        h.phase = h.telegraphDuration;
        this.audio.playSfx('telegraph');
      } else if (h.state === 'telegraph') {
        h.phase -= dt;
        if (h.phase <= 0) {
          h.state = 'active';
          h.vy = 140;
        }
      } else if (h.state === 'active') {
        h.vy = (h.vy ?? 0) + 1250 * dt;
        h.y += h.vy * dt;
        if (h.y > this.stage.worldHeight) {
          h.fallen = true;
          h.respawnTimer = 4.2;
        }
      }
      return;
    }

    // Periodic cycle hazards (opium_smoke, wind_zone, furnace_vent, laser_gate)
    if (h.suppressedTimer && h.suppressedTimer > 0) {
      h.suppressedTimer = Math.max(0, h.suppressedTimer - dt);
      h.state = 'idle';
      return;
    }
    const diff = getDifficultyProfile(this.difficulty);
    h.phase = (h.phase + dt * this.governanceMods.hazardSpeedMult * diff.hazardSpeedMult) % h.cycleDuration;
    const activeStart = h.cycleDuration - h.activeDuration;
    const telegraphStart = activeStart - h.telegraphDuration;
    if (h.phase >= activeStart) {
      h.state = 'active';
    } else if (h.phase >= telegraphStart) {
      h.state = 'telegraph';
    } else {
      h.state = 'idle';
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({ x, y, text, color, life: 1.05, maxLife: 1.05 });
  }

  private maybeDropHeartFromEnemy(x: number, y: number): void {
    if (this.player.hp >= this.player.maxHp) return;
    const diff = getDifficultyProfile(this.difficulty);
    const lowHpThreshold = this.difficulty === 'easy' ? 6 : this.difficulty === 'hard' ? 1 : 3;
    const shouldDrop = this.player.hp <= lowHpThreshold || Math.random() < diff.heartDropChance;
    if (!shouldDrop) return;
    this.hearts.push({
      id: `drop-heart-${this.seqId++}`,
      x,
      y: y - 10,
      healAmount: 1,
      collected: false,
      bobPhase: Math.random() * 6,
      vy: -220,
      fromEnemyDrop: true,
    });
  }

  private executeHistoricalWeapon(weaponId: WeaponId): void {
    const f = this.player.facing;
    const cx = this.player.x + this.player.w * 0.5;
    const cy = this.player.y + 22;
    const bonusDmg = this.player.stance === 'red' ? this.governanceMods.redDamageBonus : 0;
    const stdDmg = scalePlayerDamage(3 + bonusDmg, this.difficulty);
    const heavyDmg = scalePlayerDamage(4 + bonusDmg, this.difficulty);

    if (weaponId === 'dadao') {
      // Espada Dadao de Cantão (1841): wide arc slash that dissipates opium smoke, cures confusion & deflects projectiles!
      this.audio.playSfx('weapon_dadao');
      this.player.confusionTimer = 0;
      const arcRect = {
        x: f === 1 ? cx : cx - 86,
        y: this.player.y - 12,
        w: 86,
        h: this.player.h + 24,
      };
      this.emitImpactSpecs(
        createCombatImpactBurst(cx + f * 30, cy, 'weapon_swing', { accentColor: '#ffd859', dir: f })
      );

      for (const h of this.hazards) {
        if (h.kind === 'opium_smoke' && rectsOverlap(arcRect, h)) {
          h.suppressedTimer = 4.5;
          h.state = 'idle';
          this.spawnParticles(h.x + h.w * 0.5, h.y + h.h * 0.5, 16, '#86efac', 70, 210, 'smoke', -60);
          this.addFloatingText(h.x + h.w * 0.5, h.y, 'FUMAÇA DISSIPADA!', '#86efac');
        }
      }

      for (const pr of this.projectiles) {
        if (pr.fromPlayer) continue;
        const prRect = { x: pr.x - pr.radius - 6, y: pr.y - pr.radius - 6, w: (pr.radius + 6) * 2, h: (pr.radius + 6) * 2 };
        if (rectsOverlap(arcRect, prRect)) {
          pr.fromPlayer = true;
          pr.vx = f * Math.max(420, Math.abs(pr.vx) * 1.25);
          pr.vy = -60;
          pr.damage = stdDmg;
          pr.life = 2.0;
          pr.breaker = true;
          this.hitstopTimer = 0.04;
          this.emitImpactSpecs(
            createCombatImpactBurst(pr.x, pr.y, 'enemy_hit', { accentColor: '#ffd859', dir: f })
          );
          this.addFloatingText(pr.x, pr.y - 12, 'REBATIDO!', '#ffd859');
        }
      }

      for (const e of this.enemies) {
        if (e.state === 'ko') continue;
        if (rectsOverlap(arcRect, e)) {
          const res = damageEnemy(e, stdDmg, this.player.stance, this.player.stance === 'red', f);
          if (res.hit) {
            this.audio.playSfx(res.killed ? 'enemy_ko' : 'enemy_hit');
            this.hitstopTimer = res.killed ? 0.045 : 0.025;
            this.trauma = Math.min(1, this.trauma + 0.22);
            this.emitImpactSpecs(
              createCombatImpactBurst(
                e.x + e.w * 0.5,
                e.y + e.h * 0.5,
                res.killed ? 'enemy_ko' : res.shieldBroken ? 'shield_break' : 'enemy_hit',
                { accentColor: '#ffd859', dir: f }
              )
            );
            if (res.killed) {
              this.score += 200;
              this.maybeDropHeartFromEnemy(e.x + e.w * 0.5, e.y + e.h * 0.5);
            }
            this.emitHud(true);
          }
        }
      }
      if (this.boss && this.boss.active && !this.boss.defeated && rectsOverlap(arcRect, this.boss)) {
        const res = damageBoss(this.boss, stdDmg, this.player.stance, this.player.stance === 'red');
        this.handleBossHitFeedback(res, this.boss);
      }
    } else if (weaponId === 'may4_staff') {
      // Prensa de 4 de Maio (1919): piercing pamphlet wave that breaks barriers & stuns warlord troops
      this.audio.playSfx('weapon_spear');
      this.projectiles.push({
        id: this.seqId++,
        x: cx + f * 26,
        y: cy,
        vx: f * 610,
        vy: 0,
        radius: 14,
        fromPlayer: true,
        damage: stdDmg,
        kind: 'pamphlet_wave',
        gravity: 0,
        life: 0.48,
        maxLife: 0.48,
        piercing: true,
        breaker: true,
      });
      this.spawnParticles(cx + f * 28, cy, 10, '#fde047', 80, 210, 'spark', 60);
    } else if (weaponId === 'long_march_spear') {
      // Lança da Longa Marcha (1935): piercing long-reach thrust that shatters shields & icicles!
      this.audio.playSfx('weapon_spear');
      const spearRect = {
        x: f === 1 ? cx : cx - 104,
        y: this.player.y + 4,
        w: 104,
        h: 36,
      };
      for (const h of this.hazards) {
        if (h.kind === 'icicle' && !h.fallen && rectsOverlap(spearRect, h)) {
          h.fallen = true;
          h.respawnTimer = 4.5;
          this.spawnParticles(h.x + 11, h.y + 20, 12, '#93c5fd', 80, 220, 'shard', 360);
          this.addFloatingText(h.x + 10, h.y, 'GELO QUEBRADO!', '#93c5fd');
        }
      }
      this.projectiles.push({
        id: this.seqId++,
        x: cx + f * 30,
        y: cy,
        vx: f * 680,
        vy: 0,
        radius: 12,
        fromPlayer: true,
        damage: stdDmg,
        kind: 'spear_thrust',
        gravity: 0,
        life: 0.24,
        maxLife: 0.24,
        piercing: true,
        breaker: true,
      });
      this.spawnParticles(cx + f * 44, cy, 10, '#ef4444', 90, 240, 'spark', 100);
    } else if (weaponId === 'furnace_hammer') {
      // Martelo dos Altos-Fornos (1958): seismic slam that shatters red walls & sends ember shockwave!
      this.audio.playSfx('weapon_hammer');
      this.trauma = Math.min(1, this.trauma + 0.35);
      this.projectiles.push({
        id: this.seqId++,
        x: cx + f * 32,
        y: this.player.y + this.player.h - 10,
        vx: f * 440,
        vy: 0,
        radius: 16,
        fromPlayer: true,
        damage: heavyDmg,
        kind: 'hammer_wave',
        gravity: 0,
        life: 0.42,
        maxLife: 0.42,
        piercing: true,
        breaker: true,
      });
      this.spawnParticles(cx + f * 34, this.player.y + this.player.h - 6, 16, '#fb923c', 100, 290, 'spark', 340);
    } else if (weaponId === 'archive_codex') {
      // Códice do Arquivista (1966–1976): silences megaphone sound waves & reflects enemy shots!
      this.audio.playSfx('weapon_photon');
      const pulseRect = { x: cx - 70, y: cy - 60, w: 140, h: 120 };
      for (const h of this.hazards) {
        if (h.kind === 'sound_wave' && rectsOverlap(pulseRect, h)) {
          h.suppressedTimer = 4.6;
          h.state = 'idle';
          this.addFloatingText(h.x + h.w * 0.5, h.y, 'MEGAFONE SILENCIADO!', '#d8b4fe');
        }
      }
      this.projectiles.push({
        id: this.seqId++,
        x: cx + f * 26,
        y: cy,
        vx: f * 580,
        vy: 0,
        radius: 14,
        fromPlayer: true,
        damage: stdDmg,
        kind: 'codex_pulse',
        gravity: 0,
        life: 0.44,
        maxLife: 0.44,
        piercing: true,
        breaker: true,
      });
      this.spawnParticles(cx + f * 20, cy, 12, '#c084fc', 80, 210, 'spark', 40);
    } else if (weaponId === 'sez_wrench') {
      // Chave da Zona Especial (1980–2001): high-voltage industrial arc breaking tariff shields!
      this.audio.playSfx('weapon_photon');
      this.projectiles.push({
        id: this.seqId++,
        x: cx + f * 28,
        y: cy,
        vx: f * 720,
        vy: 0,
        radius: 13,
        fromPlayer: true,
        damage: stdDmg,
        kind: 'sez_arc',
        gravity: 0,
        life: 0.48,
        maxLife: 0.48,
        piercing: true,
        breaker: true,
      });
      this.spawnParticles(cx + f * 28, cy, 12, '#38bdf8', 80, 220, 'spark', 80);
    } else if (weaponId === 'shenzhen_emitter') {
      // Emissor Fotônico 2035: high-speed jade-gold piercing beam breaking shields at range!
      this.audio.playSfx('weapon_photon');
      this.projectiles.push({
        id: this.seqId++,
        x: cx + f * 28,
        y: cy,
        vx: f * 840,
        vy: 0,
        radius: 12,
        fromPlayer: true,
        damage: stdDmg,
        kind: 'photon_beam',
        gravity: 0,
        life: 0.62,
        maxLife: 0.62,
        piercing: true,
        breaker: true,
      });
      this.spawnParticles(cx + f * 26, cy, 10, '#5eead4', 70, 200, 'spark', 60);
    }
  }

  private updateEnemies(dt: number): void {
    const px = this.player.x + this.player.w * 0.5;
    const py = this.player.y + this.player.h * 0.5;
    const diff = getDifficultyProfile(this.difficulty);

    // Limit concurrent active ranged/lunge attackers based on difficulty
    let activeAttackers = this.enemies.filter((e) => e.state === 'telegraph' || e.state === 'attack').length;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.cooldown = Math.max(0, e.cooldown - dt);

      if (e.state === 'ko') {
        e.koTimer -= dt;
        e.vy += 900 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.koRotation += dt * 9;
        if (e.koTimer <= 0) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      const ex = e.x + e.w * 0.5;
      const ey = e.y + e.h * 0.5;
      const dx = px - ex;
      const dy = py - ey;
      const dist = Math.hypot(dx, dy);

      if (e.state === 'stunned') {
        e.stateTimer -= dt;
        e.vx *= Math.max(0, 1 - dt * 6);
        e.x += e.vx * dt;
        if (e.stateTimer <= 0) e.state = 'patrol';
      } else if (e.archetype === 'naval_cannon') {
        e.facing = dx >= 0 ? 1 : -1;
        if (e.state === 'patrol' && dist < 560 && e.cooldown <= 0 && activeAttackers < diff.maxConcurrentAttackers) {
          e.state = 'telegraph';
          e.stateTimer = 0.62 * diff.enemyCooldownMult;
          activeAttackers++;
          this.audio.playSfx('telegraph');
        } else if (e.state === 'telegraph') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.state = 'recover';
            e.stateTimer = 0.35;
            e.cooldown = 2.4 * diff.enemyCooldownMult;
            this.audio.playSfx('cannon');
            this.projectiles.push({
              id: this.seqId++,
              x: ex + e.facing * 24,
              y: e.y + 12,
              vx: e.facing * 355 * diff.enemySpeedMult,
              vy: -250,
              radius: 9,
              fromPlayer: false,
              damage: diff.enemyDamage,
              kind: 'cannonball',
              gravity: 560,
              life: 3.0,
              maxLife: 3.0,
            });
            this.spawnParticles(ex + e.facing * 24, e.y + 12, 8, '#94a3b8', 50, 160, 'smoke', -40);
          }
        } else if (e.state === 'recover') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) e.state = 'patrol';
        }
      } else if (e.archetype === 'hover_orbiter') {
        e.facing = dx >= 0 ? 1 : -1;
        const orbitX = e.originX + Math.sin(this.elapsedTime * 1.4 * diff.enemySpeedMult + e.animPhase) * 90;
        const orbitY = e.originY + Math.cos(this.elapsedTime * 2.1 * diff.enemySpeedMult + e.animPhase) * 26;
        e.x += (orbitX - e.x) * Math.min(1, dt * 3.5);
        e.y += (orbitY - e.y) * Math.min(1, dt * 3.5);

        if (e.state === 'patrol' && dist < 440 && e.cooldown <= 0 && activeAttackers < diff.maxConcurrentAttackers) {
          e.state = 'telegraph';
          e.stateTimer = 0.55 * diff.enemyCooldownMult;
          activeAttackers++;
        } else if (e.state === 'telegraph') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.state = 'patrol';
            e.cooldown = 2.5 * diff.enemyCooldownMult;
            const norm = Math.max(1, dist);
            const speed = 290 * diff.enemySpeedMult;
            this.projectiles.push({
              id: this.seqId++,
              x: ex,
              y: ey,
              vx: (dx / norm) * speed,
              vy: (dy / norm) * speed,
              radius: 7,
              fromPlayer: false,
              damage: diff.enemyDamage,
              kind:
                this.stageId === 0
                  ? 'opium_orb'
                  : this.stageId === 1
                  ? 'snow_shard'
                  : this.stageId === 2
                  ? 'ember'
                  : 'laser_bolt',
              gravity: 0,
              life: 2.6,
              maxLife: 2.6,
            });
          }
        }
      } else {
        // Patrol Charger & Shielded Enforcer
        if (e.state === 'patrol') {
          const speed = (e.archetype === 'shielded_enforcer' ? 68 : 92) * diff.enemySpeedMult;
          e.x += e.facing * speed * dt;
          if (e.x <= e.patrolMinX) {
            e.x = e.patrolMinX;
            e.facing = 1;
          } else if (e.x >= e.patrolMaxX) {
            e.x = e.patrolMaxX;
            e.facing = -1;
          }
          if (
            e.archetype === 'patrol_charger' &&
            Math.abs(dy) < 55 &&
            Math.abs(dx) < 260 &&
            e.cooldown <= 0 &&
            activeAttackers < diff.maxConcurrentAttackers
          ) {
            e.facing = dx >= 0 ? 1 : -1;
            e.state = 'telegraph';
            e.stateTimer = 0.45 * diff.enemyCooldownMult;
            activeAttackers++;
            this.audio.playSfx('telegraph');
          }
        } else if (e.state === 'telegraph') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.state = 'attack';
            e.stateTimer = 0.42;
            e.vx = e.facing * 310 * diff.enemySpeedMult;
          }
        } else if (e.state === 'attack') {
          e.stateTimer -= dt;
          e.x = Math.max(e.patrolMinX - 20, Math.min(e.patrolMaxX + 20, e.x + e.vx * dt));
          if (e.stateTimer <= 0) {
            e.state = 'recover';
            e.stateTimer = 0.4;
            e.cooldown = 1.9 * diff.enemyCooldownMult;
          }
        } else if (e.state === 'recover') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) e.state = 'patrol';
        }
      }

      // Player vs Enemy interaction
      if (rectsOverlap(this.player, e)) {
        const isRedDash = this.player.stance === 'red' && this.player.dashTimer > 0;
        const isStomp = this.player.vy > 110 && this.player.y + this.player.h - 16 <= e.y + 12 && !e.shielded;

        if (isRedDash || isStomp) {
          const dmg = scalePlayerDamage(isRedDash ? 3 : 2, this.difficulty);
          const res = damageEnemy(e, dmg, this.player.stance, isRedDash, this.player.facing);
          if (isStomp) {
            this.player.vy = -440;
            this.player.jumpsRemaining = 1;
          }
          if (res.hit) {
            this.audio.playSfx(res.killed ? 'enemy_ko' : 'enemy_hit');
            this.hitstopTimer = res.killed || res.shieldBroken ? 0.05 : 0.03;
            this.trauma = Math.min(1, this.trauma + (res.killed ? 0.38 : 0.2));
            this.emitImpactSpecs(
              createCombatImpactBurst(
                ex,
                ey,
                res.killed ? 'enemy_ko' : res.shieldBroken ? 'shield_break' : 'enemy_hit',
                {
                  accentColor: res.shieldBroken ? '#ef4444' : '#ffd43b',
                  dir: this.player.facing,
                }
              )
            );
            if (res.killed) {
              this.score += 200;
              this.maybeDropHeartFromEnemy(ex, ey);
            }
            this.emitHud(true);
          }
        } else {
          const knock = px < ex ? -220 : 220;
          this.hurtPlayer(diff.enemyDamage, knock);
        }
      }
    }
  }

  private updateBoss(dt: number): void {
    const boss = this.boss;
    if (!boss) return;

    boss.animTime += dt;
    boss.hitFlash = Math.max(0, boss.hitFlash - dt);
    if (boss.gravityDistortTimer && boss.gravityDistortTimer > 0) {
      boss.gravityDistortTimer = Math.max(0, boss.gravityDistortTimer - dt);
    }
    // Act V Boss (Monólito dos Megafones) periodically distorts gravity!
    if (boss.archetype === 'megaphone_monolith' && boss.action === 'barrage' && (!boss.gravityDistortTimer || boss.gravityDistortTimer <= 0)) {
      boss.gravityDistortTimer = 4.2;
      this.addFloatingText(boss.x + boss.w * 0.5, boss.y - 14, 'GRAVIDADE DISTORCIDA!', '#d8b4fe');
    }

    // Update archetype-specific trailing segments (railcars, escort barges, dragon coils, etc.)
    const bossTheme = getBossTheme(boss.archetype);
    let leaderX = boss.x + boss.w * 0.78;
    let leaderY = boss.y + boss.h * 0.5;
    for (let i = 0; i < boss.segments.length; i++) {
      const seg = boss.segments[i];
      const desiredX = leaderX + bossTheme.segmentSpacing;
      const desiredY =
        leaderY + Math.sin(boss.animTime * bossTheme.segmentWaveFreq - i * 0.65) * bossTheme.segmentWaveAmp;
      seg.x += (desiredX - seg.x) * Math.min(1, dt * bossTheme.segmentFollowRate);
      seg.y += (desiredY - seg.y) * Math.min(1, dt * bossTheme.segmentFollowRate);
      leaderX = seg.x;
      leaderY = seg.y;
    }

    if (boss.action === 'ko') {
      boss.actionTimer -= dt;
      if (Math.random() < 0.45) {
        this.spawnParticles(
          boss.x + Math.random() * boss.w,
          boss.y + Math.random() * boss.h,
          10,
          bossTheme.particleColor,
          100,
          320,
          'spark',
          260
        );
      }
      if (boss.actionTimer <= 0) {
        this.completeStage();
      }
      return;
    }

    const arenaLeft = (this.stage.bossArenaX ?? 2500) + 40;
    const arenaRight = this.stage.worldWidth - 190;
    const diff = getDifficultyProfile(this.difficulty);
    const speedMult = (boss.phase === 3 ? 1.32 : boss.phase === 2 ? 1.15 : 1.0) * diff.bossSpeedMult;

    boss.actionTimer -= dt;

    if (boss.action === 'hover') {
      const targetX = arenaRight - 90 + Math.sin(boss.animTime * 1.4) * 130;
      const targetY = 210 + Math.cos(boss.animTime * 2.0) * 55;
      boss.x += (targetX - boss.x) * Math.min(1, dt * 3 * speedMult);
      boss.y += (targetY - boss.y) * Math.min(1, dt * 3 * speedMult);

      if (boss.actionTimer <= 0) {
        const roll = Math.random();
        if (roll < 0.38) {
          boss.action = 'telegraph_dash';
          boss.actionTimer = 0.72 / speedMult;
          boss.targetX = arenaLeft + 40;
          boss.targetY = Math.min(410, Math.max(240, this.player.y - 16));
          this.audio.playSfx('telegraph');
        } else if (roll < 0.74) {
          boss.action = 'telegraph_barrage';
          boss.actionTimer = 0.65 / speedMult;
          this.audio.playSfx('telegraph');
        } else {
          boss.action = 'telegraph_slam';
          boss.actionTimer = 0.75 / speedMult;
          boss.targetX = Math.max(arenaLeft + 80, Math.min(arenaRight - 80, this.player.x));
          this.audio.playSfx('telegraph');
        }
      }
    } else if (boss.action === 'telegraph_dash') {
      boss.y += (boss.targetY - boss.y) * Math.min(1, dt * 7);
      if (boss.actionTimer <= 0) {
        boss.action = 'dash_sweep';
        boss.actionTimer = 0.75 / speedMult;
        this.audio.playSfx('dash');
      }
    } else if (boss.action === 'dash_sweep') {
      boss.x += (boss.targetX - boss.x) * Math.min(1, dt * 7.5 * speedMult);
      if (boss.actionTimer <= 0) {
        boss.action = 'hover';
        boss.actionTimer = 1.6 / speedMult;
      }
    } else if (boss.action === 'telegraph_barrage') {
      if (boss.actionTimer <= 0) {
        boss.action = 'barrage';
        boss.actionTimer = 0.35;
        this.audio.playSfx('cannon');
        const count =
          this.difficulty === 'easy'
            ? boss.phase === 3
              ? 3
              : 2
            : this.difficulty === 'hard'
            ? boss.phase === 3
              ? 6
              : 4
            : boss.phase === 3
            ? 5
            : 3;
        const cx = boss.x + 20;
        const cy = boss.y + boss.h * 0.5;
        const baseAngle = Math.atan2(this.player.y - cy, this.player.x - cx);
        for (let k = 0; k < count; k++) {
          const offset = (k - (count - 1) * 0.5) * 0.24;
          this.projectiles.push({
            id: this.seqId++,
            x: cx,
            y: cy,
            vx: Math.cos(baseAngle + offset) * (320 * speedMult),
            vy: Math.sin(baseAngle + offset) * (320 * speedMult),
            radius: 9,
            fromPlayer: false,
            damage: diff.enemyDamage,
            kind: 'boss_orb',
            bossArchetype: boss.archetype,
            gravity: 0,
            life: 3.2,
            maxLife: 3.2,
          });
        }
      }
    } else if (boss.action === 'barrage') {
      if (boss.actionTimer <= 0) {
        boss.action = 'hover';
        boss.actionTimer = 1.5 / speedMult;
      }
    } else if (boss.action === 'telegraph_slam') {
      boss.x += (boss.targetX - boss.x) * Math.min(1, dt * 6);
      boss.y += (170 - boss.y) * Math.min(1, dt * 6);
      if (boss.actionTimer <= 0) {
        boss.action = 'slam';
        boss.actionTimer = 0.55;
      }
    } else if (boss.action === 'slam') {
      boss.y = Math.min(428, boss.y + 840 * dt);
      if (boss.y >= 428 && boss.actionTimer > 0.25) {
        boss.actionTimer = 0.24;
        this.trauma = Math.min(1, this.trauma + 0.55);
        this.audio.playSfx('wall_break');
        // Ground shockwave projectiles left & right (dodge with Jump or Blue Platform!)
        for (const dir of [-1, 1] as const) {
          this.projectiles.push({
            id: this.seqId++,
            x: boss.x + boss.w * 0.5,
            y: 500,
            vx: dir * 390 * diff.bossSpeedMult,
            vy: 0,
            radius: 11,
            fromPlayer: false,
            damage: diff.bossHeavyDamage,
            kind: 'boss_beam',
            bossArchetype: boss.archetype,
            gravity: 0,
            life: 1.9,
            maxLife: 1.9,
          });
        }
        this.emitImpactSpecs(
          createCombatImpactBurst(boss.x + boss.w * 0.5, 512, 'boss_slam', {
            accentColor: bossTheme.particleColor,
          })
        );
      }
      if (boss.actionTimer <= 0) {
        boss.action = 'hover';
        boss.actionTimer = 1.65 / speedMult;
      }
    } else if (boss.action === 'vulnerable') {
      // Sinks gently after shield break so player can strike cleanly
      boss.y += (365 - boss.y) * Math.min(1, dt * 4);
      if (boss.actionTimer <= 0) {
        boss.action = 'hover';
        boss.actionTimer = 1.3;
      }
    }

    // Player vs Boss contact
    if (rectsOverlap(this.player, boss)) {
      const isRedBreaker = this.player.stance === 'red' && this.player.dashTimer > 0;
      if (isRedBreaker) {
        const res = damageBoss(boss, scalePlayerDamage(3 + this.governanceMods.redDamageBonus, this.difficulty), 'red', true);
        this.player.dashTimer = 0;
        this.player.vx = -this.player.facing * 260;
        this.player.vy = -260;
        this.handleBossHitFeedback(res, boss);
      } else {
        const knock = this.player.x < boss.x + boss.w * 0.5 ? -260 : 260;
        const contactDmg =
          boss.action === 'slam' || boss.action === 'dash_sweep' ? diff.bossHeavyDamage : diff.enemyDamage;
        this.hurtPlayer(contactDmg, knock);
      }
    }
  }

  private handleBossHitFeedback(
    res: ReturnType<typeof damageBoss>,
    boss: BossState
  ): void {
    if (res.dealt > 0 || res.shieldBroken) {
      this.hitstopTimer = res.defeated ? 0.08 : res.shieldBroken ? 0.06 : 0.035;
      this.trauma = Math.min(1, this.trauma + (res.defeated ? 0.85 : res.shieldBroken ? 0.5 : 0.25));
      this.audio.playSfx(res.defeated ? 'victory' : res.shieldBroken ? 'wall_break' : 'enemy_hit');
      this.emitImpactSpecs(
        createCombatImpactBurst(
          boss.x + boss.w * 0.5,
          boss.y + boss.h * 0.5,
          res.shieldBroken ? 'shield_break' : 'boss_hit',
          {
            accentColor: res.shieldBroken ? '#ef4444' : '#ffd43b',
            heavy: res.defeated || res.shieldBroken,
          }
        )
      );
      if (res.defeated) {
        this.score += 1500;
      } else {
        this.score += 100;
      }
      this.emitHud(true);
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }
      pr.vy += pr.gravity * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      const pRect = { x: pr.x - pr.radius, y: pr.y - pr.radius, w: pr.radius * 2, h: pr.radius * 2 };

      if (pr.fromPlayer) {
        // Player projectiles with breaker flag shatter breakable walls
        let consumed = false;
        if (pr.breaker || pr.kind === 'red_wave' || pr.kind === 'hammer_wave') {
          for (const plat of this.platforms) {
            if (plat.kind === 'breakable_wall' && !plat.broken && rectsOverlap(pRect, plat)) {
              plat.broken = true;
              this.audio.playSfx('wall_break');
              this.hitstopTimer = 0.05;
              this.trauma = Math.min(1, this.trauma + 0.45);
              this.score += 150;
              this.emitImpactSpecs(
                createCombatImpactBurst(plat.x + plat.w * 0.5, plat.y + plat.h * 0.5, 'wall_break', {
                  accentColor: '#ef4444',
                })
              );
              if (!pr.piercing) {
                consumed = true;
                break;
              }
            }
          }
        }
        if (consumed) {
          this.projectiles.splice(i, 1);
          this.emitHud(true);
          continue;
        }

        // Hit enemies
        for (const e of this.enemies) {
          if (e.state === 'ko' || e.hitFlash > 0) continue;
          if (rectsOverlap(pRect, e)) {
            const dir = pr.vx >= 0 ? 1 : -1;
            const res = damageEnemy(e, pr.damage, 'red', Boolean(pr.breaker ?? true), dir);
            if (res.hit) {
              this.audio.playSfx(res.killed ? 'enemy_ko' : 'enemy_hit');
              this.hitstopTimer = res.killed ? 0.045 : 0.025;
              this.trauma = Math.min(1, this.trauma + 0.22);
              this.emitImpactSpecs(
                createCombatImpactBurst(
                  e.x + e.w * 0.5,
                  e.y + e.h * 0.5,
                  res.killed ? 'enemy_ko' : res.shieldBroken ? 'shield_break' : 'enemy_hit',
                  {
                    accentColor: res.shieldBroken ? '#ef4444' : '#ffd43b',
                    dir,
                  }
                )
              );
              if (res.killed) {
                this.score += 200;
                this.maybeDropHeartFromEnemy(e.x + e.w * 0.5, e.y + e.h * 0.5);
              }
              this.emitHud(true);
            }
            if (!pr.piercing) {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          this.projectiles.splice(i, 1);
          continue;
        }

        // Hit Boss
        if (this.boss && this.boss.active && !this.boss.defeated && rectsOverlap(pRect, this.boss)) {
          const res = damageBoss(this.boss, pr.damage, 'red', Boolean(pr.breaker ?? true));
          this.handleBossHitFeedback(res, this.boss);
          this.projectiles.splice(i, 1);
          continue;
        }
      } else {
        // Enemy / Boss projectile vs Player
        if (rectsOverlap(pRect, this.player)) {
          const knock = pr.vx >= 0 ? 200 : -200;
          this.hurtPlayer(pr.damage, knock);
          this.projectiles.splice(i, 1);
          continue;
        }
      }
    }
  }

  private hurtPlayer(amount: number, knockbackX: number): void {
    const diff = getDifficultyProfile(this.difficulty);
    const applied = applyDamageToPlayer(
      this.player,
      amount,
      knockbackX,
      this.governanceMods.invulnMult * diff.invulnMult
    );
    if (!applied) return;
    this.damageTakenInStage += amount;
    this.audio.playSfx('hurt');
    this.hitstopTimer = 0.055;
    this.trauma = Math.min(1, this.trauma + 0.55);
    this.emitImpactSpecs(
      createCombatImpactBurst(this.player.x + this.player.w * 0.5, this.player.y + this.player.h * 0.48, 'player_hurt')
    );

    if (this.player.dead) {
      this.defeatDelayTimer = 0.52;
      this.audio.playSfx('gameover');
    }
    this.emitHud(true);
  }

  private completeStage(): void {
    const stageScrolls = this.scrolls.filter((s) => s.collected).length;
    const bonus = calculateStageClearBonus(
      stageScrolls,
      this.damageTakenInStage,
      this.elapsedTime,
      this.difficulty
    );
    this.score += bonus;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
    }
    this.completedStageIds.add(this.stageId);
    if (this.stageId < 6 && this.stageId + 1 > this.highestUnlockedStage) {
      this.highestUnlockedStage = (this.stageId + 1) as StageId;
    }
    this.savePersistence();

    const isFinalVictory = this.stageId === 6;
    this.lastSummary = {
      stageTitle: this.stage.title,
      stageYears: this.stage.years,
      score: Math.round(this.score),
      bestScore: Math.round(this.bestScore),
      scrollsCollected: stageScrolls,
      scrollsTotal: this.scrolls.length,
      totalScrolls: this.totalScrollsAcrossRun,
      clearTime: Math.round(this.elapsedTime),
      damageTaken: this.damageTakenInStage,
      progressPct: 100,
      bossHpPct: isFinalVictory ? 0 : null,
      isFinalVictory,
    };

    this.clearInputs();
    this.audio.setPaused(true);
    this.audio.playSfx(isFinalVictory ? 'victory' : 'stage_clear');
    if (isFinalVictory) {
      this.openCutscene('epilogue', () => {
        this.openEnding();
      });
    } else {
      this.setPhase('stage_clear');
      this.emitHud(true);
    }
  }

  private finalizeGameOver(): void {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.savePersistence();
    }
    const stageScrolls = this.scrolls.filter((s) => s.collected).length;
    const progressPct = Math.min(99, Math.max(0, Math.round((this.player.x / this.stage.goalX) * 100)));
    this.lastSummary = {
      stageTitle: this.stage.title,
      stageYears: this.stage.years,
      score: Math.round(this.score),
      bestScore: Math.round(this.bestScore),
      scrollsCollected: stageScrolls,
      scrollsTotal: this.scrolls.length,
      totalScrolls: this.totalScrollsAcrossRun,
      clearTime: Math.round(this.elapsedTime),
      damageTaken: this.damageTakenInStage,
      progressPct,
      bossHpPct: this.boss && this.boss.active ? Math.round((this.boss.hp / this.boss.maxHp) * 100) : null,
      isFinalVictory: false,
    };

    this.clearInputs();
    this.setPhase('gameover');
    this.audio.setPaused(true);
    this.emitHud(true);
  }

  private render(): void {
    const shakeMag = this.trauma * this.trauma * 12;
    const shakeX = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;

    renderGameFrame({
      ctx: this.ctx,
      width: this.logicalW,
      height: this.logicalH,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      shakeX,
      shakeY,
      time: this.totalTime,
      stage: this.stage,
      background: this.activeBackground,
      player: this.player,
      platforms: this.platforms,
      hazards: this.hazards,
      enemies: this.enemies,
      projectiles: this.projectiles,
      scrolls: this.scrolls,
      hearts: this.hearts,
      weapons: this.weapons,
      campfires: this.campfires,
      floatingTexts: this.floatingTexts,
      boss: this.boss,
      particles: this.particles,
      isTitleMode: this.phase === 'title',
      revealScrolls: this.governanceMods.revealScrolls || getDifficultyProfile(this.difficulty).revealScrolls,
    });
  }

  private emitHud(force: boolean): void {
    const scrollsCollected = this.scrolls.filter((s) => s.collected).length;
    const bluePlatformsActive = this.platforms.filter((p) => p.kind === 'blue_ether').length;
    const progressPct = Math.min(100, Math.max(0, Math.round((this.player.x / this.stage.goalX) * 100)));
    const dashPctRounded = Math.round(
      Math.max(0, Math.min(1, 1 - this.player.dashCooldown / (PHYSICS.DASH_COOLDOWN * this.governanceMods.dashCooldownMult))) * 10
    );
    const bossKey = this.boss && this.boss.active ? `${this.boss.hp}:${this.boss.phase}:${this.boss.shieldActive}` : 'none';
    const confused = this.player.confusionTimer > 0;
    const lowGravity = Boolean(this.boss && this.boss.active && (this.boss.gravityDistortTimer ?? 0) > 0);
    const musicVolPct = Math.round(this.audio.getMusicVolume() * 100);
    const trackTitle = this.audio.getCurrentTrackTitle();
    const nextKey = `${this.phase}|${this.difficulty}|${this.stageId}|${this.player.hp}|${this.player.maxHp}|${this.player.stance}|${this.player.weapon ?? 'none'}|${this.player.weaponCooldown <= 0}|${confused}|${lowGravity}|${this.pickupToast?.title ?? 'none'}|${dashPctRounded}|${bluePlatformsActive}|${scrollsCollected}|${Math.round(this.score)}|${this.audio.isMuted()}|${musicVolPct}|${trackTitle}|${this.activeCutscene?.id ?? 'none'}|${this.activeCrossroads?.id ?? 'none'}|${bossKey}`;

    if (!force && nextKey === this.lastHudKey) {
      return;
    }
    this.lastHudKey = nextKey;

    this.onHudUpdate({
      phase: this.phase,
      difficulty: this.difficulty,
      stageId: this.stageId,
      stageTitle: this.stage.title,
      stageYears: this.stage.years,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      stance: this.player.stance,
      weapon: this.player.weapon ? HISTORICAL_WEAPONS[this.player.weapon] : null,
      weaponReady: this.player.weaponCooldown <= 0,
      confused,
      lowGravity,
      dashReady: this.player.dashCooldown <= 0,
      dashCooldownPct: Math.max(
        0,
        Math.min(1, 1 - this.player.dashCooldown / (PHYSICS.DASH_COOLDOWN * this.governanceMods.dashCooldownMult))
      ),
      abilityReady: this.player.abilityCooldown <= 0,
      bluePlatformsActive,
      scrollsCollected,
      scrollsTotal: this.scrolls.length,
      totalScrollsAcrossRun: this.totalScrollsAcrossRun,
      collectedScrollIds: [...this.collectedScrollIds],
      governanceChoices: [...this.governanceChoices],
      score: Math.round(this.score),
      bestScore: Math.round(this.bestScore),
      elapsedTime: Math.round(this.elapsedTime),
      progressPct,
      highestUnlockedStage: this.highestUnlockedStage,
      completedStageIds: [...this.completedStageIds].sort((a, b) => a - b),
      muted: this.audio.isMuted(),
      musicVolume: this.audio.getMusicVolume(),
      musicTrackTitle: trackTitle,
      pickupToast: this.pickupToast,
      activeScroll: this.activeScroll,
      activeCutscene: this.activeCutscene,
      activeCrossroads: this.activeCrossroads,
      boss:
        this.boss && this.boss.active
          ? {
              active: true,
              archetype: this.boss.archetype,
              name: this.boss.name,
              subtitle: this.boss.subtitle,
              hp: this.boss.hp,
              maxHp: this.boss.maxHp,
              phase: this.boss.phase,
              shieldActive: this.boss.shieldActive,
            }
          : null,
      lastSummary: this.lastSummary,
    });
  }
}
