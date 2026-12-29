import type { AyoActionDefinition, AyoActionKind, AyoRoundConfig } from './types';

export const AYO_OFFSCREEN_PROMPT =
  'Peragakan gerakan bersama di ruang yang luas dan aman!';

export const AYO_CHEERS: Array<{
  voiceKey: string;
  fallbackVoiceKey?: string;
  useName?: boolean;
  text: (childName: string) => string;
}> = [
  {
    voiceKey: 'vo_ayo_cheer_1',
    fallbackVoiceKey: 'vo_ayo_cheer_3',
    useName: true,
    text: (name) => `Hebat, ${name}!`,
  },
  {
    voiceKey: 'vo_ayo_cheer_2',
    text: () => 'Keren sekali!',
  },
  {
    voiceKey: 'vo_ayo_cheer_3',
    text: () => 'Asyik! Hebat sekali!',
  },
];

export const AYO_ACTION_DEFS: Record<AyoActionKind, AyoActionDefinition> = {
  tepuk: {
    kind: 'tepuk',
    label: 'Tepuk tangan',
    promptText: 'Tepuk tangan!',
    voiceKey: 'vo_ayo_tepuk',
    accentColor: '#FF8A5B',
    borderColor: '#FFC1A6',
    bgTint: '#FFF3EC',
    spritePath: 'assets/sprites/tarsi_ayo_tepuk.png',
    seatedFriendly: true,
  },
  lambai: {
    kind: 'lambai',
    label: 'Lambaikan tangan',
    promptText: 'Lambaikan tangan!',
    voiceKey: 'vo_ayo_lambai',
    accentColor: '#4EA8DE',
    borderColor: '#98CDF0',
    bgTint: '#ECF7FF',
    spritePath: 'assets/sprites/mascot_idle.png',
    seatedFriendly: true,
  },
  angkat: {
    kind: 'angkat',
    label: 'Angkat tangan',
    promptText: 'Angkat tangan!',
    voiceKey: 'vo_ayo_angkat',
    accentColor: '#F4A926',
    borderColor: '#F7C97E',
    bgTint: '#FFF9E2',
    spritePath: 'assets/sprites/tarsi_ayo_angkat.png',
    seatedFriendly: true,
  },
  lutut: {
    kind: 'lutut',
    label: 'Sentuh lutut',
    promptText: 'Sentuh lutut!',
    voiceKey: 'vo_ayo_lutut',
    accentColor: '#52C488',
    borderColor: '#94DFB7',
    bgTint: '#EDFAF3',
    spritePath: 'assets/sprites/tarsi_ayo_lutut.png',
    seatedFriendly: true,
  },
  kepala: {
    kind: 'kepala',
    label: 'Sentuh kepala',
    promptText: 'Sentuh kepala!',
    voiceKey: 'vo_ayo_kepala',
    accentColor: '#9775FA',
    borderColor: '#C5B3FB',
    bgTint: '#F5F0FF',
    spritePath: 'assets/sprites/tarsi_ayo_kepala.png',
    seatedFriendly: true,
  },
  jalan: {
    kind: 'jalan',
    label: 'Jalan di tempat',
    promptText: 'Jalan di tempat!',
    voiceKey: 'vo_ayo_jalan',
    accentColor: '#38B2AC',
    borderColor: '#8EDBD6',
    bgTint: '#EBFAF9',
    spritePath: 'assets/sprites/tarsi_ayo_jalan.png',
    seatedFriendly: false,
  },
  lompat: {
    kind: 'lompat',
    label: 'Lompat di tempat',
    promptText: 'Lompat di tempat bersama Ibu/Ayah!',
    voiceKey: 'vo_ayo_lompat',
    accentColor: '#F06595',
    borderColor: '#F8A9C4',
    bgTint: '#FFF0F5',
    spritePath: 'assets/sprites/tarsi_ayo_lompat.png',
    seatedFriendly: false,
  },
};

