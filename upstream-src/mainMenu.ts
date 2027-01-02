import { CERITA_STORIES } from './ceritaData';
import { getChildName, getFavoriteGames, getKioskMode, getNightMode } from './childProfile';
import type { ActiveGame, CeritaStoryDef, CeritaStoryId } from './types';

export type MenuCategoryId =
  | 'favorit'
  | 'sensorik'
  | 'kognitif'
  | 'kreasi'
  | 'aktivitas_sosial'
  | 'buku_cerita';

export interface MenuCategoryTabDef {
  id: MenuCategoryId;
  iconPath: string;
  label: string;
  bgTint: string;
  borderColor: string;
  activeBg: string;
  activeShadow: string;
  textColor: string;
}

export const MENU_CATEGORY_TABS: MenuCategoryTabDef[] = [
  {
    id: 'favorit',
    iconPath: 'assets/sprites/menu_tab_favorit.png',
    label: 'Favorit',
    bgTint: '#FFF5CC',
    borderColor: '#F4B942',
    activeBg: '#E69B12',
    activeShadow: '#B57206',
    textColor: '#8C5200',
  },
  {
    id: 'sensorik',
    iconPath: 'assets/sprites/menu_tab_sensorik.png',
    label: 'Sensorik',
    bgTint: '#F2ECFF',
    borderColor: '#C2AFF7',
    activeBg: '#845EF7',
    activeShadow: '#5F3DC4',
    textColor: '#5234A6',
  },
  {
    id: 'kognitif',
    iconPath: 'assets/sprites/menu_tab_kognitif.png',
    label: 'Kognitif',
    bgTint: '#ECF7FF',
    borderColor: '#8CCBF0',
    activeBg: '#3A9AD9',
    activeShadow: '#2272A8',
    textColor: '#1D6294',
  },
  {
    id: 'kreasi',
    iconPath: 'assets/sprites/menu_tab_kreasi.png',
    label: 'Kreasi',
    bgTint: '#E9FBF2',
    borderColor: '#82DBAE',
    activeBg: '#3BB273',
    activeShadow: '#23824F',
    textColor: '#1E7A4C',
  },
  {
    id: 'aktivitas_sosial',
    iconPath: 'assets/sprites/menu_tab_aktivitas.png',
    label: 'Aktivitas & Sosial',
    bgTint: '#FFF0F5',
    borderColor: '#F8ADC8',
    activeBg: '#E85D8A',
    activeShadow: '#BD3B66',
    textColor: '#A62D57',
  },
  {
    id: 'buku_cerita',
    iconPath: 'assets/sprites/menu_tab_cerita.png',
    label: 'Buku Cerita',
    bgTint: '#FFF4E6',
    borderColor: '#F7B977',
    activeBg: '#E86A4A',
    activeShadow: '#C24729',
    textColor: '#9C3B1E',
  },
];

export interface MenuGameDef {
  id: ActiveGame;
  title: string;
  subtitle: string;
  bgTint: string;
  borderColor: string;
  accentColor: string;
  accentShadow: string;
  spritePath: string;
  category: Exclude<MenuCategoryId, 'favorit'>;
  isNew?: boolean;
  cueHtml: string;
}

