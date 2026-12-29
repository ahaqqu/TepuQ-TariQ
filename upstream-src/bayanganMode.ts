import type { GameAudio } from './audio';
import {
  BAYANGAN_DEFS,
  BAYANGAN_OFFSCREEN_PROMPT,
  getBayanganRoundConfig,
  getBayanganSetBounds,
} from './bayanganData';
import { getChildName, getDeviceSpeechEnabled } from './childProfile';
import type {
  BayanganKind,
  BayanganRoundConfig,
  BayanganStateSnapshot,
  Rect,
} from './types';

interface BayanganChoiceItem {
  id: string;
  kind: BayanganKind;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  returnT: number;
  flyT: number;
  cardW: number;
  cardH: number;
  scale: number;
  rotation: number;
  state: 'tray' | 'dragging' | 'returning' | 'flying_to_target' | 'matched';
  wobbleT: number;
}

type PendingStep = {
  delay: number;
  action: () => void;
};

export interface BayanganCallbacks {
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

export class BayanganMode {
  private audio: GameAudio;
  private callbacks: BayanganCallbacks;

  private spriteImgs: Partial<Record<BayanganKind, HTMLImageElement>> = {};
  private silhouetteCanvases: Partial<Record<BayanganKind, HTMLCanvasElement>> = {};

  private roundIndex = 0;
  private currentRound: BayanganRoundConfig = getBayanganRoundConfig(0);
  private choices: BayanganChoiceItem[] = [];

  private promptRect: Rect = { x: 0, y: 0, w: 420, h: 64 };
  private stageRect: Rect = { x: 0, y: 0, w: 460, h: 280 };
  private trayRect: Rect = { x: 0, y: 0, w: 720, h: 200 };
  private targetX = 0;
  private targetY = 0;
  private targetSize = 180;

  private bannerText = 'Cocokkan bayangannya!';
  private promptPulseT = 0;
  private feedbackText = '';
  private feedbackColor = '#5C3D1E';
  private feedbackTimer = 0;

  // Match reveal animation state
  private matched = false;
  private revealT = 0;
  private soundBadgeText = '';
  private soundBadgeT = 0;
  private stageHoverGlow = 0;

  // Forgiving drag + tap state
  private activePointerId: number | null = null;
  private activeItem: BayanganChoiceItem | null = null;
  private isSlideGrabbing = false;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private pointerMovedDist = 0;
  private dragOffsetY = 0;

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

  constructor(audio: GameAudio, callbacks: BayanganCallbacks) {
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

  private ensureRoundSpritesLoaded(): void {
    const kinds = new Set<BayanganKind>([
      this.currentRound.target,
      ...this.currentRound.choices,
    ]);
    for (const kind of kinds) {
      if (!this.spriteImgs[kind]) {
        this.spriteImgs[kind] = this.loadImage(BAYANGAN_DEFS[kind].spritePath);
      }
    }
  }

  private getSilhouetteCanvas(kind: BayanganKind): HTMLCanvasElement | null {
    const cached = this.silhouetteCanvases[kind];
    if (cached) return cached;
    const img = this.spriteImgs[kind];
    if (!img || !img.complete || img.naturalWidth === 0) return null;

    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const cctx = c.getContext('2d');
    if (!cctx) return null;

    cctx.clearRect(0, 0, 256, 256);
    cctx.drawImage(img, 0, 0, 256, 256);
    cctx.globalCompositeOperation = 'source-in';
    cctx.fillStyle = '#2F3A52';
    cctx.fillRect(0, 0, 256, 256);
    cctx.globalCompositeOperation = 'source-over';

    this.silhouetteCanvases[kind] = c;
    return c;
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getProgressInSet(): { completed: number; total: number } {
    const bounds = getBayanganSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.matched ? 1 : 0),
      total: bounds.totalInSet,
    };
  }

