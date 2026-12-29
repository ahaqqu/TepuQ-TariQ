import type { BoardConfig, BoardTheme, ShapeColor, ShapeDefinition, ShapeKind } from './types';

export const SHAPE_DEFS: Record<ShapeKind, ShapeDefinition> = {
  lingkaran: {
    kind: 'lingkaran',
    labelId: 'Lingkaran',
    pickVoiceKey: 'vo_pick_lingkaran',
    winVoiceKey: 'vo_win_lingkaran',
    pickText: 'Ini lingkaran!',
    winText: 'Lingkaran! Hebat!',
  },
  persegi: {
    kind: 'persegi',
    labelId: 'Persegi',
    pickVoiceKey: 'vo_pick_persegi',
    winVoiceKey: 'vo_win_persegi',
    pickText: 'Ini persegi!',
    winText: 'Persegi! Hebat!',
  },
  segitiga: {
    kind: 'segitiga',
    labelId: 'Segitiga',
    pickVoiceKey: 'vo_pick_segitiga',
    winVoiceKey: 'vo_win_segitiga',
    pickText: 'Ini segitiga!',
    winText: 'Segitiga! Hebat!',
  },
  persegi_panjang: {
    kind: 'persegi_panjang',
    labelId: 'Persegi Panjang',
    pickVoiceKey: 'vo_pick_persegi_panjang',
    winVoiceKey: 'vo_win_persegi_panjang',
    pickText: 'Ini persegi panjang!',
    winText: 'Persegi panjang! Hebat!',
  },
  oval: {
    kind: 'oval',
    labelId: 'Oval',
    pickVoiceKey: 'vo_pick_oval',
    winVoiceKey: 'vo_win_oval',
    pickText: 'Ini oval!',
    winText: 'Oval! Hebat!',
  },
  belimbing: {
    kind: 'belimbing',
    labelId: 'Belimbing',
    pickVoiceKey: 'vo_pick_belimbing',
    winVoiceKey: 'vo_win_belimbing',
    pickText: 'Ini belimbing!',
    winText: 'Belimbing! Hebat!',
  },
  matahari: {
    kind: 'matahari',
    labelId: 'Matahari',
    pickVoiceKey: 'vo_pick_matahari',
    winVoiceKey: 'vo_win_matahari',
    pickText: 'Ini matahari!',
    winText: 'Matahari! Hebat!',
  },
};

export const SHAPE_COLORS: Record<string, ShapeColor> = {
  coral: {
    name: 'coral',
    fill: '#FF6B6B',
    light: '#FF9E9E',
    dark: '#D94848',
    stroke: '#B83232',
    tint: 'rgba(255, 107, 107, 0.24)',
  },
  sky: {
    name: 'sky',
    fill: '#4EA8DE',
    light: '#8ACBF2',
    dark: '#2F80B5',
    stroke: '#21638F',
    tint: 'rgba(78, 168, 222, 0.24)',
  },
  sun: {
    name: 'sun',
    fill: '#FFC947',
    light: '#FFE28A',
    dark: '#D99E1E',
    stroke: '#AD7A0E',
    tint: 'rgba(255, 201, 71, 0.28)',
  },
  mint: {
    name: 'mint',
    fill: '#52C488',
    light: '#8CE0B4',
    dark: '#319B64',
    stroke: '#21784B',
    tint: 'rgba(82, 196, 136, 0.24)',
  },
  tangerine: {
    name: 'tangerine',
    fill: '#FF9642',
    light: '#FFBC80',
    dark: '#D97221',
    stroke: '#B35812',
    tint: 'rgba(255, 150, 66, 0.24)',
  },
  berry: {
    name: 'berry',
    fill: '#F06595',
    light: '#FAA2C1',
    dark: '#C94070',
    stroke: '#A32B56',
    tint: 'rgba(240, 101, 149, 0.24)',
  },
  lavender: {
    name: 'lavender',
    fill: '#9775FA',
    light: '#C2ADFF',
    dark: '#7048E8',
    stroke: '#5532BD',
    tint: 'rgba(151, 117, 250, 0.24)',
  },
  turquoise: {
    name: 'turquoise',
    fill: '#2EC4B6',
    light: '#74E3D8',
    dark: '#1D9B8F',
    stroke: '#13756C',
    tint: 'rgba(46, 196, 182, 0.24)',
  },
  starfruit: {
    name: 'starfruit',
    fill: '#E4DA32',
    light: '#FBF79A',
    dark: '#B2B61C',
    stroke: '#7A8610',
    tint: 'rgba(218, 212, 46, 0.30)',
  },
  sunburst: {
    name: 'sunburst',
    fill: '#FFA32B',
    light: '#FFE084',
    dark: '#DE7410',
    stroke: '#A84E06',
    tint: 'rgba(255, 163, 43, 0.30)',
  },
};

