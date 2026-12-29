import type { SuaraDefinition, SuaraKind, SuaraRoundConfig } from './types';

export const SUARA_OFFSCREEN_PROMPT =
  'Tirukan bunyi hewan dan kendaraan bersama di rumah!';

export const SUARA_DEFS: Record<SuaraKind, SuaraDefinition> = {
  kucing: {
    kind: 'kucing',
    label: 'Kucing',
    onomatopoeia: 'Meong!',
    sfxKey: 'sfx_suara_kucing',
    winVoiceKey: 'vo_suara_win_kucing',
    nameVoiceKey: 'vo_suara_name_kucing',
    winText: 'Kucing! Hebat!',
    nameText: 'Kucing.',
    accentColor: '#FF8A5B',
    borderColor: '#FFC1A6',
    bgTint: '#FFF3EC',
    spritePath: 'assets/sprites/suara_kucing.png',
  },
  anjing: {
    kind: 'anjing',
    label: 'Anjing',
    onomatopoeia: 'Guk guk!',
    sfxKey: 'sfx_suara_anjing',
    winVoiceKey: 'vo_suara_win_anjing',
    nameVoiceKey: 'vo_suara_name_anjing',
    winText: 'Anjing! Hebat!',
    nameText: 'Anjing.',
    accentColor: '#F4A926',
    borderColor: '#F7C97E',
    bgTint: '#FFF9E2',
    spritePath: 'assets/sprites/suara_anjing.png',
  },
  bebek: {
    kind: 'bebek',
    label: 'Bebek',
    onomatopoeia: 'Kwek-kwek!',
    sfxKey: 'sfx_suara_bebek',
    winVoiceKey: 'vo_suara_win_bebek',
    nameVoiceKey: 'vo_suara_name_bebek',
    winText: 'Bebek! Hebat!',
    nameText: 'Bebek.',
    accentColor: '#E8B015',
    borderColor: '#FCE08B',
    bgTint: '#FFFBDF',
    spritePath: 'assets/sprites/suara_bebek.png',
  },
  sapi: {
    kind: 'sapi',
    label: 'Sapi',
    onomatopoeia: 'Mooo!',
    sfxKey: 'sfx_suara_sapi',
    winVoiceKey: 'vo_suara_win_sapi',
    nameVoiceKey: 'vo_suara_name_sapi',
    winText: 'Sapi! Hebat!',
    nameText: 'Sapi.',
    accentColor: '#52C488',
    borderColor: '#94DFB7',
    bgTint: '#EDFAF3',
    spritePath: 'assets/sprites/suara_sapi.png',
  },
  mobil: {
    kind: 'mobil',
    label: 'Mobil',
    onomatopoeia: 'Tin-tin!',
    sfxKey: 'sfx_suara_mobil',
    winVoiceKey: 'vo_suara_win_mobil',
    nameVoiceKey: 'vo_suara_name_mobil',
    winText: 'Mobil! Hebat!',
    nameText: 'Mobil.',
    accentColor: '#E85D4A',
    borderColor: '#F7A89D',
    bgTint: '#FFF0EE',
    spritePath: 'assets/sprites/suara_mobil.png',
  },
  sepeda: {
    kind: 'sepeda',
    label: 'Sepeda',
    onomatopoeia: 'Kring-kring!',
    sfxKey: 'sfx_suara_sepeda',
    winVoiceKey: 'vo_suara_win_sepeda',
    nameVoiceKey: 'vo_suara_name_sepeda',
    winText: 'Sepeda! Hebat!',
    nameText: 'Sepeda.',
    accentColor: '#4EA8DE',
    borderColor: '#98CDF0',
    bgTint: '#ECF7FF',
    spritePath: 'assets/sprites/suara_sepeda.png',
  },
  kereta: {
    kind: 'kereta',
    label: 'Kereta',
    onomatopoeia: 'Tut-tut!',
    sfxKey: 'sfx_suara_kereta',
    winVoiceKey: 'vo_suara_win_kereta',
    nameVoiceKey: 'vo_suara_name_kereta',
    winText: 'Kereta! Hebat!',
    nameText: 'Kereta.',
    accentColor: '#9775FA',
    borderColor: '#C5B3FB',
    bgTint: '#F5F0FF',
    spritePath: 'assets/sprites/suara_kereta.png',
  },
  gendang: {
    kind: 'gendang',
    label: 'Gendang',
    onomatopoeia: 'Duk-duk!',
    sfxKey: 'sfx_suara_gendang',
    winVoiceKey: 'vo_suara_win_gendang',
    nameVoiceKey: 'vo_suara_name_gendang',
    winText: 'Gendang! Hebat!',
    nameText: 'Gendang.',
    accentColor: '#D97736',
    borderColor: '#F0BC94',
    bgTint: '#FFF4EB',
    spritePath: 'assets/sprites/suara_gendang.png',
  },
};

