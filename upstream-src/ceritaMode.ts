import type { GameAudio } from './audio';
import { CERITA_STORIES, CERITA_VOICE_KEYS, getCeritaStory } from './ceritaData';
import { getNightMode } from './childProfile';
import type {
  CeritaPageDef,
  CeritaSceneActor,
  CeritaStateSnapshot,
  CeritaStoryDef,
  CeritaStoryId,
  CeritaSubPhase,
  Rect,
} from './types';

export interface CeritaModeCallbacks {
  onSparkle: (x: number, y: number, color: string, count?: number) => void;
  onStoryComplete: (storyId: CeritaStoryId) => void;
}

interface ActorRuntimeState {
  def: CeritaSceneActor;
  activated: boolean;
  animT: number; // 0..1 progress for fly/bloom/hop animations
  bounceT: number; // decaying bounce timer
  curNx: number;
  curNy: number;
  gone: boolean;
  bubbleText: string | null;
  bubbleTimer: number;
}

interface FloatingHeart {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  emoji: string;
  size: number;
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function pointInRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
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

export class CeritaMode {
  private audio: GameAudio;
  private callbacks: CeritaModeCallbacks;
  private images = new Map<string, HTMLImageElement>();

  private width = 960;
  private height = 640;

  private subPhase: CeritaSubPhase = 'book_select';
  private storyId: CeritaStoryId = 'hutan_bersih';
  private pageIndex = 0;
  private pageCompleted = false;
  private pageTime = 0;
  private actors: ActorRuntimeState[] = [];
  private floatingHearts: FloatingHeart[] = [];
  private reactionBannerText: string | null = null;
  private reactionBannerTimer = 0;
  private completeTime = 0;
  private completeSpeechDoneElapsed = 0;
  private binBounceT = 0;
  private friendBounceT = 0;

  // Hit rects computed each frame / layout
  private bookCardRects: Array<{ storyId: CeritaStoryId; rect: Rect }> = [];
  private stageRect: Rect = { x: 0, y: 0, w: 600, h: 360 };
  private prevBtnRect: Rect = { x: 0, y: 0, w: 64, h: 52 };
  private nextBtnRect: Rect = { x: 0, y: 0, w: 64, h: 52 };
  private captionBoxRect: Rect = { x: 0, y: 0, w: 400, h: 80 };
  private speakerBtnRect: Rect = { x: 0, y: 0, w: 48, h: 48 };
  private bookListBtnRect: Rect = { x: 0, y: 0, w: 96, h: 42 };
  private completeAgainBtnRect: Rect = { x: 0, y: 0, w: 180, h: 56 };
  private completeOtherBtnRect: Rect = { x: 0, y: 0, w: 180, h: 56 };

  constructor(audio: GameAudio, callbacks: CeritaModeCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
    this.preloadImages();
  }

  private preloadImages(): void {
    const paths = new Set<string>([
      'assets/sprites/mascot_idle.png',
      'assets/sprites/tarsi_senang.png',
      'assets/sprites/tarsi_ayo_lompat.png',
    ]);
    for (const story of CERITA_STORIES) {
      paths.add(story.coverBgPath);
      paths.add(story.coverHeroPath);
      paths.add(story.coverPropPath);
      for (const page of story.pages) {
        paths.add(page.bgPath);
        for (const actor of page.actors) {
          paths.add(actor.spritePath);
          if (actor.afterSpritePath) paths.add(actor.afterSpritePath);
        }
      }
    }
    for (const src of paths) {
      const img = new Image();
      img.src = src;
      this.images.set(src, img);
    }
  }

