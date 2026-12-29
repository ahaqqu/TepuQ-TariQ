import type { GameAudio } from './audio';
import { getChildName, getDeviceSpeechEnabled } from './childProfile';
import type {
  Rect,
  UmpetAnimalKind,
  UmpetHidingSpotKind,
  UmpetRoundConfig,
  UmpetStateSnapshot,
} from './types';
import {
  getUmpetRoundConfig,
  getUmpetSetBounds,
  UMPET_ANIMAL_DEFS,
  UMPET_OFFSCREEN_PROMPT,
  UMPET_SPOT_DEFS,
} from './umpetData';

interface UmpetSpotInstance {
  index: number;
  kind: UmpetHidingSpotKind;
  hasAnimal: boolean;
  rect: Rect;
  wobbleT: number;
  emptyChecked: boolean;
  emptyBadgeT: number;
  revealT: number; // 0..1 when target found
}

type PendingStep = {
  delay: number;
  action: () => void;
};

export interface UmpetCallbacks {
  onReward: (x: number, y: number, color: string) => void;
  onMilestoneComplete: (offscreenPrompt: string) => void;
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

export class UmpetMode {
  private audio: GameAudio;
  private callbacks: UmpetCallbacks;

  private animalImgs: Partial<Record<UmpetAnimalKind, HTMLImageElement>> = {};
  private spotImgs: Partial<Record<UmpetHidingSpotKind, HTMLImageElement>> = {};

  private roundIndex = 0;
  private currentRound: UmpetRoundConfig = getUmpetRoundConfig(0);
  private spots: UmpetSpotInstance[] = [];

  private promptRect: Rect = { x: 0, y: 0, w: 460, h: 64 };
  private bannerText = 'Mana kucing? Ketuk tempatnya!';
  private promptPulseT = 0;

  private feedbackText = '';
  private feedbackColor = '#5C3D1E';
  private feedbackTimer = 0;

  private found = false;
  private revealElapsed = 0;
  private soundBadgeText = '';
  private soundBadgeT = 0;

  private rustleTimer = 1.4;
  private rustleBurstT = 0;

  private idleTimer = 0;
  private hintActive = false;
  private locked = false;
  private advanceTimer = 0;
  private pendingSteps: PendingStep[] = [];

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(audio: GameAudio, callbacks: UmpetCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
    // Preload the 3 small hiding-spot props so cards render immediately on launch
    for (const spotKind of ['semak', 'kotak', 'awan'] as UmpetHidingSpotKind[]) {
      this.spotImgs[spotKind] = this.loadImage(UMPET_SPOT_DEFS[spotKind].spritePath);
    }
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    try {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'high';
    } catch {
      // ignore
    }
    img.src = src;
    return img;
  }

  private ensureRoundSpritesLoaded(): void {
    const animalKind = this.currentRound.targetAnimal;
    if (!this.animalImgs[animalKind]) {
      this.animalImgs[animalKind] = this.loadImage(UMPET_ANIMAL_DEFS[animalKind].spritePath);
    }
    for (const spotKind of this.currentRound.spots) {
      if (!this.spotImgs[spotKind]) {
        this.spotImgs[spotKind] = this.loadImage(UMPET_SPOT_DEFS[spotKind].spritePath);
      }
    }
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getProgressInSet(): { completed: number; total: number } {
    const bounds = getUmpetSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.found ? 1 : 0),
      total: bounds.totalInSet,
    };
  }

