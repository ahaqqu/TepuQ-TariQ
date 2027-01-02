import type { GameAudio } from './audio';
import { drawStar } from './shapes';
import type {
  Rect,
  WarnaColorKind,
  WarnaPageDefinition,
  WarnaStateSnapshot,
} from './types';
import { getWarnaPage, WARNA_COLOR_MAP, WARNA_COLORS, WARNA_PAGES } from './warnaData';

export interface WarnaCallbacks {
  onColorSparkle: (x: number, y: number, color: string) => void;
}

interface CompiledRegion {
  id: string;
  label: string;
  path2d: Path2D;
}

interface CompiledDecor {
  path2d: Path2D;
  fill?: string;
  stroke?: string;
  lineWidth?: number;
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

export class WarnaMode {
  private audio: GameAudio;
  private mascotIdleImg: HTMLImageElement;
  private pickerMascotImg: HTMLImageElement;
  private callbacks: WarnaCallbacks;

  private pageIndex = 0;
  private currentPage: WarnaPageDefinition = getWarnaPage(0);
  private selectedColor: WarnaColorKind = 'merah';
  private regionFills = new Map<string, string>();
  private regionPopT = new Map<string, number>();
  private totalColoredTaps = 0;

  // Compiled Path2D cache per page
  private compiledPages = new Map<
    string,
    { regions: CompiledRegion[]; decors: CompiledDecor[] }
  >();

  // Animation & friendly mascot cheer state
  private mascotCheerT = 0;
  private bannerText = 'Warnai gambarnya!';
  private bannerPulseT = 0;
  private clearFlashT = 0;
  private pagePopT = 0;

  // Layout
  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  private bannerRect: Rect = { x: 0, y: 0, w: 320, h: 56 };
  private paperRect: Rect = { x: 40, y: 120, w: 600, h: 480 };
  private svgBox: Rect = { x: 60, y: 140, w: 440, h: 440 };
  private paletteRects: Array<{ kind: WarnaColorKind; rect: Rect }> = [];
  private clearBtn: Rect = { x: 0, y: 0, w: 120, h: 64 };
  private nextPageBtn: Rect = { x: 0, y: 0, w: 140, h: 64 };
  private mascotX = 0;
  private mascotY = 0;
  private mascotSize = 140;

  // Offscreen hit-testing context (tiny 1x1 canvas so isPointInPath is always available)
  private hitCtx: CanvasRenderingContext2D | null = null;

  constructor(
    audio: GameAudio,
    mascotIdleImg: HTMLImageElement,
    callbacks: WarnaCallbacks
  ) {
    this.audio = audio;
    this.mascotIdleImg = mascotIdleImg;
    this.callbacks = callbacks;
    this.pickerMascotImg = new Image();
    this.pickerMascotImg.src = 'assets/sprites/tarsi_warna_picker.png';

    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 4;
      this.hitCtx = c.getContext('2d');
    }

    this.compileAllPages();
  }

  private compileAllPages(): void {
    for (const page of WARNA_PAGES) {
      const regions: CompiledRegion[] = page.regions.map((r) => ({
        id: r.id,
        label: r.label,
        path2d: new Path2D(r.path),
      }));
      const decors: CompiledDecor[] = (page.decorPaths || []).map((d) => ({
        path2d: new Path2D(d.path),
        fill: d.fill,
        stroke: d.stroke,
        lineWidth: d.lineWidth,
      }));
      this.compiledPages.set(page.kind, { regions, decors });
    }
  }

  public getPickerMascotImage(): HTMLImageElement {
    return this.pickerMascotImg;
  }

  public getPageIndex(): number {
    return this.pageIndex;
  }

  public getState(): WarnaStateSnapshot {
    return {
      pageIndex: this.pageIndex,
      pageKind: this.currentPage.kind,
      pageLabel: this.currentPage.label,
      selectedColor: this.selectedColor,
      filledRegions: this.regionFills.size,
      totalRegions: this.currentPage.regions.length,
      promptText: this.bannerText,
    };
  }

  public clearPending(): void {
    // No pending auto-advance timers in free coloring mode
  }

  public startSession(playIntro = true): void {
    this.loadPage(this.pageIndex, false);
    this.bannerText = 'Warnai gambarnya!';
    this.bannerPulseT = 0.6;
    if (playIntro) {
      this.audio.preloadVoiceKeys([
        'vo_warna_intro',
        'vo_warna_bagus',
        ...WARNA_COLORS.map((c) => c.voiceKey),
      ]);
      this.audio.playVoice('vo_warna_intro', 'Ayo warnai gambarnya!');
    }
  }

