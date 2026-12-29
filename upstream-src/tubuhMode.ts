import type { GameAudio } from './audio';
import {
  getChildName,
  getDeviceSpeechEnabled,
  getTubuhMaxParts,
  MIN_TUBUH_PARTS,
} from './childProfile';
import { drawStar } from './shapes';
import { TUBUH_OFFSCREEN_PROMPT, TUBUH_PART_DEFS, TUBUH_PART_ORDER } from './tubuhData';
import type { Rect, TubuhPartKind, TubuhStateSnapshot } from './types';

export interface TubuhCallbacks {
  onReward: (x: number, y: number, color: string) => void;
  onMilestoneComplete: (offscreenPrompt: string) => void;
}

interface HitCircle {
  x: number;
  y: number;
  r: number;
}

interface FloatingBadge {
  text: string;
  x: number;
  y: number;
  color: string;
  timer: number;
  maxTimer: number;
}

type PendingStep = {
  delay: number;
  action: () => void;
};

const HIT_PRIORITY: TubuhPartKind[] = [
  'hidung',
  'mulut',
  'mata',
  'telinga',
  'kepala',
  'tangan',
  'ekor',
  'perut',
  'lutut',
  'kaki',
];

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

export class TubuhMode {
  private audio: GameAudio;
  private callbacks: TubuhCallbacks;

  private viewportW = 1280;
  private viewportH = 720;
  private isCompactPhone = false;
  private hudBottom = 80;

  private promptRect: Rect = { x: 0, y: 0, w: 360, h: 68 };
  private mascotCx = 640;
  private mascotCy = 400;
  private mascotScale = 1;

  private targetPart: TubuhPartKind = 'hidung';
  private activePoolSize = MIN_TUBUH_PARTS;
  private foundInSet = 0;
  private totalFound = 0;
  private askedInCurrentSet = new Set<TubuhPartKind>();
  private winCount = 0;

  private bannerText = 'Mana hidung?';
  private promptPulseT = 0;
  private locked = false;
  private otherTaps = 0;
  private idleTimer = 0;
  private hintActive = false;
  private celebrateBounceT = 0;

  private activePointerId: number | null = null;
  private pressedPart: TubuhPartKind | null = null;

  private partAnimT: Record<TubuhPartKind, number> = {
    kepala: 0,
    mata: 0,
    hidung: 0,
    mulut: 0,
    telinga: 0,
    tangan: 0,
    perut: 0,
    lutut: 0,
    kaki: 0,
    ekor: 0,
  };

  private badge: FloatingBadge | null = null;
  private pendingSteps: PendingStep[] = [];
  private advanceTimer = 0;

  constructor(audio: GameAudio, callbacks: TubuhCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
  }

  public getTotalFound(): number {
    return this.totalFound;
  }

  public setTotalFound(total: number): void {
    this.totalFound = Math.max(0, Math.floor(total));
    this.syncPoolSize();
  }

  public syncPoolSize(): void {
    const maxLimit = getTubuhMaxParts();
    const earned = MIN_TUBUH_PARTS + Math.floor(this.totalFound / 5);
    this.activePoolSize = Math.max(MIN_TUBUH_PARTS, Math.min(maxLimit, earned));
  }

  public getProgressInSet(): { completed: number; total: number } {
    return {
      completed: Math.min(5, this.foundInSet),
      total: 5,
    };
  }

  public getState(): TubuhStateSnapshot {
    return {
      targetPart: this.targetPart,
      activePoolSize: this.activePoolSize,
      maxPartsLimit: getTubuhMaxParts(),
      foundInSet: this.foundInSet,
      totalFound: this.totalFound,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
    };
  }

  public resize(
    width: number,
    height: number,
    _isPortrait: boolean,
    isCompactPhone: boolean,
    hudBottom: number
  ): void {
    this.viewportW = width;
    this.viewportH = height;
    this.isCompactPhone = isCompactPhone;
    this.hudBottom = hudBottom;
    this.layoutElements();
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 14 : Math.max(24, w * 0.045);

    const promptH = compact ? 52 : 68;
    const promptW = Math.min(w - sidePad * 2, compact ? 380 : 500);
    const promptY = this.hudBottom + (compact ? 2 : 6);

    this.promptRect = {
      x: (w - promptW) / 2,
      y: promptY,
      w: promptW,
      h: promptH,
    };

    const contentTop = this.promptRect.y + this.promptRect.h + (compact ? 6 : 12);
    const bottomPad = compact ? 10 : 18;
    const availH = Math.max(180, h - contentTop - bottomPad);
    const availW = Math.max(220, w - sidePad * 2);

    // Mascot canonical bounding box is roughly 420w x 470h centered at (0, 0)
    const scaleH = availH / 470;
    const scaleW = availW / 440;
    this.mascotScale = Math.max(0.42, Math.min(scaleH, scaleW, 1.38));
    this.mascotCx = w / 2;
    this.mascotCy = contentTop + availH * 0.51;
  }

