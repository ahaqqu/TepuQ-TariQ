import type { TulisItemDefinition } from './types';

export const TULIS_OFFSCREEN_PROMPT =
  'Ayo coba tulis huruf atau angka di kertas atau pasir bersama!';

type Pt = [number, number];

function arcPts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startDeg: number,
  endDeg: number,
  steps = 16
): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const deg = startDeg + ((endDeg - startDeg) * i) / steps;
    const rad = (deg * Math.PI) / 180;
    pts.push([cx + Math.cos(rad) * rx, cy + Math.sin(rad) * ry]);
  }
  return pts;
}

export const TULIS_ITEMS: TulisItemDefinition[] = [
  // === HURUF A - Z (index 0..25) ===
  {
    symbol: 'A',
    kind: 'huruf',
    label: 'Huruf A',
    voiceKey: 'vo_tulis_a',
    strokes: [
      [[0.50, 0.10], [0.16, 0.90]],
      [[0.50, 0.10], [0.84, 0.90]],
      [[0.28, 0.62], [0.72, 0.62]],
    ],
  },
  {
    symbol: 'B',
    kind: 'huruf',
    label: 'Huruf B',
    voiceKey: 'vo_tulis_b',
    strokes: [
      [[0.24, 0.10], [0.24, 0.90]],
      [[0.24, 0.10], [0.54, 0.10], ...arcPts(0.54, 0.29, 0.24, 0.19, -90, 90, 12), [0.24, 0.48]],
      [[0.24, 0.48], [0.56, 0.48], ...arcPts(0.56, 0.69, 0.26, 0.21, -90, 90, 12), [0.24, 0.90]],
    ],
  },
  {
    symbol: 'C',
    kind: 'huruf',
    label: 'Huruf C',
    voiceKey: 'vo_tulis_c',
    strokes: [arcPts(0.54, 0.50, 0.34, 0.40, -45, -315, 22)],
  },
  {
    symbol: 'D',
    kind: 'huruf',
    label: 'Huruf D',
    voiceKey: 'vo_tulis_d',
    strokes: [
      [[0.24, 0.10], [0.24, 0.90]],
      [[0.24, 0.10], [0.46, 0.10], ...arcPts(0.46, 0.50, 0.36, 0.40, -90, 90, 18), [0.24, 0.90]],
    ],
  },
  {
    symbol: 'E',
    kind: 'huruf',
    label: 'Huruf E',
    voiceKey: 'vo_tulis_e',
    strokes: [
      [[0.24, 0.10], [0.24, 0.90]],
      [[0.24, 0.10], [0.78, 0.10]],
      [[0.24, 0.50], [0.68, 0.50]],
      [[0.24, 0.90], [0.78, 0.90]],
    ],
  },
  {
    symbol: 'F',
    kind: 'huruf',
    label: 'Huruf F',
    voiceKey: 'vo_tulis_f',
    strokes: [
      [[0.26, 0.10], [0.26, 0.90]],
      [[0.26, 0.10], [0.78, 0.10]],
      [[0.26, 0.50], [0.68, 0.50]],
    ],
  },
  {
    symbol: 'G',
    kind: 'huruf',
    label: 'Huruf G',
    voiceKey: 'vo_tulis_g',
    strokes: [
      [...arcPts(0.52, 0.50, 0.35, 0.40, -40, -345, 22), [0.85, 0.52], [0.54, 0.52]],
    ],
  },
  {
    symbol: 'H',
    kind: 'huruf',
    label: 'Huruf H',
    voiceKey: 'vo_tulis_h',
    strokes: [
      [[0.22, 0.10], [0.22, 0.90]],
      [[0.78, 0.10], [0.78, 0.90]],
      [[0.22, 0.50], [0.78, 0.50]],
    ],
  },
  {
    symbol: 'I',
    kind: 'huruf',
    label: 'Huruf I',
    voiceKey: 'vo_tulis_i',
    strokes: [
      [[0.50, 0.10], [0.50, 0.90]],
      [[0.28, 0.10], [0.72, 0.10]],
      [[0.28, 0.90], [0.72, 0.90]],
    ],
  },
  {
    symbol: 'J',
    kind: 'huruf',
    label: 'Huruf J',
    voiceKey: 'vo_tulis_j',
    strokes: [
      [[0.66, 0.10], [0.66, 0.66], ...arcPts(0.44, 0.66, 0.22, 0.24, 0, 175, 14)],
    ],
  },
  {
    symbol: 'K',
    kind: 'huruf',
    label: 'Huruf K',
    voiceKey: 'vo_tulis_k',
    strokes: [
      [[0.24, 0.10], [0.24, 0.90]],
      [[0.78, 0.10], [0.24, 0.52]],
      [[0.36, 0.44], [0.80, 0.90]],
    ],
  },
  {
    symbol: 'L',
    kind: 'huruf',
    label: 'Huruf L',
    voiceKey: 'vo_tulis_l',
    strokes: [
      [[0.26, 0.10], [0.26, 0.90], [0.78, 0.90]],
    ],
  },
  {
    symbol: 'M',
    kind: 'huruf',
    label: 'Huruf M',
    voiceKey: 'vo_tulis_m',
    strokes: [
      [[0.16, 0.90], [0.16, 0.10], [0.50, 0.58], [0.84, 0.10], [0.84, 0.90]],
    ],
  },
  {
    symbol: 'N',
    kind: 'huruf',
    label: 'Huruf N',
    voiceKey: 'vo_tulis_n',
    strokes: [
      [[0.22, 0.90], [0.22, 0.10], [0.78, 0.90], [0.78, 0.10]],
    ],
  },
  {
    symbol: 'O',
    kind: 'huruf',
    label: 'Huruf O',
    voiceKey: 'vo_tulis_o',
    strokes: [arcPts(0.50, 0.50, 0.34, 0.40, -90, 270, 24)],
  },
  {
    symbol: 'P',
    kind: 'huruf',
    label: 'Huruf P',
    voiceKey: 'vo_tulis_p',
    strokes: [
      [[0.24, 0.10], [0.24, 0.90]],
      [[0.24, 0.10], [0.54, 0.10], ...arcPts(0.54, 0.32, 0.25, 0.22, -90, 90, 14), [0.24, 0.54]],
    ],
  },
  {
    symbol: 'Q',
    kind: 'huruf',
    label: 'Huruf Q',
    voiceKey: 'vo_tulis_q',
    strokes: [
      arcPts(0.50, 0.48, 0.34, 0.38, -90, 270, 24),
      [[0.58, 0.68], [0.86, 0.92]],
    ],
  },
  {
    symbol: 'R',
    kind: 'huruf',
    label: 'Huruf R',
    voiceKey: 'vo_tulis_r',
    strokes: [
      [[0.24, 0.10], [0.24, 0.90]],
      [[0.24, 0.10], [0.54, 0.10], ...arcPts(0.54, 0.31, 0.24, 0.21, -90, 90, 14), [0.24, 0.52]],
      [[0.50, 0.52], [0.80, 0.90]],
    ],
  },
  {
    symbol: 'S',
    kind: 'huruf',
    label: 'Huruf S',
    voiceKey: 'vo_tulis_s',
    strokes: [
      [
        ...arcPts(0.50, 0.30, 0.27, 0.20, -25, -265, 14),
        ...arcPts(0.50, 0.70, 0.28, 0.20, -90, 165, 14),
      ],
    ],
  },
  {
    symbol: 'T',
    kind: 'huruf',
    label: 'Huruf T',
    voiceKey: 'vo_tulis_t',
    strokes: [
      [[0.18, 0.10], [0.82, 0.10]],
      [[0.50, 0.10], [0.50, 0.90]],
    ],
  },
  {
    symbol: 'U',
    kind: 'huruf',
    label: 'Huruf U',
    voiceKey: 'vo_tulis_u',
    strokes: [
      [[0.22, 0.10], [0.22, 0.62], ...arcPts(0.50, 0.62, 0.28, 0.28, 180, 0, 14), [0.78, 0.10]],
    ],
  },
  {
    symbol: 'V',
    kind: 'huruf',
    label: 'Huruf V',
    voiceKey: 'vo_tulis_v',
    strokes: [
      [[0.18, 0.10], [0.50, 0.90], [0.82, 0.10]],
    ],
  },
  {
    symbol: 'W',
    kind: 'huruf',
    label: 'Huruf W',
    voiceKey: 'vo_tulis_w',
    strokes: [
      [[0.12, 0.10], [0.30, 0.90], [0.50, 0.42], [0.70, 0.90], [0.88, 0.10]],
    ],
  },
  {
    symbol: 'X',
    kind: 'huruf',
    label: 'Huruf X',
    voiceKey: 'vo_tulis_x',
    strokes: [
      [[0.20, 0.10], [0.80, 0.90]],
      [[0.80, 0.10], [0.20, 0.90]],
    ],
  },
  {
    symbol: 'Y',
    kind: 'huruf',
    label: 'Huruf Y',
    voiceKey: 'vo_tulis_y',
    strokes: [
      [[0.20, 0.10], [0.50, 0.50]],
      [[0.80, 0.10], [0.50, 0.50], [0.50, 0.90]],
    ],
  },
  {
    symbol: 'Z',
    kind: 'huruf',
    label: 'Huruf Z',
    voiceKey: 'vo_tulis_z',
    strokes: [
      [[0.20, 0.10], [0.80, 0.10], [0.20, 0.90], [0.80, 0.90]],
    ],
  },

  // === ANGKA 1 - 10 (index 26..35) ===
  {
    symbol: '1',
    kind: 'angka',
    label: 'Angka 1',
    voiceKey: 'vo_hitung_1',
    strokes: [
      [[0.36, 0.24], [0.52, 0.10], [0.52, 0.90]],
    ],
  },
  {
    symbol: '2',
    kind: 'angka',
    label: 'Angka 2',
    voiceKey: 'vo_hitung_2',
    strokes: [
      [...arcPts(0.50, 0.30, 0.26, 0.20, 200, 390, 14), [0.22, 0.90], [0.80, 0.90]],
    ],
  },
  {
    symbol: '3',
    kind: 'angka',
    label: 'Angka 3',
    voiceKey: 'vo_hitung_3',
    strokes: [
      [
        ...arcPts(0.48, 0.30, 0.26, 0.20, -145, 90, 12),
        ...arcPts(0.48, 0.70, 0.28, 0.20, -90, 155, 14),
      ],
    ],
  },
  {
    symbol: '4',
    kind: 'angka',
    label: 'Angka 4',
    voiceKey: 'vo_hitung_4',
    strokes: [
      [[0.62, 0.10], [0.20, 0.62], [0.82, 0.62]],
      [[0.62, 0.10], [0.62, 0.90]],
    ],
  },
  {
    symbol: '5',
    kind: 'angka',
    label: 'Angka 5',
    voiceKey: 'vo_hitung_5',
    strokes: [
      [[0.74, 0.10], [0.28, 0.10], [0.26, 0.46], ...arcPts(0.50, 0.66, 0.27, 0.24, -125, 145, 16)],
    ],
  },
  {
    symbol: '6',
    kind: 'angka',
    label: 'Angka 6',
    voiceKey: 'vo_hitung_6',
    strokes: [
      [
        ...arcPts(0.54, 0.48, 0.32, 0.38, -55, -245, 12),
        ...arcPts(0.50, 0.68, 0.26, 0.22, 180, -175, 18),
      ],
    ],
  },
  {
    symbol: '7',
    kind: 'angka',
    label: 'Angka 7',
    voiceKey: 'vo_hitung_7',
    strokes: [
      [[0.22, 0.10], [0.80, 0.10], [0.40, 0.90]],
    ],
  },
  {
    symbol: '8',
    kind: 'angka',
    label: 'Angka 8',
    voiceKey: 'vo_hitung_8',
    strokes: [
      [
        ...arcPts(0.50, 0.30, 0.24, 0.20, -90, 270, 18),
        ...arcPts(0.50, 0.70, 0.27, 0.20, -90, 270, 18),
      ],
    ],
  },
  {
    symbol: '9',
    kind: 'angka',
    label: 'Angka 9',
    voiceKey: 'vo_hitung_9',
    strokes: [
      [...arcPts(0.50, 0.32, 0.25, 0.22, 0, -355, 18), [0.75, 0.34], [0.75, 0.66], ...arcPts(0.50, 0.68, 0.25, 0.22, 0, 155, 12)],
    ],
  },
  {
    symbol: '10',
    kind: 'angka',
    label: 'Angka 10',
    voiceKey: 'vo_hitung_10',
    strokes: [
      [[0.16, 0.24], [0.27, 0.10], [0.27, 0.90]],
      arcPts(0.68, 0.50, 0.23, 0.40, -90, 270, 22),
    ],
  },
];

export const TULIS_ANGKA_START_INDEX = 26;

export function getTulisItem(index: number): TulisItemDefinition {
  const len = TULIS_ITEMS.length;
  const safe = ((Math.floor(index) % len) + len) % len;
  return TULIS_ITEMS[safe];
}
