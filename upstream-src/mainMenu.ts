import { getChildName, getFavoriteGames, getKioskMode } from './childProfile';
import type { ActiveGame } from './types';

export interface MenuGameDef {
  id: ActiveGame;
  title: string;
  subtitle: string;
  bgTint: string;
  borderColor: string;
  accentColor: string;
  accentShadow: string;
  spritePath: string;
  shelf: 'ketuk' | 'kreasi';
  cueHtml: string;
}

export const MENU_GAMES: MenuGameDef[] = [
  // Shelf 1: Ketuk & Dengar (Tap, Listen & Recognize — 8 games)
  {
    id: 'suara',
    title: 'TepuQ Suara',
    subtitle: 'Dengar bunyinya!',
    bgTint: '#F5F0FF',
    borderColor: '#C5B3FB',
    accentColor: '#9775FA',
    accentShadow: '#6F4CE0',
    spritePath: 'assets/sprites/menu_card_suara.png',
    shelf: 'ketuk',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M9 10a5 5 0 0 1 0 8" fill="none" stroke="#9775FA" stroke-width="2.6" stroke-linecap="round"/><path d="M14 6.5a9.5 9.5 0 0 1 0 15" fill="none" stroke="#F4A926" stroke-width="2.6" stroke-linecap="round"/><path d="M19 3.5a13.5 13.5 0 0 1 0 21" fill="none" stroke="#FF6B8B" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'kenal_warna',
    title: 'TepuQ Warna',
    subtitle: 'Kenali warnanya!',
    bgTint: '#FFF4EE',
    borderColor: '#FBB49A',
    accentColor: '#F26B4E',
    accentShadow: '#C7492E',
    spritePath: 'assets/sprites/menu_card_kenal_warna.png',
    shelf: 'ketuk',
    cueHtml: '',
  },
  {
    id: 'cari',
    title: 'TepuQ Cari',
    subtitle: 'Cari gambarnya!',
    bgTint: '#EAFBF8',
    borderColor: '#8CE0D6',
    accentColor: '#2BB3A3',
    accentShadow: '#1D8A7E',
    spritePath: 'assets/sprites/menu_card_cari.png',
    shelf: 'ketuk',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="#D4F7F2" stroke="#2BB3A3" stroke-width="2.6"/><line x1="17.5" y1="17.5" x2="24" y2="24" stroke="#1D8A7E" stroke-width="3.2" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'tubuh',
    title: 'TepuQ Tubuh',
    subtitle: 'Kenali tubuhmu!',
    bgTint: '#FFF9E4',
    borderColor: '#F8CE7B',
    accentColor: '#F4A926',
    accentShadow: '#C98212',
    spritePath: 'assets/sprites/menu_card_tubuh.png',
    shelf: 'ketuk',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="9" fill="#FFE699" stroke="#F4A926" stroke-width="2.2"/><circle cx="11" cy="12.5" r="1.6" fill="#5C3D1E"/><circle cx="17" cy="12.5" r="1.6" fill="#5C3D1E"/><path d="M10.5 16.8q3.5 3 7 0" fill="none" stroke="#5C3D1E" stroke-width="2" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'ayo',
    title: 'TepuQ Ayo',
    subtitle: 'Ayo gerak bersama!',
    bgTint: '#ECF7FF',
    borderColor: '#8CCBF0',
    accentColor: '#4EA8DE',
    accentShadow: '#2B7BB9',
    spritePath: 'assets/sprites/menu_card_ayo.png',
    shelf: 'ketuk',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 4l2.4 5.2 5.6.7-4.1 3.8 1 5.6L14 16.5l-4.9 2.8 1-5.6L6 9.9l5.6-.7z" fill="#FFD166" stroke="#4EA8DE" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'aktivitas',
    title: 'TepuQ Aktivitas',
    subtitle: 'Kenali aktivitas!',
    bgTint: '#FFF4E8',
    borderColor: '#FFB885',
    accentColor: '#FF7B42',
    accentShadow: '#D4521E',
    spritePath: 'assets/sprites/menu_card_aktivitas.png',
    shelf: 'ketuk',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="10" cy="11" r="4" fill="#A8E6FF" stroke="#4EA8DE" stroke-width="1.6"/><circle cx="18.5" cy="9" r="3" fill="#FFF" stroke="#4EA8DE" stroke-width="1.5"/><circle cx="17" cy="18" r="4.5" fill="#D4F7FF" stroke="#4EA8DE" stroke-width="1.6"/></svg>`,
  },
  {
    id: 'ukuran',
    title: 'TepuQ Ukuran',
    subtitle: 'Mana yang besar?',
    bgTint: '#F0FBE9',
    borderColor: '#9EE083',
    accentColor: '#49B652',
    accentShadow: '#2D8A35',
    spritePath: 'assets/sprites/menu_card_ukuran.png',
    shelf: 'ketuk',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="10.5" cy="14" r="7.5" fill="#FFD166" stroke="#2D8A35" stroke-width="2"/><circle cx="22" cy="18.2" r="3.6" fill="#4EA8DE" stroke="#2D8A35" stroke-width="1.8"/></svg>`,
  },
  {
    id: 'hitung',
    title: 'TepuQ Hitung',
    subtitle: 'Hitung bersama!',
    bgTint: '#EEF2FF',
    borderColor: '#A5B8FA',
    accentColor: '#5B7CFA',
    accentShadow: '#3D5CE0',
    spritePath: 'assets/sprites/menu_card_hitung.png',
    shelf: 'ketuk',
    cueHtml: `<span class="menu-cue-pill" style="background:#5B7CFA">1·2·3</span>`,
  },
  {
    id: 'rasa',
    title: 'TepuQ Emosi',
    subtitle: 'Kenali emosinya!',
    bgTint: '#FFF7E2',
    borderColor: '#F7C97E',
    accentColor: '#FF8A5B',
    accentShadow: '#D95D39',
    spritePath: 'assets/sprites/menu_card_rasa.png',
    shelf: 'ketuk',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 23s-7.5-4.7-9.2-9.5C3.5 9.8 6.2 6 9.8 6c2 0 3.4 1.1 4.2 2.4C14.8 7.1 16.2 6 18.2 6c3.6 0 6.3 3.8 5 7.5C21.5 18.3 14 23 14 23z" fill="#FF6B8B" stroke="#FFF" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'rutinitas',
    title: 'TepuQ Rutinitas',
    subtitle: 'Rutinitas harian!',
    bgTint: '#EAFBF8',
    borderColor: '#8CE0D6',
    accentColor: '#2BB3A3',
    accentShadow: '#1D8A7E',
    spritePath: 'assets/sprites/menu_card_rutinitas.png',
    shelf: 'ketuk',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="10" cy="16" r="5" fill="#A8E6FF" stroke="#2BB3A3" stroke-width="1.8"/><circle cx="18.5" cy="11" r="4" fill="#FFF" stroke="#2BB3A3" stroke-width="1.7"/><circle cx="19" cy="20" r="2.8" fill="#FFD166" stroke="#2BB3A3" stroke-width="1.4"/></svg>`,
  },
  {
    id: 'umpet',
    title: 'TepuQ Umpet',
    subtitle: 'Cari yang sembunyi!',
    bgTint: '#EDFAF3',
    borderColor: '#7FD4A8',
    accentColor: '#49B652',
    accentShadow: '#2D8A35',
    spritePath: 'assets/sprites/menu_card_umpet.png',
    shelf: 'ketuk',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="10" cy="18" r="6" fill="#7ED957" stroke="#2D8A35" stroke-width="1.8"/><circle cx="18" cy="18" r="6" fill="#7ED957" stroke="#2D8A35" stroke-width="1.8"/><circle cx="14" cy="14" r="6.5" fill="#9EE083" stroke="#2D8A35" stroke-width="1.8"/><circle cx="11.5" cy="8.5" r="2.2" fill="#FFFDF9" stroke="#FF6B9D" stroke-width="1.4"/><circle cx="16.5" cy="8.5" r="2.2" fill="#FFFDF9" stroke="#FF6B9D" stroke-width="1.4"/></svg>`,
  },
  {
    id: 'sopan',
    title: 'TepuQ Sopan',
    subtitle: 'Ucapkan dengan sopan!',
    bgTint: '#FFF3F8',
    borderColor: '#F7B2CE',
    accentColor: '#E85D8A',
    accentShadow: '#C23A66',
    spritePath: 'assets/sprites/menu_card_sopan.png',
    shelf: 'ketuk',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="4" y="5" width="20" height="15" rx="6" fill="#FFFDF9" stroke="#E85D8A" stroke-width="2"/><path d="M10 20l-2 4 5-4" fill="#FFFDF9" stroke="#E85D8A" stroke-width="2" stroke-linejoin="round"/><path d="M14 16s-3.6-2.3-4.4-4.6c-.6-1.8.7-3.4 2.4-3.4 1 0 1.6.5 2 1.2.4-.7 1-1.2 2-1.2 1.7 0 3 1.6 2.4 3.4-.8 2.3-4.4 4.6-4.4 4.6z" fill="#FF6B8B"/></svg>`,
  },

  // Shelf 2: Geser & Kreasi (Drag, Trace, Color, Draw & Music)
  {
    id: 'musik',
    title: 'TepuQ Musik',
    subtitle: 'Ketuk alat musiknya!',
    bgTint: '#FFF6E8',
    borderColor: '#FFC178',
    accentColor: '#FF922B',
    accentShadow: '#D96B0F',
    spritePath: 'assets/sprites/menu_card_musik.png',
    shelf: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M11 20V8l11-2v12" fill="none" stroke="#FF922B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.5" cy="20" r="3.2" fill="#FF6B6B"/><circle cx="19.5" cy="18" r="3.2" fill="#FFD166"/></svg>`,
  },
  {
    id: 'warna',
    title: 'TepuQ Mewarnai',
    subtitle: 'Warnai gambarnya!',
    bgTint: '#FFF0F7',
    borderColor: '#FFACD2',
    accentColor: '#FF6B9D',
    accentShadow: '#D44276',
    spritePath: 'assets/sprites/menu_card_warna.png',
    shelf: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 4c-5.5 0-10 4-10 9.2 0 4.8 3.8 8.8 8.6 8.8 1.4 0 2.4-.9 2.4-2.1 0-.6-.2-1.1-.6-1.5-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4c3.2 0 5.7-2.4 5.7-5.4C24 6.5 19.6 4 14 4z" fill="#FFF3DC" stroke="#FF6B9D" stroke-width="2"/><circle cx="9.5" cy="11.5" r="1.8" fill="#FF6B6B"/><circle cx="13.5" cy="8.5" r="1.8" fill="#FFD166"/><circle cx="18" cy="10" r="1.8" fill="#4EA8DE"/></svg>`,
  },
  {
    id: 'garis',
    title: 'TariQ Garis',
    subtitle: 'Ikuti jalannya!',
    bgTint: '#FFF0F4',
    borderColor: '#FF9EB5',
    accentColor: '#FF6B8B',
    accentShadow: '#D64569',
    spritePath: 'assets/sprites/menu_card_garis.png',
    shelf: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 21 Q 10 8, 16 15 T 24 7" fill="none" stroke="#FF6B8B" stroke-width="2.8" stroke-dasharray="3.5 3" stroke-linecap="round"/><circle cx="24" cy="7" r="3" fill="#FFD166" stroke="#E89B1E" stroke-width="1.3"/></svg>`,
  },
  {
    id: 'gambar',
    title: 'TariQ Gambar',
    subtitle: 'Gambar sesukamu!',
    bgTint: '#F2FAFF',
    borderColor: '#8AD0FA',
    accentColor: '#3A9AD9',
    accentShadow: '#2374AB',
    spritePath: 'assets/sprites/menu_card_gambar.png',
    shelf: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M6 22l3-8 9-9 4 4-9 9-7 4z" fill="#FFD166" stroke="#3A9AD9" stroke-width="2" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'bentuk',
    title: 'TariQ Bentuk',
    subtitle: 'Pasang bentuknya!',
    bgTint: '#EDFAF3',
    borderColor: '#7FD4A8',
    accentColor: '#52C488',
    accentShadow: '#2B9348',
    spritePath: 'assets/sprites/menu_card_bentuk.png',
    shelf: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="9" cy="18" r="5" fill="#FF6B6B" stroke="#FFF" stroke-width="1.4"/><polygon points="18,6 24,18 12,18" fill="#4EA8DE" stroke="#FFF" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'tulis',
    title: 'TariQ Tulis',
    subtitle: 'Tulis huruf & angka!',
    bgTint: '#F0FBF4',
    borderColor: '#8BE0B0',
    accentColor: '#36B37E',
    accentShadow: '#1F875B',
    spritePath: 'assets/sprites/menu_card_tulis.png',
    shelf: 'kreasi',
    cueHtml: `<span class="menu-cue-pill" style="background:#36B37E">A·B</span>`,
  },
  {
    id: 'makan',
    title: 'TariQ Makan',
    subtitle: 'Beri makan Tarsi!',
    bgTint: '#FFF1F0',
    borderColor: '#FFA6A0',
    accentColor: '#E85D4A',
    accentShadow: '#C23D2B',
    spritePath: 'assets/sprites/menu_card_makan.png',
    shelf: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="16" r="8.2" fill="#FF6B6B" stroke="#C23D2B" stroke-width="1.8"/><path d="M14 8c0-2.4 1.6-4.2 3.8-4.5" fill="none" stroke="#6B4423" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="18.2" cy="7.2" rx="3.4" ry="2" transform="rotate(-22 18.2 7.2)" fill="#52C488" stroke="#2B9348" stroke-width="1.2"/></svg>`,
  },
  {
    id: 'bereskan',
    title: 'TariQ Bereskan',
    subtitle: 'Bereskan kamarnya!',
    bgTint: '#EDF8FF',
    borderColor: '#91D0F7',
    accentColor: '#3A9AD9',
    accentShadow: '#2274AD',
    spritePath: 'assets/sprites/menu_card_bereskan.png',
    shelf: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="4" y="10" width="20" height="13" rx="3.5" fill="#7CC4F2" stroke="#2274AD" stroke-width="2"/><path d="M3 10h22" stroke="#D9923B" stroke-width="3" stroke-linecap="round"/><path d="M14 13l1.3 2.7 3 .4-2.2 2 .5 3-2.6-1.4-2.6 1.4.5-3-2.2-2 3-.4z" fill="#FFD166"/></svg>`,
  },
  {
    id: 'bayangan',
    title: 'TariQ Bayangan',
    subtitle: 'Tebak bayangannya!',
    bgTint: '#F4F0FF',
    borderColor: '#C5B3FB',
    accentColor: '#6C5CE7',
    accentShadow: '#4D3EC2',
    spritePath: 'assets/sprites/menu_card_bayangan.png',
    shelf: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="15" r="8" fill="#2F3A52" stroke="#6C5CE7" stroke-width="2"/><path d="M9 10l-1.5-4.5 4.2 2.2M19 10l1.5-4.5-4.2 2.2" fill="#2F3A52" stroke="#6C5CE7" stroke-width="1.6" stroke-linejoin="round"/><text x="14" y="19" text-anchor="middle" font-size="11" font-weight="bold" fill="#FFD166">?</text></svg>`,
  },
  {
    id: 'hibur',
    title: 'TariQ Hibur',
    subtitle: 'Hibur temanmu!',
    bgTint: '#FFF0F5',
    borderColor: '#FFACC5',
    accentColor: '#FF6B8B',
    accentShadow: '#D64569',
    spritePath: 'assets/sprites/menu_card_hibur.png',
    shelf: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 23s-7.5-4.7-9.2-9.5C3.5 9.8 6.2 6 9.8 6c2 0 3.4 1.1 4.2 2.4C14.8 7.1 16.2 6 18.2 6c3.6 0 6.3 3.8 5 7.5C21.5 18.3 14 23 14 23z" fill="#FF6B8B" stroke="#FFF" stroke-width="1.6" stroke-linejoin="round"/><circle cx="19.5" cy="8.5" r="2.2" fill="#FFD166"/></svg>`,
  },
];

