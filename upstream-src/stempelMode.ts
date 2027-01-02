import type { GameAudio } from './audio';
import { getNightMode } from './childProfile';
import { STEMPEL_SCENES, STEMPEL_STICKERS } from './stempelData';
import type {
  Rect,
  StempelSceneId,
  StempelStateSnapshot,
  StempelStickerKind,
} from './types';

export interface StempelCallbacks {
  onStampSparkle: (x: number, y: number, color: string) => void;
}

interface PlacedSticker {
  id: number;
  kind: StempelStickerKind;
  /** Normalized coordinates (0..1) inside sceneRect so stickers reflow cleanly on resize */
  nx: number;
  ny: number;
  rotation: number;
  popT: number;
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

export class StempelMode {
  private audio: GameAudio;
  private callbacks: StempelCallbacks;
  private images = new Map<string, HTMLImageElement>();

  private selectedScene: StempelSceneId = 'taman';
  private selectedSticker: StempelStickerKind = 'tarsi';
  private placedStickers: PlacedSticker[] = [];
  private nextStickerId = 1;

  // Pointer drag state (either dragging an existing placed sticker or dragging from tray)
  private activePointerId: number | null = null;
  private draggingPlacedId: number | null = null;
  private draggingFromTrayKind: StempelStickerKind | null = null;
  private dragX = 0;
  private dragY = 0;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;

  private bannerText = 'Tempel stiker sesukamu!';
  private bannerPulseT = 0;
  private wipeAnimT = 0;
  private lastStampSfxKey: string | null = null;

  // Layout
  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  private bannerRect: Rect = { x: 0, y: 0, w: 320, h: 50 };
  private sceneRect: Rect = { x: 40, y: 120, w: 720, h: 460 };
  private sceneBtnRects: Array<{ id: StempelSceneId; rect: Rect }> = [];
  private stickerBtnRects: Array<{ kind: StempelStickerKind; rect: Rect }> = [];
  private undoBtn: Rect = { x: 0, y: 0, w: 110, h: 56 };
  private clearBtn: Rect = { x: 0, y: 0, w: 110, h: 56 };

  constructor(audio: GameAudio, callbacks: StempelCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
    this.preloadImages();
  }

  private preloadImages(): void {
    const paths = new Set<string>();
    for (const sc of STEMPEL_SCENES) paths.add(sc.bgPath);
    for (const st of STEMPEL_STICKERS) paths.add(st.spritePath);
    for (const src of paths) {
      const img = new Image();
      img.src = src;
      this.images.set(src, img);
    }
  }

