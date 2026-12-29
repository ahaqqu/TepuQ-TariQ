import type {
  KenalWarnaColorDefinition,
  KenalWarnaColorKind,
  KenalWarnaRoundConfig,
} from './types';

export const KENAL_WARNA_OFFSCREEN_PROMPT =
  'Ayo tunjuk benda warna merah, biru, atau kuning di sekitar rumah!';

export const KENAL_WARNA_DEFS: Record<KenalWarnaColorKind, KenalWarnaColorDefinition> = {
  merah: {
    kind: 'merah',
    label: 'Merah',
    askText: 'Mana warna merah?',
    askVoiceKey: 'vo_kw_ask_merah',
    isText: 'Ini warna merah.',
    isVoiceKey: 'vo_kw_is_merah',
    winText: 'Merah! Hebat!',
    winVoiceKey: 'vo_kw_win_merah',
    fill: '#EF3E3E',
    light: '#FF8585',
    dark: '#B81D1D',
    outline: '#9E1818',
    cardBg: '#FFF1F1',
    cardBorder: '#F8A6A6',
    innerBg: '#FFFFFF',
    faceLight: false,
  },
  biru: {
    kind: 'biru',
    label: 'Biru',
    askText: 'Mana warna biru?',
    askVoiceKey: 'vo_kw_ask_biru',
    isText: 'Ini warna biru.',
    isVoiceKey: 'vo_kw_is_biru',
    winText: 'Biru! Hebat!',
    winVoiceKey: 'vo_kw_win_biru',
    fill: '#2678F2',
    light: '#7EB5FF',
    dark: '#184FA8',
    outline: '#164694',
    cardBg: '#EEF5FF',
    cardBorder: '#9EC5FF',
    innerBg: '#FFFFFF',
    faceLight: false,
  },
  kuning: {
    kind: 'kuning',
    label: 'Kuning',
    askText: 'Mana warna kuning?',
    askVoiceKey: 'vo_kw_ask_kuning',
    isText: 'Ini warna kuning.',
    isVoiceKey: 'vo_kw_is_kuning',
    winText: 'Kuning! Hebat!',
    winVoiceKey: 'vo_kw_win_kuning',
    fill: '#FFD016',
    light: '#FFF199',
    dark: '#D49A00',
    outline: '#B57F00',
    cardBg: '#FFFBE6',
    cardBorder: '#F7D86B',
    innerBg: '#FFFDF5',
    faceLight: false,
  },
  hijau: {
    kind: 'hijau',
    label: 'Hijau',
    askText: 'Mana warna hijau?',
    askVoiceKey: 'vo_kw_ask_hijau',
    isText: 'Ini warna hijau.',
    isVoiceKey: 'vo_kw_is_hijau',
    winText: 'Hijau! Hebat!',
    winVoiceKey: 'vo_kw_win_hijau',
    fill: '#22B567',
    light: '#7CE8AF',
    dark: '#147D44',
    outline: '#116B3A',
    cardBg: '#ECFAF2',
    cardBorder: '#8BE0B2',
    innerBg: '#FFFFFF',
    faceLight: false,
  },
  oranye: {
    kind: 'oranye',
    label: 'Oranye',
    askText: 'Mana warna oranye?',
    askVoiceKey: 'vo_kw_ask_oranye',
    isText: 'Ini warna oranye.',
    isVoiceKey: 'vo_kw_is_oranye',
    winText: 'Oranye! Hebat!',
    winVoiceKey: 'vo_kw_win_oranye',
    fill: '#FF7D1A',
    light: '#FFBC80',
    dark: '#C95100',
    outline: '#AD4500',
    cardBg: '#FFF3E8',
    cardBorder: '#FFC08A',
    innerBg: '#FFFFFF',
    faceLight: false,
  },
  ungu: {
    kind: 'ungu',
    label: 'Ungu',
    askText: 'Mana warna ungu?',
    askVoiceKey: 'vo_kw_ask_ungu',
    isText: 'Ini warna ungu.',
    isVoiceKey: 'vo_kw_is_ungu',
    winText: 'Ungu! Hebat!',
    winVoiceKey: 'vo_kw_win_ungu',
    fill: '#8E5CF6',
    light: '#C8B2FF',
    dark: '#612EC9',
    outline: '#5123AD',
    cardBg: '#F5F0FF',
    cardBorder: '#C7B2FC',
    innerBg: '#FFFFFF',
    faceLight: false,
  },
  merah_muda: {
    kind: 'merah_muda',
    label: 'Merah Muda',
    askText: 'Mana warna merah muda?',
    askVoiceKey: 'vo_kw_ask_merah_muda',
    isText: 'Ini warna merah muda.',
    isVoiceKey: 'vo_kw_is_merah_muda',
    winText: 'Merah Muda! Hebat!',
    winVoiceKey: 'vo_kw_win_merah_muda',
    fill: '#F76DA2',
    light: '#FFB8D4',
    dark: '#C93872',
    outline: '#AD2B60',
    cardBg: '#FFF0F6',
    cardBorder: '#F9B0CD',
    innerBg: '#FFFFFF',
    faceLight: false,
  },
  hitam: {
    kind: 'hitam',
    label: 'Hitam',
    askText: 'Mana warna hitam?',
    askVoiceKey: 'vo_kw_ask_hitam',
    isText: 'Ini warna hitam.',
    isVoiceKey: 'vo_kw_is_hitam',
    winText: 'Hitam! Hebat!',
    winVoiceKey: 'vo_kw_win_hitam',
    fill: '#2B3038',
    light: '#5A6270',
    dark: '#14171C',
    outline: '#0F1216',
    cardBg: '#F1F3F6',
    cardBorder: '#B4BDCB',
    innerBg: '#FFFFFF',
    faceLight: true,
  },
  putih: {
    kind: 'putih',
    label: 'Putih',
    askText: 'Mana warna putih?',
    askVoiceKey: 'vo_kw_ask_putih',
    isText: 'Ini warna putih.',
    isVoiceKey: 'vo_kw_is_putih',
    winText: 'Putih! Hebat!',
    winVoiceKey: 'vo_kw_win_putih',
    fill: '#FFFFFF',
    light: '#FFFFFF',
    dark: '#D4DCE6',
    outline: '#7B8A9E',
    cardBg: '#EEF3F9',
    cardBorder: '#B8C6D8',
    innerBg: '#DCE6F2',
    faceLight: false,
  },
};

