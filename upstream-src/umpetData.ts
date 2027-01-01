import type {
  UmpetAnimalDefinition,
  UmpetAnimalKind,
  UmpetHidingSpotKind,
  UmpetRoomRoundConfig,
  UmpetRoomSceneDef,
  UmpetRoomSceneId,
  UmpetRoundConfig,
  UmpetSpotDefinition,
} from './types';

export const UMPET_OFFSCREEN_PROMPT =
  'Ayo main cilukba pakai selimut atau bantal bersama di rumah!';

export const UMPET_SPOT_DEFS: Record<UmpetHidingSpotKind, UmpetSpotDefinition> = {
  semak: {
    kind: 'semak',
    label: 'Semak',
    spritePath: 'assets/sprites/umpet_semak.png',
    accentColor: '#52C488',
    bgTint: '#EDFAF3',
    borderColor: '#94DFB7',
  },
  kotak: {
    kind: 'kotak',
    label: 'Kotak',
    spritePath: 'assets/sprites/umpet_kotak.png',
    accentColor: '#F4A926',
    bgTint: '#FFF8E6',
    borderColor: '#F7CE82',
  },
  awan: {
    kind: 'awan',
    label: 'Awan',
    spritePath: 'assets/sprites/umpet_awan.png',
    accentColor: '#4EA8DE',
    bgTint: '#ECF7FF',
    borderColor: '#98CDF0',
  },
};

export const UMPET_ROOM_SCENES: Record<UmpetRoomSceneId, UmpetRoomSceneDef> = {
  ruang_tamu: {
    id: 'ruang_tamu',
    label: 'Ruang Tamu',
    imagePath: 'assets/backgrounds/umpet_env_ruang_tamu.png',
    topBgColor: '#F5E7CE',
    bottomBgColor: '#E5BE8A',
    spots: [
      {
        id: 'gorden',
        label: 'Gorden',
        nx: 0.19,
        ny: 0.45,
        nw: 0.11,
        nh: 0.42,
        peekX: 0.21,
        peekY: 0.44,
        peekScale: 0.9,
      },
      {
        id: 'sofa',
        label: 'Sofa',
        nx: 0.37,
        ny: 0.56,
        nw: 0.30,
        nh: 0.28,
        peekX: 0.37,
        peekY: 0.41,
        peekScale: 1.05,
      },
      {
        id: 'meja',
        label: 'Meja',
        nx: 0.515,
        ny: 0.72,
        nw: 0.22,
        nh: 0.22,
        peekX: 0.515,
        peekY: 0.65,
        peekScale: 0.95,
      },
      {
        id: 'tanaman',
        label: 'Tanaman',
        nx: 0.73,
        ny: 0.48,
        nw: 0.14,
        nh: 0.34,
        peekX: 0.73,
        peekY: 0.35,
        peekScale: 0.95,
      },
      {
        id: 'kotak_mainan',
        label: 'Kotak Mainan',
        nx: 0.82,
        ny: 0.63,
        nw: 0.12,
        nh: 0.22,
        peekX: 0.82,
        peekY: 0.53,
        peekScale: 0.92,
      },
    ],
  },
  taman: {
    id: 'taman',
    label: 'Taman Ceria',
    imagePath: 'assets/backgrounds/umpet_env_taman.png',
    topBgColor: '#C9E9F7',
    bottomBgColor: '#A9C97B',
    spots: [
      {
        id: 'pohon',
        label: 'Pohon',
        nx: 0.14,
        ny: 0.58,
        nw: 0.16,
        nh: 0.40,
        peekX: 0.17,
        peekY: 0.53,
        peekScale: 0.95,
      },
      {
        id: 'rumah_kayu',
        label: 'Rumah Kayu',
        nx: 0.33,
        ny: 0.54,
        nw: 0.22,
        nh: 0.34,
        peekX: 0.33,
        peekY: 0.38,
        peekScale: 1.0,
      },
      {
        id: 'semak_bunga',
        label: 'Semak Bunga',
        nx: 0.51,
        ny: 0.79,
        nw: 0.22,
        nh: 0.24,
        peekX: 0.51,
        peekY: 0.68,
        peekScale: 1.02,
      },
      {
        id: 'bangku',
        label: 'Bangku',
        nx: 0.67,
        ny: 0.59,
        nw: 0.18,
        nh: 0.22,
        peekX: 0.67,
        peekY: 0.49,
        peekScale: 0.96,
      },
      {
        id: 'tenda',
        label: 'Tenda',
        nx: 0.84,
        ny: 0.60,
        nw: 0.22,
        nh: 0.40,
        peekX: 0.84,
        peekY: 0.45,
        peekScale: 1.0,
      },
    ],
  },
};

