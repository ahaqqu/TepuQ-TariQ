import type { GameAudio } from './audio';
import { drawStar } from './shapes';
import {
  getTulisItem,
  TULIS_ANGKA_START_INDEX,
  TULIS_ITEMS,
  TULIS_OFFSCREEN_PROMPT,
} from './tulisData';
import type { Rect, TulisItemDefinition, TulisStateSnapshot } from './types';

export interface TulisCallbacks {
  onReward: (x: number, y: number, color: string) => void;
  onMilestoneComplete: (offscreenPrompt: string) => void;
}

interface SampledPoint {
  x: number;
  y: number;
  u: number;
}

interface CompiledStroke {
  points: SampledPoint[];
  totalLen: number;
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

export class TulisMode {
  private audio: GameAudio;
  private callbacks: TulisCallbacks;
  private pickerMascotImg: HTMLImageElement;

  private roundIndex = 0;
  private currentItem: TulisItemDefinition = getTulisItem(0);
  private completedInSet = 0;
  private readonly setSize = 5;

  private compiledStrokes: CompiledStroke[] = [];
  private activeStrokeIndex = 0;
  private strokeProgress = 0;
  private targetProgress = 0;
  private completed = false;
  private lastSparkleProgress = 0;

  private activePointerId: number | null = null;
  private bannerText = 'Tulis huruf A!';
  private bannerPulseT = 0;
  private advanceTimer = 0;

  // Layout
  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  private bannerRect: Rect = { x: 0, y: 0, w: 340, h: 56 };
  private boardRect: Rect = { x: 40, y: 140, w: 680, h: 480 };
  private glyphBox: Rect = { x: 120, y: 180, w: 380, h: 380 };
  private hurufTabBtn: Rect = { x: 0, y: 0, w: 120, h: 60 };
  private angkaTabBtn: Rect = { x: 0, y: 0, w: 120, h: 60 };
  private skipBtn: Rect = { x: 0, y: 0, w: 120, h: 60 };
  private trackWidth = 44;

  constructor(audio: GameAudio, callbacks: TulisCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
    this.pickerMascotImg = new Image();
    this.pickerMascotImg.src = 'assets/sprites/tarsi_tulis_picker.png';
  }

  public getPickerMascotImage(): HTMLImageElement {
    return this.pickerMascotImg;
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = ((Math.floor(index) % TULIS_ITEMS.length) + TULIS_ITEMS.length) % TULIS_ITEMS.length;
  }

  public getProgressInSet(): { completed: number; total: number } {
    return {
      completed: this.completedInSet,
      total: this.setSize,
    };
  }

  public getState(): TulisStateSnapshot {
    return {
      roundIndex: this.roundIndex,
      symbol: this.currentItem.symbol,
      kind: this.currentItem.kind,
      activeStrokeIndex: this.activeStrokeIndex,
      totalStrokes: this.currentItem.strokes.length,
      strokeProgress: Number(this.strokeProgress.toFixed(3)),
      completed: this.completed,
      completedInSet: this.completedInSet,
      totalInSet: this.setSize,
      promptText: this.bannerText,
    };
  }

  public clearPending(): void {
    this.advanceTimer = 0;
    this.activePointerId = null;
  }

  public loadRound(index: number, playCue = true): void {
    const len = TULIS_ITEMS.length;
    this.roundIndex = ((Math.floor(index) % len) + len) % len;
    this.currentItem = getTulisItem(this.roundIndex);
    this.activeStrokeIndex = 0;
    this.strokeProgress = 0;
    this.targetProgress = 0;
    this.completed = false;
    this.lastSparkleProgress = 0;
    this.activePointerId = null;
    this.advanceTimer = 0;

    this.bannerText = `Tulis ${this.currentItem.symbol}!`;
    this.bannerPulseT = 0.55;
    this.layoutElements();
    this.rebuildCompiledStrokes();

    if (playCue) {
      this.audio.preloadVoiceKeys([
        'vo_tulis_hebat',
        'vo_tulis_celebrate',
        this.currentItem.voiceKey,
      ]);
      this.audio.playVoice(this.currentItem.voiceKey, this.currentItem.label);
    }
  }

