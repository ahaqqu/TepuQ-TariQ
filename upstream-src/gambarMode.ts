import type { GameAudio } from './audio';
import { GAMBAR_BRUSH_OPTIONS, GAMBAR_STAMPS } from './gambarData';
import { drawStar } from './shapes';
import type {
  GambarStampKind,
  GambarStateSnapshot,
  GambarToolColor,
  Rect,
} from './types';

export interface GambarCallbacks {
  onDrawSparkle: (x: number, y: number, color: string) => void;
}

interface StrokePoint {
  x: number;
  y: number;
  color: string;
}

interface DrawnStroke {
  points: StrokePoint[];
  width: number;
}

interface PlacedStamp {
  kind: GambarStampKind;
  x: number;
  y: number;
  size: number;
  color: string;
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

export class GambarMode {
  private audio: GameAudio;
  private callbacks: GambarCallbacks;
  private pickerMascotImg: HTMLImageElement;

  private activeTool: 'brush' | 'stamp' = 'brush';
  private selectedBrush: GambarToolColor = 'pelangi';
  private selectedStamp: GambarStampKind = 'bintang';

  private strokes: DrawnStroke[] = [];
  private activeStroke: DrawnStroke | null = null;
  private stamps: PlacedStamp[] = [];
  private activePointerId: number | null = null;
  private rainbowHue = 0;

  private bannerText = 'Gambar sesukamu!';
  private bannerPulseT = 0;
  private wipeAnimT = 0;
  private saveFlashT = 0;

  // Layout
  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  private bannerRect: Rect = { x: 0, y: 0, w: 320, h: 52 };
  private paperRect: Rect = { x: 40, y: 120, w: 720, h: 480 };
  private brushRects: Array<{ kind: GambarToolColor; rect: Rect }> = [];
  private stampRects: Array<{ kind: GambarStampKind; rect: Rect }> = [];
  private clearBtn: Rect = { x: 0, y: 0, w: 120, h: 64 };
  private saveBtn: Rect = { x: 0, y: 0, w: 120, h: 64 };

  constructor(audio: GameAudio, callbacks: GambarCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
    this.pickerMascotImg = new Image();
    this.pickerMascotImg.src = 'assets/sprites/tarsi_gambar_picker.png';
  }

  public getPickerMascotImage(): HTMLImageElement {
    return this.pickerMascotImg;
  }

  public getState(): GambarStateSnapshot {
    return {
      activeTool: this.activeTool,
      selectedBrush: this.selectedBrush,
      selectedStamp: this.selectedStamp,
      strokeCount: this.strokes.length,
      stampCount: this.stamps.length,
      promptText: this.bannerText,
    };
  }

  public clearPending(): void {
    this.activePointerId = null;
    this.activeStroke = null;
  }

  public startSession(playIntro = true): void {
    this.activePointerId = null;
    this.activeStroke = null;
    this.bannerText = 'Gambar sesukamu!';
    this.bannerPulseT = 0.6;
    if (playIntro) {
      this.audio.preloadVoiceKeys([
        'vo_gambar_intro',
        'vo_gambar_pelangi',
        'vo_gambar_simpan',
        'vo_garis_sponge',
        ...GAMBAR_BRUSH_OPTIONS.map((b) => b.voiceKey),
      ]);
      this.audio.playVoice('vo_gambar_intro', 'Ayo gambar sesukamu!');
    }
  }

  public selectBrush(kind: GambarToolColor, speak = true): void {
    this.activeTool = 'brush';
    this.selectedBrush = kind;
    const opt = GAMBAR_BRUSH_OPTIONS.find((b) => b.kind === kind) || GAMBAR_BRUSH_OPTIONS[0];
    this.bannerText = `Krayon ${opt.label}`;
    this.bannerPulseT = 0.45;
    this.audio.playSfx('sfx_pickup', { volume: 0.6, rate: 1.05 });
    if (speak) {
      this.audio.playVoice(opt.voiceKey, opt.label);
    }
  }

  public selectStamp(kind: GambarStampKind): void {
    this.activeTool = 'stamp';
    this.selectedStamp = kind;
    const opt = GAMBAR_STAMPS.find((s) => s.kind === kind) || GAMBAR_STAMPS[0];
    this.bannerText = `Stempel ${opt.label}`;
    this.bannerPulseT = 0.45;
    this.audio.playSfx('sfx_click', { volume: 0.75 });
  }