  private getImage(src: string): HTMLImageElement | null {
    const img = this.images.get(src);
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  public getState(): StempelStateSnapshot {
    return {
      selectedScene: this.selectedScene,
      selectedSticker: this.selectedSticker,
      placedCount: this.placedStickers.length,
      promptText: this.bannerText,
      lastStampSfxKey: this.lastStampSfxKey,
    };
  }

  public clearPending(): void {
    this.activePointerId = null;
    this.draggingPlacedId = null;
    this.draggingFromTrayKind = null;
    this.dragMoved = false;
  }

  public startSession(playIntro = true): void {
    this.clearPending();
    this.bannerText = 'Tempel stiker sesukamu!';
    this.bannerPulseT = 0.6;
    this.audio.preloadMonophonicSfxKeys(
      STEMPEL_STICKERS.filter((s) => s.isAnimal).map((s) => s.sfxKey)
    );
    if (playIntro) {
      this.audio.preloadVoiceKeys([
        'vo_stempel_intro',
        'vo_stempel_taman',
        'vo_stempel_pantai',
        'vo_stempel_angkasa',
        'vo_garis_sponge',
      ]);
      this.audio.playVoice('vo_stempel_intro', 'Ayo tempel stiker seru sesukamu!');
    }
  }

  public selectScene(sceneId: StempelSceneId, speak = true): void {
    this.selectedScene = sceneId;
    const def = STEMPEL_SCENES.find((s) => s.id === sceneId) ?? STEMPEL_SCENES[0];
    this.bannerText = `Latar ${def.label} ${def.emoji}`;
    this.bannerPulseT = 0.5;
    this.audio.playSfx('sfx_click', { volume: 0.8 });
    this.callbacks.onStampSparkle(
      this.sceneRect.x + this.sceneRect.w * 0.5,
      this.sceneRect.y + this.sceneRect.h * 0.45,
      def.accentColor
    );
    if (speak) {
      this.audio.playVoice(def.voiceKey, def.voiceFallback);
    }
  }

  public selectSticker(kind: StempelStickerKind): void {
    this.selectedSticker = kind;
    const def = STEMPEL_STICKERS.find((s) => s.kind === kind) ?? STEMPEL_STICKERS[0];
    this.bannerText = `Stiker ${def.label}`;
    this.bannerPulseT = 0.42;
    this.audio.playSfx('sfx_pickup', { volume: 0.65, rate: 1.08 });
  }

  public undoLast(): void {
    if (this.placedStickers.length === 0) {
      this.audio.playSfx('sfx_wobble', { volume: 0.45 });
      return;
    }
    this.placedStickers.pop();
    this.bannerText = 'Satu stiker dihapus!';
    this.bannerPulseT = 0.4;
    this.audio.playSoundEffect('sfx_hibur_pop');
  }

  public clearCanvas(): void {
    this.placedStickers = [];
    this.clearPending();
    this.audio.stopAnimalStampSfx(0.03);
    this.wipeAnimT = 0.48;
    this.bannerText = 'Bersih lagi!';
    this.bannerPulseT = 0.5;
    this.audio.playSfx('sfx_click');
    this.audio.playVoice('vo_garis_sponge', 'Bersih lagi!');
  }

  public resize(
    width: number,
    height: number,
    isPortrait: boolean,
    isCompactPhone: boolean,
    hudBottom: number
  ): void {
    this.viewportW = Math.max(320, width);
    this.viewportH = Math.max(280, height);
    this.isPortrait = isPortrait;
    this.isCompactPhone = isCompactPhone;
    this.hudBottom = hudBottom;
    this.layoutElements();
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 12 : 20;

    const bannerH = compact ? 40 : 50;
    const bannerY = this.isPortrait
      ? this.hudBottom + 4
      : Math.max(compact ? 10 : 16, this.hudBottom - bannerH - (compact ? 6 : 12));
    const bannerW = this.isPortrait
      ? Math.min(w - sidePad * 2, 320)
      : Math.min(w - sidePad * 2 - 220, compact ? 250 : 380);
    this.bannerRect = {
      x: Math.max(sidePad, (w - bannerW) / 2),
      y: bannerY,
      w: Math.max(150, bannerW),
      h: bannerH,
    };

    const contentTop = Math.max(this.hudBottom, this.bannerRect.y + this.bannerRect.h + 8);
    const bottomPad = this.isPortrait ? 26 : compact ? 16 : 16;

    this.sceneBtnRects = [];
    this.stickerBtnRects = [];

    if (this.isPortrait) {
      // Portrait: Scene pills row -> Big scene canvas -> 4x2 sticker tray -> Undo & Clear row
      const gap = 8;
      const sceneRowH = 48;
      const actionH = 54;
      const stickerH = 62;
      const controlsH = sceneRowH + gap + stickerH * 2 + gap + actionH + gap * 2;
      const stageW = w - sidePad * 2;
      const stageH = Math.max(190, h - contentTop - controlsH - bottomPad);

      // Scene switcher pills at top of content
      const scBtnW = (stageW - gap * 2) / 3;
      STEMPEL_SCENES.forEach((sc, i) => {
        this.sceneBtnRects.push({
          id: sc.id,
          rect: {
            x: sidePad + i * (scBtnW + gap),
            y: contentTop,
            w: scBtnW,
            h: sceneRowH,
          },
        });
      });

      this.sceneRect = {
        x: sidePad,
        y: contentTop + sceneRowH + gap,
        w: stageW,
        h: stageH,
      };

      // 4x2 sticker tray below scene
      const trayY = this.sceneRect.y + this.sceneRect.h + gap;
      const stW = Math.min(92, (stageW - gap * 3) / 4);
      const trayTotalW = stW * 4 + gap * 3;
      const trayStartX = (w - trayTotalW) / 2;
      STEMPEL_STICKERS.forEach((st, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        this.stickerBtnRects.push({
          kind: st.kind,
          rect: {
            x: trayStartX + col * (stW + gap),
            y: trayY + row * (stickerH + gap),
            w: stW,
            h: stickerH,
          },
        });
      });

      // Undo + Clear buttons at bottom
      const actY = trayY + stickerH * 2 + gap * 2;
      const actW = Math.min(180, (stageW - 12) / 2);
      const actStartX = (w - (actW * 2 + 12)) / 2;
      this.undoBtn = { x: actStartX, y: actY, w: actW, h: actionH };
      this.clearBtn = { x: actStartX + actW + 12, y: actY, w: actW, h: actionH };
    } else {
      // Landscape: Left/main column = Scene canvas + bottom 8-sticker tray; Right column = 3 scene switchers + Undo + Clear
      const rightColW = compact ? Math.min(156, w * 0.2) : Math.min(206, Math.max(168, w * 0.18));
      const trayH = compact ? 58 : 74;
      const gap = compact ? 8 : 12;
      const mainW = Math.max(260, w - sidePad * 2 - rightColW - gap);
      const stageH = Math.max(165, h - contentTop - trayH - gap - bottomPad);

      this.sceneRect = {
        x: sidePad,
        y: contentTop,
        w: mainW,
        h: stageH,
      };

      // Bottom 8 chunky sticker buttons
      const trayY = this.sceneRect.y + this.sceneRect.h + gap;
      const stGap = compact ? 6 : 9;
      const stW = Math.min(92, Math.max(52, (mainW - stGap * 7) / 8));
      const actualTrayH = Math.max(54, trayH);
      const totalTrayW = stW * 8 + stGap * 7;
      const trayStartX = this.sceneRect.x + Math.max(0, (mainW - totalTrayW) / 2);
      STEMPEL_STICKERS.forEach((st, i) => {
        this.stickerBtnRects.push({
          kind: st.kind,
          rect: {
            x: trayStartX + i * (stW + stGap),
            y: trayY,
            w: stW,
            h: actualTrayH,
          },
        });
      });

      // Right column: 3 scene switcher pills on top, Undo & Clear below
      const rightX = this.sceneRect.x + this.sceneRect.w + gap;
      const totalRightH = stageH + gap + actualTrayH;
      const rightBtnGap = compact ? 6 : 10;
      const scBtnH = Math.max(44, Math.min(58, (totalRightH - rightBtnGap * 4) / 5));
      STEMPEL_SCENES.forEach((sc, i) => {
        this.sceneBtnRects.push({
          id: sc.id,
          rect: {
            x: rightX,
            y: contentTop + i * (scBtnH + rightBtnGap),
            w: rightColW,
            h: scBtnH,
          },
        });
      });

      const actH = Math.max(46, Math.min(60, scBtnH));
      const bottomY = trayY + actualTrayH;
      this.clearBtn = {
        x: rightX,
        y: bottomY - actH,
        w: rightColW,
        h: actH,
      };
      this.undoBtn = {
        x: rightX,
        y: this.clearBtn.y - rightBtnGap - actH,
        w: rightColW,
        h: actH,
      };
    }
  }

  private getStickerDrawSize(kind: StempelStickerKind): number {
    const def = STEMPEL_STICKERS.find((s) => s.kind === kind) ?? STEMPEL_STICKERS[0];
    const base = Math.min(this.sceneRect.w, this.sceneRect.h) * (this.isCompactPhone ? 0.24 : 0.22);
    return Math.max(54, Math.min(118, base)) * def.scaleFactor;
  }

  private placeStickerAt(kind: StempelStickerKind, x: number, y: number): void {
    const r = this.sceneRect;
    const pad = 26;
    const cx = Math.max(r.x + pad, Math.min(r.x + r.w - pad, x));
    const cy = Math.max(r.y + pad, Math.min(r.y + r.h - pad, y));
    const nx = (cx - r.x) / Math.max(1, r.w);
    const ny = (cy - r.y) / Math.max(1, r.h);

    this.placedStickers.push({
      id: this.nextStickerId++,
      kind,
      nx,
      ny,
      rotation: (Math.random() - 0.5) * 0.16,
      popT: 0.36,
    });
    if (this.placedStickers.length > 50) {
      this.placedStickers.shift();
    }

    const def = STEMPEL_STICKERS.find((s) => s.kind === kind) ?? STEMPEL_STICKERS[0];
    if (def.isAnimal) {
      this.audio.playAnimalStampSfx(def.sfxKey, {
        volume: def.sfxVolume ?? 0.92,
        jitter: 0.04,
        minGapMs: 160,
      });
    } else {
      this.audio.playSoundEffect(def.sfxKey, { volume: 0.85, jitter: 0.05 });
    }
    this.lastStampSfxKey = def.sfxKey;
    this.callbacks.onStampSparkle(cx, cy, def.accentColor);
  }

  public onPointerDown(pointerId: number, x: number, y: number): void {
    // 1. Scene switchers
    for (const item of this.sceneBtnRects) {
      if (hitRect(x, y, item.rect, 4)) {
        this.selectScene(item.id, true);
        return;
      }
    }

    // 2. Undo / Clear buttons
    if (hitRect(x, y, this.undoBtn, 5)) {
      this.undoLast();
      return;
    }
    if (hitRect(x, y, this.clearBtn, 5)) {
      this.clearCanvas();
      return;
    }

    // 3. Banner tap replays intro voice
    if (hitRect(x, y, this.bannerRect, 6)) {
      this.audio.playSfx('sfx_click');
      this.audio.playVoice('vo_stempel_intro', 'Ayo tempel stiker seru sesukamu!');
      return;
    }

    // 4. Sticker tray button (tap to select, OR drag directly onto canvas)
    for (const item of this.stickerBtnRects) {
      if (hitRect(x, y, item.rect, 4)) {
        this.selectSticker(item.kind);
        if (this.activePointerId === null) {
          this.activePointerId = pointerId;
          this.draggingFromTrayKind = item.kind;
          this.dragX = x;
          this.dragY = y;
          this.dragStartX = x;
          this.dragStartY = y;
          this.dragMoved = false;
        }
        return;
      }
    }

    // 5. Inside scene canvas: either grab an existing placed sticker to move it, or stamp a new one
    if (!hitRect(x, y, this.sceneRect, 0)) return;

    const r = this.sceneRect;
    for (let i = this.placedStickers.length - 1; i >= 0; i--) {
      const st = this.placedStickers[i];
      const sx = r.x + st.nx * r.w;
      const sy = r.y + st.ny * r.h;
      const hitRadius = this.getStickerDrawSize(st.kind) * 0.42;
      if (Math.hypot(x - sx, y - sy) <= hitRadius) {
        // Bring to front & start dragging
        this.placedStickers.splice(i, 1);
        this.placedStickers.push(st);
        this.activePointerId = pointerId;
        this.draggingPlacedId = st.id;
        this.dragX = x;
        this.dragY = y;
        this.dragStartX = x;
        this.dragStartY = y;
        this.dragMoved = false;
        st.popT = 0.28;
        this.audio.playSfx('sfx_pickup', { volume: 0.6, rate: 1.1 });
        return;
      }
    }

    // Empty spot on scene -> stamp the currently selected sticker right away!
    this.placeStickerAt(this.selectedSticker, x, y);
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.dragX = x;
    this.dragY = y;
    if (Math.hypot(x - this.dragStartX, y - this.dragStartY) > 10) {
      this.dragMoved = true;
    }

    if (this.draggingPlacedId !== null) {
      const st = this.placedStickers.find((p) => p.id === this.draggingPlacedId);
      if (st) {
        const r = this.sceneRect;
        const pad = 22;
        const cx = Math.max(r.x + pad, Math.min(r.x + r.w - pad, x));
        const cy = Math.max(r.y + pad, Math.min(r.y + r.h - pad, y));
        st.nx = (cx - r.x) / Math.max(1, r.w);
        st.ny = (cy - r.y) / Math.max(1, r.h);
      }
    }
  }

  public onPointerUp(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;

    if (this.draggingFromTrayKind && this.dragMoved && hitRect(x, y, this.sceneRect, 12)) {
      this.placeStickerAt(this.draggingFromTrayKind, x, y);
    } else if (this.draggingPlacedId !== null) {
      const st = this.placedStickers.find((p) => p.id === this.draggingPlacedId);
      if (st) {
        st.popT = 0.3;
        const def = STEMPEL_STICKERS.find((s) => s.kind === st.kind) ?? STEMPEL_STICKERS[0];
        const cx = this.sceneRect.x + st.nx * this.sceneRect.w;
        const cy = this.sceneRect.y + st.ny * this.sceneRect.h;
        this.audio.playSfx('sfx_snap', { volume: 0.65, rate: 1.08 });
        this.callbacks.onStampSparkle(cx, cy, def.accentColor);
      }
    }

    this.clearPending();
  }

  public update(dt: number): void {
    if (this.bannerPulseT > 0) this.bannerPulseT = Math.max(0, this.bannerPulseT - dt);
    if (this.wipeAnimT > 0) this.wipeAnimT = Math.max(0, this.wipeAnimT - dt);
    for (const st of this.placedStickers) {
      if (st.popT > 0) st.popT = Math.max(0, st.popT - dt);
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    const night = getNightMode();
    this.drawBanner(ctx, night);
    this.drawSceneCanvas(ctx, time, night);
    this.drawSceneButtons(ctx, night);
    this.drawStickerTray(ctx, time, night);
    this.drawActionButtons(ctx);
    this.drawDragGhost(ctx);
  }

  private drawBanner(ctx: CanvasRenderingContext2D, night: boolean): void {
    const r = this.bannerRect;
    const scale = this.bannerPulseT > 0 ? 1 + Math.sin(this.bannerPulseT * Math.PI * 2) * 0.04 : 1;
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(scale, scale);

    drawRoundRect(ctx, -r.w / 2, -r.h / 2 + 4, r.w, r.h, r.h / 2);
    ctx.fillStyle = night ? 'rgba(8, 12, 30, 0.45)' : 'rgba(120, 84, 46, 0.16)';
    ctx.fill();

    drawRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, r.h / 2);
    ctx.fillStyle = night ? '#1E2B4E' : '#FFFDF5';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = night ? '#C9A45A' : '#82DBAE';
    ctx.stroke();

    const fontSize = Math.min(22, Math.max(15, r.h * 0.44));
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = night ? '#F7EAD0' : '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, 0, 1, r.w - 28);
    ctx.restore();
  }

  private drawSceneCanvas(ctx: CanvasRenderingContext2D, time: number, night: boolean): void {
    const r = this.sceneRect;
    const sceneDef = STEMPEL_SCENES.find((s) => s.id === this.selectedScene) ?? STEMPEL_SCENES[0];
    ctx.save();

    // Soft shadow
    drawRoundRect(ctx, r.x, r.y + 7, r.w, r.h, 28);
    ctx.fillStyle = night ? 'rgba(4, 8, 22, 0.45)' : 'rgba(130, 92, 50, 0.18)';
    ctx.fill();

    // Frame border
    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 28);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = night ? '#B9934E' : '#FFFFFF';
    ctx.stroke();

    // Clip scene interior
    ctx.save();
    drawRoundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 24);
    ctx.clip();

