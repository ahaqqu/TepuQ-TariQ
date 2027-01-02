import type { GameAudio } from './audio';
import { getChildName, getDeviceSpeechEnabled, getNightMode } from './childProfile';
import type {
  Rect,
  UmpetAnimalKind,
  UmpetHidingSpotKind,
  UmpetPlayMode,
  UmpetRoomRoundConfig,
  UmpetRoomSceneId,
  UmpetRoomSpotSpec,
  UmpetRoundConfig,
  UmpetStateSnapshot,
  UmpetSubPhase,
} from './types';
import {
  getUmpetRoomRoundConfig,
  getUmpetRoundConfig,
  getUmpetSetBounds,
  UMPET_ANIMAL_DEFS,
  UMPET_OFFSCREEN_PROMPT,
  UMPET_ROOM_SCENES,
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

interface UmpetRoomSpotInstance {
  spec: UmpetRoomSpotSpec;
  hasAnimal: boolean;
  rect: Rect;
  peekX: number;
  peekY: number;
  peekScale: number;
  wobbleT: number;
  emptyChecked: boolean;
  emptyBadgeT: number;
  revealT: number;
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
  private roomImgs: Partial<Record<UmpetRoomSceneId, HTMLImageElement>> = {};

  private playMode: UmpetPlayMode = 'ruangan';
  private subPhase: UmpetSubPhase = 'mode_select';

  private roundIndex = 0;
  private currentRound: UmpetRoundConfig = getUmpetRoundConfig(0);
  private currentRoomRound: UmpetRoomRoundConfig = getUmpetRoomRoundConfig(0);
  private spots: UmpetSpotInstance[] = [];
  private roomSpots: UmpetRoomSpotInstance[] = [];

  private promptRect: Rect = { x: 0, y: 0, w: 460, h: 64 };
  private modeKotakCardRect: Rect = { x: 0, y: 0, w: 280, h: 280 };
  private modeRuanganCardRect: Rect = { x: 0, y: 0, w: 280, h: 280 };
  private switchModeBtnRect: Rect = { x: 16, y: 650, w: 138, h: 44 };
  private sceneDrawRect: Rect = { x: 0, y: 0, w: 1280, h: 720 };

  private bannerText = 'Pilih Cara Bermain!';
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
    // Preload the 3 small hiding-spot props + 2 room scenes so mode selector & rooms render immediately
    for (const spotKind of ['semak', 'kotak', 'awan'] as UmpetHidingSpotKind[]) {
      this.spotImgs[spotKind] = this.loadImage(UMPET_SPOT_DEFS[spotKind].spritePath);
    }
    for (const sceneId of ['ruang_tamu', 'taman'] as UmpetRoomSceneId[]) {
      this.roomImgs[sceneId] = this.loadImage(UMPET_ROOM_SCENES[sceneId].imagePath);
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

  private getActiveTargetAnimal(): UmpetAnimalKind {
    return this.playMode === 'ruangan'
      ? this.currentRoomRound.targetAnimal
      : this.currentRound.targetAnimal;
  }

  private ensureRoundSpritesLoaded(): void {
    const animalKind = this.getActiveTargetAnimal();
    if (!this.animalImgs[animalKind]) {
      this.animalImgs[animalKind] = this.loadImage(UMPET_ANIMAL_DEFS[animalKind].spritePath);
    }
    if (this.playMode === 'kotak') {
      for (const spotKind of this.currentRound.spots) {
        if (!this.spotImgs[spotKind]) {
          this.spotImgs[spotKind] = this.loadImage(UMPET_SPOT_DEFS[spotKind].spritePath);
        }
      }
    } else {
      const sceneId = this.currentRoomRound.sceneId;
      if (!this.roomImgs[sceneId]) {
        this.roomImgs[sceneId] = this.loadImage(UMPET_ROOM_SCENES[sceneId].imagePath);
      }
    }
  }

  public getRoundIndex(): number {
    return this.roundIndex;
  }

  public setRoundIndex(index: number): void {
    this.roundIndex = Math.max(0, Math.floor(index));
  }

  public getPlayMode(): UmpetPlayMode {
    return this.playMode;
  }

  public getSubPhase(): UmpetSubPhase {
    return this.subPhase;
  }

  public openModeSelect(speakPrompt = true): void {
    this.subPhase = 'mode_select';
    this.found = false;
    this.locked = false;
    this.hintActive = false;
    this.idleTimer = 0;
    this.feedbackText = '';
    this.feedbackTimer = 0;
    this.soundBadgeText = '';
    this.soundBadgeT = 0;
    this.clearPending();
    this.bannerText = 'Pilih Cara Bermain!';
    this.promptPulseT = 0.65;
    this.layoutElements();

    this.audio.preloadVoiceKeys(['vo_umpet_choose_mode']);
    if (speakPrompt) {
      this.audio.playVoice(
        'vo_umpet_choose_mode',
        'Pilih cara bermain! Mode Kotak, atau Mode Ruangan?'
      );
    }
  }

  public selectMode(mode: UmpetPlayMode, startRoundIndex = 0, speakPrompt = true): void {
    this.playMode = mode;
    this.subPhase = 'playing';
    this.loadRound(startRoundIndex, speakPrompt);
  }

  public getProgressInSet(): { completed: number; total: number } {
    if (this.subPhase === 'mode_select') {
      return { completed: 0, total: 5 };
    }
    const bounds = getUmpetSetBounds(this.roundIndex);
    return {
      completed: bounds.posInSet + (this.found ? 1 : 0),
      total: bounds.totalInSet,
    };
  }

  public getState(): UmpetStateSnapshot {
    const bounds = getUmpetSetBounds(this.roundIndex);
    const targetAnimal = this.getActiveTargetAnimal();
    const targetSpotIndex =
      this.playMode === 'ruangan'
        ? Math.max(
            0,
            this.roomSpots.findIndex((s) => s.hasAnimal)
          )
        : this.currentRound.targetSpotIndex;
    return {
      mode: this.playMode,
      subPhase: this.subPhase,
      roomSceneId: this.currentRoomRound.sceneId,
      roundIndex: this.roundIndex,
      targetAnimal,
      spots: this.currentRound.spots.slice(),
      targetSpotIndex,
      found: this.found,
      completedInSet: this.subPhase === 'mode_select' ? 0 : bounds.posInSet + (this.found ? 1 : 0),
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
    this.subPhase = 'playing';
    this.roundIndex = Math.max(0, Math.floor(index));
    this.currentRound = getUmpetRoundConfig(this.roundIndex);
    this.currentRoomRound = getUmpetRoomRoundConfig(this.roundIndex);
    this.ensureRoundSpritesLoaded();

    this.found = false;
    this.revealElapsed = 0;
    this.soundBadgeText = '';
    this.soundBadgeT = 0;
    this.feedbackText = '';
    this.feedbackTimer = 0;
    this.rustleTimer = 1.2;
    this.rustleBurstT = 0.55;
    this.idleTimer = 0;
    this.hintActive = false;
    this.locked = false;
    this.clearPending();

    const animalDef = UMPET_ANIMAL_DEFS[this.getActiveTargetAnimal()];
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

    const sceneDef = UMPET_ROOM_SCENES[this.currentRoomRound.sceneId];
    this.roomSpots = sceneDef.spots.map((spec) => ({
      spec,
      hasAnimal: spec.id === this.currentRoomRound.targetSpotId,
      rect: { x: 0, y: 0, w: 120, h: 120 },
      peekX: 0,
      peekY: 0,
      peekScale: spec.peekScale ?? 1,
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
    if (this.subPhase === 'mode_select') {
      this.bannerText = 'Pilih Cara Bermain!';
      this.promptPulseT = 0.65;
      this.audio.playVoice(
        'vo_umpet_choose_mode',
        'Pilih cara bermain! Mode Kotak, atau Mode Ruangan?'
      );
      return;
    }
    if (this.locked) return;
    const animalDef = UMPET_ANIMAL_DEFS[this.getActiveTargetAnimal()];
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
    const promptH = compact ? 48 : 62;
    const promptW = Math.min(w - sidePad * 2, compact ? 420 : 580);
    const promptY = this.hudBottom + (compact ? 2 : 6);
    this.promptRect = {
      x: (w - promptW) / 2,
      y: promptY,
      w: promptW,
      h: promptH,
    };

    // Compact "Ganti Mode" button tucked cleanly in bottom-left safe corner
    const swW = compact ? 122 : 148;
    const swH = 44;
    this.switchModeBtnRect = {
      x: compact ? (this.isPortrait ? 14 : 28) : 20,
      y: h - swH - (this.isPortrait ? 26 : compact ? 18 : 18),
      w: swW,
      h: swH,
    };

    // 2. Mode Selector 2-card layout
    const selTop = this.promptRect.y + this.promptRect.h + (compact ? 16 : 28);
    const selBottomPad = compact ? 18 : 30;
    const selAvailH = Math.max(200, h - selTop - selBottomPad);
    const selAvailW = Math.max(280, w - sidePad * 2);

    if (this.isPortrait) {
      const gapY = 18;
      const cardW = Math.min(selAvailW, 340);
      const cardH = Math.min((selAvailH - gapY) / 2, 240);
      const totalH = cardH * 2 + gapY;
      const startY = selTop + (selAvailH - totalH) / 2;
      this.modeKotakCardRect = { x: (w - cardW) / 2, y: startY, w: cardW, h: cardH };
      this.modeRuanganCardRect = {
        x: (w - cardW) / 2,
        y: startY + cardH + gapY,
        w: cardW,
        h: cardH,
      };
    } else {
      const gapX = compact ? 18 : 32;
      const cardW = Math.min((selAvailW - gapX) / 2, 360);
      const cardH = Math.min(selAvailH * 0.9, compact ? 235 : 340);
      const totalW = cardW * 2 + gapX;
      const startX = (w - totalW) / 2;
      const startY = selTop + (selAvailH - cardH) / 2;
      this.modeKotakCardRect = { x: startX, y: startY, w: cardW, h: cardH };
      this.modeRuanganCardRect = { x: startX + cardW + gapX, y: startY, w: cardW, h: cardH };
    }

    // 3. Mode Kotak cards layout
    const count = this.spots.length;
    if (count > 0) {
      const topArea = this.promptRect.y + this.promptRect.h + (compact ? 18 : 30);
      const bottomPad = compact ? 58 : 68;
      const availH = Math.max(190, h - topArea - bottomPad);
      const availW = Math.max(280, w - sidePad * 2);

      if (this.isPortrait && count === 3) {
        const gapX = 16;
        const gapY = 18;
        const cardW = Math.min((availW - gapX) / 2, 230);
        const cardH = Math.min((availH - gapY) / 2, 230);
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
        const gap = compact ? 16 : 28;
        const maxCardW = count === 2 ? 320 : 285;
        const cardW = Math.min((availW - gap * (count - 1)) / count, maxCardW);
        const cardH = Math.min(availH * 0.88, compact ? 220 : 320, cardW * 1.15);
        const totalW = cardW * count + gap * (count - 1);
        const startX = (w - totalW) / 2;
        const startY = topArea + (availH - cardH) / 2 + (compact ? 4 : 8);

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

    // 4. Mode Ruangan full-screen environment framing & furniture hitboxes
    const imgAspect = 16 / 9;
    const viewAspect = w / Math.max(1, h);

    if (viewAspect >= 1.15) {
      // Landscape: full-bleed cover fit centered horizontally, slightly anchored so furniture sits nicely below HUD
      let drawW = w;
      let drawH = drawW / imgAspect;
      if (drawH < h) {
        drawH = h;
        drawW = drawH * imgAspect;
      }
      this.sceneDrawRect = {
        x: (w - drawW) / 2,
        y: (h - drawH) / 2,
        w: drawW,
        h: drawH,
      };
    } else {
      // Portrait phone: zoom 1.32x horizontally (all 5 spots in nx=[0.14..0.86] stay 100% visible)
      // with a gentle 1.16x vertical lift so the room feels lush and generous for toddler fingers
      const drawW = w * 1.32;
      const drawH = (drawW / imgAspect) * 1.16;
      const playTop = this.promptRect.y + this.promptRect.h + 14;
      const playBottom = this.switchModeBtnRect.y - 14;
      const centerY = (playTop + playBottom) / 2;
      this.sceneDrawRect = {
        x: (w - drawW) / 2,
        y: centerY - drawH / 2,
        w: drawW,
        h: drawH,
      };
    }

    const sr = this.sceneDrawRect;
    const minHit = compact ? 68 : 96;
    for (const spot of this.roomSpots) {
      const cx = sr.x + spot.spec.nx * sr.w;
      const cy = sr.y + spot.spec.ny * sr.h;
      const rw = Math.max(minHit, spot.spec.nw * sr.w);
      const rh = Math.max(minHit, spot.spec.nh * sr.h);
      spot.rect = {
        x: cx - rw / 2,
        y: cy - rh / 2,
        w: rw,
        h: rh,
      };
      spot.peekX = sr.x + spot.spec.peekX * sr.w;
      spot.peekY = sr.y + spot.spec.peekY * sr.h;
    }
  }

  public onPointerDown(_pointerId: number, x: number, y: number): void {
    // Prompt banner tap replays voiceover
    if (hitRect(x, y, this.promptRect, 10)) {
      if (!this.locked) {
        this.audio.playSfx('sfx_click');
        this.speakTargetPrompt();
      }
      return;
    }

    // Mode selection screen
    if (this.subPhase === 'mode_select') {
      if (hitRect(x, y, this.modeKotakCardRect, 10)) {
        this.audio.playSfx('sfx_click');
        this.selectMode('kotak', 0, true);
        return;
      }
      if (hitRect(x, y, this.modeRuanganCardRect, 10)) {
        this.audio.playSfx('sfx_click');
        this.selectMode('ruangan', 0, true);
        return;
      }
      return;
    }

    // Switch mode button (available whenever not locked mid-celebration)
    if (!this.locked && hitRect(x, y, this.switchModeBtnRect, 8)) {
      this.audio.playSfx('sfx_click');
      this.openModeSelect(true);
      return;
    }

    if (this.locked) return;

    if (this.playMode === 'kotak') {
      for (const spot of this.spots) {
        if (hitRect(x, y, spot.rect, 12)) {
          this.handleKotakSpotTap(spot);
          return;
        }
      }
    } else {
      // Mode Ruangan: check target spot first if overlapping slightly for toddler forgiveness
      const targetSpot = this.roomSpots.find((s) => s.hasAnimal);
      if (targetSpot && hitRect(x, y, targetSpot.rect, 18)) {
        this.handleRoomSpotTap(targetSpot);
        return;
      }
      for (const spot of this.roomSpots) {
        if (hitRect(x, y, spot.rect, 14)) {
          this.handleRoomSpotTap(spot);
          return;
        }
      }
    }
  }

  public onPointerMove(_pointerId: number, _x: number, _y: number): void {
    // Tap-only mini-game
  }

  public onPointerUp(_pointerId: number, _x: number, _y: number): void {
    // Tap-only mini-game
  }

  private triggerAnimalFound(cx: number, cy: number): void {
    const def = UMPET_ANIMAL_DEFS[this.getActiveTargetAnimal()];
    this.found = true;
    this.locked = true;
    this.revealElapsed = 0.001;
    this.feedbackTimer = 0;
    this.bannerText = def.winText;
    this.promptPulseT = 0.85;
    this.soundBadgeText = `Cilukba! ${def.onomatopoeia}`;
    this.soundBadgeT = 2.8;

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
  }

  private handleKotakSpotTap(spot: UmpetSpotInstance): void {
    this.idleTimer = 0;
    this.hintActive = false;

    if (spot.hasAnimal) {
      const cx = spot.rect.x + spot.rect.w / 2;
      const cy = spot.rect.y + spot.rect.h * 0.45;
      this.triggerAnimalFound(cx, cy);
    } else {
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

  private handleRoomSpotTap(spot: UmpetRoomSpotInstance): void {
    this.idleTimer = 0;
    this.hintActive = false;

    if (spot.hasAnimal) {
      const cx = spot.rect.x + spot.rect.w / 2;
      const cy = spot.rect.y + spot.rect.h * 0.42;
      this.triggerAnimalFound(cx, cy);
    } else {
      spot.wobbleT = 0.55;
      spot.emptyChecked = true;
      spot.emptyBadgeT = 1.7;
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
    if (this.subPhase === 'mode_select') {
      return;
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

    for (const rSpot of this.roomSpots) {
      if (rSpot.wobbleT > 0) {
        rSpot.wobbleT = Math.max(0, rSpot.wobbleT - dt);
      }
      if (rSpot.emptyBadgeT > 0) {
        rSpot.emptyBadgeT = Math.max(0, rSpot.emptyBadgeT - dt);
      }
      if (rSpot.hasAnimal && this.found) {
        rSpot.revealT = Math.min(1, rSpot.revealT + dt * 3.4);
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
        const isEnd =
          this.playMode === 'ruangan'
            ? this.currentRoomRound.isSetEnd
            : this.currentRound.isSetEnd;
        const offscreen =
          this.playMode === 'ruangan'
            ? this.currentRoomRound.offscreenPrompt
            : this.currentRound.offscreenPrompt;
        if (isEnd) {
          this.callbacks.onMilestoneComplete(offscreen || UMPET_OFFSCREEN_PROMPT);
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
        const animalDef = UMPET_ANIMAL_DEFS[this.getActiveTargetAnimal()];
        this.audio.playSoundEffect(animalDef.sfxKey, { volume: 0.3 });
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    if (this.subPhase === 'mode_select') {
      this.drawPromptBanner(ctx, time);
      this.drawModeSelector(ctx, time);
      return;
    }

    if (this.playMode === 'ruangan') {
      this.drawRoomEnvironment(ctx, time);
      this.drawPromptBanner(ctx, time);
      this.drawSwitchModeButton(ctx);
      return;
    }

    this.drawPromptBanner(ctx, time);
    for (const spot of this.spots) {
      this.drawHidingSpotCard(ctx, spot, time);
    }
    this.drawSwitchModeButton(ctx);
  }

  private drawModeSelector(ctx: CanvasRenderingContext2D, time: number): void {
    this.drawModeOptionCard(ctx, this.modeKotakCardRect, {
      title: 'Mode Kotak',
      subtitle: 'Ketuk kotak & semak',
      bgTint: '#FFF9E8',
      borderColor: '#F7C97E',
      accentColor: '#F4A926',
      mode: 'kotak',
      time,
    });

    this.drawModeOptionCard(ctx, this.modeRuanganCardRect, {
      title: 'Mode Ruangan',
      subtitle: 'Cari di dalam ruangan!',
      bgTint: '#EDFAF3',
      borderColor: '#7FD4A8',
      accentColor: '#52C488',
      mode: 'ruangan',
      time,
    });
  }

  private drawModeOptionCard(
    ctx: CanvasRenderingContext2D,
    r: Rect,
    opts: {
      title: string;
      subtitle: string;
      bgTint: string;
      borderColor: string;
      accentColor: string;
      mode: UmpetPlayMode;
      time: number;
    }
  ): void {
    const bob = Math.sin(opts.time * 2.4 + (opts.mode === 'ruangan' ? 1.4 : 0)) * 3;
    const cx = r.x + r.w / 2;

    ctx.save();
    ctx.translate(0, bob);

    // Card shadow
    drawRoundRect(ctx, r.x, r.y + 8, r.w, r.h, 30);
    ctx.fillStyle = 'rgba(100, 82, 60, 0.16)';
    ctx.fill();

    // Card base
    drawRoundRect(ctx, r.x, r.y, r.w, r.h, 30);
    ctx.fillStyle = opts.bgTint;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = opts.borderColor;
    ctx.stroke();

    // Preview window inside card
    const pad = this.isCompactPhone ? 12 : 16;
    const textAreaH = this.isCompactPhone ? 58 : 70;
    const prevX = r.x + pad;
    const prevY = r.y + pad;
    const prevW = r.w - pad * 2;
    const prevH = Math.max(80, r.h - pad * 2 - textAreaH);

    ctx.save();
    drawRoundRect(ctx, prevX, prevY, prevW, prevH, 20);
    ctx.clip();

    if (opts.mode === 'ruangan') {
      const roomImg = this.roomImgs.ruang_tamu;
      if (roomImg && roomImg.complete && roomImg.naturalWidth > 0) {
        // Cover-draw preview of the cozy living room
        const imgAspect = roomImg.naturalWidth / roomImg.naturalHeight;
        const boxAspect = prevW / prevH;
        let dw = prevW;
        let dh = prevH;
        let dx = prevX;
        let dy = prevY;
        if (boxAspect > imgAspect) {
          dh = prevW / imgAspect;
          dy = prevY + (prevH - dh) / 2;
        } else {
          dw = prevH * imgAspect;
          dx = prevX + (prevW - dw) / 2;
        }
        ctx.drawImage(roomImg, dx, dy, dw, dh);
      } else {
        ctx.fillStyle = '#E8F6EE';
        ctx.fillRect(prevX, prevY, prevW, prevH);
      }
      // "BARU!" badge in corner
      const badgeW = 68;
      const badgeH = 26;
      drawRoundRect(ctx, prevX + prevW - badgeW - 8, prevY + 8, badgeW, badgeH, 13);
      ctx.fillStyle = '#FF6B8B';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.font = '400 13px LilitaOne, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BARU!', prevX + prevW - badgeW / 2 - 8, prevY + 22);
    } else {
      // Soft pastel backdrop with kotak + semak props
      ctx.fillStyle = '#FFF3D4';
      ctx.fillRect(prevX, prevY, prevW, prevH);
      const propSize = Math.min(prevW * 0.44, prevH * 0.82);
      const kotakImg = this.spotImgs.kotak;
      const semakImg = this.spotImgs.semak;
      if (kotakImg && kotakImg.complete && kotakImg.naturalWidth > 0) {
        ctx.drawImage(
          kotakImg,
          cx - propSize * 0.92,
          prevY + (prevH - propSize) / 2 + 4,
          propSize,
          propSize
        );
      }
      if (semakImg && semakImg.complete && semakImg.naturalWidth > 0) {
        ctx.drawImage(
          semakImg,
          cx - propSize * 0.06,
          prevY + (prevH - propSize) / 2 + 4,
          propSize,
          propSize
        );
      }
    }
    ctx.restore();

    // Preview border
    drawRoundRect(ctx, prevX, prevY, prevW, prevH, 20);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Title & subtitle
    const titleSize = this.isCompactPhone ? 21 : 26;
    const subSize = this.isCompactPhone ? 13 : 15;
    ctx.font = `400 ${titleSize}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.title, cx, prevY + prevH + (this.isCompactPhone ? 22 : 27), r.w - 20);

    ctx.font = `700 ${subSize}px VarelaRound, sans-serif`;
    ctx.fillStyle = '#7A5B3E';
    ctx.fillText(opts.subtitle, cx, prevY + prevH + (this.isCompactPhone ? 44 : 52), r.w - 20);

    ctx.restore();
  }

  private drawSwitchModeButton(ctx: CanvasRenderingContext2D): void {
    const r = this.switchModeBtnRect;
    ctx.save();
    drawRoundRect(ctx, r.x, r.y + 3, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(74, 50, 31, 0.22)';
    ctx.fill();

    drawRoundRect(ctx, r.x, r.y, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(255, 253, 245, 0.94)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#F7C97E';
    ctx.stroke();

    const fontSize = this.isCompactPhone ? 13 : 15;
    ctx.font = `400 ${fontSize}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#5C3D1E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⇄ Ganti Mode', r.x + r.w / 2, r.y + r.h / 2 + 1, r.w - 16);
    ctx.restore();
  }

  private drawRoomEnvironment(ctx: CanvasRenderingContext2D, time: number): void {
    const sceneDef = UMPET_ROOM_SCENES[this.currentRoomRound.sceneId];
    const roomImg = this.roomImgs[this.currentRoomRound.sceneId];
    const animalDef = UMPET_ANIMAL_DEFS[this.currentRoomRound.targetAnimal];
    const sr = this.sceneDrawRect;

    const night = getNightMode();

    // 1. Seamless vertical gradient fill (day mode only; Night Mode shows starry night sky)
    if (!night) {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, this.viewportH);
      bgGrad.addColorStop(0, sceneDef.topBgColor);
      bgGrad.addColorStop(0.55, sceneDef.topBgColor);
      bgGrad.addColorStop(0.56, sceneDef.bottomBgColor);
      bgGrad.addColorStop(1, sceneDef.bottomBgColor);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.viewportW, this.viewportH);
    }

    // 2. Full-screen illustrated environment image
    if (roomImg && roomImg.complete && roomImg.naturalWidth > 0) {
      ctx.drawImage(roomImg, sr.x, sr.y, sr.w, sr.h);
      if (night) {
        ctx.fillStyle = 'rgba(11, 18, 42, 0.22)';
        ctx.fillRect(sr.x, sr.y, sr.w, sr.h);
      }
    }

    // Soft top scrim behind HUD & prompt banner so text stays super legible
    const topScrim = ctx.createLinearGradient(0, 0, 0, this.promptRect.y + this.promptRect.h + 24);
    if (night) {
      topScrim.addColorStop(0, 'rgba(9, 15, 36, 0.62)');
      topScrim.addColorStop(1, 'rgba(9, 15, 36, 0)');
    } else {
      topScrim.addColorStop(0, 'rgba(255, 248, 232, 0.55)');
      topScrim.addColorStop(1, 'rgba(255, 248, 232, 0)');
    }
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, this.viewportW, this.promptRect.y + this.promptRect.h + 24);

    // 3. Draw subtle checked markers, empty-tap feedback, peeking clue, idle hint, or joyful reveal
    const baseClueSize = Math.max(82, Math.min(148, sr.w * 0.11));

    for (const spot of this.roomSpots) {
      const cx = spot.rect.x + spot.rect.w / 2;
      const cy = spot.rect.y + spot.rect.h / 2;

      // Subtle soft check ring on already-checked empty furniture
      if (!spot.hasAnimal && spot.emptyChecked && !this.found) {
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(spot.rect.w, spot.rect.h) * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#98CDF0';
        ctx.stroke();
        ctx.restore();
      }

      // Gentle wobble ripple when tapping an empty furniture spot
      if (!spot.hasAnimal && spot.wobbleT > 0) {
        const p = 1 - spot.wobbleT / 0.55;
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.7;
        ctx.beginPath();
        ctx.arc(cx, cy, 18 + p * 44, 0, Math.PI * 2);
        ctx.strokeStyle = '#98CDF0';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }

      // Floating "Kosong!" pill on tapped empty furniture
      if (!spot.hasAnimal && spot.emptyBadgeT > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, spot.emptyBadgeT * 1.8);
        const fontSize = this.isCompactPhone ? 14 : 17;
        ctx.font = `400 ${fontSize}px LilitaOne, sans-serif`;
        const bw = 96;
        const bh = fontSize + 12;
        const bx = Math.max(10, Math.min(this.viewportW - bw - 10, cx - bw / 2));
        const by = Math.max(this.promptRect.y + this.promptRect.h + 8, spot.rect.y - 6);
        drawRoundRect(ctx, bx, by, bw, bh, bh / 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#98CDF0';
        ctx.stroke();
        ctx.fillStyle = '#4A321F';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Kosong', bx + bw / 2, by + bh / 2 + 1);
        ctx.restore();
      }

      // Target furniture: peeking clue + rustle sparkles OR joyful reveal!
      if (spot.hasAnimal) {
        if (!this.found) {
          // Draw peeking clue right at the furniture's edge
          const clueSize = baseClueSize * spot.peekScale;
          const wiggleX =
            this.rustleBurstT > 0
              ? Math.sin((this.rustleBurstT / 0.55) * Math.PI * 5) * 5
              : 0;
          this.drawPeekingClue(
            ctx,
            spot.peekX + wiggleX,
            spot.peekY + clueSize * 0.22,
            clueSize,
            'semak',
            animalDef.clueKind,
            time
          );

          // Cute rustle motion lines / sparkles when rustling
          if (this.rustleBurstT > 0) {
            const rp = this.rustleBurstT / 0.55;
            ctx.save();
            ctx.globalAlpha = Math.sin(rp * Math.PI) * 0.85;
            ctx.strokeStyle = '#FFFDF5';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            for (const dir of [-1, 1]) {
              ctx.beginPath();
              ctx.arc(
                spot.peekX + dir * (clueSize * 0.32),
                spot.peekY - clueSize * 0.1,
                12 + (1 - rp) * 10,
                dir < 0 ? Math.PI * 0.75 : -Math.PI * 0.25,
                dir < 0 ? Math.PI * 1.25 : Math.PI * 0.25
              );
              ctx.stroke();
            }
            ctx.restore();
          }

          // Idle hint golden pulsing halo & tap ripple after ~6.5s
          if (this.hintActive) {
            const glowPulse = 0.5 + 0.35 * Math.sin(time * 5.5);
            const rippleT = (time * 1.1) % 1;
            ctx.save();
            ctx.globalAlpha = glowPulse;
            ctx.beginPath();
            ctx.ellipse(
              cx,
              cy,
              spot.rect.w * 0.52,
              spot.rect.h * 0.52,
              0,
              0,
              Math.PI * 2
            );
            ctx.lineWidth = 5;
            ctx.strokeStyle = '#FFD166';
            ctx.stroke();

            ctx.globalAlpha = (1 - rippleT) * 0.85;
            ctx.beginPath();
            ctx.arc(cx, cy, 18 + rippleT * 42, 0, Math.PI * 2);
            ctx.strokeStyle = '#FFB703';
            ctx.lineWidth = 4.5;
            ctx.stroke();
            ctx.restore();
          }
        } else {
          // Animal springs out joyfully right in front of the furniture!
          const ease = 1 - Math.pow(1 - spot.revealT, 3);
          const hop = Math.abs(Math.sin(this.revealElapsed * 7.5)) * 14;
          const animalSize = Math.max(
            135,
            Math.min(230, Math.min(this.viewportW, this.viewportH) * 0.36)
          ) * (0.65 + 0.38 * ease);

          // Clamp reveal center comfortably inside viewport
          const rx = Math.max(
            animalSize * 0.55,
            Math.min(this.viewportW - animalSize * 0.55, cx)
          );
          const minY = this.promptRect.y + this.promptRect.h + animalSize * 0.52;
          const maxY = this.viewportH - animalSize * 0.52;
          const ry = Math.max(minY, Math.min(maxY, cy - ease * 18)) - hop;

          // Radiant golden sunburst glow behind revealed animal
          const grad = ctx.createRadialGradient(rx, ry, 10, rx, ry, animalSize * 0.72);
          grad.addColorStop(0, 'rgba(255, 224, 130, 0.92)');
          grad.addColorStop(0.6, 'rgba(255, 224, 130, 0.42)');
          grad.addColorStop(1, 'rgba(255, 224, 130, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(rx, ry, animalSize * 0.72, 0, Math.PI * 2);
          ctx.fill();

          const animalImg = this.animalImgs[this.currentRoomRound.targetAnimal];
          if (animalImg && animalImg.complete && animalImg.naturalWidth > 0) {
            ctx.drawImage(
              animalImg,
              rx - animalSize / 2,
              ry - animalSize / 2,
              animalSize,
              animalSize
            );
          }

          // Cilukba sound badge floating right above the revealed animal
          if (this.soundBadgeT > 0) {
            const badgeAlpha = Math.min(1, this.soundBadgeT * 2);
            ctx.save();
            ctx.globalAlpha = badgeAlpha;
            const fontSize = this.isCompactPhone ? 16 : 21;
            ctx.font = `400 ${fontSize}px LilitaOne, sans-serif`;
            const tw = ctx.measureText(this.soundBadgeText).width;
            const bw = Math.min(this.viewportW - 32, tw + 34);
            const bh = fontSize + 16;
            const bx = Math.max(12, Math.min(this.viewportW - bw - 12, rx - bw / 2));
            const by = Math.max(
              this.promptRect.y + this.promptRect.h + 8,
              ry - animalSize * 0.54 - bh
            );

            drawRoundRect(ctx, bx, by, bw, bh, bh / 2);
            ctx.fillStyle = animalDef.accentColor;
            ctx.fill();
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#FFFFFF';
            ctx.stroke();

            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.soundBadgeText, bx + bw / 2, by + bh / 2 + 1, bw - 16);
            ctx.restore();
          }
        }
      }
    }
  }

  private drawPromptBanner(ctx: CanvasRenderingContext2D, time: number): void {
    const r = this.promptRect;
    const animalDef = UMPET_ANIMAL_DEFS[this.getActiveTargetAnimal()];
    const pulse = this.promptPulseT > 0 ? 1 + Math.sin(this.promptPulseT * Math.PI * 3) * 0.03 : 1;
    const displayText =
      this.feedbackTimer > 0 && this.feedbackText ? this.feedbackText : this.bannerText;
    const borderColor =
      this.subPhase === 'mode_select'
        ? '#F4A926'
        : this.feedbackTimer > 0
        ? this.feedbackColor
        : this.found
        ? animalDef.accentColor
        : '#52C488';

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);

    drawRoundRect(ctx, -r.w / 2, -r.h / 2 + 4, r.w, r.h, r.h / 2);
    ctx.fillStyle = 'rgba(82, 196, 136, 0.18)';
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