export const SUARA_ROUNDS: SuaraRoundConfig[] = [
  // --- Set 1 (5 sounds -> big celebration): starts with 2 cards, gently grows to 3 ---
  {
    id: 0,
    target: 'kucing',
    choices: ['kucing', 'anjing'],
  },
  {
    id: 1,
    target: 'mobil',
    choices: ['bebek', 'mobil'],
  },
  {
    id: 2,
    target: 'sepeda',
    choices: ['anjing', 'sepeda', 'kucing'],
  },
  {
    id: 3,
    target: 'bebek',
    choices: ['sapi', 'bebek', 'gendang'],
  },
  {
    id: 4,
    target: 'sapi',
    choices: ['kereta', 'sapi', 'mobil'],
    isSetEnd: true,
    offscreenPrompt: SUARA_OFFSCREEN_PROMPT,
  },

  // --- Set 2 (5 sounds -> big celebration): 3 to 4 cards ---
  {
    id: 5,
    target: 'anjing',
    choices: ['anjing', 'kereta', 'bebek'],
  },
  {
    id: 6,
    target: 'gendang',
    choices: ['kucing', 'gendang', 'sepeda'],
  },
  {
    id: 7,
    target: 'kereta',
    choices: ['mobil', 'kereta', 'sepeda', 'sapi'],
  },
  {
    id: 8,
    target: 'kucing',
    choices: ['bebek', 'kucing', 'anjing', 'gendang'],
  },
  {
    id: 9,
    target: 'mobil',
    choices: ['sepeda', 'mobil', 'kereta', 'sapi'],
    isSetEnd: true,
    offscreenPrompt: SUARA_OFFSCREEN_PROMPT,
  },

  // --- Set 3 (5 sounds -> big celebration): 4 cards across all 8 sounds ---
  {
    id: 10,
    target: 'anjing',
    choices: ['bebek', 'sapi', 'kucing', 'anjing'],
  },
  {
    id: 11,
    target: 'sepeda',
    choices: ['gendang', 'sepeda', 'mobil', 'kereta'],
  },
  {
    id: 12,
    target: 'bebek',
    choices: ['sapi', 'bebek', 'gendang', 'kucing'],
  },
  {
    id: 13,
    target: 'gendang',
    choices: ['kereta', 'mobil', 'anjing', 'gendang'],
  },
  {
    id: 14,
    target: 'kereta',
    choices: ['sepeda', 'kereta', 'sapi', 'kucing'],
    isSetEnd: true,
    offscreenPrompt: SUARA_OFFSCREEN_PROMPT,
  },
];

export function getSuaraRoundConfig(index: number): SuaraRoundConfig {
  const safe =
    ((Math.floor(index) % SUARA_ROUNDS.length) + SUARA_ROUNDS.length) %
    SUARA_ROUNDS.length;
  return SUARA_ROUNDS[safe];
}

export function getSuaraSetBounds(index: number): {
  setStart: number;
  setEnd: number;
  posInSet: number;
  totalInSet: number;
} {
  const safe =
    ((Math.floor(index) % SUARA_ROUNDS.length) + SUARA_ROUNDS.length) %
    SUARA_ROUNDS.length;
  const setIdx = Math.floor(safe / 5);
  const setStart = setIdx * 5;
  const setEnd = Math.min(SUARA_ROUNDS.length - 1, setStart + 4);
  return {
    setStart,
    setEnd,
    posInSet: safe - setStart,
    totalInSet: 5,
  };
}
