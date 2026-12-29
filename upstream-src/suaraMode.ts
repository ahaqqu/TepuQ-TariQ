import type { GameAudio } from './audio';
import { getChildName, getDeviceSpeechEnabled } from './childProfile';
import { drawStar } from './shapes';
import {
  getSuaraRoundConfig,
  getSuaraSetBounds,
  SUARA_DEFS,
  SUARA_OFFSCREEN_PROMPT,
} from './suaraData';
import type {
  Rect,
  SuaraKind,
  SuaraRoundConfig,
  SuaraStateSnapshot,
} from './types';

interface SuaraCard {
  kind: SuaraKind;
  label: string;
  onomatopoeia: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  rect: Rect;
  pressed: boolean;
  bounceT: number;
  soundWaveT: number;
  celebrateT: number;
  badgeText: string;
  badgeTimer: number;
}

export interface SuaraCallbacks {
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

export class SuaraMode {
  private audio: GameAudio;
  private callbacks: SuaraCallbacks;

  private subjectImgs: Record<SuaraKind, HTMLImageElement>;
  private tarsiListenImg: HTMLImageElement;

  private roundIndex = 0;
  private currentRound: SuaraRoundConfig = getSuaraRoundConfig(0);
  private cards: SuaraCard[] = [];

  private promptRect: Rect = { x: 0, y: 0, w: 320, h: 68 };
  private promptPulseT = 0;
  private soundWaveT = 0;
  private bannerText = 'Dengar!';

  private subPhase: 'intro' | 'listening' | 'feedback_other' | 'celebrating_hit' | 'imitate' =
    'listening';
  private activePointerId: number | null = null;
  private locked = false;
  private otherTaps = 0;
  private idleTimer = 0;
  private hintActive = false;

