import type { GameAudio } from './audio';
import { TidurSynth } from './tidurSynth';
import type { TidurSoundMode, TidurStateSnapshot, TidurTimerPreset } from './types';

interface StarDot {
  nx: number;
  ny: number;
  r: number;
  phase: number;
  speed: number;
  color: string;
  sparkle: boolean;
}

interface Firefly {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  phase: number;
  speed: number;
  r: number;
}

interface DreamZ {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  size: number;
  driftX: number;
}

const FADE_OUT_WINDOW_SEC = 30;
const SLEEP_FRAME_COUNT = 14;
const SLEEP_ANIM_FPS = 4.2;

function formatTimerClock(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export class TidurMode {
  private audio: GameAudio;
  private synth: TidurSynth;

  private width = 1280;
  private height = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 72;

  private soundMode: TidurSoundMode = 'both';
  private timerMinutes: TidurTimerPreset = 0;
  private remainingSeconds: number | null = null;
  private timerFinished = false;
  private dimLevel = 0;
  private audioGainScale = 1;

  private time = 0;
  private nextDreamZTimer = 0.8;

  private tarsiFallbackImg: HTMLImageElement;
  private tarsiFrames: HTMLImageElement[] = [];
  private framesRequested = false;

  private stars: StarDot[] = [];
  private fireflies: Firefly[] = [];
  private dreamZs: DreamZ[] = [];

  private tarsiCenter = { x: 640, y: 360, size: 240 };

  constructor(audio: GameAudio) {
    this.audio = audio;
    this.synth = new TidurSynth(audio);

    this.tarsiFallbackImg = new Image();
    this.tarsiFallbackImg.src = 'assets/sprites/tarsi_act_tidur.png';

    this.initSceneEntities();
  }

  private ensureFramesLoaded(): void {
    if (this.framesRequested) return;
    this.framesRequested = true;
    for (let i = 0; i < SLEEP_FRAME_COUNT; i++) {
      const img = new Image();
      img.src = `assets/tarsi_act_tidur/frame_${String(i).padStart(3, '0')}.png`;
      this.tarsiFrames.push(img);
    }
  }

  private initSceneEntities(): void {
    const starColors = ['#FFF4D2', '#FFE6A8', '#DCE6FF', '#F8E3C6'];
    let seed = 4219;
    const rand = (): number => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    this.stars = [];
    for (let i = 0; i < 62; i++) {
      this.stars.push({
        nx: 0.03 + rand() * 0.94,
        ny: 0.04 + rand() * 0.64,
        r: 1.1 + rand() * 2.2,
        phase: rand() * Math.PI * 2,
        speed: 0.55 + rand() * 1.05,
        color: starColors[i % starColors.length],
        sparkle: i % 5 === 0,
      });
    }

    this.fireflies = [];
    for (let i = 0; i < 18; i++) {
      this.fireflies.push({
        nx: 0.08 + rand() * 0.84,
        ny: 0.24 + rand() * 0.56,
        vx: (rand() - 0.5) * 0.011,
        vy: (rand() - 0.5) * 0.007,
        phase: rand() * Math.PI * 2,
        speed: 0.65 + rand() * 0.85,
        r: 2.2 + rand() * 2.4,
      });
    }
  }

  public startSession(): void {
    this.ensureFramesLoaded();
    this.time = 0;
    this.dreamZs = [];
    this.timerFinished = false;
    this.dimLevel = 0;
    this.audioGainScale = 1;
    if (this.timerMinutes > 0) {
      this.remainingSeconds = this.timerMinutes * 60;
    } else {
      this.remainingSeconds = null;
    }
    this.audio.stopVoice();
    this.synth.start(this.soundMode, this.audioGainScale);
  }

  public clearPending(): void {
    this.synth.stop();
  }

  public syncMuteState(): void {
    this.synth.setFadeScale(this.audioGainScale);
  }

  public setSoundMode(mode: TidurSoundMode): void {
    this.soundMode = mode;
    if (this.timerFinished) {
      this.timerFinished = false;
      this.dimLevel = 0;
      this.audioGainScale = 1;
      if (this.timerMinutes > 0) {
        this.remainingSeconds = this.timerMinutes * 60;
      }
    }
    this.synth.setSoundMode(mode);
    this.synth.setFadeScale(this.audioGainScale);
  }

  public setTimerMinutes(minutes: TidurTimerPreset): void {
    this.timerMinutes = minutes;
    this.timerFinished = false;
    this.dimLevel = 0;
    this.audioGainScale = 1;
    this.remainingSeconds = minutes > 0 ? minutes * 60 : null;
    this.synth.setFadeScale(1);
  }

  public resize(
    width: number,
    height: number,
    isPortrait: boolean,
    isCompactPhone: boolean,
    hudBottom: number
  ): void {
    this.width = width;
    this.height = height;
    this.isPortrait = isPortrait;
    this.isCompactPhone = isCompactPhone;
    this.hudBottom = hudBottom;
    this.computeLayout();
  }

  private computeLayout(): void {
    const w = this.width;
    const h = this.height;
    const compact = this.isCompactPhone;

    // Center sleeping Tarsi peacefully in the open starry night sky (no interactive dock)
    const safeTop = Math.max(this.hudBottom + 12, compact ? 58 : 78);
    const availH = Math.max(140, h - safeTop - (compact ? 26 : 44));
    const maxSize = this.isPortrait
      ? Math.min(w * 0.68, availH * 0.64, 290)
      : Math.min(w * 0.38, availH * 0.78, 300);
    this.tarsiCenter = {
      x: w * 0.5,
      y: safeTop + availH * 0.54,
      size: Math.max(132, maxSize),
    };
  }

  public update(dt: number): void {
    this.time += dt;

    // Sleep timer countdown + smooth audio fade & screen dimming in the final 30 seconds
    if (this.remainingSeconds !== null && !this.timerFinished) {
      this.remainingSeconds = Math.max(0, this.remainingSeconds - dt);
      const totalSec = Math.max(1, this.timerMinutes * 60);
      const fadeWindow = Math.min(FADE_OUT_WINDOW_SEC, totalSec * 0.5);

      if (this.remainingSeconds <= fadeWindow) {
        const progress = 1 - this.remainingSeconds / fadeWindow; // 0 -> 1
        this.audioGainScale = Math.max(0, 1 - progress);
        this.dimLevel = Math.min(0.74, progress * 0.74);
        this.synth.setFadeScale(this.audioGainScale);
      }

      if (this.remainingSeconds <= 0) {
        this.timerFinished = true;
        this.audioGainScale = 0;
        this.dimLevel = 0.74;
        this.synth.setFadeScale(0);
      }
    }

    // Drift fireflies gently
    for (const f of this.fireflies) {
      f.nx += f.vx * dt + Math.sin(this.time * 0.45 + f.phase) * 0.004 * dt;
      f.ny += f.vy * dt + Math.cos(this.time * 0.35 + f.phase) * 0.003 * dt;
      if (f.nx < 0.04) f.nx = 0.96;
      if (f.nx > 0.96) f.nx = 0.04;
      if (f.ny < 0.16) f.ny = 0.78;
      if (f.ny > 0.80) f.ny = 0.18;
    }

    // Spawn soft floating "z" dream bubbles above Tarsi
    this.nextDreamZTimer -= dt;
    if (this.nextDreamZTimer <= 0) {
      this.nextDreamZTimer = 2.4 + Math.random() * 1.4;
      this.spawnDreamZ();
    }
    for (let i = this.dreamZs.length - 1; i >= 0; i--) {
      const z = this.dreamZs[i];
      z.age += dt;
      if (z.age >= z.maxAge) {
        this.dreamZs.splice(i, 1);
        continue;
      }
      z.y -= 16 * dt;
      z.x += Math.sin(this.time * 1.2 + i) * 6 * dt + z.driftX * dt;
    }
  }

  private spawnDreamZ(): void {
    const { x, y, size } = this.tarsiCenter;
    this.dreamZs.push({
      x: x + size * 0.18 + (Math.random() - 0.5) * 14,
      y: y - size * 0.24,
      age: 0,
      maxAge: 4.2,
      size: 16 + Math.random() * 8,
      driftX: 6 + Math.random() * 6,
    });
  }

  /**
   * Mode Tidur is strictly listening-only (non-interactive) so children can drift off to sleep
   * without tapping distractions. Only ensures audio playback is resumed if browser suspended it.
   */
  public onPointerDown(_px: number, _py: number): void {
    this.synth.resumeIfNeeded();
  }

  public getState(): TidurStateSnapshot {
    return {
      soundMode: this.soundMode,
      timerMinutes: this.timerMinutes,
      remainingSeconds:
        this.remainingSeconds !== null ? Math.round(this.remainingSeconds * 10) / 10 : null,
      dimLevel: Math.round(this.dimLevel * 100) / 100,
      timerFinished: this.timerFinished,
      controlsOpacity: 0,
      audioGainScale: Math.round(this.audioGainScale * 100) / 100,
    };
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const h = this.height;
    const compact = this.isCompactPhone;

    ctx.save();

    // 1. Deep, calming starry night sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#070C1E');
    skyGrad.addColorStop(0.55, '#111B3A');
    skyGrad.addColorStop(1, '#1A2447');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Soft crescent moon with gentle warm ambient glow
    const moonX = w * (this.isPortrait ? 0.2 : 0.16);
    const moonY = Math.max(this.hudBottom + 28, h * 0.2);
    const moonR = compact ? 26 : 36;
    const moonPulse = 1 + Math.sin(this.time * 0.65) * 0.06;

    const moonHalo = ctx.createRadialGradient(
      moonX,
      moonY,
      moonR * 0.3,
      moonX,
      moonY,
      moonR * 4.2 * moonPulse
    );
    moonHalo.addColorStop(0, 'rgba(255, 224, 146, 0.26)');
    moonHalo.addColorStop(0.45, 'rgba(210, 185, 130, 0.08)');
    moonHalo.addColorStop(1, 'rgba(17, 27, 58, 0)');
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 4.2 * moonPulse, 0, Math.PI * 2);
    ctx.fill();

    // Crescent shape (true vector crescent path, no dark circle artifact over glow)
    ctx.save();
    ctx.translate(moonX, moonY);
    ctx.rotate(-0.28);
    ctx.fillStyle = '#FCE7A8';
    ctx.beginPath();
    ctx.arc(0, 0, moonR, 0.45 * Math.PI, 1.55 * Math.PI, false);
    ctx.quadraticCurveTo(
      -moonR * 0.36,
      0,
      Math.cos(0.45 * Math.PI) * moonR,
      Math.sin(0.45 * Math.PI) * moonR
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3. Gently twinkling stars
    for (const s of this.stars) {
      const sx = s.nx * w;
      const sy = s.ny * h;
      const twinkle = 0.32 + 0.58 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
      ctx.save();
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.sparkle && twinkle > 0.65) {
        const arm = s.r * 2.8;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Slow drifting translucent night clouds
    this.drawNightCloud(ctx, ((this.time * 5.5) % (w + 260)) - 130, h * 0.24, compact ? 0.65 : 0.95);
    this.drawNightCloud(
      ctx,
      ((this.time * 3.8 + w * 0.55) % (w + 300)) - 150,
      h * 0.36,
      compact ? 0.55 : 0.8
    );

    // 5. Rolling moonlit bedtime hills at bottom
    ctx.save();
    ctx.fillStyle = '#101833';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.78);
    ctx.quadraticCurveTo(w * 0.28, h * 0.68, w * 0.56, h * 0.76);
    ctx.quadraticCurveTo(w * 0.82, h * 0.84, w, h * 0.73);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0B1126';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.84);
    ctx.quadraticCurveTo(w * 0.35, h * 0.77, w * 0.7, h * 0.85);
    ctx.quadraticCurveTo(w * 0.88, h * 0.89, w, h * 0.82);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 6. Gentle breathing glow halo behind sleeping Tarsi (4s inhale / 4s exhale cycle)
    const { x: tx, y: ty, size: tSize } = this.tarsiCenter;
    const breath = 0.5 + 0.5 * Math.sin(this.time * ((Math.PI * 2) / 8.0)); // 8s full breath cycle
    const glowR = tSize * (0.76 + breath * 0.14);
    const tarsiHalo = ctx.createRadialGradient(
      tx,
      ty + tSize * 0.05,
      tSize * 0.1,
      tx,
      ty + tSize * 0.05,
      glowR
    );
    tarsiHalo.addColorStop(0, `rgba(255, 224, 150, ${0.22 + breath * 0.08})`);
    tarsiHalo.addColorStop(0.55, `rgba(148, 174, 240, ${0.09 + breath * 0.04})`);
    tarsiHalo.addColorStop(1, 'rgba(14, 22, 48, 0)');
    ctx.fillStyle = tarsiHalo;
    ctx.beginPath();
    ctx.arc(tx, ty + tSize * 0.05, glowR, 0, Math.PI * 2);
    ctx.fill();

    // 7. Sleeping Tarsi (animated frames if loaded, else calm breathing fallback)
    const frameIdx = Math.floor(this.time * SLEEP_ANIM_FPS) % SLEEP_FRAME_COUNT;
    const animImg = this.tarsiFrames[frameIdx];
    const sprite =
      animImg && animImg.complete && animImg.naturalWidth > 0 ? animImg : this.tarsiFallbackImg;
    if (sprite.complete && sprite.naturalWidth > 0) {
      const floatY = Math.sin(this.time * 0.8) * 4;
      const scaleBreathX = 1 + breath * 0.024;
      const scaleBreathY = 1 - breath * 0.018;
      ctx.save();
      ctx.translate(tx, ty + floatY);
      ctx.scale(scaleBreathX, scaleBreathY);
      ctx.globalAlpha = 0.94;
      ctx.drawImage(sprite, -tSize / 2, -tSize / 2, tSize, tSize);
      ctx.restore();
    }

    // 8. Floating "z Z z" dream bubbles
    for (const z of this.dreamZs) {
      const t = z.age / z.maxAge;
      const alpha = t < 0.2 ? (t / 0.2) * 0.62 : (1 - (t - 0.2) / 0.8) * 0.62;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `400 ${Math.round(z.size)}px 'LilitaOne', sans-serif`;
      ctx.fillStyle = '#F7E4B0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('z', z.x, z.y);
      ctx.restore();
    }

    // 9. Slow-floating warm golden fireflies
    for (const f of this.fireflies) {
      const fx = f.nx * w;
      const fy = f.ny * h;
      const pulse = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * f.speed + f.phase));
      ctx.save();
      ctx.globalAlpha = pulse;
      const fg = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, f.r * 3.4);
      fg.addColorStop(0, 'rgba(255, 232, 145, 0.95)');
      fg.addColorStop(0.45, 'rgba(255, 206, 98, 0.35)');
      fg.addColorStop(1, 'rgba(255, 206, 98, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, f.r * 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 10. Subtle non-interactive header title / soothing caption (top-left safe zone)
    const titleX = compact ? 68 : 26;
    const titleY = Math.max(compact ? 26 : 34, this.hudBottom - (compact ? 38 : 42));
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.font = `400 ${compact ? 18 : 22}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#EBD9B5';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Mode Tidur', titleX, titleY);

    const subText =
      this.remainingSeconds !== null
        ? this.timerFinished
          ? 'Selamat tidur...'
          : `⏳ ${formatTimerClock(this.remainingSeconds)}`
        : 'Dengarkan & bobo nyenyak...';
    ctx.font = `400 ${compact ? 12.5 : 14.5}px 'VarelaRound', sans-serif`;
    ctx.fillStyle = '#B8C4E0';
    ctx.fillText(subText, titleX, titleY + (compact ? 19 : 23));
    ctx.restore();

    // 11. Sleep timer screen dimming veil (smoothly darkens during final 30s)
    if (this.dimLevel > 0.005) {
      ctx.save();
      ctx.fillStyle = `rgba(4, 7, 16, ${this.dimLevel})`;
      ctx.fillRect(0, 0, w, h);

      if (this.timerFinished) {
        ctx.globalAlpha = 0.58;
        ctx.font = `400 ${compact ? 20 : 26}px 'LilitaOne', sans-serif`;
        ctx.fillStyle = '#DFC99B';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Selamat tidur...', w * 0.5, ty + tSize * 0.56);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawNightCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(34, 48, 86, 0.36)';
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.arc(28, -8, 34, 0, Math.PI * 2);
    ctx.arc(62, -2, 26, 0, Math.PI * 2);
    ctx.arc(82, 6, 20, 0, Math.PI * 2);
    ctx.arc(-22, 6, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
