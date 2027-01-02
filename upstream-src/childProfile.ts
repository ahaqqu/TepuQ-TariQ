import type { ActiveGame } from './types';

const NAME_STORAGE_KEY = 'tepuq_child_name';
const TUBUH_LIMIT_STORAGE_KEY = 'tepuq_tubuh_max_parts';
const HITUNG_LIMIT_STORAGE_KEY = 'tepuq_hitung_max_count';
const KIOSK_MODE_STORAGE_KEY = 'tepuq_kiosk_mode';
const DEVICE_SPEECH_STORAGE_KEY = 'tepuq_device_speech';
const FAVORITE_GAMES_STORAGE_KEY = 'tepuq_favorite_games';
const NIGHT_MODE_STORAGE_KEY = 'tepuq_night_mode';

const VALID_ACTIVE_GAMES = new Set<ActiveGame>([
  'bentuk',
  'rasa',
  'ayo',
  'suara',
  'musik',
  'warna',
  'kenal_warna',
  'garis',
  'gambar',
  'tubuh',
  'cari',
  'hitung',
  'tulis',
  'aktivitas',
  'ukuran',
  'makan',
  'bereskan',
  'bayangan',
  'rutinitas',
  'umpet',
  'hibur',
  'sopan',
  'cerita',
  'stempel',
]);

export const DEFAULT_CHILD_NAME = 'Qila';
export const MIN_TUBUH_PARTS = 5;
export const MAX_TUBUH_PARTS = 10;
export const MIN_HITUNG_COUNT = 3;
export const DEFAULT_HITUNG_COUNT = 5;
export const MAX_HITUNG_COUNT = 10;

let cachedChildName: string | null = null;
let cachedTubuhMaxParts: number | null = null;
let cachedHitungMaxCount: number | null = null;
let cachedKioskMode: boolean | null = null;
let cachedDeviceSpeech: boolean | null = null;
let cachedFavoriteGames: ActiveGame[] | null = null;
let cachedNightMode: boolean | null = null;

function sanitizeName(raw: string | null | undefined): string {
  const cleaned = (raw ?? '').trim().replace(/\s+/g, ' ').slice(0, 20);
  return cleaned.length > 0 ? cleaned : DEFAULT_CHILD_NAME;
}

function clampTubuhLimit(raw: number | null | undefined): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return MAX_TUBUH_PARTS;
  return Math.max(MIN_TUBUH_PARTS, Math.min(MAX_TUBUH_PARTS, Math.round(raw)));
}

function clampHitungLimit(raw: number | null | undefined): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return DEFAULT_HITUNG_COUNT;
  return Math.max(MIN_HITUNG_COUNT, Math.min(MAX_HITUNG_COUNT, Math.round(raw)));
}

export function getChildName(): string {
  if (cachedChildName !== null) return cachedChildName;
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(NAME_STORAGE_KEY) : null;
    cachedChildName = sanitizeName(stored);
  } catch {
    cachedChildName = DEFAULT_CHILD_NAME;
  }
  return cachedChildName;
}

export function setChildName(name: string): string {
  const clean = sanitizeName(name);
  cachedChildName = clean;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(NAME_STORAGE_KEY, clean);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  return clean;
}

export function isDefaultChildName(): boolean {
  return getChildName().toLowerCase() === DEFAULT_CHILD_NAME.toLowerCase();
}

export function getTubuhMaxParts(): number {
  if (cachedTubuhMaxParts !== null) return cachedTubuhMaxParts;
  try {
    const raw =
      typeof localStorage !== 'undefined' ? localStorage.getItem(TUBUH_LIMIT_STORAGE_KEY) : null;
    const parsed = raw !== null ? Number(raw) : MAX_TUBUH_PARTS;
    cachedTubuhMaxParts = clampTubuhLimit(parsed);
  } catch {
    cachedTubuhMaxParts = MAX_TUBUH_PARTS;
  }
  return cachedTubuhMaxParts;
}