export const MENU_GAMES: MenuGameDef[] = [
  // ================= BUKU CERITA (Sticker entry; tab renders individual story cards) =================
  {
    id: 'cerita',
    title: 'Buku Cerita',
    subtitle: 'Cerita interaktif Tarsi!',
    bgTint: '#FFF5E8',
    borderColor: '#F7B977',
    accentColor: '#E86A4A',
    accentShadow: '#C24729',
    spritePath: 'assets/sprites/menu_card_cerita.png',
    category: 'buku_cerita',
    isNew: true,
    cueHtml: `<span class="menu-cue-pill" style="background:#E86A4A">BARU</span>`,
  },

  // ================= SENSORIK (5 games) =================
  {
    id: 'suara',
    title: 'TepuQ Suara',
    subtitle: 'Dengar bunyinya!',
    bgTint: '#F5F0FF',
    borderColor: '#C5B3FB',
    accentColor: '#9775FA',
    accentShadow: '#6F4CE0',
    spritePath: 'assets/sprites/menu_card_suara.png',
    category: 'sensorik',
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
    category: 'sensorik',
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
    category: 'sensorik',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="#D4F7F2" stroke="#2BB3A3" stroke-width="2.6"/><line x1="17.5" y1="17.5" x2="24" y2="24" stroke="#1D8A7E" stroke-width="3.2" stroke-linecap="round"/></svg>`,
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
    category: 'sensorik',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="10" cy="18" r="6" fill="#7ED957" stroke="#2D8A35" stroke-width="1.8"/><circle cx="18" cy="18" r="6" fill="#7ED957" stroke="#2D8A35" stroke-width="1.8"/><circle cx="14" cy="14" r="6.5" fill="#9EE083" stroke="#2D8A35" stroke-width="1.8"/><circle cx="11.5" cy="8.5" r="2.2" fill="#FFFDF9" stroke="#FF6B9D" stroke-width="1.4"/><circle cx="16.5" cy="8.5" r="2.2" fill="#FFFDF9" stroke="#FF6B9D" stroke-width="1.4"/></svg>`,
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
    category: 'sensorik',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="9" fill="#FFE699" stroke="#F4A926" stroke-width="2.2"/><circle cx="11" cy="12.5" r="1.6" fill="#5C3D1E"/><circle cx="17" cy="12.5" r="1.6" fill="#5C3D1E"/><path d="M10.5 16.8q3.5 3 7 0" fill="none" stroke="#5C3D1E" stroke-width="2" stroke-linecap="round"/></svg>`,
  },

  // ================= KOGNITIF (7 games) =================
  {
    id: 'bentuk',
    title: 'TariQ Bentuk',
    subtitle: 'Pasang bentuknya!',
    bgTint: '#EDFAF3',
    borderColor: '#7FD4A8',
    accentColor: '#52C488',
    accentShadow: '#2B9348',
    spritePath: 'assets/sprites/menu_card_bentuk.png',
    category: 'kognitif',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="9" cy="18" r="5" fill="#FF6B6B" stroke="#FFF" stroke-width="1.4"/><polygon points="18,6 24,18 12,18" fill="#4EA8DE" stroke="#FFF" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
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
    category: 'kognitif',
    cueHtml: `<span class="menu-cue-pill" style="background:#5B7CFA">1·2·3</span>`,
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
    category: 'kognitif',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="10.5" cy="14" r="7.5" fill="#FFD166" stroke="#2D8A35" stroke-width="2"/><circle cx="22" cy="18.2" r="3.6" fill="#4EA8DE" stroke="#2D8A35" stroke-width="1.8"/></svg>`,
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
    category: 'kognitif',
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
    category: 'kognitif',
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
    category: 'kognitif',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="15" r="8" fill="#2F3A52" stroke="#6C5CE7" stroke-width="2"/><path d="M9 10l-1.5-4.5 4.2 2.2M19 10l1.5-4.5-4.2 2.2" fill="#2F3A52" stroke="#6C5CE7" stroke-width="1.6" stroke-linejoin="round"/><text x="14" y="19" text-anchor="middle" font-size="11" font-weight="bold" fill="#FFD166">?</text></svg>`,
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
    category: 'kognitif',
    cueHtml: `<span class="menu-cue-pill" style="background:#36B37E">A·B</span>`,
  },

  // ================= KREASI (4 games) =================
  {
    id: 'warna',
    title: 'TepuQ Mewarnai',
    subtitle: 'Warnai gambarnya!',
    bgTint: '#FFF0F7',
    borderColor: '#FFACD2',
    accentColor: '#FF6B9D',
    accentShadow: '#D44276',
    spritePath: 'assets/sprites/menu_card_warna.png',
    category: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 4c-5.5 0-10 4-10 9.2 0 4.8 3.8 8.8 8.6 8.8 1.4 0 2.4-.9 2.4-2.1 0-.6-.2-1.1-.6-1.5-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4c3.2 0 5.7-2.4 5.7-5.4C24 6.5 19.6 4 14 4z" fill="#FFF3DC" stroke="#FF6B9D" stroke-width="2"/><circle cx="9.5" cy="11.5" r="1.8" fill="#FF6B6B"/><circle cx="13.5" cy="8.5" r="1.8" fill="#FFD166"/><circle cx="18" cy="10" r="1.8" fill="#4EA8DE"/></svg>`,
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
    category: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M6 22l3-8 9-9 4 4-9 9-7 4z" fill="#FFD166" stroke="#3A9AD9" stroke-width="2" stroke-linejoin="round"/></svg>`,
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
    category: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 21 Q 10 8, 16 15 T 24 7" fill="none" stroke="#FF6B8B" stroke-width="2.8" stroke-dasharray="3.5 3" stroke-linecap="round"/><circle cx="24" cy="7" r="3" fill="#FFD166" stroke="#E89B1E" stroke-width="1.3"/></svg>`,
  },
  {
    id: 'musik',
    title: 'TepuQ Musik',
    subtitle: 'Ketuk alat musiknya!',
    bgTint: '#FFF6E8',
    borderColor: '#FFC178',
    accentColor: '#FF922B',
    accentShadow: '#D96B0F',
    spritePath: 'assets/sprites/menu_card_musik.png',
    category: 'kreasi',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M11 20V8l11-2v12" fill="none" stroke="#FF922B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.5" cy="20" r="3.2" fill="#FF6B6B"/><circle cx="19.5" cy="18" r="3.2" fill="#FFD166"/></svg>`,
  },
  {
    id: 'stempel',
    title: 'TepuQ Stempel',
    subtitle: 'Tempel stiker seru!',
    bgTint: '#E9FBF2',
    borderColor: '#82DBAE',
    accentColor: '#3BB273',
    accentShadow: '#23824F',
    spritePath: 'assets/sprites/menu_card_stempel.png',
    category: 'kreasi',
    isNew: true,
    cueHtml: `<span class="menu-cue-pill" style="background:#3BB273">BARU</span>`,
  },

  // ================= AKTIVITAS & SOSIAL (6 games) =================
  {
    id: 'ayo',
    title: 'TepuQ Ayo',
    subtitle: 'Ayo gerak bersama!',
    bgTint: '#ECF7FF',
    borderColor: '#8CCBF0',
    accentColor: '#4EA8DE',
    accentShadow: '#2B7BB9',
    spritePath: 'assets/sprites/menu_card_ayo.png',
    category: 'aktivitas_sosial',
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
    category: 'aktivitas_sosial',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="10" cy="11" r="4" fill="#A8E6FF" stroke="#4EA8DE" stroke-width="1.6"/><circle cx="18.5" cy="9" r="3" fill="#FFF" stroke="#4EA8DE" stroke-width="1.5"/><circle cx="17" cy="18" r="4.5" fill="#D4F7FF" stroke="#4EA8DE" stroke-width="1.6"/></svg>`,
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
    category: 'aktivitas_sosial',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="10" cy="16" r="5" fill="#A8E6FF" stroke="#2BB3A3" stroke-width="1.8"/><circle cx="18.5" cy="11" r="4" fill="#FFF" stroke="#2BB3A3" stroke-width="1.7"/><circle cx="19" cy="20" r="2.8" fill="#FFD166" stroke="#2BB3A3" stroke-width="1.4"/></svg>`,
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
    category: 'aktivitas_sosial',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 23s-7.5-4.7-9.2-9.5C3.5 9.8 6.2 6 9.8 6c2 0 3.4 1.1 4.2 2.4C14.8 7.1 16.2 6 18.2 6c3.6 0 6.3 3.8 5 7.5C21.5 18.3 14 23 14 23z" fill="#FF6B8B" stroke="#FFF" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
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
    category: 'aktivitas_sosial',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 23s-7.5-4.7-9.2-9.5C3.5 9.8 6.2 6 9.8 6c2 0 3.4 1.1 4.2 2.4C14.8 7.1 16.2 6 18.2 6c3.6 0 6.3 3.8 5 7.5C21.5 18.3 14 23 14 23z" fill="#FF6B8B" stroke="#FFF" stroke-width="1.6" stroke-linejoin="round"/><circle cx="19.5" cy="8.5" r="2.2" fill="#FFD166"/></svg>`,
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
    category: 'aktivitas_sosial',
    cueHtml: `<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="4" y="5" width="20" height="15" rx="6" fill="#FFFDF9" stroke="#E85D8A" stroke-width="2"/><path d="M10 20l-2 4 5-4" fill="#FFFDF9" stroke="#E85D8A" stroke-width="2" stroke-linejoin="round"/><path d="M14 16s-3.6-2.3-4.4-4.6c-.6-1.8.7-3.4 2.4-3.4 1 0 1.6.5 2 1.2.4-.7 1-1.2 2-1.2 1.7 0 3 1.6 2.4 3.4-.8 2.3-4.4 4.6-4.4 4.6z" fill="#FF6B8B"/></svg>`,
  },
];

