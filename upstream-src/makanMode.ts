import type { GameAudio } from './audio';
import { getChildName, getDeviceSpeechEnabled } from './childProfile';
import {
  getMakanRoundConfig,
  getMakanSetBounds,
  MAKAN_COUNT_WORDS,
  MAKAN_FOODS,
  MAKAN_OFFSCREEN_PROMPT,
} from './makanData';
import type {
  MakanFoodKind,
  MakanRoundConfig,
  MakanStateSnapshot,
  Rect,
} from './types';

interface MakanTrayItem {
  id: string;
  kind: MakanFoodKind;
  trayX: number;
  trayY: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  returnT: number;
  size: number;
  scale: number;
  rotation: number;
  state: 'tray' | 'dragging' | 'returning' | 'eaten';
  wobbleT: number;
  eatenAnimT: number;
}

type PendingStep = {
  delay: number;
  action: () => void;
};

export interface MakanCallbacks {
  onFeedSparkle: (x: number, y: number, color: string) => void;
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

export class MakanMode {
  private audio: GameAudio;
  private callbacks: MakanCallbacks;

  private tarsiOpenImg: HTMLImageElement | null = null;
  private tarsiMunchImg: HTMLImageElement | null = null;
  private tarsiHappyImg: HTMLImageElement | null = null;
  private foodImgs: Partial<Record<MakanFoodKind, HTMLImageElement>> = {};

  private roundIndex = 0;
  private currentRound: MakanRoundConfig = getMakanRoundConfig(0);
  private items: MakanTrayItem[] = [];
  private fedCount = 0;

  private promptRect: Rect = { x: 0, y: 0, w: 380, h: 68 };
  private tarsiStageRect: Rect = { x: 0, y: 0, w: 320, h: 320 };
  private trayRect: Rect = { x: 0, y: 0, w: 500, h: 240 };
  private mouthX = 0;
  private mouthY = 0;
  private mouthRadius = 78;

  private bannerText = 'Minta 2 apel merah!';
  private promptPulseT = 0;

  // Tarsi munching / reaction state
  private munchTimer = 0;
  private nyamBadgeText = '';
  private nyamBadgeT = 0;
  private wrongCaptionText = '';
  private wrongCaptionT = 0;
  private mouthNearGlow = 0;

  // Forgiving slide-to-grab single-finger drag state
  private activePointerId: number | null = null;
  private activeItem: MakanTrayItem | null = null;
  private isSlideGrabbing = false;
  private dragOffsetY = 0;

  private idleTimer = 0;
  private hintActive = false;
  private locked = false;
  private celebratingRound = false;
  private advanceTimer = 0;
  private pendingSteps: PendingStep[] = [];

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(audio: GameAudio, callbacks: MakanCallbacks) {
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
    if (!this.tarsiOpenImg) {
      this.tarsiOpenImg = this.loadImage('assets/sprites/tarsi_makan_open.png');
    }
    if (!this.tarsiMunchImg) {
      this.tarsiMunchImg = this.loadImage('assets/sprites/tarsi_makan_munch.png');
    }
    if (!this.tarsiHappyImg) {
      this.tarsiHappyImg = this.loadImage('assets/sprites/tarsi_senang.png');
    }
    const kinds = new Set<MakanFoodKind>([
      this.currentRound.targetFood,
      ...this.currentRound.trayFoods,
    ]);
    for (const kind of kinds) {
      if (!this.foodImgs[kind]) {
        this.foodImgs[kind] = this.loadImage(MAKAN_FOODS[kind].spritePath);
      }
    }
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getProgressInSet(): { completed: number; total: number } {
    const bounds = getMakanSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.celebratingRound ? 1 : 0),
      total: bounds.totalInSet,
    };
  }

