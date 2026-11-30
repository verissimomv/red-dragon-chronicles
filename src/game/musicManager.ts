import type { StageId } from './types';

export type MusicTrackId =
  | 'title'
  | 'stage0'
  | 'stage1'
  | 'stage2'
  | 'stage3'
  | 'stage4'
  | 'stage5'
  | 'stage6'
  | 'boss'
  | 'ending';

export type PercussionStyle = 'none' | 'soft' | 'march' | 'industrial' | 'synth' | 'boss';

export interface ChiptuneTrackSpec {
  readonly id: MusicTrackId;
  readonly title: string;
  readonly eraLabel: string;
  readonly bpm: number;
  /** 32-step (2-bar A/B phrase) MIDI lead melody; 0 = rest */
  readonly lead: readonly number[];
  /** 32-step MIDI bassline; 0 = rest */
  readonly bass: readonly number[];
  /** 32-step MIDI harmonic arpeggio; 0 = rest */
  readonly arp: readonly number[];
  readonly leadWave: OscillatorType;
  readonly bassWave: OscillatorType;
  readonly arpWave: OscillatorType;
  readonly percussion: PercussionStyle;
  /** Per-track loudness normalization trim (0.7..1.15) */
  readonly mixTrim: number;
}

export interface MusicGainParams {
  readonly volume: number;
  readonly muted: boolean;
  readonly paused: boolean;
  readonly baseMaxGain?: number;
  readonly pauseDuckFactor?: number;
}

export interface ScheduledStepEvent {
  readonly stepIndex: number;
  readonly time: number;
}

export interface MusicManagerSnapshot {
  readonly currentTrack: MusicTrackId;
  readonly trackTitle: string;
  readonly eraLabel: string;
  readonly volume: number;
  readonly muted: boolean;
  readonly paused: boolean;
  readonly transitioning: boolean;
}

const STORAGE_VOLUME_KEY = 'rdc_music_volume_v1';
export const DEFAULT_MUSIC_VOLUME = 0.75;
export const BASE_MUSIC_BUS_GAIN = 0.34;
export const PAUSE_DUCK_FACTOR = 0.22;
export const DEFAULT_CROSSFADE_SEC = 0.65;
export const LOOKAHEAD_WINDOW_SEC = 0.14;
const SCHEDULER_TICK_MS = 25;

/**
 * 10 bespoke 32-step (2-bar A/B) Chinese Pentatonic & Retro Chiptune compositions:
 * Every one of the 7 historical Acts plus Title, Boss, and Sunrise Ending has its own distinct
 * melody, tempo, waveform timbres, and percussion cadence that loops seamlessly at step 32 -> 0.
 */
