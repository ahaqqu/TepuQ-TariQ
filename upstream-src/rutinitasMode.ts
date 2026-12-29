import type { GameAudio } from './audio';
import { getChildName, getDeviceSpeechEnabled } from './childProfile';
import { getRutinitasArt, type RutinitasArtAssets } from './rutinitasArt';
import {
  getRutinitasConfig,
  RUTINITAS_OFFSCREEN_PROMPT,
} from './rutinitasData';
import type {
  Rect,
  RutinitasRoutineConfig,
  RutinitasStateSnapshot,
} from './types';

interface SoapBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  hue: number;
}

interface FoamPuff {
  nx: number; // normalized offset inside interactive zone (-1..1)
  ny: number;
  r: number;
  alpha: number;
}

interface WaterDrop {
  x: number;
  y: number;
  vy: number;
  r: number;
}

interface WaterSplash {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

type PendingStep = {
  delay: number;
  action: () => void;
};

export interface RutinitasCallbacks {
  onStepSparkle: (x: number, y: number, color: string) => void;
  onReward: (x: number, y: number, color: string) => void;
  onMilestoneComplete: (offscreenPrompt: string) => void;
}

function hitRect(px: number, py: number, r: Rect, pad = 0): boolean {
  return (
    px >= r.x - pad &&
    px <= r.x + r.w + pad &&
    py >= r.y - pad &&
    py <= r.y + r.h + pad
  );
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export class RutinitasMode {
  private audio: GameAudio;
  private callbacks: RutinitasCallbacks;

  private tarsiIdleImg: HTMLImageElement | null = null;
  private tarsiHappyImg: HTMLImageElement | null = null;
  private tarsiSleepImg: HTMLImageElement | null = null;
  private art: RutinitasArtAssets | null = null;

  private roundIndex = 0;
  private currentRoutine: RutinitasRoutineConfig = getRutinitasConfig(0);
  private stepIndex = 0; // 0, 1, 2
  private stepProgress = 0; // 0..1 for rubbing or dragging steps
  private routineCompleted = false;

  private promptRect: Rect = { x: 0, y: 0, w: 460, h: 64 };
  private stepBarRect: Rect = { x: 0, y: 0, w: 380, h: 42 };
  private stageRect: Rect = { x: 0, y: 0, w: 720, h: 400 };
  private actionZoneRect: Rect = { x: 0, y: 0, w: 260, h: 200 };

  private bannerText = 'Ketuk keran airnya!';
  private promptPulseT = 0;

  // Routine-specific visual state
  private waterRunning = false;
  private soapBubbles: SoapBubble[] = [];
  private foamPuffs: FoamPuff[] = [];
  private waterDrops: WaterDrop[] = [];
  private waterSplashes: WaterSplash[] = [];
  private handRubEnergy = 0; // 0..1 bursts when scrubbing/rinsing
  private handAnimPhase = 0;

  private toothpasteOnBrush = false;
  private brushX = 0;
  private brushY = 0;
  private brushRubEnergy = 0; // 0..1 bursts when brushing teeth
  private brushFoamPuffs: FoamPuff[] = [];
  private rinseAnimT = 0;
  private teethClean = 0; // 0..1
  private teethSparkleT = 0;

  private pajamasOn = false;
  private blanketPull = 0; // 0 (down) -> 1 (tucked up)
  private lampOff = false;
  private nightFade = 0; // 0 (day) -> 1 (cozy starry night)

  // Pointer / rub tracking
  private activePointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private rubSfxCooldown = 0;

  private idleTimer = 0;
  private hintActive = false;
  private locked = false;
  private advanceTimer = 0;
  private pendingSteps: PendingStep[] = [];

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(audio: GameAudio, callbacks: RutinitasCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    try {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'high';
    } catch {
      // ignore
    }
    img.src = src;
    return img;
  }

  private ensureSpritesLoaded(): void {
    if (!this.tarsiIdleImg) {
      this.tarsiIdleImg = this.loadImage('assets/sprites/mascot_idle.png');
    }
    if (!this.tarsiHappyImg) {
      this.tarsiHappyImg = this.loadImage('assets/sprites/tarsi_senang.png');
    }
    if (!this.tarsiSleepImg) {
      this.tarsiSleepImg = this.loadImage('assets/sprites/tarsi_act_tidur.png');
    }
    if (!this.art) {
      this.art = getRutinitasArt();
    }
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getProgressInSet(): { completed: number; total: number } {
    return {
      completed: this.routineCompleted ? 3 : this.stepIndex,
      total: 3,
    };
  }

  public getState(): RutinitasStateSnapshot {
    return {
      roundIndex: this.roundIndex,
      routineKind: this.currentRoutine.kind,
      routineTitle: this.currentRoutine.title,
      stepIndex: this.stepIndex,
      totalSteps: 3,
      stepProgress: Number(this.stepProgress.toFixed(2)),
      completed: this.routineCompleted,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
    };
  }

  public resize(
    width: number,
    height: number,
    isPortrait: boolean,
    isCompactPhone: boolean,
    hudBottom: number
  ): void {
    this.viewportW = width;
    this.viewportH = height;
    this.isPortrait = isPortrait;
    this.isCompactPhone = isCompactPhone;
    this.hudBottom = hudBottom;
    this.layoutElements();
  }

  public clearPending(): void {
    this.pendingSteps = [];
    this.advanceTimer = 0;
  }

  private schedule(delay: number, action: () => void): void {
    this.pendingSteps.push({ delay: Math.max(0, delay), action });
  }

  public loadRound(index: number, speakPrompt = true): void {
    this.roundIndex = Math.max(0, Math.floor(index));
    this.currentRoutine = getRutinitasConfig(this.roundIndex);
    this.ensureSpritesLoaded();

    this.stepIndex = 0;
    this.stepProgress = 0;
    this.routineCompleted = false;
    this.activePointerId = null;
    this.rubSfxCooldown = 0;
    this.idleTimer = 0;
    this.hintActive = false;
    this.locked = false;
    this.clearPending();

    // Reset routine-specific state
    this.waterRunning = false;
    this.soapBubbles = [];
    this.foamPuffs = [];
    this.waterDrops = [];
    this.waterSplashes = [];
    this.handRubEnergy = 0;
    this.handAnimPhase = 0;
    this.toothpasteOnBrush = false;
    this.brushRubEnergy = 0;
    this.brushFoamPuffs = [];
    this.rinseAnimT = 0;
    this.teethClean = 0;
    this.teethSparkleT = 0;
    this.pajamasOn = false;
    this.blanketPull = 0;
    this.lampOff = false;
    this.nightFade = 0;

    // Preload routine voiceovers
    const voiceKeys = [
      ...this.currentRoutine.steps.map((s) => s.voiceKey),
      this.currentRoutine.winVoiceKey,
      'vo_rut_celebrate',
    ];
    this.audio.preloadVoiceKeys(voiceKeys);

    this.layoutElements();
    const face = this.getSikatGigiFaceLayout();
    this.brushX = face.mouthX;
    this.brushY = face.mouthY;

    const firstStep = this.currentRoutine.steps[0];
    this.bannerText = firstStep.promptText;
    this.promptPulseT = 0.65;

    if (speakPrompt) {
      this.speakTargetPrompt();
    }
  }

  public nextRound(): void {
    this.loadRound(this.roundIndex + 1, true);
  }

  public speakTargetPrompt(): void {
    if (this.locked) return;
    const step = this.currentRoutine.steps[this.stepIndex];
    if (!step) return;
    this.bannerText = step.promptText;
    this.promptPulseT = 0.65;
    this.idleTimer = 0;
    this.audio.playVoice(step.voiceKey, step.promptText);
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 14 : Math.max(24, w * 0.04);

    // 1. Prompt Banner
    const promptH = compact ? 48 : 62;
    const promptW = Math.min(w - sidePad * 2, compact ? 420 : 600);
    const promptY = this.hudBottom + (compact ? 2 : 6);
    this.promptRect = {
      x: (w - promptW) / 2,
      y: promptY,
      w: promptW,
      h: promptH,
    };

    // 2. 3-Step Indicator Bar
    const barH = compact ? 34 : 42;
    const barW = Math.min(w - sidePad * 2, compact ? 340 : 460);
    const barY = this.promptRect.y + this.promptRect.h + (compact ? 6 : 10);
    this.stepBarRect = {
      x: (w - barW) / 2,
      y: barY,
      w: barW,
      h: barH,
    };

    // 3. Main Interactive Stage
    const stageTop = this.stepBarRect.y + this.stepBarRect.h + (compact ? 8 : 12);
    const bottomPad = compact ? 12 : 22;
    const availH = Math.max(200, h - stageTop - bottomPad);
    const availW = Math.max(280, w - sidePad * 2);
    const stageW = Math.min(availW, this.isPortrait ? 520 : 860);
    const stageH = Math.min(availH, compact ? 360 : 480);

    this.stageRect = {
      x: (w - stageW) / 2,
      y: stageTop + (availH - stageH) / 2,
      w: stageW,
      h: stageH,
    };

    // Central interactive action zone inside stage
    const azW = this.stageRect.w * 0.64;
    const azH = this.stageRect.h * 0.56;
    this.actionZoneRect = {
      x: this.stageRect.x + (this.stageRect.w - azW) / 2,
      y: this.stageRect.y + this.stageRect.h * 0.34,
      w: azW,
      h: azH,
    };
  }

  private getSikatGigiFaceLayout(): {
    faceX: number;
    faceY: number;
    faceW: number;
    faceH: number;
    scale: number;
    mouthX: number;
    mouthY: number;
    mouthW: number;
    mouthH: number;
  } {
    const r = this.stageRect;
    const cx = r.x + r.w / 2;
    const faceH = Math.min(r.h * 0.72, r.w * 0.62, 300);
    const faceW = faceH * (360 / 320);
    const faceX = cx - faceW / 2;
    const faceY = r.y + r.h * 0.03;
    const scale = faceW / 360;
    const mouthX = faceX + 180 * scale;
    const mouthY = faceY + 198 * scale;
    const mouthW = 148 * scale;
    const mouthH = 66 * scale;
    return { faceX, faceY, faceW, faceH, scale, mouthX, mouthY, mouthW, mouthH };
  }

  private getCurrentTapTargetRect(): Rect {
    const r = this.stageRect;
    const kind = this.currentRoutine.kind;

    if (kind === 'cuci_tangan') {
      if (this.stepIndex === 0) {
        // Faucet at upper center of sink
        const fw = Math.min(r.w * 0.36, 200);
        const fh = r.h * 0.34;
        return { x: r.x + (r.w - fw) / 2, y: r.y + r.h * 0.08, w: fw, h: fh };
      }
      return this.actionZoneRect;
    }

    if (kind === 'sikat_gigi') {
      if (this.stepIndex === 0) {
        // Toothpaste & toothbrush zone below the child's face
        return {
          x: r.x + r.w * 0.18,
          y: r.y + r.h * 0.64,
          w: r.w * 0.64,
          h: r.h * 0.3,
        };
      }
      if (this.stepIndex === 1) {
        // Smiling teeth inside the child's face
        const face = this.getSikatGigiFaceLayout();
        return {
          x: face.mouthX - face.mouthW * 0.65,
          y: face.mouthY - face.mouthH * 0.7,
          w: face.mouthW * 1.3,
          h: face.mouthH * 1.4,
        };
      }
      // Step 2: Water cup on right side
      return {
        x: r.x + r.w * 0.66,
        y: r.y + r.h * 0.52,
        w: r.w * 0.28,
        h: r.h * 0.4,
      };
    }

    // siap_tidur
    if (this.stepIndex === 0) {
      // Pajamas button on left/center
      return {
        x: r.x + r.w * 0.12,
        y: r.y + r.h * 0.38,
        w: r.w * 0.34,
        h: r.h * 0.46,
      };
    }
    if (this.stepIndex === 1) {
      // Blanket at lower bed
      return {
        x: r.x + r.w * 0.16,
        y: r.y + r.h * 0.48,
        w: r.w * 0.68,
        h: r.h * 0.44,
      };
    }
    // Step 2: Bedside lamp on right
    return {
      x: r.x + r.w * 0.68,
      y: r.y + r.h * 0.22,
      w: r.w * 0.26,
      h: r.h * 0.54,
    };
  }

  private advanceStep(): void {
    const cx = this.stageRect.x + this.stageRect.w / 2;
    const cy = this.stageRect.y + this.stageRect.h * 0.5;
    this.callbacks.onStepSparkle(cx, cy, this.currentRoutine.accentColor);

    if (this.stepIndex < 2) {
      this.stepIndex += 1;
      this.stepProgress = 0;
      this.idleTimer = 0;
      this.hintActive = false;
      this.locked = true;

      const nextStep = this.currentRoutine.steps[this.stepIndex];
      this.bannerText = nextStep.promptText;
      this.promptPulseT = 0.75;

      // Short celebratory beat before unlocking next step
      this.schedule(0.45, () => {
        this.locked = false;
        this.audio.playVoice(nextStep.voiceKey, nextStep.promptText);
      });
    } else {
      // All 3 steps complete!
      this.routineCompleted = true;
      this.locked = true;
      this.idleTimer = 0;
      this.hintActive = false;
      this.bannerText = this.currentRoutine.winText;
      this.promptPulseT = 0.9;

      this.audio.playSoundEffect('sfx_rutinitas_twinkle', { volume: 1.0 });
      this.callbacks.onReward(cx, cy, this.currentRoutine.accentColor);

      const useDeviceSpeech = getDeviceSpeechEnabled();
      const childName = getChildName();
      this.schedule(0.6, () => {
        this.audio.playSfx('sfx_star', { volume: 0.9 });
        this.audio.playPersonalizedVoice(
          this.currentRoutine.winVoiceKey,
          `${this.currentRoutine.winText} Pintar sekali, ${childName}!`,
          useDeviceSpeech
        );
      });

      this.advanceTimer = 3.2;
    }
  }

  private spawnSoapBubble(x: number, y: number): void {
    if (this.soapBubbles.length > 55) return;
    this.soapBubbles.push({
      x: x + (Math.random() - 0.5) * 34,
      y: y + (Math.random() - 0.5) * 26,
      vx: (Math.random() - 0.5) * 45,
      vy: -35 - Math.random() * 55,
      r: 8 + Math.random() * 14,
      life: 0,
      maxLife: 1.1 + Math.random() * 0.9,
      hue: 185 + Math.random() * 110,
    });
  }

  private spawnWaterSplash(x: number, y: number, count = 2): void {
    for (let i = 0; i < count; i++) {
      if (this.waterSplashes.length > 42) return;
      const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const speed = 75 + Math.random() * 115;
      this.waterSplashes.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        r: 3 + Math.random() * 4.5,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
      });
    }
  }

  private addRubProgress(x: number, y: number, amount: number): void {
    const kind = this.currentRoutine.kind;
    this.idleTimer = 0;
    this.hintActive = false;
    this.stepProgress = Math.min(1, this.stepProgress + amount);

    if (kind === 'cuci_tangan' && this.stepIndex === 1) {
      // Lather soap bubbles & foam puffs while hands rub together
      this.handRubEnergy = 1;
      const handCenterX = this.stageRect.x + this.stageRect.w / 2;
      const handCenterY = this.stageRect.y + this.stageRect.h * 0.54;
      this.spawnSoapBubble(
        handCenterX + (Math.random() - 0.5) * 70,
        handCenterY + (Math.random() - 0.5) * 40
      );
      if (this.foamPuffs.length < 28) {
        this.foamPuffs.push({
          nx: (Math.random() - 0.5) * 1.4,
          ny: (Math.random() - 0.5) * 1.1,
          r: 14 + Math.random() * 14,
          alpha: 0.94,
        });
      }
      if (this.rubSfxCooldown <= 0) {
        this.audio.playSoundEffect('sfx_rutinitas_bubble', { volume: 0.78, jitter: 0.12 });
        this.rubSfxCooldown = 0.14;
      }
    } else if (kind === 'cuci_tangan' && this.stepIndex === 2) {
      // Rinse away foam puffs under the running water stream!
      this.handRubEnergy = 1;
      const handCenterX = this.stageRect.x + this.stageRect.w / 2;
      const handCenterY = this.stageRect.y + this.stageRect.h * 0.54;
      this.spawnWaterSplash(handCenterX, handCenterY - 12, 3);
      const remainingRatio = Math.max(0, 1 - this.stepProgress);
      const keepCount = Math.ceil(this.foamPuffs.length * remainingRatio);
      if (this.foamPuffs.length > keepCount) {
        this.foamPuffs.pop();
      }
      for (const puff of this.foamPuffs) {
        puff.alpha = Math.max(0.12, remainingRatio);
      }
      if (this.rubSfxCooldown <= 0) {
        this.audio.playSoundEffect('sfx_rutinitas_water', { volume: 0.7, jitter: 0.08 });
        this.rubSfxCooldown = 0.22;
      }
    } else if (kind === 'sikat_gigi' && this.stepIndex === 1) {
      this.teethClean = this.stepProgress;
      this.brushRubEnergy = 1;
      const face = this.getSikatGigiFaceLayout();
      const clampedX = Math.max(
        face.mouthX - face.mouthW * 0.52,
        Math.min(face.mouthX + face.mouthW * 0.52, x)
      );
      const clampedY = Math.max(
        face.mouthY - face.mouthH * 0.45,
        Math.min(face.mouthY + face.mouthH * 0.45, y)
      );
      this.brushX = clampedX;
      this.brushY = clampedY;
      this.spawnSoapBubble(clampedX, clampedY);
      if (this.brushFoamPuffs.length < 18) {
        this.brushFoamPuffs.push({
          nx: (clampedX - face.mouthX) / Math.max(1, face.mouthW * 0.5),
          ny: (clampedY - face.mouthY) / Math.max(1, face.mouthH * 0.5),
          r: 7 + Math.random() * 8,
          alpha: 0.9,
        });
      }
      if (this.rubSfxCooldown <= 0) {
        this.audio.playSoundEffect('sfx_rutinitas_brush', { volume: 0.82, jitter: 0.1 });
        this.rubSfxCooldown = 0.18;
      }
    }

    if (this.stepProgress >= 1) {
      if (kind === 'cuci_tangan' && this.stepIndex === 2) {
        this.foamPuffs = [];
        this.waterRunning = false;
      }
      this.activePointerId = null;
      this.advanceStep();
    }
  }

  public onPointerDown(pointerId: number, x: number, y: number, _isTouch = false): void {
    if (hitRect(x, y, this.promptRect, 10)) {
      if (!this.locked) {
        this.audio.playSfx('sfx_click');
        this.speakTargetPrompt();
      }
      return;
    }

    if (this.locked) return;
    if (!hitRect(x, y, this.stageRect, 14)) return;

    this.idleTimer = 0;
    this.hintActive = false;

    const kind = this.currentRoutine.kind;
    const step = this.currentRoutine.steps[this.stepIndex];
    const targetRect = this.getCurrentTapTargetRect();

    if (step.interaction === 'tap') {
      // Forgiving tap: tapping the target or anywhere inside the stage triggers the action
      if (hitRect(x, y, targetRect, 36) || hitRect(x, y, this.stageRect, 0)) {
        if (kind === 'cuci_tangan' && this.stepIndex === 0) {
          this.waterRunning = true;
          this.audio.playSoundEffect('sfx_rutinitas_water', { volume: 0.95 });
          this.advanceStep();
        } else if (kind === 'sikat_gigi' && this.stepIndex === 0) {
          this.toothpasteOnBrush = true;
          const face = this.getSikatGigiFaceLayout();
          this.brushX = face.mouthX;
          this.brushY = face.mouthY;
          this.audio.playSfx('sfx_snap', { volume: 0.95 });
          this.advanceStep();
        } else if (kind === 'sikat_gigi' && this.stepIndex === 2) {
          this.teethSparkleT = 1.8;
          this.rinseAnimT = 1.0;
          this.brushFoamPuffs = [];
          const face = this.getSikatGigiFaceLayout();
          this.spawnWaterSplash(face.mouthX, face.mouthY, 8);
          this.audio.playSoundEffect('sfx_rutinitas_water', { volume: 0.9 });
          this.advanceStep();
        } else if (kind === 'siap_tidur' && this.stepIndex === 0) {
          this.pajamasOn = true;
          this.audio.playSfx('sfx_snap', { volume: 0.95 });
          this.advanceStep();
        } else if (kind === 'siap_tidur' && this.stepIndex === 2) {
          this.lampOff = true;
          this.audio.playSoundEffect('sfx_rutinitas_lamp', { volume: 1.0 });
          this.advanceStep();
        }
      }
      return;
    }

    if (step.interaction === 'rub') {
      this.activePointerId = pointerId;
      this.lastPointerX = x;
      this.lastPointerY = y;
      // Forgiving tap-fallback: each tap also adds a nice chunk of rub progress!
      this.addRubProgress(x, y, 0.14);
      return;
    }

    if (step.interaction === 'drag_up') {
      this.activePointerId = pointerId;
      this.lastPointerX = x;
      this.lastPointerY = y;
      // Forgiving tap-fallback for pulling up blanket
      this.blanketPull = Math.min(1, this.blanketPull + 0.34);
      this.stepProgress = this.blanketPull;
      this.audio.playSfx('sfx_pickup', { volume: 0.8 });
      if (this.blanketPull >= 0.95) {
        this.blanketPull = 1;
        this.activePointerId = null;
        this.audio.playSfx('sfx_snap', { volume: 0.9 });
        this.advanceStep();
      }
    }
  }

  public onPointerMove(pointerId: number, x: number, y: number, _isTouch = false): void {
    if (this.locked) return;
    if (this.activePointerId !== pointerId) return;

    const step = this.currentRoutine.steps[this.stepIndex];
    const dx = x - this.lastPointerX;
    const dy = y - this.lastPointerY;
    const dist = Math.hypot(dx, dy);

    if (dist < 3) return;
    this.lastPointerX = x;
    this.lastPointerY = y;

    if (step.interaction === 'rub') {
      // Smooth continuous rubbing progress
      const normDist = dist / Math.max(260, this.stageRect.w * 0.72);
      this.addRubProgress(x, y, normDist * 0.42);
    } else if (step.interaction === 'drag_up') {
      // Pulling finger upward lifts the blanket smoothly
      if (dy < 0) {
        const pullDelta = (-dy) / Math.max(120, this.stageRect.h * 0.36);
        this.blanketPull = Math.min(1, this.blanketPull + pullDelta);
        this.stepProgress = this.blanketPull;
        if (this.blanketPull >= 0.95) {
          this.blanketPull = 1;
          this.activePointerId = null;
          this.audio.playSfx('sfx_snap', { volume: 0.9 });
          this.advanceStep();
        }
      }
    }
  }

  public onPointerUp(pointerId: number, _x: number, _y: number): void {
    if (this.activePointerId === pointerId) {
      this.activePointerId = null;
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }
    if (this.rubSfxCooldown > 0) {
      this.rubSfxCooldown = Math.max(0, this.rubSfxCooldown - dt);
    }
    if (this.teethSparkleT > 0) {
      this.teethSparkleT = Math.max(0, this.teethSparkleT - dt);
    }
    if (this.rinseAnimT > 0) {
      this.rinseAnimT = Math.max(0, this.rinseAnimT - dt * 1.4);
    }

    // Smooth decay of interactive rub energy & continuous handwashing phase
    if (this.handRubEnergy > 0) {
      this.handRubEnergy = Math.max(0, this.handRubEnergy - dt * 1.35);
    }
    if (this.brushRubEnergy > 0) {
      this.brushRubEnergy = Math.max(0, this.brushRubEnergy - dt * 1.5);
    }
    const handPhaseSpeed = 3.0 + this.handRubEnergy * 10.5;
    this.handAnimPhase += dt * handPhaseSpeed;

    // Smooth night fade for bedtime lamp off
    const targetNight = this.lampOff ? 1 : 0;
    this.nightFade += (targetNight - this.nightFade) * Math.min(1, dt * 3.8);

    // Scheduled steps
    if (this.pendingSteps.length > 0) {
      const remaining: PendingStep[] = [];
      for (const step of this.pendingSteps) {
        step.delay -= dt;
        if (step.delay <= 0) {
          step.action();
        } else {
          remaining.push(step);
        }
      }
      this.pendingSteps = remaining;
    }

    // Auto-advance to Tarsi dancing celebration once voice finishes
    if (this.advanceTimer > 0) {
      this.advanceTimer -= dt;
      if (this.advanceTimer <= 0 && !this.audio.isSpeaking()) {
        this.advanceTimer = 0;
        this.callbacks.onMilestoneComplete(
          this.currentRoutine.offscreenPrompt || RUTINITAS_OFFSCREEN_PROMPT
        );
        return;
      } else if (this.advanceTimer <= 0) {
        this.advanceTimer = 0.25;
      }
    }

    // Idle helper (~6s)
    if (!this.locked && this.activePointerId === null) {
      this.idleTimer += dt;
      if (!this.hintActive && this.idleTimer >= 6.0) {
        this.hintActive = true;
      }
    }

    // Update soap bubbles
    for (let i = this.soapBubbles.length - 1; i >= 0; i--) {
      const b = this.soapBubbles[i];
      b.life += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= 0.97;
      if (b.life >= b.maxLife) {
        this.soapBubbles.splice(i, 1);
      }
    }

    // Update water splashes (from rinsing hands or mouth)
    for (let i = this.waterSplashes.length - 1; i >= 0; i--) {
      const s = this.waterSplashes[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 360 * dt;
      if (s.life >= s.maxLife) {
        this.waterSplashes.splice(i, 1);
      }
    }

    // Update animated faucet water drops & gentle rinsing splashes
    if (this.waterRunning && this.currentRoutine.kind === 'cuci_tangan') {
      const fx = this.stageRect.x + this.stageRect.w / 2;
      const fy = this.stageRect.y + this.stageRect.h * 0.29;
      if (this.waterDrops.length < 18 && Math.random() < dt * 28) {
        this.waterDrops.push({
          x: fx + (Math.random() - 0.5) * 18,
          y: fy,
          vy: 220 + Math.random() * 90,
          r: 4 + Math.random() * 4,
        });
      }
      if (this.stepIndex === 2 && Math.random() < dt * (6 + this.handRubEnergy * 18)) {
        this.spawnWaterSplash(fx, this.stageRect.y + this.stageRect.h * 0.52, 1);
      }
    }
    const sinkBottom = this.stageRect.y + this.stageRect.h * 0.8;
    for (let i = this.waterDrops.length - 1; i >= 0; i--) {
      const d = this.waterDrops[i];
      d.y += d.vy * dt;
      if (d.y > sinkBottom) {
        this.waterDrops.splice(i, 1);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawPromptBanner(ctx, time);
    this.drawStepBar(ctx, time);
    this.drawStage(ctx, time);
    if (this.hintActive && !this.locked) {
      this.drawIdleHint(ctx, time);
    }
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const pulse = this.promptPulseT > 0 ? 1 + Math.sin(this.promptPulseT * Math.PI * 3) * 0.03 : 1;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);

    drawRoundRect(ctx, -r.w / 2, -r.h / 2 + 4, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(120, 82, 38, 0.16)';
    ctx.fill();

    drawRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, r.h / 2);
    ctx.fillStyle = '#FFFDF7';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = this.currentRoutine.accentColor;
    ctx.stroke();

    const fontSize = this.isCompactPhone ? 17 : 24;
    ctx.font = `400 ${fontSize}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, -8, 1, r.w - 56);

    const spkX = r.w / 2 - 24;
    ctx.strokeStyle = this.currentRoutine.accentColor;
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(time * 4.5);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spkX - 4, 0, 6.5, -0.65, 0.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(spkX - 4, 0, 11, -0.7, 0.7);
    ctx.stroke();

    ctx.restore();
  }

  private drawStepBar(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.stepBarRect;
    const steps = this.currentRoutine.steps;
    const compact = this.isCompactPhone;
    const gap = compact ? 8 : 14;
    const pillW = (r.w - gap * 2) / 3;

    ctx.save();
    for (let i = 0; i < 3; i++) {
      const px = r.x + i * (pillW + gap);
      const isDone = this.routineCompleted || i < this.stepIndex;
      const isCurrent = !this.routineCompleted && i === this.stepIndex;
      const pulse = isCurrent ? 1 + Math.sin(time * 4.5) * 0.03 : 1;

      ctx.save();
      ctx.translate(px + pillW / 2, r.y + r.h / 2);
      ctx.scale(pulse, pulse);

      drawRoundRect(ctx, -pillW / 2, -r.h / 2, pillW, r.h, r.h / 2);
      ctx.fillStyle = isDone
        ? '#52C488'
        : isCurrent
        ? this.currentRoutine.accentColor
        : '#FFF9EC';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = isDone
        ? '#2B9348'
        : isCurrent
        ? '#FFFFFF'
        : this.currentRoutine.borderColor;
      ctx.stroke();

      ctx.font = `400 ${compact ? 13 : 16}px LilitaOne, sans-serif`;
      ctx.fillStyle = isDone || isCurrent ? '#FFFFFF' : '#7D6044';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const prefix = isDone ? '✓ ' : `${i + 1}. `;
      ctx.fillText(`${prefix}${steps[i].shortLabel}`, 0, 1, pillW - 14);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawStage(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.stageRect;
    const kind = this.currentRoutine.kind;

    ctx.save();
    // Outer card shadow
    drawRoundRect(ctx, r.x, r.y + 6, r.w, r.h, 30);
    ctx.fillStyle = 'rgba(110, 78, 42, 0.16)';
    ctx.fill();

    // Card surface
    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 30);
    ctx.fillStyle = this.currentRoutine.bgTint;
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = this.currentRoutine.borderColor;
    ctx.stroke();

    // Clip interior scene
    drawRoundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 26);
    ctx.clip();

    if (kind === 'cuci_tangan') {
      this.drawCuciTanganScene(ctx, time);
    } else if (kind === 'sikat_gigi') {
      this.drawSikatGigiScene(ctx, time);
    } else {
      this.drawSiapTidurScene(ctx, time);
    }

    // Draw floating soap bubbles on top
    for (const b of this.soapBubbles) {
      const alpha = Math.max(0, 1 - b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.88;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${b.hue}, 85%, 92%, 0.65)`;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      // Specular shine
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();
    }

    // Draw rinsing water splash droplets on top
    for (const s of this.waterSplashes) {
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = '#70CEFF';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();
    }

    // Progress bar for rub / drag_up steps
    const step = this.currentRoutine.steps[this.stepIndex];
    if (!this.routineCompleted && (step.interaction === 'rub' || step.interaction === 'drag_up')) {
      const pw = Math.min(r.w * 0.56, 280);
      const ph = 18;
      const px = r.x + (r.w - pw) / 2;
      const py = r.y + r.h - 32;
      drawRoundRect(ctx, px, py, pw, ph, ph / 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = this.currentRoutine.accentColor;
      ctx.stroke();

      if (this.stepProgress > 0.02) {
        drawRoundRect(ctx, px + 3, py + 3, (pw - 6) * this.stepProgress, ph - 6, (ph - 6) / 2);
        ctx.fillStyle = '#52C488';
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawHumanHand(
    ctx: CanvasRenderingContext2D,
    side: 'left' | 'right',
    x: number,
    y: number,
    handW: number,
    handH: number,
    rotation: number,
    scaleX = 1,
    scaleY = 1
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scaleX, scaleY);

    const img = side === 'left' ? this.art?.handLeft : this.art?.handRight;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -handW / 2, -handH * 0.56, handW, handH);
    } else {
      // Fallback human-colored stylized palm silhouette if SVG is still decoding
      ctx.beginPath();
      ctx.ellipse(0, 0, handW * 0.32, handH * 0.28, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#F6C89F';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#C68652';
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawCuciTanganScene(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.stageRect;
    const cx = r.x + r.w / 2;

    // Bathroom tiled wall
    const wallGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    wallGrad.addColorStop(0, '#E3F6FF');
    wallGrad.addColorStop(1, '#CBEBFF');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(r.x, r.y, r.w, r.h);

    // Subtle bathroom wall tile grid lines
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    const tileSize = Math.max(36, Math.min(54, r.w * 0.08));
    for (let tx = r.x + tileSize; tx < r.x + r.w; tx += tileSize) {
      ctx.beginPath();
      ctx.moveTo(tx, r.y);
      ctx.lineTo(tx, r.y + r.h * 0.68);
      ctx.stroke();
    }
    for (let ty = r.y + tileSize; ty < r.y + r.h * 0.68; ty += tileSize) {
      ctx.beginPath();
      ctx.moveTo(r.x, ty);
      ctx.lineTo(r.x + r.w, ty);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle Tarsi peeking happily behind the sink on the left
    const tarsiImg = this.routineCompleted ? this.tarsiHappyImg : this.tarsiIdleImg;
    if (tarsiImg && tarsiImg.complete && tarsiImg.naturalWidth > 0) {
      const ts = Math.min(r.w * 0.27, r.h * 0.46);
      ctx.drawImage(
        tarsiImg,
        r.x + r.w * 0.05,
        r.y + r.h * 0.14 + Math.sin(time * 2.5) * 4,
        ts,
        ts
      );
    }

    // Porcelain sink basin at bottom
    const basinW = r.w * 0.8;
    const basinH = r.h * 0.36;
    const basinY = r.y + r.h * 0.62;
    ctx.beginPath();
    ctx.ellipse(cx, basinY + basinH * 0.34, basinW * 0.5, basinH * 0.56, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#9ACAE8';
    ctx.stroke();

    // Inner basin shade
    ctx.beginPath();
    ctx.ellipse(cx, basinY + basinH * 0.32, basinW * 0.42, basinH * 0.38, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#E6F5FF';
    ctx.fill();

    // Chunky cartoon faucet at top center
    const faucetY = r.y + r.h * 0.13;
    const faucetPulse = !this.routineCompleted && this.stepIndex === 0 ? 1 + Math.sin(time * 5.5) * 0.06 : 1;
    ctx.save();
    ctx.translate(cx, faucetY);
    ctx.scale(faucetPulse, faucetPulse);

    // Spout pipe
    drawRoundRect(ctx, -18, -8, 36, 56, 16);
    ctx.fillStyle = '#B8D0E0';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#6A8DA6';
    ctx.stroke();

    // Faucet handle knob (coral/green glowing when step 0)
    drawRoundRect(ctx, -38, -22, 76, 22, 11);
    ctx.fillStyle = this.waterRunning ? '#52C488' : '#FF7B54';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Spout nozzle
    drawRoundRect(ctx, -22, 42, 44, 14, 7);
    ctx.fillStyle = '#9BB8CC';
    ctx.fill();
    ctx.strokeStyle = '#6A8DA6';
    ctx.stroke();
    ctx.restore();

    // Running water stream (back layer)
    const streamTop = faucetY + 54;
    const streamBottom = r.y + r.h * 0.78;
    const streamW = 18 + Math.sin(time * 18) * 3;
    if (this.waterRunning) {
      const waterGrad = ctx.createLinearGradient(cx, streamTop, cx, streamBottom);
      waterGrad.addColorStop(0, 'rgba(92, 198, 255, 0.88)');
      waterGrad.addColorStop(1, 'rgba(150, 226, 255, 0.55)');
      ctx.fillStyle = waterGrad;
      drawRoundRect(ctx, cx - streamW / 2, streamTop, streamW, streamBottom - streamTop, 9);
      ctx.fill();

      // Water droplets falling
      ctx.fillStyle = '#63C5FF';
      for (const d of this.waterDrops) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Human child hands positioned & animated naturally for each step
    const handH = Math.min(r.h * 0.48, r.w * 0.28, 186);
    const handW = handH * (180 / 220);
    const baseHandY = r.y + r.h * 0.58;
    const phase = this.handAnimPhase;
    const energy = this.handRubEnergy;

    let leftX = cx - handW * 0.72;
    let leftY = baseHandY;
    let leftRot = -0.14;
    let rightX = cx + handW * 0.72;
    let rightY = baseHandY;
    let rightRot = 0.14;

    if (this.routineCompleted) {
      // Proudly holding both sparkling clean hands open & gently waving
      leftX = cx - handW * 0.68;
      rightX = cx + handW * 0.68;
      leftY = baseHandY - 4 + Math.sin(time * 3.8) * 5;
      rightY = baseHandY - 4 + Math.sin(time * 3.8 + 1.2) * 5;
      leftRot = -0.16 + Math.sin(time * 5) * 0.1;
      rightRot = 0.16 - Math.sin(time * 5) * 0.1;
    } else if (this.stepIndex === 0) {
      // Ready over the sink, gentle breathing motion
      leftY = baseHandY + Math.sin(time * 2.4) * 4;
      rightY = baseHandY + Math.sin(time * 2.4 + 0.8) * 4;
      leftRot = -0.14 + Math.sin(time * 2.0) * 0.04;
      rightRot = 0.14 - Math.sin(time * 2.0) * 0.04;
    } else if (this.stepIndex === 1) {
      // Scrubbing with soap: hands come together and rub vigorously in circular/interlocking motion!
      const amp = 0.34 + 0.66 * energy;
      const spread = handW * (0.34 - 0.12 * energy);
      const rubX = Math.cos(phase) * (20 * amp);
      const rubY = Math.sin(phase * 1.4) * (13 * amp);
      leftX = cx - spread + rubX;
      leftY = baseHandY - 6 + rubY;
      leftRot = 0.24 + Math.sin(phase) * (0.2 * amp);

      rightX = cx + spread - rubX;
      rightY = baseHandY - 2 - rubY;
      rightRot = -0.24 - Math.sin(phase) * (0.2 * amp);
    } else if (this.stepIndex === 2) {
      // Rinsing under running water: hands move together under the stream and rub/turn back-and-forth!
      const amp = 0.38 + 0.62 * energy;
      const spread = handW * (0.36 - 0.08 * energy);
      const swayX = Math.sin(phase) * (18 * amp);
      const swayY = Math.cos(phase * 2) * (9 * amp);
      leftX = cx - spread + swayX;
      leftY = baseHandY - 8 + swayY;
      leftRot = 0.22 + Math.cos(phase) * (0.2 * amp);

      rightX = cx + spread - swayX * 0.85;
      rightY = baseHandY - 4 - swayY * 0.85;
      rightRot = -0.22 - Math.cos(phase) * (0.2 * amp);
    }

    // Draw back hand first (alternating subtle depth during scrubbing for natural overlap)
    const rightInFront = this.stepIndex === 1 ? Math.sin(phase) >= 0 : true;
    if (rightInFront) {
      this.drawHumanHand(ctx, 'left', leftX, leftY, handW, handH, leftRot);
    } else {
      this.drawHumanHand(ctx, 'right', rightX, rightY, handW, handH, rightRot);
    }

    // Draw front hand
    if (rightInFront) {
      this.drawHumanHand(ctx, 'right', rightX, rightY, handW, handH, rightRot);
    } else {
      this.drawHumanHand(ctx, 'left', leftX, leftY, handW, handH, leftRot);
    }

    // Pink soap bar: glides across the front of the rubbing hands in Step 1, rests on right rim otherwise
    const soapX =
      this.stepIndex === 1 && !this.routineCompleted
        ? cx + Math.sin(phase * 1.15) * (28 + 14 * energy)
        : r.x + r.w * 0.82;
    const soapY =
      this.stepIndex === 1 && !this.routineCompleted
        ? baseHandY - 12 + Math.cos(phase * 1.6) * (12 + 8 * energy)
        : r.y + r.h * 0.64;
    const soapRot =
      this.stepIndex === 1 && !this.routineCompleted
        ? -0.15 + Math.sin(phase * 1.3) * 0.28
        : -0.15;

    ctx.save();
    ctx.translate(soapX, soapY);
    ctx.rotate(soapRot);
    drawRoundRect(ctx, -30, -19, 60, 38, 17);
    ctx.fillStyle = '#FF99B8';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#E0648B';
    ctx.stroke();
    drawRoundRect(ctx, -18, -9, 36, 11, 5.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fill();
    ctx.restore();

    // Translucent water stream sheen over hands while rinsing in Step 2
    if (this.waterRunning && this.stepIndex === 2) {
      ctx.save();
      const splashY = baseHandY - 14;
      const rinseGrad = ctx.createLinearGradient(cx, streamTop, cx, splashY + 34);
      rinseGrad.addColorStop(0, 'rgba(130, 218, 255, 0.45)');
      rinseGrad.addColorStop(1, 'rgba(180, 236, 255, 0.15)');
      ctx.fillStyle = rinseGrad;
      drawRoundRect(ctx, cx - streamW * 0.42, streamTop, streamW * 0.84, splashY - streamTop + 26, 8);
      ctx.fill();

      // Animated splash crown where water hits the moving hands
      const crownR = 20 + Math.sin(time * 22) * 5 + energy * 8;
      ctx.beginPath();
      ctx.ellipse(cx, splashY, crownR, 8 + energy * 3, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.fill();
      ctx.restore();
    }

    // Fluffy soap foam puffs anchored around the moving hands
    const foamCenterX = (leftX + rightX) / 2;
    const foamCenterY = (leftY + rightY) / 2 - 6;
    for (let i = 0; i < this.foamPuffs.length; i++) {
      const puff = this.foamPuffs[i];
      const wobbleX = Math.sin(phase + i * 0.9) * (4 + energy * 7);
      const wobbleY = Math.cos(phase * 1.2 + i * 0.7) * (3 + energy * 5);
      const px = foamCenterX + puff.nx * (handW * 0.58) + wobbleX;
      const py = foamCenterY + puff.ny * (handH * 0.24) + wobbleY;
      ctx.save();
      ctx.globalAlpha = puff.alpha;
      ctx.beginPath();
      ctx.arc(px, py, puff.r, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#CBEBFF';
      ctx.stroke();
      ctx.restore();
    }

    // Sparkling clean stars when finished
    if (this.routineCompleted) {
      this.drawSparkleTwinkles(ctx, cx, baseHandY - 12, Math.max(96, handW * 0.95), time);
    }
  }

  private drawSikatGigiScene(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.stageRect;
    const cx = r.x + r.w / 2;
    const face = this.getSikatGigiFaceLayout();

    // Minty bathroom wall background
    const bgGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    bgGrad.addColorStop(0, '#E9FBF7');
    bgGrad.addColorStop(1, '#CCF2EA');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(r.x, r.y, r.w, r.h);

    // Cozy rounded bathroom mirror frame behind the child's face
    const mirrorW = Math.min(r.w * 0.58, face.faceW * 1.18);
    const mirrorH = Math.min(r.h * 0.74, face.faceH * 1.04);
    const mirrorX = cx - mirrorW / 2;
    const mirrorY = Math.max(r.y + 8, face.faceY - 2);
    ctx.save();
    drawRoundRect(ctx, mirrorX, mirrorY, mirrorW, mirrorH, 34);
    ctx.fillStyle = '#F2FDFF';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#99DCD4';
    ctx.stroke();
    // Subtle mirror gloss diagonal reflection
    ctx.save();
    drawRoundRect(ctx, mirrorX + 4, mirrorY + 4, mirrorW - 8, mirrorH - 8, 28);
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(mirrorX + mirrorW * 0.14, mirrorY);
    ctx.lineTo(mirrorX + mirrorW * 0.28, mirrorY);
    ctx.lineTo(mirrorX + mirrorW * 0.08, mirrorY + mirrorH);
    ctx.lineTo(mirrorX - mirrorW * 0.04, mirrorY + mirrorH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();

    // Cute Tarsi cheering on the left side
    const tarsiImg = this.routineCompleted ? this.tarsiHappyImg : this.tarsiIdleImg;
    if (tarsiImg && tarsiImg.complete && tarsiImg.naturalWidth > 0) {
      const ts = Math.min(r.w * 0.24, r.h * 0.42);
      ctx.drawImage(
        tarsiImg,
        r.x + r.w * 0.04,
        r.y + r.h * 0.24 + Math.sin(time * 2.5) * 4,
        ts,
        ts
      );
    }

    // Friendly stylized child's face (SVG illustration)
    const faceBobY = Math.sin(time * 2.2) * 2.5;
    const childFaceImg = this.art?.childFace;
    if (childFaceImg && childFaceImg.complete && childFaceImg.naturalWidth > 0) {
      ctx.drawImage(childFaceImg, face.faceX, face.faceY + faceBobY, face.faceW, face.faceH);
    } else {
      // Fallback head circle while SVG decodes
      ctx.beginPath();
      ctx.arc(cx, face.faceY + face.faceH * 0.48 + faceBobY, face.faceW * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = '#F8CFA8';
      ctx.fill();
    }

    // Live animated eyebrows & eyes on the child's face
    const s = face.scale;
    const eyeY = face.faceY + 129 * s + faceBobY;
    const leftEyeX = face.faceX + 132 * s;
    const rightEyeX = face.faceX + 228 * s;
    const isHappySquint = this.routineCompleted || this.teethSparkleT > 0;
    const blinkCycle = time % 3.6;
    const isBlinking = !isHappySquint && blinkCycle > 3.44;

    ctx.save();
    // Friendly eyebrows
    ctx.strokeStyle = '#4A2D1E';
    ctx.lineWidth = Math.max(2.5, 4.2 * s);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const ex = side < 0 ? leftEyeX : rightEyeX;
      ctx.beginPath();
      ctx.moveTo(ex - 15 * s, eyeY - 21 * s);
      ctx.quadraticCurveTo(ex, eyeY - 27 * s, ex + 15 * s, eyeY - 21 * s);
      ctx.stroke();
    }

    if (isHappySquint) {
      // Happy smiling crescent eyes (^ ^)
      ctx.strokeStyle = '#3B2317';
      ctx.lineWidth = Math.max(3, 5 * s);
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.arc(ex, eyeY + 5 * s, 14 * s, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    } else if (isBlinking) {
      // Natural blink
      ctx.strokeStyle = '#3B2317';
      ctx.lineWidth = Math.max(2.8, 4.5 * s);
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.moveTo(ex - 13 * s, eyeY + 2 * s);
        ctx.quadraticCurveTo(ex, eyeY + 8 * s, ex + 13 * s, eyeY + 2 * s);
        ctx.stroke();
      }
    } else {
      // Bright expressive eyes looking subtly toward toothbrush when brushing
      const lookX =
        this.stepIndex === 1
          ? Math.max(-4 * s, Math.min(4 * s, (this.brushX - face.mouthX) * 0.04))
          : 0;
      const lookY = this.stepIndex === 1 ? 3 * s : 0;
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 13 * s, 14.5 * s, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = Math.max(1.8, 2.5 * s);
        ctx.strokeStyle = '#3B2317';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(ex + lookX, eyeY + lookY, 8.5 * s, 0, Math.PI * 2);
        ctx.fillStyle = '#3B2317';
        ctx.fill();

        // Specular sparkle catchlights
        ctx.beginPath();
        ctx.arc(ex + lookX - 3 * s, eyeY + lookY - 3.5 * s, 3.2 * s, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex + lookX + 3.2 * s, eyeY + lookY + 3 * s, 1.6 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Smiling open mouth & brushable teeth inside the child's face
    const mouthX = face.mouthX;
    const mouthY = face.mouthY + faceBobY;
    const mouthW = face.mouthW;
    const mouthH = face.mouthH;

    ctx.save();
    ctx.translate(mouthX, mouthY);

    // Friendly smile dimples at the corners of the mouth
    ctx.strokeStyle = '#C98856';
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-mouthW * 0.52, -2 * s, 8 * s, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mouthW * 0.52, -2 * s, 8 * s, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.stroke();

    // Soft smiling lips outline
    drawRoundRect(ctx, -mouthW / 2, -mouthH / 2, mouthW, mouthH, mouthH * 0.48);
    ctx.fillStyle = '#F26D7D';
    ctx.fill();
    ctx.lineWidth = Math.max(2.5, 4 * s);
    ctx.strokeStyle = '#C94B5C';
    ctx.stroke();

    // Inner mouth cavity
    const lipPad = Math.max(8, 12 * s);
    const innerW = mouthW - lipPad * 2;
    const innerH = mouthH - lipPad * 2;
    drawRoundRect(ctx, -innerW / 2, -innerH / 2, innerW, innerH, innerH * 0.46);
    ctx.fillStyle = '#8C2332';
    ctx.fill();
    ctx.clip();

    // Cute soft pink tongue peek inside mouth
    ctx.beginPath();
    ctx.ellipse(0, innerH * 0.35, innerW * 0.28, innerH * 0.28, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#E85D75';
    ctx.fill();

    // Top & bottom row of chunky white child teeth
    const toothCount = 6;
    const toothW = innerW / toothCount;
    const toothH = innerH * 0.44;
    for (let row = 0; row < 2; row++) {
      const ty = row === 0 ? -innerH / 2 - 1 : innerH / 2 - toothH + 1;
      for (let i = 0; i < toothCount; i++) {
        const tx = -innerW / 2 + i * toothW + 1.5;
        drawRoundRect(ctx, tx, ty, toothW - 3, toothH, Math.max(4, 6 * s));
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = Math.max(1.2, 1.8 * s);
        ctx.strokeStyle = '#D4E8F0';
        ctx.stroke();
      }
    }

    // Yellowish plaque/spots that fade away as teethClean goes 0 -> 1
    const spotAlpha = Math.max(0, 1 - this.teethClean);
    if (spotAlpha > 0.04) {
      ctx.fillStyle = `rgba(240, 200, 90, ${spotAlpha * 0.85})`;
      const spots = [
        [-innerW * 0.3, -innerH * 0.25],
        [-innerW * 0.08, -innerH * 0.22],
        [innerW * 0.2, -innerH * 0.26],
        [-innerW * 0.2, innerH * 0.24],
        [innerW * 0.1, innerH * 0.22],
        [innerW * 0.32, innerH * 0.2],
      ];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(5, 8 * s), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Minty toothpaste foam puffs clinging to the teeth while brushing (washed away on rinse)
    for (const puff of this.brushFoamPuffs) {
      ctx.save();
      ctx.globalAlpha = puff.alpha * 0.88;
      ctx.beginPath();
      ctx.arc(puff.nx * (innerW * 0.42), puff.ny * (innerH * 0.36), puff.r * s, 0, Math.PI * 2);
      ctx.fillStyle = '#F2FFFD';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#B8F2E6';
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Toothbrush (bristles aligned right onto the teeth during Step 1!)
    const isBrushing = this.stepIndex === 1 && !this.routineCompleted;
    const autoSweepX =
      isBrushing && this.activePointerId === null
        ? Math.sin(time * (6 + this.brushRubEnergy * 12)) * (mouthW * (0.18 + 0.18 * this.brushRubEnergy))
        : 0;
    const bx = isBrushing ? this.brushX + autoSweepX : cx - 18;
    const by = isBrushing ? this.brushY + Math.sin(time * 20) * (2 + 4 * this.brushRubEnergy) : r.y + r.h * 0.87;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(isBrushing ? Math.sin(time * 18) * (0.06 + 0.07 * this.brushRubEnergy) : -0.04);
    // Offset so bristles sit centered at (0, 0) while brushing
    const handleOffsetX = isBrushing ? 50 : 0;
    // Handle
    drawRoundRect(ctx, -76 + handleOffsetX, -10, 148, 20, 10);
    ctx.fillStyle = '#4EA8DE';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#2B7BB9';
    ctx.stroke();
    // Bristles
    drawRoundRect(ctx, -72 + handleOffsetX, -24, 42, 16, 6);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#9ACAE8';
    ctx.stroke();
    // Mint toothpaste swirl on bristles
    if (this.toothpasteOnBrush) {
      ctx.beginPath();
      ctx.ellipse(-51 + handleOffsetX, -26, 17, 8, -0.1, 0, Math.PI * 2);
      ctx.fillStyle = '#4CE0B3';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
    }
    ctx.restore();

    // Toothpaste tube (visible & pulsing during step 0, nozzle pointing right at the bristles!)
    if (this.stepIndex === 0) {
      const pulse = 1 + Math.sin(time * 5.5) * 0.06;
      ctx.save();
      ctx.translate(cx - 10, r.y + r.h * 0.78);
      ctx.scale(pulse, pulse);
      ctx.rotate(-0.42);
      drawRoundRect(ctx, -40, -15, 80, 30, 12);
      ctx.fillStyle = '#4CE0B3';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#1E9E7A';
      ctx.stroke();
      // White nozzle cap
      drawRoundRect(ctx, -54, -8, 16, 16, 5);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Rinsing water cup (visible & pulsing during step 2, tilts playfully when tapped!)
    if (this.stepIndex >= 2) {
      const pulse = !this.routineCompleted ? 1 + Math.sin(time * 5.5) * 0.06 : 1;
      const tilt = this.rinseAnimT > 0 ? -Math.sin(this.rinseAnimT * Math.PI) * 0.55 : 0;
      const liftY = this.rinseAnimT > 0 ? -Math.sin(this.rinseAnimT * Math.PI) * 28 : 0;
      ctx.save();
      ctx.translate(r.x + r.w * 0.82, r.y + r.h * 0.74 + liftY);
      ctx.rotate(tilt);
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.moveTo(-26, -30);
      ctx.lineTo(26, -30);
      ctx.lineTo(19, 32);
      ctx.lineTo(-19, 32);
      ctx.closePath();
      ctx.fillStyle = '#7BD3FF';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#2B7BB9';
      ctx.stroke();
      // Water highlight
      ctx.beginPath();
      ctx.ellipse(0, -22, 22, 6.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#CBEFFF';
      ctx.fill();
      ctx.restore();
    }

    if (this.routineCompleted || this.teethSparkleT > 0) {
      this.drawSparkleTwinkles(ctx, mouthX, mouthY, mouthW * 0.62, time);
    }
  }

  private drawSiapTidurScene(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.stageRect;
    const cx = r.x + r.w / 2;

    // Cozy bedroom wall that gently fades to starry night when lamp is turned off!
    const nf = this.nightFade;
    const topR = Math.round(255 - nf * 220);
    const topG = Math.round(246 - nf * 204);
    const topB = Math.round(234 - nf * 150);
    const botR = Math.round(245 - nf * 200);
    const botG = Math.round(232 - nf * 185);
    const botB = Math.round(255 - nf * 145);

    const wallGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    wallGrad.addColorStop(0, `rgb(${topR}, ${topG}, ${topB})`);
    wallGrad.addColorStop(1, `rgb(${botR}, ${botG}, ${botB})`);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(r.x, r.y, r.w, r.h);

    // Bedroom window with moon & stars
    const winW = Math.min(r.w * 0.24, 130);
    const winH = Math.min(r.h * 0.34, 118);
    const winX = r.x + r.w * 0.1;
    const winY = r.y + r.h * 0.1;
    drawRoundRect(ctx, winX, winY, winW, winH, 16);
    ctx.fillStyle = nf > 0.4 ? '#1B254A' : '#5368A6';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#D9B99B';
    ctx.stroke();

    // Smiling crescent moon
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.arc(winX + winW * 0.62, winY + winH * 0.38, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = nf > 0.4 ? '#1B254A' : '#5368A6';
    ctx.beginPath();
    ctx.arc(winX + winW * 0.7, winY + winH * 0.34, 16, 0, Math.PI * 2);
    ctx.fill();

    // Twinkling stars in window
    ctx.fillStyle = '#FFF5B8';
    const starPts = [
      [0.24, 0.28],
      [0.36, 0.62],
      [0.74, 0.74],
    ];
    for (let i = 0; i < starPts.length; i++) {
      const [sx, sy] = starPts[i];
      const sr = 2.5 + Math.sin(time * 4 + i * 2) * 1.2;
      ctx.beginPath();
      ctx.arc(winX + winW * sx, winY + winH * sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cozy bed headboard & pillow
    const bedW = Math.min(r.w * 0.56, 360);
    const bedH = r.h * 0.48;
    const bedX = cx - bedW / 2;
    const bedY = r.y + r.h * 0.44;

    drawRoundRect(ctx, bedX, bedY - 24, bedW, bedH + 24, 24);
    ctx.fillStyle = '#D9A066';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#A8703B';
    ctx.stroke();

    // Soft pillow
    drawRoundRect(ctx, cx - bedW * 0.34, bedY - 6, bedW * 0.68, 48, 22);
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();
    ctx.strokeStyle = '#E0D6F5';
    ctx.stroke();

    // Tarsi in bed
    const tarsiImg = this.lampOff
      ? this.tarsiSleepImg
      : this.routineCompleted
      ? this.tarsiHappyImg
      : this.tarsiIdleImg;
    if (tarsiImg && tarsiImg.complete && tarsiImg.naturalWidth > 0) {
      const ts = Math.min(bedW * 0.56, r.h * 0.48);
      ctx.drawImage(tarsiImg, cx - ts / 2, bedY - ts * 0.22, ts, ts);
    }

    // Cute starry pajama badge on Tarsi when pajamasOn
    if (this.pajamasOn && !this.lampOff) {
      ctx.save();
      drawRoundRect(ctx, cx - 36, bedY + 46, 72, 46, 16);
      ctx.fillStyle = '#7E9CF5';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.font = '400 18px LilitaOne, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ ★', cx, bedY + 70);
      ctx.restore();
    }

    // Cozy quilted blanket that pulls up smoothly (blanketPull: 0 -> 1)
    const blanketTopY = bedY + bedH * (0.72 - this.blanketPull * 0.46);
    const blanketH = bedY + bedH - blanketTopY + 8;
    const blanketPulse = this.stepIndex === 1 && !this.routineCompleted ? Math.sin(time * 5) * 4 : 0;
    drawRoundRect(ctx, bedX + 6, blanketTopY + blanketPulse, bedW - 12, blanketH, 20);
    ctx.fillStyle = '#9775FA';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    // Cute blanket trim stripe
    drawRoundRect(ctx, bedX + 10, blanketTopY + blanketPulse + 4, bedW - 20, 14, 7);
    ctx.fillStyle = '#FFD166';
    ctx.fill();

    // Pajama icon card on left (during step 0)
    if (this.stepIndex === 0 && !this.pajamasOn) {
      const pulse = 1 + Math.sin(time * 5.5) * 0.06;
      const px = r.x + r.w * 0.2;
      const py = r.y + r.h * 0.62;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(pulse, pulse);
      drawRoundRect(ctx, -46, -44, 92, 88, 22);
      ctx.fillStyle = '#EEF2FF';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#7E6CE0';
      ctx.stroke();
      // Cute pajama shirt silhouette
      drawRoundRect(ctx, -26, -24, 52, 48, 12);
      ctx.fillStyle = '#7E9CF5';
      ctx.fill();
      ctx.fillStyle = '#FFE066';
      ctx.font = '400 22px LilitaOne, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 2);
      ctx.restore();
    }

    // Bedside lamp on right
    const lampX = r.x + r.w * 0.82;
    const lampY = r.y + r.h * 0.48;
    const lampPulse = this.stepIndex === 2 && !this.lampOff ? 1 + Math.sin(time * 5.5) * 0.07 : 1;
    ctx.save();
    ctx.translate(lampX, lampY);
    ctx.scale(lampPulse, lampPulse);
    if (!this.lampOff) {
      // Warm glow halo
      const glow = ctx.createRadialGradient(0, -14, 6, 0, -14, 74);
      glow.addColorStop(0, 'rgba(255, 232, 130, 0.72)');
      glow.addColorStop(1, 'rgba(255, 232, 130, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -14, 74, 0, Math.PI * 2);
      ctx.fill();
    }
    // Lamp base
    drawRoundRect(ctx, -18, 22, 36, 16, 8);
    ctx.fillStyle = '#D9923B';
    ctx.fill();
    drawRoundRect(ctx, -6, 0, 12, 24, 5);
    ctx.fillStyle = '#C47D2B';
    ctx.fill();
    // Lamp shade
    ctx.beginPath();
    ctx.moveTo(-24, -34);
    ctx.lineTo(24, -34);
    ctx.lineTo(34, 4);
    ctx.lineTo(-34, 4);
    ctx.closePath();
    ctx.fillStyle = this.lampOff ? '#5B6285' : '#FFD166';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = this.lampOff ? '#3B415C' : '#E89B1E';
    ctx.stroke();
    ctx.restore();

    // Floating Zzz when lamp is off
    if (this.lampOff) {
      ctx.save();
      ctx.font = '400 26px LilitaOne, sans-serif';
      ctx.fillStyle = '#FFE066';
      ctx.textAlign = 'center';
      const zy = bedY - 34 - ((time * 22) % 34);
      ctx.globalAlpha = 0.85;
      ctx.fillText('Z z z', cx + 48, zy);
      ctx.restore();
    }
  }

  private drawSparkleTwinkles(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    time: number
  ): void {
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + time * 1.4;
      const sx = cx + Math.cos(ang) * radius;
      const sy = cy + Math.sin(ang) * (radius * 0.55);
      const s = 7 + Math.sin(time * 7 + i) * 4;
      ctx.fillStyle = i % 2 === 0 ? '#FFD166' : '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(sx, sy - s);
      ctx.lineTo(sx + s * 0.3, sy - s * 0.3);
      ctx.lineTo(sx + s, sy);
      ctx.lineTo(sx + s * 0.3, sy + s * 0.3);
      ctx.lineTo(sx, sy + s);
      ctx.lineTo(sx - s * 0.3, sy + s * 0.3);
      ctx.lineTo(sx - s, sy);
      ctx.lineTo(sx - s * 0.3, sy - s * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawIdleHint(ctx: CanvasRenderingContext2D, time: number): void {
    const step = this.currentRoutine.steps[this.stepIndex];
    const target = this.getCurrentTapTargetRect();
    const cx = target.x + target.w / 2;
    const cy = target.y + target.h / 2;

    ctx.save();
    if (step.interaction === 'tap') {
      const r = 24 + Math.sin(time * 6) * 8;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 5;
      ctx.stroke();
    } else if (step.interaction === 'rub') {
      const ox = Math.sin(time * 5.5) * 56;
      ctx.beginPath();
      ctx.arc(cx + ox, cy, 18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.85)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = this.currentRoutine.accentColor;
      ctx.stroke();
    } else if (step.interaction === 'drag_up') {
      const p = (time * 0.9) % 1;
      const gy = cy + 36 - p * 84;
      ctx.beginPath();
      ctx.arc(cx, gy, 18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.9)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#7E6CE0';
      ctx.stroke();
    }
    ctx.restore();
  }
}