const GAME_MAP = new Map<ActiveGame, MenuGameDef>(MENU_GAMES.map((g) => [g.id, g]));

interface TarsiDanceStep {
  danceClass: 'dance-wave' | 'dance-shimmy' | 'dance-peekaboo' | 'dance-jumpclap';
  spritePath: string;
  voiceKey: string;
  voiceFallback: string;
}

const TARSI_DANCE_STEPS: TarsiDanceStep[] = [
  {
    danceClass: 'dance-peekaboo',
    spritePath: 'assets/sprites/tarsi_senang.png',
    voiceKey: 'vo_menu_greet_1',
    voiceFallback: 'Cilukba! Tarsi di sini! Yuk main!',
  },
  {
    danceClass: 'dance-shimmy',
    spritePath: 'assets/sprites/tarsi_senang.png',
    voiceKey: 'vo_menu_greet_2',
    voiceFallback: 'Hore! Tarsi suka menari!',
  },
  {
    danceClass: 'dance-jumpclap',
    spritePath: 'assets/sprites/tarsi_ayo_lompat.png',
    voiceKey: 'vo_menu_greet_3',
    voiceFallback: 'Yey! Tepuk tangan! Ayo main!',
  },
  {
    danceClass: 'dance-wave',
    spritePath: 'assets/sprites/mascot_idle.png',
    voiceKey: 'vo_menu_greet_4',
    voiceFallback: 'Halo sahabat pintar! Ayo belajar!',
  },
  {
    danceClass: 'dance-shimmy',
    spritePath: 'assets/sprites/tarsi_senang.png',
    voiceKey: 'vo_menu_tarsi_hi',
    voiceFallback: 'Hai teman! Pilih permainanmu!',
  },
];