  public getState(): BayanganStateSnapshot {
    const bounds = getBayanganSetBounds(this.roundIndex);
    return {
      roundIndex: this.roundIndex,
      target: this.currentRound.target,
      choices: this.currentRound.choices.slice(),
      matched: this.matched,
      completedInSet: bounds.posInSet + (this.matched ? 1 : 0),
      totalInSet: bounds.totalInSet,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
      draggingKind: this.activeItem ? this.activeItem.kind : null,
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
    this.currentRound = getBayanganRoundConfig(this.roundIndex);
    this.ensureRoundSpritesLoaded();

    this.matched = false;
    this.revealT = 0;
    this.soundBadgeText = '';
    this.soundBadgeT = 0;
    this.stageHoverGlow = 0;
    this.activePointerId = null;
    this.activeItem = null;
    this.isSlideGrabbing = false;
    this.pointerMovedDist = 0;
    this.idleTimer = 0;
    this.hintActive = false;
    this.locked = false;
    this.feedbackTimer = 0;
    this.clearPending();

    this.bannerText = 'Cocokkan bayangannya!';
    this.promptPulseT = 0.65;

    // Preload round voiceovers
    const voiceKeys = new Set<string>(['vo_bayangan_intro', 'vo_bayangan_celebrate']);
    const targetDef = BAYANGAN_DEFS[this.currentRound.target];
    voiceKeys.add(targetDef.winVoiceKey);
    for (const kind of this.currentRound.choices) {
      voiceKeys.add(BAYANGAN_DEFS[kind].nameVoiceKey);
      voiceKeys.add(BAYANGAN_DEFS[kind].winVoiceKey);
    }
    this.audio.preloadVoiceKeys([...voiceKeys]);

    this.choices = this.currentRound.choices.map((kind, i) => ({
      id: `bayangan_${this.roundIndex}_${i}`,
      kind,
      homeX: 0,
      homeY: 0,
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      returnT: 1,
      flyT: 0,
      cardW: 160,
      cardH: 150,
      scale: 1,
      rotation: 0,
      state: 'tray',
      wobbleT: 0,
    }));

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
    this.bannerText = 'Cocokkan bayangannya!';
    this.promptPulseT = 0.65;
    this.idleTimer = 0;
    this.audio.playVoice('vo_bayangan_intro', 'Ayo cocokkan gambarnya dengan bayangannya!');
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 14 : Math.max(24, w * 0.04);

    // 1. Top Prompt Banner
    const promptH = compact ? 50 : 64;
    const promptW = Math.min(w - sidePad * 2, compact ? 400 : 560);
    const promptY = this.hudBottom + (compact ? 2 : 6);
    this.promptRect = {
      x: (w - promptW) / 2,
      y: promptY,
      w: promptW,
      h: promptH,
    };

    const contentTop = this.promptRect.y + this.promptRect.h + (compact ? 10 : 16);
    const bottomPad = compact ? 14 : 24;
    const availH = Math.max(200, h - contentTop - bottomPad);
    const availW = Math.max(280, w - sidePad * 2);

    // 2. Silhouette Stage (Upper Zone) & Choices Tray (Lower Zone)
    const gap = compact ? 12 : 18;
    const stageH = Math.min(
      this.isPortrait ? availH * 0.48 : availH * 0.52,
      compact ? 220 : 300
    );
    const stageW = Math.min(availW, compact ? 380 : 660);
    this.stageRect = {
      x: (w - stageW) / 2,
      y: contentTop,
      w: stageW,
      h: stageH,
    };

    this.targetX = this.stageRect.x + this.stageRect.w / 2;
    this.targetY = this.stageRect.y + this.stageRect.h * 0.5;
    this.targetSize = Math.min(this.stageRect.w * 0.52, this.stageRect.h * 0.78);

    const trayY = this.stageRect.y + this.stageRect.h + gap;
    const trayH = Math.max(130, contentTop + availH - trayY);
    const trayW = Math.min(availW, 920);
    this.trayRect = {
      x: (w - trayW) / 2,
      y: trayY,
      w: trayW,
      h: trayH,
    };

    const count = this.choices.length;
    if (count === 0) return;

    const padX = compact ? 12 : 24;
    const padY = compact ? 10 : 16;
    const innerW = Math.max(160, this.trayRect.w - padX * 2);
    const innerH = Math.max(96, this.trayRect.h - padY * 2);
    const cardGap = compact ? 10 : 22;

    const cardW = Math.min(
      (innerW - cardGap * (count - 1)) / count,
      count === 2 ? 250 : 220
    );
    const cardH = Math.min(innerH, compact ? 148 : 190);
    const totalRowW = cardW * count + cardGap * (count - 1);
    const startX = this.trayRect.x + (this.trayRect.w - totalRowW) / 2;
    const cy = this.trayRect.y + this.trayRect.h / 2;

    this.choices.forEach((item, i) => {
      const hx = startX + i * (cardW + cardGap) + cardW / 2;
      item.homeX = hx;
      item.homeY = cy;
      item.cardW = cardW;
      item.cardH = cardH;
      if (item.state === 'tray') {
        item.x = hx;
        item.y = cy;
      } else if (item.state === 'returning') {
        item.startX = item.x;
        item.startY = item.y;
      }
    });
  }

  private findChoiceAt(x: number, y: number): BayanganChoiceItem | null {
    for (const item of this.choices) {
      if (item.state !== 'tray' && item.state !== 'returning') continue;
      const r: Rect = {
        x: item.x - item.cardW / 2,
        y: item.y - item.cardH / 2,
        w: item.cardW,
        h: item.cardH,
      };
      if (hitRect(x, y, r, 10)) {
        return item;
      }
    }
    return null;
  }

  private grabChoice(
    item: BayanganChoiceItem,
    pointerId: number,
    x: number,
    y: number,
    isTouch: boolean
  ): void {
    this.activePointerId = pointerId;
    this.activeItem = item;
    this.isSlideGrabbing = false;
    this.pointerDownX = x;
    this.pointerDownY = y;
    this.pointerMovedDist = 0;
    this.idleTimer = 0;
    this.hintActive = false;

    item.state = 'dragging';
    item.wobbleT = 0;
    item.rotation = 0;
    this.dragOffsetY = isTouch ? -Math.min(36, item.cardH * 0.24) : 0;
    item.x = x;
    item.y = y + this.dragOffsetY;

    this.audio.playSfx('sfx_pickup', { volume: 0.85, jitter: 0.05 });
  }

  public onPointerDown(pointerId: number, x: number, y: number, isTouch = false): void {
    if (hitRect(x, y, this.promptRect, 10)) {
      if (!this.locked) {
        this.audio.playSfx('sfx_click');
        this.speakTargetPrompt();
      }
      return;
    }

    if (this.locked) return;
    if (this.activePointerId !== null) return;

    const candidate = this.findChoiceAt(x, y);
    if (candidate) {
      this.grabChoice(candidate, pointerId, x, y, isTouch);
      return;
    }

    // Tapping silhouette stage gives a playful hint sound/prompt
    if (hitRect(x, y, this.stageRect, 6)) {
      this.audio.playSfx('sfx_click');
      this.speakTargetPrompt();
      return;
    }

    // Slide-to-grab support
    this.activePointerId = pointerId;
    this.isSlideGrabbing = true;
    this.pointerDownX = x;
    this.pointerDownY = y;
    this.pointerMovedDist = 0;
  }

  public onPointerMove(pointerId: number, x: number, y: number, isTouch = false): void {
    if (this.locked) return;
    if (this.activePointerId !== pointerId) return;

    if (this.isSlideGrabbing && !this.activeItem) {
      const candidate = this.findChoiceAt(x, y);
      if (candidate) {
        this.grabChoice(candidate, pointerId, x, y, isTouch);
      }
      return;
    }

    if (this.activeItem) {
      this.pointerMovedDist = Math.max(
        this.pointerMovedDist,
        Math.hypot(x - this.pointerDownX, y - this.pointerDownY)
      );
      this.activeItem.x = x;
      this.activeItem.y = y + this.dragOffsetY;
      this.idleTimer = 0;
    }
  }

  public onPointerUp(pointerId: number, _x: number, _y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;
    this.isSlideGrabbing = false;

    if (!this.activeItem) return;
    const item = this.activeItem;
    this.activeItem = null;

    const isTap = this.pointerMovedDist < 18;
    const droppedOnStage =
      hitRect(item.x, item.y, this.stageRect, 28) ||
      Math.hypot(item.x - this.targetX, item.y - this.targetY) <= this.targetSize * 0.95;

    if (isTap) {
      // Tap-to-match forgiving shortcut
      if (item.kind === this.currentRound.target) {
        item.state = 'flying_to_target';
        item.startX = item.x;
        item.startY = item.y;
        item.flyT = 0;
        this.locked = true;
      } else {
        this.bounceChoiceHome(item, true);
      }
      return;
    }

    if (droppedOnStage) {
      if (item.kind === this.currentRound.target) {
        this.completeMatch(item);
      } else {
        this.bounceChoiceHome(item, true);
      }
    } else {
      this.bounceChoiceHome(item, false);
    }
  }

  private completeMatch(item: BayanganChoiceItem): void {
    const def = BAYANGAN_DEFS[item.kind];
    item.state = 'matched';
    item.x = this.targetX;
    item.y = this.targetY;

    this.matched = true;
    this.locked = true;
    this.revealT = 0.001;
    this.idleTimer = 0;
    this.hintActive = false;

    this.bannerText = def.winText;
    this.promptPulseT = 0.85;
    this.soundBadgeText = def.onomatopoeia;
    this.soundBadgeT = 2.6;
    this.feedbackTimer = 0;

    this.audio.playSfx('sfx_snap', { volume: 0.9, jitter: 0.04 });
    this.audio.playSoundEffect(def.sfxKey, { volume: 1.0 });
    this.callbacks.onReward(this.targetX, this.targetY, def.accentColor);

    const useDeviceSpeech = getDeviceSpeechEnabled();
    const childName = getChildName();
    this.schedule(0.85, () => {
      this.audio.playSfx('sfx_star', { volume: 0.85 });
      this.audio.playPersonalizedVoice(
        def.winVoiceKey,
        `${def.winText} Pintar, ${childName}!`,
        useDeviceSpeech
      );
    });

    this.advanceTimer = 3.1;
  }

  private bounceChoiceHome(item: BayanganChoiceItem, wrongChoice: boolean): void {
    item.state = 'returning';
    item.startX = item.x;
    item.startY = item.y;
    item.returnT = 0;
    item.wobbleT = wrongChoice ? 0.52 : 0;

    if (wrongChoice) {
      const def = BAYANGAN_DEFS[item.kind];
      this.feedbackText = def.nameText;
      this.feedbackColor = def.accentColor;
      this.feedbackTimer = 1.9;
      this.audio.playSfx('sfx_wobble', { volume: 0.72 });
      this.audio.playVoice(def.nameVoiceKey, def.nameText);
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
    }
    if (this.soundBadgeT > 0) {
      this.soundBadgeT = Math.max(0, this.soundBadgeT - dt);
    }
    if (this.matched) {
      this.revealT += dt;
    }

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

    // Auto-advance after match animation & voiceover
    if (this.advanceTimer > 0) {
      this.advanceTimer -= dt;
      if (this.advanceTimer <= 0 && !this.audio.isSpeaking()) {
        this.advanceTimer = 0;
        if (this.currentRound.isSetEnd) {
          this.callbacks.onMilestoneComplete(
            this.currentRound.offscreenPrompt || BAYANGAN_OFFSCREEN_PROMPT
          );
        } else {
          this.nextRound();
        }
        return;
      } else if (this.advanceTimer <= 0) {
        this.advanceTimer = 0.25;
      }
    }

    // Idle helper (~6.5s)
    if (!this.locked && !this.activeItem) {
      this.idleTimer += dt;
      if (!this.hintActive && this.idleTimer >= 6.5) {
        this.hintActive = true;
      }
    }

    // Stage hover highlight
    let targetHover = 0;
    if (this.activeItem) {
      if (
        hitRect(this.activeItem.x, this.activeItem.y, this.stageRect, 24) ||
        Math.hypot(this.activeItem.x - this.targetX, this.activeItem.y - this.targetY) <=
          this.targetSize
      ) {
        targetHover = 1;
      }
    }
    this.stageHoverGlow += (targetHover - this.stageHoverGlow) * Math.min(1, dt * 12);

    // Update choice items
    for (const item of this.choices) {
      const targetScale = item.state === 'dragging' ? 1.12 : 1.0;
      item.scale += (targetScale - item.scale) * Math.min(1, dt * 14);

      if (item.state === 'returning') {
        item.returnT = Math.min(1, item.returnT + dt * 3.8);
        const ease = 1 - Math.pow(1 - item.returnT, 3);
        item.x = item.startX + (item.homeX - item.startX) * ease;
        item.y = item.startY + (item.homeY - item.startY) * ease;
        if (item.returnT >= 1) {
          item.state = 'tray';
          item.x = item.homeX;
          item.y = item.homeY;
        }
      } else if (item.state === 'flying_to_target') {
        item.flyT = Math.min(1, item.flyT + dt * 4.5);
        const ease = 1 - Math.pow(1 - item.flyT, 3);
        item.x = item.startX + (this.targetX - item.startX) * ease;
        item.y = item.startY + (this.targetY - item.startY) * ease;
        if (item.flyT >= 1) {
          this.completeMatch(item);
        }
      }

      if (item.wobbleT > 0) {
        item.wobbleT = Math.max(0, item.wobbleT - dt);
        item.rotation = Math.sin(item.wobbleT * 28) * 0.2 * (item.wobbleT / 0.52);
      } else {
        item.rotation *= Math.max(0, 1 - dt * 12);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawPromptBanner(ctx, time);
    this.drawSilhouetteStage(ctx, time);
    this.drawChoicesTray(ctx, time);
    if (this.hintActive && !this.locked && !this.activeItem) {
      this.drawIdleGuide(ctx, time);
    }
    // Draw actively dragged or flying choice on top
    for (const item of this.choices) {
      if (item === this.activeItem || item.state === 'flying_to_target') {
        this.drawChoiceCard(ctx, item, time, true);
      }
    }
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const targetDef = BAYANGAN_DEFS[this.currentRound.target];
    const pulse = this.promptPulseT > 0 ? 1 + Math.sin(this.promptPulseT * Math.PI * 3) * 0.03 : 1;
    const displayText =
      this.feedbackTimer > 0 && this.feedbackText ? this.feedbackText : this.bannerText;
    const borderColor =
      this.feedbackTimer > 0 ? this.feedbackColor : this.matched ? targetDef.accentColor : '#6C5CE7';

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);

    drawRoundRect(ctx, -r.w / 2, -r.h / 2 + 4, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(108, 92, 231, 0.16)';
    ctx.fill();

    drawRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, r.h / 2);
    ctx.fillStyle = '#FFFDF7';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    const fontSize = this.isCompactPhone ? 18 : 25;
    ctx.font = `400 ${fontSize}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayText, -6, 1, r.w - 56);

    // Speaker waves cue
    const spkX = r.w / 2 - 24;
    ctx.strokeStyle = borderColor;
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

  private drawSilhouetteStage(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.stageRect;
    const def = BAYANGAN_DEFS[this.currentRound.target];
    const compact = this.isCompactPhone;

    ctx.save();
    // Stage shadow
    drawRoundRect(ctx, r.x, r.y + 6, r.w, r.h, 30);
    ctx.fillStyle = 'rgba(90, 74, 130, 0.16)';
    ctx.fill();

    // Stage card background
    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 30);
    const bgGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (this.matched) {
      bgGrad.addColorStop(0, '#FFFDF7');
      bgGrad.addColorStop(1, def.bgTint);
    } else {
      bgGrad.addColorStop(0, '#FFFDF9');
      bgGrad.addColorStop(1, '#F1ECFF');
    }
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.lineWidth = this.stageHoverGlow > 0.2 || this.matched ? 5 : 4;
    ctx.strokeStyle = this.matched
      ? def.accentColor
      : this.stageHoverGlow > 0.2
      ? '#6C5CE7'
      : '#C8BBF5';
    ctx.stroke();

    // Clip animated motion inside the stage card
    drawRoundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 26);
    ctx.clip();

    // Soft spotlight circle behind silhouette
    const spotR = this.targetSize * 0.64;
    const spotGrad = ctx.createRadialGradient(
      this.targetX,
      this.targetY,
      10,
      this.targetX,
      this.targetY,
      spotR
    );
    if (this.matched) {
      spotGrad.addColorStop(0, 'rgba(255, 224, 130, 0.5)');
      spotGrad.addColorStop(1, 'rgba(255, 224, 130, 0)');
    } else {
      spotGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      spotGrad.addColorStop(1, 'rgba(197, 179, 251, 0.08)');
    }
    ctx.fillStyle = spotGrad;
    ctx.beginPath();
    ctx.arc(this.targetX, this.targetY, spotR, 0, Math.PI * 2);
    ctx.fill();

    if (!this.matched) {
      // Dashed drop-zone ring
      const ringPulse = 1 + Math.sin(time * 3.2) * 0.025 + this.stageHoverGlow * 0.05;
      ctx.save();
      ctx.translate(this.targetX, this.targetY);
      ctx.scale(ringPulse, ringPulse);
      ctx.beginPath();
      ctx.arc(0, 0, this.targetSize * 0.52, 0, Math.PI * 2);
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = this.stageHoverGlow > 0.2 ? '#6C5CE7' : 'rgba(108, 92, 231, 0.35)';
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw dark silhouette of the target sprite
      const sil = this.getSilhouetteCanvas(this.currentRound.target);
      if (sil) {
        const s = this.targetSize;
        ctx.drawImage(sil, -s / 2, -s / 2, s, s);
      }

      // Friendly floating "?" badge
      const qx = this.targetSize * 0.42;
      const qy = -this.targetSize * 0.34 + Math.sin(time * 4) * 4;
      ctx.beginPath();
      ctx.arc(qx, qy, compact ? 16 : 20, 0, Math.PI * 2);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#E09F1F';
      ctx.stroke();
      ctx.font = `400 ${compact ? 18 : 22}px LilitaOne, sans-serif`;
      ctx.fillStyle = '#5C3D1E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', qx, qy + 1);
      ctx.restore();
    } else {
      // Matched! Reveal full colorful picture with tailored playful motion!
      const t = this.revealT;
      let ox = 0;
      let oy = 0;
      let rot = 0;
      let sx = 1;
      let sy = 1;

      if (def.motionKind === 'hop') {
        const hop = Math.abs(Math.sin(t * 7.2));
        oy = -hop * (compact ? 22 : 34);
        rot = Math.sin(t * 7.2) * 0.1;
        sx = 1 + (1 - hop) * 0.08;
        sy = 1 - (1 - hop) * 0.07;
      } else if (def.motionKind === 'drive') {
        // Drive smoothly across the stage and loop back into view
        const sweep = Math.sin(t * 2.4) * (r.w * 0.24);
        ox = sweep;
        oy = Math.abs(Math.sin(t * 14)) * -6;
        rot = Math.cos(t * 2.4) * 0.04;
        // Subtle road line
        ctx.strokeStyle = 'rgba(130, 110, 90, 0.28)';
        ctx.lineWidth = 4;
        ctx.setLineDash([14, 12]);
        ctx.beginPath();
        ctx.moveTo(r.x + 24, this.targetY + this.targetSize * 0.42);
        ctx.lineTo(r.x + r.w - 24, this.targetY + this.targetSize * 0.42);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (def.motionKind === 'fly') {
        // Swoop and bank across the sky
        ox = Math.sin(t * 2.3) * (r.w * 0.26);
        oy = Math.sin(t * 4.6) * (compact ? 16 : 24) - 8;
        rot = Math.cos(t * 2.3) * 0.14;
        // Cute fluffy clouds
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        for (let i = 0; i < 3; i++) {
          const cx = r.x + r.w * (0.2 + i * 0.3) - ((t * 40) % (r.w * 0.3));
          const cy = r.y + 38 + (i % 2) * 28;
          ctx.beginPath();
          ctx.arc(cx, cy, 16, 0, Math.PI * 2);
          ctx.arc(cx + 14, cy - 4, 13, 0, Math.PI * 2);
          ctx.arc(cx - 14, cy - 2, 12, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (def.motionKind === 'sail') {
        // Sail across animated blue waves
        ox = Math.sin(t * 2.0) * (r.w * 0.22);
        oy = Math.sin(t * 4.8) * 8;
        rot = Math.sin(t * 3.6) * 0.09;
        // Animated waves
        const waveY = this.targetY + this.targetSize * 0.36;
        ctx.fillStyle = 'rgba(78, 168, 222, 0.28)';
        ctx.beginPath();
        ctx.moveTo(r.x, r.y + r.h);
        for (let wx = r.x; wx <= r.x + r.w + 20; wx += 18) {
          const wy = waveY + Math.sin(wx * 0.045 + t * 5) * 7;
          ctx.lineTo(wx, wy);
        }
        ctx.lineTo(r.x + r.w, r.y + r.h);
        ctx.closePath();
        ctx.fill();
      }

      const popScale = Math.min(1, 0.65 + t * 2.8);
      const img = this.spriteImgs[this.currentRound.target];
      if (img && img.complete && img.naturalWidth > 0) {
        const s = this.targetSize * 1.06;
        ctx.save();
        ctx.translate(this.targetX + ox, this.targetY + oy);
        ctx.rotate(rot);
        ctx.scale(sx * popScale, sy * popScale);
        ctx.drawImage(img, -s / 2, -s / 2, s, s);
        ctx.restore();
      }

      // Sound onomatopoeia bubble (e.g., "Meong!", "Wuuush!")
      if (this.soundBadgeT > 0 && this.soundBadgeText) {
        const badgePop = Math.min(1, this.revealT * 5);
        const bx = this.targetX + ox + this.targetSize * 0.42;
        const by = this.targetY + oy - this.targetSize * 0.36;
        ctx.save();
        ctx.translate(Math.min(r.x + r.w - 64, Math.max(r.x + 64, bx)), Math.max(r.y + 30, by));
        ctx.scale(badgePop, badgePop);
        const bw = compact ? 108 : 132;
        const bh = compact ? 34 : 42;
        drawRoundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
        ctx.fillStyle = def.accentColor;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.font = `400 ${compact ? 16 : 21}px LilitaOne, sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.soundBadgeText, 0, 1, bw - 14);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawChoicesTray(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.trayRect;

    ctx.save();
    drawRoundRect(ctx, r.x, r.y + 5, r.w, r.h, 28);
    ctx.fillStyle = 'rgba(130, 86, 38, 0.14)';
    ctx.fill();

    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 28);
    const trayGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    trayGrad.addColorStop(0, '#FFF9EC');
    trayGrad.addColorStop(1, '#F9E7C4');
    ctx.fillStyle = trayGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#E6BD82';
    ctx.stroke();
    ctx.restore();

    for (const item of this.choices) {
      if (item === this.activeItem || item.state === 'flying_to_target' || item.state === 'matched') {
        continue;
      }
      this.drawChoiceCard(ctx, item, time, false);
    }
  }

  private drawChoiceCard(
    ctx: CanvasRenderingContext2D,
    item: BayanganChoiceItem,
    time: number,
    isFloating: boolean
  ): void {
    const def = BAYANGAN_DEFS[item.kind];
    const img = this.spriteImgs[item.kind];
    const compact = this.isCompactPhone;
    const isHintTarget =
      this.hintActive && !this.locked && item.kind === this.currentRound.target;
    const hintPulse = isHintTarget ? 1 + Math.sin(time * 6) * 0.06 : 1;
    const totalScale = item.scale * hintPulse;

    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.rotation);
    ctx.scale(totalScale, totalScale);

    const w = item.cardW;
    const h = item.cardH;

    // Shadow
    drawRoundRect(ctx, -w / 2, -h / 2 + (isFloating ? 12 : 5), w, h, 24);
    ctx.fillStyle = isFloating ? 'rgba(80, 56, 28, 0.24)' : 'rgba(120, 82, 38, 0.16)';
    ctx.fill();

    // Card surface
    drawRoundRect(ctx, -w / 2, -h / 2, w, h, 24);
    ctx.fillStyle = def.bgTint;
    ctx.fill();
    ctx.lineWidth = isHintTarget || isFloating ? 5 : 4;
    ctx.strokeStyle = isHintTarget || isFloating ? def.accentColor : def.borderColor;
    ctx.stroke();

    // Sprite
    const labelH = compact ? 26 : 32;
    const imgAreaH = h - labelH - 12;
    const imgSize = Math.min(w * 0.74, imgAreaH * 0.94);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(
        img,
        -imgSize / 2,
        -h / 2 + 6 + (imgAreaH - imgSize) / 2,
        imgSize,
        imgSize
      );
    }

