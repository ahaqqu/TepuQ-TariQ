import type {
  MakanFoodDefinition,
  MakanFoodKind,
  MakanRoundConfig,
} from './types';

export const MAKAN_OFFSCREEN_PROMPT =
  'Ayo hitung buah di dapur dan sebutkan warnanya bersama Ayah atau Bunda!';

export const MAKAN_FOODS: Record<MakanFoodKind, MakanFoodDefinition> = {
  apel_merah: {
    kind: 'apel_merah',
    label: 'Apel Merah',
    nounLower: 'apel merah',
    colorWord: 'merah',
    accentColor: '#E84A4A',
    borderColor: '#FF9E9E',
    bgTint: '#FFF0F0',
    spritePath: 'assets/sprites/cari_apel.png',
    isVoiceKey: 'vo_makan_is_apel_merah',
    isText: 'Ini apel merah.',
  },
  pisang_kuning: {
    kind: 'pisang_kuning',
    label: 'Pisang Kuning',
    nounLower: 'pisang kuning',
    colorWord: 'kuning',
    accentColor: '#E8A81A',
    borderColor: '#FAD778',
    bgTint: '#FFFBE8',
    spritePath: 'assets/sprites/cari_pisang.png',
    isVoiceKey: 'vo_makan_is_pisang_kuning',
    isText: 'Ini pisang kuning.',
  },
  jeruk_oranye: {
    kind: 'jeruk_oranye',
    label: 'Jeruk Oranye',
    nounLower: 'jeruk oranye',
    colorWord: 'oranye',
    accentColor: '#F07D22',
    borderColor: '#FFBA7A',
    bgTint: '#FFF4E8',
    spritePath: 'assets/sprites/makan_jeruk.png',
    isVoiceKey: 'vo_makan_is_jeruk_oranye',
    isText: 'Ini jeruk oranye.',
  },
  apel_hijau: {
    kind: 'apel_hijau',
    label: 'Apel Hijau',
    nounLower: 'apel hijau',
    colorWord: 'hijau',
    accentColor: '#4CAE4C',
    borderColor: '#98DE8E',
    bgTint: '#F0FBE9',
    spritePath: 'assets/sprites/makan_apel_hijau.png',
    isVoiceKey: 'vo_makan_is_apel_hijau',
    isText: 'Ini apel hijau.',
  },
  anggur_ungu: {
    kind: 'anggur_ungu',
    label: 'Anggur Ungu',
    nounLower: 'anggur ungu',
    colorWord: 'ungu',
    accentColor: '#8B5CF6',
    borderColor: '#C4B5FD',
    bgTint: '#F5F0FF',
    spritePath: 'assets/sprites/makan_anggur.png',
    isVoiceKey: 'vo_makan_is_anggur_ungu',
    isText: 'Ini anggur ungu.',
  },
};

export const MAKAN_COUNT_WORDS: Record<number, { word: string; voiceKey: string }> = {
  1: { word: 'Satu!', voiceKey: 'vo_hitung_1' },
  2: { word: 'Dua!', voiceKey: 'vo_hitung_2' },
  3: { word: 'Tiga!', voiceKey: 'vo_hitung_3' },
  4: { word: 'Empat!', voiceKey: 'vo_hitung_4' },
  5: { word: 'Lima!', voiceKey: 'vo_hitung_5' },
};

