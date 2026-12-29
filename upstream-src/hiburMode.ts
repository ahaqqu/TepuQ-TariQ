import type { GameAudio } from './audio';
import { getChildName, getDeviceSpeechEnabled } from './childProfile';
import {
  getHiburRoundConfig,
  getHiburSetBounds,
  HIBUR_EXPRESSION_DEFS,
  HIBUR_ITEM_DEFS,
  HIBUR_OFFSCREEN_PROMPT,
} from './hiburData';
import type {
  HiburExpressionKind,
  HiburItemKind,
  HiburRoundConfig,
  HiburStateSnapshot,
  Rect,
} from './types';

interface HiburChoiceCard {
  id: string;
  exprKind?: HiburExpressionKind;
  itemKind?: HiburItemKind;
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

interface FloatingHeart {
  x: number;
  y: number;
  vy: number;
  vx: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

type PendingStep = {
  delay: number;
  action: () => void;
};

export interface HiburCallbacks {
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

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.35);
  ctx.bezierCurveTo(
    x - size * 0.65,
    y - size * 0.15,
    x - size * 0.65,
    y - size * 0.72,
    x,
    y - size * 0.3
  );
  ctx.bezierCurveTo(
    x + size * 0.65,
    y - size * 0.72,
    x + size * 0.65,
    y - size * 0.15,
    x,
    y + size * 0.35
  );
  ctx.closePath();
}

export class HiburMode {
  private audio: GameAudio;
  private callbacks: HiburCallbacks;

  private exprImgs: Partial<Record<HiburExpressionKind, HTMLImageElement>> = {};
  private itemImgs: Partial<Record<HiburItemKind, HTMLImageElement>> = {};
  private balokImg: HTMLImageElement | null = null;

  private roundIndex = 0;
  private currentRound: HiburRoundConfig = getHiburRoundConfig(0);
  private choices: HiburChoiceCard[] = [];
  private hearts: FloatingHeart[] = [];

  private promptRect: Rect = { x: 0, y: 0, w: 460, h: 64 };
  private stageRect: Rect = { x: 0, y: 0, w: 560, h: 280 };
  private trayRect: Rect = { x: 0, y: 0, w: 720, h: 200 };
  private tarsiX = 0;
  private tarsiY = 0;
  private tarsiSize = 180;

  private bannerText = 'Balonnya meletus! Tarsi sedih.';
  private promptPulseT = 0;
  private feedbackText = '';
  private feedbackColor = '#5C3D1E';
  private feedbackTimer = 0;

  private resolved = false;
  private resolveT = 0;
  private stageHoverGlow = 0;

  // Forgiving drag + tap state
  private activePointerId: number | null = null;
  private activeCard: HiburChoiceCard | null = null;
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

  constructor(audio: GameAudio, callbacks: HiburCallbacks) {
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
    const exprs: HiburExpressionKind[] = ['senang', 'sedih', 'takut', 'marah'];
    for (const e of exprs) {
      if (!this.exprImgs[e]) {
        this.exprImgs[e] = this.loadImage(HIBUR_EXPRESSION_DEFS[e].spritePath);
      }
    }
    const items: HiburItemKind[] = ['balon', 'selimut', 'senter', 'boneka', 'hadiah'];
    for (const it of items) {
      if (!this.itemImgs[it]) {
        this.itemImgs[it] = this.loadImage(HIBUR_ITEM_DEFS[it].spritePath);
      }
    }
    if (!this.balokImg) {
      this.balokImg = this.loadImage('assets/sprites/beres_balok.png');
    }
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getProgressInSet(): { completed: number; total: number } {
    const bounds = getHiburSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.resolved ? 1 : 0),
      total: bounds.totalInSet,
    };
  }

