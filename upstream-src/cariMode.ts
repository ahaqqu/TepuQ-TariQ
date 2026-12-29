import type { GameAudio } from './audio';
import {
  CARI_DEFS,
  CARI_OFFSCREEN_PROMPT,
  getCariRoundConfig,
  getCariSetBounds,
} from './cariData';
import { getChildName, getDeviceSpeechEnabled } from './childProfile';
import { drawStar } from './shapes';
import type {
  CariObjectKind,
  CariRoundConfig,
  CariStateSnapshot,
  Rect,
} from './types';

interface CariCard {
  kind: CariObjectKind;
  label: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  rect: Rect;
  pressed: boolean;
  dimmed: boolean;
  dimAlpha: number;
  celebrateT: number;
}

export interface CariCallbacks {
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

export class CariMode {
  private audio: GameAudio;
  private callbacks: CariCallbacks;

  private objectImgs: Record<CariObjectKind, HTMLImageElement>;
  private tarsiCariImg: HTMLImageElement;

  private roundIndex = 0;
  private currentRound: CariRoundConfig = getCariRoundConfig(0);
  private cards: CariCard[] = [];

  private promptRect: Rect = { x: 0, y: 0, w: 320, h: 68 };
  private promptPulseT = 0;
  private bannerText = 'Mana bola?';

  private activePointerId: number | null = null;
  private locked = false;
  private celebratingHit = false;
  private idleTimer = 0;
  private hintActive = false;

  private pendingSteps: PendingStep[] = [];
  private advanceTimer = 0;

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(audio: GameAudio, callbacks: CariCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;

    this.tarsiCariImg = this.loadImage('assets/sprites/tarsi_cari_picker.png');
    this.objectImgs = {
      bola: this.loadImage(CARI_DEFS.bola.spritePath),
      kucing: this.loadImage(CARI_DEFS.kucing.spritePath),
      apel: this.loadImage(CARI_DEFS.apel.spritePath),
      mobil: this.loadImage(CARI_DEFS.mobil.spritePath),
      bebek: this.loadImage(CARI_DEFS.bebek.spritePath),
      bunga: this.loadImage(CARI_DEFS.bunga.spritePath),
      buku: this.loadImage(CARI_DEFS.buku.spritePath),
      pisang: this.loadImage(CARI_DEFS.pisang.spritePath),
      kupu_kupu: this.loadImage(CARI_DEFS.kupu_kupu.spritePath),
      rumah: this.loadImage(CARI_DEFS.rumah.spritePath),
    };
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  public getPickerMascotImage(): HTMLImageElement {
    return this.tarsiCariImg;
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getState(): CariStateSnapshot {
    const bounds = getCariSetBounds(this.roundIndex);
    return {
      roundIndex: this.roundIndex,
      target: this.currentRound.target,
      choices: [...this.currentRound.choices],
      dimmedChoices: this.cards.filter((c) => c.dimmed).map((c) => c.kind),
      completedInSet: bounds.posInSet + (this.celebratingHit ? 1 : 0),
      totalInSet: bounds.totalInSet,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
    };
  }

  public getProgressInSet(): { completed: number; total: number } {
    const bounds = getCariSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.celebratingHit ? 1 : 0),
      total: bounds.totalInSet,
    };
  }

  public getCardRects(): Array<{ kind: CariObjectKind; rect: Rect; dimmed: boolean }> {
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
    this.currentRound = getCariRoundConfig(this.roundIndex);
    this.activePointerId = null;
    this.locked = false;
    this.celebratingHit = false;
    this.idleTimer = 0;
    this.hintActive = false;
    this.clearPending();

    const targetDef = CARI_DEFS[this.currentRound.target];
    this.bannerText = targetDef.askText;
    this.promptPulseT = 0.6;

    this.cards = this.currentRound.choices.map((kind) => {
      const def = CARI_DEFS[kind];
      return {
        kind,
        label: def.label,
        accentColor: def.accentColor,
        borderColor: def.borderColor,
        bgTint: def.bgTint,
        rect: { x: 0, y: 0, w: 200, h: 220 },
        pressed: false,
        dimmed: false,
        dimAlpha: 1,
        celebrateT: 0,
      };
    });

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
    const targetDef = CARI_DEFS[this.currentRound.target];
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
    const promptW = Math.min(w - sidePad * 2, compact ? 380 : 480);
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
        const gap = 16;
        const cardH = Math.min(250, Math.max(120, (availH - gap) / 2));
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
        const gap = compact ? 18 : Math.min(40, w * 0.035);
        const maxCardW = Math.min(340, (availW - gap) / 2);
        const cardH = Math.min(360, availH, maxCardW * 1.12);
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
        const rowH = Math.min(230, Math.max(115, (availH - gap) / 2));
        const cardW = Math.min(210, (availW - gap) / 2);
        const topStartX = (w - (cardW * 2 + gap)) / 2;
        const startY = contentTop + (availH - (rowH * 2 + gap)) / 2;
        this.cards[0].rect = { x: topStartX, y: startY, w: cardW, h: rowH };
        this.cards[1].rect = { x: topStartX + cardW + gap, y: startY, w: cardW, h: rowH };
        this.cards[2].rect = { x: (w - cardW) / 2, y: startY + rowH + gap, w: cardW, h: rowH };
      } else {
        const gap = compact ? 14 : Math.min(28, w * 0.025);
        const maxCardW = Math.min(290, (availW - gap * 2) / 3);
        const cardH = Math.min(350, availH, maxCardW * 1.2);
        const cardW = Math.min(maxCardW, cardH * 1.05);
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
      const cardH = Math.min(240, Math.max(96, (availH - gap) / 2));
      const cardW = Math.min(280, Math.max(120, (availW - gap) / 2), cardH * 1.38);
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
    // Replay speaker button on the prompt banner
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

    let chosen: CariCard | null = null;
    for (const c of this.cards) {
      if (!c.dimmed && hitRect(x, y, c.rect, 10)) {
        chosen = c;
      }
      c.pressed = false;
    }

    if (!chosen || this.locked) return;
    this.handleCardSelection(chosen);
  }

