import { TariqBentukGame } from './game';
import type { GameHandle } from './types';

async function boot(): Promise<void> {
  // Wait briefly for offline OFL fonts so first canvas paint uses LilitaOne & VarelaRound
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    } catch {
      // Proceed with fallback fonts if needed
    }
  }

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #game-canvas element');
  }

  const game = new TariqBentukGame(canvas);

  const handle: GameHandle = {
    get state() {
      return game.getState();
    },
    sim(seconds: number) {
      game.sim(seconds);
    },
    pause() {
      game.pause();
    },
    resume() {
      game.resume();
    },
    startGame() {
      game.startBentuk();
    },
    startBentuk() {
      game.startBentuk();
    },
    startRasa() {
      game.startRasa();
    },
    startEmosi() {
      game.startRasa();
    },
    startAyo() {
      game.startAyo();
    },
    startSuara() {
      game.startSuara();
    },
    startMusik() {
      game.startMusik();
    },
    playMusikInstrument(kind) {
      game.playMusikInstrument(kind);
    },
    toggleMusikBeat() {
      game.toggleMusikBeat();
    },
    startGaris() {
      game.startGaris();
    },
    startTubuh() {
      game.startTubuh();
    },
    startCari() {
      game.startCari();
    },
    startHitung() {
      game.startHitung();
    },
    startAktivitas() {
      game.startAktivitas();
    },
    startUkuran() {
      game.startUkuran();
    },
    startMakan() {
      game.startMakan();
    },
    startBereskan() {
      game.startBereskan();
    },
    startBayangan() {
      game.startBayangan();
    },
    startRutinitas() {
      game.startRutinitas();
    },
    startUmpet() {
      game.startUmpet();
    },
    setUmpetMode(mode) {
      game.setUmpetMode(mode);
    },
    startHibur() {
      game.startHibur();
    },
    startSopan() {
      game.startSopan();
    },
    startCerita() {
      game.startCerita();
    },
    selectCeritaStory(storyId) {
      game.selectCeritaStory(storyId);
    },
    goToCeritaPage(pageIndex: number) {
      game.goToCeritaPage(pageIndex);
    },
    startTidur() {
      game.startTidur();
    },
    setTidurSoundMode(mode) {
      game.setTidurSoundMode(mode);
    },
    setTidurTimer(minutes) {
      game.setTidurTimer(minutes);
    },
    startWarna() {
      game.startWarna();
    },
    startKenalWarna() {
      game.startKenalWarna();
    },
    startGambar() {
      game.startGambar();
    },
    startStempel() {
      game.startStempel();
    },
    startTulis() {
      game.startTulis();
    },
    goHome() {
      game.goHome();
    },
    nextBoard() {
      game.nextBoard();
    },
    goToBoard(index: number) {
      game.goToBoard(index);
    },
    goToRasaRound(index: number) {
      game.goToRasaRound(index);
    },
    goToAyoRound(index: number) {
      game.goToAyoRound(index);
    },
    goToSuaraRound(index: number) {
      game.goToSuaraRound(index);
    },
    goToGarisRound(index: number) {
      game.goToGarisRound(index);
    },
    goToCariRound(index: number) {
      game.goToCariRound(index);
    },
    goToKenalWarnaRound(index: number) {
      game.goToKenalWarnaRound(index);
    },
    goToHitungRound(index: number) {
      game.goToHitungRound(index);
    },
    goToAktivitasRound(index: number) {
      game.goToAktivitasRound(index);
    },
    goToUkuranRound(index: number) {
      game.goToUkuranRound(index);
    },
    goToMakanRound(index: number) {
      game.goToMakanRound(index);
    },
    goToBereskanRound(index: number) {
      game.goToBereskanRound(index);
    },
    goToBayanganRound(index: number) {
      game.goToBayanganRound(index);
    },
    goToRutinitasRound(index: number) {
      game.goToRutinitasRound(index);
    },
    goToUmpetRound(index: number, mode) {
      game.goToUmpetRound(index, mode);
    },
    goToHiburRound(index: number) {
      game.goToHiburRound(index);
    },
    goToSopanRound(index: number) {
      game.goToSopanRound(index);
    },
    goToTulisRound(index: number) {
      game.goToTulisRound(index);
    },
    setChildName(name: string) {
      game.setChildName(name);
    },
    setTubuhMaxParts(limit: number) {
      game.setTubuhMaxParts(limit);
    },
    setHitungMaxCount(limit: number) {
      game.setHitungMaxCount(limit);
    },
    setKioskMode(enabled: boolean) {
      game.setKioskMode(enabled);
    },
    setDeviceSpeechEnabled(enabled: boolean) {
      game.setDeviceSpeechEnabled(enabled);
    },
    setNightMode(enabled: boolean) {
      game.setNightMode(enabled);
    },
    toggleNightMode() {
      return game.toggleNightMode();
    },
    toggleFavorite(id) {
      return game.toggleFavorite(id);
    },
    openTrophyGallery() {
      game.openTrophyGallery();
    },
    closeTrophyGallery() {
      game.closeTrophyGallery();
    },
    openStickerGift(gameId) {
      game.openStickerGift(gameId);
    },
    openSettings() {
      game.openSettings();
    },
    openMiniGameSettings() {
      game.openMiniGameSettings();
    },
    closeSettings() {
      game.closeSettings();
    },
    toggleMute() {
      game.toggleMute();
    },
  };

  window.game = handle;
  game.startLoop();
}

boot();