const GAME_MAP = new Map<ActiveGame, MenuGameDef>(MENU_GAMES.map((g) => [g.id, g]));

interface TarsiVoiceInvite {
  voiceKey: string;
  voiceFallback: string;
  cheerText: string;
}

const TARSI_VOICE_INVITES: TarsiVoiceInvite[] = [
  {
    voiceKey: 'vo_menu_greet_1',
    voiceFallback: 'Cilukba! Tarsi di sini! Yuk main!',
    cheerText: 'Cilukba! Yuk main bersama Tarsi!',
  },
  {
    voiceKey: 'vo_menu_greet_3',
    voiceFallback: 'Yey! Tepuk tangan! Ayo main!',
    cheerText: 'Yey! Ayo main bersama!',
  },
  {
    voiceKey: 'vo_menu_greet_4',
    voiceFallback: 'Halo sahabat pintar! Ayo belajar!',
    cheerText: 'Halo sahabat pintar! Ayo belajar!',
  },
  {
    voiceKey: 'vo_menu_tarsi_hi',
    voiceFallback: 'Hai teman! Pilih permainanmu!',
    cheerText: 'Hai teman! Pilih permainanmu!',
  },
  {
    voiceKey: 'vo_menu_greet_2',
    voiceFallback: 'Hore! Tarsi suka menari!',
    cheerText: 'Hore! Tarsi senang bermain!',
  },
];

