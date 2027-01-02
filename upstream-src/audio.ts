import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { getDeviceSpeechEnabled } from './childProfile';
import type { ActiveGame, BgmTrackId } from './types';

export interface BgmTrackConfig {
  id: BgmTrackId;
  url: string;
  label: string;
  /** Per-track gain trim to keep perceived loudness consistent across all tracks. */
  trackVolume: number;
}

export const BGM_TRACKS: Record<BgmTrackId, BgmTrackConfig> = {
  bgm_menu: {
    id: 'bgm_menu',
    url: 'assets/audio/bgm_menu.mp3',
    label: 'Pagi Ceria',
    trackVolume: 0.98,
  },
  bgm_ketuk: {
    id: 'bgm_ketuk',
    url: 'assets/audio/bgm_ketuk.mp3',
    label: 'Taman Bermain',
    trackVolume: 0.88,
  },
  bgm_gerak: {
    id: 'bgm_gerak',
    url: 'assets/audio/bgm_gerak.mp3',
    label: 'Ayo Menari',
    trackVolume: 0.96,
  },
  bgm_kreasi: {
    id: 'bgm_kreasi',
    url: 'assets/audio/bgm_kreasi.mp3',
    label: 'Dunia Warna',
    trackVolume: 0.96,
  },
  bgm_playroom: {
    id: 'bgm_playroom',
    url: 'assets/audio/bgm_playroom.mp3',
    label: 'Ruang Hangat',
    trackVolume: 1.04,
  },
};

export function getBgmTrackForContext(context: 'menu' | ActiveGame): BgmTrackId {
  if (context === 'menu') return 'bgm_menu';
  switch (context) {
    // Ketuk & Dengar: Tap, Listen & Recognize
    case 'suara':
    case 'kenal_warna':
    case 'cari':
    case 'tubuh':
    case 'ukuran':
    case 'hitung':
    case 'umpet':
      return 'bgm_ketuk';

    // Movement, Energy & Daily Fun
    case 'ayo':
    case 'aktivitas':
    case 'rutinitas':
    case 'makan':
      return 'bgm_gerak';

    // Geser & Kreasi: Drag, Draw, Color, Trace & Puzzles
    case 'warna':
    case 'gambar':
    case 'stempel':
    case 'garis':
    case 'tulis':
    case 'bentuk':
    case 'bereskan':
    case 'bayangan':
      return 'bgm_kreasi';

    // Empathy, Emotions, Polite Speech & Music Free-Play (warm gentle bed)
    case 'rasa':
    case 'hibur':
    case 'sopan':
    case 'cerita':
    case 'musik':
    default:
      return 'bgm_playroom';
  }
}

const AUDIO_MANIFEST: Record<string, string> = {
  bgm_menu: BGM_TRACKS.bgm_menu.url,
  sfx_pickup: 'assets/audio/sfx_pickup.wav',
  sfx_snap: 'assets/audio/sfx_snap.wav',
  sfx_wobble: 'assets/audio/sfx_wobble.wav',
  sfx_star: 'assets/audio/sfx_star.wav',
  sfx_fanfare: 'assets/audio/sfx_fanfare.wav',
  sfx_click: 'assets/audio/sfx_click.wav',
  // TepuQ Suara sound effects
  sfx_suara_kucing: 'assets/audio/sfx_suara_kucing.wav',
  sfx_suara_anjing: 'assets/audio/sfx_suara_anjing.wav',
  sfx_suara_bebek: 'assets/audio/sfx_suara_bebek.wav',
  sfx_suara_sapi: 'assets/audio/sfx_suara_sapi.wav',
  sfx_suara_mobil: 'assets/audio/sfx_suara_mobil.wav',
  sfx_suara_sepeda: 'assets/audio/sfx_suara_sepeda.wav',
  sfx_suara_kereta: 'assets/audio/sfx_suara_kereta.wav',
  sfx_suara_gendang: 'assets/audio/sfx_suara_gendang.wav',
  // TepuQ Tubuh reaction sound effects
  sfx_tubuh_honk: 'assets/audio/sfx_tubuh_honk.wav',
  sfx_tubuh_giggle: 'assets/audio/sfx_tubuh_giggle.wav',
  sfx_tubuh_wiggle: 'assets/audio/sfx_tubuh_wiggle.wav',
  sfx_tubuh_blink: 'assets/audio/sfx_tubuh_blink.wav',
  sfx_tubuh_boing: 'assets/audio/sfx_tubuh_boing.wav',
  // TariQ Makan sound effects
  sfx_makan_nyam: 'assets/audio/sfx_makan_nyam.wav',
  // TariQ Bayangan sound effects
  sfx_bayangan_pesawat: 'assets/audio/sfx_bayangan_pesawat.wav',
  sfx_bayangan_kapal: 'assets/audio/sfx_bayangan_kapal.wav',
  // TepuQ Rutinitas sound effects
  sfx_rutinitas_water: 'assets/audio/sfx_rutinitas_water.wav',
  sfx_rutinitas_bubble: 'assets/audio/sfx_rutinitas_bubble.wav',
  sfx_rutinitas_brush: 'assets/audio/sfx_rutinitas_brush.wav',
  sfx_rutinitas_twinkle: 'assets/audio/sfx_rutinitas_twinkle.wav',
  sfx_rutinitas_lamp: 'assets/audio/sfx_rutinitas_lamp.wav',
  // TepuQ Umpet & TariQ Hibur sound effects
  sfx_umpet_kelinci: 'assets/audio/sfx_umpet_kelinci.wav',
  sfx_umpet_rusa: 'assets/audio/sfx_umpet_rusa.wav',
  sfx_hibur_pop: 'assets/audio/sfx_hibur_pop.wav',
  sfx_hibur_comfort: 'assets/audio/sfx_hibur_comfort.wav',
  // TepuQ Stempel animal stamp sound effects
  sfx_stempel_tarsi: 'assets/audio/sfx_stempel_tarsi.wav',
  sfx_stempel_kupu: 'assets/audio/sfx_stempel_kupu.wav',
};

const BGM_SECONDARY_MANIFEST: Record<string, string> = {
  bgm_ketuk: BGM_TRACKS.bgm_ketuk.url,
  bgm_gerak: BGM_TRACKS.bgm_gerak.url,
  bgm_kreasi: BGM_TRACKS.bgm_kreasi.url,
  bgm_playroom: BGM_TRACKS.bgm_playroom.url,
};

