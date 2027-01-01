import type { GameAudio } from './audio';
import { getChildName } from './childProfile';
import { MENU_GAMES, type MenuGameDef } from './mainMenu';
import type { ActiveGame } from './types';

export interface TrophyMilestoneDef {
  id: string;
  title: string;
  starsRequired: number;
  cupColor: string;
  cupHighlight: string;
  cupStroke: string;
  bgTint: string;
  borderColor: string;
  badgeEmoji: string;
}

export const MILESTONE_TROPHIES: TrophyMilestoneDef[] = [
  {
    id: 'bintang_cilik',
    title: 'Bintang Cilik',
    starsRequired: 3,
    cupColor: '#F4A926',
    cupHighlight: '#FFE08A',
    cupStroke: '#B87209',
    bgTint: '#FFF8E3',
    borderColor: '#F7C97E',
    badgeEmoji: '🌟',
  },
  {
    id: 'sahabat_tarsi',
    title: 'Sahabat Tarsi',
    starsRequired: 10,
    cupColor: '#52C488',
    cupHighlight: '#A7F0C7',
    cupStroke: '#22824F',
    bgTint: '#EDFAF3',
    borderColor: '#8AE0B3',
    badgeEmoji: '💚',
  },
  {
    id: 'juara_pintar',
    title: 'Juara Pintar',
    starsRequired: 25,
    cupColor: '#4EA8DE',
    cupHighlight: '#B0E0FF',
    cupStroke: '#1E6FA3',
    bgTint: '#ECF7FF',
    borderColor: '#8CCBF0',
    badgeEmoji: '🏆',
  },
  {
    id: 'bintang_super',
    title: 'Bintang Super',
    starsRequired: 50,
    cupColor: '#FF6B9D',
    cupHighlight: '#FFC2D7',
    cupStroke: '#BD2E60',
    bgTint: '#FFF0F6',
    borderColor: '#FFACD0',
    badgeEmoji: '👑',
  },
];

export interface TrophyProgressSnapshot {
  stars: number;
  unlockedStickers: ActiveGame[];
  openedStickers: ActiveGame[];
}

export interface TrophyGalleryCallbacks {
  getProgress: () => TrophyProgressSnapshot;
  onMarkStickerOpened?: (gameId: ActiveGame) => void;
  onClose?: () => void;
}

const VALID_GAME_IDS = new Set<ActiveGame>(MENU_GAMES.map((g) => g.id));
const MENU_GAME_BY_ID = new Map<ActiveGame, MenuGameDef>(MENU_GAMES.map((g) => [g.id, g]));

