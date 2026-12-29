import type { GameAudio } from './audio';
import { getChildName, getDeviceSpeechEnabled } from './childProfile';
import {
  getKenalWarnaRoundConfig,
  getKenalWarnaSetBounds,
  KENAL_WARNA_DEFS,
  KENAL_WARNA_OFFSCREEN_PROMPT,
} from './kenalWarnaData';
import { drawStar } from './shapes';
import type {
  KenalWarnaColorKind,
  KenalWarnaRoundConfig,
  KenalWarnaStateSnapshot,
  Rect,
} from './types';

interface ColorChoiceCard {
  kind: KenalWarnaColorKind;
  rect: Rect;
  pressed: boolean;
  dimmed: boolean;
  dimAlpha: number;
  wobbleT: number;
  celebrateT: number;
}

export interface KenalWarnaCallbacks {
  onReward: (x: number, y: number, color: string) => void;
  onMilestoneComplete: (offscreenPrompt: string) => void;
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

function tracePaintBlobPath(ctx: CanvasRenderingContext2D, radius: number): void {
  // Chunky, friendly organic color blob (8 gentle scalloped lobes)
  const pts = 64;
  ctx.beginPath();
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const r =
      radius *
      (0.92 +
        0.07 * Math.cos(a * 3 - 0.5) +
        0.05 * Math.sin(a * 5 + 0.8) -
        0.03 * Math.cos(a * 2));
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r * 0.94;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
}

export class KenalWarnaMode {
  private audio: GameAudio;
  private callbacks: KenalWarnaCallbacks;

  private tarsiPickerImg: HTMLImageElement;

  private roundIndex = 0;
  private currentRound: KenalWarnaRoundConfig = getKenalWarnaRoundConfig(0);
  private cards: ColorChoiceCard[] = [];

  private promptRect: Rect = { x: 0, y: 0, w: 320, h: 68 };
  private promptPulseT = 0;
  private bannerText = 'Mana warna merah?';

  private activePointerId: number | null = null;
  private locked = false;
  private celebratingHit = false;
  private wrongAttempts = 0;
  private idleTimer = 0;
  private hintActive = false;

  private pendingSteps: PendingStep[] = [];
  private advanceTimer = 0;

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(audio: GameAudio, callbacks: KenalWarnaCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;

    this.tarsiPickerImg = new Image();
    this.tarsiPickerImg.src = 'assets/sprites/tarsi_kenal_warna_picker.png';
  }

  public getPickerMascotImage(): HTMLImageElement {
    return this.tarsiPickerImg;
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getState(): KenalWarnaStateSnapshot {
    const bounds = getKenalWarnaSetBounds(this.roundIndex);
    return {
      roundIndex: this.roundIndex,
      target: this.currentRound.target,
      choices: [...this.currentRound.choices],
      dimmedChoices: this.cards.filter((c) => c.dimmed).map((c) => c.kind),
      wrongAttempts: this.wrongAttempts,
      completedInSet: bounds.posInSet + (this.celebratingHit ? 1 : 0),
      totalInSet: bounds.totalInSet,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
    };
  }

  public getProgressInSet(): { completed: number; total: number } {
    const bounds = getKenalWarnaSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.celebratingHit ? 1 : 0),
      total: bounds.totalInSet,
    };
  }

