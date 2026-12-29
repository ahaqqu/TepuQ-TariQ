import type {
  AktivitasDefinition,
  AktivitasKind,
  AktivitasRoundConfig,
} from './types';

export const AKTIVITAS_OFFSCREEN_PROMPT =
  'Ayo tirukan gerakan aktivitas bersama di rumah!';

export const AKTIVITAS_DEFS: Record<AktivitasKind, AktivitasDefinition> = {
  sikat_gigi: {
    kind: 'sikat_gigi',
    label: 'Sikat gigi',
    askText: 'Mana yang sedang sikat gigi?',
    askVoiceKey: 'vo_act_ask_sikat_gigi',
    isText: 'Ini sedang sikat gigi.',
    isVoiceKey: 'vo_act_is_sikat_gigi',
    winText: 'Sikat gigi! Hebat!',
    winVoiceKey: 'vo_act_win_sikat_gigi',
    accentColor: '#3BAFDA',
    borderColor: '#96D5EE',
    bgTint: '#EAF7FD',
    spritePath: 'assets/sprites/tarsi_act_sikat_gigi.png',
    anim: {
      framesDir: 'assets/tarsi_act_sikat_gigi',
      frameCount: 9,
      fps: 10,
      scale: 1.5,
      origin: [0.5, 0.9922],
    },
  },
  makan: {
    kind: 'makan',
    label: 'Makan',
    askText: 'Mana yang sedang makan?',
    askVoiceKey: 'vo_act_ask_makan',
    isText: 'Ini sedang makan.',
    isVoiceKey: 'vo_act_is_makan',
    winText: 'Makan! Hebat!',
    winVoiceKey: 'vo_act_win_makan',
    accentColor: '#FF8A5B',
    borderColor: '#FFC2A8',
    bgTint: '#FFF3EC',
    spritePath: 'assets/sprites/tarsi_act_makan.png',
    anim: {
      framesDir: 'assets/tarsi_act_makan',
      frameCount: 10,
      fps: 10,
      scale: 1.5,
      origin: [0.5, 0.9922],
    },
  },
  salam: {
    kind: 'salam',
    label: 'Salam',
    askText: 'Mana yang sedang salam?',
    askVoiceKey: 'vo_act_ask_salam',
    isText: 'Ini sedang salam.',
    isVoiceKey: 'vo_act_is_salam',
    winText: 'Salam! Hebat!',
    winVoiceKey: 'vo_act_win_salam',
    accentColor: '#F4A926',
    borderColor: '#F7C97E',
    bgTint: '#FFF9E2',
    spritePath: 'assets/sprites/tarsi_act_salam.png',
    anim: {
      framesDir: 'assets/tarsi_act_salam',
      frameCount: 10,
      fps: 10,
      scale: 1.5,
      origin: [0.5, 0.9922],
    },
  },
  sholat: {
    kind: 'sholat',
    label: 'Sholat',
    askText: 'Mana yang sedang sholat?',
    askVoiceKey: 'vo_act_ask_sholat',
    isText: 'Ini sedang sholat.',
    isVoiceKey: 'vo_act_is_sholat',
    winText: 'Sholat! Hebat!',
    winVoiceKey: 'vo_act_win_sholat',
    accentColor: '#2BB3A3',
    borderColor: '#8CE0D6',
    bgTint: '#EAFBF8',
    spritePath: 'assets/sprites/tarsi_act_sholat.png',
    anim: {
      framesDir: 'assets/tarsi_act_sholat',
      frameCount: 8,
      fps: 10,
      scale: 1.52,
      origin: [0.5, 0.9922],
    },
  },
  tidur: {
    kind: 'tidur',
    label: 'Tidur',
    askText: 'Mana yang sedang tidur?',
    askVoiceKey: 'vo_act_ask_tidur',
    isText: 'Ini sedang tidur.',
    isVoiceKey: 'vo_act_is_tidur',
    winText: 'Tidur! Hebat!',
    winVoiceKey: 'vo_act_win_tidur',
    accentColor: '#9775FA',
    borderColor: '#C5B3FB',
    bgTint: '#F5F0FF',
    spritePath: 'assets/sprites/tarsi_act_tidur.png',
    anim: {
      framesDir: 'assets/tarsi_act_tidur',
      frameCount: 14,
      fps: 10,
      scale: 1.58,
      origin: [0.5, 0.9922],
    },
  },
  lari: {
    kind: 'lari',
    label: 'Lari',
    askText: 'Mana yang sedang lari?',
    askVoiceKey: 'vo_act_ask_lari',
    isText: 'Ini sedang lari.',
    isVoiceKey: 'vo_act_is_lari',
    winText: 'Lari! Hebat!',
    winVoiceKey: 'vo_act_win_lari',
    accentColor: '#E85D4A',
    borderColor: '#F6A59A',
    bgTint: '#FFF0ED',
    spritePath: 'assets/sprites/tarsi_act_lari.png',
    anim: {
      framesDir: 'assets/tarsi_act_lari',
      frameCount: 8,
      fps: 10,
      scale: 1.5,
      origin: [0.5, 0.9922],
    },
  },
  lompat: {
    kind: 'lompat',
    label: 'Lompat',
    askText: 'Mana yang sedang lompat?',
    askVoiceKey: 'vo_act_ask_lompat',
    isText: 'Ini sedang lompat.',
    isVoiceKey: 'vo_act_is_lompat',
    winText: 'Lompat! Hebat!',
    winVoiceKey: 'vo_act_win_lompat',
    accentColor: '#52C488',
    borderColor: '#94DFB7',
    bgTint: '#EDFAF3',
    spritePath: 'assets/sprites/tarsi_act_lompat.png',
    anim: {
      framesDir: 'assets/tarsi_act_lompat',
      frameCount: 9,
      fps: 10,
      scale: 1.24,
      origin: [0.5, 0.9922],
    },
  },
  berenang: {
    kind: 'berenang',
    label: 'Berenang',
    askText: 'Mana yang sedang berenang?',
    askVoiceKey: 'vo_act_ask_berenang',
    isText: 'Ini sedang berenang.',
    isVoiceKey: 'vo_act_is_berenang',
    winText: 'Berenang! Hebat!',
    winVoiceKey: 'vo_act_win_berenang',
    accentColor: '#4EA8DE',
    borderColor: '#98CDF0',
    bgTint: '#ECF7FF',
    spritePath: 'assets/sprites/tarsi_act_berenang.png',
    anim: {
      framesDir: 'assets/tarsi_act_berenang',
      frameCount: 12,
      fps: 10,
      scale: 1.48,
      origin: [0.5, 0.9922],
    },
  },
  main: {
    kind: 'main',
    label: 'Main',
    askText: 'Mana yang sedang main?',
    askVoiceKey: 'vo_act_ask_main',
    isText: 'Ini sedang main.',
    isVoiceKey: 'vo_act_is_main',
    winText: 'Main! Hebat!',
    winVoiceKey: 'vo_act_win_main',
    accentColor: '#F06595',
    borderColor: '#F9B4CD',
    bgTint: '#FFF0F6',
    spritePath: 'assets/sprites/tarsi_act_main.png',
    anim: {
      framesDir: 'assets/tarsi_act_main',
      frameCount: 8,
      fps: 10,
      scale: 1.54,
      origin: [0.5, 0.9922],
    },
  },
};