export function setTubuhMaxParts(limit: number): number {
  const clamped = clampTubuhLimit(limit);
  cachedTubuhMaxParts = clamped;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TUBUH_LIMIT_STORAGE_KEY, String(clamped));
    }
  } catch {
    // Ignore storage errors
  }
  return clamped;
}

export function getHitungMaxCount(): number {
  if (cachedHitungMaxCount !== null) return cachedHitungMaxCount;
  try {
    const raw =
      typeof localStorage !== 'undefined' ? localStorage.getItem(HITUNG_LIMIT_STORAGE_KEY) : null;
    const parsed = raw !== null ? Number(raw) : DEFAULT_HITUNG_COUNT;
    cachedHitungMaxCount = clampHitungLimit(parsed);
  } catch {
    cachedHitungMaxCount = DEFAULT_HITUNG_COUNT;
  }
  return cachedHitungMaxCount;
}

export function setHitungMaxCount(limit: number): number {
  const clamped = clampHitungLimit(limit);
  cachedHitungMaxCount = clamped;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(HITUNG_LIMIT_STORAGE_KEY, String(clamped));
    }
  } catch {
    // Ignore storage errors
  }
  return clamped;
}

export function getKioskMode(): boolean {
  if (cachedKioskMode !== null) return cachedKioskMode;
  try {
    const raw =
      typeof localStorage !== 'undefined' ? localStorage.getItem(KIOSK_MODE_STORAGE_KEY) : null;
    cachedKioskMode = raw === 'true';
  } catch {
    cachedKioskMode = false;
  }
  return cachedKioskMode;
}

export function setKioskMode(enabled: boolean): boolean {
  const val = Boolean(enabled);
  cachedKioskMode = val;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(KIOSK_MODE_STORAGE_KEY, val ? 'true' : 'false');
    }
  } catch {
    // Ignore storage errors
  }
  return val;
}

export function getDeviceSpeechEnabled(): boolean {
  if (cachedDeviceSpeech !== null) return cachedDeviceSpeech;
  try {
    const raw =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem(DEVICE_SPEECH_STORAGE_KEY)
        : null;
    cachedDeviceSpeech = raw === 'true';
  } catch {
    cachedDeviceSpeech = false;
  }
  return cachedDeviceSpeech;
}

export function setDeviceSpeechEnabled(enabled: boolean): boolean {
  const val = Boolean(enabled);
  cachedDeviceSpeech = val;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DEVICE_SPEECH_STORAGE_KEY, val ? 'true' : 'false');
    }
  } catch {
    // Ignore storage errors
  }
  return val;
}

function sanitizeFavoriteGames(raw: unknown): ActiveGame[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<ActiveGame>();
  const result: ActiveGame[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && VALID_ACTIVE_GAMES.has(item as ActiveGame)) {
      const g = item as ActiveGame;
      if (!seen.has(g)) {
        seen.add(g);
        result.push(g);
      }
    }
  }
  return result;
}

export function getFavoriteGames(): ActiveGame[] {
  if (cachedFavoriteGames !== null) return [...cachedFavoriteGames];
  try {
    const raw =
      typeof localStorage !== 'undefined' ? localStorage.getItem(FAVORITE_GAMES_STORAGE_KEY) : null;
    if (raw) {
      cachedFavoriteGames = sanitizeFavoriteGames(JSON.parse(raw));
    } else {
      cachedFavoriteGames = [];
    }
  } catch {
    cachedFavoriteGames = [];
  }
  return [...cachedFavoriteGames];
}

export function setFavoriteGames(games: ActiveGame[]): ActiveGame[] {
  const clean = sanitizeFavoriteGames(games);
  cachedFavoriteGames = clean;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(FAVORITE_GAMES_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage errors
  }
  return [...clean];
}