export const HANDCRAFTED_BOARDS: BoardConfig[] = [
  {
    id: 1,
    theme: 'classic',
    silhouetteMode: 'color-tinted',
    showIntroGuide: true,
    pieces: [
      { kind: 'lingkaran', colorKey: 'coral' },
      { kind: 'persegi', colorKey: 'sky' },
    ],
    offscreenPrompt: 'Ayo cari benda lingkaran & persegi di rumah!',
  },
  {
    id: 2,
    theme: 'burung',
    themeLabel: 'Papan Burung',
    introVoiceKey: 'vo_board_burung',
    introText: 'Wah, papan burung! Ada belimbing!',
    silhouetteMode: 'color-tinted',
    pieces: [
      { kind: 'belimbing', colorKey: 'starfruit' },
      { kind: 'lingkaran', colorKey: 'sky' },
      { kind: 'segitiga', colorKey: 'coral' },
    ],
    offscreenPrompt: 'Buah belimbing bentuknya seperti bintang! Pernah coba?',
  },
  {
    id: 3,
    theme: 'kupu_kupu',
    themeLabel: 'Papan Kupu-Kupu',
    introVoiceKey: 'vo_board_kupu',
    introText: 'Lucunya kupu-kupu! Ada matahari!',
    silhouetteMode: 'color-tinted',
    pieces: [
      { kind: 'matahari', colorKey: 'sunburst' },
      { kind: 'belimbing', colorKey: 'starfruit' },
      { kind: 'oval', colorKey: 'berry' },
    ],
    offscreenPrompt: 'Matahari pagi hangat sekali! Ayo lihat keluar jendela!',
  },
  {
    id: 4,
    theme: 'penyu',
    themeLabel: 'Papan Penyu',
    introVoiceKey: 'vo_board_penyu',
    introText: 'Halo penyu laut! Ayo pasang!',
    silhouetteMode: 'neutral',
    pieces: [
      { kind: 'belimbing', colorKey: 'starfruit' },
      { kind: 'matahari', colorKey: 'sunburst' },
      { kind: 'persegi', colorKey: 'turquoise' },
      { kind: 'segitiga', colorKey: 'tangerine' },
    ],
    offscreenPrompt: 'Penyu berenang di laut! Bentuk apa saja di sekitar kita?',
  },
  {
    id: 5,
    theme: 'classic',
    silhouetteMode: 'neutral',
    pieces: [
      { kind: 'lingkaran', colorKey: 'coral' },
      { kind: 'persegi', colorKey: 'sun' },
      { kind: 'segitiga', colorKey: 'mint' },
      { kind: 'persegi_panjang', colorKey: 'sky' },
    ],
    offscreenPrompt: 'Buku dan pintu berbentuk persegi panjang!',
  },
  {
    id: 6,
    theme: 'burung',
    themeLabel: 'Papan Burung',
    introVoiceKey: 'vo_board_burung',
    introText: 'Wah, papan burung lagi! Ayo pasang!',
    silhouetteMode: 'neutral',
    pieces: [
      { kind: 'belimbing', colorKey: 'starfruit' },
      { kind: 'matahari', colorKey: 'sunburst' },
      { kind: 'lingkaran', colorKey: 'lavender' },
      { kind: 'persegi_panjang', colorKey: 'mint' },
      { kind: 'oval', colorKey: 'berry' },
    ],
    offscreenPrompt: 'Belimbing dan matahari bentuk alam yang indah!',
  },
];

const ALL_KINDS: ShapeKind[] = [
  'belimbing',
  'matahari',
  'lingkaran',
  'persegi',
  'segitiga',
  'persegi_panjang',
  'oval',
];

const GENERAL_COLOR_KEYS = [
  'coral',
  'sky',
  'sun',
  'mint',
  'tangerine',
  'berry',
  'lavender',
  'turquoise',
];

const ENDLESS_THEMES: Array<{
  theme: BoardTheme;
  themeLabel?: string;
  introVoiceKey?: string;
  introText?: string;
}> = [
  {
    theme: 'kupu_kupu',
    themeLabel: 'Papan Kupu-Kupu',
    introVoiceKey: 'vo_board_kupu',
    introText: 'Lucunya kupu-kupu! Ayo pasang!',
  },
  {
    theme: 'penyu',
    themeLabel: 'Papan Penyu',
    introVoiceKey: 'vo_board_penyu',
    introText: 'Halo penyu laut! Ayo pasang!',
  },
  {
    theme: 'burung',
    themeLabel: 'Papan Burung',
    introVoiceKey: 'vo_board_burung',
    introText: 'Wah, papan burung! Ayo pasang!',
  },
  {
    theme: 'classic',
  },
];

const OFFSCREEN_PROMPTS = [
  'Ayo cari benda lingkaran, persegi, dan segitiga di rumah!',
  'Buah belimbing bentuknya seperti bintang! Ayo cerita bersama!',
  'Matahari bersinar cerah di pagi hari!',
  'Piring berbentuk lingkaran, buku berbentuk persegi panjang!',
  'Bermain sebentar, lalu ajak si kecil mencari bentuk nyata!',
];

export function getBoardConfig(boardIndex: number): BoardConfig {
  if (boardIndex < HANDCRAFTED_BOARDS.length) {
    return HANDCRAFTED_BOARDS[boardIndex];
  }
  // Deterministic varied endless boards after handcrafted progression
  const seed = boardIndex * 37 + 13;
  const count = boardIndex % 2 === 0 ? 4 : 5;
  const rotatedKinds = [...ALL_KINDS];
  const shift = seed % rotatedKinds.length;
  const selectedKinds = [
    ...rotatedKinds.slice(shift),
    ...rotatedKinds.slice(0, shift),
  ].slice(0, count);

  const pieces = selectedKinds.map((kind, i) => {
    if (kind === 'belimbing') return { kind, colorKey: 'starfruit' };
    if (kind === 'matahari') return { kind, colorKey: 'sunburst' };
    return {
      kind,
      colorKey: GENERAL_COLOR_KEYS[(seed + i * 3) % GENERAL_COLOR_KEYS.length],
    };
  });

  const themePick = ENDLESS_THEMES[(boardIndex - HANDCRAFTED_BOARDS.length) % ENDLESS_THEMES.length];

  return {
    id: boardIndex + 1,
    theme: themePick.theme,
    themeLabel: themePick.themeLabel,
    introVoiceKey: themePick.introVoiceKey,
    introText: themePick.introText,
    silhouetteMode: 'neutral',
    pieces,
    offscreenPrompt: OFFSCREEN_PROMPTS[boardIndex % OFFSCREEN_PROMPTS.length],
  };
}