export const AKTIVITAS_ROUNDS: AktivitasRoundConfig[] = [
  // --- Set 1 (5 rounds -> milestone celebration): daily routines, 2 choices growing to 3 ---
  {
    id: 0,
    target: 'sikat_gigi',
    choices: ['sikat_gigi', 'tidur'],
  },
  {
    id: 1,
    target: 'makan',
    choices: ['lari', 'makan'],
  },
  {
    id: 2,
    target: 'salam',
    choices: ['salam', 'berenang'],
  },
  {
    id: 3,
    target: 'sholat',
    choices: ['main', 'sholat'],
  },
  {
    id: 4,
    target: 'tidur',
    choices: ['lompat', 'tidur', 'makan'],
    isSetEnd: true,
    offscreenPrompt: AKTIVITAS_OFFSCREEN_PROMPT,
  },

  // --- Set 2 (5 rounds -> milestone celebration): active play & movement, 3 choices ---
  {
    id: 5,
    target: 'lari',
    choices: ['lari', 'sikat_gigi', 'tidur'],
  },
  {
    id: 6,
    target: 'lompat',
    choices: ['sholat', 'lompat', 'makan'],
  },
  {
    id: 7,
    target: 'berenang',
    choices: ['salam', 'main', 'berenang'],
  },
  {
    id: 8,
    target: 'main',
    choices: ['main', 'tidur', 'sikat_gigi'],
  },
  {
    id: 9,
    target: 'sikat_gigi',
    choices: ['makan', 'sikat_gigi', 'lari'],
    isSetEnd: true,
    offscreenPrompt: AKTIVITAS_OFFSCREEN_PROMPT,
  },

  // --- Set 3 (5 rounds -> milestone celebration): mixed review across all 9 activities ---
  {
    id: 10,
    target: 'sholat',
    choices: ['salam', 'sholat', 'berenang'],
  },
  {
    id: 11,
    target: 'makan',
    choices: ['makan', 'main', 'lompat'],
  },
  {
    id: 12,
    target: 'berenang',
    choices: ['lari', 'berenang', 'tidur'],
  },
  {
    id: 13,
    target: 'salam',
    choices: ['sikat_gigi', 'sholat', 'salam'],
  },
  {
    id: 14,
    target: 'lompat',
    choices: ['main', 'lari', 'lompat'],
    isSetEnd: true,
    offscreenPrompt: AKTIVITAS_OFFSCREEN_PROMPT,
  },
];

export function getAktivitasRoundConfig(index: number): AktivitasRoundConfig {
  const safe =
    ((Math.floor(index) % AKTIVITAS_ROUNDS.length) + AKTIVITAS_ROUNDS.length) %
    AKTIVITAS_ROUNDS.length;
  return AKTIVITAS_ROUNDS[safe];
}

export function getAktivitasSetBounds(index: number): {
  setStart: number;
  setEnd: number;
  posInSet: number;
  totalInSet: number;
} {
  const safe =
    ((Math.floor(index) % AKTIVITAS_ROUNDS.length) + AKTIVITAS_ROUNDS.length) %
    AKTIVITAS_ROUNDS.length;
  const setIdx = Math.floor(safe / 5);
  const setStart = setIdx * 5;
  const setEnd = Math.min(AKTIVITAS_ROUNDS.length - 1, setStart + 4);
  return {
    setStart,
    setEnd,
    posInSet: safe - setStart,
    totalInSet: 5,
  };
}
