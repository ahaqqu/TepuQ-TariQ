import type {
  HiburExpressionKind,
  HiburItemDefinition,
  HiburItemKind,
  HiburRoundConfig,
} from './types';

export const HIBUR_OFFSCREEN_PROMPT =
  'Ayo peluk orang tua atau temanmu dan tanya bagaimana perasaannya hari ini!';

export interface HiburExpressionDef {
  kind: HiburExpressionKind;
  label: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  spritePath: string;
  isVoiceKey: string;
  isText: string;
  winVoiceKey: string;
  winText: string;
}

export const HIBUR_EXPRESSION_DEFS: Record<HiburExpressionKind, HiburExpressionDef> = {
  senang: {
    kind: 'senang',
    label: 'Senang',
    accentColor: '#F4A926',
    borderColor: '#F7C97E',
    bgTint: '#FFF9E2',
    spritePath: 'assets/sprites/tarsi_senang.png',
    isVoiceKey: 'vo_rasa_is_senang',
    isText: 'Ini wajah senang.',
    winVoiceKey: 'vo_rasa_win_senang',
    winText: 'Senang! Hebat!',
  },
  sedih: {
    kind: 'sedih',
    label: 'Sedih',
    accentColor: '#4EA8DE',
    borderColor: '#98CDF0',
    bgTint: '#ECF7FF',
    spritePath: 'assets/sprites/tarsi_sedih.png',
    isVoiceKey: 'vo_rasa_is_sedih',
    isText: 'Ini wajah sedih.',
    winVoiceKey: 'vo_rasa_win_sedih',
    winText: 'Sedih! Hebat!',
  },
  takut: {
    kind: 'takut',
    label: 'Takut',
    accentColor: '#9775FA',
    borderColor: '#C5B3FB',
    bgTint: '#F5F0FF',
    spritePath: 'assets/sprites/tarsi_takut.png',
    isVoiceKey: 'vo_rasa_is_takut',
    isText: 'Ini wajah takut.',
    winVoiceKey: 'vo_rasa_win_takut',
    winText: 'Takut! Hebat!',
  },
  marah: {
    kind: 'marah',
    label: 'Marah',
    accentColor: '#E85D4A',
    borderColor: '#F6A59A',
    bgTint: '#FFF0ED',
    spritePath: 'assets/sprites/tarsi_marah.png',
    isVoiceKey: 'vo_rasa_is_marah',
    isText: 'Ini wajah marah.',
    winVoiceKey: 'vo_rasa_win_marah',
    winText: 'Marah! Hebat!',
  },
};

export const HIBUR_ITEM_DEFS: Record<HiburItemKind, HiburItemDefinition> = {
  balon: {
    kind: 'balon',
    label: 'Balon',
    spritePath: 'assets/sprites/hibur_balon.png',
    nameVoiceKey: 'vo_hibur_item_balon',
    nameText: 'Ini balon.',
    accentColor: '#FF6B6B',
    borderColor: '#FFA8A8',
    bgTint: '#FFF1F1',
  },
  selimut: {
    kind: 'selimut',
    label: 'Selimut',
    spritePath: 'assets/sprites/hibur_selimut.png',
    nameVoiceKey: 'vo_hibur_item_selimut',
    nameText: 'Ini selimut.',
    accentColor: '#4EA8DE',
    borderColor: '#98CDF0',
    bgTint: '#ECF7FF',
  },
  senter: {
    kind: 'senter',
    label: 'Senter',
    spritePath: 'assets/sprites/hibur_senter.png',
    nameVoiceKey: 'vo_hibur_item_senter',
    nameText: 'Ini senter.',
    accentColor: '#F4A926',
    borderColor: '#F7C97E',
    bgTint: '#FFF9E2',
  },
  boneka: {
    kind: 'boneka',
    label: 'Boneka',
    spritePath: 'assets/sprites/beres_boneka.png',
    nameVoiceKey: 'vo_hibur_item_boneka',
    nameText: 'Ini boneka.',
    accentColor: '#FF8A5B',
    borderColor: '#FFC1A6',
    bgTint: '#FFF3EC',
  },
  hadiah: {
    kind: 'hadiah',
    label: 'Hadiah',
    spritePath: 'assets/sprites/hibur_hadiah.png',
    nameVoiceKey: 'vo_hibur_item_hadiah',
    nameText: 'Ini hadiah.',
    accentColor: '#52C488',
    borderColor: '#94DFB7',
    bgTint: '#EDFAF3',
  },
};