const VOICE_MANIFEST: Record<string, string> = {
  vo_menu_welcome: 'assets/audio/vo_menu_welcome.mp3',
  vo_menu_tarsi_hi: 'assets/audio/vo_menu_tarsi_hi.mp3',
  vo_menu_greet_1: 'assets/audio/vo_menu_greet_1.mp3',
  vo_menu_greet_2: 'assets/audio/vo_menu_greet_2.mp3',
  vo_menu_greet_3: 'assets/audio/vo_menu_greet_3.mp3',
  vo_menu_greet_4: 'assets/audio/vo_menu_greet_4.mp3',
  vo_intro: 'assets/audio/vo_intro.mp3',
  vo_pick_lingkaran: 'assets/audio/vo_pick_lingkaran.mp3',
  vo_pick_persegi: 'assets/audio/vo_pick_persegi.mp3',
  vo_pick_segitiga: 'assets/audio/vo_pick_segitiga.mp3',
  vo_pick_persegi_panjang: 'assets/audio/vo_pick_persegi_panjang.mp3',
  vo_pick_oval: 'assets/audio/vo_pick_oval.mp3',
  vo_pick_belimbing: 'assets/audio/vo_pick_belimbing.mp3',
  vo_pick_matahari: 'assets/audio/vo_pick_matahari.mp3',
  vo_win_lingkaran: 'assets/audio/vo_win_lingkaran.mp3',
  vo_win_persegi: 'assets/audio/vo_win_persegi.mp3',
  vo_win_segitiga: 'assets/audio/vo_win_segitiga.mp3',
  vo_win_persegi_panjang: 'assets/audio/vo_win_persegi_panjang.mp3',
  vo_win_oval: 'assets/audio/vo_win_oval.mp3',
  vo_win_belimbing: 'assets/audio/vo_win_belimbing.mp3',
  vo_win_matahari: 'assets/audio/vo_win_matahari.mp3',
  vo_board_burung: 'assets/audio/vo_board_burung.mp3',
  vo_board_kupu: 'assets/audio/vo_board_kupu.mp3',
  vo_board_penyu: 'assets/audio/vo_board_penyu.mp3',
  vo_celebrate: 'assets/audio/vo_celebrate.mp3',
  // TepuQ Rasa voice lines
  vo_rasa_ask_senang: 'assets/audio/vo_rasa_ask_senang.mp3',
  vo_rasa_ask_sedih: 'assets/audio/vo_rasa_ask_sedih.mp3',
  vo_rasa_ask_marah: 'assets/audio/vo_rasa_ask_marah.mp3',
  vo_rasa_ask_takut: 'assets/audio/vo_rasa_ask_takut.mp3',
  vo_rasa_ask_sabar: 'assets/audio/vo_rasa_ask_sabar.mp3',
  vo_rasa_ask_santai: 'assets/audio/vo_rasa_ask_santai.mp3',
  vo_rasa_is_senang: 'assets/audio/vo_rasa_is_senang.mp3',
  vo_rasa_is_sedih: 'assets/audio/vo_rasa_is_sedih.mp3',
  vo_rasa_is_marah: 'assets/audio/vo_rasa_is_marah.mp3',
  vo_rasa_is_takut: 'assets/audio/vo_rasa_is_takut.mp3',
  vo_rasa_is_sabar: 'assets/audio/vo_rasa_is_sabar.mp3',
  vo_rasa_is_santai: 'assets/audio/vo_rasa_is_santai.mp3',
  vo_rasa_win_senang: 'assets/audio/vo_rasa_win_senang.mp3',
  vo_rasa_win_sedih: 'assets/audio/vo_rasa_win_sedih.mp3',
  vo_rasa_win_marah: 'assets/audio/vo_rasa_win_marah.mp3',
  vo_rasa_win_takut: 'assets/audio/vo_rasa_win_takut.mp3',
  vo_rasa_win_sabar: 'assets/audio/vo_rasa_win_sabar.mp3',
  vo_rasa_win_santai: 'assets/audio/vo_rasa_win_santai.mp3',
  vo_rasa_story_rani: 'assets/audio/vo_rasa_story_rani.mp3',
  vo_rasa_story_kiki: 'assets/audio/vo_rasa_story_kiki.mp3',
  vo_rasa_story_budi: 'assets/audio/vo_rasa_story_budi.mp3',
  vo_rasa_story_sari: 'assets/audio/vo_rasa_story_sari.mp3',
  vo_rasa_story_dina: 'assets/audio/vo_rasa_story_dina.mp3',
  vo_rasa_story_tito: 'assets/audio/vo_rasa_story_tito.mp3',
  vo_rasa_ask_help: 'assets/audio/vo_rasa_ask_help.mp3',
  vo_rasa_help_temani: 'assets/audio/vo_rasa_help_temani.mp3',
  vo_rasa_help_mainan: 'assets/audio/vo_rasa_help_mainan.mp3',
  vo_rasa_help_bantuan: 'assets/audio/vo_rasa_help_bantuan.mp3',
  vo_rasa_celebrate: 'assets/audio/vo_rasa_celebrate.mp3',
  // TepuQ Ayo voice lines
  vo_ayo_tepuk: 'assets/audio/vo_ayo_tepuk.mp3',
  vo_ayo_lambai: 'assets/audio/vo_ayo_lambai.mp3',
  vo_ayo_angkat: 'assets/audio/vo_ayo_angkat.mp3',
  vo_ayo_lutut: 'assets/audio/vo_ayo_lutut.mp3',
  vo_ayo_kepala: 'assets/audio/vo_ayo_kepala.mp3',
  vo_ayo_jalan: 'assets/audio/vo_ayo_jalan.mp3',
  vo_ayo_lompat: 'assets/audio/vo_ayo_lompat.mp3',
  vo_ayo_seq_kepala_tepuk: 'assets/audio/vo_ayo_seq_kepala_tepuk.mp3',
  vo_ayo_seq_angkat_lambai: 'assets/audio/vo_ayo_seq_angkat_lambai.mp3',
  vo_ayo_seq_lutut_lompat: 'assets/audio/vo_ayo_seq_lutut_lompat.mp3',
  vo_ayo_seq_jalan_tepuk: 'assets/audio/vo_ayo_seq_jalan_tepuk.mp3',
  vo_ayo_choose: 'assets/audio/vo_ayo_choose.mp3',
  vo_ayo_cheer_1: 'assets/audio/vo_ayo_cheer_1.mp3',
  vo_ayo_cheer_2: 'assets/audio/vo_ayo_cheer_2.mp3',
  vo_ayo_cheer_3: 'assets/audio/vo_ayo_cheer_3.mp3',
  vo_ayo_celebrate: 'assets/audio/vo_ayo_celebrate.mp3',
  // TepuQ Suara voice lines
  vo_suara_dengar: 'assets/audio/vo_suara_dengar.mp3',
  vo_suara_celebrate: 'assets/audio/vo_suara_celebrate.mp3',
  vo_suara_win_kucing: 'assets/audio/vo_suara_win_kucing.mp3',
  vo_suara_win_anjing: 'assets/audio/vo_suara_win_anjing.mp3',
  vo_suara_win_bebek: 'assets/audio/vo_suara_win_bebek.mp3',
  vo_suara_win_sapi: 'assets/audio/vo_suara_win_sapi.mp3',
  vo_suara_win_mobil: 'assets/audio/vo_suara_win_mobil.mp3',
  vo_suara_win_sepeda: 'assets/audio/vo_suara_win_sepeda.mp3',
  vo_suara_win_kereta: 'assets/audio/vo_suara_win_kereta.mp3',
  vo_suara_win_gendang: 'assets/audio/vo_suara_win_gendang.mp3',
  vo_suara_name_kucing: 'assets/audio/vo_suara_name_kucing.mp3',
  vo_suara_name_anjing: 'assets/audio/vo_suara_name_anjing.mp3',
  vo_suara_name_bebek: 'assets/audio/vo_suara_name_bebek.mp3',
  vo_suara_name_sapi: 'assets/audio/vo_suara_name_sapi.mp3',
  vo_suara_name_mobil: 'assets/audio/vo_suara_name_mobil.mp3',
  vo_suara_name_sepeda: 'assets/audio/vo_suara_name_sepeda.mp3',
  vo_suara_name_kereta: 'assets/audio/vo_suara_name_kereta.mp3',
  vo_suara_name_gendang: 'assets/audio/vo_suara_name_gendang.mp3',
  // TariQ Garis voice lines
  vo_garis_start: 'assets/audio/vo_garis_start.mp3',
  vo_garis_arrive: 'assets/audio/vo_garis_arrive.mp3',
  vo_garis_crayon: 'assets/audio/vo_garis_crayon.mp3',
  vo_garis_sponge: 'assets/audio/vo_garis_sponge.mp3',
  vo_garis_celebrate: 'assets/audio/vo_garis_celebrate.mp3',
  // TepuQ Tubuh voice lines
  vo_tubuh_ask_kepala: 'assets/audio/vo_tubuh_ask_kepala.mp3',
  vo_tubuh_ask_mata: 'assets/audio/vo_tubuh_ask_mata.mp3',
  vo_tubuh_ask_hidung: 'assets/audio/vo_tubuh_ask_hidung.mp3',
  vo_tubuh_ask_mulut: 'assets/audio/vo_tubuh_ask_mulut.mp3',
  vo_tubuh_ask_telinga: 'assets/audio/vo_tubuh_ask_telinga.mp3',
  vo_tubuh_ask_tangan: 'assets/audio/vo_tubuh_ask_tangan.mp3',
  vo_tubuh_ask_perut: 'assets/audio/vo_tubuh_ask_perut.mp3',
  vo_tubuh_ask_lutut: 'assets/audio/vo_tubuh_ask_lutut.mp3',
  vo_tubuh_ask_kaki: 'assets/audio/vo_tubuh_ask_kaki.mp3',
  vo_tubuh_ask_ekor: 'assets/audio/vo_tubuh_ask_ekor.mp3',
  vo_tubuh_is_kepala: 'assets/audio/vo_tubuh_is_kepala.mp3',
  vo_tubuh_is_mata: 'assets/audio/vo_tubuh_is_mata.mp3',
  vo_tubuh_is_hidung: 'assets/audio/vo_tubuh_is_hidung.mp3',
  vo_tubuh_is_mulut: 'assets/audio/vo_tubuh_is_mulut.mp3',
  vo_tubuh_is_telinga: 'assets/audio/vo_tubuh_is_telinga.mp3',
  vo_tubuh_is_tangan: 'assets/audio/vo_tubuh_is_tangan.mp3',
  vo_tubuh_is_perut: 'assets/audio/vo_tubuh_is_perut.mp3',
  vo_tubuh_is_lutut: 'assets/audio/vo_tubuh_is_lutut.mp3',
  vo_tubuh_is_kaki: 'assets/audio/vo_tubuh_is_kaki.mp3',
  vo_tubuh_is_ekor: 'assets/audio/vo_tubuh_is_ekor.mp3',
  vo_tubuh_win_kepala: 'assets/audio/vo_tubuh_win_kepala.mp3',
  vo_tubuh_win_mata: 'assets/audio/vo_tubuh_win_mata.mp3',
  vo_tubuh_win_hidung: 'assets/audio/vo_tubuh_win_hidung.mp3',
  vo_tubuh_win_mulut: 'assets/audio/vo_tubuh_win_mulut.mp3',
  vo_tubuh_win_telinga: 'assets/audio/vo_tubuh_win_telinga.mp3',
  vo_tubuh_win_tangan: 'assets/audio/vo_tubuh_win_tangan.mp3',
  vo_tubuh_win_perut: 'assets/audio/vo_tubuh_win_perut.mp3',
  vo_tubuh_win_lutut: 'assets/audio/vo_tubuh_win_lutut.mp3',
  vo_tubuh_win_kaki: 'assets/audio/vo_tubuh_win_kaki.mp3',
  vo_tubuh_win_ekor: 'assets/audio/vo_tubuh_win_ekor.mp3',
  vo_tubuh_celebrate: 'assets/audio/vo_tubuh_celebrate.mp3',
  // TepuQ Cari voice lines
  vo_cari_ask_bola: 'assets/audio/vo_cari_ask_bola.mp3',
  vo_cari_ask_kucing: 'assets/audio/vo_cari_ask_kucing.mp3',
  vo_cari_ask_apel: 'assets/audio/vo_cari_ask_apel.mp3',
  vo_cari_ask_mobil: 'assets/audio/vo_cari_ask_mobil.mp3',
  vo_cari_ask_bebek: 'assets/audio/vo_cari_ask_bebek.mp3',
  vo_cari_ask_bunga: 'assets/audio/vo_cari_ask_bunga.mp3',
  vo_cari_ask_buku: 'assets/audio/vo_cari_ask_buku.mp3',
  vo_cari_ask_pisang: 'assets/audio/vo_cari_ask_pisang.mp3',
  vo_cari_ask_kupu: 'assets/audio/vo_cari_ask_kupu.mp3',
  vo_cari_ask_rumah: 'assets/audio/vo_cari_ask_rumah.mp3',
  vo_cari_win_bola: 'assets/audio/vo_cari_win_bola.mp3',
  vo_cari_win_apel: 'assets/audio/vo_cari_win_apel.mp3',
  vo_cari_win_bunga: 'assets/audio/vo_cari_win_bunga.mp3',
  vo_cari_win_buku: 'assets/audio/vo_cari_win_buku.mp3',
  vo_cari_win_pisang: 'assets/audio/vo_cari_win_pisang.mp3',
  vo_cari_win_kupu: 'assets/audio/vo_cari_win_kupu.mp3',
  vo_cari_win_rumah: 'assets/audio/vo_cari_win_rumah.mp3',
  vo_cari_celebrate: 'assets/audio/vo_cari_celebrate.mp3',
  // TepuQ Hitung voice lines
  vo_hitung_intro: 'assets/audio/vo_hitung_intro.mp3',
  vo_hitung_1: 'assets/audio/vo_hitung_1.mp3',
  vo_hitung_2: 'assets/audio/vo_hitung_2.mp3',
  vo_hitung_3: 'assets/audio/vo_hitung_3.mp3',
  vo_hitung_4: 'assets/audio/vo_hitung_4.mp3',
  vo_hitung_5: 'assets/audio/vo_hitung_5.mp3',
  vo_hitung_6: 'assets/audio/vo_hitung_6.mp3',
  vo_hitung_7: 'assets/audio/vo_hitung_7.mp3',
  vo_hitung_8: 'assets/audio/vo_hitung_8.mp3',
  vo_hitung_9: 'assets/audio/vo_hitung_9.mp3',
  vo_hitung_10: 'assets/audio/vo_hitung_10.mp3',
  vo_hitung_win_generic: 'assets/audio/vo_hitung_win_generic.mp3',
  vo_hitung_celebrate: 'assets/audio/vo_hitung_celebrate.mp3',
  // TepuQ Aktivitas voice lines
  vo_act_ask_sikat_gigi: 'assets/audio/vo_act_ask_sikat_gigi.mp3',
  vo_act_ask_makan: 'assets/audio/vo_act_ask_makan.mp3',
  vo_act_ask_salam: 'assets/audio/vo_act_ask_salam.mp3',
  vo_act_ask_sholat: 'assets/audio/vo_act_ask_sholat.mp3',
  vo_act_ask_tidur: 'assets/audio/vo_act_ask_tidur.mp3',
  vo_act_ask_lari: 'assets/audio/vo_act_ask_lari.mp3',
  vo_act_ask_lompat: 'assets/audio/vo_act_ask_lompat.mp3',
  vo_act_ask_berenang: 'assets/audio/vo_act_ask_berenang.mp3',
  vo_act_ask_main: 'assets/audio/vo_act_ask_main.mp3',
  vo_act_is_sikat_gigi: 'assets/audio/vo_act_is_sikat_gigi.mp3',
  vo_act_is_makan: 'assets/audio/vo_act_is_makan.mp3',
  vo_act_is_salam: 'assets/audio/vo_act_is_salam.mp3',
  vo_act_is_sholat: 'assets/audio/vo_act_is_sholat.mp3',
  vo_act_is_tidur: 'assets/audio/vo_act_is_tidur.mp3',
  vo_act_is_lari: 'assets/audio/vo_act_is_lari.mp3',
  vo_act_is_lompat: 'assets/audio/vo_act_is_lompat.mp3',
  vo_act_is_berenang: 'assets/audio/vo_act_is_berenang.mp3',
  vo_act_is_main: 'assets/audio/vo_act_is_main.mp3',
  vo_act_win_sikat_gigi: 'assets/audio/vo_act_win_sikat_gigi.mp3',
  vo_act_win_makan: 'assets/audio/vo_act_win_makan.mp3',
  vo_act_win_salam: 'assets/audio/vo_act_win_salam.mp3',
  vo_act_win_sholat: 'assets/audio/vo_act_win_sholat.mp3',
  vo_act_win_tidur: 'assets/audio/vo_act_win_tidur.mp3',
  vo_act_win_lari: 'assets/audio/vo_act_win_lari.mp3',
  vo_act_win_lompat: 'assets/audio/vo_act_win_lompat.mp3',
  vo_act_win_berenang: 'assets/audio/vo_act_win_berenang.mp3',
  vo_act_win_main: 'assets/audio/vo_act_win_main.mp3',
  vo_act_celebrate: 'assets/audio/vo_act_celebrate.mp3',
  // TepuQ Musik voice lines
  vo_musik_intro: 'assets/audio/vo_musik_intro.mp3',
  // TepuQ Warna voice lines
  vo_warna_intro: 'assets/audio/vo_warna_intro.mp3',
  vo_warna_merah: 'assets/audio/vo_warna_merah.mp3',
  vo_warna_biru: 'assets/audio/vo_warna_biru.mp3',
  vo_warna_kuning: 'assets/audio/vo_warna_kuning.mp3',
  vo_warna_hijau: 'assets/audio/vo_warna_hijau.mp3',
  vo_warna_oranye: 'assets/audio/vo_warna_oranye.mp3',
  vo_warna_ungu: 'assets/audio/vo_warna_ungu.mp3',
  vo_warna_merah_muda: 'assets/audio/vo_warna_merah_muda.mp3',
  vo_warna_cokelat: 'assets/audio/vo_warna_cokelat.mp3',
  vo_warna_bagus: 'assets/audio/vo_warna_bagus.mp3',
  // TariQ Gambar voice lines
  vo_gambar_intro: 'assets/audio/vo_gambar_intro.mp3',
  vo_gambar_pelangi: 'assets/audio/vo_gambar_pelangi.mp3',
  vo_gambar_simpan: 'assets/audio/vo_gambar_simpan.mp3',
  // TariQ Tulis voice lines
  vo_tulis_intro: 'assets/audio/vo_tulis_intro.mp3',
  vo_tulis_hebat: 'assets/audio/vo_tulis_hebat.mp3',
  vo_tulis_celebrate: 'assets/audio/vo_tulis_celebrate.mp3',
  vo_tulis_a: 'assets/audio/vo_tulis_a.mp3',
  vo_tulis_b: 'assets/audio/vo_tulis_b.mp3',
  vo_tulis_c: 'assets/audio/vo_tulis_c.mp3',
  vo_tulis_d: 'assets/audio/vo_tulis_d.mp3',
  vo_tulis_e: 'assets/audio/vo_tulis_e.mp3',
  vo_tulis_f: 'assets/audio/vo_tulis_f.mp3',
  vo_tulis_g: 'assets/audio/vo_tulis_g.mp3',
  vo_tulis_h: 'assets/audio/vo_tulis_h.mp3',
  vo_tulis_i: 'assets/audio/vo_tulis_i.mp3',
  vo_tulis_j: 'assets/audio/vo_tulis_j.mp3',
  vo_tulis_k: 'assets/audio/vo_tulis_k.mp3',
  vo_tulis_l: 'assets/audio/vo_tulis_l.mp3',
  vo_tulis_m: 'assets/audio/vo_tulis_m.mp3',
  vo_tulis_n: 'assets/audio/vo_tulis_n.mp3',
  vo_tulis_o: 'assets/audio/vo_tulis_o.mp3',
  vo_tulis_p: 'assets/audio/vo_tulis_p.mp3',
  vo_tulis_q: 'assets/audio/vo_tulis_q.mp3',
  vo_tulis_r: 'assets/audio/vo_tulis_r.mp3',
  vo_tulis_s: 'assets/audio/vo_tulis_s.mp3',
  vo_tulis_t: 'assets/audio/vo_tulis_t.mp3',
  vo_tulis_u: 'assets/audio/vo_tulis_u.mp3',
  vo_tulis_v: 'assets/audio/vo_tulis_v.mp3',
  vo_tulis_w: 'assets/audio/vo_tulis_w.mp3',
  vo_tulis_x: 'assets/audio/vo_tulis_x.mp3',
  vo_tulis_y: 'assets/audio/vo_tulis_y.mp3',
  vo_tulis_z: 'assets/audio/vo_tulis_z.mp3',
  // TepuQ Kenal Warna voice lines
  vo_kw_ask_merah: 'assets/audio/vo_kw_ask_merah.mp3',
  vo_kw_ask_biru: 'assets/audio/vo_kw_ask_biru.mp3',
  vo_kw_ask_kuning: 'assets/audio/vo_kw_ask_kuning.mp3',
  vo_kw_ask_hijau: 'assets/audio/vo_kw_ask_hijau.mp3',
  vo_kw_ask_oranye: 'assets/audio/vo_kw_ask_oranye.mp3',
  vo_kw_ask_ungu: 'assets/audio/vo_kw_ask_ungu.mp3',
  vo_kw_ask_merah_muda: 'assets/audio/vo_kw_ask_merah_muda.mp3',
  vo_kw_ask_hitam: 'assets/audio/vo_kw_ask_hitam.mp3',
  vo_kw_ask_putih: 'assets/audio/vo_kw_ask_putih.mp3',
  vo_kw_is_merah: 'assets/audio/vo_kw_is_merah.mp3',
  vo_kw_is_biru: 'assets/audio/vo_kw_is_biru.mp3',
  vo_kw_is_kuning: 'assets/audio/vo_kw_is_kuning.mp3',
  vo_kw_is_hijau: 'assets/audio/vo_kw_is_hijau.mp3',
  vo_kw_is_oranye: 'assets/audio/vo_kw_is_oranye.mp3',
  vo_kw_is_ungu: 'assets/audio/vo_kw_is_ungu.mp3',
  vo_kw_is_merah_muda: 'assets/audio/vo_kw_is_merah_muda.mp3',
  vo_kw_is_hitam: 'assets/audio/vo_kw_is_hitam.mp3',
  vo_kw_is_putih: 'assets/audio/vo_kw_is_putih.mp3',
  vo_kw_win_merah: 'assets/audio/vo_kw_win_merah.mp3',
  vo_kw_win_biru: 'assets/audio/vo_kw_win_biru.mp3',
  vo_kw_win_kuning: 'assets/audio/vo_kw_win_kuning.mp3',
  vo_kw_win_hijau: 'assets/audio/vo_kw_win_hijau.mp3',
  vo_kw_win_oranye: 'assets/audio/vo_kw_win_oranye.mp3',
  vo_kw_win_ungu: 'assets/audio/vo_kw_win_ungu.mp3',
  vo_kw_win_merah_muda: 'assets/audio/vo_kw_win_merah_muda.mp3',
  vo_kw_win_hitam: 'assets/audio/vo_kw_win_hitam.mp3',
  vo_kw_win_putih: 'assets/audio/vo_kw_win_putih.mp3',
  vo_kw_celebrate: 'assets/audio/vo_kw_celebrate.mp3',
  // TepuQ Ukuran voice lines
  vo_uk_ask_bola_besar: 'assets/audio/vo_uk_ask_bola_besar.mp3',
  vo_uk_ask_apel_besar: 'assets/audio/vo_uk_ask_apel_besar.mp3',
  vo_uk_ask_bebek_kecil: 'assets/audio/vo_uk_ask_bebek_kecil.mp3',
  vo_uk_ask_bunga_kecil: 'assets/audio/vo_uk_ask_bunga_kecil.mp3',
  vo_uk_ask_rumah_besar: 'assets/audio/vo_uk_ask_rumah_besar.mp3',
  vo_uk_ask_pensil_panjang: 'assets/audio/vo_uk_ask_pensil_panjang.mp3',
  vo_uk_ask_pensil_pendek: 'assets/audio/vo_uk_ask_pensil_pendek.mp3',
  vo_uk_ask_ulat_panjang: 'assets/audio/vo_uk_ask_ulat_panjang.mp3',
  vo_uk_ask_ulat_pendek: 'assets/audio/vo_uk_ask_ulat_pendek.mp3',
  vo_uk_ask_kereta_panjang: 'assets/audio/vo_uk_ask_kereta_panjang.mp3',
  vo_uk_ask_bola_paling_besar: 'assets/audio/vo_uk_ask_bola_paling_besar.mp3',
  vo_uk_ask_apel_paling_kecil: 'assets/audio/vo_uk_ask_apel_paling_kecil.mp3',
  vo_uk_ask_bebek_paling_besar: 'assets/audio/vo_uk_ask_bebek_paling_besar.mp3',
  vo_uk_ask_kucing_paling_kecil: 'assets/audio/vo_uk_ask_kucing_paling_kecil.mp3',
  vo_uk_ask_rumah_paling_besar: 'assets/audio/vo_uk_ask_rumah_paling_besar.mp3',
  vo_uk_ask_urut: 'assets/audio/vo_uk_ask_urut.mp3',
  vo_uk_is_bola_besar: 'assets/audio/vo_uk_is_bola_besar.mp3',
  vo_uk_is_bola_sedang: 'assets/audio/vo_uk_is_bola_sedang.mp3',
  vo_uk_is_bola_kecil: 'assets/audio/vo_uk_is_bola_kecil.mp3',
  vo_uk_is_apel_besar: 'assets/audio/vo_uk_is_apel_besar.mp3',
  vo_uk_is_apel_sedang: 'assets/audio/vo_uk_is_apel_sedang.mp3',
  vo_uk_is_apel_kecil: 'assets/audio/vo_uk_is_apel_kecil.mp3',
  vo_uk_is_bebek_besar: 'assets/audio/vo_uk_is_bebek_besar.mp3',
  vo_uk_is_bebek_sedang: 'assets/audio/vo_uk_is_bebek_sedang.mp3',
  vo_uk_is_bebek_kecil: 'assets/audio/vo_uk_is_bebek_kecil.mp3',
  vo_uk_is_bunga_besar: 'assets/audio/vo_uk_is_bunga_besar.mp3',
  vo_uk_is_bunga_sedang: 'assets/audio/vo_uk_is_bunga_sedang.mp3',
  vo_uk_is_bunga_kecil: 'assets/audio/vo_uk_is_bunga_kecil.mp3',
  vo_uk_is_rumah_besar: 'assets/audio/vo_uk_is_rumah_besar.mp3',
  vo_uk_is_rumah_sedang: 'assets/audio/vo_uk_is_rumah_sedang.mp3',
  vo_uk_is_rumah_kecil: 'assets/audio/vo_uk_is_rumah_kecil.mp3',
  vo_uk_is_kucing_besar: 'assets/audio/vo_uk_is_kucing_besar.mp3',
  vo_uk_is_kucing_sedang: 'assets/audio/vo_uk_is_kucing_sedang.mp3',
  vo_uk_is_kucing_kecil: 'assets/audio/vo_uk_is_kucing_kecil.mp3',
  vo_uk_is_pensil_panjang: 'assets/audio/vo_uk_is_pensil_panjang.mp3',
  vo_uk_is_pensil_pendek: 'assets/audio/vo_uk_is_pensil_pendek.mp3',
  vo_uk_is_ulat_panjang: 'assets/audio/vo_uk_is_ulat_panjang.mp3',
  vo_uk_is_ulat_pendek: 'assets/audio/vo_uk_is_ulat_pendek.mp3',
  vo_uk_is_kereta_panjang: 'assets/audio/vo_uk_is_kereta_panjang.mp3',
  vo_uk_is_kereta_pendek: 'assets/audio/vo_uk_is_kereta_pendek.mp3',
  vo_uk_win_besar: 'assets/audio/vo_uk_win_besar.mp3',
  vo_uk_win_kecil: 'assets/audio/vo_uk_win_kecil.mp3',
  vo_uk_win_panjang: 'assets/audio/vo_uk_win_panjang.mp3',
  vo_uk_win_pendek: 'assets/audio/vo_uk_win_pendek.mp3',
  vo_uk_win_paling_besar: 'assets/audio/vo_uk_win_paling_besar.mp3',
  vo_uk_win_paling_kecil: 'assets/audio/vo_uk_win_paling_kecil.mp3',
  vo_uk_step_besar: 'assets/audio/vo_uk_step_besar.mp3',
  vo_uk_step_sedang: 'assets/audio/vo_uk_step_sedang.mp3',
  vo_uk_win_urut: 'assets/audio/vo_uk_win_urut.mp3',
  vo_uk_celebrate: 'assets/audio/vo_uk_celebrate.mp3',
  // TepuQ Ukuran — Penuh & Habis voice lines
  vo_uk_ask_gelas_penuh: 'assets/audio/vo_uk_ask_gelas_penuh.mp3',
  vo_uk_ask_gelas_habis: 'assets/audio/vo_uk_ask_gelas_habis.mp3',
  vo_uk_ask_mangkuk_penuh: 'assets/audio/vo_uk_ask_mangkuk_penuh.mp3',
  vo_uk_ask_mangkuk_habis: 'assets/audio/vo_uk_ask_mangkuk_habis.mp3',
  vo_uk_ask_toples_penuh: 'assets/audio/vo_uk_ask_toples_penuh.mp3',
  vo_uk_ask_toples_habis: 'assets/audio/vo_uk_ask_toples_habis.mp3',
  vo_uk_ask_keranjang_penuh: 'assets/audio/vo_uk_ask_keranjang_penuh.mp3',
  vo_uk_ask_keranjang_habis: 'assets/audio/vo_uk_ask_keranjang_habis.mp3',
  vo_uk_is_gelas_penuh: 'assets/audio/vo_uk_is_gelas_penuh.mp3',
  vo_uk_is_gelas_habis: 'assets/audio/vo_uk_is_gelas_habis.mp3',
  vo_uk_is_gelas_setengah: 'assets/audio/vo_uk_is_gelas_setengah.mp3',
  vo_uk_is_mangkuk_penuh: 'assets/audio/vo_uk_is_mangkuk_penuh.mp3',
  vo_uk_is_mangkuk_habis: 'assets/audio/vo_uk_is_mangkuk_habis.mp3',
  vo_uk_is_mangkuk_setengah: 'assets/audio/vo_uk_is_mangkuk_setengah.mp3',
  vo_uk_is_toples_penuh: 'assets/audio/vo_uk_is_toples_penuh.mp3',
  vo_uk_is_toples_habis: 'assets/audio/vo_uk_is_toples_habis.mp3',
  vo_uk_is_keranjang_penuh: 'assets/audio/vo_uk_is_keranjang_penuh.mp3',
  vo_uk_is_keranjang_habis: 'assets/audio/vo_uk_is_keranjang_habis.mp3',
  vo_uk_win_penuh: 'assets/audio/vo_uk_win_penuh.mp3',
  vo_uk_win_habis: 'assets/audio/vo_uk_win_habis.mp3',
  // TariQ Makan voice lines
  vo_makan_ask_2_apel_merah: 'assets/audio/vo_makan_ask_2_apel_merah.mp3',
  vo_makan_ask_3_pisang_kuning: 'assets/audio/vo_makan_ask_3_pisang_kuning.mp3',
  vo_makan_ask_2_jeruk_oranye: 'assets/audio/vo_makan_ask_2_jeruk_oranye.mp3',
  vo_makan_ask_3_apel_merah: 'assets/audio/vo_makan_ask_3_apel_merah.mp3',
  vo_makan_ask_3_apel_hijau: 'assets/audio/vo_makan_ask_3_apel_hijau.mp3',
  vo_makan_ask_4_pisang_kuning: 'assets/audio/vo_makan_ask_4_pisang_kuning.mp3',
  vo_makan_ask_4_jeruk_oranye: 'assets/audio/vo_makan_ask_4_jeruk_oranye.mp3',
  vo_makan_ask_4_anggur_ungu: 'assets/audio/vo_makan_ask_4_anggur_ungu.mp3',
  vo_makan_ask_5_apel_merah: 'assets/audio/vo_makan_ask_5_apel_merah.mp3',
  vo_makan_ask_5_anggur_ungu: 'assets/audio/vo_makan_ask_5_anggur_ungu.mp3',
  vo_makan_is_apel_merah: 'assets/audio/vo_makan_is_apel_merah.mp3',
  vo_makan_is_pisang_kuning: 'assets/audio/vo_makan_is_pisang_kuning.mp3',
  vo_makan_is_jeruk_oranye: 'assets/audio/vo_makan_is_jeruk_oranye.mp3',
  vo_makan_is_apel_hijau: 'assets/audio/vo_makan_is_apel_hijau.mp3',
  vo_makan_is_anggur_ungu: 'assets/audio/vo_makan_is_anggur_ungu.mp3',
  vo_makan_win_2_apel_merah: 'assets/audio/vo_makan_win_2_apel_merah.mp3',
  vo_makan_win_3_pisang_kuning: 'assets/audio/vo_makan_win_3_pisang_kuning.mp3',
  vo_makan_win_2_jeruk_oranye: 'assets/audio/vo_makan_win_2_jeruk_oranye.mp3',
  vo_makan_win_3_apel_merah: 'assets/audio/vo_makan_win_3_apel_merah.mp3',
  vo_makan_win_3_apel_hijau: 'assets/audio/vo_makan_win_3_apel_hijau.mp3',
  vo_makan_win_4_pisang_kuning: 'assets/audio/vo_makan_win_4_pisang_kuning.mp3',
  vo_makan_win_4_jeruk_oranye: 'assets/audio/vo_makan_win_4_jeruk_oranye.mp3',
  vo_makan_win_4_anggur_ungu: 'assets/audio/vo_makan_win_4_anggur_ungu.mp3',
  vo_makan_win_5_apel_merah: 'assets/audio/vo_makan_win_5_apel_merah.mp3',
  vo_makan_win_5_anggur_ungu: 'assets/audio/vo_makan_win_5_anggur_ungu.mp3',
  vo_makan_celebrate: 'assets/audio/vo_makan_celebrate.mp3',
  // TariQ Bereskan voice lines
  vo_beres_intro: 'assets/audio/vo_beres_intro.mp3',
  vo_beres_celebrate: 'assets/audio/vo_beres_celebrate.mp3',
  vo_beres_win_bola: 'assets/audio/vo_beres_win_bola.mp3',
  vo_beres_win_boneka: 'assets/audio/vo_beres_win_boneka.mp3',
  vo_beres_win_balok: 'assets/audio/vo_beres_win_balok.mp3',
  vo_beres_win_mobil: 'assets/audio/vo_beres_win_mobil.mp3',
  vo_beres_win_apel: 'assets/audio/vo_beres_win_apel.mp3',
  vo_beres_win_pisang: 'assets/audio/vo_beres_win_pisang.mp3',
  vo_beres_win_jeruk: 'assets/audio/vo_beres_win_jeruk.mp3',
  vo_beres_win_semangka: 'assets/audio/vo_beres_win_semangka.mp3',
  vo_beres_win_baju: 'assets/audio/vo_beres_win_baju.mp3',
  vo_beres_win_celana: 'assets/audio/vo_beres_win_celana.mp3',
  vo_beres_win_topi: 'assets/audio/vo_beres_win_topi.mp3',
  vo_beres_win_kaus_kaki: 'assets/audio/vo_beres_win_kaus_kaki.mp3',
  vo_beres_is_bola: 'assets/audio/vo_beres_is_bola.mp3',
  vo_beres_is_boneka: 'assets/audio/vo_beres_is_boneka.mp3',
  vo_beres_is_balok: 'assets/audio/vo_beres_is_balok.mp3',
  vo_beres_is_mobil: 'assets/audio/vo_beres_is_mobil.mp3',
  vo_beres_is_apel: 'assets/audio/vo_beres_is_apel.mp3',
  vo_beres_is_pisang: 'assets/audio/vo_beres_is_pisang.mp3',
  vo_beres_is_jeruk: 'assets/audio/vo_beres_is_jeruk.mp3',
  vo_beres_is_semangka: 'assets/audio/vo_beres_is_semangka.mp3',
  vo_beres_is_baju: 'assets/audio/vo_beres_is_baju.mp3',
  vo_beres_is_celana: 'assets/audio/vo_beres_is_celana.mp3',
  vo_beres_is_topi: 'assets/audio/vo_beres_is_topi.mp3',
  vo_beres_is_kaus_kaki: 'assets/audio/vo_beres_is_kaus_kaki.mp3',
  // TariQ Bayangan voice lines
  vo_bayangan_intro: 'assets/audio/vo_bayangan_intro.mp3',
  vo_bayangan_win_pesawat: 'assets/audio/vo_bayangan_win_pesawat.mp3',
  vo_bayangan_name_pesawat: 'assets/audio/vo_bayangan_name_pesawat.mp3',
  vo_bayangan_win_kapal: 'assets/audio/vo_bayangan_win_kapal.mp3',
  vo_bayangan_name_kapal: 'assets/audio/vo_bayangan_name_kapal.mp3',
  vo_bayangan_celebrate: 'assets/audio/vo_bayangan_celebrate.mp3',
  // TepuQ Rutinitas voice lines
  vo_rut_cuci_1: 'assets/audio/vo_rut_cuci_1.mp3',
  vo_rut_cuci_2: 'assets/audio/vo_rut_cuci_2.mp3',
  vo_rut_cuci_3: 'assets/audio/vo_rut_cuci_3.mp3',
  vo_rut_cuci_win: 'assets/audio/vo_rut_cuci_win.mp3',
  vo_rut_gigi_1: 'assets/audio/vo_rut_gigi_1.mp3',
  vo_rut_gigi_2: 'assets/audio/vo_rut_gigi_2.mp3',
  vo_rut_gigi_3: 'assets/audio/vo_rut_gigi_3.mp3',
  vo_rut_gigi_win: 'assets/audio/vo_rut_gigi_win.mp3',
  vo_rut_tidur_1: 'assets/audio/vo_rut_tidur_1.mp3',
  vo_rut_tidur_2: 'assets/audio/vo_rut_tidur_2.mp3',
  vo_rut_tidur_3: 'assets/audio/vo_rut_tidur_3.mp3',
  vo_rut_tidur_win: 'assets/audio/vo_rut_tidur_win.mp3',
  vo_rut_celebrate: 'assets/audio/vo_rut_celebrate.mp3',
  // TepuQ Umpet voice lines
  vo_umpet_ask_kucing: 'assets/audio/vo_umpet_ask_kucing.mp3',
  vo_umpet_ask_anjing: 'assets/audio/vo_umpet_ask_anjing.mp3',
  vo_umpet_ask_bebek: 'assets/audio/vo_umpet_ask_bebek.mp3',
  vo_umpet_ask_sapi: 'assets/audio/vo_umpet_ask_sapi.mp3',
  vo_umpet_ask_kelinci: 'assets/audio/vo_umpet_ask_kelinci.mp3',
  vo_umpet_ask_rusa: 'assets/audio/vo_umpet_ask_rusa.mp3',
  vo_umpet_win_kucing: 'assets/audio/vo_umpet_win_kucing.mp3',
  vo_umpet_win_anjing: 'assets/audio/vo_umpet_win_anjing.mp3',
  vo_umpet_win_bebek: 'assets/audio/vo_umpet_win_bebek.mp3',
  vo_umpet_win_sapi: 'assets/audio/vo_umpet_win_sapi.mp3',
  vo_umpet_win_kelinci: 'assets/audio/vo_umpet_win_kelinci.mp3',
  vo_umpet_win_rusa: 'assets/audio/vo_umpet_win_rusa.mp3',
  vo_umpet_kosong: 'assets/audio/vo_umpet_kosong.mp3',
  vo_umpet_celebrate: 'assets/audio/vo_umpet_celebrate.mp3',
  vo_umpet_choose_mode: 'assets/audio/vo_umpet_choose_mode.mp3',
  vo_trophy_open: 'assets/audio/vo_trophy_open.mp3',
  // TariQ Hibur voice lines
  vo_hibur_sit_balon_expr: 'assets/audio/vo_hibur_sit_balon_expr.mp3',
  vo_hibur_sit_hadiah_expr: 'assets/audio/vo_hibur_sit_hadiah_expr.mp3',
  vo_hibur_sit_petir_expr: 'assets/audio/vo_hibur_sit_petir_expr.mp3',
  vo_hibur_sit_balok_expr: 'assets/audio/vo_hibur_sit_balok_expr.mp3',
  vo_hibur_sit_hujan_expr: 'assets/audio/vo_hibur_sit_hujan_expr.mp3',
  vo_hibur_sit_balon_drag: 'assets/audio/vo_hibur_sit_balon_drag.mp3',
  vo_hibur_sit_petir_drag: 'assets/audio/vo_hibur_sit_petir_drag.mp3',
  vo_hibur_sit_hujan_drag: 'assets/audio/vo_hibur_sit_hujan_drag.mp3',
  vo_hibur_sit_balok_drag: 'assets/audio/vo_hibur_sit_balok_drag.mp3',
  vo_hibur_terima_kasih: 'assets/audio/vo_hibur_terima_kasih.mp3',
  vo_hibur_item_balon: 'assets/audio/vo_hibur_item_balon.mp3',
  vo_hibur_item_selimut: 'assets/audio/vo_hibur_item_selimut.mp3',
  vo_hibur_item_senter: 'assets/audio/vo_hibur_item_senter.mp3',
  vo_hibur_item_boneka: 'assets/audio/vo_hibur_item_boneka.mp3',
  vo_hibur_item_hadiah: 'assets/audio/vo_hibur_item_hadiah.mp3',
  vo_hibur_celebrate: 'assets/audio/vo_hibur_celebrate.mp3',
  // TepuQ Sopan voice lines
  vo_sopan_sit_tolong: 'assets/audio/vo_sopan_sit_tolong.mp3',
  vo_sopan_sit_lapar: 'assets/audio/vo_sopan_sit_lapar.mp3',
  vo_sopan_sit_haus: 'assets/audio/vo_sopan_sit_haus.mp3',
  vo_sopan_sit_pinjam: 'assets/audio/vo_sopan_sit_pinjam.mp3',
  vo_sopan_sit_salam: 'assets/audio/vo_sopan_sit_salam.mp3',
  vo_sopan_sit_toilet: 'assets/audio/vo_sopan_sit_toilet.mp3',
  vo_sopan_sit_terima_kasih: 'assets/audio/vo_sopan_sit_terima_kasih.mp3',
  vo_sopan_sit_maaf: 'assets/audio/vo_sopan_sit_maaf.mp3',
  vo_sopan_win_tolong: 'assets/audio/vo_sopan_win_tolong.mp3',
  vo_sopan_win_lapar: 'assets/audio/vo_sopan_win_lapar.mp3',
  vo_sopan_win_haus: 'assets/audio/vo_sopan_win_haus.mp3',
  vo_sopan_win_pinjam: 'assets/audio/vo_sopan_win_pinjam.mp3',
  vo_sopan_win_salam: 'assets/audio/vo_sopan_win_salam.mp3',
  vo_sopan_win_toilet: 'assets/audio/vo_sopan_win_toilet.mp3',
  vo_sopan_win_terima_kasih: 'assets/audio/vo_sopan_win_terima_kasih.mp3',
  vo_sopan_win_maaf: 'assets/audio/vo_sopan_win_maaf.mp3',
  vo_sopan_fb_rebut: 'assets/audio/vo_sopan_fb_rebut.mp3',
  vo_sopan_fb_menangis: 'assets/audio/vo_sopan_fb_menangis.mp3',
  vo_sopan_fb_diam: 'assets/audio/vo_sopan_fb_diam.mp3',
  vo_sopan_fb_salah_makan: 'assets/audio/vo_sopan_fb_salah_makan.mp3',
  vo_sopan_fb_salah_minum: 'assets/audio/vo_sopan_fb_salah_minum.mp3',
  vo_sopan_fb_salah_lain: 'assets/audio/vo_sopan_fb_salah_lain.mp3',
  vo_sopan_celebrate: 'assets/audio/vo_sopan_celebrate.mp3',
  // Buku Cerita Tarsi voice lines
  vo_cerita_choose: 'assets/audio/vo_cerita_choose.mp3',
  vo_cerita_celebrate: 'assets/audio/vo_cerita_celebrate.mp3',
  vo_cerita1_title: 'assets/audio/vo_cerita1_title.mp3',
  vo_cerita1_p1: 'assets/audio/vo_cerita1_p1.mp3',
  vo_cerita1_p1_act: 'assets/audio/vo_cerita1_p1_act.mp3',
  vo_cerita1_p2: 'assets/audio/vo_cerita1_p2.mp3',
  vo_cerita1_p2_act: 'assets/audio/vo_cerita1_p2_act.mp3',
  vo_cerita1_p3: 'assets/audio/vo_cerita1_p3.mp3',
  vo_cerita1_p3_act: 'assets/audio/vo_cerita1_p3_act.mp3',
  vo_cerita1_p4: 'assets/audio/vo_cerita1_p4.mp3',
  vo_cerita1_p4_act: 'assets/audio/vo_cerita1_p4_act.mp3',
  vo_cerita1_p5: 'assets/audio/vo_cerita1_p5.mp3',
  vo_cerita2_title: 'assets/audio/vo_cerita2_title.mp3',
  vo_cerita2_p1: 'assets/audio/vo_cerita2_p1.mp3',
  vo_cerita2_p1_act: 'assets/audio/vo_cerita2_p1_act.mp3',
  vo_cerita2_p2: 'assets/audio/vo_cerita2_p2.mp3',
  vo_cerita2_p2_act: 'assets/audio/vo_cerita2_p2_act.mp3',
  vo_cerita2_p3: 'assets/audio/vo_cerita2_p3.mp3',
  vo_cerita2_p3_act: 'assets/audio/vo_cerita2_p3_act.mp3',
  vo_cerita2_p4: 'assets/audio/vo_cerita2_p4.mp3',
  vo_cerita2_p4_act: 'assets/audio/vo_cerita2_p4_act.mp3',
  vo_cerita2_p5: 'assets/audio/vo_cerita2_p5.mp3',
  vo_cerita3_title: 'assets/audio/vo_cerita3_title.mp3',
  vo_cerita3_p1: 'assets/audio/vo_cerita3_p1.mp3',
  vo_cerita3_p1_act: 'assets/audio/vo_cerita3_p1_act.mp3',
  vo_cerita3_p2: 'assets/audio/vo_cerita3_p2.mp3',
  vo_cerita3_p2_act: 'assets/audio/vo_cerita3_p2_act.mp3',
  vo_cerita3_p3: 'assets/audio/vo_cerita3_p3.mp3',
  vo_cerita3_p3_act: 'assets/audio/vo_cerita3_p3_act.mp3',
  vo_cerita3_p4: 'assets/audio/vo_cerita3_p4.mp3',
  vo_cerita3_p4_act: 'assets/audio/vo_cerita3_p4_act.mp3',
  vo_cerita3_p5: 'assets/audio/vo_cerita3_p5.mp3',
  vo_cerita3_p5_act: 'assets/audio/vo_cerita3_p5_act.mp3',
  vo_cerita4_title: 'assets/audio/vo_cerita4_title.mp3',
  vo_cerita4_p1: 'assets/audio/vo_cerita4_p1.mp3',
  vo_cerita4_p1_act: 'assets/audio/vo_cerita4_p1_act.mp3',
  vo_cerita4_p2: 'assets/audio/vo_cerita4_p2.mp3',
  vo_cerita4_p2_act: 'assets/audio/vo_cerita4_p2_act.mp3',
  vo_cerita4_p3: 'assets/audio/vo_cerita4_p3.mp3',
  vo_cerita4_p3_act: 'assets/audio/vo_cerita4_p3_act.mp3',
  vo_cerita4_p4: 'assets/audio/vo_cerita4_p4.mp3',
  vo_cerita4_p4_act: 'assets/audio/vo_cerita4_p4_act.mp3',
  vo_cerita4_p5: 'assets/audio/vo_cerita4_p5.mp3',
  vo_cerita4_p5_act: 'assets/audio/vo_cerita4_p5_act.mp3',
  vo_cerita5_title: 'assets/audio/vo_cerita5_title.mp3',
  vo_cerita5_p1: 'assets/audio/vo_cerita5_p1.mp3',
  vo_cerita5_p1_act: 'assets/audio/vo_cerita5_p1_act.mp3',
  vo_cerita5_p2: 'assets/audio/vo_cerita5_p2.mp3',
  vo_cerita5_p2_act: 'assets/audio/vo_cerita5_p2_act.mp3',
  vo_cerita5_p3: 'assets/audio/vo_cerita5_p3.mp3',
  vo_cerita5_p3_act: 'assets/audio/vo_cerita5_p3_act.mp3',
  vo_cerita5_p4: 'assets/audio/vo_cerita5_p4.mp3',
  vo_cerita5_p4_act: 'assets/audio/vo_cerita5_p4_act.mp3',
  vo_cerita5_p5: 'assets/audio/vo_cerita5_p5.mp3',
  vo_cerita5_p5_act: 'assets/audio/vo_cerita5_p5_act.mp3',
  vo_cerita6_title: 'assets/audio/vo_cerita6_title.mp3',
  vo_cerita6_p1: 'assets/audio/vo_cerita6_p1.mp3',
  vo_cerita6_p1_act: 'assets/audio/vo_cerita6_p1_act.mp3',
  vo_cerita6_p2: 'assets/audio/vo_cerita6_p2.mp3',
  vo_cerita6_p2_act: 'assets/audio/vo_cerita6_p2_act.mp3',
  vo_cerita6_p3: 'assets/audio/vo_cerita6_p3.mp3',
  vo_cerita6_p3_act: 'assets/audio/vo_cerita6_p3_act.mp3',
  vo_cerita6_p4: 'assets/audio/vo_cerita6_p4.mp3',
  vo_cerita6_p4_act: 'assets/audio/vo_cerita6_p4_act.mp3',
  vo_cerita6_p5: 'assets/audio/vo_cerita6_p5.mp3',
  vo_cerita6_p5_act: 'assets/audio/vo_cerita6_p5_act.mp3',
  vo_cerita7_title: 'assets/audio/vo_cerita7_title.mp3',
  vo_cerita7_p1: 'assets/audio/vo_cerita7_p1.mp3',
  vo_cerita7_p1_act: 'assets/audio/vo_cerita7_p1_act.mp3',
  vo_cerita7_p2: 'assets/audio/vo_cerita7_p2.mp3',
  vo_cerita7_p2_act: 'assets/audio/vo_cerita7_p2_act.mp3',
  vo_cerita7_p3: 'assets/audio/vo_cerita7_p3.mp3',
  vo_cerita7_p3_act: 'assets/audio/vo_cerita7_p3_act.mp3',
  vo_cerita7_p4: 'assets/audio/vo_cerita7_p4.mp3',
  vo_cerita7_p4_act: 'assets/audio/vo_cerita7_p4_act.mp3',
  vo_cerita7_p5: 'assets/audio/vo_cerita7_p5.mp3',
  vo_cerita7_p5_act: 'assets/audio/vo_cerita7_p5_act.mp3',
  // TepuQ Stempel voice lines
  vo_stempel_intro: 'assets/audio/vo_stempel_intro.mp3',
  vo_stempel_taman: 'assets/audio/vo_stempel_taman.mp3',
  vo_stempel_pantai: 'assets/audio/vo_stempel_pantai.mp3',
  vo_stempel_angkasa: 'assets/audio/vo_stempel_angkasa.mp3',
};