  private pendingSteps: PendingStep[] = [];
  private advanceTimer = 0;

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(audio: GameAudio, callbacks: SuaraCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;

    this.tarsiListenImg = this.loadImage('assets/sprites/tarsi_suara_dengar.png');
    this.subjectImgs = {
      kucing: this.loadImage(SUARA_DEFS.kucing.spritePath),
      anjing: this.loadImage(SUARA_DEFS.anjing.spritePath),
      bebek: this.loadImage(SUARA_DEFS.bebek.spritePath),
      sapi: this.loadImage(SUARA_DEFS.sapi.spritePath),
      mobil: this.loadImage(SUARA_DEFS.mobil.spritePath),
      sepeda: this.loadImage(SUARA_DEFS.sepeda.spritePath),
      kereta: this.loadImage(SUARA_DEFS.kereta.spritePath),
      gendang: this.loadImage(SUARA_DEFS.gendang.spritePath),
    };
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  public getTarsiListenImage(): HTMLImageElement {
    return this.tarsiListenImg;
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getState(): SuaraStateSnapshot {
    const bounds = getSuaraSetBounds(this.roundIndex);
    return {
      roundIndex: this.roundIndex,
      target: this.currentRound.target,
      choices: [...this.currentRound.choices],
      subPhase: this.subPhase,
      completedInSet:
        bounds.posInSet +
        (this.subPhase === 'celebrating_hit' || this.subPhase === 'imitate' ? 1 : 0),
      totalInSet: bounds.totalInSet,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
    };
  }

  public getProgressInSet(): { completed: number; total: number } {
    const bounds = getSuaraSetBounds(this.roundIndex);
    const doneNow =
      this.subPhase === 'celebrating_hit' || this.subPhase === 'imitate' ? 1 : 0;
    return {
      completed: bounds.posInSet + doneNow,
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
    this.currentRound = getSuaraRoundConfig(this.roundIndex);
    this.activePointerId = null;
    this.locked = false;
    this.otherTaps = 0;
    this.idleTimer = 0;
    this.hintActive = false;
    this.subPhase = 'listening';
    this.bannerText = 'Dengar!';
    this.promptPulseT = 0.55;
    this.soundWaveT = 0;
    this.clearPending();

    this.cards = this.currentRound.choices.map((kind) => {
      const def = SUARA_DEFS[kind];
      return {
        kind,
        label: def.label,
        onomatopoeia: def.onomatopoeia,
        accentColor: def.accentColor,
        borderColor: def.borderColor,
        bgTint: def.bgTint,
        rect: { x: 0, y: 0, w: 200, h: 220 },
        pressed: false,
        bounceT: 0,
        soundWaveT: 0,
        celebrateT: 0,
        badgeText: '',
        badgeTimer: 0,
      };
    });

    this.layoutElements();

    if (playCue) {
      this.playListenPrompt();
    }
  }

  public nextRound(): void {
    this.loadRound(this.roundIndex + 1, true);
  }

  public playListenPrompt(): void {
    if (this.locked) return;
    this.clearPending();
    this.subPhase = 'intro';
    this.bannerText = 'Dengar!';
    this.promptPulseT = 0.7;
    this.idleTimer = 0;

    const targetDef = SUARA_DEFS[this.currentRound.target];
    this.audio.playVoice('vo_suara_dengar', 'Dengar!');

    // After "Dengar!" finishes (~0.75s), play the target sound effect with visual ripples
    this.schedule(0.75, () => {
      if (this.locked) return;
      this.subPhase = 'listening';
      this.soundWaveT = 1.35;
      this.promptPulseT = 0.65;
      this.audio.playSoundEffect(targetDef.sfxKey, { volume: 1.0 });
    });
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
    // Replay speaker button ("Dengar!" + sound) works anytime while not locked in win celebration
    if (hitRect(x, y, this.promptRect, 10)) {
      if (!this.locked) {
        this.audio.playSfx('sfx_click');
        this.playListenPrompt();
      }
      return;
    }

    if (this.locked) return;
    if (this.activePointerId !== null) return;

    this.activePointerId = pointerId;
    for (const c of this.cards) {
      c.pressed = hitRect(x, y, c.rect, 10);
    }
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    for (const c of this.cards) {
      c.pressed = hitRect(x, y, c.rect, 10);
    }
  }

  public onPointerUp(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;

    let chosen: SuaraCard | null = null;
    for (const c of this.cards) {
      if (hitRect(x, y, c.rect, 10)) {
        chosen = c;
      }
      c.pressed = false;
    }

    if (!chosen || this.locked) return;
    this.handleCardSelection(chosen);
  }

  private handleCardSelection(card: SuaraCard): void {
    const def = SUARA_DEFS[card.kind];
    this.idleTimer = 0;

    if (card.kind === this.currentRound.target) {
      // Correct sound owner!
      this.locked = true;
      this.hintActive = false;
      this.clearPending();
      this.subPhase = 'celebrating_hit';
      card.celebrateT = 3.8;
      card.soundWaveT = 1.6;
      card.badgeText = def.onomatopoeia;
      card.badgeTimer = 3.8;
      const usePersonalName = getDeviceSpeechEnabled() && this.roundIndex % 2 === 1;
      const winLine = usePersonalName
        ? `${def.label}! Hebat, ${getChildName()}!`
        : def.winText;
      this.bannerText = winLine;
      this.promptPulseT = 0.6;

      // 1. Card answers with its own sound immediately (do not cut off active speech)
      this.audio.playSoundEffect(def.sfxKey, { volume: 1.0 });

      const cx = card.rect.x + card.rect.w / 2;
      const cy = card.rect.y + card.rect.h / 2;
      this.callbacks.onReward(cx, cy, def.accentColor);

      // 2. Voice says "[Nama]! Hebat!" (or personalized with child's name)
      this.schedule(0.95, () => {
        this.audio.playSfx('sfx_star', { volume: 0.75 });
        this.audio.playPersonalizedVoice(def.winVoiceKey, winLine, usePersonalName);
      });

      // 3. Brief warm pause (~1.8s) inviting the child to imitate the sound
      this.schedule(2.45, () => {
        this.subPhase = 'imitate';
        this.bannerText = `Ayo tirukan: ${def.onomatopoeia}`;
        this.promptPulseT = 0.55;
        card.soundWaveT = 1.5;
        this.advanceTimer = 1.85;
      });
    } else {
      // Other card: NEVER punish! Play its own sound, name it calmly, then replay the target sound.
      this.clearPending();
      this.subPhase = 'feedback_other';
      this.otherTaps += 1;
      card.bounceT = 0.65;
      card.soundWaveT = 1.15;
      card.badgeText = `${def.label} — ${def.onomatopoeia}`;
      card.badgeTimer = 2.2;
      this.bannerText = def.nameText;

      this.audio.playSoundEffect(def.sfxKey, { volume: 0.95 });

      // Name the tapped card calmly ("Anjing.")
      this.schedule(0.88, () => {
        if (this.locked) return;
        this.audio.playVoice(def.nameVoiceKey, def.nameText);
      });

      // Then replay "Dengar!" + the target sound so the child can listen again
      this.schedule(2.05, () => {
        if (this.locked) return;
        if (this.otherTaps >= 2) {
          this.hintActive = true;
        }
        this.playListenPrompt();
      });
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }
    if (this.soundWaveT > 0) {
      this.soundWaveT = Math.max(0, this.soundWaveT - dt);
    }

    // Tick scheduled audio/cue steps deterministically (works with window.game.sim())
    for (let i = this.pendingSteps.length - 1; i >= 0; i--) {
      const step = this.pendingSteps[i];
      step.delay -= dt;
      if (step.delay <= 0) {
        this.pendingSteps.splice(i, 1);
        step.action();
      }
    }

    for (const c of this.cards) {
      if (c.bounceT > 0) c.bounceT = Math.max(0, c.bounceT - dt);
      if (c.soundWaveT > 0) c.soundWaveT = Math.max(0, c.soundWaveT - dt);
      if (c.celebrateT > 0) c.celebrateT = Math.max(0, c.celebrateT - dt);
      if (c.badgeTimer > 0) c.badgeTimer = Math.max(0, c.badgeTimer - dt);
    }

    if (!this.locked && this.subPhase === 'listening') {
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
              this.currentRound.offscreenPrompt || SUARA_OFFSCREEN_PROMPT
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
    const isPlayingSound = this.soundWaveT > 0;
    const pulse =
      this.promptPulseT > 0
        ? 1 + Math.sin(this.promptPulseT * Math.PI * 4) * 0.028
        : isPlayingSound
        ? 1 + Math.sin(time * 8) * 0.015
        : 1;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);
    const hw = r.w / 2;
    const hh = r.h / 2;

    // Soft shadow
    drawRoundRect(ctx, -hw, -hh + 5, r.w, r.h, 26);
    ctx.fillStyle = 'rgba(111, 76, 224, 0.16)';
    ctx.fill();

    // Warm cream banner with lavender border
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, 26);
    ctx.fillStyle =
      this.subPhase === 'imitate'
        ? '#FFF9E2'
        : this.subPhase === 'celebrating_hit'
        ? '#EDFAF3'
        : 'rgba(255, 253, 245, 0.96)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle =
      this.subPhase === 'imitate'
        ? '#F4A926'
        : this.subPhase === 'celebrating_hit'
        ? '#52C488'
        : '#B197FC';
    ctx.stroke();

    // Replay Speaker Button Circle on left
    const spkR = compact ? 18 : 23;
    const spkX = -hw + spkR + (compact ? 12 : 16);

    if (isPlayingSound || this.promptPulseT > 0) {
      const ripple = (time * 2.4) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - ripple) * 0.65;
      ctx.strokeStyle = '#9775FA';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(spkX, 0, spkR + 4 + ripple * 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(spkX, 0, spkR, 0, Math.PI * 2);
    ctx.fillStyle = '#EFE8FF';
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#9775FA';
    ctx.stroke();

    // Speaker icon inside circle
    const s = spkR * 0.44;
    ctx.fillStyle = '#5B3FA8';
    ctx.beginPath();
    ctx.moveTo(spkX - s * 0.9, -s * 0.45);
    ctx.lineTo(spkX - s * 0.3, -s * 0.45);
    ctx.lineTo(spkX + s * 0.25, -s * 0.9);
    ctx.lineTo(spkX + s * 0.25, s * 0.9);
    ctx.lineTo(spkX - s * 0.3, s * 0.45);
    ctx.lineTo(spkX - s * 0.9, s * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#5B3FA8';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.55, -0.68, 0.68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(spkX + s * 0.32, 0, s * 0.92, -0.68, 0.68);
    ctx.stroke();

    // Mini Tarsi listening badge on right side of banner
    const tarsiR = compact ? 18 : 23;
    const tarsiX = hw - tarsiR - (compact ? 12 : 16);
    if (this.tarsiListenImg.complete && this.tarsiListenImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(tarsiX, 0, tarsiR, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF7E2';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#F7C97E';
      ctx.stroke();
      ctx.clip();
      const imgS = tarsiR * 2.15;
      ctx.drawImage(this.tarsiListenImg, tarsiX - imgS / 2, -imgS / 2 + 2, imgS, imgS);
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
    card: SuaraCard,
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

    let scale = card.pressed ? 0.95 : 1;
    let offsetY = 0;
    let rot = 0;

    if (card.celebrateT > 0) {
      offsetY = -Math.abs(Math.sin(time * 9)) * 12;
      scale = 1.04 + Math.sin(time * 8) * 0.02;
    } else if (card.bounceT > 0) {
      const p = card.bounceT / 0.65;
      offsetY = -Math.sin(p * Math.PI) * 10;
      rot = Math.sin(p * Math.PI * 3) * 0.05;
    } else if (showHint) {
      scale = 1 + Math.sin(time * 5) * 0.03;
    }

    ctx.save();
    ctx.translate(cx, cy + offsetY);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    // Gentle golden halo for target when hint is active or when celebrating
    if (showHint || card.celebrateT > 0) {
      const glow = 0.55 + Math.sin(time * 6) * 0.25;
      ctx.save();
      ctx.globalAlpha = glow;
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
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();

    // Subject illustration inside frame (slightly enlarged & nudged up to optically center bottom-anchored sprites)
    const img = this.subjectImgs[card.kind];
    if (img && img.complete && img.naturalWidth > 0) {
      const imgSize = Math.min(photoW * 0.96, photoH * 1.04);
      const bob =
        card.celebrateT > 0
          ? -Math.abs(Math.sin(time * 10)) * 5
          : Math.sin(time * 2.4 + cx * 0.01) * 2.5;
      ctx.drawImage(
        img,
        -imgSize / 2,
        photoY + (photoH - imgSize) / 2 - imgSize * 0.07 + bob,
        imgSize,
        imgSize
      );
    }

    // Animated sound waves around the picture when it speaks!
    if (card.soundWaveT > 0) {
      ctx.save();
      ctx.strokeStyle = card.accentColor;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      const wavePhase = (time * 3.5) % 1;
      const baseR = Math.min(photoW, photoH) * 0.34;
      const wy = photoY + photoH * 0.45;
      ctx.globalAlpha = Math.max(0.2, 1 - wavePhase);
      ctx.beginPath();
      ctx.arc(0, wy, baseR + wavePhase * 22, -0.55, 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, wy, baseR + wavePhase * 22, Math.PI - 0.55, Math.PI + 0.55);
      ctx.stroke();
      ctx.restore();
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

    // Floating onomatopoeia / name speech badge at top of card when tapped
    if (card.badgeTimer > 0 && card.badgeText) {
      const alpha = Math.min(1, card.badgeTimer * 2.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      const bFont = Math.min(19, Math.max(14, r.w * 0.085));
      ctx.font = `400 ${bFont}px 'LilitaOne', sans-serif`;
      const bw = Math.min(r.w - 16, ctx.measureText(card.badgeText).width + 26);
      const bh = bFont + 14;
      const by = -hh - bh * 0.35;

      drawRoundRect(ctx, -bw / 2, by, bw, bh, bh / 2);
      ctx.fillStyle = card.celebrateT > 0 ? '#FFD166' : '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = card.accentColor;
      ctx.stroke();

      ctx.fillStyle = '#4A321F';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(card.badgeText, 0, by + bh / 2 + 1, bw - 14);
      ctx.restore();
    }

    // Little golden star corner badge when celebrated
    if (card.celebrateT > 0) {
      drawStar(ctx, hw - 22, -hh + 22, 16, 7.5, time * 1.4);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
    }

    ctx.restore();
  }
}