  private getImage(src: string): HTMLImageElement | null {
    const img = this.images.get(src);
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  private hudBottom = 72;

  public resize(
    width: number,
    height: number,
    _isPortrait?: boolean,
    _isCompactPhone?: boolean,
    hudBottom?: number
  ): void {
    this.width = Math.max(320, width);
    this.height = Math.max(280, height);
    if (typeof hudBottom === 'number' && Number.isFinite(hudBottom)) {
      this.hudBottom = hudBottom;
    }
    this.computeLayout();
  }

  public startSession(speakPrompt = true): void {
    this.audio.preloadVoiceKeys(CERITA_VOICE_KEYS);
    this.subPhase = 'book_select';
    this.pageIndex = 0;
    this.pageCompleted = false;
    this.pageTime = 0;
    this.floatingHearts = [];
    this.reactionBannerText = null;
    this.reactionBannerTimer = 0;
    this.computeLayout();
    if (speakPrompt) {
      this.audio.stopVoice();
      this.audio.playVoice('vo_cerita_choose');
    }
  }

  public selectStory(storyId: CeritaStoryId, speakPrompt = true): void {
    this.storyId = storyId;
    this.subPhase = 'reading';
    this.loadPage(0, speakPrompt);
  }

  public loadPage(index: number, speakPrompt = true): void {
    const story = this.getActiveStory();
    const clamped = Math.max(0, Math.min(story.pages.length - 1, index));
    this.pageIndex = clamped;
    this.subPhase = 'reading';
    this.pageTime = 0;
    this.pageCompleted = false;
    this.reactionBannerText = null;
    this.reactionBannerTimer = 0;
    this.binBounceT = 0;
    this.friendBounceT = 0;
    this.floatingHearts = [];

    const page = story.pages[clamped];
    this.actors = page.actors.map((def) => ({
      def,
      activated: false,
      animT: 0,
      bounceT: 0,
      curNx: def.nx,
      curNy: def.ny,
      gone: false,
      bubbleText: !def.interactive && def.speechBubble ? def.speechBubble : null,
      bubbleTimer: !def.interactive && def.speechBubble ? 999 : 0,
    }));

    this.computeLayout();
    if (speakPrompt) {
      this.audio.stopVoice();
      this.audio.playVoice(page.narrationVoiceKey);
    }
  }

  public speakCurrentPrompt(): void {
    this.audio.stopVoice();
    if (this.subPhase === 'book_select') {
      this.audio.playVoice('vo_cerita_choose');
    } else if (this.subPhase === 'reading') {
      const page = this.getActivePage();
      this.audio.playVoice(page.narrationVoiceKey);
    } else {
      this.audio.playVoice('vo_cerita_celebrate');
    }
  }

  public clearPending(): void {
    this.audio.stopVoice();
    this.floatingHearts = [];
    this.reactionBannerTimer = 0;
    this.completeSpeechDoneElapsed = 0;
  }

  public getActiveStory(): CeritaStoryDef {
    return getCeritaStory(this.storyId);
  }

  public getActivePage(): CeritaPageDef {
    const story = this.getActiveStory();
    return story.pages[this.pageIndex] ?? story.pages[0];
  }

  public getProgressInSet(): { completed: number; total: number } {
    if (this.subPhase === 'book_select') {
      return { completed: 0, total: 0 };
    }
    const total = this.getActiveStory().pages.length;
    if (this.subPhase === 'story_complete') {
      return { completed: total, total };
    }
    return {
      completed: Math.min(total, this.pageIndex + (this.pageCompleted ? 1 : 0)),
      total,
    };
  }

  public getState(): CeritaStateSnapshot {
    const story = this.getActiveStory();
    const page = this.getActivePage();
    const interactiveActors = this.actors.filter((a) => a.def.interactive);
    const doneCount = interactiveActors.filter((a) => a.activated).length;
    return {
      subPhase: this.subPhase,
      storyId: this.storyId,
      storyTitle: story.title,
      pageIndex: this.pageIndex,
      totalPages: story.pages.length,
      pageCompleted: this.pageCompleted,
      interactiveDone: doneCount,
      interactiveTotal: interactiveActors.length,
      captionText: this.subPhase === 'book_select' ? 'Pilih Buku Cerita Tarsi!' : page.caption,
      isNarrating: this.audio.isSpeaking(),
      currentNarrationKey:
        this.subPhase === 'reading'
          ? this.audio.getActiveVoiceKey() ?? page.narrationVoiceKey
          : this.audio.getActiveVoiceKey(),
    };
  }

  private computeLayout(): void {
    const w = this.width;
    const h = this.height;
    const isPortrait = h > w * 1.05;
    const isCompactLandscape = h <= 470 && w > h;
    const isCompactPhone = Math.min(w, h) <= 430;
    const topSafeY = Math.max(
      this.hudBottom + (isCompactLandscape ? 0 : 2),
      isCompactLandscape ? 54 : isCompactPhone ? 68 : 78
    );
    const sidePad = isCompactPhone ? 12 : Math.max(18, Math.round(w * 0.035));
    const bottomPad = isCompactLandscape ? 12 : isPortrait ? 24 : 18;

    // 1. Book picker layout (responsive multi-row grid for 7+ stories)
    this.bookCardRects = [];
    const headerH = isCompactLandscape ? 42 : isPortrait ? 58 : 74;
    const availY = topSafeY + headerH;
    const availH = Math.max(180, h - availY - bottomPad);
    const availW = w - sidePad * 2;
    const storyCount = CERITA_STORIES.length;

    const cols = isPortrait ? 2 : storyCount > 4 ? Math.ceil(storyCount / 2) : storyCount;
    const rows = Math.ceil(storyCount / cols);
    const gap = isCompactLandscape ? 8 : isPortrait ? 10 : 14;
    const cardW = Math.min(isPortrait ? 200 : 250, (availW - gap * (cols - 1)) / cols);
    const cardH = Math.min(isCompactLandscape ? 140 : isPortrait ? 156 : 215, (availH - gap * (rows - 1)) / rows);
    const totalGridH = cardH * rows + gap * (rows - 1);
    const startY = availY + Math.max(0, (availH - totalGridH) * 0.42);

    CERITA_STORIES.forEach((story, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const itemsInRow = row === rows - 1 ? storyCount - row * cols : cols;
      const rowW = cardW * itemsInRow + gap * (itemsInRow - 1);
      const rowStartX = (w - rowW) / 2;
      this.bookCardRects.push({
        storyId: story.id,
        rect: {
          x: rowStartX + col * (cardW + gap),
          y: startY + row * (cardH + gap),
          w: cardW,
          h: cardH,
        },
      });
    });

    // 2. Reading mode layout
    const subHeaderH = isCompactLandscape ? 36 : 44;
    const navBarH = isCompactLandscape ? 72 : isPortrait ? 132 : 104;
    const stageTop = topSafeY + subHeaderH + 6;
    const stageMaxH = Math.max(140, h - stageTop - navBarH - bottomPad - 10);
    const stageMaxW = Math.min(w - sidePad * 2, 960);

    // Keep storybook stage comfortably framed (approx 16:9 on landscape, taller on portrait)
    const targetAspect = isPortrait ? 1.02 : 1.72;
    let stageW = stageMaxW;
    let stageH = stageW / targetAspect;
    if (stageH > stageMaxH) {
      stageH = stageMaxH;
      stageW = Math.min(stageMaxW, stageH * targetAspect);
    }
    const stageX = (w - stageW) / 2;
    const stageY = stageTop + Math.max(0, (stageMaxH - stageH) * (isPortrait ? 0.25 : 0.45));
    this.stageRect = { x: stageX, y: stageY, w: stageW, h: stageH };

    // "Buku" switcher button aligned with top sub-header right edge of stage
    const bookBtnW = isCompactPhone ? 88 : 108;
    const bookBtnH = isCompactLandscape ? 34 : 38;
    this.bookListBtnRect = {
      x: Math.min(w - sidePad - bookBtnW, stageX + stageW - bookBtnW),
      y: topSafeY + 2,
      w: bookBtnW,
      h: bookBtnH,
    };

    // Bottom navigation & caption bar
    const navTop = stageY + stageH + (isCompactLandscape ? 8 : 10);
    const navW = Math.min(w - sidePad * 2, 960);
    const navX = (w - navW) / 2;

    if (isPortrait) {
      const capH = 68;
      this.captionBoxRect = { x: navX, y: navTop, w: navW, h: capH };
      const btnY = navTop + capH + 8;
      const btnH = 52;
      const btnW = Math.min(168, (navW - 14) / 2);
      this.prevBtnRect = { x: navX, y: btnY, w: btnW, h: btnH };
      this.nextBtnRect = { x: navX + navW - btnW, y: btnY, w: btnW, h: btnH };
    } else {
      const btnW = isCompactLandscape ? 116 : 138;
      const btnH = isCompactLandscape ? 54 : 64;
      const gap = 12;
      const barH = Math.max(btnH, isCompactLandscape ? 66 : 86);
      const btnY = navTop + (barH - btnH) / 2;
      this.prevBtnRect = { x: navX, y: btnY, w: btnW, h: btnH };
      this.nextBtnRect = { x: navX + navW - btnW, y: btnY, w: btnW, h: btnH };
      this.captionBoxRect = {
        x: navX + btnW + gap,
        y: navTop,
        w: Math.max(180, navW - btnW * 2 - gap * 2),
        h: barH,
      };
    }

    // Dedicated chunky speaker replay button (>=44x44px) anchored on left of caption box
    const spkSize = Math.max(44, Math.min(54, this.captionBoxRect.h - 14));
    this.speakerBtnRect = {
      x: this.captionBoxRect.x + 8,
      y: this.captionBoxRect.y + (this.captionBoxRect.h - spkSize) / 2,
      w: spkSize,
      h: spkSize,
    };

    // 3. Story Complete overlay buttons
    const modalW = Math.min(w - 32, 540);
    const modalH = Math.min(h - topSafeY - 32, isCompactLandscape ? 290 : 410);
    const modalX = (w - modalW) / 2;
    const modalY = topSafeY + (h - topSafeY - modalH) / 2;
    const cBtnH = isCompactLandscape ? 48 : 54;
    const cBtnGap = 14;
    const cBtnW = (modalW - 44 - cBtnGap) / 2;
    const cBtnY = modalY + modalH - cBtnH - 18;
    this.completeAgainBtnRect = { x: modalX + 22, y: cBtnY, w: cBtnW, h: cBtnH };
    this.completeOtherBtnRect = {
      x: modalX + 22 + cBtnW + cBtnGap,
      y: cBtnY,
      w: cBtnW,
      h: cBtnH,
    };
  }

  public onPointerDown(px: number, py: number): boolean {
    if (this.subPhase === 'book_select') {
      for (const item of this.bookCardRects) {
        if (pointInRect(px, py, item.rect)) {
          this.audio.playSfx('sfx_click');
          this.selectStory(item.storyId, true);
          return true;
        }
      }
      return false;
    }

    if (this.subPhase === 'story_complete') {
      if (pointInRect(px, py, this.completeAgainBtnRect)) {
        this.audio.playSfx('sfx_click');
        this.loadPage(0, true);
        return true;
      }
      if (pointInRect(px, py, this.completeOtherBtnRect)) {
        this.audio.playSfx('sfx_click');
        this.startSession(true);
        return true;
      }
      return false;
    }

    // Reading mode controls
    if (pointInRect(px, py, this.bookListBtnRect)) {
      this.audio.playSfx('sfx_click');
      this.startSession(true);
      return true;
    }

    if (pointInRect(px, py, this.prevBtnRect)) {
      if (this.pageIndex > 0) {
        this.audio.playSfx('sfx_click');
        this.loadPage(this.pageIndex - 1, true);
      }
      return true;
    }

    if (pointInRect(px, py, this.nextBtnRect)) {
      const story = this.getActiveStory();
      this.audio.playSfx('sfx_click');
      if (this.pageIndex < story.pages.length - 1) {
        this.loadPage(this.pageIndex + 1, true);
      } else {
        this.finishStory();
      }
      return true;
    }

    if (pointInRect(px, py, this.speakerBtnRect) || pointInRect(px, py, this.captionBoxRect)) {
      this.audio.playSfx('sfx_click', { volume: 0.65 });
      this.speakCurrentPrompt();
      return true;
    }

    // Check interactive actors on the storybook stage (reverse order so frontmost gets tapped first)
    const stage = this.stageRect;
    for (let i = this.actors.length - 1; i >= 0; i--) {
      const actor = this.actors[i];
      if (!actor.def.interactive || actor.gone) continue;
      const hitRect = this.getActorHitRect(actor, stage);
      if (pointInRect(px, py, hitRect)) {
        this.triggerActorInteraction(actor, hitRect.x + hitRect.w / 2, hitRect.y + hitRect.h / 2);
        return true;
      }
    }

    // Tapping a non-interactive character gives a cute friendly bounce
    for (let i = this.actors.length - 1; i >= 0; i--) {
      const actor = this.actors[i];
      if (actor.def.interactive || actor.gone) continue;
      const hitRect = this.getActorHitRect(actor, stage);
      if (pointInRect(px, py, hitRect)) {
        actor.bounceT = 0.45;
        this.audio.playSfx('sfx_pickup', { volume: 0.7 });
        this.spawnHearts(hitRect.x + hitRect.w / 2, hitRect.y + hitRect.h * 0.25, ['✨'], 2);
        return true;
      }
    }

    return false;
  }

  private getActorHitRect(actor: ActorRuntimeState, stage: Rect): Rect {
    const baseSize = Math.min(stage.w, stage.h) * actor.def.scale;
    // Generous toddler hit box (minimum 64x64)
    const hitSize = Math.max(64, baseSize * 1.18);
    const cx = stage.x + actor.curNx * stage.w;
    const cy = stage.y + actor.curNy * stage.h;
    return {
      x: cx - hitSize / 2,
      y: cy - hitSize / 2,
      w: hitSize,
      h: hitSize,
    };
  }

  private triggerActorInteraction(actor: ActorRuntimeState, cx: number, cy: number): void {
    const alreadyDone = actor.activated;
    actor.activated = true;
    actor.bounceT = 0.65;

    if (actor.def.sfxKey) {
      this.audio.playSoundEffect(actor.def.sfxKey);
    } else {
      this.audio.playSfx('sfx_star');
    }

    const story = this.getActiveStory();
    this.callbacks.onSparkle(cx, cy, story.accentColor, 20);

    if (actor.def.speechBubble) {
      actor.bubbleText = actor.def.speechBubble;
      actor.bubbleTimer = 3.2;
    }

    if (actor.def.actionKind === 'bloom') {
      this.spawnHearts(cx, cy - 18, ['🌸', '✨', '🦋'], 4);
    } else if (actor.def.actionKind === 'animal_happy') {
      this.spawnHearts(cx, cy - 26, ['💛', '✨', '😊'], 4);
    } else if (actor.def.actionKind === 'poof_clean') {
      this.spawnHearts(cx, cy - 16, ['🫧', '✨', '⭐'], 5);
    } else if (actor.def.actionKind === 'brush_teeth') {
      this.spawnHearts(cx, cy - 24, ['🫧', '✨', '🦷', '⭐'], 6);
      this.callbacks.onSparkle(cx, cy - 14, '#7BD8F8', 24);
    } else if (actor.def.actionKind === 'celebrate_burst') {
      const burstEmojis =
        this.storyId === 'sikat_gigi' ? ['🌙', '⭐', '✨', '💤'] : ['🌟', '💛', '✨', '🎉'];
      this.spawnHearts(cx, cy - 24, burstEmojis, 7);
      this.callbacks.onSparkle(cx, cy - 20, '#FFD166', 28);
    } else if (actor.def.actionKind === 'bounce_ball') {
      this.spawnHearts(cx, cy - 20, ['⭐', '✨', '🎈'], 5);
    } else {
      this.spawnHearts(cx, cy - 20, ['✨', '💛'], 3);
    }

    // Check if all interactive targets on this page are now completed
    const allDone = this.actors
      .filter((a) => a.def.interactive)
      .every((a) => a.activated);

    if (allDone && !this.pageCompleted) {
      this.pageCompleted = true;
      const page = this.getActivePage();
      this.reactionBannerText = page.reactionText;
      this.reactionBannerTimer = 4.2;

      // Upgrade Tarsi or other supporting characters to their happy afterSpritePath
      for (const other of this.actors) {
        if (!other.def.interactive && other.def.afterSpritePath) {
          other.activated = true;
          other.bounceT = 0.6;
        }
      }

      if (page.reactionVoiceKey) {
        this.audio.stopVoice();
        this.audio.playVoice(page.reactionVoiceKey);
      }
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(18);
        } catch {
          // ignore
        }
      }
    } else if (alreadyDone && actor.def.actionKind === 'celebrate_burst') {
      this.audio.playSfx('sfx_star');
    }
  }

