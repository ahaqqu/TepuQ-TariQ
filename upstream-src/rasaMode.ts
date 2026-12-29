import type { GameAudio } from './audio';
import {
  EMOTION_DEFS,
  getRasaRoundConfig,
  getRasaSetBounds,
  HELP_ACTION_DEFS,
  RASA_OFFSCREEN_PROMPT,
} from './rasaData';
import { drawStar } from './shapes';
import type {
  EmotionKind,
  HelpActionKind,
  RasaRoundConfig,
  RasaStateSnapshot,
  Rect,
} from './types';

interface RasaCard {
  id: string;
  kind: EmotionKind | HelpActionKind;
  isHelp: boolean;
  label: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  rect: Rect;
  pressed: boolean;
  wobbleT: number;
  celebrateT: number;
  feedbackCaption: string;
  feedbackTimer: number;
}

export interface RasaCallbacks {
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

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !current) {
      current = test;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export class RasaMode {
  private audio: GameAudio;
  private callbacks: RasaCallbacks;

  private emotionImgs: Record<EmotionKind, HTMLImageElement>;
  private emotionAnimImgs: Partial<Record<EmotionKind, HTMLImageElement>>;
  private emotionFrameImgs: Partial<Record<EmotionKind, HTMLImageElement[]>>;
  private helpImgs: Record<HelpActionKind, HTMLImageElement>;

  private roundIndex = 0;
  private currentRound: RasaRoundConfig = getRasaRoundConfig(0);
  private cards: RasaCard[] = [];
  private promptRect: Rect = { x: 0, y: 0, w: 300, h: 64 };
  private promptPulseT = 0;

  private activePointerId: number | null = null;
  private wrongAttempts = 0;
  private idleTimer = 0;
  private hintActive = false;
  private locked = false;
  private repeatPromptTimer = 0;
  private advanceTimer = 0;

  private affirmBannerText = '';
  private affirmBannerTimer = 0;

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(audio: GameAudio, callbacks: RasaCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;

    this.emotionImgs = {
      senang: this.loadImage(EMOTION_DEFS.senang.spritePath),
      sedih: this.loadImage(EMOTION_DEFS.sedih.spritePath),
      marah: this.loadImage(EMOTION_DEFS.marah.spritePath),
      takut: this.loadImage(EMOTION_DEFS.takut.spritePath),
      sabar: this.loadImage(EMOTION_DEFS.sabar.spritePath),
      santai: this.loadImage(EMOTION_DEFS.santai.spritePath),
    };

    this.emotionAnimImgs = {};
    this.emotionFrameImgs = {};
    (Object.keys(EMOTION_DEFS) as EmotionKind[]).forEach((kind) => {
      const anim = EMOTION_DEFS[kind].anim;
      if (anim.sheetPath) {
        this.emotionAnimImgs[kind] = this.loadImage(anim.sheetPath);
      } else if (anim.framesDir && anim.frameCount && anim.frameCount > 0) {
        const frames: HTMLImageElement[] = [];
        for (let i = 0; i < anim.frameCount; i++) {
          const num = String(i).padStart(3, '0');
          frames.push(this.loadImage(`${anim.framesDir}/frame_${num}.png`));
        }
        this.emotionFrameImgs[kind] = frames;
      }
    });

    this.helpImgs = {
      temani: this.loadImage(HELP_ACTION_DEFS.temani.spritePath),
      mainan: this.loadImage(HELP_ACTION_DEFS.mainan.spritePath),
      bantuan: this.loadImage(HELP_ACTION_DEFS.bantuan.spritePath),
    };
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  public getEmotionImage(kind: EmotionKind): HTMLImageElement {
    return this.emotionImgs[kind];
  }

  public drawAnimatedEmotion(
    ctx: CanvasRenderingContext2D,
    kind: EmotionKind,
    cx: number,
    cy: number,
    size: number,
    time: number,
    phaseOffset = 0,
    showAccents = true
  ): void {
    const def = EMOTION_DEFS[kind];
    const anim = def.anim;
    const sheet = this.emotionAnimImgs[kind];
    const frames = this.emotionFrameImgs[kind];
    const fallback = this.emotionImgs[kind];
    const t = time + phaseOffset;

    // Emotion-specific secondary motion layered softly over the animated spritesheet
    let dx = 0;
    let dy = 0;
    let rot = 0;
    let sx = 1;
    let sy = 1;

    if (kind === 'senang') {
      // Cheerful bounce/hop & joyful tilt
      const hop = Math.abs(Math.sin(t * 4.2));
      dy = -hop * size * 0.026;
      rot = Math.sin(t * 2.1) * 0.024;
      sx = 1 + (1 - hop) * 0.018;
      sy = 1 + hop * 0.02;
    } else if (kind === 'sedih') {
      // Gentle downward droop & slow sad sigh sway
      const sigh = Math.sin(t * 1.65);
      dy = (sigh * 0.5 + 0.5) * size * 0.016;
      rot = Math.sin(t * 1.25) * 0.028;
      sy = 1 - (sigh * 0.5 + 0.5) * 0.018;
      sx = 1 + (sigh * 0.5 + 0.5) * 0.01;
    } else if (kind === 'marah') {
      // Small huffing puff & subtle stomp bounce
      const huff = Math.pow(Math.max(0, Math.sin(t * 4.8)), 4);
      dy = -huff * size * 0.022;
      sx = 1 + huff * 0.032;
      sy = 1 - huff * 0.016;
      rot = Math.sin(t * 9.6) * 0.015 * huff;
    } else if (kind === 'takut') {
      // Intermittent gentle shiver & hunched/tucked shoulders
      const burst = Math.pow(Math.max(0, Math.sin(t * 2.2)), 2);
      dx = Math.sin(t * 32) * size * 0.012 * burst;
      dy = burst * size * 0.01;
      sx = 1 - 0.022 * burst;
      sy = 1 - 0.014 * burst;
    } else if (kind === 'sabar') {
      // Calm, steady breathing rise & gentle patient nod
      const breath = Math.sin(t * 1.85);
      dy = -breath * size * 0.01;
      sy = 1 + breath * 0.016;
      sx = 1 - breath * 0.008;
      rot = Math.sin(t * 0.95) * 0.014;
    } else if (kind === 'santai') {
      // Laid-back carefree sway & cozy relaxed rhythm
      const sway = Math.sin(t * 1.6);
      dx = sway * size * 0.012;
      dy = Math.abs(sway) * size * 0.008;
      rot = sway * 0.026;
      sx = 1 + Math.sin(t * 1.6 + 1.1) * 0.01;
      sy = 1 - Math.sin(t * 1.6 + 1.1) * 0.01;
    }

    ctx.save();
    ctx.translate(cx + dx, cy + dy);
    ctx.rotate(rot);
    ctx.scale(sx, sy);

    if (frames && frames.length > 0) {
      const idx = Math.floor(Math.max(0, t) * anim.fps) % frames.length;
      const frameImg = frames[idx];
      if (frameImg && frameImg.complete && frameImg.naturalWidth > 0) {
        const aspect = frameImg.naturalWidth / frameImg.naturalHeight;
        const drawH = size * anim.scale;
        const drawW = drawH * aspect;
        const originX = anim.origin?.[0] ?? 0.5;
        const originY = anim.origin?.[1] ?? 0.96;
        const drawX = -drawW * originX;
        const drawY = size * 0.48 - drawH * originY;
        ctx.drawImage(frameImg, drawX, drawY, drawW, drawH);
      } else if (fallback && fallback.complete && fallback.naturalWidth > 0) {
        ctx.drawImage(fallback, -size / 2, -size / 2, size, size);
      }
    } else if (
      sheet &&
      sheet.complete &&
      sheet.naturalWidth > 0 &&
      anim.cols &&
      anim.frameW &&
      anim.frameH &&
      anim.startFrame !== undefined &&
      anim.endFrame !== undefined
    ) {
      const span = anim.endFrame - anim.startFrame + 1;
      const frameOffset = Math.floor(Math.max(0, t) * anim.fps) % span;
      const frame = anim.startFrame + frameOffset;
      const col = frame % anim.cols;
      const row = Math.floor(frame / anim.cols);

      // Keep consistent body scale anchored near bottom-center of the sprite box
      const drawSize = size * anim.scale;
      const drawX = -drawSize / 2;
      const drawY = size / 2 - drawSize;

      ctx.drawImage(
        sheet,
        col * anim.frameW,
        row * anim.frameH,
        anim.frameW,
        anim.frameH,
        drawX,
        drawY,
        drawSize,
        drawSize
      );
    } else if (fallback && fallback.complete && fallback.naturalWidth > 0) {
      ctx.drawImage(fallback, -size / 2, -size / 2, size, size);
    }

    ctx.restore();

    if (showAccents) {
      this.drawEmotionAccents(ctx, kind, cx, cy, size, t);
    }
  }

  private drawEmotionAccents(
    ctx: CanvasRenderingContext2D,
    kind: EmotionKind,
    cx: number,
    cy: number,
    size: number,
    t: number
  ): void {
    ctx.save();
    ctx.translate(cx, cy);

    if (kind === 'senang') {
      // Subtle twinkling golden sparkles & tiny warm heart near raised hands
      const twinkle1 = 0.55 + 0.45 * Math.sin(t * 5.2);
      const twinkle2 = 0.55 + 0.45 * Math.sin(t * 5.2 + 2.1);

      ctx.save();
      ctx.globalAlpha = twinkle1;
      drawStar(
        ctx,
        -size * 0.43,
        -size * 0.38 + Math.sin(t * 3.4) * size * 0.02,
        size * 0.068 * (0.88 + 0.22 * twinkle1),
        size * 0.03 * (0.88 + 0.22 * twinkle1),
        t * 0.9
      );
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#F4A926';
      ctx.stroke();
      ctx.restore();

      // Tiny floating coral heart on upper-right
      const hx = size * 0.41;
      const hy = -size * 0.35 + Math.sin(t * 3.1 + 1.2) * size * 0.025;
      const hs = size * 0.052 * (0.9 + 0.16 * twinkle2);
      ctx.save();
      ctx.globalAlpha = 0.78 + 0.22 * twinkle2;
      ctx.beginPath();
      ctx.moveTo(hx, hy + hs * 0.7);
      ctx.bezierCurveTo(hx - hs * 1.4, hy - hs * 0.2, hx - hs * 0.8, hy - hs * 1.3, hx, hy - hs * 0.4);
      ctx.bezierCurveTo(hx + hs * 0.8, hy - hs * 1.3, hx + hs * 1.4, hy - hs * 0.2, hx, hy + hs * 0.7);
      ctx.fillStyle = '#FF6B6B';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'sedih') {
      // Soft glistening blue teardrop gliding gently down beside Tarsi's cheek
      const cycle = (t * 0.55) % 1;
      const alpha = cycle < 0.2 ? cycle / 0.2 : cycle > 0.75 ? (1 - cycle) / 0.25 : 1;
      const tx = size * 0.23;
      const ty = -size * 0.08 + cycle * size * 0.2;
      const tr = size * 0.036;

      ctx.save();
      ctx.globalAlpha = alpha * 0.88;
      ctx.beginPath();
      ctx.moveTo(tx, ty - tr * 1.5);
      ctx.quadraticCurveTo(tx + tr * 1.15, ty + tr * 0.25, tx, ty + tr);
      ctx.quadraticCurveTo(tx - tr * 1.15, ty + tr * 0.25, tx, ty - tr * 1.5);
      ctx.closePath();
      ctx.fillStyle = '#68C5F8';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'marah') {
      // Cute stylized cartoon steam puffs rising gently above head
      for (let i = 0; i < 2; i++) {
        const cycle = (t * 0.85 + i * 0.5) % 1;
        const alpha = cycle < 0.2 ? cycle / 0.2 : (1 - cycle) / 0.8;
        const side = i === 0 ? -1 : 1;
        const px = side * size * (0.31 + cycle * 0.06);
        const py = -size * (0.35 + cycle * 0.12);
        const pr = size * (0.034 + cycle * 0.022);
        const p2x = px + side * pr * 0.72;
        const p2y = py + pr * 0.22;
        const p2r = pr * 0.7;

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha * 0.9);
        // Outer outline pass
        ctx.fillStyle = '#F28474';
        ctx.beginPath();
        ctx.arc(px, py, pr + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p2x, p2y, p2r + 2, 0, Math.PI * 2);
        ctx.fill();
        // Clean fluffy inner fill pass (no crossing stroke seam)
        ctx.fillStyle = '#FFF5F2';
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p2x, p2y, p2r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (kind === 'takut') {
      // Subtle stylized worry sweat drop pulsing near upper temple
      const cycle = (t * 0.75) % 1;
      const alpha = cycle < 0.2 ? cycle / 0.2 : cycle > 0.75 ? (1 - cycle) / 0.25 : 1;
      const sx = size * 0.36;
      const sy = -size * 0.3 + cycle * size * 0.09;
      const sr = size * 0.034;

      ctx.save();
      ctx.globalAlpha = alpha * 0.88;
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr * 1.45);
      ctx.quadraticCurveTo(sx + sr * 1.1, sy + sr * 0.25, sx, sy + sr);
      ctx.quadraticCurveTo(sx - sr * 1.1, sy + sr * 0.25, sx, sy - sr * 1.45);
      ctx.closePath();
      ctx.fillStyle = '#8CD3FF';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Tiny cartoon shiver ticks on opposite side
      const shiverPulse = Math.pow(Math.max(0, Math.sin(t * 2.2)), 2);
      ctx.globalAlpha = 0.35 + 0.55 * shiverPulse;
      ctx.strokeStyle = '#9775FA';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (let k = 0; k < 2; k++) {
        const lx = -size * (0.41 + k * 0.055);
        const ly = -size * 0.24 + k * size * 0.03;
        ctx.beginPath();
        ctx.moveTo(lx, ly - size * 0.045);
        ctx.quadraticCurveTo(lx - size * 0.025, ly, lx, ly + size * 0.045);
        ctx.stroke();
      }
      ctx.restore();
    } else if (kind === 'sabar') {
      // Soft soothing teal-mint calm wave ripples & gentle warm sparkle
      const cycle = (t * 0.52) % 1;
      const alpha = cycle < 0.25 ? cycle / 0.25 : (1 - cycle) / 0.75;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha * 0.72);
      ctx.strokeStyle = '#38B2AC';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const r = size * (0.045 + cycle * 0.07 + i * 0.04);
        ctx.beginPath();
        ctx.arc(size * 0.34, -size * 0.16, r, -0.75, 0.75);
        ctx.stroke();
      }
      // Tiny peaceful golden sparkle upper-left
      const tw = 0.55 + 0.45 * Math.sin(t * 2.4);
      ctx.globalAlpha = tw * 0.8;
      drawStar(
        ctx,
        -size * 0.39,
        -size * 0.33 + Math.sin(t * 1.9) * size * 0.018,
        size * 0.05,
        size * 0.022,
        t * 0.4
      );
      ctx.fillStyle = '#8CE0D6';
      ctx.fill();
      ctx.restore();
    } else if (kind === 'santai') {
      // Gentle floating chill breeze curl & cozy sparkle
      const drift = Math.sin(t * 1.7) * size * 0.022;
      ctx.save();
      ctx.globalAlpha = 0.65 + 0.25 * Math.sin(t * 2.1);
      ctx.strokeStyle = '#52C488';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      const bx = size * 0.31;
      const by = -size * 0.33 + drift;
      ctx.beginPath();
      ctx.moveTo(bx - size * 0.05, by);
      ctx.quadraticCurveTo(bx + size * 0.02, by - size * 0.035, bx + size * 0.08, by);
      ctx.quadraticCurveTo(bx + size * 0.11, by + size * 0.025, bx + size * 0.06, by + size * 0.04);
      ctx.stroke();

      // Tiny second soft breeze line
      ctx.globalAlpha = 0.48 + 0.22 * Math.cos(t * 1.9);
      ctx.beginPath();
      ctx.moveTo(-size * 0.43, -size * 0.28 - drift * 0.7);
      ctx.quadraticCurveTo(-size * 0.36, -size * 0.31 - drift * 0.7, -size * 0.31, -size * 0.28 - drift * 0.7);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getState(): RasaStateSnapshot {
    const bounds = getRasaSetBounds(this.roundIndex);
    return {
      roundIndex: this.roundIndex,
      stage: this.currentRound.stage,
      mode: this.currentRound.mode,
      targetEmotion: this.currentRound.targetEmotion ?? null,
      promptText: this.currentRound.promptText,
      wrongAttempts: this.wrongAttempts,
      hintActive: this.hintActive,
      completedInSet: bounds.posInSet,
      totalInSet: bounds.totalInSet,
      locked: this.locked,
    };
  }

  public getProgressInSet(): { completed: number; total: number } {
    const bounds = getRasaSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.locked ? 1 : 0),
      total: bounds.totalInSet,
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
    this.layoutCards();
  }

  public loadRound(index: number, speakPrompt = true): void {
    this.roundIndex = Math.max(0, Math.floor(index));
    this.currentRound = getRasaRoundConfig(this.roundIndex);
    this.activePointerId = null;
    this.wrongAttempts = 0;
    this.idleTimer = 0;
    this.hintActive = false;
    this.locked = false;
    this.repeatPromptTimer = 0;
    this.advanceTimer = 0;
    this.affirmBannerText = '';
    this.affirmBannerTimer = 0;
    this.promptPulseT = 0.45;

    this.cards = [];
    if (this.currentRound.mode === 'help' && this.currentRound.helpChoices) {
      this.currentRound.helpChoices.forEach((kind, i) => {
        const def = HELP_ACTION_DEFS[kind];
        this.cards.push({
          id: `help_${i}_${kind}`,
          kind,
          isHelp: true,
          label: def.label,
          accentColor: def.accentColor,
          borderColor: def.borderColor,
          bgTint: def.bgTint,
          rect: { x: 0, y: 0, w: 180, h: 200 },
          pressed: false,
          wobbleT: 0,
          celebrateT: 0,
          feedbackCaption: '',
          feedbackTimer: 0,
        });
      });
    } else if (this.currentRound.choices) {
      this.currentRound.choices.forEach((kind, i) => {
        const def = EMOTION_DEFS[kind];
        this.cards.push({
          id: `emotion_${i}_${kind}`,
          kind,
          isHelp: false,
          label: def.label,
          accentColor: def.accentColor,
          borderColor: def.borderColor,
          bgTint: def.bgTint,
          rect: { x: 0, y: 0, w: 240, h: 260 },
          pressed: false,
          wobbleT: 0,
          celebrateT: 0,
          feedbackCaption: '',
          feedbackTimer: 0,
        });
      });
    }

    this.layoutCards();

    if (speakPrompt) {
      this.speakCurrentPrompt();
    }
  }

  public nextRound(): void {
    this.loadRound(this.roundIndex + 1, true);
  }

  public speakCurrentPrompt(): void {
    this.promptPulseT = 0.5;
    this.audio.playVoice(
      this.currentRound.promptVoiceKey,
      this.currentRound.promptText
    );
  }

  private layoutCards(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 16 : Math.max(24, w * 0.05);

    const isStory = this.currentRound.mode === 'story';
    const promptH = compact
      ? isStory
        ? 58
        : 48
      : isStory
      ? 84
      : 68;
    const promptW = Math.min(w - sidePad * 2, isStory ? 760 : 540);
    const promptY = this.hudBottom + (compact ? 2 : 8);

    this.promptRect = {
      x: (w - promptW) / 2,
      y: promptY,
      w: promptW,
      h: promptH,
    };

    const cardsTop = this.promptRect.y + this.promptRect.h + (compact ? 10 : 20);
    const bottomPad = compact ? 14 : 26;
    const availH = Math.max(140, h - cardsTop - bottomPad);
    const availW = Math.max(260, w - sidePad * 2);

    const count = this.cards.length;
    if (count === 0) return;

    if (count === 2) {
      if (this.isPortrait && h > w * 1.25) {
        // Two stacked chunky cards on tall portrait screens
        const gap = 16;
        const cardH = Math.min(260, (availH - gap) / 2);
        const cardW = Math.min(availW, cardH * 1.35, 360);
        const startY = cardsTop + (availH - (cardH * 2 + gap)) / 2;
        this.cards.forEach((c, i) => {
          c.rect = {
            x: (w - cardW) / 2,
            y: startY + i * (cardH + gap),
            w: cardW,
            h: cardH,
          };
        });
      } else {
        // Two huge side-by-side cards
        const gap = compact ? 18 : Math.min(44, w * 0.04);
        const maxCardW = Math.min(360, (availW - gap) / 2);
        const cardH = Math.min(390, availH, maxCardW * 1.18);
        const cardW = Math.min(maxCardW, cardH * 1.05);
        const totalW = cardW * 2 + gap;
        const startX = (w - totalW) / 2;
        const startY = cardsTop + (availH - cardH) / 2;
        this.cards.forEach((c, i) => {
          c.rect = {
            x: startX + i * (cardW + gap),
            y: startY,
            w: cardW,
            h: cardH,
          };
        });
      }
    } else {
      // 3 cards (Stage 4: kind responses)
      if (this.isPortrait && w < 560) {
        // 2 on top, 1 centered on bottom
        const gap = 14;
        const rowH = Math.min(220, (availH - gap) / 2);
        const cardW = Math.min(210, (availW - gap) / 2);
        const totalTopW = cardW * 2 + gap;
        const topStartX = (w - totalTopW) / 2;
        const startY = cardsTop + (availH - (rowH * 2 + gap)) / 2;

        this.cards[0].rect = { x: topStartX, y: startY, w: cardW, h: rowH };
        this.cards[1].rect = {
          x: topStartX + cardW + gap,
          y: startY,
          w: cardW,
          h: rowH,
        };
        this.cards[2].rect = {
          x: (w - cardW) / 2,
          y: startY + rowH + gap,
          w: cardW,
          h: rowH,
        };
      } else {
        // 3 chunky side-by-side cards
        const gap = compact ? 14 : Math.min(28, w * 0.025);
        const maxCardW = Math.min(280, (availW - gap * 2) / 3);
        const cardH = Math.min(340, availH, maxCardW * 1.24);
        const cardW = Math.min(maxCardW, cardH * 1.02);
        const totalW = cardW * 3 + gap * 2;
        const startX = (w - totalW) / 2;
        const startY = cardsTop + (availH - cardH) / 2;
        this.cards.forEach((c, i) => {
          c.rect = {
            x: startX + i * (cardW + gap),
            y: startY,
            w: cardW,
            h: cardH,
          };
        });
      }
    }
  }

  public onPointerDown(pointerId: number, x: number, y: number): void {
    // Allow tapping the prompt banner to hear the question/story again
    if (hitRect(x, y, this.promptRect, 8)) {
      this.audio.playSfx('sfx_click');
      this.speakCurrentPrompt();
      return;
    }

    if (this.locked) return;
    if (this.activePointerId !== null) return;

    this.activePointerId = pointerId;
    this.updatePressedCard(x, y);
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId || this.locked) return;
    this.updatePressedCard(x, y);
  }

  public onPointerUp(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;

    let selected: RasaCard | null = null;
    for (const c of this.cards) {
      if (hitRect(x, y, c.rect, 10)) {
        selected = c;
      }
      c.pressed = false;
    }

    if (selected && !this.locked) {
      this.handleCardSelection(selected);
    }
  }

  private updatePressedCard(x: number, y: number): void {
    for (const c of this.cards) {
      c.pressed = hitRect(x, y, c.rect, 10);
    }
  }

  private handleCardSelection(card: RasaCard): void {
    this.idleTimer = 0;
    const cx = card.rect.x + card.rect.w / 2;
    const cy = card.rect.y + card.rect.h / 2;

    if (card.isHelp) {
      const def = HELP_ACTION_DEFS[card.kind as HelpActionKind];
      card.celebrateT = 1.6;
      card.feedbackCaption = 'Baik sekali!';
      card.feedbackTimer = 2.4;
      this.affirmBannerText = def.affirmText;
      this.affirmBannerTimer = 2.6;
      this.locked = true;
      this.advanceTimer = 2.5;
      this.hintActive = false;

      this.audio.playSfx('sfx_star');
      this.audio.playVoice(def.voiceKey, def.affirmText);
      this.callbacks.onReward(cx, cy, def.accentColor);
      return;
    }

    const chosenEmotion = card.kind as EmotionKind;
    const chosenDef = EMOTION_DEFS[chosenEmotion];

    if (chosenEmotion === this.currentRound.targetEmotion) {
      // Correct selection!
      card.celebrateT = 1.5;
      card.feedbackCaption = chosenDef.winText;
      card.feedbackTimer = 1.8;
      this.locked = true;
      this.advanceTimer = 1.85;
      this.repeatPromptTimer = 0;
      this.hintActive = false;

      this.audio.playSfx('sfx_snap');
      this.audio.playVoice(chosenDef.winVoiceKey, chosenDef.winText);
      this.callbacks.onReward(cx, cy, chosenDef.accentColor);
    } else {
      // Gentle, non-punishing feedback: name what they tapped, wobble softly, repeat prompt
      card.wobbleT = 0.55;
      card.feedbackCaption = chosenDef.isText;
      card.feedbackTimer = 2.1;
      this.wrongAttempts += 1;

      if (this.wrongAttempts >= 2) {
        this.hintActive = true;
      }

      this.audio.playSfx('sfx_wobble');
      this.audio.playVoice(chosenDef.isVoiceKey, chosenDef.isText);
      this.repeatPromptTimer = 2.15;
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }
    if (this.affirmBannerTimer > 0) {
      this.affirmBannerTimer = Math.max(0, this.affirmBannerTimer - dt);
    }

    for (const c of this.cards) {
      if (c.wobbleT > 0) c.wobbleT = Math.max(0, c.wobbleT - dt);
      if (c.celebrateT > 0) c.celebrateT = Math.max(0, c.celebrateT - dt);
      if (c.feedbackTimer > 0) c.feedbackTimer = Math.max(0, c.feedbackTimer - dt);
    }

    // Repeat prompt after gentle naming of non-target face (wait for speech to finish)
    if (this.repeatPromptTimer > 0 && !this.locked) {
      this.repeatPromptTimer -= dt;
      if (this.repeatPromptTimer <= 0 && !this.audio.isSpeaking()) {
        this.repeatPromptTimer = 0;
        this.speakCurrentPrompt();
      } else if (this.repeatPromptTimer <= 0) {
        this.repeatPromptTimer = 0.01;
      }
    }

    // Gentle idle hint after ~8 seconds of inactivity on emotion/story rounds
    if (!this.locked && !this.hintActive && this.currentRound.mode !== 'help') {
      this.idleTimer += dt;
      if (this.idleTimer >= 8.0) {
        this.hintActive = true;
      }
    }

    // Advance after celebration pause and spoken feedback completes
    if (this.locked && this.advanceTimer > 0) {
      this.advanceTimer -= dt;
      if (this.advanceTimer <= 0) {
        if (this.audio.isSpeaking()) {
          this.advanceTimer = 0.01;
        } else {
          this.advanceTimer = 0;
          if (this.currentRound.isSetEnd) {
            this.callbacks.onMilestoneComplete(
              this.currentRound.offscreenPrompt || RASA_OFFSCREEN_PROMPT
            );
          } else {
            this.nextRound();
          }
        }
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawPromptBanner(ctx, time);

    for (const card of this.cards) {
      const isHintTarget =
        this.hintActive &&
        !this.locked &&
        !card.isHelp &&
        card.kind === this.currentRound.targetEmotion;
      this.drawCard(ctx, card, time, isHintTarget);
    }

    // Affirmation toast for Stage 4 kind responses
    if (this.affirmBannerTimer > 0 && this.affirmBannerText) {
      this.drawAffirmBanner(ctx);
    }
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const compact = this.isCompactPhone;
    const pulse =
      this.promptPulseT > 0
        ? 1 + Math.sin(this.promptPulseT * Math.PI * 4) * 0.025
        : 1;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);
    const hw = r.w / 2;
    const hh = r.h / 2;

    // Soft shadow
    drawRoundRect(ctx, -hw, -hh + 5, r.w, r.h, 24);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.14)';
    ctx.fill();

    // Warm cream speech card
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, 24);
    ctx.fillStyle = 'rgba(255, 253, 245, 0.96)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#F7C97E';
    ctx.stroke();

    // Left speaker icon button inside banner (tap to replay!)
    const spkR = compact ? 16 : 20;
    const spkX = -hw + spkR + (compact ? 12 : 16);
    ctx.beginPath();
    ctx.arc(spkX, 0, spkR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFE8B6';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#F4A926';
    ctx.stroke();

    // Speaker glyph
    const s = spkR * 0.44;
    ctx.fillStyle = '#5C3D1E';
    ctx.beginPath();
    ctx.moveTo(spkX - s * 0.9, -s * 0.45);
    ctx.lineTo(spkX - s * 0.3, -s * 0.45);
    ctx.lineTo(spkX + s * 0.25, -s * 0.9);
    ctx.lineTo(spkX + s * 0.25, s * 0.9);
    ctx.lineTo(spkX - s * 0.3, s * 0.45);
    ctx.lineTo(spkX - s * 0.9, s * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#5C3D1E';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spkX + s * 0.35, 0, s * 0.55, -0.65, 0.65);
    ctx.stroke();

    // Optional context badge on right side for Stage 4 ("Rani sedih" / "Sari takut")
    let rightReserved = compact ? 16 : 22;
    if (this.currentRound.storyContextEmotion && this.currentRound.storyContextLabel) {
      const ctxEmo = this.currentRound.storyContextEmotion;
      const emoDef = EMOTION_DEFS[ctxEmo];
      const badgeH = r.h - 14;
      const badgeW = compact ? 106 : 138;
      const bx = hw - badgeW - 10;
      const by = -badgeH / 2;
      rightReserved = badgeW + 20;

      drawRoundRect(ctx, bx, by, badgeW, badgeH, badgeH / 2);
      ctx.fillStyle = emoDef.bgTint;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = emoDef.borderColor;
      ctx.stroke();

      const thumbImg = this.emotionImgs[ctxEmo];
      const thumbSize = badgeH - 6;
      if (thumbImg.complete && thumbImg.naturalWidth > 0) {
        ctx.drawImage(thumbImg, bx + 4, by + 3, thumbSize, thumbSize);
      }

      ctx.font = `400 ${compact ? 12 : 14}px 'LilitaOne', sans-serif`;
      ctx.fillStyle = '#5C3D1E';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        this.currentRound.storyContextLabel,
        bx + thumbSize + 6,
        1,
        badgeW - thumbSize - 12
      );
    }

    // Prompt text (auto-wrapped cleanly)
    const leftEdge = spkX + spkR + 12;
    const textAreaW = hw - rightReserved - leftEdge;
    const textCenterX = leftEdge + textAreaW / 2;

    const isStory = this.currentRound.mode === 'story';
    const fontSize = compact
      ? isStory
        ? 15
        : 19
      : isStory
      ? 21
      : 26;
    ctx.font = `400 ${fontSize}px ${isStory ? "'VarelaRound', sans-serif" : "'LilitaOne', sans-serif"}`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lines = wrapTextLines(ctx, this.currentRound.promptText, Math.max(120, textAreaW));
    const lineHeight = fontSize * 1.22;
    const totalTextH = lines.length * lineHeight;
    const startY = -totalTextH / 2 + lineHeight / 2;

    lines.forEach((line, idx) => {
      ctx.fillText(line, textCenterX, startY + idx * lineHeight + 1, textAreaW);
    });

    // Subtle animated wave sparkle next to speaker when pulsing
    if (this.promptPulseT > 0) {
      const waveAlpha = Math.min(1, this.promptPulseT * 2);
      ctx.globalAlpha = waveAlpha;
      ctx.strokeStyle = '#F4A926';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(spkX, 0, spkR + 4 + Math.sin(time * 16) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawCard(
    ctx: CanvasRenderingContext2D,
    card: RasaCard,
    time: number,
    isHintTarget: boolean
  ): void {
    const r = card.rect;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;

    const wobbleRot =
      card.wobbleT > 0
        ? Math.sin(card.wobbleT * Math.PI * 9) * 0.08 * (card.wobbleT / 0.55)
        : 0;
    const celebrateBounce =
      card.celebrateT > 0
        ? -Math.abs(Math.sin(card.celebrateT * Math.PI * 4)) * 14
        : 0;
    const hintPulse = isHintTarget ? 1 + Math.sin(time * 5.2) * 0.038 : 1;
    const pressScale = card.pressed ? 0.95 : card.celebrateT > 0 ? 1.05 : 1;
    const totalScale = pressScale * hintPulse;

    ctx.save();
    ctx.translate(cx, cy + celebrateBounce);
    ctx.rotate(wobbleRot);
    ctx.scale(totalScale, totalScale);

    const hw = r.w / 2;
    const hh = r.h / 2;
    const radius = Math.min(32, r.w * 0.14);

    // Gentle golden halo when hint is active or celebrating
    if (isHintTarget || card.celebrateT > 0) {
      ctx.save();
      const glowAlpha = card.celebrateT > 0 ? 0.45 : 0.25 + 0.18 * Math.sin(time * 5.2);
      drawRoundRect(ctx, -hw - 8, -hh - 8, r.w + 16, r.h + 16, radius + 6);
      ctx.fillStyle = `rgba(255, 209, 102, ${glowAlpha.toFixed(2)})`;
      ctx.fill();
      ctx.restore();
    }

    // 3D chunky base shadow
    drawRoundRect(ctx, -hw, -hh + (card.pressed ? 3 : 8), r.w, r.h, radius);
    ctx.fillStyle = card.borderColor;
    ctx.fill();

    // Card surface
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, radius);
    ctx.fillStyle = card.bgTint;
    ctx.fill();
    ctx.lineWidth = isHintTarget || card.celebrateT > 0 ? 5.5 : 4;
    ctx.strokeStyle = isHintTarget || card.celebrateT > 0 ? '#FFD166' : '#FFFFFF';
    ctx.stroke();

    // Inner bright highlight ring
    drawRoundRect(ctx, -hw + 5, -hh + 5, r.w - 10, r.h - 10, Math.max(8, radius - 5));
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.stroke();

    // Draw animated Tarsi emotion or static Kind Response illustration
    const labelH = this.isCompactPhone ? 34 : 44;
    const imgAvailH = r.h - labelH - 22;
    const imgAvailW = r.w - 22;
    const imgSize = Math.min(imgAvailW, imgAvailH);
    const imgY = -hh + 12 + (imgAvailH - imgSize) / 2;

    if (card.isHelp) {
      const img = this.helpImgs[card.kind as HelpActionKind];
      if (img && img.complete && img.naturalWidth > 0) {
        const idleBob = Math.sin(time * 2.4 + cx * 0.01) * 2.5;
        ctx.drawImage(img, -imgSize / 2, imgY + idleBob, imgSize, imgSize);
      }
    } else {
      const emotion = card.kind as EmotionKind;
      const phaseOffset = cx * 0.004;
      this.drawAnimatedEmotion(
        ctx,
        emotion,
        0,
        imgY + imgSize / 2,
        imgSize,
        time,
        phaseOffset,
        true
      );
    }

    // Chunky label pill at bottom of card
    const pillH = this.isCompactPhone ? 30 : 38;
    const pillW = Math.min(r.w - 24, Math.max(112, r.w * 0.76));
    const pillY = hh - pillH - (this.isCompactPhone ? 10 : 14);

    drawRoundRect(ctx, -pillW / 2, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = card.accentColor;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    const labelFont = this.isCompactPhone
      ? card.isHelp
        ? 14
        : 17
      : card.isHelp
      ? 18
      : 22;
    ctx.font = `400 ${labelFont}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.label, 0, pillY + pillH / 2 + 1, pillW - 16);

    // Floating sparkle star in top-right corner when hint is active
    if (isHintTarget) {
      const sx = hw - 22;
      const sy = -hh + 22 + Math.sin(time * 6) * 4;
      drawStar(ctx, sx, sy, 15, 7, time * 1.4);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#E89B1E';
      ctx.stroke();
    }

    // Gentle feedback caption bubble on the card ("Ini wajah sedih." / "Senang! Hebat!")
    if (card.feedbackTimer > 0 && card.feedbackCaption) {
      const alpha = Math.min(1, card.feedbackTimer * 2.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      const capFont = this.isCompactPhone ? 14 : 18;
      ctx.font = `400 ${capFont}px 'LilitaOne', sans-serif`;
      const tw = ctx.measureText(card.feedbackCaption).width;
      const bw = Math.min(r.w - 12, tw + 26);
      const bh = capFont + 16;
      const by = -hh + 10;

      drawRoundRect(ctx, -bw / 2, by, bw, bh, bh / 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = card.accentColor;
      ctx.stroke();

      ctx.fillStyle = '#4A321F';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(card.feedbackCaption, 0, by + bh / 2 + 1, bw - 16);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawAffirmBanner(ctx: CanvasRenderingContext2D): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const alpha = Math.min(1, this.affirmBannerTimer * 2.2);

    ctx.save();
    ctx.globalAlpha = alpha;
    const fontSize = this.isCompactPhone ? 16 : 22;
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    const maxW = Math.min(w - 32, 620);
    const tw = Math.min(maxW - 36, ctx.measureText(this.affirmBannerText).width);
    const bw = tw + 44;
    const bh = fontSize + 24;
    const bx = (w - bw) / 2;
    const by = h - bh - (this.isCompactPhone ? 12 : 22);

    drawRoundRect(ctx, bx, by + 4, bw, bh, bh / 2);
    ctx.fillStyle = 'rgba(43, 147, 72, 0.25)';
    ctx.fill();

    drawRoundRect(ctx, bx, by, bw, bh, bh / 2);
    ctx.fillStyle = '#52C488';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.affirmBannerText, w / 2, by + bh / 2 + 1, bw - 24);
    ctx.restore();
  }
}
