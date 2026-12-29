import type {
  BayanganDefinition,
  BayanganKind,
  BayanganRoundConfig,
} from './types';

export const BAYANGAN_OFFSCREEN_PROMPT =
  'Ayo main tebak bayangan pakai tangan dan lampu senter di rumah!';

export const BAYANGAN_DEFS: Record<BayanganKind, BayanganDefinition> = {
  kucing: {
    kind: 'kucing',
    label: 'Kucing',
    onomatopoeia: 'Meong!',
    sfxKey: 'sfx_suara_kucing',
    winVoiceKey: 'vo_suara_win_kucing',
    nameVoiceKey: 'vo_suara_name_kucing',
    winText: 'Kucing! Hebat!',
    nameText: 'Ini Kucing.',
    accentColor: '#FF8A5B',
    borderColor: '#FFC1A6',
    bgTint: '#FFF3EC',
    spritePath: 'assets/sprites/suara_kucing.png',
    motionKind: 'hop',
  },
  anjing: {
    kind: 'anjing',
    label: 'Anjing',
    onomatopoeia: 'Guk guk!',
    sfxKey: 'sfx_suara_anjing',
    winVoiceKey: 'vo_suara_win_anjing',
    nameVoiceKey: 'vo_suara_name_anjing',
    winText: 'Anjing! Hebat!',
    nameText: 'Ini Anjing.',
    accentColor: '#F4A926',
    borderColor: '#F7C97E',
    bgTint: '#FFF9E2',
    spritePath: 'assets/sprites/suara_anjing.png',
    motionKind: 'hop',
  },
  bebek: {
    kind: 'bebek',
    label: 'Bebek',
    onomatopoeia: 'Kwek-kwek!',
    sfxKey: 'sfx_suara_bebek',
    winVoiceKey: 'vo_suara_win_bebek',
    nameVoiceKey: 'vo_suara_name_bebek',
    winText: 'Bebek! Hebat!',
    nameText: 'Ini Bebek.',
    accentColor: '#E8B015',
    borderColor: '#FCE08B',
    bgTint: '#FFFBDF',
    spritePath: 'assets/sprites/suara_bebek.png',
    motionKind: 'hop',
  },
  sapi: {
    kind: 'sapi',
    label: 'Sapi',
    onomatopoeia: 'Mooo!',
    sfxKey: 'sfx_suara_sapi',
    winVoiceKey: 'vo_suara_win_sapi',
    nameVoiceKey: 'vo_suara_name_sapi',
    winText: 'Sapi! Hebat!',
    nameText: 'Ini Sapi.',
    accentColor: '#52C488',
    borderColor: '#94DFB7',
    bgTint: '#EDFAF3',
    spritePath: 'assets/sprites/suara_sapi.png',
    motionKind: 'hop',
  },
  mobil: {
    kind: 'mobil',
    label: 'Mobil',
    onomatopoeia: 'Tin-tin!',
    sfxKey: 'sfx_suara_mobil',
    winVoiceKey: 'vo_suara_win_mobil',
    nameVoiceKey: 'vo_suara_name_mobil',
    winText: 'Mobil! Hebat!',
    nameText: 'Ini Mobil.',
    accentColor: '#E85D4A',
    borderColor: '#F7A89D',
    bgTint: '#FFF0EE',
    spritePath: 'assets/sprites/suara_mobil.png',
    motionKind: 'drive',
  },
  kereta: {
    kind: 'kereta',
    label: 'Kereta',
    onomatopoeia: 'Tut-tut!',
    sfxKey: 'sfx_suara_kereta',
    winVoiceKey: 'vo_suara_win_kereta',
    nameVoiceKey: 'vo_suara_name_kereta',
    winText: 'Kereta! Hebat!',
    nameText: 'Ini Kereta.',
    accentColor: '#9775FA',
    borderColor: '#C5B3FB',
    bgTint: '#F5F0FF',
    spritePath: 'assets/sprites/suara_kereta.png',
    motionKind: 'drive',
  },
  pesawat: {
    kind: 'pesawat',
    label: 'Pesawat',
    onomatopoeia: 'Wuuush!',
    sfxKey: 'sfx_bayangan_pesawat',
    winVoiceKey: 'vo_bayangan_win_pesawat',
    nameVoiceKey: 'vo_bayangan_name_pesawat',
    winText: 'Pesawat! Hebat!',
    nameText: 'Ini Pesawat.',
    accentColor: '#3A9AD9',
    borderColor: '#8ED0FA',
    bgTint: '#EDF8FF',
    spritePath: 'assets/sprites/bayangan_pesawat.png',
    motionKind: 'fly',
  },
  kapal: {
    kind: 'kapal',
    label: 'Kapal',
    onomatopoeia: 'Tuuut!',
    sfxKey: 'sfx_bayangan_kapal',
    winVoiceKey: 'vo_bayangan_win_kapal',
    nameVoiceKey: 'vo_bayangan_name_kapal',
    winText: 'Kapal! Hebat!',
    nameText: 'Ini Kapal.',
    accentColor: '#2BB3A3',
    borderColor: '#8CE0D6',
    bgTint: '#EAFBF8',
    spritePath: 'assets/sprites/bayangan_kapal.png',
    motionKind: 'sail',
  },
};

