import type { GameAudio } from './audio';
import {
  GARIS_OFFSCREEN_PROMPT,
  getGarisRoadConfig,
  getGarisSetBounds,
} from './garisData';
import { drawStar } from './shapes';
import type {
  GarisRoadConfig,
  GarisRoadKind,
  GarisStateSnapshot,
  Rect,
} from './types';

interface PathPoint {
  x: number;
  y: number;
  u: number; // normalized arc length [0..1]
  angle: number; // tangent angle in radians
}

interface TrailSparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

type PendingStep = {
  delay: number;
  action: () => void;
};

export interface GarisCallbacks {
  onReward: (x: number, y: number, color: string) => void;
  onMilestoneComplete: (offscreenPrompt: string) => void;
}

const HOUSE_CELL_W = 512;
const HOUSE_CELL_H = 512;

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

export class GarisMode {
  private audio: GameAudio;
  private callbacks: GarisCallbacks;

  private pickerMascotImg: HTMLImageElement;
  private carImg: HTMLImageElement;
  private houseSheetImg: HTMLImageElement;

  private roundIndex = 0;
  private currentRoad: GarisRoadConfig = getGarisRoadConfig(0);

  // Path & Car state
  private pathPoints: PathPoint[] = [];
  private totalPathLen = 400;
  private carProgress = 0;
  private targetProgress = 0;
  private isGuiding = false;
  private arrived = false;
  private houseLit = false;
  private houseBounceT = 0;
  private carWiggleT = 0;
  private lastSparkleProgress = 0;

  // First road ghost car demo
  private hasShownFirstDemo = false;
  private ghostActive = false;
  private ghostProgress = 0;
  private ghostAlpha = 0;

  // Local trail sparkles
  private trailSparkles: TrailSparkle[] = [];

  // Pointer & UI
  private activePointerId: number | null = null;
  private bannerText = 'Ayo ikuti jalannya!';
  private bannerPulseT = 0;
  private pendingSteps: PendingStep[] = [];
  private advanceTimer = 0;

  // Layout rects
  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  private promptRect: Rect = { x: 0, y: 0, w: 340, h: 64 };
  private playRect: Rect = { x: 40, y: 150, w: 900, h: 500 };
  private roadWidth = 68;
  private carSize = 78;
  private houseSize = 112;