const FIRST_IDLE_INVITE_MS = 8500;
const REPEAT_IDLE_INVITE_MS = 13500;

export interface MainMenuCallbacks {
  onLaunchGame: (id: ActiveGame) => void;
  onLaunchStory: (storyId: CeritaStoryId) => void;
  onLaunchTidur: () => void;
  onToggleNightMode: () => boolean;
  onToggleFavorite: (id: ActiveGame) => boolean;
  onOpenTrophyGallery: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onLogoTap: (voiceKey?: string, voiceFallback?: string) => void;
  onIdleInvite: (voiceKey: string, voiceFallback: string) => boolean;
  onFirstInteraction: () => void;
  onNightSkyTap?: (clientX: number, clientY: number) => void;
  isMuted: () => boolean;
  getStars: () => number;
  getUnopenedStickerCount?: () => number;
}

const STAR_SVG_FILLED = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.92 5.92 6.53.95-4.73 4.61 1.12 6.51L12 17.32l-5.84 3.07 1.12-6.51L2.55 9.27l6.53-.95L12 2.4z" fill="#FFD166" stroke="#D98A12" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
const STAR_SVG_OUTLINE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.92 5.92 6.53.95-4.73 4.61 1.12 6.51L12 17.32l-5.84 3.07 1.12-6.51L2.55 9.27l6.53-.95L12 2.4z" fill="none" stroke="#BBA386" stroke-width="2" stroke-linejoin="round"/></svg>`;

const SPEAKER_ON_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4.2L13.5 5v14l-5.3-4.5H4z" fill="currentColor"/><path d="M16.4 8.5a4.8 4.8 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><path d="M18.9 6a8.2 8.2 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>`;
const SPEAKER_OFF_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4.2L13.5 5v14l-5.3-4.5H4z" fill="currentColor"/><path d="M16.5 9.2l4.8 5.6M21.3 9.2l-4.8 5.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;

const MOON_THEME_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.2 14.8A7.8 7.8 0 0 1 9.2 4.8a8 8 0 1 0 10 10z" fill="#5D6CC8" stroke="#3D4AA6" stroke-width="1.6" stroke-linejoin="round"/><path d="M17.5 4.2l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="#F4A926"/></svg>`;
const SUN_THEME_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.8" fill="#FFD166" stroke="#F4A926" stroke-width="1.6"/><g stroke="#FFD166" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="2.4" x2="12" y2="4.6"/><line x1="12" y1="19.4" x2="12" y2="21.6"/><line x1="2.4" y1="12" x2="4.6" y2="12"/><line x1="19.4" y1="12" x2="21.6" y2="12"/><line x1="5.2" y1="5.2" x2="6.8" y2="6.8"/><line x1="17.2" y1="17.2" x2="18.8" y2="18.8"/><line x1="18.8" y1="5.2" x2="17.2" y2="6.8"/><line x1="6.8" y1="17.2" x2="5.2" y2="18.8"/></g></svg>`;

