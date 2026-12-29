import type { CariObjectDefinition, CariObjectKind, CariRoundConfig } from './types';

export const CARI_OFFSCREEN_PROMPT =
  'Ayo tunjuk benda-benda di sekitar rumah sambil sebut namanya!';

export const CARI_DEFS: Record<CariObjectKind, CariObjectDefinition> = {
  bola: {
    kind: 'bola',
    label: 'Bola',
    askText: 'Mana bola?',
    askVoiceKey: 'vo_cari_ask_bola',
    winText: 'Bola! Hebat!',
    winVoiceKey: 'vo_cari_win_bola',
    accentColor: '#4EA8DE',
    borderColor: '#98CDF0',
    bgTint: '#ECF7FF',
    spritePath: 'assets/sprites/cari_bola.png',
  },
  kucing: {
    kind: 'kucing',
    label: 'Kucing',
    askText: 'Cari kucing!',
    askVoiceKey: 'vo_cari_ask_kucing',
    winText: 'Kucing! Hebat!',
    winVoiceKey: 'vo_suara_win_kucing',
    accentColor: '#FF8A5B',
    borderColor: '#FFC1A6',
    bgTint: '#FFF3EC',
    spritePath: 'assets/sprites/suara_kucing.png',
  },
  apel: {
    kind: 'apel',
    label: 'Apel',
    askText: 'Mana apel?',
    askVoiceKey: 'vo_cari_ask_apel',
    winText: 'Apel! Hebat!',
    winVoiceKey: 'vo_cari_win_apel',
    accentColor: '#E85D4A',
    borderColor: '#F7A89D',
    bgTint: '#FFF0EE',
    spritePath: 'assets/sprites/cari_apel.png',
  },
  mobil: {
    kind: 'mobil',
    label: 'Mobil',
    askText: 'Cari mobil!',
    askVoiceKey: 'vo_cari_ask_mobil',
    winText: 'Mobil! Hebat!',
    winVoiceKey: 'vo_suara_win_mobil',
    accentColor: '#FF6B6B',
    borderColor: '#FFA8A8',
    bgTint: '#FFF1F1',
    spritePath: 'assets/sprites/suara_mobil.png',
  },
  bebek: {
    kind: 'bebek',
    label: 'Bebek',
    askText: 'Mana bebek?',
    askVoiceKey: 'vo_cari_ask_bebek',
    winText: 'Bebek! Hebat!',
    winVoiceKey: 'vo_suara_win_bebek',
    accentColor: '#E8B015',
    borderColor: '#FCE08B',
    bgTint: '#FFFBDF',
    spritePath: 'assets/sprites/suara_bebek.png',
  },
  bunga: {
    kind: 'bunga',
    label: 'Bunga',
    askText: 'Cari bunga!',
    askVoiceKey: 'vo_cari_ask_bunga',
    winText: 'Bunga! Hebat!',
    winVoiceKey: 'vo_cari_win_bunga',
    accentColor: '#F06595',
    borderColor: '#F9B4CD',
    bgTint: '#FFF0F6',
    spritePath: 'assets/sprites/cari_bunga.png',
  },
  buku: {
    kind: 'buku',
    label: 'Buku',
    askText: 'Mana buku?',
    askVoiceKey: 'vo_cari_ask_buku',
    winText: 'Buku! Hebat!',
    winVoiceKey: 'vo_cari_win_buku',
    accentColor: '#5B8DEF',
    borderColor: '#A9C4F8',
    bgTint: '#EEF4FF',
    spritePath: 'assets/sprites/cari_buku.png',
  },
  pisang: {
    kind: 'pisang',
    label: 'Pisang',
    askText: 'Cari pisang!',
    askVoiceKey: 'vo_cari_ask_pisang',
    winText: 'Pisang! Hebat!',
    winVoiceKey: 'vo_cari_win_pisang',
    accentColor: '#F4A926',
    borderColor: '#F7C97E',
    bgTint: '#FFF9E2',
    spritePath: 'assets/sprites/cari_pisang.png',
  },
  kupu_kupu: {
    kind: 'kupu_kupu',
    label: 'Kupu-kupu',
    askText: 'Mana kupu-kupu?',
    askVoiceKey: 'vo_cari_ask_kupu',
    winText: 'Kupu-kupu! Hebat!',
    winVoiceKey: 'vo_cari_win_kupu',
    accentColor: '#2BB3A3',
    borderColor: '#8CE0D6',
    bgTint: '#EAFBF8',
    spritePath: 'assets/sprites/cari_kupu.png',
  },
  rumah: {
    kind: 'rumah',
    label: 'Rumah',
    askText: 'Cari rumah!',
    askVoiceKey: 'vo_cari_ask_rumah',
    winText: 'Rumah! Hebat!',
    winVoiceKey: 'vo_cari_win_rumah',
    accentColor: '#52C488',
    borderColor: '#94DFB7',
    bgTint: '#EDFAF3',
    spritePath: 'assets/sprites/cari_rumah.png',
  },
};

