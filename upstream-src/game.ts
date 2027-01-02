import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { AKTIVITAS_OFFSCREEN_PROMPT } from './aktivitasData';
import { AktivitasMode } from './aktivitasMode';
import { GameAudio } from './audio';
import { AYO_OFFSCREEN_PROMPT } from './ayoData';
import { AyoMode } from './ayoMode';
import { getBoardConfig, SHAPE_COLORS, SHAPE_DEFS } from './boards';
import { drawThemedBoard } from './boardThemes';
import {
  getChildName,
  getDeviceSpeechEnabled,
  getFavoriteGames,
  getHitungMaxCount,
  getKioskMode,
  getNightMode,
  getTubuhMaxParts,
  hydrateChildProfile,
  setChildName as saveChildName,
  setDeviceSpeechEnabled as saveDeviceSpeechEnabled,
  setHitungMaxCount as saveHitungMaxCount,
  setKioskMode as saveKioskMode,
  setNightMode as saveNightMode,
  setTubuhMaxParts as saveTubuhMaxParts,
  toggleFavoriteGame,
} from './childProfile';
import { GARIS_OFFSCREEN_PROMPT } from './garisData';
import { GarisMode } from './garisMode';
import { GambarMode } from './gambarMode';
import { HITUNG_OFFSCREEN_PROMPT } from './hitungData';
import { HitungMode } from './hitungMode';
import { MainMenuController } from './mainMenu';
import { RASA_OFFSCREEN_PROMPT } from './rasaData';
import { RasaMode } from './rasaMode';
import { drawChunkyPiece, drawSilhouetteHole, drawStar, traceShapePath } from './shapes';
import { SUARA_OFFSCREEN_PROMPT } from './suaraData';
import { SuaraMode } from './suaraMode';
import { MusikMode } from './musikMode';
import { CARI_OFFSCREEN_PROMPT } from './cariData';
import { CariMode } from './cariMode';
import { KENAL_WARNA_OFFSCREEN_PROMPT } from './kenalWarnaData';
import { KenalWarnaMode } from './kenalWarnaMode';
import { TUBUH_OFFSCREEN_PROMPT } from './tubuhData';
import { TubuhMode } from './tubuhMode';
import { TULIS_OFFSCREEN_PROMPT } from './tulisData';
import { TulisMode } from './tulisMode';
import { UKURAN_OFFSCREEN_PROMPT } from './ukuranData';
import { UkuranMode } from './ukuranMode';
import { MAKAN_OFFSCREEN_PROMPT } from './makanData';
import { MakanMode } from './makanMode';
import { BERESKAN_OFFSCREEN_PROMPT } from './bereskanData';
import { BereskanMode } from './bereskanMode';
import { BAYANGAN_OFFSCREEN_PROMPT } from './bayanganData';
import { BayanganMode } from './bayanganMode';
import { RUTINITAS_OFFSCREEN_PROMPT } from './rutinitasData';
import { RutinitasMode } from './rutinitasMode';
import { UMPET_OFFSCREEN_PROMPT } from './umpetData';
import { UmpetMode } from './umpetMode';
import { HIBUR_OFFSCREEN_PROMPT } from './hiburData';
import { HiburMode } from './hiburMode';
import { SOPAN_OFFSCREEN_PROMPT } from './sopanData';
import { SopanMode } from './sopanMode';
import { CeritaMode } from './ceritaMode';
import { StempelMode } from './stempelMode';
import { TidurMode } from './tidurMode';
import {
  computeRetroactiveStickers,
  sanitizeUnlockedStickers,
  TrophyGalleryController,
} from './trophyGallery';
import { WarnaMode } from './warnaMode';
import type {
  ActiveGame,
  BoardConfig,
  CelebrationStar,
  CeritaStoryId,
  GameStateSnapshot,
  MusikInstrumentKind,
  Particle,
  Rect,
  SaveData,
  ShapeKind,
  TargetSlot,
  TidurSoundMode,
  TidurTimerPreset,
  TrayPiece,
  UmpetPlayMode,
} from './types';

interface LayoutMetrics {
  width: number;
  height: number;
  isPortrait: boolean;
  isCompactPhone: boolean;
  safeTop: number;
  safeRight: number;
  safeBottom: number;
  safeLeft: number;
  hudBottom: number;
  boardRect: Rect;
  trayRect: Rect;
  mascotX: number;
  mascotY: number;
  mascotSize: number;
  pieceSize: number;
  muteBtn: Rect;
  homeBtn: Rect;
  miniSettingsBtn: Rect;
  settingsBtn: Rect;
  titleGridTop: number;
  titleMaxScrollY: number;
  bentukCard: Rect;
  rasaCard: Rect;
  ayoCard: Rect;
  suaraCard: Rect;
  musikCard: Rect;
  warnaCard: Rect;
  kenalWarnaCard: Rect;
  garisCard: Rect;
  gambarCard: Rect;
  tubuhCard: Rect;
  cariCard: Rect;
  hitungCard: Rect;
  tulisCard: Rect;
  aktivitasCard: Rect;
  nextBtn: Rect;
}

const SAVE_KEY = 'tadika_pagi_ceria_v1';
const HOME_HOLD_DURATION = 1.5;
const DANCE_COLS = 8;
const DANCE_FRAME_W = 512;
const DANCE_FRAME_H = 512;
const DANCE_START_FRAME = 4;
const DANCE_END_FRAME = 21;
const DANCE_FPS = 10;

const CONFETTI_COLORS = [
  '#FF6B6B',
  '#FFD166',
  '#52C488',
  '#4EA8DE',
  '#F06595',
  '#9775FA',
  '#FF9642',
];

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