export class MainMenuController {
  private root: HTMLElement | null;
  private tabsEl: HTMLElement | null;
  private gridScrollEl: HTMLElement | null;
  private gridEl: HTMLElement | null;
  private settingsNameEl: HTMLElement | null;
  private trophyStarsEl: HTMLElement | null;
  private muteBtnEl: HTMLButtonElement | null;
  private themeBtnEl: HTMLButtonElement | null;
  private sleepBtnEl: HTMLButtonElement | null;
  private kioskUnlockBtnEl: HTMLButtonElement | null;
  private kioskUnlockHintEl: HTMLElement | null;
  private logoBtnEl: HTMLButtonElement | null;
  private idleCheerPillEl: HTMLElement | null;
  private callbacks: MainMenuCallbacks;
  private idleCheckInterval: ReturnType<typeof setInterval> | null = null;
  private cheerHideTimer: ReturnType<typeof setTimeout> | null = null;
  private kioskHoldTimer: ReturnType<typeof setTimeout> | null = null;
  private kioskHintTimer: ReturnType<typeof setTimeout> | null = null;
  private kioskHoldPointerId: number | null = null;
  private inviteIndex = 0;
  private lastActivityAt = Date.now();
  private hasPlayedIdleSinceActivity = false;
  private visible = true;

  private activeCategory: MenuCategoryId;
  private userSelectedTab = false;
  private tabButtons = new Map<MenuCategoryId, HTMLButtonElement>();
  private cardCache = new Map<ActiveGame, HTMLElement>();
  private storyCardCache = new Map<CeritaStoryId, HTMLElement>();
  private tabsBuilt = false;

  constructor(callbacks: MainMenuCallbacks) {
    this.callbacks = callbacks;
    this.activeCategory = getFavoriteGames().length > 0 ? 'favorit' : 'sensorik';
    this.root = document.getElementById('main-menu-overlay');
    this.tabsEl = document.getElementById('menu-tabs');
    this.gridScrollEl = document.getElementById('menu-grid-scroll');
    this.gridEl = document.getElementById('menu-grid');
    this.settingsNameEl = document.getElementById('menu-child-name');
    this.trophyStarsEl = document.getElementById('menu-trophy-stars');
    this.muteBtnEl = document.getElementById('menu-mute-btn') as HTMLButtonElement | null;
    this.themeBtnEl = document.getElementById('menu-theme-btn') as HTMLButtonElement | null;
    this.sleepBtnEl = document.getElementById('menu-sleep-btn') as HTMLButtonElement | null;
    this.kioskUnlockBtnEl = document.getElementById(
      'menu-kiosk-unlock-btn'
    ) as HTMLButtonElement | null;
    this.kioskUnlockHintEl = document.getElementById('menu-kiosk-unlock-hint');
    this.logoBtnEl = document.getElementById('menu-logo-btn') as HTMLButtonElement | null;
    this.idleCheerPillEl = document.getElementById('menu-idle-cheer-pill');

    this.bindHeaderEvents();
    this.refreshHeader();
    this.renderShelves();
    this.startIdleInviteLoop();
  }

  public getActiveCategory(): MenuCategoryId {
    return this.activeCategory;
  }

  public onProfileHydrated(): void {
    if (!this.userSelectedTab) {
      this.activeCategory = getFavoriteGames().length > 0 ? 'favorit' : 'sensorik';
    }
    this.refreshHeader();
    this.renderShelves();
  }

  public selectCategory(category: MenuCategoryId): void {
    this.userSelectedTab = true;
    this.markActivity();
    const favorites = getFavoriteGames();
    if (category === 'favorit' && favorites.length === 0) {
      this.activeCategory = 'sensorik';
    } else {
      this.activeCategory = category;
    }
    this.renderShelves();
    if (this.gridScrollEl) {
      this.gridScrollEl.scrollTop = 0;
    }
  }