export const HIBUR_ROUNDS: HiburRoundConfig[] = [
  // --- Set 1 (5 rounds -> Tarsi milestone celebration) ---
  {
    id: 0,
    roundType: 'ekspresi',
    situation: 'balon_meletus',
    tarsiEmotion: 'sedih',
    situationTitle: 'Balonnya meletus!',
    promptText: 'Balonnya meletus! Tarsi sedih.',
    promptVoiceKey: 'vo_hibur_sit_balon_expr',
    targetExpression: 'sedih',
    expressionChoices: ['sedih', 'senang'],
  },
  {
    id: 1,
    roundType: 'hibur',
    situation: 'balon_meletus',
    tarsiEmotion: 'sedih',
    situationTitle: 'Balonnya meletus!',
    promptText: 'Ayo berikan balon baru!',
    promptVoiceKey: 'vo_hibur_sit_balon_drag',
    targetItem: 'balon',
    itemChoices: ['balon', 'senter'],
  },
  {
    id: 2,
    roundType: 'ekspresi',
    situation: 'dapat_hadiah',
    tarsiEmotion: 'senang',
    situationTitle: 'Dapat hadiah!',
    promptText: 'Dapat hadiah! Tarsi senang.',
    promptVoiceKey: 'vo_hibur_sit_hadiah_expr',
    targetExpression: 'senang',
    expressionChoices: ['sedih', 'senang'],
  },
  {
    id: 3,
    roundType: 'ekspresi',
    situation: 'ada_petir',
    tarsiEmotion: 'takut',
    situationTitle: 'Ada petir!',
    promptText: 'Ada petir! Tarsi takut.',
    promptVoiceKey: 'vo_hibur_sit_petir_expr',
    targetExpression: 'takut',
    expressionChoices: ['senang', 'takut', 'marah'],
  },
  {
    id: 4,
    roundType: 'hibur',
    situation: 'ada_petir',
    tarsiEmotion: 'takut',
    situationTitle: 'Ada petir dan gelap!',
    promptText: 'Ayo berikan senter!',
    promptVoiceKey: 'vo_hibur_sit_petir_drag',
    targetItem: 'senter',
    itemChoices: ['balon', 'senter', 'hadiah'],
    isSetEnd: true,
    offscreenPrompt: HIBUR_OFFSCREEN_PROMPT,
  },

  // --- Set 2 (5 rounds -> Tarsi milestone celebration) ---
  {
    id: 5,
    roundType: 'ekspresi',
    situation: 'balok_jatuh',
    tarsiEmotion: 'marah',
    situationTitle: 'Menara balok jatuh!',
    promptText: 'Menara balok jatuh! Tarsi marah.',
    promptVoiceKey: 'vo_hibur_sit_balok_expr',
    targetExpression: 'marah',
    expressionChoices: ['marah', 'senang', 'takut'],
  },
  {
    id: 6,
    roundType: 'hibur',
    situation: 'balok_jatuh',
    tarsiEmotion: 'sedih',
    situationTitle: 'Mainannya jatuh!',
    promptText: 'Ayo berikan boneka kesayangan!',
    promptVoiceKey: 'vo_hibur_sit_balok_drag',
    targetItem: 'boneka',
    itemChoices: ['senter', 'boneka', 'selimut'],
  },
  {
    id: 7,
    roundType: 'ekspresi',
    situation: 'hujan_deras',
    tarsiEmotion: 'sedih',
    situationTitle: 'Hujan deras!',
    promptText: 'Hujan deras! Tarsi sedih.',
    promptVoiceKey: 'vo_hibur_sit_hujan_expr',
    targetExpression: 'sedih',
    expressionChoices: ['takut', 'sedih', 'senang'],
  },
  {
    id: 8,
    roundType: 'hibur',
    situation: 'hujan_deras',
    tarsiEmotion: 'sedih',
    situationTitle: 'Udara dingin sekali!',
    promptText: 'Ayo berikan selimut hangat!',
    promptVoiceKey: 'vo_hibur_sit_hujan_drag',
    targetItem: 'selimut',
    itemChoices: ['balon', 'boneka', 'selimut'],
  },
  {
    id: 9,
    roundType: 'ekspresi',
    situation: 'dapat_hadiah',
    tarsiEmotion: 'senang',
    situationTitle: 'Dapat hadiah!',
    promptText: 'Dapat hadiah! Tarsi senang.',
    promptVoiceKey: 'vo_hibur_sit_hadiah_expr',
    targetExpression: 'senang',
    expressionChoices: ['marah', 'sedih', 'senang'],
    isSetEnd: true,
    offscreenPrompt: HIBUR_OFFSCREEN_PROMPT,
  },

  // --- Set 3 (5 rounds -> Tarsi milestone celebration) ---
  {
    id: 10,
    roundType: 'hibur',
    situation: 'balon_meletus',
    tarsiEmotion: 'sedih',
    situationTitle: 'Balonnya meletus!',
    promptText: 'Ayo berikan balon baru!',
    promptVoiceKey: 'vo_hibur_sit_balon_drag',
    targetItem: 'balon',
    itemChoices: ['selimut', 'balon', 'boneka'],
  },
  {
    id: 11,
    roundType: 'ekspresi',
    situation: 'ada_petir',
    tarsiEmotion: 'takut',
    situationTitle: 'Ada petir!',
    promptText: 'Ada petir! Tarsi takut.',
    promptVoiceKey: 'vo_hibur_sit_petir_expr',
    targetExpression: 'takut',
    expressionChoices: ['takut', 'sedih', 'senang'],
  },
  {
    id: 12,
    roundType: 'hibur',
    situation: 'hujan_deras',
    tarsiEmotion: 'sedih',
    situationTitle: 'Udara dingin sekali!',
    promptText: 'Ayo berikan selimut hangat!',
    promptVoiceKey: 'vo_hibur_sit_hujan_drag',
    targetItem: 'selimut',
    itemChoices: ['selimut', 'senter', 'hadiah'],
  },
  {
    id: 13,
    roundType: 'ekspresi',
    situation: 'balok_jatuh',
    tarsiEmotion: 'marah',
    situationTitle: 'Menara balok jatuh!',
    promptText: 'Menara balok jatuh! Tarsi marah.',
    promptVoiceKey: 'vo_hibur_sit_balok_expr',
    targetExpression: 'marah',
    expressionChoices: ['senang', 'marah', 'sedih'],
  },
  {
    id: 14,
    roundType: 'hibur',
    situation: 'ada_petir',
    tarsiEmotion: 'takut',
    situationTitle: 'Ada petir dan gelap!',
    promptText: 'Ayo berikan senter!',
    promptVoiceKey: 'vo_hibur_sit_petir_drag',
    targetItem: 'senter',
    itemChoices: ['boneka', 'balon', 'senter'],
    isSetEnd: true,
    offscreenPrompt: HIBUR_OFFSCREEN_PROMPT,
  },
];

export function getHiburRoundConfig(index: number): HiburRoundConfig {
  const safe =
    ((Math.floor(index) % HIBUR_ROUNDS.length) + HIBUR_ROUNDS.length) % HIBUR_ROUNDS.length;
  return HIBUR_ROUNDS[safe];
}

export function getHiburSetBounds(index: number): {
  setStart: number;
  setEnd: number;
  posInSet: number;
  totalInSet: number;
} {
  const safe =
    ((Math.floor(index) % HIBUR_ROUNDS.length) + HIBUR_ROUNDS.length) % HIBUR_ROUNDS.length;
  const setIdx = Math.floor(safe / 5);
  const setStart = setIdx * 5;
  const setEnd = Math.min(HIBUR_ROUNDS.length - 1, setStart + 4);
  return {
    setStart,
    setEnd,
    posInSet: safe - setStart,
    totalInSet: 5,
  };
}