  public clearCanvas(): void {
    this.strokes = [];
    this.stamps = [];
    this.activeStroke = null;
    this.activePointerId = null;
    this.wipeAnimT = 0.5;
    this.bannerText = 'Bersih lagi!';
    this.bannerPulseT = 0.5;
    this.audio.playSfx('sfx_click');
    this.audio.playVoice('vo_garis_sponge', 'Bersih lagi!');
  }

  public saveArtwork(): void {
    this.saveFlashT = 0.65;
    this.bannerText = 'Gambarmu bagus sekali!';
    this.bannerPulseT = 0.7;
    this.audio.playSfx('sfx_star', { volume: 0.85 });
    this.audio.playVoice('vo_gambar_simpan', 'Gambarmu bagus sekali!');
    const cx = this.paperRect.x + this.paperRect.w / 2;
    const cy = this.paperRect.y + this.paperRect.h / 2;
    this.callbacks.onDrawSparkle(cx, cy, '#FFD166');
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

    this.brushRects = [];
    this.stampRects = [];

    if (this.isPortrait) {
      // Portrait: Drawing paper -> Stamps + Hapus/Simpan row -> 4x2 brush palette
      const actionH = 60;
      const stampH = 60;
      const swatchH = 60;
      const gap = 8;
      const controlsH = stampH + gap + actionH + gap + swatchH * 2 + gap;
      const paperH = Math.max(200, h - contentTop - controlsH - bottomPad - 10);
      const paperW = w - sidePad * 2;
      this.paperRect = { x: sidePad, y: contentTop, w: paperW, h: paperH };

      // Stamps row (4 stamps)
      const stampY = this.paperRect.y + this.paperRect.h + gap;
      const stampW = Math.min(92, (paperW - gap * 3) / 4);
      const stampRowW = stampW * 4 + gap * 3;
      const stampStartX = (w - stampRowW) / 2;
      GAMBAR_STAMPS.forEach((s, i) => {
        this.stampRects.push({
          kind: s.kind,
          rect: {
            x: stampStartX + i * (stampW + gap),
            y: stampY,
            w: stampW,
            h: stampH,
          },
        });
      });

      // Action buttons (Hapus | Simpan)
      const actY = stampY + stampH + gap;
      const actW = Math.min(180, (paperW - 12) / 2);
      const actStartX = (w - (actW * 2 + 12)) / 2;
      this.clearBtn = { x: actStartX, y: actY, w: actW, h: actionH };
      this.saveBtn = { x: actStartX + actW + 12, y: actY, w: actW, h: actionH };

      // 4x2 brush colors
      const palY = actY + actionH + gap;
      const swatchW = Math.min(92, (paperW - gap * 3) / 4);
      const palRowW = swatchW * 4 + gap * 3;
      const palStartX = (w - palRowW) / 2;
      GAMBAR_BRUSH_OPTIONS.forEach((b, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        this.brushRects.push({
          kind: b.kind,
          rect: {
            x: palStartX + col * (swatchW + gap),
            y: palY + row * (swatchH + gap),
            w: swatchW,
            h: swatchH,
          },
        });
      });
    } else {
      // Landscape: Paper + bottom brush palette bar, Right column: 2x2 Stamps + Hapus + Simpan
      const rightColW = compact ? Math.min(164, w * 0.21) : Math.min(220, Math.max(176, w * 0.19));
      const paletteH = compact ? 60 : 74;
      const gap = compact ? 8 : 14;
      const mainW = Math.max(260, w - sidePad * 2 - rightColW - gap);
      const paperH = Math.max(170, h - contentTop - paletteH - gap - bottomPad);

      this.paperRect = {
        x: sidePad,
        y: contentTop,
        w: mainW,
        h: paperH,
      };

      // Bottom 8 brush colors
      const palY = this.paperRect.y + this.paperRect.h + gap;
      const swatchGap = compact ? 6 : 10;
      const swatchW = Math.min(90, Math.max(60, (mainW - swatchGap * 7) / 8));
      const actualPalH = Math.max(60, paletteH);
      const totalPalW = swatchW * 8 + swatchGap * 7;
      const palStartX = this.paperRect.x + Math.max(0, (mainW - totalPalW) / 2);
      GAMBAR_BRUSH_OPTIONS.forEach((b, i) => {
        this.brushRects.push({
          kind: b.kind,
          rect: {
            x: palStartX + i * (swatchW + swatchGap),
            y: palY,
            w: swatchW,
            h: actualPalH,
          },
        });
      });

      // Right column: 2x2 stamps on top, Hapus & Simpan below (>= 60px targets)
      const rightX = this.paperRect.x + this.paperRect.w + gap;
      const stampGap = 8;
      const stampW = Math.max(62, (rightColW - stampGap) / 2);
      const stampH = compact ? 60 : 70;
      GAMBAR_STAMPS.forEach((s, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        this.stampRects.push({
          kind: s.kind,
          rect: {
            x: rightX + col * (stampW + stampGap),
            y: contentTop + row * (stampH + stampGap),
            w: stampW,
            h: stampH,
          },
        });
      });

      const btnH = compact ? 60 : 64;
      const btnGap = compact ? 8 : 12;
      const btnsBottomY = palY + actualPalH;
      this.saveBtn = {
        x: rightX,
        y: btnsBottomY - btnH,
        w: rightColW,
        h: btnH,
      };
      this.clearBtn = {
        x: rightX,
        y: this.saveBtn.y - btnGap - btnH,
        w: rightColW,
        h: btnH,
      };
    }
  }