export const CARI_ROUNDS: CariRoundConfig[] = [
  // --- Set 1 (5 correct taps -> big celebration): starts with 2 pictures, grows gently to 3 ---
  {
    id: 0,
    target: 'bola',
    choices: ['bola', 'kucing'],
  },
  {
    id: 1,
    target: 'kucing',
    choices: ['apel', 'kucing'],
  },
  {
    id: 2,
    target: 'apel',
    choices: ['bebek', 'apel', 'mobil'],
  },
  {
    id: 3,
    target: 'mobil',
    choices: ['mobil', 'bunga', 'buku'],
  },
  {
    id: 4,
    target: 'bebek',
    choices: ['pisang', 'bebek', 'rumah'],
    isSetEnd: true,
    offscreenPrompt: CARI_OFFSCREEN_PROMPT,
  },

  // --- Set 2 (5 correct taps -> big celebration): 3 to 4 pictures ---
  {
    id: 5,
    target: 'bunga',
    choices: ['bunga', 'bola', 'kupu_kupu'],
  },
  {
    id: 6,
    target: 'buku',
    choices: ['apel', 'buku', 'pisang'],
  },
  {
    id: 7,
    target: 'pisang',
    choices: ['kucing', 'pisang', 'rumah', 'mobil'],
  },
  {
    id: 8,
    target: 'kupu_kupu',
    choices: ['bebek', 'bunga', 'kupu_kupu', 'bola'],
  },
  {
    id: 9,
    target: 'rumah',
    choices: ['buku', 'rumah', 'apel', 'kucing'],
    isSetEnd: true,
    offscreenPrompt: CARI_OFFSCREEN_PROMPT,
  },

  // --- Set 3 (5 correct taps -> big celebration): 4 pictures across all 10 familiar objects ---
  {
    id: 10,
    target: 'bola',
    choices: ['pisang', 'bola', 'bunga', 'mobil'],
  },
  {
    id: 11,
    target: 'kucing',
    choices: ['rumah', 'bebek', 'kucing', 'buku'],
  },
  {
    id: 12,
    target: 'apel',
    choices: ['kupu_kupu', 'apel', 'bola', 'pisang'],
  },
  {
    id: 13,
    target: 'bunga',
    choices: ['mobil', 'kucing', 'bunga', 'rumah'],
  },
  {
    id: 14,
    target: 'kupu_kupu',
    choices: ['buku', 'bebek', 'apel', 'kupu_kupu'],
    isSetEnd: true,
    offscreenPrompt: CARI_OFFSCREEN_PROMPT,
  },
];

export function getCariRoundConfig(index: number): CariRoundConfig {
  const safe =
    ((Math.floor(index) % CARI_ROUNDS.length) + CARI_ROUNDS.length) %
    CARI_ROUNDS.length;
  return CARI_ROUNDS[safe];
}

export function getCariSetBounds(index: number): {
  setStart: number;
  setEnd: number;
  posInSet: number;
  totalInSet: number;
} {
  const safe =
    ((Math.floor(index) % CARI_ROUNDS.length) + CARI_ROUNDS.length) %
    CARI_ROUNDS.length;
  const setIdx = Math.floor(safe / 5);
  const setStart = setIdx * 5;
  const setEnd = Math.min(CARI_ROUNDS.length - 1, setStart + 4);
  return {
    setStart,
    setEnd,
    posInSet: safe - setStart,
    totalInSet: 5,
  };
}
