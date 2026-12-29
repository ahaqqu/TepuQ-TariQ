import type { WarnaColorDefinition, WarnaColorKind, WarnaPageDefinition, WarnaPageKind } from './types';

export const WARNA_COLORS: WarnaColorDefinition[] = [
  {
    kind: 'merah',
    label: 'Merah',
    hex: '#FF595E',
    darkHex: '#D13B40',
    voiceKey: 'vo_warna_merah',
  },
  {
    kind: 'biru',
    label: 'Biru',
    hex: '#3A9AD9',
    darkHex: '#2374AB',
    voiceKey: 'vo_warna_biru',
  },
  {
    kind: 'kuning',
    label: 'Kuning',
    hex: '#FFD166',
    darkHex: '#D9A11E',
    voiceKey: 'vo_warna_kuning',
  },
  {
    kind: 'hijau',
    label: 'Hijau',
    hex: '#52C488',
    darkHex: '#2F945F',
    voiceKey: 'vo_warna_hijau',
  },
  {
    kind: 'oranye',
    label: 'Oranye',
    hex: '#FF924C',
    darkHex: '#D46A28',
    voiceKey: 'vo_warna_oranye',
  },
  {
    kind: 'ungu',
    label: 'Ungu',
    hex: '#9775FA',
    darkHex: '#6E4DD1',
    voiceKey: 'vo_warna_ungu',
  },
  {
    kind: 'merah_muda',
    label: 'Merah Muda',
    hex: '#FF7EB6',
    darkHex: '#D6528C',
    voiceKey: 'vo_warna_merah_muda',
  },
  {
    kind: 'cokelat',
    label: 'Cokelat',
    hex: '#A66E4E',
    darkHex: '#7A4C32',
    voiceKey: 'vo_warna_cokelat',
  },
];

export const WARNA_COLOR_MAP: Record<WarnaColorKind, WarnaColorDefinition> = WARNA_COLORS.reduce(
  (acc, item) => {
    acc[item.kind] = item;
    return acc;
  },
  {} as Record<WarnaColorKind, WarnaColorDefinition>
);

