import type { GameAudio } from './audio';
import type { TidurSoundMode } from './types';

interface LullabyNote {
  /** Frequency in Hz (0 = gentle rest) */
  freq: number;
  /** Duration in beats */
  beats: number;
  /** Optional warm bass pad frequency in Hz */
  bass?: number;
}

// Original, slow, soothing music-box lullaby fallback while the stereo lullaby MP3 decodes
const LULLABY_MELODY: LullabyNote[] = [
  // Phrase 1: C major warm rocking
  { freq: 329.63, beats: 1.0, bass: 130.81 }, // E4 + C3
  { freq: 329.63, beats: 1.0 }, // E4
  { freq: 392.0, beats: 2.0 }, // G4
  { freq: 329.63, beats: 1.0 }, // E4
  { freq: 392.0, beats: 1.0 }, // G4
  { freq: 440.0, beats: 2.0, bass: 174.61 }, // A4 + F3
  // Phrase 2: F major gentle descent
  { freq: 392.0, beats: 1.5 }, // G4
  { freq: 349.23, beats: 0.5 }, // F4
  { freq: 329.63, beats: 2.0, bass: 130.81 }, // E4 + C3
  { freq: 293.66, beats: 1.5 }, // D4
  { freq: 261.63, beats: 2.5 }, // C4
  // Phrase 3: Gentle dream lift
  { freq: 293.66, beats: 1.0, bass: 146.83 }, // D4 + D3
  { freq: 349.23, beats: 1.0 }, // F4
  { freq: 440.0, beats: 2.0 }, // A4
  { freq: 392.0, beats: 1.0, bass: 196.0 }, // G4 + G3
  { freq: 329.63, beats: 1.0 }, // E4
  { freq: 293.66, beats: 2.0 }, // D4
  // Phrase 4: Soft resolve home to C
  { freq: 329.63, beats: 1.5, bass: 174.61 }, // E4 + F3
  { freq: 349.23, beats: 0.5 }, // F4
  { freq: 329.63, beats: 1.5, bass: 196.0 }, // E4 + G3
  { freq: 293.66, beats: 0.5 }, // D4
  { freq: 261.63, beats: 3.0, bass: 130.81 }, // C4 + C3
  { freq: 0, beats: 1.0 }, // gentle breath before loop
];

const BEAT_SEC = 1.08; // ~55 BPM — calm, slow breathing tempo
const LULLABY_TRACK_URL = 'assets/audio/bgm_tidur_lullaby.mp3';

export class TidurSynth {
  private audio: GameAudio;
  private active = false;
  private soundMode: TidurSoundMode = 'both';
  private fadeScale = 1;

  // Shared WebAudio nodes inside GameAudio's AudioContext
  private masterGain: GainNode | null = null;
  private lullabyFilter: BiquadFilterNode | null = null;

  // Stereo lullaby music track (decoded & seamlessly looped)
  private lullabyBuffer: AudioBuffer | null = null;
  private lullabyLoadPromise: Promise<AudioBuffer | null> | null = null;
  private lullabyTrackSource: AudioBufferSourceNode | null = null;
  private lullabyTrackGain: GainNode | null = null;

  // Soft rain / cozy night ambiance nodes
  private rainGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainLfo: OscillatorNode | null = null;
  private rainLfoGain: GainNode | null = null;
  private rainBuffer: AudioBuffer | null = null;

  // Procedural lullaby fallback scheduler state (used only while MP3 loads)
  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private noteIndex = 0;
  private nextNoteTime = 0;

  constructor(audio: GameAudio) {
    this.audio = audio;
  }

  public start(mode: TidurSoundMode, fadeScale = 1): void {
    this.soundMode = mode;
    this.fadeScale = Math.max(0, Math.min(1, fadeScale));
    this.active = true;
    this.ensureNodesAndSync();
  }

  public setSoundMode(mode: TidurSoundMode): void {
    this.soundMode = mode;
    if (!this.active) return;
    this.ensureNodesAndSync();
  }