  public nextRound(): void {
    this.loadRound(this.roundIndex + 1, true);
  }

  public continueAfterCelebration(): void {
    this.completedInSet = 0;
    this.nextRound();
  }

  public switchCategory(kind: 'huruf' | 'angka'): void {
    this.audio.playSfx('sfx_click');
    if (kind === 'huruf') {
      this.loadRound(0, true);
    } else {
      this.loadRound(TULIS_ANGKA_START_INDEX, true);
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
    this.rebuildCompiledStrokes();
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 14 : 24;

    const bannerH = compact ? 44 : 56;
    const bannerW = Math.min(w - sidePad * 2, compact ? 290 : 400);
    const bannerY = this.hudBottom + (compact ? 2 : 6);
    this.bannerRect = {
      x: (w - bannerW) / 2,
      y: bannerY,
      w: bannerW,
      h: bannerH,
    };

    const contentTop = this.bannerRect.y + this.bannerRect.h + (compact ? 8 : 14);
    const bottomPad = compact ? 12 : 20;

    if (this.isPortrait) {
      const btnH = 60;
      const boardH = Math.max(240, h - contentTop - btnH - bottomPad - 12);
      const boardW = w - sidePad * 2;
      this.boardRect = { x: sidePad, y: contentTop, w: boardW, h: boardH };

      const btnY = this.boardRect.y + this.boardRect.h + 10;
      const gap = 8;
      const btnW = Math.min(130, (boardW - gap * 2) / 3);
      const totalW = btnW * 3 + gap * 2;
      const startX = (w - totalW) / 2;
      this.hurufTabBtn = { x: startX, y: btnY, w: btnW, h: btnH };
      this.angkaTabBtn = { x: startX + btnW + gap, y: btnY, w: btnW, h: btnH };
      this.skipBtn = { x: startX + (btnW + gap) * 2, y: btnY, w: btnW, h: btnH };
    } else {
      const rightColW = compact ? Math.min(150, w * 0.20) : Math.min(196, Math.max(156, w * 0.17));
      const gap = compact ? 10 : 16;
      const boardW = Math.max(300, w - sidePad * 2 - rightColW - gap);
      const boardH = Math.max(180, h - contentTop - bottomPad);
      this.boardRect = { x: sidePad, y: contentTop, w: boardW, h: boardH };

      const rx = this.boardRect.x + this.boardRect.w + gap;
      const btnH = compact ? 60 : 66;
      const btnGap = compact ? 8 : 12;
      const totalH = btnH * 3 + btnGap * 2;
      const startY = this.boardRect.y + Math.max(0, (boardH - totalH) / 2);

      this.hurufTabBtn = { x: rx, y: startY, w: rightColW, h: btnH };
      this.angkaTabBtn = { x: rx, y: startY + btnH + btnGap, w: rightColW, h: btnH };
      this.skipBtn = { x: rx, y: startY + (btnH + btnGap) * 2, w: rightColW, h: btnH };
    }

    const pad = compact ? 22 : 34;
    const maxGlyphH = Math.max(130, this.boardRect.h - pad * 2);
    const maxGlyphW = Math.max(130, this.boardRect.w - pad * 2);
    const glyphH = Math.min(maxGlyphH, maxGlyphW * 1.08, 420);
    const glyphW = Math.min(maxGlyphW, glyphH * 0.96);
    this.glyphBox = {
      x: this.boardRect.x + (this.boardRect.w - glyphW) / 2,
      y: this.boardRect.y + (this.boardRect.h - glyphH) / 2,
      w: glyphW,
      h: glyphH,
    };

    this.trackWidth = Math.min(54, Math.max(32, glyphH * 0.135));
  }

  private rebuildCompiledStrokes(): void {
    const b = this.glyphBox;
    this.compiledStrokes = this.currentItem.strokes.map((poly) => {
      const worldVerts = poly.map(([nx, ny]) => ({
        x: b.x + nx * b.w,
        y: b.y + ny * b.h,
      }));

      // Densify polyline so projection & partial trail drawing are buttery smooth
      const dense: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < worldVerts.length - 1; i++) {
        const a = worldVerts[i];
        const c = worldVerts[i + 1];
        const segLen = Math.hypot(c.x - a.x, c.y - a.y);
        const subs = Math.max(6, Math.ceil(segLen / 8));
        for (let k = 0; k < subs; k++) {
          const t = k / subs;
          dense.push({
            x: a.x + (c.x - a.x) * t,
            y: a.y + (c.y - a.y) * t,
          });
        }
      }
      if (worldVerts.length > 0) {
        dense.push(worldVerts[worldVerts.length - 1]);
      }

      const cum: number[] = [0];
      let acc = 0;
      for (let i = 1; i < dense.length; i++) {
        acc += Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y);
        cum.push(acc);
      }
      const totalLen = Math.max(1, acc);
      const points: SampledPoint[] = dense.map((p, i) => ({
        x: p.x,
        y: p.y,
        u: cum[i] / totalLen,
      }));
      return { points, totalLen };
    });
  }