const DANCE_CLASSES = [
  'dance-wave',
  'dance-shimmy',
  'dance-peekaboo',
  'dance-jumpclap',
] as const;

export interface MainMenuCallbacks {
  onLaunchGame: (id: ActiveGame) => void;
  onToggleFavorite: (id: ActiveGame) => boolean;
  onOpenTrophyGallery: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onLogoTap: (voiceKey?: string, voiceFallback?: string) => void;
  onFirstInteraction: () => void;
  isMuted: () => boolean;
  getStars: () => number;
  getUnopenedStickerCount?: () => number;
}

const STAR_SVG_FILLED = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.92 5.92 6.53.95-4.73 4.61 1.12 6.51L12 17.32l-5.84 3.07 1.12-6.51L2.55 9.27l6.53-.95L12 2.4z" fill="#FFD166" stroke="#D98A12" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
const STAR_SVG_OUTLINE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.92 5.92 6.53.95-4.73 4.61 1.12 6.51L12 17.32l-5.84 3.07 1.12-6.51L2.55 9.27l6.53-.95L12 2.4z" fill="none" stroke="#BBA386" stroke-width="2" stroke-linejoin="round"/></svg>`;

const SPEAKER_ON_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4.2L13.5 5v14l-5.3-4.5H4z" fill="#5C3D1E"/><path d="M16.4 8.5a4.8 4.8 0 0 1 0 7" fill="none" stroke="#5C3D1E" stroke-width="2.3" stroke-linecap="round"/><path d="M18.9 6a8.2 8.2 0 0 1 0 12" fill="none" stroke="#5C3D1E" stroke-width="2.3" stroke-linecap="round"/></svg>`;
const SPEAKER_OFF_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4.2L13.5 5v14l-5.3-4.5H4z" fill="#5C3D1E"/><path d="M16.5 9.2l4.8 5.6M21.3 9.2l-4.8 5.6" fill="none" stroke="#5C3D1E" stroke-width="2.4" stroke-linecap="round"/></svg>`;