export const CHIPTUNE_TRACKS: Record<MusicTrackId, ChiptuneTrackSpec> = {
  title: {
    id: 'title',
    title: 'Crônica da Manhã',
    eraLabel: 'Menu · 1839–2035',
    bpm: 96,
    lead: [
      62, 0, 64, 67, 69, 0, 74, 0, 72, 69, 67, 0, 64, 0, 62, 0,
      62, 0, 67, 69, 74, 0, 76, 74, 72, 69, 67, 64, 62, 0, 69, 0,
    ],
    bass: [
      38, 0, 0, 38, 45, 0, 0, 45, 43, 0, 0, 43, 40, 0, 38, 0,
      38, 0, 0, 43, 45, 0, 0, 45, 43, 0, 40, 0, 38, 0, 45, 0,
    ],
    arp: [
      50, 57, 62, 57, 52, 59, 64, 59, 55, 62, 67, 62, 50, 57, 62, 57,
      50, 57, 62, 64, 57, 62, 69, 62, 55, 62, 67, 62, 50, 57, 62, 57,
    ],
    leadWave: 'triangle',
    bassWave: 'triangle',
    arpWave: 'sine',
    percussion: 'soft',
    mixTrim: 0.95,
  },
  stage0: {
    id: 'stage0',
    title: 'Porto de Cantão',
    eraLabel: 'Ato I · 1839–1900',
    bpm: 114,
    lead: [
      64, 0, 67, 69, 71, 0, 69, 67, 64, 0, 62, 64, 59, 0, 64, 0,
      64, 67, 71, 0, 74, 71, 69, 67, 64, 62, 59, 62, 64, 0, 59, 0,
    ],
    bass: [
      40, 0, 40, 43, 45, 0, 43, 40, 38, 0, 38, 40, 35, 0, 40, 0,
      40, 0, 43, 45, 47, 0, 45, 43, 38, 0, 35, 38, 40, 0, 35, 0,
    ],
    arp: [
      52, 59, 64, 59, 55, 59, 62, 59, 50, 57, 62, 57, 47, 55, 59, 55,
      52, 59, 64, 67, 55, 62, 67, 62, 50, 57, 62, 57, 52, 59, 64, 59,
    ],
    leadWave: 'square',
    bassWave: 'triangle',
    arpWave: 'triangle',
    percussion: 'soft',
    mixTrim: 0.9,
  },
  stage1: {
    id: 'stage1',
    title: 'Trem da República',
    eraLabel: 'Ato II · 1911–1927',
    bpm: 124,
    lead: [
      67, 67, 70, 72, 74, 0, 72, 70, 67, 0, 65, 67, 70, 0, 67, 0,
      74, 74, 77, 74, 72, 70, 67, 0, 65, 67, 70, 72, 74, 0, 70, 0,
    ],
    bass: [
      43, 43, 46, 43, 48, 48, 46, 43, 41, 41, 43, 46, 43, 0, 41, 0,
      43, 43, 50, 48, 46, 46, 43, 41, 41, 43, 46, 48, 43, 43, 46, 43,
    ],
    arp: [
      55, 62, 67, 62, 58, 65, 70, 65, 53, 60, 65, 60, 55, 62, 67, 62,
      55, 62, 67, 70, 58, 65, 70, 65, 53, 60, 65, 62, 55, 62, 67, 62,
    ],
    leadWave: 'square',
    bassWave: 'sawtooth',
    arpWave: 'triangle',
    percussion: 'march',
    mixTrim: 0.88,
  },
  stage2: {
    id: 'stage2',
    title: 'Marcha das Montanhas',
    eraLabel: 'Ato III · 1927–1949',
    bpm: 128,
    lead: [
      69, 69, 72, 74, 76, 0, 74, 72, 69, 72, 74, 0, 72, 69, 64, 0,
      69, 72, 76, 79, 81, 0, 79, 76, 74, 72, 69, 72, 74, 0, 69, 0,
    ],
    bass: [
      45, 0, 45, 48, 50, 0, 48, 45, 43, 0, 45, 48, 40, 0, 45, 0,
      45, 45, 48, 52, 50, 0, 48, 45, 43, 43, 45, 48, 50, 48, 45, 0,
    ],
    arp: [
      57, 64, 69, 64, 60, 64, 69, 64, 55, 62, 67, 62, 52, 57, 64, 57,
      57, 64, 69, 72, 60, 67, 72, 67, 55, 62, 67, 64, 57, 64, 69, 64,
    ],
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    arpWave: 'triangle',
    percussion: 'march',
    mixTrim: 0.94,
  },
  stage3: {
    id: 'stage3',
    title: 'Forja e Terraços',
    eraLabel: 'Ato IV · 1949–1965',
    bpm: 132,
    lead: [
      67, 69, 72, 0, 74, 72, 69, 67, 64, 67, 69, 72, 74, 0, 72, 0,
      76, 74, 72, 69, 67, 0, 69, 72, 74, 76, 79, 74, 72, 0, 67, 0,
    ],
    bass: [
      43, 43, 48, 43, 50, 50, 48, 45, 40, 40, 43, 45, 48, 45, 43, 0,
      48, 48, 50, 48, 43, 43, 45, 48, 50, 50, 55, 50, 48, 45, 43, 43,
    ],
    arp: [
      55, 62, 67, 62, 57, 64, 69, 64, 52, 59, 64, 59, 55, 60, 67, 60,
      60, 67, 72, 67, 55, 62, 67, 62, 57, 64, 69, 64, 55, 62, 67, 62,
    ],
    leadWave: 'sawtooth',
    bassWave: 'square',
    arpWave: 'triangle',
    percussion: 'industrial',
    mixTrim: 0.84,
  },
  stage4: {
    id: 'stage4',
    title: 'Ecos do Turbilhão',
    eraLabel: 'Ato V · 1966–1976',
    bpm: 138,
    lead: [
      69, 0, 72, 71, 69, 64, 67, 0, 69, 71, 72, 76, 74, 0, 71, 0,
      76, 74, 72, 71, 69, 0, 67, 64, 69, 72, 74, 72, 71, 67, 69, 0,
    ],
    bass: [
      45, 45, 48, 47, 45, 40, 43, 43, 45, 47, 48, 52, 50, 50, 47, 43,
      45, 45, 48, 47, 45, 43, 40, 40, 41, 41, 43, 43, 47, 43, 45, 40,
    ],
    arp: [
      57, 64, 69, 64, 55, 62, 67, 62, 57, 64, 69, 72, 59, 64, 71, 64,
      57, 64, 69, 64, 52, 59, 64, 59, 53, 60, 65, 60, 55, 59, 67, 59,
    ],
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    arpWave: 'square',
    percussion: 'industrial',
    mixTrim: 0.82,
  },
  stage5: {
    id: 'stage5',
    title: 'Neon de Shenzhen',
    eraLabel: 'Ato VI · 1978–2008',
    bpm: 144,
    lead: [
      72, 0, 74, 76, 79, 0, 76, 74, 72, 76, 79, 81, 79, 76, 74, 0,
      72, 74, 76, 79, 84, 0, 81, 79, 76, 79, 81, 79, 76, 74, 72, 0,
    ],
    bass: [
      48, 48, 55, 48, 50, 50, 57, 50, 45, 45, 52, 45, 43, 43, 50, 43,
      48, 48, 55, 48, 53, 53, 60, 53, 45, 45, 52, 45, 43, 43, 50, 47,
    ],
    arp: [
      60, 67, 72, 76, 62, 69, 74, 79, 57, 64, 69, 72, 55, 62, 67, 74,
      60, 67, 72, 76, 65, 72, 77, 81, 57, 64, 69, 76, 55, 62, 67, 71,
    ],
    leadWave: 'square',
    bassWave: 'sawtooth',
    arpWave: 'triangle',
    percussion: 'synth',
    mixTrim: 0.86,
  },
  stage6: {
    id: 'stage6',
    title: 'Horizonte Maglev 2035',
    eraLabel: 'Ato VII · 2012–2035',
    bpm: 150,
    lead: [
      74, 0, 76, 79, 81, 0, 86, 81, 79, 76, 74, 76, 79, 0, 76, 0,
      81, 83, 86, 0, 88, 86, 83, 81, 79, 76, 79, 81, 86, 0, 81, 0,
    ],
    bass: [
      50, 50, 57, 50, 52, 52, 59, 52, 47, 47, 54, 47, 45, 45, 52, 45,
      50, 50, 57, 50, 55, 55, 62, 55, 47, 47, 54, 47, 45, 45, 52, 48,
    ],
    arp: [
      62, 69, 74, 79, 64, 71, 76, 81, 59, 66, 71, 74, 57, 64, 69, 76,
      62, 69, 74, 81, 67, 74, 79, 83, 59, 66, 71, 76, 57, 64, 69, 74,
    ],
    leadWave: 'square',
    bassWave: 'sawtooth',
    arpWave: 'sine',
    percussion: 'synth',
    mixTrim: 0.86,
  },
  boss: {
    id: 'boss',
    title: 'Fúria do Colosso',
    eraLabel: 'Combate de Chefe',
    bpm: 162,
    lead: [
      69, 72, 76, 75, 76, 79, 81, 79, 76, 72, 74, 72, 69, 67, 64, 69,
      69, 72, 76, 79, 81, 84, 83, 81, 79, 76, 75, 76, 72, 71, 69, 64,
    ],
    bass: [
      45, 45, 52, 45, 48, 48, 55, 48, 43, 43, 50, 43, 40, 43, 45, 40,
      45, 45, 52, 45, 50, 50, 57, 50, 43, 43, 50, 43, 40, 44, 47, 40,
    ],
    arp: [
      57, 64, 69, 72, 60, 67, 72, 76, 55, 62, 67, 71, 52, 59, 64, 68,
      57, 64, 69, 76, 62, 69, 74, 77, 55, 62, 67, 72, 52, 59, 64, 68,
    ],
    leadWave: 'sawtooth',
    bassWave: 'square',
    arpWave: 'triangle',
    percussion: 'boss',
    mixTrim: 0.84,
  },
  ending: {
    id: 'ending',
    title: 'Alvorada 2035',
    eraLabel: 'Epílogo · Horizonte',
    bpm: 82,
    lead: [
      62, 0, 67, 69, 74, 0, 76, 74, 72, 0, 69, 67, 69, 0, 64, 0,
      62, 0, 69, 71, 74, 0, 79, 76, 74, 0, 72, 69, 67, 0, 62, 0,
    ],
    bass: [
      38, 0, 0, 45, 43, 0, 0, 43, 40, 0, 0, 43, 38, 0, 45, 0,
      38, 0, 0, 45, 47, 0, 0, 43, 40, 0, 43, 0, 38, 0, 45, 0,
    ],
    arp: [
      50, 57, 62, 69, 55, 62, 67, 74, 52, 59, 64, 71, 50, 57, 62, 66,
      50, 57, 62, 69, 55, 62, 67, 74, 52, 59, 64, 69, 50, 57, 62, 69,
    ],
    leadWave: 'triangle',
    bassWave: 'triangle',
    arpWave: 'sine',
    percussion: 'none',
    mixTrim: 0.96,
  },
};