    // Draw background illustration (cover fill)
    const bgImg = this.getImage(sceneDef.bgPath);
    if (bgImg) {
      const imgAspect = bgImg.naturalWidth / Math.max(1, bgImg.naturalHeight);
      const boxAspect = r.w / Math.max(1, r.h);
      let drawW = r.w;
      let drawH = r.h;
      let dx = r.x;
      let dy = r.y;
      if (imgAspect > boxAspect) {
        drawW = r.h * imgAspect;
        dx = r.x - (drawW - r.w) / 2;
      } else {
        drawH = r.w / imgAspect;
        dy = r.y - (drawH - r.h) / 2;
      }
      ctx.drawImage(bgImg, dx, dy, drawW, drawH);
    } else {
      ctx.fillStyle = sceneDef.accentColor;
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }

    // Helpful gentle hint when empty
    if (this.placedStickers.length === 0) {
      const hintW = Math.min(r.w - 36, 360);
      const hintH = 44;
      const hx = r.x + (r.w - hintW) / 2;
      const hy = r.y + (r.h - hintH) / 2;
      drawRoundRect(ctx, hx, hy, hintW, hintH, 22);
      ctx.fillStyle = 'rgba(255, 253, 245, 0.86)';
      ctx.fill();
      ctx.font = `700 ${this.isCompactPhone ? 15 : 18}px 'VarelaRound', sans-serif`;
      ctx.fillStyle = '#5C3D1E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Ketuk layar untuk tempel stiker!', r.x + r.w / 2, r.y + r.h / 2 + 1);
    }