export function sanitizeUnlockedStickers(raw: unknown): ActiveGame[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<ActiveGame>();
  const out: ActiveGame[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && VALID_GAME_IDS.has(item as ActiveGame)) {
      const id = item as ActiveGame;
      if (!seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
  }
  return out;
}

export function computeRetroactiveStickers(
  existing: ActiveGame[],
  stars: number,
  perGameProgress: Partial<Record<ActiveGame, number>>
): ActiveGame[] {
  const unlocked = new Set<ActiveGame>(sanitizeUnlockedStickers(existing));

  for (const game of MENU_GAMES) {
    if ((perGameProgress[game.id] ?? 0) > 0) {
      unlocked.add(game.id);
    }
  }

  // If a returning player has saved stars but fewer stickers than earned stars imply,
  // retroactively grant 1 sticker per 3 stars so their gallery feels immediately rewarding.
  const targetFromStars = Math.min(MENU_GAMES.length, Math.floor(Math.max(0, stars) / 3));
  if (unlocked.size < targetFromStars) {
    for (const game of MENU_GAMES) {
      if (unlocked.size >= targetFromStars) break;
      unlocked.add(game.id);
    }
  }

  return Array.from(unlocked);
}

function buildTrophySvg(def: TrophyMilestoneDef, unlocked: boolean): string {
  const fill = unlocked ? def.cupColor : '#D6CBB9';
  const hi = unlocked ? def.cupHighlight : '#EAE2D6';
  const stroke = unlocked ? def.cupStroke : '#A69884';
  const starFill = unlocked ? '#FFFDF5' : '#EFE8DC';
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M18 14h28v13c0 9-6.3 16-14 16s-14-7-14-16V14z" fill="${fill}" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M23 18h6v10c0 4 1.4 7.5 3.4 9.5-5.4-1.5-9.4-6.3-9.4-12.5V18z" fill="${hi}" opacity="0.55"/>
    <path d="M18 18H11c0 7 3.2 12 8.2 13" fill="none" stroke="${stroke}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M46 18h7c0 7-3.2 12-8.2 13" fill="none" stroke="${stroke}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="28" y="42" width="8" height="8" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2.6"/>
    <rect x="20" y="50" width="24" height="7" rx="3.5" fill="${fill}" stroke="${stroke}" stroke-width="2.8"/>
    <path d="M32 21l2.1 4.3 4.7.7-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z" fill="${starFill}"/>
  </svg>`;
}

function buildMiniGiftBoxSvg(boxColor: string, strokeColor: string): string {
  return `<svg class="trophy-mini-gift-svg" viewBox="0 0 80 80" aria-hidden="true">
    <g class="mini-gift-body">
      <rect x="14" y="34" width="52" height="36" rx="9" fill="${boxColor}" stroke="${strokeColor}" stroke-width="3.4"/>
      <rect x="34" y="34" width="12" height="36" fill="#FFD166" stroke="${strokeColor}" stroke-width="2.6"/>
      <rect x="18" y="40" width="7" height="22" rx="3.5" fill="#FFFFFF" opacity="0.28"/>
    </g>
    <g class="mini-gift-lid">
      <rect x="10" y="22" width="60" height="15" rx="6" fill="${boxColor}" stroke="${strokeColor}" stroke-width="3.4"/>
      <rect x="34" y="22" width="12" height="15" fill="#FFD166" stroke="${strokeColor}" stroke-width="2.6"/>
      <path d="M40 22 C33 10, 18 11, 21 20 C23 25, 34 24, 40 22 Z" fill="#FFD166" stroke="${strokeColor}" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M40 22 C47 10, 62 11, 59 20 C57 25, 46 24, 40 22 Z" fill="#FFD166" stroke="${strokeColor}" stroke-width="2.8" stroke-linejoin="round"/>
      <circle cx="40" cy="22" r="4.5" fill="#FFF3B0" stroke="${strokeColor}" stroke-width="2.4"/>
    </g>
  </svg>`;
}

function buildStageGiftLidSvg(boxColor: string, strokeColor: string): string {
  return `<svg viewBox="0 0 180 74" aria-hidden="true">
    <path d="M90 36 C74 8, 36 10, 44 30 C48 41, 74 39, 90 36 Z" fill="#FFD166" stroke="${strokeColor}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M90 36 C106 8, 144 10, 136 30 C132 41, 106 39, 90 36 Z" fill="#FFD166" stroke="${strokeColor}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M56 26 C64 20, 76 23, 84 31" fill="none" stroke="#FFF7D1" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M124 26 C116 20, 104 23, 96 31" fill="none" stroke="#FFF7D1" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="90" cy="34" r="9.5" fill="#FFE680" stroke="${strokeColor}" stroke-width="4"/>
    <rect x="10" y="34" width="160" height="34" rx="12" fill="${boxColor}" stroke="${strokeColor}" stroke-width="5"/>
    <rect x="75" y="34" width="30" height="34" fill="#FFD166" stroke="${strokeColor}" stroke-width="4"/>
    <rect x="20" y="42" width="44" height="8" rx="4" fill="#FFFFFF" opacity="0.28"/>
  </svg>`;
}

function buildStageGiftBaseSvg(boxColor: string, strokeColor: string): string {
  return `<svg viewBox="0 0 180 112" aria-hidden="true">
    <rect x="20" y="6" width="140" height="98" rx="18" fill="${boxColor}" stroke="${strokeColor}" stroke-width="5"/>
    <rect x="20" y="6" width="140" height="16" rx="8" fill="#000000" opacity="0.1"/>
    <rect x="75" y="6" width="30" height="98" fill="#FFD166" stroke="${strokeColor}" stroke-width="4"/>
    <rect x="31" y="24" width="13" height="62" rx="6.5" fill="#FFFFFF" opacity="0.25"/>
    <circle cx="48" cy="36" r="5" fill="#FFFFFF" opacity="0.34"/>
    <circle cx="136" cy="74" r="6" fill="#FFFFFF" opacity="0.32"/>
    <circle cx="130" cy="38" r="4" fill="#FFFFFF" opacity="0.28"/>
  </svg>`;
}

type GiftBoxVisualState = 'closed' | 'shaking' | 'open' | 'closing';

export class TrophyGalleryController {
  private audio: GameAudio;
  private callbacks: TrophyGalleryCallbacks;
  private backdropEl: HTMLElement | null;
  private titleEl: HTMLElement | null;
  private starCountEl: HTMLElement | null;
  private stickerCountEl: HTMLElement | null;
  private trophiesGridEl: HTMLElement | null;
  private stickersGridEl: HTMLElement | null;
  private closeBtnEl: HTMLButtonElement | null;

  // Gift-box reveal stage elements
  private giftStageEl: HTMLElement | null;
  private giftHeadingEl: HTMLElement | null;
  private giftSubEl: HTMLElement | null;
  private giftBoxBtnEl: HTMLButtonElement | null;
  private giftLidEl: HTMLElement | null;
  private giftBaseEl: HTMLElement | null;
  private giftStickerImgEl: HTMLImageElement | null;
  private giftFxLayerEl: HTMLElement | null;
  private giftToggleBtnEl: HTMLButtonElement | null;
  private giftDoneBtnEl: HTMLButtonElement | null;

  private open = false;
  private giftStageOpen = false;
  private activeGiftGame: MenuGameDef | null = null;
  private activeGiftIsNew = false;
  private giftState: GiftBoxVisualState = 'closed';
  private giftTimers: Array<ReturnType<typeof setTimeout>> = [];

  constructor(audio: GameAudio, callbacks: TrophyGalleryCallbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
    this.backdropEl = document.getElementById('trophy-gallery-backdrop');
    this.titleEl = document.getElementById('trophy-gallery-title');
    this.starCountEl = document.getElementById('trophy-total-stars');
    this.stickerCountEl = document.getElementById('trophy-sticker-count');
    this.trophiesGridEl = document.getElementById('trophy-milestones-grid');
    this.stickersGridEl = document.getElementById('trophy-stickers-grid');
    this.closeBtnEl = document.getElementById('trophy-close-btn') as HTMLButtonElement | null;

    this.giftStageEl = document.getElementById('trophy-gift-stage');
    this.giftHeadingEl = document.getElementById('gift-stage-heading');
    this.giftSubEl = document.getElementById('gift-stage-sub');
    this.giftBoxBtnEl = document.getElementById('gift-box-interactive') as HTMLButtonElement | null;
    this.giftLidEl = document.getElementById('gift-box-lid');
    this.giftBaseEl = document.getElementById('gift-box-base');
    this.giftStickerImgEl = document.getElementById('gift-sticker-img') as HTMLImageElement | null;
    this.giftFxLayerEl = document.getElementById('gift-fx-layer');
    this.giftToggleBtnEl = document.getElementById('gift-toggle-btn') as HTMLButtonElement | null;
    this.giftDoneBtnEl = document.getElementById('gift-done-btn') as HTMLButtonElement | null;

    this.bindEvents();
  }

  private bindEvents(): void {
    if (this.closeBtnEl) {
      this.closeBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.playSfx('sfx_click');
        this.closeGallery();
      });
    }

    if (this.backdropEl) {
      this.backdropEl.addEventListener('click', (e) => {
        if (e.target === this.backdropEl) {
          this.audio.playSfx('sfx_click');
          if (this.giftStageOpen) {
            this.closeGiftStage();
          } else {
            this.closeGallery();
          }
        }
      });
    }

    if (this.giftStageEl) {
      this.giftStageEl.addEventListener('click', (e) => {
        if (e.target === this.giftStageEl) {
          this.audio.playSfx('sfx_click');
          this.closeGiftStage();
        }
      });
    }

    if (this.giftBoxBtnEl) {
      this.giftBoxBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleGiftBox();
      });
    }

    if (this.giftToggleBtnEl) {
      this.giftToggleBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleGiftBox();
      });
    }

    if (this.giftDoneBtnEl) {
      this.giftDoneBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.playSfx('sfx_click');
        this.closeGiftStage();
      });
    }
  }

  public isOpen(): boolean {
    return this.open;
  }

  public isGiftStageOpen(): boolean {
    return this.giftStageOpen;
  }

  public openGallery(): void {
    if (!this.backdropEl) return;
    this.open = true;
    this.renderContents();
    this.backdropEl.classList.add('open');
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_star', { volume: 0.85, rate: 1.06 });
    if (!this.audio.isMuted()) {
      this.audio.playVoice(
        'vo_trophy_open',
        'Wah, hebat sekali! Lihat koleksi piala dan stikermu!'
      );
    }
  }

  public closeGallery(): void {
    if (!this.open) return;
    this.closeGiftStage();
    this.open = false;
    this.backdropEl?.classList.remove('open');
    this.callbacks.onClose?.();
  }

  public refreshIfOpen(): void {
    if (this.open) {
      this.renderContents();
    }
  }

  /**
   * Opens the celebratory Gift-Box stage for a specific unlocked sticker
   * (or the first unopened/unlocked sticker if omitted).
   */
  public openStickerGift(gameId?: ActiveGame): void {
    if (!this.open) {
      this.openGallery();
    }
    const { unlockedStickers, openedStickers } = this.callbacks.getProgress();
    const unlockedSet = new Set<ActiveGame>(unlockedStickers);
    const openedSet = new Set<ActiveGame>(openedStickers);

    let targetId: ActiveGame | undefined = gameId;
    if (!targetId || !unlockedSet.has(targetId)) {
      targetId =
        unlockedStickers.find((id) => !openedSet.has(id)) ?? unlockedStickers[0];
    }
    if (!targetId) return;
    const game = MENU_GAME_BY_ID.get(targetId);
    if (!game) return;

    const isNew = !openedSet.has(targetId);
    this.launchGiftStage(game, isNew, true);
  }

  public closeGiftStage(): void {
    this.clearGiftTimers();
    this.giftStageOpen = false;
    this.activeGiftGame = null;
    this.giftState = 'closed';
    if (this.giftStageEl) {
      this.giftStageEl.classList.remove('open', 'is-shaking', 'is-opened', 'is-closing', 'is-landed');
    }
    if (this.giftFxLayerEl) {
      this.giftFxLayerEl.replaceChildren();
    }
  }

  private clearGiftTimers(): void {
    for (const t of this.giftTimers) {
      clearTimeout(t);
    }
    this.giftTimers = [];
  }

  private scheduleGiftTimer(fn: () => void, ms: number): void {
    const id = setTimeout(() => {
      this.giftTimers = this.giftTimers.filter((t) => t !== id);
      fn();
    }, ms);
    this.giftTimers.push(id);
  }

  private launchGiftStage(game: MenuGameDef, isNew: boolean, autoPopOpen: boolean): void {
    if (!this.giftStageEl) return;
    this.clearGiftTimers();
    this.activeGiftGame = game;
    this.activeGiftIsNew = isNew;
    this.giftStageOpen = true;
    this.giftState = 'closed';

    const boxColor = game.accentColor || '#FF6B6B';
    const strokeColor = '#8C4319';

    if (this.giftLidEl) {
      this.giftLidEl.innerHTML = buildStageGiftLidSvg(boxColor, strokeColor);
    }
    if (this.giftBaseEl) {
      this.giftBaseEl.innerHTML = buildStageGiftBaseSvg(boxColor, strokeColor);
    }
    if (this.giftStickerImgEl) {
      this.giftStickerImgEl.src = game.spritePath;
      this.giftStickerImgEl.alt = game.title;
    }
    if (this.giftFxLayerEl) {
      this.giftFxLayerEl.replaceChildren();
    }

    this.giftStageEl.classList.remove('is-shaking', 'is-opened', 'is-closing', 'is-landed');
    this.giftStageEl.classList.add('open');
    this.syncGiftStageCopy();

    if (autoPopOpen) {
      this.scheduleGiftTimer(() => {
        if (this.giftStageOpen && this.giftState === 'closed') {
          this.playGiftOpenSequence();
        }
      }, 90);
    }
  }

  private toggleGiftBox(): void {
    if (!this.giftStageOpen || !this.activeGiftGame) return;
    if (this.giftState === 'shaking' || this.giftState === 'closing') return;

    if (this.giftState === 'closed') {
      this.playGiftOpenSequence();
    } else if (this.giftState === 'open') {
      this.playGiftCloseSequence();
    }
  }

  private playGiftOpenSequence(): void {
    if (!this.giftStageEl || !this.activeGiftGame) return;
    this.clearGiftTimers();
    this.giftState = 'shaking';
    this.giftStageEl.classList.remove('is-opened', 'is-closing', 'is-landed');
    void this.giftStageEl.offsetWidth;
    this.giftStageEl.classList.add('is-shaking');
    this.syncGiftStageCopy();

    this.audio.unlockAndStart();
    this.audio.playGiftShakeTick();

    this.scheduleGiftTimer(() => {
      if (!this.giftStageOpen || !this.giftStageEl || !this.activeGiftGame) return;
      this.giftState = 'open';
      this.giftStageEl.classList.remove('is-shaking', 'is-closing', 'is-landed');
      this.giftStageEl.classList.add('is-opened');
      this.syncGiftStageCopy();

      // Festive sparkling Web Audio SFX synced with the lid pop & sticker reveal!
      this.audio.playGiftOpenSparkle();
      this.spawnGiftBurstFx();

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate([16, 40, 24]);
        } catch {
          // ignore
        }
      }

      if (this.activeGiftIsNew) {
        const openedId = this.activeGiftGame.id;
        this.callbacks.onMarkStickerOpened?.(openedId);
        // Re-render grid behind the stage so the card immediately reveals the sticker
        this.renderContents();
      }
    }, 240);
  }

  private playGiftCloseSequence(): void {
    if (!this.giftStageEl || !this.activeGiftGame) return;
    this.clearGiftTimers();
    this.giftState = 'closing';
    this.giftStageEl.classList.remove('is-shaking', 'is-opened', 'is-landed');
    this.giftStageEl.classList.add('is-closing');
    this.syncGiftStageCopy();

    this.audio.playGiftClosePop();

    this.scheduleGiftTimer(() => {
      if (!this.giftStageOpen || !this.giftStageEl) return;
      this.giftState = 'closed';
      this.giftStageEl.classList.remove('is-closing');
      this.giftStageEl.classList.add('is-landed');
      this.syncGiftStageCopy();

      this.scheduleGiftTimer(() => {
        this.giftStageEl?.classList.remove('is-landed');
      }, 320);
    }, 300);
  }

  private syncGiftStageCopy(): void {
    const game = this.activeGiftGame;
    if (!game) return;

    if (this.giftState === 'open') {
      if (this.giftHeadingEl) {
        this.giftHeadingEl.textContent = this.activeGiftIsNew
          ? 'Hore! Stiker Baru!'
          : `Stiker ${game.title}!`;
      }
      if (this.giftSubEl) {
        this.giftSubEl.textContent = this.activeGiftIsNew
          ? `Kamu membuka stiker ${game.title}!`
          : 'Ketuk kotak untuk menutup atau membuka lagi!';
      }
      if (this.giftToggleBtnEl) {
        this.giftToggleBtnEl.textContent = '🎁 Tutup Kotak';
        this.giftToggleBtnEl.disabled = false;
      }
      if (this.giftBoxBtnEl) {
        this.giftBoxBtnEl.setAttribute('aria-label', `Tutup kotak hadiah ${game.title}`);
      }
    } else if (this.giftState === 'shaking') {
      if (this.giftHeadingEl) {
        this.giftHeadingEl.textContent = 'Siap-siap...';
      }
      if (this.giftSubEl) {
        this.giftSubEl.textContent = 'Kotak hadiahnya mau terbuka!';
      }
      if (this.giftToggleBtnEl) {
        this.giftToggleBtnEl.textContent = '✨ Membuka...';
        this.giftToggleBtnEl.disabled = true;
      }
    } else if (this.giftState === 'closing') {
      if (this.giftHeadingEl) {
        this.giftHeadingEl.textContent = 'Tutup Kotak!';
      }
      if (this.giftSubEl) {
        this.giftSubEl.textContent = 'Stikernya masuk lagi ke dalam kotak...';
      }
      if (this.giftToggleBtnEl) {
        this.giftToggleBtnEl.textContent = '🎁 Menutup...';
        this.giftToggleBtnEl.disabled = true;
      }
    } else {
      if (this.giftHeadingEl) {
        this.giftHeadingEl.textContent = 'Ketuk Kotak Hadiah!';
      }
      if (this.giftSubEl) {
        this.giftSubEl.textContent = 'Yuk buka kotak hadiahnya lagi!';
      }
      if (this.giftToggleBtnEl) {
        this.giftToggleBtnEl.textContent = '✨ Buka Kotak';
        this.giftToggleBtnEl.disabled = false;
      }
      if (this.giftBoxBtnEl) {
        this.giftBoxBtnEl.setAttribute('aria-label', `Buka kotak hadiah ${game.title}`);
      }
    }
  }

  private spawnGiftBurstFx(): void {
    const layer = this.giftFxLayerEl;
    if (!layer) return;
    layer.replaceChildren();

    const glyphs = ['✨', '⭐', '🌟', '💛', '🎉', '✨'];
    const colors = ['#FF6B6B', '#FFD166', '#52C488', '#4EA8DE', '#FF85B3', '#FFA94D'];

    // 10 twinkling emoji sparkles
    for (let i = 0; i < 10; i++) {
      const sp = document.createElement('span');
      sp.className = 'gift-sparkle-bit';
      sp.textContent = glyphs[i % glyphs.length];
      const angle = -Math.PI + (i / 9) * Math.PI + (Math.random() - 0.5) * 0.25;
      const dist = 72 + Math.random() * 68;
      const dx = Math.round(Math.cos(angle) * dist);
      const dy = Math.round(Math.sin(angle) * dist - 26);
      sp.style.setProperty('--dx', `${dx}px`);
      sp.style.setProperty('--dy', `${dy}px`);
      sp.style.setProperty('--delay', `${Math.round(i * 22)}ms`);
      layer.appendChild(sp);
      this.scheduleGiftTimer(() => sp.remove(), 1100);
    }

    // 12 colorful confetti ribbons
    for (let i = 0; i < 12; i++) {
      const bit = document.createElement('span');
      bit.className = 'gift-confetti-bit';
      const angle = -Math.PI * 0.95 + (i / 11) * Math.PI * 0.9 + (Math.random() - 0.5) * 0.2;
      const dist = 62 + Math.random() * 82;
      const dx = Math.round(Math.cos(angle) * dist);
      const dy = Math.round(Math.sin(angle) * dist - 14);
      const rot = Math.round((Math.random() - 0.5) * 420);
      bit.style.backgroundColor = colors[i % colors.length];
      bit.style.setProperty('--dx', `${dx}px`);
      bit.style.setProperty('--dy', `${dy}px`);
      bit.style.setProperty('--rot', `${rot}deg`);
      bit.style.setProperty('--delay', `${Math.round(i * 18)}ms`);
      layer.appendChild(bit);
      this.scheduleGiftTimer(() => bit.remove(), 1150);
    }
  }

  private spawnCssSparkles(host: HTMLElement): void {
    const glyphs = ['✨', '⭐', '🌟', '💛'];
    for (let i = 0; i < 6; i++) {
      const sp = document.createElement('span');
      sp.className = 'trophy-sparkle-pop';
      sp.textContent = glyphs[i % glyphs.length];
      const angle = (i / 6) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const dist = 28 + Math.random() * 24;
      sp.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
      sp.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist - 10)}px`);
      host.appendChild(sp);
      setTimeout(() => {
        sp.remove();
      }, 680);
    }
  }

  private triggerCelebrationBounce(el: HTMLElement, isBigTrophy: boolean): void {
    el.classList.remove('trophy-celebrate-bounce', 'trophy-locked-wiggle');
    void el.offsetWidth;
    el.classList.add('trophy-celebrate-bounce');
    this.spawnCssSparkles(el);
    if (isBigTrophy) {
      this.audio.playSfx('sfx_fanfare', { volume: 0.72 });
    } else {
      const rate = 0.96 + Math.random() * 0.16;
      this.audio.playSfx('sfx_star', { volume: 0.88, rate });
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(18);
      } catch {
        // ignore
      }
    }
  }

  private triggerLockedWiggle(el: HTMLElement): void {
    el.classList.remove('trophy-celebrate-bounce', 'trophy-locked-wiggle');
    void el.offsetWidth;
    el.classList.add('trophy-locked-wiggle');
    this.audio.playSfx('sfx_wobble', { volume: 0.65 });
  }

  private renderContents(): void {
    const { stars, unlockedStickers, openedStickers } = this.callbacks.getProgress();
    const unlockedSet = new Set<ActiveGame>(unlockedStickers);
    const openedSet = new Set<ActiveGame>(openedStickers);
    const childName = getChildName();

    if (this.titleEl) {
      this.titleEl.textContent = `Galeri Piala ${childName}`;
    }
    if (this.starCountEl) {
      this.starCountEl.textContent = `${stars} Bintang`;
    }
    if (this.stickerCountEl) {
      this.stickerCountEl.textContent = `${unlockedSet.size} / ${MENU_GAMES.length} Stiker`;
    }

    if (this.trophiesGridEl) {
      const frag = document.createDocumentFragment();
      for (const def of MILESTONE_TROPHIES) {
        const unlocked = stars >= def.starsRequired;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `trophy-cup-card${unlocked ? ' is-unlocked' : ' is-locked'}`;
        btn.dataset.trophyId = def.id;
        btn.style.setProperty('--cup-bg', unlocked ? def.bgTint : '#F5EFE5');
        btn.style.setProperty('--cup-border', unlocked ? def.borderColor : '#DFD3C0');
        btn.setAttribute(
          'aria-label',
          unlocked
            ? `Piala ${def.title} sudah terbuka`
            : `Piala ${def.title}, butuh ${def.starsRequired} bintang`
        );

        btn.innerHTML = `
          <span class="trophy-cup-svg">${buildTrophySvg(def, unlocked)}</span>
          <span class="trophy-cup-name">${def.title}</span>
          <span class="trophy-cup-req">${unlocked ? `${def.badgeEmoji} Didapat!` : `⭐ ${def.starsRequired}`}</span>
        `;

        btn.addEventListener('click', () => {
          if (unlocked) {
            this.triggerCelebrationBounce(btn, true);
          } else {
            this.triggerLockedWiggle(btn);
          }
        });

        frag.appendChild(btn);
      }
      this.trophiesGridEl.replaceChildren(frag);
    }

    if (this.stickersGridEl) {
      const frag = document.createDocumentFragment();
      for (const game of MENU_GAMES) {
        const unlocked = unlockedSet.has(game.id);
        const isGiftWrapped = unlocked && !openedSet.has(game.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `trophy-sticker-card${
          isGiftWrapped ? ' is-unlocked is-gift' : unlocked ? ' is-unlocked' : ' is-locked'
        }`;
        btn.dataset.stickerId = game.id;
        btn.style.setProperty(
          '--stk-bg',
          isGiftWrapped ? '#FFF6DB' : unlocked ? game.bgTint : '#F4EFE7'
        );
        btn.style.setProperty(
          '--stk-border',
          isGiftWrapped ? '#FF9F43' : unlocked ? game.borderColor : '#DFD4C3'
        );
        btn.setAttribute(
          'aria-label',
          isGiftWrapped
            ? `Hadiah stiker baru ${game.title}, ketuk untuk membuka`
            : unlocked
              ? `Stiker ${game.title} sudah didapat, ketuk untuk buka kotak hadiah`
              : `Stiker ${game.title} belum terbuka`
        );

        if (isGiftWrapped) {
          btn.innerHTML = `
            <span class="trophy-gift-pill" aria-hidden="true">🎁 Baru!</span>
            <span class="trophy-sticker-art trophy-gift-art">
              ${buildMiniGiftBoxSvg(game.accentColor || '#FF6B6B', '#8C4319')}
            </span>
            <span class="trophy-sticker-name trophy-gift-label">Buka Hadiah!</span>
          `;
        } else {
          const badge = unlocked
            ? `<span class="trophy-sticker-badge" aria-hidden="true">⭐</span>`
            : `<span class="trophy-sticker-lock" aria-hidden="true">🔒</span>`;

          btn.innerHTML = `
            ${badge}
            <span class="trophy-sticker-art">
              <img src="${game.spritePath}" alt="${game.title}" draggable="false" loading="lazy" />
            </span>
            <span class="trophy-sticker-name">${game.title}</span>
          `;
        }

        btn.addEventListener('click', () => {
          if (isGiftWrapped) {
            this.launchGiftStage(game, true, true);
          } else if (unlocked) {
            this.launchGiftStage(game, false, true);
          } else {
            this.triggerLockedWiggle(btn);
          }
        });

        frag.appendChild(btn);
      }
      this.stickersGridEl.replaceChildren(frag);
    }
  }
}