const STAGE_TRACK_MAP: Record<StageId, MusicTrackId> = {
  0: 'stage0',
  1: 'stage1',
  2: 'stage2',
  3: 'stage3',
  4: 'stage4',
  5: 'stage5',
  6: 'stage6',
};

export function getTrackForStage(stageId: StageId): MusicTrackId {
  return STAGE_TRACK_MAP[stageId];
}

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_MUSIC_VOLUME;
  return Math.max(0, Math.min(1, value));
}

/**
 * Pure gain resolver linking user music volume (0..1), the shared mute state, and pause ducking.
 * When muted, effective output is strictly 0 while preserving the stored volume preference.
 */
export function computeEffectiveMusicGain({
  volume,
  muted,
  paused,
  baseMaxGain = BASE_MUSIC_BUS_GAIN,
  pauseDuckFactor = PAUSE_DUCK_FACTOR,
}: MusicGainParams): number {
  if (muted) return 0;
  const clamped = clampVolume(volume);
  if (clamped <= 0) return 0;
  // Gentle perceptual curve (v^1.35) so lower slider values feel smooth to the human ear
  const shaped = Math.pow(clamped, 1.35);
  return shaped * baseMaxGain * (paused ? pauseDuckFactor : 1);
}

/**
 * Equal-power crossfade curve so transitioning between stage tracks maintains steady perceived loudness.
 */
