import type { GameAudio } from './audio';
import {
  getSopanRoundConfig,
  getSopanSetBounds,
  SOPAN_CHOICE_DEFS,
  SOPAN_OFFSCREEN_PROMPT,
  SOPAN_PARTNER_SPRITES,
  SOPAN_SCENARIO_DEFS,
} from './sopanData';
import type {
  Rect,
  SopanChoiceId,
  SopanPartnerKind,
  SopanRoundConfig,
  SopanStateSnapshot,
} from './types';

interface SopanCardSlot {
  choiceId: SopanChoiceId;
  rect: Rect;
  wobbleT: number;
  popT: number;
  dimmed: boolean;
}

interface FloatingHeart {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

type PendingStep = {
  delay: number;
  action: () => void;
};

export interface SopanCallbacks {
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

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.35);
  ctx.bezierCurveTo(
    x - size * 0.65,
    y - size * 0.15,
    x - size * 0.65,
    y - size * 0.72,
    x,
    y - size * 0.3
  );
  ctx.bezierCurveTo(
    x + size * 0.65,
    y - size * 0.72,
    x + size * 0.65,
    y - size * 0.15,
    x,
    y + size * 0.35
  );
  ctx.closePath();
}

function drawFittedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number
): void {
  if (!img || !img.complete || img.naturalWidth <= 0) return;
  const aspect = img.naturalWidth / img.naturalHeight;
  let dw = maxW;
  let dh = dw / aspect;
  if (dh > maxH) {
    dh = maxH;
    dw = dh * aspect;
  }
  ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
}

export class SopanMode {
  private audio: GameAudio;
  private callbacks: SopanCallbacks;

  private tarsiImgs: Record<'idle' | 'senang' | 'sedih' | 'sabar' | 'salam', HTMLImageElement>;
  private partnerImgs: Partial<Record<SopanPartnerKind, HTMLImageElement>> = {};
  private choiceImgs: Partial<Record<SopanChoiceId, HTMLImageElement>> = {};
  private propImgs: Record<'boneka' | 'balok' | 'crayon' | 'hadiah' | 'gelas' | 'plate' | 'toilet', HTMLImageElement>;

  private roundIndex = 0;
  private currentRound: SopanRoundConfig = getSopanRoundConfig(0);
  private cards: SopanCardSlot[] = [];
  private hearts: FloatingHeart[] = [];

  private promptRect: Rect = { x: 0, y: 0, w: 520, h: 64 };
  private stageRect: Rect = { x: 0, y: 0, w: 680, h: 270 };
  private trayRect: Rect = { x: 0, y: 0, w: 860, h: 210 };

  private bannerText = 'Mainan di rak tinggi! Ayo minta tolong!';
  private promptPulseT = 0;
  private feedbackText = '';
  private feedbackColor = '#5C3D1E';
  private feedbackTimer = 0;

  private resolved = false;
  private resolveT = 0;

  // Lift-based single-finger tap state
  private activePointerId: number | null = null;
  private pressedChoiceId: SopanChoiceId | null = null;
  private pressedPrompt = false;

  private idleTimer = 0;
  private hintActive = false;
  private locked = false;
  private pendingSteps: PendingStep[] = [];
  private waitAdvanceAfterSpeech = false;
  private advanceSpeechElapsed = 0;
  private advanceSpeechGrace = 0;

  private viewportW = 1280;
  private viewportH = 720;
  private isPortrait = false;
  private isCompactPhone = false;
  private hudBottom = 80;