export const BAYANGAN_ROUNDS: BayanganRoundConfig[] = [
  // --- Set 1 (5 matches -> big celebration): starts with 2 choices, grows to 3 ---
  {
    id: 0,
    target: 'kucing',
    choices: ['kucing', 'mobil'],
  },
  {
    id: 1,
    target: 'pesawat',
    choices: ['bebek', 'pesawat'],
  },
  {
    id: 2,
    target: 'kapal',
    choices: ['anjing', 'kapal', 'kereta'],
  },
  {
    id: 3,
    target: 'bebek',
    choices: ['sapi', 'bebek', 'pesawat'],
  },
  {
    id: 4,
    target: 'mobil',
    choices: ['kucing', 'mobil', 'kapal'],
    isSetEnd: true,
    offscreenPrompt: BAYANGAN_OFFSCREEN_PROMPT,
  },

  // --- Set 2 (5 matches -> big celebration): 3 distinct choices ---
  {
    id: 5,
    target: 'anjing',
    choices: ['anjing', 'pesawat', 'sapi'],
  },
  {
    id: 6,
    target: 'kereta',
    choices: ['bebek', 'kereta', 'kucing'],
  },
  {
    id: 7,
    target: 'sapi',
    choices: ['kapal', 'sapi', 'mobil'],
  },
  {
    id: 8,
    target: 'pesawat',
    choices: ['pesawat', 'anjing', 'kereta'],
  },
  {
    id: 9,
    target: 'kapal',
    choices: ['kucing', 'bebek', 'kapal'],
    isSetEnd: true,
    offscreenPrompt: BAYANGAN_OFFSCREEN_PROMPT,
  },

  // --- Set 3 (5 matches -> big celebration): mixed animals & vehicles ---
  {
    id: 10,
    target: 'kucing',
    choices: ['kereta', 'kucing', 'kapal'],
  },
  {
    id: 11,
    target: 'mobil',
    choices: ['sapi', 'pesawat', 'mobil'],
  },
  {
    id: 12,
    target: 'bebek',
    choices: ['bebek', 'anjing', 'kapal'],
  },
  {
    id: 13,
    target: 'kereta',
    choices: ['mobil', 'kereta', 'sapi'],
  },
  {
    id: 14,
    target: 'sapi',
    choices: ['pesawat', 'kucing', 'sapi'],
    isSetEnd: true,
    offscreenPrompt: BAYANGAN_OFFSCREEN_PROMPT,
  },
];

export function getBayanganRoundConfig(index: number): BayanganRoundConfig {
  const safe =
    ((Math.floor(index) % BAYANGAN_ROUNDS.length) + BAYANGAN_ROUNDS.length) %
    BAYANGAN_ROUNDS.length;
  return BAYANGAN_ROUNDS[safe];
}

export function getBayanganSetBounds(index: number): {
  setStart: number;
  setEnd: number;
  posInSet: number;
  totalInSet: number;
} {
  const safe =
    ((Math.floor(index) % BAYANGAN_ROUNDS.length) + BAYANGAN_ROUNDS.length) %
    BAYANGAN_ROUNDS.length;
  const setIdx = Math.floor(safe / 5);
  const setStart = setIdx * 5;
  const setEnd = Math.min(BAYANGAN_ROUNDS.length - 1, setStart + 4);
  return {
    setStart,
    setEnd,
    posInSet: safe - setStart,
    totalInSet: 5,
  };
}
