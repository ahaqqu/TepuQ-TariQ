import type { HitungObjectDefinition, HitungObjectKind } from './types';

export const HITUNG_OFFSCREEN_PROMPT =
  'Ayo hitung mainan atau buah di rumah bersama-sama: satu, dua, tiga!';

export interface HitungNumberWord {
  value: number;
  word: string;
  voiceKey: string;
}

export const HITUNG_NUMBER_WORDS: Record<number, HitungNumberWord> = {
  1: { value: 1, word: 'Satu', voiceKey: 'vo_hitung_1' },
  2: { value: 2, word: 'Dua', voiceKey: 'vo_hitung_2' },
  3: { value: 3, word: 'Tiga', voiceKey: 'vo_hitung_3' },
  4: { value: 4, word: 'Empat', voiceKey: 'vo_hitung_4' },
  5: { value: 5, word: 'Lima', voiceKey: 'vo_hitung_5' },
  6: { value: 6, word: 'Enam', voiceKey: 'vo_hitung_6' },
  7: { value: 7, word: 'Tujuh', voiceKey: 'vo_hitung_7' },
  8: { value: 8, word: 'Delapan', voiceKey: 'vo_hitung_8' },
  9: { value: 9, word: 'Sembilan', voiceKey: 'vo_hitung_9' },
  10: { value: 10, word: 'Sepuluh', voiceKey: 'vo_hitung_10' },
};

export const HITUNG_OBJECTS: HitungObjectDefinition[] = [
  {
    kind: 'bola',
    label: 'Bola',
    nounLower: 'bola',
    accentColor: '#4EA8DE',
    borderColor: '#98CDF0',
    bgTint: '#ECF7FF',
    spritePath: 'assets/sprites/cari_bola.png',
  },
  {
    kind: 'apel',
    label: 'Apel',
    nounLower: 'apel',
    accentColor: '#E85D4A',
    borderColor: '#F7A89D',
    bgTint: '#FFF0EE',
    spritePath: 'assets/sprites/cari_apel.png',
  },
  {
    kind: 'bebek',
    label: 'Bebek',
    nounLower: 'bebek',
    accentColor: '#E8B015',
    borderColor: '#FCE08B',
    bgTint: '#FFFBDF',
    spritePath: 'assets/sprites/suara_bebek.png',
  },
  {
    kind: 'mobil',
    label: 'Mobil',
    nounLower: 'mobil',
    accentColor: '#FF6B6B',
    borderColor: '#FFA8A8',
    bgTint: '#FFF1F1',
    spritePath: 'assets/sprites/suara_mobil.png',
  },
  {
    kind: 'kupu_kupu',
    label: 'Kupu-kupu',
    nounLower: 'kupu-kupu',
    accentColor: '#2BB3A3',
    borderColor: '#8CE0D6',
    bgTint: '#EAFBF8',
    spritePath: 'assets/sprites/cari_kupu.png',
  },
  {
    kind: 'bunga',
    label: 'Bunga',
    nounLower: 'bunga',
    accentColor: '#F06595',
    borderColor: '#F9B4CD',
    bgTint: '#FFF0F6',
    spritePath: 'assets/sprites/cari_bunga.png',
  },
  {
    kind: 'pisang',
    label: 'Pisang',
    nounLower: 'pisang',
    accentColor: '#F4A926',
    borderColor: '#F7C97E',
    bgTint: '#FFF9E2',
    spritePath: 'assets/sprites/cari_pisang.png',
  },
  {
    kind: 'kucing',
    label: 'Kucing',
    nounLower: 'kucing',
    accentColor: '#FF8A5B',
    borderColor: '#FFC1A6',
    bgTint: '#FFF3EC',
    spritePath: 'assets/sprites/suara_kucing.png',
  },
  {
    kind: 'buku',
    label: 'Buku',
    nounLower: 'buku',
    accentColor: '#5B7CFA',
    borderColor: '#A5B8FA',
    bgTint: '#EEF2FF',
    spritePath: 'assets/sprites/cari_buku.png',
  },
  {
    kind: 'rumah',
    label: 'Rumah',
    nounLower: 'rumah',
    accentColor: '#52C488',
    borderColor: '#94DFB7',
    bgTint: '#EDFAF3',
    spritePath: 'assets/sprites/cari_rumah.png',
  },
];

export const HITUNG_OBJECT_MAP: Record<HitungObjectKind, HitungObjectDefinition> =
  HITUNG_OBJECTS.reduce((acc, obj) => {
    acc[obj.kind] = obj;
    return acc;
  }, {} as Record<HitungObjectKind, HitungObjectDefinition>);

export function getHitungObjectForRound(roundIndex: number): HitungObjectDefinition {
  const safe =
    ((Math.floor(roundIndex) % HITUNG_OBJECTS.length) + HITUNG_OBJECTS.length) %
    HITUNG_OBJECTS.length;
  return HITUNG_OBJECTS[safe];
}

export function getHitungCountForRound(roundIndex: number, maxLimit: number): number {
  const clampedLimit = Math.max(2, Math.min(10, Math.round(maxLimit)));
  return Math.min(clampedLimit, 2 + Math.max(0, Math.floor(roundIndex)));
}

export function getHitungNumberWord(n: number): HitungNumberWord {
  const clamped = Math.max(1, Math.min(10, Math.round(n)));
  return HITUNG_NUMBER_WORDS[clamped] || HITUNG_NUMBER_WORDS[1];
}

export function getHitungTotalPraise(
  count: number,
  obj: HitungObjectDefinition,
  childName?: string
): string {
  const numWord = getHitungNumberWord(count).word;
  if (childName) {
    return `${numWord} ${obj.nounLower}! Hebat, ${childName}!`;
  }
  return `${numWord} ${obj.nounLower}! Hebat!`;
}