const INDONESIAN_DIGIT_WORDS: Record<string, string> = {
  '0': 'nol',
  '1': 'satu',
  '2': 'dua',
  '3': 'tiga',
  '4': 'empat',
  '5': 'lima',
  '6': 'enam',
  '7': 'tujuh',
  '8': 'delapan',
  '9': 'sembilan',
  '10': 'sepuluh',
};

function normalizeIndonesianSpeechText(text: string): string {
  return text.replace(/\b(10|[0-9])\b/g, (match) => INDONESIAN_DIGIT_WORDS[match] ?? match);
}

function findIndonesianVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices?.() || [];
  if (voices.length === 0) return null;

  // Prefer exact id-ID Indonesian locale first
  const exact = voices.find((v) => {
    const lang = (v.lang || '').toLowerCase().replace('_', '-');
    return lang === 'id-id' || lang === 'in-id';
  });
  if (exact) return exact;

  // Then any Indonesian language prefix (id, in) or voice explicitly named Indonesia/Bahasa
  const loose = voices.find((v) => {
    const lang = (v.lang || '').toLowerCase().replace('_', '-');
    const name = (v.name || '').toLowerCase();
    return (
      lang === 'id' ||
      lang.startsWith('id-') ||
      lang === 'in' ||
      lang.startsWith('in-') ||
      name.includes('indonesia')
    );
  });
  return loose ?? null;
}

