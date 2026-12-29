import type {
  EmotionDefinition,
  EmotionKind,
  HelpActionDefinition,
  HelpActionKind,
  RasaRoundConfig,
} from './types';

export const EMOTION_DEFS: Record<EmotionKind, EmotionDefinition> = {
  senang: {
    kind: 'senang',
    label: 'Senang',
    accentColor: '#F4A926',
    borderColor: '#F7C97E',
    bgTint: '#FFF9E2',
    askVoiceKey: 'vo_rasa_ask_senang',
    askText: 'Mana wajah senang?',
    isVoiceKey: 'vo_rasa_is_senang',
    isText: 'Ini wajah senang.',
    winVoiceKey: 'vo_rasa_win_senang',
    winText: 'Senang! Hebat!',
    spritePath: 'assets/sprites/tarsi_senang.png',
    anim: {
      sheetPath: 'assets/sprites/tarsi_senang_anim_8x4.png',
      cols: 8,
      frameW: 512,
      frameH: 512,
      startFrame: 6,
      endFrame: 21,
      fps: 10,
      scale: 1.0,
    },
  },
  sedih: {
    kind: 'sedih',
    label: 'Sedih',
    accentColor: '#4EA8DE',
    borderColor: '#98CDF0',
    bgTint: '#ECF7FF',
    askVoiceKey: 'vo_rasa_ask_sedih',
    askText: 'Mana wajah sedih?',
    isVoiceKey: 'vo_rasa_is_sedih',
    isText: 'Ini wajah sedih.',
    winVoiceKey: 'vo_rasa_win_sedih',
    winText: 'Sedih! Hebat!',
    spritePath: 'assets/sprites/tarsi_sedih.png',
    anim: {
      sheetPath: 'assets/sprites/tarsi_sedih_anim_8x4.png',
      cols: 8,
      frameW: 512,
      frameH: 512,
      startFrame: 0,
      endFrame: 26,
      fps: 8,
      scale: 1.0,
    },
  },
  marah: {
    kind: 'marah',
    label: 'Marah',
    accentColor: '#E85D4A',
    borderColor: '#F6A59A',
    bgTint: '#FFF0ED',
    askVoiceKey: 'vo_rasa_ask_marah',
    askText: 'Mana wajah marah?',
    isVoiceKey: 'vo_rasa_is_marah',
    isText: 'Ini wajah marah.',
    winVoiceKey: 'vo_rasa_win_marah',
    winText: 'Marah! Hebat!',
    spritePath: 'assets/sprites/tarsi_marah.png',
    anim: {
      sheetPath: 'assets/sprites/tarsi_marah_anim_8x4.png',
      cols: 8,
      frameW: 512,
      frameH: 512,
      startFrame: 0,
      endFrame: 26,
      fps: 10,
      scale: 1.08,
    },
  },
  takut: {
    kind: 'takut',
    label: 'Takut',
    accentColor: '#9775FA',
    borderColor: '#C5B3FB',
    bgTint: '#F5F0FF',
    askVoiceKey: 'vo_rasa_ask_takut',
    askText: 'Mana wajah takut?',
    isVoiceKey: 'vo_rasa_is_takut',
    isText: 'Ini wajah takut.',
    winVoiceKey: 'vo_rasa_win_takut',
    winText: 'Takut! Hebat!',
    spritePath: 'assets/sprites/tarsi_takut.png',
    anim: {
      sheetPath: 'assets/sprites/tarsi_takut_anim_8x4.png',
      cols: 8,
      frameW: 512,
      frameH: 512,
      startFrame: 0,
      endFrame: 24,
      fps: 10,
      scale: 0.94,
    },
  },
  sabar: {
    kind: 'sabar',
    label: 'Sabar',
    accentColor: '#2BB3A3',
    borderColor: '#8CE0D6',
    bgTint: '#EAFBF8',
    askVoiceKey: 'vo_rasa_ask_sabar',
    askText: 'Mana wajah sabar?',
    isVoiceKey: 'vo_rasa_is_sabar',
    isText: 'Ini wajah sabar.',
    winVoiceKey: 'vo_rasa_win_sabar',
    winText: 'Sabar! Hebat!',
    spritePath: 'assets/sprites/tarsi_sabar.png',
    anim: {
      framesDir: 'assets/tarsi_sabar',
      frameCount: 16,
      fps: 10,
      scale: 1.54,
      origin: [0.5, 0.9922],
    },
  },
  santai: {
    kind: 'santai',
    label: 'Santai',
    accentColor: '#52C488',
    borderColor: '#94DFB7',
    bgTint: '#EDFAF3',
    askVoiceKey: 'vo_rasa_ask_santai',
    askText: 'Mana wajah santai?',
    isVoiceKey: 'vo_rasa_is_santai',
    isText: 'Ini wajah santai.',
    winVoiceKey: 'vo_rasa_win_santai',
    winText: 'Santai! Hebat!',
    spritePath: 'assets/sprites/tarsi_santai.png',
    anim: {
      framesDir: 'assets/tarsi_santai',
      frameCount: 10,
      fps: 10,
      scale: 1.52,
      origin: [0.5, 0.9922],
    },
  },
};