export const UMPET_ANIMAL_DEFS: Record<UmpetAnimalKind, UmpetAnimalDefinition> = {
  kucing: {
    kind: 'kucing',
    label: 'Kucing',
    onomatopoeia: 'Meong!',
    askText: 'Mana kucing? Ketuk tempatnya!',
    askVoiceKey: 'vo_umpet_ask_kucing',
    winText: 'Cilukba! Kucing! Hebat!',
    winVoiceKey: 'vo_umpet_win_kucing',
    sfxKey: 'sfx_suara_kucing',
    accentColor: '#FF8A5B',
    borderColor: '#FFC1A6',
    bgTint: '#FFF3EC',
    spritePath: 'assets/sprites/suara_kucing.png',
    clueKind: 'cat_tail',
  },
  kelinci: {
    kind: 'kelinci',
    label: 'Kelinci',
    onomatopoeia: 'Hap-hap!',
    askText: 'Siapa yang sembunyi? Cari kelinci!',
    askVoiceKey: 'vo_umpet_ask_kelinci',
    winText: 'Cilukba! Kelinci! Hebat!',
    winVoiceKey: 'vo_umpet_win_kelinci',
    sfxKey: 'sfx_umpet_kelinci',
    accentColor: '#FF6B9D',
    borderColor: '#FFACD2',
    bgTint: '#FFF0F7',
    spritePath: 'assets/sprites/umpet_kelinci.png',
    clueKind: 'bunny_ears',
  },
  anjing: {
    kind: 'anjing',
    label: 'Anjing',
    onomatopoeia: 'Guk-guk!',
    askText: 'Mana anjing? Ketuk tempatnya!',
    askVoiceKey: 'vo_umpet_ask_anjing',
    winText: 'Cilukba! Anjing! Hebat!',
    winVoiceKey: 'vo_umpet_win_anjing',
    sfxKey: 'sfx_suara_anjing',
    accentColor: '#F4A926',
    borderColor: '#F7C97E',
    bgTint: '#FFF9E2',
    spritePath: 'assets/sprites/suara_anjing.png',
    clueKind: 'dog_tail',
  },
  rusa: {
    kind: 'rusa',
    label: 'Rusa',
    onomatopoeia: 'Ting-ting!',
    askText: 'Siapa yang sembunyi? Cari rusa!',
    askVoiceKey: 'vo_umpet_ask_rusa',
    winText: 'Cilukba! Rusa! Hebat!',
    winVoiceKey: 'vo_umpet_win_rusa',
    sfxKey: 'sfx_umpet_rusa',
    accentColor: '#D9822B',
    borderColor: '#F2C08A',
    bgTint: '#FFF5EA',
    spritePath: 'assets/sprites/umpet_rusa.png',
    clueKind: 'deer_antlers',
  },
  bebek: {
    kind: 'bebek',
    label: 'Bebek',
    onomatopoeia: 'Kwek-kwek!',
    askText: 'Mana bebek? Ketuk tempatnya!',
    askVoiceKey: 'vo_umpet_ask_bebek',
    winText: 'Cilukba! Bebek! Hebat!',
    winVoiceKey: 'vo_umpet_win_bebek',
    sfxKey: 'sfx_suara_bebek',
    accentColor: '#E8B015',
    borderColor: '#FCE08B',
    bgTint: '#FFFBDF',
    spritePath: 'assets/sprites/suara_bebek.png',
    clueKind: 'duck_tuft',
  },
  sapi: {
    kind: 'sapi',
    label: 'Sapi',
    onomatopoeia: 'Mooo!',
    askText: 'Mana sapi? Ketuk tempatnya!',
    askVoiceKey: 'vo_umpet_ask_sapi',
    winText: 'Cilukba! Sapi! Hebat!',
    winVoiceKey: 'vo_umpet_win_sapi',
    sfxKey: 'sfx_suara_sapi',
    accentColor: '#52C488',
    borderColor: '#94DFB7',
    bgTint: '#EDFAF3',
    spritePath: 'assets/sprites/suara_sapi.png',
    clueKind: 'cow_horns',
  },
};