export const AYO_ROUNDS: AyoRoundConfig[] = [
  // --- Set 1: Stage 1 (Single gentle/seated-friendly actions) ---
  {
    id: 0,
    stage: 1,
    mode: 'single',
    actions: ['tepuk'],
    promptText: 'Tepuk tangan!',
    promptVoiceKey: 'vo_ayo_tepuk',
  },
  {
    id: 1,
    stage: 1,
    mode: 'single',
    actions: ['lambai'],
    promptText: 'Lambaikan tangan!',
    promptVoiceKey: 'vo_ayo_lambai',
  },
  {
    id: 2,
    stage: 1,
    mode: 'single',
    actions: ['angkat'],
    promptText: 'Angkat tangan!',
    promptVoiceKey: 'vo_ayo_angkat',
    isSetEnd: true,
    offscreenPrompt: AYO_OFFSCREEN_PROMPT,
  },

  // --- Set 2: Stage 2 (Varied order + whole-body + child's choice) ---
  {
    id: 3,
    stage: 2,
    mode: 'single',
    actions: ['lutut'],
    promptText: 'Sentuh lutut!',
    promptVoiceKey: 'vo_ayo_lutut',
  },
  {
    id: 4,
    stage: 2,
    mode: 'single',
    actions: ['jalan'],
    promptText: 'Jalan di tempat!',
    promptVoiceKey: 'vo_ayo_jalan',
  },
  {
    id: 5,
    stage: 2,
    mode: 'single',
    actions: ['lompat'],
    promptText: 'Lompat di tempat bersama Ibu/Ayah!',
    promptVoiceKey: 'vo_ayo_lompat',
  },
  {
    id: 6,
    stage: 4,
    mode: 'choose',
    actions: [],
    choices: ['tepuk', 'lambai', 'lompat'],
    promptText: 'Pilih gerakan untuk Tarsi!',
    promptVoiceKey: 'vo_ayo_choose',
    isSetEnd: true,
    offscreenPrompt: AYO_OFFSCREEN_PROMPT,
  },

  // --- Set 3: Stage 3 (Two-step sequences + child's choice) ---
  {
    id: 7,
    stage: 3,
    mode: 'sequence',
    actions: ['kepala', 'tepuk'],
    promptText: 'Sentuh kepala, lalu tepuk tangan!',
    promptVoiceKey: 'vo_ayo_seq_kepala_tepuk',
  },
  {
    id: 8,
    stage: 3,
    mode: 'sequence',
    actions: ['angkat', 'lambai'],
    promptText: 'Angkat tangan, lalu lambaikan tangan!',
    promptVoiceKey: 'vo_ayo_seq_angkat_lambai',
  },
  {
    id: 9,
    stage: 4,
    mode: 'choose',
    actions: [],
    choices: ['lutut', 'jalan', 'angkat'],
    promptText: 'Pilih gerakan untuk Tarsi!',
    promptVoiceKey: 'vo_ayo_choose',
    isSetEnd: true,
    offscreenPrompt: AYO_OFFSCREEN_PROMPT,
  },

  // --- Set 4: Stage 3 & 4 (More two-step sequences + child's choice) ---
  {
    id: 10,
    stage: 3,
    mode: 'sequence',
    actions: ['lutut', 'lompat'],
    promptText: 'Sentuh lutut, lalu lompat di tempat!',
    promptVoiceKey: 'vo_ayo_seq_lutut_lompat',
  },
  {
    id: 11,
    stage: 3,
    mode: 'sequence',
    actions: ['jalan', 'tepuk'],
    promptText: 'Jalan di tempat, lalu tepuk tangan!',
    promptVoiceKey: 'vo_ayo_seq_jalan_tepuk',
  },
  {
    id: 12,
    stage: 4,
    mode: 'choose',
    actions: [],
    choices: ['kepala', 'lompat', 'tepuk'],
    promptText: 'Pilih gerakan untuk Tarsi!',
    promptVoiceKey: 'vo_ayo_choose',
    isSetEnd: true,
    offscreenPrompt: AYO_OFFSCREEN_PROMPT,
  },
];

export function getAyoRoundConfig(index: number): AyoRoundConfig {
  const safe =
    ((Math.floor(index) % AYO_ROUNDS.length) + AYO_ROUNDS.length) %
    AYO_ROUNDS.length;
  return AYO_ROUNDS[safe];
}

export function getAyoSetBounds(index: number): {
  setStart: number;
  setEnd: number;
  posInSet: number;
  totalInSet: number;
} {
  const safe =
    ((Math.floor(index) % AYO_ROUNDS.length) + AYO_ROUNDS.length) %
    AYO_ROUNDS.length;
  let setStart = 0;
  for (let i = safe - 1; i >= 0; i--) {
    if (AYO_ROUNDS[i].isSetEnd) {
      setStart = i + 1;
      break;
    }
  }
  let setEnd = AYO_ROUNDS.length - 1;
  for (let i = safe; i < AYO_ROUNDS.length; i++) {
    if (AYO_ROUNDS[i].isSetEnd) {
      setEnd = i;
      break;
    }
  }
  return {
    setStart,
    setEnd,
    posInSet: safe - setStart,
    totalInSet: setEnd - setStart + 1,
  };
}