  public clearPending(): void {
    this.pendingSteps = [];
    this.advanceTimer = 0;
  }

  private schedule(delay: number, action: () => void): void {
    this.pendingSteps.push({ delay: Math.max(0, delay), action });
  }

  public startSession(speakPrompt = true): void {
    this.clearPending();
    this.syncPoolSize();
    this.foundInSet = 0;
    this.askedInCurrentSet.clear();
    this.locked = false;
    this.activePointerId = null;
    this.pressedPart = null;
    this.badge = null;
    this.pickNextQuestion(speakPrompt, true);
  }

  public continueAfterCelebration(): void {
    this.clearPending();
    this.syncPoolSize();
    this.foundInSet = 0;
    this.askedInCurrentSet.clear();
    this.locked = false;
    this.activePointerId = null;
    this.pressedPart = null;
    this.badge = null;
    this.pickNextQuestion(true, false);
  }

  public askSpecificPart(part: TubuhPartKind, speakPrompt = true): void {
    this.clearPending();
    this.targetPart = part;
    this.locked = false;
    this.otherTaps = 0;
    this.idleTimer = 0;
    this.hintActive = false;
    this.bannerText = TUBUH_PART_DEFS[part].askText;
    this.promptPulseT = 0.55;
    if (speakPrompt) {
      this.speakCurrentQuestion();
    }
  }

  private pickNextQuestion(speakPrompt: boolean, preferNoseFirst: boolean): void {
    this.syncPoolSize();
    const pool = TUBUH_PART_ORDER.slice(0, this.activePoolSize);
    let candidates = pool.filter((p) => !this.askedInCurrentSet.has(p));
    if (candidates.length === 0) {
      this.askedInCurrentSet.clear();
      candidates = pool.filter((p) => p !== this.targetPart);
    }

    let next: TubuhPartKind;
    if (preferNoseFirst && candidates.includes('hidung')) {
      next = 'hidung';
    } else {
      // If we just unlocked a new part (pool expanded), prioritize introducing it!
      const newestPart = pool[pool.length - 1];
      if (this.activePoolSize > MIN_TUBUH_PARTS && candidates.includes(newestPart) && this.foundInSet === 0) {
        next = newestPart;
      } else {
        next = candidates[Math.floor(Math.random() * candidates.length)] || 'hidung';
      }
    }

    this.targetPart = next;
    this.askedInCurrentSet.add(next);
    this.locked = false;
    this.otherTaps = 0;
    this.idleTimer = 0;
    this.hintActive = false;
    this.bannerText = TUBUH_PART_DEFS[next].askText;
    this.promptPulseT = 0.55;

    if (speakPrompt) {
      this.speakCurrentQuestion();
    }
  }

  public speakCurrentQuestion(): void {
    const def = TUBUH_PART_DEFS[this.targetPart];
    this.promptPulseT = 0.55;
    this.bannerText = def.askText;
    this.audio.playVoice(def.askVoiceKey, def.askText);
  }

  private toScreen(nx: number, ny: number): { x: number; y: number } {
    return {
      x: this.mascotCx + nx * this.mascotScale,
      y: this.mascotCy + ny * this.mascotScale,
    };
  }

  public getPartHitCircles(kind: TubuhPartKind): HitCircle[] {
    const s = this.mascotScale;
    const pt = (nx: number, ny: number, r: number): HitCircle => ({
      x: this.mascotCx + nx * s,
      y: this.mascotCy + ny * s,
      r: r * s,
    });

    switch (kind) {
      case 'hidung':
        return [pt(0, -68, 28)];
      case 'mulut':
        return [pt(0, -34, 30)];
      case 'mata':
        return [pt(-48, -94, 42), pt(48, -94, 42)];
      case 'telinga':
        return [pt(-126, -150, 48), pt(126, -150, 48)];
      case 'kepala':
        return [pt(0, -166, 62), pt(-52, -152, 40), pt(52, -152, 40)];
      case 'tangan':
        return [pt(-148, 30, 50), pt(148, 30, 50)];
      case 'perut':
        return [pt(0, 74, 62)];
      case 'lutut':
        return [pt(-44, 152, 34), pt(44, 152, 34)];
      case 'kaki':
        return [pt(-48, 204, 38), pt(48, 204, 38)];
      case 'ekor':
        return [pt(132, 146, 44), pt(164, 118, 38), pt(106, 166, 32)];
    }
  }