  constructor(audio: GameAudio, callbacks: SopanCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;

    this.tarsiImgs = {
      idle: this.loadImage('assets/sprites/mascot_idle.png'),
      senang: this.loadImage('assets/sprites/tarsi_senang.png'),
      sedih: this.loadImage('assets/sprites/tarsi_sedih.png'),
      sabar: this.loadImage('assets/sprites/tarsi_sabar.png'),
      salam: this.loadImage('assets/sprites/tarsi_act_salam.png'),
    };

    this.propImgs = {
      boneka: this.loadImage('assets/sprites/beres_boneka.png'),
      balok: this.loadImage('assets/sprites/beres_balok.png'),
      crayon: this.loadImage('assets/sprites/garis_crayon.png'),
      hadiah: this.loadImage('assets/sprites/hibur_hadiah.png'),
      gelas: this.loadImage('assets/sprites/ukuran_gelas_penuh.png'),
      plate: this.loadImage('assets/sprites/sopan_makan_plate.png'),
      toilet: this.loadImage('assets/sprites/sopan_toilet.png'),
    };

    // Preload partners and common choice sprites so Round 0 renders instantaneously
    this.partnerImgs.ibu = this.loadImage(SOPAN_PARTNER_SPRITES.ibu);
    this.partnerImgs.ayah = this.loadImage(SOPAN_PARTNER_SPRITES.ayah);
    this.partnerImgs.kelinci = this.loadImage(SOPAN_PARTNER_SPRITES.kelinci);
    const eagerChoices: SopanChoiceId[] = ['tolong', 'menangis', 'lapar', 'diam', 'pinjam', 'rebut', 'salam', 'haus'];
    for (const cid of eagerChoices) {
      this.choiceImgs[cid] = this.loadImage(SOPAN_CHOICE_DEFS[cid].spritePath);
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
    const scenario = SOPAN_SCENARIO_DEFS[this.currentRound.scenario];
    if (!this.partnerImgs[scenario.partner]) {
      this.partnerImgs[scenario.partner] = this.loadImage(
        SOPAN_PARTNER_SPRITES[scenario.partner]
      );
    }
    for (const cid of this.currentRound.choices) {
      if (!this.choiceImgs[cid]) {
        this.choiceImgs[cid] = this.loadImage(SOPAN_CHOICE_DEFS[cid].spritePath);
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
    const bounds = getSopanSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.resolved ? 1 : 0),
      total: bounds.totalInSet,
    };
  }

  public getState(): SopanStateSnapshot {
    const bounds = getSopanSetBounds(this.roundIndex);
    const scenario = SOPAN_SCENARIO_DEFS[this.currentRound.scenario];
    return {
      roundIndex: this.roundIndex,
      scenario: this.currentRound.scenario,
      choices: [...this.currentRound.choices],
      targetChoice: scenario.targetChoice,
      dimmedChoices: this.cards.filter((c) => c.dimmed).map((c) => c.choiceId),
      resolved: this.resolved,
      completedInSet: bounds.posInSet + (this.resolved ? 1 : 0),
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
    this.waitAdvanceAfterSpeech = false;
    this.advanceSpeechElapsed = 0;
    this.advanceSpeechGrace = 0;
  }

  private schedule(delay: number, action: () => void): void {
    this.pendingSteps.push({ delay: Math.max(0, delay), action });
  }

  public loadRound(index: number, speakPrompt = true): void {
    this.roundIndex = Math.max(0, Math.floor(index));
    this.currentRound = getSopanRoundConfig(this.roundIndex);
    this.ensureRoundSpritesLoaded();

    const scenario = SOPAN_SCENARIO_DEFS[this.currentRound.scenario];

    this.resolved = false;
    this.resolveT = 0;
    this.hearts = [];
    this.activePointerId = null;
    this.pressedChoiceId = null;
    this.pressedPrompt = false;
    this.idleTimer = 0;
    this.hintActive = false;
    this.locked = false;
    this.feedbackText = '';
    this.feedbackTimer = 0;
    this.clearPending();

    this.bannerText = scenario.promptText;
    this.promptPulseT = 0.65;

    // Preload round voiceovers
    const voiceKeys = new Set<string>([
      scenario.promptVoiceKey,
      scenario.winVoiceKey,
      'vo_sopan_celebrate',
    ]);
    for (const cid of this.currentRound.choices) {
      voiceKeys.add(SOPAN_CHOICE_DEFS[cid].feedbackVoiceKey);
    }
    this.audio.preloadVoiceKeys([...voiceKeys]);

    this.cards = this.currentRound.choices.map((choiceId) => ({
      choiceId,
      rect: { x: 0, y: 0, w: 200, h: 170 },
      wobbleT: 0,
      popT: 0,
      dimmed: false,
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
    const scenario = SOPAN_SCENARIO_DEFS[this.currentRound.scenario];
    this.bannerText = scenario.promptText;
    this.promptPulseT = 0.65;
    this.idleTimer = 0;
    this.audio.playVoice(scenario.promptVoiceKey, scenario.promptText);
  }

  private layoutElements(): void {
    const w = this.viewportW;
    const h = this.viewportH;
    const compact = this.isCompactPhone;
    const sidePad = compact ? 12 : Math.max(24, w * 0.04);

    // 1. Prompt Banner
    const promptH = compact ? 48 : 62;
    const promptW = Math.min(w - sidePad * 2, compact ? 420 : 660);
    const promptY = this.hudBottom + (compact ? 2 : 6);
    this.promptRect = {
      x: (w - promptW) / 2,
      y: promptY,
      w: promptW,
      h: promptH,
    };

    const contentTop = this.promptRect.y + this.promptRect.h + (compact ? 8 : 14);
    const bottomPad = compact ? 12 : 22;
    const availH = Math.max(210, h - contentTop - bottomPad);
    const availW = Math.max(280, w - sidePad * 2);

    // 2. Scenario Stage (Upper Zone)
    const gap = compact ? 10 : 16;
    const stageH = Math.min(
      this.isPortrait ? availH * 0.45 : availH * 0.49,
      compact ? 210 : 295
    );
    const stageW = Math.min(availW, compact ? 420 : 720);
    this.stageRect = {
      x: (w - stageW) / 2,
      y: contentTop,
      w: stageW,
      h: stageH,
    };

    // 3. Choice Cards Tray (Lower Zone)
    const trayY = this.stageRect.y + this.stageRect.h + gap;
    const trayH = Math.max(138, contentTop + availH - trayY);
    const trayW = Math.min(availW, 920);
    this.trayRect = {
      x: (w - trayW) / 2,
      y: trayY,
      w: trayW,
      h: trayH,
    };

    const count = this.cards.length;
    if (count === 0) return;

    const padX = compact ? 10 : 22;
    const padY = compact ? 10 : 14;
    const innerW = Math.max(160, this.trayRect.w - padX * 2);
    const innerH = Math.max(110, this.trayRect.h - padY * 2);
    const cardGap = compact ? 10 : 20;

    const cardW = Math.min(
      (innerW - cardGap * (count - 1)) / count,
      count === 2 ? 270 : 240
    );
    const cardH = Math.min(innerH, compact ? 168 : 206);
    const totalRowW = cardW * count + cardGap * (count - 1);
    const startX = this.trayRect.x + (this.trayRect.w - totalRowW) / 2;
    const cardY = this.trayRect.y + (this.trayRect.h - cardH) / 2;

    this.cards.forEach((card, i) => {
      card.rect = {
        x: startX + i * (cardW + cardGap),
        y: cardY,
        w: cardW,
        h: cardH,
      };
    });
  }

  private findCardAt(x: number, y: number): SopanCardSlot | null {
    for (const card of this.cards) {
      if (hitRect(x, y, card.rect, 10)) {
        return card;
      }
    }
    return null;
  }

  public onPointerDown(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== null) return;

    if (hitRect(x, y, this.promptRect, 10)) {
      this.activePointerId = pointerId;
      this.pressedPrompt = true;
      this.pressedChoiceId = null;
      return;
    }

    if (this.locked) return;

    const card = this.findCardAt(x, y);
    if (card) {
      this.activePointerId = pointerId;
      this.pressedChoiceId = card.choiceId;
      this.pressedPrompt = false;
      this.idleTimer = 0;
    }
  }

  public onPointerUp(pointerId: number, x: number, y: number): void {
    if (this.activePointerId !== pointerId) return;
    const wasPrompt = this.pressedPrompt;
    const pressedId = this.pressedChoiceId;
    this.activePointerId = null;
    this.pressedPrompt = false;
    this.pressedChoiceId = null;

    if (wasPrompt) {
      if (hitRect(x, y, this.promptRect, 14) && !this.locked) {
        this.audio.playSfx('sfx_click');
        this.speakTargetPrompt();
      }
      return;
    }

    if (this.locked || !pressedId) return;

    const liftedCard = this.findCardAt(x, y);
    if (liftedCard && liftedCard.choiceId === pressedId) {
      this.handleCardTap(liftedCard);
    }
  }

  public cancelPointer(pointerId: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;
    this.pressedPrompt = false;
    this.pressedChoiceId = null;
  }

  private handleCardTap(card: SopanCardSlot): void {
    const scenario = SOPAN_SCENARIO_DEFS[this.currentRound.scenario];
    const choiceDef = SOPAN_CHOICE_DEFS[card.choiceId];
    this.idleTimer = 0;
    this.hintActive = false;

    if (card.choiceId === scenario.targetChoice) {
      this.resolved = true;
      this.resolveT = 0;
      this.locked = true;
      card.popT = 0.7;
      card.dimmed = false;

      this.bannerText = scenario.winText;
      this.promptPulseT = 0.75;
      this.feedbackText = `"${scenario.winSpeech}"`;
      this.feedbackColor = '#1E7A4C';
      this.feedbackTimer = 4.0;

      this.audio.playSfx('sfx_star', { volume: 0.92 });
      this.audio.playSoundEffect('sfx_hibur_comfort', { volume: 0.85 });
      this.audio.playVoice(scenario.winVoiceKey, scenario.winText);

      const cx = card.rect.x + card.rect.w / 2;
      const cy = card.rect.y + card.rect.h / 2;
      this.callbacks.onReward(cx, cy, choiceDef.accentColor);
      this.spawnHearts(12);

      // Wait for celebratory voiceover to finish (with generous safety cap) before advancing
      this.waitAdvanceAfterSpeech = true;
      this.advanceSpeechElapsed = 0;
      this.advanceSpeechGrace = 0;
    } else {
      // Non-punitive gentle coaching: soft wobble, calm Indonesian explanation, repeat prompt
      card.wobbleT = 0.52;
      card.dimmed = true;
      this.feedbackText = choiceDef.feedbackText;
      this.feedbackColor = '#7A5028';
      this.feedbackTimer = 3.8;

      this.audio.playSfx('sfx_wobble', { volume: 0.55 });
      this.audio.playVoice(choiceDef.feedbackVoiceKey, choiceDef.feedbackText);
      // Gently repeat the scenario prompt after the explanation so toddler knows what to pick
      this.audio.playVoice(scenario.promptVoiceKey, scenario.promptText);
    }
  }

  private finishRound(): void {
    if (this.currentRound.isSetEnd) {
      this.callbacks.onMilestoneComplete(
        this.currentRound.offscreenPrompt || SOPAN_OFFSCREEN_PROMPT
      );
    } else {
      this.loadRound(this.roundIndex + 1, true);
    }
  }

  private spawnHearts(count: number): void {
    const colors = ['#FF6B8B', '#FFD166', '#52C488', '#4EA8DE', '#FF922B'];
    const cx = this.stageRect.x + this.stageRect.w * 0.5;
    const cy = this.stageRect.y + this.stageRect.h * 0.45;
    for (let i = 0; i < count; i++) {
      const spreadX = (Math.random() - 0.5) * this.stageRect.w * 0.55;
      this.hearts.push({
        x: cx + spreadX,
        y: cy + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 32,
        vy: -50 - Math.random() * 65,
        size: 14 + Math.random() * 12,
        life: 0,
        maxLife: 1.2 + Math.random() * 0.7,
        color: colors[i % colors.length],
      });
    }
  }

  public update(dt: number): void {
    if (this.promptPulseT > 0) {
      this.promptPulseT = Math.max(0, this.promptPulseT - dt);
    }
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
    }
    if (this.resolved) {
      this.resolveT += dt;
    }

    for (const card of this.cards) {
      if (card.wobbleT > 0) {
        card.wobbleT = Math.max(0, card.wobbleT - dt);
      }
      if (card.popT > 0) {
        card.popT = Math.max(0, card.popT - dt);
      }
    }

    // Floating hearts
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const p = this.hearts[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 20 * dt;
      if (p.life >= p.maxLife) {
        this.hearts.splice(i, 1);
      }
    }

    // Pending scheduled actions
    for (let i = this.pendingSteps.length - 1; i >= 0; i--) {
      this.pendingSteps[i].delay -= dt;
      if (this.pendingSteps[i].delay <= 0) {
        const step = this.pendingSteps.splice(i, 1)[0];
        step.action();
      }
    }

    // Auto-advance after celebratory speech completes (or after 5.5s max wait)
    if (this.waitAdvanceAfterSpeech) {
      this.advanceSpeechElapsed += dt;
      const speaking = this.audio.isSpeaking();
      if (!speaking) {
        this.advanceSpeechGrace += dt;
      } else {
        this.advanceSpeechGrace = 0;
      }
      if (
        (this.advanceSpeechElapsed >= 1.4 && this.advanceSpeechGrace >= 0.45) ||
        this.advanceSpeechElapsed >= 7.5
      ) {
        this.waitAdvanceAfterSpeech = false;
        this.finishRound();
      }
    }

    // Idle gentle hint after 10 seconds
    if (!this.locked && !this.resolved) {
      this.idleTimer += dt;
      if (this.idleTimer >= 10 && !this.hintActive) {
        this.hintActive = true;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawPromptBanner(ctx, time);
    this.drawStage(ctx, time);
    this.drawChoiceTray(ctx, time);
    this.drawFloatingHearts(ctx);
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const pulse = this.promptPulseT > 0 ? 1 + Math.sin(this.promptPulseT * Math.PI * 3) * 0.03 : 1;
    const pressScale = this.pressedPrompt ? 0.97 : 1;
    const sc = pulse * pressScale;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(sc, sc);
    ctx.translate(-r.w / 2, -r.h / 2);

    // Shadow
    drawRoundRect(ctx, 0, 5, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(92, 61, 30, 0.14)';
    ctx.fill();

    // Pill fill
    drawRoundRect(ctx, 0, 0, r.w, r.h, r.h / 2);
    ctx.fillStyle = '#FFFDF5';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = this.resolved ? '#52C488' : '#F4C57A';
    ctx.stroke();

    // Speaker circle on left
    const spR = r.h * 0.34;
    const spX = spR + 14;
    const spY = r.h / 2;
    ctx.beginPath();
    ctx.arc(spX, spY, spR, 0, Math.PI * 2);
    ctx.fillStyle = this.resolved ? '#E7F9F0' : '#FFF1D0';
    ctx.fill();

    // Speaker icon
    ctx.fillStyle = '#5C3D1E';
    ctx.beginPath();
    ctx.moveTo(spX - 8, spY - 4);
    ctx.lineTo(spX - 3, spY - 4);
    ctx.lineTo(spX + 3, spY - 9);
    ctx.lineTo(spX + 3, spY + 9);
    ctx.lineTo(spX - 3, spY + 4);
    ctx.lineTo(spX - 8, spY + 4);
    ctx.closePath();
    ctx.fill();

    const waveAlpha = 0.55 + 0.45 * Math.sin(time * 5);
    ctx.strokeStyle = `rgba(92, 61, 30, ${waveAlpha.toFixed(2)})`;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(spX + 4, spY, 6, -0.65, 0.65);
    ctx.stroke();

    // Prompt text
    const textLeft = spX + spR + 12;
    const textMaxW = Math.max(120, r.w - textLeft - 18);
    let fontSize = this.isCompactPhone ? 15 : 21;
    ctx.font = `700 ${fontSize}px "VarelaRound", "Nunito", sans-serif`;
    while (fontSize > 12 && ctx.measureText(this.bannerText).width > textMaxW) {
      fontSize -= 1;
      ctx.font = `700 ${fontSize}px "VarelaRound", "Nunito", sans-serif`;
    }
    ctx.fillStyle = this.resolved ? '#1E7A4C' : '#5C3D1E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.bannerText, textLeft + textMaxW / 2, r.h / 2 + 1, textMaxW);

    ctx.restore();
  }

  private drawStage(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.stageRect;
    const scenario = SOPAN_SCENARIO_DEFS[this.currentRound.scenario];
    const compact = this.isCompactPhone;

    ctx.save();
    // Outer soft card
    drawRoundRect(ctx, r.x, r.y + 6, r.w, r.h, 28);
    ctx.fillStyle = 'rgba(92, 61, 30, 0.10)';
    ctx.fill();

    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 28);
    ctx.fillStyle = scenario.sceneTint;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = this.resolved ? '#52C488' : scenario.sceneBorder;
    ctx.stroke();

    // Clip decorative ground inside stage
    ctx.save();
    drawRoundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 26);
    ctx.clip();

    // Warm floor band
    const floorY = r.y + r.h * 0.78;
    ctx.fillStyle = 'rgba(255, 253, 245, 0.72)';
    ctx.fillRect(r.x, floorY, r.w, r.h - (floorY - r.y));

    // Scenario-specific background props
    this.drawScenarioProps(ctx, time, r, scenario.kind);

    // Character positions
    const tarsiX = r.x + r.w * 0.30;
    const partnerX = r.x + r.w * 0.71;
    const charBaseY = r.y + r.h * 0.56;
    const tarsiH = Math.min(r.h * 0.68, r.w * 0.28);
    const partnerH = Math.min(r.h * 0.74, r.w * 0.30);

    // Ground shadows
    ctx.fillStyle = 'rgba(92, 61, 30, 0.12)';
    ctx.beginPath();
    ctx.ellipse(tarsiX, r.y + r.h * 0.87, tarsiH * 0.32, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(partnerX, r.y + r.h * 0.87, partnerH * 0.34, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tarsi bounce when happy / resolved
    const tarsiBob = this.resolved
      ? -Math.abs(Math.sin(this.resolveT * 7)) * 12
      : Math.sin(time * 2.6) * 3;
    const partnerBob = this.resolved
      ? -Math.abs(Math.sin(this.resolveT * 6 + 0.6)) * 8
      : Math.sin(time * 2.2 + 1.2) * 2.5;

    const tarsiImg = this.resolved
      ? this.tarsiImgs[scenario.tarsiWinPose]
      : this.tarsiImgs[scenario.tarsiPose];
    const partnerImg = this.partnerImgs[scenario.partner];

    drawFittedImage(ctx, tarsiImg, tarsiX, charBaseY + tarsiBob, tarsiH * 0.92, tarsiH);
    drawFittedImage(ctx, partnerImg, partnerX, charBaseY - 4 + partnerBob, partnerH * 0.95, partnerH);

    // Partner name badge
    const badgeW = compact ? 64 : 80;
    const badgeH = compact ? 22 : 26;
    const badgeY = r.y + r.h - badgeH - 10;
    drawRoundRect(ctx, partnerX - badgeW / 2, badgeY, badgeW, badgeH, badgeH / 2);
    ctx.fillStyle = 'rgba(255, 253, 245, 0.94)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = scenario.sceneBorder;
    ctx.stroke();
    ctx.font = `700 ${compact ? 12 : 14}px "VarelaRound", sans-serif`;
    ctx.fillStyle = '#5C3D1E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scenario.partnerLabel, partnerX, badgeY + badgeH / 2 + 1);

    // Speech bubble above Tarsi when resolved (celebrating the polite phrase!)
    if (this.resolved) {
      const bubbleW = Math.min(r.w * 0.56, compact ? 210 : 280);
      const bubbleH = compact ? 38 : 48;
      const bx = Math.max(r.x + 12, Math.min(r.x + r.w - bubbleW - 12, tarsiX + 18 - bubbleW * 0.35));
      const by = r.y + (compact ? 8 : 12);

      drawRoundRect(ctx, bx, by, bubbleW, bubbleH, 18);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#52C488';
      ctx.stroke();

      // Little tail toward Tarsi
      ctx.beginPath();
      ctx.moveTo(bx + 26, by + bubbleH - 1);
      ctx.lineTo(bx + 18, by + bubbleH + 10);
      ctx.lineTo(bx + 38, by + bubbleH - 1);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#52C488';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      let bFont = compact ? 14 : 18;
      ctx.font = `700 ${bFont}px "VarelaRound", sans-serif`;
      const txt = `"${scenario.winSpeech}"`;
      while (bFont > 11 && ctx.measureText(txt).width > bubbleW - 22) {
        bFont -= 1;
        ctx.font = `700 ${bFont}px "VarelaRound", sans-serif`;
      }
      ctx.fillStyle = '#1E7A4C';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, bx + bubbleW / 2, by + bubbleH / 2 + 1);
    } else if (this.feedbackTimer > 0 && this.feedbackText) {
      // Gentle coaching pill at top center of stage
      const pillW = Math.min(r.w - 28, compact ? 320 : 460);
      const pillH = compact ? 32 : 38;
      const px = r.x + (r.w - pillW) / 2;
      const py = r.y + 8;

      drawRoundRect(ctx, px, py, pillW, pillH, pillH / 2);
      ctx.fillStyle = 'rgba(255, 250, 236, 0.96)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#F4C57A';
      ctx.stroke();

      let fSize = compact ? 12 : 15;
      ctx.font = `700 ${fSize}px "VarelaRound", sans-serif`;
      while (fSize > 10 && ctx.measureText(this.feedbackText).width > pillW - 20) {
        fSize -= 1;
        ctx.font = `700 ${fSize}px "VarelaRound", sans-serif`;
      }
      ctx.fillStyle = this.feedbackColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.feedbackText, px + pillW / 2, py + pillH / 2 + 1);
    }

    ctx.restore();
    ctx.restore();
  }

  private drawScenarioProps(
    ctx: CanvasRenderingContext2D,
    time: number,
    r: Rect,
    kind: SopanRoundConfig['scenario']
  ): void {
    const midX = r.x + r.w * 0.50;
    const midY = r.y + r.h * 0.44;
    const propSize = Math.min(r.h * 0.34, 84);

    if (kind === 'tolong') {
      // High wooden shelf with teddy bear out of Tarsi's reach (drops down gently when resolved!)
      const shelfY = r.y + r.h * 0.28;
      const shelfW = Math.min(130, r.w * 0.26);
      drawRoundRect(ctx, midX - shelfW / 2, shelfY, shelfW, 12, 6);
      ctx.fillStyle = '#C98A4B';
      ctx.fill();
      ctx.strokeStyle = '#9C632D';
      ctx.lineWidth = 2;
      ctx.stroke();

      const toyY = this.resolved
        ? shelfY + Math.min(1, this.resolveT * 1.4) * (r.h * 0.30) - 24
        : shelfY - propSize * 0.44 + Math.sin(time * 2.5) * 2;
      drawFittedImage(ctx, this.propImgs.boneka, midX, toyY, propSize, propSize);
    } else if (kind === 'lapar') {
      // Thought bubble showing warm meal plate
      this.drawThoughtProp(ctx, midX, r.y + r.h * 0.33, propSize * 0.92, this.propImgs.plate, time);
    } else if (kind === 'haus') {
      // Thought bubble showing cool glass of water
      this.drawThoughtProp(ctx, midX, r.y + r.h * 0.33, propSize * 0.88, this.propImgs.gelas, time);
    } else if (kind === 'pinjam') {
      // Crayon held between Kelinci and Tarsi
      const cx = this.resolved ? midX - 20 : midX + 18;
      drawFittedImage(
        ctx,
        this.propImgs.crayon,
        cx,
        midY + Math.sin(time * 3) * 4,
        propSize * 0.95,
        propSize * 0.95
      );
    } else if (kind === 'salam') {
      // Cheerful rising morning sun in upper center
      const sunY = r.y + r.h * 0.25;
      const sunR = Math.min(28, r.h * 0.12);
      ctx.save();
      ctx.translate(midX, sunY);
      ctx.rotate(time * 0.4);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (sunR + 5), Math.sin(a) * (sunR + 5));
        ctx.lineTo(Math.cos(a) * (sunR + 13), Math.sin(a) * (sunR + 13));
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, sunR, 0, Math.PI * 2);
      ctx.fillStyle = '#FFE066';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#F4A926';
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'toilet') {
      // Thought bubble showing friendly toddler toilet icon
      this.drawThoughtProp(ctx, midX, r.y + r.h * 0.33, propSize * 0.90, this.propImgs.toilet, time);
    } else if (kind === 'terima_kasih') {
      // Gift box moving from Ibu toward Tarsi when resolved
      const gx = this.resolved ? midX - 18 : midX + 14;
      drawFittedImage(
        ctx,
        this.propImgs.hadiah,
        gx,
        midY + 8 + Math.sin(time * 3.2) * 3,
        propSize * 0.96,
        propSize * 0.96
      );
    } else if (kind === 'maaf') {
      // Toy blocks between Tarsi and Kelinci (tilted before resolved, upright after!)
      ctx.save();
      ctx.translate(midX, r.y + r.h * 0.68);
      if (!this.resolved) {
        ctx.rotate(0.28);
      }
      drawFittedImage(ctx, this.propImgs.balok, 0, 0, propSize * 0.96, propSize * 0.96);
      ctx.restore();
    }
  }

  private drawThoughtProp(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    img: HTMLImageElement,
    time: number
  ): void {
    const bob = Math.sin(time * 2.8) * 3;
    ctx.save();
    // Little thought trail dots from Tarsi
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = '#D8C7AF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx - size * 0.62, cy + size * 0.42, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - size * 0.46, cy + size * 0.28, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Main thought cloud circle
    ctx.beginPath();
    ctx.arc(cx, cy + bob, size * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#E5D3B8';
    ctx.stroke();

    drawFittedImage(ctx, img, cx, cy + bob, size * 0.84, size * 0.84);
    ctx.restore();
  }

  private drawChoiceTray(ctx: CanvasRenderingContext2D, time: number): void {
    const scenario = SOPAN_SCENARIO_DEFS[this.currentRound.scenario];
    const compact = this.isCompactPhone;

    for (const card of this.cards) {
      const def = SOPAN_CHOICE_DEFS[card.choiceId];
      const r = card.rect;
      const isTarget = card.choiceId === scenario.targetChoice;
      const isPressed = this.pressedChoiceId === card.choiceId;
      const isHinted = this.hintActive && isTarget && !this.resolved;

      const wobbleRot = card.wobbleT > 0 ? Math.sin(card.wobbleT * 28) * 0.08 * (card.wobbleT / 0.52) : 0;
      const popScale = card.popT > 0 ? 1 + Math.sin((card.popT / 0.7) * Math.PI) * 0.12 : 1;
      const hintScale = isHinted ? 1 + Math.sin(time * 5.2) * 0.04 : 1;
      const pressScale = isPressed ? 0.95 : 1;
      const sc = popScale * hintScale * pressScale;

      ctx.save();
      ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
      ctx.rotate(wobbleRot);
      ctx.scale(sc, sc);
      ctx.translate(-r.w / 2, -r.h / 2);

      if (card.dimmed && !this.resolved) {
        ctx.globalAlpha = 0.62;
      }

      // Soft drop shadow
      drawRoundRect(ctx, 0, 7, r.w, r.h, 24);
      ctx.fillStyle = 'rgba(92, 61, 30, 0.14)';
      ctx.fill();

      // Hint golden glow
      if (isHinted) {
        drawRoundRect(ctx, -5, -5, r.w + 10, r.h + 10, 28);
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)';
        ctx.lineWidth = 6;
        ctx.stroke();
      }

      // Card body
      drawRoundRect(ctx, 0, 0, r.w, r.h, 24);
      ctx.fillStyle = def.bgTint;
      ctx.fill();
      ctx.lineWidth = this.resolved && isTarget ? 5 : 3.5;
      ctx.strokeStyle = this.resolved && isTarget ? '#49B652' : def.borderColor;
      ctx.stroke();

      // Sprite illustration area (upper 68% of card)
      const artH = r.h * 0.64;
      const artCy = 10 + artH / 2;
      const img = this.choiceImgs[card.choiceId];
      drawFittedImage(ctx, img, r.w / 2, artCy, r.w * 0.72, artH * 0.92);

      // Caption pill at bottom of card
      const pillH = compact ? 34 : 42;
      const pillY = r.h - pillH - 8;
      const pillX = 8;
      const pillW = r.w - 16;

      drawRoundRect(ctx, pillX, pillY, pillW, pillH, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = def.borderColor;
      ctx.stroke();

      let fontSize = compact ? 13 : 16;
      ctx.font = `700 ${fontSize}px "VarelaRound", "Nunito", sans-serif`;
      const maxTextW = pillW - 14;
      while (fontSize > 10 && ctx.measureText(def.shortLabel).width > maxTextW) {
        fontSize -= 1;
        ctx.font = `700 ${fontSize}px "VarelaRound", "Nunito", sans-serif`;
      }
      ctx.fillStyle = '#4A3118';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.shortLabel, r.w / 2, pillY + pillH / 2 + 1, maxTextW);

      // Cute star badge on resolved polite card
      if (this.resolved && isTarget) {
        ctx.beginPath();
        ctx.arc(r.w - 22, 22, 16, 0, Math.PI * 2);
        ctx.fillStyle = '#52C488';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(r.w - 29, 22);
        ctx.lineTo(r.w - 24, 27);
        ctx.lineTo(r.w - 15, 17);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawFloatingHearts(ctx: CanvasRenderingContext2D): void {
    for (const p of this.hearts) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      drawHeart(ctx, p.x, p.y, p.size);
      ctx.fill();
      ctx.restore();
    }
  }
}