  public getState(): HiburStateSnapshot {
    const bounds = getHiburSetBounds(this.roundIndex);
    return {
      roundIndex: this.roundIndex,
      roundType: this.currentRound.roundType,
      situation: this.currentRound.situation,
      tarsiEmotion: this.resolved && this.currentRound.roundType === 'hibur'
        ? 'senang'
        : this.currentRound.tarsiEmotion,
      resolved: this.resolved,
      completedInSet: bounds.posInSet + (this.resolved ? 1 : 0),
      totalInSet: bounds.totalInSet,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
      draggingItem: this.activeCard?.itemKind ?? null,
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
    this.currentRound = getHiburRoundConfig(this.roundIndex);
    this.ensureRoundSpritesLoaded();

    this.resolved = false;
    this.resolveT = 0;
    this.stageHoverGlow = 0;
    this.hearts = [];
    this.activePointerId = null;
    this.activeCard = null;
    this.isSlideGrabbing = false;
    this.pointerMovedDist = 0;
    this.idleTimer = 0;
    this.hintActive = false;
    this.locked = false;
    this.feedbackText = '';
    this.feedbackTimer = 0;
    this.clearPending();

    this.bannerText = this.currentRound.promptText;
    this.promptPulseT = 0.65;

    // Preload round voiceovers
    const voiceKeys = new Set<string>([
      this.currentRound.promptVoiceKey,
      'vo_hibur_terima_kasih',
      'vo_hibur_celebrate',
    ]);
    if (this.currentRound.expressionChoices) {
      for (const e of this.currentRound.expressionChoices) {
        voiceKeys.add(HIBUR_EXPRESSION_DEFS[e].isVoiceKey);
        voiceKeys.add(HIBUR_EXPRESSION_DEFS[e].winVoiceKey);
      }
    }
    if (this.currentRound.itemChoices) {
      for (const it of this.currentRound.itemChoices) {
        voiceKeys.add(HIBUR_ITEM_DEFS[it].nameVoiceKey);
      }
    }
    this.audio.preloadVoiceKeys([...voiceKeys]);

    if (this.currentRound.roundType === 'ekspresi' && this.currentRound.expressionChoices) {
      this.choices = this.currentRound.expressionChoices.map((exprKind, i) => ({
        id: `hibur_expr_${this.roundIndex}_${i}`,
        exprKind,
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
    } else if (this.currentRound.itemChoices) {
      this.choices = this.currentRound.itemChoices.map((itemKind, i) => ({
        id: `hibur_item_${this.roundIndex}_${i}`,
        itemKind,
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
    } else {
      this.choices = [];
    }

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
    this.bannerText = this.currentRound.promptText;
    this.promptPulseT = 0.65;
    this.idleTimer = 0;
    if (this.currentRound.situation === 'balon_meletus') {
      this.audio.playSoundEffect('sfx_hibur_pop', { volume: 0.55 });
    }
    this.audio.playVoice(this.currentRound.promptVoiceKey, this.currentRound.promptText);
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 14 : Math.max(24, w * 0.04);

    // 1. Prompt Banner
    const promptH = compact ? 50 : 64;
    const promptW = Math.min(w - sidePad * 2, compact ? 420 : 620);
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

    // 2. Situation Stage (Upper Zone)
    const gap = compact ? 12 : 18;
    const stageH = Math.min(
      this.isPortrait ? availH * 0.48 : availH * 0.52,
      compact ? 220 : 300
    );
    const stageW = Math.min(availW, compact ? 380 : 680);
    this.stageRect = {
      x: (w - stageW) / 2,
      y: contentTop,
      w: stageW,
      h: stageH,
    };

    this.tarsiX = this.stageRect.x + this.stageRect.w * 0.44;
    this.tarsiY = this.stageRect.y + this.stageRect.h * 0.54;
    this.tarsiSize = Math.min(this.stageRect.w * 0.42, this.stageRect.h * 0.78);

    // 3. Choices / Comfort Items Tray (Lower Zone)
    const trayY = this.stageRect.y + this.stageRect.h + gap;
    const trayH = Math.max(132, contentTop + availH - trayY);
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

    this.choices.forEach((card, i) => {
      const hx = startX + i * (cardW + cardGap) + cardW / 2;
      card.homeX = hx;
      card.homeY = cy;
      card.cardW = cardW;
      card.cardH = cardH;
      if (card.state === 'tray') {
        card.x = hx;
        card.y = cy;
      } else if (card.state === 'returning') {
        card.startX = card.x;
        card.startY = card.y;
      }
    });
  }

  private findCardAt(x: number, y: number): HiburChoiceCard | null {
    for (const card of this.choices) {
      if (card.state !== 'tray' && card.state !== 'returning') continue;
      const r: Rect = {
        x: card.x - card.cardW / 2,
        y: card.y - card.cardH / 2,
        w: card.cardW,
        h: card.cardH,
      };
      if (hitRect(x, y, r, 10)) {
        return card;
      }
    }
    return null;
  }

  private grabCard(
    card: HiburChoiceCard,
    pointerId: number,
    x: number,
    y: number,
    isTouch: boolean
  ): void {
    this.activePointerId = pointerId;
    this.activeCard = card;
    this.isSlideGrabbing = false;
    this.pointerDownX = x;
    this.pointerDownY = y;
    this.pointerMovedDist = 0;
    this.idleTimer = 0;
    this.hintActive = false;

    card.state = 'dragging';
    card.wobbleT = 0;
    card.rotation = 0;
    this.dragOffsetY = isTouch ? -Math.min(36, card.cardH * 0.24) : 0;
    card.x = x;
    card.y = y + this.dragOffsetY;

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

    // Type A: Tap matching expression
    if (this.currentRound.roundType === 'ekspresi') {
      const tapped = this.findCardAt(x, y);
      if (tapped && tapped.exprKind) {
        this.handleExpressionTap(tapped);
        return;
      }
      if (hitRect(x, y, this.stageRect, 6)) {
        this.audio.playSfx('sfx_click');
        this.speakTargetPrompt();
      }
      return;
    }

    // Type B: Drag (or forgiving tap) comforting item to Tarsi
    if (this.activePointerId !== null) return;
    const candidate = this.findCardAt(x, y);
    if (candidate) {
      this.grabCard(candidate, pointerId, x, y, isTouch);
      return;
    }

    if (hitRect(x, y, this.stageRect, 6)) {
      this.audio.playSfx('sfx_click');
      this.speakTargetPrompt();
      return;
    }

    this.activePointerId = pointerId;
    this.isSlideGrabbing = true;
    this.pointerDownX = x;
    this.pointerDownY = y;
    this.pointerMovedDist = 0;
  }

  public onPointerMove(pointerId: number, x: number, y: number, isTouch = false): void {
    if (this.locked) return;
    if (this.currentRound.roundType !== 'hibur') return;
    if (this.activePointerId !== pointerId) return;

    if (this.isSlideGrabbing && !this.activeCard) {
      const candidate = this.findCardAt(x, y);
      if (candidate) {
        this.grabCard(candidate, pointerId, x, y, isTouch);
      }
      return;
    }

    if (this.activeCard) {
      this.pointerMovedDist = Math.max(
        this.pointerMovedDist,
        Math.hypot(x - this.pointerDownX, y - this.pointerDownY)
      );
      this.activeCard.x = x;
      this.activeCard.y = y + this.dragOffsetY;
      this.idleTimer = 0;
    }
  }

  public onPointerUp(pointerId: number, _x: number, _y: number): void {
    if (this.currentRound.roundType !== 'hibur') return;
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;
    this.isSlideGrabbing = false;

    if (!this.activeCard) return;
    const card = this.activeCard;
    this.activeCard = null;

    const isTap = this.pointerMovedDist < 18;
    const droppedOnStage =
      hitRect(card.x, card.y, this.stageRect, 30) ||
      Math.hypot(card.x - this.tarsiX, card.y - this.tarsiY) <= this.tarsiSize * 1.1;

    if (isTap) {
      if (card.itemKind === this.currentRound.targetItem) {
        card.state = 'flying_to_target';
        card.startX = card.x;
        card.startY = card.y;
        card.flyT = 0;
        this.locked = true;
      } else {
        this.bounceItemHome(card, true);
      }
      return;
    }

    if (droppedOnStage) {
      if (card.itemKind === this.currentRound.targetItem) {
        this.completeComfort(card);
      } else {
        this.bounceItemHome(card, true);
      }
    } else {
      this.bounceItemHome(card, false);
    }
  }

  private handleExpressionTap(card: HiburChoiceCard): void {
    if (!card.exprKind) return;
    this.idleTimer = 0;
    this.hintActive = false;

    const def = HIBUR_EXPRESSION_DEFS[card.exprKind];
    if (card.exprKind === this.currentRound.targetExpression) {
      card.state = 'matched';
      this.resolved = true;
      this.locked = true;
      this.resolveT = 0.001;
      this.feedbackTimer = 0;
      this.bannerText = def.winText;
      this.promptPulseT = 0.85;

      this.audio.playSfx('sfx_snap', { volume: 0.9, jitter: 0.04 });
      this.callbacks.onReward(card.x, card.y, def.accentColor);
      this.spawnHearts(this.tarsiX, this.tarsiY - this.tarsiSize * 0.25, 8);

      const useDeviceSpeech = getDeviceSpeechEnabled();
      const childName = getChildName();
      this.schedule(0.35, () => {
        this.audio.playSfx('sfx_star', { volume: 0.85 });
        this.audio.playPersonalizedVoice(
          def.winVoiceKey,
          `${def.winText} Pintar, ${childName}!`,
          useDeviceSpeech
        );
      });

      this.advanceTimer = 2.9;
    } else {
      // Non-punitive: gently wobble and name the tapped expression
      card.wobbleT = 0.52;
      this.feedbackText = def.isText;
      this.feedbackColor = def.accentColor;
      this.feedbackTimer = 1.9;
      this.audio.playSfx('sfx_wobble', { volume: 0.72 });
      this.audio.playVoice(def.isVoiceKey, def.isText);
    }
  }

  private completeComfort(card: HiburChoiceCard): void {
    const itemKind = card.itemKind ?? this.currentRound.targetItem ?? 'balon';
    const def = HIBUR_ITEM_DEFS[itemKind];
    card.state = 'matched';
    card.x = this.tarsiX + this.tarsiSize * 0.62;
    card.y = this.tarsiY;

    this.resolved = true;
    this.locked = true;
    this.resolveT = 0.001;
    this.idleTimer = 0;
    this.hintActive = false;
    this.feedbackTimer = 0;

    this.bannerText = 'Terima kasih! Tarsi senang lagi!';
    this.promptPulseT = 0.9;

    this.audio.playSfx('sfx_snap', { volume: 0.9, jitter: 0.04 });
    this.audio.playSoundEffect('sfx_hibur_comfort', { volume: 0.95 });
    this.callbacks.onReward(this.tarsiX, this.tarsiY, def.accentColor);
    this.spawnHearts(this.tarsiX, this.tarsiY - this.tarsiSize * 0.2, 12);

    const useDeviceSpeech = getDeviceSpeechEnabled();
    const childName = getChildName();
    this.schedule(0.55, () => {
      this.audio.playSfx('sfx_star', { volume: 0.88 });
      this.audio.playPersonalizedVoice(
        'vo_hibur_terima_kasih',
        `Terima kasih, ${childName}! Tarsi senang lagi!`,
        useDeviceSpeech
      );
    });

    this.advanceTimer = 3.2;
  }

  private bounceItemHome(card: HiburChoiceCard, wrongChoice: boolean): void {
    card.state = 'returning';
    card.startX = card.x;
    card.startY = card.y;
    card.returnT = 0;
    card.wobbleT = wrongChoice ? 0.52 : 0;

    if (wrongChoice && card.itemKind) {
      const def = HIBUR_ITEM_DEFS[card.itemKind];
      this.feedbackText = def.nameText;
      this.feedbackColor = def.accentColor;
      this.feedbackTimer = 1.9;
      this.audio.playSfx('sfx_wobble', { volume: 0.72 });
      this.audio.playVoice(def.nameVoiceKey, def.nameText);
    }
  }

  private spawnHearts(x: number, y: number, count: number): void {
    const colors = ['#FF6B8B', '#FF8A5B', '#FFD166', '#FF6B9D'];
    for (let i = 0; i < count; i++) {
      this.hearts.push({
        x: x + (Math.random() - 0.5) * 90,
        y: y + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 44,
        vy: -45 - Math.random() * 65,
        size: 14 + Math.random() * 12,
        life: 0,
        maxLife: 1.3 + Math.random() * 0.7,
        color: colors[i % colors.length],
      });
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
    }
    if (this.resolved) {
      this.resolveT += dt;
    }

    // Update floating hearts
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const ht = this.hearts[i];
      ht.life += dt;
      if (ht.life >= ht.maxLife) {
        this.hearts.splice(i, 1);
        continue;
      }
      ht.x += ht.vx * dt;
      ht.y += ht.vy * dt;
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

    // Auto-advance after resolution & voiceover
    if (this.advanceTimer > 0) {
      this.advanceTimer -= dt;
      if (this.advanceTimer <= 0 && !this.audio.isSpeaking()) {
        this.advanceTimer = 0;
        if (this.currentRound.isSetEnd) {
          this.callbacks.onMilestoneComplete(
            this.currentRound.offscreenPrompt || HIBUR_OFFSCREEN_PROMPT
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
    if (!this.locked && !this.activeCard) {
      this.idleTimer += dt;
      if (!this.hintActive && this.idleTimer >= 6.5) {
        this.hintActive = true;
      }
    }

    // Stage hover highlight during drag
    let targetHover = 0;
    if (this.activeCard) {
      if (
        hitRect(this.activeCard.x, this.activeCard.y, this.stageRect, 26) ||
        Math.hypot(this.activeCard.x - this.tarsiX, this.activeCard.y - this.tarsiY) <=
          this.tarsiSize * 1.15
      ) {
        targetHover = 1;
      }
    }
    this.stageHoverGlow += (targetHover - this.stageHoverGlow) * Math.min(1, dt * 12);

    // Update choice cards
    for (const card of this.choices) {
      const targetScale = card.state === 'dragging' ? 1.12 : 1.0;
      card.scale += (targetScale - card.scale) * Math.min(1, dt * 14);

      if (card.state === 'returning') {
        card.returnT = Math.min(1, card.returnT + dt * 3.8);
        const ease = 1 - Math.pow(1 - card.returnT, 3);
        card.x = card.startX + (card.homeX - card.startX) * ease;
        card.y = card.startY + (card.homeY - card.startY) * ease;
        if (card.returnT >= 1) {
          card.state = 'tray';
          card.x = card.homeX;
          card.y = card.homeY;
        }
      } else if (card.state === 'flying_to_target') {
        card.flyT = Math.min(1, card.flyT + dt * 4.5);
        const ease = 1 - Math.pow(1 - card.flyT, 3);
        const destX = this.tarsiX + this.tarsiSize * 0.55;
        const destY = this.tarsiY;
        card.x = card.startX + (destX - card.startX) * ease;
        card.y = card.startY + (destY - card.startY) * ease;
        if (card.flyT >= 1) {
          this.completeComfort(card);
        }
      }

      if (card.wobbleT > 0) {
        card.wobbleT = Math.max(0, card.wobbleT - dt);
        card.rotation = Math.sin(card.wobbleT * 28) * 0.2 * (card.wobbleT / 0.52);
      } else {
        card.rotation *= Math.max(0, 1 - dt * 12);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawPromptBanner(ctx, time);
    this.drawSituationStage(ctx, time);
    this.drawChoicesTray(ctx, time);
    if (this.hintActive && !this.locked && !this.activeCard) {
      this.drawIdleGuide(ctx, time);
    }
    // Actively dragged or flying card on top
    for (const card of this.choices) {
      if (card === this.activeCard || card.state === 'flying_to_target') {
        this.drawChoiceCard(ctx, card, time, true);
      }
    }
    // Floating hearts on top
    for (const ht of this.hearts) {
      const alpha = Math.max(0, 1 - ht.life / ht.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ht.color;
      drawHeart(ctx, ht.x, ht.y, ht.size);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const pulse = this.promptPulseT > 0 ? 1 + Math.sin(this.promptPulseT * Math.PI * 3) * 0.03 : 1;
    const displayText =
      this.feedbackTimer > 0 && this.feedbackText ? this.feedbackText : this.bannerText;
    const borderColor =
      this.feedbackTimer > 0
        ? this.feedbackColor
        : this.resolved
        ? '#52C488'
        : '#FF6B8B';

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);

    drawRoundRect(ctx, -r.w / 2, -r.h / 2 + 4, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(255, 107, 139, 0.16)';
    ctx.fill();

    drawRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, r.h / 2);
    ctx.fillStyle = '#FFFDF7';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    const fontSize = this.isCompactPhone ? 17 : 23;
    ctx.font = `400 ${fontSize}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayText, -8, 1, r.w - 58);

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

  private drawSituationStage(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.stageRect;
    const isComforted = this.resolved && this.currentRound.roundType === 'hibur';
    const isStormy =
      !isComforted &&
      (this.currentRound.situation === 'ada_petir' || this.currentRound.situation === 'hujan_deras');

    ctx.save();
    // Shadow
    drawRoundRect(ctx, r.x, r.y + 6, r.w, r.h, 30);
    ctx.fillStyle = 'rgba(110, 74, 96, 0.15)';
    ctx.fill();

    // Stage card background
    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 30);
    const bgGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (isComforted || this.currentRound.situation === 'dapat_hadiah') {
      bgGrad.addColorStop(0, '#FFFDF5');
      bgGrad.addColorStop(1, '#FFF3CC');
    } else if (isStormy) {
      bgGrad.addColorStop(0, '#E8ECF8');
      bgGrad.addColorStop(1, '#D5DEF2');
    } else {
      bgGrad.addColorStop(0, '#FFFDF9');
      bgGrad.addColorStop(1, '#FFF0F5');
    }
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.lineWidth = this.stageHoverGlow > 0.2 || this.resolved ? 5 : 4;
    ctx.strokeStyle = this.resolved
      ? '#52C488'
      : this.stageHoverGlow > 0.2
      ? '#FF6B8B'
      : '#FFBED0';
    ctx.stroke();

    // Clip scene elements inside stage
    drawRoundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 26);
    ctx.clip();

    // Soft spotlight glow behind Tarsi
    const spotR = this.tarsiSize * 0.72;
    const spotGrad = ctx.createRadialGradient(
      this.tarsiX,
      this.tarsiY,
      10,
      this.tarsiX,
      this.tarsiY,
      spotR
    );
    if (isComforted) {
      spotGrad.addColorStop(0, 'rgba(255, 224, 130, 0.65)');
      spotGrad.addColorStop(1, 'rgba(255, 224, 130, 0)');
    } else if (this.stageHoverGlow > 0.2) {
      spotGrad.addColorStop(0, 'rgba(255, 182, 200, 0.5)');
      spotGrad.addColorStop(1, 'rgba(255, 182, 200, 0)');
    } else {
      spotGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      spotGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    }
    ctx.fillStyle = spotGrad;
    ctx.beginPath();
    ctx.arc(this.tarsiX, this.tarsiY, spotR, 0, Math.PI * 2);
    ctx.fill();

    // Dashed drop target ring during 'hibur' drag rounds before resolved
    if (this.currentRound.roundType === 'hibur' && !this.resolved) {
      ctx.save();
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -time * 24;
      ctx.beginPath();
      ctx.arc(this.tarsiX, this.tarsiY, this.tarsiSize * 0.56, 0, Math.PI * 2);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle =
        this.stageHoverGlow > 0.2 ? '#FF6B8B' : 'rgba(255, 107, 139, 0.42)';
      ctx.stroke();
      ctx.restore();
    }

    // Draw Tarsi mascot with current emotional expression (or happy when comforted!)
    const activeEmotion: HiburExpressionKind = isComforted
      ? 'senang'
      : this.currentRound.tarsiEmotion;
    const tarsiImg = this.exprImgs[activeEmotion];
    if (tarsiImg && tarsiImg.complete && tarsiImg.naturalWidth > 0) {
      const bob = isComforted
        ? -Math.abs(Math.sin(this.resolveT * 8)) * 12
        : activeEmotion === 'takut'
        ? Math.sin(time * 18) * 2.5
        : Math.sin(time * 2.6) * 4;
      ctx.save();
      ctx.translate(this.tarsiX + (activeEmotion === 'takut' && !isComforted ? Math.sin(time * 24) * 2.5 : 0), this.tarsiY + bob);
      ctx.drawImage(
        tarsiImg,
        -this.tarsiSize / 2,
        -this.tarsiSize / 2,
        this.tarsiSize,
        this.tarsiSize
      );
      ctx.restore();
    }

    // Draw situation prop on the right side of the stage (or the gifted comfort item when comforted!)
    const propX = r.x + r.w * 0.75;
    const propY = r.y + r.h * 0.52;
    const propSize = Math.min(r.w * 0.28, r.h * 0.56);

    if (isComforted && this.currentRound.targetItem) {
      const itemImg = this.itemImgs[this.currentRound.targetItem];
      if (itemImg && itemImg.complete && itemImg.naturalWidth > 0) {
        const bounce = -Math.abs(Math.sin(this.resolveT * 6.5)) * 8;
        ctx.drawImage(
          itemImg,
          propX - propSize / 2,
          propY - propSize / 2 + bounce,
          propSize,
          propSize
        );
      }
    } else {
      this.drawSituationVisual(ctx, propX, propY, propSize, time);
    }

    // Small top-left round-type pill badge
    const badgeLabel =
      this.currentRound.roundType === 'ekspresi' ? 'Pilih Ekspresi' : 'Berikan ke Tarsi';
    const badgeFont = this.isCompactPhone ? 12 : 14;
    ctx.font = `400 ${badgeFont}px VarelaRound, sans-serif`;
    const bw = ctx.measureText(badgeLabel).width + 22;
    const bh = badgeFont + 12;
    drawRoundRect(ctx, r.x + 14, r.y + 12, bw, bh, bh / 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = this.currentRound.roundType === 'ekspresi' ? '#9775FA' : '#FF6B8B';
    ctx.stroke();
    ctx.fillStyle = '#5C3D1E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeLabel, r.x + 14 + bw / 2, r.y + 12 + bh / 2 + 0.5);

    ctx.restore();
  }

  private drawSituationVisual(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    time: number
  ): void {
    const sit = this.currentRound.situation;
    ctx.save();
    ctx.translate(cx, cy);

    if (sit === 'balon_meletus') {
      // Popped balloon comic burst + curly dangling string + red scraps
      const pulse = 1 + Math.sin(time * 5) * 0.05;
      ctx.scale(pulse, pulse);
      // Comic starburst
      ctx.beginPath();
      const spikes = 10;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? size * 0.42 : size * 0.22;
        const ang = (i * Math.PI) / spikes;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad - size * 0.1;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#FFE082';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FF6B6B';
      ctx.stroke();

      // Popped red balloon scraps
      ctx.fillStyle = '#FF5252';
      for (const [ox, oy, rot] of [
        [-size * 0.16, -size * 0.18, -0.4],
        [size * 0.16, -size * 0.14, 0.5],
        [-size * 0.06, size * 0.04, 0.2],
      ]) {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.11, size * 0.06, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Curly string
      ctx.strokeStyle = '#999';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, size * 0.1);
      ctx.quadraticCurveTo(size * 0.12, size * 0.24, -size * 0.04, size * 0.36);
      ctx.quadraticCurveTo(-size * 0.12, size * 0.44, size * 0.04, size * 0.48);
      ctx.stroke();
    } else if (sit === 'dapat_hadiah') {
      const img = this.itemImgs.hadiah;
      if (img && img.complete && img.naturalWidth > 0) {
        const bob = Math.sin(time * 4) * 5;
        ctx.drawImage(img, -size * 0.52, -size * 0.52 + bob, size * 1.04, size * 1.04);
      }
    } else if (sit === 'ada_petir') {
      // Dark blue-gray cartoon cloud + glowing yellow lightning bolt
      ctx.fillStyle = '#7A8BA8';
      ctx.beginPath();
      ctx.arc(-size * 0.2, -size * 0.16, size * 0.22, 0, Math.PI * 2);
      ctx.arc(size * 0.04, -size * 0.24, size * 0.26, 0, Math.PI * 2);
      ctx.arc(size * 0.26, -size * 0.14, size * 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Lightning bolt flashing gently
      const flash = 0.72 + 0.28 * Math.sin(time * 8);
      ctx.globalAlpha = flash;
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = '#E89B1E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(size * 0.04, -size * 0.02);
      ctx.lineTo(-size * 0.12, size * 0.22);
      ctx.lineTo(size * 0.02, size * 0.22);
      ctx.lineTo(-size * 0.08, size * 0.46);
      ctx.lineTo(size * 0.18, size * 0.14);
      ctx.lineTo(size * 0.04, size * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (sit === 'balok_jatuh') {
      // Tumbled colorful toy blocks
      if (this.balokImg && this.balokImg.complete && this.balokImg.naturalWidth > 0) {
        ctx.save();
        ctx.rotate(0.35);
        ctx.drawImage(this.balokImg, -size * 0.48, -size * 0.42, size * 0.96, size * 0.96);
        ctx.restore();
      } else {
        const blocks: Array<[number, number, number, string]> = [
          [-size * 0.24, size * 0.14, -0.35, '#FF6B6B'],
          [size * 0.1, size * 0.18, 0.45, '#4EA8DE'],
          [-size * 0.04, -size * 0.06, 0.22, '#FFD166'],
        ];
        for (const [bx, by, rot, col] of blocks) {
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(rot);
          drawRoundRect(ctx, -size * 0.18, -size * 0.18, size * 0.36, size * 0.36, 8);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (sit === 'hujan_deras') {
      // Rain cloud with animated raindrops
      ctx.fillStyle = '#8FA7C7';
      ctx.beginPath();
      ctx.arc(-size * 0.2, -size * 0.18, size * 0.22, 0, Math.PI * 2);
      ctx.arc(size * 0.04, -size * 0.26, size * 0.25, 0, Math.PI * 2);
      ctx.arc(size * 0.26, -size * 0.16, size * 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#4EA8DE';
      for (let i = 0; i < 5; i++) {
        const dropOffset = ((time * 1.4 + i * 0.23) % 1) * (size * 0.44);
        const dx = -size * 0.26 + i * (size * 0.13);
        const dy = -size * 0.02 + dropOffset;
        ctx.beginPath();
        ctx.ellipse(dx, dy, 4, 8, 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawChoicesTray(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.trayRect;
    ctx.save();
    drawRoundRect(ctx, r.x, r.y + 5, r.w, r.h, 28);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.12)';
    ctx.fill();

    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 28);
    ctx.fillStyle = 'rgba(255, 253, 245, 0.92)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#F7D7A8';
    ctx.stroke();
    ctx.restore();

    for (const card of this.choices) {
      if (card === this.activeCard || card.state === 'flying_to_target' || card.state === 'matched') {
        if (card.state === 'matched' && this.currentRound.roundType === 'hibur') {
          continue;
        }
      }
      if (card !== this.activeCard && card.state !== 'flying_to_target') {
        this.drawChoiceCard(ctx, card, time, false);
      }
    }
  }

  private drawChoiceCard(
    ctx: CanvasRenderingContext2D,
    card: HiburChoiceCard,
    time: number,
    elevated: boolean
  ): void {
    let label = '';
    let accentColor = '#FF6B8B';
    let borderColor = '#FFBED0';
    let bgTint = '#FFF5F8';
    let img: HTMLImageElement | undefined;

    if (card.exprKind) {
      const def = HIBUR_EXPRESSION_DEFS[card.exprKind];
      label = def.label;
      accentColor = def.accentColor;
      borderColor = def.borderColor;
      bgTint = def.bgTint;
      img = this.exprImgs[card.exprKind];
    } else if (card.itemKind) {
      const def = HIBUR_ITEM_DEFS[card.itemKind];
      label = def.label;
      accentColor = def.accentColor;
      borderColor = def.borderColor;
      bgTint = def.bgTint;
      img = this.itemImgs[card.itemKind];
    }

    const isHintTarget =
      this.hintActive &&
      !this.locked &&
      ((this.currentRound.roundType === 'ekspresi' &&
        card.exprKind === this.currentRound.targetExpression) ||
        (this.currentRound.roundType === 'hibur' &&
          card.itemKind === this.currentRound.targetItem));

    const hw = card.cardW / 2;
    const hh = card.cardH / 2;
    const pulse = isHintTarget ? 1 + Math.sin(time * 6) * 0.04 : 1;

    ctx.save();
    ctx.translate(card.x, card.y);
    ctx.rotate(card.rotation);
    ctx.scale(card.scale * pulse, card.scale * pulse);

    // Shadow
    drawRoundRect(ctx, -hw, -hh + (elevated ? 10 : 5), card.cardW, card.cardH, 22);
    ctx.fillStyle = elevated ? 'rgba(90, 56, 40, 0.24)' : 'rgba(120, 84, 46, 0.14)';
    ctx.fill();

    // Card face
    drawRoundRect(ctx, -hw, -hh, card.cardW, card.cardH, 22);
    ctx.fillStyle = card.state === 'matched' ? '#FFF8DB' : bgTint;
    ctx.fill();
    ctx.lineWidth = isHintTarget || card.state === 'matched' ? 4.5 : 3.5;
    ctx.strokeStyle = isHintTarget ? '#FFB703' : card.state === 'matched' ? '#52C488' : borderColor;
    ctx.stroke();

    // Sprite
    const imgSize = Math.min(card.cardW * 0.66, card.cardH * 0.66);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -imgSize / 2, -hh + card.cardH * 0.08, imgSize, imgSize);
    }

    // Label pill at bottom of card
    const fontSize = this.isCompactPhone ? 15 : 18;
    ctx.font = `400 ${fontSize}px LilitaOne, sans-serif`;
    const pillH = fontSize + 10;
    const pillW = Math.min(card.cardW - 16, ctx.measureText(label).width + 24);
    const pillY = hh - pillH - 8;
    drawRoundRect(ctx, -pillW / 2, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = accentColor;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, pillY + pillH / 2 + 1, pillW - 10);

    ctx.restore();
  }

  private drawIdleGuide(ctx: CanvasRenderingContext2D, time: number): void {
    const targetCard = this.choices.find(
      (c) =>
        (this.currentRound.roundType === 'ekspresi' &&
          c.exprKind === this.currentRound.targetExpression) ||
        (this.currentRound.roundType === 'hibur' && c.itemKind === this.currentRound.targetItem)
    );
    if (!targetCard) return;

    if (this.currentRound.roundType === 'hibur') {
      // Animated glowing drag arc from comfort item up to Tarsi
      const x1 = targetCard.homeX;
      const y1 = targetCard.homeY - targetCard.cardH * 0.25;
      const x2 = this.tarsiX;
      const y2 = this.tarsiY;
      const cx = (x1 + x2) / 2;
      const cy = Math.min(y1, y2) - 40;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -time * 42;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(255, 184, 28, 0.88)';
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.setLineDash([]);

      const t = (time * 0.75) % 1;
      const inv = 1 - t;
      const bx = inv * inv * x1 + 2 * inv * t * cx + t * t * x2;
      const by = inv * inv * y1 + 2 * inv * t * cy + t * t * y2;
      ctx.beginPath();
      ctx.arc(bx, by, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();
    } else {
      // Gentle tap ripple on the target expression card
      const rippleT = (time * 1.1) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - rippleT) * 0.8;
      ctx.beginPath();
      ctx.arc(targetCard.homeX, targetCard.homeY, 18 + rippleT * 36, 0, Math.PI * 2);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
    }
  }
}