export const WARNA_PAGES: WarnaPageDefinition[] = [
  {
    kind: 'tarsi',
    label: 'Tarsi',
    regions: [
      {
        id: 'tarsi_tail',
        label: 'Ekor',
        path: 'M 620 715 C 760 725 845 640 835 530 C 830 470 790 445 765 470 C 745 490 770 525 775 565 C 780 620 725 670 618 665 Z',
      },
      {
        id: 'tarsi_ear_l',
        label: 'Telinga Kiri',
        path: 'M 255 310 C 185 250 185 155 255 130 C 315 110 365 165 365 235 Z',
      },
      {
        id: 'tarsi_ear_r',
        label: 'Telinga Kanan',
        path: 'M 745 310 C 815 250 815 155 745 130 C 685 110 635 165 635 235 Z',
      },
      {
        id: 'tarsi_arm_l',
        label: 'Tangan Kiri',
        path: 'M 335 550 C 240 570 195 645 230 695 C 265 740 340 690 365 635 Z',
      },
      {
        id: 'tarsi_arm_r',
        label: 'Tangan Kanan',
        path: 'M 665 550 C 760 570 805 645 770 695 C 735 740 660 690 635 635 Z',
      },
      {
        id: 'tarsi_foot_l',
        label: 'Kaki Kiri',
        path: 'M 360 785 C 325 845 355 895 425 895 C 475 895 495 855 475 795 Z',
      },
      {
        id: 'tarsi_foot_r',
        label: 'Kaki Kanan',
        path: 'M 640 785 C 675 845 645 895 575 895 C 525 895 505 855 525 795 Z',
      },
      {
        id: 'tarsi_body',
        label: 'Badan',
        path: 'M 335 515 C 315 655 345 810 500 815 C 655 810 685 655 665 515 Z',
      },
      {
        id: 'tarsi_belly',
        label: 'Perut',
        path: 'M 405 585 C 390 680 420 770 500 770 C 580 770 610 680 595 585 C 565 560 435 560 405 585 Z',
      },
      {
        id: 'tarsi_head',
        label: 'Kepala',
        path: 'M 500 170 C 330 170 250 280 255 395 C 260 495 360 555 500 555 C 640 555 740 495 745 395 C 750 280 670 170 500 170 Z',
      },
      {
        id: 'tarsi_scarf',
        label: 'Syal',
        path: 'M 355 515 C 420 555 580 555 645 515 L 620 585 L 500 625 L 380 585 Z',
      },
    ],
    // Friendly eyes, nose & smile drawn on top so Tarsi always looks cute
    decorPaths: [
      { path: 'M 390 365 m -58 0 a 58 58 0 1 0 116 0 a 58 58 0 1 0 -116 0', fill: '#FFFFFF', stroke: '#4A321F', lineWidth: 9 },
      { path: 'M 610 365 m -58 0 a 58 58 0 1 0 116 0 a 58 58 0 1 0 -116 0', fill: '#FFFFFF', stroke: '#4A321F', lineWidth: 9 },
      { path: 'M 398 365 m -30 0 a 30 30 0 1 0 60 0 a 30 30 0 1 0 -60 0', fill: '#4A321F' },
      { path: 'M 602 365 m -30 0 a 30 30 0 1 0 60 0 a 30 30 0 1 0 -60 0', fill: '#4A321F' },
      { path: 'M 410 352 m -10 0 a 10 10 0 1 0 20 0 a 10 10 0 1 0 -20 0', fill: '#FFFFFF' },
      { path: 'M 614 352 m -10 0 a 10 10 0 1 0 20 0 a 10 10 0 1 0 -20 0', fill: '#FFFFFF' },
      { path: 'M 500 415 m -18 0 a 18 13 0 1 0 36 0 a 18 13 0 1 0 -36 0', fill: '#FF8FA3', stroke: '#4A321F', lineWidth: 6 },
      { path: 'M 455 462 Q 500 505 545 462', stroke: '#4A321F', lineWidth: 10 },
    ],
  },
  {
    kind: 'kupu_kupu',
    label: 'Kupu-Kupu',
    regions: [
      {
        id: 'kupu_wing_ul',
        label: 'Sayap Atas Kiri',
        path: 'M 455 445 C 320 205 110 185 115 365 C 120 495 290 545 455 510 Z',
      },
      {
        id: 'kupu_wing_ur',
        label: 'Sayap Atas Kanan',
        path: 'M 545 445 C 680 205 890 185 885 365 C 880 495 710 545 545 510 Z',
      },
      {
        id: 'kupu_wing_ll',
        label: 'Sayap Bawah Kiri',
        path: 'M 455 520 C 265 545 145 645 190 765 C 235 875 410 835 465 655 Z',
      },
      {
        id: 'kupu_wing_lr',
        label: 'Sayap Bawah Kanan',
        path: 'M 545 520 C 735 545 855 645 810 765 C 765 875 590 835 535 655 Z',
      },
      {
        id: 'kupu_spot_ul',
        label: 'Bintik Kiri Atas',
        path: 'M 255 365 m -58 0 a 58 58 0 1 0 116 0 a 58 58 0 1 0 -116 0',
      },
      {
        id: 'kupu_spot_ur',
        label: 'Bintik Kanan Atas',
        path: 'M 745 365 m -58 0 a 58 58 0 1 0 116 0 a 58 58 0 1 0 -116 0',
      },
      {
        id: 'kupu_spot_ll',
        label: 'Bintik Kiri Bawah',
        path: 'M 305 695 m -44 0 a 44 44 0 1 0 88 0 a 44 44 0 1 0 -88 0',
      },
      {
        id: 'kupu_spot_lr',
        label: 'Bintik Kanan Bawah',
        path: 'M 695 695 m -44 0 a 44 44 0 1 0 88 0 a 44 44 0 1 0 -88 0',
      },
      {
        id: 'kupu_body',
        label: 'Badan',
        path: 'M 500 375 C 445 375 440 770 500 770 C 560 770 555 375 500 375 Z',
      },
      {
        id: 'kupu_head',
        label: 'Kepala',
        path: 'M 500 295 m -76 0 a 76 76 0 1 0 152 0 a 76 76 0 1 0 -152 0',
      },
    ],
    decorPaths: [
      { path: 'M 465 225 Q 415 130 370 140', stroke: '#4A321F', lineWidth: 10 },
      { path: 'M 535 225 Q 585 130 630 140', stroke: '#4A321F', lineWidth: 10 },
      { path: 'M 366 142 m -14 0 a 14 14 0 1 0 28 0 a 14 14 0 1 0 -28 0', fill: '#4A321F' },
      { path: 'M 634 142 m -14 0 a 14 14 0 1 0 28 0 a 14 14 0 1 0 -28 0', fill: '#4A321F' },
      { path: 'M 472 285 m -11 0 a 11 11 0 1 0 22 0 a 11 11 0 1 0 -22 0', fill: '#4A321F' },
      { path: 'M 528 285 m -11 0 a 11 11 0 1 0 22 0 a 11 11 0 1 0 -22 0', fill: '#4A321F' },
      { path: 'M 476 322 Q 500 345 524 322', stroke: '#4A321F', lineWidth: 8 },
    ],
  },
  {
    kind: 'bunga',
    label: 'Bunga',
    regions: [
      {
        id: 'bunga_stem',
        label: 'Batang',
        path: 'M 474 475 L 526 475 L 526 705 L 474 705 Z',
      },
      {
        id: 'bunga_leaf_l',
        label: 'Daun Kiri',
        path: 'M 474 600 C 350 535 275 595 315 655 C 355 710 445 675 474 635 Z',
      },
      {
        id: 'bunga_leaf_r',
        label: 'Daun Kanan',
        path: 'M 526 600 C 650 535 725 595 685 655 C 645 710 555 675 526 635 Z',
      },
      {
        id: 'bunga_pot',
        label: 'Pot',
        path: 'M 335 705 L 665 705 L 620 905 L 380 905 Z',
      },
      {
        id: 'bunga_pot_rim',
        label: 'Bibir Pot',
        path: 'M 310 668 L 690 668 L 690 722 L 310 722 Z',
      },
      {
        id: 'bunga_petal_1',
        label: 'Kelopak 1',
        path: 'M 500 185 m -82 0 a 82 82 0 1 0 164 0 a 82 82 0 1 0 -164 0',
      },
      {
        id: 'bunga_petal_2',
        label: 'Kelopak 2',
        path: 'M 635 262 m -82 0 a 82 82 0 1 0 164 0 a 82 82 0 1 0 -164 0',
      },
      {
        id: 'bunga_petal_3',
        label: 'Kelopak 3',
        path: 'M 635 418 m -82 0 a 82 82 0 1 0 164 0 a 82 82 0 1 0 -164 0',
      },
      {
        id: 'bunga_petal_4',
        label: 'Kelopak 4',
        path: 'M 500 495 m -82 0 a 82 82 0 1 0 164 0 a 82 82 0 1 0 -164 0',
      },
      {
        id: 'bunga_petal_5',
        label: 'Kelopak 5',
        path: 'M 365 418 m -82 0 a 82 82 0 1 0 164 0 a 82 82 0 1 0 -164 0',
      },
      {
        id: 'bunga_petal_6',
        label: 'Kelopak 6',
        path: 'M 365 262 m -82 0 a 82 82 0 1 0 164 0 a 82 82 0 1 0 -164 0',
      },
      {
        id: 'bunga_center',
        label: 'Tengah Bunga',
        path: 'M 500 340 m -105 0 a 105 105 0 1 0 210 0 a 105 105 0 1 0 -210 0',
      },
    ],
    decorPaths: [
      { path: 'M 462 325 m -12 0 a 12 12 0 1 0 24 0 a 12 12 0 1 0 -24 0', fill: '#4A321F' },
      { path: 'M 538 325 m -12 0 a 12 12 0 1 0 24 0 a 12 12 0 1 0 -24 0', fill: '#4A321F' },
      { path: 'M 460 368 Q 500 408 540 368', stroke: '#4A321F', lineWidth: 10 },
    ],
  },
  {
    kind: 'rumah',
    label: 'Rumah',
    regions: [
      {
        id: 'rumah_sun',
        label: 'Matahari',
        path: 'M 835 190 m -82 0 a 82 82 0 1 0 164 0 a 82 82 0 1 0 -164 0',
      },
      {
        id: 'rumah_chimney',
        label: 'Cerobong',
        path: 'M 615 195 L 695 195 L 695 365 L 615 365 Z',
      },
      {
        id: 'rumah_wall',
        label: 'Dinding',
        path: 'M 225 460 L 775 460 L 775 860 L 225 860 Z',
      },
      {
        id: 'rumah_roof',
        label: 'Atap',
        path: 'M 145 470 L 500 185 L 855 470 Z',
      },
      {
        id: 'rumah_door',
        label: 'Pintu',
        path: 'M 430 620 C 430 575 570 575 570 620 L 570 860 L 430 860 Z',
      },
      {
        id: 'rumah_win_l',
        label: 'Jendela Kiri',
        path: 'M 275 535 L 385 535 L 385 655 L 275 655 Z',
      },
      {
        id: 'rumah_win_r',
        label: 'Jendela Kanan',
        path: 'M 615 535 L 725 535 L 725 655 L 615 655 Z',
      },
      {
        id: 'rumah_bush_l',
        label: 'Semak Kiri',
        path: 'M 115 860 C 105 765 190 735 235 785 C 275 745 345 785 335 860 Z',
      },
      {
        id: 'rumah_bush_r',
        label: 'Semak Kanan',
        path: 'M 665 860 C 655 785 725 745 765 785 C 810 735 895 765 885 860 Z',
      },
    ],
    decorPaths: [
      { path: 'M 330 535 L 330 655', stroke: '#4A321F', lineWidth: 8 },
      { path: 'M 275 595 L 385 595', stroke: '#4A321F', lineWidth: 8 },
      { path: 'M 670 535 L 670 655', stroke: '#4A321F', lineWidth: 8 },
      { path: 'M 615 595 L 725 595', stroke: '#4A321F', lineWidth: 8 },
      { path: 'M 542 745 m -11 0 a 11 11 0 1 0 22 0 a 11 11 0 1 0 -22 0', fill: '#4A321F' },
    ],
  },
  {
    kind: 'ikan',
    label: 'Ikan',
    regions: [
      {
        id: 'ikan_tail',
        label: 'Ekor',
        path: 'M 695 500 L 895 315 C 920 420 920 580 895 685 Z',
      },
      {
        id: 'ikan_fin_top',
        label: 'Sirip Atas',
        path: 'M 385 280 C 440 165 605 170 640 295 Z',
      },
      {
        id: 'ikan_fin_bot',
        label: 'Sirip Bawah',
        path: 'M 425 715 C 470 830 600 825 630 705 Z',
      },
      {
        id: 'ikan_body',
        label: 'Badan Ikan',
        path: 'M 145 500 C 200 295 585 255 730 500 C 585 745 200 705 145 500 Z',
      },
      {
        id: 'ikan_stripe_1',
        label: 'Garis 1',
        path: 'M 405 322 C 450 430 450 570 405 678 L 478 686 C 520 570 520 430 478 314 Z',
      },
      {
        id: 'ikan_stripe_2',
        label: 'Garis 2',
        path: 'M 545 335 C 585 435 585 565 545 665 L 610 645 C 645 555 645 445 610 355 Z',
      },
      {
        id: 'ikan_bubble_1',
        label: 'Gelembung 1',
        path: 'M 160 285 m -44 0 a 44 44 0 1 0 88 0 a 44 44 0 1 0 -88 0',
      },
      {
        id: 'ikan_bubble_2',
        label: 'Gelembung 2',
        path: 'M 255 190 m -32 0 a 32 32 0 1 0 64 0 a 32 32 0 1 0 -64 0',
      },
    ],
    decorPaths: [
      { path: 'M 290 455 m -34 0 a 34 34 0 1 0 68 0 a 34 34 0 1 0 -68 0', fill: '#FFFFFF', stroke: '#4A321F', lineWidth: 8 },
      { path: 'M 282 455 m -16 0 a 16 16 0 1 0 32 0 a 16 16 0 1 0 -32 0', fill: '#4A321F' },
      { path: 'M 195 545 Q 245 580 285 548', stroke: '#4A321F', lineWidth: 10 },
    ],
  },
  {
    kind: 'mobil',
    label: 'Mobil',
    regions: [
      {
        id: 'mobil_roof',
        label: 'Atap Mobil',
        path: 'M 265 470 L 350 285 L 665 285 L 755 470 Z',
      },
      {
        id: 'mobil_win_l',
        label: 'Kaca Depan',
        path: 'M 310 452 L 372 322 L 492 322 L 492 452 Z',
      },
      {
        id: 'mobil_win_r',
        label: 'Kaca Belakang',
        path: 'M 522 322 L 642 322 L 705 452 L 522 452 Z',
      },
      {
        id: 'mobil_body',
        label: 'Badan Mobil',
        path: 'M 120 510 C 120 460 165 455 245 455 L 765 455 C 855 455 895 495 895 570 L 895 690 L 120 690 Z',
      },
      {
        id: 'mobil_light',
        label: 'Lampu',
        path: 'M 128 535 L 195 535 L 195 615 L 128 615 Z',
      },
      {
        id: 'mobil_wheel_l',
        label: 'Roda Depan',
        path: 'M 295 700 m -100 0 a 100 100 0 1 0 200 0 a 100 100 0 1 0 -200 0',
      },
      {
        id: 'mobil_wheel_r',
        label: 'Roda Belakang',
        path: 'M 715 700 m -100 0 a 100 100 0 1 0 200 0 a 100 100 0 1 0 -200 0',
      },
      {
        id: 'mobil_hub_l',
        label: 'Velg Depan',
        path: 'M 295 700 m -46 0 a 46 46 0 1 0 92 0 a 46 46 0 1 0 -92 0',
      },
      {
        id: 'mobil_hub_r',
        label: 'Velg Belakang',
        path: 'M 715 700 m -46 0 a 46 46 0 1 0 92 0 a 46 46 0 1 0 -92 0',
      },
    ],
    decorPaths: [
      { path: 'M 492 525 L 555 525', stroke: '#4A321F', lineWidth: 10 },
    ],
  },
];

export function getWarnaPage(index: number): WarnaPageDefinition {
  const safe = ((Math.floor(index) % WARNA_PAGES.length) + WARNA_PAGES.length) % WARNA_PAGES.length;
  return WARNA_PAGES[safe];
}

export function getWarnaPageIndex(kind: WarnaPageKind): number {
  const idx = WARNA_PAGES.findIndex((p) => p.kind === kind);
  return idx >= 0 ? idx : 0;
}
