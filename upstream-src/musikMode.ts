import type { GameAudio } from './audio';
import {
  MUSIK_INSTRUMENTS,
  MUSIK_INSTRUMENT_SVGS,
} from './musikData';
import { MusikSynth } from './musikSynth';
import type {
  MusikInstrumentKind,
  MusikStateSnapshot,
  Rect,
} from './types';

interface InstrumentCard {
  kind: MusikInstrumentKind;
  label: string;
  soundWord: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  rect: Rect;
  bounceT: number;
  glowT: number;
  rippleT: number;
  badgeTimer: number;
}

interface FloatingNote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  symbol: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  wobblePhase: number;
}

export interface MusikCallbacks {
  onTapSparkle: (x: number, y: number, color: string) => void;
}

const DANCE_COLS = 8;
const DANCE_FRAME_W = 512;
const DANCE_FRAME_H = 512;
const DANCE_START_FRAME = 4;
const DANCE_END_FRAME = 21;
const DANCE_FPS = 12;

const NOTE_SYMBOLS = ['♪', '♫', '♩'];
const BEAT_STEP_SEC = 60 / 108 / 2; // 108 BPM eighth-note pulse (~0.278s)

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

export class MusikMode {
  private audio: GameAudio;
  private synth: MusikSynth;
  private callbacks: MusikCallbacks;

  private tarsiPickerImg: HTMLImageElement;
  private tarsiDanceImg: HTMLImageElement;
  private instrumentImgs: Record<MusikInstrumentKind, HTMLImageElement>;

  private cards: InstrumentCard[] = [];
  private notes: FloatingNote[] = [];

  private promptRect: Rect = { x: 0, y: 0, w: 340, h: 64 };
  private beatBtnRect: Rect = { x: 0, y: 0, w: 120, h: 48 };
  private stageRect: Rect = { x: 0, y: 0, w: 220, h: 240 };

  private totalTaps = 0;
  private lastInstrument: MusikInstrumentKind | null = null;
  private bannerText = 'Ketuk alat musiknya!';
  private bannerResetTimer = 0;
  private promptPulseT = 0;

  // Tarsi groove & rhythm animation
  private grooveT = 0;
  private danceClock = 0;
  private tarsiBounceT = 0;