export const HELP_ACTION_DEFS: Record<HelpActionKind, HelpActionDefinition> = {
  temani: {
    kind: 'temani',
    label: 'Temani teman',
    accentColor: '#52C488',
    borderColor: '#94DFB7',
    bgTint: '#EDFAF3',
    voiceKey: 'vo_rasa_help_temani',
    affirmText: 'Hebat! Menemani teman itu baik sekali.',
    spritePath: 'assets/sprites/help_temani.png',
  },
  mainan: {
    kind: 'mainan',
    label: 'Beri mainan',
    accentColor: '#FF9642',
    borderColor: '#FFC594',
    bgTint: '#FFF5EA',
    voiceKey: 'vo_rasa_help_mainan',
    affirmText: 'Hebat! Memberi mainan itu baik sekali.',
    spritePath: 'assets/sprites/help_mainan.png',
  },
  bantuan: {
    kind: 'bantuan',
    label: 'Minta bantuan',
    accentColor: '#4EA8DE',
    borderColor: '#98CDF0',
    bgTint: '#ECF7FF',
    voiceKey: 'vo_rasa_help_bantuan',
    affirmText: 'Hebat! Minta bantuan ibu atau ayah itu pintar sekali.',
    spritePath: 'assets/sprites/help_bantuan.png',
  },
};

export const RASA_OFFSCREEN_PROMPT =
  'Ayo buat ekspresi wajah bersama dan sebutkan emosinya!';