  public getState(): UmpetStateSnapshot {
    const bounds = getUmpetSetBounds(this.roundIndex);
    return {
      roundIndex: this.roundIndex,
      targetAnimal: this.currentRound.targetAnimal,
      spots: this.currentRound.spots.slice(),
      targetSpotIndex: this.currentRound.targetSpotIndex,
      found: this.found,
      completedInSet: bounds.posInSet + (this.found ? 1 : 0),
      totalInSet: bounds.totalInSet,
      promptText: this.bannerText,
      hintActive: this.hintActive,
      locked: this.locked,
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

  public loadRound(index: number, speakPrompt = true): void {
    this.roundIndex = Math.max(0, Math.floor(index));
    this.currentRound = getUmpetRoundConfig(this.roundIndex);
    this.ensureRoundSpritesLoaded();

    this.found = false;
    this.revealElapsed = 0;
    this.soundBadgeText = '';
    this.soundBadgeT = 0;
    this.feedbackText = '';
    this.feedbackTimer = 0;
    this.rustleTimer = 1.2;
    this.rustleBurstT = 0.5;
    this.idleTimer = 0;
    this.hintActive = false;
    this.locked = false;
    this.clearPending();

    const animalDef = UMPET_ANIMAL_DEFS[this.currentRound.targetAnimal];
    this.bannerText = animalDef.askText;
    this.promptPulseT = 0.65;

    this.audio.preloadVoiceKeys([
      animalDef.askVoiceKey,
      animalDef.winVoiceKey,
      'vo_umpet_kosong',
      'vo_umpet_celebrate',
    ]);

    this.spots = this.currentRound.spots.map((kind, i) => ({
      index: i,
      kind,
      hasAnimal: i === this.currentRound.targetSpotIndex,
      rect: { x: 0, y: 0, w: 220, h: 220 },
      wobbleT: 0,
      emptyChecked: false,
      emptyBadgeT: 0,
      revealT: 0,
    }));

    this.layoutElements();

    if (speakPrompt) {
      this.speakTargetPrompt();
    }
  }

  public nextRound(): void {
    this.loadRound(this.roundIndex + 1, true);
  }

  public speakTargetPrompt(): void {
    if (this.locked) return;
    const animalDef = UMPET_ANIMAL_DEFS[this.currentRound.targetAnimal];
    this.bannerText = animalDef.askText;
    this.promptPulseT = 0.65;
    this.idleTimer = 0;
    this.rustleBurstT = 0.55;
    // Play a faint playful animal sound clue right before/with the prompt
    this.audio.playSoundEffect(animalDef.sfxKey, { volume: 0.28 });
    this.audio.playVoice(animalDef.askVoiceKey, animalDef.askText);
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 14 : Math.max(24, w * 0.04);

    // 1. Prompt Banner
    const promptH = compact ? 50 : 64;
    const promptW = Math.min(w - sidePad * 2, compact ? 420 : 600);
    const promptY = this.hudBottom + (compact ? 4 : 8);
    this.promptRect = {
      x: (w - promptW) / 2,
      y: promptY,
      w: promptW,
      h: promptH,
    };

    const count = this.spots.length;
    if (count === 0) return;

    const topArea = this.promptRect.y + this.promptRect.h + (compact ? 18 : 30);
    const bottomPad = compact ? 18 : 32;
    const availH = Math.max(200, h - topArea - bottomPad);
    const availW = Math.max(280, w - sidePad * 2);

    if (this.isPortrait && count === 3) {
      // Portrait 3 spots: 2 on top row, 1 centered on bottom row for big chunky toddler tap targets
      const gapX = 16;
      const gapY = 20;
      const cardW = Math.min((availW - gapX) / 2, 230);
      const cardH = Math.min((availH - gapY) / 2, 240);
      const totalH = cardH * 2 + gapY;
      const startY = topArea + (availH - totalH) / 2;

      const topRowW = cardW * 2 + gapX;
      const topStartX = (w - topRowW) / 2;
      this.spots[0].rect = { x: topStartX, y: startY, w: cardW, h: cardH };
      this.spots[1].rect = { x: topStartX + cardW + gapX, y: startY, w: cardW, h: cardH };
      this.spots[2].rect = {
        x: (w - cardW) / 2,
        y: startY + cardH + gapY,
        w: cardW,
        h: cardH,
      };
    } else {
      // Landscape (or 2 spots in portrait): single centered row of big lush hiding spots
      const gap = compact ? 16 : 28;
      const maxCardW = count === 2 ? 320 : 285;
      const cardW = Math.min((availW - gap * (count - 1)) / count, maxCardW);
      const cardH = Math.min(availH * 0.88, compact ? 230 : 330, cardW * 1.15);
      const totalW = cardW * count + gap * (count - 1);
      const startX = (w - totalW) / 2;
      const startY = topArea + (availH - cardH) / 2 + (compact ? 6 : 10);

      this.spots.forEach((spot, i) => {
        spot.rect = {
          x: startX + i * (cardW + gap),
          y: startY,
          w: cardW,
          h: cardH,
        };
      });
    }
  }

  public onPointerDown(_pointerId: number, x: number, y: number): void {
    if (hitRect(x, y, this.promptRect, 10)) {
      if (!this.locked) {
        this.audio.playSfx('sfx_click');
        this.speakTargetPrompt();
      }
      return;
    }

    if (this.locked) return;

    for (const spot of this.spots) {
      if (hitRect(x, y, spot.rect, 12)) {
        this.handleSpotTap(spot);
        return;
      }
    }
  }

  public onPointerMove(_pointerId: number, _x: number, _y: number): void {
    // Tap-only mini-game
  }

  public onPointerUp(_pointerId: number, _x: number, _y: number): void {
    // Tap-only mini-game
  }

  private handleSpotTap(spot: UmpetSpotInstance): void {
    this.idleTimer = 0;
    this.hintActive = false;

    if (spot.hasAnimal) {
      const def = UMPET_ANIMAL_DEFS[this.currentRound.targetAnimal];
      this.found = true;
      this.locked = true;
      this.revealElapsed = 0.001;
      this.feedbackTimer = 0;
      this.bannerText = def.winText;
      this.promptPulseT = 0.85;
      this.soundBadgeText = `Cilukba! ${def.onomatopoeia}`;
      this.soundBadgeT = 2.8;

      const cx = spot.rect.x + spot.rect.w / 2;
      const cy = spot.rect.y + spot.rect.h * 0.45;
      this.audio.playSfx('sfx_snap', { volume: 0.9, jitter: 0.04 });
      this.audio.playSoundEffect(def.sfxKey, { volume: 1.0 });
      this.callbacks.onReward(cx, cy, def.accentColor);

      const useDeviceSpeech = getDeviceSpeechEnabled();
      const childName = getChildName();
      this.schedule(0.75, () => {
        this.audio.playSfx('sfx_star', { volume: 0.88 });
        this.audio.playPersonalizedVoice(
          def.winVoiceKey,
          `${def.winText} Pintar, ${childName}!`,
          useDeviceSpeech
        );
      });

      this.advanceTimer = 3.2;
    } else {
      // Non-punitive empty spot wiggle & gentle encouragement
      spot.wobbleT = 0.55;
      spot.emptyChecked = true;
      spot.emptyBadgeT = 1.6;
      this.feedbackText = 'Kosong, coba lagi!';
      this.feedbackColor = '#4EA8DE';
      this.feedbackTimer = 1.8;
      this.audio.playSfx('sfx_wobble', { volume: 0.7 });
      this.audio.playVoice('vo_umpet_kosong', 'Kosong, coba lagi!');
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
    }
    if (this.soundBadgeT > 0) {
      this.soundBadgeT = Math.max(0, this.soundBadgeT - dt);
    }
    if (this.rustleBurstT > 0) {
      this.rustleBurstT = Math.max(0, this.rustleBurstT - dt);
    }

    // Periodic playful rustle on the target hiding spot
    if (!this.found && !this.locked) {
      this.rustleTimer -= dt;
      if (this.rustleTimer <= 0) {
        this.rustleTimer = this.hintActive ? 1.5 : 2.8;
        this.rustleBurstT = 0.55;
      }
    }

    if (this.found) {
      this.revealElapsed += dt;
    }

    for (const spot of this.spots) {
      if (spot.wobbleT > 0) {
        spot.wobbleT = Math.max(0, spot.wobbleT - dt);
      }
      if (spot.emptyBadgeT > 0) {
        spot.emptyBadgeT = Math.max(0, spot.emptyBadgeT - dt);
      }
      if (spot.hasAnimal && this.found) {
        spot.revealT = Math.min(1, spot.revealT + dt * 3.4);
      }
    }

    // Scheduled voice/SFX steps
    if (this.pendingSteps.length > 0) {
      const remaining: PendingStep[] = [];
      for (const step of this.pendingSteps) {
        step.delay -= dt;
        if (step.delay <= 0) {
          step.action();
        } else {
          remaining.push(step);
        }
      }
      this.pendingSteps = remaining;
    }

    // Auto-advance after reveal & voiceover finish
    if (this.advanceTimer > 0) {
      this.advanceTimer -= dt;
      if (this.advanceTimer <= 0 && !this.audio.isSpeaking()) {
        this.advanceTimer = 0;
        if (this.currentRound.isSetEnd) {
          this.callbacks.onMilestoneComplete(
            this.currentRound.offscreenPrompt || UMPET_OFFSCREEN_PROMPT
          );
        } else {
          this.nextRound();
        }
        return;
      } else if (this.advanceTimer <= 0) {
        this.advanceTimer = 0.25;
      }
    }

    // Idle helper (~6.5s)
    if (!this.locked && !this.found) {
      this.idleTimer += dt;
      if (!this.hintActive && this.idleTimer >= 6.5) {
        this.hintActive = true;
        this.rustleBurstT = 0.7;
        const animalDef = UMPET_ANIMAL_DEFS[this.currentRound.targetAnimal];
        this.audio.playSoundEffect(animalDef.sfxKey, { volume: 0.3 });
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawPromptBanner(ctx, time);
    for (const spot of this.spots) {
      this.drawHidingSpotCard(ctx, spot, time);
    }
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const animalDef = UMPET_ANIMAL_DEFS[this.currentRound.targetAnimal];
    const pulse = this.promptPulseT > 0 ? 1 + Math.sin(this.promptPulseT * Math.PI * 3) * 0.03 : 1;
    const displayText =
      this.feedbackTimer > 0 && this.feedbackText ? this.feedbackText : this.bannerText;
    const borderColor =
      this.feedbackTimer > 0
        ? this.feedbackColor
        : this.found
        ? animalDef.accentColor
        : '#52C488';

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);

    drawRoundRect(ctx, -r.w / 2, -r.h / 2 + 4, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(82, 196, 136, 0.16)';
    ctx.fill();

    drawRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, r.h / 2);
    ctx.fillStyle = '#FFFDF7';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    const fontSize = this.isCompactPhone ? 17 : 24;
    ctx.font = `400 ${fontSize}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayText, -8, 1, r.w - 58);

    // Speaker waves cue
    const spkX = r.w / 2 - 24;
    ctx.strokeStyle = borderColor;
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(time * 4.5);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spkX - 4, 0, 6.5, -0.65, 0.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(spkX - 4, 0, 11, -0.7, 0.7);
    ctx.stroke();

    ctx.restore();
  }

  private drawHidingSpotCard(
    ctx: CanvasRenderingContext2D,
    spot: UmpetSpotInstance,
    time: number
  ): void {
    const r = spot.rect;
    const spotDef = UMPET_SPOT_DEFS[spot.kind];
    const animalDef = UMPET_ANIMAL_DEFS[this.currentRound.targetAnimal];
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;

    const isHintTarget = this.hintActive && spot.hasAnimal && !this.found;
    const isDimmed = spot.emptyChecked && !spot.hasAnimal && !this.found;

    ctx.save();
    if (isDimmed) {
      ctx.globalAlpha = 0.66;
    }

    // Card shadow
    drawRoundRect(ctx, r.x, r.y + 7, r.w, r.h, 30);
    ctx.fillStyle = isHintTarget ? 'rgba(255, 209, 102, 0.45)' : 'rgba(100, 82, 60, 0.14)';
    ctx.fill();

    // Card background
    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 30);
    ctx.fillStyle = spot.hasAnimal && this.found ? animalDef.bgTint : spotDef.bgTint;
    ctx.fill();
    ctx.lineWidth = isHintTarget || (spot.hasAnimal && this.found) ? 5 : 4;
    ctx.strokeStyle =
      spot.hasAnimal && this.found
        ? animalDef.accentColor
        : isHintTarget
        ? '#FFB703'
        : spotDef.borderColor;
    ctx.stroke();

    // Golden pulsing halo when idle hint is active
    if (isHintTarget) {
      const glowPulse = 0.45 + 0.35 * Math.sin(time * 5.5);
      ctx.save();
      ctx.globalAlpha = glowPulse;
      drawRoundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 34);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#FFD166';
      ctx.stroke();
      ctx.restore();
    }

    const propSize = Math.min(r.w * 0.78, r.h * 0.72);
    const propCenterY = r.y + r.h * 0.57;

    // 1. Draw peeking clue OR full revealed animal behind the hiding spot
    if (spot.hasAnimal) {
      if (this.found) {
        // Animal springs out joyfully!
        const ease = 1 - Math.pow(1 - spot.revealT, 3);
        const hop = Math.abs(Math.sin(this.revealElapsed * 7.5)) * 12;
        const animalSize = Math.min(r.w * 0.78, r.h * 0.76) * (0.72 + 0.32 * ease);
        const animalY = propCenterY - ease * (r.h * 0.12) - hop;

        // Sunburst glow behind revealed animal
        const grad = ctx.createRadialGradient(cx, animalY, 8, cx, animalY, animalSize * 0.65);
        grad.addColorStop(0, 'rgba(255, 224, 130, 0.75)');
        grad.addColorStop(1, 'rgba(255, 224, 130, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, animalY, animalSize * 0.65, 0, Math.PI * 2);
        ctx.fill();

        const animalImg = this.animalImgs[this.currentRound.targetAnimal];
        if (animalImg && animalImg.complete && animalImg.naturalWidth > 0) {
          ctx.drawImage(
            animalImg,
            cx - animalSize / 2,
            animalY - animalSize / 2,
            animalSize,
            animalSize
          );
        }
      } else {
        // Subtle adorable peeking clue behind the hiding spot!
        this.drawPeekingClue(ctx, cx, propCenterY, propSize, spot.kind, animalDef.clueKind, time);
      }
    }

    // 2. Draw the hiding spot prop (slides aside & shrinks slightly when found, or wiggles on rustle/wrong tap)
    const spotImg = this.spotImgs[spot.kind];
    ctx.save();
    let propX = cx;
    let propY = propCenterY;
    let propRot = 0;
    let propScale = 1;
    let propAlpha = 1;

    if (spot.hasAnimal && this.found) {
      const ease = 1 - Math.pow(1 - spot.revealT, 3);
      propX = cx + ease * (r.w * 0.24);
      propY = propCenterY + ease * (r.h * 0.22);
      propScale = 1 - ease * 0.42;
      propRot = ease * 0.22;
      propAlpha = 1 - ease * 0.35;
    } else if (spot.wobbleT > 0) {
      propRot = Math.sin(spot.wobbleT * 28) * 0.16 * (spot.wobbleT / 0.55);
      propY -= Math.sin((spot.wobbleT / 0.55) * Math.PI) * 10;
    } else if (spot.hasAnimal && this.rustleBurstT > 0) {
      const p = this.rustleBurstT / 0.55;
      propRot = Math.sin(p * Math.PI * 4) * 0.085;
      propScale = 1 + Math.sin(p * Math.PI * 2) * 0.03;
    } else {
      // Gentle living idle breathing
      propScale = 1 + Math.sin(time * 2.2 + spot.index * 1.3) * 0.014;
    }

    ctx.globalAlpha *= propAlpha;
    ctx.translate(propX, propY);
    ctx.rotate(propRot);
    ctx.scale(propScale, propScale);

    if (spotImg && spotImg.complete && spotImg.naturalWidth > 0) {
      ctx.drawImage(spotImg, -propSize / 2, -propSize / 2, propSize, propSize);
    } else {
      ctx.fillStyle = spotDef.accentColor;
      ctx.beginPath();
      ctx.arc(0, 0, propSize * 0.36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Sound/Cilukba badge when found
    if (spot.hasAnimal && this.found && this.soundBadgeT > 0) {
      const badgeAlpha = Math.min(1, this.soundBadgeT * 2);
      ctx.save();
      ctx.globalAlpha = badgeAlpha;
      const fontSize = this.isCompactPhone ? 15 : 19;
      ctx.font = `400 ${fontSize}px LilitaOne, sans-serif`;
      const tw = ctx.measureText(this.soundBadgeText).width;
      const bw = Math.min(r.w - 16, tw + 28);
      const bh = fontSize + 14;
      const bx = cx - bw / 2;
      const by = r.y + 10;

      drawRoundRect(ctx, bx, by, bw, bh, bh / 2);
      ctx.fillStyle = animalDef.accentColor;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.soundBadgeText, cx, by + bh / 2 + 1, bw - 14);
      ctx.restore();
    }

    // 4. Gentle "Kosong!" pill when tapping an empty spot
    if (!spot.hasAnimal && spot.emptyBadgeT > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, spot.emptyBadgeT * 1.8);
      const fontSize = this.isCompactPhone ? 14 : 17;
      ctx.font = `400 ${fontSize}px LilitaOne, sans-serif`;
      const bw = 96;
      const bh = fontSize + 12;
      drawRoundRect(ctx, cx - bw / 2, r.y + 12, bw, bh, bh / 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#98CDF0';
      ctx.stroke();
      ctx.fillStyle = '#4A321F';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Kosong', cx, r.y + 12 + bh / 2 + 1);
      ctx.restore();
    }

    // 5. Idle hint tap-ripple ring
    if (isHintTarget) {
      const rippleT = (time * 1.1) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - rippleT) * 0.75;
      ctx.beginPath();
      ctx.arc(cx, cy, 18 + rippleT * 36, 0, Math.PI * 2);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawPeekingClue(
    ctx: CanvasRenderingContext2D,
    cx: number,
    propY: number,
    propSize: number,
    spotKind: UmpetHidingSpotKind,
    clueKind: 'cat_tail' | 'bunny_ears' | 'dog_tail' | 'deer_antlers' | 'duck_tuft' | 'cow_horns',
    time: number
  ): void {
    const bob = Math.sin(time * 3.8) * 5 + (this.rustleBurstT > 0 ? -7 : 0);
    const sway = Math.sin(time * 4.5) * 0.14;
    const s = propSize * 0.42;
    const topRatio = spotKind === 'kotak' ? 0.27 : spotKind === 'awan' ? 0.15 : 0.14;
    const topEdgeY = propY - propSize * topRatio;

    ctx.save();

    if (clueKind === 'bunny_ears') {
      // Two tall fluffy white-and-pink bunny ears peeking above the hiding spot
      ctx.translate(cx, topEdgeY + bob * 0.7);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * s * 0.32, 0);
        ctx.rotate(side * 0.18 + sway * side * 0.5);
        ctx.beginPath();
        ctx.ellipse(0, -s * 0.38, s * 0.2, s * 0.52, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFDF9';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#E6D6C8';
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(0, -s * 0.34, s * 0.11, s * 0.34, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFB6C9';
        ctx.fill();
        ctx.restore();
      }
    } else if (clueKind === 'cat_tail') {
      // Cute striped orange cat tail swishing out the right side + tiny triangular ear tips on top
      ctx.save();
      ctx.translate(cx + propSize * 0.33, propY + propSize * 0.08);
      ctx.rotate(sway * 1.4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 0.55, -s * 0.15, s * 0.45, -s * 0.72);
      ctx.lineWidth = s * 0.24;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#F28C38';
      ctx.stroke();
      // Stripes on tail
      ctx.lineWidth = s * 0.08;
      ctx.strokeStyle = '#C45B18';
      ctx.beginPath();
      ctx.moveTo(s * 0.25, -s * 0.18);
      ctx.lineTo(s * 0.44, -s * 0.26);
      ctx.moveTo(s * 0.32, -s * 0.42);
      ctx.lineTo(s * 0.52, -s * 0.48);
      ctx.stroke();
      ctx.restore();

      // Tiny orange cat ear tips peeking over the top
      ctx.translate(cx, topEdgeY + bob * 0.55);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * s * 0.34, 0);
        ctx.rotate(side * 0.14);
        ctx.beginPath();
        ctx.moveTo(-s * 0.22, s * 0.1);
        ctx.lineTo(0, -s * 0.38);
        ctx.lineTo(s * 0.22, s * 0.1);
        ctx.closePath();
        ctx.fillStyle = '#F28C38';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#C45B18';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-s * 0.11, s * 0.05);
        ctx.lineTo(0, -s * 0.22);
        ctx.lineTo(s * 0.11, s * 0.05);
        ctx.closePath();
        ctx.fillStyle = '#FFADB8';
        ctx.fill();
        ctx.restore();
      }
    } else if (clueKind === 'dog_tail') {
      // Wagging caramel puppy tail on right + floppy puppy ears peeking on top
      ctx.save();
      ctx.translate(cx + propSize * 0.32, propY + propSize * 0.1);
      ctx.rotate(Math.sin(time * 9.5) * 0.28);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 0.42, -s * 0.22, s * 0.38, -s * 0.62);
      ctx.lineWidth = s * 0.22;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#C68642';
      ctx.stroke();
      ctx.restore();

      ctx.translate(cx, topEdgeY + bob * 0.6);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * s * 0.38, -s * 0.05);
        ctx.rotate(side * 0.35 + sway * 0.4);
        ctx.beginPath();
        ctx.ellipse(0, -s * 0.16, s * 0.22, s * 0.36, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#A66A32';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#7A4A1E';
        ctx.stroke();
        ctx.restore();
      }
    } else if (clueKind === 'deer_antlers') {
      // Cute small rounded golden-brown antlers peeking above the hiding spot
      ctx.translate(cx, topEdgeY + bob * 0.65);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * s * 0.28, 0);
        ctx.rotate(side * 0.12 + sway * 0.35);
        ctx.strokeStyle = '#B87638';
        ctx.lineWidth = s * 0.15;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.1);
        ctx.quadraticCurveTo(side * s * 0.08, -s * 0.25, side * s * 0.22, -s * 0.56);
        ctx.moveTo(side * s * 0.08, -s * 0.24);
        ctx.lineTo(side * s * 0.38, -s * 0.34);
        ctx.moveTo(side * s * 0.06, -s * 0.26);
        ctx.lineTo(-side * s * 0.12, -s * 0.46);
        ctx.stroke();
        ctx.restore();
      }
    } else if (clueKind === 'duck_tuft') {
      // Cute fluffy yellow duckling head tuft & top of head peeking up
      ctx.translate(cx, topEdgeY + bob * 0.7);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.36, Math.PI, 0);
      ctx.fillStyle = '#FFD94A';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#E09F1F';
      ctx.stroke();
      // Feather tuft
      for (const ang of [-0.35, 0, 0.38]) {
        ctx.save();
        ctx.translate(0, -s * 0.34);
        ctx.rotate(ang + sway * 0.6);
        ctx.beginPath();
        ctx.ellipse(0, -s * 0.14, s * 0.09, s * 0.2, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFD94A';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (clueKind === 'cow_horns') {
      // Little cream cow horns + black-and-white ears peeking up
      ctx.translate(cx, topEdgeY + bob * 0.6);
      for (const side of [-1, 1]) {
        // Ear
        ctx.save();
        ctx.translate(side * s * 0.46, 0);
        ctx.rotate(side * 0.55);
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.14, s * 0.26, 0, 0, Math.PI * 2);
        ctx.fillStyle = side < 0 ? '#3A3A3A' : '#FFFDF9';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#555';
        ctx.stroke();
        ctx.restore();
        // Horn
        ctx.save();
        ctx.translate(side * s * 0.24, -s * 0.02);
        ctx.rotate(side * 0.2);
        ctx.beginPath();
        ctx.moveTo(-s * 0.1, s * 0.08);
        ctx.quadraticCurveTo(0, -s * 0.38, side * s * 0.12, -s * 0.42);
        ctx.quadraticCurveTo(s * 0.14, -s * 0.15, s * 0.1, s * 0.08);
        ctx.closePath();
        ctx.fillStyle = '#F7DFB2';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#C99E5B';
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }
}