  public loadPage(index: number, announce = false): void {
    const count = WARNA_PAGES.length;
    this.pageIndex = ((Math.floor(index) % count) + count) % count;
    this.currentPage = getWarnaPage(this.pageIndex);
    this.regionFills.clear();
    this.regionPopT.clear();
    this.pagePopT = 0.45;
    this.mascotCheerT = 0.7;
    this.bannerText = `Warnai ${this.currentPage.label}!`;
    this.bannerPulseT = 0.55;
    this.layoutElements();
    if (announce) {
      this.audio.playSfx('sfx_click');
      this.audio.playVoice('vo_warna_intro', 'Ayo warnai gambarnya!');
    }
  }

  public nextPage(): void {
    this.loadPage(this.pageIndex + 1, false);
    this.audio.playSfx('sfx_star', { volume: 0.55, rate: 1.08 });
  }

  public clearColors(): void {
    this.regionFills.clear();
    this.regionPopT.clear();
    this.clearFlashT = 0.45;
    this.bannerText = 'Bersih lagi!';
    this.bannerPulseT = 0.5;
    this.audio.playSfx('sfx_click');
    this.audio.playVoice('vo_garis_sponge', 'Bersih lagi!');
  }

  public selectColor(kind: WarnaColorKind, speak = true): void {
    this.selectedColor = kind;
    const def = WARNA_COLOR_MAP[kind];
    this.bannerText = def.label;
    this.bannerPulseT = 0.5;
    this.mascotCheerT = 0.45;
    this.audio.playSfx('sfx_pickup', { volume: 0.65, rate: 1.05 });
    if (speak) {
      this.audio.playVoice(def.voiceKey, def.label);
    }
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

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 12 : 22;

    // Top banner pill: below HUD on portrait; aligned with HUD top on landscape (no left star pill)
    const bannerH = compact ? 42 : 52;
    const bannerY = this.isPortrait
      ? this.hudBottom + 4
      : Math.max(compact ? 12 : 18, this.hudBottom - bannerH - (compact ? 6 : 12));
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
    const bottomPad = this.isPortrait ? 26 : compact ? 16 : 18;

    this.paletteRects = [];

    if (this.isPortrait) {
      // Portrait: Coloring paper top-middle -> Action buttons row -> 2x4 big color palette at bottom
      const actionH = 60;
      const swatchH = 62;
      const paletteGap = 8;
      const paletteTotalH = swatchH * 2 + paletteGap;
      const controlsH = actionH + 10 + paletteTotalH;
      const paperH = Math.max(220, h - contentTop - controlsH - bottomPad - 12);
      const paperW = w - sidePad * 2;
      this.paperRect = { x: sidePad, y: contentTop, w: paperW, h: paperH };

      const svgPad = 14;
      const svgDim = Math.min(paperW - svgPad * 2, paperH - svgPad * 2);
      this.svgBox = {
        x: this.paperRect.x + (paperW - svgDim) / 2,
        y: this.paperRect.y + (paperH - svgDim) / 2,
        w: svgDim,
        h: svgDim,
      };

      // Action buttons row (Bersihkan | Gambar Lain)
      const actionY = this.paperRect.y + this.paperRect.h + 10;
      const btnGap = 12;
      const btnW = Math.min(180, (paperW - btnGap) / 2);
      const totalBtnW = btnW * 2 + btnGap;
      const btnStartX = (w - totalBtnW) / 2;
      this.clearBtn = { x: btnStartX, y: actionY, w: btnW, h: actionH };
      this.nextPageBtn = { x: btnStartX + btnW + btnGap, y: actionY, w: btnW, h: actionH };

      // 4x2 chunky color buttons at bottom
      const palY = actionY + actionH + 10;
      const swatchW = Math.min(94, (paperW - paletteGap * 3) / 4);
      const palRowW = swatchW * 4 + paletteGap * 3;
      const palStartX = (w - palRowW) / 2;
      WARNA_COLORS.forEach((c, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        this.paletteRects.push({
          kind: c.kind,
          rect: {
            x: palStartX + col * (swatchW + paletteGap),
            y: palY + row * (swatchH + paletteGap),
            w: swatchW,
            h: swatchH,
          },
        });
      });

      this.mascotSize = Math.min(92, w * 0.21);
      this.mascotX = this.paperRect.x + this.paperRect.w - this.mascotSize * 0.45;
      this.mascotY = this.paperRect.y + this.paperRect.h - this.mascotSize * 0.44;
    } else {
      // Landscape: Left/Center big coloring paper + bottom color palette bar, Right column Tarsi + Bersihkan + Gambar Lain
      const rightColW = compact ? Math.min(168, w * 0.22) : Math.min(230, Math.max(185, w * 0.20));
      const paletteH = compact ? 62 : 78;
      const gap = compact ? 10 : 14;
      const mainW = Math.max(260, w - sidePad * 2 - rightColW - gap);
      const paperH = Math.max(170, h - contentTop - paletteH - gap - bottomPad);

      this.paperRect = {
        x: sidePad,
        y: contentTop,
        w: mainW,
        h: paperH,
      };

      const svgPad = compact ? 10 : 18;
      const svgDim = Math.min(mainW - svgPad * 2, paperH - svgPad * 2);
      this.svgBox = {
        x: this.paperRect.x + (mainW - svgDim) / 2,
        y: this.paperRect.y + (paperH - svgDim) / 2,
        w: svgDim,
        h: svgDim,
      };

      // Bottom chunky 8-color palette bar
      const palY = this.paperRect.y + this.paperRect.h + gap;
      const swatchGap = compact ? 6 : 10;
      const swatchW = Math.min(92, Math.max(60, (mainW - swatchGap * 7) / 8));
      const actualSwatchH = Math.max(60, paletteH);
      const totalPalW = swatchW * 8 + swatchGap * 7;
      const palStartX = this.paperRect.x + Math.max(0, (mainW - totalPalW) / 2);
      WARNA_COLORS.forEach((c, i) => {
        this.paletteRects.push({
          kind: c.kind,
          rect: {
            x: palStartX + i * (swatchW + swatchGap),
            y: palY,
            w: swatchW,
            h: actualSwatchH,
          },
        });
      });

      // Right column: Tarsi cheering + Bersihkan + Gambar Lain (>= 60px tall)
      const rightX = this.paperRect.x + this.paperRect.w + gap;
      const btnH = compact ? 60 : 66;
      const btnGap = compact ? 8 : 12;
      const totalBtnsH = btnH * 2 + btnGap;
      const btnsBottomY = palY + actualSwatchH;

      this.nextPageBtn = {
        x: rightX,
        y: btnsBottomY - btnH,
        w: rightColW,
        h: btnH,
      };
      this.clearBtn = {
        x: rightX,
        y: this.nextPageBtn.y - btnGap - btnH,
        w: rightColW,
        h: btnH,
      };

      const mascotAvailH = Math.max(80, this.clearBtn.y - contentTop - 8);
      this.mascotSize = Math.min(rightColW * 0.92, mascotAvailH, compact ? 130 : 210);
      this.mascotX = rightX + rightColW / 2;
      this.mascotY = contentTop + mascotAvailH / 2;
      void totalBtnsH;
    }
  }