  public setFadeScale(scale: number): void {
    this.fadeScale = Math.max(0, Math.min(1, scale));
    this.applyMasterGain(0.25);
  }

  public resumeIfNeeded(): void {
    if (!this.active) return;
    this.ensureNodesAndSync();
  }

  public stop(): void {
    this.active = false;
    this.stopLullabyScheduler();
    this.stopLullabyTrack();
    this.stopRainNodes();
    if (this.masterGain) {
      const nodes = this.audio.getWebAudioNodes();
      if (nodes) {
        const now = nodes.context.currentTime;
        try {
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
          this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.18);
        } catch {
          // ignore
        }
      }
      const oldMaster = this.masterGain;
      const oldFilter = this.lullabyFilter;
      this.masterGain = null;
      this.lullabyFilter = null;
      setTimeout(() => {
        try {
          oldFilter?.disconnect();
          oldMaster.disconnect();
        } catch {
          // ignore
        }
      }, 240);
    }
  }

  private ensureNodesAndSync(): void {
    if (!this.active) return;
    const nodes = this.audio.getWebAudioNodes();
    if (!nodes) return;

    this.ensureMasterGraph(nodes.context, nodes.sfxGain);
    this.applyMasterGain(0.45);

    const wantsLullaby = this.soundMode === 'lullaby' || this.soundMode === 'both';
    const wantsRain = this.soundMode === 'rain' || this.soundMode === 'both';

    if (wantsLullaby) {
      this.startLullabyAudio(nodes.context);
    } else {
      this.stopLullabyScheduler();
      this.stopLullabyTrack();
    }

    if (wantsRain) {
      this.startRainNodes(nodes.context);
    } else {
      this.stopRainNodes();
    }
  }

  private ensureMasterGraph(ctx: AudioContext, dest: GainNode): void {
    if (this.masterGain && this.lullabyFilter) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(dest);

    // Warm, full lowpass filter for procedural fallback notes
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, ctx.currentTime);
    filter.Q.setValueAtTime(0.65, ctx.currentTime);
    filter.connect(master);

    this.masterGain = master;
    this.lullabyFilter = filter;
  }

  private applyMasterGain(rampSec: number): void {
    if (!this.masterGain) return;
    const nodes = this.audio.getWebAudioNodes();
    if (!nodes) return;
    const now = nodes.context.currentTime;
    const target =
      !this.active || this.soundMode === 'silent' || this.audio.isMuted()
        ? 0.0001
        : Math.max(0.0001, 1.0 * this.fadeScale);
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(target, now + rampSec);
    } catch {
      // ignore
    }
  }

  private loadLullabyBuffer(ctx: AudioContext): Promise<AudioBuffer | null> {
    if (this.lullabyBuffer) return Promise.resolve(this.lullabyBuffer);
    if (this.lullabyLoadPromise) return this.lullabyLoadPromise;

    this.lullabyLoadPromise = (async () => {
      try {
        const res = await fetch(LULLABY_TRACK_URL);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);

        // Apply a smooth 1.4-second loop crossfade at the boundary so looping is seamless
        const fadeSamples = Math.min(
          Math.floor(decoded.sampleRate * 1.4),
          Math.floor(decoded.length * 0.2)
        );
        if (fadeSamples > 0) {
          const outLen = decoded.length - fadeSamples;
          const looped = ctx.createBuffer(
            decoded.numberOfChannels,
            outLen,
            decoded.sampleRate
          );
          for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
            const srcData = decoded.getChannelData(ch);
            const dstData = looped.getChannelData(ch);
            dstData.set(srcData.subarray(0, outLen));
            for (let i = 0; i < fadeSamples; i++) {
              const t = i / fadeSamples;
              dstData[i] = srcData[i] * t + srcData[outLen + i] * (1 - t);
            }
          }
          this.lullabyBuffer = looped;
          return looped;
        }

        this.lullabyBuffer = decoded;
        return decoded;
      } catch {
        return null;
      } finally {
        this.lullabyLoadPromise = null;
      }
    })();

    return this.lullabyLoadPromise;
  }

  private startLullabyAudio(ctx: AudioContext): void {
    if (this.lullabyTrackSource) return;

    if (this.lullabyBuffer) {
      this.stopLullabyScheduler();
      this.startLullabyTrackNode(ctx, this.lullabyBuffer);
      return;
    }

    // Start warm procedural lullaby immediately while stereo MP3 fetches & decodes
    this.startLullabyScheduler(ctx);

    void this.loadLullabyBuffer(ctx).then((buf) => {
      if (
        !buf ||
        !this.active ||
        (this.soundMode !== 'lullaby' && this.soundMode !== 'both')
      ) {
        return;
      }
      const nodes = this.audio.getWebAudioNodes();
      if (!nodes || !this.masterGain) return;
      this.stopLullabyScheduler();
      this.startLullabyTrackNode(nodes.context, buf);
    });
  }

  private startLullabyTrackNode(ctx: AudioContext, buffer: AudioBuffer): void {
    if (this.lullabyTrackSource || !this.masterGain) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      // Gentle warm shelf / lowpass to keep high frequencies velvety and sleep-friendly
      const warmFilter = ctx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.setValueAtTime(5200, ctx.currentTime);
      warmFilter.Q.setValueAtTime(0.5, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      // Clearly audible, warm, soothing lullaby volume
      gain.gain.linearRampToValueAtTime(0.84, ctx.currentTime + 1.1);

      src.connect(warmFilter);
      warmFilter.connect(gain);
      gain.connect(this.masterGain);
      src.start();

      this.lullabyTrackSource = src;
      this.lullabyTrackGain = gain;
    } catch {
      // Fall back to procedural lullaby if playback fails
      this.startLullabyScheduler(ctx);
    }
  }

  private stopLullabyTrack(): void {
    const src = this.lullabyTrackSource;
    const gain = this.lullabyTrackGain;
    this.lullabyTrackSource = null;
    this.lullabyTrackGain = null;
    if (!src && !gain) return;

    const nodes = this.audio.getWebAudioNodes();
    if (nodes && gain) {
      const now = nodes.context.currentTime;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
      } catch {
        // ignore
      }
    }
    setTimeout(() => {
      try {
        src?.stop();
        src?.disconnect();
        gain?.disconnect();
      } catch {
        // ignore
      }
    }, 360);
  }

  private startLullabyScheduler(ctx: AudioContext): void {
    if (this.schedulerTimer !== null) return;
    this.nextNoteTime = ctx.currentTime + 0.15;
    this.schedulerTimer = setInterval(() => {
      if (!this.active || !this.lullabyFilter || this.lullabyTrackSource) return;
      const nodes = this.audio.getWebAudioNodes();
      if (!nodes) return;
      const c = nodes.context;
      if (c.state !== 'running') return;

      // Catch up cleanly if tab was backgrounded
      if (this.nextNoteTime < c.currentTime - 0.5) {
        this.nextNoteTime = c.currentTime + 0.1;
      }

      const lookahead = c.currentTime + 0.35;
      while (this.nextNoteTime < lookahead) {
        const note = LULLABY_MELODY[this.noteIndex % LULLABY_MELODY.length];
        this.noteIndex = (this.noteIndex + 1) % LULLABY_MELODY.length;
        const durSec = note.beats * BEAT_SEC;

        if (note.freq > 0) {
          this.scheduleCelestaNote(
            c,
            note.freq,
            this.nextNoteTime,
            Math.max(1.3, durSec * 1.2),
            0.34
          );
        }
        if (note.bass && note.bass > 0) {
          this.scheduleWarmPad(c, note.bass, this.nextNoteTime, durSec * 2.3, 0.18);
        }
        this.nextNoteTime += durSec;
      }
    }, 120);
  }

  private stopLullabyScheduler(): void {
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private scheduleCelestaNote(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number
  ): void {
    if (!this.lullabyFilter) return;
    try {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, startTime);

      // Gentle music-box overtone (2x octave, warm and clear)
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      g1.gain.setValueAtTime(0.0001, startTime);
      g1.gain.linearRampToValueAtTime(peakGain, startTime + 0.04);
      g1.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      g2.gain.setValueAtTime(0.0001, startTime);
      g2.gain.linearRampToValueAtTime(peakGain * 0.22, startTime + 0.03);
      g2.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.52);

      osc1.connect(g1);
      osc2.connect(g2);
      g1.connect(this.lullabyFilter);
      g2.connect(this.lullabyFilter);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + duration + 0.06);
      osc2.stop(startTime + duration * 0.58 + 0.06);
    } catch {
      // ignore scheduling errors
    }
  }

  private scheduleWarmPad(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number
  ): void {
    if (!this.lullabyFilter) return;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(peakGain, startTime + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(g);
      g.connect(this.lullabyFilter);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.08);
    } catch {
      // ignore
    }
  }

  private buildSoftRainBuffer(ctx: AudioContext): AudioBuffer {
    if (this.rainBuffer && this.rainBuffer.sampleRate === ctx.sampleRate) {
      return this.rainBuffer;
    }
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 5; // 5-second seamless stereo-ready cozy rain loop
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Paul Kellet pink-noise approximation blended with gentle brown-noise warmth
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let brown = 0;
    let peak = 0.001;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;

      brown = (brown + 0.025 * white) / 1.025;
      const sample = pink * 0.65 + brown * 1.45;
      data[i] = sample;
      const abs = Math.abs(sample);
      if (abs > peak) peak = abs;
    }

    // Normalize cleanly to a healthy, consistent level so gentle rain is warmly audible
    const norm = 0.65 / peak;
    for (let i = 0; i < length; i++) {
      data[i] *= norm;
    }

    // Smooth crossfade at loop boundary so looping has zero click
    const fadeSamples = Math.floor(sampleRate * 0.18);
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
    }

    this.rainBuffer = buffer;
    return buffer;
  }

  private startRainNodes(ctx: AudioContext): void {
    if (this.rainSource || !this.masterGain) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = this.buildSoftRainBuffer(ctx);
      src.loop = true;

      // Remove sub-bass rumble while keeping warm cozy rain-on-window timbre
      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.setValueAtTime(110, ctx.currentTime);

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(1080, ctx.currentTime);
      lowpass.Q.setValueAtTime(0.55, ctx.currentTime);

      const targetRainLevel = this.soundMode === 'rain' ? 0.55 : 0.32;
      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      rainGain.gain.linearRampToValueAtTime(targetRainLevel, ctx.currentTime + 1.1);

      // Slow breathing LFO for gentle, sleep-inducing rain swell
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.085, ctx.currentTime);
      lfoGain.gain.setValueAtTime(targetRainLevel * 0.16, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(rainGain.gain);

      src.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(rainGain);
      rainGain.connect(this.masterGain);

      src.start();
      lfo.start();

      this.rainSource = src;
      this.rainGain = rainGain;
      this.rainLfo = lfo;
      this.rainLfoGain = lfoGain;
    } catch {
      // ignore
    }
  }

  private stopRainNodes(): void {
    const src = this.rainSource;
    const gain = this.rainGain;
    const lfo = this.rainLfo;
    const lfoGain = this.rainLfoGain;

    this.rainSource = null;
    this.rainGain = null;
    this.rainLfo = null;
    this.rainLfoGain = null;

    if (!src && !gain && !lfo) return;

    const nodes = this.audio.getWebAudioNodes();
    if (nodes && gain) {
      const now = nodes.context.currentTime;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      } catch {
        // ignore
      }
    }
    setTimeout(() => {
      try {
        src?.stop();
        src?.disconnect();
        lfo?.stop();
        lfo?.disconnect();
        lfoGain?.disconnect();
        gain?.disconnect();
      } catch {
        // ignore
      }
    }, 400);
  }
}
