import type { GameAudio } from './audio';
import {
  AKTIVITAS_DEFS,
  AKTIVITAS_OFFSCREEN_PROMPT,
  getAktivitasRoundConfig,
  getAktivitasSetBounds,
} from './aktivitasData';
import { getChildName, getDeviceSpeechEnabled } from './childProfile';
import { drawStar } from './shapes';
import type {
  AktivitasKind,
  AktivitasRoundConfig,
  AktivitasStateSnapshot,
  Rect,
} from './types';

interface AktivitasCard {
  kind: AktivitasKind;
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

export interface AktivitasCallbacks {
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

export class AktivitasMode {
  private audio: GameAudio;
  private callbacks: AktivitasCallbacks;

  private fallbackImgs: Partial<Record<AktivitasKind, HTMLImageElement>> = {};
  private frameImgs: Partial<Record<AktivitasKind, HTMLImageElement[]>> = {};

  private roundIndex = 0;
  private currentRound: AktivitasRoundConfig = getAktivitasRoundConfig(0);
  private cards: AktivitasCard[] = [];

  private promptRect: Rect = { x: 0, y: 0, w: 320, h: 68 };
  private promptPulseT = 0;
  private bannerText = 'Mana yang sedang sikat gigi?';

  private activePointerId: number | null = null;
  private wrongAttempts = 0;
  private idleTimer = 0;
  private hintActive = false;
  private locked = false;
  private celebratingHit = false;
  private advanceTimer = 0;

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(audio: GameAudio, callbacks: AktivitasCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;

    // Eagerly load only the title picker icon to keep initial page-load network queue fast
    this.fallbackImgs.sikat_gigi = this.loadImage(AKTIVITAS_DEFS.sikat_gigi.spritePath);
  }

  private ensureActivityLoaded(kind: AktivitasKind, includeFrames = true): void {
    const def = AKTIVITAS_DEFS[kind];
    if (!this.fallbackImgs[kind]) {
      this.fallbackImgs[kind] = this.loadImage(def.spritePath);
    }
    if (includeFrames && !this.frameImgs[kind]) {
      const anim = def.anim;
      if (anim.framesDir && anim.frameCount > 0) {
        const frames: HTMLImageElement[] = [];
        for (let i = 0; i < anim.frameCount; i++) {
          const num = String(i).padStart(3, '0');
          frames.push(this.loadImage(`${anim.framesDir}/frame_${num}.png`));
        }
        this.frameImgs[kind] = frames;
      }
    }
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  public getPickerMascotImage(): HTMLImageElement {
    this.ensureActivityLoaded('sikat_gigi', false);
    return this.fallbackImgs.sikat_gigi!;
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getState(): AktivitasStateSnapshot {
    const bounds = getAktivitasSetBounds(this.roundIndex);
    return {
      roundIndex: this.roundIndex,
      target: this.currentRound.target,
      choices: [...this.currentRound.choices],
      completedInSet: bounds.posInSet + (this.celebratingHit ? 1 : 0),
      totalInSet: bounds.totalInSet,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
    };
  }

  public getProgressInSet(): { completed: number; total: number } {
    const bounds = getAktivitasSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.celebratingHit ? 1 : 0),
      total: bounds.totalInSet,
    };
  }

  public getCardRects(): Array<{ kind: AktivitasKind; rect: Rect }> {
    return this.cards.map((c) => ({
      kind: c.kind,
      rect: { ...c.rect },
    }));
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
    this.advanceTimer = 0;
  }