  public onPointerDown(_pointerId: number, x: number, y: number): void {
    // 1. Color palette buttons
    for (const item of this.paletteRects) {
      if (hitRect(x, y, item.rect, 4)) {
        this.selectColor(item.kind, true);
        return;
      }
    }

    // 2. Bersihkan button
    if (hitRect(x, y, this.clearBtn, 6)) {
      this.clearColors();
      return;
    }

    // 3. Gambar Lain button
    if (hitRect(x, y, this.nextPageBtn, 6)) {
      this.nextPage();
      return;
    }

    // 4. Banner tap replays intro
    if (hitRect(x, y, this.bannerRect, 6)) {
      this.audio.playSfx('sfx_click');
      this.bannerPulseT = 0.5;
      this.audio.playVoice('vo_warna_intro', 'Ayo warnai gambarnya!');
      return;
    }

    // 5. Coloring region tap-to-fill
    if (hitRect(x, y, this.paperRect, 0)) {
      const compiled = this.compiledPages.get(this.currentPage.kind);
      if (!compiled || !this.hitCtx) return;

      // Convert screen coordinates to 0..1000 SVG space
      const sx = ((x - this.svgBox.x) / this.svgBox.w) * 1000;
      const sy = ((y - this.svgBox.y) / this.svgBox.h) * 1000;

      // Hit-test topmost region first (reverse draw order)
      for (let i = compiled.regions.length - 1; i >= 0; i--) {
        const reg = compiled.regions[i];
        if (this.hitCtx.isPointInPath(reg.path2d, sx, sy)) {
          const colorDef = WARNA_COLOR_MAP[this.selectedColor];
          const wasUnfilled = !this.regionFills.has(reg.id);
          this.regionFills.set(reg.id, colorDef.hex);
          this.regionPopT.set(reg.id, 0.42);
          this.mascotCheerT = 0.85;
          this.bannerText = `${reg.label} — ${colorDef.label}!`;
          this.bannerPulseT = 0.45;

          this.audio.playSfx('sfx_snap', {
            volume: 0.72,
            rate: 0.96 + Math.random() * 0.14,
          });
          this.callbacks.onColorSparkle(x, y, colorDef.hex);

          if (wasUnfilled) {
            this.totalColoredTaps += 1;
            if (this.totalColoredTaps % 4 === 0) {
              this.audio.playVoice('vo_warna_bagus', 'Wah, bagus sekali!');
            }
          }
          return;
        }
      }
    }
  }