  private getBrushStrokeColor(): string {
    if (this.selectedBrush === 'pelangi') {
      return `hsl(${Math.round(this.rainbowHue)}, 90%, 56%)`;
    }
    const opt = GAMBAR_BRUSH_OPTIONS.find((b) => b.kind === this.selectedBrush);
    return opt ? opt.hex : '#FF595E';
  }

  public onPointerDown(pointerId: number, x: number, y: number): void {
    for (const item of this.brushRects) {
      if (hitRect(x, y, item.rect, 4)) {
        this.selectBrush(item.kind, true);
        return;
      }
    }
    for (const item of this.stampRects) {
      if (hitRect(x, y, item.rect, 4)) {
        this.selectStamp(item.kind);
        return;
      }
    }
    if (hitRect(x, y, this.clearBtn, 6)) {
      this.clearCanvas();
      return;
    }
    if (hitRect(x, y, this.saveBtn, 6)) {
      this.saveArtwork();
      return;
    }
    if (hitRect(x, y, this.bannerRect, 6)) {
      this.audio.playSfx('sfx_click');
      this.audio.playVoice('vo_gambar_intro', 'Ayo gambar sesukamu!');
      return;
    }

    if (!hitRect(x, y, this.paperRect, 0)) return;

    if (this.activeTool === 'stamp') {
      const opt = GAMBAR_STAMPS.find((s) => s.kind === this.selectedStamp) || GAMBAR_STAMPS[0];
      const color =
        this.selectedBrush === 'pelangi' ? opt.accentHex : this.getBrushStrokeColor();
      this.stamps.push({
        kind: this.selectedStamp,
        x,
        y,
        size: this.isCompactPhone ? 46 : 58,
        color,
        rotation: (Math.random() - 0.5) * 0.25,
        popT: 0.35,
      });
      if (this.stamps.length > 80) {
        this.stamps.shift();
      }
      this.audio.playSfx('sfx_snap', { volume: 0.7, rate: 1.05 + Math.random() * 0.15 });
      this.callbacks.onDrawSparkle(x, y, color);
      return;
    }

    if (this.activePointerId !== null) return;
    this.activePointerId = pointerId;
    const col = this.getBrushStrokeColor();
    const stroke: DrawnStroke = {
      width: this.isCompactPhone ? 15 : 22,
      points: [{ x, y, color: col }],
    };
    this.strokes.push(stroke);
    if (this.strokes.length > 140) {
      this.strokes.shift();
    }
    this.activeStroke = stroke;
    this.audio.playSfx('sfx_pickup', { volume: 0.35, rate: 1.1 });
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId || !this.activeStroke) return;

    const pad = 12;
    const cx = Math.max(this.paperRect.x + pad, Math.min(this.paperRect.x + this.paperRect.w - pad, x));
    const cy = Math.max(this.paperRect.y + pad, Math.min(this.paperRect.y + this.paperRect.h - pad, y));

    const pts = this.activeStroke.points;
    const last = pts[pts.length - 1];
    const dist = Math.hypot(cx - last.x, cy - last.y);
    if (dist >= 3.5) {
      if (this.selectedBrush === 'pelangi') {
        this.rainbowHue = (this.rainbowHue + dist * 0.65) % 360;
      }
      const col = this.getBrushStrokeColor();
      pts.push({ x: cx, y: cy, color: col });
      if (pts.length % 14 === 0) {
        this.callbacks.onDrawSparkle(cx, cy, col);
      }
    }
  }

  public onPointerUp(pointerId: number, _x: number, _y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;
    this.activeStroke = null;
  }

