import {
  BackgroundMusicManager,
  DEFAULT_CROSSFADE_SEC,
  DEFAULT_MUSIC_VOLUME,
  type MusicTrackId,
} from './musicManager';
import type { StageId } from './types';

export type MusicTrack = MusicTrackId;

export class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private music = new BackgroundMusicManager();
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public getMusicVolume(): number {
    return this.music.getVolume();
  }

  public getCurrentTrackId(): MusicTrack {
    return this.music.getCurrentTrack();
  }

  public getCurrentTrackTitle(): string {
    return this.music.getCurrentTrackSpec().title;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.value = this.muted ? 0 : 0.44;
      this.sfxGain.gain.value = 0.58;

      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.music.attachContext(this.ctx, this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    // If user explicitly unmutes while volume was dragged to 0, restore audible default volume
    if (!muted && this.music.getVolume() <= 0) {
      this.music.setVolume(DEFAULT_MUSIC_VOLUME);
    }
    this.music.setMuted(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.44, this.ctx.currentTime, 0.02);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /**
   * Updates background music volume (0..1) and synchronizes cleanly with the shared mute state:
   * - Raising volume > 0 while muted automatically unmutes the audio engine
   * - Setting volume to 0 silences music without corrupting SFX mute state unless explicitly muted
   */
  public setMusicVolume(volume: number): number {
    const applied = this.music.setVolume(volume);
    if (applied > 0 && this.muted) {
      this.setMuted(false);
    }
    return applied;
  }

  public setPaused(paused: boolean): void {
    this.music.setPaused(paused);
  }

  public setTrackForStage(stageId: StageId, fadeDurationSec = DEFAULT_CROSSFADE_SEC): void {
    this.music.transitionToStage(stageId, fadeDurationSec);
  }

  public setTrack(track: MusicTrack, fadeDurationSec = DEFAULT_CROSSFADE_SEC): void {
    this.music.transitionTo(track, fadeDurationSec);
  }

  private scheduleTone(
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    volume: number,
    dest: AudioNode,
    endFreq?: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private scheduleKick(startTime: number, volume: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.11);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.12);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + 0.14);
  }

  private scheduleNoiseHit(
    startTime: number,
    duration: number,
    volume: number,
    filterHz: number,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterHz;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(startTime);
  }

  private pitchJitter(base: number): number {
    return base * (0.92 + Math.random() * 0.16);
  }

  public playSfx(
    kind:
      | 'jump'
      | 'double_jump'
      | 'land'
      | 'dash'
      | 'stance_blue'
      | 'stance_red'
      | 'blue_platform'
      | 'red_strike'
      | 'wall_break'
      | 'scroll'
      | 'enemy_hit'
      | 'enemy_ko'
      | 'hurt'
      | 'telegraph'
      | 'cannon'
      | 'stage_clear'
      | 'victory'
      | 'gameover'
      | 'heal'
      | 'weapon_pickup'
      | 'weapon_dadao'
      | 'weapon_spear'
      | 'weapon_hammer'
      | 'weapon_photon'
  ): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    switch (kind) {
      case 'jump':
        this.scheduleTone(this.pitchJitter(260), 'square', now, 0.11, 0.24, this.sfxGain, 520);
        break;
      case 'double_jump':
        this.scheduleTone(this.pitchJitter(390), 'triangle', now, 0.13, 0.28, this.sfxGain, 760);
        this.scheduleTone(this.pitchJitter(520), 'square', now + 0.03, 0.1, 0.15, this.sfxGain, 880);
        break;
      case 'land':
        this.scheduleKick(now, 0.2, this.sfxGain);
        break;
      case 'dash':
        this.scheduleNoiseHit(now, 0.13, 0.28, 1600, this.sfxGain);
        this.scheduleTone(this.pitchJitter(480), 'sawtooth', now, 0.12, 0.18, this.sfxGain, 190);
        break;
      case 'stance_blue':
        this.scheduleTone(523.25, 'triangle', now, 0.1, 0.26, this.sfxGain);
        this.scheduleTone(783.99, 'triangle', now + 0.055, 0.16, 0.24, this.sfxGain);
        break;
      case 'stance_red':
        this.scheduleTone(330, 'sawtooth', now, 0.1, 0.24, this.sfxGain);
        this.scheduleTone(493.88, 'sawtooth', now + 0.055, 0.16, 0.24, this.sfxGain);
        break;
      case 'blue_platform':
        this.scheduleTone(this.pitchJitter(440), 'triangle', now, 0.14, 0.26, this.sfxGain, 660);
        this.scheduleTone(this.pitchJitter(660), 'sine', now + 0.05, 0.18, 0.22, this.sfxGain, 880);
        break;
      case 'red_strike':
        this.scheduleNoiseHit(now, 0.12, 0.3, 1200, this.sfxGain);
        this.scheduleTone(this.pitchJitter(240), 'sawtooth', now, 0.16, 0.3, this.sfxGain, 95);
        break;
      case 'wall_break':
        this.scheduleNoiseHit(now, 0.26, 0.45, 700, this.sfxGain);
        this.scheduleKick(now, 0.45, this.sfxGain);
        this.scheduleTone(160, 'square', now, 0.2, 0.28, this.sfxGain, 55);
        break;
      case 'scroll': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, idx) => {
          this.scheduleTone(f, 'triangle', now + idx * 0.075, 0.26, 0.28, this.sfxGain!);
        });
        break;
      }
      case 'enemy_hit':
        this.scheduleTone(this.pitchJitter(290), 'square', now, 0.09, 0.28, this.sfxGain, 120);
        this.scheduleNoiseHit(now, 0.07, 0.22, 1800, this.sfxGain);
        break;
      case 'enemy_ko':
        this.scheduleTone(340, 'sawtooth', now, 0.18, 0.3, this.sfxGain, 80);
        this.scheduleNoiseHit(now, 0.2, 0.32, 1100, this.sfxGain);
        break;
      case 'hurt':
        this.scheduleTone(190, 'sawtooth', now, 0.22, 0.36, this.sfxGain, 70);
        this.scheduleNoiseHit(now, 0.16, 0.34, 900, this.sfxGain);
        break;
      case 'telegraph':
        this.scheduleTone(this.pitchJitter(580), 'sine', now, 0.18, 0.18, this.sfxGain, 860);
        break;
      case 'cannon':
        this.scheduleKick(now, 0.42, this.sfxGain);
        this.scheduleNoiseHit(now, 0.22, 0.34, 520, this.sfxGain);
        break;
      case 'stage_clear': {
        const fanfare = [523.25, 587.33, 659.25, 783.99, 1046.5];
        fanfare.forEach((f, idx) => {
          this.scheduleTone(f, 'square', now + idx * 0.09, 0.24, 0.24, this.sfxGain!);
        });
        break;
      }
      case 'victory': {
        const fanfare = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
        fanfare.forEach((f, idx) => {
          this.scheduleTone(f, 'triangle', now + idx * 0.1, 0.32, 0.3, this.sfxGain!);
        });
        break;
      }
      case 'gameover': {
        const descent = [392, 349.23, 311.13, 261.63];
        descent.forEach((f, idx) => {
          this.scheduleTone(f, 'sawtooth', now + idx * 0.14, 0.28, 0.26, this.sfxGain!);
        });
        break;
      }
      case 'heal': {
        const chime = [523.25, 659.25, 783.99];
        chime.forEach((f, idx) => {
          this.scheduleTone(f, 'triangle', now + idx * 0.055, 0.18, 0.26, this.sfxGain!);
        });
        break;
      }
      case 'weapon_pickup': {
        const chord = [440, 554.37, 659.25, 880];
        chord.forEach((f, idx) => {
          this.scheduleTone(f, 'square', now + idx * 0.06, 0.22, 0.22, this.sfxGain!);
        });
        break;
      }
      case 'weapon_dadao':
        this.scheduleNoiseHit(now, 0.14, 0.3, 2100, this.sfxGain);
        this.scheduleTone(this.pitchJitter(420), 'triangle', now, 0.14, 0.26, this.sfxGain, 170);
        break;
      case 'weapon_spear':
        this.scheduleNoiseHit(now, 0.1, 0.24, 2800, this.sfxGain);
        this.scheduleTone(this.pitchJitter(620), 'sawtooth', now, 0.12, 0.22, this.sfxGain, 340);
        break;
      case 'weapon_hammer':
        this.scheduleKick(now, 0.48, this.sfxGain);
        this.scheduleNoiseHit(now, 0.22, 0.36, 640, this.sfxGain);
        this.scheduleTone(140, 'square', now, 0.2, 0.3, this.sfxGain, 48);
        break;
      case 'weapon_photon':
        this.scheduleTone(this.pitchJitter(880), 'sine', now, 0.14, 0.26, this.sfxGain, 420);
        this.scheduleTone(this.pitchJitter(1320), 'triangle', now + 0.02, 0.12, 0.18, this.sfxGain, 660);
        break;
    }
  }

  public playOceanWave(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const duration = 1.1;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const env = Math.sin(t * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.linearRampToValueAtTime(500, now + 0.45);
    filter.frequency.linearRampToValueAtTime(190, now + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  public playDialogueBlip(pitchHz = 420): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    this.scheduleTone(this.pitchJitter(pitchHz), 'triangle', this.ctx.currentTime, 0.06, 0.14, this.sfxGain);
  }

  public destroy(): void {
    this.music.destroy();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