export const KENAL_WARNA_ROUNDS: KenalWarnaRoundConfig[] = [
  // --- Set 1 (5 correct -> milestone celebration): 2 contrasting primary colors -> 3 choices introducing Hijau ---
  {
    id: 0,
    target: 'merah',
    choices: ['merah', 'biru'],
  },
  {
    id: 1,
    target: 'kuning',
    choices: ['biru', 'kuning'],
  },
  {
    id: 2,
    target: 'biru',
    choices: ['merah', 'biru', 'kuning'],
  },
  {
    id: 3,
    target: 'hijau',
    choices: ['kuning', 'hijau', 'merah'],
  },
  {
    id: 4,
    target: 'merah',
    choices: ['hijau', 'merah', 'biru'],
    isSetEnd: true,
    offscreenPrompt: KENAL_WARNA_OFFSCREEN_PROMPT,
  },

  // --- Set 2 (5 correct -> milestone celebration): 3 choices introducing Oranye & Ungu -> 4 choices ---
  {
    id: 5,
    target: 'oranye',
    choices: ['biru', 'oranye', 'hijau'],
  },
  {
    id: 6,
    target: 'ungu',
    choices: ['kuning', 'ungu', 'merah'],
  },
  {
    id: 7,
    target: 'kuning',
    choices: ['ungu', 'kuning', 'biru', 'merah'],
  },
  {
    id: 8,
    target: 'hijau',
    choices: ['oranye', 'hijau', 'ungu', 'kuning'],
  },
  {
    id: 9,
    target: 'oranye',
    choices: ['merah', 'biru', 'oranye', 'hijau'],
    isSetEnd: true,
    offscreenPrompt: KENAL_WARNA_OFFSCREEN_PROMPT,
  },

  // --- Set 3 (5 correct -> milestone celebration): 4 choices introducing Merah Muda, Hitam & Putih ---
  {
    id: 10,
    target: 'merah_muda',
    choices: ['biru', 'merah_muda', 'kuning', 'hijau'],
  },
  {
    id: 11,
    target: 'hitam',
    choices: ['kuning', 'putih', 'hitam', 'oranye'],
  },
  {
    id: 12,
    target: 'putih',
    choices: ['hitam', 'biru', 'putih', 'merah'],
  },
  {
    id: 13,
    target: 'ungu',
    choices: ['merah_muda', 'hijau', 'ungu', 'kuning'],
  },
  {
    id: 14,
    target: 'merah',
    choices: ['putih', 'biru', 'merah', 'hitam'],
    isSetEnd: true,
    offscreenPrompt: KENAL_WARNA_OFFSCREEN_PROMPT,
  },
];

export function getKenalWarnaRoundConfig(index: number): KenalWarnaRoundConfig {
  const safe =
    ((Math.floor(index) % KENAL_WARNA_ROUNDS.length) + KENAL_WARNA_ROUNDS.length) %
    KENAL_WARNA_ROUNDS.length;
  return KENAL_WARNA_ROUNDS[safe];
}

export function getKenalWarnaSetBounds(index: number): {
  setStart: number;
  setEnd: number;
  posInSet: number;
  totalInSet: number;
} {
  const safe =
    ((Math.floor(index) % KENAL_WARNA_ROUNDS.length) + KENAL_WARNA_ROUNDS.length) %
    KENAL_WARNA_ROUNDS.length;
  const setIdx = Math.floor(safe / 5);
  const setStart = setIdx * 5;
  const setEnd = Math.min(KENAL_WARNA_ROUNDS.length - 1, setStart + 4);
  return {
    setStart,
    setEnd,
    posInSet: safe - setStart,
    totalInSet: 5,
  };
}