    // Label pill
    const pillW = Math.min(w - 16, compact ? 116 : 148);
    const pillH = compact ? 24 : 28;
    const pillY = h / 2 - pillH - 7;
    drawRoundRect(ctx, -pillW / 2, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = def.accentColor;
    ctx.fill();

    ctx.font = `400 ${compact ? 14 : 17}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.label, 0, pillY + pillH / 2 + 1, pillW - 12);

    ctx.restore();
  }

  private drawIdleGuide(ctx: CanvasRenderingContext2D, time: number): void {
    const targetItem = this.choices.find((c) => c.kind === this.currentRound.target);
    if (!targetItem) return;

    const progress = (time * 0.72) % 1;
    const ease = progress < 0.8 ? progress / 0.8 : 1;
    const gx = targetItem.homeX + (this.targetX - targetItem.homeX) * ease;
    const gy = targetItem.homeY + (this.targetY - targetItem.homeY) * ease;

    ctx.save();
    ctx.strokeStyle = 'rgba(108, 92, 231, 0.55)';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(targetItem.homeX, targetItem.homeY);
    ctx.lineTo(this.targetX, this.targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glowing moving guide dot
    ctx.beginPath();
    ctx.arc(gx, gy, 16, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.92)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#6C5CE7';
    ctx.stroke();
    ctx.restore();
  }
}