  public getState(): MakanStateSnapshot {
    const bounds = getMakanSetBounds(this.roundIndex);
    return {
      roundIndex: this.roundIndex,
      targetFood: this.currentRound.targetFood,
      targetCount: this.currentRound.targetCount,
      fedCount: this.fedCount,
      completedInSet: bounds.posInSet + (this.celebratingRound ? 1 : 0),
      totalInSet: bounds.totalInSet,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
      draggingFood: this.activeItem ? this.activeItem.kind : null,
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
    this.currentRound = getMakanRoundConfig(this.roundIndex);
    this.ensureRoundSpritesLoaded();
    this.fedCount = 0;
    this.activePointerId = null;
    this.activeItem = null;
    this.isSlideGrabbing = false;
    this.munchTimer = 0;
    this.nyamBadgeT = 0;
    this.wrongCaptionT = 0;
    this.mouthNearGlow = 0;
    this.idleTimer = 0;
    this.hintActive = false;
    this.locked = false;
    this.celebratingRound = false;
    this.clearPending();

    this.bannerText = this.currentRound.askText;
    this.promptPulseT = 0.65;

    // Preload all voice keys for this round
    const voiceKeys = new Set<string>([
      this.currentRound.askVoiceKey,
      this.currentRound.winVoiceKey,
      'vo_makan_celebrate',
      'vo_hitung_1',
      'vo_hitung_2',
      'vo_hitung_3',
      'vo_hitung_4',
      'vo_hitung_5',
    ]);
    for (const kind of this.currentRound.trayFoods) {
      voiceKeys.add(MAKAN_FOODS[kind].isVoiceKey);
    }
    this.audio.preloadVoiceKeys([...voiceKeys]);

    this.items = this.currentRound.trayFoods.map((kind, i) => ({
      id: `makan_${this.roundIndex}_${i}`,
      kind,
      trayX: 0,
      trayY: 0,
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      returnT: 1,
      size: 92,
      scale: 1,
      rotation: 0,
      state: 'tray',
      wobbleT: 0,
      eatenAnimT: 0,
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
    const sidePad = compact ? 14 : Math.max(24, w * 0.04);

    // 1. Top Prompt Banner
    const promptH = compact ? 52 : 68;
    const promptW = Math.min(w - sidePad * 2, compact ? 420 : 600);
    const promptY = this.hudBottom + (compact ? 2 : 8);
    this.promptRect = {
      x: (w - promptW) / 2,
      y: promptY,
      w: promptW,
      h: promptH,
    };

    const contentTop = this.promptRect.y + this.promptRect.h + (compact ? 10 : 18);
    const bottomPad = compact ? 14 : 24;
    const availH = Math.max(200, h - contentTop - bottomPad);
    const availW = Math.max(280, w - sidePad * 2);

    if (this.isPortrait) {
      // Portrait: Tarsi eating stage on upper half, wooden fruit tray on lower half
      const gap = compact ? 12 : 16;
      const tarsiH = Math.min(availH * 0.48, 340);
      const tarsiW = Math.min(availW, 440);
      this.tarsiStageRect = {
        x: (w - tarsiW) / 2,
        y: contentTop,
        w: tarsiW,
        h: tarsiH,
      };

      const trayY = this.tarsiStageRect.y + this.tarsiStageRect.h + gap;
      const trayH = Math.max(130, contentTop + availH - trayY);
      this.trayRect = {
        x: sidePad,
        y: trayY,
        w: availW,
        h: trayH,
      };
    } else {
      // Landscape: Tarsi stage on left (42%), wooden fruit table on right (58%)
      const gap = compact ? 14 : 24;
      const totalW = Math.min(availW, 1100);
      const startX = (w - totalW) / 2;
      const tarsiW = Math.round(totalW * 0.42);
      const trayW = totalW - tarsiW - gap;
      const stageH = Math.min(availH, 480);
      const stageY = contentTop + (availH - stageH) / 2;

      this.tarsiStageRect = {
        x: startX,
        y: stageY,
        w: tarsiW,
        h: stageH,
      };

      this.trayRect = {
        x: startX + tarsiW + gap,
        y: stageY,
        w: trayW,
        h: stageH,
      };
    }

    // Compute Tarsi's mouth center inside tarsiStageRect
    const spriteAreaH = this.tarsiStageRect.h - (compact ? 54 : 70);
    const spriteSize = Math.min(this.tarsiStageRect.w * 0.86, spriteAreaH * 0.98);
    const spriteCenterX = this.tarsiStageRect.x + this.tarsiStageRect.w / 2;
    const spriteTopY = this.tarsiStageRect.y + (compact ? 6 : 10);
    // Mouth in tarsi_makan_open.png sits around center X, ~46% from top of sprite
    this.mouthX = spriteCenterX;
    this.mouthY = spriteTopY + spriteSize * 0.47;
    this.mouthRadius = Math.max(compact ? 62 : 84, spriteSize * 0.34);

    // Lay out food items in trayRect in 1 or 2 clean rows
    const count = this.items.length;
    if (count === 0) return;

    const padX = compact ? 14 : 24;
    const padY = compact ? 14 : 22;
    const innerW = Math.max(140, this.trayRect.w - padX * 2);
    const innerH = Math.max(100, this.trayRect.h - padY * 2);

    const rows = count <= 3 ? 1 : 2;
    const topCols = rows === 1 ? count : Math.ceil(count / 2);
    const botCols = rows === 1 ? 0 : count - topCols;
    const maxCols = Math.max(topCols, botCols);
    const gapX = compact ? 10 : 18;
    const gapY = compact ? 10 : 18;

    const cellW = (innerW - gapX * (maxCols - 1)) / maxCols;
    const cellH = (innerH - gapY * (rows - 1)) / rows;
    const itemSize = Math.max(64, Math.min(cellW * 0.92, cellH * 0.92, compact ? 104 : 134));

    const totalGridH = rows * itemSize + (rows - 1) * gapY;
    const startY = this.trayRect.y + padY + (innerH - totalGridH) / 2;

    this.items.forEach((item, i) => {
      const row = rows === 1 || i < topCols ? 0 : 1;
      const col = row === 0 ? i : i - topCols;
      const colsInRow = row === 0 ? topCols : botCols;
      const rowW = colsInRow * itemSize + (colsInRow - 1) * gapX;
      const startX = this.trayRect.x + padX + (innerW - rowW) / 2;
      const tx = startX + col * (itemSize + gapX) + itemSize / 2;
      const ty = startY + row * (itemSize + gapY) + itemSize / 2;

      item.trayX = tx;
      item.trayY = ty;
      item.size = itemSize;
      if (item.state === 'tray') {
        item.x = tx;
        item.y = ty;
      } else if (item.state === 'returning') {
        item.startX = item.x;
        item.startY = item.y;
      }
    });
  }

  private findGrabCandidate(x: number, y: number): MakanTrayItem | null {
    let best: MakanTrayItem | null = null;
    let bestDist = Infinity;
    for (const item of this.items) {
      if (item.state !== 'tray' && item.state !== 'returning') continue;
      const hitR = item.size * 0.62;
      const dist = Math.hypot(x - item.x, y - item.y);
      if (dist <= hitR && dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    return best;
  }

  private grabItem(
    item: MakanTrayItem,
    pointerId: number,
    x: number,
    y: number,
    isTouch: boolean
  ): void {
    this.activePointerId = pointerId;
    this.activeItem = item;
    this.isSlideGrabbing = false;
    this.idleTimer = 0;
    this.hintActive = false;

    item.state = 'dragging';
    item.wobbleT = 0;
    item.rotation = 0;
    this.dragOffsetY = isTouch ? -Math.min(40, item.size * 0.34) : 0;
    item.x = x;
    item.y = y + this.dragOffsetY;

    this.audio.playSfx('sfx_pickup', { volume: 0.9, jitter: 0.05 });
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

    const candidate = this.findGrabCandidate(x, y);
    if (candidate) {
      this.grabItem(candidate, pointerId, x, y, isTouch);
      return;
    }

    // Tapping Tarsi repeats the prompt cheerfully
    if (hitRect(x, y, this.tarsiStageRect, 6)) {
      this.audio.playSfx('sfx_click');
      this.speakTargetPrompt();
      return;
    }

    // Slide-to-grab: remember pointer so sliding onto a fruit grabs it seamlessly
    this.activePointerId = pointerId;
    this.isSlideGrabbing = true;
  }

  public onPointerMove(pointerId: number, x: number, y: number, isTouch = false): void {
    if (this.locked) return;
    if (this.activePointerId !== pointerId) return;

    if (this.isSlideGrabbing && !this.activeItem) {
      const candidate = this.findGrabCandidate(x, y);
      if (candidate) {
        this.grabItem(candidate, pointerId, x, y, isTouch);
      }
      return;
    }

    if (this.activeItem) {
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

    // Generous drop check on Tarsi's mouth / stage area
    const distToMouth = Math.hypot(item.x - this.mouthX, item.y - this.mouthY);
    const inStage = hitRect(item.x, item.y, this.tarsiStageRect, 24);
    const droppedOnTarsi = distToMouth <= this.mouthRadius * 1.45 || inStage;

    if (droppedOnTarsi) {
      if (item.kind === this.currentRound.targetFood) {
        this.feedItemToTarsi(item);
      } else {
        // Non-punitive wobble & gentle bounce back while naming what it is
        this.bounceItemHome(item, true);
      }
    } else {
      // Dropped outside Tarsi's mouth — smoothly return to tray without wobble
      this.bounceItemHome(item, false);
    }
  }

  private feedItemToTarsi(item: MakanTrayItem): void {
    item.state = 'eaten';
    item.eatenAnimT = 0.001;
    item.x = this.mouthX;
    item.y = this.mouthY;

    this.fedCount += 1;
    this.idleTimer = 0;
    this.hintActive = false;
    this.munchTimer = 1.05;
    this.wrongCaptionT = 0;

    const foodDef = MAKAN_FOODS[item.kind];
    const countInfo = MAKAN_COUNT_WORDS[this.fedCount] ?? {
      word: `${this.fedCount}!`,
      voiceKey: 'vo_hitung_5',
    };

    this.nyamBadgeText = `${countInfo.word} Nyam!`;
    this.nyamBadgeT = 1.35;

    this.audio.playSoundEffect('sfx_makan_nyam', { volume: 1.0, jitter: 0.04 });
    this.callbacks.onFeedSparkle(this.mouthX, this.mouthY, foodDef.accentColor);

    if (this.fedCount >= this.currentRound.targetCount) {
      // Round complete!
      this.locked = true;
      this.celebratingRound = true;
      this.bannerText = this.currentRound.winText;
      this.promptPulseT = 0.8;

      this.audio.playVoice(countInfo.voiceKey, countInfo.word);
      this.callbacks.onReward(this.mouthX, this.mouthY - 12, foodDef.accentColor);

      const useDeviceSpeech = getDeviceSpeechEnabled();
      const childName = getChildName();
      this.schedule(0.65, () => {
        this.audio.playSfx('sfx_star', { volume: 0.9 });
        this.audio.playPersonalizedVoice(
          this.currentRound.winVoiceKey,
          `${this.currentRound.winText} Hebat, ${childName}!`,
          useDeviceSpeech
        );
      });

      this.advanceTimer = 3.2;
    } else {
      // Count aloud crisply in Indonesian ("Satu!", "Dua!", "Tiga!")
      this.audio.playVoice(countInfo.voiceKey, countInfo.word);
    }
  }

  private bounceItemHome(item: MakanTrayItem, wrongFood: boolean): void {
    item.state = 'returning';
    item.startX = item.x;
    item.startY = item.y;
    item.returnT = 0;
    item.wobbleT = wrongFood ? 0.52 : 0;

    if (wrongFood) {
      const def = MAKAN_FOODS[item.kind];
      this.wrongCaptionText = def.isText;
      this.wrongCaptionT = 2.0;
      this.audio.playSfx('sfx_wobble', { volume: 0.72 });
      this.audio.playVoice(def.isVoiceKey, def.isText);
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }
    if (this.munchTimer > 0) {
      this.munchTimer = Math.max(0, this.munchTimer - dt);
    }
    if (this.nyamBadgeT > 0) {
      this.nyamBadgeT = Math.max(0, this.nyamBadgeT - dt);
    }
    if (this.wrongCaptionT > 0) {
      this.wrongCaptionT = Math.max(0, this.wrongCaptionT - dt);
    }

    // Process scheduled steps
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

    // Auto-advance after round completion (wait until speech finishes)
    if (this.advanceTimer > 0) {
      this.advanceTimer -= dt;
      if (this.advanceTimer <= 0 && !this.audio.isSpeaking()) {
        this.advanceTimer = 0;
        if (this.currentRound.isSetEnd) {
          this.callbacks.onMilestoneComplete(
            this.currentRound.offscreenPrompt || MAKAN_OFFSCREEN_PROMPT
          );
        } else {
          this.nextRound();
        }
        return;
      } else if (this.advanceTimer <= 0) {
        this.advanceTimer = 0.25;
      }
    }

    // Idle helper trigger (~6.5s)
    if (!this.locked && !this.activeItem) {
      this.idleTimer += dt;
      if (!this.hintActive && this.idleTimer >= 6.5) {
        this.hintActive = true;
      }
    }

    // Mouth glow when dragging an item near Tarsi
    let targetNearGlow = 0;
    if (this.activeItem) {
      const dist = Math.hypot(this.activeItem.x - this.mouthX, this.activeItem.y - this.mouthY);
      if (dist < this.mouthRadius * 1.9 || hitRect(this.activeItem.x, this.activeItem.y, this.tarsiStageRect, 20)) {
        targetNearGlow = 1;
      }
    }
    this.mouthNearGlow += (targetNearGlow - this.mouthNearGlow) * Math.min(1, dt * 12);

    // Update food items
    for (const item of this.items) {
      const targetScale = item.state === 'dragging' ? 1.16 : 1.0;
      item.scale += (targetScale - item.scale) * Math.min(1, dt * 14);

      if (item.state === 'returning') {
        item.returnT = Math.min(1, item.returnT + dt * 3.6);
        const ease = 1 - Math.pow(1 - item.returnT, 3);
        item.x = item.startX + (item.trayX - item.startX) * ease;
        item.y = item.startY + (item.trayY - item.startY) * ease;
        if (item.returnT >= 1) {
          item.state = 'tray';
          item.x = item.trayX;
          item.y = item.trayY;
        }
      }

      if (item.wobbleT > 0) {
        item.wobbleT = Math.max(0, item.wobbleT - dt);
        item.rotation = Math.sin(item.wobbleT * 28) * 0.22 * (item.wobbleT / 0.52);
      } else {
        item.rotation *= Math.max(0, 1 - dt * 12);
      }

      if (item.state === 'eaten' && item.eatenAnimT < 1) {
        item.eatenAnimT = Math.min(1, item.eatenAnimT + dt * 4.5);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawPromptBanner(ctx, time);
    this.drawTarsiStage(ctx, time);
    this.drawFoodTray(ctx, time);
    if (this.hintActive && !this.locked && !this.activeItem) {
      this.drawIdleGuide(ctx, time);
    }
    // Draw dragged item on very top
    if (this.activeItem) {
      this.drawFoodItem(ctx, this.activeItem, time, true);
    }
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const foodDef = MAKAN_FOODS[this.currentRound.targetFood];
    const pulse = this.promptPulseT > 0 ? 1 + Math.sin(this.promptPulseT * Math.PI * 3) * 0.03 : 1;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);

    // Shadow
    drawRoundRect(ctx, -r.w / 2, -r.h / 2 + 4, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(130, 86, 38, 0.16)';
    ctx.fill();

    // Pill body
    drawRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, r.h / 2);
    ctx.fillStyle = '#FFFDF7';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = foodDef.accentColor;
    ctx.stroke();

    // Left mini target fruit badge
    const iconSize = r.h * 0.72;
    const img = this.foodImgs[this.currentRound.targetFood];
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -r.w / 2 + 12, -iconSize / 2, iconSize, iconSize);
    }

    // Prompt text
    const fontSize = this.isCompactPhone ? 20 : 28;
    ctx.font = `400 ${fontSize}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, 12, 1, r.w - iconSize - 42);

    // Subtle speaker cue on right
    const spkX = r.w / 2 - 26;
    const waveAlpha = 0.55 + 0.35 * Math.sin(time * 4.5);
    ctx.strokeStyle = foodDef.accentColor;
    ctx.globalAlpha = waveAlpha;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spkX - 4, 0, 7, -0.65, 0.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(spkX - 4, 0, 12, -0.7, 0.7);
    ctx.stroke();

    ctx.restore();
  }

  private drawTarsiStage(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.tarsiStageRect;
    const foodDef = MAKAN_FOODS[this.currentRound.targetFood];
    const compact = this.isCompactPhone;

    ctx.save();
    // Cozy stage card behind Tarsi
    drawRoundRect(ctx, r.x, r.y + 5, r.w, r.h, 30);
    ctx.fillStyle = 'rgba(130, 86, 38, 0.14)';
    ctx.fill();

    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 30);
    ctx.fillStyle = '#FFFDF6';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = this.mouthNearGlow > 0.2 ? foodDef.accentColor : '#F2CFA0';
    ctx.stroke();

    // Warm radial highlight behind Tarsi
    const grad = ctx.createRadialGradient(
      this.mouthX,
      this.mouthY,
      14,
      this.mouthX,
      this.mouthY,
      Math.max(r.w, r.h) * 0.55
    );
    grad.addColorStop(0, this.mouthNearGlow > 0.2 ? 'rgba(255, 214, 102, 0.45)' : 'rgba(255, 232, 173, 0.35)');
    grad.addColorStop(1, 'rgba(255, 253, 246, 0)');
    ctx.fillStyle = grad;
    drawRoundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 26);
    ctx.fill();

    // Choose Tarsi sprite & bouncy animation
    let sprite = this.tarsiOpenImg;
    let scaleX = 1;
    let scaleY = 1;
    let offsetY = Math.sin(time * 2.6) * 3;

    if (this.celebratingRound) {
      sprite = this.tarsiHappyImg;
      const bounce = Math.abs(Math.sin(time * 7));
      offsetY = -bounce * 12;
      scaleX = 1 - bounce * 0.04;
      scaleY = 1 + bounce * 0.05;
    } else if (this.munchTimer > 0) {
      sprite = this.tarsiMunchImg;
      const chew = Math.sin(this.munchTimer * 26);
      scaleX = 1 + chew * 0.06;
      scaleY = 1 - chew * 0.06;
      offsetY = -Math.abs(chew) * 5;
    } else if (this.mouthNearGlow > 0.25) {
      const eager = 1 + 0.05 * this.mouthNearGlow + Math.sin(time * 10) * 0.02;
      scaleX = eager;
      scaleY = eager;
    }

    const slotsBarH = compact ? 48 : 60;
    const spriteAreaH = r.h - slotsBarH - (compact ? 10 : 14);
    const spriteSize = Math.min(r.w * 0.86, spriteAreaH * 0.98);
    const sx = r.x + r.w / 2;
    const sy = r.y + (compact ? 6 : 10) + spriteSize / 2 + offsetY;

    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(scaleX, scaleY);
      ctx.drawImage(sprite, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
      ctx.restore();
    }

    // Pulsing target ring around Tarsi's mouth while dragging or hinting
    if (!this.locked && (this.mouthNearGlow > 0.08 || this.activeItem)) {
      const ringPulse = 1 + Math.sin(time * 7) * 0.07;
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.mouthX, this.mouthY, this.mouthRadius * 0.56 * ringPulse, 0, Math.PI * 2);
      ctx.strokeStyle = foodDef.accentColor;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.35 + 0.5 * this.mouthNearGlow;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.restore();
    }

    // Floating "Satu! Nyam!" celebration bubble on munch
    if (this.nyamBadgeT > 0 && this.nyamBadgeText) {
      const alpha = Math.min(1, this.nyamBadgeT * 2.2);
      const lift = (1.35 - this.nyamBadgeT) * 26;
      ctx.save();
      ctx.globalAlpha = alpha;
      const bx = this.mouthX;
      const by = r.y + (compact ? 30 : 38) - lift * 0.4;
      ctx.font = `400 ${compact ? 22 : 30}px LilitaOne, sans-serif`;
      const tw = ctx.measureText(this.nyamBadgeText).width + 30;
      const bh = compact ? 36 : 44;
      drawRoundRect(ctx, bx - tw / 2, by - bh / 2, tw, bh, bh / 2);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.fillStyle = '#5C3D1E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.nyamBadgeText, bx, by + 1);
      ctx.restore();
    }

    // Gentle non-punitive caption when a wrong fruit is dropped
    if (this.wrongCaptionT > 0 && this.wrongCaptionText) {
      const alpha = Math.min(1, this.wrongCaptionT * 2);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${compact ? 16 : 20}px VarelaRound, sans-serif`;
      const tw = ctx.measureText(this.wrongCaptionText).width + 28;
      const bh = compact ? 32 : 38;
      const bx = r.x + r.w / 2;
      const by = r.y + (compact ? 28 : 34);
      drawRoundRect(ctx, bx - tw / 2, by - bh / 2, tw, bh, bh / 2);
      ctx.fillStyle = '#FFF7E2';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#E6B87A';
      ctx.stroke();
      ctx.fillStyle = '#6B4E31';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.wrongCaptionText, bx, by + 1);
      ctx.restore();
    }

    // Visual counting slots bar at bottom of Tarsi stage (shows 1..targetCount fruits fed!)
    const total = this.currentRound.targetCount;
    const slotGap = compact ? 8 : 12;
    const slotSize = Math.min(compact ? 38 : 48, (r.w - 32 - slotGap * (total - 1)) / total);
    const barW = total * slotSize + (total - 1) * slotGap;
    const barStartX = r.x + (r.w - barW) / 2;
    const barY = r.y + r.h - slotsBarH + (slotsBarH - slotSize) / 2 - 4;
    const targetImg = this.foodImgs[this.currentRound.targetFood];

    for (let i = 0; i < total; i++) {
      const cx = barStartX + i * (slotSize + slotGap) + slotSize / 2;
      const cy = barY + slotSize / 2;
      const filled = i < this.fedCount;

      ctx.beginPath();
      ctx.arc(cx, cy, slotSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = filled ? foodDef.bgTint : '#F4ECE0';
      ctx.fill();
      ctx.lineWidth = filled ? 3.2 : 2.2;
      ctx.strokeStyle = filled ? foodDef.accentColor : '#D8C5A8';
      if (!filled) ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (targetImg && targetImg.complete && targetImg.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = filled ? 1 : 0.26;
        const iconS = slotSize * 0.74;
        ctx.drawImage(targetImg, cx - iconS / 2, cy - iconS / 2, iconS, iconS);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawFoodTray(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.trayRect;

    ctx.save();
    // Wooden table / tray container
    drawRoundRect(ctx, r.x, r.y + 6, r.w, r.h, 28);
    ctx.fillStyle = 'rgba(130, 86, 38, 0.18)';
    ctx.fill();

    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 28);
    const trayGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    trayGrad.addColorStop(0, '#FFF5E1');
    trayGrad.addColorStop(1, '#F6DFB8');
    ctx.fillStyle = trayGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#DFB47A';
    ctx.stroke();

    // Inner recessed tray mat
    drawRoundRect(ctx, r.x + 10, r.y + 10, r.w - 20, r.h - 20, 20);
    ctx.fillStyle = 'rgba(255, 253, 247, 0.62)';
    ctx.fill();

    // Draw all non-dragged items
    for (const item of this.items) {
      if (item === this.activeItem) continue;
      if (item.state === 'eaten' && item.eatenAnimT >= 1) continue;
      this.drawFoodItem(ctx, item, time, false);
    }

    ctx.restore();
  }

  private drawFoodItem(
    ctx: CanvasRenderingContext2D,
    item: MakanTrayItem,
    time: number,
    isDragged: boolean
  ): void {
    const img = this.foodImgs[item.kind];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const foodDef = MAKAN_FOODS[item.kind];
    const isHintTarget =
      this.hintActive &&
      item.state === 'tray' &&
      item.kind === this.currentRound.targetFood &&
      this.items.find((it) => it.state === 'tray' && it.kind === this.currentRound.targetFood) ===
        item;

    ctx.save();
    let drawScale = item.scale;
    let alpha = 1;
    if (item.state === 'eaten') {
      drawScale = Math.max(0.05, 1 - item.eatenAnimT);
      alpha = 1 - item.eatenAnimT;
    } else if (isHintTarget) {
      drawScale *= 1 + Math.sin(time * 6) * 0.07;
    }

    ctx.globalAlpha = alpha;
    ctx.translate(item.x, item.y);

    // Subtle soft shadow under fruit
    ctx.beginPath();
    ctx.ellipse(
      0,
      item.size * (isDragged ? 0.44 : 0.36),
      item.size * (isDragged ? 0.36 : 0.32),
      item.size * 0.11,
      0,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = isDragged ? 'rgba(92, 61, 30, 0.22)' : 'rgba(92, 61, 30, 0.14)';
    ctx.fill();

    // Hint glow ring
    if (isHintTarget) {
      ctx.beginPath();
      ctx.arc(0, 0, item.size * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.32)';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = foodDef.accentColor;
      ctx.stroke();
    }

    ctx.rotate(item.rotation);
    ctx.scale(drawScale, drawScale);
    ctx.drawImage(img, -item.size / 2, -item.size / 2, item.size, item.size);
    ctx.restore();
  }

  private drawIdleGuide(ctx: CanvasRenderingContext2D, time: number): void {
    const targetItem = this.items.find(
      (it) => it.state === 'tray' && it.kind === this.currentRound.targetFood
    );
    if (!targetItem) return;

    const foodDef = MAKAN_FOODS[targetItem.kind];
    const ctrlX = (targetItem.x + this.mouthX) / 2;
    const ctrlY = Math.min(targetItem.y, this.mouthY) - 65;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(targetItem.x, targetItem.y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, this.mouthX, this.mouthY);
    ctx.strokeStyle = foodDef.accentColor;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.setLineDash([12, 12]);
    ctx.lineDashOffset = -time * 42;
    ctx.globalAlpha = 0.72;
    ctx.stroke();
    ctx.setLineDash([]);

    // Moving glowing dot along guide arc
    const t = (time * 0.65) % 1;
    const inv = 1 - t;
    const px = inv * inv * targetItem.x + 2 * inv * t * ctrlX + t * t * this.mouthX;
    const py = inv * inv * targetItem.y + 2 * inv * t * ctrlY + t * t * this.mouthY;
    ctx.beginPath();
    ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD166';
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.restore();
  }
}