  public onPointerMove(_pointerId: number, _x: number, _y: number): void {
    // Tap-to-fill mode needs no drag tracking
  }

  public onPointerUp(_pointerId: number, _x: number, _y: number): void {
    // No-op
  }

  public update(dt: number): void {
    if (this.mascotCheerT > 0) this.mascotCheerT = Math.max(0, this.mascotCheerT - dt);
    if (this.bannerPulseT > 0) this.bannerPulseT = Math.max(0, this.bannerPulseT - dt);
    if (this.clearFlashT > 0) this.clearFlashT = Math.max(0, this.clearFlashT - dt);
    if (this.pagePopT > 0) this.pagePopT = Math.max(0, this.pagePopT - dt);

    for (const [id, t] of this.regionPopT.entries()) {
      const next = t - dt;
      if (next <= 0) {
        this.regionPopT.delete(id);
      } else {
        this.regionPopT.set(id, next);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawBanner(ctx);
    this.drawColoringPaper(ctx, time);
    this.drawPalette(ctx, time);
    this.drawActionButtons(ctx);
    this.drawSideMascot(ctx, time);
  }

  private drawBanner(ctx: CanvasRenderingContext2D): void {
    const r = this.bannerRect;
    const scale = this.bannerPulseT > 0 ? 1 + Math.sin(this.bannerPulseT * Math.PI * 2) * 0.04 : 1;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const colorDef = WARNA_COLOR_MAP[this.selectedColor];

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    drawRoundRect(ctx, -r.w / 2, -r.h / 2 + 4, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.16)';
    ctx.fill();

    drawRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, r.h / 2);
    ctx.fillStyle = '#FFFDF5';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = colorDef.hex;
    ctx.stroke();

    // Small active color dot on left
    const dotR = r.h * 0.25;
    ctx.beginPath();
    ctx.arc(-r.w / 2 + r.h * 0.52, 0, dotR, 0, Math.PI * 2);
    ctx.fillStyle = colorDef.hex;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    const fontSize = Math.min(22, Math.max(15, r.h * 0.44));
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, 12, 1, r.w - r.h - 18);
    ctx.restore();
  }

  private drawColoringPaper(ctx: CanvasRenderingContext2D, _time: number): void {
    const r = this.paperRect;
    ctx.save();

    // Soft shadow
    drawRoundRect(ctx, r.x, r.y + 7, r.w, r.h, 28);
    ctx.fillStyle = 'rgba(130, 92, 50, 0.18)';
    ctx.fill();

    // Crisp warm paper canvas
    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 28);
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#F7C97E';
    ctx.stroke();