export function toggleFavoriteGame(game: ActiveGame): { favorites: ActiveGame[]; isFavorite: boolean } {
  const current = getFavoriteGames();
  const idx = current.indexOf(game);
  let isFavorite: boolean;
  if (idx >= 0) {
    current.splice(idx, 1);
    isFavorite = false;
  } else {
    current.push(game);
    isFavorite = true;
  }
  const favorites = setFavoriteGames(current);
  return { favorites, isFavorite };
}

export function getNightMode(): boolean {
  if (cachedNightMode !== null) return cachedNightMode;
  try {
    const raw =
      typeof localStorage !== 'undefined' ? localStorage.getItem(NIGHT_MODE_STORAGE_KEY) : null;
    cachedNightMode = raw === 'true';
  } catch {
    cachedNightMode = false;
  }
  return cachedNightMode;
}

export function setNightMode(enabled: boolean): boolean {
  const val = Boolean(enabled);
  cachedNightMode = val;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(NIGHT_MODE_STORAGE_KEY, val ? 'true' : 'false');
    }
  } catch {
    // Ignore storage errors
  }
  return val;
}

export function hydrateChildProfile(
  savedName?: string,
  savedTubuhLimit?: number,
  savedHitungLimit?: number,
  savedKioskMode?: boolean,
  savedDeviceSpeech?: boolean,
  savedFavoriteGames?: ActiveGame[],
  savedNightMode?: boolean
): void {
  // Only adopt platform save values if localStorage doesn't already have an explicit local override
  try {
    const localName =
      typeof localStorage !== 'undefined' ? localStorage.getItem(NAME_STORAGE_KEY) : null;
    if (!localName && savedName) {
      setChildName(savedName);
    }
    const localLimit =
      typeof localStorage !== 'undefined' ? localStorage.getItem(TUBUH_LIMIT_STORAGE_KEY) : null;
    if (!localLimit && typeof savedTubuhLimit === 'number') {
      setTubuhMaxParts(savedTubuhLimit);
    }
    const localHitung =
      typeof localStorage !== 'undefined' ? localStorage.getItem(HITUNG_LIMIT_STORAGE_KEY) : null;
    if (!localHitung && typeof savedHitungLimit === 'number') {
      setHitungMaxCount(savedHitungLimit);
    }
    const localKiosk =
      typeof localStorage !== 'undefined' ? localStorage.getItem(KIOSK_MODE_STORAGE_KEY) : null;
    if (localKiosk === null && typeof savedKioskMode === 'boolean') {
      setKioskMode(savedKioskMode);
    }
    const localDeviceSpeech =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem(DEVICE_SPEECH_STORAGE_KEY)
        : null;
    if (localDeviceSpeech === null && typeof savedDeviceSpeech === 'boolean') {
      setDeviceSpeechEnabled(savedDeviceSpeech);
    }
    const localFavorites =
      typeof localStorage !== 'undefined' ? localStorage.getItem(FAVORITE_GAMES_STORAGE_KEY) : null;
    if (localFavorites === null && Array.isArray(savedFavoriteGames)) {
      setFavoriteGames(savedFavoriteGames);
    }
    const localNight =
      typeof localStorage !== 'undefined' ? localStorage.getItem(NIGHT_MODE_STORAGE_KEY) : null;
    if (localNight === null && typeof savedNightMode === 'boolean') {
      setNightMode(savedNightMode);
    }
  } catch {
    if (savedName) cachedChildName = sanitizeName(savedName);
    if (typeof savedTubuhLimit === 'number') cachedTubuhMaxParts = clampTubuhLimit(savedTubuhLimit);
    if (typeof savedHitungLimit === 'number') cachedHitungMaxCount = clampHitungLimit(savedHitungLimit);
    if (typeof savedKioskMode === 'boolean') cachedKioskMode = savedKioskMode;
    if (typeof savedDeviceSpeech === 'boolean') cachedDeviceSpeech = savedDeviceSpeech;
    if (Array.isArray(savedFavoriteGames)) cachedFavoriteGames = sanitizeFavoriteGames(savedFavoriteGames);
    if (typeof savedNightMode === 'boolean') cachedNightMode = savedNightMode;
  }
}