export class TariqBentukGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio: GameAudio;
  private mainMenu!: MainMenuController;
  private trophyGallery!: TrophyGalleryController;
  private unlockedStickers = new Set<ActiveGame>();
  private openedStickers = new Set<ActiveGame>();
  private hasPlayedMenuWelcome = false;
  private rasaMode: RasaMode;
  private ayoMode: AyoMode;
  private suaraMode: SuaraMode;
  private musikMode: MusikMode;
  private warnaMode: WarnaMode;
  private kenalWarnaMode: KenalWarnaMode;
  private garisMode: GarisMode;
  private gambarMode: GambarMode;
  private tubuhMode: TubuhMode;
  private cariMode: CariMode;
  private hitungMode: HitungMode;
  private tulisMode: TulisMode;
  private aktivitasMode: AktivitasMode;
  private ukuranMode: UkuranMode;
  private makanMode: MakanMode;
  private bereskanMode: BereskanMode;
  private bayanganMode: BayanganMode;
  private rutinitasMode: RutinitasMode;
  private umpetMode: UmpetMode;
  private hiburMode: HiburMode;
  private sopanMode: SopanMode;
  private ceritaMode: CeritaMode;
  private stempelMode: StempelMode;
  private tidurMode: TidurMode;

  private bgImg: HTMLImageElement;
  private logoImg: HTMLImageElement;
  private mascotIdleImg: HTMLImageElement;
  private mascotPointImg: HTMLImageElement;
  private mascotDanceImg: HTMLImageElement;

  private layout!: LayoutMetrics;
  private dpr = 1;
  private rafId: number | null = null;
  private isRendering = false;
  private lastTs = 0;
  private paused = false;
  private time = 0;

  private activeGame: ActiveGame = 'bentuk';
  private phase: 'title' | 'playing' | 'celebrating' = 'title';
  private boardIndex = 0;
  private currentBoard: BoardConfig = getBoardConfig(0);
  private slots: TargetSlot[] = [];
  private pieces: TrayPiece[] = [];
  private particles: Particle[] = [];
  private celebrationStars: CelebrationStar[] = [];

  private score = 0;
  private stars = 0;
  private boardsCompleted = 0;
  private rasaSetsCompleted = 0;
  private ayoSetsCompleted = 0;
  private suaraSetsCompleted = 0;
  private musikSetsCompleted = 0;
  private garisSetsCompleted = 0;
  private tubuhSetsCompleted = 0;
  private cariSetsCompleted = 0;
  private kenalWarnaSetsCompleted = 0;
  private hitungSetsCompleted = 0;
  private tulisSetsCompleted = 0;
  private aktivitasSetsCompleted = 0;
  private ukuranSetsCompleted = 0;
  private makanSetsCompleted = 0;
  private bereskanSetsCompleted = 0;
  private bayanganSetsCompleted = 0;
  private rutinitasSetsCompleted = 0;
  private umpetSetsCompleted = 0;
  private hiburSetsCompleted = 0;
  private sopanSetsCompleted = 0;
  private ceritaStoriesCompleted = 0;
  private celebrationOffscreenPrompt = '';
  private settingsOpen = false;
  private pendingTubuhLimit = 10;
  private pendingHitungLimit = 5;
  private pendingKioskMode = false;
  private pendingDeviceSpeech = false;

  // Seeded twinkling stars for the main menu Night Mode backdrop
  private nightMenuStars: Array<{
    nx: number;
    ny: number;
    r: number;
    phase: number;
    speed: number;
    color: string;
    sparkle: boolean;
  }> = [];

  // Interactive falling/shooting stars & twinkling bursts spawned by tapping the Night Mode sky
  private nightFallingStars: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    maxAge: number;
    size: number;
    tailLen: number;
    color: string;
    rotation: number;
    vRot: number;
  }> = [];

  private nightTapTwinkles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    maxAge: number;
    size: number;
    phase: number;
    color: string;
  }> = [];

  private nightTapRings: Array<{
    x: number;
    y: number;
    age: number;
    maxAge: number;
    maxR: number;
    color: string;
  }> = [];

  // Title screen vertical scrolling state (for 13-card grid on smaller screens)
  private titleScrollY = 0;
  private titleDragPointerId: number | null = null;
  private titleDragStartY = 0;
  private titleDragStartScroll = 0;
  private titleDragMoved = false;

  // Kiosk mode long-press Home protection
  private homeHoldPointerId: number | null = null;
  private homeHoldElapsed = 0;
  private homeHoldHintTimer = 0;

  // Input / Drag state
  private activePointerId: number | null = null;
  private activePiece: TrayPiece | null = null;
  private isSlideGrabbing = false;
  private pointerX = 0;
  private pointerY = 0;
  private dragOffsetY = 0;

  // Idle helper & guidance state
  private idleTimer = 0;
  private hintActive = false;
  private hintPieceId: string | null = null;
  private hintSlotId: string | null = null;
  private hasMadeFirstMove = false;
  private mascotExcitedT = 0;

  // Celebration timing & auto-advance
  private celebrateTimer = 0;
  private celebrateSpeechDoneElapsed = 0;
  private celebrateHasSpoken = false;
  private nextBtnAlpha = 0;

  // Speech bubble caption (visual reinforcement alongside audio, zero reading required)
  private bubbleText = '';
  private bubbleTimer = 0;

  // Floating title shapes
  private titleFloaters: Array<{
    kind: ShapeKind;
    colorKey: string;
    nx: number;
    ny: number;
    speed: number;
    phase: number;
    size: number;
  }> = [
    { kind: 'belimbing', colorKey: 'starfruit', nx: 0.08, ny: 0.24, speed: 0.9, phase: 0, size: 58 },
    { kind: 'matahari', colorKey: 'sunburst', nx: 0.92, ny: 0.24, speed: 1.1, phase: 1.4, size: 58 },
    { kind: 'segitiga', colorKey: 'coral', nx: 0.07, ny: 0.78, speed: 0.85, phase: 2.3, size: 56 },
    { kind: 'lingkaran', colorKey: 'sky', nx: 0.93, ny: 0.78, speed: 1.0, phase: 3.7, size: 54 },
  ];

  private boundResize: () => void;
  private boundOrientationChange: () => void;
  private boundViewportScroll: () => void;
  private boundContextMenu: (e: Event) => void;
  private boundTouchPrevent: (e: Event) => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundWindowBlur: () => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundWheel: (e: WheelEvent) => void;
  private resizeObserver: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.audio = new GameAudio();

    this.bgImg = this.loadImage('assets/backgrounds/playroom_bg.png');
    this.logoImg = this.loadImage('assets/sprites/logo_tepuq_tariq.svg');
    this.mascotIdleImg = this.loadImage('assets/sprites/mascot_idle.png');
    this.mascotPointImg = this.loadImage('assets/sprites/mascot_point.png');
    this.mascotDanceImg = this.loadImage('assets/sprites/mascot_dance_8x4.png');

    this.rasaMode = new RasaMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 20);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.rasaSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.ayoMode = new AyoMode(this.audio, this.mascotDanceImg, {
      onStarTap: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 24);
        this.spawnConfetti(28);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(20);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.ayoSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.suaraMode = new SuaraMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 22);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.suaraSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.musikMode = new MusikMode(this.audio, this.mascotDanceImg, {
      onTapSparkle: (x, y, color) => {
        this.score += 2;
        this.spawnSparkles(x, y, color, 14);
        this.unlockSticker('musik');
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(14);
          } catch {
            // ignore
          }
        }
      },
    });

    this.garisMode = new GarisMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 24);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.garisSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.tubuhMode = new TubuhMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 24);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.tubuhSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.cariMode = new CariMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 22);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.cariSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.kenalWarnaMode = new KenalWarnaMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 22);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.kenalWarnaSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.hitungMode = new HitungMode(this.audio, {
      onCountSparkle: (x, y, color) => {
        this.spawnSparkles(x, y, color, 12);
      },
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 24);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.hitungSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.aktivitasMode = new AktivitasMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 22);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.aktivitasSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.ukuranMode = new UkuranMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 22);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.ukuranSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.makanMode = new MakanMode(this.audio, {
      onFeedSparkle: (x, y, color) => {
        this.score += 5;
        this.spawnSparkles(x, y, color, 16);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(14);
          } catch {
            // ignore
          }
        }
      },
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 24);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(20);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.makanSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.bereskanMode = new BereskanMode(this.audio, {
      onItemSorted: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 22);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.bereskanSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.bayanganMode = new BayanganMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 24);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.bayanganSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.rutinitasMode = new RutinitasMode(this.audio, {
      onStepSparkle: (x, y, color) => {
        this.score += 5;
        this.spawnSparkles(x, y, color, 16);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(14);
          } catch {
            // ignore
          }
        }
      },
      onReward: (x, y, color) => {
        this.score += 15;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 26);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(20);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.rutinitasSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.umpetMode = new UmpetMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 24);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.umpetSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.hiburMode = new HiburMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 24);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.hiburSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.sopanMode = new SopanMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 24);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.sopanSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.ceritaMode = new CeritaMode(this.audio, {
      onSparkle: (x, y, color, count = 20) => {
        this.spawnSparkles(x, y, color, count);
      },
      onStoryComplete: () => {
        this.score += 20;
        this.stars += 3;
        this.ceritaStoriesCompleted += 1;
        this.unlockSticker('cerita');
        this.persistSave();
      },
    });

    this.tidurMode = new TidurMode(this.audio);
    this.initNightMenuStars();

    this.warnaMode = new WarnaMode(this.audio, this.mascotIdleImg, {
      onColorSparkle: (x, y, color) => {
        this.score += 2;
        this.spawnSparkles(x, y, color, 16);
        this.unlockSticker('warna');
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(14);
          } catch {
            // ignore
          }
        }
      },
    });

    this.gambarMode = new GambarMode(this.audio, {
      onDrawSparkle: (x, y, color) => {
        this.score += 2;
        this.spawnSparkles(x, y, color, 14);
        this.unlockSticker('gambar');
      },
    });

    this.stempelMode = new StempelMode(this.audio, {
      onStampSparkle: (x, y, color) => {
        this.score += 2;
        this.spawnSparkles(x, y, color, 16);
        this.unlockSticker('stempel');
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(14);
          } catch {
            // ignore
          }
        }
      },
    });

    this.tulisMode = new TulisMode(this.audio, {
      onReward: (x, y, color) => {
        this.score += 10;
        this.stars += 1;
        this.spawnSparkles(x, y, color, 20);
        this.persistSave();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(18);
          } catch {
            // ignore
          }
        }
      },
      onMilestoneComplete: (offscreenPrompt) => {
        this.score += 20;
        this.tulisSetsCompleted += 1;
        this.persistSave();
        this.startCelebration(offscreenPrompt);
      },
    });

    this.boundResize = () => this.handleResize();
    this.boundOrientationChange = () => {
      this.handleResize();
      requestAnimationFrame(() => this.handleResize());
      setTimeout(() => this.handleResize(), 180);
    };
    this.boundViewportScroll = () => {
      if (this.phase === 'title' || this.settingsOpen || this.trophyGallery?.isOpen()) return;
      if (typeof document !== 'undefined') {
        if (document.documentElement.scrollTop !== 0) document.documentElement.scrollTop = 0;
        if (document.body.scrollTop !== 0) document.body.scrollTop = 0;
      }
      if (typeof window !== 'undefined' && (window.scrollX !== 0 || window.scrollY !== 0)) {
        window.scrollTo(0, 0);
      }
    };
    this.boundContextMenu = (e: Event) => {
      e.preventDefault();
    };
    this.boundTouchPrevent = (e: Event) => {
      if (this.phase === 'title' || this.settingsOpen || this.trophyGallery?.isOpen()) return;
      if (e.cancelable) {
        e.preventDefault();
      }
    };
    this.boundPointerDown = (e) => this.onPointerDown(e);
    this.boundPointerMove = (e) => this.onPointerMove(e);
    this.boundPointerUp = (e) => this.onPointerUp(e);
    this.boundWindowBlur = () => {
      this.homeHoldPointerId = null;
      this.homeHoldElapsed = 0;
    };
    this.boundKeyDown = (e) => this.onKeyDown(e);
    this.boundWheel = (e) => this.onWheel(e);

    this.handleResize();
    this.mainMenu = new MainMenuController({
      onLaunchGame: (id) => this.launchGameById(id),
      onLaunchStory: (storyId) => this.selectCeritaStory(storyId),
      onLaunchTidur: () => this.startTidur(),
      onToggleNightMode: () => this.toggleNightMode(),
      onToggleFavorite: (id) => this.toggleFavorite(id),
      onOpenTrophyGallery: () => this.openTrophyGallery(),
      onOpenSettings: () => {
        this.audio.unlockAndStart();
        this.audio.playSfx('sfx_click');
        this.openSettings();
      },
      onToggleMute: () => this.toggleMute(),
      onLogoTap: (voiceKey?: string, voiceFallback?: string) =>
        this.onMenuLogoTap(voiceKey, voiceFallback),
      onIdleInvite: (voiceKey: string, voiceFallback: string) =>
        this.onMenuIdleInvite(voiceKey, voiceFallback),
      onFirstInteraction: () => this.onMenuFirstInteraction(),
      onNightSkyTap: (clientX: number, clientY: number) =>
        this.onMenuNightSkyTap(clientX, clientY),
      isMuted: () => this.audio.isMuted(),
      getStars: () => this.stars,
      getUnopenedStickerCount: () => this.getUnopenedStickers().length,
    });
    this.trophyGallery = new TrophyGalleryController(this.audio, {
      getProgress: () => ({
        stars: this.stars,
        unlockedStickers: this.getUnlockedStickers(),
        openedStickers: Array.from(this.openedStickers),
      }),
      onMarkStickerOpened: (gameId) => this.markStickerOpened(gameId),
    });
    this.mainMenu.setVisible(true);
    this.bindSettingsModal();
    this.hydrateSave();

    window.addEventListener('resize', this.boundResize);
    window.addEventListener('orientationchange', this.boundOrientationChange);
    window.addEventListener('scroll', this.boundViewportScroll, { passive: true });
    window.addEventListener('blur', this.boundWindowBlur);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', this.boundResize);
      window.visualViewport.addEventListener('scroll', this.boundViewportScroll);
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas);
    }
    this.canvas.addEventListener('contextmenu', this.boundContextMenu);
    this.canvas.addEventListener('touchstart', this.boundTouchPrevent, { passive: false });
    this.canvas.addEventListener('touchmove', this.boundTouchPrevent, { passive: false });
    this.canvas.addEventListener('touchend', this.boundTouchPrevent, { passive: false });
    this.canvas.addEventListener('gesturestart', this.boundTouchPrevent, { passive: false });
    this.canvas.addEventListener('gesturechange', this.boundTouchPrevent, { passive: false });
    this.canvas.addEventListener('pointerdown', this.boundPointerDown);
    this.canvas.addEventListener('wheel', this.boundWheel, { passive: false });
    window.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);
    window.addEventListener('pointercancel', this.boundPointerUp);
    window.addEventListener('keydown', this.boundKeyDown);
  }

  private initNightMenuStars(): void {
    const palette = ['#FFF4D2', '#FFE6A8', '#D7E3FF', '#FBE7C6'];
    let seed = 8731;
    const rand = (): number => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    this.nightMenuStars = [];
    for (let i = 0; i < 54; i++) {
      this.nightMenuStars.push({
        nx: 0.02 + rand() * 0.96,
        ny: 0.03 + rand() * 0.72,
        r: 1.0 + rand() * 2.1,
        phase: rand() * Math.PI * 2,
        speed: 0.55 + rand() * 1.15,
        color: palette[i % palette.length],
        sparkle: i % 6 === 0,
      });
    }
  }

  private bindSettingsModal(): void {
    const backdrop = document.getElementById('parent-settings-backdrop');
    const nameInput = document.getElementById('child-name-input') as HTMLInputElement | null;
    const deviceSpeechCheckbox = document.getElementById(
      'device-speech-checkbox'
    ) as HTMLInputElement | null;
    const kioskCheckbox = document.getElementById('kiosk-mode-checkbox') as HTMLInputElement | null;
    const cancelBtn = document.getElementById('settings-cancel-btn');
    const saveBtn = document.getElementById('settings-save-btn');

    if (backdrop && nameInput && cancelBtn && saveBtn) {
      if (deviceSpeechCheckbox) {
        deviceSpeechCheckbox.addEventListener('change', () => {
          this.pendingDeviceSpeech = deviceSpeechCheckbox.checked;
          this.audio.playSfx('sfx_click');
        });
      }

      if (kioskCheckbox) {
        kioskCheckbox.addEventListener('change', () => {
          this.pendingKioskMode = kioskCheckbox.checked;
          this.audio.playSfx('sfx_click');
        });
      }

      const saveGlobalSettings = () => {
        this.setChildName(nameInput.value);
        this.setDeviceSpeechEnabled(
          deviceSpeechCheckbox ? deviceSpeechCheckbox.checked : this.pendingDeviceSpeech
        );
        this.setKioskMode(kioskCheckbox ? kioskCheckbox.checked : this.pendingKioskMode);
        this.closeSettings();
      };

      cancelBtn.addEventListener('click', () => {
        this.audio.playSfx('sfx_click');
        this.closeSettings();
      });

      saveBtn.addEventListener('click', () => {
        this.audio.playSfx('sfx_click');
        saveGlobalSettings();
      });

      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          this.closeSettings();
        }
      });

      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveGlobalSettings();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          this.closeSettings();
        }
      });
    }

    // Mini-game-specific settings modal (TepuQ Tubuh & TepuQ Hitung)
    const miniBackdrop = document.getElementById('minigame-settings-backdrop');
    const limitContainer = document.getElementById('tubuh-limit-pills');
    const hitungLimitContainer = document.getElementById('hitung-limit-pills');
    const miniCancelBtn = document.getElementById('minigame-settings-cancel-btn');
    const miniSaveBtn = document.getElementById('minigame-settings-save-btn');

    if (miniBackdrop && miniCancelBtn && miniSaveBtn) {
      const refreshPills = () => {
        if (limitContainer) {
          const pills = limitContainer.querySelectorAll<HTMLButtonElement>('.limit-pill');
          pills.forEach((btn) => {
            const val = Number(btn.dataset.limit || 10);
            btn.classList.toggle('active', val === this.pendingTubuhLimit);
          });
        }
        if (hitungLimitContainer) {
          const hPills = hitungLimitContainer.querySelectorAll<HTMLButtonElement>('.limit-pill');
          hPills.forEach((btn) => {
            const val = Number(btn.dataset.limit || 5);
            btn.classList.toggle('active', val === this.pendingHitungLimit);
          });
        }
      };

      if (limitContainer) {
        limitContainer.addEventListener('click', (e) => {
          const target = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('.limit-pill');
          if (!target) return;
          this.pendingTubuhLimit = Number(target.dataset.limit || 10);
          refreshPills();
          this.audio.playSfx('sfx_click');
        });
      }

      if (hitungLimitContainer) {
        hitungLimitContainer.addEventListener('click', (e) => {
          const target = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('.limit-pill');
          if (!target) return;
          this.pendingHitungLimit = Number(target.dataset.limit || 5);
          refreshPills();
          this.audio.playSfx('sfx_click');
        });
      }

      miniCancelBtn.addEventListener('click', () => {
        this.audio.playSfx('sfx_click');
        this.closeSettings();
      });

      miniSaveBtn.addEventListener('click', () => {
        this.audio.playSfx('sfx_click');
        if (this.activeGame === 'tubuh') {
          this.setTubuhMaxParts(this.pendingTubuhLimit);
        } else if (this.activeGame === 'hitung') {
          this.setHitungMaxCount(this.pendingHitungLimit);
        }
        this.closeSettings();
      });

      miniBackdrop.addEventListener('click', (e) => {
        if (e.target === miniBackdrop) {
          this.closeSettings();
        }
      });
    }
  }

  public openSettings(): void {
    const backdrop = document.getElementById('parent-settings-backdrop');
    const miniBackdrop = document.getElementById('minigame-settings-backdrop');
    const nameInput = document.getElementById('child-name-input') as HTMLInputElement | null;
    const deviceSpeechCheckbox = document.getElementById(
      'device-speech-checkbox'
    ) as HTMLInputElement | null;
    const kioskCheckbox = document.getElementById('kiosk-mode-checkbox') as HTMLInputElement | null;
    if (miniBackdrop) {
      miniBackdrop.classList.remove('open');
    }
    this.settingsOpen = true;
    this.pendingDeviceSpeech = getDeviceSpeechEnabled();
    this.pendingKioskMode = getKioskMode();
    if (nameInput) {
      nameInput.value = getChildName();
    }
    if (deviceSpeechCheckbox) {
      deviceSpeechCheckbox.checked = this.pendingDeviceSpeech;
    }
    if (kioskCheckbox) {
      kioskCheckbox.checked = this.pendingKioskMode;
    }
    if (backdrop) {
      backdrop.classList.add('open');
    }
  }

  public openMiniGameSettings(): void {
    if (this.activeGame !== 'tubuh' && this.activeGame !== 'hitung') return;
    const backdrop = document.getElementById('parent-settings-backdrop');
    const miniBackdrop = document.getElementById('minigame-settings-backdrop');
    const titleEl = document.getElementById('minigame-settings-title');
    const tubuhSection = document.getElementById('minigame-setting-tubuh');
    const hitungSection = document.getElementById('minigame-setting-hitung');
    const limitContainer = document.getElementById('tubuh-limit-pills');
    const hitungLimitContainer = document.getElementById('hitung-limit-pills');

    if (backdrop) {
      backdrop.classList.remove('open');
    }
    this.settingsOpen = true;
    this.pendingTubuhLimit = getTubuhMaxParts();
    this.pendingHitungLimit = getHitungMaxCount();

    const isTubuh = this.activeGame === 'tubuh';
    if (titleEl) {
      titleEl.textContent = isTubuh ? 'Pengaturan TepuQ Tubuh' : 'Pengaturan TepuQ Hitung';
    }
    tubuhSection?.classList.toggle('hidden', !isTubuh);
    hitungSection?.classList.toggle('hidden', isTubuh);

    if (limitContainer) {
      const pills = limitContainer.querySelectorAll<HTMLButtonElement>('.limit-pill');
      pills.forEach((btn) => {
        const val = Number(btn.dataset.limit || 10);
        btn.classList.toggle('active', val === this.pendingTubuhLimit);
      });
    }
    if (hitungLimitContainer) {
      const hPills = hitungLimitContainer.querySelectorAll<HTMLButtonElement>('.limit-pill');
      hPills.forEach((btn) => {
        const val = Number(btn.dataset.limit || 5);
        btn.classList.toggle('active', val === this.pendingHitungLimit);
      });
    }
    if (miniBackdrop) {
      miniBackdrop.classList.add('open');
    }
  }

  public closeSettings(): void {
    const backdrop = document.getElementById('parent-settings-backdrop');
    const miniBackdrop = document.getElementById('minigame-settings-backdrop');
    this.settingsOpen = false;
    if (backdrop) {
      backdrop.classList.remove('open');
    }
    if (miniBackdrop) {
      miniBackdrop.classList.remove('open');
    }
  }

  public setChildName(name: string): void {
    saveChildName(name);
    this.layout = this.computeLayout(this.layout.width, this.layout.height);
    this.mainMenu.refreshHeader();
    this.persistSave();
  }

  public setTubuhMaxParts(limit: number): void {
    saveTubuhMaxParts(limit);
    this.tubuhMode.syncPoolSize();
    this.persistSave();
  }

  public setHitungMaxCount(limit: number): void {
    saveHitungMaxCount(limit);
    this.hitungMode.syncMaxCount();
    this.persistSave();
  }

  public setKioskMode(enabled: boolean): void {
    saveKioskMode(enabled);
    if (!enabled) {
      this.homeHoldPointerId = null;
      this.homeHoldElapsed = 0;
      this.homeHoldHintTimer = 0;
    } else {
      const miniBackdrop = document.getElementById('minigame-settings-backdrop');
      if (miniBackdrop?.classList.contains('open')) {
        this.closeSettings();
      }
    }
    this.layout = this.computeLayout(this.layout.width, this.layout.height);
    this.syncModeLayouts();
    this.mainMenu.refreshHeader();
    this.persistSave();
  }

  public setDeviceSpeechEnabled(enabled: boolean): void {
    const val = saveDeviceSpeechEnabled(enabled);
    this.audio.syncDeviceSpeech(val);
    this.persistSave();
  }

  public setNightMode(enabled: boolean): void {
    saveNightMode(enabled);
    this.mainMenu.refreshHeader();
    this.persistSave();
  }

  public toggleNightMode(): boolean {
    this.audio.unlockAndStart();
    const next = saveNightMode(!getNightMode());
    this.audio.playSfx('sfx_click', { volume: 0.55 });
    this.mainMenu.refreshHeader();
    this.persistSave();
    return next;
  }

  public toggleFavorite(game: ActiveGame): boolean {
    this.audio.unlockAndStart();
    const { isFavorite } = toggleFavoriteGame(game);
    this.audio.playSfx(isFavorite ? 'sfx_star' : 'sfx_click', {
      volume: isFavorite ? 0.85 : 0.7,
    });
    this.mainMenu.renderShelves();
    this.persistSave();
    return isFavorite;
  }

  private onMenuFirstInteraction(): void {
    if (this.phase !== 'title') return;
    this.audio.unlockAndStart();
    if (!this.hasPlayedMenuWelcome && !this.audio.isMuted()) {
      this.hasPlayedMenuWelcome = true;
      this.audio.playVoice(
        'vo_menu_welcome',
        'Halo! Selamat datang di Tepuk dan Tarik! Ayo main bersama Tarsi!'
      );
    }
  }

  private onMenuNightSkyTap(clientX: number, clientY: number): void {
    if (this.phase !== 'title' || !getNightMode()) return;
    if (this.settingsOpen || this.trophyGallery?.isOpen()) return;
    this.audio.unlockAndStart();
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    this.spawnNightFallingStar(x, y);
  }

  public spawnNightFallingStar(x: number, y: number): void {
    const palette = ['#FFF4C2', '#FFD97D', '#FFE8A3', '#DCE8FF', '#FDE2FF'];
    const color = palette[Math.floor(Math.random() * palette.length)];

    // Spawn 1–2 graceful shooting stars streaking gently across and downward from the tap point
    const starCount = this.nightFallingStars.length < 10 ? 2 : 1;
    for (let i = 0; i < starCount; i++) {
      if (this.nightFallingStars.length >= 16) {
        this.nightFallingStars.shift();
      }
      const goRight = Math.random() >= 0.45;
      const angle = goRight
        ? 0.42 + Math.random() * 0.48 // ~24° to ~52° down-right
        : Math.PI - (0.42 + Math.random() * 0.48); // down-left
      const speed = (i === 0 ? 190 : 145) + Math.random() * 85;
      this.nightFallingStars.push({
        x: x + (i === 0 ? 0 : (Math.random() - 0.5) * 28),
        y: y + (i === 0 ? 0 : -14 - Math.random() * 16),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        maxAge: 1.15 + Math.random() * 0.55,
        size: i === 0 ? 13 + Math.random() * 5 : 8 + Math.random() * 4,
        tailLen: i === 0 ? 68 + Math.random() * 34 : 44 + Math.random() * 24,
        color: i === 0 ? color : palette[(Math.floor(Math.random() * palette.length))],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 3.8,
      });
    }

    // Spawn twinkling starlight sparkles around the tap point
    const burstCount = 9;
    for (let i = 0; i < burstCount; i++) {
      if (this.nightTapTwinkles.length >= 72) {
        this.nightTapTwinkles.shift();
      }
      const a = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.45;
      const spd = 28 + Math.random() * 68;
      this.nightTapTwinkles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 12,
        age: 0,
        maxAge: 0.95 + Math.random() * 0.65,
        size: 4.5 + Math.random() * 5.5,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
      });
    }

    // Soft starlight ripple ring at tap origin
    if (this.nightTapRings.length >= 8) {
      this.nightTapRings.shift();
    }
    this.nightTapRings.push({
      x,
      y,
      age: 0,
      maxAge: 0.85,
      maxR: 48,
      color,
    });

    this.audio.playNightStarChime();
  }

  private onMenuLogoTap(voiceKey?: string, voiceFallback?: string): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_star', { volume: 0.72, rate: 1.08 });
    this.spawnSparkles(this.layout.width * 0.5, 62, '#FFD166', 18);
    if (!this.audio.isMuted()) {
      if (!this.hasPlayedMenuWelcome) {
        this.hasPlayedMenuWelcome = true;
        this.audio.playVoice(
          'vo_menu_welcome',
          'Halo! Selamat datang di Tepuk dan Tarik! Ayo main bersama Tarsi!'
        );
      } else {
        const key = voiceKey || 'vo_menu_tarsi_hi';
        const text = voiceFallback || 'Hai teman! Pilih permainan kesukaanmu!';
        this.audio.playVoice(key, text);
      }
    }
  }

  private onMenuIdleInvite(voiceKey: string, voiceFallback: string): boolean {
    if (
      this.phase !== 'title' ||
      this.settingsOpen ||
      this.trophyGallery.isOpen()
    ) {
      return false;
    }

    // Cheer up the home screen environment with bright sparkles around the centered title
    const cx = this.layout.width * 0.5;
    this.spawnSparkles(cx - 80, 62, '#FFD166', 8);
    this.spawnSparkles(cx + 80, 62, '#FF8A5B', 8);

    // Play pre-recorded Indonesian voice invitation once audio is unlocked and not busy
    if (this.audio.isUnlocked() && !this.audio.isMuted() && !this.audio.isSpeaking()) {
      this.hasPlayedMenuWelcome = true;
      this.audio.playVoice(voiceKey, voiceFallback);
    }
    return true;
  }

  public launchGameById(id: ActiveGame): void {
    switch (id) {
      case 'suara':
        this.startSuara();
        break;
      case 'musik':
        this.startMusik();
        break;
      case 'warna':
        this.startWarna();
        break;
      case 'kenal_warna':
        this.startKenalWarna();
        break;
      case 'cari':
        this.startCari();
        break;
      case 'tubuh':
        this.startTubuh();
        break;
      case 'ayo':
        this.startAyo();
        break;
      case 'aktivitas':
        this.startAktivitas();
        break;
      case 'ukuran':
        this.startUkuran();
        break;
      case 'makan':
        this.startMakan();
        break;
      case 'bereskan':
        this.startBereskan();
        break;
      case 'bayangan':
        this.startBayangan();
        break;
      case 'rutinitas':
        this.startRutinitas();
        break;
      case 'umpet':
        this.startUmpet();
        break;
      case 'hibur':
        this.startHibur();
        break;
      case 'sopan':
        this.startSopan();
        break;
      case 'cerita':
        this.startCerita();
        break;
      case 'tidur':
        this.startTidur();
        break;
      case 'garis':
        this.startGaris();
        break;
      case 'gambar':
        this.startGambar();
        break;
      case 'stempel':
        this.startStempel();
        break;
      case 'bentuk':
        this.startBentuk();
        break;
      case 'hitung':
        this.startHitung();
        break;
      case 'tulis':
        this.startTulis();
        break;
      case 'rasa':
        this.startRasa();
        break;
    }
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  public openTrophyGallery(): void {
    this.trophyGallery.openGallery();
  }

  public closeTrophyGallery(): void {
    this.trophyGallery.closeGallery();
  }

  public openStickerGift(gameId?: ActiveGame): void {
    if (gameId) {
      this.unlockedStickers.add(gameId);
    }
    this.trophyGallery.openStickerGift(gameId);
  }

  private markStickerOpened(gameId: ActiveGame): void {
    if (!this.openedStickers.has(gameId)) {
      this.openedStickers.add(gameId);
      this.persistSave();
    }
  }

  private getUnopenedStickers(): ActiveGame[] {
    const unlocked = this.getUnlockedStickers();
    return unlocked.filter((id) => !this.openedStickers.has(id));
  }

  private unlockSticker(gameId: ActiveGame): void {
    if (!this.unlockedStickers.has(gameId)) {
      this.unlockedStickers.add(gameId);
      this.persistSave();
      this.trophyGallery?.refreshIfOpen();
    }
  }

  private getUnlockedStickers(): ActiveGame[] {
    const computed = computeRetroactiveStickers(Array.from(this.unlockedStickers), this.stars, {
      bentuk: this.boardsCompleted + (this.boardIndex > 0 ? 1 : 0),
      rasa: this.rasaSetsCompleted + (this.rasaMode.getRoundIndex() > 0 ? 1 : 0),
      ayo: this.ayoSetsCompleted + (this.ayoMode.getRoundIndex() > 0 ? 1 : 0),
      suara: this.suaraSetsCompleted + (this.suaraMode.getRoundIndex() > 0 ? 1 : 0),
      musik: this.musikSetsCompleted + (this.musikMode.getTotalTaps() > 0 ? 1 : 0),
      garis: this.garisSetsCompleted + (this.garisMode.getRoundIndex() > 0 ? 1 : 0),
      tubuh: this.tubuhSetsCompleted + (this.tubuhMode.getTotalFound() > 0 ? 1 : 0),
      cari: this.cariSetsCompleted + (this.cariMode.getRoundIndex() > 0 ? 1 : 0),
      kenal_warna:
        this.kenalWarnaSetsCompleted + (this.kenalWarnaMode.getRoundIndex() > 0 ? 1 : 0),
      hitung: this.hitungSetsCompleted + (this.hitungMode.getRoundIndex() > 0 ? 1 : 0),
      tulis: this.tulisSetsCompleted + (this.tulisMode.getRoundIndex() > 0 ? 1 : 0),
      aktivitas: this.aktivitasSetsCompleted + (this.aktivitasMode.getRoundIndex() > 0 ? 1 : 0),
      ukuran: this.ukuranSetsCompleted + (this.ukuranMode.getRoundIndex() > 0 ? 1 : 0),
      makan: this.makanSetsCompleted + (this.makanMode.getRoundIndex() > 0 ? 1 : 0),
      bereskan: this.bereskanSetsCompleted + (this.bereskanMode.getRoundIndex() > 0 ? 1 : 0),
      bayangan: this.bayanganSetsCompleted + (this.bayanganMode.getRoundIndex() > 0 ? 1 : 0),
      rutinitas: this.rutinitasSetsCompleted + (this.rutinitasMode.getRoundIndex() > 0 ? 1 : 0),
      umpet: this.umpetSetsCompleted + (this.umpetMode.getRoundIndex() > 0 ? 1 : 0),
      hibur: this.hiburSetsCompleted + (this.hiburMode.getRoundIndex() > 0 ? 1 : 0),
      sopan: this.sopanSetsCompleted + (this.sopanMode.getRoundIndex() > 0 ? 1 : 0),
      cerita: this.ceritaStoriesCompleted,
    });
    for (const id of computed) {
      this.unlockedStickers.add(id);
    }
    return computed;
  }

  private async hydrateSave(): Promise<void> {
    const saved = await loadState<SaveData>(SAVE_KEY, {
      stars: 0,
      boardIndex: 0,
      boardsCompleted: 0,
      rasaRoundIndex: 0,
      rasaSetsCompleted: 0,
      ayoRoundIndex: 0,
      ayoSetsCompleted: 0,
      suaraRoundIndex: 0,
      suaraSetsCompleted: 0,
      musikTotalTaps: 0,
      musikSetsCompleted: 0,
      garisRoundIndex: 0,
      garisSetsCompleted: 0,
      tubuhFoundTotal: 0,
      tubuhSetsCompleted: 0,
      cariRoundIndex: 0,
      cariSetsCompleted: 0,
      kenalWarnaRoundIndex: 0,
      kenalWarnaSetsCompleted: 0,
      hitungRoundIndex: 0,
      hitungSetsCompleted: 0,
      aktivitasRoundIndex: 0,
      aktivitasSetsCompleted: 0,
      ukuranRoundIndex: 0,
      ukuranSetsCompleted: 0,
      makanRoundIndex: 0,
      makanSetsCompleted: 0,
      bereskanRoundIndex: 0,
      bereskanSetsCompleted: 0,
      bayanganRoundIndex: 0,
      bayanganSetsCompleted: 0,
      rutinitasRoundIndex: 0,
      rutinitasSetsCompleted: 0,
      umpetRoundIndex: 0,
      umpetSetsCompleted: 0,
      hiburRoundIndex: 0,
      hiburSetsCompleted: 0,
      sopanRoundIndex: 0,
      sopanSetsCompleted: 0,
      ceritaStoriesCompleted: 0,
      tulisRoundIndex: 0,
      tulisSetsCompleted: 0,
      childName: getChildName(),
      tubuhMaxParts: getTubuhMaxParts(),
      hitungMaxCount: getHitungMaxCount(),
      kioskMode: getKioskMode(),
      deviceSpeechEnabled: getDeviceSpeechEnabled(),
      nightMode: getNightMode(),
      favoriteGames: getFavoriteGames(),
      unlockedStickers: [],
      openedStickers: [],
    });
    if (saved && typeof saved.stars === 'number') {
      this.stars = Math.max(0, saved.stars);
      this.boardsCompleted = Math.max(0, saved.boardsCompleted || 0);
      this.rasaSetsCompleted = Math.max(0, saved.rasaSetsCompleted || 0);
      this.ayoSetsCompleted = Math.max(0, saved.ayoSetsCompleted || 0);
      this.suaraSetsCompleted = Math.max(0, saved.suaraSetsCompleted || 0);
      this.musikSetsCompleted = Math.max(0, saved.musikSetsCompleted || 0);
      this.garisSetsCompleted = Math.max(0, saved.garisSetsCompleted || 0);
      this.tubuhSetsCompleted = Math.max(0, saved.tubuhSetsCompleted || 0);
      this.cariSetsCompleted = Math.max(0, saved.cariSetsCompleted || 0);
      this.kenalWarnaSetsCompleted = Math.max(0, saved.kenalWarnaSetsCompleted || 0);
      this.hitungSetsCompleted = Math.max(0, saved.hitungSetsCompleted || 0);
      this.tulisSetsCompleted = Math.max(0, saved.tulisSetsCompleted || 0);
      this.aktivitasSetsCompleted = Math.max(0, saved.aktivitasSetsCompleted || 0);
      this.ukuranSetsCompleted = Math.max(0, saved.ukuranSetsCompleted || 0);
      this.makanSetsCompleted = Math.max(0, saved.makanSetsCompleted || 0);
      this.bereskanSetsCompleted = Math.max(0, saved.bereskanSetsCompleted || 0);
      this.bayanganSetsCompleted = Math.max(0, saved.bayanganSetsCompleted || 0);
      this.rutinitasSetsCompleted = Math.max(0, saved.rutinitasSetsCompleted || 0);
      this.umpetSetsCompleted = Math.max(0, saved.umpetSetsCompleted || 0);
      this.hiburSetsCompleted = Math.max(0, saved.hiburSetsCompleted || 0);
      this.sopanSetsCompleted = Math.max(0, saved.sopanSetsCompleted || 0);
      this.ceritaStoriesCompleted = Math.max(0, saved.ceritaStoriesCompleted || 0);
      hydrateChildProfile(
        saved.childName,
        saved.tubuhMaxParts,
        saved.hitungMaxCount,
        saved.kioskMode,
        saved.deviceSpeechEnabled,
        saved.favoriteGames,
        saved.nightMode
      );
      this.audio.syncDeviceSpeech(getDeviceSpeechEnabled());
      this.musikMode.setTotalTaps(saved.musikTotalTaps || 0);
      this.tubuhMode.setTotalFound(saved.tubuhFoundTotal || 0);
      for (const id of sanitizeUnlockedStickers(saved.unlockedStickers)) {
        this.unlockedStickers.add(id);
      }
      for (const id of sanitizeUnlockedStickers(saved.openedStickers)) {
        this.openedStickers.add(id);
      }
      // Compute retroactive stickers based on saved stars and per-game progress
      this.getUnlockedStickers();
      this.layout = this.computeLayout(this.layout.width, this.layout.height);
      this.syncModeLayouts();
      this.mainMenu.onProfileHydrated();
      this.trophyGallery.refreshIfOpen();
    }
  }

  private persistSave(): void {
    if (this.phase !== 'title' && this.activeGame !== 'tidur') {
      this.unlockedStickers.add(this.activeGame);
    }
    this.mainMenu?.refreshHeader();
    this.trophyGallery?.refreshIfOpen();
    saveState<SaveData>(SAVE_KEY, {
      stars: this.stars,
      boardIndex: this.boardIndex,
      boardsCompleted: this.boardsCompleted,
      rasaRoundIndex: this.rasaMode.getRoundIndex(),
      rasaSetsCompleted: this.rasaSetsCompleted,
      ayoRoundIndex: this.ayoMode.getRoundIndex(),
      ayoSetsCompleted: this.ayoSetsCompleted,
      suaraRoundIndex: this.suaraMode.getRoundIndex(),
      suaraSetsCompleted: this.suaraSetsCompleted,
      musikTotalTaps: this.musikMode.getTotalTaps(),
      musikSetsCompleted: this.musikSetsCompleted,
      garisRoundIndex: this.garisMode.getRoundIndex(),
      garisSetsCompleted: this.garisSetsCompleted,
      tubuhFoundTotal: this.tubuhMode.getTotalFound(),
      tubuhSetsCompleted: this.tubuhSetsCompleted,
      cariRoundIndex: this.cariMode.getRoundIndex(),
      cariSetsCompleted: this.cariSetsCompleted,
      kenalWarnaRoundIndex: this.kenalWarnaMode.getRoundIndex(),
      kenalWarnaSetsCompleted: this.kenalWarnaSetsCompleted,
      hitungRoundIndex: this.hitungMode.getRoundIndex(),
      hitungSetsCompleted: this.hitungSetsCompleted,
      tulisRoundIndex: this.tulisMode.getRoundIndex(),
      tulisSetsCompleted: this.tulisSetsCompleted,
      aktivitasRoundIndex: this.aktivitasMode.getRoundIndex(),
      aktivitasSetsCompleted: this.aktivitasSetsCompleted,
      ukuranRoundIndex: this.ukuranMode.getRoundIndex(),
      ukuranSetsCompleted: this.ukuranSetsCompleted,
      makanRoundIndex: this.makanMode.getRoundIndex(),
      makanSetsCompleted: this.makanSetsCompleted,
      bereskanRoundIndex: this.bereskanMode.getRoundIndex(),
      bereskanSetsCompleted: this.bereskanSetsCompleted,
      bayanganRoundIndex: this.bayanganMode.getRoundIndex(),
      bayanganSetsCompleted: this.bayanganSetsCompleted,
      rutinitasRoundIndex: this.rutinitasMode.getRoundIndex(),
      rutinitasSetsCompleted: this.rutinitasSetsCompleted,
      umpetRoundIndex: this.umpetMode.getRoundIndex(),
      umpetSetsCompleted: this.umpetSetsCompleted,
      hiburRoundIndex: this.hiburMode.getRoundIndex(),
      hiburSetsCompleted: this.hiburSetsCompleted,
      sopanRoundIndex: this.sopanMode.getRoundIndex(),
      sopanSetsCompleted: this.sopanSetsCompleted,
      ceritaStoriesCompleted: this.ceritaStoriesCompleted,
      childName: getChildName(),
      tubuhMaxParts: getTubuhMaxParts(),
      hitungMaxCount: getHitungMaxCount(),
      kioskMode: getKioskMode(),
      deviceSpeechEnabled: getDeviceSpeechEnabled(),
      nightMode: getNightMode(),
      favoriteGames: getFavoriteGames(),
      unlockedStickers: Array.from(this.unlockedStickers),
      openedStickers: Array.from(this.openedStickers),
    });
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      if (!this.paused) {
        this.update(dt);
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public sim(seconds: number): void {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0) {
      const dt = Math.min(step, remaining);
      this.audio.advanceSimTime(dt);
      this.update(dt);
      remaining -= dt;
    }
    this.render();
  }

  public pause(): void {
    this.paused = true;
  }

  public resume(): void {
    this.paused = false;
    this.lastTs = performance.now();
  }

  public getState(): GameStateSnapshot {
    const placedCount = this.slots.filter((s) => s.filled).length;
    const rasaState = this.rasaMode.getState();
    const ayoState = this.ayoMode.getState();
    const suaraState = this.suaraMode.getState();
    const musikState = this.musikMode.getState();
    const warnaState = this.warnaMode.getState();
    const kenalWarnaState = this.kenalWarnaMode.getState();
    const garisState = this.garisMode.getState();
    const gambarState = this.gambarMode.getState();
    const tubuhState = this.tubuhMode.getState();
    const cariState = this.cariMode.getState();
    const hitungState = this.hitungMode.getState();
    const tulisState = this.tulisMode.getState();
    const aktivitasState = this.aktivitasMode.getState();
    const ukuranState = this.ukuranMode.getState();
    const makanState = this.makanMode.getState();
    const bereskanState = this.bereskanMode.getState();
    const bayanganState = this.bayanganMode.getState();
    const rutinitasState = this.rutinitasMode.getState();
    const umpetState = this.umpetMode.getState();
    const hiburState = this.hiburMode.getState();
    const sopanState = this.sopanMode.getState();
    const ceritaState = this.ceritaMode.getState();
    const stempelState = this.stempelMode.getState();
    const tidurState = this.tidurMode.getState();
    return {
      screen: this.phase === 'title' ? 'title' : 'playing',
      activeGame: this.activeGame,
      phase: this.phase,
      score: this.score,
      stars: this.stars,
      lives: 3,
      childName: getChildName(),
      tubuhMaxParts: getTubuhMaxParts(),
      hitungMaxCount: getHitungMaxCount(),
      kioskMode: getKioskMode(),
      deviceSpeechEnabled: getDeviceSpeechEnabled(),
      nightMode: getNightMode(),
      favorites: getFavoriteGames(),
      unlockedStickers: this.getUnlockedStickers(),
      unopenedStickers: this.getUnopenedStickers(),
      trophyGalleryOpen: this.trophyGallery?.isOpen() ?? false,
      giftStageOpen: this.trophyGallery?.isGiftStageOpen() ?? false,
      boardIndex: this.boardIndex,
      boardTheme: this.currentBoard.theme || 'classic',
      placedCount,
      totalCount: this.slots.length,
      hintActive:
        this.activeGame === 'rasa'
          ? rasaState.hintActive
          : this.activeGame === 'ayo' ||
            this.activeGame === 'garis' ||
            this.activeGame === 'musik' ||
            this.activeGame === 'warna' ||
            this.activeGame === 'gambar' ||
            this.activeGame === 'stempel' ||
            this.activeGame === 'tulis' ||
            this.activeGame === 'cerita' ||
            this.activeGame === 'tidur'
          ? false
          : this.activeGame === 'suara'
          ? suaraState.hintActive
          : this.activeGame === 'tubuh'
          ? tubuhState.hintActive
          : this.activeGame === 'cari'
          ? cariState.hintActive
          : this.activeGame === 'kenal_warna'
          ? kenalWarnaState.hintActive
          : this.activeGame === 'hitung'
          ? hitungState.hintActive
          : this.activeGame === 'aktivitas'
          ? aktivitasState.hintActive
          : this.activeGame === 'ukuran'
          ? ukuranState.hintActive
          : this.activeGame === 'makan'
          ? makanState.hintActive
          : this.activeGame === 'bereskan'
          ? bereskanState.hintActive
          : this.activeGame === 'bayangan'
          ? bayanganState.hintActive
          : this.activeGame === 'rutinitas'
          ? rutinitasState.hintActive
          : this.activeGame === 'umpet'
          ? umpetState.hintActive
          : this.activeGame === 'hibur'
          ? hiburState.hintActive
          : this.activeGame === 'sopan'
          ? sopanState.hintActive
          : this.hintActive,
      muted: this.audio.isMuted(),
      bgmTrack: this.audio.getActiveBgmTrack(),
      rasa: rasaState,
      ayo: ayoState,
      suara: suaraState,
      musik: musikState,
      warna: warnaState,
      kenalWarna: kenalWarnaState,
      garis: garisState,
      gambar: gambarState,
      tubuh: tubuhState,
      cari: cariState,
      hitung: hitungState,
      tulis: tulisState,
      aktivitas: aktivitasState,
      ukuran: ukuranState,
      makan: makanState,
      bereskan: bereskanState,
      bayangan: bayanganState,
      rutinitas: rutinitasState,
      umpet: umpetState,
      hibur: hiburState,
      sopan: sopanState,
      cerita: ceritaState,
      stempel: stempelState,
      tidur: tidurState,
      player: {
        x: Math.round(this.pointerX),
        y: Math.round(this.pointerY),
        dragging: this.activePiece !== null,
        activeShape: this.activePiece ? this.activePiece.kind : null,
      },
    };
  }

  private announceCurrentBoard(duration = 2.8): void {
    const voiceKey = this.currentBoard.introVoiceKey || 'vo_intro';
    const text = this.currentBoard.introText || 'Ayo pasang bentuknya!';
    this.showBubble(text, duration);
    this.audio.playVoice(voiceKey, text);
  }

  private resetCelebrationTimers(): void {
    this.celebrateTimer = 0;
    this.celebrateSpeechDoneElapsed = 0;
    this.celebrateHasSpoken = false;
    this.nextBtnAlpha = 0;
  }

  private clearAllModePending(targetContext: 'menu' | ActiveGame): void {
    this.trophyGallery?.closeGallery();
    this.mainMenu.setVisible(false);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.add('in-game');
      document.body.classList.add('in-game');
      const active = document.activeElement as HTMLElement | null;
      if (active && typeof active.blur === 'function') {
        active.blur();
      }
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
    if (typeof window !== 'undefined' && (window.scrollX !== 0 || window.scrollY !== 0)) {
      window.scrollTo(0, 0);
    }
    this.activePointerId = null;
    this.activePiece = null;
    this.isSlideGrabbing = false;
    this.homeHoldPointerId = null;
    this.homeHoldElapsed = 0;
    this.suaraMode.clearPending();
    this.musikMode.clearPending();
    this.warnaMode.clearPending();
    this.kenalWarnaMode.clearPending();
    this.garisMode.clearPending();
    this.gambarMode.clearPending();
    this.stempelMode.clearPending();
    this.tubuhMode.clearPending();
    this.cariMode.clearPending();
    this.hitungMode.clearPending();
    this.tulisMode.clearPending();
    this.aktivitasMode.clearPending();
    this.ukuranMode.clearPending();
    this.makanMode.clearPending();
    this.bereskanMode.clearPending();
    this.bayanganMode.clearPending();
    this.rutinitasMode.clearPending();
    this.umpetMode.clearPending();
    this.hiburMode.clearPending();
    this.sopanMode.clearPending();
    this.ceritaMode.clearPending();
    this.tidurMode.clearPending();
    this.audio.setBgmForContext(targetContext);
    this.resetCelebrationTimers();
  }

  public startGame(): void {
    this.startBentuk();
  }

  public startBentuk(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('bentuk');
    this.activeGame = 'bentuk';
    this.phase = 'playing';
    this.boardIndex = 0;
    this.loadBoard(0);
    this.announceCurrentBoard(2.8);
  }

  public startRasa(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('rasa');
    this.activeGame = 'rasa';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.rasaMode.loadRound(0, true);
  }

  public startAyo(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('ayo');
    this.activeGame = 'ayo';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.ayoMode.loadRound(0, true);
  }

  public startSuara(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('suara');
    this.activeGame = 'suara';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.suaraMode.loadRound(0, true);
  }

  public startMusik(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('musik');
    this.activeGame = 'musik';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.musikMode.startSession(true);
  }

  public playMusikInstrument(kind: MusikInstrumentKind): void {
    if (this.activeGame !== 'musik') {
      this.startMusik();
    }
    this.musikMode.triggerInstrument(kind);
  }

  public toggleMusikBeat(): void {
    if (this.activeGame !== 'musik') {
      this.startMusik();
    }
    this.musikMode.toggleBeat();
  }

  public startGaris(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('garis');
    this.activeGame = 'garis';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.garisMode.loadRound(0, true);
  }

  public startTubuh(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('tubuh');
    this.activeGame = 'tubuh';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.tubuhMode.startSession(true);
  }

  public startCari(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('cari');
    this.activeGame = 'cari';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.cariMode.loadRound(0, true);
  }

  public startHitung(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('hitung');
    this.activeGame = 'hitung';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.hitungMode.startSession(true);
  }

  public startAktivitas(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('aktivitas');
    this.activeGame = 'aktivitas';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.aktivitasMode.loadRound(0, true);
  }

  public startUkuran(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('ukuran');
    this.activeGame = 'ukuran';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.ukuranMode.loadRound(0, true);
  }

  public startMakan(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('makan');
    this.activeGame = 'makan';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.makanMode.loadRound(0, true);
  }

  public startBereskan(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('bereskan');
    this.activeGame = 'bereskan';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.bereskanMode.loadRound(0, true);
  }

  public startBayangan(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('bayangan');
    this.activeGame = 'bayangan';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.bayanganMode.loadRound(0, true);
  }

  public startRutinitas(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('rutinitas');
    this.activeGame = 'rutinitas';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.rutinitasMode.loadRound(0, true);
  }

  public startUmpet(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('umpet');
    this.activeGame = 'umpet';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.umpetMode.openModeSelect(true);
  }

  public setUmpetMode(mode: UmpetPlayMode): void {
    this.audio.unlockAndStart();
    this.clearAllModePending('umpet');
    this.activeGame = 'umpet';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.umpetMode.selectMode(mode, 0, true);
  }

  public startHibur(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('hibur');
    this.activeGame = 'hibur';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.hiburMode.loadRound(0, true);
  }

  public startSopan(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('sopan');
    this.activeGame = 'sopan';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.sopanMode.loadRound(0, true);
  }

  public startCerita(speakPrompt = true): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('cerita');
    this.activeGame = 'cerita';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.ceritaMode.startSession(speakPrompt);
  }

  public selectCeritaStory(storyId: CeritaStoryId): void {
    if (this.phase !== 'playing' || this.activeGame !== 'cerita') {
      this.startCerita(false);
    }
    this.ceritaMode.selectStory(storyId, true);
  }

  public goToCeritaPage(pageIndex: number): void {
    if (this.phase !== 'playing' || this.activeGame !== 'cerita') {
      this.startCerita();
    }
    this.ceritaMode.loadPage(pageIndex, true);
  }

  public startTidur(): void {
    this.audio.unlockAndStart();
    this.audio.stopVoice();
    this.clearAllModePending('tidur');
    this.activeGame = 'tidur';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.tidurMode.startSession();
  }

  public setTidurSoundMode(mode: TidurSoundMode): void {
    if (this.phase !== 'playing' || this.activeGame !== 'tidur') {
      this.startTidur();
    }
    this.tidurMode.setSoundMode(mode);
  }

  public setTidurTimer(minutes: TidurTimerPreset): void {
    if (this.phase !== 'playing' || this.activeGame !== 'tidur') {
      this.startTidur();
    }
    this.tidurMode.setTimerMinutes(minutes);
  }

  public startWarna(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('warna');
    this.activeGame = 'warna';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.warnaMode.startSession(true);
  }

  public startKenalWarna(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('kenal_warna');
    this.activeGame = 'kenal_warna';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.kenalWarnaMode.loadRound(0, true);
  }

  public startGambar(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('gambar');
    this.activeGame = 'gambar';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.gambarMode.startSession(true);
  }

  public startStempel(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('stempel');
    this.activeGame = 'stempel';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.stempelMode.startSession(true);
  }

  public startTulis(): void {
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('tulis');
    this.activeGame = 'tulis';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.tulisMode.loadRound(0, true);
  }

  public goHome(): void {
    this.audio.stopVoice();
    this.audio.playSfx('sfx_click');
    this.clearAllModePending('menu');
    this.homeHoldPointerId = null;
    this.homeHoldElapsed = 0;
    this.homeHoldHintTimer = 0;
    this.phase = 'title';
    this.activePiece = null;
    this.activePointerId = null;
    this.isSlideGrabbing = false;
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('in-game');
      document.body.classList.remove('in-game');
    }
    this.mainMenu.setVisible(true);
    this.mainMenu.refreshHeader();
  }

  public nextBoard(): void {
    this.audio.unlockAndStart();
    this.audio.stopVoice();
    this.audio.playSfx('sfx_click');
    this.resetCelebrationTimers();
    if (this.activeGame === 'rasa') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.rasaMode.nextRound();
      return;
    }
    if (this.activeGame === 'ayo') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.ayoMode.nextRound();
      return;
    }
    if (this.activeGame === 'suara') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.suaraMode.nextRound();
      return;
    }
    if (this.activeGame === 'musik') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.audio.setBgmDucking(true);
      return;
    }
    if (
      this.activeGame === 'warna' ||
      this.activeGame === 'gambar' ||
      this.activeGame === 'stempel'
    ) {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      return;
    }
    if (this.activeGame === 'garis') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.garisMode.nextRound();
      return;
    }
    if (this.activeGame === 'tubuh') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.tubuhMode.continueAfterCelebration();
      return;
    }
    if (this.activeGame === 'cari') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.cariMode.nextRound();
      return;
    }
    if (this.activeGame === 'kenal_warna') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.kenalWarnaMode.nextRound();
      return;
    }
    if (this.activeGame === 'hitung') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.hitungMode.continueAfterCelebration();
      return;
    }
    if (this.activeGame === 'tulis') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.tulisMode.continueAfterCelebration();
      return;
    }
    if (this.activeGame === 'aktivitas') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.aktivitasMode.nextRound();
      return;
    }
    if (this.activeGame === 'ukuran') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.ukuranMode.nextRound();
      return;
    }
    if (this.activeGame === 'makan') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.makanMode.nextRound();
      return;
    }
    if (this.activeGame === 'bereskan') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.bereskanMode.nextRound();
      return;
    }
    if (this.activeGame === 'bayangan') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.bayanganMode.nextRound();
      return;
    }
    if (this.activeGame === 'rutinitas') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.rutinitasMode.nextRound();
      return;
    }
    if (this.activeGame === 'umpet') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.umpetMode.nextRound();
      return;
    }
    if (this.activeGame === 'hibur') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.hiburMode.nextRound();
      return;
    }
    if (this.activeGame === 'sopan') {
      this.phase = 'playing';
      this.particles = [];
      this.celebrationStars = [];
      this.sopanMode.nextRound();
      return;
    }
    this.boardIndex += 1;
    this.phase = 'playing';
    this.loadBoard(this.boardIndex);
    this.announceCurrentBoard(3.2);
  }

  public goToBoard(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('bentuk');
    this.activeGame = 'bentuk';
    this.boardIndex = safeIndex;
    this.phase = 'playing';
    this.loadBoard(safeIndex);
    this.announceCurrentBoard(3.2);
  }

  public goToRasaRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('rasa');
    this.activeGame = 'rasa';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.rasaMode.loadRound(safeIndex, true);
  }

  public goToAyoRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('ayo');
    this.activeGame = 'ayo';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.ayoMode.loadRound(safeIndex, true);
  }

  public goToSuaraRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('suara');
    this.activeGame = 'suara';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.suaraMode.loadRound(safeIndex, true);
  }

  public goToGarisRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('garis');
    this.activeGame = 'garis';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.garisMode.loadRound(safeIndex, true);
  }

  public goToCariRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('cari');
    this.activeGame = 'cari';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.cariMode.loadRound(safeIndex, true);
  }

  public goToKenalWarnaRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('kenal_warna');
    this.activeGame = 'kenal_warna';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.kenalWarnaMode.loadRound(safeIndex, true);
  }

  public goToHitungRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('hitung');
    this.activeGame = 'hitung';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.hitungMode.loadRound(safeIndex, true);
  }

  public goToAktivitasRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('aktivitas');
    this.activeGame = 'aktivitas';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.aktivitasMode.loadRound(safeIndex, true);
  }

  public goToUkuranRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('ukuran');
    this.activeGame = 'ukuran';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.ukuranMode.loadRound(safeIndex, true);
  }

  public goToMakanRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('makan');
    this.activeGame = 'makan';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.makanMode.loadRound(safeIndex, true);
  }

  public goToBereskanRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('bereskan');
    this.activeGame = 'bereskan';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.bereskanMode.loadRound(safeIndex, true);
  }

  public goToBayanganRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('bayangan');
    this.activeGame = 'bayangan';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.bayanganMode.loadRound(safeIndex, true);
  }

  public goToRutinitasRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('rutinitas');
    this.activeGame = 'rutinitas';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.rutinitasMode.loadRound(safeIndex, true);
  }

  public goToUmpetRound(index: number, mode?: UmpetPlayMode): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('umpet');
    this.activeGame = 'umpet';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    if (mode) {
      this.umpetMode.selectMode(mode, safeIndex, true);
    } else {
      this.umpetMode.loadRound(safeIndex, true);
    }
  }

  public goToHiburRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('hibur');
    this.activeGame = 'hibur';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.hiburMode.loadRound(safeIndex, true);
  }

  public goToSopanRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('sopan');
    this.activeGame = 'sopan';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.sopanMode.loadRound(safeIndex, true);
  }

  public goToTulisRound(index: number): void {
    const safeIndex = Math.max(0, Math.floor(index));
    this.clearAllModePending('tulis');
    this.activeGame = 'tulis';
    this.phase = 'playing';
    this.particles = [];
    this.celebrationStars = [];
    this.tulisMode.loadRound(safeIndex, true);
  }

  public toggleMute(): void {
    this.audio.unlockAndStart();
    const muted = this.audio.toggleMute();
    this.tidurMode.syncMuteState();
    this.mainMenu.refreshHeader();
    if (!muted) {
      if (this.activeGame !== 'tidur') {
        this.audio.playSfx('sfx_click');
      }
      if (this.phase === 'title' && !this.hasPlayedMenuWelcome) {
        this.hasPlayedMenuWelcome = true;
        this.audio.playVoice(
          'vo_menu_welcome',
          'Halo! Selamat datang di Tepuk dan Tarik! Ayo main bersama Tarsi!'
        );
      }
    }
  }

  private showBubble(text: string, duration = 2.2): void {
    this.bubbleText = text;
    this.bubbleTimer = duration;
  }

  private syncCanvasViewportIfNeeded(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || window.innerWidth || 1280));
    const h = Math.max(240, Math.round(rect.height || window.innerHeight || 720));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (
      !this.layout ||
      Math.abs(w - this.layout.width) >= 2 ||
      Math.abs(h - this.layout.height) >= 2 ||
      dpr !== this.dpr
    ) {
      this.handleResize();
    }
  }

  private handleResize(force = false): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || window.innerWidth || 1280));
    const h = Math.max(240, Math.round(rect.height || window.innerHeight || 720));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelW = Math.round(w * dpr);
    const pixelH = Math.round(h * dpr);

    const insets = this.getSafeAreaInsets();
    if (
      !force &&
      this.layout &&
      this.layout.width === w &&
      this.layout.height === h &&
      this.layout.safeTop === (h < 450 || w < 520 ? 12 : 18) + insets.top &&
      this.layout.safeRight === (h < 450 || w < 520 ? 14 : 24) + insets.right &&
      this.layout.safeBottom === insets.bottom &&
      this.layout.safeLeft === insets.left &&
      this.dpr === dpr &&
      this.canvas.width === pixelW &&
      this.canvas.height === pixelH
    ) {
      return;
    }

    this.dpr = dpr;

    let didResizeBuffer = false;
    if (this.canvas.width !== pixelW) {
      this.canvas.width = pixelW;
      didResizeBuffer = true;
    }
    if (this.canvas.height !== pixelH) {
      this.canvas.height = pixelH;
      didResizeBuffer = true;
    }

    this.layout = this.computeLayout(w, h);
    this.titleScrollY = Math.max(0, Math.min(this.layout.titleMaxScrollY, this.titleScrollY));
    if (this.slots.length > 0) {
      this.repositionBoardEntities();
    }
    this.syncModeLayouts();

    if (didResizeBuffer && this.rafId !== null && !this.isRendering) {
      this.render();
    }
  }

  private syncModeLayouts(): void {
    const w = this.layout.width;
    const h = this.layout.height;
    const isPortrait = this.layout.isPortrait;
    const isCompactPhone = this.layout.isCompactPhone;
    const hudBottom = this.layout.hudBottom;

    this.rasaMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.ayoMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.suaraMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.musikMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.warnaMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.kenalWarnaMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.garisMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.gambarMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.stempelMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.tubuhMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.cariMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.hitungMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.tulisMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.aktivitasMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.ukuranMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.makanMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.bereskanMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.bayanganMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.rutinitasMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.umpetMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.hiburMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.sopanMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.ceritaMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
    this.tidurMode.resize(w, h, isPortrait, isCompactPhone, hudBottom);
  }

  private getSafeAreaInsets(): { top: number; right: number; bottom: number; left: number } {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return { top: 0, right: 0, bottom: 0, left: 0 };
    }
    try {
      const style = window.getComputedStyle(document.documentElement);
      const parsePx = (val: string): number => {
        const n = parseFloat(val);
        return Number.isFinite(n) && n > 0 ? Math.min(64, Math.round(n)) : 0;
      };
      return {
        top: parsePx(style.getPropertyValue('--sat')),
        right: parsePx(style.getPropertyValue('--sar')),
        bottom: parsePx(style.getPropertyValue('--sab')),
        left: parsePx(style.getPropertyValue('--sal')),
      };
    } catch {
      return { top: 0, right: 0, bottom: 0, left: 0 };
    }
  }

  private computeLayout(w: number, h: number): LayoutMetrics {
    const isPortrait = h > w * 1.05;
    const isCompactPhone = h < 450 || w < 520;
    const insets = this.getSafeAreaInsets();
    const safeTop = (isCompactPhone ? 12 : 18) + insets.top;
    const safeRight = (isCompactPhone ? 14 : 24) + insets.right;
    const safeLeft = insets.left;
    const safeBottom = insets.bottom;
    const safeSide = Math.max(safeRight, (isCompactPhone ? 14 : 24) + safeLeft);
    const btnSize = isCompactPhone ? 46 : 54;

    const kiosk = getKioskMode();
    const muteBtn: Rect = {
      x: w - safeRight - btnSize,
      y: safeTop,
      w: btnSize,
      h: btnSize,
    };
    const homeBtn: Rect = {
      x: kiosk ? w - safeRight - btnSize : muteBtn.x - btnSize - 10,
      y: safeTop,
      w: btnSize,
      h: btnSize,
    };
    const miniSettingsBtn: Rect = {
      x: homeBtn.x - btnSize - 10,
      y: safeTop,
      w: btnSize,
      h: btnSize,
    };

    // Parent Settings / Child Name pill button on Title Screen (left of muteBtn)
    const nameLabel = isCompactPhone ? getChildName() : `Nama: ${getChildName()}`;
    const settingsW = Math.min(
      isCompactPhone ? 132 : 210,
      Math.max(isCompactPhone ? 96 : 142, nameLabel.length * (isCompactPhone ? 8.5 : 10) + 52)
    );
    const settingsBtn: Rect = {
      x: muteBtn.x - settingsW - 10,
      y: safeTop,
      w: settingsW,
      h: btnSize,
    };

    const hudBottom = safeTop + btnSize + (isCompactPhone ? 6 : 12);

    let boardRect: Rect;
    let trayRect: Rect;
    let mascotX: number;
    let mascotY: number;
    let mascotSize: number;

    if (isPortrait) {
      // Reserve a dedicated companion row between HUD and board so Tarsi & speech bubble never overlap HUD or board
      const mascotRowH = Math.min(76, Math.max(60, Math.round(h * 0.085)));
      const boardTop = hudBottom + mascotRowH + 6;
      const bottomMargin = Math.max(18, safeBottom + 12);
      const availH = Math.max(260, h - boardTop - bottomMargin);
      const trayH = Math.min(180, Math.max(118, availH * 0.30));
      const boardH = Math.max(190, availH - trayH - 14);
      const boardW = Math.min(w - safeSide * 2, 540);
      const bx = (w - boardW) / 2;

      boardRect = { x: bx, y: boardTop, w: boardW, h: boardH };
      trayRect = {
        x: bx,
        y: boardRect.y + boardRect.h + 14,
        w: boardW,
        h: trayH,
      };
      mascotSize = Math.min(74, mascotRowH * 0.96);
      mascotX = bx + boardW - mascotSize * 0.52;
      mascotY = hudBottom + mascotRowH * 0.52;
    } else {
      // Landscape (desktop, editor pane, landscape phone)
      const mascotColW = Math.min(240, Math.max(130, w * 0.21));
      const contentW = Math.min(860, w - mascotColW - safeSide * 2.2);
      const totalGroupW = contentW + mascotColW;
      const startX = Math.max(safeSide, (w - totalGroupW) / 2);

      const bottomMargin = Math.max(isCompactPhone ? 12 : 22, safeBottom + 8);
      const availH = h - hudBottom - bottomMargin;
      const gap = isCompactPhone ? 10 : 18;
      const trayH = Math.min(168, Math.max(92, availH * 0.33));
      const boardH = Math.max(144, availH - trayH - gap);

      boardRect = {
        x: startX,
        y: hudBottom,
        w: contentW,
        h: boardH,
      };
      trayRect = {
        x: startX,
        y: boardRect.y + boardRect.h + gap,
        w: contentW,
        h: trayH,
      };

      mascotSize = Math.min(270, Math.max(124, Math.min(mascotColW * 0.98, availH * 0.58)));
      mascotX = boardRect.x + boardRect.w + mascotColW * 0.54;
      mascotY = trayRect.y + trayRect.h - mascotSize * 0.42;
    }

    const pieceCount = Math.max(2, this.currentBoard.pieces.length);
    const maxWPerPiece = (trayRect.w - 36) / pieceCount;
    const pieceSize = Math.min(
      118,
      Math.max(58, Math.min(maxWPerPiece * 0.72, trayRect.h * 0.66, boardRect.h * 0.44))
    );

    // Game Picker Cards (14 balanced toddler-friendly cards, scrollable vertically when needed)
    let bentukCard: Rect;
    let rasaCard: Rect;
    let ayoCard: Rect;
    let suaraCard: Rect;
    let musikCard: Rect;
    let warnaCard: Rect;
    let kenalWarnaCard: Rect;
    let garisCard: Rect;
    let gambarCard: Rect;
    let tubuhCard: Rect;
    let cariCard: Rect;
    let hitungCard: Rect;
    let tulisCard: Rect;
    let aktivitasCard: Rect;
    let titleGridTop = 120;
    let titleMaxScrollY = 0;

    if (isPortrait) {
      // Portrait: 2 columns x 7 rows (14 balanced cards), scrollable cleanly
      const headerBottom = Math.max(hudBottom + 66, h * 0.168);
      titleGridTop = headerBottom;
      const bottomPad = 18;
      const availH = Math.max(200, h - headerBottom - bottomPad);
      const gapX = 10;
      const gapY = 10;
      const cardW = Math.min(220, (w - safeSide * 2 - gapX) / 2);
      const cardH = Math.min(148, Math.max(122, cardW * 0.78));
      const totalW = cardW * 2 + gapX;
      const totalH = cardH * 7 + gapY * 6;
      const startX = (w - totalW) / 2;
      const startY = headerBottom + 6;
      titleMaxScrollY = Math.max(0, totalH + 12 - availH);

      const gridRect = (col: number, row: number): Rect => ({
        x: startX + col * (cardW + gapX),
        y: startY + row * (cardH + gapY),
        w: cardW,
        h: cardH,
      });

      // Ordered easiest -> hardest (14 games):
      // 1. Suara, 2. Musik, 3. Mewarnai, 4. Warna, 5. Cari, 6. Tubuh, 7. Ayo,
      // 8. Aktivitas, 9. Garis, 10. Gambar, 11. Bentuk, 12. Hitung, 13. Tulis, 14. Emosi
      suaraCard = gridRect(0, 0);
      musikCard = gridRect(1, 0);
      warnaCard = gridRect(0, 1);
      kenalWarnaCard = gridRect(1, 1);
      cariCard = gridRect(0, 2);
      tubuhCard = gridRect(1, 2);
      ayoCard = gridRect(0, 3);
      aktivitasCard = gridRect(1, 3);
      garisCard = gridRect(0, 4);
      gambarCard = gridRect(1, 4);
      bentukCard = gridRect(0, 5);
      hitungCard = gridRect(1, 5);
      tulisCard = gridRect(0, 6);
      rasaCard = gridRect(1, 6);
    } else {
      // Landscape (desktop, editor pane, 844x390 phone): 5 + 5 + 4 centered cards
      const headerBottom = isCompactPhone ? Math.max(82, h * 0.215) : Math.max(112, h * 0.178);
      titleGridTop = headerBottom;
      const bottomPad = isCompactPhone ? 12 : 16;
      const availH = Math.max(180, h - headerBottom - bottomPad);
      const gapX = isCompactPhone ? 8 : Math.min(16, w * 0.013);
      const gapY = isCompactPhone ? 10 : Math.min(12, h * 0.017);
      // Keep cards chunky (>= 114px tall on compact phone, >= 154px on desktop); scroll cleanly if 3 rows exceed availH
      const minCardH = isCompactPhone ? 114 : 154;
      const fit3CardH = (availH - gapY * 2) / 3;
      const cardH = Math.min(206, Math.max(minCardH, fit3CardH));
      const maxW = Math.min(234, (w - safeSide * 2 - gapX * 4) / 5);
      const cardW = Math.min(maxW, isCompactPhone ? maxW : Math.max(maxW * 0.92, cardH * 1.15));
      const row5W = cardW * 5 + gapX * 4;
      const row4W = cardW * 4 + gapX * 3;
      const row5StartX = (w - row5W) / 2;
      const row4StartX = (w - row4W) / 2;
      const totalH = cardH * 3 + gapY * 2;
      const startY =
        totalH <= availH
          ? headerBottom + (availH - totalH) / 2
          : headerBottom + 6;
      titleMaxScrollY = Math.max(0, totalH + 6 - availH);

      const rowRect = (row: number, col: number, countInRow = 5): Rect => ({
        x: (countInRow === 4 ? row4StartX : row5StartX) + col * (cardW + gapX),
        y: startY + row * (cardH + gapY),
        w: cardW,
        h: cardH,
      });

      // Ordered easiest -> hardest (14 games):
      suaraCard = rowRect(0, 0);
      musikCard = rowRect(0, 1);
      warnaCard = rowRect(0, 2);
      kenalWarnaCard = rowRect(0, 3);
      cariCard = rowRect(0, 4);

      tubuhCard = rowRect(1, 0);
      ayoCard = rowRect(1, 1);
      aktivitasCard = rowRect(1, 2);
      garisCard = rowRect(1, 3);
      gambarCard = rowRect(1, 4);

      bentukCard = rowRect(2, 0, 4);
      hitungCard = rowRect(2, 1, 4);
      tulisCard = rowRect(2, 2, 4);
      rasaCard = rowRect(2, 3, 4);
    }

    const nextW = Math.min(270, Math.max(200, w * 0.30));
    const nextH = isCompactPhone ? 58 : 72;
    const nextBtn: Rect = {
      x: (w - nextW) / 2,
      y: h - nextH - Math.max(isCompactPhone ? 16 : 28, safeBottom + 12),
      w: nextW,
      h: nextH,
    };

    return {
      width: w,
      height: h,
      isPortrait,
      isCompactPhone,
      safeTop,
      safeRight,
      safeBottom,
      safeLeft,
      hudBottom,
      boardRect,
      trayRect,
      mascotX,
      mascotY,
      mascotSize,
      pieceSize,
      muteBtn,
      homeBtn,
      miniSettingsBtn,
      settingsBtn,
      titleGridTop,
      titleMaxScrollY,
      bentukCard,
      rasaCard,
      ayoCard,
      suaraCard,
      musikCard,
      warnaCard,
      kenalWarnaCard,
      garisCard,
      gambarCard,
      tubuhCard,
      cariCard,
      hitungCard,
      tulisCard,
      aktivitasCard,
      nextBtn,
    };
  }

  private hasMiniGameSettings(): boolean {
    return (
      this.phase === 'playing' &&
      !getKioskMode() &&
      (this.activeGame === 'tubuh' || this.activeGame === 'hitung')
    );
  }

  private loadBoard(index: number): void {
    this.currentBoard = getBoardConfig(index);
    this.layout = this.computeLayout(this.layout.width, this.layout.height);
    this.slots = [];
    this.pieces = [];
    this.particles = [];
    this.celebrationStars = [];
    this.activePiece = null;
    this.activePointerId = null;
    this.isSlideGrabbing = false;
    this.idleTimer = 0;
    this.hintActive = false;
    this.hintPieceId = null;
    this.hintSlotId = null;
    this.hasMadeFirstMove = false;
    this.celebrateTimer = 0;
    this.nextBtnAlpha = 0;

    const specs = this.currentBoard.pieces;
    specs.forEach((spec, i) => {
      const color = SHAPE_COLORS[spec.colorKey] || SHAPE_COLORS.coral;
      this.slots.push({
        id: `slot_${i}_${spec.kind}`,
        kind: spec.kind,
        color,
        silhouetteMode: this.currentBoard.silhouetteMode,
        x: 0,
        y: 0,
        size: this.layout.pieceSize,
        filled: false,
        snapAnimT: 0,
        nearGlow: 0,
      });
    });

    // Deterministic shuffled tray order so pieces aren't always directly beneath their matching hole
    const order = specs.map((_, i) => i);
    if (order.length === 2) {
      order.reverse();
    } else {
      const shift = (index + 1) % order.length || 1;
      const rotated = [...order.slice(shift), ...order.slice(0, shift)];
      order.splice(0, order.length, ...rotated);
    }

    order.forEach((origIdx, trayIdx) => {
      const spec = specs[origIdx];
      const color = SHAPE_COLORS[spec.colorKey] || SHAPE_COLORS.coral;
      this.pieces.push({
        id: `piece_${trayIdx}_${spec.kind}`,
        kind: spec.kind,
        color,
        trayX: 0,
        trayY: 0,
        x: 0,
        y: 0,
        startX: 0,
        startY: 0,
        returnT: 0,
        size: this.layout.pieceSize,
        scale: 1,
        rotation: 0,
        state: 'tray',
        wobbleT: 0,
        snapBounceT: 0,
        placedSlotId: null,
      });
    });

    this.repositionBoardEntities();
  }

  private repositionBoardEntities(): void {
    const { boardRect, trayRect, pieceSize } = this.layout;
    const count = this.slots.length;

    // Arrange silhouette target slots inside boardRect (1 row for <=3, 2 rows for 4-5)
    if (count <= 3) {
      const stepX = boardRect.w / (count + 1);
      const cy = boardRect.y + boardRect.h * 0.52;
      this.slots.forEach((slot, i) => {
        slot.x = boardRect.x + stepX * (i + 1);
        slot.y = cy;
        slot.size = pieceSize;
      });
    } else {
      const topCount = Math.ceil(count / 2);
      const botCount = count - topCount;
      const topY = boardRect.y + boardRect.h * 0.30;
      const botY = boardRect.y + boardRect.h * 0.72;
      this.slots.forEach((slot, i) => {
        if (i < topCount) {
          const stepX = boardRect.w / (topCount + 1);
          slot.x = boardRect.x + stepX * (i + 1);
          slot.y = topY;
        } else {
          const bi = i - topCount;
          const stepX = boardRect.w / (botCount + 1);
          slot.x = boardRect.x + stepX * (bi + 1);
          slot.y = botY;
        }
        slot.size = pieceSize;
      });
    }

    // Arrange tray pieces evenly along trayRect
    const trayStepX = trayRect.w / (this.pieces.length + 1);
    const trayCy = trayRect.y + trayRect.h * 0.52;
    this.pieces.forEach((piece, i) => {
      piece.trayX = trayRect.x + trayStepX * (i + 1);
      piece.trayY = trayCy;
      piece.size = pieceSize;
      if (piece.state === 'tray') {
        piece.x = piece.trayX;
        piece.y = piece.trayY;
      } else if (piece.state === 'placed' && piece.placedSlotId) {
        const slot = this.slots.find((s) => s.id === piece.placedSlotId);
        if (slot) {
          piece.x = slot.x;
          piece.y = slot.y;
        }
      }
    });
  }

  private getCanvasPoint(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? this.layout.width / rect.width : 1;
    const scaleY = rect.height > 0 ? this.layout.height / rect.height : 1;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  private findGrabCandidate(x: number, y: number): TrayPiece | null {
    let best: TrayPiece | null = null;
    let bestDist = Infinity;
    for (const p of this.pieces) {
      if (p.state !== 'tray' && p.state !== 'returning') continue;
      const grabRadius = p.size * 0.62 + 24;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d <= grabRadius && d < bestDist) {
        best = p;
        bestDist = d;
      }
    }
    return best;
  }

  private grabPiece(piece: TrayPiece, pointerId: number, x: number, y: number, isTouch: boolean): void {
    this.activePointerId = pointerId;
    this.activePiece = piece;
    this.isSlideGrabbing = false;
    piece.state = 'dragging';
    piece.wobbleT = 0;
    piece.returnT = 0;
    this.dragOffsetY = isTouch ? -20 : 0;
    piece.x = x;
    piece.y = y + this.dragOffsetY;

    // Bring grabbed piece to top of draw order
    const idx = this.pieces.indexOf(piece);
    if (idx >= 0) {
      this.pieces.splice(idx, 1);
      this.pieces.push(piece);
    }

    this.hasMadeFirstMove = true;
    this.resetIdleHint();
    this.mascotExcitedT = 0.6;

    const def = SHAPE_DEFS[piece.kind];
    this.audio.playSfx('sfx_pickup');
    this.audio.playVoice(def.pickVoiceKey, def.pickText);
    this.showBubble(def.pickText, 2.2);
  }

  private onWheel(e: WheelEvent): void {
    if (this.settingsOpen) return;
    if (this.phase !== 'title') {
      e.preventDefault();
      return;
    }
    if (this.layout.titleMaxScrollY <= 0) return;
    e.preventDefault();
    this.titleScrollY = Math.max(
      0,
      Math.min(this.layout.titleMaxScrollY, this.titleScrollY + e.deltaY * 0.85)
    );
  }

  private getTitleCardEntries(): Array<{ rect: Rect; start: () => void }> {
    return [
      { rect: this.layout.suaraCard, start: () => this.startSuara() },
      { rect: this.layout.musikCard, start: () => this.startMusik() },
      { rect: this.layout.warnaCard, start: () => this.startWarna() },
      { rect: this.layout.kenalWarnaCard, start: () => this.startKenalWarna() },
      { rect: this.layout.cariCard, start: () => this.startCari() },
      { rect: this.layout.tubuhCard, start: () => this.startTubuh() },
      { rect: this.layout.ayoCard, start: () => this.startAyo() },
      { rect: this.layout.aktivitasCard, start: () => this.startAktivitas() },
      { rect: this.layout.garisCard, start: () => this.startGaris() },
      { rect: this.layout.gambarCard, start: () => this.startGambar() },
      { rect: this.layout.bentukCard, start: () => this.startBentuk() },
      { rect: this.layout.hitungCard, start: () => this.startHitung() },
      { rect: this.layout.tulisCard, start: () => this.startTulis() },
      { rect: this.layout.rasaCard, start: () => this.startRasa() },
    ];
  }

  private tryLaunchTitleCard(px: number, py: number): boolean {
    if (py < this.layout.titleGridTop - 10) return false;
    const contentY = py + this.titleScrollY;
    const cards = this.getTitleCardEntries();
    for (const c of cards) {
      if (hitRect(px, contentY, c.rect, 8)) {
        c.start();
        return true;
      }
    }
    // Generous fallback for toddlers / automated center taps in the card band
    if (py >= this.layout.titleGridTop) {
      let best = cards[0];
      let bestD = Infinity;
      for (const c of cards) {
        const cx = c.rect.x + c.rect.w / 2;
        const cy = c.rect.y + c.rect.h / 2;
        const d = Math.hypot(px - cx, contentY - cy);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      best.start();
      return true;
    }
    return false;
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.settingsOpen) return;
    if (this.phase !== 'title' && e.cancelable) {
      e.preventDefault();
    }
    this.syncCanvasViewportIfNeeded();
    const pt = this.getCanvasPoint(e);
    this.pointerX = pt.x;
    this.pointerY = pt.y;
    this.audio.unlockAndStart();

    // Mute button (hidden & disabled in Kiosk Mode)
    if (!getKioskMode() && hitRect(pt.x, pt.y, this.layout.muteBtn, 6)) {
      this.audio.toggleMute();
      this.audio.playSfx('sfx_click');
      return;
    }

    // Mini-game-specific settings button (TepuQ Tubuh & TepuQ Hitung, hidden in Kiosk Mode)
    if (this.hasMiniGameSettings() && hitRect(pt.x, pt.y, this.layout.miniSettingsBtn, 6)) {
      this.audio.playSfx('sfx_click');
      this.openMiniGameSettings();
      return;
    }

    // Home button (during playing/celebrating)
    const homeHitPad = getKioskMode() ? 16 : 10;
    if (this.phase !== 'title' && hitRect(pt.x, pt.y, this.layout.homeBtn, homeHitPad)) {
      if (!getKioskMode()) {
        this.goHome();
        return;
      }
      this.homeHoldPointerId = e.pointerId;
      this.homeHoldElapsed = 0;
      this.homeHoldHintTimer = 2.0;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore if synthetic or unsupported pointer
      }
      this.audio.playSfx('sfx_click', { volume: 0.45 });
      return;
    }

    if (this.phase === 'title') {
      if (getNightMode()) {
        this.spawnNightFallingStar(pt.x, pt.y);
        return;
      }
      if (!getKioskMode() && hitRect(pt.x, pt.y, this.layout.settingsBtn, 6)) {
        this.audio.playSfx('sfx_click');
        this.openSettings();
        return;
      }
      if (this.layout.titleMaxScrollY > 0 && pt.y >= this.layout.titleGridTop - 10) {
        this.titleDragPointerId = e.pointerId;
        this.titleDragStartY = pt.y;
        this.titleDragStartScroll = this.titleScrollY;
        this.titleDragMoved = false;
        return;
      }
      this.tryLaunchTitleCard(pt.x, pt.y);
      return;
    }

    if (this.phase === 'celebrating') {
      if (this.celebrateTimer >= 0.9 && hitRect(pt.x, pt.y, this.layout.nextBtn, 24)) {
        this.nextBoard();
      }
      return;
    }

    if (this.activeGame === 'rasa') {
      this.rasaMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'ayo') {
      this.ayoMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'suara') {
      this.suaraMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'musik') {
      this.musikMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'warna') {
      this.warnaMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'kenal_warna') {
      this.kenalWarnaMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'garis') {
      this.garisMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'gambar') {
      this.gambarMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'stempel') {
      this.stempelMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'tubuh') {
      this.tubuhMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'cari') {
      this.cariMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'hitung') {
      this.hitungMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'tulis') {
      this.tulisMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'aktivitas') {
      this.aktivitasMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'ukuran') {
      this.ukuranMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'makan') {
      this.makanMode.onPointerDown(e.pointerId, pt.x, pt.y, e.pointerType === 'touch');
      return;
    }

    if (this.activeGame === 'bereskan') {
      this.bereskanMode.onPointerDown(e.pointerId, pt.x, pt.y, e.pointerType === 'touch');
      return;
    }

    if (this.activeGame === 'bayangan') {
      this.bayanganMode.onPointerDown(e.pointerId, pt.x, pt.y, e.pointerType === 'touch');
      return;
    }

    if (this.activeGame === 'rutinitas') {
      this.rutinitasMode.onPointerDown(e.pointerId, pt.x, pt.y, e.pointerType === 'touch');
      return;
    }

    if (this.activeGame === 'umpet') {
      this.umpetMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'hibur') {
      this.hiburMode.onPointerDown(e.pointerId, pt.x, pt.y, e.pointerType === 'touch');
      return;
    }

    if (this.activeGame === 'sopan') {
      this.sopanMode.onPointerDown(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'cerita') {
      this.ceritaMode.onPointerDown(pt.x, pt.y);
      return;
    }

    if (this.activeGame === 'tidur') {
      this.tidurMode.onPointerDown(pt.x, pt.y);
      return;
    }

    // Single-finger drag: ignore extra palm/finger touches while already dragging
    if (this.activePointerId !== null) return;

    const candidate = this.findGrabCandidate(pt.x, pt.y);
    if (candidate) {
      this.grabPiece(candidate, e.pointerId, pt.x, pt.y, e.pointerType === 'touch');
    } else {
      // Slide-to-grab: remember pointer so sliding onto a piece grabs it seamlessly
      this.activePointerId = e.pointerId;
      this.isSlideGrabbing = true;
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.settingsOpen) return;
    const pt = this.getCanvasPoint(e);
    this.pointerX = pt.x;
    this.pointerY = pt.y;

    if (this.phase === 'title' && this.titleDragPointerId === e.pointerId) {
      const dy = pt.y - this.titleDragStartY;
      if (Math.abs(dy) > 10) {
        this.titleDragMoved = true;
      }
      if (this.titleDragMoved) {
        this.titleScrollY = Math.max(
          0,
          Math.min(this.layout.titleMaxScrollY, this.titleDragStartScroll - dy)
        );
      }
      return;
    }

    if (this.homeHoldPointerId === e.pointerId) {
      if (!hitRect(pt.x, pt.y, this.layout.homeBtn, 30)) {
        try {
          if (this.canvas.hasPointerCapture?.(e.pointerId)) {
            this.canvas.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
        this.homeHoldPointerId = null;
        this.homeHoldElapsed = 0;
        this.homeHoldHintTimer = Math.max(this.homeHoldHintTimer, 1.5);
      }
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'rasa') {
      this.rasaMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'ayo') {
      this.ayoMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'suara') {
      this.suaraMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'musik') {
      this.musikMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'warna') {
      this.warnaMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'kenal_warna') {
      this.kenalWarnaMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'garis') {
      this.garisMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'gambar') {
      this.gambarMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'stempel') {
      this.stempelMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'tubuh') {
      this.tubuhMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'cari') {
      this.cariMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'hitung') {
      this.hitungMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'tulis') {
      this.tulisMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'aktivitas') {
      this.aktivitasMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'ukuran') {
      this.ukuranMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'makan') {
      this.makanMode.onPointerMove(e.pointerId, pt.x, pt.y, e.pointerType === 'touch');
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'bereskan') {
      this.bereskanMode.onPointerMove(e.pointerId, pt.x, pt.y, e.pointerType === 'touch');
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'bayangan') {
      this.bayanganMode.onPointerMove(e.pointerId, pt.x, pt.y, e.pointerType === 'touch');
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'rutinitas') {
      this.rutinitasMode.onPointerMove(e.pointerId, pt.x, pt.y, e.pointerType === 'touch');
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'umpet') {
      this.umpetMode.onPointerMove(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'hibur') {
      this.hiburMode.onPointerMove(e.pointerId, pt.x, pt.y, e.pointerType === 'touch');
      return;
    }

    if (this.activePointerId !== e.pointerId) return;

    if (this.isSlideGrabbing && !this.activePiece && this.phase === 'playing') {
      const candidate = this.findGrabCandidate(pt.x, pt.y);
      if (candidate) {
        this.grabPiece(candidate, e.pointerId, pt.x, pt.y, e.pointerType === 'touch');
      }
      return;
    }

    if (this.activePiece && this.phase === 'playing') {
      this.activePiece.x = pt.x;
      this.activePiece.y = pt.y + this.dragOffsetY;
      this.idleTimer = 0;
    }
  }

  private onPointerUp(e: PointerEvent): void {
    if (this.settingsOpen) return;
    const pt = this.getCanvasPoint(e);

    if (this.phase === 'title' && this.titleDragPointerId === e.pointerId) {
      const wasDrag = this.titleDragMoved;
      this.titleDragPointerId = null;
      this.titleDragMoved = false;
      if (!wasDrag) {
        this.tryLaunchTitleCard(pt.x, pt.y);
      }
      return;
    }

    if (this.homeHoldPointerId === e.pointerId) {
      try {
        if (this.canvas.hasPointerCapture?.(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      this.homeHoldPointerId = null;
      this.homeHoldElapsed = 0;
      this.homeHoldHintTimer = 2.0;
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'rasa') {
      this.rasaMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'ayo') {
      this.ayoMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'suara') {
      this.suaraMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'musik') {
      this.musikMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'warna') {
      this.warnaMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'kenal_warna') {
      this.kenalWarnaMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'garis') {
      this.garisMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'gambar') {
      this.gambarMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'stempel') {
      this.stempelMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'tubuh') {
      this.tubuhMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'cari') {
      this.cariMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'hitung') {
      this.hitungMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'tulis') {
      this.tulisMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'aktivitas') {
      this.aktivitasMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'ukuran') {
      this.ukuranMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'makan') {
      this.makanMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'bereskan') {
      this.bereskanMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'bayangan') {
      this.bayanganMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'rutinitas') {
      this.rutinitasMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'umpet') {
      this.umpetMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'hibur') {
      this.hiburMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.phase === 'playing' && this.activeGame === 'sopan') {
      this.sopanMode.onPointerUp(e.pointerId, pt.x, pt.y);
      return;
    }

    if (this.activePointerId !== e.pointerId) return;
    this.activePointerId = null;
    this.isSlideGrabbing = false;

    if (!this.activePiece) return;
    const piece = this.activePiece;
    this.activePiece = null;

    // Check generous snap to matching unfilled target slot
    const matchingSlot = this.slots.find(
      (s) => !s.filled && s.kind === piece.kind
    );
    const snapRadius = Math.max(82, piece.size * 0.78);

    if (
      matchingSlot &&
      Math.hypot(piece.x - matchingSlot.x, piece.y - matchingSlot.y) <= snapRadius
    ) {
      this.placePieceInSlot(piece, matchingSlot);
    } else {
      // Gentle wobble & bounce home — never punish, still name the shape!
      piece.state = 'returning';
      piece.startX = piece.x;
      piece.startY = piece.y;
      piece.returnT = 0;
      piece.wobbleT = 0.5;
      const def = SHAPE_DEFS[piece.kind];
      this.audio.playSfx('sfx_wobble');
      this.audio.playVoice(def.pickVoiceKey, def.pickText);
      this.showBubble(def.pickText, 2.0);
    }
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (this.trophyGallery?.isOpen()) {
      if (e.key === 'Escape') {
        if (this.trophyGallery.isGiftStageOpen()) {
          this.trophyGallery.closeGiftStage();
        } else {
          this.closeTrophyGallery();
        }
      }
      return;
    }
    if (this.settingsOpen) {
      if (e.key === 'Escape') {
        this.closeSettings();
      }
      return;
    }
    if ((e.key === 'm' || e.key === 'M') && !getKioskMode()) {
      this.toggleMute();
      return;
    }
    if (this.phase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.startBentuk();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'ayo' &&
      (e.key === 'Enter' || e.key === ' ')
    ) {
      e.preventDefault();
      this.ayoMode.triggerStarSuccess();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'suara' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.suaraMode.playListenPrompt();
      return;
    }
    if (this.phase === 'playing' && this.activeGame === 'musik') {
      const keyMap: Record<string, MusikInstrumentKind> = {
        '1': 'kendang',
        '2': 'xilofon',
        '3': 'gitar',
        '4': 'piano',
        '5': 'marakas',
        '6': 'tamborin',
      };
      if (keyMap[e.key]) {
        e.preventDefault();
        this.musikMode.triggerInstrument(keyMap[e.key]);
        return;
      }
      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        this.musikMode.toggleBeat();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        this.musikMode.speakIntroPrompt();
        return;
      }
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'tubuh' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.tubuhMode.speakCurrentQuestion();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'cari' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.cariMode.speakTargetPrompt();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'kenal_warna' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.kenalWarnaMode.speakTargetPrompt();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'hitung' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.hitungMode.speakRoundPrompt();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'aktivitas' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.aktivitasMode.speakTargetPrompt();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'ukuran' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.ukuranMode.speakTargetPrompt();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'makan' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.makanMode.speakTargetPrompt();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'bereskan' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.bereskanMode.speakTargetPrompt();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'bayangan' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.bayanganMode.speakTargetPrompt();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'rutinitas' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.rutinitasMode.speakTargetPrompt();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'umpet' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.umpetMode.speakTargetPrompt();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'hibur' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.hiburMode.speakTargetPrompt();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'sopan' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.sopanMode.speakTargetPrompt();
      return;
    }
    if (
      this.phase === 'playing' &&
      this.activeGame === 'cerita' &&
      (e.key === 'r' || e.key === 'R' || e.key === ' ')
    ) {
      e.preventDefault();
      this.ceritaMode.speakCurrentPrompt();
      return;
    }
    if (
      this.phase === 'celebrating' &&
      this.celebrateTimer >= 0.9 &&
      (e.key === 'Enter' || e.key === ' ')
    ) {
      e.preventDefault();
      this.nextBoard();
    }
  }

  private placePieceInSlot(piece: TrayPiece, slot: TargetSlot): void {
    slot.filled = true;
    slot.snapAnimT = 1;
    slot.nearGlow = 0;

    piece.state = 'placed';
    piece.placedSlotId = slot.id;
    piece.x = slot.x;
    piece.y = slot.y;
    piece.scale = 1;
    piece.rotation = 0;
    piece.snapBounceT = 0.55;

    this.score += 10;
    this.stars += 1;
    this.mascotExcitedT = 1.2;
    this.resetIdleHint();

    // Sparkle burst around snapped piece
    this.spawnSparkles(slot.x, slot.y, piece.color.fill, 18);

    const def = SHAPE_DEFS[piece.kind];
    this.audio.playSfx('sfx_snap');
    this.showBubble(def.winText, 2.2);

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(18);
      } catch {
        // ignore
      }
    }

    // Check if board is complete
    const allFilled = this.slots.every((s) => s.filled);
    if (allFilled) {
      this.score += 20;
      this.boardsCompleted += 1;
      this.persistSave();
      this.startCelebration();
    } else {
      this.audio.playVoice(def.winVoiceKey, def.winText);
      this.persistSave();
    }
  }

  private startCelebration(customOffscreenPrompt?: string): void {
    this.phase = 'celebrating';
    this.resetCelebrationTimers();
    this.resetIdleHint();

    this.celebrationOffscreenPrompt =
      customOffscreenPrompt ||
      (this.activeGame === 'rasa'
        ? RASA_OFFSCREEN_PROMPT
        : this.activeGame === 'ayo'
        ? AYO_OFFSCREEN_PROMPT
        : this.activeGame === 'suara'
        ? SUARA_OFFSCREEN_PROMPT
        : this.activeGame === 'garis'
        ? GARIS_OFFSCREEN_PROMPT
        : this.activeGame === 'tubuh'
        ? TUBUH_OFFSCREEN_PROMPT
        : this.activeGame === 'cari'
        ? CARI_OFFSCREEN_PROMPT
        : this.activeGame === 'kenal_warna'
        ? KENAL_WARNA_OFFSCREEN_PROMPT
        : this.activeGame === 'hitung'
        ? HITUNG_OFFSCREEN_PROMPT
        : this.activeGame === 'tulis'
        ? TULIS_OFFSCREEN_PROMPT
        : this.activeGame === 'aktivitas'
        ? AKTIVITAS_OFFSCREEN_PROMPT
        : this.activeGame === 'ukuran'
        ? UKURAN_OFFSCREEN_PROMPT
        : this.activeGame === 'makan'
        ? MAKAN_OFFSCREEN_PROMPT
        : this.activeGame === 'bereskan'
        ? BERESKAN_OFFSCREEN_PROMPT
        : this.activeGame === 'bayangan'
        ? BAYANGAN_OFFSCREEN_PROMPT
        : this.activeGame === 'rutinitas'
        ? RUTINITAS_OFFSCREEN_PROMPT
        : this.activeGame === 'umpet'
        ? UMPET_OFFSCREEN_PROMPT
        : this.activeGame === 'hibur'
        ? HIBUR_OFFSCREEN_PROMPT
        : this.activeGame === 'sopan'
        ? SOPAN_OFFSCREEN_PROMPT
        : this.currentBoard.offscreenPrompt);

    const useDeviceSpeech = getDeviceSpeechEnabled();
    const childName = getChildName();
    this.audio.playSfx('sfx_fanfare');
    if (this.activeGame === 'rasa') {
      this.audio.playPersonalizedVoice(
        'vo_rasa_celebrate',
        `Hore, ${childName}! Kamu hebat mengenal emosi! Ayo buat ekspresi wajah bersama!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'ayo') {
      this.audio.playPersonalizedVoice(
        'vo_ayo_celebrate',
        `Hore, ${childName}! Kamu hebat bergerak bersama! Ayo main gerak di ruang yang luas dan aman!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'suara') {
      this.audio.playPersonalizedVoice(
        'vo_suara_celebrate',
        `Hore, ${childName}! Hebat sekali! Kamu pintar mendengar bunyi!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'garis') {
      this.audio.playPersonalizedVoice(
        'vo_garis_celebrate',
        `Hore, ${childName}! Hebat sekali! Kamu pintar mengikuti jalan!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'tubuh') {
      this.audio.playPersonalizedVoice(
        'vo_tubuh_celebrate',
        `Hore, ${childName}! Hebat sekali! Kamu pintar mengenal bagian tubuhmu!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'cari') {
      this.audio.playPersonalizedVoice(
        'vo_cari_celebrate',
        `Hebat, ${childName}! Kamu pintar sekali mencari gambar!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'kenal_warna') {
      this.audio.playPersonalizedVoice(
        'vo_kw_celebrate',
        `Hore, ${childName}! Hebat sekali! Kamu pintar mengenal warna!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'hitung') {
      this.audio.playPersonalizedVoice(
        'vo_hitung_celebrate',
        `Hore, ${childName}! Hebat sekali! Kamu pintar sekali berhitung!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'tulis') {
      this.audio.playPersonalizedVoice(
        'vo_tulis_celebrate',
        `Hore, ${childName}! Hebat sekali! Kamu pintar menulis huruf dan angka!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'aktivitas') {
      this.audio.playPersonalizedVoice(
        'vo_act_celebrate',
        `Hore, ${childName}! Hebat sekali! Kamu pintar mengenal aktivitas!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'ukuran') {
      this.audio.playPersonalizedVoice(
        'vo_uk_celebrate',
        `Hore, ${childName}! Hebat sekali! Kamu pintar membandingkan ukuran!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'makan') {
      this.audio.playPersonalizedVoice(
        'vo_makan_celebrate',
        `Hore, ${childName}! Tarsi kenyang sekali! Kamu pintar berhitung dan mengenal warna!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'bereskan') {
      this.audio.playPersonalizedVoice(
        'vo_beres_celebrate',
        `Hore, ${childName}! Kamarmu rapi sekali! Kamu anak rajin dan pintar!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'bayangan') {
      this.audio.playPersonalizedVoice(
        'vo_bayangan_celebrate',
        `Hore, ${childName}! Hebat sekali! Semua bayangan sudah cocok!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'rutinitas') {
      this.audio.playPersonalizedVoice(
        'vo_rut_celebrate',
        `Hore, ${childName}! Kamu pintar sekali melakukan rutinitas harian!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'umpet') {
      this.audio.playPersonalizedVoice(
        'vo_umpet_celebrate',
        `Hore, ${childName}! Hebat sekali! Kamu pintar sekali bermain petak umpet!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'hibur') {
      this.audio.playPersonalizedVoice(
        'vo_hibur_celebrate',
        `Hore, ${childName}! Hebat sekali! Kamu anak yang baik dan suka menghibur teman!`,
        useDeviceSpeech
      );
    } else if (this.activeGame === 'sopan') {
      this.audio.playPersonalizedVoice(
        'vo_sopan_celebrate',
        `Hore, ${childName}! Hebat sekali! Kamu anak yang sopan dan pintar berbicara dengan baik!`,
        useDeviceSpeech
      );
    } else {
      this.audio.playPersonalizedVoice(
        'vo_celebrate',
        `Hore, ${childName}! Semua bentuk sudah pas! Hebat sekali!`,
        useDeviceSpeech
      );
    }
    this.celebrateHasSpoken = this.audio.isSpeaking();
    this.showBubble(
      useDeviceSpeech ? `Hore! Hebat sekali, ${childName}!` : 'Hore! Hebat sekali!',
      4.0
    );

    // Spawn 3 big celebration stars across upper center
    const cx = this.layout.width * 0.5;
    const cy = this.layout.height * 0.24;
    const spread = Math.min(130, this.layout.width * 0.16);
    this.celebrationStars = [
      { x: cx - spread, y: cy + 16, targetScale: 0.92, scale: 0, delay: 0.15, popped: false, rotation: -0.18 },
      { x: cx, y: cy - 16, targetScale: 1.18, scale: 0, delay: 0.42, popped: false, rotation: 0 },
      { x: cx + spread, y: cy + 16, targetScale: 0.92, scale: 0, delay: 0.68, popped: false, rotation: 0.18 },
    ];

    this.spawnConfetti(56);
  }

  private spawnSparkles(x: number, y: number, primaryColor: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 90 + Math.random() * 170;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: 7 + Math.random() * 9,
        color: i % 2 === 0 ? '#FFD166' : primaryColor,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.4,
        kind: i % 3 === 0 ? 'star' : 'sparkle',
      });
    }
  }

  private spawnConfetti(count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.layout.width,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 95,
        vy: 110 + Math.random() * 150,
        size: 8 + Math.random() * 8,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        life: 0,
        maxLife: 2.8 + Math.random() * 1.8,
        kind: 'confetti',
      });
    }
  }

  private resetIdleHint(): void {
    this.idleTimer = 0;
    this.hintActive = false;
    this.hintPieceId = null;
    this.hintSlotId = null;
  }

  private activateIdleHint(): void {
    const nextSlot = this.slots.find((s) => !s.filled);
    if (!nextSlot) return;
    const nextPiece = this.pieces.find(
      (p) => p.state === 'tray' && p.kind === nextSlot.kind
    );
    if (!nextPiece) return;
    this.hintActive = true;
    this.hintPieceId = nextPiece.id;
    this.hintSlotId = nextSlot.id;
  }

  private update(dt: number): void {
    this.time += dt;

    if (this.homeHoldHintTimer > 0) {
      this.homeHoldHintTimer = Math.max(0, this.homeHoldHintTimer - dt);
    }
    if (this.homeHoldPointerId !== null) {
      if (this.phase === 'title' || !getKioskMode()) {
        this.homeHoldPointerId = null;
        this.homeHoldElapsed = 0;
      } else {
        this.homeHoldElapsed += dt;
        if (this.homeHoldElapsed >= HOME_HOLD_DURATION) {
          this.homeHoldPointerId = null;
          this.homeHoldElapsed = 0;
          this.homeHoldHintTimer = 0;
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            try {
              navigator.vibrate(25);
            } catch {
              // ignore
            }
          }
          this.goHome();
          return;
        }
      }
    }

    if (this.bubbleTimer > 0) {
      this.bubbleTimer = Math.max(0, this.bubbleTimer - dt);
    }
    if (this.mascotExcitedT > 0) {
      this.mascotExcitedT = Math.max(0, this.mascotExcitedT - dt);
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'confetti') {
        p.vx += Math.sin(this.time * 4 + i) * 18 * dt;
        p.vy = Math.min(260, p.vy + 45 * dt);
      } else {
        p.vy += 240 * dt;
      }
      p.rotation += p.vRot * dt;
    }

    // Update interactive Night Mode falling stars, twinkling sparkles, and soft tap rings
    for (let i = this.nightFallingStars.length - 1; i >= 0; i--) {
      const fs = this.nightFallingStars[i];
      fs.age += dt;
      if (fs.age >= fs.maxAge) {
        this.nightFallingStars.splice(i, 1);
        continue;
      }
      fs.x += fs.vx * dt;
      fs.y += fs.vy * dt;
      fs.vy += 88 * dt; // gentle gravity arc
      fs.rotation += fs.vRot * dt;
    }
    for (let i = this.nightTapTwinkles.length - 1; i >= 0; i--) {
      const tw = this.nightTapTwinkles[i];
      tw.age += dt;
      if (tw.age >= tw.maxAge) {
        this.nightTapTwinkles.splice(i, 1);
        continue;
      }
      tw.x += tw.vx * dt;
      tw.y += tw.vy * dt;
      tw.vx *= Math.pow(0.28, dt);
      tw.vy += 42 * dt;
    }
    for (let i = this.nightTapRings.length - 1; i >= 0; i--) {
      const rg = this.nightTapRings[i];
      rg.age += dt;
      if (rg.age >= rg.maxAge) {
        this.nightTapRings.splice(i, 1);
      }
    }

    if (this.phase === 'playing') {
      if (this.activeGame === 'rasa') {
        this.rasaMode.update(dt);
        return;
      }
      if (this.activeGame === 'ayo') {
        this.ayoMode.update(dt);
        return;
      }
      if (this.activeGame === 'suara') {
        this.suaraMode.update(dt);
        return;
      }
      if (this.activeGame === 'musik') {
        this.musikMode.update(dt);
        return;
      }
      if (this.activeGame === 'warna') {
        this.warnaMode.update(dt);
        return;
      }
      if (this.activeGame === 'kenal_warna') {
        this.kenalWarnaMode.update(dt);
        return;
      }
      if (this.activeGame === 'garis') {
        this.garisMode.update(dt);
        return;
      }
      if (this.activeGame === 'gambar') {
        this.gambarMode.update(dt);
        return;
      }
      if (this.activeGame === 'stempel') {
        this.stempelMode.update(dt);
        return;
      }
      if (this.activeGame === 'tubuh') {
        this.tubuhMode.update(dt);
        return;
      }
      if (this.activeGame === 'cari') {
        this.cariMode.update(dt);
        return;
      }
      if (this.activeGame === 'hitung') {
        this.hitungMode.update(dt);
        return;
      }
      if (this.activeGame === 'tulis') {
        this.tulisMode.update(dt);
        return;
      }
      if (this.activeGame === 'aktivitas') {
        this.aktivitasMode.update(dt);
        return;
      }
      if (this.activeGame === 'ukuran') {
        this.ukuranMode.update(dt);
        return;
      }
      if (this.activeGame === 'makan') {
        this.makanMode.update(dt);
        return;
      }
      if (this.activeGame === 'bereskan') {
        this.bereskanMode.update(dt);
        return;
      }
      if (this.activeGame === 'bayangan') {
        this.bayanganMode.update(dt);
        return;
      }
      if (this.activeGame === 'rutinitas') {
        this.rutinitasMode.update(dt);
        return;
      }
      if (this.activeGame === 'umpet') {
        this.umpetMode.update(dt);
        return;
      }
      if (this.activeGame === 'hibur') {
        this.hiburMode.update(dt);
        return;
      }
      if (this.activeGame === 'sopan') {
        this.sopanMode.update(dt);
        return;
      }
      if (this.activeGame === 'cerita') {
        this.ceritaMode.update(dt);
        return;
      }
      if (this.activeGame === 'tidur') {
        this.tidurMode.update(dt);
        return;
      }

      // Idle helper trigger (~2.2s gentle first-board guide, ~7s normal idle helper)
      if (!this.activePiece) {
        this.idleTimer += dt;
        const threshold =
          this.currentBoard.showIntroGuide && !this.hasMadeFirstMove ? 2.0 : 6.8;
        if (!this.hintActive && this.idleTimer >= threshold) {
          this.activateIdleHint();
        }
      }

      // Update pieces
      for (const piece of this.pieces) {
        const targetScale = piece.state === 'dragging' ? 1.14 : 1.0;
        piece.scale += (targetScale - piece.scale) * Math.min(1, dt * 14);

        if (piece.wobbleT > 0) {
          piece.wobbleT = Math.max(0, piece.wobbleT - dt);
        }
        if (piece.snapBounceT > 0) {
          piece.snapBounceT = Math.max(0, piece.snapBounceT - dt);
        }

        if (piece.state === 'returning') {
          piece.returnT = Math.min(1, piece.returnT + dt * 3.0);
          // Smooth ease-out cubic back to tray
          const ease = 1 - Math.pow(1 - piece.returnT, 3);
          piece.x = piece.startX + (piece.trayX - piece.startX) * ease;
          piece.y = piece.startY + (piece.trayY - piece.startY) * ease;
          if (piece.returnT >= 1) {
            piece.state = 'tray';
            piece.x = piece.trayX;
            piece.y = piece.trayY;
          }
        }
      }

      // Update slot proximity glow
      for (const slot of this.slots) {
        if (slot.snapAnimT > 0) {
          slot.snapAnimT = Math.max(0, slot.snapAnimT - dt * 2.5);
        }
        let targetGlow = 0;
        if (
          !slot.filled &&
          this.activePiece &&
          this.activePiece.kind === slot.kind
        ) {
          const dist = Math.hypot(
            this.activePiece.x - slot.x,
            this.activePiece.y - slot.y
          );
          const snapRadius = Math.max(82, slot.size * 0.78);
          if (dist < snapRadius * 1.45) {
            targetGlow = Math.min(1, 1 - dist / (snapRadius * 1.45) + 0.35);
          }
        }
        slot.nearGlow += (targetGlow - slot.nearGlow) * Math.min(1, dt * 12);
      }
    } else if (this.phase === 'celebrating') {
      this.celebrateTimer += dt;
      if (this.celebrateTimer >= 0.9) {
        this.nextBtnAlpha = Math.min(1, this.nextBtnAlpha + dt * 3.0);
      }
      // Keep gentle confetti flowing
      if (this.particles.length < 36 && this.celebrateTimer < 5.0) {
        this.spawnConfetti(4);
      }
      for (const st of this.celebrationStars) {
        if (this.celebrateTimer >= st.delay) {
          if (!st.popped) {
            st.popped = true;
            this.audio.playSfx('sfx_star', { rate: 0.95 + st.delay * 0.3 });
            this.spawnSparkles(st.x, st.y, '#FFD166', 10);
          }
          st.scale += (st.targetScale - st.scale) * Math.min(1, dt * 10);
        }
      }

      // Auto-advance Lanjut after celebration speech finishes (+ brief breath) or 5s when silent/muted
      if (this.audio.isSpeaking()) {
        this.celebrateHasSpoken = true;
        this.celebrateSpeechDoneElapsed = 0;
      } else {
        this.celebrateSpeechDoneElapsed += dt;
      }

      const speechFinishedAuto =
        this.celebrateHasSpoken &&
        !this.audio.isSpeaking() &&
        this.celebrateTimer >= 2.4 &&
        this.celebrateSpeechDoneElapsed >= 0.8;
      const silentFallbackAuto =
        !this.celebrateHasSpoken && this.celebrateTimer >= 5.0;
      const hardCapAuto = this.celebrateTimer >= 10.0;

      if (speechFinishedAuto || silentFallbackAuto || hardCapAuto) {
        this.nextBoard();
        return;
      }
    }
  }

  private render(): void {
    if (this.isRendering) return;
    this.isRendering = true;
    try {
      this.syncCanvasViewportIfNeeded();
      const ctx = this.ctx;
      const { width, height } = this.layout;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1. Playroom background (cover-fit cleanly)
      this.drawBackground(ctx, width, height);

      if (this.phase === 'title') {
        this.drawTitleScreen(ctx);
      } else {
        if (this.activeGame === 'rasa') {
          this.drawProgressHud(ctx);
          this.rasaMode.render(ctx, this.time);
        } else if (this.activeGame === 'ayo') {
          this.drawProgressHud(ctx);
          this.ayoMode.render(ctx, this.time);
        } else if (this.activeGame === 'suara') {
          this.drawProgressHud(ctx);
          this.suaraMode.render(ctx, this.time);
        } else if (this.activeGame === 'musik') {
          this.musikMode.render(ctx, this.time);
        } else if (this.activeGame === 'warna') {
          this.warnaMode.render(ctx, this.time);
        } else if (this.activeGame === 'kenal_warna') {
          this.drawProgressHud(ctx);
          this.kenalWarnaMode.render(ctx, this.time);
        } else if (this.activeGame === 'garis') {
          this.drawProgressHud(ctx);
          this.garisMode.render(ctx, this.time);
        } else if (this.activeGame === 'gambar') {
          this.gambarMode.render(ctx, this.time);
        } else if (this.activeGame === 'stempel') {
          this.stempelMode.render(ctx, this.time);
        } else if (this.activeGame === 'tubuh') {
          this.drawProgressHud(ctx);
          this.tubuhMode.render(ctx, this.time);
        } else if (this.activeGame === 'cari') {
          this.drawProgressHud(ctx);
          this.cariMode.render(ctx, this.time);
        } else if (this.activeGame === 'hitung') {
          this.drawProgressHud(ctx);
          this.hitungMode.render(ctx, this.time);
        } else if (this.activeGame === 'tulis') {
          this.drawProgressHud(ctx);
          this.tulisMode.render(ctx, this.time);
        } else if (this.activeGame === 'aktivitas') {
          this.drawProgressHud(ctx);
          this.aktivitasMode.render(ctx, this.time);
        } else if (this.activeGame === 'ukuran') {
          this.drawProgressHud(ctx);
          this.ukuranMode.render(ctx, this.time);
        } else if (this.activeGame === 'makan') {
          this.drawProgressHud(ctx);
          this.makanMode.render(ctx, this.time);
        } else if (this.activeGame === 'bereskan') {
          this.drawProgressHud(ctx);
          this.bereskanMode.render(ctx, this.time);
        } else if (this.activeGame === 'bayangan') {
          this.drawProgressHud(ctx);
          this.bayanganMode.render(ctx, this.time);
        } else if (this.activeGame === 'rutinitas') {
          this.drawProgressHud(ctx);
          this.rutinitasMode.render(ctx, this.time);
        } else if (this.activeGame === 'umpet') {
          this.umpetMode.render(ctx, this.time);
          if (this.umpetMode.getSubPhase() === 'playing') {
            this.drawProgressHud(ctx);
          }
        } else if (this.activeGame === 'hibur') {
          this.drawProgressHud(ctx);
          this.hiburMode.render(ctx, this.time);
        } else if (this.activeGame === 'sopan') {
          this.drawProgressHud(ctx);
          this.sopanMode.render(ctx, this.time);
        } else if (this.activeGame === 'cerita') {
          this.ceritaMode.render(ctx, this.time);
          this.drawProgressHud(ctx);
        } else if (this.activeGame === 'tidur') {
          this.tidurMode.render(ctx);
        } else {
          this.drawGameplayScene(ctx);
        }
        if (this.phase === 'celebrating') {
          this.drawCelebrationOverlay(ctx);
        }
      }

      // Top-right audio & home buttons
      this.drawTopControls(ctx);

      // Particles on top
      this.drawParticles(ctx);

      ctx.restore();
    } finally {
      this.isRendering = false;
    }
  }

  private drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    if (this.phase !== 'title' && this.activeGame === 'tidur') {
      // TidurMode draws its own full-screen starry bedtime sky
      return;
    }
    if (getNightMode()) {
      this.drawNightMenuBackground(ctx, w, h);
      return;
    }

    ctx.fillStyle = '#FFF6DC';
    ctx.fillRect(0, 0, w, h);

    if (this.bgImg.complete && this.bgImg.naturalWidth > 0) {
      const iw = this.bgImg.naturalWidth;
      const ih = this.bgImg.naturalHeight;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2;
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
    }
  }

  private drawNightMenuBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const compact = this.layout.isCompactPhone;

    // 1. Deep, low-glare calming indigo night sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#090F24');
    sky.addColorStop(0.55, '#131D40');
    sky.addColorStop(1, '#1E2A54');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 2. Soft glowing crescent moon in the open night sky
    const moonX = compact ? w * 0.86 : w * 0.91;
    const moonY = compact ? h * 0.82 : h * 0.76;
    const moonR = compact ? 22 : 30;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, moonR * 0.2, moonX, moonY, moonR * 4.4);
    moonGlow.addColorStop(0, 'rgba(255, 224, 142, 0.24)');
    moonGlow.addColorStop(0.45, 'rgba(186, 174, 134, 0.07)');
    moonGlow.addColorStop(1, 'rgba(19, 29, 64, 0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 4.4, 0, Math.PI * 2);
    ctx.fill();

    // True vector crescent path (no opaque dark cutout circle over the glow)
    ctx.save();
    ctx.translate(moonX, moonY);
    ctx.rotate(-0.28);
    ctx.fillStyle = '#FCE6A6';
    ctx.beginPath();
    ctx.arc(0, 0, moonR, 0.45 * Math.PI, 1.55 * Math.PI, false);
    ctx.quadraticCurveTo(-moonR * 0.36, 0, Math.cos(0.45 * Math.PI) * moonR, Math.sin(0.45 * Math.PI) * moonR);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3. Gently twinkling stars across the night sky
    for (const s of this.nightMenuStars) {
      const sx = s.nx * w;
      const sy = s.ny * h;
      const twinkle = 0.28 + 0.62 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
      ctx.save();
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.sparkle && twinkle > 0.62) {
        const arm = s.r * 2.7;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Soft cozy bedtime hills & warm distant bedside-lamp glow along bottom edge
    ctx.save();
    const horizonGlow = ctx.createRadialGradient(w * 0.5, h * 0.96, 10, w * 0.5, h * 0.96, w * 0.65);
    horizonGlow.addColorStop(0, 'rgba(244, 185, 92, 0.12)');
    horizonGlow.addColorStop(1, 'rgba(19, 29, 64, 0)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, h * 0.55, w, h * 0.45);

    ctx.fillStyle = 'rgba(12, 18, 40, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.85);
    ctx.quadraticCurveTo(w * 0.28, h * 0.78, w * 0.58, h * 0.86);
    ctx.quadraticCurveTo(w * 0.82, h * 0.92, w, h * 0.83);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 5. Interactive falling/shooting stars & twinkling bursts (main menu Night Mode)
    if (this.phase === 'title') {
      this.drawNightInteractiveStars(ctx);
    }
  }

  private drawNightInteractiveStars(ctx: CanvasRenderingContext2D): void {
    // Expanding soft starlight rings
    for (const rg of this.nightTapRings) {
      const t = rg.age / rg.maxAge;
      const r = 6 + rg.maxR * (1 - Math.pow(1 - t, 2.2));
      const alpha = (1 - t) * 0.42;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Twinkling mini-star burst around tap point
    for (const tw of this.nightTapTwinkles) {
      const t = tw.age / tw.maxAge;
      const fade = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 14 + tw.phase);
      const alpha = Math.max(0, fade * pulse * 0.95);
      const r = tw.size * (0.7 + 0.35 * pulse);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(tw.x, tw.y);
      ctx.fillStyle = tw.color;
      drawStar(ctx, 0, 0, r, r * 0.42, tw.phase);
      ctx.fill();
      ctx.restore();
    }

    // Luminous falling / shooting stars with tapered comet tails
    for (const fs of this.nightFallingStars) {
      const t = fs.age / fs.maxAge;
      const alpha = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88;
      const speed = Math.hypot(fs.vx, fs.vy) || 1;
      const ux = fs.vx / speed;
      const uy = fs.vy / speed;
      const tailX = fs.x - ux * fs.tailLen * (0.65 + 0.35 * (1 - t));
      const tailY = fs.y - uy * fs.tailLen * (0.65 + 0.35 * (1 - t));

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);

      // Glowing comet tail gradient
      const tailGrad = ctx.createLinearGradient(fs.x, fs.y, tailX, tailY);
      tailGrad.addColorStop(0, fs.color);
      tailGrad.addColorStop(0.35, 'rgba(255, 232, 163, 0.55)');
      tailGrad.addColorStop(1, 'rgba(255, 232, 163, 0)');
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = Math.max(2.5, fs.size * 0.36 * (1 - t * 0.45));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fs.x, fs.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      // Soft starlight halo around head
      const haloR = fs.size * 2.1;
      const halo = ctx.createRadialGradient(fs.x, fs.y, 1, fs.x, fs.y, haloR);
      halo.addColorStop(0, 'rgba(255, 244, 194, 0.72)');
      halo.addColorStop(0.5, 'rgba(255, 217, 125, 0.22)');
      halo.addColorStop(1, 'rgba(255, 217, 125, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(fs.x, fs.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating 5-point star head
      const headR = fs.size * (0.85 + 0.2 * Math.sin(this.time * 16 + fs.rotation));
      ctx.fillStyle = '#FFFDF5';
      drawStar(ctx, fs.x, fs.y, headR, headR * 0.45, fs.rotation);
      ctx.fill();
      ctx.strokeStyle = fs.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.restore();
    }
  }

  private drawTitleScreen(ctx: CanvasRenderingContext2D): void {
    if (getNightMode()) {
      // Keep Night Mode calm and uncluttered — no bright daytime floating shapes
      return;
    }

    const { width, height, isCompactPhone } = this.layout;

    // Soft floating chunky shapes in the background corners behind the HTML horizontal shelves menu
    for (const fl of this.titleFloaters) {
      const fx = width * fl.nx;
      const fy = height * fl.ny + Math.sin(this.time * fl.speed + fl.phase) * 10;
      const col = SHAPE_COLORS[fl.colorKey];
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.translate(fx, fy);
      ctx.rotate(Math.sin(this.time * 0.7 + fl.phase) * 0.12);
      const size = isCompactPhone ? fl.size * 0.65 : fl.size;
      traceShapePath(ctx, fl.kind, size);
      ctx.fillStyle = col.fill;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = col.stroke;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawPickerCard(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    cfg: {
      title: string;
      pickerLine: string;
      bgTint: string;
      borderColor: string;
      accentColor: string;
      accentShadow: string;
      mascotImg: HTMLImageElement;
      cardTheme: ActiveGame;
      phaseOffset: number;
    }
  ): void {
    const compact = this.layout.isCompactPhone;
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const hw = rect.w / 2;
    const hh = rect.h / 2;
    const radius = Math.min(30, rect.w * 0.12);
    const pulse = 1 + 0.012 * Math.sin(this.time * 3.2 + cfg.phaseOffset);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);

    // Chunky 3D card shadow
    drawRoundRect(ctx, -hw, -hh + 7, rect.w, rect.h, radius);
    ctx.fillStyle = cfg.borderColor;
    ctx.fill();

    // Card body
    drawRoundRect(ctx, -hw, -hh, rect.w, rect.h, radius);
    ctx.fillStyle = cfg.bgTint;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Horizontal layout on wide/short cards, vertical layout on square/tall cards
    const useHorizontal = rect.w > rect.h * 1.24;

    if (useHorizontal) {
      const artSize = Math.min(rect.h - 14, rect.w * 0.34);
      const artX = -hw + 12 + artSize / 2;
      const bob =
        cfg.cardTheme === 'ayo'
          ? -Math.abs(Math.sin(this.time * 3.8 + cfg.phaseOffset)) * 5
          : Math.sin(this.time * 2.8 + cfg.phaseOffset) * 3;
      if (cfg.cardTheme === 'rasa') {
        this.rasaMode.drawAnimatedEmotion(
          ctx,
          'senang',
          artX,
          0,
          artSize,
          this.time,
          cfg.phaseOffset,
          false
        );
      } else if (cfg.cardTheme === 'aktivitas') {
        this.aktivitasMode.drawAnimatedActivity(
          ctx,
          'sikat_gigi',
          artX,
          0,
          artSize * 0.96,
          this.time,
          cfg.phaseOffset,
          false
        );
      } else if (cfg.cardTheme === 'tubuh') {
        this.tubuhMode.drawPickerMascot(ctx, artX, 0, artSize * 1.02, this.time);
      } else if (cfg.mascotImg.complete && cfg.mascotImg.naturalWidth > 0) {
        ctx.drawImage(cfg.mascotImg, artX - artSize / 2, -artSize / 2 + bob, artSize, artSize);
      }
      const textX = -hw + artSize + 20;
      const textW = rect.w - artSize - 30;
      const titleFont = Math.min(22, Math.max(15, rect.h * 0.21));
      ctx.font = `400 ${titleFont}px 'LilitaOne', sans-serif`;
      ctx.fillStyle = '#4A321F';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.title, textX, -hh + rect.h * 0.26, textW);

      const lineFont = Math.min(14, Math.max(11, rect.h * 0.13));
      ctx.font = `400 ${lineFont}px 'VarelaRound', sans-serif`;
      ctx.fillStyle = '#7A5B3E';
      ctx.fillText(cfg.pickerLine, textX, -hh + rect.h * 0.49, textW);

      const btnW = Math.min(132, textW);
      const btnH = Math.max(28, Math.min(38, rect.h * 0.28));
      const btnY = hh - btnH - 8;
      this.drawMiniPlayPill(ctx, textX, btnY, btnW, btnH, cfg.accentColor, cfg.accentShadow);
    } else {
      // Vertical card layout: Illustration top -> Title -> Picker line -> Chunky Play Pill
      const narrow = rect.w < 200;
      const btnH = compact || narrow ? 32 : 40;
      const textBlockH = compact || narrow ? 38 : 48;
      const artAvailH = Math.max(52, rect.h - btnH - textBlockH - 22);
      const artSize = Math.min(rect.w * 0.68, artAvailH);
      const artY = -hh + 8 + (artAvailH - artSize) / 2;
      const bob =
        cfg.cardTheme === 'ayo'
          ? -Math.abs(Math.sin(this.time * 3.8 + cfg.phaseOffset)) * 6
          : Math.sin(this.time * 2.8 + cfg.phaseOffset) * 3;

      // Decorative icon accents behind Tarsi
      if (cfg.cardTheme === 'bentuk') {
        ctx.save();
        ctx.translate(-artSize * 0.56, artY + artSize * 0.36);
        traceShapePath(ctx, 'segitiga', artSize * 0.28);
        ctx.fillStyle = SHAPE_COLORS.coral.fill;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.translate(artSize * 0.56, artY + artSize * 0.32);
        traceShapePath(ctx, 'belimbing', artSize * 0.30);
        ctx.fillStyle = SHAPE_COLORS.sunburst.fill;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.restore();
      } else if (cfg.cardTheme === 'rasa') {
        ctx.save();
        drawStar(ctx, -artSize * 0.56, artY + artSize * 0.34, artSize * 0.14, artSize * 0.065, -0.2);
        ctx.fillStyle = '#FFD166';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();

        const hx = artSize * 0.55;
        const hy = artY + artSize * 0.34;
        const hs = artSize * 0.11;
        ctx.beginPath();
        ctx.moveTo(hx, hy + hs * 0.7);
        ctx.bezierCurveTo(hx - hs * 1.4, hy - hs * 0.2, hx - hs * 0.8, hy - hs * 1.3, hx, hy - hs * 0.4);
        ctx.bezierCurveTo(hx + hs * 0.8, hy - hs * 1.3, hx + hs * 1.4, hy - hs * 0.2, hx, hy + hs * 0.7);
        ctx.fillStyle = '#FF6B6B';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.restore();
      } else if (cfg.cardTheme === 'ayo') {
        ctx.save();
        drawStar(ctx, -artSize * 0.55, artY + artSize * 0.28, artSize * 0.14, artSize * 0.065, this.time * 0.8);
        ctx.fillStyle = '#FFD166';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();

        drawStar(ctx, artSize * 0.55, artY + artSize * 0.28, artSize * 0.12, artSize * 0.055, -this.time * 0.8);
        ctx.fillStyle = '#F06595';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.restore();
      } else if (cfg.cardTheme === 'suara') {
        ctx.save();
        const waveA = 0.65 + Math.sin(this.time * 4.2) * 0.3;
        ctx.strokeStyle = '#9775FA';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.globalAlpha = waveA;
        ctx.beginPath();
        ctx.arc(-artSize * 0.42, artY + artSize * 0.30, artSize * 0.15, Math.PI * 0.72, Math.PI * 1.28);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-artSize * 0.42, artY + artSize * 0.30, artSize * 0.24, Math.PI * 0.74, Math.PI * 1.26);
        ctx.stroke();

        ctx.globalAlpha = 1;
        const nx = artSize * 0.52;
        const ny = artY + artSize * 0.34 + Math.sin(this.time * 3.5) * 3;
        const nr = Math.max(5, artSize * 0.075);
        ctx.fillStyle = '#FF8A5B';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(nx, ny, nr * 1.2, nr * 0.88, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(nx + nr * 0.9, ny);
        ctx.lineTo(nx + nr * 0.9, ny - nr * 3.0);
        ctx.lineTo(nx + nr * 2.1, ny - nr * 2.4);
        ctx.strokeStyle = '#FF8A5B';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      } else if (cfg.cardTheme === 'musik') {
        ctx.save();
        const noteSize = Math.max(15, artSize * 0.24);
        ctx.font = `400 ${noteSize}px 'LilitaOne', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#FFFFFF';

        const n1x = -artSize * 0.56;
        const n1y = artY + artSize * 0.26 + Math.sin(this.time * 3.8) * 3.5;
        ctx.strokeText('♪', n1x, n1y);
        ctx.fillStyle = '#FF6B6B';
        ctx.fillText('♪', n1x, n1y);

        const n2x = artSize * 0.56;
        const n2y = artY + artSize * 0.30 + Math.cos(this.time * 3.4) * 3.5;
        ctx.strokeText('♫', n2x, n2y);
        ctx.fillStyle = '#4EA8DE';
        ctx.fillText('♫', n2x, n2y);

        drawStar(ctx, artSize * 0.50, artY + artSize * 0.60, artSize * 0.11, artSize * 0.05, this.time * 0.9);
        ctx.fillStyle = '#FFD166';
        ctx.fill();
        ctx.restore();
      } else if (cfg.cardTheme === 'tubuh') {
        ctx.save();
        drawStar(ctx, -artSize * 0.54, artY + artSize * 0.28, artSize * 0.13, artSize * 0.06, this.time * 0.9);
        ctx.fillStyle = '#FF6B8B';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();

        drawStar(ctx, artSize * 0.54, artY + artSize * 0.32, artSize * 0.12, artSize * 0.055, -this.time * 0.9);
        ctx.fillStyle = '#52C488';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.restore();
      } else if (cfg.cardTheme === 'cari') {
        ctx.save();
        drawStar(ctx, -artSize * 0.54, artY + artSize * 0.26, artSize * 0.14, artSize * 0.065, this.time * 0.85);
        ctx.fillStyle = '#FFD166';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();

        drawStar(ctx, artSize * 0.55, artY + artSize * 0.32, artSize * 0.12, artSize * 0.055, -this.time * 0.85);
        ctx.fillStyle = '#2BB3A3';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.restore();
      } else if (cfg.cardTheme === 'hitung') {
        ctx.save();
        const badgeR = Math.max(9, artSize * 0.14);
        const badges = [
          { x: -artSize * 0.56, y: artY + artSize * 0.28 + Math.sin(this.time * 3.1) * 2.5, n: '1', bg: '#FF6B6B' },
          { x: artSize * 0.56, y: artY + artSize * 0.22 + Math.sin(this.time * 3.1 + 1.5) * 2.5, n: '2', bg: '#FFD166' },
          { x: artSize * 0.54, y: artY + artSize * 0.54 + Math.sin(this.time * 3.1 + 3.0) * 2.5, n: '3', bg: '#5B7CFA' },
        ];
        for (const b of badges) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, badgeR, 0, Math.PI * 2);
          ctx.fillStyle = b.bg;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          ctx.font = `400 ${Math.max(11, badgeR * 1.15)}px 'LilitaOne', sans-serif`;
          ctx.fillStyle = b.bg === '#FFD166' ? '#5C3D1E' : '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.n, b.x, b.y + 1);
        }
        ctx.restore();
      } else if (cfg.cardTheme === 'aktivitas') {
        ctx.save();
        // Cute soap bubbles & sparkle around Tarsi Aktivitas
        const br = Math.max(5, artSize * 0.075);
        ctx.fillStyle = '#D8F5FF';
        ctx.strokeStyle = '#3BAFDA';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-artSize * 0.54, artY + artSize * 0.28 + Math.sin(this.time * 3.0) * 3, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(artSize * 0.54, artY + artSize * 0.24 + Math.cos(this.time * 2.6) * 3, br * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawStar(ctx, artSize * 0.52, artY + artSize * 0.52, artSize * 0.11, artSize * 0.05, this.time * 0.9);
        ctx.fillStyle = '#FFD166';
        ctx.fill();
        ctx.restore();
      } else if (cfg.cardTheme === 'warna' || cfg.cardTheme === 'kenal_warna') {
        ctx.save();
        const dots =
          cfg.cardTheme === 'kenal_warna'
            ? [
                { x: -artSize * 0.56, y: artY + artSize * 0.24, c: '#EF3E3E' },
                { x: -artSize * 0.52, y: artY + artSize * 0.54, c: '#FFD016' },
                { x: artSize * 0.56, y: artY + artSize * 0.24, c: '#2678F2' },
                { x: artSize * 0.52, y: artY + artSize * 0.54, c: '#22B567' },
              ]
            : [
                { x: -artSize * 0.54, y: artY + artSize * 0.25, c: '#FF595E' },
                { x: -artSize * 0.50, y: artY + artSize * 0.52, c: '#FFD166' },
                { x: artSize * 0.54, y: artY + artSize * 0.26, c: '#3A9AD9' },
                { x: artSize * 0.50, y: artY + artSize * 0.54, c: '#52C488' },
              ];
        const dr = Math.max(6, artSize * 0.10);
        for (const d of dots) {
          ctx.beginPath();
          ctx.arc(d.x, d.y + Math.sin(this.time * 3 + d.x) * 2.5, dr, 0, Math.PI * 2);
          ctx.fillStyle = d.c;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
        }
        ctx.restore();
      } else if (cfg.cardTheme === 'gambar') {
        ctx.save();
        drawStar(ctx, -artSize * 0.55, artY + artSize * 0.26, artSize * 0.13, artSize * 0.06, this.time * 0.8);
        ctx.fillStyle = '#FFD166';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        const hx = artSize * 0.55;
        const hy = artY + artSize * 0.34;
        const hs = artSize * 0.10;
        ctx.beginPath();
        ctx.moveTo(hx, hy + hs * 0.7);
        ctx.bezierCurveTo(hx - hs * 1.4, hy - hs * 0.2, hx - hs * 0.8, hy - hs * 1.3, hx, hy - hs * 0.4);
        ctx.bezierCurveTo(hx + hs * 0.8, hy - hs * 1.3, hx + hs * 1.4, hy - hs * 0.2, hx, hy + hs * 0.7);
        ctx.fillStyle = '#FF6B8B';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.restore();
      } else if (cfg.cardTheme === 'tulis') {
        ctx.save();
        const badgeR = Math.max(10, artSize * 0.14);
        const badges = [
          { x: -artSize * 0.56, y: artY + artSize * 0.28 + Math.sin(this.time * 3.1) * 2.5, t: 'A', bg: '#FF6B6B' },
          { x: artSize * 0.56, y: artY + artSize * 0.26 + Math.sin(this.time * 3.1 + 1.5) * 2.5, t: 'B', bg: '#36B37E' },
          { x: artSize * 0.54, y: artY + artSize * 0.56 + Math.sin(this.time * 3.1 + 3.0) * 2.5, t: '1', bg: '#5B7CFA' },
        ];
        for (const b of badges) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, badgeR, 0, Math.PI * 2);
          ctx.fillStyle = b.bg;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          ctx.font = `400 ${Math.max(11, badgeR * 1.15)}px 'LilitaOne', sans-serif`;
          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.t, b.x, b.y + 1);
        }
        ctx.restore();
      } else {
        ctx.save();
        const arcCx = 0;
        const arcCy = artY + artSize * 0.62;
        const bands = ['#FF6B6B', '#FFD166', '#52C488', '#4EA8DE'];
        ctx.lineCap = 'round';
        bands.forEach((col, bi) => {
          ctx.beginPath();
          ctx.arc(arcCx, arcCy, artSize * (0.62 - bi * 0.07), Math.PI * 1.12, Math.PI * 1.88);
          ctx.strokeStyle = col;
          ctx.lineWidth = Math.max(4, artSize * 0.055);
          ctx.globalAlpha = 0.75;
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
        drawStar(ctx, -artSize * 0.56, artY + artSize * 0.24, artSize * 0.12, artSize * 0.055, this.time * 0.7);
        ctx.fillStyle = '#FFD166';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.restore();
      }

      if (cfg.cardTheme === 'rasa') {
        this.rasaMode.drawAnimatedEmotion(
          ctx,
          'senang',
          0,
          artY + artSize / 2,
          artSize,
          this.time,
          cfg.phaseOffset,
          false
        );
      } else if (cfg.cardTheme === 'aktivitas') {
        this.aktivitasMode.drawAnimatedActivity(
          ctx,
          'sikat_gigi',
          0,
          artY + artSize / 2,
          artSize * 0.96,
          this.time,
          cfg.phaseOffset,
          false
        );
      } else if (cfg.cardTheme === 'tubuh') {
        this.tubuhMode.drawPickerMascot(ctx, 0, artY + artSize / 2, artSize * 1.02, this.time);
      } else if (cfg.mascotImg.complete && cfg.mascotImg.naturalWidth > 0) {
        const optScale = cfg.cardTheme === 'suara' ? 1.12 : 1.0;
        const drawS = artSize * optScale;
        const optY = cfg.cardTheme === 'suara' ? -artSize * 0.08 : 0;
        ctx.drawImage(cfg.mascotImg, -drawS / 2, artY + optY + bob, drawS, drawS);
      }

      const titleFont = compact || narrow ? 17 : 21;
      const titleY = artY + artSize + (compact || narrow ? 11 : 15);
      ctx.font = `400 ${titleFont}px 'LilitaOne', sans-serif`;
      ctx.fillStyle = '#4A321F';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.title, 0, titleY, rect.w - 14);

      const lineFont = compact || narrow ? 12 : 14;
      const lineY = titleY + (compact || narrow ? 15 : 19);
      ctx.font = `400 ${lineFont}px 'VarelaRound', sans-serif`;
      ctx.fillStyle = '#7A5B3E';
      ctx.fillText(cfg.pickerLine, 0, lineY, rect.w - 14);

      const btnW = Math.min(rect.w - 24, compact || narrow ? 118 : 152);
      const btnY = hh - btnH - (compact ? 8 : 12);
      this.drawMiniPlayPill(ctx, -btnW / 2, btnY, btnW, btnH, cfg.accentColor, cfg.accentShadow);
    }

    ctx.restore();
  }

  private drawMiniPlayPill(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    shadow: string
  ): void {
    drawRoundRect(ctx, x, y + 4, w, h, h / 2);
    ctx.fillStyle = shadow;
    ctx.fill();

    drawRoundRect(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Play triangle
    const iconS = h * 0.26;
    const iconX = x + h * 0.56;
    const cy = y + h / 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(iconX - iconS * 0.45, cy - iconS * 0.72);
    ctx.lineTo(iconX + iconS * 0.85, cy);
    ctx.lineTo(iconX - iconS * 0.45, cy + iconS * 0.72);
    ctx.closePath();
    ctx.fill();

    const fontSize = Math.min(22, Math.max(15, h * 0.46));
    ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('Main!', x + w / 2 + 10, cy + 1);
  }

  private drawGameplayScene(ctx: CanvasRenderingContext2D): void {
    const { boardRect, trayRect } = this.layout;

    // Top-left star counter & board progress pill
    this.drawProgressHud(ctx);

    // 1. Themed Wooden / Animal-Framed Puzzle Board
    drawThemedBoard(
      ctx,
      boardRect,
      this.currentBoard.theme || 'classic',
      this.currentBoard.themeLabel,
      this.time
    );

    // 2. Chunky Piece Tray
    ctx.save();
    drawRoundRect(ctx, trayRect.x, trayRect.y + 6, trayRect.w, trayRect.h, 26);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.18)';
    ctx.fill();

    drawRoundRect(ctx, trayRect.x, trayRect.y, trayRect.w, trayRect.h, 26);
    ctx.fillStyle = 'rgba(255, 250, 238, 0.92)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#E5BE8A';
    ctx.stroke();
    ctx.restore();

    // 3. Draw Silhouette Target Holes
    for (const slot of this.slots) {
      const isHintTarget = this.hintActive && this.hintSlotId === slot.id;
      drawSilhouetteHole(ctx, slot, this.time, isHintTarget);
    }

    // 4. Draw Idle Helper Dotted Arc (when active)
    if (this.hintActive && this.hintPieceId && this.hintSlotId && this.phase === 'playing') {
      const hp = this.pieces.find((p) => p.id === this.hintPieceId);
      const hs = this.slots.find((s) => s.id === this.hintSlotId);
      if (hp && hs && hp.state === 'tray' && !hs.filled) {
        this.drawHintArc(ctx, hp.x, hp.y, hs.x, hs.y);
      }
    }

    // 5. Draw Mascot Tarsi beside the board (unless dancing in celebration spotlight)
    if (this.phase === 'playing') {
      this.drawSideMascot(ctx);
    }

    // 6. Draw Pieces (placed first, then tray/returning, then actively dragged on top)
    for (const piece of this.pieces) {
      if (piece.state === 'placed') {
        drawChunkyPiece(ctx, piece, this.time, false);
      }
    }
    for (const piece of this.pieces) {
      if (piece.state === 'tray' || piece.state === 'returning') {
        const isHint = this.hintActive && this.hintPieceId === piece.id;
        drawChunkyPiece(ctx, piece, this.time, isHint);
      }
    }
    for (const piece of this.pieces) {
      if (piece.state === 'dragging') {
        drawChunkyPiece(ctx, piece, this.time, false);
      }
    }
  }

  private drawHintArc(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ): void {
    const cx = (x1 + x2) / 2;
    const cy = Math.min(y1, y2) - 42;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.setLineDash([10, 10]);
    ctx.lineDashOffset = -this.time * 42;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255, 184, 28, 0.85)';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.setLineDash([]);

    // Moving glowing dot along the bezier curve
    const t = (this.time * 0.75) % 1;
    const inv = 1 - t;
    const bx = inv * inv * x1 + 2 * inv * t * cx + t * t * x2;
    const by = inv * inv * y1 + 2 * inv * t * cy + t * t * y2;

    ctx.beginPath();
    ctx.arc(bx, by, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD166';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.restore();
  }

  private drawSideMascot(ctx: CanvasRenderingContext2D): void {
    const { mascotX, mascotY, mascotSize } = this.layout;
    const usePoint = this.hintActive && this.mascotPointImg.complete && this.mascotPointImg.naturalWidth > 0;
    const img = usePoint ? this.mascotPointImg : this.mascotIdleImg;
    if (!img.complete || img.naturalWidth === 0) return;

    const bounce =
      this.mascotExcitedT > 0
        ? -Math.abs(Math.sin(this.time * 14)) * 14
        : usePoint
        ? Math.sin(this.time * 5.2) * 5
        : Math.sin(this.time * 2.4) * 3;

    ctx.save();
    ctx.translate(mascotX, mascotY + bounce);
    ctx.drawImage(img, -mascotSize / 2, -mascotSize / 2, mascotSize, mascotSize);

    // Friendly speech bubble beside/above Tarsi when speaking
    if (this.bubbleTimer > 0 && this.bubbleText) {
      const alpha = Math.min(1, this.bubbleTimer * 2);
      ctx.globalAlpha = alpha;
      const { isPortrait, boardRect, safeRight, safeLeft, hudBottom } = this.layout;
      const fontSize = isPortrait
        ? 14
        : Math.min(17, Math.max(13, mascotSize * 0.095));
      ctx.font = `400 ${fontSize}px 'VarelaRound', sans-serif`;
      const textW = ctx.measureText(this.bubbleText).width;
      const bh = fontSize + 16;

      let bw: number;
      let bx: number;
      let by: number;

      if (isPortrait) {
        // Sit to the left of Tarsi inside the dedicated companion row
        const leftBound = Math.max(12 + safeLeft, boardRect.x) - mascotX;
        const rightBound = -mascotSize * 0.56 - 6;
        const maxW = Math.max(110, rightBound - leftBound);
        bw = Math.min(maxW, textW + 24);
        bx = rightBound - bw;
        by = -bh / 2;
      } else {
        // Landscape: sit above Tarsi, strictly clamped to right mascot column and below HUD
        const colLeft = boardRect.x + boardRect.w + 8 - mascotX;
        const colRight = this.layout.width - Math.max(10, safeRight - 4) - mascotX;
        const maxW = Math.max(110, colRight - colLeft);
        bw = Math.min(maxW, textW + 24);
        bx = Math.max(colLeft, Math.min(colRight - bw, -bw / 2));
        const minY = hudBottom + 4 - (mascotY + bounce);
        by = Math.max(minY, -mascotSize * 0.52 - bh - 4);
      }

      drawRoundRect(ctx, bx, by, bw, bh, bh / 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#F7C97E';
      ctx.stroke();

      ctx.fillStyle = '#4A321F';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.bubbleText, bx + bw / 2, by + bh / 2 + 1, bw - 18);
    }

    ctx.restore();
  }

  private drawCelebrationOverlay(ctx: CanvasRenderingContext2D): void {
    const { width, height, nextBtn, isCompactPhone } = this.layout;
    const night = getNightMode();

    // Warm sunlit celebration wash (or calm starry midnight veil in Night Mode)
    ctx.save();
    ctx.fillStyle = night ? 'rgba(11, 18, 40, 0.82)' : 'rgba(255, 248, 224, 0.78)';
    ctx.fillRect(0, 0, width, height);

    // Popping golden stars
    for (const st of this.celebrationStars) {
      if (st.scale <= 0.01) continue;
      const r = (isCompactPhone ? 34 : 46) * st.scale;
      ctx.save();
      drawStar(ctx, st.x, st.y, r, r * 0.46, st.rotation + Math.sin(this.time * 3) * 0.06);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#E89B1E';
      ctx.stroke();
      ctx.restore();
    }

    // Dancing Tarsi in center spotlight using mascot_dance_8x4.png
    const danceSize = Math.min(280, Math.max(150, height * 0.40));
    const danceX = width / 2;
    const danceY = height * 0.53;
    if (this.mascotDanceImg.complete && this.mascotDanceImg.naturalWidth > 0) {
      const totalLoopFrames = DANCE_END_FRAME - DANCE_START_FRAME + 1;
      const frameIdx =
        DANCE_START_FRAME + (Math.floor(this.celebrateTimer * DANCE_FPS) % totalLoopFrames);
      const col = frameIdx % DANCE_COLS;
      const row = Math.floor(frameIdx / DANCE_COLS);
      ctx.drawImage(
        this.mascotDanceImg,
        col * DANCE_FRAME_W,
        row * DANCE_FRAME_H,
        DANCE_FRAME_W,
        DANCE_FRAME_H,
        danceX - danceSize / 2,
        danceY - danceSize / 2,
        danceSize,
        danceSize
      );
    } else if (this.mascotIdleImg.complete) {
      const hop = -Math.abs(Math.sin(this.time * 8)) * 18;
      ctx.drawImage(
        this.mascotIdleImg,
        danceX - danceSize / 2,
        danceY - danceSize / 2 + hop,
        danceSize,
        danceSize
      );
    }

    // Joyful praise headline (personalized with child's name only when device speech is enabled)
    const headlineText = getDeviceSpeechEnabled()
      ? `Hebat Sekali, ${getChildName()}!`
      : 'Hebat Sekali!';
    const titleSize = isCompactPhone ? 28 : 42;
    ctx.font = `400 ${titleSize}px 'LilitaOne', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const headlineY = height * 0.11;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = night ? '#111936' : '#FFFFFF';
    ctx.strokeText(headlineText, width / 2, headlineY, width - 160);
    ctx.fillStyle = night ? '#FF9478' : '#E85D4A';
    ctx.fillText(headlineText, width / 2, headlineY, width - 160);

    // Parent & child off-screen prompt pill
    const offscreenText =
      this.celebrationOffscreenPrompt || this.currentBoard.offscreenPrompt;
    if (offscreenText) {
      const promptFont = isCompactPhone ? 12 : 16;
      ctx.font = `400 ${promptFont}px 'VarelaRound', sans-serif`;
      const maxPillW = Math.min(width - 28, 620);
      const pw = Math.min(maxPillW, ctx.measureText(offscreenText).width + 36);
      const ph = isCompactPhone ? 28 : 34;
      const py = nextBtn.y - ph - (isCompactPhone ? 8 : 12);
      drawRoundRect(ctx, width / 2 - pw / 2, py, pw, ph, ph / 2);
      ctx.fillStyle = night ? 'rgba(22, 33, 64, 0.94)' : 'rgba(255, 255, 255, 0.94)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = night ? '#C7A054' : '#F7C97E';
      ctx.stroke();
      ctx.fillStyle = night ? '#F7EAD0' : '#6B4E31';
      ctx.fillText(offscreenText, width / 2, py + ph / 2 + 1, pw - 22);
    }

    // Big friendly Next Board button ("Lanjut!") with subtle auto-advance progress fill
    if (this.nextBtnAlpha > 0.02) {
      const pulse = 1 + 0.035 * Math.sin(this.time * 4.5);
      const autoProgress = this.celebrateHasSpoken
        ? this.audio.isSpeaking()
          ? Math.min(0.82, this.celebrateTimer / 6.5)
          : Math.min(1, 0.82 + (this.celebrateSpeechDoneElapsed / 0.8) * 0.18)
        : Math.min(1, this.celebrateTimer / 5.0);

      ctx.save();
      ctx.globalAlpha = this.nextBtnAlpha;
      ctx.translate(nextBtn.x + nextBtn.w / 2, nextBtn.y + nextBtn.h / 2);
      ctx.scale(pulse, pulse);
      const hw = nextBtn.w / 2;
      const hh = nextBtn.h / 2;

      drawRoundRect(ctx, -hw, -hh + 6, nextBtn.w, nextBtn.h, nextBtn.h / 2);
      ctx.fillStyle = '#2B9348';
      ctx.fill();

      drawRoundRect(ctx, -hw, -hh, nextBtn.w, nextBtn.h, nextBtn.h / 2);
      ctx.fillStyle = '#52C488';
      ctx.fill();

      // Gentle auto-advance fill sweep inside the Lanjut pill
      if (autoProgress > 0.02) {
        ctx.save();
        drawRoundRect(ctx, -hw, -hh, nextBtn.w, nextBtn.h, nextBtn.h / 2);
        ctx.clip();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.fillRect(-hw, -hh, nextBtn.w * autoProgress, nextBtn.h);
        ctx.restore();
      }

      drawRoundRect(ctx, -hw, -hh, nextBtn.w, nextBtn.h, nextBtn.h / 2);
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      const btnFont = Math.min(28, Math.max(20, nextBtn.h * 0.42));
      ctx.font = `400 ${btnFont}px 'LilitaOne', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('Lanjut!', -14, 1);

      // Chunky right arrow icon
      const ax = hw - nextBtn.h * 0.52;
      const as = nextBtn.h * 0.22;
      ctx.beginPath();
      ctx.moveTo(ax - as * 0.6, -as * 0.75);
      ctx.lineTo(ax + as * 0.75, 0);
      ctx.lineTo(ax - as * 0.6, as * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawProgressHud(ctx: CanvasRenderingContext2D): void {
    const { isCompactPhone, safeTop, safeLeft } = this.layout;
    const night = getNightMode();
    // Leave top-left breathing room on compact phone for host Play menu + left safe area
    const startX = Math.max(isCompactPhone ? 68 : 22, safeLeft + (isCompactPhone ? 14 : 22));
    const startY = safeTop;
    const pillH = isCompactPhone ? 44 : 50;

    // Star counter pill
    ctx.save();
    const starLabel = `${this.stars}`;
    ctx.font = `400 ${isCompactPhone ? 20 : 24}px 'LilitaOne', sans-serif`;
    const starPillW = Math.max(82, ctx.measureText(starLabel).width + 58);

    drawRoundRect(ctx, startX, startY, starPillW, pillH, pillH / 2);
    ctx.fillStyle = night ? 'rgba(22, 33, 64, 0.90)' : 'rgba(255, 253, 245, 0.94)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = night ? '#B9934E' : '#F7C97E';
    ctx.stroke();

    drawStar(ctx, startX + 26, startY + pillH / 2, 14, 6.5, 0);
    ctx.fillStyle = '#FFD166';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#D99216';
    ctx.stroke();

    ctx.fillStyle = night ? '#F7EAD0' : '#5C3D1E';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(starLabel, startX + 46, startY + pillH / 2 + 1);

    // Current board / round set progress stars
    const dotAreaX = startX + starPillW + 12;
    const dotStep = isCompactPhone ? 26 : 32;
    const totalDots =
      this.activeGame === 'rasa'
        ? this.rasaMode.getProgressInSet().total
        : this.activeGame === 'ayo'
        ? this.ayoMode.getProgressInSet().total
        : this.activeGame === 'suara'
        ? this.suaraMode.getProgressInSet().total
        : this.activeGame === 'garis'
        ? this.garisMode.getProgressInSet().total
        : this.activeGame === 'tubuh'
        ? this.tubuhMode.getProgressInSet().total
        : this.activeGame === 'cari'
        ? this.cariMode.getProgressInSet().total
        : this.activeGame === 'kenal_warna'
        ? this.kenalWarnaMode.getProgressInSet().total
        : this.activeGame === 'hitung'
        ? this.hitungMode.getProgressInSet().total
        : this.activeGame === 'tulis'
        ? this.tulisMode.getProgressInSet().total
        : this.activeGame === 'aktivitas'
        ? this.aktivitasMode.getProgressInSet().total
        : this.activeGame === 'ukuran'
        ? this.ukuranMode.getProgressInSet().total
        : this.activeGame === 'makan'
        ? this.makanMode.getProgressInSet().total
        : this.activeGame === 'bereskan'
        ? this.bereskanMode.getProgressInSet().total
        : this.activeGame === 'bayangan'
        ? this.bayanganMode.getProgressInSet().total
        : this.activeGame === 'rutinitas'
        ? this.rutinitasMode.getProgressInSet().total
        : this.activeGame === 'umpet'
        ? this.umpetMode.getProgressInSet().total
        : this.activeGame === 'hibur'
        ? this.hiburMode.getProgressInSet().total
        : this.activeGame === 'sopan'
        ? this.sopanMode.getProgressInSet().total
        : this.activeGame === 'cerita'
        ? this.ceritaMode.getProgressInSet().total
        : this.slots.length;
    const filledDots =
      this.activeGame === 'rasa'
        ? this.rasaMode.getProgressInSet().completed
        : this.activeGame === 'ayo'
        ? this.ayoMode.getProgressInSet().completed
        : this.activeGame === 'suara'
        ? this.suaraMode.getProgressInSet().completed
        : this.activeGame === 'garis'
        ? this.garisMode.getProgressInSet().completed
        : this.activeGame === 'tubuh'
        ? this.tubuhMode.getProgressInSet().completed
        : this.activeGame === 'cari'
        ? this.cariMode.getProgressInSet().completed
        : this.activeGame === 'kenal_warna'
        ? this.kenalWarnaMode.getProgressInSet().completed
        : this.activeGame === 'hitung'
        ? this.hitungMode.getProgressInSet().completed
        : this.activeGame === 'tulis'
        ? this.tulisMode.getProgressInSet().completed
        : this.activeGame === 'aktivitas'
        ? this.aktivitasMode.getProgressInSet().completed
        : this.activeGame === 'ukuran'
        ? this.ukuranMode.getProgressInSet().completed
        : this.activeGame === 'makan'
        ? this.makanMode.getProgressInSet().completed
        : this.activeGame === 'bereskan'
        ? this.bereskanMode.getProgressInSet().completed
        : this.activeGame === 'bayangan'
        ? this.bayanganMode.getProgressInSet().completed
        : this.activeGame === 'rutinitas'
        ? this.rutinitasMode.getProgressInSet().completed
        : this.activeGame === 'umpet'
        ? this.umpetMode.getProgressInSet().completed
        : this.activeGame === 'hibur'
        ? this.hiburMode.getProgressInSet().completed
        : this.activeGame === 'sopan'
        ? this.sopanMode.getProgressInSet().completed
        : this.activeGame === 'cerita'
        ? this.ceritaMode.getProgressInSet().completed
        : this.slots.filter((s) => s.filled).length;

    const dotsPillW = totalDots * dotStep + 24;
    const rightControlsLeft = this.hasMiniGameSettings()
      ? this.layout.miniSettingsBtn.x
      : this.layout.homeBtn.x;
    if (totalDots > 0 && dotAreaX + dotsPillW < rightControlsLeft - 10) {
      drawRoundRect(ctx, dotAreaX, startY, dotsPillW, pillH, pillH / 2);
      ctx.fillStyle = night ? 'rgba(22, 33, 64, 0.86)' : 'rgba(255, 253, 245, 0.90)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = night ? 'rgba(185, 147, 78, 0.72)' : '#E8D5B7';
      ctx.stroke();

      for (let i = 0; i < totalDots; i++) {
        const sx = dotAreaX + 12 + dotStep * (i + 0.5);
        const sy = startY + pillH / 2;
        const isFilled =
          this.activeGame === 'rasa' ||
          this.activeGame === 'ayo' ||
          this.activeGame === 'suara' ||
          this.activeGame === 'garis' ||
          this.activeGame === 'tubuh' ||
          this.activeGame === 'cari' ||
          this.activeGame === 'kenal_warna' ||
          this.activeGame === 'hitung' ||
          this.activeGame === 'tulis' ||
          this.activeGame === 'aktivitas' ||
          this.activeGame === 'ukuran' ||
          this.activeGame === 'makan' ||
          this.activeGame === 'bereskan' ||
          this.activeGame === 'bayangan' ||
          this.activeGame === 'rutinitas' ||
          this.activeGame === 'umpet' ||
          this.activeGame === 'hibur' ||
          this.activeGame === 'sopan' ||
          this.activeGame === 'cerita'
            ? i < filledDots
            : this.slots[i]?.filled;
        drawStar(ctx, sx, sy, isCompactPhone ? 10 : 12, isCompactPhone ? 4.8 : 5.6, 0);
        if (isFilled) {
          ctx.fillStyle = '#FFD166';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#D99216';
          ctx.stroke();
        } else {
          ctx.fillStyle = night ? 'rgba(146, 162, 214, 0.34)' : '#E6D8BC';
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  private drawTopControls(ctx: CanvasRenderingContext2D): void {
    // On title screen, #main-menu-overlay renders the responsive header with Nama & Mute buttons
    if (this.phase === 'title') return;
    const { muteBtn, homeBtn, miniSettingsBtn, isCompactPhone } = this.layout;
    const kiosk = getKioskMode();
    const isSleep = this.activeGame === 'tidur';
    const darkHud = isSleep || getNightMode();
    const iconColor = darkHud ? '#E8D8B5' : '#5C3D1E';
    const btnStroke = darkHud ? 'rgba(185, 147, 78, 0.72)' : '#F7C97E';

    // Mute button (hidden in Kiosk Mode)
    if (!kiosk) {
      const muteBg = darkHud
        ? this.audio.isMuted()
          ? 'rgba(148, 66, 74, 0.78)'
          : 'rgba(22, 33, 64, 0.86)'
        : this.audio.isMuted()
        ? '#FF8B8B'
        : '#FFFDF5';
      this.drawCircleIconBtn(ctx, muteBtn, muteBg, () => {
        const cx = muteBtn.x + muteBtn.w / 2;
        const cy = muteBtn.y + muteBtn.h / 2;
        const s = muteBtn.w * 0.22;
        ctx.fillStyle = iconColor;
        // Speaker body
        ctx.beginPath();
        ctx.moveTo(cx - s, cy - s * 0.45);
        ctx.lineTo(cx - s * 0.35, cy - s * 0.45);
        ctx.lineTo(cx + s * 0.25, cy - s * 0.95);
        ctx.lineTo(cx + s * 0.25, cy + s * 0.95);
        ctx.lineTo(cx - s * 0.35, cy + s * 0.45);
        ctx.lineTo(cx - s, cy + s * 0.45);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = iconColor;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        if (this.audio.isMuted()) {
          ctx.beginPath();
          ctx.moveTo(cx + s * 0.55, cy - s * 0.45);
          ctx.lineTo(cx + s * 1.15, cy + s * 0.45);
          ctx.moveTo(cx + s * 1.15, cy - s * 0.45);
          ctx.lineTo(cx + s * 0.55, cy + s * 0.45);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(cx + s * 0.35, cy, s * 0.55, -0.7, 0.7);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx + s * 0.35, cy, s * 0.95, -0.7, 0.7);
          ctx.stroke();
        }
      }, btnStroke);
    }

    // Mini-game-specific settings gear button (TepuQ Tubuh & TepuQ Hitung, hidden in Kiosk Mode)
    if (this.hasMiniGameSettings()) {
      const miniBg = darkHud ? 'rgba(22, 33, 64, 0.86)' : '#FFFDF5';
      this.drawCircleIconBtn(ctx, miniSettingsBtn, miniBg, () => {
        const cx = miniSettingsBtn.x + miniSettingsBtn.w / 2;
        const cy = miniSettingsBtn.y + miniSettingsBtn.h / 2;
        const rOuter = miniSettingsBtn.w * 0.21;
        const toothW = miniSettingsBtn.w * 0.085;
        const toothH = miniSettingsBtn.w * 0.11;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = '#E89B1E';
        for (let i = 0; i < 8; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI) / 4);
          drawRoundRect(ctx, -toothW / 2, -rOuter - toothH * 0.65, toothW, toothH, 2.2);
          ctx.fill();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, rOuter * 0.46, 0, Math.PI * 2);
        ctx.fillStyle = darkHud ? '#162140' : '#FFFDF5';
        ctx.fill();
        ctx.restore();
      }, btnStroke);
    }

    // Home button (during gameplay / celebration)
    {
      const holdProgress =
        kiosk && this.homeHoldPointerId !== null
          ? Math.max(0, Math.min(1, this.homeHoldElapsed / HOME_HOLD_DURATION))
          : 0;
      const cx = homeBtn.x + homeBtn.w / 2;
      const cy = homeBtn.y + homeBtn.h / 2;
      const r = homeBtn.w / 2;

      const homeBg = darkHud
        ? holdProgress > 0
          ? 'rgba(38, 56, 98, 0.90)'
          : 'rgba(22, 33, 64, 0.86)'
        : holdProgress > 0
        ? '#FFF2D6'
        : '#FFFDF5';

      this.drawCircleIconBtn(ctx, homeBtn, homeBg, () => {
        // Soft radial fill inside button as parent holds
        if (holdProgress > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
          ctx.clip();
          const fillH = homeBtn.h * holdProgress;
          ctx.fillStyle = 'rgba(82, 196, 136, 0.28)';
          ctx.fillRect(homeBtn.x, homeBtn.y + homeBtn.h - fillH, homeBtn.w, fillH);
          ctx.restore();
        }

        const s = homeBtn.w * 0.22;
        ctx.fillStyle = iconColor;
        // Roof
        ctx.beginPath();
        ctx.moveTo(cx, cy - s * 0.95);
        ctx.lineTo(cx + s * 1.05, cy - s * 0.05);
        ctx.lineTo(cx - s * 1.05, cy - s * 0.05);
        ctx.closePath();
        ctx.fill();
        // House base
        ctx.fillRect(cx - s * 0.72, cy - s * 0.1, s * 1.44, s * 1.0);
        // Cute door
        ctx.fillStyle = darkHud ? '#162140' : '#FFFDF5';
        ctx.fillRect(cx - s * 0.22, cy + s * 0.25, s * 0.44, s * 0.65);
      }, btnStroke);

      if (kiosk) {
        ctx.save();
        // Circular progress ring while holding
        if (holdProgress > 0) {
          ctx.beginPath();
          ctx.arc(cx, cy, r + 3.5, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(232, 93, 74, 0.22)';
          ctx.lineWidth = 5;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(
            cx,
            cy,
            r + 3.5,
            -Math.PI / 2,
            -Math.PI / 2 + holdProgress * Math.PI * 2
          );
          ctx.strokeStyle = '#52C488';
          ctx.lineWidth = 5.5;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Small lock badge on bottom-right corner of Home button
        const bx = homeBtn.x + homeBtn.w - 6;
        const by = homeBtn.y + homeBtn.h - 6;
        const br = isCompactPhone ? 8.5 : 10;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = isSleep ? '#9E584A' : '#E85D4A';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = isSleep ? '#1B2748' : '#FFFFFF';
        ctx.stroke();

        // Tiny padlock icon inside badge
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(bx, by - 1.5, br * 0.32, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx - br * 0.4, by - 1, br * 0.8, br * 0.62);

        // Brief helper pill ("Tahan untuk keluar") while holding or after short tap
        if (holdProgress > 0 || this.homeHoldHintTimer > 0) {
          const alpha =
            holdProgress > 0 ? 1 : Math.min(1, this.homeHoldHintTimer * 2.2);
          ctx.globalAlpha = alpha;
          const hintText = 'Tahan untuk keluar';
          const fontSize = isCompactPhone ? 12 : 14;
          ctx.font = `400 ${fontSize}px 'VarelaRound', sans-serif`;
          const tw = ctx.measureText(hintText).width;
          const pw = tw + 22;
          const ph = fontSize + 14;
          const px = Math.max(
            12,
            Math.min(this.layout.width - pw - 12, cx - pw / 2)
          );
          const py = homeBtn.y + homeBtn.h + 10;

          drawRoundRect(ctx, px, py, pw, ph, ph / 2);
          ctx.fillStyle = isSleep ? 'rgba(13, 21, 44, 0.92)' : 'rgba(74, 50, 31, 0.90)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = isSleep ? 'rgba(210, 178, 114, 0.7)' : '#F7C97E';
          ctx.stroke();

          ctx.fillStyle = '#FFFDF5';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(hintText, px + pw / 2, py + ph / 2 + 0.5);
        }
        ctx.restore();
      }
    }
  }

  private drawCircleIconBtn(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    bg: string,
    drawIcon: () => void,
    strokeColor = '#F7C97E'
  ): void {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const r = rect.w / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 3, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(120, 84, 46, 0.18)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();

    drawIcon();
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.kind === 'confetti') {
        ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
      } else if (p.kind === 'star') {
        drawStar(ctx, 0, 0, p.size, p.size * 0.45, 0);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public dispose(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('orientationchange', this.boundOrientationChange);
    window.removeEventListener('scroll', this.boundViewportScroll);
    window.removeEventListener('blur', this.boundWindowBlur);
    if (window.visualViewport) {
      window.visualViewport.removeEventListener('resize', this.boundResize);
      window.visualViewport.removeEventListener('scroll', this.boundViewportScroll);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.canvas.removeEventListener('contextmenu', this.boundContextMenu);
    this.canvas.removeEventListener('touchstart', this.boundTouchPrevent);
    this.canvas.removeEventListener('touchmove', this.boundTouchPrevent);
    this.canvas.removeEventListener('touchend', this.boundTouchPrevent);
    this.canvas.removeEventListener('gesturestart', this.boundTouchPrevent);
    this.canvas.removeEventListener('gesturechange', this.boundTouchPrevent);
    this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
    this.canvas.removeEventListener('wheel', this.boundWheel);
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    window.removeEventListener('pointercancel', this.boundPointerUp);
    window.removeEventListener('keydown', this.boundKeyDown);
    this.tidurMode.clearPending();
    this.mainMenu.dispose();
    this.audio.dispose();
  }
}
