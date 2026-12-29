import type { GameAudio } from './audio';
import type { MusikInstrumentKind } from './types';

// Cheerful C-major pentatonic frequencies for toddler-friendly melodies (zero dissonant notes)
const XYLOPHONE_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 659.25];
const GUITAR_NOTES = [261.63, 329.63, 392.0, 440.0, 329.63, 293.66];
const PIANO_CHORDS: number[][] = [
  [261.63, 329.63, 392.0], // C major
  [349.23, 440.0, 523.25], // F major
  [392.0, 493.88, 587.33], // G major
  [261.63, 329.63, 523.25], // C major bright
];

export class MusikSynth {
  private audio: GameAudio;
  private noiseBuffer: AudioBuffer | null = null;
  private stepByInstrument: Record<MusikInstrumentKind, number> = {
    kendang: 0,
    xilofon: 0,
    gitar: 0,
    piano: 0,
    marakas: 0,
    tamborin: 0,
  };

  constructor(audio: GameAudio) {
    this.audio = audio;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private lastPlayMsByInstrument: Record<MusikInstrumentKind, number> = {
    kendang: 0,
    xilofon: 0,
    gitar: 0,
    piano: 0,
    marakas: 0,
    tamborin: 0,
  };

  private cleanupOnEnd(src: AudioScheduledSourceNode, nodesToDisconnect: AudioNode[]): void {
    src.onended = () => {
      for (const node of nodesToDisconnect) {
        try {
          node.disconnect();
        } catch {
          // ignore
        }
      }
    };
  }

  public playInstrument(kind: MusikInstrumentKind): void {
    if (this.audio.isMuted()) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastPlayMsByInstrument[kind] < 24) {
      return;
    }
    this.lastPlayMsByInstrument[kind] = nowMs;

    const nodes = this.audio.getWebAudioNodes();
    if (!nodes) return;

    const { context: ctx, sfxGain } = nodes;
    if (ctx.state === 'closed') return;
    const now = Math.max(0, Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0);
    const step = this.stepByInstrument[kind]++;

    try {
      switch (kind) {
        case 'kendang':
          this.playKendang(ctx, sfxGain, now, step);
          break;
        case 'xilofon':
          this.playXilofon(ctx, sfxGain, now, step);
          break;
        case 'gitar':
          this.playGitar(ctx, sfxGain, now, step);
          break;
        case 'piano':
          this.playPiano(ctx, sfxGain, now, step);
          break;
        case 'marakas':
          this.playMarakas(ctx, sfxGain, now);
          break;
        case 'tamborin':
          this.playTamborin(ctx, sfxGain, now);
          break;
      }
    } catch {
      // Never let a WebAudio scheduling error break instrument interaction
    }
  }

