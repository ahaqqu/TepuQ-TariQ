import type { GameAudio } from './audio';
import {
  BERESKAN_CONTAINERS,
  BERESKAN_ITEMS,
  BERESKAN_OFFSCREEN_PROMPT,
  getBereskanRoundConfig,
} from './bereskanData';
import type {
  BereskanCategoryKind,
  BereskanItemKind,
  BereskanRoundConfig,
  BereskanStateSnapshot,
  Rect,
} from './types';

interface BereskanContainerSlot {
  category: BereskanCategoryKind;
  rect: Rect;
  sortedItems: BereskanItemKind[];
  bounceT: number;
  hoverGlow: number;
}

interface BereskanDraggableItem {
  id: string;
  kind: BereskanItemKind;
  category: BereskanCategoryKind;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  returnT: number;
  size: number;
  scale: number;
  rotation: number;
  state: 'floor' | 'dragging' | 'returning' | 'sorted';
  wobbleT: number;
  sortedAnimT: number;
}

export interface BereskanCallbacks {
  onItemSorted: (x: number, y: number, color: string) => void;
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

export class BereskanMode {
  private audio: GameAudio;
  private callbacks: BereskanCallbacks;

  private containerImgs: Partial<Record<BereskanCategoryKind, HTMLImageElement>> = {};
  private itemImgs: Partial<Record<BereskanItemKind, HTMLImageElement>> = {};

  private roundIndex = 0;
  private currentRound: BereskanRoundConfig = getBereskanRoundConfig(0);
  private containers: BereskanContainerSlot[] = [];
  private items: BereskanDraggableItem[] = [];
  private sortedCount = 0;

  private promptRect: Rect = { x: 0, y: 0, w: 400, h: 66 };
  private floorRect: Rect = { x: 0, y: 0, w: 800, h: 240 };
  private bannerText = 'Ayo bereskan kamar!';
  private promptPulseT = 0;

  private feedbackText = '';
  private feedbackColor = '#5C3D1E';
  private feedbackTimer = 0;

  // Single-finger forgiving slide-to-grab drag state
  private activePointerId: number | null = null;
  private activeItem: BereskanDraggableItem | null = null;
  private isSlideGrabbing = false;
  private dragOffsetY = 0;

