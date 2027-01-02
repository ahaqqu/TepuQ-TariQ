export type ActiveGame =
  | 'bentuk'
  | 'rasa'
  | 'ayo'
  | 'suara'
  | 'musik'
  | 'warna'
  | 'kenal_warna'
  | 'garis'
  | 'gambar'
  | 'tubuh'
  | 'cari'
  | 'hitung'
  | 'tulis'
  | 'aktivitas'
  | 'ukuran'
  | 'makan'
  | 'bereskan'
  | 'bayangan'
  | 'rutinitas'
  | 'umpet'
  | 'hibur'
  | 'sopan'
  | 'cerita'
  | 'stempel'
  | 'tidur';

export type StempelSceneId = 'taman' | 'pantai' | 'angkasa';

export type StempelStickerKind =
  | 'tarsi'
  | 'kelinci'
  | 'kucing'
  | 'kupu'
  | 'bunga'
  | 'pelangi'
  | 'bintang'
  | 'awan';

export interface StempelSceneDef {
  id: StempelSceneId;
  label: string;
  emoji: string;
  bgPath: string;
  voiceKey: string;
  voiceFallback: string;
  accentColor: string;
  darkHex: string;
}

export interface StempelStickerDef {
  kind: StempelStickerKind;
  label: string;
  spritePath: string;
  sfxKey: string;
  isAnimal: boolean;
  sfxVolume?: number;
  accentColor: string;
  darkHex: string;
  scaleFactor: number;
}

export interface StempelStateSnapshot {
  selectedScene: StempelSceneId;
  selectedSticker: StempelStickerKind;
  placedCount: number;
  promptText: string;
  lastStampSfxKey: string | null;
}

export type TidurSoundMode = 'both' | 'lullaby' | 'rain' | 'silent';

export type TidurTimerPreset = 0 | 5 | 10 | 15 | 30;

export interface TidurStateSnapshot {
  soundMode: TidurSoundMode;
  timerMinutes: TidurTimerPreset;
  remainingSeconds: number | null;
  dimLevel: number;
  timerFinished: boolean;
  controlsOpacity: number;
  audioGainScale: number;
}

export type CeritaStoryId =
  | 'hutan_bersih'
  | 'belajar_berbagi'
  | 'sikat_gigi'
  | 'cuci_tangan_kaki'
  | 'terima_kasih'
  | 'minta_maaf'
  | 'minta_tolong';

export type CeritaSubPhase = 'book_select' | 'reading' | 'story_complete';

export type CeritaActionKind =
  | 'none'
  | 'hop_cheer'
  | 'fly_to_target'
  | 'bloom'
  | 'animal_happy'
  | 'share_to_friend'
  | 'bounce_ball'
  | 'poof_clean'
  | 'brush_teeth'
  | 'celebrate_burst';

export interface CeritaSceneActor {
  id: string;
  spritePath: string;
  afterSpritePath?: string;
  nx: number;
  ny: number;
  scale: number;
  interactive: boolean;
  actionKind: CeritaActionKind;
  targetNx?: number;
  targetNy?: number;
  sfxKey?: string;
  speechBubble?: string;
}

export interface CeritaPageDef {
  id: string;
  bgPath: string;
  caption: string;
  narrationVoiceKey: string;
  reactionVoiceKey?: string;
  reactionText: string;
  hintLabel?: string;
  actors: CeritaSceneActor[];
}

export interface CeritaStoryDef {
  id: CeritaStoryId;
  title: string;
  shortTitle: string;
  subtitle: string;
  lessonBadge: string;
  moralText: string;
  coverBgPath: string;
  coverHeroPath: string;
  coverPropPath: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  titleVoiceKey: string;
  pages: CeritaPageDef[];
}

export interface CeritaStateSnapshot {
  subPhase: CeritaSubPhase;
  storyId: CeritaStoryId;
  storyTitle: string;
  pageIndex: number;
  totalPages: number;
  pageCompleted: boolean;
  interactiveDone: number;
  interactiveTotal: number;
  captionText: string;
  isNarrating: boolean;
  currentNarrationKey: string | null;
}

export type SopanScenarioKind =
  | 'tolong'
  | 'lapar'
  | 'haus'
  | 'pinjam'
  | 'salam'
  | 'toilet'
  | 'terima_kasih'
  | 'maaf';

export type SopanPartnerKind = 'ibu' | 'ayah' | 'kelinci';

