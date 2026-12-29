import type { GambarStampKind, GambarToolColor } from './types';

export interface GambarBrushOption {
  kind: GambarToolColor;
  label: string;
  hex: string;
  darkHex: string;
  voiceKey: string;
  isRainbow?: boolean;
}

export interface GambarStampOption {
  kind: GambarStampKind;
  label: string;
  accentHex: string;
  darkHex: string;
}

export const GAMBAR_BRUSH_OPTIONS: GambarBrushOption[] = [
  {
    kind: 'pelangi',
    label: 'Pelangi',
    hex: '#FF6B9D',
    darkHex: '#C73E73',
    voiceKey: 'vo_gambar_pelangi',
    isRainbow: true,
  },
  {
    kind: 'merah',
    label: 'Merah',
    hex: '#FF595E',
    darkHex: '#D13B40',
    voiceKey: 'vo_warna_merah',
  },
  {
    kind: 'oranye',
    label: 'Oranye',
    hex: '#FF924C',
    darkHex: '#D46A28',
    voiceKey: 'vo_warna_oranye',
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
    kind: 'biru',
    label: 'Biru',
    hex: '#3A9AD9',
    darkHex: '#2374AB',
    voiceKey: 'vo_warna_biru',
  },
  {
    kind: 'ungu',
    label: 'Ungu',
    hex: '#9775FA',
    darkHex: '#6E4DD1',
    voiceKey: 'vo_warna_ungu',
  },
  {
    kind: 'cokelat',
    label: 'Cokelat',
    hex: '#A66E4E',
    darkHex: '#7A4C32',
    voiceKey: 'vo_warna_cokelat',
  },
];

export const GAMBAR_STAMPS: GambarStampOption[] = [
  { kind: 'bintang', label: 'Bintang', accentHex: '#FFD166', darkHex: '#D99B1E' },
  { kind: 'hati', label: 'Hati', accentHex: '#FF6B8B', darkHex: '#D64569' },
  { kind: 'bunga', label: 'Bunga', accentHex: '#B197FC', darkHex: '#7F5CE0' },
  { kind: 'tarsi', label: 'Tarsi', accentHex: '#F4A926', darkHex: '#C98212' },
];