    // Page title tag top-left inside paper
    const tagFont = this.isCompactPhone ? 15 : 18;
    ctx.font = `400 ${tagFont}px 'LilitaOne', sans-serif`;
    const tagText = this.currentPage.label;
    const tagW = Math.max(76, ctx.measureText(tagText).width + 26);
    const tagH = tagFont + 14;
    drawRoundRect(ctx, r.x + 14, r.y + 12, tagW, tagH, tagH / 2);
    ctx.fillStyle = '#FFF3D6';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#F7C97E';
    ctx.stroke();
    ctx.fillStyle = '#6B4E31';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagText, r.x + 14 + tagW / 2, r.y + 12 + tagH / 2 + 1);

    // Draw SVG coloring page
    const compiled = this.compiledPages.get(this.currentPage.kind);
    if (compiled) {
      const popScale =
        this.pagePopT > 0 ? 1 + Math.sin((this.pagePopT / 0.45) * Math.PI) * 0.05 : 1;
      const cx = this.svgBox.x + this.svgBox.w / 2;
      const cy = this.svgBox.y + this.svgBox.h / 2;
      const scale = (this.svgBox.w / 1000) * popScale;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-500, -500);

      for (const reg of compiled.regions) {
        const fillHex = this.regionFills.get(reg.id) || '#FFFFFF';
        const pt = this.regionPopT.get(reg.id) || 0;

        ctx.save();
        ctx.fillStyle = fillHex;
        ctx.fill(reg.path2d);

        // Gentle highlight sheen when freshly tapped
        if (pt > 0) {
          ctx.globalAlpha = Math.min(0.45, pt * 1.1);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill(reg.path2d);
          ctx.globalAlpha = 1;
        }

        ctx.lineWidth = 14;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#4A321F';
        ctx.stroke(reg.path2d);
        ctx.restore();
      }

      // Cute non-fillable facial details & outlines on top
      for (const dec of compiled.decors) {
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        if (dec.fill) {
          ctx.fillStyle = dec.fill;
          ctx.fill(dec.path2d);
        }
        if (dec.stroke) {
          ctx.strokeStyle = dec.stroke;
          ctx.lineWidth = dec.lineWidth || 8;
          ctx.stroke(dec.path2d);
        }
        ctx.restore();
      }

      ctx.restore();
    }

    // Gentle white wash on clear
    if (this.clearFlashT > 0) {
      ctx.save();
      drawRoundRect(ctx, r.x, r.y, r.w, r.h, 28);
      ctx.clip();
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.65, this.clearFlashT * 1.4)})`;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawPalette(ctx: CanvasRenderingContext2D, time: number): void {
    for (const item of this.paletteRects) {
      const def = WARNA_COLOR_MAP[item.kind];
      const r = item.rect;
      const isSelected = this.selectedColor === item.kind;
      const lift = isSelected ? -6 - Math.sin(time * 5) * 2 : 0;

      ctx.save();
      const radius = Math.min(20, r.h * 0.32);

      // 3D base shadow
      drawRoundRect(ctx, r.x, r.y + 5 + lift * 0.3, r.w, r.h, radius);
      ctx.fillStyle = def.darkHex;
      ctx.fill();

      // Swatch body
      drawRoundRect(ctx, r.x, r.y + lift, r.w, r.h, radius);
      ctx.fillStyle = def.hex;
      ctx.fill();
      ctx.lineWidth = isSelected ? 5 : 3.5;
      ctx.strokeStyle = isSelected ? '#4A321F' : '#FFFFFF';
      ctx.stroke();

      // Gloss highlight
      drawRoundRect(ctx, r.x + 8, r.y + lift + 6, r.w - 16, r.h * 0.28, 8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.fill();

      // Selected star indicator
      if (isSelected) {
        drawStar(ctx, r.x + r.w / 2, r.y + lift + r.h / 2, 13, 6, time * 1.2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawActionButtons(ctx: CanvasRenderingContext2D): void {
    this.drawChunkyButton(ctx, this.clearBtn, 'Bersihkan', '#FF924C', '#D46A28');
    this.drawChunkyButton(ctx, this.nextPageBtn, 'Gambar Lain', '#52C488', '#2B9348');
  }

  private drawChunkyButton(
    ctx: CanvasRenderingContext2D,
    r: Rect,
    label: string,
    fill: string,
    shadow: string
  ): void {
    const rad = Math.min(24, r.h / 2);
    ctx.save();
    drawRoundRect(ctx, r.x, r.y + 5, r.w, r.h, rad);
    ctx.fillStyle = shadow;
    ctx.fill();

    drawRoundRect(ctx, r.x, r.y, r.w, r.h, rad);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    const fontSize = Math.min(22, Math.max(15, r.h * 0.34));
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1, r.w - 18);
    ctx.restore();
  }

  private drawSideMascot(ctx: CanvasRenderingContext2D, time: number): void {
    const img =
      this.pickerMascotImg.complete && this.pickerMascotImg.naturalWidth > 0
        ? this.pickerMascotImg
        : this.mascotIdleImg;
    if (!img.complete || img.naturalWidth === 0) return;

    const bounce =
      this.mascotCheerT > 0
        ? -Math.abs(Math.sin(time * 13)) * 12
        : Math.sin(time * 2.6) * 3.5;

    ctx.save();
    ctx.translate(this.mascotX, this.mascotY + bounce);
    ctx.drawImage(
      img,
      -this.mascotSize / 2,
      -this.mascotSize / 2,
      this.mascotSize,
      this.mascotSize
    );
    ctx.restore();
  }
}