    // Draw placed stickers
    for (const st of this.placedStickers) {
      const def = STEMPEL_STICKERS.find((s) => s.kind === st.kind) ?? STEMPEL_STICKERS[0];
      const img = this.getImage(def.spritePath);
      const sx = r.x + st.nx * r.w;
      const sy = r.y + st.ny * r.h;
      const isDragging = this.draggingPlacedId === st.id;
      const size = this.getStickerDrawSize(st.kind);
      const pop = st.popT > 0 ? 1 + Math.sin((st.popT / 0.36) * Math.PI) * 0.26 : 1;
      const idleBob = isDragging ? -6 : Math.sin(time * 2.4 + st.id * 1.1) * 2.2;
      const scale = pop * (isDragging ? 1.12 : 1);

      ctx.save();
      ctx.translate(sx, sy + idleBob);
      ctx.rotate(st.rotation);
      ctx.scale(scale, scale);

      if (img) {
        ctx.shadowColor = 'rgba(40, 24, 10, 0.28)';
        ctx.shadowBlur = isDragging ? 14 : 7;
        ctx.shadowOffsetY = isDragging ? 8 : 4;
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const dw = aspect >= 1 ? size : size * aspect;
        const dh = aspect >= 1 ? size / aspect : size;
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      }
      ctx.restore();
    }