export const MAKAN_ROUNDS: MakanRoundConfig[] = [
  // Set 1 (Rounds 1–5): Gentle ramp from 2 pure items -> 3 items with color/fruit distractors
  {
    id: 1,
    targetFood: 'apel_merah',
    targetCount: 2,
    trayFoods: ['apel_merah', 'apel_merah', 'apel_merah'],
    askText: 'Minta 2 apel merah!',
    askVoiceKey: 'vo_makan_ask_2_apel_merah',
    winText: 'Dua apel merah! Nyam, kenyang! Hebat!',
    winVoiceKey: 'vo_makan_win_2_apel_merah',
  },
  {
    id: 2,
    targetFood: 'pisang_kuning',
    targetCount: 3,
    trayFoods: ['pisang_kuning', 'pisang_kuning', 'pisang_kuning'],
    askText: 'Minta 3 pisang kuning!',
    askVoiceKey: 'vo_makan_ask_3_pisang_kuning',
    winText: 'Tiga pisang kuning! Nyam, kenyang! Hebat!',
    winVoiceKey: 'vo_makan_win_3_pisang_kuning',
  },
  {
    id: 3,
    targetFood: 'jeruk_oranye',
    targetCount: 2,
    trayFoods: ['jeruk_oranye', 'apel_merah', 'jeruk_oranye', 'apel_merah'],
    askText: 'Minta 2 jeruk oranye!',
    askVoiceKey: 'vo_makan_ask_2_jeruk_oranye',
    winText: 'Dua jeruk oranye! Nyam, kenyang! Hebat!',
    winVoiceKey: 'vo_makan_win_2_jeruk_oranye',
  },
  {
    id: 4,
    targetFood: 'apel_merah',
    targetCount: 3,
    trayFoods: ['apel_merah', 'pisang_kuning', 'apel_merah', 'pisang_kuning', 'apel_merah'],
    askText: 'Minta 3 apel merah!',
    askVoiceKey: 'vo_makan_ask_3_apel_merah',
    winText: 'Tiga apel merah! Nyam, kenyang! Hebat!',
    winVoiceKey: 'vo_makan_win_3_apel_merah',
  },
  {
    id: 5,
    targetFood: 'apel_hijau',
    targetCount: 3,
    trayFoods: ['apel_hijau', 'apel_merah', 'apel_hijau', 'apel_merah', 'apel_hijau'],
    askText: 'Minta 3 apel hijau!',
    askVoiceKey: 'vo_makan_ask_3_apel_hijau',
    winText: 'Tiga apel hijau! Nyam, kenyang! Hebat!',
    winVoiceKey: 'vo_makan_win_3_apel_hijau',
    isSetEnd: true,
    offscreenPrompt: MAKAN_OFFSCREEN_PROMPT,
  },
  // Set 2 (Rounds 6–10): Counts 4–5 with richer color & fruit distractors
  {
    id: 6,
    targetFood: 'pisang_kuning',
    targetCount: 4,
    trayFoods: [
      'pisang_kuning',
      'anggur_ungu',
      'pisang_kuning',
      'pisang_kuning',
      'anggur_ungu',
      'pisang_kuning',
    ],
    askText: 'Minta 4 pisang kuning!',
    askVoiceKey: 'vo_makan_ask_4_pisang_kuning',
    winText: 'Empat pisang kuning! Nyam, kenyang! Hebat!',
    winVoiceKey: 'vo_makan_win_4_pisang_kuning',
  },
  {
    id: 7,
    targetFood: 'jeruk_oranye',
    targetCount: 4,
    trayFoods: [
      'jeruk_oranye',
      'apel_hijau',
      'jeruk_oranye',
      'jeruk_oranye',
      'apel_hijau',
      'jeruk_oranye',
    ],
    askText: 'Minta 4 jeruk oranye!',
    askVoiceKey: 'vo_makan_ask_4_jeruk_oranye',
    winText: 'Empat jeruk oranye! Nyam, kenyang! Hebat!',
    winVoiceKey: 'vo_makan_win_4_jeruk_oranye',
  },
  {
    id: 8,
    targetFood: 'anggur_ungu',
    targetCount: 4,
    trayFoods: [
      'anggur_ungu',
      'apel_merah',
      'anggur_ungu',
      'pisang_kuning',
      'anggur_ungu',
      'apel_merah',
      'anggur_ungu',
    ],
    askText: 'Minta 4 anggur ungu!',
    askVoiceKey: 'vo_makan_ask_4_anggur_ungu',
    winText: 'Empat anggur ungu! Nyam, kenyang! Hebat!',
    winVoiceKey: 'vo_makan_win_4_anggur_ungu',
  },
  {
    id: 9,
    targetFood: 'apel_merah',
    targetCount: 5,
    trayFoods: [
      'apel_merah',
      'apel_hijau',
      'apel_merah',
      'apel_merah',
      'apel_hijau',
      'apel_merah',
      'apel_merah',
    ],
    askText: 'Minta 5 apel merah!',
    askVoiceKey: 'vo_makan_ask_5_apel_merah',
    winText: 'Lima apel merah! Nyam, kenyang! Hebat!',
    winVoiceKey: 'vo_makan_win_5_apel_merah',
  },
  {
    id: 10,
    targetFood: 'anggur_ungu',
    targetCount: 5,
    trayFoods: [
      'anggur_ungu',
      'jeruk_oranye',
      'anggur_ungu',
      'pisang_kuning',
      'anggur_ungu',
      'jeruk_oranye',
      'anggur_ungu',
      'anggur_ungu',
    ],
    askText: 'Minta 5 anggur ungu!',
    askVoiceKey: 'vo_makan_ask_5_anggur_ungu',
    winText: 'Lima anggur ungu! Nyam, kenyang! Hebat!',
    winVoiceKey: 'vo_makan_win_5_anggur_ungu',
    isSetEnd: true,
    offscreenPrompt: MAKAN_OFFSCREEN_PROMPT,
  },
];

export function getMakanRoundConfig(index: number): MakanRoundConfig {
  const safe = ((Math.floor(index) % MAKAN_ROUNDS.length) + MAKAN_ROUNDS.length) % MAKAN_ROUNDS.length;
  return MAKAN_ROUNDS[safe];
}

export function getMakanSetBounds(index: number): { posInSet: number; totalInSet: number } {
  const safe = ((Math.floor(index) % MAKAN_ROUNDS.length) + MAKAN_ROUNDS.length) % MAKAN_ROUNDS.length;
  let setStart = 0;
  for (let i = safe - 1; i >= 0; i--) {
    if (MAKAN_ROUNDS[i].isSetEnd) {
      setStart = i + 1;
      break;
    }
  }
  let setEnd = MAKAN_ROUNDS.length - 1;
  for (let i = safe; i < MAKAN_ROUNDS.length; i++) {
    if (MAKAN_ROUNDS[i].isSetEnd) {
      setEnd = i;
      break;
    }
  }
  return {
    posInSet: safe - setStart,
    totalInSet: setEnd - setStart + 1,
  };
}
