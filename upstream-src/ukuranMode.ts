import type { GameAudio } from './audio';
import { getChildName, getDeviceSpeechEnabled } from './childProfile';
import { drawStar } from './shapes';
import {
  getUkuranIsText,
  getUkuranIsVoiceKey,
  getUkuranRoundConfig,
  getUkuranSetBounds,
  UKURAN_OBJECTS,
  UKURAN_OFFSCREEN_PROMPT,
  UKURAN_SIZE_LABELS,
} from './ukuranData';
import type {
  Rect,
  UkuranObjectKind,
  UkuranRoundConfig,
  UkuranSizeKind,
  UkuranStateSnapshot,
} from './types';

interface UkuranCard {
  size: UkuranSizeKind;
  rect: Rect;
  pressed: boolean;
  wobbleT: number;
  celebrateT: number;
  orderNumber: number; // 0 if not yet tapped in order_desc; 1, 2, 3 when picked in order
  feedbackCaption: string;
  feedbackTimer: number;
}

type PendingStep = {
  delay: number;
  action: () => void;
};

export interface UkuranCallbacks {
  onReward: (x: number, y: number, color: string) => void;
  onMilestoneComplete: (offscreenPrompt: string) => void;
}

const ORDER_SEQUENCE: UkuranSizeKind[] = ['besar', 'sedang', 'kecil'];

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

export class UkuranMode {
  private audio: GameAudio;
  private callbacks: UkuranCallbacks;

  private spriteImgs: Partial<Record<UkuranObjectKind, HTMLImageElement>> = {};
  private stateSpriteImgs: Record<string, HTMLImageElement> = {};
  private tarsiBadgeImg: HTMLImageElement;

  private roundIndex = 0;
  private currentRound: UkuranRoundConfig = getUkuranRoundConfig(0);
  private cards: UkuranCard[] = [];
  private orderStep = 0;

  private promptRect: Rect = { x: 0, y: 0, w: 320, h: 68 };
  private promptPulseT = 0;
  private bannerText = 'Mana bola besar?';

  private activePointerId: number | null = null;
  private wrongAttempts = 0;
  private idleTimer = 0;
  private hintActive = false;
  private locked = false;
  private celebratingHit = false;
  private advanceTimer = 0;
  private pendingSteps: PendingStep[] = [];

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(audio: GameAudio, callbacks: UkuranCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
    this.tarsiBadgeImg = this.loadImage('assets/sprites/menu_card_ukuran.png');
    this.ensureObjectLoaded('bola');
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  private ensureObjectLoaded(kind: UkuranObjectKind): void {
    const def = UKURAN_OBJECTS[kind];
    if (def.spritePath && !this.spriteImgs[kind]) {
      this.spriteImgs[kind] = this.loadImage(def.spritePath);
    }
    if (def.stateSprites) {
      for (const [stateKey, path] of Object.entries(def.stateSprites)) {
        if (!path) continue;
        const cacheKey = `${kind}_${stateKey}`;
        if (!this.stateSpriteImgs[cacheKey]) {
          this.stateSpriteImgs[cacheKey] = this.loadImage(path);
        }
      }
    }
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  private getCurrentTargetSize(): UkuranSizeKind {
    if (this.currentRound.mode === 'order_desc') {
      return ORDER_SEQUENCE[Math.min(ORDER_SEQUENCE.length - 1, this.orderStep)];
    }
    return this.currentRound.targetSize;
  }

  public getState(): UkuranStateSnapshot {
    const bounds = getUkuranSetBounds(this.roundIndex);
    return {
      roundIndex: this.roundIndex,
      mode: this.currentRound.mode,
      objectKind: this.currentRound.objectKind,
      targetSize: this.getCurrentTargetSize(),
      choices: [...this.currentRound.choices],
      orderStep: this.orderStep,
      wrongAttempts: this.wrongAttempts,
      completedInSet: bounds.posInSet + (this.celebratingHit ? 1 : 0),
      totalInSet: bounds.totalInSet,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
    };
  }

  public getProgressInSet(): { completed: number; total: number } {
    const bounds = getUkuranSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.celebratingHit ? 1 : 0),
      total: bounds.totalInSet,
    };
  }

