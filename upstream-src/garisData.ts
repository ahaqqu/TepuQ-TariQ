import type { GarisRoadConfig, GarisRoadKind } from './types';

export const GARIS_OFFSCREEN_PROMPT =
  'Ayo gambar garis jalan & rumah di kertas bersama!';

export const GARIS_ROAD_LABELS: Record<GarisRoadKind, string> = {
  turun: 'Garis Turun',
  samping: 'Ke Samping',
  zigzag: 'Jalan Zigzag',
  gelombang: 'Jalan Gelombang',
  lingkaran: 'Jalan Lingkaran',
};

export const GARIS_ROADS: GarisRoadConfig[] = [
  // Set 1 (Roads 0-2): Vertical -> Horizontal -> Zigzag (growing longer)
  {
    id: 0,
    kind: 'turun',
    label: 'Garis Turun',
    lengthScale: 0.62,
    showGhostDemo: true,
  },
  {
    id: 1,
    kind: 'samping',
    label: 'Ke Samping',
    lengthScale: 0.68,
  },
  {
    id: 2,
    kind: 'zigzag',
    label: 'Jalan Zigzag',
    lengthScale: 0.74,
    waves: 2,
    isSetEnd: true,
    offscreenPrompt: 'Ayo gambar garis lurus & zigzag di kertas bersama!',
  },
  // Set 2 (Roads 3-5): Wave -> Circle -> Longer Vertical
  {
    id: 3,
    kind: 'gelombang',
    label: 'Jalan Gelombang',
    lengthScale: 0.78,
    waves: 2,
  },
  {
    id: 4,
    kind: 'lingkaran',
    label: 'Jalan Lingkaran',
    lengthScale: 0.80,
  },
  {
    id: 5,
    kind: 'turun',
    label: 'Garis Turun',
    lengthScale: 0.86,
    isSetEnd: true,
    offscreenPrompt: 'Ayo gambar gelombang & lingkaran di kertas bersama!',
  },
  // Set 3 (Roads 6-8): Longer Horizontal -> Longer Zigzag -> Longer Wave
  {
    id: 6,
    kind: 'samping',
    label: 'Ke Samping',
    lengthScale: 0.90,
  },
  {
    id: 7,
    kind: 'zigzag',
    label: 'Jalan Zigzag',
    lengthScale: 0.92,
    waves: 3,
  },
  {
    id: 8,
    kind: 'gelombang',
    label: 'Jalan Gelombang',
    lengthScale: 0.94,
    waves: 3,
    isSetEnd: true,
    offscreenPrompt: 'Ayo main mobil-mobilan mengikuti jalan di lantai!',
  },
  // Set 4 (Roads 9-11): Full-length Circle -> Zigzag -> Wave
  {
    id: 9,
    kind: 'lingkaran',
    label: 'Jalan Lingkaran',
    lengthScale: 0.96,
  },
  {
    id: 10,
    kind: 'zigzag',
    label: 'Jalan Zigzag',
    lengthScale: 0.98,
    waves: 3,
  },
  {
    id: 11,
    kind: 'gelombang',
    label: 'Jalan Gelombang',
    lengthScale: 1.0,
    waves: 3,
    isSetEnd: true,
    offscreenPrompt: GARIS_OFFSCREEN_PROMPT,
  },
];

const CYCLE_ORDER: GarisRoadKind[] = [
  'turun',
  'samping',
  'zigzag',
  'gelombang',
  'lingkaran',
];

export function getGarisRoadConfig(index: number): GarisRoadConfig {
  const safe = Math.max(0, Math.floor(index));
  if (safe < GARIS_ROADS.length) {
    return GARIS_ROADS[safe];
  }
  const kind = CYCLE_ORDER[safe % CYCLE_ORDER.length];
  return {
    id: safe,
    kind,
    label: GARIS_ROAD_LABELS[kind],
    lengthScale: 1.0,
    waves: 3,
    isSetEnd: (safe + 1) % 3 === 0,
    offscreenPrompt: GARIS_OFFSCREEN_PROMPT,
  };
}

export function getGarisSetBounds(index: number): {
  posInSet: number;
  totalInSet: number;
} {
  const safe = Math.max(0, Math.floor(index));
  return {
    posInSet: safe % 3,
    totalInSet: 3,
  };
}