export const UMPET_ROUNDS: UmpetRoundConfig[] = [
  // --- Set 1 (5 animals -> Tarsi milestone celebration): starts with 2 spots, grows to 3 ---
  {
    id: 0,
    targetAnimal: 'kucing',
    spots: ['semak', 'kotak'],
    targetSpotIndex: 0,
  },
  {
    id: 1,
    targetAnimal: 'kelinci',
    spots: ['kotak', 'semak'],
    targetSpotIndex: 1,
  },
  {
    id: 2,
    targetAnimal: 'bebek',
    spots: ['semak', 'awan', 'kotak'],
    targetSpotIndex: 1,
  },
  {
    id: 3,
    targetAnimal: 'anjing',
    spots: ['awan', 'semak', 'kotak'],
    targetSpotIndex: 2,
  },
  {
    id: 4,
    targetAnimal: 'rusa',
    spots: ['semak', 'kotak', 'awan'],
    targetSpotIndex: 0,
    isSetEnd: true,
    offscreenPrompt: UMPET_OFFSCREEN_PROMPT,
  },

  // --- Set 2 (5 animals -> Tarsi milestone celebration) ---
  {
    id: 5,
    targetAnimal: 'sapi',
    spots: ['kotak', 'semak', 'awan'],
    targetSpotIndex: 1,
  },
  {
    id: 6,
    targetAnimal: 'kelinci',
    spots: ['awan', 'kotak', 'semak'],
    targetSpotIndex: 2,
  },
  {
    id: 7,
    targetAnimal: 'kucing',
    spots: ['kotak', 'awan', 'semak'],
    targetSpotIndex: 0,
  },
  {
    id: 8,
    targetAnimal: 'rusa',
    spots: ['awan', 'semak', 'kotak'],
    targetSpotIndex: 1,
  },
  {
    id: 9,
    targetAnimal: 'bebek',
    spots: ['semak', 'kotak', 'awan'],
    targetSpotIndex: 2,
    isSetEnd: true,
    offscreenPrompt: UMPET_OFFSCREEN_PROMPT,
  },

  // --- Set 3 (5 animals -> Tarsi milestone celebration) ---
  {
    id: 10,
    targetAnimal: 'anjing',
    spots: ['semak', 'awan', 'kotak'],
    targetSpotIndex: 0,
  },
  {
    id: 11,
    targetAnimal: 'sapi',
    spots: ['awan', 'kotak', 'semak'],
    targetSpotIndex: 1,
  },
  {
    id: 12,
    targetAnimal: 'kelinci',
    spots: ['kotak', 'semak', 'awan'],
    targetSpotIndex: 2,
  },
  {
    id: 13,
    targetAnimal: 'kucing',
    spots: ['awan', 'semak', 'kotak'],
    targetSpotIndex: 1,
  },
  {
    id: 14,
    targetAnimal: 'rusa',
    spots: ['kotak', 'awan', 'semak'],
    targetSpotIndex: 0,
    isSetEnd: true,
    offscreenPrompt: UMPET_OFFSCREEN_PROMPT,
  },
];