  // Optional gentle background beat
  private beatEnabled = false;
  private beatAccum = 0;
  private beatStep = 0;
  private beatPulseT = 0;

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(
    audio: GameAudio,
    tarsiDanceImg: HTMLImageElement,
    callbacks: MusikCallbacks
  ) {
    this.audio = audio;
    this.synth = new MusikSynth(audio);
    this.tarsiDanceImg = tarsiDanceImg;
    this.callbacks = callbacks;

    this.tarsiPickerImg = this.loadImage('assets/sprites/tarsi_musik_picker.png');
    this.instrumentImgs = {
      kendang: this.loadImage(MUSIK_INSTRUMENT_SVGS.kendang),
      xilofon: this.loadImage(MUSIK_INSTRUMENT_SVGS.xilofon),
      gitar: this.loadImage(MUSIK_INSTRUMENT_SVGS.gitar),
      piano: this.loadImage(MUSIK_INSTRUMENT_SVGS.piano),
      marakas: this.loadImage(MUSIK_INSTRUMENT_SVGS.marakas),
      tamborin: this.loadImage(MUSIK_INSTRUMENT_SVGS.tamborin),
    };

    this.cards = MUSIK_INSTRUMENTS.map((def) => ({
      kind: def.kind,
      label: def.label,
      soundWord: def.soundWord,
      accentColor: def.accentColor,
      borderColor: def.borderColor,
      bgTint: def.bgTint,
      rect: { x: 0, y: 0, w: 180, h: 160 },
      bounceT: 0,
      glowT: 0,
      rippleT: 0,
      badgeTimer: 0,
    }));
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  public getPickerMascotImage(): HTMLImageElement {
    return this.tarsiPickerImg;
  }

  public getTotalTaps(): number {
    return this.totalTaps;
  }

  public setTotalTaps(count: number): void {
    this.totalTaps = Math.max(0, Math.floor(count));
  }

  public getState(): MusikStateSnapshot {
    return {
      totalTaps: this.totalTaps,
      lastInstrument: this.lastInstrument,
      beatEnabled: this.beatEnabled,
      promptText: this.bannerText,
    };
  }

  public clearPending(): void {
    this.beatAccum = 0;
    this.notes = [];
  }

  public startSession(playIntro = true): void {
    this.lastInstrument = null;
    this.bannerText = 'Ketuk alat musiknya!';
    this.bannerResetTimer = 0;
    this.promptPulseT = 0.6;
    this.grooveT = 0;
    this.tarsiBounceT = 0;
    this.beatAccum = 0;
    this.beatStep = 0;
    this.notes = [];
    for (const c of this.cards) {
      c.bounceT = 0;
      c.glowT = 0;
      c.rippleT = 0;
      c.badgeTimer = 0;
    }
    this.layoutElements();
    this.audio.setMusikBeatDucking(this.beatEnabled);

    if (playIntro) {
      this.speakIntroPrompt();
    }
  }

  public speakIntroPrompt(): void {
    this.promptPulseT = 0.55;
    this.bannerText = 'Ketuk alat musiknya!';
    this.bannerResetTimer = 0;
    this.audio.playVoice('vo_musik_intro', 'Ayo main musik bersama! Ketuk alat musiknya!');
  }

  public toggleBeat(): void {
    this.beatEnabled = !this.beatEnabled;
    this.beatAccum = 0;
    this.beatStep = 0;
    this.audio.setMusikBeatDucking(this.beatEnabled);
    this.audio.playSfx('sfx_click');
    if (this.beatEnabled) {
      this.synth.playBeatStep(0);
      this.beatStep = 1;
      this.beatPulseT = 0.25;
      this.grooveT = Math.max(this.grooveT, 0.8);
    }
  }

  public triggerInstrument(kind: MusikInstrumentKind): void {
    const card = this.cards.find((c) => c.kind === kind);
    if (!card) return;
    this.playCard(card);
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
    const sidePad = compact ? 16 : Math.max(24, w * 0.04);

    // Top banner row: Prompt pill + Beat toggle pill
    const bannerH = compact ? 48 : 62;
    const bannerY = this.hudBottom + (compact ? 2 : 6);
    const beatW = compact ? 108 : 142;
    const gapBanner = compact ? 8 : 14;
    const maxTotalBannerW = Math.min(w - sidePad * 2, compact ? 520 : 660);
    const promptW = Math.max(160, maxTotalBannerW - beatW - gapBanner);
    const bannerStartX = (w - (promptW + gapBanner + beatW)) / 2;

    this.promptRect = {
      x: bannerStartX,
      y: bannerY,
      w: promptW,
      h: bannerH,
    };
    this.beatBtnRect = {
      x: bannerStartX + promptW + gapBanner,
      y: bannerY,
      w: beatW,
      h: bannerH,
    };

    const contentTop = bannerY + bannerH + (compact ? 10 : 18);
    const bottomPad = compact ? 18 : 24;
    const availH = Math.max(160, h - contentTop - bottomPad);
    const availW = Math.max(280, w - sidePad * 2);

    if (this.isPortrait) {
      // Portrait: Tarsi groove stage on top, 2x3 instrument grid below
      const stageH = Math.min(200, Math.max(88, availH * 0.26));
      const stageW = Math.min(availW, 420);
      this.stageRect = {
        x: (w - stageW) / 2,
        y: contentTop,
        w: stageW,
        h: stageH,
      };

      const gridGapTop = compact ? 10 : 12;
      const gridTop = this.stageRect.y + stageH + gridGapTop;
      const gridAvailH = Math.max(120, h - gridTop - bottomPad);
      const gapX = 12;
      const gapY = compact ? 10 : 12;
      const cols = 2;
      const rows = 3;
      const cardW = Math.min(220, (availW - gapX) / cols);
      const maxFitCardH = Math.max(48, (gridAvailH - gapY * (rows - 1)) / rows);
      const cardH = Math.min(170, maxFitCardH);
      const totalW = cardW * cols + gapX;
      const totalH = cardH * rows + gapY * (rows - 1);
      const startX = (w - totalW) / 2;
      const startY = gridTop + Math.max(0, (gridAvailH - totalH) / 2);

      this.cards.forEach((c, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        c.rect = {
          x: startX + col * (cardW + gapX),
          y: startY + row * (cardH + gapY),
          w: cardW,
          h: cardH,
        };
      });
    } else {
      // Landscape: Tarsi groove stage on the left, 3x2 instrument grid on the right
      const stageColW = Math.min(270, Math.max(145, availW * 0.26));
      const gapCol = compact ? 12 : 22;
      const gridAvailW = Math.max(220, availW - stageColW - gapCol);
      const cols = 3;
      const rows = 2;
      const gapX = compact ? 10 : 18;
      const gapY = compact ? 10 : 18;
      const cardW = Math.min(250, (gridAvailW - gapX * (cols - 1)) / cols);
      const maxFitCardH = Math.max(54, (availH - gapY * (rows - 1)) / rows);
      const cardH = Math.min(235, maxFitCardH);
      const gridW = cardW * cols + gapX * (cols - 1);
      const gridH = cardH * rows + gapY * (rows - 1);

      const groupW = stageColW + gapCol + gridW;
      const groupStartX = (w - groupW) / 2;
      const gridStartY = contentTop + Math.max(0, (availH - gridH) / 2);

      this.stageRect = {
        x: groupStartX,
        y: gridStartY,
        w: stageColW,
        h: gridH,
      };

      const gridStartX = groupStartX + stageColW + gapCol;
      this.cards.forEach((c, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        c.rect = {
          x: gridStartX + col * (cardW + gapX),
          y: gridStartY + row * (cardH + gapY),
          w: cardW,
          h: cardH,
        };
      });
    }
  }

  public onPointerDown(_pointerId: number, x: number, y: number): void {
    // Beat toggle button
    if (hitRect(x, y, this.beatBtnRect, 8)) {
      this.toggleBeat();
      return;
    }

    // Prompt banner replays invitation
    if (hitRect(x, y, this.promptRect, 8)) {
      this.audio.playSfx('sfx_click');
      this.speakIntroPrompt();
      return;
    }

    // Direct multi-touch-friendly instrument tap:
    // 1. Check exact card bounds first so padding from upper row never steals taps from lower row
    for (const card of this.cards) {
      if (hitRect(x, y, card.rect, 0)) {
        this.playCard(card);
        return;
      }
    }

    // 2. Generous toddler-friendly margin fallback: pick nearest matching card
    let bestCard: InstrumentCard | null = null;
    let bestDist = Infinity;
    for (const card of this.cards) {
      if (hitRect(x, y, card.rect, 10)) {
        const cx = card.rect.x + card.rect.w / 2;
        const cy = card.rect.y + card.rect.h / 2;
        const d = Math.hypot(x - cx, y - cy);
        if (d < bestDist) {
          bestDist = d;
          bestCard = card;
        }
      }
    }
    if (bestCard) {
      this.playCard(bestCard);
      return;
    }

    // Tapping Tarsi directly makes Tarsi giggle & dance!
    if (hitRect(x, y, this.stageRect, 6)) {
      this.grooveT = Math.max(this.grooveT, 1.35);
      this.tarsiBounceT = 0.45;
      this.audio.playSoundEffect('sfx_tubuh_giggle', { volume: 0.85 });
      const cx = this.stageRect.x + this.stageRect.w / 2;
      const cy = this.stageRect.y + this.stageRect.h * 0.42;
      this.spawnNotes(cx, cy, '#FFD166', 4);
      this.callbacks.onTapSparkle(cx, cy, '#FFD166');
    }
  }

  public onPointerMove(_pointerId: number, _x: number, _y: number): void {
    // Immediate tap-on-down feels snappiest for musical instruments
  }

  public onPointerUp(_pointerId: number, _x: number, _y: number): void {
    // No release locking needed for free-play band
  }

  private playCard(card: InstrumentCard): void {
    // Trigger visual feedback first so an audio error can never suppress animations or effects
    card.bounceT = 0.48;
    card.glowT = 0.72;
    card.rippleT = 0.8;
    card.badgeTimer = 1.1;

    this.lastInstrument = card.kind;
    this.bannerText = `${card.label}! ${card.soundWord}`;
    this.bannerResetTimer = 1.6;
    this.promptPulseT = 0.35;

    // Make Tarsi groove happily to every single tap!
    this.grooveT = 1.65;
    this.tarsiBounceT = 0.38;

    const cx = card.rect.x + card.rect.w / 2;
    const cy = card.rect.y + card.rect.h * 0.45;
    this.spawnNotes(cx, cy, card.accentColor, 3);

    const tarsiX = this.stageRect.x + this.stageRect.w / 2;
    const tarsiY = this.stageRect.y + this.stageRect.h * 0.32;
    this.spawnNotes(tarsiX, tarsiY, card.accentColor, 2);

    this.callbacks.onTapSparkle(cx, cy, card.accentColor);

    this.totalTaps += 1;

    try {
      this.synth.playInstrument(card.kind);
    } catch {
      // Never allow audio scheduling errors to interrupt gameplay
    }
  }

  private spawnNotes(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      this.notes.push({
        x: x + (Math.random() - 0.5) * 44,
        y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 55,
        vy: -75 - Math.random() * 65,
        symbol: NOTE_SYMBOLS[Math.floor(Math.random() * NOTE_SYMBOLS.length)],
        color: i % 2 === 0 ? color : '#FFD166',
        size: 20 + Math.random() * 12,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.35,
        wobblePhase: Math.random() * Math.PI * 2,
      });
    }
    if (this.notes.length > 48) {
      this.notes.splice(0, this.notes.length - 48);
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }
    if (this.bannerResetTimer > 0) {
      this.bannerResetTimer -= dt;
      if (this.bannerResetTimer <= 0) {
        this.bannerResetTimer = 0;
        this.bannerText = 'Ketuk alat musiknya!';
      }
    }
    if (this.grooveT > 0) {
      this.grooveT = Math.max(0, this.grooveT - dt);
      this.danceClock += dt;
    } else if (this.beatEnabled) {
      this.danceClock += dt * 0.65;
    }
    if (this.tarsiBounceT > 0) {
      this.tarsiBounceT = Math.max(0, this.tarsiBounceT - dt);
    }
    if (this.beatPulseT > 0) {
      this.beatPulseT = Math.max(0, this.beatPulseT - dt);
    }

    // Optional gentle background rhythm beat
    if (this.beatEnabled) {
      this.beatAccum += dt;
      if (this.beatAccum >= BEAT_STEP_SEC) {
        this.beatAccum -= BEAT_STEP_SEC;
        this.synth.playBeatStep(this.beatStep);
        if (this.beatStep % 2 === 0) {
          this.beatPulseT = 0.22;
        }
        this.beatStep = (this.beatStep + 1) % 4;
      }
    }

    for (const c of this.cards) {
      if (c.bounceT > 0) c.bounceT = Math.max(0, c.bounceT - dt);
      if (c.glowT > 0) c.glowT = Math.max(0, c.glowT - dt);
      if (c.rippleT > 0) c.rippleT = Math.max(0, c.rippleT - dt);
      if (c.badgeTimer > 0) c.badgeTimer = Math.max(0, c.badgeTimer - dt);
    }

    for (let i = this.notes.length - 1; i >= 0; i--) {
      const n = this.notes[i];
      n.life += dt;
      if (n.life >= n.maxLife) {
        this.notes.splice(i, 1);
        continue;
      }
      n.x += (n.vx + Math.sin(n.life * 6 + n.wobblePhase) * 26) * dt;
      n.y += n.vy * dt;
      n.vy *= 0.985;
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawTopBanner(ctx, time);
    this.drawTarsiStage(ctx, time);
    for (const card of this.cards) {
      this.drawInstrumentCard(ctx, card, time);
    }
    this.drawFloatingNotes(ctx);
  }

  private drawTopBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const compact = this.isCompactPhone;
    const pulse =
      this.promptPulseT > 0
        ? 1 + Math.sin(this.promptPulseT * Math.PI * 5) * 0.025
        : 1;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);
    const hw = r.w / 2;
    const hh = r.h / 2;

