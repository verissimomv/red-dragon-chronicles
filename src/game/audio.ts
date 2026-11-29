import type { StageId } from './types';

type MusicTrack = 'title' | 'stage0' | 'stage1' | 'stage2' | 'stage3' | 'boss' | 'ending';

interface TrackSpec {
  bpm: number;
  lead: number[];
  bass: number[];
  arp: number[];
  leadWave: OscillatorType;
  bassWave: OscillatorType;
}

// Chinese Pentatonic & 64-bit N64/PS1 Chiptune Patterns (MIDI note numbers, 0 = rest)
const TRACKS: Record<MusicTrack, TrackSpec> = {
  title: {
    bpm: 96,
    lead: [62, 0, 64, 67, 69, 0, 74, 0, 72, 69, 67, 0, 64, 0, 62, 0],
    bass: [38, 0, 0, 38, 45, 0, 0, 45, 43, 0, 0, 43, 40, 0, 38, 0],
    arp: [50, 57, 62, 57, 52, 59, 64, 59, 55, 62, 67, 62, 50, 57, 62, 57],
    leadWave: 'triangle',
    bassWave: 'triangle',
  },
  stage0: {
    // 1839 Canton Harbor night stealth pentatonic groove
    bpm: 114,
    lead: [64, 0, 67, 69, 71, 0, 69, 67, 64, 0, 62, 64, 59, 0, 64, 0],
    bass: [40, 0, 40, 43, 45, 0, 43, 40, 38, 0, 38, 40, 35, 0, 40, 0],
    arp: [52, 59, 64, 59, 55, 59, 62, 59, 50, 57, 62, 57, 47, 55, 59, 55],
    leadWave: 'square',
    bassWave: 'triangle',
  },
  stage1: {
    // 1934 Long March heroic mountain wind march
    bpm: 126,
    lead: [69, 69, 72, 74, 76, 0, 74, 72, 69, 72, 74, 0, 72, 69, 64, 0],
    bass: [45, 0, 45, 48, 50, 0, 48, 45, 43, 0, 45, 48, 40, 0, 45, 0],
    arp: [57, 64, 69, 64, 60, 64, 69, 64, 55, 62, 67, 62, 52, 57, 64, 57],
    leadWave: 'triangle',
    bassWave: 'sawtooth',
  },
  stage2: {
    // 1950–1976 Industrial & Terraced rhythmic anthem
    bpm: 132,
    lead: [67, 69, 72, 0, 74, 72, 69, 67, 64, 67, 69, 72, 74, 0, 72, 0],
    bass: [43, 43, 48, 43, 50, 50, 48, 45, 40, 40, 43, 45, 48, 45, 43, 0],
    arp: [55, 62, 67, 62, 57, 64, 69, 64, 52, 59, 64, 59, 55, 60, 67, 60],
    leadWave: 'sawtooth',
    bassWave: 'square',
  },
  stage3: {
    // 1978–2026 Shenzhen/Shanghai Neon Maglev synth-chiptune
    bpm: 146,
    lead: [72, 0, 74, 76, 79, 0, 76, 74, 72, 76, 79, 81, 79, 76, 74, 0],
    bass: [48, 48, 55, 48, 50, 50, 57, 50, 45, 45, 52, 45, 43, 43, 50, 43],
    arp: [60, 67, 72, 76, 62, 69, 74, 79, 57, 64, 69, 72, 55, 62, 67, 74],
    leadWave: 'square',
    bassWave: 'sawtooth',
  },
  boss: {
    // Final Boss intense 64-bit battle theme
    bpm: 162,
    lead: [69, 72, 76, 75, 76, 79, 81, 79, 76, 72, 74, 72, 69, 67, 64, 69],
    bass: [45, 45, 52, 45, 48, 48, 55, 48, 43, 43, 50, 43, 40, 43, 45, 40],
    arp: [57, 64, 69, 72, 60, 67, 72, 76, 55, 62, 67, 71, 52, 59, 64, 68],
    leadWave: 'sawtooth',
    bassWave: 'square',
  },
  ending: {
    // Serene pentatonic sunrise epilogue theme across China's eras
    bpm: 82,
    lead: [62, 0, 67, 69, 74, 0, 76, 74, 72, 0, 69, 67, 69, 0, 64, 0],
    bass: [38, 0, 0, 45, 43, 0, 0, 43, 40, 0, 0, 43, 38, 0, 45, 0],
    arp: [50, 57, 62, 69, 55, 62, 67, 74, 52, 59, 64, 71, 50, 57, 62, 66],
    leadWave: 'triangle',
    bassWave: 'triangle',
  },
};

function midiToFreq(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

export class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private paused = false;
  private currentTrack: MusicTrack = 'title';
  private stepIdx = 0;
  private timerId: number | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.musicGain.gain.value = 0.24;
      this.sfxGain.gain.value = 0.58;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.timerId === null) {
      this.startSequencer();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused && this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    } else if (!paused && this.ctx && this.timerId === null) {
      this.startSequencer();
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(paused ? 0.04 : 0.24, this.ctx.currentTime, 0.05);
    }
  }

  public setTrackForStage(stageId: StageId): void {
    const map: Record<StageId, MusicTrack> = {
      0: 'stage0',
      1: 'stage1',
      2: 'stage1',
      3: 'stage2',
      4: 'stage2',
      5: 'stage3',
      6: 'stage3',
    };
    this.setTrack(map[stageId]);
  }

  public setTrack(track: MusicTrack): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.stepIdx = 0;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
      this.startSequencer();
    }
  }

  private startSequencer(): void {
    if (typeof window === 'undefined') return;
    const spec = TRACKS[this.currentTrack];
    const stepMs = (60 / spec.bpm / 2) * 1000;
    this.timerId = window.setInterval(() => {
      this.playSequencerStep();
    }, stepMs);
  }

  private playSequencerStep(): void {
    if (!this.ctx || !this.musicGain || this.muted || this.paused || this.ctx.state !== 'running') return;
    const spec = TRACKS[this.currentTrack];
    const i = this.stepIdx % spec.lead.length;
    const now = this.ctx.currentTime;
    const stepSec = 60 / spec.bpm / 2;

    const leadNote = spec.lead[i];
    if (leadNote > 0) {
      this.scheduleTone(midiToFreq(leadNote), spec.leadWave, now, stepSec * 0.85, 0.28, this.musicGain);
    }

    const bassNote = spec.bass[i];
    if (bassNote > 0) {
      this.scheduleTone(midiToFreq(bassNote), spec.bassWave, now, stepSec * 0.9, 0.34, this.musicGain);
    }

    const arpNote = spec.arp[i];
    if (arpNote > 0) {
      this.scheduleTone(midiToFreq(arpNote), 'triangle', now, stepSec * 0.42, 0.14, this.musicGain);
    }

    // Crisp 64-bit percussive pulse on beats (omitted on serene sunrise ending track)
    if (this.currentTrack !== 'ending') {
      if (i % 4 === 0) {
        this.scheduleKick(now, 0.24, this.musicGain);
      } else if (i % 4 === 2) {
        this.scheduleNoiseHit(now, 0.055, 0.12, 2400, this.musicGain);
      }
    }

    this.stepIdx = (this.stepIdx + 1) % 64;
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
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