  public loadRound(index: number, speakPrompt = true): void {
    this.roundIndex = Math.max(0, Math.floor(index));
    this.currentRound = getAktivitasRoundConfig(this.roundIndex);
    this.activePointerId = null;
    this.wrongAttempts = 0;
    this.idleTimer = 0;
    this.hintActive = false;
    this.locked = false;
    this.celebratingHit = false;
    this.advanceTimer = 0;

    const targetDef = AKTIVITAS_DEFS[this.currentRound.target];
    this.bannerText = targetDef.askText;
    this.promptPulseT = 0.55;

    const roundVoiceKeys: string[] = ['vo_act_celebrate'];
    this.cards = this.currentRound.choices.map((kind) => {
      this.ensureActivityLoaded(kind, true);
      const def = AKTIVITAS_DEFS[kind];
      roundVoiceKeys.push(def.askVoiceKey, def.isVoiceKey, def.winVoiceKey);
      return {
        kind,
        label: def.label,
        accentColor: def.accentColor,
        borderColor: def.borderColor,
        bgTint: def.bgTint,
        rect: { x: 0, y: 0, w: 220, h: 240 },
        pressed: false,
        wobbleT: 0,
        celebrateT: 0,
        feedbackCaption: '',
        feedbackTimer: 0,
      };
    });
    this.audio.preloadVoiceKeys(roundVoiceKeys);

    this.layoutElements();

    if (speakPrompt) {
      this.speakTargetPrompt();
    }
  }

  public nextRound(): void {
    this.loadRound(this.roundIndex + 1, true);
  }