  private sampleStroke(stroke: CompiledStroke, u: number): { x: number; y: number } {
    const pts = stroke.points;
    if (pts.length === 0) return { x: this.glyphBox.x, y: this.glyphBox.y };
    const clamped = Math.max(0, Math.min(1, u));
    if (clamped <= 0) return pts[0];
    if (clamped >= 1) return pts[pts.length - 1];

    let lo = 0;
    let hi = pts.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (pts[mid].u <= clamped) lo = mid;
      else hi = mid;
    }
    const a = pts[lo];
    const b = pts[hi];
    const span = Math.max(1e-6, b.u - a.u);
    const t = (clamped - a.u) / span;
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
    };
  }

  private projectOntoActiveStroke(px: number, py: number): { u: number; dist: number } | null {
    const stroke = this.compiledStrokes[this.activeStrokeIndex];
    if (!stroke || stroke.points.length === 0) return null;

    // Forgiving forward window so kids can trace smoothly without jumping across curves
    const maxForward = Math.max(0.28, 165 / stroke.totalLen);
    const minU = Math.max(0, this.strokeProgress - 0.05);
    const maxU = Math.min(1, this.strokeProgress + maxForward);

    let bestDist = Infinity;
    let bestU = this.strokeProgress;
    for (const pt of stroke.points) {
      if (pt.u < minU || pt.u > maxU) continue;
      const d = Math.hypot(px - pt.x, py - pt.y);
      if (d < bestDist) {
        bestDist = d;
        bestU = pt.u;
      }
    }

    const corridorRadius = this.trackWidth * 1.45 + 16;
    if (bestDist <= corridorRadius) {
      return { u: bestU, dist: bestDist };
    }
    return null;
  }

  public onPointerDown(pointerId: number, x: number, y: number): void {
    if (hitRect(x, y, this.hurufTabBtn, 6)) {
      this.switchCategory('huruf');
      return;
    }
    if (hitRect(x, y, this.angkaTabBtn, 6)) {
      this.switchCategory('angka');
      return;
    }
    if (hitRect(x, y, this.skipBtn, 6)) {
      this.audio.playSfx('sfx_click');
      this.nextRound();
      return;
    }
    if (hitRect(x, y, this.bannerRect, 6)) {
      this.audio.playSfx('sfx_click');
      this.bannerPulseT = 0.5;
      this.audio.playVoice(this.currentItem.voiceKey, this.currentItem.label);
      return;
    }

    if (this.completed || this.activePointerId !== null) return;

    const proj = this.projectOntoActiveStroke(x, y);
    if (proj) {
      this.activePointerId = pointerId;
      if (proj.u > this.targetProgress) {
        this.targetProgress = proj.u;
      }
      this.audio.playSfx('sfx_pickup', { volume: 0.45, rate: 1.08 });
    }
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId || this.completed) return;
    const proj = this.projectOntoActiveStroke(x, y);
    if (proj && proj.u > this.targetProgress) {
      this.targetProgress = proj.u;
    }
  }

  public onPointerUp(pointerId: number, _x: number, _y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;
    this.targetProgress = this.strokeProgress;
  }

  private completeActiveStroke(): void {
    const stroke = this.compiledStrokes[this.activeStrokeIndex];
    const endPt = stroke ? this.sampleStroke(stroke, 1) : { x: this.glyphBox.x, y: this.glyphBox.y };

    if (this.activeStrokeIndex + 1 < this.compiledStrokes.length) {
      this.activeStrokeIndex += 1;
      this.strokeProgress = 0;
      this.targetProgress = 0;
      this.lastSparkleProgress = 0;
      this.activePointerId = null;
      this.audio.playSfx('sfx_snap', { volume: 0.72, rate: 1.08 });
      this.callbacks.onReward(endPt.x, endPt.y, '#52C488');
    } else {
      // Whole letter/number completed!
      this.completed = true;
      this.strokeProgress = 1;
      this.targetProgress = 1;
      this.activePointerId = null;
      this.completedInSet = Math.min(this.setSize, this.completedInSet + 1);
      this.bannerText = `${this.currentItem.symbol}! Hebat!`;
      this.bannerPulseT = 0.85;

      const cx = this.glyphBox.x + this.glyphBox.w / 2;
      const cy = this.glyphBox.y + this.glyphBox.h / 2;
      this.callbacks.onReward(cx, cy, '#FFD166');
      this.audio.playSfx('sfx_star', { volume: 0.8 });
      this.audio.playVoice(this.currentItem.voiceKey, this.currentItem.label);
      this.audio.playVoice('vo_tulis_hebat', 'Hebat!');
      this.advanceTimer = 2.6;
    }
  }

  public update(dt: number): void {
    if (this.bannerPulseT > 0) this.bannerPulseT = Math.max(0, this.bannerPulseT - dt);

    if (!this.completed && this.targetProgress > this.strokeProgress) {
      const step = Math.min(this.targetProgress - this.strokeProgress, dt * 2.4);
      this.strokeProgress += step;

      if (this.strokeProgress - this.lastSparkleProgress >= 0.14) {
        this.lastSparkleProgress = this.strokeProgress;
        const stroke = this.compiledStrokes[this.activeStrokeIndex];
        if (stroke) {
          const p = this.sampleStroke(stroke, this.strokeProgress);
          const hue = Math.round(this.strokeProgress * 320);
          this.callbacks.onReward(p.x, p.y, `hsl(${hue}, 92%, 60%)`);
        }
      }

      if (this.strokeProgress >= 0.93) {
        this.completeActiveStroke();
      }
    }

    if (this.advanceTimer > 0) {
      this.advanceTimer -= dt;
      if (this.advanceTimer <= 0) {
        if (this.audio.isSpeaking()) {
          this.advanceTimer = 0.01;
        } else {
          this.advanceTimer = 0;
          if (this.completedInSet >= this.setSize) {
            this.callbacks.onMilestoneComplete(TULIS_OFFSCREEN_PROMPT);
          } else {
            this.nextRound();
          }
        }
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawBanner(ctx);
    this.drawWritingBoard(ctx, time);
    this.drawSideButtons(ctx);
  }

  private drawBanner(ctx: CanvasRenderingContext2D): void {
    const r = this.bannerRect;
    const scale = this.bannerPulseT > 0 ? 1 + Math.sin(this.bannerPulseT * Math.PI * 2) * 0.045 : 1;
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
    ctx.strokeStyle = '#7FD4A8';
    ctx.stroke();

    const fontSize = Math.min(24, Math.max(16, r.h * 0.46));
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, 0, 1, r.w - 28);
    ctx.restore();
  }

  private drawWritingBoard(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.boardRect;
    const g = this.glyphBox;
    ctx.save();

    // Board shadow & warm notebook paper card
    drawRoundRect(ctx, r.x, r.y + 7, r.w, r.h, 28);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.18)';
    ctx.fill();

    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 28);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#7FD4A8';
    ctx.stroke();

    // Subtle preschool ruled writing guide lines (top, middle dashed, bottom)
    const lineLeft = r.x + 28;
    const lineRight = r.x + r.w - 28;
    const topY = g.y + g.h * 0.10;
    const midY = g.y + g.h * 0.50;
    const botY = g.y + g.h * 0.90;

    ctx.strokeStyle = 'rgba(78, 168, 222, 0.25)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(lineLeft, topY);
    ctx.lineTo(lineRight, topY);
    ctx.moveTo(lineLeft, botY);
    ctx.lineTo(lineRight, botY);
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = 'rgba(255, 138, 91, 0.32)';
    ctx.beginPath();
    ctx.moveTo(lineLeft, midY);
    ctx.lineTo(lineRight, midY);
    ctx.stroke();
    ctx.restore();

    // 1. Draw all guide tracks (wide soft cream-gray track + dashed center guide)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let si = 0; si < this.compiledStrokes.length; si++) {
      const stroke = this.compiledStrokes[si];
      if (stroke.points.length < 2) continue;

      const isActive = !this.completed && si === this.activeStrokeIndex;

      // Outer wide guide track
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.lineWidth = this.trackWidth;
      ctx.strokeStyle = isActive ? '#EFE7D6' : '#F3EEE4';
      ctx.stroke();

      // Dashed inner guide line
      ctx.save();
      ctx.setLineDash([10, 12]);
      ctx.lineDashOffset = isActive ? -time * 22 : 0;
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = isActive ? '#C7A97B' : '#DCD2C0';
      ctx.stroke();
      ctx.restore();
    }

    // 2. Draw completed strokes & active rainbow trail
    for (let si = 0; si < this.compiledStrokes.length; si++) {
      const stroke = this.compiledStrokes[si];
      const maxU = this.completed || si < this.activeStrokeIndex
        ? 1
        : si === this.activeStrokeIndex
        ? this.strokeProgress
        : 0;
      if (maxU <= 0.005 || stroke.points.length < 2) continue;

      ctx.lineWidth = this.trackWidth * 0.72;
      for (let i = 1; i < stroke.points.length; i++) {
        const prev = stroke.points[i - 1];
        const curr = stroke.points[i];
        if (prev.u > maxU) break;
        const hue = Math.round(((si * 90 + curr.u * 260) % 360));
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.strokeStyle = `hsl(${hue}, 88%, 58%)`;
        ctx.stroke();
      }
    }

    // 3. Pulsing start/guide dot on the active stroke
    if (!this.completed && this.compiledStrokes[this.activeStrokeIndex]) {
      const stroke = this.compiledStrokes[this.activeStrokeIndex];
      const dotPos = this.sampleStroke(stroke, this.strokeProgress);
      const pulse = 1 + 0.14 * Math.sin(time * 5.2);
      const dotR = (this.trackWidth * 0.48) * pulse;

      // Soft pulsing halo
      ctx.beginPath();
      ctx.arc(dotPos.x, dotPos.y, dotR * 1.45, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(82, 196, 136, 0.24)';
      ctx.fill();

      // Main bright dot
      ctx.beginPath();
      ctx.arc(dotPos.x, dotPos.y, dotR, 0, Math.PI * 2);
      ctx.fillStyle = '#52C488';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      drawStar(ctx, dotPos.x, dotPos.y, dotR * 0.56, dotR * 0.26, time * 1.2);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
    }

    ctx.restore();
  }

  private drawSideButtons(ctx: CanvasRenderingContext2D): void {
    const isHuruf = this.currentItem.kind === 'huruf';
    this.drawTabBtn(
      ctx,
      this.hurufTabBtn,
      'Huruf A–Z',
      isHuruf ? '#52C488' : '#EFE4D2',
      isHuruf ? '#2B9348' : '#D4C1A5',
      isHuruf ? '#FFFFFF' : '#5C3D1E'
    );
    this.drawTabBtn(
      ctx,
      this.angkaTabBtn,
      'Angka 1–10',
      !isHuruf ? '#5B7CFA' : '#EFE4D2',
      !isHuruf ? '#3D5CE0' : '#D4C1A5',
      !isHuruf ? '#FFFFFF' : '#5C3D1E'
    );
    this.drawTabBtn(ctx, this.skipBtn, 'Berikutnya →', '#FF924C', '#D46A28', '#FFFFFF');
  }

  private drawTabBtn(
    ctx: CanvasRenderingContext2D,
    r: Rect,
    label: string,
    fill: string,
    shadow: string,
    textColor: string
  ): void {
    const rad = Math.min(22, r.h / 2);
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

    const fontSize = Math.min(20, Math.max(14, r.h * 0.32));
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1, r.w - 16);
    ctx.restore();
  }
}