interface QueuedVoiceItem {
  key: string;
  fallbackText?: string;
  useSpeechForName: boolean;
}

export class GameAudio {
  private audio: AudioManager;
  private voiceBuffers = new Map<string, AudioBuffer>();
  private voiceLoadPromises = new Map<string, Promise<AudioBuffer | null>>();
  private currentVoiceSource: AudioBufferSourceNode | null = null;
  private currentHtmlAudio: HTMLAudioElement | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private voiceQueue: QueuedVoiceItem[] = [];
  private isVoicePlaying = false;
  private currentVoiceKey: string | null = null;
  private playbackToken = 0;
  private fallbackTimerId: ReturnType<typeof setTimeout> | null = null;
  private nextQueueTimerId: ReturnType<typeof setTimeout> | null = null;
  private simRemainingSec = 0;
  private loadingPromise: Promise<void> | null = null;
  private bgmUnlocked = false;
  private bgmContext: 'menu' | ActiveGame = 'menu';
  private desiredBgmTrack: BgmTrackId = 'bgm_menu';
  private currentBgmTrack: BgmTrackId | null = null;
  private baseBgmVolume = 0.27;
  private modeDuckFactor = 1.0;
  private musikBeatActive = false;
  private voiceDuckActive = false;
  private voiceDuckReleaseTimerId: ReturnType<typeof setTimeout> | null = null;
  private monophonicSfxBuffers = new Map<string, AudioBuffer>();
  private monophonicSfxLoadPromises = new Map<string, Promise<AudioBuffer | null>>();
  private currentAnimalSfxSource: AudioBufferSourceNode | null = null;
  private currentAnimalSfxGain: GainNode | null = null;
  private lastAnimalSfxAtMs = 0;
  private lastAnimalSfxKey: string | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: this.baseBgmVolume,
      sfxVolume: 0.9,
      muteStorageKey: 'tadika_pagi_ceria_mute',
      defaultSfxMinGapMs: 40,
    });
    // Prime browser speechSynthesis voice list only when device speech is enabled
    if (getDeviceSpeechEnabled() && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.getVoices?.();
      } catch {
        // ignore
      }
    }
  }

  public syncDeviceSpeech(enabled: boolean): void {
    if (enabled) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.getVoices?.();
        } catch {
          // ignore
        }
      }
    } else if (this.currentUtterance) {
      this.stopVoice();
    }
  }

  public unlockAndStart(): void {
    this.audio.unlock();
    this.bgmUnlocked = true;
    if (!this.loadingPromise) {
      this.loadingPromise = this.preloadAll();
    }
    // Prioritise menu welcome and greeting voices immediately so Tarsi greets right away
    this.preloadVoiceKeys([
      'vo_menu_welcome',
      'vo_menu_tarsi_hi',
      'vo_menu_greet_1',
      'vo_menu_greet_2',
      'vo_menu_greet_3',
      'vo_menu_greet_4',
    ]);
    this.loadingPromise.then(() => {
      if (this.currentBgmTrack !== this.desiredBgmTrack) {
        this.startDesiredBgm(650);
      }
    });
  }

  public getActiveBgmTrack(): BgmTrackId {
    return this.desiredBgmTrack;
  }

  /**
   * Switches background music smoothly to match the active screen or mini-game category.
   * Safe to call before unlock; remembers the desired track and crossfades once unlocked.
   */
  public setBgmForContext(context: 'menu' | ActiveGame, fadeMs = 650): void {
    this.bgmContext = context;
    const nextTrack = getBgmTrackForContext(context);
    this.desiredBgmTrack = nextTrack;

    // Balance BGM energy per context so voices and instrument play remain crystal clear
    if (context === 'tidur') {
      this.modeDuckFactor = 0;
      this.musikBeatActive = false;
    } else if (context === 'menu') {
      this.modeDuckFactor = 1.0;
      this.musikBeatActive = false;
    } else if (context === 'musik') {
      this.modeDuckFactor = 0.14;
    } else if (context === 'suara') {
      this.modeDuckFactor = 0.64;
      this.musikBeatActive = false;
    } else {
      this.modeDuckFactor = 0.84;
      this.musikBeatActive = false;
    }

    this.applyEffectiveBgmVolume(0.32);

    if (this.bgmUnlocked && this.currentBgmTrack !== nextTrack) {
      this.startDesiredBgm(fadeMs);
    }
  }

  private startDesiredBgm(fadeMs: number): void {
    const track = BGM_TRACKS[this.desiredBgmTrack];
    this.currentBgmTrack = track.id;
    this.audio.playBgm(track.id, {
      loop: true,
      volume: track.trackVolume,
      fadeMs,
    });
    this.applyEffectiveBgmVolume(0.18);
  }

  private computeTargetBgmVolume(): number {
    if (this.bgmContext === 'musik' && this.musikBeatActive) {
      return 0;
    }
    const voiceMultiplier = this.voiceDuckActive ? 0.34 : 1.0;
    return Math.max(0, Math.min(1, this.baseBgmVolume * this.modeDuckFactor * voiceMultiplier));
  }

  private applyEffectiveBgmVolume(rampSec: number): void {
    const target = this.computeTargetBgmVolume();
    const ctx = this.audio.context;
    const bgmGain = this.audio.bgmGain;

    if (ctx && bgmGain && ctx.state === 'running' && bgmGain.gain.linearRampToValueAtTime) {
      const now = ctx.currentTime;
      const current = bgmGain.gain.value;
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setValueAtTime(current, now);
      if (rampSec > 0.005) {
        bgmGain.gain.linearRampToValueAtTime(target, now + rampSec);
      } else {
        bgmGain.gain.setValueAtTime(target, now);
      }
      return;
    }

    this.audio.setBgmVolume(target);
  }

  private setVoiceDucking(active: boolean): void {
    if (this.voiceDuckReleaseTimerId !== null) {
      clearTimeout(this.voiceDuckReleaseTimerId);
      this.voiceDuckReleaseTimerId = null;
    }
    if (active) {
      if (!this.voiceDuckActive) {
        this.voiceDuckActive = true;
        this.applyEffectiveBgmVolume(0.08);
      }
      return;
    }
    if (this.voiceDuckActive) {
      // Gentle delay before swelling BGM back up so queued voice lines don't pump the music
      this.voiceDuckReleaseTimerId = setTimeout(() => {
        this.voiceDuckReleaseTimerId = null;
        if (!this.isVoicePlaying && this.voiceQueue.length === 0) {
          this.voiceDuckActive = false;
          this.applyEffectiveBgmVolume(0.35);
        }
      }, 160);
    }
  }

  private loadVoiceKey(key: string): Promise<AudioBuffer | null> {
    const existing = this.voiceBuffers.get(key);
    if (existing) return Promise.resolve(existing);

    const inflight = this.voiceLoadPromises.get(key);
    if (inflight) return inflight;

    const url = VOICE_MANIFEST[key];
    const ctx = this.audio.context;
    if (!url || !ctx) return Promise.resolve(null);

    const promise = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(buf);
        this.voiceBuffers.set(key, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.voiceLoadPromises.delete(key);
      }
    })();

    this.voiceLoadPromises.set(key, promise);
    return promise;
  }

  public preloadVoiceKeys(keys: string[]): void {
    if (!this.audio.context) return;
    for (const key of keys) {
      if (VOICE_MANIFEST[key] && !this.voiceBuffers.has(key)) {
        void this.loadVoiceKey(key);
      }
    }
  }

  private async preloadAll(): Promise<void> {
    const primaryLoad = this.audio.load(AUDIO_MANIFEST);
    // Register & warm up secondary BGM tracks immediately (non-blocking) so
    // launching straight into any mini-game awaits the in-flight load cleanly.
    void this.audio.load(BGM_SECONDARY_MANIFEST);
    await primaryLoad;
    if (!this.audio.context) return;

    // Preload voice clips in small batches so active mode audio is never starved
    const keys = Object.keys(VOICE_MANIFEST);
    const batchSize = 4;
    void (async () => {
      for (let i = 0; i < keys.length; i += batchSize) {
        const slice = keys.slice(i, i + batchSize);
        await Promise.all(slice.map((key) => this.loadVoiceKey(key)));
      }
    })();
  }

  public playSfx(
    key: 'sfx_pickup' | 'sfx_snap' | 'sfx_wobble' | 'sfx_star' | 'sfx_fanfare' | 'sfx_click',
    opts?: { volume?: number; rate?: number; jitter?: number }
  ): void {
    this.audio.playSfx(key, opts);
  }

  public playSoundEffect(
    key: string,
    opts?: { volume?: number; rate?: number; jitter?: number }
  ): void {
    const url = AUDIO_MANIFEST[key];
    if (!this.loadingPromise && url) {
      // Audio manifest has not been preloaded yet; skip safely rather than requesting raw key as URL
      return;
    }
    this.audio.playSfx(key, opts);
  }

  private loadMonophonicSfxKey(key: string): Promise<AudioBuffer | null> {
    const existing = this.monophonicSfxBuffers.get(key);
    if (existing) return Promise.resolve(existing);

    const inflight = this.monophonicSfxLoadPromises.get(key);
    if (inflight) return inflight;

    const url = AUDIO_MANIFEST[key];
    const ctx = this.audio.context;
    if (!url || !ctx) return Promise.resolve(null);

    const promise = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(buf);
        this.monophonicSfxBuffers.set(key, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.monophonicSfxLoadPromises.delete(key);
      }
    })();

    this.monophonicSfxLoadPromises.set(key, promise);
    return promise;
  }

  public preloadMonophonicSfxKeys(keys: string[]): void {
    if (!this.audio.context) return;
    for (const key of keys) {
      if (AUDIO_MANIFEST[key] && !this.monophonicSfxBuffers.has(key)) {
        void this.loadMonophonicSfxKey(key);
      }
    }
  }

  public stopAnimalStampSfx(fadeSec = 0.025): void {
    const src = this.currentAnimalSfxSource;
    const gain = this.currentAnimalSfxGain;
    this.currentAnimalSfxSource = null;
    this.currentAnimalSfxGain = null;
    if (!src) return;

    const ctx = this.audio.context;
    try {
      src.onended = null;
      if (ctx && gain && ctx.state === 'running' && fadeSec > 0.004) {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
        src.stop(now + fadeSec + 0.006);
      } else {
        src.stop();
        src.disconnect();
      }
    } catch {
      // ignore if already stopped
    }
  }

  /**
   * Plays an animal stamp sound monophonically on the SFX bus with rapid-tap throttling
   * and smooth fade-out of any previous animal stamp sound so toddler rapid taps never
   * stack harshly.
   */
  public playAnimalStampSfx(
    key: string,
    opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }
  ): boolean {
    if (this.audio.isMuted()) return false;
    const url = AUDIO_MANIFEST[key];
    if (!url) return false;

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const sameKey = this.lastAnimalSfxKey === key;
    const minGap = sameKey ? (opts?.minGapMs ?? 160) : Math.min(85, opts?.minGapMs ?? 85);
    if (nowMs - this.lastAnimalSfxAtMs < minGap) {
      return false;
    }

    this.lastAnimalSfxAtMs = nowMs;
    this.lastAnimalSfxKey = key;

    const volume = opts?.volume ?? 0.92;
    const baseRate = opts?.rate ?? 1.0;
    const jitter = opts?.jitter ?? 0.04;
    const rate =
      jitter > 0 ? baseRate * (1 + (Math.random() * 2 - 1) * jitter) : baseRate;

    const nodes = this.getWebAudioNodes();
    const buffer = this.monophonicSfxBuffers.get(key);
    if (nodes && buffer) {
      this.stopAnimalStampSfx(0.025);
      try {
        const { context: ctx, sfxGain } = nodes;
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = buffer;
        src.playbackRate.value = Math.max(0.75, Math.min(1.3, rate));

        const now = ctx.currentTime;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(Math.max(0.01, volume), now + 0.008);

        src.connect(gain);
        gain.connect(sfxGain);

        this.currentAnimalSfxSource = src;
        this.currentAnimalSfxGain = gain;
        src.onended = () => {
          if (this.currentAnimalSfxSource === src) {
            this.currentAnimalSfxSource = null;
            this.currentAnimalSfxGain = null;
          }
          try {
            src.disconnect();
            gain.disconnect();
          } catch {
            // ignore
          }
        };
        src.start(now);
        return true;
      } catch {
        this.currentAnimalSfxSource = null;
        this.currentAnimalSfxGain = null;
      }
    }

    // Buffer not yet decoded: trigger async decode for subsequent taps and fall back cleanly
    void this.loadMonophonicSfxKey(key);
    this.stopAnimalStampSfx(0.02);
    this.playSoundEffect(key, { volume, rate: baseRate, jitter });
    return true;
  }

  public getWebAudioNodes(): { context: AudioContext; sfxGain: GainNode } | null {
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain || ctx.state === 'closed') return null;
    if (ctx.state !== 'running') {
      void ctx.resume().catch(() => {});
    }
    return { context: ctx, sfxGain };
  }

  /**
   * Playful soft rattle tick while the gift box wiggles right before popping open.
   */
  public playGiftShakeTick(): void {
    if (this.audio.isMuted()) return;
    this.audio.unlock();
    const nodes = this.getWebAudioNodes();
    if (!nodes) return;
    const { context: ctx, sfxGain } = nodes;
    const now = ctx.currentTime;

    const freqs = [880, 1174.66];
    freqs.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, start + 0.055);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.075);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(start);
      osc.stop(start + 0.085);
    });
  }

  /**
   * Festive, sparkling Web Audio API sound effect synced with the gift-box lid pop
   * and new sticker reveal: cork pop + warm chime chord + ascending twinkle arpeggio.
   */
  public playGiftOpenSparkle(): void {
    if (this.audio.isMuted()) return;
    this.audio.unlock();
    const nodes = this.getWebAudioNodes();
    if (!nodes) return;
    const { context: ctx, sfxGain } = nodes;
    const now = ctx.currentTime;

    // 1. Cheerful lid pop (rising sine sweep)
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(260, now);
    popOsc.frequency.exponentialRampToValueAtTime(760, now + 0.075);
    popGain.gain.setValueAtTime(0.0001, now);
    popGain.gain.linearRampToValueAtTime(0.24, now + 0.01);
    popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    popOsc.connect(popGain);
    popGain.connect(sfxGain);
    popOsc.start(now);
    popOsc.stop(now + 0.12);

    // 2. Warm festive major-9th bell shimmer chord
    const chordFreqs = [523.25, 659.25, 783.99, 987.77]; // C5, E5, G5, B5
    for (const freq of chordFreqs) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.045);
      gain.gain.setValueAtTime(0.0001, now + 0.045);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.075);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(now + 0.045);
      osc.stop(now + 0.82);
    }

    // 3. Sparkling ascending celesta/glockenspiel arpeggio
    const arpFreqs = [1046.5, 1318.51, 1567.98, 1975.53, 2093.0, 2349.32, 2637.02, 3135.96];
    arpFreqs.forEach((freq, i) => {
      const start = now + 0.055 + i * 0.052;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const overtoneGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, start);

      const peak = 0.115 - i * 0.006;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(Math.max(0.05, peak), start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);

      overtoneGain.gain.setValueAtTime(0.0001, start);
      overtoneGain.gain.linearRampToValueAtTime(Math.max(0.015, peak * 0.28), start + 0.006);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      gain.connect(sfxGain);
      overtoneGain.connect(sfxGain);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + 0.38);
      overtone.stop(start + 0.2);
    });

    // 4. Delicate fairy-dust high twinkles trailing off
    const twinkleFreqs = [2637.02, 3520.0, 3135.96, 4186.01];
    twinkleFreqs.forEach((freq, i) => {
      const start = now + 0.48 + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  /**
   * Cute descending chime + soft lid-shut bloop when closing the gift box.
   */
  public playGiftClosePop(): void {
    if (this.audio.isMuted()) return;
    this.audio.unlock();
    const nodes = this.getWebAudioNodes();
    if (!nodes) return;
    const { context: ctx, sfxGain } = nodes;
    const now = ctx.currentTime;

    // Gentle descending 3-note tuck
    const notes = [783.99, 659.25, 523.25]; // G5, E5, C5
    notes.forEach((freq, i) => {
      const start = now + i * 0.052;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(start);
      osc.stop(start + 0.18);
    });

    // Soft lid-shut bloop
    const bloop = ctx.createOscillator();
    const bloopGain = ctx.createGain();
    bloop.type = 'sine';
    bloop.frequency.setValueAtTime(420, now + 0.13);
    bloop.frequency.exponentialRampToValueAtTime(200, now + 0.21);
    bloopGain.gain.setValueAtTime(0.0001, now + 0.13);
    bloopGain.gain.linearRampToValueAtTime(0.18, now + 0.14);
    bloopGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);
    bloop.connect(bloopGain);
    bloopGain.connect(sfxGain);
    bloop.start(now + 0.13);
    bloop.stop(now + 0.24);
  }

  private nightChimeStep = 0;

  /**
   * Gentle, soothing pentatonic bell/celesta chime when tapping the Night Mode starry sky.
   */
  public playNightStarChime(): void {
    if (this.audio.isMuted()) return;
    this.audio.unlock();
    const nodes = this.getWebAudioNodes();
    if (!nodes) return;
    const { context: ctx, sfxGain } = nodes;
    const now = ctx.currentTime;

    // Warm C-major pentatonic scale (C5–C6) so repeated taps play a dreamy lullaby chime
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 783.99];
    const baseFreq = scale[this.nightChimeStep % scale.length];
    this.nightChimeStep = (this.nightChimeStep + 1) % scale.length;

    try {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, now);
      filter.Q.setValueAtTime(0.6, now);
      filter.connect(sfxGain);

      // Main warm bell tone
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(baseFreq, now);
      gain1.gain.setValueAtTime(0.0001, now);
      gain1.gain.linearRampToValueAtTime(0.18, now + 0.022);
      gain1.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
      osc1.connect(gain1);
      gain1.connect(filter);
      osc1.start(now);
      osc1.stop(now + 1.5);

      // Delicate crystalline octave shimmer (very soft)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(baseFreq * 2, now);
      gain2.gain.setValueAtTime(0.0001, now);
      gain2.gain.linearRampToValueAtTime(0.045, now + 0.018);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc2.connect(gain2);
      gain2.connect(filter);
      osc2.start(now);
      osc2.stop(now + 0.7);

      // Gentle trailing fifth twinkle
      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      const twinkleStart = now + 0.11;
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(baseFreq * 1.5, twinkleStart);
      gain3.gain.setValueAtTime(0.0001, twinkleStart);
      gain3.gain.linearRampToValueAtTime(0.055, twinkleStart + 0.025);
      gain3.gain.exponentialRampToValueAtTime(0.0001, twinkleStart + 0.95);
      osc3.connect(gain3);
      gain3.connect(filter);
      osc3.start(twinkleStart);
      osc3.stop(twinkleStart + 1.0);
    } catch {
      // ignore WebAudio scheduling errors
    }
  }

  public setBgmDucking(ducked: boolean): void {
    this.modeDuckFactor = ducked ? 0.14 : this.bgmContext === 'menu' ? 1.0 : 0.84;
    this.applyEffectiveBgmVolume(0.28);
  }

  public setMusikBeatDucking(beatActive: boolean): void {
    this.musikBeatActive = beatActive;
    this.applyEffectiveBgmVolume(0.22);
  }

  public playVoice(key: string, fallbackText?: string): void {
    if (this.audio.isMuted()) return;
    this.enqueueVoice({ key, fallbackText, useSpeechForName: false });
  }

  /**
   * Speaks a personalized praise that includes the child's name.
   * Queued cleanly so any currently playing utterance finishes without cutoff.
   */
  public playPersonalizedVoice(
    fallbackKey: string,
    personalizedText: string,
    useSpeechForName = true
  ): void {
    if (this.audio.isMuted()) return;
    this.enqueueVoice({
      key: fallbackKey,
      fallbackText: personalizedText,
      useSpeechForName,
    });
  }

  public isSpeaking(): boolean {
    return this.isVoicePlaying || this.voiceQueue.length > 0;
  }

  public getActiveVoiceKey(): string | null {
    return this.currentVoiceKey;
  }

  /**
   * Advances simulated voice duration during deterministic window.game.sim(seconds)
   * so headless tests never stall waiting on real-time audio events.
   */
  public advanceSimTime(dt: number): void {
    if (!this.isVoicePlaying && this.voiceQueue.length === 0) return;
    if (this.simRemainingSec > 0) {
      this.simRemainingSec -= dt;
      if (this.simRemainingSec <= 0) {
        this.simRemainingSec = 0;
        if (this.voiceQueue.length > 0) {
          const next = this.voiceQueue.shift();
          this.currentVoiceKey = next?.key ?? null;
          this.simRemainingSec = this.voiceQueue.length > 0 ? 1.2 : 0;
        }
        if (this.voiceQueue.length === 0) {
          this.clearTimers();
          this.isVoicePlaying = false;
          this.currentVoiceKey = null;
          this.setVoiceDucking(false);
        }
      }
    }
  }

  private enqueueVoice(item: QueuedVoiceItem): void {
    // Deduplicate consecutive identical queued items (e.g. toddler rapid-tapping prompt)
    const last = this.voiceQueue[this.voiceQueue.length - 1];
    if (
      last &&
      last.key === item.key &&
      last.fallbackText === item.fallbackText &&
      last.useSpeechForName === item.useSpeechForName
    ) {
      return;
    }

    // Cap pending queue to keep responsiveness while never cutting off active speech
    if (this.voiceQueue.length >= 6) {
      this.voiceQueue.shift();
    }

    this.voiceQueue.push(item);
    if (!this.isVoicePlaying) {
      this.processVoiceQueue();
    }
  }

  private clearTimers(): void {
    if (this.fallbackTimerId !== null) {
      clearTimeout(this.fallbackTimerId);
      this.fallbackTimerId = null;
    }
    if (this.nextQueueTimerId !== null) {
      clearTimeout(this.nextQueueTimerId);
      this.nextQueueTimerId = null;
    }
  }

  private processVoiceQueue(): void {
    if (this.isVoicePlaying || this.audio.isMuted()) return;
    const next = this.voiceQueue.shift();
    if (!next) return;

    const token = ++this.playbackToken;
    this.isVoicePlaying = true;
    this.currentVoiceKey = next.key;
    this.clearTimers();
    this.setVoiceDucking(true);

    const finish = () => {
      if (token !== this.playbackToken) return;
      this.clearTimers();
      if (this.currentHtmlAudio) {
        try {
          this.currentHtmlAudio.onended = null;
          this.currentHtmlAudio.onerror = null;
          this.currentHtmlAudio.onloadedmetadata = null;
          if (!this.currentHtmlAudio.paused) {
            this.currentHtmlAudio.pause();
          }
        } catch {
          // ignore
        }
      }
      this.currentVoiceSource = null;
      this.currentHtmlAudio = null;
      this.currentUtterance = null;
      this.isVoicePlaying = false;
      this.currentVoiceKey = null;
      this.simRemainingSec = 0;

      if (this.voiceQueue.length > 0 && !this.audio.isMuted()) {
        // Brief natural breath between consecutive spoken lines
        this.nextQueueTimerId = setTimeout(() => {
          if (token !== this.playbackToken) return;
          this.nextQueueTimerId = null;
          this.processVoiceQueue();
        }, 120);
      } else {
        this.setVoiceDucking(false);
      }
    };

    // 1. Personalized device speech ONLY when enabled by parent, explicitly requested for child's name, and an id-ID voice is available
    if (getDeviceSpeechEnabled() && next.useSpeechForName && next.fallbackText) {
      try {
        const idVoice = findIndonesianVoice();
        if (idVoice) {
          this.speakUtterance(next.fallbackText, idVoice, 0.94, 1.12, finish);
          return;
        }
      } catch {
        // Fall through to pre-recorded Indonesian voice buffer
      }
    }

    // 2. Pre-recorded decoded Indonesian voice buffer (Web Audio)
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    const buffer = this.voiceBuffers.get(next.key);
    if (ctx && sfxGain && buffer) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const gain = ctx.createGain();
        gain.gain.value = 1.15;
        src.connect(gain);
        gain.connect(sfxGain);
        src.onended = () => {
          finish();
        };
        this.currentVoiceSource = src;
        const durationSec = Math.max(0.4, buffer.duration || 1.4);
        this.simRemainingSec = durationSec;
        this.fallbackTimerId = setTimeout(finish, Math.ceil(durationSec * 1000) + 600);
        src.start(0);
        return;
      } catch {
        this.currentVoiceSource = null;
      }
    }

    // 2b. Pre-recorded Indonesian MP3 via HTMLAudioElement if WebAudio buffer isn't decoded yet
    const manifestUrl = VOICE_MANIFEST[next.key];
    if (manifestUrl && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(manifestUrl);
        el.volume = 0.95;
        this.currentHtmlAudio = el;
        this.simRemainingSec = 2.0;
        el.onloadedmetadata = () => {
          if (token !== this.playbackToken) return;
          if (Number.isFinite(el.duration) && el.duration > 0) {
            this.simRemainingSec = el.duration;
            if (this.fallbackTimerId !== null) {
              clearTimeout(this.fallbackTimerId);
            }
            this.fallbackTimerId = setTimeout(finish, Math.ceil(el.duration * 1000) + 1500);
          }
        };
        el.onended = () => finish();
        el.onerror = () => {
          if (token !== this.playbackToken) return;
          finish();
        };
        // Generous initial safety timeout (20s) so long storybook narrations are never cut off
        this.fallbackTimerId = setTimeout(finish, 20000);
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            if (token !== this.playbackToken) return;
            finish();
          });
        }
        return;
      } catch {
        this.currentHtmlAudio = null;
      }
    }

    // Nothing playable (e.g. headless browser before decode) — finish cleanly without calling browser speechSynthesis
    finish();
  }

  private speakUtterance(
    text: string,
    voice: SpeechSynthesisVoice | null,
    rate: number,
    pitch: number,
    onDone: () => void
  ): void {
    const spokenText = normalizeIndonesianSpeechText(text);
    const utter = new SpeechSynthesisUtterance(spokenText);
    if (voice) {
      utter.voice = voice;
    }
    utter.lang = 'id-ID';
    utter.rate = rate;
    utter.pitch = pitch;

    this.currentUtterance = utter;
    const estSec = Math.max(1.2, Math.min(8.5, spokenText.length * 0.085 + 0.7));
    this.simRemainingSec = estSec;

    utter.onend = () => onDone();
    utter.onerror = () => onDone();

    // Generous safety timeout so speech is never cut off, yet never wedges if onend fails to fire
    const fallbackMs = Math.max(3500, Math.min(12000, Math.ceil(spokenText.length * 145) + 2500));
    this.fallbackTimerId = setTimeout(onDone, fallbackMs);

    window.speechSynthesis.speak(utter);
  }

  /**
   * Explicitly cancels active speech and clears pending voice queue.
   * Only call when exiting to home screen, muting audio, or disposing.
   */
  public stopVoice(): void {
    this.stopAnimalStampSfx(0.02);
    this.playbackToken += 1;
    this.voiceQueue = [];
    this.isVoicePlaying = false;
    this.currentVoiceKey = null;
    this.simRemainingSec = 0;
    this.clearTimers();
    this.setVoiceDucking(false);

    if (this.currentVoiceSource) {
      try {
        this.currentVoiceSource.onended = null;
        this.currentVoiceSource.stop();
        this.currentVoiceSource.disconnect();
      } catch {
        // ignore
      }
      this.currentVoiceSource = null;
    }
    if (this.currentHtmlAudio) {
      try {
        this.currentHtmlAudio.onended = null;
        this.currentHtmlAudio.onerror = null;
        this.currentHtmlAudio.onloadedmetadata = null;
        this.currentHtmlAudio.pause();
        this.currentHtmlAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.currentHtmlAudio = null;
    }
    if (this.currentUtterance) {
      this.currentUtterance.onend = null;
      this.currentUtterance.onerror = null;
      this.currentUtterance = null;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    }
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public isUnlocked(): boolean {
    return this.bgmUnlocked;
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (muted) {
      this.stopVoice();
    } else {
      // Re-apply smooth BGM level after web-kit syncGains() restores masterGain
      this.applyEffectiveBgmVolume(0.15);
    }
    return muted;
  }

  public dispose(): void {
    if (this.voiceDuckReleaseTimerId !== null) {
      clearTimeout(this.voiceDuckReleaseTimerId);
      this.voiceDuckReleaseTimerId = null;
    }
    this.stopVoice();
    this.audio.dispose();
  }
}
