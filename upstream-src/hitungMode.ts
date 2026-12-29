import type { GameAudio } from './audio';
import { getChildName, getDeviceSpeechEnabled, getHitungMaxCount } from './childProfile';
import {
  getHitungCountForRound,
  getHitungNumberWord,
  getHitungObjectForRound,
  getHitungTotalPraise,
  HITUNG_OBJECTS,
  HITUNG_OFFSCREEN_PROMPT,
} from './hitungData';
import { drawStar } from './shapes';
import type {
  HitungObjectDefinition,
  HitungObjectKind,
  HitungStateSnapshot,
  Rect,
} from './types';

export interface HitungCallbacks {
  onCountSparkle: (x: number, y: number, color: string) => void;
  onReward: (x: number, y: number, color: string) => void;
  onMilestoneComplete: (offscreenPrompt: string) => void;
}

interface HitungSlot {
  number: number; // 1..N
  rect: Rect;
  filledByCopyIndex: number | null;
  popT: number;
}

interface HitungCopy {
  index: number;
  homeRect: Rect;
  counted: boolean;
  assignedSlotIndex: number | null;
  flyT: number; // 0 -> 1 when animating from homeRect to slot.rect
  fromX: number;
  fromY: number;
  fromW: number;
  fromH: number;
  celebrateT: number;
}

type PendingStep = {
  delay: number;
  action: () => void;
};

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

export class HitungMode {
  private audio: GameAudio;
  private callbacks: HitungCallbacks;

  private tarsiHitungImg: HTMLImageElement;
  private objectImgs: Record<HitungObjectKind, HTMLImageElement>;

  private roundIndex = 0;
  private completedInSet = 0;
  private totalRoundsCompleted = 0;
  private currentObj: HitungObjectDefinition = HITUNG_OBJECTS[0];
  private targetCount = 2;
  private countedCount = 0;

  private slots: HitungSlot[] = [];
  private copies: HitungCopy[] = [];

  private promptRect: Rect = { x: 0, y: 0, w: 360, h: 68 };
  private slotsPanelRect: Rect = { x: 0, y: 0, w: 600, h: 160 };
  private promptPulseT = 0;
  private bannerText = 'Ayo hitung bola!';

  // Lift-based pointer tracking (touching empty space and sliding onto a copy works!)
  private activePointerId: number | null = null;
  private hoveredCopyIndex = -1;

  private locked = false;
  private celebratingRound = false;
  private idleTimer = 0;
  private hintActive = false;