    // Wipe sweep animation
    if (this.wipeAnimT > 0) {
      const progress = 1 - this.wipeAnimT / 0.48;
      const sweepX = r.x + r.w * progress;
      ctx.fillStyle = 'rgba(255, 253, 248, 0.72)';
      ctx.fillRect(r.x, r.y, sweepX - r.x, r.h);
    }

    ctx.restore();

    // Inner colored accent border
    drawRoundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 26);
    ctx.lineWidth = 3;
    ctx.strokeStyle = sceneDef.accentColor;
    ctx.stroke();

    ctx.restore();
  }

  private drawSceneButtons(ctx: CanvasRenderingContext2D, night: boolean): void {
    for (const item of this.sceneBtnRects) {
      const def = STEMPEL_SCENES.find((s) => s.id === item.id) ?? STEMPEL_SCENES[0];
      const r = item.rect;
      const active = this.selectedScene === item.id;
      const rad = Math.min(20, r.h / 2);

      ctx.save();
      drawRoundRect(ctx, r.x, r.y + 4, r.w, r.h, rad);
      ctx.fillStyle = active ? def.darkHex : night ? 'rgba(8, 12, 30, 0.5)' : 'rgba(120, 84, 46, 0.16)';
      ctx.fill();

      drawRoundRect(ctx, r.x, r.y + (active ? -2 : 0), r.w, r.h, rad);
      ctx.fillStyle = active ? def.accentColor : night ? '#1E2B4E' : '#FFFDF5';
      ctx.fill();
      ctx.lineWidth = active ? 3.5 : 2.8;
      ctx.strokeStyle = active ? '#FFFFFF' : def.accentColor;
      ctx.stroke();

      const fontSize = Math.min(18, Math.max(13, r.h * 0.36));
      ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
      ctx.fillStyle = active ? '#FFFFFF' : night ? '#F7EAD0' : '#4A321F';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${def.emoji} ${def.label}`, r.x + r.w / 2, r.y + (active ? -1 : 1) + r.h / 2, r.w - 12);
      ctx.restore();
    }
  }

  private drawStickerTray(ctx: CanvasRenderingContext2D, time: number, night: boolean): void {
    for (const item of this.stickerBtnRects) {
      const def = STEMPEL_STICKERS.find((s) => s.kind === item.kind) ?? STEMPEL_STICKERS[0];
      const r = item.rect;
      const selected = this.selectedSticker === item.kind;
      const lift = selected ? -5 - Math.sin(time * 5) * 2 : 0;
      const rad = Math.min(18, r.h * 0.3);

      ctx.save();
      drawRoundRect(ctx, r.x, r.y + 4, r.w, r.h, rad);
      ctx.fillStyle = selected ? def.darkHex : night ? 'rgba(8, 12, 30, 0.45)' : 'rgba(120, 84, 46, 0.16)';
      ctx.fill();

      drawRoundRect(ctx, r.x, r.y + lift, r.w, r.h, rad);
      ctx.fillStyle = selected
        ? night
          ? '#2A3B68'
          : '#FFF8D6'
        : night
          ? '#1B2748'
          : '#FFFDF8';
      ctx.fill();
      ctx.lineWidth = selected ? 4 : 2.8;
      ctx.strokeStyle = selected ? (night ? '#FFD166' : '#4A321F') : def.accentColor;
      ctx.stroke();

      const img = this.getImage(def.spritePath);
      if (img) {
        const iconSize = Math.min(r.w, r.h) * 0.74;
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const dw = aspect >= 1 ? iconSize : iconSize * aspect;
        const dh = aspect >= 1 ? iconSize / aspect : iconSize;
        ctx.drawImage(
          img,
          r.x + (r.w - dw) / 2,
          r.y + lift + (r.h - dh) / 2,
          dw,
          dh
        );
      }
      ctx.restore();
    }
  }

  private drawActionButtons(ctx: CanvasRenderingContext2D): void {
    this.drawChunkyButton(ctx, this.undoBtn, '↩ Urung', '#4EA8DE', '#2478B0');
    this.drawChunkyButton(ctx, this.clearBtn, '🧹 Hapus', '#FF924C', '#D46A28');
  }

  private drawChunkyButton(
    ctx: CanvasRenderingContext2D,
    r: Rect,
    label: string,
    fill: string,
    shadow: string
  ): void {
    const rad = Math.min(22, r.h / 2);
    ctx.save();
    drawRoundRect(ctx, r.x, r.y + 4, r.w, r.h, rad);
    ctx.fillStyle = shadow;
    ctx.fill();

    drawRoundRect(ctx, r.x, r.y, r.w, r.h, rad);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    const fontSize = Math.min(20, Math.max(14, r.h * 0.36));
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1, r.w - 14);
    ctx.restore();
  }

  private drawDragGhost(ctx: CanvasRenderingContext2D): void {
    if (!this.draggingFromTrayKind || !this.dragMoved) return;
    const def = STEMPEL_STICKERS.find((s) => s.kind === this.draggingFromTrayKind);
    if (!def) return;
    const img = this.getImage(def.spritePath);
    if (!img) return;
    const size = this.getStickerDrawSize(def.kind) * 1.06;
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const dw = aspect >= 1 ? size : size * aspect;
    const dh = aspect >= 1 ? size / aspect : size;
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.shadowColor = 'rgba(40, 24, 10, 0.3)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(img, this.dragX - dw / 2, this.dragY - dh / 2, dw, dh);
    ctx.restore();
  }
}
