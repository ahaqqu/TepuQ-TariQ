import type {
  BereskanCategoryKind,
  BereskanContainerDefinition,
  BereskanItemDefinition,
  BereskanItemKind,
  BereskanRoundConfig,
} from './types';

export const BERESKAN_OFFSCREEN_PROMPT =
  'Ayo bereskan satu mainan di kamarmu bersama Ayah atau Bunda!';

export const BERESKAN_CONTAINERS: Record<BereskanCategoryKind, BereskanContainerDefinition> = {
  mainan: {
    kind: 'mainan',
    label: 'Kotak Mainan',
    accentColor: '#4EA8DE',
    borderColor: '#8CCBF0',
    bgTint: '#ECF7FF',
    spritePath: 'assets/sprites/beres_kotak_mainan.png',
  },
  buah: {
    kind: 'buah',
    label: 'Keranjang Buah',
    accentColor: '#F08C2E',
    borderColor: '#FFC178',
    bgTint: '#FFF6E8',
    spritePath: 'assets/sprites/beres_keranjang_buah.png',
  },
  baju: {
    kind: 'baju',
    label: 'Lemari Baju',
    accentColor: '#43B581',
    borderColor: '#8BE0B0',
    bgTint: '#EDFBF3',
    spritePath: 'assets/sprites/beres_lemari_baju.png',
  },
};

export const BERESKAN_ITEMS: Record<BereskanItemKind, BereskanItemDefinition> = {
  // Kotak Mainan
  bola: {
    kind: 'bola',
    category: 'mainan',
    label: 'Bola',
    spritePath: 'assets/sprites/cari_bola.png',
    winVoiceKey: 'vo_beres_win_bola',
    winText: 'Bola masuk kotak mainan! Hebat!',
    isVoiceKey: 'vo_beres_is_bola',
    isText: 'Ini bola.',
    accentColor: '#4EA8DE',
  },
  boneka: {
    kind: 'boneka',
    category: 'mainan',
    label: 'Boneka',
    spritePath: 'assets/sprites/beres_boneka.png',
    winVoiceKey: 'vo_beres_win_boneka',
    winText: 'Boneka masuk kotak mainan! Hebat!',
    isVoiceKey: 'vo_beres_is_boneka',
    isText: 'Ini boneka.',
    accentColor: '#C68642',
  },
  balok: {
    kind: 'balok',
    category: 'mainan',
    label: 'Balok',
    spritePath: 'assets/sprites/beres_balok.png',
    winVoiceKey: 'vo_beres_win_balok',
    winText: 'Balok masuk kotak mainan! Hebat!',
    isVoiceKey: 'vo_beres_is_balok',
    isText: 'Ini balok.',
    accentColor: '#F4A926',
  },
  mobil: {
    kind: 'mobil',
    category: 'mainan',
    label: 'Mobil-mobilan',
    spritePath: 'assets/sprites/suara_mobil.png',
    winVoiceKey: 'vo_beres_win_mobil',
    winText: 'Mobil-mobilan masuk kotak mainan! Hebat!',
    isVoiceKey: 'vo_beres_is_mobil',
    isText: 'Ini mobil-mobilan.',
    accentColor: '#FF6B6B',
  },
  // Keranjang Buah
  apel: {
    kind: 'apel',
    category: 'buah',
    label: 'Apel',
    spritePath: 'assets/sprites/cari_apel.png',
    winVoiceKey: 'vo_beres_win_apel',
    winText: 'Apel masuk keranjang buah! Hebat!',
    isVoiceKey: 'vo_beres_is_apel',
    isText: 'Ini apel.',
    accentColor: '#E84A4A',
  },
  pisang: {
    kind: 'pisang',
    category: 'buah',
    label: 'Pisang',
    spritePath: 'assets/sprites/cari_pisang.png',
    winVoiceKey: 'vo_beres_win_pisang',
    winText: 'Pisang masuk keranjang buah! Hebat!',
    isVoiceKey: 'vo_beres_is_pisang',
    isText: 'Ini pisang.',
    accentColor: '#E8A81A',
  },
  jeruk: {
    kind: 'jeruk',
    category: 'buah',
    label: 'Jeruk',
    spritePath: 'assets/sprites/makan_jeruk.png',
    winVoiceKey: 'vo_beres_win_jeruk',
    winText: 'Jeruk masuk keranjang buah! Hebat!',
    isVoiceKey: 'vo_beres_is_jeruk',
    isText: 'Ini jeruk.',
    accentColor: '#F07D22',
  },
  semangka: {
    kind: 'semangka',
    category: 'buah',
    label: 'Semangka',
    spritePath: 'assets/sprites/beres_semangka.png',
    winVoiceKey: 'vo_beres_win_semangka',
    winText: 'Semangka masuk keranjang buah! Hebat!',
    isVoiceKey: 'vo_beres_is_semangka',
    isText: 'Ini semangka.',
    accentColor: '#E85D75',
  },
  // Lemari Baju
  baju: {
    kind: 'baju',
    category: 'baju',
    label: 'Baju',
    spritePath: 'assets/sprites/beres_baju.png',
    winVoiceKey: 'vo_beres_win_baju',
    winText: 'Baju masuk lemari baju! Hebat!',
    isVoiceKey: 'vo_beres_is_baju',
    isText: 'Ini baju.',
    accentColor: '#4EA8DE',
  },
  celana: {
    kind: 'celana',
    category: 'baju',
    label: 'Celana',
    spritePath: 'assets/sprites/beres_celana.png',
    winVoiceKey: 'vo_beres_win_celana',
    winText: 'Celana masuk lemari baju! Hebat!',
    isVoiceKey: 'vo_beres_is_celana',
    isText: 'Ini celana.',
    accentColor: '#2BB3A3',
  },
  topi: {
    kind: 'topi',
    category: 'baju',
    label: 'Topi',
    spritePath: 'assets/sprites/beres_topi.png',
    winVoiceKey: 'vo_beres_win_topi',
    winText: 'Topi masuk lemari baju! Hebat!',
    isVoiceKey: 'vo_beres_is_topi',
    isText: 'Ini topi.',
    accentColor: '#E85D4A',
  },
  kaus_kaki: {
    kind: 'kaus_kaki',
    category: 'baju',
    label: 'Kaus Kaki',
    spritePath: 'assets/sprites/beres_kaus_kaki.png',
    winVoiceKey: 'vo_beres_win_kaus_kaki',
    winText: 'Kaus kaki masuk lemari baju! Hebat!',
    isVoiceKey: 'vo_beres_is_kaus_kaki',
    isText: 'Ini kaus kaki.',
    accentColor: '#FF6B9D',
  },
};