  private pendingSteps: PendingStep[] = [];
  private advanceTimer = 0;

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(audio: GameAudio, callbacks: HitungCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;

    this.tarsiHitungImg = this.loadImage('assets/sprites/tarsi_hitung_picker.png');
    this.objectImgs = {} as Record<HitungObjectKind, HTMLImageElement>;
    for (const obj of HITUNG_OBJECTS) {
      this.objectImgs[obj.kind] = this.loadImage(obj.spritePath);
    }
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  public getPickerMascotImage(): HTMLImageElement {
    return this.tarsiHitungImg;
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getProgressInSet(): { completed: number; total: number } {
    return {
      completed: Math.min(5, this.completedInSet),
      total: 5,
    };
  }

  public getState(): HitungStateSnapshot {
    return {
      roundIndex: this.roundIndex,
      objectKind: this.currentObj.kind,
      targetCount: this.targetCount,
      countedCount: this.countedCount,
      maxCountLimit: getHitungMaxCount(),
      completedInSet: this.completedInSet,
      totalInSet: 5,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
    };
  }

  public getCopyRects(): Array<{ index: number; rect: Rect; counted: boolean }> {
    return this.copies.map((c) => ({
      index: c.index,
      rect: { ...c.homeRect },
      counted: c.counted,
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

  private schedule(delay: number, action: () => void): void {
    this.pendingSteps.push({ delay: Math.max(0, delay), action });
  }

  public syncMaxCount(): void {
    // If parent lowered maxCount below current unstarted round, reload cleanly
    const maxLimit = getHitungMaxCount();
    const expected = getHitungCountForRound(this.roundIndex, maxLimit);
    if (this.countedCount === 0 && !this.locked && expected !== this.targetCount) {
      this.loadRound(this.roundIndex, false);
    }
  }

  public startSession(playCue = true): void {
    this.completedInSet = 0;
    this.loadRound(0, playCue);
  }

  public continueAfterCelebration(): void {
    this.completedInSet = 0;
    this.loadRound(this.roundIndex + 1, true);
  }

  public loadRound(index: number, playCue = true): void {
    this.roundIndex = Math.max(0, Math.floor(index));
    this.currentObj = getHitungObjectForRound(this.roundIndex);
    this.targetCount = getHitungCountForRound(this.roundIndex, getHitungMaxCount());
    this.countedCount = 0;
    this.activePointerId = null;
    this.hoveredCopyIndex = -1;
    this.locked = false;
    this.celebratingRound = false;
    this.idleTimer = 0;
    this.hintActive = false;
    this.clearPending();

    this.bannerText = `Ayo hitung ${this.currentObj.nounLower}!`;
    this.promptPulseT = 0.6;

    this.slots = [];
    this.copies = [];
    for (let i = 0; i < this.targetCount; i++) {
      this.slots.push({
        number: i + 1,
        rect: { x: 0, y: 0, w: 90, h: 90 },
        filledByCopyIndex: null,
        popT: 0,
      });
      this.copies.push({
        index: i,
        homeRect: { x: 0, y: 0, w: 100, h: 100 },
        counted: false,
        assignedSlotIndex: null,
        flyT: 0,
        fromX: 0,
        fromY: 0,
        fromW: 100,
        fromH: 100,
        celebrateT: 0,
      });
    }

    this.layoutElements();

    if (playCue) {
      this.speakRoundPrompt();
    }
  }

  public nextRound(): void {
    this.loadRound(this.roundIndex + 1, true);
  }

  public speakRoundPrompt(): void {
    if (this.locked) return;
    this.promptPulseT = 0.65;
    this.idleTimer = 0;
    const text = `Ayo hitung ${this.currentObj.nounLower}!`;
    this.bannerText = text;
    this.audio.playVoice('vo_hitung_intro', text);
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 14 : Math.max(24, w * 0.045);

    // 1. Top Prompt Banner
    const promptH = compact ? 50 : 66;
    const promptW = Math.min(w - sidePad * 2, compact ? 390 : 520);
    const promptY = this.hudBottom + (compact ? 2 : 6);

    this.promptRect = {
      x: (w - promptW) / 2,
      y: promptY,
      w: promptW,
      h: promptH,
    };

    const count = this.slots.length;
    if (count === 0) return;

    const contentTop = this.promptRect.y + this.promptRect.h + (compact ? 8 : 16);
    const bottomPad = compact ? 10 : 22;
    const availH = Math.max(170, h - contentTop - bottomPad);
    const availW = Math.max(260, w - sidePad * 2);

    const zoneGap = compact ? 10 : 18;
    const useTwoRows = count > 5;
    const topZoneRatio = useTwoRows ? 0.48 : 0.44;
    const slotsZoneH = Math.max(82, (availH - zoneGap) * topZoneRatio);
    const copiesZoneH = Math.max(88, availH - zoneGap - slotsZoneH);

    // 2. Numbered Slots Shelf (Upper Zone)
    const panelPadX = compact ? 12 : 20;
    const panelPadY = compact ? 10 : 14;
    const panelW = Math.min(availW, count <= 3 ? 640 : count <= 5 ? 860 : 940);
    this.slotsPanelRect = {
      x: (w - panelW) / 2,
      y: contentTop,
      w: panelW,
      h: slotsZoneH,
    };

    this.layoutGrid(
      this.slots.length,
      {
        x: this.slotsPanelRect.x + panelPadX,
        y: this.slotsPanelRect.y + panelPadY,
        w: this.slotsPanelRect.w - panelPadX * 2,
        h: this.slotsPanelRect.h - panelPadY * 2,
      },
      compact ? 8 : 14,
      compact ? 8 : 12,
      1.04,
      (i, rect) => {
        this.slots[i].rect = rect;
      }
    );

    // 3. Standing Copies Zone (Lower Zone, directly beneath numbered slots)
    const copiesAreaW = Math.min(availW, count <= 3 ? 680 : count <= 5 ? 900 : 980);
    const copiesAreaRect: Rect = {
      x: (w - copiesAreaW) / 2,
      y: this.slotsPanelRect.y + this.slotsPanelRect.h + zoneGap,
      w: copiesAreaW,
      h: copiesZoneH,
    };

    this.layoutGrid(
      this.copies.length,
      copiesAreaRect,
      compact ? 10 : 18,
      compact ? 8 : 14,
      1.02,
      (i, rect) => {
        this.copies[i].homeRect = rect;
      }
    );
  }

  private layoutGrid(
    count: number,
    area: Rect,
    gapX: number,
    gapY: number,
    maxAspect: number,
    assign: (index: number, rect: Rect) => void
  ): void {
    const rows = count > 5 ? 2 : 1;
    const topCols = rows === 1 ? count : Math.ceil(count / 2);
    const botCols = rows === 1 ? 0 : count - topCols;
    const maxCols = Math.max(topCols, botCols);

    const cellMaxW = (area.w - gapX * (maxCols - 1)) / maxCols;
    const cellMaxH = (area.h - gapY * (rows - 1)) / rows;
    const itemH = Math.max(46, Math.min(cellMaxH, cellMaxW * maxAspect, 168));
    const itemW = Math.max(46, Math.min(cellMaxW, itemH * maxAspect, 168));

    const totalH = itemH * rows + gapY * (rows - 1);
    const startY = area.y + (area.h - totalH) / 2;

    for (let i = 0; i < count; i++) {
      const row = rows === 1 || i < topCols ? 0 : 1;
      const col = row === 0 ? i : i - topCols;
      const colsInRow = row === 0 ? topCols : botCols;
      const rowW = itemW * colsInRow + gapX * (colsInRow - 1);
      const startX = area.x + (area.w - rowW) / 2;
      assign(i, {
        x: startX + col * (itemW + gapX),
        y: startY + row * (itemH + gapY),
        w: itemW,
        h: itemH,
      });
    }
  }

  private hitTestUncountedCopy(x: number, y: number): number {
    const pad = this.isCompactPhone ? 10 : 14;
    let bestIdx = -1;
    let bestDist = Infinity;
    for (const c of this.copies) {
      if (c.counted) continue;
      if (hitRect(x, y, c.homeRect, pad)) {
        const cx = c.homeRect.x + c.homeRect.w / 2;
        const cy = c.homeRect.y + c.homeRect.h / 2;
        const d = Math.hypot(x - cx, y - cy);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = c.index;
        }
      }
    }
    return bestIdx;
  }

  public onPointerDown(pointerId: number, x: number, y: number): void {
    // Replay prompt banner button
    if (hitRect(x, y, this.promptRect, 10)) {
      if (!this.locked) {
        this.audio.playSfx('sfx_click');
        this.speakRoundPrompt();
      }
      return;
    }

    if (this.locked) return;
    if (this.activePointerId !== null) return;

    // Lift-based selection: track pointer even if touch starts on empty space
    this.activePointerId = pointerId;
    this.hoveredCopyIndex = this.hitTestUncountedCopy(x, y);
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    if (this.locked) {
      this.hoveredCopyIndex = -1;
      return;
    }
    this.hoveredCopyIndex = this.hitTestUncountedCopy(x, y);
  }

  public onPointerUp(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;
    this.hoveredCopyIndex = -1;

    if (this.locked) return;

    // Count the uncounted copy under the finger when lifted!
    const chosenIdx = this.hitTestUncountedCopy(x, y);
    if (chosenIdx >= 0) {
      this.selectCopyByIndex(chosenIdx);
    }
  }

  public selectCopyByIndex(copyIndex: number): void {
    if (this.locked) return;
    const copy = this.copies[copyIndex];
    if (!copy || copy.counted) return;

    const slotIdx = this.countedCount;
    const slot = this.slots[slotIdx];
    if (!slot) return;

    this.idleTimer = 0;
    this.hintActive = false;

    copy.counted = true;
    copy.assignedSlotIndex = slotIdx;
    copy.flyT = 0;
    copy.fromX = copy.homeRect.x;
    copy.fromY = copy.homeRect.y;
    copy.fromW = copy.homeRect.w;
    copy.fromH = copy.homeRect.h;

    slot.filledByCopyIndex = copy.index;
    slot.popT = 1.0;

    this.countedCount += 1;
    const numInfo = getHitungNumberWord(this.countedCount);
    this.bannerText = `${numInfo.word}!`;
    this.promptPulseT = 0.55;

    // Rising cheerful chime + Indonesian number voice ("Satu!", "Dua!", ...)
    this.audio.playSfx('sfx_star', {
      volume: 0.78,
      rate: 0.88 + this.countedCount * 0.055,
    });
    this.audio.playVoice(numInfo.voiceKey, `${numInfo.word}!`);

    const slotCx = slot.rect.x + slot.rect.w / 2;
    const slotCy = slot.rect.y + slot.rect.h / 2;
    this.callbacks.onCountSparkle(slotCx, slotCy, this.currentObj.accentColor);

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(14);
      } catch {
        // ignore
      }
    }

    // Check if all copies in this round have been counted!
    if (this.countedCount >= this.targetCount) {
      this.locked = true;
      this.celebratingRound = true;
      this.completedInSet += 1;
      this.totalRoundsCompleted += 1;

      const usePersonalName = getDeviceSpeechEnabled() && this.totalRoundsCompleted % 2 === 0;
      const praiseText = getHitungTotalPraise(
        this.targetCount,
        this.currentObj,
        usePersonalName ? getChildName() : undefined
      );

      // Brief pause so the final number finishes before the total praise plays
      this.schedule(0.62, () => {
        this.bannerText = praiseText;
        this.promptPulseT = 0.75;
        for (const c of this.copies) {
          c.celebrateT = 1.7;
        }
        this.audio.playSfx('sfx_star', { volume: 0.9, rate: 1.08 });
        this.audio.playPersonalizedVoice('vo_hitung_win_generic', praiseText, usePersonalName);

        const panelCx = this.slotsPanelRect.x + this.slotsPanelRect.w / 2;
        const panelCy = this.slotsPanelRect.y + this.slotsPanelRect.h / 2;
        this.callbacks.onReward(panelCx, panelCy, this.currentObj.accentColor);
      });

      this.advanceTimer = 2.45;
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

    for (const s of this.slots) {
      if (s.popT > 0) {
        s.popT = Math.max(0, s.popT - dt * 2.4);
      }
    }

    for (const c of this.copies) {
      if (c.counted && c.flyT < 1) {
        c.flyT = Math.min(1, c.flyT + dt * 3.2);
      }
      if (c.celebrateT > 0) {
        c.celebrateT = Math.max(0, c.celebrateT - dt);
      }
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
          if (this.completedInSet >= 5) {
            this.callbacks.onMilestoneComplete(HITUNG_OFFSCREEN_PROMPT);
          } else {
            this.nextRound();
          }
        }
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawPromptBanner(ctx, time);
    this.drawSlotsShelf(ctx, time);
    this.drawStandingCopies(ctx, time);
    this.drawFlyingCopies(ctx, time);
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const compact = this.isCompactPhone;
    const pulse =
      this.promptPulseT > 0
        ? 1 + Math.sin(this.promptPulseT * Math.PI * 4) * 0.028
        : 1;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);
    const hw = r.w / 2;
    const hh = r.h / 2;

    // Soft indigo shadow
    drawRoundRect(ctx, -hw, -hh + 5, r.w, r.h, 26);
    ctx.fillStyle = 'rgba(91, 124, 250, 0.18)';
    ctx.fill();

    // Warm cream banner
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, 26);
    ctx.fillStyle = this.celebratingRound
      ? '#EDFAF3'
      : 'rgba(255, 253, 245, 0.96)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = this.celebratingRound ? '#52C488' : '#5B7CFA';
    ctx.stroke();

    // Replay speaker circle on left
    const spkR = compact ? 17 : 22;
    const spkX = -hw + spkR + (compact ? 12 : 16);

    if (this.promptPulseT > 0) {
      const ripple = (time * 2.5) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - ripple) * 0.65;
      ctx.strokeStyle = '#5B7CFA';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(spkX, 0, spkR + 4 + ripple * 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(spkX, 0, spkR, 0, Math.PI * 2);
    ctx.fillStyle = '#EEF2FF';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#5B7CFA';
    ctx.stroke();

    // Speaker icon
    const s = spkR * 0.44;
    ctx.fillStyle = '#3D5CE0';
    ctx.beginPath();
    ctx.moveTo(spkX - s * 0.9, -s * 0.45);
    ctx.lineTo(spkX - s * 0.3, -s * 0.45);
    ctx.lineTo(spkX + s * 0.25, -s * 0.9);
    ctx.lineTo(spkX + s * 0.25, s * 0.9);
    ctx.lineTo(spkX - s * 0.3, s * 0.45);
    ctx.lineTo(spkX - s * 0.9, s * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#3D5CE0';
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.55, -0.68, 0.68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.92, -0.68, 0.68);
    ctx.stroke();

    // Mini Tarsi Hitung badge on right
    const tarsiR = compact ? 17 : 22;
    const tarsiX = hw - tarsiR - (compact ? 12 : 16);
    if (this.tarsiHitungImg.complete && this.tarsiHitungImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(tarsiX, 0, tarsiR, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF7E2';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#A5B8FA';
      ctx.stroke();
      ctx.clip();
      const imgS = tarsiR * 2.1;
      ctx.drawImage(this.tarsiHitungImg, tarsiX - imgS / 2, -imgS / 2 + 2, imgS, imgS);
      ctx.restore();
    }

    // Banner text centered
    const leftEdge = spkX + spkR + 10;
    const rightEdge = tarsiX - tarsiR - 10;
    const textAreaW = Math.max(100, rightEdge - leftEdge);
    const textCenterX = leftEdge + textAreaW / 2;

    const isLong = this.bannerText.length > 18;
    const fontSize = compact ? (isLong ? 16 : 21) : isLong ? 22 : 29;
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, textCenterX, 1, textAreaW);

    ctx.restore();
  }

  private drawSlotsShelf(ctx: CanvasRenderingContext2D, time: number): void {
    const p = this.slotsPanelRect;

    // Shelf backdrop panel
    ctx.save();
    drawRoundRect(ctx, p.x, p.y + 6, p.w, p.h, 28);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.14)';
    ctx.fill();

    drawRoundRect(ctx, p.x, p.y, p.w, p.h, 28);
    ctx.fillStyle = 'rgba(255, 251, 240, 0.92)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = this.celebratingRound ? '#52C488' : '#E5BE8A';
    ctx.stroke();
    ctx.restore();

    // Draw each numbered slot
    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      const r = slot.rect;
      const isFilled = slot.filledByCopyIndex !== null;
      const isNext = !isFilled && i === this.countedCount && !this.locked;
      const copy =
        slot.filledByCopyIndex !== null ? this.copies[slot.filledByCopyIndex] : null;
      const landed = copy !== null && copy.flyT >= 1;

      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      const hw = r.w / 2;
      const hh = r.h / 2;
      const radius = Math.min(24, r.w * 0.2);

      let popScale = 1;
      let hopY = 0;
      if (slot.popT > 0) {
        popScale = 1 + Math.sin(slot.popT * Math.PI) * 0.1;
      }
      if (copy && copy.celebrateT > 0) {
        hopY = -Math.abs(Math.sin(time * 9 + i * 0.5)) * 10;
      }

      ctx.save();
      ctx.translate(cx, cy + hopY);
      ctx.scale(popScale, popScale);

      // Gentle glow on next slot or filled slot
      if (isNext) {
        const pulse = 0.22 + Math.sin(time * 4.5) * 0.1;
        ctx.save();
        ctx.globalAlpha = pulse;
        drawRoundRect(ctx, -hw - 5, -hh - 5, r.w + 10, r.h + 10, radius + 4);
        ctx.fillStyle = '#5B7CFA';
        ctx.fill();
        ctx.restore();
      } else if (landed) {
        drawRoundRect(ctx, -hw, -hh + 5, r.w, r.h, radius);
        ctx.fillStyle = this.currentObj.borderColor;
        ctx.fill();
      }

      // Slot card body
      drawRoundRect(ctx, -hw, -hh, r.w, r.h, radius);
      if (landed) {
        ctx.fillStyle = this.currentObj.bgTint;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = this.celebratingRound ? '#FFD166' : this.currentObj.accentColor;
        ctx.stroke();
      } else {
        ctx.fillStyle = isNext ? 'rgba(238, 242, 255, 0.92)' : 'rgba(255, 255, 255, 0.72)';
        ctx.fill();
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 3;
        ctx.strokeStyle = isNext ? '#5B7CFA' : '#D5C3A5';
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // If landed, draw object illustration inside slot
      if (landed) {
        const img = this.objectImgs[this.currentObj.kind];
        if (img && img.complete && img.naturalWidth > 0) {
          const imgS = Math.min(r.w, r.h) * 0.80;
          ctx.drawImage(img, -imgS / 2, -imgS / 2 - imgS * 0.02, imgS, imgS);
        }
      } else {
        // Large soft watermark number in empty slot center
        const bigFont = Math.min(46, Math.max(24, r.h * 0.48));
        ctx.font = `400 ${bigFont}px 'LilitaOne', sans-serif`;
        ctx.fillStyle = isNext ? 'rgba(91, 124, 250, 0.45)' : 'rgba(176, 152, 118, 0.42)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(slot.number), 0, 2);
      }

      // Chunky number badge pinned at top-left of every slot
      const badgeR = Math.min(18, Math.max(12, Math.min(r.w, r.h) * 0.18));
      const bx = -hw + badgeR * 0.85;
      const by = -hh + badgeR * 0.85;
      ctx.beginPath();
      ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = landed
        ? this.currentObj.accentColor
        : isNext
        ? '#5B7CFA'
        : '#E6D8BC';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.font = `400 ${Math.max(13, badgeR * 1.1)}px 'LilitaOne', sans-serif`;
      ctx.fillStyle = landed || isNext ? '#FFFFFF' : '#7A5B3E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(slot.number), bx, by + 1);

      // Tiny golden star accent on filled slots during round celebration
      if (landed && this.celebratingRound) {
        drawStar(ctx, hw - 12, -hh + 12, 11, 5, time * 2.4 + i);
        ctx.fillStyle = '#FFD166';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawStandingCopies(ctx: CanvasRenderingContext2D, time: number): void {
    const firstUncounted = this.copies.find((c) => !c.counted);

    for (const copy of this.copies) {
      const r = copy.homeRect;
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      const hw = r.w / 2;
      const hh = r.h / 2;
      const radius = Math.min(26, r.w * 0.2);

      if (copy.counted) {
        // Subtle footprint so remaining uncounted copies never shift position
        ctx.save();
        ctx.translate(cx, cy);
        drawRoundRect(ctx, -hw + 6, -hh + 6, r.w - 12, r.h - 12, Math.max(12, radius - 4));
        ctx.fillStyle = 'rgba(255, 250, 238, 0.35)';
        ctx.fill();
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(186, 158, 120, 0.35)';
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        continue;
      }

      const isHovered = this.hoveredCopyIndex === copy.index;
      const showHint =
        this.hintActive && firstUncounted && firstUncounted.index === copy.index;
      const scale = isHovered
        ? 1.07
        : showHint
        ? 1 + Math.sin(time * 5.2) * 0.04
        : 1;
      const bob = Math.sin(time * 2.6 + copy.index * 0.9) * 2.8;

      ctx.save();
      ctx.translate(cx, cy + (isHovered ? -4 : 0));
      ctx.scale(scale, scale);

      // Golden halo when hovered (lift-based slide feedback) or idle hint
      if (isHovered || showHint) {
        const glow = isHovered ? 0.8 : 0.55 + Math.sin(time * 6) * 0.25;
        ctx.save();
        ctx.globalAlpha = glow;
        drawRoundRect(ctx, -hw - 7, -hh - 7, r.w + 14, r.h + 14, radius + 5);
        ctx.fillStyle = isHovered ? '#5B7CFA' : '#FFD166';
        ctx.fill();
        ctx.restore();
      }

      // 3D chunky photo card shadow
      drawRoundRect(ctx, -hw, -hh + 6, r.w, r.h, radius);
      ctx.fillStyle = this.currentObj.borderColor;
      ctx.fill();

      // Photo card surface
      drawRoundRect(ctx, -hw, -hh, r.w, r.h, radius);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = isHovered ? 4.5 : 3.5;
      ctx.strokeStyle = isHovered ? '#5B7CFA' : this.currentObj.accentColor;
      ctx.stroke();

      // Soft pastel inner mat
      const pad = Math.max(6, Math.min(11, r.w * 0.08));
      drawRoundRect(
        ctx,
        -hw + pad,
        -hh + pad,
        r.w - pad * 2,
        r.h - pad * 2,
        Math.max(10, radius - 6)
      );
      ctx.fillStyle = this.currentObj.bgTint;
      ctx.fill();

      // Crisp object sprite
      const img = this.objectImgs[this.currentObj.kind];
      if (img && img.complete && img.naturalWidth > 0) {
        const imgS = Math.min(r.w - pad * 2, r.h - pad * 2) * 0.94;
        ctx.drawImage(img, -imgS / 2, -imgS / 2 - imgS * 0.07 + bob, imgS, imgS);
      }

      ctx.restore();
    }
  }

  private drawFlyingCopies(ctx: CanvasRenderingContext2D, _time: number): void {
    const img = this.objectImgs[this.currentObj.kind];
    for (const copy of this.copies) {
      if (!copy.counted || copy.flyT >= 1 || copy.assignedSlotIndex === null) continue;
      const slot = this.slots[copy.assignedSlotIndex];
      if (!slot) continue;

      const t = copy.flyT;
      const ease = 1 - Math.pow(1 - t, 3);
      const startCx = copy.fromX + copy.fromW / 2;
      const startCy = copy.fromY + copy.fromH / 2;
      const endCx = slot.rect.x + slot.rect.w / 2;
      const endCy = slot.rect.y + slot.rect.h / 2;

      const arcLift = Math.sin(t * Math.PI) * 52;
      const cx = startCx + (endCx - startCx) * ease;
      const cy = startCy + (endCy - startCy) * ease - arcLift;
      const curW = copy.fromW + (slot.rect.w - copy.fromW) * ease;
      const curH = copy.fromH + (slot.rect.h - copy.fromH) * ease;
      const scale = 1 + Math.sin(t * Math.PI) * 0.14;
      const radius = Math.min(24, curW * 0.2);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      drawRoundRect(ctx, -curW / 2, -curH / 2, curW, curH, radius);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = this.currentObj.accentColor;
      ctx.stroke();

      if (img && img.complete && img.naturalWidth > 0) {
        const imgS = Math.min(curW, curH) * 0.78;
        ctx.drawImage(img, -imgS / 2, -imgS / 2, imgS, imgS);
      }

      ctx.restore();
    }
  }
}