  private finishStory(): void {
    this.subPhase = 'story_complete';
    this.completeTime = 0;
    this.completeSpeechDoneElapsed = 0;
    this.audio.stopVoice();
    this.audio.playSfx('sfx_fanfare');
    this.audio.playVoice('vo_cerita_celebrate');
    this.callbacks.onSparkle(this.width * 0.5, this.height * 0.35, '#FFD166', 36);
    this.callbacks.onStoryComplete(this.storyId);
  }

  private spawnHearts(x: number, y: number, emojis: string[], count: number): void {
    for (let i = 0; i < count; i++) {
      this.floatingHearts.push({
        x: x + (Math.random() - 0.5) * 64,
        y: y + (Math.random() - 0.5) * 24,
        vy: -36 - Math.random() * 28,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.55,
        emoji: emojis[i % emojis.length],
        size: 20 + Math.random() * 8,
      });
    }
  }

  public update(dt: number): void {
    this.pageTime += dt;
    if (this.subPhase === 'story_complete') {
      this.completeTime += dt;
      if (this.completeTime >= 2.2 && !this.audio.isSpeaking()) {
        this.completeSpeechDoneElapsed += dt;
        if (this.completeSpeechDoneElapsed >= 2.6) {
          this.startSession(true);
          return;
        }
      }
    }
    if (this.reactionBannerTimer > 0) {
      this.reactionBannerTimer = Math.max(0, this.reactionBannerTimer - dt);
    }
    if (this.binBounceT > 0) {
      this.binBounceT = Math.max(0, this.binBounceT - dt);
    }
    if (this.friendBounceT > 0) {
      this.friendBounceT = Math.max(0, this.friendBounceT - dt);
    }

    for (const actor of this.actors) {
      if (actor.bounceT > 0) {
        actor.bounceT = Math.max(0, actor.bounceT - dt);
      }
      if (actor.bubbleTimer > 0 && actor.bubbleTimer < 900) {
        actor.bubbleTimer = Math.max(0, actor.bubbleTimer - dt);
        if (actor.bubbleTimer === 0) {
          actor.bubbleText = null;
        }
      }

      if (actor.activated && actor.animT < 1) {
        const speed =
          actor.def.actionKind === 'fly_to_target' || actor.def.actionKind === 'share_to_friend'
            ? 1.9
            : actor.def.actionKind === 'poof_clean'
            ? 2.8
            : 2.5;
        actor.animT = Math.min(1, actor.animT + dt * speed);

        if (actor.def.actionKind === 'poof_clean' && actor.animT >= 1) {
          actor.gone = true;
        }

        if (
          (actor.def.actionKind === 'fly_to_target' ||
            actor.def.actionKind === 'share_to_friend') &&
          typeof actor.def.targetNx === 'number' &&
          typeof actor.def.targetNy === 'number'
        ) {
          const t = actor.animT;
          const ease = 1 - Math.pow(1 - t, 3);
          const arcY = -Math.sin(t * Math.PI) * 0.22;
          actor.curNx = actor.def.nx + (actor.def.targetNx - actor.def.nx) * ease;
          actor.curNy = actor.def.ny + (actor.def.targetNy - actor.def.ny) * ease + arcY;

          if (actor.animT >= 1) {
            if (actor.def.actionKind === 'fly_to_target') {
              actor.gone = true;
              this.binBounceT = 0.45;
              const bx = this.stageRect.x + actor.def.targetNx * this.stageRect.w;
              const by = this.stageRect.y + actor.def.targetNy * this.stageRect.h;
              this.callbacks.onSparkle(bx, by, '#52C488', 16);
            } else {
              this.friendBounceT = 0.55;
            }
          }
        }
      }
    }

    // Update floating hearts/sparkles
    for (let i = this.floatingHearts.length - 1; i >= 0; i--) {
      const fh = this.floatingHearts[i];
      fh.life += dt;
      fh.y += fh.vy * dt;
      if (fh.life >= fh.maxLife) {
        this.floatingHearts.splice(i, 1);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, time: number): void {
    this.computeLayout();

    if (!getNightMode()) {
      // Warm storybook parchment backdrop (day mode)
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      grad.addColorStop(0, '#FFF8E3');
      grad.addColorStop(1, '#FCEEC7');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    if (this.subPhase === 'book_select') {
      this.renderBookPicker(ctx, time);
    } else if (this.subPhase === 'reading') {
      this.renderReadingScene(ctx, time);
    } else {
      this.renderReadingScene(ctx, time);
      this.renderStoryCompleteOverlay(ctx, time);
    }
  }

  private renderBookPicker(ctx: CanvasRenderingContext2D, time: number): void {
    const isCompactLandscape = this.height <= 470 && this.width > this.height;
    const isCompactPhone = Math.min(this.width, this.height) <= 430;
    const topSafeY = Math.max(
      this.hudBottom + (isCompactLandscape ? 0 : 2),
      isCompactLandscape ? 54 : isCompactPhone ? 68 : 78
    );

    // Header pill: "📚 Buku Cerita Tarsi"
    ctx.save();
    const titleText = '📚 Buku Cerita Tarsi';
    ctx.font = `400 ${isCompactLandscape ? 20 : isCompactPhone ? 22 : 30}px LilitaOne, sans-serif`;
    const titleW = Math.min(this.width - 24, ctx.measureText(titleText).width + 40);
    const pillH = isCompactLandscape ? 36 : isCompactPhone ? 42 : 48;
    const pillX = (this.width - titleW) / 2;
    const pillY = topSafeY + 2;

    drawRoundRect(ctx, pillX, pillY, titleW, pillH, pillH / 2);
    ctx.fillStyle = '#FFFDF5';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#F4B942';
    ctx.stroke();

    ctx.fillStyle = '#D95D39';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(titleText, this.width / 2, pillY + pillH / 2 + 1, titleW - 20);

    if (!isCompactLandscape) {
      ctx.font = `700 ${isCompactPhone ? 12.5 : 15}px VarelaRound, sans-serif`;
      ctx.fillStyle = '#7A542E';
      ctx.fillText(
        'Ketuk buku untuk membaca bersama Tarsi!',
        this.width / 2,
        pillY + pillH + 12,
        this.width - 24
      );
    }
    ctx.restore();

    // Render illustrated book cover cards
    for (let i = 0; i < this.bookCardRects.length; i++) {
      const { storyId, rect } = this.bookCardRects[i];
      const story = getCeritaStory(storyId);
      const bob = Math.sin(time * 2.2 + i * 1.4) * 3;
      this.renderBookCoverCard(ctx, story, rect, bob, isCompactLandscape);
    }
  }

  private renderBookCoverCard(
    ctx: CanvasRenderingContext2D,
    story: CeritaStoryDef,
    rect: Rect,
    bob: number,
    isCompact: boolean
  ): void {
    ctx.save();
    const { x, y, w, h } = rect;
    const tight = isCompact || h < 175 || w < 210;
    const r = tight ? 18 : 28;

    // Book drop shadow + spine accent
    drawRoundRect(ctx, x, y + (tight ? 4 : 7), w, h, r);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.16)';
    ctx.fill();

    drawRoundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = story.bgTint;
    ctx.fill();
    ctx.lineWidth = tight ? 3 : 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Outer colored book border
    drawRoundRect(ctx, x + 2, y + 2, w - 4, h - 4, r - 2);
    ctx.lineWidth = tight ? 2.2 : 3;
    ctx.strokeStyle = story.borderColor;
    ctx.stroke();

    // Book spine stripe on left
    ctx.save();
    drawRoundRect(ctx, x + 4, y + 4, w - 8, h - 8, r - 4);
    ctx.clip();
    ctx.fillStyle = story.accentColor;
    ctx.globalAlpha = 0.2;
    ctx.fillRect(x + 4, y + 4, tight ? 10 : 16, h - 8);
    ctx.restore();

    // Compute guaranteed non-overlapping vertical bands from bottom up:
    // [cover window] -> [title] -> [optional subtitle] -> [Baca! CTA]
    const pad = tight ? 7 : 16;
    const spineOff = tight ? 5 : 8;
    const ctaH = tight ? Math.min(26, Math.max(22, Math.round(h * 0.19))) : 38;
    const ctaBottomPad = tight ? 6 : 14;
    const ctaY = y + h - ctaH - ctaBottomPad;

    const titleFont = tight ? (w < 175 ? 12.5 : 14) : 22;
    const titleH = Math.ceil(titleFont * 1.15);
    const showSubtitle = h >= 180;
    const subFont = tight ? 11 : 13.5;
    const subH = showSubtitle ? Math.ceil(subFont * 1.25) : 0;
    const textBlockH = titleH + (showSubtitle ? subH + 3 : 0);
    const textGapAboveCta = tight ? 4 : 8;
    const textTop = ctaY - textGapAboveCta - textBlockH;

    // Illustrated cover preview window (strictly above textTop)
    const coverX = x + pad + spineOff;
    const coverW = Math.max(40, w - pad * 2 - spineOff);
    const coverY = y + pad;
    const coverH = Math.max(36, textTop - coverY - (tight ? 5 : 10));
    const coverR = tight ? 12 : 18;

    ctx.save();
    drawRoundRect(ctx, coverX, coverY, coverW, coverH, coverR);
    ctx.clip();

    const bgImg = this.getImage(story.coverBgPath);
    if (bgImg) {
      this.drawImageCover(ctx, bgImg, coverX, coverY, coverW, coverH);
    } else {
      ctx.fillStyle = story.borderColor;
      ctx.fillRect(coverX, coverY, coverW, coverH);
    }

    // Hero Tarsi + prop on cover
    const heroImg = this.getImage(story.coverHeroPath);
    if (heroImg) {
      const heroH = coverH * 0.78;
      const heroW = heroH * (heroImg.naturalWidth / heroImg.naturalHeight);
      ctx.drawImage(
        heroImg,
        coverX + coverW * 0.34 - heroW / 2,
        coverY + coverH - heroH + 4 + bob * 0.5,
        heroW,
        heroH
      );
    }
    const propImg = this.getImage(story.coverPropPath);
    if (propImg) {
      const propH = coverH * 0.54;
      const propW = propH * (propImg.naturalWidth / propImg.naturalHeight);
      ctx.drawImage(
        propImg,
        coverX + coverW * 0.72 - propW / 2,
        coverY + coverH - propH - 2,
        propW,
        propH
      );
    }

    ctx.restore();

    // Cover border
    drawRoundRect(ctx, coverX, coverY, coverW, coverH, coverR);
    ctx.lineWidth = tight ? 2 : 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Educational lesson badge on top-left of cover (clamped inside cover width)
    const badgeFont = tight ? 9.5 : 12.5;
    ctx.font = `700 ${badgeFont}px VarelaRound, sans-serif`;
    const badgePad = tight ? 10 : 18;
    const maxBadgeW = Math.max(40, coverW - 10);
    const badgeW = Math.min(maxBadgeW, ctx.measureText(story.lessonBadge).width + badgePad);
    const badgeH = tight ? 18 : 26;
    const badgeOff = tight ? 5 : 8;
    drawRoundRect(ctx, coverX + badgeOff, coverY + badgeOff, badgeW, badgeH, badgeH / 2);
    ctx.fillStyle = 'rgba(255, 253, 245, 0.94)';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = story.accentColor;
    ctx.stroke();
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      story.lessonBadge,
      coverX + badgeOff + badgePad / 2,
      coverY + badgeOff + badgeH / 2 + 0.5,
      badgeW - badgePad
    );

    // Title & optional subtitle (clamped strictly inside card width)
    const centerX = x + spineOff / 2 + w / 2;
    const maxTextW = Math.max(60, w - pad * 2 - spineOff - 4);
    ctx.font = `400 ${titleFont}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(story.title, centerX, textTop, maxTextW);

    if (showSubtitle) {
      ctx.font = `700 ${subFont}px VarelaRound, sans-serif`;
      ctx.fillStyle = '#7A5B3E';
      ctx.fillText(story.subtitle, centerX, textTop + titleH + 3, maxTextW);
    }

    // Chunky "Baca!" pill at bottom
    const ctaW = Math.min(w - 22, tight ? 96 : 136);
    const ctaX = centerX - ctaW / 2;
    drawRoundRect(ctx, ctaX, ctaY, ctaW, ctaH, ctaH / 2);
    ctx.fillStyle = story.accentColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.font = `400 ${tight ? 13 : 18}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📖 Baca!', centerX, ctaY + ctaH / 2 + 1, ctaW - 12);

    ctx.restore();
  }

  private renderReadingScene(ctx: CanvasRenderingContext2D, time: number): void {
    const story = this.getActiveStory();
    const page = this.getActivePage();
    const stage = this.stageRect;
    const isCompactLandscape = this.height <= 470 && this.width > this.height;
    const isCompactPhone = Math.min(this.width, this.height) <= 430;
    const topSafeY = Math.max(
      this.hudBottom + (isCompactLandscape ? 0 : 2),
      isCompactLandscape ? 54 : isCompactPhone ? 68 : 78
    );

    // 1. Sub-header: Story title + page counter + "Buku" switcher button
    ctx.save();
    const pageLabel = `${story.shortTitle}  •  ${this.pageIndex + 1} / ${story.pages.length}`;
    ctx.font = `400 ${isCompactLandscape ? 16 : isCompactPhone ? 15 : 19}px LilitaOne, sans-serif`;
    const pillMaxW = Math.max(140, this.bookListBtnRect.x - stage.x - 10);
    const pillW = Math.min(pillMaxW, ctx.measureText(pageLabel).width + 28);
    const pillH = isCompactLandscape ? 34 : 38;
    const pillX = stage.x;
    const pillY = topSafeY + 2;

    drawRoundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = '#FFFDF5';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = story.borderColor;
    ctx.stroke();

    ctx.fillStyle = '#5C3D1E';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pageLabel, pillX + pillW / 2, pillY + pillH / 2 + 1, pillW - 16);

    // "Buku" button
    const bRect = this.bookListBtnRect;
    drawRoundRect(ctx, bRect.x, bRect.y, bRect.w, bRect.h, bRect.h / 2);
    ctx.fillStyle = '#FFFDF5';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#F4B942';
    ctx.stroke();
    ctx.font = `400 ${isCompactPhone ? 14 : 16}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#7A4C00';
    ctx.fillText('📚 Buku', bRect.x + bRect.w / 2, bRect.y + bRect.h / 2 + 1);
    ctx.restore();

    // 2. Open Picture-Book Illustrated Stage
    ctx.save();
    const radius = isCompactLandscape ? 20 : 28;
    // Soft paper drop shadow
    drawRoundRect(ctx, stage.x, stage.y + 6, stage.w, stage.h, radius);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.16)';
    ctx.fill();

    // Clipped illustration area
    ctx.save();
    drawRoundRect(ctx, stage.x, stage.y, stage.w, stage.h, radius);
    ctx.clip();

    const bgImg = this.getImage(page.bgPath);
    if (bgImg) {
      this.drawImageCover(ctx, bgImg, stage.x, stage.y, stage.w, stage.h);
    } else {
      ctx.fillStyle = '#DDF5DF';
      ctx.fillRect(stage.x, stage.y, stage.w, stage.h);
    }

    // Subtle center book crease shadow for storybook charm
    const creaseGrad = ctx.createLinearGradient(
      stage.x + stage.w * 0.47,
      0,
      stage.x + stage.w * 0.53,
      0
    );
    creaseGrad.addColorStop(0, 'rgba(92, 61, 30, 0)');
    creaseGrad.addColorStop(0.5, 'rgba(92, 61, 30, 0.08)');
    creaseGrad.addColorStop(1, 'rgba(92, 61, 30, 0)');
    ctx.fillStyle = creaseGrad;
    ctx.fillRect(stage.x + stage.w * 0.47, stage.y, stage.w * 0.06, stage.h);

    // Draw all scene actors (characters & props)
    for (const actor of this.actors) {
      if (actor.gone) continue;
      this.renderActor(ctx, actor, stage, time);
    }

    // Interactive hint badge on top-center of stage when waiting for tap
    if (!this.pageCompleted && page.hintLabel) {
      const pulse = 1 + Math.sin(time * 4.2) * 0.03;
      ctx.save();
      ctx.translate(stage.x + stage.w / 2, stage.y + (isCompactLandscape ? 22 : 28));
      ctx.scale(pulse, pulse);
      ctx.font = `400 ${isCompactLandscape ? 14 : 16}px LilitaOne, sans-serif`;
      const hintText = `👆 ${page.hintLabel}`;
      const hw = ctx.measureText(hintText).width + 26;
      const hh = isCompactLandscape ? 28 : 34;
      drawRoundRect(ctx, -hw / 2, -hh / 2, hw, hh, hh / 2);
      ctx.fillStyle = 'rgba(255, 248, 220, 0.94)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#F4A926';
      ctx.stroke();
      ctx.fillStyle = '#8C4E00';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hintText, 0, 1);
      ctx.restore();
    } else if (this.reactionBannerText && this.reactionBannerTimer > 0) {
      ctx.save();
      ctx.font = `400 ${isCompactLandscape ? 14 : 17}px LilitaOne, sans-serif`;
      const text = `✨ ${this.reactionBannerText}`;
      const maxW = stage.w - 28;
      const rw = Math.min(maxW, ctx.measureText(text).width + 30);
      const rh = isCompactLandscape ? 30 : 36;
      const rx = stage.x + (stage.w - rw) / 2;
      const ry = stage.y + (isCompactLandscape ? 8 : 12);
      drawRoundRect(ctx, rx, ry, rw, rh, rh / 2);
      ctx.fillStyle = 'rgba(255, 253, 245, 0.95)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = story.accentColor;
      ctx.stroke();
      ctx.fillStyle = '#4A321F';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, rx + rw / 2, ry + rh / 2 + 1, rw - 16);
      ctx.restore();
    }

    // Floating hearts/emojis
    for (const fh of this.floatingHearts) {
      const alpha = 1 - Math.max(0, (fh.life - fh.maxLife * 0.55) / (fh.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `${Math.round(fh.size)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fh.emoji, fh.x, fh.y);
      ctx.restore();
    }