    // Soft shadow
    drawRoundRect(ctx, -hw, -hh + 4, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(232, 106, 51, 0.18)';
    ctx.fill();

    // Banner pill
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(255, 253, 245, 0.96)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#FF9F43';
    ctx.stroke();

    // Music icon badge on left
    const iconR = compact ? 15 : 20;
    const iconX = -hw + iconR + (compact ? 10 : 14);
    ctx.beginPath();
    ctx.arc(iconX, 0, iconR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF2D6';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#FF9F43';
    ctx.stroke();

    ctx.font = `400 ${compact ? 18 : 22}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#E86A33';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('♫', iconX, 1);

    // Banner text
    const textLeft = iconX + iconR + 8;
    const textW = Math.max(80, hw - textLeft - 14);
    const fontSize = compact ? 18 : 26;
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.fillText(this.bannerText, textLeft + textW / 2, 1, textW);
    ctx.restore();

    // Beat toggle button ("Ketukan")
    const br = this.beatBtnRect;
    const beatScale =
      this.beatPulseT > 0 ? 1 + Math.sin((this.beatPulseT / 0.22) * Math.PI) * 0.06 : 1;
    ctx.save();
    ctx.translate(br.x + br.w / 2, br.y + br.h / 2);
    ctx.scale(beatScale, beatScale);
    const bhw = br.w / 2;
    const bhh = br.h / 2;

    drawRoundRect(ctx, -bhw, -bhh + 4, br.w, br.h, br.h / 2);
    ctx.fillStyle = this.beatEnabled ? '#2B9348' : '#D4C1A5';
    ctx.fill();

    drawRoundRect(ctx, -bhw, -bhh, br.w, br.h, br.h / 2);
    ctx.fillStyle = this.beatEnabled ? '#52C488' : '#FFFDF5';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = this.beatEnabled ? '#FFFFFF' : '#E5BE8A';
    ctx.stroke();

    const beatFont = compact ? 14 : 18;
    ctx.font = `400 ${beatFont}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = this.beatEnabled ? '#FFFFFF' : '#6B4E31';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const noteAnim = this.beatEnabled ? (Math.sin(time * 8) > 0 ? '♪ ' : '♫ ') : '♪ ';
    ctx.fillText(`${noteAnim}Irama`, 0, 1, br.w - 16);
    ctx.restore();
  }

  private drawTarsiStage(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.stageRect;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const radius = Math.min(34, r.w * 0.14);

    ctx.save();
    // Stage card shadow
    drawRoundRect(ctx, r.x, r.y + 7, r.w, r.h, radius);
    ctx.fillStyle = 'rgba(217, 152, 56, 0.26)';
    ctx.fill();

    // Warm sunlit music stage backdrop
    drawRoundRect(ctx, r.x, r.y, r.w, r.h, radius);
    ctx.fillStyle = 'rgba(255, 250, 234, 0.94)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#F7C97E';
    ctx.stroke();

    // Spotlight floor mat
    const isGrooving = this.grooveT > 0 || this.beatEnabled;
    const matY = this.isPortrait ? r.y + r.h * 0.78 : r.y + r.h * 0.76;
    const matRx = Math.min(r.w * 0.36, 95);
    const matRy = Math.min(r.h * 0.11, 22);
    ctx.beginPath();
    ctx.ellipse(cx, matY, matRx, matRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = isGrooving ? '#FFE5A3' : '#F6E5C1';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#F4A926';
    ctx.stroke();

    // Pulsing sound halo behind Tarsi when grooving
    if (this.grooveT > 0) {
      const pulse = 0.55 + Math.sin(time * 12) * 0.25;
      ctx.save();
      ctx.globalAlpha = pulse * Math.min(1, this.grooveT);
      ctx.beginPath();
      ctx.arc(cx, cy - r.h * 0.04, Math.min(r.w, r.h) * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.restore();
    }

    // Draw Tarsi (dancing 3D plush spritesheet when grooving, maraca picker pose when idle!)
    const tarsiAvailH = Math.max(80, r.h - 20);
    const tarsiSize = Math.min(r.w * 0.88, tarsiAvailH * 0.96, 250);
    const hop =
      this.tarsiBounceT > 0
        ? -Math.sin((this.tarsiBounceT / 0.38) * Math.PI) * 16
        : this.beatPulseT > 0
        ? -Math.sin((this.beatPulseT / 0.22) * Math.PI) * 8
        : Math.sin(time * 3.0) * 3;
    const sway = this.grooveT > 0 ? Math.sin(time * 11) * 0.07 : Math.sin(time * 2.2) * 0.025;
    const tarsiCenterY = r.y + r.h * 0.5 + hop;

    ctx.save();
    ctx.translate(cx, tarsiCenterY);
    ctx.rotate(sway);

    if (
      this.grooveT > 0 &&
      this.tarsiDanceImg.complete &&
      this.tarsiDanceImg.naturalWidth > 0
    ) {
      const totalLoopFrames = DANCE_END_FRAME - DANCE_START_FRAME + 1;
      const frameIdx =
        DANCE_START_FRAME + (Math.floor(this.danceClock * DANCE_FPS) % totalLoopFrames);
      const col = frameIdx % DANCE_COLS;
      const row = Math.floor(frameIdx / DANCE_COLS);
      ctx.drawImage(
        this.tarsiDanceImg,
        col * DANCE_FRAME_W,
        row * DANCE_FRAME_H,
        DANCE_FRAME_W,
        DANCE_FRAME_H,
        -tarsiSize / 2,
        -tarsiSize / 2,
        tarsiSize,
        tarsiSize
      );
    } else if (this.tarsiPickerImg.complete && this.tarsiPickerImg.naturalWidth > 0) {
      ctx.drawImage(
        this.tarsiPickerImg,
        -tarsiSize / 2,
        -tarsiSize / 2,
        tarsiSize,
        tarsiSize
      );
    } else if (this.tarsiDanceImg.complete && this.tarsiDanceImg.naturalWidth > 0) {
      const col = DANCE_START_FRAME % DANCE_COLS;
      const row = Math.floor(DANCE_START_FRAME / DANCE_COLS);
      ctx.drawImage(
        this.tarsiDanceImg,
        col * DANCE_FRAME_W,
        row * DANCE_FRAME_H,
        DANCE_FRAME_W,
        DANCE_FRAME_H,
        -tarsiSize / 2,
        -tarsiSize / 2,
        tarsiSize,
        tarsiSize
      );
    }
    ctx.restore();

    ctx.restore();
  }

  private drawInstrumentCard(
    ctx: CanvasRenderingContext2D,
    card: InstrumentCard,
    time: number
  ): void {
    const r = card.rect;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const hw = r.w / 2;
    const hh = r.h / 2;
    const radius = Math.min(30, r.w * 0.14);

    let scaleX = 1;
    let scaleY = 1;
    let offsetY = 0;
    let rot = 0;

    if (card.bounceT > 0) {
      const p = card.bounceT / 0.48;
      const bounce = Math.sin(p * Math.PI);
      scaleX = 1 + bounce * 0.085;
      scaleY = 1 - bounce * 0.055 + Math.sin(p * Math.PI * 2) * 0.04;
      offsetY = -bounce * 10;
      rot = Math.sin(p * Math.PI * 3) * 0.045;
    }

    ctx.save();
    ctx.translate(cx, cy + offsetY);
    ctx.rotate(rot);
    ctx.scale(scaleX, scaleY);

    // Bright glow halo when tapped
    if (card.glowT > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.75, card.glowT * 1.1);
      drawRoundRect(ctx, -hw - 7, -hh - 7, r.w + 14, r.h + 14, radius + 6);
      ctx.fillStyle = card.accentColor;
      ctx.fill();
      ctx.restore();
    }

    // Chunky 3D shadow
    drawRoundRect(ctx, -hw, -hh + 7, r.w, r.h, radius);
    ctx.fillStyle = card.borderColor;
    ctx.fill();

    // Card surface
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, radius);
    ctx.fillStyle = card.bgTint;
    ctx.fill();
    ctx.lineWidth = card.glowT > 0 ? 5 : 4;
    ctx.strokeStyle = card.glowT > 0 ? '#FFD166' : '#FFFFFF';
    ctx.stroke();

    // Inner bright art frame
    const pad = Math.max(8, Math.min(12, r.w * 0.055));
    const labelH = Math.max(26, Math.min(36, r.h * 0.22));
    const artH = Math.max(46, r.h - labelH - pad * 2.2);
    const artW = r.w - pad * 2;
    const artX = -hw + pad;
    const artY = -hh + pad;

    drawRoundRect(ctx, artX, artY, artW, artH, Math.max(12, radius - 10));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fill();

    // SVG instrument illustration
    const img = this.instrumentImgs[card.kind];
    if (img && img.complete && img.naturalWidth > 0) {
      const aspect = img.naturalWidth / img.naturalHeight;
      let dw = artW * 0.86;
      let dh = dw / aspect;
      if (dh > artH * 0.9) {
        dh = artH * 0.9;
        dw = dh * aspect;
      }
      const idleBob = Math.sin(time * 2.6 + cx * 0.012) * 2;
      ctx.drawImage(
        img,
        -dw / 2,
        artY + (artH - dh) / 2 + idleBob,
        dw,
        dh
      );
    }

    // Expanding sound ripple waves when tapped
    if (card.rippleT > 0) {
      const prog = 1 - card.rippleT / 0.8;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog) * 0.75;
      ctx.strokeStyle = card.accentColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, artY + artH / 2, Math.min(artW, artH) * 0.25 + prog * 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Instrument label pill at bottom
    const pillW = Math.min(r.w - pad * 2, 168);
    const pillH = Math.max(24, labelH - 4);
    const pillY = hh - pillH - pad * 0.65;

    drawRoundRect(ctx, -pillW / 2, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = card.glowT > 0 ? card.accentColor : '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = card.accentColor;
    ctx.stroke();

    const labelFont = Math.min(20, Math.max(14, pillH * 0.6));
    ctx.font = `400 ${labelFont}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = card.glowT > 0 ? '#FFFFFF' : '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.label, 0, pillY + pillH / 2 + 1, pillW - 14);

    // Cute pop-up sound word badge (e.g. "Dug!", "Ting!") when tapped
    if (card.badgeTimer > 0) {
      const alpha = Math.min(1, card.badgeTimer * 2.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      const bFont = Math.min(18, Math.max(13, r.w * 0.095));
      ctx.font = `400 ${bFont}px 'LilitaOne', sans-serif`;
      const tw = ctx.measureText(card.soundWord).width;
      const bw = tw + 22;
      const bh = bFont + 12;
      const by = -hh - bh * 0.35;
      drawRoundRect(ctx, -bw / 2, by, bw, bh, bh / 2);
      ctx.fillStyle = card.accentColor;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(card.soundWord, 0, by + bh / 2 + 1);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawFloatingNotes(ctx: CanvasRenderingContext2D): void {
    for (const n of this.notes) {
      if (n.y < 10) continue;
      const edgeFade = n.y < 36 ? Math.max(0, (n.y - 10) / 26) : 1;
      const alpha = Math.max(0, 1 - n.life / n.maxLife) * edgeFade;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `400 ${Math.round(n.size)}px 'LilitaOne', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(n.symbol, n.x, n.y);
      ctx.fillStyle = n.color;
      ctx.fillText(n.symbol, n.x, n.y);
      ctx.restore();
    }
  }
}