  private markActivity(): void {
    this.lastActivityAt = Date.now();
    this.hasPlayedIdleSinceActivity = false;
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
        this.markActivity();
        this.callbacks.onOpenTrophyGallery();
      });
    }

    if (this.sleepBtnEl) {
      this.sleepBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.markActivity();
        this.callbacks.onLaunchTidur();
      });
    }

    const settingsBtn = document.getElementById('menu-settings-btn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.markActivity();
        if (getKioskMode()) return;
        this.callbacks.onOpenSettings();
      });
    }

    if (this.themeBtnEl) {
      this.themeBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.markActivity();
        if (getKioskMode()) return;
        this.callbacks.onToggleNightMode();
        this.refreshHeader();
      });
    }

    if (this.muteBtnEl) {
      this.muteBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.markActivity();
        if (getKioskMode()) return;
        this.callbacks.onToggleMute();
        this.refreshHeader();
      });
    }

    if (this.kioskUnlockBtnEl) {
      const unlockBtn = this.kioskUnlockBtnEl;
      unlockBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
      });
      unlockBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.markActivity();
        if (!getKioskMode()) return;
        if (this.kioskHoldPointerId !== null) return;
        this.kioskHoldPointerId = e.pointerId;
        if (this.kioskHintTimer !== null) {
          clearTimeout(this.kioskHintTimer);
          this.kioskHintTimer = null;
        }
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

    if (this.logoBtnEl) {
      this.logoBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.markActivity();
        const invite = TARSI_VOICE_INVITES[this.inviteIndex % TARSI_VOICE_INVITES.length];
        this.inviteIndex = (this.inviteIndex + 1) % TARSI_VOICE_INVITES.length;
        this.triggerLogoBounce();
        this.showCheerPill(invite.cheerText);
        this.callbacks.onLogoTap(invite.voiceKey, invite.voiceFallback);
      });
    }

    if (this.gridScrollEl) {
      this.gridScrollEl.addEventListener(
        'scroll',
        () => {
          this.markActivity();
        },
        { passive: true }
      );
    }

    if (this.root) {
      this.root.addEventListener(
        'pointerdown',
        (e) => {
          this.markActivity();
          const target = e.target as HTMLElement | null;
          if (target?.closest('.menu-game-card') && !target.closest('.menu-fav-btn')) {
            return;
          }
          if (
            target?.closest('#menu-trophy-btn') ||
            target?.closest('#menu-sleep-btn') ||
            target?.closest('#menu-settings-btn') ||
            target?.closest('#menu-theme-btn') ||
            target?.closest('#menu-mute-btn') ||
            target?.closest('#menu-kiosk-unlock-btn') ||
            target?.closest('#menu-logo-btn') ||
            target?.closest('.menu-tab-btn') ||
            target?.closest('button') ||
            target?.closest('[role="button"]')
          ) {
            return;
          }
          if (getNightMode()) {
            this.callbacks.onNightSkyTap?.(e.clientX, e.clientY);
          } else {
            this.callbacks.onFirstInteraction();
          }
        },
        { passive: true }
      );
    }
  }

  private startIdleInviteLoop(): void {
    if (this.idleCheckInterval !== null) return;
    this.idleCheckInterval = setInterval(() => {
      if (!this.visible) return;
      const now = Date.now();
      const threshold = this.hasPlayedIdleSinceActivity
        ? REPEAT_IDLE_INVITE_MS
        : FIRST_IDLE_INVITE_MS;
      if (now - this.lastActivityAt < threshold) return;

      const invite = TARSI_VOICE_INVITES[this.inviteIndex % TARSI_VOICE_INVITES.length];
      this.inviteIndex = (this.inviteIndex + 1) % TARSI_VOICE_INVITES.length;
      this.lastActivityAt = now;
      this.hasPlayedIdleSinceActivity = true;

      const cheered = this.callbacks.onIdleInvite(invite.voiceKey, invite.voiceFallback);
      if (cheered) {
        this.triggerLogoBounce();
        this.showCheerPill(invite.cheerText);
      }
    }, 1000);
  }

  private showCheerPill(text: string): void {
    if (!this.idleCheerPillEl) return;
    this.idleCheerPillEl.textContent = text;
    this.idleCheerPillEl.classList.add('visible');
    if (this.cheerHideTimer !== null) {
      clearTimeout(this.cheerHideTimer);
    }
    this.cheerHideTimer = setTimeout(() => {
      this.idleCheerPillEl?.classList.remove('visible');
      this.cheerHideTimer = null;
    }, 3400);
  }

  public setVisible(show: boolean): void {
    this.visible = show;
    if (!this.root) return;
    this.root.classList.toggle('hidden', !show);
    if (show) {
      this.markActivity();
      this.refreshHeader();
    } else if (this.idleCheerPillEl) {
      this.idleCheerPillEl.classList.remove('visible');
    }
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public refreshHeader(): void {
    const kiosk = getKioskMode();
    const night = getNightMode();
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('night-mode', night);
      document.body.classList.toggle('night-mode', night);
    }
    if (this.root) {
      this.root.classList.toggle('kiosk-mode', kiosk);
      this.root.classList.toggle('night-mode', night);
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
    if (this.themeBtnEl) {
      this.themeBtnEl.classList.toggle('is-night', night);
      this.themeBtnEl.innerHTML = night ? SUN_THEME_SVG : MOON_THEME_SVG;
      this.themeBtnEl.setAttribute(
        'aria-label',
        night ? 'Ganti ke Mode Siang' : 'Ganti ke Mode Malam'
      );
      this.themeBtnEl.setAttribute('title', night ? 'Mode Siang' : 'Mode Malam');
      this.themeBtnEl.setAttribute('aria-pressed', night ? 'true' : 'false');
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

  private ensureTabsAndCardsBuilt(favSet: Set<ActiveGame>): void {
    if (this.tabsBuilt) return;
    this.tabsBuilt = true;

    // Pre-build game cards once so images decode immediately and never flicker on tab switch
    for (const game of MENU_GAMES) {
      this.cardCache.set(game.id, this.buildGameCard(game, favSet.has(game.id)));
    }

    // Pre-build individual storybook cards for the Buku Cerita tab
    for (let i = 0; i < CERITA_STORIES.length; i++) {
      const story = CERITA_STORIES[i];
      this.storyCardCache.set(story.id, this.buildStoryCard(story, i + 1));
    }

    if (!this.tabsEl) return;
    this.tabsEl.innerHTML = '';

    for (const tab of MENU_CATEGORY_TABS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'menu-tab-btn';
      btn.dataset.category = tab.id;
      btn.setAttribute('role', 'tab');
      btn.style.setProperty('--tab-bg', tab.bgTint);
      btn.style.setProperty('--tab-border', tab.borderColor);
      btn.style.setProperty('--tab-active-bg', tab.activeBg);
      btn.style.setProperty('--tab-active-shadow', tab.activeShadow);
      btn.style.setProperty('--tab-text', tab.textColor);

      const iconWrap = document.createElement('span');
      iconWrap.className = 'menu-tab-icon';
      iconWrap.setAttribute('aria-hidden', 'true');

      const iconImg = document.createElement('img');
      iconImg.className = 'menu-tab-icon-img';
      iconImg.src = tab.iconPath;
      iconImg.alt = '';
      iconImg.draggable = false;
      iconWrap.appendChild(iconImg);

      const labelSpan = document.createElement('span');
      labelSpan.className = 'menu-tab-label';
      labelSpan.textContent = tab.label;

      const countSpan = document.createElement('span');
      countSpan.className = 'menu-tab-count';
      countSpan.textContent = '0';

      btn.append(iconWrap, labelSpan, countSpan);
      btn.addEventListener('click', () => {
        this.callbacks.onFirstInteraction();
        this.selectCategory(tab.id);
      });

      this.tabButtons.set(tab.id, btn);
      this.tabsEl.appendChild(btn);
    }
  }

  public renderShelves(): void {
    if (!this.gridEl) return;

    const favorites = getFavoriteGames();
    const favSet = new Set<ActiveGame>(favorites);

    this.ensureTabsAndCardsBuilt(favSet);

    // If user unfavorited the last item while on Favorit tab, return cleanly to Sensorik
    if (this.activeCategory === 'favorit' && favorites.length === 0) {
      this.activeCategory = 'sensorik';
    }

    // 1. Update Category Tab counts, visibility (Favorit only when favorites exist), and active state
    const counts: Record<MenuCategoryId, number> = {
      favorit: favorites.length,
      sensorik: MENU_GAMES.filter((g) => g.category === 'sensorik').length,
      kognitif: MENU_GAMES.filter((g) => g.category === 'kognitif').length,
      kreasi: MENU_GAMES.filter((g) => g.category === 'kreasi').length,
      aktivitas_sosial: MENU_GAMES.filter((g) => g.category === 'aktivitas_sosial').length,
      buku_cerita: CERITA_STORIES.length,
    };

    for (const tab of MENU_CATEGORY_TABS) {
      const btn = this.tabButtons.get(tab.id);
      if (!btn) continue;
      const isFavEmpty = tab.id === 'favorit' && favorites.length === 0;
      btn.classList.toggle('hidden', isFavEmpty);
      const isActive = this.activeCategory === tab.id;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      const countEl = btn.querySelector<HTMLElement>('.menu-tab-count');
      if (countEl) {
        countEl.textContent = String(counts[tab.id]);
      }
    }

    // 2. Populate responsive grid: Buku Cerita shows individual interactive story cards
    const isStoriesTab = this.activeCategory === 'buku_cerita';
    this.gridEl.classList.toggle('is-stories', isStoriesTab);

    const frag = document.createDocumentFragment();
    if (isStoriesTab) {
      for (let i = 0; i < CERITA_STORIES.length; i++) {
        const story = CERITA_STORIES[i];
        let card = this.storyCardCache.get(story.id);
        if (!card) {
          card = this.buildStoryCard(story, i + 1);
          this.storyCardCache.set(story.id, card);
        }
        frag.appendChild(card);
      }
    } else {
      let visibleGames: MenuGameDef[];
      if (this.activeCategory === 'favorit') {
        visibleGames = favorites
          .map((id) => GAME_MAP.get(id))
          .filter((g): g is MenuGameDef => Boolean(g));
      } else {
        visibleGames = MENU_GAMES.filter((g) => g.category === this.activeCategory);
      }

      for (const game of visibleGames) {
        let card = this.cardCache.get(game.id);
        if (!card) {
          card = this.buildGameCard(game, favSet.has(game.id));
          this.cardCache.set(game.id, card);
        }
        frag.appendChild(card);
      }
    }
    this.gridEl.replaceChildren(frag);

    // 3. Sync favorite star buttons in-place across all cached game cards
    for (const [id, card] of this.cardCache.entries()) {
      const btn = card.querySelector<HTMLElement>('.menu-fav-btn');
      if (!btn) continue;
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
    }
  }

  private buildStoryCard(story: CeritaStoryDef, storyNumber: number): HTMLElement {
    const card = document.createElement('div');
    card.className = 'menu-game-card menu-story-card';
    card.dataset.story = story.id;
    card.setAttribute('role', 'listitem');
    card.style.setProperty('--card-bg', story.bgTint);
    card.style.setProperty('--card-border', story.borderColor);
    card.style.setProperty('--card-accent', story.accentColor);

    const launchEl = document.createElement('div');
    launchEl.className = 'menu-card-launch menu-story-launch';
    launchEl.tabIndex = 0;
    launchEl.dataset.story = story.id;
    launchEl.setAttribute('role', 'button');
    launchEl.setAttribute('aria-label', `Baca cerita ${story.title}`);

    const coverWrap = document.createElement('div');
    coverWrap.className = 'menu-story-cover';

    const bgImg = document.createElement('img');
    bgImg.className = 'menu-story-cover-bg';
    bgImg.src = story.coverBgPath;
    bgImg.alt = '';
    bgImg.draggable = false;
    bgImg.loading = 'eager';

    const heroImg = document.createElement('img');
    heroImg.className = 'menu-story-cover-hero';
    heroImg.src = story.coverHeroPath;
    heroImg.alt = story.title;
    heroImg.draggable = false;
    heroImg.loading = 'eager';

    const propImg = document.createElement('img');
    propImg.className = 'menu-story-cover-prop';
    propImg.src = story.coverPropPath;
    propImg.alt = '';
    propImg.draggable = false;
    propImg.loading = 'eager';

    const badgeEl = document.createElement('span');
    badgeEl.className = 'menu-story-badge';
    badgeEl.style.background = story.accentColor;
    badgeEl.textContent = `Cerita ${storyNumber}`;

    coverWrap.append(bgImg, heroImg, propImg, badgeEl);

    const info = document.createElement('div');
    info.className = 'menu-card-info';

    const titleEl = document.createElement('div');
    titleEl.className = 'menu-card-title';
    titleEl.textContent = story.title;

    const subEl = document.createElement('div');
    subEl.className = 'menu-card-sub';
    subEl.textContent = story.subtitle;

    info.append(titleEl, subEl);
    launchEl.append(coverWrap, info);

    launchEl.addEventListener('click', () => {
      this.markActivity();
      this.callbacks.onLaunchStory(story.id);
    });
    launchEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.markActivity();
        this.callbacks.onLaunchStory(story.id);
      }
    });

    card.appendChild(launchEl);
    return card;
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

    const launchEl = document.createElement('div');
    launchEl.className = 'menu-card-launch';
    launchEl.tabIndex = 0;
    launchEl.dataset.game = game.id;
    launchEl.setAttribute('role', 'button');
    launchEl.setAttribute('aria-label', `Main ${game.title}`);

    const artWrap = document.createElement('div');
    artWrap.className = `menu-card-art menu-card-anim-${game.id}`;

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
      this.markActivity();
      this.callbacks.onLaunchGame(game.id);
    });
    launchEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.markActivity();
        this.callbacks.onLaunchGame(game.id);
      }
    });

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
      this.markActivity();
      if (getKioskMode()) return;
      const nowFav = this.callbacks.onToggleFavorite(game.id);
      this.renderShelves();
      if (nowFav && this.gridEl) {
        this.gridEl
          .querySelectorAll<HTMLElement>(`.menu-fav-btn[data-fav-game="${game.id}"]`)
          .forEach((btn) => {
            btn.classList.remove('pop');
            void btn.offsetWidth;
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
    if (this.idleCheckInterval !== null) {
      clearInterval(this.idleCheckInterval);
      this.idleCheckInterval = null;
    }
    if (this.cheerHideTimer !== null) {
      clearTimeout(this.cheerHideTimer);
      this.cheerHideTimer = null;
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
