import type { RutinitasKind, RutinitasRoutineConfig } from './types';

export const RUTINITAS_OFFSCREEN_PROMPT =
  'Yuk praktikkan cuci tangan, sikat gigi, dan siap tidur bersama di rumah!';

export const RUTINITAS_ROUTINES: RutinitasRoutineConfig[] = [
  {
    id: 0,
    kind: 'cuci_tangan',
    title: 'Cuci Tangan',
    accentColor: '#3A9AD9',
    borderColor: '#8ED0FA',
    bgTint: '#EDF8FF',
    winText: 'Tangannya bersih & wangi! Hebat!',
    winVoiceKey: 'vo_rut_cuci_win',
    offscreenPrompt: RUTINITAS_OFFSCREEN_PROMPT,
    steps: [
      {
        index: 0,
        shortLabel: 'Air',
        promptText: 'Ketuk keran airnya!',
        voiceKey: 'vo_rut_cuci_1',
        interaction: 'tap',
      },
      {
        index: 1,
        shortLabel: 'Sabun',
        promptText: 'Gosok-gosok sampai berbusa!',
        voiceKey: 'vo_rut_cuci_2',
        interaction: 'rub',
      },
      {
        index: 2,
        shortLabel: 'Bilas',
        promptText: 'Bilas pakai air sampai bersih!',
        voiceKey: 'vo_rut_cuci_3',
        interaction: 'rub',
      },
    ],
  },
  {
    id: 1,
    kind: 'sikat_gigi',
    title: 'Sikat Gigi',
    accentColor: '#2BB3A3',
    borderColor: '#8CE0D6',
    bgTint: '#EAFBF8',
    winText: 'Giginya putih berkilau! Hebat!',
    winVoiceKey: 'vo_rut_gigi_win',
    offscreenPrompt: RUTINITAS_OFFSCREEN_PROMPT,
    steps: [
      {
        index: 0,
        shortLabel: 'Pasta',
        promptText: 'Pencet pasta gigi ke sikat!',
        voiceKey: 'vo_rut_gigi_1',
        interaction: 'tap',
      },
      {
        index: 1,
        shortLabel: 'Gosok',
        promptText: 'Gosok gigi kanan kiri!',
        voiceKey: 'vo_rut_gigi_2',
        interaction: 'rub',
      },
      {
        index: 2,
        shortLabel: 'Kumur',
        promptText: 'Ketuk gelas untuk berkumur!',
        voiceKey: 'vo_rut_gigi_3',
        interaction: 'tap',
      },
    ],
  },
  {
    id: 2,
    kind: 'siap_tidur',
    title: 'Siap Tidur',
    accentColor: '#7E6CE0',
    borderColor: '#C5B8FA',
    bgTint: '#F4F0FF',
    winText: 'Selamat tidur, mimpi indah!',
    winVoiceKey: 'vo_rut_tidur_win',
    offscreenPrompt: RUTINITAS_OFFSCREEN_PROMPT,
    steps: [
      {
        index: 0,
        shortLabel: 'Piyama',
        promptText: 'Ketuk piyama untuk dipakai!',
        voiceKey: 'vo_rut_tidur_1',
        interaction: 'tap',
      },
      {
        index: 1,
        shortLabel: 'Selimut',
        promptText: 'Tarik selimutnya ke atas!',
        voiceKey: 'vo_rut_tidur_2',
        interaction: 'drag_up',
      },
      {
        index: 2,
        shortLabel: 'Lampu',
        promptText: 'Ketuk lampu untuk dimatikan!',
        voiceKey: 'vo_rut_tidur_3',
        interaction: 'tap',
      },
    ],
  },
];

export function getRutinitasConfig(index: number): RutinitasRoutineConfig {
  const safe =
    ((Math.floor(index) % RUTINITAS_ROUTINES.length) + RUTINITAS_ROUTINES.length) %
    RUTINITAS_ROUTINES.length;
  return RUTINITAS_ROUTINES[safe];
}

export function getRutinitasIndexByKind(kind: RutinitasKind): number {
  const idx = RUTINITAS_ROUTINES.findIndex((r) => r.kind === kind);
  return idx >= 0 ? idx : 0;
}