  public getCardRects(): Array<{ size: UkuranSizeKind; rect: Rect; orderNumber: number }> {
    return this.cards.map((c) => ({
      size: c.size,
      rect: { ...c.rect },
      orderNumber: c.orderNumber,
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
    this.pendingSteps = [];
    this.advanceTimer = 0;
  }

  public loadRound(index: number, speakPrompt = true): void {
    this.roundIndex = Math.max(0, Math.floor(index));
    this.currentRound = getUkuranRoundConfig(this.roundIndex);
    this.orderStep = 0;
    this.activePointerId = null;
    this.wrongAttempts = 0;
    this.idleTimer = 0;
    this.hintActive = false;
    this.locked = false;
    this.celebratingHit = false;
    this.clearPending();

    this.ensureObjectLoaded(this.currentRound.objectKind);
    this.ensureObjectLoaded(getUkuranRoundConfig(this.roundIndex + 1).objectKind);
    this.bannerText = this.currentRound.askText;
    this.promptPulseT = 0.6;

    const voiceKeys: string[] = [
      this.currentRound.askVoiceKey,
      this.currentRound.winVoiceKey,
      'vo_uk_celebrate',
    ];
    if (this.currentRound.mode === 'order_desc') {
      voiceKeys.push('vo_uk_step_besar', 'vo_uk_step_sedang');
    }
    for (const sz of this.currentRound.choices) {
      voiceKeys.push(getUkuranIsVoiceKey(this.currentRound.objectKind, sz));
    }
    this.audio.preloadVoiceKeys(voiceKeys);

    this.cards = this.currentRound.choices.map((size) => ({
      size,
      rect: { x: 0, y: 0, w: 220, h: 240 },
      pressed: false,
      wobbleT: 0,
      celebrateT: 0,
      orderNumber: 0,
      feedbackCaption: '',
      feedbackTimer: 0,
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
    this.bannerText = this.currentRound.askText;
    this.promptPulseT = 0.65;
    this.idleTimer = 0;
    this.audio.playVoice(this.currentRound.askVoiceKey, this.currentRound.askText);
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 14 : Math.max(24, w * 0.045);

    const promptH = compact ? 54 : 72;
    const promptW = Math.min(w - sidePad * 2, compact ? 430 : 600);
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

    const objDef = UKURAN_OBJECTS[this.currentRound.objectKind];

    // Horizontal objects (panjang vs pendek): stack 2 wide cards vertically so lengths align directly!
    if (objDef.orientation === 'horizontal' && count === 2) {
      const gap = compact ? 12 : 20;
      const cardH = Math.min(compact ? 128 : 196, Math.max(96, (availH - gap) / 2));
      const cardW = Math.min(availW, compact ? 640 : 780);
      const totalH = cardH * 2 + gap;
      const startX = (w - cardW) / 2;
      const startY = contentTop + (availH - totalH) / 2;
      this.cards.forEach((c, i) => {
        c.rect = {
          x: startX,
          y: startY + i * (cardH + gap),
          w: cardW,
          h: cardH,
        };
      });
      return;
    }

    // 2 scale objects (besar vs kecil)
    if (count === 2) {
      if (this.isPortrait && h > w * 1.15) {
        const gap = 18;
        const cardH = Math.min(270, Math.max(130, (availH - gap) / 2));
        const cardW = Math.min(availW, cardH * 1.28, 380);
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
        const maxCardW = Math.min(370, (availW - gap) / 2);
        const cardH = Math.min(395, availH, maxCardW * 1.14);
        const cardW = Math.min(maxCardW, cardH * 1.08);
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

    // 3 scale objects (paling besar / paling kecil / urutkan besar ke kecil)
    if (this.isPortrait && w < 560) {
      const gap = 14;
      const rowH = Math.min(238, Math.max(118, (availH - gap) / 2));
      const cardW = Math.min(218, (availW - gap) / 2);
      const topStartX = (w - (cardW * 2 + gap)) / 2;
      const startY = contentTop + (availH - (rowH * 2 + gap)) / 2;
      this.cards[0].rect = { x: topStartX, y: startY, w: cardW, h: rowH };
      this.cards[1].rect = { x: topStartX + cardW + gap, y: startY, w: cardW, h: rowH };
      this.cards[2].rect = { x: (w - cardW) / 2, y: startY + rowH + gap, w: cardW, h: rowH };
    } else {
      const gap = compact ? 14 : Math.min(28, w * 0.025);
      const maxCardW = Math.min(300, (availW - gap * 2) / 3);
      const cardH = Math.min(365, availH, maxCardW * 1.22);
      const cardW = Math.min(maxCardW, cardH * 1.05);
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
      c.pressed = c.orderNumber === 0 && hitRect(x, y, c.rect, 10);
    }
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId || this.locked) return;
    for (const c of this.cards) {
      c.pressed = c.orderNumber === 0 && hitRect(x, y, c.rect, 10);
    }
  }

  public onPointerUp(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;

    let chosen: UkuranCard | null = null;
    for (const c of this.cards) {
      if (c.orderNumber === 0 && hitRect(x, y, c.rect, 10)) {
        chosen = c;
      }
      c.pressed = false;
    }

    if (!chosen || this.locked) return;
    this.handleCardSelection(chosen);
  }

  private handleCardSelection(card: UkuranCard): void {
    this.idleTimer = 0;
    const objDef = UKURAN_OBJECTS[this.currentRound.objectKind];
    const targetSize = this.getCurrentTargetSize();
    const cx = card.rect.x + card.rect.w / 2;
    const cy = card.rect.y + card.rect.h / 2;

    if (card.size === targetSize) {
      this.pendingSteps = [];

      // Ordering round intermediate steps (1st = besar, 2nd = sedang)
      if (this.currentRound.mode === 'order_desc' && this.orderStep < ORDER_SEQUENCE.length - 1) {
        this.orderStep += 1;
        card.orderNumber = this.orderStep;
        card.celebrateT = 1.25;
        this.wrongAttempts = 0;
        this.hintActive = false;

        const isStep1 = this.orderStep === 1;
        const stepCaption = isStep1 ? 'Besar! Bagus!' : 'Sedang! Bagus!';
        const stepVoiceKey = isStep1 ? 'vo_uk_step_besar' : 'vo_uk_step_sedang';

        card.feedbackCaption = `${this.orderStep}. ${UKURAN_SIZE_LABELS[card.size]}!`;
        card.feedbackTimer = 1.8;
        this.bannerText = stepCaption;
        this.promptPulseT = 0.5;

        this.audio.playSfx('sfx_snap', { volume: 0.82 });
        this.audio.playVoice(stepVoiceKey, stepCaption);
        this.callbacks.onReward(cx, cy, objDef.accentColor);

        this.pendingSteps.push({
          delay: 1.5,
          action: () => {
            if (!this.locked) {
              this.bannerText = this.currentRound.askText;
              this.promptPulseT = 0.4;
            }
          },
        });
        return;
      }

      // Final correct selection for the round
      if (this.currentRound.mode === 'order_desc') {
        this.orderStep = ORDER_SEQUENCE.length;
        card.orderNumber = ORDER_SEQUENCE.length;
      }

      this.locked = true;
      this.celebratingHit = true;
      this.hintActive = false;
      card.celebrateT = 2.0;

      const usePersonalName = getDeviceSpeechEnabled() && this.roundIndex % 2 === 1;
      const winLine = usePersonalName
        ? `${this.currentRound.winLabel}! Hebat, ${getChildName()}!`
        : this.currentRound.winText;
      card.feedbackCaption = winLine;
      card.feedbackTimer = 2.0;
      this.bannerText = winLine;
      this.promptPulseT = 0.65;

      this.audio.playSfx('sfx_star', { volume: 0.85 });
      this.audio.playPersonalizedVoice(
        this.currentRound.winVoiceKey,
        winLine,
        usePersonalName
      );
      this.callbacks.onReward(cx, cy, objDef.accentColor);

      this.advanceTimer = 1.9;
    } else {
      // Non-punitive feedback: name the tapped object and gently repeat the prompt
      this.wrongAttempts += 1;
      card.wobbleT = 0.55;
      const isText = getUkuranIsText(this.currentRound.objectKind, card.size);
      const isVoiceKey = getUkuranIsVoiceKey(this.currentRound.objectKind, card.size);

      card.feedbackCaption = isText;
      card.feedbackTimer = 2.2;
      this.bannerText = isText;
      this.promptPulseT = 0.45;

      this.audio.playSfx('sfx_wobble', { volume: 0.6 });
      this.audio.playVoice(isVoiceKey, isText);
      this.audio.playVoice(this.currentRound.askVoiceKey, this.currentRound.askText);

      this.pendingSteps = [];
      this.pendingSteps.push({
        delay: 1.55,
        action: () => {
          if (!this.locked) {
            this.bannerText = this.currentRound.askText;
            this.promptPulseT = 0.45;
          }
        },
      });

      if (this.wrongAttempts >= 2) {
        this.hintActive = true;
      }
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }

    for (let i = this.pendingSteps.length - 1; i >= 0; i--) {
      const step = this.pendingSteps[i];
      step.delay -= dt;
      if (step.delay <= 0) {
        this.pendingSteps.splice(i, 1);
        step.action();
      }
    }

    for (const c of this.cards) {
      if (c.wobbleT > 0) c.wobbleT = Math.max(0, c.wobbleT - dt);
      if (c.celebrateT > 0) c.celebrateT = Math.max(0, c.celebrateT - dt);
      if (c.feedbackTimer > 0) c.feedbackTimer = Math.max(0, c.feedbackTimer - dt);
    }

    if (!this.locked) {
      this.idleTimer += dt;
      if (!this.hintActive && this.idleTimer >= 8.0) {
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
              this.currentRound.offscreenPrompt || UKURAN_OFFSCREEN_PROMPT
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
    for (let i = 0; i < this.cards.length; i++) {
      this.drawCard(ctx, this.cards[i], time, i * 0.85);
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
    ctx.fillStyle = 'rgba(73, 182, 82, 0.18)';
    ctx.fill();

    drawRoundRect(ctx, -hw, -hh, r.w, r.h, 26);
    ctx.fillStyle = this.celebratingHit
      ? '#EDFAF3'
      : 'rgba(255, 253, 245, 0.96)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = this.celebratingHit ? '#52C488' : '#49B652';
    ctx.stroke();

    // Replay Speaker Button Circle on left
    const spkR = compact ? 18 : 23;
    const spkX = -hw + spkR + (compact ? 12 : 16);

    if (this.promptPulseT > 0) {
      const ripple = (time * 2.4) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - ripple) * 0.65;
      ctx.strokeStyle = '#49B652';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(spkX, 0, spkR + 4 + ripple * 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(spkX, 0, spkR, 0, Math.PI * 2);
    ctx.fillStyle = '#F0FBE9';
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#49B652';
    ctx.stroke();

    const s = spkR * 0.44;
    ctx.fillStyle = '#2D8A35';
    ctx.beginPath();
    ctx.moveTo(spkX - s * 0.9, -s * 0.45);
    ctx.lineTo(spkX - s * 0.3, -s * 0.45);
    ctx.lineTo(spkX + s * 0.25, -s * 0.9);
    ctx.lineTo(spkX + s * 0.25, s * 0.9);
    ctx.lineTo(spkX - s * 0.3, s * 0.45);
    ctx.lineTo(spkX - s * 0.9, s * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#2D8A35';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.55, -0.68, 0.68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.92, -0.68, 0.68);
    ctx.stroke();

    // Mini Tarsi Ukuran badge on right side of banner
    const tarsiR = compact ? 18 : 23;
    const tarsiX = hw - tarsiR - (compact ? 12 : 16);
    if (this.tarsiBadgeImg.complete && this.tarsiBadgeImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(tarsiX, 0, tarsiR, 0, Math.PI * 2);
      ctx.fillStyle = '#F0FBE9';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#9EE083';
      ctx.stroke();
      ctx.clip();
      const imgS = tarsiR * 2.15;
      ctx.drawImage(this.tarsiBadgeImg, tarsiX - imgS / 2, -imgS / 2 + 2, imgS, imgS);
      ctx.restore();
    }

    // Banner text centered between speaker and Tarsi badge
    const leftEdge = spkX + spkR + 10;
    const rightEdge = tarsiX - tarsiR - 10;
    const textAreaW = Math.max(100, rightEdge - leftEdge);
    const textCenterX = leftEdge + textAreaW / 2;

    const isLong = this.bannerText.length > 22;
    const fontSize = compact ? (isLong ? 15.5 : 20) : isLong ? 22 : 28;
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, textCenterX, 1, textAreaW);

    ctx.restore();
  }

  private drawCard(
    ctx: CanvasRenderingContext2D,
    card: UkuranCard,
    time: number,
    phaseOffset: number
  ): void {
    const objDef = UKURAN_OBJECTS[this.currentRound.objectKind];
    const r = card.rect;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const hw = r.w / 2;
    const hh = r.h / 2;
    const radius = Math.min(34, Math.min(r.w, r.h) * 0.22);
    const isTarget = card.size === this.getCurrentTargetSize();
    const showHint = this.hintActive && isTarget && !this.locked && card.orderNumber === 0;
    const isPickedOrder = card.orderNumber > 0;

    let scale = card.pressed ? 0.95 : 1;
    let offsetY = 0;
    let wobbleRot = 0;

    if (card.celebrateT > 0) {
      offsetY = -Math.abs(Math.sin(time * 9.5)) * 13;
      scale = 1.045 + Math.sin(time * 8) * 0.025;
    } else if (card.wobbleT > 0) {
      wobbleRot = Math.sin(card.wobbleT * Math.PI * 7) * 0.055 * (card.wobbleT / 0.55);
    } else if (showHint) {
      scale = 1 + Math.sin(time * 5.2) * 0.032;
    }

    ctx.save();
    ctx.translate(cx, cy + offsetY);
    ctx.rotate(wobbleRot);
    ctx.scale(scale, scale);

    // Golden pulsing halo when hint is active or celebrating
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
    ctx.fillStyle = isPickedOrder ? '#7FD4A8' : objDef.borderColor;
    ctx.fill();

    // Card surface
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, radius);
    ctx.fillStyle = isPickedOrder ? '#EDFAF3' : objDef.bgTint;
    ctx.fill();
    ctx.lineWidth = card.celebrateT > 0 || isPickedOrder ? 5.5 : 4.5;
    ctx.strokeStyle = card.celebrateT > 0 ? '#FFD166' : isPickedOrder ? '#52C488' : '#FFFFFF';
    ctx.stroke();

    // Inner clean stage frame
    const pad = Math.max(8, Math.min(14, Math.min(r.w, r.h) * 0.06));
    const stageW = r.w - pad * 2;
    const stageH = r.h - pad * 2;
    const stageX = -hw + pad;
    const stageY = -hh + pad;

    ctx.save();
    drawRoundRect(ctx, stageX, stageY, stageW, stageH, Math.max(14, radius - 8));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fill();
    ctx.clip();

    // Subtle soft ground shadow line inside stage so size/length comparison has a shared baseline
    const groundY = stageY + stageH * 0.86;
    ctx.strokeStyle = 'rgba(210, 190, 160, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(stageX + 18, groundY);
    ctx.lineTo(stageX + stageW - 18, groundY);
    ctx.stroke();

    if (objDef.orientation === 'horizontal') {
      this.drawHorizontalObject(
        ctx,
        this.currentRound.objectKind,
        card.size === 'panjang',
        stageX,
        stageY,
        stageW,
        stageH,
        time + phaseOffset
      );
    } else if (objDef.orientation === 'capacity') {
      this.drawCapacityObject(
        ctx,
        this.currentRound.objectKind,
        card.size,
        stageX,
        stageY,
        stageW,
        stageH,
        groundY,
        time + phaseOffset,
        card.celebrateT > 0
      );
    } else {
      this.drawScaledObject(
        ctx,
        this.currentRound.objectKind,
        card.size,
        stageX,
        stageY,
        stageW,
        stageH,
        groundY,
        time + phaseOffset,
        card.celebrateT > 0
      );
    }

    ctx.restore();

    // Numbered order badge (1, 2, 3) when picked in order_desc rounds
    if (isPickedOrder) {
      const badgeR = Math.max(18, Math.min(24, Math.min(r.w, r.h) * 0.12));
      const bx = hw - badgeR - 10;
      const by = -hh + badgeR + 10;
      ctx.beginPath();
      ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = '#52C488';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.font = `400 ${Math.round(badgeR * 1.15)}px 'LilitaOne', sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(card.orderNumber), bx, by + 1);
    }

    // Brief feedback pill at bottom of card when tapped (wrong or right)
    if (card.feedbackTimer > 0 && card.feedbackCaption) {
      const alpha = Math.min(1, card.feedbackTimer * 2.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      const pillH = Math.max(28, Math.min(36, r.h * 0.18));
      const pillW = Math.min(r.w - 20, 230);
      const pillY = hh - pillH - 10;

      drawRoundRect(ctx, -pillW / 2, pillY, pillW, pillH, pillH / 2);
      ctx.fillStyle = card.celebrateT > 0 ? '#52C488' : '#FFFDF5';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = card.celebrateT > 0 ? '#FFFFFF' : objDef.accentColor;
      ctx.stroke();

      const fSize = Math.min(18, Math.max(13, pillH * 0.52));
      ctx.font = `400 ${fSize}px 'LilitaOne', sans-serif`;
      ctx.fillStyle = card.celebrateT > 0 ? '#FFFFFF' : '#4A321F';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(card.feedbackCaption, 0, pillY + pillH / 2 + 1, pillW - 18);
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

      if (!isPickedOrder) {
        drawStar(ctx, hw - 22, -hh + 22, 14, 6.5, -time * 2.2);
        ctx.fillStyle = '#FFD166';
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawScaledObject(
    ctx: CanvasRenderingContext2D,
    kind: UkuranObjectKind,
    size: UkuranSizeKind,
    stageX: number,
    stageY: number,
    stageW: number,
    stageH: number,
    groundY: number,
    t: number,
    happy: boolean
  ): void {
    const img = this.spriteImgs[kind];
    const baseMax = Math.min(stageW * 0.94, stageH * 0.94);

    // Clear, unmistakable size contrast ratios for toddlers
    let factor = 0.98;
    if (size === 'sedang') {
      factor = 0.62;
    } else if (size === 'kecil') {
      factor = this.currentRound.choices.length === 2 ? 0.40 : 0.35;
    }

    const drawSize = baseMax * factor;
    const bob = happy
      ? -Math.abs(Math.sin(t * 10)) * 8
      : Math.sin(t * 2.4) * Math.max(2, drawSize * 0.016);
    const cx = stageX + stageW / 2;
    const bottomY = groundY - 4;
    const cy = bottomY - drawSize / 2 + bob;

    // Soft elliptical shadow on the baseline scaled to object width
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, groundY, drawSize * 0.34, Math.max(4, drawSize * 0.065), 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.14)';
    ctx.fill();
    ctx.restore();

    if (img && img.complete && img.naturalWidth > 0) {
      const aspect = img.naturalWidth / img.naturalHeight;
      let dw = drawSize;
      let dh = drawSize;
      if (aspect > 1) {
        dh = drawSize / aspect;
      } else {
        dw = drawSize * aspect;
      }
      ctx.drawImage(img, cx - dw / 2, bottomY - dh + bob, dw, dh);
    } else {
      // Clean fallback circle while image decodes
      ctx.beginPath();
      ctx.arc(cx, cy, drawSize * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = UKURAN_OBJECTS[kind].accentColor;
      ctx.fill();
    }
  }

  private drawCapacityObject(
    ctx: CanvasRenderingContext2D,
    kind: UkuranObjectKind,
    size: UkuranSizeKind,
    stageX: number,
    stageY: number,
    stageW: number,
    stageH: number,
    groundY: number,
    t: number,
    happy: boolean
  ): void {
    const img = this.stateSpriteImgs[`${kind}_${size}`];
    const maxW = stageW * 0.90;
    const maxH = (groundY - stageY) * 0.96;
    const cx = stageX + stageW / 2;
    const bottomY = groundY - 4;
    const bob = happy
      ? -Math.abs(Math.sin(t * 10)) * 9
      : Math.sin(t * 2.3) * Math.max(1.8, maxH * 0.014);

    // Uniform shadow on baseline so empty vs. full containers share identical footing
    const shadowRx = Math.min(maxW * 0.32, maxH * 0.34);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, groundY, shadowRx, Math.max(4, shadowRx * 0.19), 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.14)';
    ctx.fill();
    ctx.restore();

    if (img && img.complete && img.naturalWidth > 0) {
      const aspect = img.naturalWidth / img.naturalHeight;
      let dh = maxH;
      let dw = dh * aspect;
      if (dw > maxW) {
        dw = maxW;
        dh = dw / aspect;
      }
      ctx.drawImage(img, cx - dw / 2, bottomY - dh + bob, dw, dh);
    } else {
      // Clean fallback silhouette while image decodes
      const fallbackR = Math.min(maxW, maxH) * 0.32;
      ctx.beginPath();
      ctx.arc(cx, bottomY - fallbackR + bob, fallbackR, 0, Math.PI * 2);
      ctx.fillStyle = UKURAN_OBJECTS[kind].accentColor;
      ctx.fill();
    }
  }

  private drawHorizontalObject(
    ctx: CanvasRenderingContext2D,
    kind: UkuranObjectKind,
    isLong: boolean,
    stageX: number,
    stageY: number,
    stageW: number,
    stageH: number,
    t: number
  ): void {
    const padX = Math.max(20, stageW * 0.06);
    const maxLen = stageW - padX * 2;
    // Strong length contrast (88% vs 36% of stage width), left-aligned to the same start line so comparison is instant!
    const len = isLong ? maxLen * 0.90 : maxLen * 0.36;
    const startX = stageX + padX + (isLong ? 0 : maxLen * 0.02);
    const cy = stageY + stageH * 0.50 + Math.sin(t * 2.4) * 2.2;
    const thickness = Math.min(stageH * 0.44, 58);

    // Subtle start-line tick on the left so toddlers visually anchor both objects
    ctx.save();
    ctx.strokeStyle = 'rgba(180, 155, 120, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(stageX + padX - 4, stageY + 12);
    ctx.lineTo(stageX + padX - 4, stageY + stageH - 12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    if (kind === 'pensil') {
      this.drawHorizontalPencil(ctx, startX, cy, len, thickness);
    } else if (kind === 'ulat') {
      this.drawHorizontalCaterpillar(ctx, startX, cy, len, thickness, isLong, t);
    } else {
      this.drawHorizontalTrain(ctx, startX, cy, len, thickness, isLong, t);
    }
  }

  private drawHorizontalPencil(
    ctx: CanvasRenderingContext2D,
    x: number,
    cy: number,
    len: number,
    h: number
  ): void {
    const r = h / 2;
    const eraserW = Math.min(h * 0.65, len * 0.18);
    const ferruleW = Math.min(h * 0.35, len * 0.10);
    const tipW = Math.min(h * 1.15, len * 0.28);
    const bodyW = Math.max(20, len - eraserW - ferruleW - tipW);

    ctx.save();

    // Soft drop shadow
    drawRoundRect(ctx, x + 3, cy - r + 7, len - tipW * 0.3, h, r * 0.4);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.14)';
    ctx.fill();

    // Pink eraser cap
    drawRoundRect(ctx, x, cy - r, eraserW + 6, h, r * 0.45);
    ctx.fillStyle = '#FF8FA3';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#C94F68';
    ctx.stroke();

    // Silver metal ferrule
    const fx = x + eraserW;
    ctx.fillStyle = '#DCE3EC';
    ctx.fillRect(fx, cy - r, ferruleW, h);
    ctx.strokeStyle = '#8F9EB3';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(fx, cy - r, ferruleW, h);

    // Bright sunny-yellow hexagonal body (3 horizontal facets for chunky 3D look)
    const bx = fx + ferruleW;
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(bx, cy - r, bodyW, h);
    ctx.fillStyle = '#FFE399';
    ctx.fillRect(bx, cy - r, bodyW, h * 0.32);
    ctx.fillStyle = '#F4A926';
    ctx.fillRect(bx, cy + r - h * 0.30, bodyW, h * 0.30);
    ctx.strokeStyle = '#C98212';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, cy - r, bodyW, h);

    // Sharpened wooden cone
    const tx = bx + bodyW;
    ctx.beginPath();
    ctx.moveTo(tx, cy - r);
    ctx.lineTo(tx + tipW, cy);
    ctx.lineTo(tx, cy + r);
    ctx.closePath();
    ctx.fillStyle = '#F7D9A8';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#B88346';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Graphite tip
    const leadStart = tx + tipW * 0.65;
    const leadHalfH = r * 0.35;
    ctx.beginPath();
    ctx.moveTo(leadStart, cy - leadHalfH);
    ctx.lineTo(tx + tipW, cy);
    ctx.lineTo(leadStart, cy + leadHalfH);
    ctx.closePath();
    ctx.fillStyle = '#4A321F';
    ctx.fill();

    ctx.restore();
  }

  private drawHorizontalCaterpillar(
    ctx: CanvasRenderingContext2D,
    x: number,
    cy: number,
    len: number,
    h: number,
    isLong: boolean,
    t: number
  ): void {
    const segCount = isLong ? 7 : 2;
    const segR = Math.min(h * 0.56, len / (segCount * 1.15 + 1.1));
    const headR = segR * 1.12;
    const usableW = Math.max(segR * 2, len - headR * 1.8);
    const step = segCount > 1 ? usableW / segCount : segR * 1.4;
    const bodyColors = ['#65C466', '#82D65B', '#52B788', '#95D55B'];

    ctx.save();

    // Draw tail-to-head segments
    for (let i = 0; i < segCount; i++) {
      const sx = x + segR + i * step;
      const wave = Math.sin(t * 3.8 - i * 0.75) * 4;
      const sy = cy + wave;

      // Tiny cute legs
      ctx.fillStyle = '#3B7A3E';
      ctx.beginPath();
      ctx.arc(sx - segR * 0.25, sy + segR * 0.92, segR * 0.20, 0, Math.PI * 2);
      ctx.arc(sx + segR * 0.25, sy + segR * 0.92, segR * 0.20, 0, Math.PI * 2);
      ctx.fill();

      // Segment circle
      ctx.beginPath();
      ctx.arc(sx, sy, segR, 0, Math.PI * 2);
      ctx.fillStyle = bodyColors[i % bodyColors.length];
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#2D8A35';
      ctx.stroke();

      // Specular highlight
      ctx.beginPath();
      ctx.arc(sx - segR * 0.28, sy - segR * 0.28, segR * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fill();
    }

    // Smiling head on the right
    const hx = x + segR + segCount * step;
    const hy = cy + Math.sin(t * 3.8 - segCount * 0.75) * 4;

    // Cute antennae
    ctx.strokeStyle = '#2D8A35';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - headR * 0.2, hy - headR * 0.85);
    ctx.quadraticCurveTo(hx - headR * 0.35, hy - headR * 1.4, hx - headR * 0.1, hy - headR * 1.48);
    ctx.moveTo(hx + headR * 0.25, hy - headR * 0.85);
    ctx.quadraticCurveTo(hx + headR * 0.45, hy - headR * 1.4, hx + headR * 0.65, hy - headR * 1.42);
    ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.arc(hx - headR * 0.1, hy - headR * 1.48, 4.5, 0, Math.PI * 2);
    ctx.arc(hx + headR * 0.65, hy - headR * 1.42, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Head circle
    ctx.beginPath();
    ctx.arc(hx, hy, headR, 0, Math.PI * 2);
    ctx.fillStyle = '#49B652';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#26732D';
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(hx + headR * 0.12, hy - headR * 0.18, headR * 0.24, 0, Math.PI * 2);
    ctx.arc(hx + headR * 0.56, hy - headR * 0.18, headR * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3B2616';
    ctx.beginPath();
    ctx.arc(hx + headR * 0.18, hy - headR * 0.16, headR * 0.12, 0, Math.PI * 2);
    ctx.arc(hx + headR * 0.62, hy - headR * 0.16, headR * 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheek & smile
    ctx.fillStyle = 'rgba(255, 130, 140, 0.55)';
    ctx.beginPath();
    ctx.arc(hx - headR * 0.05, hy + headR * 0.16, headR * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3B2616';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(hx + headR * 0.34, hy + headR * 0.16, headR * 0.26, 0.15, Math.PI - 0.15);
    ctx.stroke();

    ctx.restore();
  }

  private drawHorizontalTrain(
    ctx: CanvasRenderingContext2D,
    x: number,
    cy: number,
    len: number,
    h: number,
    isLong: boolean,
    t: number
  ): void {
    const carCount = isLong ? 4 : 1; // carriages + engine
    const gap = 8;
    const totalCars = carCount + 1;
    const carW = Math.min(110, (len - gap * (totalCars - 1)) / totalCars);
    const carH = Math.min(h * 0.95, 52);
    const wheelR = Math.max(7, carH * 0.22);
    const baseY = cy + carH * 0.38;
    const colors = ['#FF6B6B', '#FFD166', '#52C488', '#9775FA'];

    ctx.save();

    // Draw carriages from left to right, locomotive at rightmost
    for (let i = 0; i < totalCars; i++) {
      const cx0 = x + i * (carW + gap);
      const isEngine = i === totalCars - 1;
      const bounce = Math.sin(t * 6 + i * 0.8) * 1.4;
      const topY = baseY - carH + bounce;

      // Connector bar to next car
      if (!isEngine) {
        ctx.fillStyle = '#6B584C';
        ctx.fillRect(cx0 + carW - 2, baseY - carH * 0.34 + bounce, gap + 4, 6);
      }

      if (isEngine) {
        // Puff of steam above smokestack
        const puff = (t * 0.9) % 1;
        ctx.save();
        ctx.globalAlpha = (1 - puff) * 0.65;
        ctx.fillStyle = '#D8ECFF';
        ctx.beginPath();
        ctx.arc(cx0 + carW * 0.72 - puff * 14, topY - 14 - puff * 14, 7 + puff * 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Smokestack
        drawRoundRect(ctx, cx0 + carW * 0.62, topY - 14, carW * 0.2, 18, 4);
        ctx.fillStyle = '#4A321F';
        ctx.fill();

        // Engine cab (left half) + boiler (right half)
        drawRoundRect(ctx, cx0, topY - 8, carW * 0.54, carH + 8, 10);
        ctx.fillStyle = '#4EA8DE';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#2B7BB9';
        ctx.stroke();

        // Cab window
        drawRoundRect(ctx, cx0 + 7, topY, carW * 0.36, carH * 0.42, 6);
        ctx.fillStyle = '#E8F7FF';
        ctx.fill();

        // Boiler front
        drawRoundRect(ctx, cx0 + carW * 0.46, topY + carH * 0.22, carW * 0.54, carH * 0.78, 10);
        ctx.fillStyle = '#FF6B6B';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#D64545';
        ctx.stroke();
      } else {
        // Colorful wooden carriage
        drawRoundRect(ctx, cx0, topY + 4, carW, carH - 4, 10);
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();

        // Cute window
        drawRoundRect(ctx, cx0 + carW * 0.22, topY + 13, carW * 0.56, carH * 0.38, 6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fill();
      }

      // Two wheels under each car
      const w1 = cx0 + carW * 0.26;
      const w2 = cx0 + carW * 0.74;
      for (const wx of [w1, w2]) {
        ctx.beginPath();
        ctx.arc(wx, baseY + 3, wheelR, 0, Math.PI * 2);
        ctx.fillStyle = '#4A321F';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FFD166';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(wx, baseY + 3, wheelR * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = '#FFD166';
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