export function computeCrossfadeGains(progress: number): { outgoing: number; incoming: number } {
  const t = Math.max(0, Math.min(1, progress));
  return {
    outgoing: Math.cos(t * Math.PI * 0.5),
    incoming: Math.sin(t * Math.PI * 0.5),
  };
}

/**
 * Pure Web Audio lookahead step scheduler: computes every sample-accurate step timestamp
 * inside `[nextNoteTime, currentTime + lookaheadSec)` and seamlessly wraps step index mod patternLength.
 */
export function computeLookaheadSteps(
  nextNoteTime: number,
  currentTime: number,
  lookaheadSec: number,
  stepSec: number,
  startStep: number,
  patternLength: number
): { events: ScheduledStepEvent[]; nextNoteTime: number; nextStep: number } {
  const safeLength = Math.max(1, Math.floor(patternLength));
  const safeStepSec = Math.max(0.02, stepSec);
  const horizon = currentTime + Math.max(0, lookaheadSec);
  const events: ScheduledStepEvent[] = [];

  // Guard against huge catch-up bursts after tab throttling: snap forward if > 4 steps behind
  let cursorTime = nextNoteTime;
  if (cursorTime < currentTime - safeStepSec * 4) {
    cursorTime = currentTime + 0.01;
  }

  let step = ((Math.floor(startStep) % safeLength) + safeLength) % safeLength;
  let guard = 0;
  while (cursorTime < horizon && guard < 32) {
    events.push({ stepIndex: step, time: cursorTime });
    cursorTime += safeStepSec;
    step = (step + 1) % safeLength;
    guard++;
  }

  return { events, nextNoteTime: cursorTime, nextStep: step };
}