export const BERESKAN_ROUNDS: BereskanRoundConfig[] = [
  // Rounds 1–3: 2 containers, 4 items (gentle toddler introduction)
  {
    id: 1,
    containers: ['mainan', 'buah'],
    items: ['bola', 'apel', 'boneka', 'pisang'],
    offscreenPrompt: BERESKAN_OFFSCREEN_PROMPT,
  },
  {
    id: 2,
    containers: ['mainan', 'baju'],
    items: ['mobil', 'baju', 'balok', 'topi'],
    offscreenPrompt: BERESKAN_OFFSCREEN_PROMPT,
  },
  {
    id: 3,
    containers: ['buah', 'baju'],
    items: ['jeruk', 'celana', 'semangka', 'kaus_kaki'],
    offscreenPrompt: BERESKAN_OFFSCREEN_PROMPT,
  },
  // Rounds 4–6: 3 containers, 6 items (full room tidying!)
  {
    id: 4,
    containers: ['mainan', 'buah', 'baju'],
    items: ['bola', 'apel', 'baju', 'mobil', 'jeruk', 'topi'],
    offscreenPrompt: BERESKAN_OFFSCREEN_PROMPT,
  },
  {
    id: 5,
    containers: ['mainan', 'buah', 'baju'],
    items: ['boneka', 'pisang', 'celana', 'balok', 'semangka', 'kaus_kaki'],
    offscreenPrompt: BERESKAN_OFFSCREEN_PROMPT,
  },
  {
    id: 6,
    containers: ['mainan', 'buah', 'baju'],
    items: ['mobil', 'semangka', 'baju', 'boneka', 'apel', 'kaus_kaki'],
    offscreenPrompt: BERESKAN_OFFSCREEN_PROMPT,
  },
];

export function getBereskanRoundConfig(index: number): BereskanRoundConfig {
  const safe =
    ((Math.floor(index) % BERESKAN_ROUNDS.length) + BERESKAN_ROUNDS.length) %
    BERESKAN_ROUNDS.length;
  return BERESKAN_ROUNDS[safe];
}