  /**
   * Plays a gentle, playful background beat pulse (4-step bar: soft kick, shaker, woodblock, shaker).
   */
  public playBeatStep(beatIndex: number): void {
    if (this.audio.isMuted()) return;
    const nodes = this.audio.getWebAudioNodes();
    if (!nodes) return;
    const { context: ctx, sfxGain } = nodes;
    if (ctx.state === 'closed') return;
    const now = Math.max(0, Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0);
    const pos = beatIndex % 4;

    try {
      if (pos === 0) {
        // Soft warm bass drum pulse
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(128, now);
        osc.frequency.exponentialRampToValueAtTime(56, now + 0.14);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(sfxGain);
        this.cleanupOnEnd(osc, [osc, gain]);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (pos === 2) {
        // Warm wooden click (woodblock)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.16, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        osc.connect(gain);
        gain.connect(sfxGain);
        this.cleanupOnEnd(osc, [osc, gain]);
        osc.start(now);
        osc.stop(now + 0.085);
      } else {
        // Very soft shaker tick
        const src = ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 5400;
        filter.Q.value = 2.0;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(sfxGain);
        this.cleanupOnEnd(src, [src, filter, gain]);
        src.start(now);
        src.stop(now + 0.065);
      }
    } catch {
      // Ignore transient WebAudio scheduling errors
    }
  }

  private playKendang(ctx: AudioContext, dest: AudioNode, now: number, step: number): void {
    // Alternate between warm deep "dung" and brighter slap "tak"
    const isTak = step % 2 === 1;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isTak ? 245 : 168, now);
    osc.frequency.exponentialRampToValueAtTime(isTak ? 112 : 66, now + (isTak ? 0.14 : 0.24));

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isTak ? 0.44 : 0.56, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isTak ? 0.2 : 0.34));

    osc.connect(gain);
    gain.connect(dest);
    this.cleanupOnEnd(osc, [osc, gain]);
    osc.start(now);
    osc.stop(now + 0.36);

    // Subtle skin slap transient
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isTak ? 1600 : 850;
    bp.Q.value = 1.4;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(isTak ? 0.22 : 0.14, now + 0.004);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    this.cleanupOnEnd(noise, [noise, bp, nGain]);
    noise.start(now);
    noise.stop(now + 0.07);
  }

  private playXilofon(ctx: AudioContext, dest: AudioNode, now: number, step: number): void {
    const freq = XYLOPHONE_NOTES[step % XYLOPHONE_NOTES.length];

    // Main bright woody bar tone
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.42, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    osc.connect(gain);
    gain.connect(dest);
    this.cleanupOnEnd(osc, [osc, gain]);
    osc.start(now);
    osc.stop(now + 0.48);

    // Classic xylophone 3rd-harmonic overtone sparkle
    const over = ctx.createOscillator();
    const overGain = ctx.createGain();
    over.type = 'sine';
    over.frequency.setValueAtTime(freq * 3, now);
    overGain.gain.setValueAtTime(0.001, now);
    overGain.gain.linearRampToValueAtTime(0.14, now + 0.003);
    overGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    over.connect(overGain);
    overGain.connect(dest);
    this.cleanupOnEnd(over, [over, overGain]);
    over.start(now);
    over.stop(now + 0.14);
  }

  private playGitar(ctx: AudioContext, dest: AudioNode, now: number, step: number): void {
    const root = GUITAR_NOTES[step % GUITAR_NOTES.length];
    const chord = [root, root * 1.25, root * 1.5]; // warm major triad pluck

    chord.forEach((freq, idx) => {
      const t = now + idx * 0.028;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2600, t);
      lp.frequency.exponentialRampToValueAtTime(520, t + 0.42);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(dest);
      this.cleanupOnEnd(osc, [osc, lp, gain]);
      osc.start(t);
      osc.stop(t + 0.56);
    });
  }

  private playPiano(ctx: AudioContext, dest: AudioNode, now: number, step: number): void {
    const notes = PIANO_CHORDS[step % PIANO_CHORDS.length];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.016;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 2, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.04, t + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);

      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.08, t);
      overGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

      osc1.connect(gain);
      osc2.connect(overGain);
      overGain.connect(gain);
      gain.connect(dest);

      this.cleanupOnEnd(osc1, [osc1, gain]);
      this.cleanupOnEnd(osc2, [osc2, overGain]);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.62);
      osc2.stop(t + 0.62);
    });
  }

  private playMarakas(ctx: AudioContext, dest: AudioNode, now: number): void {
    // Crisp double-shake ("chik-chika")
    const bursts = [
      { offset: 0, dur: 0.075, peak: 0.34, freq: 5200 },
      { offset: 0.085, dur: 0.095, peak: 0.26, freq: 6000 },
    ];
    for (const b of bursts) {
      const t = now + b.offset;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(b.freq, t);
      filter.Q.value = 1.8;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(b.peak, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + b.dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      this.cleanupOnEnd(src, [src, filter, gain]);
      src.start(t);
      src.stop(t + b.dur + 0.02);
    }
  }

  private playTamborin(ctx: AudioContext, dest: AudioNode, now: number): void {
    // Soft frame tap
    const tapOsc = ctx.createOscillator();
    const tapGain = ctx.createGain();
    tapOsc.type = 'sine';
    tapOsc.frequency.setValueAtTime(230, now);
    tapOsc.frequency.exponentialRampToValueAtTime(120, now + 0.06);
    tapGain.gain.setValueAtTime(0.001, now);
    tapGain.gain.linearRampToValueAtTime(0.22, now + 0.004);
    tapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    tapOsc.connect(tapGain);
    tapGain.connect(dest);
    this.cleanupOnEnd(tapOsc, [tapOsc, tapGain]);
    tapOsc.start(now);
    tapOsc.stop(now + 0.08);

    // Metallic jingles (bright shimmering sines + highpass noise)
    const jingleFreqs = [4320, 5680, 7140, 8420];
    jingleFreqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.008);
      gain.gain.setValueAtTime(0.001, now + i * 0.008);
      gain.gain.linearRampToValueAtTime(0.07, now + i * 0.008 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(dest);
      this.cleanupOnEnd(osc, [osc, gain]);
      osc.start(now + i * 0.008);
      osc.stop(now + 0.36);
    });

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6800;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.24, now + 0.012);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(dest);
    this.cleanupOnEnd(noise, [noise, hp, nGain]);
    noise.start(now);
    noise.stop(now + 0.3);
  }
}