export function midiToFrequency(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

interface MusicDeck {
  trackId: MusicTrackId;
  gainNode: GainNode;
  stepIdx: number;
  nextNoteTime: number;
  fadeEndTime: number | null;
}

/**
 * Dedicated Web Audio API Background Music Manager:
 * - Sample-accurate lookahead scheduling (zero `setInterval` drift, seamless 32-step looping)
 * - Dual-deck equal-power crossfades when transitioning between stages, bosses, title, and ending
 * - Continuous volume control (persisted to localStorage) linked bidirectionally with the mute state
 */
export class BackgroundMusicManager {
  private ctx: AudioContext | null = null;
  private busGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeDeck: MusicDeck | null = null;
  private fadingDeck: MusicDeck | null = null;

  private currentTrack: MusicTrackId = 'title';
  private volume: number;
  private muted = false;
  private paused = false;
  private schedulerId: number | null = null;

  constructor(initialVolume?: number) {
    this.volume = clampVolume(initialVolume ?? this.loadSavedVolume());
  }

  private loadSavedVolume(): number {
    if (typeof window === 'undefined') return DEFAULT_MUSIC_VOLUME;
    try {
      const raw = window.localStorage.getItem(STORAGE_VOLUME_KEY);
      if (raw !== null) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) {
          return clampVolume(parsed);
        }
      }
    } catch {
      // Ignore storage access restrictions
    }
    return DEFAULT_MUSIC_VOLUME;
  }

  private persistVolume(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_VOLUME_KEY, this.volume.toFixed(3));
    } catch {
      // Ignore storage quota / privacy mode
    }
  }

  public attachContext(ctx: AudioContext, destination: AudioNode): void {
    if (this.ctx === ctx && this.busGain) {
      this.ensureSchedulerRunning();
      return;
    }

    this.detachDecks();
    this.ctx = ctx;
    this.busGain = ctx.createGain();
    this.busGain.gain.setValueAtTime(this.getEffectiveGain(), ctx.currentTime);
    this.busGain.connect(destination);
    this.noiseBuffer = this.createNoiseBuffer(ctx);

    this.activeDeck = this.createDeck(this.currentTrack, 1.0, ctx.currentTime + 0.03);
    this.ensureSchedulerRunning();
  }

  public getVolume(): number {
    return this.volume;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getCurrentTrack(): MusicTrackId {
    return this.currentTrack;
  }

  public getCurrentTrackSpec(): ChiptuneTrackSpec {
    return CHIPTUNE_TRACKS[this.currentTrack];
  }

  public getState(): MusicManagerSnapshot {
    const spec = CHIPTUNE_TRACKS[this.currentTrack];
    return {
      currentTrack: this.currentTrack,
      trackTitle: spec.title,
      eraLabel: spec.eraLabel,
      volume: this.volume,
      muted: this.muted,
      paused: this.paused,
      transitioning: this.fadingDeck !== null,
    };
  }

  public getEffectiveGain(): number {
    return computeEffectiveMusicGain({
      volume: this.volume,
      muted: this.muted,
      paused: this.paused,
    });
  }

  public setVolume(volume: number): number {
    this.volume = clampVolume(volume);
    this.persistVolume();
    this.applyBusGain(0.03);
    return this.volume;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyBusGain(0.025);
  }

  public setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    this.applyBusGain(0.06);

    if (!paused && this.ctx && this.activeDeck) {
      // Align lookahead clock seamlessly onto current hardware time upon unpause
      this.activeDeck.nextNoteTime = Math.max(this.activeDeck.nextNoteTime, this.ctx.currentTime + 0.03);
      this.ensureSchedulerRunning();
    }
  }

  public transitionToStage(stageId: StageId, fadeDurationSec = DEFAULT_CROSSFADE_SEC): void {
    this.transitionTo(getTrackForStage(stageId), fadeDurationSec);
  }

  public transitionTo(trackId: MusicTrackId, fadeDurationSec = DEFAULT_CROSSFADE_SEC): void {
    if (this.currentTrack === trackId && this.activeDeck?.trackId === trackId) {
      return;
    }

    const prevTrack = this.currentTrack;
    this.currentTrack = trackId;

    if (!this.ctx || !this.busGain) {
      return;
    }

    const now = this.ctx.currentTime;
    const fadeSec = Math.max(0.04, fadeDurationSec);

    // Clean up any already-fading older deck immediately before promoting activeDeck -> fadingDeck
    if (this.fadingDeck) {
      try {
        this.fadingDeck.gainNode.disconnect();
      } catch {
        // Ignore already disconnected node
      }
      this.fadingDeck = null;
    }

    if (this.activeDeck && prevTrack !== trackId) {
      const outDeck = this.activeDeck;
      outDeck.gainNode.gain.cancelScheduledValues(now);
      const currentVal = Math.max(0.0001, outDeck.gainNode.gain.value);
      outDeck.gainNode.gain.setValueAtTime(currentVal, now);
      outDeck.gainNode.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      outDeck.fadeEndTime = now + fadeSec + 0.05;
      this.fadingDeck = outDeck;
    }

    // Spawn fresh incoming deck ramping smoothly from silence to full gain
    const inDeck = this.createDeck(trackId, 0.0001, now + 0.02);
    inDeck.gainNode.gain.setValueAtTime(0.0001, now);
    inDeck.gainNode.gain.linearRampToValueAtTime(1.0, now + fadeSec);
    this.activeDeck = inDeck;

    this.ensureSchedulerRunning();
  }

  private applyBusGain(timeConstantSec: number): void {
    if (!this.ctx || !this.busGain) return;
    const target = this.getEffectiveGain();
    const now = this.ctx.currentTime;
    this.busGain.gain.cancelScheduledValues(now);
    this.busGain.gain.setTargetAtTime(target, now, timeConstantSec);
  }

  private createDeck(trackId: MusicTrackId, initialGain: number, startTime: number): MusicDeck {
    const ctx = this.ctx!;
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(initialGain, ctx.currentTime);
    gainNode.connect(this.busGain!);
    return {
      trackId,
      gainNode,
      stepIdx: 0,
      nextNoteTime: startTime,
      fadeEndTime: null,
    };
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const duration = 0.08;
    const size = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    }
    return buffer;
  }

  private ensureSchedulerRunning(): void {
    if (typeof window === 'undefined' || this.schedulerId !== null) return;
    this.schedulerId = window.setInterval(() => {
      this.tickScheduler();
    }, SCHEDULER_TICK_MS);
  }

  private tickScheduler(): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Retire completed crossfade-out deck cleanly
    if (this.fadingDeck && this.fadingDeck.fadeEndTime !== null && now >= this.fadingDeck.fadeEndTime) {
      try {
        this.fadingDeck.gainNode.disconnect();
      } catch {
        // Ignore
      }
      this.fadingDeck = null;
    }

    // Do not schedule new oscillators while fully muted or paused
    if (this.muted || this.paused || this.volume <= 0) {
      if (this.activeDeck) {
        this.activeDeck.nextNoteTime = now + 0.03;
      }
      return;
    }

    if (this.fadingDeck) {
      this.scheduleDeckWindow(this.fadingDeck, now);
    }
    if (this.activeDeck) {
      this.scheduleDeckWindow(this.activeDeck, now);
    }
  }

  private scheduleDeckWindow(deck: MusicDeck, now: number): void {
    const spec = CHIPTUNE_TRACKS[deck.trackId];
    const stepSec = 60 / spec.bpm / 2;
    const result = computeLookaheadSteps(
      deck.nextNoteTime,
      now,
      LOOKAHEAD_WINDOW_SEC,
      stepSec,
      deck.stepIdx,
      spec.lead.length
    );
    deck.nextNoteTime = result.nextNoteTime;
    deck.stepIdx = result.nextStep;

    for (const ev of result.events) {
      this.scheduleChiptuneStep(spec, ev.stepIndex, ev.time, stepSec, deck.gainNode);
    }
  }

  private scheduleChiptuneStep(
    spec: ChiptuneTrackSpec,
    stepIdx: number,
    startTime: number,
    stepSec: number,
    dest: GainNode
  ): void {
    const trim = spec.mixTrim;
    const leadNote = spec.lead[stepIdx];
    if (leadNote > 0) {
      this.scheduleTone(midiToFrequency(leadNote), spec.leadWave, startTime, stepSec * 0.86, 0.27 * trim, dest);
    }

    const bassNote = spec.bass[stepIdx];
    if (bassNote > 0) {
      this.scheduleTone(midiToFrequency(bassNote), spec.bassWave, startTime, stepSec * 0.9, 0.33 * trim, dest);
    }

    const arpNote = spec.arp[stepIdx];
    if (arpNote > 0) {
      this.scheduleTone(midiToFrequency(arpNote), spec.arpWave, startTime, stepSec * 0.44, 0.13 * trim, dest);
    }

    this.schedulePercussion(spec.percussion, stepIdx, startTime, trim, dest);
  }

  private schedulePercussion(
    style: PercussionStyle,
    stepIdx: number,
    startTime: number,
    trim: number,
    dest: GainNode
  ): void {
    if (style === 'none') return;
    const beat = stepIdx % 4;
    const barBeat = stepIdx % 8;

    if (style === 'soft') {
      if (beat === 0) this.scheduleKick(startTime, 0.2 * trim, 130, dest);
      else if (beat === 2) this.scheduleNoisePerc(startTime, 0.045, 0.09 * trim, 2800, dest);
      return;
    }

    if (style === 'march') {
      if (beat === 0) this.scheduleKick(startTime, 0.26 * trim, 148, dest);
      else if (beat === 2) this.scheduleNoisePerc(startTime, 0.065, 0.15 * trim, 1900, dest);
      else if (barBeat === 7) this.scheduleNoisePerc(startTime, 0.04, 0.1 * trim, 2600, dest);
      return;
    }

    if (style === 'industrial') {
      if (beat === 0 || barBeat === 5) this.scheduleKick(startTime, 0.28 * trim, 155, dest);
      if (beat === 2) this.scheduleNoisePerc(startTime, 0.07, 0.16 * trim, 1450, dest);
      if (beat === 1 || beat === 3) this.scheduleNoisePerc(startTime, 0.025, 0.06 * trim, 4200, dest);
      return;
    }

    if (style === 'synth') {
      if (beat === 0) this.scheduleKick(startTime, 0.26 * trim, 165, dest);
      else if (beat === 2) this.scheduleNoisePerc(startTime, 0.055, 0.13 * trim, 3200, dest);
      else this.scheduleNoisePerc(startTime, 0.022, 0.055 * trim, 5400, dest);
      return;
    }

    // Intense boss percussion
    if (beat === 0 || barBeat === 3 || barBeat === 6) {
      this.scheduleKick(startTime, 0.3 * trim, 170, dest);
    }
    if (beat === 2) {
      this.scheduleNoisePerc(startTime, 0.065, 0.16 * trim, 2200, dest);
    }
  }

  private scheduleTone(
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    volume: number,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private scheduleKick(startTime: number, volume: number, startHz: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.1);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.11);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + 0.13);
  }

  private scheduleNoisePerc(
    startTime: number,
    duration: number,
    volume: number,
    filterHz: number,
    dest: AudioNode
  ): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterHz, startTime);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(startTime);
    src.stop(startTime + duration + 0.015);
  }

  private detachDecks(): void {
    for (const deck of [this.activeDeck, this.fadingDeck]) {
      if (deck) {
        try {
          deck.gainNode.disconnect();
        } catch {
          // Ignore
        }
      }
    }
    this.activeDeck = null;
    this.fadingDeck = null;
    if (this.busGain) {
      try {
        this.busGain.disconnect();
      } catch {
        // Ignore
      }
      this.busGain = null;
    }
  }

  public destroy(): void {
    if (typeof window !== 'undefined' && this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.detachDecks();
    this.noiseBuffer = null;
    this.ctx = null;
  }
}