export const UMPET_ROOM_ROUNDS: UmpetRoomRoundConfig[] = [
  // --- Set 1: Ruang Tamu & Taman ---
  { id: 0, sceneId: 'ruang_tamu', targetAnimal: 'kucing', targetSpotId: 'sofa' },
  { id: 1, sceneId: 'ruang_tamu', targetAnimal: 'kelinci', targetSpotId: 'tanaman' },
  { id: 2, sceneId: 'taman', targetAnimal: 'anjing', targetSpotId: 'rumah_kayu' },
  { id: 3, sceneId: 'taman', targetAnimal: 'bebek', targetSpotId: 'semak_bunga' },
  {
    id: 4,
    sceneId: 'ruang_tamu',
    targetAnimal: 'rusa',
    targetSpotId: 'gorden',
    isSetEnd: true,
    offscreenPrompt: UMPET_OFFSCREEN_PROMPT,
  },

  // --- Set 2 ---
  { id: 5, sceneId: 'taman', targetAnimal: 'sapi', targetSpotId: 'tenda' },
  { id: 6, sceneId: 'ruang_tamu', targetAnimal: 'anjing', targetSpotId: 'meja' },
  { id: 7, sceneId: 'taman', targetAnimal: 'kelinci', targetSpotId: 'pohon' },
  { id: 8, sceneId: 'ruang_tamu', targetAnimal: 'bebek', targetSpotId: 'kotak_mainan' },
  {
    id: 9,
    sceneId: 'taman',
    targetAnimal: 'kucing',
    targetSpotId: 'bangku',
    isSetEnd: true,
    offscreenPrompt: UMPET_OFFSCREEN_PROMPT,
  },

  // --- Set 3 ---
  { id: 10, sceneId: 'ruang_tamu', targetAnimal: 'sapi', targetSpotId: 'sofa' },
  { id: 11, sceneId: 'taman', targetAnimal: 'rusa', targetSpotId: 'semak_bunga' },
  { id: 12, sceneId: 'ruang_tamu', targetAnimal: 'kelinci', targetSpotId: 'kotak_mainan' },
  { id: 13, sceneId: 'taman', targetAnimal: 'anjing', targetSpotId: 'tenda' },
  {
    id: 14,
    sceneId: 'ruang_tamu',
    targetAnimal: 'kucing',
    targetSpotId: 'tanaman',
    isSetEnd: true,
    offscreenPrompt: UMPET_OFFSCREEN_PROMPT,
  },
];

export function getUmpetRoundConfig(index: number): UmpetRoundConfig {
  const safe =
    ((Math.floor(index) % UMPET_ROUNDS.length) + UMPET_ROUNDS.length) % UMPET_ROUNDS.length;
  return UMPET_ROUNDS[safe];
}

export function getUmpetRoomRoundConfig(index: number): UmpetRoomRoundConfig {
  const safe =
    ((Math.floor(index) % UMPET_ROOM_ROUNDS.length) + UMPET_ROOM_ROUNDS.length) %
    UMPET_ROOM_ROUNDS.length;
  return UMPET_ROOM_ROUNDS[safe];
}

export function getUmpetSetBounds(index: number): {
  setStart: number;
  setEnd: number;
  posInSet: number;
  totalInSet: number;
} {
  const safe =
    ((Math.floor(index) % UMPET_ROUNDS.length) + UMPET_ROUNDS.length) % UMPET_ROUNDS.length;
  const setIdx = Math.floor(safe / 5);
  const setStart = setIdx * 5;
  const setEnd = Math.min(UMPET_ROUNDS.length - 1, setStart + 4);
  return {
    setStart,
    setEnd,
    posInSet: safe - setStart,
    totalInSet: 5,
  };
}