  public speakTargetPrompt(): void {
    if (this.locked) return;
    const targetDef = AKTIVITAS_DEFS[this.currentRound.target];
    this.bannerText = targetDef.askText;
    this.promptPulseT = 0.65;
    this.idleTimer = 0;
    this.audio.playVoice(targetDef.askVoiceKey, targetDef.askText);
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 14 : Math.max(24, w * 0.045);

    const promptH = compact ? 54 : 72;
    const promptW = Math.min(w - sidePad * 2, compact ? 420 : 580);
    const promptY = this.hudBottom + (compact ? 2 : 8);

    this.promptRect = {
      x: (w - promptW) / 2,
      y: promptY,
      w: promptW,
      h: promptH,
    };

    const contentTop = this.promptRect.y + this.promptRect.h + (compact ? 12 : 20);
    const bottomPad = compact ? 14 : 26;
    const availH = Math.max(150, h - contentTop - bottomPad);
    const availW = Math.max(260, w - sidePad * 2);
    const count = this.cards.length;
    if (count === 0) return;

    if (count === 2) {
      if (this.isPortrait && h > w * 1.15) {
        const gap = 16;
        const cardH = Math.min(265, Math.max(125, (availH - gap) / 2));
        const cardW = Math.min(availW, cardH * 1.28, 370);
        const startY = contentTop + (availH - (cardH * 2 + gap)) / 2;
        this.cards.forEach((c, i) => {
          c.rect = {
            x: (w - cardW) / 2,
            y: startY + i * (cardH + gap),
            w: cardW,
            h: cardH,
          };
        });
      } else {
        const gap = compact ? 18 : Math.min(44, w * 0.038);
        const maxCardW = Math.min(360, (availW - gap) / 2);
        const cardH = Math.min(390, availH, maxCardW * 1.18);
        const cardW = Math.min(maxCardW, cardH * 1.06);
        const totalW = cardW * 2 + gap;
        const startX = (w - totalW) / 2;
        const startY = contentTop + (availH - cardH) / 2;
        this.cards.forEach((c, i) => {
          c.rect = {
            x: startX + i * (cardW + gap),
            y: startY,
            w: cardW,
            h: cardH,
          };
        });
      }
      return;
    }

    // 3 cards
    if (this.isPortrait && w < 560) {
      const gap = 14;
      const rowH = Math.min(235, Math.max(115, (availH - gap) / 2));
      const cardW = Math.min(215, (availW - gap) / 2);
      const topStartX = (w - (cardW * 2 + gap)) / 2;
      const startY = contentTop + (availH - (rowH * 2 + gap)) / 2;
      this.cards[0].rect = { x: topStartX, y: startY, w: cardW, h: rowH };
      this.cards[1].rect = { x: topStartX + cardW + gap, y: startY, w: cardW, h: rowH };
      this.cards[2].rect = { x: (w - cardW) / 2, y: startY + rowH + gap, w: cardW, h: rowH };
    } else {
      const gap = compact ? 14 : Math.min(28, w * 0.025);
      const maxCardW = Math.min(295, (availW - gap * 2) / 3);
      const cardH = Math.min(360, availH, maxCardW * 1.24);
      const cardW = Math.min(maxCardW, cardH * 1.04);
      const totalW = cardW * 3 + gap * 2;
      const startX = (w - totalW) / 2;
      const startY = contentTop + (availH - cardH) / 2;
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

  public onPointerDown(pointerId: number, x: number, y: number): void {
    if (hitRect(x, y, this.promptRect, 10)) {
      if (!this.locked) {
        this.audio.playSfx('sfx_click');
        this.speakTargetPrompt();
      }
      return;
    }

    if (this.locked) return;
    if (this.activePointerId !== null) return;

    this.activePointerId = pointerId;
    for (const c of this.cards) {
      c.pressed = hitRect(x, y, c.rect, 10);
    }
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId || this.locked) return;
    for (const c of this.cards) {
      c.pressed = hitRect(x, y, c.rect, 10);
    }
  }

  public onPointerUp(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;

    let chosen: AktivitasCard | null = null;
    for (const c of this.cards) {
      if (hitRect(x, y, c.rect, 10)) {
        chosen = c;
      }
      c.pressed = false;
    }

    if (!chosen || this.locked) return;
    this.handleCardSelection(chosen);
  }

  private handleCardSelection(card: AktivitasCard): void {
    this.idleTimer = 0;
    const def = AKTIVITAS_DEFS[card.kind];
    const cx = card.rect.x + card.rect.w / 2;
    const cy = card.rect.y + card.rect.h / 2;

    if (card.kind === this.currentRound.target) {
      this.locked = true;
      this.celebratingHit = true;
      this.hintActive = false;
      card.celebrateT = 2.0;

      const usePersonalName = getDeviceSpeechEnabled() && this.roundIndex % 2 === 1;
      const winLine = usePersonalName
        ? `${def.label}! Hebat, ${getChildName()}!`
        : def.winText;
      card.feedbackCaption = winLine;
      card.feedbackTimer = 2.0;
      this.bannerText = winLine;
      this.promptPulseT = 0.65;

      this.audio.playSfx('sfx_star', { volume: 0.85 });
      this.audio.playPersonalizedVoice(def.winVoiceKey, winLine, usePersonalName);
      this.callbacks.onReward(cx, cy, def.accentColor);

      this.advanceTimer = 1.9;
    } else {
      // Gentle, non-punitive feedback naming the tapped activity
      this.wrongAttempts += 1;
      card.wobbleT = 0.55;
      card.feedbackCaption = def.isText;
      card.feedbackTimer = 2.2;

      this.audio.playSfx('sfx_wobble', { volume: 0.65 });
      this.audio.playVoice(def.isVoiceKey, def.isText);

      if (this.wrongAttempts >= 2) {
        this.hintActive = true;
      }
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }

    for (const c of this.cards) {
      if (c.wobbleT > 0) c.wobbleT = Math.max(0, c.wobbleT - dt);
      if (c.celebrateT > 0) c.celebrateT = Math.max(0, c.celebrateT - dt);
      if (c.feedbackTimer > 0) c.feedbackTimer = Math.max(0, c.feedbackTimer - dt);
    }

    if (!this.locked) {
      this.idleTimer += dt;
      if (!this.hintActive && this.idleTimer >= 8.5) {
        this.hintActive = true;
      }
    }

    if (this.advanceTimer > 0) {
      this.advanceTimer -= dt;
      if (this.advanceTimer <= 0) {
        if (this.audio.isSpeaking()) {
          this.advanceTimer = 0.01;
        } else {
          this.advanceTimer = 0;
          if (this.currentRound.isSetEnd) {
            this.callbacks.onMilestoneComplete(
              this.currentRound.offscreenPrompt || AKTIVITAS_OFFSCREEN_PROMPT
            );
          } else {
            this.nextRound();
          }
        }
      }
    }
  }

  public drawAnimatedActivity(
    ctx: CanvasRenderingContext2D,
    kind: AktivitasKind,
    cx: number,
    cy: number,
    size: number,
    time: number,
    phaseOffset = 0,
    showAccents = true
  ): void {
    this.ensureActivityLoaded(kind, true);
    const def = AKTIVITAS_DEFS[kind];
    const anim = def.anim;
    const frames = this.frameImgs[kind];
    const fallback = this.fallbackImgs[kind];
    const t = time + phaseOffset;

    // Subtle secondary life motion
    let dx = 0;
    let dy = 0;
    let rot = 0;
    let sx = 1;
    let sy = 1;

    if (kind === 'lompat') {
      const hop = Math.abs(Math.sin(t * 4.2));
      dy = -hop * size * 0.04;
      sy = 1 + hop * 0.025;
      sx = 1 - hop * 0.015;
    } else if (kind === 'lari') {
      dy = -Math.abs(Math.sin(t * 6.5)) * size * 0.022;
      rot = Math.sin(t * 6.5) * 0.022;
    } else if (kind === 'tidur') {
      const breath = Math.sin(t * 1.8);
      sy = 1 + breath * 0.018;
      sx = 1 - breath * 0.01;
    } else if (kind === 'berenang') {
      dx = Math.sin(t * 2.4) * size * 0.018;
      dy = Math.sin(t * 3.4) * size * 0.016;
      rot = Math.sin(t * 2.4) * 0.026;
    } else {
      dy = Math.sin(t * 2.6) * size * 0.01;
    }

    ctx.save();
    ctx.translate(cx + dx, cy + dy);
    ctx.rotate(rot);
    ctx.scale(sx, sy);

    let drewFrame = false;
    if (frames && frames.length > 0) {
      const idx = Math.floor(Math.max(0, t) * anim.fps) % frames.length;
      const frameImg = frames[idx];
      if (frameImg && frameImg.complete && frameImg.naturalWidth > 0) {
        const aspect = frameImg.naturalWidth / frameImg.naturalHeight;
        const drawH = size * anim.scale;
        const drawW = drawH * aspect;
        const originX = anim.origin[0];
        const originY = anim.origin[1];
        const drawX = -drawW * originX;
        const drawY = size * 0.48 - drawH * originY;
        ctx.drawImage(frameImg, drawX, drawY, drawW, drawH);
        drewFrame = true;
      }
    }

    if (!drewFrame && fallback && fallback.complete && fallback.naturalWidth > 0) {
      ctx.drawImage(fallback, -size / 2, -size / 2, size, size);
    }

    ctx.restore();

    if (showAccents) {
      this.drawActivityAccents(ctx, kind, cx, cy, size, t);
    }
  }

  private drawActivityAccents(
    ctx: CanvasRenderingContext2D,
    kind: AktivitasKind,
    cx: number,
    cy: number,
    size: number,
    t: number
  ): void {
    ctx.save();
    ctx.translate(cx, cy);

    if (kind === 'sikat_gigi') {
      // Cute floating soap bubbles
      for (let i = 0; i < 3; i++) {
        const cyc = (t * 0.65 + i * 0.33) % 1;
        const bx = size * (0.28 + i * 0.07) + Math.sin(t * 3 + i) * 3;
        const by = -size * (0.05 + cyc * 0.34);
        const br = size * (0.026 + (i % 2) * 0.014);
        ctx.globalAlpha = (1 - cyc) * 0.85;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = '#D8F5FF';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#3BAFDA';
        ctx.stroke();
      }
    } else if (kind === 'tidur') {
      // Gentle floating Zzz
      ctx.font = `400 ${Math.max(12, size * 0.11)}px 'LilitaOne', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 2; i++) {
        const cyc = (t * 0.48 + i * 0.5) % 1;
        const zx = size * (0.26 + cyc * 0.14);
        const zy = -size * (0.18 + cyc * 0.28);
        ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.85;
        ctx.fillStyle = '#9775FA';
        ctx.fillText(i === 0 ? 'Z' : 'z', zx, zy);
      }
    } else if (kind === 'berenang') {
      // Soft water wave ripples under Tarsi
      ctx.globalAlpha = 0.65;
      ctx.strokeStyle = '#4EA8DE';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      const shift = Math.sin(t * 3.2) * size * 0.04;
      const wy = size * 0.42;
      ctx.beginPath();
      ctx.moveTo(-size * 0.38 + shift, wy);
      ctx.quadraticCurveTo(-size * 0.18 + shift, wy - 6, 0 + shift, wy);
      ctx.quadraticCurveTo(size * 0.18 + shift, wy + 6, size * 0.38 + shift, wy);
      ctx.stroke();
    } else if (kind === 'lari') {
      // Friendly speed lines behind Tarsi
      const pulse = 0.45 + 0.45 * Math.sin(t * 7.5);
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = '#FF9642';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const ly = -size * 0.12 + i * size * 0.18;
        ctx.beginPath();
        ctx.moveTo(-size * 0.46, ly);
        ctx.lineTo(-size * 0.32, ly);
        ctx.stroke();
      }
    } else if (kind === 'lompat' || kind === 'main') {
      const tw = 0.55 + 0.45 * Math.sin(t * 4.5);
      ctx.globalAlpha = tw;
      drawStar(ctx, size * 0.38, -size * 0.36, size * 0.06, size * 0.026, t);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
    }

    ctx.restore();
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawPromptBanner(ctx, time);
    for (let i = 0; i < this.cards.length; i++) {
      this.drawCard(ctx, this.cards[i], time, i * 0.7);
    }
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const compact = this.isCompactPhone;
    const pulse =
      this.promptPulseT > 0
        ? 1 + Math.sin(this.promptPulseT * Math.PI * 4) * 0.026
        : 1;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);
    const hw = r.w / 2;
    const hh = r.h / 2;

    drawRoundRect(ctx, -hw, -hh + 5, r.w, r.h, 26);
    ctx.fillStyle = 'rgba(255, 138, 91, 0.18)';
    ctx.fill();

    drawRoundRect(ctx, -hw, -hh, r.w, r.h, 26);
    ctx.fillStyle = this.celebratingHit
      ? '#EDFAF3'
      : 'rgba(255, 253, 245, 0.96)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = this.celebratingHit ? '#52C488' : '#FF8A5B';
    ctx.stroke();

    // Replay Speaker Button Circle on left
    const spkR = compact ? 18 : 23;
    const spkX = -hw + spkR + (compact ? 12 : 16);

    if (this.promptPulseT > 0) {
      const ripple = (time * 2.4) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - ripple) * 0.65;
      ctx.strokeStyle = '#FF8A5B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(spkX, 0, spkR + 4 + ripple * 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(spkX, 0, spkR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF0E8';
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#FF8A5B';
    ctx.stroke();

    const s = spkR * 0.44;
    ctx.fillStyle = '#D95D39';
    ctx.beginPath();
    ctx.moveTo(spkX - s * 0.9, -s * 0.45);
    ctx.lineTo(spkX - s * 0.3, -s * 0.45);
    ctx.lineTo(spkX + s * 0.25, -s * 0.9);
    ctx.lineTo(spkX + s * 0.25, s * 0.9);
    ctx.lineTo(spkX - s * 0.3, s * 0.45);
    ctx.lineTo(spkX - s * 0.9, s * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#D95D39';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.55, -0.68, 0.68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.92, -0.68, 0.68);
    ctx.stroke();

    // Banner text
    const leftEdge = spkX + spkR + 10;
    const rightEdge = hw - (compact ? 14 : 20);
    const textAreaW = Math.max(100, rightEdge - leftEdge);
    const textCenterX = leftEdge + textAreaW / 2;

    const isLong = this.bannerText.length > 22;
    const fontSize = compact ? (isLong ? 16 : 20) : isLong ? 22 : 27;
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, textCenterX, 1, textAreaW);

    ctx.restore();
  }

  private drawCard(
    ctx: CanvasRenderingContext2D,
    card: AktivitasCard,
    time: number,
    phaseOffset: number
  ): void {
    const r = card.rect;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const hw = r.w / 2;
    const hh = r.h / 2;
    const radius = Math.min(34, r.w * 0.14);
    const isTarget = card.kind === this.currentRound.target;
    const showHint = this.hintActive && isTarget && !this.locked;

    let scale = card.pressed ? 0.95 : 1;
    let offsetY = 0;
    let wobbleRot = 0;

    if (card.celebrateT > 0) {
      offsetY = -Math.abs(Math.sin(time * 9.5)) * 14;
      scale = 1.05 + Math.sin(time * 8) * 0.025;
    } else if (card.wobbleT > 0) {
      wobbleRot = Math.sin(card.wobbleT * Math.PI * 6) * 0.055 * (card.wobbleT / 0.55);
    } else if (showHint) {
      scale = 1 + Math.sin(time * 5) * 0.03;
    }

    ctx.save();
    ctx.translate(cx, cy + offsetY);
    ctx.rotate(wobbleRot);
    ctx.scale(scale, scale);

    // Gentle golden halo for target when hint is active or when celebrating
    if (showHint || card.celebrateT > 0) {
      const glow = 0.55 + Math.sin(time * 6) * 0.25;
      ctx.save();
      ctx.globalAlpha = glow;
      drawRoundRect(ctx, -hw - 8, -hh - 8, r.w + 16, r.h + 16, radius + 6);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.restore();
    }

    // Chunky 3D shadow
    drawRoundRect(ctx, -hw, -hh + 8, r.w, r.h, radius);
    ctx.fillStyle = card.borderColor;
    ctx.fill();

    // Card surface
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, radius);
    ctx.fillStyle = card.bgTint;
    ctx.fill();
    ctx.lineWidth = card.celebrateT > 0 ? 5.5 : 4.5;
    ctx.strokeStyle = card.celebrateT > 0 ? '#FFD166' : '#FFFFFF';
    ctx.stroke();

    // Inner framed stage for animated Tarsi
    const pad = Math.max(8, Math.min(14, r.w * 0.055));
    const labelH = Math.max(30, Math.min(42, r.h * 0.18));
    const stageH = Math.max(64, r.h - labelH - pad * 2.4);
    const stageW = r.w - pad * 2;
    const stageX = -hw + pad;
    const stageY = -hh + pad;

    ctx.save();
    drawRoundRect(ctx, stageX, stageY, stageW, stageH, Math.max(14, radius - 10));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
    ctx.fill();
    ctx.clip();

    const spriteSize = Math.min(stageW * 0.86, stageH * 0.88);
    this.drawAnimatedActivity(
      ctx,
      card.kind,
      0,
      stageY + stageH * 0.52,
      spriteSize,
      time,
      phaseOffset,
      true
    );
    ctx.restore();

    // Friendly Indonesian label pill at bottom of card
    const pillW = Math.min(r.w - pad * 2, 196);
    const pillH = Math.max(28, labelH - 4);
    const pillY = hh - pillH - pad * 0.7;

    drawRoundRect(ctx, -pillW / 2, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = card.celebrateT > 0 ? card.accentColor : '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = card.accentColor;
    ctx.stroke();

    const labelFont = Math.min(22, Math.max(15, pillH * 0.58));
    ctx.font = `400 ${labelFont}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = card.celebrateT > 0 ? '#FFFFFF' : '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.label, 0, pillY + pillH / 2 + 1, pillW - 16);

    // Gentle feedback caption bubble (e.g. "Ini sedang makan.")
    if (card.feedbackTimer > 0 && card.feedbackCaption && card.celebrateT <= 0) {
      const alpha = Math.min(1, card.feedbackTimer * 2);
      ctx.save();
      ctx.globalAlpha = alpha;
      const capFont = Math.min(16, Math.max(13, r.w * 0.068));
      ctx.font = `400 ${capFont}px 'VarelaRound', sans-serif`;
      const tw = ctx.measureText(card.feedbackCaption).width;
      const bw = Math.min(r.w - 16, tw + 24);
      const bh = capFont + 14;
      const by = stageY + 8;
      drawRoundRect(ctx, -bw / 2, by, bw, bh, bh / 2);
      ctx.fillStyle = 'rgba(255, 253, 245, 0.96)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = card.accentColor;
      ctx.stroke();
      ctx.fillStyle = '#4A321F';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(card.feedbackCaption, 0, by + bh / 2 + 0.5, bw - 14);
      ctx.restore();
    }

    // Celebratory mini golden stars around winning card
    if (card.celebrateT > 0) {
      ctx.save();
      drawStar(ctx, -hw + 22, -hh + 22, 16, 7.5, time * 2.2);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      drawStar(ctx, hw - 22, -hh + 22, 14, 6.5, -time * 2.2);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}