    ctx.restore();

    // Thick cream storybook frame border
    drawRoundRect(ctx, stage.x, stage.y, stage.w, stage.h, radius);
    ctx.lineWidth = isCompactLandscape ? 4 : 6;
    ctx.strokeStyle = '#FFFDF5';
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = story.borderColor;
    ctx.stroke();
    ctx.restore();

    // 3. Bottom Story Caption & Previous/Next Navigation Bar
    this.renderBottomControls(ctx, story, page, time);
  }

  private renderActor(
    ctx: CanvasRenderingContext2D,
    actor: ActorRuntimeState,
    stage: Rect,
    time: number
  ): void {
    const cx = stage.x + actor.curNx * stage.w;
    const cy = stage.y + actor.curNy * stage.h;
    const baseSize = Math.min(stage.w, stage.h) * actor.def.scale;

    // Gentle pulsing golden halo behind un-tapped interactive items
    if (actor.def.interactive && !actor.activated) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
      const glowR = baseSize * (0.58 + pulse * 0.14);
      ctx.save();
      const g = ctx.createRadialGradient(cx, cy, glowR * 0.15, cx, cy, glowR);
      g.addColorStop(0, 'rgba(255, 224, 102, 0.65)');
      g.addColorStop(0.7, 'rgba(255, 209, 102, 0.25)');
      g.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Dashed soft ring
      ctx.strokeStyle = `rgba(255, 253, 245, ${0.55 + pulse * 0.35})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, baseSize * 0.48 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const useAfter = actor.activated && Boolean(actor.def.afterSpritePath);
    const spriteSrc = useAfter ? actor.def.afterSpritePath! : actor.def.spritePath;
    const img = this.getImage(spriteSrc);

    let scaleX = 1;
    let scaleY = 1;
    let offsetY = 0;
    let rot = 0;

    // Idle gentle breathing
    if (!actor.activated) {
      if (actor.def.interactive) {
        offsetY = Math.sin(time * 3.8 + actor.def.nx * 8) * 4;
        rot = Math.sin(time * 3.1 + actor.def.nx * 5) * 0.05;
      } else {
        offsetY = Math.sin(time * 2.2 + actor.def.nx * 6) * 2;
      }
    }

    // Active animations
    if (actor.bounceT > 0) {
      const b = Math.sin((actor.bounceT / 0.65) * Math.PI);
      offsetY -= b * 18;
      scaleX = 1 + b * 0.12;
      scaleY = 1 - b * 0.06;
    }

    if ((actor.def.id === 'bin' || actor.def.id === 'sikat_gigi') && this.binBounceT > 0) {
      const b = Math.sin((this.binBounceT / 0.45) * Math.PI);
      scaleX = 1 + b * 0.15;
      scaleY = 1 - b * 0.1;
    }

    if (
      (actor.def.id === 'kelinci' || actor.def.id === 'kucing' || actor.def.id === 'tarsi') &&
      this.friendBounceT > 0
    ) {
      const b = Math.sin((this.friendBounceT / 0.55) * Math.PI);
      offsetY -= b * 16;
      scaleX = 1 + b * 0.08;
      scaleY = 1 + b * 0.08;
    }

    if (actor.activated && actor.def.actionKind === 'bloom') {
      const pop = 0.75 + 0.4 * Math.min(1, actor.animT * 1.4);
      scaleX *= pop;
      scaleY *= pop;
    }

    if (actor.activated && actor.def.actionKind === 'poof_clean') {
      const shrink = Math.max(0.05, 1 - actor.animT * 0.95);
      scaleX *= shrink;
      scaleY *= shrink;
      offsetY -= actor.animT * 26;
      rot = actor.animT * Math.PI * 1.4;
    }

    if (actor.activated && actor.def.actionKind === 'brush_teeth') {
      const wiggle = Math.sin(this.pageTime * 11) * 0.06;
      rot += wiggle;
      offsetY -= Math.abs(Math.sin(this.pageTime * 6)) * 6;
    }

    if (actor.activated && actor.def.actionKind === 'bounce_ball') {
      const wave = Math.sin(this.pageTime * 5.2);
      offsetY -= Math.abs(wave) * 32;
      rot = this.pageTime * 4;
    }

    if (actor.activated && actor.def.actionKind === 'fly_to_target') {
      const shrink = 1 - actor.animT * 0.55;
      scaleX *= shrink;
      scaleY *= shrink;
      rot = actor.animT * Math.PI * 2;
    }

    if (actor.activated && actor.def.actionKind === 'share_to_friend') {
      const shrink = 1 - actor.animT * 0.28;
      scaleX *= shrink;
      scaleY *= shrink;
    }

    ctx.save();
    if (actor.activated && actor.def.actionKind === 'poof_clean') {
      ctx.globalAlpha = Math.max(0, 1 - actor.animT);
    }
    ctx.translate(cx, cy + offsetY);
    ctx.rotate(rot);
    ctx.scale(scaleX, scaleY);

    // Soft ground shadow
    ctx.fillStyle = 'rgba(74, 50, 31, 0.15)';
    ctx.beginPath();
    ctx.ellipse(0, baseSize * 0.42, baseSize * 0.34, baseSize * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    if (img) {
      const aspect = img.naturalWidth / img.naturalHeight;
      let drawW = baseSize;
      let drawH = baseSize;
      if (aspect > 1) {
        drawH = baseSize / aspect;
      } else {
        drawW = baseSize * aspect;
      }
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.arc(0, 0, baseSize * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Optional cute speech bubble
    if (actor.bubbleText) {
      ctx.save();
      ctx.font = `400 ${Math.max(13, Math.round(stage.h * 0.046))}px LilitaOne, sans-serif`;
      const tw = ctx.measureText(actor.bubbleText).width + 20;
      const th = 30;
      const bx = Math.max(stage.x + 8, Math.min(stage.x + stage.w - tw - 8, cx - tw / 2));
      const by = Math.max(stage.y + 44, cy - baseSize * 0.58 - th);
      drawRoundRect(ctx, bx, by, tw, th, 14);
      ctx.fillStyle = '#FFFDF5';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#F4A926';
      ctx.stroke();
      ctx.fillStyle = '#5C3D1E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(actor.bubbleText, bx + tw / 2, by + th / 2 + 1);
      ctx.restore();
    }
  }

  private renderBottomControls(
    ctx: CanvasRenderingContext2D,
    story: CeritaStoryDef,
    page: CeritaPageDef,
    time: number
  ): void {
    const isLastPage = this.pageIndex >= story.pages.length - 1;
    const isCompactLandscape = this.height <= 470 && this.width > this.height;
    const isSpeaking = this.audio.isSpeaking();

    // 1. Caption Box (tap speaker button or box to replay voice narration!)
    const cap = this.captionBoxRect;
    const spk = this.speakerBtnRect;
    ctx.save();
    drawRoundRect(ctx, cap.x, cap.y + 3, cap.w, cap.h, 20);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.12)';
    ctx.fill();

    drawRoundRect(ctx, cap.x, cap.y, cap.w, cap.h, 20);
    ctx.fillStyle = '#FFFDF7';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = isSpeaking ? story.accentColor : '#F7C97E';
    ctx.stroke();

    // Chunky replay/speaker button on left of caption box with live narration pulse
    const spkCx = spk.x + spk.w / 2;
    const spkCy = spk.y + spk.h / 2;
    const spkR = spk.w / 2;
    const spkPulse = isSpeaking ? 1 + Math.sin(time * 7.5) * 0.06 : 1;

    if (isSpeaking) {
      const wavePhase = (time * 1.8) % 1;
      ctx.save();
      ctx.strokeStyle = story.accentColor;
      ctx.globalAlpha = Math.max(0, 0.55 * (1 - wavePhase));
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(spkCx, spkCy, spkR + wavePhase * 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(spkCx, spkCy);
    ctx.scale(spkPulse, spkPulse);
    ctx.fillStyle = isSpeaking ? story.accentColor : '#F4A926';
    ctx.beginPath();
    ctx.arc(0, 0, spkR, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.font = `${isCompactLandscape ? 19 : 22}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔊', 0, 1);
    ctx.restore();

    // Wrapped Indonesian story text
    const textX = spk.x + spk.w + 10;
    const textMaxW = Math.max(100, cap.x + cap.w - textX - 12);
    const fontSize = isCompactLandscape ? 13 : this.width < 500 ? 13.5 : 16;
    ctx.font = `700 ${fontSize}px VarelaRound, sans-serif`;
    ctx.fillStyle = '#4A321F';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const lines = wrapTextLines(ctx, page.caption, textMaxW).slice(0, 3);
    const lineH = fontSize * 1.26;
    const startY = cap.y + cap.h / 2 - ((lines.length - 1) * lineH) / 2;
    lines.forEach((line, idx) => {
      ctx.fillText(line, textX, startY + idx * lineH, textMaxW);
    });
    ctx.restore();

    // 2. Previous Page Button
    const prev = this.prevBtnRect;
    const prevDisabled = this.pageIndex === 0;
    ctx.save();
    ctx.globalAlpha = prevDisabled ? 0.45 : 1;
    drawRoundRect(ctx, prev.x, prev.y + 4, prev.w, prev.h, prev.h / 2);
    ctx.fillStyle = '#C9B190';
    ctx.fill();
    drawRoundRect(ctx, prev.x, prev.y, prev.w, prev.h, prev.h / 2);
    ctx.fillStyle = '#FFFDF5';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#E5BE8A';
    ctx.stroke();

    ctx.font = `400 ${isCompactLandscape ? 16 : 18}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#6B4E31';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('‹ Kembali', prev.x + prev.w / 2, prev.y + prev.h / 2 + 1);
    ctx.restore();

    // 3. Next / Finish Page Button (pulses gently when page interaction is done!)
    const next = this.nextBtnRect;
    const pulse = this.pageCompleted ? 1 + Math.sin(time * 5.2) * 0.045 : 1;
    ctx.save();
    ctx.translate(next.x + next.w / 2, next.y + next.h / 2);
    ctx.scale(pulse, pulse);
    drawRoundRect(ctx, -next.w / 2, -next.h / 2 + 4, next.w, next.h, next.h / 2);
    ctx.fillStyle = isLastPage ? '#C97B12' : '#268754';
    ctx.fill();
    drawRoundRect(ctx, -next.w / 2, -next.h / 2, next.w, next.h, next.h / 2);
    ctx.fillStyle = isLastPage ? '#F4A926' : '#45BD7D';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.font = `400 ${isCompactLandscape ? 16 : 18}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isLastPage ? 'Selesai! ⭐' : 'Lanjut ›', 0, 1);
    ctx.restore();
  }

  private renderStoryCompleteOverlay(ctx: CanvasRenderingContext2D, time: number): void {
    const story = this.getActiveStory();
    const isCompactLandscape = this.height <= 470 && this.width > this.height;
    const topSafeY = isCompactLandscape ? 54 : 74;

    ctx.save();
    ctx.fillStyle = 'rgba(74, 50, 31, 0.5)';
    ctx.fillRect(0, 0, this.width, this.height);

    const modalW = Math.min(this.width - 32, 540);
    const modalH = Math.min(this.height - topSafeY - 32, isCompactLandscape ? 290 : 410);
    const modalX = (this.width - modalW) / 2;
    const modalY = topSafeY + (this.height - topSafeY - modalH) / 2;

    drawRoundRect(ctx, modalX, modalY + 8, modalW, modalH, 32);
    ctx.fillStyle = 'rgba(201, 130, 18, 0.35)';
    ctx.fill();

    drawRoundRect(ctx, modalX, modalY, modalW, modalH, 32);
    ctx.fillStyle = '#FFFDF5';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#F7C97E';
    ctx.stroke();

    const cx = modalX + modalW / 2;

    // Heading
    ctx.font = `400 ${isCompactLandscape ? 24 : 30}px LilitaOne, sans-serif`;
    ctx.fillStyle = '#E85D4A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('🎉 Hore! Cerita Selesai! 🎉', cx, modalY + (isCompactLandscape ? 14 : 20));

    // Happy dancing Tarsi
    const tarsiImg = this.getImage('assets/sprites/tarsi_senang.png');
    const tarsiSize = isCompactLandscape ? 92 : 138;
    const tarsiY = modalY + (isCompactLandscape ? 52 : 68);
    if (tarsiImg) {
      const bob = Math.sin(time * 5.2) * 5;
      const rot = Math.sin(time * 4.0) * 0.08;
      ctx.save();
      ctx.translate(cx, tarsiY + tarsiSize / 2 + bob);
      ctx.rotate(rot);
      const aspect = tarsiImg.naturalWidth / tarsiImg.naturalHeight;
      const dw = tarsiSize * aspect;
      ctx.drawImage(tarsiImg, -dw / 2, -tarsiSize / 2, dw, tarsiSize);
      ctx.restore();
    }

    // Moral message
    const moralY = tarsiY + tarsiSize + (isCompactLandscape ? 6 : 12);
    ctx.font = `700 ${isCompactLandscape ? 14 : 16.5}px VarelaRound, sans-serif`;
    ctx.fillStyle = '#5C3D1E';
    const lines = wrapTextLines(ctx, story.moralText, modalW - 48).slice(0, 2);
    lines.forEach((line, idx) => {
      ctx.fillText(line, cx, moralY + idx * (isCompactLandscape ? 19 : 22));
    });

    // Buttons: "Baca Lagi" & "Pilih Buku"
    const drawModalBtn = (rect: Rect, label: string, fill: string, shadow: string) => {
      drawRoundRect(ctx, rect.x, rect.y + 4, rect.w, rect.h, rect.h / 2);
      ctx.fillStyle = shadow;
      ctx.fill();
      drawRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.h / 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.font = `400 ${isCompactLandscape ? 16 : 18}px LilitaOne, sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
    };

    drawModalBtn(this.completeAgainBtnRect, '🔄 Baca Lagi', '#F4A926', '#C98212');
    drawModalBtn(this.completeOtherBtnRect, '📚 Buku Lain', '#52C488', '#2B9348');

    ctx.restore();
  }

  private drawImageCover(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    w: number,
    h: number
  ): void {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = w / h;
    let drawW = w;
    let drawH = h;
    let dx = x;
    let dy = y;
    if (imgRatio > boxRatio) {
      drawH = h;
      drawW = h * imgRatio;
      dx = x - (drawW - w) / 2;
    } else {
      drawW = w;
      drawH = w / imgRatio;
      dy = y - (drawH - h) / 2;
    }
    ctx.drawImage(img, dx, dy, drawW, drawH);
  }
}