  public getCardRects(): Array<{ kind: KenalWarnaColorKind; rect: Rect; dimmed: boolean }> {
    return this.cards.map((c) => ({
      kind: c.kind,
      rect: { ...c.rect },
      dimmed: c.dimmed,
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

  public loadRound(index: number, playCue = true): void {
    this.roundIndex = Math.max(0, Math.floor(index));
    this.currentRound = getKenalWarnaRoundConfig(this.roundIndex);
    this.activePointerId = null;
    this.locked = false;
    this.celebratingHit = false;
    this.wrongAttempts = 0;
    this.idleTimer = 0;
    this.hintActive = false;
    this.clearPending();

    const targetDef = KENAL_WARNA_DEFS[this.currentRound.target];
    this.bannerText = targetDef.askText;
    this.promptPulseT = 0.6;

    // Preload round voice clips immediately so responses never lag
    const keysToPreload = [targetDef.askVoiceKey, targetDef.winVoiceKey, 'vo_kw_celebrate'];
    for (const kind of this.currentRound.choices) {
      keysToPreload.push(KENAL_WARNA_DEFS[kind].isVoiceKey);
    }
    this.audio.preloadVoiceKeys(keysToPreload);

    this.cards = this.currentRound.choices.map((kind) => ({
      kind,
      rect: { x: 0, y: 0, w: 200, h: 220 },
      pressed: false,
      dimmed: false,
      dimAlpha: 1,
      wobbleT: 0,
      celebrateT: 0,
    }));

    this.layoutElements();

    if (playCue) {
      this.speakTargetPrompt();
    }
  }

  public nextRound(): void {
    this.loadRound(this.roundIndex + 1, true);
  }

  public speakTargetPrompt(): void {
    if (this.locked) return;
    const targetDef = KENAL_WARNA_DEFS[this.currentRound.target];
    this.bannerText = targetDef.askText;
    this.promptPulseT = 0.7;
    this.idleTimer = 0;
    this.audio.playVoice(targetDef.askVoiceKey, targetDef.askText);
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 14 : Math.max(24, w * 0.045);

    const promptH = compact ? 54 : 72;
    const promptW = Math.min(w - sidePad * 2, compact ? 380 : 500);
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

    if (count === 2) {
      if (this.isPortrait && h > w * 1.15) {
        const gap = 18;
        const cardH = Math.min(255, Math.max(124, (availH - gap) / 2));
        const cardW = Math.min(availW, 380);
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
        const maxCardW = Math.min(350, (availW - gap) / 2);
        const cardH = Math.min(365, availH, maxCardW * 1.12);
        const cardW = Math.min(maxCardW, cardH * 1.14);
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

    if (count === 3) {
      if (this.isPortrait && w < 560) {
        const gap = 14;
        const rowH = Math.min(230, Math.max(116, (availH - gap) / 2));
        const cardW = Math.min(215, (availW - gap) / 2);
        const topStartX = (w - (cardW * 2 + gap)) / 2;
        const startY = contentTop + (availH - (rowH * 2 + gap)) / 2;
        this.cards[0].rect = { x: topStartX, y: startY, w: cardW, h: rowH };
        this.cards[1].rect = { x: topStartX + cardW + gap, y: startY, w: cardW, h: rowH };
        this.cards[2].rect = { x: (w - cardW) / 2, y: startY + rowH + gap, w: cardW, h: rowH };
      } else {
        const gap = compact ? 14 : Math.min(28, w * 0.025);
        const maxCardW = Math.min(295, (availW - gap * 2) / 3);
        const cardH = Math.min(350, availH, maxCardW * 1.18);
        const cardW = Math.min(maxCardW, cardH * 1.06);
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
      return;
    }

    // 4 cards: 2x2 grid on portrait or narrower viewports; 4 across on wide landscape
    const useGrid2x2 = this.isPortrait || w < 900;
    if (useGrid2x2) {
      const gap = compact ? 12 : 18;
      const cardH = Math.min(240, Math.max(98, (availH - gap) / 2));
      const cardW = Math.min(280, Math.max(120, (availW - gap) / 2), cardH * 1.36);
      const totalW = cardW * 2 + gap;
      const totalH = cardH * 2 + gap;
      const startX = (w - totalW) / 2;
      const startY = contentTop + (availH - totalH) / 2;
      this.cards.forEach((c, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        c.rect = {
          x: startX + col * (cardW + gap),
          y: startY + row * (cardH + gap),
          w: cardW,
          h: cardH,
        };
      });
    } else {
      const gap = Math.min(24, w * 0.02);
      const maxCardW = Math.min(265, (availW - gap * 3) / 4);
      const cardH = Math.min(340, availH, maxCardW * 1.24);
      const cardW = Math.min(maxCardW, cardH * 1.04);
      const totalW = cardW * 4 + gap * 3;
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
      c.pressed = !c.dimmed && hitRect(x, y, c.rect, 10);
    }
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    for (const c of this.cards) {
      c.pressed = !c.dimmed && hitRect(x, y, c.rect, 10);
    }
  }

  public onPointerUp(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;

    let chosen: ColorChoiceCard | null = null;
    for (const c of this.cards) {
      if (!c.dimmed && hitRect(x, y, c.rect, 10)) {
        chosen = c;
      }
      c.pressed = false;
    }

    if (!chosen || this.locked) return;
    this.handleCardSelection(chosen);
  }

  private handleCardSelection(card: ColorChoiceCard): void {
    this.idleTimer = 0;
    const tappedDef = KENAL_WARNA_DEFS[card.kind];
    const targetDef = KENAL_WARNA_DEFS[this.currentRound.target];

    if (card.kind === this.currentRound.target) {
      this.locked = true;
      this.celebratingHit = true;
      this.hintActive = false;
      this.clearPending();
      card.celebrateT = 2.0;

      const usePersonalName = getDeviceSpeechEnabled() && this.roundIndex % 2 === 1;
      const winLine = usePersonalName
        ? `${targetDef.label}! Hebat, ${getChildName()}!`
        : targetDef.winText;
      this.bannerText = winLine;
      this.promptPulseT = 0.65;

      this.audio.playSfx('sfx_star', { volume: 0.85 });
      this.audio.playPersonalizedVoice(targetDef.winVoiceKey, winLine, usePersonalName);

      const cx = card.rect.x + card.rect.w / 2;
      const cy = card.rect.y + card.rect.h / 2;
      const sparkleColor = targetDef.kind === 'putih' ? '#FFD166' : targetDef.fill;
      this.callbacks.onReward(cx, cy, sparkleColor);

      this.advanceTimer = 1.85;
    } else {
      // Non-punitive: gentle wobble + dim, name the tapped color, then repeat target prompt
      card.dimmed = true;
      card.wobbleT = 0.55;
      this.wrongAttempts += 1;
      this.bannerText = tappedDef.isText;
      this.promptPulseT = 0.45;

      this.audio.playSfx('sfx_wobble', { volume: 0.55 });
      this.audio.playVoice(tappedDef.isVoiceKey, tappedDef.isText);
      this.audio.playVoice(targetDef.askVoiceKey, targetDef.askText);

      // Restore prompt text on banner after naming the tapped color
      this.pendingSteps = this.pendingSteps.filter(() => false);
      this.pendingSteps.push({
        delay: 1.45,
        action: () => {
          if (!this.locked) {
            this.bannerText = targetDef.askText;
            this.promptPulseT = 0.45;
          }
        },
      });

      const remainingActive = this.cards.filter((c) => !c.dimmed);
      if (this.wrongAttempts >= 2 || remainingActive.length === 1) {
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
      if (c.celebrateT > 0) {
        c.celebrateT = Math.max(0, c.celebrateT - dt);
      }
      if (c.wobbleT > 0) {
        c.wobbleT = Math.max(0, c.wobbleT - dt);
      }
      const targetAlpha = c.dimmed ? 0.40 : 1;
      c.dimAlpha += (targetAlpha - c.dimAlpha) * Math.min(1, dt * 10);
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
              this.currentRound.offscreenPrompt || KENAL_WARNA_OFFSCREEN_PROMPT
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
    for (const card of this.cards) {
      this.drawCard(ctx, card, time);
    }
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

    // Soft warm coral-gold shadow
    drawRoundRect(ctx, -hw, -hh + 5, r.w, r.h, 26);
    ctx.fillStyle = 'rgba(239, 108, 77, 0.18)';
    ctx.fill();

    // Warm cream banner
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, 26);
    ctx.fillStyle = this.celebratingHit
      ? '#EDFAF3'
      : 'rgba(255, 253, 245, 0.96)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = this.celebratingHit ? '#52C488' : '#F27D52';
    ctx.stroke();

    // Replay Speaker Button Circle on left
    const spkR = compact ? 18 : 23;
    const spkX = -hw + spkR + (compact ? 12 : 16);

    if (this.promptPulseT > 0) {
      const ripple = (time * 2.4) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - ripple) * 0.65;
      ctx.strokeStyle = '#F27D52';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(spkX, 0, spkR + 4 + ripple * 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(spkX, 0, spkR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF0E8';
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#F27D52';
    ctx.stroke();

    // Speaker icon inside circle
    const s = spkR * 0.44;
    ctx.fillStyle = '#C74B22';
    ctx.beginPath();
    ctx.moveTo(spkX - s * 0.9, -s * 0.45);
    ctx.lineTo(spkX - s * 0.3, -s * 0.45);
    ctx.lineTo(spkX + s * 0.25, -s * 0.9);
    ctx.lineTo(spkX + s * 0.25, s * 0.9);
    ctx.lineTo(spkX - s * 0.3, s * 0.45);
    ctx.lineTo(spkX - s * 0.9, s * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#C74B22';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.55, -0.68, 0.68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.92, -0.68, 0.68);
    ctx.stroke();

    // Mini Tarsi Kenal Warna badge on right side of banner
    const tarsiR = compact ? 18 : 23;
    const tarsiX = hw - tarsiR - (compact ? 12 : 16);
    if (this.tarsiPickerImg.complete && this.tarsiPickerImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(tarsiX, 0, tarsiR, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF7E2';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#F8B99B';
      ctx.stroke();
      ctx.clip();
      const imgS = tarsiR * 2.15;
      ctx.drawImage(this.tarsiPickerImg, tarsiX - imgS / 2, -imgS / 2 + 2, imgS, imgS);
      ctx.restore();
    }

    // Banner text centered between speaker and Tarsi badge
    const leftEdge = spkX + spkR + 10;
    const rightEdge = tarsiX - tarsiR - 10;
    const textAreaW = Math.max(100, rightEdge - leftEdge);
    const textCenterX = leftEdge + textAreaW / 2;

    const isLong = this.bannerText.length > 18;
    const fontSize = compact ? (isLong ? 17 : 21) : isLong ? 23 : 29;
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, textCenterX, 1, textAreaW);

    ctx.restore();
  }

  private drawCard(
    ctx: CanvasRenderingContext2D,
    card: ColorChoiceCard,
    time: number
  ): void {
    const def = KENAL_WARNA_DEFS[card.kind];
    const r = card.rect;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const hw = r.w / 2;
    const hh = r.h / 2;
    const radius = Math.min(34, r.w * 0.14);
    const isTarget = card.kind === this.currentRound.target;
    const showHint = this.hintActive && isTarget && !this.locked;

    let scaleX = card.dimmed ? 0.95 : card.pressed ? 0.94 : 1;
    let scaleY = card.dimmed ? 0.95 : card.pressed ? 0.94 : 1;
    let offsetY = 0;
    let wobbleRot = 0;

    if (card.celebrateT > 0) {
      const bounce = Math.abs(Math.sin(time * 9.5));
      offsetY = -bounce * 15;
      scaleX = 1.05 + Math.sin(time * 9.5) * 0.04;
      scaleY = 1.05 - Math.sin(time * 9.5) * 0.03;
    } else if (card.wobbleT > 0) {
      wobbleRot = Math.sin(card.wobbleT * Math.PI * 8) * 0.075 * (card.wobbleT / 0.55);
    } else if (showHint) {
      const s = 1 + Math.sin(time * 5.2) * 0.038;
      scaleX = s;
      scaleY = s;
    }

    ctx.save();
    ctx.globalAlpha = card.dimAlpha;
    ctx.translate(cx, cy + offsetY);
    ctx.rotate(wobbleRot);
    ctx.scale(scaleX, scaleY);

    // Warm golden pulsing halo when hint is active or celebrating
    if (showHint || card.celebrateT > 0) {
      const glow = 0.58 + Math.sin(time * 6) * 0.25;
      ctx.save();
      ctx.globalAlpha = glow * card.dimAlpha;
      drawRoundRect(ctx, -hw - 9, -hh - 9, r.w + 18, r.h + 18, radius + 7);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.restore();
    }

    // Chunky 3D shadow
    drawRoundRect(ctx, -hw, -hh + 8, r.w, r.h, radius);
    ctx.fillStyle = def.cardBorder;
    ctx.fill();

    // Card surface
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, radius);
    ctx.fillStyle = def.cardBg;
    ctx.fill();
    ctx.lineWidth = card.celebrateT > 0 ? 5.5 : 4.5;
    ctx.strokeStyle = card.celebrateT > 0 ? '#FFD166' : '#FFFFFF';
    ctx.stroke();

    // Inner clean stage frame
    const pad = Math.max(8, Math.min(14, r.w * 0.055));
    const labelH = Math.max(30, Math.min(42, r.h * 0.19));
    const stageH = Math.max(58, r.h - labelH - pad * 2.4);
    const stageW = r.w - pad * 2;
    const stageX = -hw + pad;
    const stageY = -hh + pad;

    drawRoundRect(ctx, stageX, stageY, stageW, stageH, Math.max(14, radius - 10));
    ctx.fillStyle = def.innerBg;
    ctx.fill();

    // Big, chunky, expressive colored blob character inside the stage
    const blobRadius = Math.min(stageW, stageH) * 0.41;
    const blobCx = 0;
    const blobCy = stageY + stageH * 0.52;
    const idleBob = card.dimmed
      ? 0
      : card.celebrateT > 0
      ? -Math.abs(Math.sin(time * 10)) * 5
      : Math.sin(time * 2.6 + cx * 0.015) * 3;
    const breathe = card.dimmed ? 1 : 1 + Math.sin(time * 2.4 + cx * 0.02) * 0.022;

    this.drawColorBlobCharacter(
      ctx,
      blobCx,
      blobCy + idleBob,
      blobRadius * breathe,
      def,
      card.celebrateT > 0,
      card.wobbleT > 0,
      time + cx * 0.01
    );

    // Friendly Indonesian color label pill at bottom of card
    const pillW = Math.min(r.w - pad * 2, 200);
    const pillH = Math.max(28, labelH - 4);
    const pillY = hh - pillH - pad * 0.7;

    drawRoundRect(ctx, -pillW / 2, pillY, pillW, pillH, pillH / 2);
    const pillFill =
      card.celebrateT > 0
        ? def.kind === 'putih'
          ? '#52C488'
          : def.fill
        : '#FFFFFF';
    ctx.fillStyle = pillFill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = def.kind === 'putih' ? '#7B8A9E' : def.outline;
    ctx.stroke();

    const labelFont = Math.min(22, Math.max(14, pillH * 0.56));
    ctx.font = `400 ${labelFont}px 'LilitaOne', sans-serif`;
    ctx.fillStyle =
      card.celebrateT > 0
        ? def.kind === 'kuning'
          ? '#4A321F'
          : '#FFFFFF'
        : '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.label, 0, pillY + pillH / 2 + 1, pillW - 16);

    // Celebratory mini golden stars around the winning card
    if (card.celebrateT > 0) {
      ctx.save();
      drawStar(ctx, -hw + 22, -hh + 22, 16, 7.5, time * 2.2);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      drawStar(ctx, hw - 22, -hh + 22, 14, 6.5, -time * 2.2);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawColorBlobCharacter(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    def: (typeof KENAL_WARNA_DEFS)[KenalWarnaColorKind],
    happy: boolean,
    wobbling: boolean,
    t: number
  ): void {
    ctx.save();
    ctx.translate(x, y);

    // Soft ground shadow under blob
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.88, radius * 0.68, radius * 0.16, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(74, 50, 31, 0.12)';
    ctx.fill();

    // Bottom 3D lip for chunky toy depth
    ctx.save();
    ctx.translate(0, radius * 0.08);
    tracePaintBlobPath(ctx, radius);
    ctx.fillStyle = def.dark;
    ctx.fill();
    ctx.restore();

    // Main chunky color blob body
    tracePaintBlobPath(ctx, radius);
    ctx.fillStyle = def.fill;
    ctx.fill();
    ctx.lineWidth = Math.max(3.5, radius * 0.07);
    ctx.strokeStyle = def.outline;
    ctx.stroke();

    // Glossy top-left highlight arc
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(-radius * 0.34, -radius * 0.42, radius * 0.24, radius * 0.12, -0.55, 0, Math.PI * 2);
    ctx.fillStyle = def.kind === 'putih' ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.38)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-radius * 0.54, -radius * 0.20, radius * 0.065, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cute expressive face on the blob
    const eyeX = radius * 0.25;
    const eyeY = -radius * 0.06;
    const eyeR = Math.max(4, radius * 0.105);
    const faceInk = def.faceLight ? '#FFFFFF' : '#3A2618';

    // Periodic cute blink
    const blinkCycle = t % 4.2;
    const blinking = !happy && !wobbling && blinkCycle > 4.02;

    if (happy) {
      // Joyful laughing curved eyes
      ctx.strokeStyle = faceInk;
      ctx.lineWidth = Math.max(3, radius * 0.07);
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * eyeX, eyeY + eyeR * 0.2, eyeR * 1.15, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    } else if (blinking) {
      ctx.strokeStyle = faceInk;
      ctx.lineWidth = Math.max(2.6, radius * 0.06);
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * eyeX - eyeR, eyeY);
        ctx.lineTo(side * eyeX + eyeR, eyeY);
        ctx.stroke();
      }
    } else {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * eyeX, eyeY, eyeR, 0, Math.PI * 2);
        ctx.fillStyle = faceInk;
        ctx.fill();

        // Tiny bright eye sparkle
        ctx.beginPath();
        ctx.arc(side * eyeX - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.36, 0, Math.PI * 2);
        ctx.fillStyle = def.faceLight ? '#3A2618' : '#FFFFFF';
        ctx.fill();
      }
    }

    // Rosy cheeks
    ctx.fillStyle =
      def.kind === 'merah' || def.kind === 'merah_muda'
        ? 'rgba(255, 235, 235, 0.42)'
        : 'rgba(255, 130, 160, 0.38)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * radius * 0.42, eyeY + radius * 0.16, radius * 0.11, radius * 0.065, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smile
    ctx.strokeStyle = faceInk;
    ctx.lineWidth = Math.max(2.8, radius * 0.062);
    ctx.lineCap = 'round';
    if (happy) {
      ctx.beginPath();
      ctx.arc(0, eyeY + radius * 0.14, radius * 0.21, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.fillStyle = def.faceLight ? '#FFD166' : '#FF7B89';
      ctx.fill();
      ctx.stroke();
    } else if (wobbling) {
      // Gentle surprised 'o' mouth
      ctx.beginPath();
      ctx.arc(0, eyeY + radius * 0.22, radius * 0.08, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, eyeY + radius * 0.11, radius * 0.16, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }
}