export type SopanChoiceId =
  | 'tolong'
  | 'lapar'
  | 'haus'
  | 'pinjam'
  | 'salam'
  | 'toilet'
  | 'terima_kasih'
  | 'maaf'
  | 'rebut'
  | 'menangis'
  | 'diam';

export interface SopanChoiceDefinition {
  id: SopanChoiceId;
  shortLabel: string;
  speechText: string;
  isPolite: boolean;
  spritePath: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  feedbackVoiceKey: string;
  feedbackText: string;
}

export interface SopanScenarioDefinition {
  kind: SopanScenarioKind;
  partner: SopanPartnerKind;
  partnerLabel: string;
  tarsiPose: 'idle' | 'sedih' | 'sabar' | 'salam';
  tarsiWinPose: 'senang' | 'salam';
  promptText: string;
  promptVoiceKey: string;
  winSpeech: string;
  winText: string;
  winVoiceKey: string;
  targetChoice: SopanChoiceId;
  sceneTint: string;
  sceneBorder: string;
  accentColor: string;
}

export interface SopanRoundConfig {
  id: number;
  scenario: SopanScenarioKind;
  choices: SopanChoiceId[];
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface SopanStateSnapshot {
  roundIndex: number;
  scenario: SopanScenarioKind;
  choices: SopanChoiceId[];
  targetChoice: SopanChoiceId;
  dimmedChoices: SopanChoiceId[];
  resolved: boolean;
  completedInSet: number;
  totalInSet: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
}

export type BgmTrackId =
  | 'bgm_menu'
  | 'bgm_ketuk'
  | 'bgm_gerak'
  | 'bgm_kreasi'
  | 'bgm_playroom';

export type UmpetAnimalKind = 'kucing' | 'kelinci' | 'anjing' | 'rusa' | 'bebek' | 'sapi';

export type UmpetHidingSpotKind = 'semak' | 'kotak' | 'awan';

export type UmpetPlayMode = 'kotak' | 'ruangan';

export type UmpetSubPhase = 'mode_select' | 'playing';

export type UmpetRoomSceneId = 'ruang_tamu' | 'taman';

export interface UmpetRoomSpotSpec {
  id: string;
  label: string;
  /** Normalized center X (0..1) within the 16:9 environment illustration */
  nx: number;
  /** Normalized center Y (0..1) within the 16:9 environment illustration */
  ny: number;
  /** Normalized hit box width (0..1) */
  nw: number;
  /** Normalized hit box height (0..1) */
  nh: number;
  /** Normalized peeking clue anchor X (0..1) */
  peekX: number;
  /** Normalized peeking clue anchor Y (0..1) */
  peekY: number;
  /** Relative scale multiplier for peeking clue */
  peekScale?: number;
}

export interface UmpetRoomSceneDef {
  id: UmpetRoomSceneId;
  label: string;
  imagePath: string;
  topBgColor: string;
  bottomBgColor: string;
  spots: UmpetRoomSpotSpec[];
}

export interface UmpetRoomRoundConfig {
  id: number;
  sceneId: UmpetRoomSceneId;
  targetAnimal: UmpetAnimalKind;
  targetSpotId: string;
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface UmpetSpotDefinition {
  kind: UmpetHidingSpotKind;
  label: string;
  spritePath: string;
  accentColor: string;
  bgTint: string;
  borderColor: string;
}

export interface UmpetAnimalDefinition {
  kind: UmpetAnimalKind;
  label: string;
  onomatopoeia: string;
  askText: string;
  askVoiceKey: string;
  winText: string;
  winVoiceKey: string;
  sfxKey: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  spritePath: string;
  clueKind: 'cat_tail' | 'bunny_ears' | 'dog_tail' | 'deer_antlers' | 'duck_tuft' | 'cow_horns';
}

export interface UmpetRoundConfig {
  id: number;
  targetAnimal: UmpetAnimalKind;
  spots: UmpetHidingSpotKind[];
  targetSpotIndex: number;
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface UmpetStateSnapshot {
  mode: UmpetPlayMode;
  subPhase: UmpetSubPhase;
  roomSceneId: UmpetRoomSceneId;
  roundIndex: number;
  targetAnimal: UmpetAnimalKind;
  spots: UmpetHidingSpotKind[];
  targetSpotIndex: number;
  found: boolean;
  completedInSet: number;
  totalInSet: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
}

export type HiburExpressionKind = 'senang' | 'sedih' | 'takut' | 'marah';

export type HiburItemKind = 'balon' | 'selimut' | 'senter' | 'boneka' | 'hadiah';

export type HiburSituationKind =
  | 'balon_meletus'
  | 'dapat_hadiah'
  | 'ada_petir'
  | 'balok_jatuh'
  | 'hujan_deras';

export type HiburRoundType = 'ekspresi' | 'hibur';

export interface HiburItemDefinition {
  kind: HiburItemKind;
  label: string;
  spritePath: string;
  nameVoiceKey: string;
  nameText: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
}

export interface HiburRoundConfig {
  id: number;
  roundType: HiburRoundType;
  situation: HiburSituationKind;
  tarsiEmotion: HiburExpressionKind;
  situationTitle: string;
  promptText: string;
  promptVoiceKey: string;
  targetExpression?: HiburExpressionKind;
  expressionChoices?: HiburExpressionKind[];
  targetItem?: HiburItemKind;
  itemChoices?: HiburItemKind[];
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface HiburStateSnapshot {
  roundIndex: number;
  roundType: HiburRoundType;
  situation: HiburSituationKind;
  tarsiEmotion: HiburExpressionKind;
  resolved: boolean;
  completedInSet: number;
  totalInSet: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
  draggingItem: HiburItemKind | null;
}

export type BayanganKind =
  | 'kucing'
  | 'anjing'
  | 'bebek'
  | 'sapi'
  | 'mobil'
  | 'kereta'
  | 'pesawat'
  | 'kapal';

export interface BayanganDefinition {
  kind: BayanganKind;
  label: string;
  onomatopoeia: string;
  sfxKey: string;
  winVoiceKey: string;
  nameVoiceKey: string;
  winText: string;
  nameText: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  spritePath: string;
  motionKind: 'hop' | 'drive' | 'fly' | 'sail';
}

export interface BayanganRoundConfig {
  id: number;
  target: BayanganKind;
  choices: BayanganKind[];
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface BayanganStateSnapshot {
  roundIndex: number;
  target: BayanganKind;
  choices: BayanganKind[];
  matched: boolean;
  completedInSet: number;
  totalInSet: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
  draggingKind: BayanganKind | null;
}

export type RutinitasKind = 'cuci_tangan' | 'sikat_gigi' | 'siap_tidur';

export interface RutinitasStepConfig {
  index: number;
  shortLabel: string;
  promptText: string;
  voiceKey: string;
  interaction: 'tap' | 'rub' | 'drag_up';
}

export interface RutinitasRoutineConfig {
  id: number;
  kind: RutinitasKind;
  title: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  winText: string;
  winVoiceKey: string;
  offscreenPrompt: string;
  steps: [RutinitasStepConfig, RutinitasStepConfig, RutinitasStepConfig];
}

export interface RutinitasStateSnapshot {
  roundIndex: number;
  routineKind: RutinitasKind;
  routineTitle: string;
  stepIndex: number;
  totalSteps: number;
  stepProgress: number;
  completed: boolean;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
}


export type MakanFoodKind =
  | 'apel_merah'
  | 'pisang_kuning'
  | 'jeruk_oranye'
  | 'apel_hijau'
  | 'anggur_ungu';

export interface MakanFoodDefinition {
  kind: MakanFoodKind;
  label: string;
  nounLower: string;
  colorWord: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  spritePath: string;
  isVoiceKey: string;
  isText: string;
}

export interface MakanRoundConfig {
  id: number;
  targetFood: MakanFoodKind;
  targetCount: number;
  trayFoods: MakanFoodKind[];
  askText: string;
  askVoiceKey: string;
  winText: string;
  winVoiceKey: string;
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface MakanStateSnapshot {
  roundIndex: number;
  targetFood: MakanFoodKind;
  targetCount: number;
  fedCount: number;
  completedInSet: number;
  totalInSet: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
  draggingFood: MakanFoodKind | null;
}

export type BereskanCategoryKind = 'mainan' | 'buah' | 'baju';

export type BereskanItemKind =
  | 'bola'
  | 'boneka'
  | 'balok'
  | 'mobil'
  | 'apel'
  | 'pisang'
  | 'jeruk'
  | 'semangka'
  | 'baju'
  | 'celana'
  | 'topi'
  | 'kaus_kaki';

export interface BereskanContainerDefinition {
  kind: BereskanCategoryKind;
  label: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  spritePath: string;
}

export interface BereskanItemDefinition {
  kind: BereskanItemKind;
  category: BereskanCategoryKind;
  label: string;
  spritePath: string;
  winVoiceKey: string;
  winText: string;
  isVoiceKey: string;
  isText: string;
  accentColor: string;
}

export interface BereskanRoundConfig {
  id: number;
  containers: BereskanCategoryKind[];
  items: BereskanItemKind[];
  offscreenPrompt?: string;
}

export interface BereskanStateSnapshot {
  roundIndex: number;
  containers: BereskanCategoryKind[];
  sortedCount: number;
  totalItems: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
  draggingItem: BereskanItemKind | null;
}

export type UkuranSizeKind =
  | 'besar'
  | 'sedang'
  | 'kecil'
  | 'panjang'
  | 'pendek'
  | 'penuh'
  | 'setengah'
  | 'habis';

export type UkuranObjectKind =
  | 'bola'
  | 'apel'
  | 'bebek'
  | 'bunga'
  | 'rumah'
  | 'kucing'
  | 'pensil'
  | 'ulat'
  | 'kereta'
  | 'gelas'
  | 'mangkuk'
  | 'toples'
  | 'keranjang';

export type UkuranRoundMode = 'pick' | 'order_desc';

export interface UkuranObjectDefinition {
  kind: UkuranObjectKind;
  label: string;
  nounLower: string;
  orientation: 'scale' | 'horizontal' | 'capacity';
  accentColor: string;
  borderColor: string;
  bgTint: string;
  spritePath?: string;
  stateSprites?: Partial<Record<UkuranSizeKind, string>>;
}

export interface UkuranRoundConfig {
  id: number;
  mode: UkuranRoundMode;
  objectKind: UkuranObjectKind;
  choices: UkuranSizeKind[];
  targetSize: UkuranSizeKind;
  askText: string;
  askVoiceKey: string;
  winText: string;
  winVoiceKey: string;
  winLabel: string;
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface UkuranStateSnapshot {
  roundIndex: number;
  mode: UkuranRoundMode;
  objectKind: UkuranObjectKind;
  targetSize: UkuranSizeKind;
  choices: UkuranSizeKind[];
  orderStep: number;
  wrongAttempts: number;
  completedInSet: number;
  totalInSet: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
}

export type KenalWarnaColorKind =
  | 'merah'
  | 'biru'
  | 'kuning'
  | 'hijau'
  | 'oranye'
  | 'ungu'
  | 'merah_muda'
  | 'hitam'
  | 'putih';

export interface KenalWarnaColorDefinition {
  kind: KenalWarnaColorKind;
  label: string;
  askText: string;
  askVoiceKey: string;
  isText: string;
  isVoiceKey: string;
  winText: string;
  winVoiceKey: string;
  fill: string;
  light: string;
  dark: string;
  outline: string;
  cardBg: string;
  cardBorder: string;
  innerBg: string;
  faceLight: boolean;
}

export interface KenalWarnaRoundConfig {
  id: number;
  target: KenalWarnaColorKind;
  choices: KenalWarnaColorKind[];
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface KenalWarnaStateSnapshot {
  roundIndex: number;
  target: KenalWarnaColorKind;
  choices: KenalWarnaColorKind[];
  dimmedChoices: KenalWarnaColorKind[];
  wrongAttempts: number;
  completedInSet: number;
  totalInSet: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
}

export type WarnaColorKind =
  | 'merah'
  | 'biru'
  | 'kuning'
  | 'hijau'
  | 'oranye'
  | 'ungu'
  | 'merah_muda'
  | 'cokelat';

export type WarnaPageKind = 'tarsi' | 'kupu_kupu' | 'bunga' | 'rumah' | 'ikan' | 'mobil';

export interface WarnaColorDefinition {
  kind: WarnaColorKind;
  label: string;
  hex: string;
  darkHex: string;
  voiceKey: string;
}

export interface WarnaRegionSpec {
  id: string;
  label: string;
  path: string;
}

export interface WarnaDecorSpec {
  path: string;
  fill?: string;
  stroke?: string;
  lineWidth?: number;
}

export interface WarnaPageDefinition {
  kind: WarnaPageKind;
  label: string;
  regions: WarnaRegionSpec[];
  decorPaths?: WarnaDecorSpec[];
}

export interface WarnaStateSnapshot {
  pageIndex: number;
  pageKind: WarnaPageKind;
  pageLabel: string;
  selectedColor: WarnaColorKind;
  filledRegions: number;
  totalRegions: number;
  promptText: string;
}

export type GambarToolColor =
  | 'pelangi'
  | 'merah'
  | 'oranye'
  | 'kuning'
  | 'hijau'
  | 'biru'
  | 'ungu'
  | 'cokelat';

export type GambarStampKind = 'bintang' | 'hati' | 'bunga' | 'tarsi';

export interface GambarStateSnapshot {
  activeTool: 'brush' | 'stamp';
  selectedBrush: GambarToolColor;
  selectedStamp: GambarStampKind;
  strokeCount: number;
  stampCount: number;
  promptText: string;
}

export interface TulisItemDefinition {
  symbol: string;
  kind: 'huruf' | 'angka';
  label: string;
  voiceKey: string;
  strokes: Array<Array<[number, number]>>;
}

export interface TulisStateSnapshot {
  roundIndex: number;
  symbol: string;
  kind: 'huruf' | 'angka';
  activeStrokeIndex: number;
  totalStrokes: number;
  strokeProgress: number;
  completed: boolean;
  completedInSet: number;
  totalInSet: number;
  promptText: string;
}

export type MusikInstrumentKind =
  | 'kendang'
  | 'xilofon'
  | 'gitar'
  | 'piano'
  | 'marakas'
  | 'tamborin';

export interface MusikInstrumentDefinition {
  kind: MusikInstrumentKind;
  label: string;
  soundWord: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
}

export interface MusikStateSnapshot {
  totalTaps: number;
  lastInstrument: MusikInstrumentKind | null;
  beatEnabled: boolean;
  promptText: string;
}

export type AktivitasKind =
  | 'sikat_gigi'
  | 'makan'
  | 'salam'
  | 'sholat'
  | 'tidur'
  | 'lari'
  | 'lompat'
  | 'berenang'
  | 'main';

export interface AktivitasAnimConfig {
  framesDir: string;
  frameCount: number;
  fps: number;
  scale: number;
  origin: [number, number];
}

export interface AktivitasDefinition {
  kind: AktivitasKind;
  label: string;
  askText: string;
  askVoiceKey: string;
  isText: string;
  isVoiceKey: string;
  winText: string;
  winVoiceKey: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  spritePath: string;
  anim: AktivitasAnimConfig;
}

export interface AktivitasRoundConfig {
  id: number;
  target: AktivitasKind;
  choices: AktivitasKind[];
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface AktivitasStateSnapshot {
  roundIndex: number;
  target: AktivitasKind;
  choices: AktivitasKind[];
  completedInSet: number;
  totalInSet: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
}

export type HitungObjectKind =
  | 'bola'
  | 'apel'
  | 'bebek'
  | 'mobil'
  | 'kupu_kupu'
  | 'bunga'
  | 'pisang'
  | 'kucing'
  | 'buku'
  | 'rumah';

export interface HitungObjectDefinition {
  kind: HitungObjectKind;
  label: string;
  nounLower: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  spritePath: string;
}

export interface HitungStateSnapshot {
  roundIndex: number;
  objectKind: HitungObjectKind;
  targetCount: number;
  countedCount: number;
  maxCountLimit: number;
  completedInSet: number;
  totalInSet: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
}

export type CariObjectKind =
  | 'bola'
  | 'kucing'
  | 'apel'
  | 'mobil'
  | 'bebek'
  | 'bunga'
  | 'buku'
  | 'pisang'
  | 'kupu_kupu'
  | 'rumah';

export interface CariObjectDefinition {
  kind: CariObjectKind;
  label: string;
  askText: string;
  askVoiceKey: string;
  winText: string;
  winVoiceKey: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  spritePath: string;
}

export interface CariRoundConfig {
  id: number;
  target: CariObjectKind;
  choices: CariObjectKind[];
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface CariStateSnapshot {
  roundIndex: number;
  target: CariObjectKind;
  choices: CariObjectKind[];
  dimmedChoices: CariObjectKind[];
  completedInSet: number;
  totalInSet: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
}

export type TubuhPartKind =
  | 'kepala'
  | 'mata'
  | 'hidung'
  | 'mulut'
  | 'telinga'
  | 'tangan'
  | 'perut'
  | 'lutut'
  | 'kaki'
  | 'ekor';

export interface TubuhPartDefinition {
  kind: TubuhPartKind;
  label: string;
  askText: string;
  isText: string;
  winText: string;
  reactionLabel: string;
  askVoiceKey: string;
  isVoiceKey: string;
  winVoiceKey: string;
  sfxKey: string;
  accentColor: string;
  order: number;
}

export interface TubuhStateSnapshot {
  targetPart: TubuhPartKind;
  activePoolSize: number;
  maxPartsLimit: number;
  foundInSet: number;
  totalFound: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
}

export type GarisRoadKind = 'turun' | 'samping' | 'zigzag' | 'gelombang' | 'lingkaran';

export interface GarisRoadConfig {
  id: number;
  kind: GarisRoadKind;
  label: string;
  lengthScale: number;
  waves?: number;
  showGhostDemo?: boolean;
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface GarisStateSnapshot {
  roundIndex: number;
  roadKind: GarisRoadKind;
  progress: number;
  arrived: boolean;
  ghostActive: boolean;
  completedInSet: number;
  totalInSet: number;
  promptText: string;
}

export type SuaraKind =
  | 'kucing'
  | 'anjing'
  | 'bebek'
  | 'sapi'
  | 'mobil'
  | 'sepeda'
  | 'kereta'
  | 'gendang';

export interface SuaraDefinition {
  kind: SuaraKind;
  label: string;
  onomatopoeia: string;
  sfxKey: string;
  winVoiceKey: string;
  nameVoiceKey: string;
  winText: string;
  nameText: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  spritePath: string;
}

export interface SuaraRoundConfig {
  id: number;
  target: SuaraKind;
  choices: SuaraKind[];
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface SuaraStateSnapshot {
  roundIndex: number;
  target: SuaraKind;
  choices: SuaraKind[];
  subPhase: 'intro' | 'listening' | 'feedback_other' | 'celebrating_hit' | 'imitate';
  completedInSet: number;
  totalInSet: number;
  promptText: string;
  hintActive: boolean;
  locked: boolean;
}

export type AyoActionKind =
  | 'tepuk'
  | 'lambai'
  | 'angkat'
  | 'lutut'
  | 'kepala'
  | 'jalan'
  | 'lompat';

export type AyoStage = 1 | 2 | 3 | 4;

export type AyoRoundMode = 'single' | 'sequence' | 'choose';

export interface AyoActionDefinition {
  kind: AyoActionKind;
  label: string;
  promptText: string;
  voiceKey: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  spritePath: string;
  seatedFriendly: boolean;
}

export interface AyoRoundConfig {
  id: number;
  stage: AyoStage;
  mode: AyoRoundMode;
  actions: AyoActionKind[];
  choices?: AyoActionKind[];
  promptText: string;
  promptVoiceKey: string;
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface AyoStateSnapshot {
  roundIndex: number;
  stage: AyoStage;
  mode: AyoRoundMode;
  subPhase: 'choose' | 'demo' | 'cheering';
  activeActions: AyoActionKind[];
  promptText: string;
  completedInSet: number;
  totalInSet: number;
}

export type ShapeKind =
  | 'lingkaran'
  | 'persegi'
  | 'segitiga'
  | 'persegi_panjang'
  | 'oval'
  | 'belimbing'
  | 'matahari';

export type BoardTheme = 'classic' | 'burung' | 'kupu_kupu' | 'penyu';

export type EmotionKind = 'senang' | 'sedih' | 'marah' | 'takut' | 'sabar' | 'santai';

export type HelpActionKind = 'temani' | 'mainan' | 'bantuan';

export type RasaStage = 1 | 2 | 3 | 4;

export type RasaRoundMode = 'emotion' | 'story' | 'help';

export interface EmotionAnimConfig {
  sheetPath?: string;
  cols?: number;
  frameW?: number;
  frameH?: number;
  startFrame?: number;
  endFrame?: number;
  framesDir?: string;
  frameCount?: number;
  origin?: [number, number];
  fps: number;
  scale: number;
}

export interface EmotionDefinition {
  kind: EmotionKind;
  label: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  askVoiceKey: string;
  askText: string;
  isVoiceKey: string;
  isText: string;
  winVoiceKey: string;
  winText: string;
  spritePath: string;
  anim: EmotionAnimConfig;
}

export interface HelpActionDefinition {
  kind: HelpActionKind;
  label: string;
  accentColor: string;
  borderColor: string;
  bgTint: string;
  voiceKey: string;
  affirmText: string;
  spritePath: string;
}

export interface RasaRoundConfig {
  id: number;
  stage: RasaStage;
  mode: RasaRoundMode;
  targetEmotion?: EmotionKind;
  choices?: [EmotionKind, EmotionKind];
  helpChoices?: HelpActionKind[];
  promptText: string;
  promptVoiceKey: string;
  storyContextEmotion?: EmotionKind;
  storyContextLabel?: string;
  isSetEnd?: boolean;
  offscreenPrompt?: string;
}

export interface ShapeColor {
  name: string;
  fill: string;
  light: string;
  dark: string;
  stroke: string;
  tint: string;
}

export interface ShapeDefinition {
  kind: ShapeKind;
  labelId: string;
  pickVoiceKey: string;
  winVoiceKey: string;
  pickText: string;
  winText: string;
}

export interface BoardPieceSpec {
  kind: ShapeKind;
  colorKey: string;
}

export interface BoardConfig {
  id: number;
  theme?: BoardTheme;
  themeLabel?: string;
  introVoiceKey?: string;
  introText?: string;
  silhouetteMode: 'color-tinted' | 'neutral';
  showIntroGuide?: boolean;
  pieces: BoardPieceSpec[];
  offscreenPrompt: string;
}

export interface TargetSlot {
  id: string;
  kind: ShapeKind;
  color: ShapeColor;
  silhouetteMode: 'color-tinted' | 'neutral';
  x: number;
  y: number;
  size: number;
  filled: boolean;
  snapAnimT: number;
  nearGlow: number;
}

export type PieceState = 'tray' | 'dragging' | 'returning' | 'placed';

export interface TrayPiece {
  id: string;
  kind: ShapeKind;
  color: ShapeColor;
  trayX: number;
  trayY: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  returnT: number;
  size: number;
  scale: number;
  rotation: number;
  state: PieceState;
  wobbleT: number;
  snapBounceT: number;
  placedSlotId: string | null;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  kind: 'confetti' | 'sparkle' | 'star';
}

export interface CelebrationStar {
  x: number;
  y: number;
  targetScale: number;
  scale: number;
  delay: number;
  popped: boolean;
  rotation: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SaveData {
  stars: number;
  boardIndex: number;
  boardsCompleted: number;
  rasaRoundIndex?: number;
  rasaSetsCompleted?: number;
  ayoRoundIndex?: number;
  ayoSetsCompleted?: number;
  suaraRoundIndex?: number;
  suaraSetsCompleted?: number;
  musikTotalTaps?: number;
  musikSetsCompleted?: number;
  garisRoundIndex?: number;
  garisSetsCompleted?: number;
  tubuhFoundTotal?: number;
  tubuhSetsCompleted?: number;
  cariRoundIndex?: number;
  cariSetsCompleted?: number;
  kenalWarnaRoundIndex?: number;
  kenalWarnaSetsCompleted?: number;
  hitungRoundIndex?: number;
  hitungSetsCompleted?: number;
  aktivitasRoundIndex?: number;
  aktivitasSetsCompleted?: number;
  ukuranRoundIndex?: number;
  ukuranSetsCompleted?: number;
  makanRoundIndex?: number;
  makanSetsCompleted?: number;
  bereskanRoundIndex?: number;
  bereskanSetsCompleted?: number;
  bayanganRoundIndex?: number;
  bayanganSetsCompleted?: number;
  rutinitasRoundIndex?: number;
  rutinitasSetsCompleted?: number;
  umpetRoundIndex?: number;
  umpetSetsCompleted?: number;
  hiburRoundIndex?: number;
  hiburSetsCompleted?: number;
  sopanRoundIndex?: number;
  sopanSetsCompleted?: number;
  ceritaStoriesCompleted?: number;
  tulisRoundIndex?: number;
  tulisSetsCompleted?: number;
  childName?: string;
  tubuhMaxParts?: number;
  hitungMaxCount?: number;
  kioskMode?: boolean;
  deviceSpeechEnabled?: boolean;
  nightMode?: boolean;
  favoriteGames?: ActiveGame[];
  unlockedStickers?: ActiveGame[];
  openedStickers?: ActiveGame[];
}

export interface RasaStateSnapshot {
  roundIndex: number;
  stage: RasaStage;
  mode: RasaRoundMode;
  targetEmotion: EmotionKind | null;
  promptText: string;
  wrongAttempts: number;
  hintActive: boolean;
  completedInSet: number;
  totalInSet: number;
  locked: boolean;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  activeGame: ActiveGame;
  phase: 'title' | 'playing' | 'celebrating';
  score: number;
  stars: number;
  lives: number;
  childName: string;
  tubuhMaxParts: number;
  hitungMaxCount: number;
  kioskMode: boolean;
  deviceSpeechEnabled: boolean;
  nightMode: boolean;
  favorites: ActiveGame[];
  unlockedStickers: ActiveGame[];
  unopenedStickers: ActiveGame[];
  trophyGalleryOpen: boolean;
  giftStageOpen: boolean;
  boardIndex: number;
  boardTheme: BoardTheme;
  placedCount: number;
  totalCount: number;
  hintActive: boolean;
  muted: boolean;
  bgmTrack: BgmTrackId;
  rasa: RasaStateSnapshot;
  ayo: AyoStateSnapshot;
  suara: SuaraStateSnapshot;
  musik: MusikStateSnapshot;
  warna: WarnaStateSnapshot;
  kenalWarna: KenalWarnaStateSnapshot;
  garis: GarisStateSnapshot;
  gambar: GambarStateSnapshot;
  tubuh: TubuhStateSnapshot;
  cari: CariStateSnapshot;
  hitung: HitungStateSnapshot;
  tulis: TulisStateSnapshot;
  aktivitas: AktivitasStateSnapshot;
  ukuran: UkuranStateSnapshot;
  makan: MakanStateSnapshot;
  bereskan: BereskanStateSnapshot;
  bayangan: BayanganStateSnapshot;
  rutinitas: RutinitasStateSnapshot;
  umpet: UmpetStateSnapshot;
  hibur: HiburStateSnapshot;
  sopan: SopanStateSnapshot;
  cerita: CeritaStateSnapshot;
  stempel: StempelStateSnapshot;
  tidur: TidurStateSnapshot;
  player: {
    x: number;
    y: number;
    dragging: boolean;
    activeShape: ShapeKind | null;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  startBentuk(): void;
  startRasa(): void;
  startEmosi(): void;
  startAyo(): void;
  startSuara(): void;
  startMusik(): void;
  startWarna(): void;
  startKenalWarna(): void;
  playMusikInstrument(kind: MusikInstrumentKind): void;
  toggleMusikBeat(): void;
  startGaris(): void;
  startGambar(): void;
  startStempel(): void;
  startTubuh(): void;
  startCari(): void;
  startHitung(): void;
  startTulis(): void;
  startAktivitas(): void;
  startUkuran(): void;
  startMakan(): void;
  startBereskan(): void;
  startBayangan(): void;
  startRutinitas(): void;
  startUmpet(): void;
  setUmpetMode(mode: UmpetPlayMode): void;
  startHibur(): void;
  startSopan(): void;
  startCerita(): void;
  selectCeritaStory(storyId: CeritaStoryId): void;
  goToCeritaPage(pageIndex: number): void;
  startTidur(): void;
  setTidurSoundMode(mode: TidurSoundMode): void;
  setTidurTimer(minutes: TidurTimerPreset): void;
  goHome(): void;
  nextBoard(): void;
  goToBoard(index: number): void;
  goToRasaRound(index: number): void;
  goToAyoRound(index: number): void;
  goToSuaraRound(index: number): void;
  goToGarisRound(index: number): void;
  goToCariRound(index: number): void;
  goToKenalWarnaRound(index: number): void;
  goToHitungRound(index: number): void;
  goToTulisRound(index: number): void;
  goToAktivitasRound(index: number): void;
  goToUkuranRound(index: number): void;
  goToMakanRound(index: number): void;
  goToBereskanRound(index: number): void;
  goToBayanganRound(index: number): void;
  goToRutinitasRound(index: number): void;
  goToUmpetRound(index: number, mode?: UmpetPlayMode): void;
  goToHiburRound(index: number): void;
  goToSopanRound(index: number): void;
  setChildName(name: string): void;
  setTubuhMaxParts(limit: number): void;
  setHitungMaxCount(limit: number): void;
  setKioskMode(enabled: boolean): void;
  setDeviceSpeechEnabled(enabled: boolean): void;
  setNightMode(enabled: boolean): void;
  toggleNightMode(): boolean;
  toggleFavorite(game: ActiveGame): boolean;
  openTrophyGallery(): void;
  closeTrophyGallery(): void;
  openStickerGift(gameId?: ActiveGame): void;
  openSettings(): void;
  openMiniGameSettings(): void;
  closeSettings(): void;
  toggleMute(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