  public getPartCenter(kind: TubuhPartKind): { x: number; y: number } {
    const circles = this.getPartHitCircles(kind);
    return { x: circles[0].x, y: circles[0].y };
  }

  private hitTestPart(x: number, y: number): TubuhPartKind | null {
    for (const part of HIT_PRIORITY) {
      const circles = this.getPartHitCircles(part);
      for (const c of circles) {
        if (Math.hypot(x - c.x, y - c.y) <= c.r) {
          return part;
        }
      }
    }
    return null;
  }

  public onPointerDown(pointerId: number, x: number, y: number): void {
    if (hitRect(x, y, this.promptRect, 10)) {
      if (!this.locked) {
        this.audio.playSfx('sfx_click');
        this.speakCurrentQuestion();
      }
      return;
    }

    if (this.locked) return;
    if (this.activePointerId !== null) return;

    this.activePointerId = pointerId;
    this.pressedPart = this.hitTestPart(x, y);
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.pressedPart = this.hitTestPart(x, y);
  }

  public onPointerUp(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;

    const chosen = this.hitTestPart(x, y) || this.pressedPart;
    this.pressedPart = null;

    if (!chosen || this.locked) return;
    this.selectBodyPart(chosen, x, y);
  }

  public selectBodyPart(part: TubuhPartKind, tapX?: number, tapY?: number): void {
    if (this.locked) return;

    const def = TUBUH_PART_DEFS[part];
    const center = this.getPartCenter(part);
    const fx = tapX ?? center.x;
    const fy = tapY ?? center.y;

    this.idleTimer = 0;
    this.partAnimT[part] = 1.0;

    // Play the part's fun reaction sound immediately on every touch (never cut off active speech)
    this.audio.playSoundEffect(def.sfxKey, { volume: 1.0 });

    if (part === this.targetPart) {
      this.locked = true;
      this.hintActive = false;
      this.clearPending();
      this.celebrateBounceT = 1.15;
      this.foundInSet += 1;
      this.totalFound += 1;
      this.winCount += 1;
      this.syncPoolSize();

      const childName = getChildName();
      const usePersonalName = getDeviceSpeechEnabled() && this.winCount % 2 === 1;
      const praiseText = usePersonalName
        ? `${def.label}! Hebat, ${childName}!`
        : def.winText;

      this.bannerText = praiseText;
      this.promptPulseT = 0.65;
      this.badge = {
        text: `${def.label}! ${def.reactionLabel}`,
        x: center.x,
        y: Math.max(this.promptRect.y + this.promptRect.h + 26, center.y - 34 * this.mascotScale),
        color: def.accentColor,
        timer: 1.85,
        maxTimer: 1.85,
      };

      this.callbacks.onReward(fx, fy, def.accentColor);

      this.schedule(0.32, () => {
        this.audio.playSfx('sfx_star', { volume: 0.7 });
        this.audio.playPersonalizedVoice(def.winVoiceKey, praiseText, usePersonalName);
      });

      this.advanceTimer = 2.05;
    } else {
      // Every touch teaches! React, name the touched part calmly, then repeat the question.
      this.clearPending();
      this.otherTaps += 1;
      this.bannerText = def.isText;
      this.promptPulseT = 0.4;
      this.badge = {
        text: `${def.label} — ${def.reactionLabel}`,
        x: center.x,
        y: Math.max(this.promptRect.y + this.promptRect.h + 26, center.y - 34 * this.mascotScale),
        color: def.accentColor,
        timer: 1.55,
        maxTimer: 1.55,
      };

      this.schedule(0.36, () => {
        if (this.locked) return;
        this.audio.playVoice(def.isVoiceKey, def.isText);
      });

      this.schedule(1.75, () => {
        if (this.locked) return;
        if (this.otherTaps >= 2) {
          this.hintActive = true;
        }
        this.speakCurrentQuestion();
      });
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }
    if (this.celebrateBounceT > 0) {
      this.celebrateBounceT = Math.max(0, this.celebrateBounceT - dt);
    }
    if (this.badge) {
      this.badge.timer -= dt;
      if (this.badge.timer <= 0) {
        this.badge = null;
      }
    }

    for (const part of TUBUH_PART_ORDER) {
      if (this.partAnimT[part] > 0) {
        this.partAnimT[part] = Math.max(0, this.partAnimT[part] - dt * 1.35);
      }
    }

    for (let i = this.pendingSteps.length - 1; i >= 0; i--) {
      const step = this.pendingSteps[i];
      step.delay -= dt;
      if (step.delay <= 0) {
        this.pendingSteps.splice(i, 1);
        step.action();
      }
    }

    if (!this.locked) {
      this.idleTimer += dt;
      if (!this.hintActive && this.idleTimer >= 9.0) {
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
          if (this.foundInSet >= 5) {
            this.callbacks.onMilestoneComplete(TUBUH_OFFSCREEN_PROMPT);
          } else {
            this.pickNextQuestion(true, false);
          }
        }
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawPromptBanner(ctx, time);
    this.drawStageBackdrop(ctx, time);
    this.drawTarsiVectorMascot(ctx, time);
    this.drawTargetHint(ctx, time);
    this.drawFloatingBadge(ctx);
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

    drawRoundRect(ctx, -hw, -hh + 5, r.w, r.h, 26);
    ctx.fillStyle = 'rgba(201, 130, 18, 0.16)';
    ctx.fill();

    drawRoundRect(ctx, -hw, -hh, r.w, r.h, 26);
    ctx.fillStyle = this.locked ? '#EDFAF3' : 'rgba(255, 253, 245, 0.96)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = this.locked ? '#52C488' : '#F4A926';
    ctx.stroke();

    // Replay Speaker button circle on left
    const spkR = compact ? 17 : 22;
    const spkX = -hw + spkR + (compact ? 12 : 16);

    if (this.promptPulseT > 0) {
      const ripple = (time * 2.6) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - ripple) * 0.6;
      ctx.strokeStyle = '#F4A926';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(spkX, 0, spkR + 4 + ripple * 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(spkX, 0, spkR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF3D1';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#F4A926';
    ctx.stroke();

    // Speaker icon
    const s = spkR * 0.44;
    ctx.fillStyle = '#7B4B24';
    ctx.beginPath();
    ctx.moveTo(spkX - s * 0.9, -s * 0.45);
    ctx.lineTo(spkX - s * 0.3, -s * 0.45);
    ctx.lineTo(spkX + s * 0.25, -s * 0.9);
    ctx.lineTo(spkX + s * 0.25, s * 0.9);
    ctx.lineTo(spkX - s * 0.3, s * 0.45);
    ctx.lineTo(spkX - s * 0.9, s * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#7B4B24';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.56, -0.65, 0.65);
    ctx.stroke();

    // Subtle pool badge on right (e.g., "5/10")
    const badgeW = compact ? 52 : 62;
    const badgeH = compact ? 28 : 34;
    const badgeX = hw - badgeW - (compact ? 10 : 14);
    drawRoundRect(ctx, badgeX, -badgeH / 2, badgeW, badgeH, badgeH / 2);
    ctx.fillStyle = '#FFF3D1';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#F4C15D';
    ctx.stroke();

    ctx.font = `400 ${compact ? 13 : 15}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#8A5416';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `${this.activePoolSize}/${getTubuhMaxParts()}`,
      badgeX + badgeW / 2,
      1
    );

    // Center prompt text
    const leftEdge = spkX + spkR + 10;
    const rightEdge = badgeX - 10;
    const textAreaW = Math.max(100, rightEdge - leftEdge);
    const textCenterX = leftEdge + textAreaW / 2;

    const isLong = this.bannerText.length > 18;
    const fontSize = compact ? (isLong ? 17 : 22) : isLong ? 23 : 30;
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, textCenterX, 1, textAreaW);

    ctx.restore();
  }

  private drawStageBackdrop(ctx: CanvasRenderingContext2D, time: number): void {
    const cx = this.mascotCx;
    const cy = this.mascotCy;
    const s = this.mascotScale;

    ctx.save();
    // Soft warm sunlit meadow rug beneath Tarsi
    const rugY = cy + 218 * s;
    ctx.beginPath();
    ctx.ellipse(cx, rugY, 155 * s, 30 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(244, 169, 38, 0.22)';
    ctx.fill();
    ctx.lineWidth = 3 * s;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.stroke();

    // Subtle decorative floating sparkles around Tarsi when celebrating a hit
    if (this.celebrateBounceT > 0) {
      const a = Math.min(1, this.celebrateBounceT * 1.4);
      ctx.globalAlpha = a;
      drawStar(ctx, cx - 170 * s, cy - 120 * s, 16 * s, 7 * s, time * 2.5);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      drawStar(ctx, cx + 175 * s, cy - 105 * s, 14 * s, 6 * s, -time * 2.5);
      ctx.fillStyle = '#FF6B8B';
      ctx.fill();
    }
    ctx.restore();
  }

  private drawTarsiVectorMascot(ctx: CanvasRenderingContext2D, time: number): void {
    const s = this.mascotScale;
    const happyHop =
      this.celebrateBounceT > 0
        ? -Math.abs(Math.sin(this.celebrateBounceT * Math.PI * 2.5)) * 16 * s
        : Math.sin(time * 2.1) * 3.5 * s;

    const headAnim = this.partAnimT.kepala;
    const eyeAnim = this.partAnimT.mata;
    const noseAnim = this.partAnimT.hidung;
    const mouthAnim = this.partAnimT.mulut;
    const earAnim = this.partAnimT.telinga;
    const handAnim = this.partAnimT.tangan;
    const bellyAnim = this.partAnimT.perut;
    const kneeAnim = this.partAnimT.lutut;
    const footAnim = this.partAnimT.kaki;
    const tailAnim = this.partAnimT.ekor;

    const outline = '#6E4220';
    const furMain = '#D8974E';
    const furLight = '#E9B56F';
    const furDark = '#B87634';
    const cream = '#FFF3DC';
    const innerEar = '#E89B8B';
    const pawColor = '#BA7A42';

    ctx.save();
    ctx.translate(this.mascotCx, this.mascotCy + happyHop);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // --- 1. EKOR (Curled fluffy tail peeking out on the right) ---
    ctx.save();
    const tailWag =
      Math.sin(time * 2.6) * 0.08 +
      (tailAnim > 0 ? Math.sin(tailAnim * Math.PI * 5) * 0.34 : 0);
    ctx.translate(76, 138);
    ctx.rotate(tailWag);
    if (this.pressedPart === 'ekor') ctx.scale(1.08, 1.08);
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(56, 26, 102, -4, 92, -44);
    ctx.bezierCurveTo(86, -68, 56, -62, 58, -36);
    ctx.lineWidth = 28;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.lineWidth = 20;
    ctx.strokeStyle = furMain;
    ctx.stroke();
    // Fluffy lighter tail tip
    ctx.beginPath();
    ctx.arc(62, -42, 16, 0, Math.PI * 2);
    ctx.fillStyle = furLight;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.restore();

    // --- 2. KAKI (Feet) & LUTUT (Legs/Knees) ---
    const drawLegAndFoot = (side: -1 | 1) => {
      const kick = footAnim > 0 ? Math.sin(footAnim * Math.PI * 4) * 0.22 * side : 0;
      const kneeBounce = kneeAnim > 0 ? Math.sin(kneeAnim * Math.PI * 3) * 10 : 0;
      const lx = side * 46;

      ctx.save();
      ctx.translate(lx, 128);
      ctx.rotate(kick);

      // Thigh / Leg
      ctx.beginPath();
      ctx.ellipse(0, 26 - kneeBounce * 0.3, 34, 46, side * 0.06, 0, Math.PI * 2);
      ctx.fillStyle = furMain;
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = outline;
      ctx.stroke();

      // Cute knee highlight patch (LUTUT)
      ctx.save();
      ctx.translate(0, 24 - kneeBounce * 0.5);
      const kneeScale =
        (this.pressedPart === 'lutut' ? 1.12 : 1) +
        (kneeAnim > 0 ? Math.sin(kneeAnim * Math.PI * 2) * 0.14 : 0);
      ctx.scale(kneeScale, kneeScale);
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2);
      ctx.fillStyle = kneeAnim > 0 ? '#FFE194' : '#F4CCA0';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#B87634';
      ctx.stroke();
      ctx.restore();

      // Foot (KAKI)
      ctx.save();
      ctx.translate(side * 4, 74 - (footAnim > 0 ? Math.abs(Math.sin(footAnim * Math.PI * 3)) * 14 : 0));
      if (this.pressedPart === 'kaki') ctx.scale(1.1, 1.1);
      ctx.beginPath();
      ctx.ellipse(0, 0, 32, 18, 0, 0, Math.PI * 2);
      ctx.fillStyle = pawColor;
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = outline;
      ctx.stroke();
      // Cute toe pads
      for (const tx of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.arc(tx, 3, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#E5B08B';
        ctx.fill();
      }
      ctx.restore();

      ctx.restore();
    };
    drawLegAndFoot(-1);
    drawLegAndFoot(1);

    // --- 3. TANGAN (Outstretched friendly arms & hands) ---
    const drawArmAndHand = (side: -1 | 1) => {
      const wave =
        Math.sin(time * 2.2 + side) * 0.05 +
        (handAnim > 0 ? Math.sin(handAnim * Math.PI * 4) * 0.36 * side : 0);
      ctx.save();
      ctx.translate(side * 82, 24);
      ctx.rotate(side * -0.18 + wave);
      if (this.pressedPart === 'tangan') ctx.scale(1.08, 1.08);

      // Arm
      ctx.beginPath();
      ctx.ellipse(side * 34, 8, 42, 24, side * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = furMain;
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = outline;
      ctx.stroke();

      // Paw / Hand with cute fingers
      const hx = side * 68;
      const hy = 12;
      ctx.beginPath();
      ctx.arc(hx, hy, 24, 0, Math.PI * 2);
      ctx.fillStyle = pawColor;
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = outline;
      ctx.stroke();

      // 3 little fingers
      const fingerAngles = [-0.55, 0, 0.55];
      for (const fa of fingerAngles) {
        const fx = hx + Math.cos(fa) * side * 24;
        const fy = hy + Math.sin(fa) * 20 - 4;
        ctx.beginPath();
        ctx.arc(fx, fy, 8, 0, Math.PI * 2);
        ctx.fillStyle = pawColor;
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = outline;
        ctx.stroke();
      }
      // Rosy palm pad
      ctx.beginPath();
      ctx.arc(hx, hy + 2, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#F2B8A2';
      ctx.fill();
      ctx.restore();
    };
    drawArmAndHand(-1);
    drawArmAndHand(1);

    // --- 4. TORSO & PERUT (Soft round cream belly) ---
    ctx.save();
    const bellySquashX =
      1 + (bellyAnim > 0 ? Math.sin(bellyAnim * Math.PI * 5) * 0.11 : 0);
    const bellySquashY =
      1 - (bellyAnim > 0 ? Math.sin(bellyAnim * Math.PI * 5) * 0.08 : 0);
    ctx.translate(0, 68);
    ctx.scale(bellySquashX, bellySquashY);

    // Main furry torso
    ctx.beginPath();
    ctx.ellipse(0, 0, 92, 86, 0, 0, Math.PI * 2);
    ctx.fillStyle = furMain;
    ctx.fill();
    ctx.lineWidth = 5.5;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Soft cream belly oval (PERUT)
    ctx.save();
    if (this.pressedPart === 'perut') ctx.scale(1.06, 1.06);
    ctx.beginPath();
    ctx.ellipse(0, 8, 64, 60, 0, 0, Math.PI * 2);
    ctx.fillStyle = bellyAnim > 0 ? '#FFF9E2' : cream;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#E5BE8A';
    ctx.stroke();

    // Cute tiny belly-button smile dimple
    ctx.beginPath();
    ctx.arc(0, 18, 6, 0.2, Math.PI - 0.2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#D9A773';
    ctx.stroke();
    ctx.restore();

    // Signature cute Tarsi teal neckerchief right at neck (keeps belly totally clear!)
    ctx.beginPath();
    ctx.moveTo(-64, -64);
    ctx.quadraticCurveTo(0, -42, 64, -64);
    ctx.quadraticCurveTo(44, -40, 0, -34);
    ctx.quadraticCurveTo(-44, -40, -64, -64);
    ctx.closePath();
    ctx.fillStyle = '#38B2AC';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#237A75';
    ctx.stroke();

    // Little coral scarf knot
    ctx.beginPath();
    ctx.arc(0, -40, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#FF8A5B';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#237A75';
    ctx.stroke();
    ctx.restore();

    // --- 5. HEAD GROUP (Telinga, Kepala, Mata, Hidung, Mulut) ---
    ctx.save();
    const headTilt =
      Math.sin(time * 1.6) * 0.025 +
      (headAnim > 0 ? Math.sin(headAnim * Math.PI * 3) * 0.12 : 0);
    const headNodY = headAnim > 0 ? -Math.abs(Math.sin(headAnim * Math.PI * 2)) * 12 : 0;
    ctx.translate(0, -92 + headNodY);
    ctx.rotate(headTilt);

    // 5a. TELINGA (Big round tarsier ears)
    const drawEar = (side: -1 | 1) => {
      const wiggle =
        earAnim > 0 ? Math.sin(earAnim * Math.PI * 6) * 0.28 * side : Math.sin(time * 1.8) * 0.03 * side;
      ctx.save();
      ctx.translate(side * 104, -52);
      ctx.rotate(wiggle);
      if (this.pressedPart === 'telinga') ctx.scale(1.1, 1.1);

      ctx.beginPath();
      ctx.arc(side * 18, -6, 44, 0, Math.PI * 2);
      ctx.fillStyle = furMain;
      ctx.fill();
      ctx.lineWidth = 5.5;
      ctx.strokeStyle = outline;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(side * 16, -4, 27, 0, Math.PI * 2);
      ctx.fillStyle = innerEar;
      ctx.fill();
      ctx.restore();
    };
    drawEar(-1);
    drawEar(1);

    // 5b. KEPALA (Big round adorable head + fur tuft)
    ctx.save();
    if (this.pressedPart === 'kepala') ctx.scale(1.04, 1.04);
    ctx.beginPath();
    ctx.ellipse(0, 0, 122, 106, 0, 0, Math.PI * 2);
    ctx.fillStyle = furMain;
    ctx.fill();
    ctx.lineWidth = 5.5;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Soft forehead cream mask (classic tarsier heart-shaped face)
    ctx.beginPath();
    ctx.ellipse(-44, 6, 62, 66, 0, 0, Math.PI * 2);
    ctx.ellipse(44, 6, 62, 66, 0, 0, Math.PI * 2);
    ctx.ellipse(0, 34, 86, 56, 0, 0, Math.PI * 2);
    ctx.fillStyle = cream;
    ctx.fill();

    // Cute crown fur tuft at top of head
    ctx.beginPath();
    ctx.moveTo(-18, -100);
    ctx.quadraticCurveTo(-4, -132, 8, -102);
    ctx.quadraticCurveTo(22, -124, 24, -96);
    ctx.fillStyle = furLight;
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(244, 130, 130, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-74, 34, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(74, 34, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5c. MATA (Huge expressive amber-gold tarsier eyes)
    const naturalBlink = Math.sin(time * 0.9) > 0.985;
    const isEyeWinking = eyeAnim > 0.35;
    const drawEye = (side: -1 | 1) => {
      ctx.save();
      ctx.translate(side * 48, -2);
      const eyeScale =
        (this.pressedPart === 'mata' ? 1.09 : 1) +
        (eyeAnim > 0 ? Math.sin(eyeAnim * Math.PI * 2) * 0.08 : 0);
      ctx.scale(eyeScale, eyeScale);

      // Outer eye ring
      ctx.beginPath();
      ctx.arc(0, 0, 39, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = outline;
      ctx.stroke();

      if (naturalBlink || (isEyeWinking && side === 1)) {
        // Happy curved blink arc!
        ctx.beginPath();
        ctx.arc(0, 6, 22, Math.PI * 1.12, Math.PI * 1.88);
        ctx.lineWidth = 6;
        ctx.strokeStyle = outline;
        ctx.stroke();
      } else {
        // Warm golden-amber iris
        ctx.beginPath();
        ctx.arc(0, 0, 31, 0, Math.PI * 2);
        ctx.fillStyle = '#F4A926';
        ctx.fill();

        // Deep warm pupil
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fillStyle = '#3D210B';
        ctx.fill();

        // Big sparkling highlights
        ctx.beginPath();
        ctx.arc(-9, -10, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(10, 9, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        // Star sparkle when eye is tapped
        if (eyeAnim > 0) {
          drawStar(ctx, 11, -12, 8, 3.5, time * 5);
          ctx.fillStyle = '#FFF5B8';
          ctx.fill();
        }
      }
      ctx.restore();
    };
    drawEye(-1);
    drawEye(1);

    // 5d. HIDUNG (Cute squishy pink nose that HONKS!)
    ctx.save();
    ctx.translate(0, 24);
    const noseScale =
      (this.pressedPart === 'hidung' ? 1.2 : 1) +
      (noseAnim > 0 ? Math.sin(noseAnim * Math.PI * 4) * 0.28 : 0);
    ctx.scale(noseScale, noseScale);
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = noseAnim > 0 ? '#FF5E7E' : '#F08C8C';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = outline;
    ctx.stroke();
    // Glossy nose shine
    ctx.beginPath();
    ctx.ellipse(-5, -4, 5, 3, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill();
    ctx.restore();

    // 5e. MULUT (Cheerful smiling mouth that laughs!)
    ctx.save();
    ctx.translate(0, 56);
    const mouthOpen =
      mouthAnim > 0 ? 0.5 + Math.abs(Math.sin(mouthAnim * Math.PI * 4)) * 0.5 : 0;
    if (this.pressedPart === 'mulut') ctx.scale(1.12, 1.12);

    if (mouthOpen > 0.1 || this.celebrateBounceT > 0) {
      // Open happy laughing mouth
      const hOpen = 18 + mouthOpen * 12;
      ctx.beginPath();
      ctx.moveTo(-24, -4);
      ctx.quadraticCurveTo(0, 4, 24, -4);
      ctx.quadraticCurveTo(18, hOpen, 0, hOpen);
      ctx.quadraticCurveTo(-18, hOpen, -24, -4);
      ctx.closePath();
      ctx.fillStyle = '#C94C57';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = outline;
      ctx.stroke();
      // Cute little pink tongue
      ctx.beginPath();
      ctx.ellipse(0, hOpen - 5, 11, 6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FF8FA3';
      ctx.fill();
    } else {
      // Warm gentle smile
      ctx.beginPath();
      ctx.moveTo(-22, -2);
      ctx.quadraticCurveTo(0, 18, 22, -2);
      ctx.lineWidth = 5;
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore(); // end head group
    ctx.restore(); // end mascot root
  }

  private drawTargetHint(ctx: CanvasRenderingContext2D, time: number): void {
    if (!this.hintActive || this.locked) return;
    const circles = this.getPartHitCircles(this.targetPart);
    const pulse = 0.55 + Math.sin(time * 5.2) * 0.35;

    ctx.save();
    for (const c of circles) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r * (0.85 + Math.sin(time * 5.2) * 0.08), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 196, 46, ${pulse})`;
      ctx.lineWidth = 6;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -time * 28;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawFloatingBadge(ctx: CanvasRenderingContext2D): void {
    if (!this.badge) return;
    const b = this.badge;
    const progress = 1 - b.timer / b.maxTimer;
    const alpha = Math.min(1, b.timer * 3);
    const rise = progress * 16;

    ctx.save();
    ctx.globalAlpha = alpha;
    const fontSize = this.isCompactPhone ? 18 : 23;
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    const tw = ctx.measureText(b.text).width;
    const bw = Math.min(this.viewportW - 32, tw + 36);
    const bh = fontSize + 18;
    const bx = Math.max(16, Math.min(this.viewportW - bw - 16, b.x - bw / 2));
    const by = Math.max(this.promptRect.y + this.promptRect.h + 6, b.y - bh / 2 - rise);

    drawRoundRect(ctx, bx, by + 4, bw, bh, bh / 2);
    ctx.fillStyle = 'rgba(92, 61, 30, 0.16)';
    ctx.fill();

    drawRoundRect(ctx, bx, by, bw, bh, bh / 2);
    ctx.fillStyle = b.color;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, bx + bw / 2, by + bh / 2 + 1, bw - 18);
    ctx.restore();
  }

  /** Renders a mini expressive Tarsi face/body icon for the 6th picker card */
  public drawPickerMascot(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    time: number
  ): void {
    const s = size / 310;
    const bob = Math.sin(time * 2.8 + 1.5) * 3.5;
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const outline = '#6E4220';
    const furMain = '#D8974E';
    const cream = '#FFF3DC';

    // Ears
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.arc(side * 96, -56, 38, 0, Math.PI * 2);
      ctx.fillStyle = furMain;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = outline;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(side * 94, -54, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#E89B8B';
      ctx.fill();
    }

    // Torso
    ctx.beginPath();
    ctx.ellipse(0, 74, 72, 60, 0, 0, Math.PI * 2);
    ctx.fillStyle = furMain;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = outline;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 82, 46, 40, 0, 0, Math.PI * 2);
    ctx.fillStyle = cream;
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.ellipse(0, -18, 98, 86, 0, 0, Math.PI * 2);
    ctx.fillStyle = furMain;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = outline;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, 74, 58, 0, 0, Math.PI * 2);
    ctx.fillStyle = cream;
    ctx.fill();

    // Big amber eyes
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.arc(side * 38, -22, 30, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = outline;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(side * 38, -22, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#F4A926';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(side * 38, -22, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#3D210B';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(side * 38 - 6, -28, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    }

    // Pink honk nose (pulses playfully!)
    const nosePulse = 1 + Math.sin(time * 4.5) * 0.12;
    ctx.save();
    ctx.translate(0, 2);
    ctx.scale(nosePulse, nosePulse);
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FF6B8B';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.restore();

    // Smile
    ctx.beginPath();
    ctx.moveTo(-18, 22);
    ctx.quadraticCurveTo(0, 38, 18, 22);
    ctx.lineWidth = 5;
    ctx.strokeStyle = outline;
    ctx.stroke();

    ctx.restore();
  }
}