  private handleCardSelection(card: CariCard): void {
    this.idleTimer = 0;

    if (card.kind === this.currentRound.target) {
      const def = CARI_DEFS[card.kind];
      this.locked = true;
      this.celebratingHit = true;
      this.hintActive = false;
      this.clearPending();
      card.celebrateT = 2.0;

      const usePersonalName = getDeviceSpeechEnabled() && this.roundIndex % 2 === 1;
      const winLine = usePersonalName
        ? `${def.label}! Hebat, ${getChildName()}!`
        : def.winText;
      this.bannerText = winLine;
      this.promptPulseT = 0.65;

      // Cheerful chime + Indonesian praise naming the object
      this.audio.playSfx('sfx_star', { volume: 0.85 });
      this.audio.playPersonalizedVoice(def.winVoiceKey, winLine, usePersonalName);

      const cx = card.rect.x + card.rect.w / 2;
      const cy = card.rect.y + card.rect.h / 2;
      this.callbacks.onReward(cx, cy, def.accentColor);

      this.advanceTimer = 1.85;
    } else {
      // Non-punitive: wrong picture simply dims gently out of the way (no buzz, no red cross, no lost life)
      card.dimmed = true;
      const remainingActive = this.cards.filter((c) => !c.dimmed);
      if (remainingActive.length === 1) {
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
      const targetAlpha = c.dimmed ? 0.34 : 1;
      c.dimAlpha += (targetAlpha - c.dimAlpha) * Math.min(1, dt * 10);
    }

    if (!this.locked) {
      this.idleTimer += dt;
      if (!this.hintActive && this.idleTimer >= 10.0) {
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
              this.currentRound.offscreenPrompt || CARI_OFFSCREEN_PROMPT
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

    // Soft teal shadow
    drawRoundRect(ctx, -hw, -hh + 5, r.w, r.h, 26);
    ctx.fillStyle = 'rgba(43, 179, 163, 0.18)';
    ctx.fill();

    // Warm cream banner with pastel-teal border
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, 26);
    ctx.fillStyle = this.celebratingHit
      ? '#EDFAF3'
      : 'rgba(255, 253, 245, 0.96)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = this.celebratingHit ? '#52C488' : '#2BB3A3';
    ctx.stroke();

    // Replay Speaker Button Circle on left
    const spkR = compact ? 18 : 23;
    const spkX = -hw + spkR + (compact ? 12 : 16);

    if (this.promptPulseT > 0) {
      const ripple = (time * 2.4) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - ripple) * 0.65;
      ctx.strokeStyle = '#2BB3A3';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(spkX, 0, spkR + 4 + ripple * 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(spkX, 0, spkR, 0, Math.PI * 2);
    ctx.fillStyle = '#E6F9F6';
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#2BB3A3';
    ctx.stroke();

    // Speaker icon inside circle
    const s = spkR * 0.44;
    ctx.fillStyle = '#1E7F74';
    ctx.beginPath();
    ctx.moveTo(spkX - s * 0.9, -s * 0.45);
    ctx.lineTo(spkX - s * 0.3, -s * 0.45);
    ctx.lineTo(spkX + s * 0.25, -s * 0.9);
    ctx.lineTo(spkX + s * 0.25, s * 0.9);
    ctx.lineTo(spkX - s * 0.3, s * 0.45);
    ctx.lineTo(spkX - s * 0.9, s * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#1E7F74';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.55, -0.68, 0.68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.92, -0.68, 0.68);
    ctx.stroke();

    // Mini Tarsi Cari badge on right side of banner
    const tarsiR = compact ? 18 : 23;
    const tarsiX = hw - tarsiR - (compact ? 12 : 16);
    if (this.tarsiCariImg.complete && this.tarsiCariImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(tarsiX, 0, tarsiR, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF7E2';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#8CE0D6';
      ctx.stroke();
      ctx.clip();
      const imgS = tarsiR * 2.15;
      ctx.drawImage(this.tarsiCariImg, tarsiX - imgS / 2, -imgS / 2 + 2, imgS, imgS);
      ctx.restore();
    }

    // Banner text centered between speaker and Tarsi badge
    const leftEdge = spkX + spkR + 10;
    const rightEdge = tarsiX - tarsiR - 10;
    const textAreaW = Math.max(100, rightEdge - leftEdge);
    const textCenterX = leftEdge + textAreaW / 2;

    const isLong = this.bannerText.length > 16;
    const fontSize = compact ? (isLong ? 17 : 22) : isLong ? 23 : 30;
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, textCenterX, 1, textAreaW);

    ctx.restore();
  }

  private drawCard(
    ctx: CanvasRenderingContext2D,
    card: CariCard,
    time: number
  ): void {
    const r = card.rect;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const hw = r.w / 2;
    const hh = r.h / 2;
    const radius = Math.min(34, r.w * 0.14);
    const isTarget = card.kind === this.currentRound.target;
    const showHint = this.hintActive && isTarget && !this.locked;

    let scale = card.dimmed ? 0.95 : card.pressed ? 0.95 : 1;
    let offsetY = 0;

    if (card.celebrateT > 0) {
      offsetY = -Math.abs(Math.sin(time * 9.5)) * 14;
      scale = 1.05 + Math.sin(time * 8) * 0.025;
    } else if (showHint) {
      scale = 1 + Math.sin(time * 5) * 0.03;
    }

    ctx.save();
    ctx.globalAlpha = card.dimAlpha;
    ctx.translate(cx, cy + offsetY);
    ctx.scale(scale, scale);

    // Gentle golden halo for target when hint is active or when celebrating
    if (showHint || card.celebrateT > 0) {
      const glow = 0.55 + Math.sin(time * 6) * 0.25;
      ctx.save();
      ctx.globalAlpha = glow * card.dimAlpha;
      drawRoundRect(ctx, -hw - 8, -hh - 8, r.w + 16, r.h + 16, radius + 6);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.restore();
    }

    // Chunky 3D shadow
    drawRoundRect(ctx, -hw, -hh + 8, r.w, r.h, radius);
    ctx.fillStyle = card.borderColor;
    ctx.fill();

    // Card surface
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, radius);
    ctx.fillStyle = card.bgTint;
    ctx.fill();
    ctx.lineWidth = card.celebrateT > 0 ? 5.5 : 4.5;
    ctx.strokeStyle = card.celebrateT > 0 ? '#FFD166' : '#FFFFFF';
    ctx.stroke();

    // Inner photo-like cream frame
    const pad = Math.max(8, Math.min(14, r.w * 0.055));
    const labelH = Math.max(30, Math.min(42, r.h * 0.19));
    const photoH = Math.max(56, r.h - labelH - pad * 2.4);
    const photoW = r.w - pad * 2;
    const photoX = -hw + pad;
    const photoY = -hh + pad;

    drawRoundRect(ctx, photoX, photoY, photoW, photoH, Math.max(14, radius - 10));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fill();

    // Object illustration inside frame
    const img = this.objectImgs[card.kind];
    if (img && img.complete && img.naturalWidth > 0) {
      const imgSize = Math.min(photoW * 0.94, photoH * 1.02);
      const bob = card.dimmed
        ? 0
        : card.celebrateT > 0
        ? -Math.abs(Math.sin(time * 10)) * 6
        : Math.sin(time * 2.4 + cx * 0.01) * 2.5;
      ctx.drawImage(
        img,
        -imgSize / 2,
        photoY + (photoH - imgSize) / 2 - imgSize * 0.05 + bob,
        imgSize,
        imgSize
      );
    }

    // Friendly Indonesian label pill at bottom of card
    const pillW = Math.min(r.w - pad * 2, 190);
    const pillH = Math.max(28, labelH - 4);
    const pillY = hh - pillH - pad * 0.7;

    drawRoundRect(ctx, -pillW / 2, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = card.celebrateT > 0 ? card.accentColor : '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = card.accentColor;
    ctx.stroke();

    const labelFont = Math.min(22, Math.max(15, pillH * 0.58));
    ctx.font = `400 ${labelFont}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = card.celebrateT > 0 ? '#FFFFFF' : '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.label, 0, pillY + pillH / 2 + 1, pillW - 16);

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
}