export const RASA_ROUNDS: RasaRoundConfig[] = [
  // --- Set 1: Stage 1 (Senang & Sedih) ---
  {
    id: 0,
    stage: 1,
    mode: 'emotion',
    targetEmotion: 'senang',
    choices: ['senang', 'sedih'],
    promptText: 'Mana wajah senang?',
    promptVoiceKey: 'vo_rasa_ask_senang',
  },
  {
    id: 1,
    stage: 1,
    mode: 'emotion',
    targetEmotion: 'sedih',
    choices: ['senang', 'sedih'],
    promptText: 'Mana wajah sedih?',
    promptVoiceKey: 'vo_rasa_ask_sedih',
  },
  {
    id: 2,
    stage: 1,
    mode: 'emotion',
    targetEmotion: 'senang',
    choices: ['sedih', 'senang'],
    promptText: 'Mana wajah senang?',
    promptVoiceKey: 'vo_rasa_ask_senang',
    isSetEnd: true,
    offscreenPrompt: RASA_OFFSCREEN_PROMPT,
  },

  // --- Set 2: Stage 2 (Add Marah & Takut) ---
  {
    id: 3,
    stage: 2,
    mode: 'emotion',
    targetEmotion: 'marah',
    choices: ['senang', 'marah'],
    promptText: 'Mana wajah marah?',
    promptVoiceKey: 'vo_rasa_ask_marah',
  },
  {
    id: 4,
    stage: 2,
    mode: 'emotion',
    targetEmotion: 'takut',
    choices: ['takut', 'senang'],
    promptText: 'Mana wajah takut?',
    promptVoiceKey: 'vo_rasa_ask_takut',
  },
  {
    id: 5,
    stage: 2,
    mode: 'emotion',
    targetEmotion: 'marah',
    choices: ['sedih', 'marah'],
    promptText: 'Mana wajah marah?',
    promptVoiceKey: 'vo_rasa_ask_marah',
  },
  {
    id: 6,
    stage: 2,
    mode: 'emotion',
    targetEmotion: 'takut',
    choices: ['marah', 'takut'],
    promptText: 'Mana wajah takut?',
    promptVoiceKey: 'vo_rasa_ask_takut',
    isSetEnd: true,
    offscreenPrompt: RASA_OFFSCREEN_PROMPT,
  },

  // --- Set 3: Stage 2 (Add Sabar & Santai) ---
  {
    id: 7,
    stage: 2,
    mode: 'emotion',
    targetEmotion: 'sabar',
    choices: ['sabar', 'marah'],
    promptText: 'Mana wajah sabar?',
    promptVoiceKey: 'vo_rasa_ask_sabar',
  },
  {
    id: 8,
    stage: 2,
    mode: 'emotion',
    targetEmotion: 'santai',
    choices: ['takut', 'santai'],
    promptText: 'Mana wajah santai?',
    promptVoiceKey: 'vo_rasa_ask_santai',
  },
  {
    id: 9,
    stage: 2,
    mode: 'emotion',
    targetEmotion: 'sabar',
    choices: ['sedih', 'sabar'],
    promptText: 'Mana wajah sabar?',
    promptVoiceKey: 'vo_rasa_ask_sabar',
  },
  {
    id: 10,
    stage: 2,
    mode: 'emotion',
    targetEmotion: 'santai',
    choices: ['sabar', 'santai'],
    promptText: 'Mana wajah santai?',
    promptVoiceKey: 'vo_rasa_ask_santai',
    isSetEnd: true,
    offscreenPrompt: RASA_OFFSCREEN_PROMPT,
  },

  // --- Set 4: Stage 3 (Listening Stories) & Stage 4 (Kind Responses) ---
  {
    id: 11,
    stage: 3,
    mode: 'story',
    targetEmotion: 'sedih',
    choices: ['senang', 'sedih'],
    promptText: 'Boneka Rani hilang. Rani sedih. Cari wajah Rani.',
    promptVoiceKey: 'vo_rasa_story_rani',
  },
  {
    id: 12,
    stage: 4,
    mode: 'help',
    helpChoices: ['temani', 'mainan', 'bantuan'],
    promptText: 'Apa yang bisa membantu?',
    promptVoiceKey: 'vo_rasa_ask_help',
    storyContextEmotion: 'sedih',
    storyContextLabel: 'Rani sedih',
  },
  {
    id: 13,
    stage: 3,
    mode: 'story',
    targetEmotion: 'senang',
    choices: ['takut', 'senang'],
    promptText: 'Kiki dapat hadiah baru. Kiki senang. Cari wajah Kiki.',
    promptVoiceKey: 'vo_rasa_story_kiki',
  },
  {
    id: 14,
    stage: 3,
    mode: 'story',
    targetEmotion: 'marah',
    choices: ['marah', 'senang'],
    promptText: 'Menara balok Budi jatuh. Budi marah. Cari wajah Budi.',
    promptVoiceKey: 'vo_rasa_story_budi',
    isSetEnd: true,
    offscreenPrompt: RASA_OFFSCREEN_PROMPT,
  },

  // --- Set 5: Sabar & Santai Stories + More Kind Responses ---
  {
    id: 15,
    stage: 3,
    mode: 'story',
    targetEmotion: 'sabar',
    choices: ['marah', 'sabar'],
    promptText: 'Dina antre menunggu giliran. Dina sabar. Cari wajah Dina.',
    promptVoiceKey: 'vo_rasa_story_dina',
  },
  {
    id: 16,
    stage: 3,
    mode: 'story',
    targetEmotion: 'santai',
    choices: ['santai', 'takut'],
    promptText: 'Tito duduk istirahat di taman. Tito santai. Cari wajah Tito.',
    promptVoiceKey: 'vo_rasa_story_tito',
  },
  {
    id: 17,
    stage: 3,
    mode: 'story',
    targetEmotion: 'takut',
    choices: ['sedih', 'takut'],
    promptText: 'Lampu padam sebentar. Sari takut. Cari wajah Sari.',
    promptVoiceKey: 'vo_rasa_story_sari',
  },
  {
    id: 18,
    stage: 4,
    mode: 'help',
    helpChoices: ['temani', 'mainan', 'bantuan'],
    promptText: 'Apa yang bisa membantu?',
    promptVoiceKey: 'vo_rasa_ask_help',
    storyContextEmotion: 'takut',
    storyContextLabel: 'Sari takut',
    isSetEnd: true,
    offscreenPrompt: RASA_OFFSCREEN_PROMPT,
  },
];

export function getRasaRoundConfig(index: number): RasaRoundConfig {
  const safe = ((Math.floor(index) % RASA_ROUNDS.length) + RASA_ROUNDS.length) % RASA_ROUNDS.length;
  return RASA_ROUNDS[safe];
}

export function getRasaSetBounds(index: number): { setStart: number; setEnd: number; posInSet: number; totalInSet: number } {
  const safe = ((Math.floor(index) % RASA_ROUNDS.length) + RASA_ROUNDS.length) % RASA_ROUNDS.length;
  let setStart = 0;
  for (let i = safe - 1; i >= 0; i--) {
    if (RASA_ROUNDS[i].isSetEnd) {
      setStart = i + 1;
      break;
    }
  }
  let setEnd = RASA_ROUNDS.length - 1;
  for (let i = safe; i < RASA_ROUNDS.length; i++) {
    if (RASA_ROUNDS[i].isSetEnd) {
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