  constructor(audio: GameAudio, callbacks: GarisCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;

    this.pickerMascotImg = this.loadImage('assets/sprites/tarsi_garis_picker.png');
    this.carImg = this.loadImage('assets/sprites/garis_car.png');
    this.houseSheetImg = this.loadImage('assets/sprites/garis_house_states_2x1.png');
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  public getPickerMascotImage(): HTMLImageElement {
    return this.pickerMascotImg;
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getState(): GarisStateSnapshot {
    const bounds = getGarisSetBounds(this.roundIndex);
    return {
      roundIndex: this.roundIndex,
      roadKind: this.currentRoad.kind,
      progress: Number(this.carProgress.toFixed(3)),
      arrived: this.arrived,
      ghostActive: this.ghostActive,
      completedInSet: bounds.posInSet + (this.arrived ? 1 : 0),
      totalInSet: bounds.totalInSet,
      promptText: this.bannerText,
    };
  }

  public getProgressInSet(): { completed: number; total: number } {
    const bounds = getGarisSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.arrived ? 1 : 0),
      total: bounds.totalInSet,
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
    this.rebuildRoadPath();
  }

  public clearPending(): void {
    this.pendingSteps = [];
    this.advanceTimer = 0;
  }

  private schedule(delay: number, action: () => void): void {
    this.pendingSteps.push({ delay: Math.max(0, delay), action });
  }

  public loadRound(index: number, playCue = true): void {
    this.roundIndex = Math.max(0, Math.floor(index));
    this.currentRoad = getGarisRoadConfig(this.roundIndex);
    this.activePointerId = null;
    this.carProgress = 0;
    this.targetProgress = 0;
    this.isGuiding = false;
    this.arrived = false;
    this.houseLit = false;
    this.houseBounceT = 0;
    this.carWiggleT = 0;
    this.lastSparkleProgress = 0;
    this.trailSparkles = [];
    this.clearPending();

    // First road ghost car demo (plays once on road 0)
    if (this.currentRoad.showGhostDemo && !this.hasShownFirstDemo) {
      this.hasShownFirstDemo = true;
      this.ghostActive = true;
      this.ghostProgress = 0;
      this.ghostAlpha = 1;
    } else {
      this.ghostActive = false;
      this.ghostProgress = 0;
      this.ghostAlpha = 0;
    }

    this.bannerText = 'Ayo ikuti jalannya!';
    this.bannerPulseT = 0.6;
    this.layoutElements();
    this.rebuildRoadPath();

    if (playCue) {
      this.audio.playVoice('vo_garis_start', 'Ayo ikuti jalannya!');
    }
  }

  public nextRound(): void {
    this.loadRound(this.roundIndex + 1, true);
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 14 : Math.max(22, w * 0.03);

    const promptH = compact ? 48 : 62;
    const promptW = Math.min(w - sidePad * 2, compact ? 340 : 450);
    const promptY = this.hudBottom + (compact ? 2 : 6);
    this.promptRect = {
      x: (w - promptW) / 2,
      y: promptY,
      w: promptW,
      h: promptH,
    };

    const contentTop = this.promptRect.y + this.promptRect.h + (compact ? 10 : 14);
    const bottomPad = compact ? 12 : 20;
    const playH = Math.max(this.isPortrait ? 220 : 170, h - contentTop - bottomPad);

    this.playRect = {
      x: sidePad,
      y: contentTop,
      w: w - sidePad * 2,
      h: playH,
    };

    const minDim = Math.min(this.playRect.w, this.playRect.h);
    this.roadWidth = Math.min(76, Math.max(46, minDim * 0.145));
    this.carSize = Math.min(84, Math.max(54, this.roadWidth * 1.12));
    this.houseSize = Math.min(126, Math.max(76, this.roadWidth * 1.62));
  }

  private rebuildRoadPath(): void {
    const r = this.playRect;
    const padX = Math.max(this.houseSize * 0.62, this.carSize * 0.65, 52);
    const padY = Math.max(this.houseSize * 0.58, this.carSize * 0.62, 48);
    const innerW = Math.max(120, r.w - padX * 2);
    const innerH = Math.max(100, r.h - padY * 2);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;

    const scale = this.currentRoad.lengthScale;
    const waves = this.currentRoad.waves || 2;
    const kind: GarisRoadKind = this.currentRoad.kind;
    const rawPts: Array<{ x: number; y: number }> = [];
    const steps = 180;

    if (kind === 'turun') {
      const spanH = innerH * scale;
      const topY = cy - spanH / 2;
      const botY = cy + spanH / 2;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        rawPts.push({ x: cx, y: topY + (botY - topY) * t });
      }
    } else if (kind === 'samping') {
      const spanW = innerW * scale;
      const leftX = cx - spanW / 2;
      const rightX = cx + spanW / 2;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        rawPts.push({ x: leftX + (rightX - leftX) * t, y: cy });
      }
    } else if (kind === 'zigzag') {
      const spanW = innerW * scale;
      const ampY = Math.min(innerH * 0.36, 130) * Math.min(1, scale + 0.15);
      const leftX = cx - spanW / 2;
      const segments = waves * 2; // e.g., 4 or 6 legs
      const vertices: Array<{ x: number; y: number }> = [];
      for (let s = 0; s <= segments; s++) {
        const frac = s / segments;
        const vx = leftX + spanW * frac;
        let vy = cy;
        if (s === 0 || s === segments) {
          vy = cy;
        } else {
          vy = s % 2 === 1 ? cy - ampY : cy + ampY;
        }
        vertices.push({ x: vx, y: vy });
      }
      const perSeg = Math.max(16, Math.floor(steps / segments));
      for (let s = 0; s < segments; s++) {
        const a = vertices[s];
        const b = vertices[s + 1];
        const count = s === segments - 1 ? perSeg : perSeg - 1;
        for (let k = 0; k <= count; k++) {
          const lt = k / perSeg;
          rawPts.push({
            x: a.x + (b.x - a.x) * lt,
            y: a.y + (b.y - a.y) * lt,
          });
        }
      }
    } else if (kind === 'gelombang') {
      const spanW = innerW * scale;
      const ampY = Math.min(innerH * 0.34, 125) * Math.min(1, scale + 0.12);
      const leftX = cx - spanW / 2;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = leftX + spanW * t;
        const y = cy - Math.sin(t * Math.PI * waves) * ampY;
        rawPts.push({ x, y });
      }
    } else {
      // 'lingkaran': wide friendly circular loop (~300 degrees so start & house stay cleanly separated)
      const rx = Math.min(innerW * 0.44, innerH * 0.48) * scale;
      const ry = Math.min(innerH * 0.45, rx * 0.96);
      const startAngle = -Math.PI * 0.82;
      const sweep = Math.PI * 1.66; // ~300 degrees clockwise
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const ang = startAngle + sweep * t;
        rawPts.push({
          x: cx + Math.cos(ang) * rx,
          y: cy + Math.sin(ang) * ry,
        });
      }
    }

    // Compute cumulative arc length & tangent angles
    const cumLen: number[] = [0];
    let acc = 0;
    for (let i = 1; i < rawPts.length; i++) {
      acc += Math.hypot(rawPts[i].x - rawPts[i - 1].x, rawPts[i].y - rawPts[i - 1].y);
      cumLen.push(acc);
    }
    this.totalPathLen = Math.max(1, acc);

    this.pathPoints = rawPts.map((pt, i) => {
      const prev = rawPts[Math.max(0, i - 1)];
      const next = rawPts[Math.min(rawPts.length - 1, i + 1)];
      const angle = Math.atan2(next.y - prev.y, next.x - prev.x);
      return {
        x: pt.x,
        y: pt.y,
        u: cumLen[i] / this.totalPathLen,
        angle,
      };
    });
  }

  private samplePath(u: number): { x: number; y: number; angle: number } {
    if (this.pathPoints.length === 0) {
      return { x: this.playRect.x + this.playRect.w / 2, y: this.playRect.y + this.playRect.h / 2, angle: 0 };
    }
    const clamped = Math.max(0, Math.min(1, u));
    const pts = this.pathPoints;
    if (clamped <= 0) return pts[0];
    if (clamped >= 1) return pts[pts.length - 1];

    // Binary search for segment containing clamped u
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

    // Shortest-angle interpolation
    let dAng = b.angle - a.angle;
    while (dAng > Math.PI) dAng -= Math.PI * 2;
    while (dAng < -Math.PI) dAng += Math.PI * 2;

    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      angle: a.angle + dAng * t,
    };
  }

  private projectPointerToRoad(px: number, py: number): { u: number; dist: number } | null {
    if (this.pathPoints.length === 0) return null;
    // Search a local forward window around the car so the car follows the road (never jumps across loops/zigzags)
    const maxForward = Math.max(0.20, 175 / this.totalPathLen);
    const minU = Math.max(0, this.carProgress - 0.04);
    const maxU = Math.min(1, this.carProgress + maxForward);

    let bestDist = Infinity;
    let bestU = this.carProgress;

    for (const pt of this.pathPoints) {
      if (pt.u < minU || pt.u > maxU) continue;
      const d = Math.hypot(px - pt.x, py - pt.y);
      if (d < bestDist) {
        bestDist = d;
        bestU = pt.u;
      }
    }

    const corridorRadius = this.roadWidth * 1.18 + 14;
    if (bestDist <= corridorRadius) {
      return { u: bestU, dist: bestDist };
    }
    return null;
  }

  public onPointerDown(pointerId: number, x: number, y: number): void {
    // Prompt banner tap replays helpful voice
    if (hitRect(x, y, this.promptRect, 8)) {
      this.audio.playSfx('sfx_click');
      this.bannerPulseT = 0.55;
      if (!this.arrived) {
        this.audio.playVoice('vo_garis_start', 'Ayo ikuti jalannya!');
      }
      return;
    }

    if (this.activePointerId !== null) return;

    // Road tracing mode
    if (this.arrived) return;
    const proj = this.projectPointerToRoad(x, y);
    if (proj) {
      this.activePointerId = pointerId;
      this.isGuiding = true;
      if (this.ghostActive) {
        this.ghostActive = false;
      }
      if (proj.u > this.targetProgress) {
        this.targetProgress = proj.u;
      }
      this.carWiggleT = 0.28;
      this.audio.playSfx('sfx_pickup', { volume: 0.5 });
    }
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;

    // Road mode: project pointer onto road; drifting off road simply pauses car in place (never fails!)
    if (this.arrived) return;
    const proj = this.projectPointerToRoad(x, y);
    if (proj) {
      this.isGuiding = true;
      if (proj.u > this.targetProgress) {
        this.targetProgress = proj.u;
      }
    } else {
      // Off-road: car simply pauses in place until finger returns near the road
      this.isGuiding = false;
      this.targetProgress = this.carProgress;
    }
  }

  public onPointerUp(pointerId: number, _x: number, _y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;
    // Lifting finger simply stops the car in place — never resets, never fails!
    this.isGuiding = false;
    this.targetProgress = this.carProgress;
  }

  private spawnTrailSparkle(x: number, y: number, color: string): void {
    if (this.trailSparkles.length > 48) {
      this.trailSparkles.shift();
    }
    const ang = Math.random() * Math.PI * 2;
    const spd = 22 + Math.random() * 44;
    this.trailSparkles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 14,
      color,
      size: 6 + Math.random() * 6,
      life: 0,
      maxLife: 0.55 + Math.random() * 0.3,
    });
  }

  private triggerArrival(): void {
    if (this.arrived) return;
    this.arrived = true;
    this.carProgress = 1;
    this.targetProgress = 1;
    this.isGuiding = false;
    this.activePointerId = null;
    this.houseLit = true;
    this.houseBounceT = 1.4;
    this.bannerText = 'Tuut tuut! Sampai! Hebat!';
    this.bannerPulseT = 0.8;

    const endPt = this.samplePath(1);
    this.callbacks.onReward(endPt.x, endPt.y, '#FFD166');

    // Car horn immediately + warm arrival voice (do not cut off active speech)
    this.audio.playSoundEffect('sfx_suara_mobil', { volume: 0.78 });
    this.audio.playSfx('sfx_star', { volume: 0.72 });

    this.schedule(0.55, () => {
      this.audio.playVoice('vo_garis_arrive', 'Tuut tuut! Sampai! Hebat!');
    });

    this.advanceTimer = 3.1;
  }

  public update(dt: number): void {
    if (this.bannerPulseT > 0) {
      this.bannerPulseT = Math.max(0, this.bannerPulseT - dt);
    }
    if (this.houseBounceT > 0) {
      this.houseBounceT = Math.max(0, this.houseBounceT - dt);
    }
    if (this.carWiggleT > 0) {
      this.carWiggleT = Math.max(0, this.carWiggleT - dt);
    }

    // Scheduled audio cues
    for (let i = this.pendingSteps.length - 1; i >= 0; i--) {
      const step = this.pendingSteps[i];
      step.delay -= dt;
      if (step.delay <= 0) {
        this.pendingSteps.splice(i, 1);
        step.action();
      }
    }

    // Update trail sparkles
    for (let i = this.trailSparkles.length - 1; i >= 0; i--) {
      const sp = this.trailSparkles[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        this.trailSparkles.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
    }

    // Ghost car first-road demo
    if (this.ghostActive && !this.arrived) {
      this.ghostProgress += dt * 0.30; // ~3.3 seconds gentle demo
      if (this.ghostProgress >= 1) {
        this.ghostProgress = 1;
        this.ghostAlpha = Math.max(0, this.ghostAlpha - dt * 2.5);
        if (this.ghostAlpha <= 0.01) {
          this.ghostActive = false;
        }
      }
    }

    // Smoothly advance car along the road toward projected targetProgress
    if (!this.arrived && this.targetProgress > this.carProgress) {
      const prevProgress = this.carProgress;
      const maxSpeed = 1.9; // responsive yet smooth
      const step = Math.min(this.targetProgress - this.carProgress, dt * maxSpeed);
      this.carProgress += step;

      if (this.carProgress - this.lastSparkleProgress >= 0.045) {
        this.lastSparkleProgress = this.carProgress;
        const p = this.samplePath(this.carProgress);
        const hue = Math.round(this.carProgress * 330);
        this.spawnTrailSparkle(p.x, p.y, `hsl(${hue}, 92%, 62%)`);
      }

      if (prevProgress < 0.965 && this.carProgress >= 0.965) {
        this.triggerArrival();
      }
    }

    // Advance after arrival celebration and spoken praise completes
    if (this.advanceTimer > 0) {
      this.advanceTimer -= dt;
      if (this.advanceTimer <= 0) {
        if (this.audio.isSpeaking()) {
          this.advanceTimer = 0.01;
        } else {
          this.advanceTimer = 0;
          if (this.currentRoad.isSetEnd) {
            this.callbacks.onMilestoneComplete(
              this.currentRoad.offscreenPrompt || GARIS_OFFSCREEN_PROMPT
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
    this.drawRoadStage(ctx, time);
    this.drawTrailSparkles(ctx);
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const compact = this.isCompactPhone;
    const pulse =
      this.bannerPulseT > 0
        ? 1 + Math.sin(this.bannerPulseT * Math.PI * 4) * 0.025
        : this.arrived
        ? 1 + Math.sin(time * 6) * 0.014
        : 1;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);
    const hw = r.w / 2;
    const hh = r.h / 2;

    drawRoundRect(ctx, -hw, -hh + 4, r.w, r.h, 24);
    ctx.fillStyle = 'rgba(214, 69, 105, 0.14)';
    ctx.fill();

    drawRoundRect(ctx, -hw, -hh, r.w, r.h, 24);
    ctx.fillStyle = this.arrived
      ? '#FFF8DF'
      : 'rgba(255, 253, 245, 0.96)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = this.arrived ? '#FFD166' : '#FF9EB5';
    ctx.stroke();

    const isLong = this.bannerText.length > 18;
    const fontSize = compact ? (isLong ? 17 : 20) : isLong ? 22 : 27;
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, 0, 1, r.w - 28);

    ctx.restore();
  }

  private drawRoadStage(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.playRect;

    // Cozy sunlit meadow mat
    ctx.save();
    drawRoundRect(ctx, r.x, r.y + 7, r.w, r.h, 32);
    ctx.fillStyle = 'rgba(72, 148, 92, 0.18)';
    ctx.fill();

    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 32);
    const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    grad.addColorStop(0, '#E9F8DF');
    grad.addColorStop(1, '#D7F2C7');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Subtle decorative meadow dots/flowers inside clip
    ctx.save();
    drawRoundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 29);
    ctx.clip();

    const decorSeeds = [
      { nx: 0.08, ny: 0.16, c: '#FFE066' },
      { nx: 0.91, ny: 0.18, c: '#FF9EB5' },
      { nx: 0.10, ny: 0.84, c: '#9BE3FF' },
      { nx: 0.88, ny: 0.82, c: '#FFE066' },
    ];
    for (const d of decorSeeds) {
      const fx = r.x + r.w * d.nx;
      const fy = r.y + r.h * d.ny;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      for (let p = 0; p < 5; p++) {
        const pa = (Math.PI * 2 * p) / 5 + time * 0.2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(pa) * 7, fy + Math.sin(pa) * 7, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = d.c;
      ctx.beginPath();
      ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1. Wide friendly road base
    if (this.pathPoints.length >= 2) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Soft road drop shadow
      this.traceFullRoad(ctx, 0, 5);
      ctx.strokeStyle = 'rgba(110, 86, 54, 0.18)';
      ctx.lineWidth = this.roadWidth + 14;
      ctx.stroke();

      // Warm cream border curb
      this.traceFullRoad(ctx, 0, 0);
      ctx.strokeStyle = '#FFFDF5';
      ctx.lineWidth = this.roadWidth + 12;
      ctx.stroke();

      // Cozy sandy-stone wide road surface
      this.traceFullRoad(ctx, 0, 0);
      ctx.strokeStyle = '#D9CBB6';
      ctx.lineWidth = this.roadWidth;
      ctx.stroke();

      // Gentle dashed guide line along the center of the road
      this.traceFullRoad(ctx, 0, 0);
      ctx.setLineDash([14, 16]);
      ctx.lineDashOffset = -time * 24;
      ctx.strokeStyle = 'rgba(255, 253, 245, 0.85)';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.setLineDash([]);

      // 2. Rainbow trail painted behind the car!
      if (this.carProgress > 0.005) {
        this.drawRainbowTrail(ctx, this.carProgress);
      }

      // 3. First road ghost car demo
      if (this.ghostActive && this.ghostAlpha > 0.02) {
        this.drawGhostDemo(ctx);
      }

      // 4. Cozy house at the end of the road
      const endPt = this.samplePath(1);
      this.drawHouse(ctx, endPt.x, endPt.y, time);

      // 5. Cute car on the road
      const carPt = this.samplePath(this.carProgress);
      this.drawCar(ctx, carPt.x, carPt.y, carPt.angle, time, 1, false);
    }

    ctx.restore(); // clip
    ctx.restore();
  }

  private traceFullRoad(ctx: CanvasRenderingContext2D, ox: number, oy: number): void {
    const pts = this.pathPoints;
    ctx.beginPath();
    ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x + ox, pts[i].y + oy);
    }
  }

  private drawRainbowTrail(ctx: CanvasRenderingContext2D, progress: number): void {
    const pts = this.pathPoints;
    const trailW = this.roadWidth * 0.72;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Draw vibrant segmented rainbow ribbon along the completed road
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      if (a.u > progress) break;
      const frac = b.u <= progress ? 1 : (progress - a.u) / Math.max(1e-6, b.u - a.u);
      const ex = a.x + (b.x - a.x) * frac;
      const ey = a.y + (b.y - a.y) * frac;
      const hue = Math.round(a.u * 330);

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = `hsl(${hue}, 92%, 62%)`;
      ctx.lineWidth = trailW;
      ctx.stroke();
    }

    // Soft glossy white center sheen on rainbow trail
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i];
      if (p.u > progress) {
        const end = this.samplePath(progress);
        ctx.lineTo(end.x, end.y);
        break;
      }
      ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = trailW * 0.28;
    ctx.stroke();

    ctx.restore();
  }

  private drawGhostDemo(ctx: CanvasRenderingContext2D): void {
    const pts = this.pathPoints;
    ctx.save();
    ctx.globalAlpha = this.ghostAlpha * 0.42;

    // Soft glowing guide ribbon behind ghost car
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].u > this.ghostProgress) break;
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.strokeStyle = '#6BD4FF';
    ctx.lineWidth = this.roadWidth * 0.42;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    const gp = this.samplePath(this.ghostProgress);
    this.drawCar(ctx, gp.x, gp.y, gp.angle, 0, this.ghostAlpha * 0.52, true);
    ctx.restore();
  }

  private drawCar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    time: number,
    alpha: number,
    isGhost: boolean
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    // Inviting pulse ring around the car when waiting for the toddler's finger
    if (!isGhost && !this.isGuiding && !this.arrived) {
      const pulse = (time * 1.4) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - pulse) * 0.6;
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.carSize * 0.44 + pulse * 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Rotate top-down car (sprite faces UP = -PI/2, so add +PI/2 to align with tangent angle)
    const wiggle =
      !isGhost && this.carWiggleT > 0
        ? Math.sin(this.carWiggleT * Math.PI * 10) * 0.08
        : 0;
    const driveScale = !isGhost && this.isGuiding ? 1.07 : 1.0;
    ctx.rotate(angle + Math.PI / 2 + wiggle);
    ctx.scale(driveScale, driveScale);

    // Soft ground shadow
    ctx.fillStyle = 'rgba(70, 50, 30, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, this.carSize * 0.34, this.carSize * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.carImg.complete && this.carImg.naturalWidth > 0) {
      ctx.drawImage(
        this.carImg,
        -this.carSize / 2,
        -this.carSize / 2,
        this.carSize,
        this.carSize
      );
    } else {
      // Fallback chunky red car
      drawRoundRect(ctx, -20, -28, 40, 56, 14);
      ctx.fillStyle = '#E85D4A';
      ctx.fill();
    }

    ctx.restore();
  }

  private drawHouse(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
    const bounce =
      this.houseBounceT > 0
        ? -Math.abs(Math.sin(this.houseBounceT * Math.PI * 4)) * 12
        : 0;
    const scale =
      this.houseBounceT > 0 ? 1 + Math.sin(this.houseBounceT * Math.PI * 3) * 0.06 : 1;

    ctx.save();
    ctx.translate(x, y + bounce);
    ctx.scale(scale, scale);

    // Warm golden glow halo when windows light up on arrival!
    if (this.houseLit) {
      const glowR = this.houseSize * (0.64 + Math.sin(time * 5) * 0.05);
      const glow = ctx.createRadialGradient(0, 0, glowR * 0.15, 0, 0, glowR);
      glow.addColorStop(0, 'rgba(255, 224, 102, 0.85)');
      glow.addColorStop(0.6, 'rgba(255, 209, 102, 0.35)');
      glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.houseSheetImg.complete && this.houseSheetImg.naturalWidth > 0) {
      // Cell 0 = unlit daytime windows, Cell 1 = warm golden lit windows
      // The cottage occupies the lower-center portion of the 512x512 cell (y ~ 245..512),
      // so we crop around it tightly for crisp optical centering on the road end.
      const col = this.houseLit ? 1 : 0;
      const sx = col * HOUSE_CELL_W + 76;
      const sy = 232;
      const sw = 360;
      const sh = 280;
      const aspect = sw / sh;
      const drawW = this.houseSize;
      const drawH = drawW / aspect;
      ctx.drawImage(
        this.houseSheetImg,
        sx,
        sy,
        sw,
        sh,
        -drawW / 2,
        -drawH / 2 - 4,
        drawW,
        drawH
      );
    } else {
      drawRoundRect(ctx, -36, -32, 72, 64, 14);
      ctx.fillStyle = this.houseLit ? '#FFD166' : '#FFF4DC';
      ctx.fill();
    }

    ctx.restore();
  }

  private drawTrailSparkles(ctx: CanvasRenderingContext2D): void {
    for (const sp of this.trailSparkles) {
      const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      drawStar(ctx, sp.x, sp.y, sp.size, sp.size * 0.45, sp.life * 4);
      ctx.fillStyle = sp.color;
      ctx.fill();
      ctx.restore();
    }
  }
}