  public update(dt: number): void {
    if (this.bannerPulseT > 0) this.bannerPulseT = Math.max(0, this.bannerPulseT - dt);
    if (this.wipeAnimT > 0) this.wipeAnimT = Math.max(0, this.wipeAnimT - dt);
    if (this.saveFlashT > 0) this.saveFlashT = Math.max(0, this.saveFlashT - dt);
    for (const st of this.stamps) {
      if (st.popT > 0) st.popT = Math.max(0, st.popT - dt);
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawBanner(ctx);
    this.drawPaper(ctx);
    this.drawBrushPalette(ctx, time);
    this.drawStampButtons(ctx, time);
    this.drawActionButtons(ctx);
  }

  private drawBanner(ctx: CanvasRenderingContext2D): void {
    const r = this.bannerRect;
    const scale = this.bannerPulseT > 0 ? 1 + Math.sin(this.bannerPulseT * Math.PI * 2) * 0.04 : 1;
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(scale, scale);

    drawRoundRect(ctx, -r.w / 2, -r.h / 2 + 4, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.16)';
    ctx.fill();

    drawRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, r.h / 2);
    ctx.fillStyle = '#FFFDF5';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#FF9EB5';
    ctx.stroke();

    const fontSize = Math.min(22, Math.max(15, r.h * 0.44));
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, 0, 1, r.w - 28);
    ctx.restore();
  }

  private drawPaper(ctx: CanvasRenderingContext2D): void {
    const r = this.paperRect;
    ctx.save();

    // Soft shadow
    drawRoundRect(ctx, r.x, r.y + 7, r.w, r.h, 28);
    ctx.fillStyle = 'rgba(130, 92, 50, 0.18)';
    ctx.fill();

    // Warm sketchbook paper
    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 28);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#F7C97E';
    ctx.stroke();

    // Clip strokes & stamps inside paper
    ctx.save();
    drawRoundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 24);
    ctx.clip();

    // Subtle helpful placeholder hint when paper is empty
    if (this.strokes.length === 0 && this.stamps.length === 0) {
      ctx.font = `400 ${this.isCompactPhone ? 18 : 24}px 'VarelaRound', sans-serif`;
      ctx.fillStyle = 'rgba(122, 91, 62, 0.30)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Coret atau tempel stempel di sini!', r.x + r.w / 2, r.y + r.h / 2);
    }

    // Draw freehand strokes
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of this.strokes) {
      const pts = s.points;
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, s.width / 2, 0, Math.PI * 2);
        ctx.fillStyle = pts[0].color;
        ctx.fill();
      } else {
        ctx.lineWidth = s.width;
        for (let i = 1; i < pts.length; i++) {
          ctx.beginPath();
          ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
          ctx.lineTo(pts[i].x, pts[i].y);
          ctx.strokeStyle = pts[i].color;
          ctx.stroke();
        }
      }
    }

    // Draw stamps
    for (const st of this.stamps) {
      const pop = st.popT > 0 ? 1 + Math.sin((st.popT / 0.35) * Math.PI) * 0.25 : 1;
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.rotate(st.rotation);
      ctx.scale(pop, pop);
      this.drawStampGraphic(ctx, st.kind, st.size, st.color);
      ctx.restore();
    }

    // Wipe sweep animation
    if (this.wipeAnimT > 0) {
      const progress = 1 - this.wipeAnimT / 0.5;
      const sweepX = r.x + r.w * progress;
      ctx.fillStyle = 'rgba(255, 253, 248, 0.72)';
      ctx.fillRect(r.x, r.y, sweepX - r.x, r.h);
    }

    // Save camera flash
    if (this.saveFlashT > 0) {
      ctx.fillStyle = `rgba(255, 248, 210, ${Math.min(0.65, this.saveFlashT * 1.1)})`;
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }

    ctx.restore();
    ctx.restore();
  }

  private drawStampGraphic(
    ctx: CanvasRenderingContext2D,
    kind: GambarStampKind,
    size: number,
    color: string
  ): void {
    const hs = size * 0.5;
    if (kind === 'bintang') {
      drawStar(ctx, 0, 0, hs, hs * 0.46, 0);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#4A321F';
      ctx.stroke();
    } else if (kind === 'hati') {
      ctx.beginPath();
      ctx.moveTo(0, hs * 0.75);
      ctx.bezierCurveTo(-hs * 1.35, -hs * 0.1, -hs * 0.85, -hs * 1.15, 0, -hs * 0.35);
      ctx.bezierCurveTo(hs * 0.85, -hs * 1.15, hs * 1.35, -hs * 0.1, 0, hs * 0.75);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#4A321F';
      ctx.stroke();
    } else if (kind === 'bunga') {
      const petalR = hs * 0.42;
      const dist = hs * 0.48;
      ctx.fillStyle = color;
      ctx.strokeStyle = '#4A321F';
      ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, petalR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, hs * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.stroke();
    } else {
      // Cute Tarsi face stamp!
      ctx.fillStyle = '#E6A96E';
      ctx.strokeStyle = '#4A321F';
      ctx.lineWidth = 3;
      // Ears
      ctx.beginPath();
      ctx.arc(-hs * 0.68, -hs * 0.42, hs * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hs * 0.68, -hs * 0.42, hs * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Face
      ctx.beginPath();
      ctx.ellipse(0, 0, hs * 0.78, hs * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Big tarsier eyes
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-hs * 0.28, -hs * 0.06, hs * 0.25, 0, Math.PI * 2);
      ctx.arc(hs * 0.28, -hs * 0.06, hs * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4A321F';
      ctx.beginPath();
      ctx.arc(-hs * 0.26, -hs * 0.06, hs * 0.13, 0, Math.PI * 2);
      ctx.arc(hs * 0.26, -hs * 0.06, hs * 0.13, 0, Math.PI * 2);
      ctx.fill();
      // Smile
      ctx.beginPath();
      ctx.arc(0, hs * 0.18, hs * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }

  private drawBrushPalette(ctx: CanvasRenderingContext2D, time: number): void {
    for (const item of this.brushRects) {
      const opt = GAMBAR_BRUSH_OPTIONS.find((b) => b.kind === item.kind) || GAMBAR_BRUSH_OPTIONS[0];
      const r = item.rect;
      const isSelected = this.activeTool === 'brush' && this.selectedBrush === item.kind;
      const lift = isSelected ? -6 - Math.sin(time * 5) * 2 : 0;
      const rad = Math.min(20, r.h * 0.32);

      ctx.save();
      drawRoundRect(ctx, r.x, r.y + 5 + lift * 0.3, r.w, r.h, rad);
      ctx.fillStyle = opt.darkHex;
      ctx.fill();

      drawRoundRect(ctx, r.x, r.y + lift, r.w, r.h, rad);
      if (opt.isRainbow) {
        const grad = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
        grad.addColorStop(0, '#FF595E');
        grad.addColorStop(0.25, '#FFD166');
        grad.addColorStop(0.55, '#52C488');
        grad.addColorStop(0.8, '#3A9AD9');
        grad.addColorStop(1, '#9775FA');
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = opt.hex;
      }
      ctx.fill();
      ctx.lineWidth = isSelected ? 5 : 3.5;
      ctx.strokeStyle = isSelected ? '#4A321F' : '#FFFFFF';
      ctx.stroke();

      if (isSelected) {
        drawStar(ctx, r.x + r.w / 2, r.y + lift + r.h / 2, 12, 5.5, time * 1.4);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawStampButtons(ctx: CanvasRenderingContext2D, time: number): void {
    for (const item of this.stampRects) {
      const opt = GAMBAR_STAMPS.find((s) => s.kind === item.kind) || GAMBAR_STAMPS[0];
      const r = item.rect;
      const isSelected = this.activeTool === 'stamp' && this.selectedStamp === item.kind;
      const lift = isSelected ? -4 - Math.sin(time * 5) * 1.5 : 0;
      const rad = 18;

      ctx.save();
      drawRoundRect(ctx, r.x, r.y + 4, r.w, r.h, rad);
      ctx.fillStyle = opt.darkHex;
      ctx.fill();

      drawRoundRect(ctx, r.x, r.y + lift, r.w, r.h, rad);
      ctx.fillStyle = isSelected ? '#FFF9E2' : '#FFFDF8';
      ctx.fill();
      ctx.lineWidth = isSelected ? 4.5 : 3;
      ctx.strokeStyle = isSelected ? '#4A321F' : opt.accentHex;
      ctx.stroke();

      ctx.translate(r.x + r.w / 2, r.y + lift + r.h / 2);
      this.drawStampGraphic(ctx, item.kind, Math.min(r.w, r.h) * 0.56, opt.accentHex);
      ctx.restore();
    }
  }

  private drawActionButtons(ctx: CanvasRenderingContext2D): void {
    this.drawChunkyButton(ctx, this.clearBtn, 'Hapus', '#FF924C', '#D46A28');
    this.drawChunkyButton(ctx, this.saveBtn, 'Simpan', '#52C488', '#2B9348');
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
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1, r.w - 16);
    ctx.restore();
  }
}
