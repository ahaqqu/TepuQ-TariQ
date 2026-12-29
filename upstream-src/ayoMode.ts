import type { GameAudio } from './audio';
import { getChildName, getDeviceSpeechEnabled, isDefaultChildName } from './childProfile';
import {
  AYO_ACTION_DEFS,
  AYO_CHEERS,
  AYO_OFFSCREEN_PROMPT,
  getAyoRoundConfig,
  getAyoSetBounds,
} from './ayoData';
import { drawStar } from './shapes';
import type {
  AyoActionKind,
  AyoRoundConfig,
  AyoStateSnapshot,
  Rect,
} from './types';

interface AyoChoiceCard {
  kind: AyoActionKind;
  label: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  rect: Rect;
  pressed: boolean;
}

export interface AyoCallbacks {
  onStarTap: (x: number, y: number, color: string) => void;
  onMilestoneComplete: (offscreenPrompt: string) => void;
}

const DANCE_COLS = 8;
const DANCE_FRAME_W = 512;
const DANCE_FRAME_H = 512;
const DANCE_START_FRAME = 4;
const DANCE_END_FRAME = 21;
const DANCE_FPS = 10;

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

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !current) {
      current = test;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export class AyoMode {
  private audio: GameAudio;
  private callbacks: AyoCallbacks;

  private actionImgs: Record<AyoActionKind, HTMLImageElement>;
  private mascotDanceImg: HTMLImageElement;

  private roundIndex = 0;
  private currentRound: AyoRoundConfig = getAyoRoundConfig(0);
  private subPhase: 'choose' | 'demo' | 'cheering' = 'demo';
  private activeActions: AyoActionKind[] = ['tepuk'];
  private activePromptText = 'Tepuk tangan!';
  private activePromptVoiceKey = 'vo_ayo_tepuk';

  private promptRect: Rect = { x: 0, y: 0, w: 320, h: 68 };
  private stageRect: Rect = { x: 0, y: 0, w: 320, h: 320 };
  private starBtnRect: Rect = { x: 0, y: 0, w: 180, h: 180 };
  private choiceCards: AyoChoiceCard[] = [];

  private activePointerId: number | null = null;
  private starPressed = false;
  private promptPulseT = 0;
  private demoElapsed = 0;
  private cheerTimer = 0;
  private cheerText = 'Hebat sekali!';
  private cheerCounter = 0;

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(
    audio: GameAudio,
    mascotDanceImg: HTMLImageElement,
    callbacks: AyoCallbacks
  ) {
    this.audio = audio;
    this.mascotDanceImg = mascotDanceImg;
    this.callbacks = callbacks;

    this.actionImgs = {
      tepuk: this.loadImage(AYO_ACTION_DEFS.tepuk.spritePath),
      lambai: this.loadImage(AYO_ACTION_DEFS.lambai.spritePath),
      angkat: this.loadImage(AYO_ACTION_DEFS.angkat.spritePath),
      lutut: this.loadImage(AYO_ACTION_DEFS.lutut.spritePath),
      kepala: this.loadImage(AYO_ACTION_DEFS.kepala.spritePath),
      jalan: this.loadImage(AYO_ACTION_DEFS.jalan.spritePath),
      lompat: this.loadImage(AYO_ACTION_DEFS.lompat.spritePath),
    };
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  public getActionImage(kind: AyoActionKind): HTMLImageElement {
    return this.actionImgs[kind];
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getState(): AyoStateSnapshot {
    const bounds = getAyoSetBounds(this.roundIndex);
    return {
      roundIndex: this.roundIndex,
      stage: this.currentRound.stage,
      mode: this.currentRound.mode,
      subPhase: this.subPhase,
      activeActions: [...this.activeActions],
      promptText: this.activePromptText,
      completedInSet: bounds.posInSet,
      totalInSet: bounds.totalInSet,
    };
  }

  public getProgressInSet(): { completed: number; total: number } {
    const bounds = getAyoSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.subPhase === 'cheering' ? 1 : 0),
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

  public loadRound(index: number, speakPrompt = true): void {
    this.roundIndex = Math.max(0, Math.floor(index));
    this.currentRound = getAyoRoundConfig(this.roundIndex);
    this.activePointerId = null;
    this.starPressed = false;
    this.demoElapsed = 0;
    this.cheerTimer = 0;
    this.promptPulseT = 0.45;
    this.choiceCards = [];

    if (this.currentRound.mode === 'choose' && this.currentRound.choices) {
      this.subPhase = 'choose';
      this.activeActions = [];
      this.activePromptText = this.currentRound.promptText;
      this.activePromptVoiceKey = this.currentRound.promptVoiceKey;
      this.choiceCards = this.currentRound.choices.map((kind) => {
        const def = AYO_ACTION_DEFS[kind];
        return {
          kind,
          label: def.label,
          accentColor: def.accentColor,
          borderColor: def.borderColor,
          bgTint: def.bgTint,
          rect: { x: 0, y: 0, w: 180, h: 200 },
          pressed: false,
        };
      });
    } else {
      this.subPhase = 'demo';
      this.activeActions = [...this.currentRound.actions];
      this.activePromptText = this.currentRound.promptText;
      this.activePromptVoiceKey = this.currentRound.promptVoiceKey;
    }

    this.layoutElements();

    if (speakPrompt) {
      this.speakCurrentPrompt();
    }
  }

  public nextRound(): void {
    this.loadRound(this.roundIndex + 1, true);
  }

  public speakCurrentPrompt(): void {
    this.promptPulseT = 0.5;
    this.audio.playVoice(this.activePromptVoiceKey, this.activePromptText);
  }

  public triggerStarSuccess(): void {
    if (this.subPhase !== 'demo') return;

    this.subPhase = 'cheering';
    this.starPressed = false;
    this.activePointerId = null;
    this.cheerTimer = 2.15;

    const cheer = AYO_CHEERS[this.cheerCounter % AYO_CHEERS.length];
    this.cheerCounter += 1;
    const childName = getChildName();
    const useDeviceSpeech = getDeviceSpeechEnabled();

    const cx = this.starBtnRect.x + this.starBtnRect.w / 2;
    const cy = this.starBtnRect.y + this.starBtnRect.h / 2;

    this.audio.playSfx('sfx_star');
    if (cheer.useName && !useDeviceSpeech) {
      this.cheerText = 'Asyik! Hebat sekali!';
      this.audio.playVoice(cheer.fallbackVoiceKey || 'vo_ayo_cheer_3', this.cheerText);
    } else if (cheer.useName && !isDefaultChildName()) {
      this.cheerText = cheer.text(childName);
      this.audio.playPersonalizedVoice(
        cheer.fallbackVoiceKey || 'vo_ayo_cheer_3',
        this.cheerText,
        true
      );
    } else {
      this.cheerText = cheer.text(childName);
      this.audio.playVoice(cheer.voiceKey, this.cheerText);
    }
    this.callbacks.onStarTap(cx, cy, '#FFD166');
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 16 : Math.max(24, w * 0.05);

    const isLongPrompt = this.activePromptText.length > 26;
    const promptH = compact ? (isLongPrompt ? 56 : 48) : isLongPrompt ? 78 : 66;
    const promptW = Math.min(w - sidePad * 2, isLongPrompt ? 740 : 540);
    const promptY = this.hudBottom + (compact ? 2 : 8);

    this.promptRect = {
      x: (w - promptW) / 2,
      y: promptY,
      w: promptW,
      h: promptH,
    };

    const contentTop = this.promptRect.y + this.promptRect.h + (compact ? 10 : 18);
    const bottomPad = compact ? 14 : 26;
    const availH = Math.max(150, h - contentTop - bottomPad);
    const availW = Math.max(260, w - sidePad * 2);

    // Stage + Giant Glowing Star button layout
    if (this.isPortrait && h > w * 1.15) {
      // Portrait: Tarsi spotlight on top, giant glowing star below
      const starAreaH = Math.min(220, Math.max(138, availH * 0.36));
      const stageH = Math.max(160, availH - starAreaH - 14);
      const stageW = Math.min(availW, 460);

      this.stageRect = {
        x: (w - stageW) / 2,
        y: contentTop,
        w: stageW,
        h: stageH,
      };

      const starSize = Math.min(185, Math.max(122, starAreaH * 0.88));
      this.starBtnRect = {
        x: (w - starSize) / 2,
        y: contentTop + stageH + 14 + (starAreaH - starSize) / 2,
        w: starSize,
        h: starSize,
      };
    } else {
      // Landscape: Big Tarsi demo stage on left-center, giant glowing star on right
      const gap = compact ? 18 : Math.min(48, w * 0.045);
      const starSize = Math.min(
        245,
        Math.max(compact ? 128 : 165, Math.min(availH * 0.72, availW * 0.32))
      );
      const stageW = Math.min(500, Math.max(200, availW - starSize - gap));
      const stageH = Math.min(420, availH);
      const totalW = stageW + gap + starSize;
      const startX = (w - totalW) / 2;

      this.stageRect = {
        x: startX,
        y: contentTop + (availH - stageH) / 2,
        w: stageW,
        h: stageH,
      };
      this.starBtnRect = {
        x: startX + stageW + gap,
        y: contentTop + (availH - starSize) / 2,
        w: starSize,
        h: starSize,
      };
    }

    // Choice cards layout (3 cards for Child's Choice rounds)
    if (this.choiceCards.length > 0) {
      if (this.isPortrait && w < 560) {
        const gap = 14;
        const rowH = Math.min(220, (availH - gap) / 2);
        const cardW = Math.min(210, (availW - gap) / 2);
        const totalTopW = cardW * 2 + gap;
        const topStartX = (w - totalTopW) / 2;
        const startY = contentTop + (availH - (rowH * 2 + gap)) / 2;

        this.choiceCards[0].rect = { x: topStartX, y: startY, w: cardW, h: rowH };
        if (this.choiceCards[1]) {
          this.choiceCards[1].rect = {
            x: topStartX + cardW + gap,
            y: startY,
            w: cardW,
            h: rowH,
          };
        }
        if (this.choiceCards[2]) {
          this.choiceCards[2].rect = {
            x: (w - cardW) / 2,
            y: startY + rowH + gap,
            w: cardW,
            h: rowH,
          };
        }
      } else {
        const gap = compact ? 14 : Math.min(28, w * 0.025);
        const maxCardW = Math.min(280, (availW - gap * 2) / 3);
        const cardH = Math.min(340, availH, maxCardW * 1.24);
        const cardW = Math.min(maxCardW, cardH * 1.02);
        const totalW = cardW * this.choiceCards.length + gap * (this.choiceCards.length - 1);
        const startX = (w - totalW) / 2;
        const startY = contentTop + (availH - cardH) / 2;
        this.choiceCards.forEach((c, i) => {
          c.rect = {
            x: startX + i * (cardW + gap),
            y: startY,
            w: cardW,
            h: cardH,
          };
        });
      }
    }
  }

  public onPointerDown(pointerId: number, x: number, y: number): void {
    // Tapping the prompt banner replays the voice instruction
    if (hitRect(x, y, this.promptRect, 8)) {
      this.audio.playSfx('sfx_click');
      this.speakCurrentPrompt();
      return;
    }

    if (this.subPhase === 'cheering') return;
    if (this.activePointerId !== null) return;

    if (this.subPhase === 'choose') {
      this.activePointerId = pointerId;
      for (const c of this.choiceCards) {
        c.pressed = hitRect(x, y, c.rect, 10);
      }
      return;
    }

    // Demo sub-phase: giant glowing star button (with generous hit padding)
    if (hitRect(x, y, this.starBtnRect, 18)) {
      this.activePointerId = pointerId;
      this.starPressed = true;
      return;
    }

    // Tapping Tarsi on stage replays the voice prompt warmly
    if (hitRect(x, y, this.stageRect, 4)) {
      this.audio.playSfx('sfx_click');
      this.speakCurrentPrompt();
    }
  }

  public onPointerMove(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;

    if (this.subPhase === 'choose') {
      for (const c of this.choiceCards) {
        c.pressed = hitRect(x, y, c.rect, 10);
      }
    } else if (this.subPhase === 'demo') {
      this.starPressed = hitRect(x, y, this.starBtnRect, 22);
    }
  }

  public onPointerUp(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;

    if (this.subPhase === 'choose') {
      let chosen: AyoChoiceCard | null = null;
      for (const c of this.choiceCards) {
        if (hitRect(x, y, c.rect, 10)) {
          chosen = c;
        }
        c.pressed = false;
      }
      if (chosen) {
        this.selectChildChoice(chosen.kind);
      }
      return;
    }

    if (this.subPhase === 'demo') {
      const hitStar = this.starPressed || hitRect(x, y, this.starBtnRect, 22);
      this.starPressed = false;
      if (hitStar) {
        // Lifting a finger on the giant glowing star celebrates participation!
        this.triggerStarSuccess();
      }
    }
  }

  private selectChildChoice(kind: AyoActionKind): void {
    const def = AYO_ACTION_DEFS[kind];
    this.audio.playSfx('sfx_click');
    this.subPhase = 'demo';
    this.activeActions = [kind];
    this.activePromptText = def.promptText;
    this.activePromptVoiceKey = def.voiceKey;
    this.demoElapsed = 0;
    this.layoutElements();
    this.speakCurrentPrompt();
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }

    if (this.subPhase === 'demo') {
      this.demoElapsed += dt;
    } else if (this.subPhase === 'cheering') {
      this.cheerTimer -= dt;
      if (this.cheerTimer <= 0) {
        if (this.audio.isSpeaking()) {
          this.cheerTimer = 0.01;
        } else {
          this.cheerTimer = 0;
          if (this.currentRound.isSetEnd) {
            this.callbacks.onMilestoneComplete(
              this.currentRound.offscreenPrompt || AYO_OFFSCREEN_PROMPT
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

    if (this.subPhase === 'choose') {
      for (const card of this.choiceCards) {
        this.drawChoiceCard(ctx, card, time);
      }
      return;
    }

    this.drawDemoStage(ctx, time);
    this.drawGiantStarButton(ctx, time);
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const compact = this.isCompactPhone;
    const pulse =
      this.promptPulseT > 0
        ? 1 + Math.sin(this.promptPulseT * Math.PI * 4) * 0.025
        : 1;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);
    const hw = r.w / 2;
    const hh = r.h / 2;

    // Soft shadow
    drawRoundRect(ctx, -hw, -hh + 5, r.w, r.h, 24);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.14)';
    ctx.fill();

    // Warm cream banner
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, 24);
    ctx.fillStyle = 'rgba(255, 253, 245, 0.96)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#8CCBF0';
    ctx.stroke();

    // Speaker replay circle on left
    const spkR = compact ? 16 : 20;
    const spkX = -hw + spkR + (compact ? 12 : 16);
    ctx.beginPath();
    ctx.arc(spkX, 0, spkR, 0, Math.PI * 2);
    ctx.fillStyle = '#D9F0FF';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#4EA8DE';
    ctx.stroke();

    const s = spkR * 0.44;
    ctx.fillStyle = '#3B4D61';
    ctx.beginPath();
    ctx.moveTo(spkX - s * 0.9, -s * 0.45);
    ctx.lineTo(spkX - s * 0.3, -s * 0.45);
    ctx.lineTo(spkX + s * 0.25, -s * 0.9);
    ctx.lineTo(spkX + s * 0.25, s * 0.9);
    ctx.lineTo(spkX - s * 0.3, s * 0.45);
    ctx.lineTo(spkX - s * 0.9, s * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#3B4D61';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spkX + s * 0.35, 0, s * 0.55, -0.65, 0.65);
    ctx.stroke();

    const leftEdge = spkX + spkR + 12;
    const rightEdge = hw - (compact ? 14 : 20);
    const textAreaW = Math.max(120, rightEdge - leftEdge);
    const textCenterX = leftEdge + textAreaW / 2;

    const isLong = this.activePromptText.length > 26;
    const fontSize = compact ? (isLong ? 16 : 20) : isLong ? 22 : 27;
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lines = wrapTextLines(ctx, this.activePromptText, textAreaW);
    const lineH = fontSize * 1.18;
    const startY = -((lines.length - 1) * lineH) / 2;
    lines.forEach((line, idx) => {
      ctx.fillText(line, textCenterX, startY + idx * lineH + 1, textAreaW);
    });

    if (this.promptPulseT > 0) {
      ctx.globalAlpha = Math.min(1, this.promptPulseT * 2);
      ctx.strokeStyle = '#4EA8DE';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(spkX, 0, spkR + 4 + Math.sin(time * 16) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawDemoStage(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.stageRect;
    const compact = this.isCompactPhone;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;

    ctx.save();

    // Soft sunny stage card
    drawRoundRect(ctx, r.x, r.y + 7, r.w, r.h, 34);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.14)';
    ctx.fill();

    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 34);
    ctx.fillStyle = 'rgba(255, 253, 245, 0.94)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Two-step sequence indicator pills at top of stage
    const isSequence = this.activeActions.length > 1;
    const stepDuration = 2.4;
    const currentStepIdx = isSequence
      ? Math.floor(this.demoElapsed / stepDuration) % this.activeActions.length
      : 0;
    const currentAction: AyoActionKind =
      this.activeActions[currentStepIdx] || 'tepuk';

    let topOffset = 10;
    if (isSequence && this.subPhase === 'demo') {
      const pillH = compact ? 28 : 34;
      const pillGap = 10;
      const pillW = Math.min(190, (r.w - 36 - pillGap) / 2);
      const totalPillW = pillW * 2 + pillGap;
      const px = cx - totalPillW / 2;
      const py = r.y + (compact ? 10 : 14);
      topOffset = pillH + (compact ? 14 : 20);

      this.activeActions.slice(0, 2).forEach((act, idx) => {
        const def = AYO_ACTION_DEFS[act];
        const active = idx === currentStepIdx;
        const bx = px + idx * (pillW + pillGap);

        drawRoundRect(ctx, bx, py, pillW, pillH, pillH / 2);
        ctx.fillStyle = active ? def.accentColor : '#F3EBDD';
        ctx.fill();
        ctx.lineWidth = active ? 3 : 2;
        ctx.strokeStyle = active ? '#FFFFFF' : '#E3D3B8';
        ctx.stroke();

        ctx.font = `400 ${compact ? 12 : 14}px 'LilitaOne', sans-serif`;
        ctx.fillStyle = active ? '#FFFFFF' : '#8A6F52';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          `${idx + 1}. ${def.label}`,
          bx + pillW / 2,
          py + pillH / 2 + 1,
          pillW - 14
        );
      });
    }

    // Playful rug oval under Tarsi
    const rugY = r.y + r.h - (compact ? 28 : 42);
    const rugRx = Math.min(r.w * 0.34, 126);
    const rugRy = compact ? 15 : 21;
    ctx.beginPath();
    ctx.ellipse(cx, rugY, rugRx, rugRy, 0, 0, Math.PI * 2);
    ctx.fillStyle =
      this.subPhase === 'cheering'
        ? 'rgba(255, 209, 102, 0.45)'
        : 'rgba(140, 203, 240, 0.28)';
    ctx.fill();

    // Tarsi size & base center grounded right on the rug
    const tarsiAvailH = r.h - topOffset - (compact ? 26 : 38);
    const tarsiSize = Math.min(r.w * 0.8, tarsiAvailH, 300);
    const tarsiCenterY = rugY - tarsiSize * 0.44;

    if (this.subPhase === 'cheering') {
      // Dancing Tarsi celebration!
      if (this.mascotDanceImg.complete && this.mascotDanceImg.naturalWidth > 0) {
        const totalLoopFrames = DANCE_END_FRAME - DANCE_START_FRAME + 1;
        const frameIdx =
          DANCE_START_FRAME + (Math.floor(time * DANCE_FPS) % totalLoopFrames);
        const col = frameIdx % DANCE_COLS;
        const row = Math.floor(frameIdx / DANCE_COLS);
        ctx.drawImage(
          this.mascotDanceImg,
          col * DANCE_FRAME_W,
          row * DANCE_FRAME_H,
          DANCE_FRAME_W,
          DANCE_FRAME_H,
          cx - tarsiSize / 2,
          tarsiCenterY - tarsiSize / 2,
          tarsiSize,
          tarsiSize
        );
      }

      // Joyful cheer pill above Tarsi ("Hebat, Qila!")
      const bannerFont = compact ? 22 : 30;
      ctx.font = `400 ${bannerFont}px 'LilitaOne', sans-serif`;
      const bw = Math.min(r.w - 24, ctx.measureText(this.cheerText).width + 40);
      const bh = bannerFont + 18;
      const by = r.y + 12;

      drawRoundRect(ctx, cx - bw / 2, by, bw, bh, bh / 2);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.fillStyle = '#5C3D1E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.cheerText, cx, by + bh / 2 + 1, bw - 20);
    } else {
      // Animated Tarsi demonstrating the current action!
      this.drawAnimatedActionTarsi(ctx, currentAction, cx, tarsiCenterY, tarsiSize, time);
    }

    ctx.restore();
  }

  private drawAnimatedActionTarsi(
    ctx: CanvasRenderingContext2D,
    action: AyoActionKind,
    cx: number,
    cy: number,
    size: number,
    time: number
  ): void {
    const img = this.actionImgs[action];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    let offsetX = 0;
    let offsetY = 0;
    let scaleX = 1;
    let scaleY = 1;
    let rot = 0;

    if (action === 'tepuk') {
      // Rhythmic clap pulse
      const beat = Math.abs(Math.sin(time * 5.2));
      const clapPeak = Math.pow(beat, 6);
      scaleX = 1 + clapPeak * 0.06;
      scaleY = 1 - clapPeak * 0.04;
      offsetY = -beat * 6;
      rot = Math.sin(time * 5.2) * 0.035;
    } else if (action === 'lambai') {
      // Friendly side-to-side wave sway
      rot = Math.sin(time * 4.4) * 0.09;
      offsetX = Math.sin(time * 4.4) * 6;
      offsetY = -Math.abs(Math.sin(time * 4.4)) * 5;
    } else if (action === 'angkat') {
      // Upward reach stretch
      const reach = (Math.sin(time * 3.8) + 1) * 0.5;
      scaleY = 1 + reach * 0.08;
      scaleX = 1 - reach * 0.04;
      offsetY = -reach * 14;
    } else if (action === 'lutut') {
      // Rhythmic knee-tap dip
      const dip = (Math.sin(time * 4.8) + 1) * 0.5;
      offsetY = dip * 14 - 4;
      scaleY = 1 - dip * 0.07;
      scaleX = 1 + dip * 0.05;
    } else if (action === 'kepala') {
      // Cute head-touch bob & tilt
      rot = Math.sin(time * 3.6) * 0.07;
      offsetY = Math.sin(time * 7.2) * 5;
    } else if (action === 'jalan') {
      // Energetic marching cadence
      const step = Math.sin(time * 6.4);
      rot = step * 0.1;
      offsetX = step * 7;
      offsetY = -Math.abs(step) * 14;
    } else if (action === 'lompat') {
      // Joyful jumping arc with squash & stretch
      const hopPhase = Math.abs(Math.sin(time * 4.2));
      offsetY = -hopPhase * 34 + 6;
      if (hopPhase < 0.18) {
        scaleX = 1.09;
        scaleY = 0.91;
      } else {
        scaleX = 0.95;
        scaleY = 1.06;
      }
    }

    ctx.save();
    ctx.translate(cx + offsetX, cy + offsetY);
    ctx.rotate(rot);
    ctx.scale(scaleX, scaleY);
    ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.restore();

    // Cute visual motion accents so the action reads instantly even without sound
    this.drawActionAccents(ctx, action, cx, cy, size, time);
  }

  private drawActionAccents(
    ctx: CanvasRenderingContext2D,
    action: AyoActionKind,
    cx: number,
    cy: number,
    size: number,
    time: number
  ): void {
    ctx.save();
    if (action === 'tepuk') {
      // Side comic clap burst sparks flanking Tarsi's clapping hands cleanly
      const burst = Math.pow(Math.abs(Math.sin(time * 5.2)), 4);
      if (burst > 0.25) {
        ctx.globalAlpha = burst;
        ctx.strokeStyle = '#FF8A5B';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        const rIn = size * 0.24;
        const rOut = size * (0.31 + burst * 0.05);
        const by = cy + size * 0.14;
        const angles = [-0.28, 0.06, 0.38, Math.PI - 0.38, Math.PI - 0.06, Math.PI + 0.28];
        for (const a of angles) {
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * rIn, by + Math.sin(a) * rIn);
          ctx.lineTo(cx + Math.cos(a) * rOut, by + Math.sin(a) * rOut);
          ctx.stroke();
        }
      }
    } else if (action === 'lambai') {
      // Waving motion arcs near Tarsi's raised left-side hand
      const waveAlpha = 0.45 + 0.45 * Math.abs(Math.sin(time * 4.4));
      ctx.globalAlpha = waveAlpha;
      ctx.strokeStyle = '#4EA8DE';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      const wx = cx - size * 0.38;
      const wy = cy - size * 0.08;
      ctx.beginPath();
      ctx.arc(wx, wy, size * 0.11, Math.PI * 0.85, Math.PI * 1.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wx, wy, size * 0.17, Math.PI * 0.9, Math.PI * 1.4);
      ctx.stroke();
    } else if (action === 'angkat') {
      // Rising sparkles above hands
      const lift = (Math.sin(time * 3.8) + 1) * 0.5;
      ctx.globalAlpha = 0.5 + lift * 0.5;
      drawStar(
        ctx,
        cx - size * 0.34,
        cy - size * 0.36 - lift * 10,
        11,
        5,
        time * 1.5
      );
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      drawStar(
        ctx,
        cx + size * 0.34,
        cy - size * 0.36 - lift * 10,
        11,
        5,
        -time * 1.5
      );
      ctx.fill();
    } else if (action === 'lompat') {
      // Upward whoosh chevrons
      const hop = Math.abs(Math.sin(time * 4.2));
      ctx.globalAlpha = 0.35 + hop * 0.55;
      ctx.strokeStyle = '#F06595';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const side of [-1, 1]) {
        const ax = cx + side * size * 0.42;
        const ay = cy + size * 0.12 - hop * 18;
        ctx.beginPath();
        ctx.moveTo(ax - 8, ay + 6);
        ctx.lineTo(ax, ay - 6);
        ctx.lineTo(ax + 8, ay + 6);
        ctx.stroke();
      }
    } else if (action === 'lutut') {
      // Gentle tap rings near knees
      const dip = (Math.sin(time * 4.8) + 1) * 0.5;
      ctx.globalAlpha = dip * 0.8;
      ctx.strokeStyle = '#52C488';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx - size * 0.12, cy + size * 0.28, 8 + dip * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + size * 0.12, cy + size * 0.28, 8 + dip * 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (action === 'kepala') {
      // Cute sparkle above head
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 5);
      drawStar(ctx, cx, cy - size * 0.43, 12, 5.5, time * 1.2);
      ctx.fillStyle = '#9775FA';
      ctx.fill();
    }
    ctx.restore();
  }

  private drawGiantStarButton(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.starBtnRect;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const radius = Math.min(r.w, r.h) * 0.48;
    const isCheering = this.subPhase === 'cheering';

    const pulse = isCheering
      ? 1.08 + Math.sin(time * 12) * 0.04
      : this.starPressed
      ? 0.92
      : 1 + Math.sin(time * 3.6) * 0.055;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);

    // Radiant rotating glow halo behind the giant star
    const haloR = radius * 1.18;
    const grad = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, haloR);
    grad.addColorStop(0, 'rgba(255, 214, 102, 0.72)');
    grad.addColorStop(0.65, 'rgba(255, 209, 102, 0.28)');
    grad.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Soft rotating sunbeams
    ctx.save();
    ctx.rotate(time * 0.45);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * radius * 0.92, Math.sin(a) * radius * 0.92);
      ctx.lineTo(Math.cos(a) * radius * 1.12, Math.sin(a) * radius * 1.12);
      ctx.stroke();
    }
    ctx.restore();

    // 3D Star shadow
    drawStar(ctx, 0, 7, radius, radius * 0.48, Math.sin(time * 2.2) * 0.06);
    ctx.fillStyle = '#D98A16';
    ctx.fill();

    // Giant glowing golden star body
    drawStar(ctx, 0, 0, radius, radius * 0.48, Math.sin(time * 2.2) * 0.06);
    const starGrad = ctx.createLinearGradient(0, -radius, 0, radius);
    starGrad.addColorStop(0, '#FFF099');
    starGrad.addColorStop(0.5, '#FFD166');
    starGrad.addColorStop(1, '#F4A926');
    ctx.fillStyle = starGrad;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Friendly "Sudah!" pill centered on the star
    const pillH = Math.max(32, Math.min(44, radius * 0.42));
    const pillW = Math.max(96, Math.min(144, radius * 1.25));
    drawRoundRect(ctx, -pillW / 2, -pillH / 2 + 4, pillW, pillH, pillH / 2);
    ctx.fillStyle = isCheering ? '#52C488' : '#E85D4A';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    const labelFont = Math.max(16, Math.min(24, pillH * 0.56));
    ctx.font = `400 ${labelFont}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isCheering ? 'Hebat!' : 'Sudah!', 0, 5, pillW - 14);

    ctx.restore();
  }

  private drawChoiceCard(
    ctx: CanvasRenderingContext2D,
    card: AyoChoiceCard,
    time: number
  ): void {
    const r = card.rect;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const hw = r.w / 2;
    const hh = r.h / 2;
    const radius = Math.min(32, r.w * 0.14);
    const scale = card.pressed ? 0.94 : 1 + Math.sin(time * 3 + cx * 0.01) * 0.015;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // 3D base shadow
    drawRoundRect(ctx, -hw, -hh + (card.pressed ? 3 : 8), r.w, r.h, radius);
    ctx.fillStyle = card.borderColor;
    ctx.fill();

    // Card surface
    drawRoundRect(ctx, -hw, -hh, r.w, r.h, radius);
    ctx.fillStyle = card.bgTint;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Action sprite
    const labelH = this.isCompactPhone ? 34 : 44;
    const imgAvailH = r.h - labelH - 22;
    const imgAvailW = r.w - 20;
    const imgSize = Math.min(imgAvailW, imgAvailH);
    const imgY = -hh + 10 + (imgAvailH - imgSize) / 2;
    const img = this.actionImgs[card.kind];
    if (img && img.complete && img.naturalWidth > 0) {
      const bob = Math.sin(time * 3 + cx * 0.015) * 3;
      ctx.drawImage(img, -imgSize / 2, imgY + bob, imgSize, imgSize);
    }

    // Label pill
    const pillH = this.isCompactPhone ? 30 : 38;
    const pillW = Math.min(r.w - 20, Math.max(114, r.w * 0.84));
    const pillY = hh - pillH - (this.isCompactPhone ? 10 : 14);

    drawRoundRect(ctx, -pillW / 2, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = card.accentColor;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    const labelFont = this.isCompactPhone ? 14 : 18;
    ctx.font = `400 ${labelFont}px 'LilitaOne', sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.label, 0, pillY + pillH / 2 + 1, pillW - 14);

    ctx.restore();
  }
}