export class MainMenuController {
  private root: HTMLElement | null;
  private shelvesEl: HTMLElement | null;
  private settingsNameEl: HTMLElement | null;
  private trophyStarsEl: HTMLElement | null;
  private muteBtnEl: HTMLButtonElement | null;
  private kioskUnlockBtnEl: HTMLButtonElement | null;
  private kioskUnlockHintEl: HTMLElement | null;
  private logoBtnEl: HTMLButtonElement | null;
  private tarsiBuddyEl: HTMLButtonElement | null;
  private tarsiBuddyImgEl: HTMLImageElement | null;
  private callbacks: MainMenuCallbacks;
  private danceResetTimer: ReturnType<typeof setTimeout> | null = null;
  private idleDanceInterval: ReturnType<typeof setInterval> | null = null;
  private kioskHoldTimer: ReturnType<typeof setTimeout> | null = null;
  private kioskHintTimer: ReturnType<typeof setTimeout> | null = null;
  private kioskHoldPointerId: number | null = null;
  private danceStepIndex = 0;
  private idleCycleCount = 0;
  private visible = true;

  constructor(callbacks: MainMenuCallbacks) {
    this.callbacks = callbacks;
    this.root = document.getElementById('main-menu-overlay');
    this.shelvesEl = document.getElementById('menu-shelves');
    this.settingsNameEl = document.getElementById('menu-child-name');
    this.trophyStarsEl = document.getElementById('menu-trophy-stars');
    this.muteBtnEl = document.getElementById('menu-mute-btn') as HTMLButtonElement | null;
    this.kioskUnlockBtnEl = document.getElementById(
      'menu-kiosk-unlock-btn'
    ) as HTMLButtonElement | null;
    this.kioskUnlockHintEl = document.getElementById('menu-kiosk-unlock-hint');
    this.logoBtnEl = document.getElementById('menu-logo-btn') as HTMLButtonElement | null;
    this.tarsiBuddyEl = document.getElementById('menu-tarsi-buddy') as HTMLButtonElement | null;
    this.tarsiBuddyImgEl = document.getElementById('menu-tarsi-buddy-img') as HTMLImageElement | null;

    this.bindHeaderEvents();
    this.refreshHeader();
    this.renderShelves();
    this.startIdleDanceLoop();
  }