  private idleTimer = 0;
  private hintActive = false;
  private locked = false;
  private advanceTimer = 0;

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(audio: GameAudio, callbacks: BereskanCallbacks) {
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
    for (const cat of this.currentRound.containers) {
      if (!this.containerImgs[cat]) {
        this.containerImgs[cat] = this.loadImage(BERESKAN_CONTAINERS[cat].spritePath);
      }
    }
    for (const kind of this.currentRound.items) {
      if (!this.itemImgs[kind]) {
        this.itemImgs[kind] = this.loadImage(BERESKAN_ITEMS[kind].spritePath);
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
    return {
      completed: this.sortedCount,
      total: this.items.length,
    };
  }

  public getState(): BereskanStateSnapshot {
    return {
      roundIndex: this.roundIndex,
      containers: this.currentRound.containers.slice(),
      sortedCount: this.sortedCount,
      totalItems: this.items.length,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
      draggingItem: this.activeItem ? this.activeItem.kind : null,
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
    this.advanceTimer = 0;
  }

  public loadRound(index: number, speakPrompt = true): void {
    this.roundIndex = Math.max(0, Math.floor(index));
    this.currentRound = getBereskanRoundConfig(this.roundIndex);
    this.ensureRoundSpritesLoaded();
    this.sortedCount = 0;
    this.activePointerId = null;
    this.activeItem = null;
    this.isSlideGrabbing = false;
    this.idleTimer = 0;
    this.hintActive = false;
    this.locked = false;
    this.advanceTimer = 0;
    this.feedbackTimer = 0;
    this.bannerText = 'Ayo bereskan kamar!';
    this.promptPulseT = 0.65;

    // Preload round voiceovers
    const voiceKeys = new Set<string>(['vo_beres_intro', 'vo_beres_celebrate']);
    for (const kind of this.currentRound.items) {
      const def = BERESKAN_ITEMS[kind];
      voiceKeys.add(def.winVoiceKey);
      voiceKeys.add(def.isVoiceKey);
    }
    this.audio.preloadVoiceKeys([...voiceKeys]);

    this.containers = this.currentRound.containers.map((category) => ({
      category,
      rect: { x: 0, y: 0, w: 220, h: 200 },
      sortedItems: [],
      bounceT: 0,
      hoverGlow: 0,
    }));

    this.items = this.currentRound.items.map((kind, i) => ({
      id: `beres_${this.roundIndex}_${i}`,
      kind,
      category: BERESKAN_ITEMS[kind].category,
      homeX: 0,
      homeY: 0,
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      returnT: 1,
      size: 92,
      scale: 1,
      rotation: 0,
      state: 'floor',
      wobbleT: 0,
      sortedAnimT: 0,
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
    this.bannerText = 'Ayo bereskan kamar!';
    this.promptPulseT = 0.65;
    this.idleTimer = 0;
    this.audio.playVoice('vo_beres_intro', 'Ayo bereskan kamar bersama Tarsi!');
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 14 : Math.max(24, w * 0.04);

    // 1. Top Prompt Banner
    const promptH = compact ? 50 : 64;
    const promptW = Math.min(w - sidePad * 2, compact ? 400 : 540);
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

    const zoneGap = compact ? 12 : 18;
    const containerZoneH = Math.min(
      this.isPortrait ? availH * 0.44 : availH * 0.48,
      compact ? 200 : 250
    );
    const floorZoneH = Math.max(130, availH - containerZoneH - zoneGap);

    // 2. Containers Row (Upper Zone)
    const cCount = this.containers.length;
    if (cCount > 0) {
      const cGap = compact ? 10 : 22;
      const maxRowW = Math.min(availW, cCount === 2 ? 780 : 1040);
      const cardW = Math.min(
        (maxRowW - cGap * (cCount - 1)) / cCount,
        cCount === 2 ? 340 : 320
      );
      const cardH = Math.min(containerZoneH, compact ? 186 : 238);
      const totalRowW = cardW * cCount + cGap * (cCount - 1);
      const startX = (w - totalRowW) / 2;
      const startY = contentTop + (containerZoneH - cardH) / 2;

      this.containers.forEach((c, i) => {
        c.rect = {
          x: startX + i * (cardW + cGap),
          y: startY,
          w: cardW,
          h: cardH,
        };
      });
    }

    // 3. Playroom Rug / Scattered Items Zone (Lower Zone)
    const floorW = Math.min(availW, 1040);
    this.floorRect = {
      x: (w - floorW) / 2,
      y: contentTop + containerZoneH + zoneGap,
      w: floorW,
      h: floorZoneH,
    };

    const iCount = this.items.length;
    if (iCount === 0) return;

    const padX = compact ? 14 : 24;
    const padY = compact ? 12 : 18;
    const innerW = Math.max(140, this.floorRect.w - padX * 2);
    const innerH = Math.max(96, this.floorRect.h - padY * 2);

    const rows = this.isPortrait || iCount > 4 ? 2 : 1;
    const topCols = rows === 1 ? iCount : Math.ceil(iCount / 2);
    const botCols = rows === 1 ? 0 : iCount - topCols;
    const maxCols = Math.max(topCols, botCols);
    const gapX = compact ? 10 : 20;
    const gapY = compact ? 8 : 14;

    const cellW = (innerW - gapX * (maxCols - 1)) / maxCols;
    const cellH = (innerH - gapY * (rows - 1)) / rows;
    const itemSize = Math.max(66, Math.min(cellW * 0.9, cellH * 0.92, compact ? 100 : 128));

    const totalH = rows * itemSize + (rows - 1) * gapY;
    const startY = this.floorRect.y + padY + (innerH - totalH) / 2;

    this.items.forEach((item, i) => {
      const row = rows === 1 || i < topCols ? 0 : 1;
      const col = row === 0 ? i : i - topCols;
      const colsInRow = row === 0 ? topCols : botCols;
      const rowW = colsInRow * itemSize + (colsInRow - 1) * gapX;
      const startX = this.floorRect.x + padX + (innerW - rowW) / 2;
      const hx = startX + col * (itemSize + gapX) + itemSize / 2;
      const hy = startY + row * (itemSize + gapY) + itemSize / 2;

      item.homeX = hx;
      item.homeY = hy;
      item.size = itemSize;
      if (item.state === 'floor') {
        item.x = hx;
        item.y = hy;
      } else if (item.state === 'returning') {
        item.startX = item.x;
        item.startY = item.y;
      }
    });
  }

  private findGrabCandidate(x: number, y: number): BereskanDraggableItem | null {
    let best: BereskanDraggableItem | null = null;
    let bestDist = Infinity;
    for (const item of this.items) {
      if (item.state !== 'floor' && item.state !== 'returning') continue;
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
    item: BereskanDraggableItem,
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

    // Slide-to-grab: remember pointer so sliding onto an item grabs it seamlessly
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

  private findContainerAt(x: number, y: number): BereskanContainerSlot | null {
    const pad = this.isCompactPhone ? 14 : 22;
    let best: BereskanContainerSlot | null = null;
    let bestDist = Infinity;
    for (const c of this.containers) {
      if (hitRect(x, y, c.rect, pad)) {
        const cx = c.rect.x + c.rect.w / 2;
        const cy = c.rect.y + c.rect.h / 2;
        const dist = Math.hypot(x - cx, y - cy);
        if (dist < bestDist) {
          best = c;
          bestDist = dist;
        }
      }
    }
    return best;
  }

  public onPointerUp(pointerId: number, _x: number, _y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;
    this.isSlideGrabbing = false;

    if (!this.activeItem) return;
    const item = this.activeItem;
    this.activeItem = null;

    const targetContainer = this.findContainerAt(item.x, item.y);
    if (targetContainer) {
      if (targetContainer.category === item.category) {
        this.sortItemIntoContainer(item, targetContainer);
      } else {
        // Non-punitive wobble and bounce back while naming what it is
        this.bounceItemHome(item, true);
      }
    } else {
      this.bounceItemHome(item, false);
    }
  }

  private sortItemIntoContainer(
    item: BereskanDraggableItem,
    container: BereskanContainerSlot
  ): void {
    const def = BERESKAN_ITEMS[item.kind];
    const containerDef = BERESKAN_CONTAINERS[container.category];
    const cx = container.rect.x + container.rect.w / 2;
    const cy = container.rect.y + container.rect.h * 0.48;

    item.state = 'sorted';
    item.sortedAnimT = 0.001;
    item.x = cx;
    item.y = cy;

    container.sortedItems.push(item.kind);
    container.bounceT = 0.55;

    this.sortedCount += 1;
    this.idleTimer = 0;
    this.hintActive = false;

    this.feedbackText = def.winText;
    this.feedbackColor = containerDef.accentColor;
    this.feedbackTimer = 2.2;

    this.audio.playSfx('sfx_snap', { volume: 0.95, jitter: 0.04 });
    this.audio.playVoice(def.winVoiceKey, def.winText);
    this.callbacks.onItemSorted(cx, cy, containerDef.accentColor);

    if (this.sortedCount >= this.items.length) {
      this.locked = true;
      this.bannerText = 'Kamar rapi sekali! Hebat!';
      this.promptPulseT = 0.8;
      this.advanceTimer = 1.9;
    }
  }

  private bounceItemHome(item: BereskanDraggableItem, wrongContainer: boolean): void {
    item.state = 'returning';
    item.startX = item.x;
    item.startY = item.y;
    item.returnT = 0;
    item.wobbleT = wrongContainer ? 0.52 : 0;

    if (wrongContainer) {
      const def = BERESKAN_ITEMS[item.kind];
      this.feedbackText = def.isText;
      this.feedbackColor = '#6B4E31';
      this.feedbackTimer = 1.9;
      this.audio.playSfx('sfx_wobble', { volume: 0.72 });
      this.audio.playVoice(def.isVoiceKey, def.isText);
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
    }

    // Auto-advance to room tidied celebration once voice finishes
    if (this.advanceTimer > 0) {
      this.advanceTimer -= dt;
      if (this.advanceTimer <= 0 && !this.audio.isSpeaking()) {
        this.advanceTimer = 0;
        this.callbacks.onMilestoneComplete(
          this.currentRound.offscreenPrompt || BERESKAN_OFFSCREEN_PROMPT
        );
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

    // Update containers hover & bounce
    const hoveredContainer = this.activeItem
      ? this.findContainerAt(this.activeItem.x, this.activeItem.y)
      : null;
    for (const c of this.containers) {
      const targetHover = hoveredContainer === c ? 1 : 0;
      c.hoverGlow += (targetHover - c.hoverGlow) * Math.min(1, dt * 12);
      if (c.bounceT > 0) {
        c.bounceT = Math.max(0, c.bounceT - dt);
      }
    }

    // Update draggable items
    for (const item of this.items) {
      const targetScale = item.state === 'dragging' ? 1.16 : 1.0;
      item.scale += (targetScale - item.scale) * Math.min(1, dt * 14);

      if (item.state === 'returning') {
        item.returnT = Math.min(1, item.returnT + dt * 3.6);
        const ease = 1 - Math.pow(1 - item.returnT, 3);
        item.x = item.startX + (item.homeX - item.startX) * ease;
        item.y = item.startY + (item.homeY - item.startY) * ease;
        if (item.returnT >= 1) {
          item.state = 'floor';
          item.x = item.homeX;
          item.y = item.homeY;
        }
      }

      if (item.wobbleT > 0) {
        item.wobbleT = Math.max(0, item.wobbleT - dt);
        item.rotation = Math.sin(item.wobbleT * 28) * 0.22 * (item.wobbleT / 0.52);
      } else {
        item.rotation *= Math.max(0, 1 - dt * 12);
      }

      if (item.state === 'sorted' && item.sortedAnimT < 1) {
        item.sortedAnimT = Math.min(1, item.sortedAnimT + dt * 4.5);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawPromptBanner(ctx, time);
    this.drawContainers(ctx, time);
    this.drawFloorRug(ctx, time);
    if (this.hintActive && !this.locked && !this.activeItem) {
      this.drawIdleGuide(ctx, time);
    }
    if (this.activeItem) {
      this.drawItem(ctx, this.activeItem, time, true);
    }
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const pulse = this.promptPulseT > 0 ? 1 + Math.sin(this.promptPulseT * Math.PI * 3) * 0.03 : 1;
    const displayText = this.feedbackTimer > 0 && this.feedbackText ? this.feedbackText : this.bannerText;
    const borderColor = this.feedbackTimer > 0 ? this.feedbackColor : '#43B581';

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);

    drawRoundRect(ctx, -r.w / 2, -r.h / 2 + 4, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(130, 86, 38, 0.16)';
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

  private drawContainers(ctx: CanvasRenderingContext2D, _time: number): void {
    const compact = this.isCompactPhone;

    for (const c of this.containers) {
      const def = BERESKAN_CONTAINERS[c.category];
      const r = c.rect;
      const bounceScale =
        c.bounceT > 0 ? 1 + Math.sin((c.bounceT / 0.55) * Math.PI) * 0.08 : 1;
      const hoverScale = 1 + c.hoverGlow * 0.05;
      const totalScale = bounceScale * hoverScale;

      ctx.save();
      ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
      ctx.scale(totalScale, totalScale);

      // Card shadow
      drawRoundRect(ctx, -r.w / 2, -r.h / 2 + 6, r.w, r.h, 26);
      ctx.fillStyle = 'rgba(120, 82, 38, 0.16)';
      ctx.fill();

      // Card surface
      drawRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, 26);
      ctx.fillStyle = def.bgTint;
      ctx.fill();
      ctx.lineWidth = c.hoverGlow > 0.2 ? 5.5 : 4;
      ctx.strokeStyle = c.hoverGlow > 0.2 ? def.accentColor : def.borderColor;
      ctx.stroke();

      // Container sprite
      const labelH = compact ? 30 : 38;
      const imgAreaH = r.h - labelH - 16;
      const imgSize = Math.min(r.w * 0.72, imgAreaH * 0.96);
      const img = this.containerImgs[c.category];
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(
          img,
          -imgSize / 2,
          -r.h / 2 + 8 + (imgAreaH - imgSize) / 2,
          imgSize,
          imgSize
        );
      }

      // Mini sorted item badges tucked along the top-right corner of the container
      if (c.sortedItems.length > 0) {
        const badgeSize = compact ? 26 : 32;
        c.sortedItems.forEach((itemKind, idx) => {
          const itemImg = this.itemImgs[itemKind];
          const bx = r.w / 2 - 14 - badgeSize / 2 - idx * (badgeSize * 0.78);
          const by = -r.h / 2 + 12 + badgeSize / 2;
          ctx.beginPath();
          ctx.arc(bx, by, badgeSize / 2, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = def.accentColor;
          ctx.stroke();
          if (itemImg && itemImg.complete && itemImg.naturalWidth > 0) {
            const s = badgeSize * 0.78;
            ctx.drawImage(itemImg, bx - s / 2, by - s / 2, s, s);
          }
        });
      }

      // Bottom label pill
      const pillW = Math.min(r.w - 16, compact ? 156 : 210);
      const pillH = compact ? 28 : 34;
      const pillY = r.h / 2 - pillH - 8;
      drawRoundRect(ctx, -pillW / 2, pillY, pillW, pillH, pillH / 2);
      ctx.fillStyle = def.accentColor;
      ctx.fill();

      ctx.font = `400 ${compact ? 14 : 18}px LilitaOne, sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.label, 0, pillY + pillH / 2 + 1, pillW - 14);

      ctx.restore();
    }
  }

  private drawFloorRug(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.floorRect;

    ctx.save();
    // Playroom rug shadow
    drawRoundRect(ctx, r.x, r.y + 6, r.w, r.h, 30);
    ctx.fillStyle = 'rgba(130, 86, 38, 0.16)';
    ctx.fill();

    // Warm woven playroom rug
    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 30);
    const rugGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    rugGrad.addColorStop(0, '#FFF8E8');
    rugGrad.addColorStop(1, '#F8E4BE');
    ctx.fillStyle = rugGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#E6BD82';
    ctx.stroke();

    // Dashed stitched rug border
    drawRoundRect(ctx, r.x + 10, r.y + 10, r.w - 20, r.h - 20, 22);
    ctx.strokeStyle = 'rgba(218, 165, 96, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw all non-dragged items
    for (const item of this.items) {
      if (item === this.activeItem) continue;
      if (item.state === 'sorted' && item.sortedAnimT >= 1) continue;
      this.drawItem(ctx, item, time, false);
    }

    ctx.restore();
  }

  private drawItem(
    ctx: CanvasRenderingContext2D,
    item: BereskanDraggableItem,
    time: number,
    isDragged: boolean
  ): void {
    const img = this.itemImgs[item.kind];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const isHintTarget =
      this.hintActive &&
      item.state === 'floor' &&
      this.items.find((it) => it.state === 'floor') === item;

    const containerDef = BERESKAN_CONTAINERS[item.category];

    ctx.save();
    let drawScale = item.scale;
    let alpha = 1;
    if (item.state === 'sorted') {
      drawScale = Math.max(0.05, 1 - item.sortedAnimT);
      alpha = 1 - item.sortedAnimT;
    } else if (isHintTarget) {
      drawScale *= 1 + Math.sin(time * 6) * 0.07;
    }

    ctx.globalAlpha = alpha;
    ctx.translate(item.x, item.y);

    // Soft drop shadow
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

    if (isHintTarget) {
      ctx.beginPath();
      ctx.arc(0, 0, item.size * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.32)';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = containerDef.accentColor;
      ctx.stroke();
    }

    ctx.rotate(item.rotation);
    ctx.scale(drawScale, drawScale);
    ctx.drawImage(img, -item.size / 2, -item.size / 2, item.size, item.size);
    ctx.restore();
  }

  private drawIdleGuide(ctx: CanvasRenderingContext2D, time: number): void {
    const targetItem = this.items.find((it) => it.state === 'floor');
    if (!targetItem) return;
    const targetContainer = this.containers.find((c) => c.category === targetItem.category);
    if (!targetContainer) return;

    const destX = targetContainer.rect.x + targetContainer.rect.w / 2;
    const destY = targetContainer.rect.y + targetContainer.rect.h * 0.48;
    const ctrlX = (targetItem.x + destX) / 2;
    const ctrlY = Math.min(targetItem.y, destY) - 60;
    const color = BERESKAN_CONTAINERS[targetContainer.category].accentColor;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(targetItem.x, targetItem.y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, destX, destY);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.setLineDash([12, 12]);
    ctx.lineDashOffset = -time * 42;
    ctx.globalAlpha = 0.72;
    ctx.stroke();
    ctx.setLineDash([]);

    const t = (time * 0.65) % 1;
    const inv = 1 - t;
    const px = inv * inv * targetItem.x + 2 * inv * t * ctrlX + t * t * destX;
    const py = inv * inv * targetItem.y + 2 * inv * t * ctrlY + t * t * destY;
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
