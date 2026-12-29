import type {
  UmpetAnimalDefinition,
  UmpetAnimalKind,
  UmpetHidingSpotKind,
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

export function getUmpetRoundConfig(index: number): UmpetRoundConfig {
  const safe =
    ((Math.floor(index) % UMPET_ROUNDS.length) + UMPET_ROUNDS.length) % UMPET_ROUNDS.length;
  return UMPET_ROUNDS[safe];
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