  private cancelKioskHold(showShortTapHint: boolean): void {
    if (this.kioskHoldTimer !== null) {
      clearTimeout(this.kioskHoldTimer);
      this.kioskHoldTimer = null;
    }
    this.kioskHoldPointerId = null;
    this.kioskUnlockBtnEl?.classList.remove('is-holding');
    if (showShortTapHint && this.kioskUnlockHintEl && getKioskMode()) {
      this.kioskUnlockHintEl.classList.add('visible');
      if (this.kioskHintTimer !== null) {
        clearTimeout(this.kioskHintTimer);
      }
      this.kioskHintTimer = setTimeout(() => {
        this.kioskUnlockHintEl?.classList.remove('visible');
        this.kioskHintTimer = null;
      }, 1800);
    } else if (!showShortTapHint) {
      if (this.kioskHintTimer !== null) {
        clearTimeout(this.kioskHintTimer);
        this.kioskHintTimer = null;
      }
      this.kioskUnlockHintEl?.classList.remove('visible');
    }
  }

  private bindHeaderEvents(): void {
    const trophyBtn = document.getElementById('menu-trophy-btn');
    if (trophyBtn) {
      trophyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        // Always accessible, including in Kiosk Mode!
        this.callbacks.onOpenTrophyGallery();
      });
    }

    const settingsBtn = document.getElementById('menu-settings-btn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (getKioskMode()) return;
        this.callbacks.onOpenSettings();
      });
    }

    if (this.muteBtnEl) {
      this.muteBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (getKioskMode()) return;
        this.callbacks.onToggleMute();
        this.refreshHeader();
      });
    }

    if (this.kioskUnlockBtnEl) {
      const unlockBtn = this.kioskUnlockBtnEl;
      unlockBtn.addEventListener('click', (e) => {
        // Single tap never opens settings in Kiosk Mode
        e.stopPropagation();
        e.preventDefault();
      });
      unlockBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (!getKioskMode()) return;
        if (this.kioskHoldPointerId !== null) return;
        this.kioskHoldPointerId = e.pointerId;
        if (this.kioskHintTimer !== null) {
          clearTimeout(this.kioskHintTimer);
          this.kioskHintTimer = null;
        }
        // Restart ring animation cleanly
        unlockBtn.classList.remove('is-holding');
        void unlockBtn.offsetWidth;
        unlockBtn.classList.add('is-holding');
        this.kioskUnlockHintEl?.classList.add('visible');

        this.kioskHoldTimer = setTimeout(() => {
          this.kioskHoldTimer = null;
          this.kioskHoldPointerId = null;
          unlockBtn.classList.remove('is-holding');
          this.kioskUnlockHintEl?.classList.remove('visible');
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            try {
              navigator.vibrate(25);
            } catch {
              // ignore
            }
          }
          this.callbacks.onOpenSettings();
        }, 1500);
      });

      const handleHoldEnd = (e: PointerEvent) => {
        if (this.kioskHoldPointerId !== e.pointerId) return;
        this.cancelKioskHold(true);
      };
      unlockBtn.addEventListener('pointerup', handleHoldEnd);
      unlockBtn.addEventListener('pointercancel', handleHoldEnd);
      unlockBtn.addEventListener('pointerleave', handleHoldEnd);
    }

    const handleMascotGreet = (e: Event) => {
      e.stopPropagation();
      const step = TARSI_DANCE_STEPS[this.danceStepIndex % TARSI_DANCE_STEPS.length];
      this.danceStepIndex = (this.danceStepIndex + 1) % TARSI_DANCE_STEPS.length;
      this.triggerLogoBounce();
      this.playTarsiDance(step);
      this.callbacks.onLogoTap(step.voiceKey, step.voiceFallback);
    };

    if (this.logoBtnEl) {
      this.logoBtnEl.addEventListener('click', handleMascotGreet);
    }

    if (this.tarsiBuddyEl) {
      this.tarsiBuddyEl.addEventListener('click', handleMascotGreet);
    }

    if (this.root) {
      // Unlock menu audio on first tap/scroll gesture inside the menu
      this.root.addEventListener(
        'pointerdown',
        (e) => {
          const target = e.target as HTMLElement | null;
          // If tapping directly on a game card play area, let game launch handle audio without welcome voice
          if (target?.closest('.menu-game-card') && !target.closest('.menu-fav-btn')) {
            return;
          }
          if (
            target?.closest('#menu-trophy-btn') ||
            target?.closest('#menu-mute-btn') ||
            target?.closest('#menu-kiosk-unlock-btn') ||
            target?.closest('#menu-logo-btn') ||
            target?.closest('#menu-tarsi-buddy')
          ) {
            return;
          }
          this.callbacks.onFirstInteraction();
        },
        { passive: true }
      );
    }
  }

  private startIdleDanceLoop(): void {
    if (this.idleDanceInterval !== null) return;
    this.idleDanceInterval = setInterval(() => {
      if (!this.visible) return;
      const step = TARSI_DANCE_STEPS[this.idleCycleCount % TARSI_DANCE_STEPS.length];
      this.idleCycleCount += 1;
      this.playTarsiDance(step);
    }, 5600);
  }

  private playTarsiDance(step: TarsiDanceStep): void {
    if (!this.tarsiBuddyEl) return;
    for (const cls of DANCE_CLASSES) {
      this.tarsiBuddyEl.classList.remove(cls);
    }
    this.tarsiBuddyEl.classList.remove('is-dancing');
    void this.tarsiBuddyEl.offsetWidth;

    if (this.tarsiBuddyImgEl && step.spritePath) {
      this.tarsiBuddyImgEl.src = step.spritePath;
    }
    this.tarsiBuddyEl.classList.add('is-dancing', step.danceClass);

    if (this.danceResetTimer !== null) {
      clearTimeout(this.danceResetTimer);
    }
    this.danceResetTimer = setTimeout(() => {
      if (this.tarsiBuddyEl) {
        for (const cls of DANCE_CLASSES) {
          this.tarsiBuddyEl.classList.remove(cls);
        }
        this.tarsiBuddyEl.classList.remove('is-dancing');
      }
      if (this.tarsiBuddyImgEl) {
        this.tarsiBuddyImgEl.src = 'assets/sprites/mascot_idle.png';
      }
      this.danceResetTimer = null;
    }, 1550);
  }

  public setVisible(show: boolean): void {
    this.visible = show;
    if (!this.root) return;
    this.root.classList.toggle('hidden', !show);
    if (show) {
      this.refreshHeader();
    }
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public refreshHeader(): void {
    const kiosk = getKioskMode();
    if (this.root) {
      this.root.classList.toggle('kiosk-mode', kiosk);
    }
    if (!kiosk) {
      this.cancelKioskHold(false);
    }
    if (this.settingsNameEl) {
      this.settingsNameEl.textContent = getChildName();
    }
    if (this.trophyStarsEl) {
      this.trophyStarsEl.textContent = String(Math.max(0, Math.floor(this.callbacks.getStars())));
    }
    const giftDot = document.getElementById('menu-trophy-gift-dot');
    if (giftDot) {
      const unopenedCount = this.callbacks.getUnopenedStickerCount?.() ?? 0;
      giftDot.classList.toggle('visible', unopenedCount > 0);
      giftDot.textContent = unopenedCount > 1 ? `🎁 ${unopenedCount}` : '🎁';
    }
    if (this.muteBtnEl) {
      const muted = this.callbacks.isMuted();
      this.muteBtnEl.classList.toggle('is-muted', muted);
      this.muteBtnEl.innerHTML = muted ? SPEAKER_OFF_SVG : SPEAKER_ON_SVG;
      this.muteBtnEl.setAttribute('aria-label', muted ? 'Nyalakan suara' : 'Matikan suara');
      this.muteBtnEl.setAttribute('aria-pressed', muted ? 'true' : 'false');
    }
  }

  public triggerLogoBounce(): void {
    if (!this.logoBtnEl) return;
    this.logoBtnEl.classList.remove('tarsi-bounce');
    void this.logoBtnEl.offsetWidth;
    this.logoBtnEl.classList.add('tarsi-bounce');
  }

  private favShelfEl: HTMLElement | null = null;
  private favTrackEl: HTMLElement | null = null;
  private favCountEl: HTMLElement | null = null;
  private favCardCache = new Map<ActiveGame, HTMLElement>();
  private categoryShelvesBuilt = false;

  public renderShelves(): void {
    if (!this.shelvesEl) return;

    const favorites = getFavoriteGames();
    const favSet = new Set<ActiveGame>(favorites);

    // Build persistent Ketuk & Dengar and Geser & Kreasi shelves once so images never re-decode
    if (!this.categoryShelvesBuilt) {
      this.categoryShelvesBuilt = true;

      // Pre-create Favorit shelf (hidden when empty)
      this.favShelfEl = this.buildShelfElement({
        key: 'favorit',
        icon: '⭐',
        title: 'Favorit',
        badgeBg: '#FFF3C4',
        badgeBorder: '#F4B942',
        badgeText: '#8C5200',
        games: [],
        favSet,
        isFavoriteShelf: true,
      });
      this.favTrackEl = this.favShelfEl.querySelector<HTMLElement>('.menu-shelf-track');
      this.favCountEl = this.favShelfEl.querySelector<HTMLElement>('.menu-shelf-count');

      // Pre-warm Favorit card cache so toggling a favorite displays an already-decoded image instantly
      for (const game of MENU_GAMES) {
        this.favCardCache.set(game.id, this.buildGameCard(game, true));
      }

      const ketukShelf = this.buildShelfElement({
        key: 'ketuk',
        icon: '🎵',
        title: 'Ketuk & Dengar',
        badgeBg: '#EFE8FF',
        badgeBorder: '#B99CF7',
        badgeText: '#5A38A8',
        games: MENU_GAMES.filter((g) => g.shelf === 'ketuk'),
        favSet,
        isFavoriteShelf: false,
      });

      const kreasiShelf = this.buildShelfElement({
        key: 'kreasi',
        icon: '🎨',
        title: 'Geser & Kreasi',
        badgeBg: '#E7F9F0',
        badgeBorder: '#75D2A3',
        badgeText: '#1E7A4C',
        games: MENU_GAMES.filter((g) => g.shelf === 'kreasi'),
        favSet,
        isFavoriteShelf: false,
      });

      this.shelvesEl.innerHTML = '';
      this.shelvesEl.append(this.favShelfEl, ketukShelf, kreasiShelf);
    }

    // 1. Update Favorit shelf visibility and cards (reusing cached nodes for instant images)
    if (this.favShelfEl && this.favTrackEl && this.favCountEl) {
      const favGames = favorites
        .map((id) => GAME_MAP.get(id))
        .filter((g): g is MenuGameDef => Boolean(g));

      this.favShelfEl.classList.toggle('hidden', favGames.length === 0);
      this.favCountEl.textContent = String(favGames.length);

      const prevScroll = this.favTrackEl.scrollLeft;
      const frag = document.createDocumentFragment();
      for (const game of favGames) {
        let card = this.favCardCache.get(game.id);
        if (!card) {
          card = this.buildGameCard(game, true);
          this.favCardCache.set(game.id, card);
        }
        frag.appendChild(card);
      }
      this.favTrackEl.replaceChildren(frag);
      this.favTrackEl.scrollLeft = prevScroll;
    }

    // 2. Sync star button visuals across all mounted cards in-place
    this.shelvesEl.querySelectorAll<HTMLElement>('.menu-fav-btn').forEach((btn) => {
      const id = btn.dataset.favGame as ActiveGame | undefined;
      if (!id) return;
      const game = GAME_MAP.get(id);
      const isFav = favSet.has(id);
      btn.classList.toggle('is-fav', isFav);
      btn.setAttribute('aria-pressed', isFav ? 'true' : 'false');
      if (game) {
        btn.setAttribute(
          'aria-label',
          isFav ? `Hapus ${game.title} dari Favorit` : `Tambah ${game.title} ke Favorit`
        );
      }
      btn.innerHTML = isFav ? STAR_SVG_FILLED : STAR_SVG_OUTLINE;
    });
  }

  private buildShelfElement(opts: {
    key: string;
    icon: string;
    title: string;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
    games: MenuGameDef[];
    favSet: Set<ActiveGame>;
    isFavoriteShelf: boolean;
  }): HTMLElement {
    const section = document.createElement('section');
    section.className = `menu-shelf${opts.isFavoriteShelf ? ' menu-shelf-favorite' : ''}`;
    section.dataset.shelf = opts.key;

    const head = document.createElement('div');
    head.className = 'menu-shelf-head';

    const labelPill = document.createElement('div');
    labelPill.className = 'menu-shelf-title-pill';
    labelPill.style.background = opts.badgeBg;
    labelPill.style.borderColor = opts.badgeBorder;
    labelPill.style.color = opts.badgeText;

    const iconSpan = document.createElement('span');
    iconSpan.className = 'menu-shelf-icon';
    iconSpan.textContent = opts.icon;

    const titleSpan = document.createElement('span');
    titleSpan.className = 'menu-shelf-title';
    titleSpan.textContent = opts.title;

    const countSpan = document.createElement('span');
    countSpan.className = 'menu-shelf-count';
    countSpan.textContent = String(opts.games.length);

    labelPill.append(iconSpan, titleSpan, countSpan);
    head.appendChild(labelPill);

    // Desktop quick-scroll arrows (hidden on touch/coarse devices via CSS)
    const navGroup = document.createElement('div');
    navGroup.className = 'menu-shelf-nav';

    const leftBtn = document.createElement('button');
    leftBtn.type = 'button';
    leftBtn.className = 'menu-shelf-arrow';
    leftBtn.setAttribute('aria-label', `Geser ${opts.title} ke kiri`);
    leftBtn.textContent = '‹';

    const rightBtn = document.createElement('button');
    rightBtn.type = 'button';
    rightBtn.className = 'menu-shelf-arrow';
    rightBtn.setAttribute('aria-label', `Geser ${opts.title} ke kanan`);
    rightBtn.textContent = '›';

    navGroup.append(leftBtn, rightBtn);
    head.appendChild(navGroup);

    const track = document.createElement('div');
    track.className = 'menu-shelf-track';
    track.dataset.shelfKey = opts.key;
    track.setAttribute('role', 'list');

    leftBtn.addEventListener('click', () => {
      this.callbacks.onFirstInteraction();
      track.scrollBy({ left: -Math.max(220, track.clientWidth * 0.65), behavior: 'smooth' });
    });
    rightBtn.addEventListener('click', () => {
      this.callbacks.onFirstInteraction();
      track.scrollBy({ left: Math.max(220, track.clientWidth * 0.65), behavior: 'smooth' });
    });

    for (const game of opts.games) {
      track.appendChild(this.buildGameCard(game, opts.favSet.has(game.id)));
    }

    section.append(head, track);
    return section;
  }

  private buildGameCard(game: MenuGameDef, isFav: boolean): HTMLElement {
    const card = document.createElement('div');
    card.className = 'menu-game-card';
    card.dataset.game = game.id;
    card.setAttribute('role', 'listitem');
    card.style.setProperty('--card-bg', game.bgTint);
    card.style.setProperty('--card-border', game.borderColor);
    card.style.setProperty('--card-accent', game.accentColor);
    card.style.setProperty('--card-shadow', game.accentShadow);

    // Primary interactive launch surface covering the whole card (no separate "Main!" button)
    const launchEl = document.createElement('div');
    launchEl.className = 'menu-card-launch';
    launchEl.tabIndex = 0;
    launchEl.dataset.game = game.id;
    launchEl.setAttribute('role', 'button');
    launchEl.setAttribute('aria-label', `Main ${game.title}`);

    const artWrap = document.createElement('div');
    artWrap.className = `menu-card-art menu-card-anim-${game.id}`;

    // Subtle visual cue badge in top-left corner so non-reading toddlers get instant context
    if (game.cueHtml) {
      const cueEl = document.createElement('span');
      cueEl.className = 'menu-card-cue';
      cueEl.setAttribute('aria-hidden', 'true');
      cueEl.innerHTML = game.cueHtml;
      artWrap.appendChild(cueEl);
    }

    const img = document.createElement('img');
    img.className = 'menu-card-tarsi-img';
    img.src = game.spritePath;
    img.alt = game.title;
    img.draggable = false;
    img.loading = 'eager';
    artWrap.appendChild(img);

    const info = document.createElement('div');
    info.className = 'menu-card-info';

    const titleEl = document.createElement('div');
    titleEl.className = 'menu-card-title';
    titleEl.textContent = game.title;

    const subEl = document.createElement('div');
    subEl.className = 'menu-card-sub';
    subEl.textContent = game.subtitle;

    info.append(titleEl, subEl);
    launchEl.append(artWrap, info);

    launchEl.addEventListener('click', () => {
      this.callbacks.onLaunchGame(game.id);
    });
    launchEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.callbacks.onLaunchGame(game.id);
      }
    });

    // Top-right favorite star toggle (44x44px minimum target for parents)
    const favEl = document.createElement('div');
    favEl.className = `menu-fav-btn${isFav ? ' is-fav' : ''}`;
    favEl.tabIndex = 0;
    favEl.dataset.favGame = game.id;
    favEl.setAttribute('role', 'button');
    favEl.setAttribute('aria-pressed', isFav ? 'true' : 'false');
    favEl.setAttribute(
      'aria-label',
      isFav ? `Hapus ${game.title} dari Favorit` : `Tambah ${game.title} ke Favorit`
    );
    favEl.innerHTML = isFav ? STAR_SVG_FILLED : STAR_SVG_OUTLINE;

    const handleFavToggle = (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
      if (getKioskMode()) return;
      const nowFav = this.callbacks.onToggleFavorite(game.id);
      this.renderShelves();
      if (nowFav && this.shelvesEl) {
        this.shelvesEl
          .querySelectorAll<HTMLElement>(`.menu-fav-btn[data-fav-game="${game.id}"]`)
          .forEach((btn) => {
            btn.classList.add('pop');
          });
      }
    };

    favEl.addEventListener('click', handleFavToggle);
    favEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        handleFavToggle(e);
      }
    });

    card.append(launchEl, favEl);
    return card;
  }

  public dispose(): void {
    if (this.danceResetTimer !== null) {
      clearTimeout(this.danceResetTimer);
      this.danceResetTimer = null;
    }
    if (this.idleDanceInterval !== null) {
      clearInterval(this.idleDanceInterval);
      this.idleDanceInterval = null;
    }
    if (this.kioskHoldTimer !== null) {
      clearTimeout(this.kioskHoldTimer);
      this.kioskHoldTimer = null;
    }
    if (this.kioskHintTimer !== null) {
      clearTimeout(this.kioskHintTimer);
      this.kioskHintTimer = null;
    }
  }
}
