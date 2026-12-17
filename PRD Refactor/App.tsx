// tslint:disable
/* eslint-disable */
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {getConfig} from './constants';
import ControlsModal from './ControlsModal';
import CutsceneOverlay, {
  AETHEL_PRIME_SPECIES_ID,
  CUTSCENE_ADVANCE_EVENT,
  CutsceneMode,
  FLOOR_100_CUTSCENE_LINES,
  INTRO_CUTSCENE_LINES,
} from './CutsceneOverlay';
import {
  ALLY_BEHAVIOR_META,
  AllyBehavior,
  BASE_MAX_FLOOR,
  canSkillHitEnemy,
  canTriggerBranchEvolution,
  computePartyVisibility,
  ElementType,
  EMBRAURA_BRANCH_IDS,
  EMBRAURA_SPECIES_ID,
  findAdjacentTarget,
  findNextStepBFS,
  findRangedTarget8Way,
  getClosestEnemyTile,
  getEnemiesInChebyshevRange,
  getEnemyChebyshevDistanceToPoint,
  getRequiredResonatorLevelForDepth,
  getSpecies,
  GOD_GAUNTLET_FLOOR,
  GOD_PHASE_IDS,
  isBossFloor,
  isEnemyInChebyshevAttackRange,
  isTileOccupiedByEnemy,
  isUntameableSpecies,
  MIN_DELVE_DEPTH,
  MONSTER_ROSTER,
  PartyMonster,
  RarityCategory,
  SPECIES_BY_ID,
  STARTER_SPECIES_ID,
} from './gameData';
import {getMonsterParticleStyle} from './monsterAnimations';
import {getMove, isMoveOffensive} from './movesData';
import PngDexModal, {CodexTab} from './PngDexModal';
import SaveDataModal from './SaveDataModal';
import StarterSelectScreen from './StarterSelectScreen';
import TitleScreen from './TitleScreen';
import {
  createTouchState,
  SwipeEvent,
  useSwipes,
  useTouchMode,
  useTouchReset,
} from './TouchControls';
import {
  BUILDING_DEFS,
  BUILDING_ORDER,
  BuildingType,
  buildStaffedWorkerVisuals,
  clampTownCamera,
  ColosseumTrialResult,
  computeFitTownCamera,
  computePostRunDividendCE,
  computeTownBonuses,
  computeTownMetrics,
  createUnlockEntry,
  DECOR_DEFS,
  DECOR_ORDER,
  DecorTileType,
  disposeTownTerrainCache,
  drawTownScene,
  getBuildingAtTile,
  getBuildingFootprint,
  getBuildingUpgradeCost,
  getBuildingWorkerStats,
  getDividendBeaconWorldPos,
  getMaxKennelStartingSlots,
  hitTestStaffedWorker,
  hitTestStreetEvent,
  hitTestTownResident,
  isPortalTile,
  MAX_BUILDING_LEVEL,
  PlacedBuilding,
  PROTOTYPE_MODS,
  PrototypeModId,
  ROAD_DEFS,
  RoadTileType,
  rollKioskDiscountItem,
  runColosseumAlphaTrial,
  SavedMonster,
  screenToTownGrid,
  screenToTownWorld,
  SIGNAL_TRADER_SPECIES_ID,
  spawnPostRunStreetEvents,
  StreetEvent,
  syncTownResidents,
  tileKey,
  TOWN_MAX_GX,
  TOWN_MAX_GY,
  TOWN_MAX_ZOOM,
  TOWN_MIN_GX,
  TOWN_MIN_GY,
  TOWN_MIN_ZOOM,
  TOWN_TILE_SIZE,
  TownBonuses,
  TownBuilderTab,
  TownCamera,
  TownFloatingPopup,
  TownMetrics,
  TownResident,
  TownSaveState,
  TownTurretZapFx,
  TownWorkerBubble,
  updateTownResidents,
} from './townData';
import {ColosseumTrialModal, SignalTraderModal} from './TownModals';
import {
  DungeonCanvasOverlays,
  DungeonControlsOverlay,
  TopTelemetryHeader,
} from './src/components/DungeonHud';
import {
  AbandonDelveConfirmModal,
  ChestChoiceModal,
  DelveLaunchModal,
  DungeonBagModal,
  EmbrauraBranchModal,
  ExpandedFloorMapModal,
  HowToPlayModal,
  InRunMovesModal,
  LevelUpChoiceModal,
  LevelUpOptionSelection,
  PartyStatsModal,
  PauseMenuModal,
  RecruitReplaceModal,
  ResetSaveConfirmModal,
  RunRelicsModal,
  RunSummaryModal,
  TutorialLauncherModal,
} from './src/components/DungeonModals';
import EvolutionOverlay, {
  EVOLUTION_ADVANCE_EVENT,
  EvolutionStageItem,
} from './src/components/EvolutionOverlay';
import {
  TownBuilderDock,
  TownCanvasOverlays,
  TownModalsLayer,
} from './src/components/TownHubUi';
import TutorialOverlay, {
  TUTORIAL_STEPS,
  TutorialPhase,
} from './src/components/TutorialOverlay';
import TypeChartModal from './src/components/TypeChartModal';
import {CombatContext} from './src/game/combatResolver';
import {injectCrtThemeStyles} from './src/game/crtThemeStyles';
import {
  activateFocusedModalElement,
  buildInitialSim,
  buildMovePreviews,
  collectActiveSimSpeciesIds,
  computeDungeonBaseScale,
  computeStairsRadarSample,
  findPartyMemberForBranchEvolution,
  formatEnemyLogName,
  getLivingPartyVisionSources,
  getPartyMemberMaxAttackRange,
  getPartyMemberSlotBadge,
  navigateActiveModalFocus,
  prepareCanvasCapped,
  syncPlayerCombatSpeedState,
} from './src/game/dungeonHelpers';
import DungeonMusicPlayer from './src/game/DungeonMusicPlayer';
import {
  clearMinimapCache,
  renderDungeonFrame,
  renderMinimap,
} from './src/game/dungeonRenderer';
import {
  tickDungeonEntitiesAndCamera,
  tickDungeonVisualsOnly,
} from './src/game/dungeonStepController';
import {
  ASSETS_MANIFEST,
  DUNGEON_STATIC_MANIFEST,
  FloorCacheMeta,
  HudSnapshot,
  MAX_PARTICLES,
  MODAL_ARMING_MS,
  PendingBranchEvolution,
  PendingChestOffer,
  PendingMoveChoice,
  PendingRecruitOffer,
  RunSummaryData,
  SimState,
  TITLE_STATIC_MANIFEST,
  TOWN_BUILDER_TABS,
  TOWN_STATIC_MANIFEST,
  ViewMode,
} from './src/game/dungeonTypes';
import {
  ActiveInputMode,
  CONTROL_ACTION_META,
  ControlAction,
  ControlConfig,
  formatGamepadButton,
  isAnyKeyboardActionPressed,
  loadControlConfig,
  matchesKeyboardAction,
  rebindGamepadAction,
  saveControlConfig,
} from './src/game/inputConfig';
import {
  ensureSpeciesSpritesLoaded,
  getMonsterSpriteSrc,
  preloadMonsterImages,
  seedMonsterImageCache,
  subscribeMonsterImageLoad,
} from './src/game/proceduralMonsterSprites';
import {normalizeRelicCodexId, RELIC_CODEX_TOTAL} from './src/game/relicLore';
import {
  clearSuspendedRun,
  getSuspendedRunSummary,
  hasSeenIntroCutscene,
  hydrateSimFromSuspendedRun,
  loadSuspendedRun,
  loadTownSave,
  markIntroCutsceneSeen,
  resetAllPersistentSaves,
  saveSuspendedRun,
  saveTownSave,
  serializeSimToSuspendedRun,
  SuspendedRunSave,
  SuspendedRunSummary,
} from './src/game/saveManager';
import {getSkillEffectiveRange} from './src/game/skillAffixes';
import {
  applyTownTileTool,
  commitCompilerSetMove,
  commitCompilerToggleUpgrade,
  commitMoveBuilding,
  commitPacketDropResolution,
  commitPlaceBuilding,
  commitSignalTraderPurchase,
  commitToggleSquadMember,
  TownActionResult,
} from './src/game/townActions';
import {useDungeonActions} from './src/game/useDungeonActions';
import {useGamepad} from './src/game/useGamepad';
import {useTutorialController} from './src/game/useTutorialController';
import {useViewportMetrics} from './src/game/useViewportMetrics';
import {
  clamp,
  createFixedStepper,
  gameAudio,
  GameState,
  useAssets,
  useInput,
  useIsMobile,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

const BACKGROUND_MUSIC_URL = 'assets/audio/bgm_dungeon.mp3';

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
}

function playTownSfx(sfx?: TownActionResult['sfx']) {
  if (!sfx) return;
  if (sfx === 'click') gameAudio.playCrispClick();
  else if (sfx === 'confirm') gameAudio.playConfirmSelect();
  else if (sfx === 'error') gameAudio.playErrorBuzz();
  else if (sfx === 'levelup') gameAudio.playLevelUpStinger();
  else if (sfx === 'powerup') gameAudio.playPowerupChime();
  else if (sfx === 'coin') gameAudio.playCoinPickup();
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement>(null);
  const expandedMapCanvasRef = useRef<HTMLCanvasElement>(null);
  const floorCacheCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const floorCacheMetaRef = useRef<FloorCacheMeta>({
    mapRef: null,
    key: '',
    cacheTilePx: 64,
  });
  const stepperRef = useRef<ReturnType<typeof createFixedStepper> | undefined>(
    undefined,
  );
  const lastCancelRef = useRef(false);
  const canvasDirtyRef = useRef(true);
  const wasThrottledRef = useRef(false);

  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');
  const [viewMode, setViewMode] = useState<ViewMode>('TITLE');
  const viewModeRef = useRef<ViewMode>(viewMode);
  viewModeRef.current = viewMode;
  const starterReturnTargetRef = useRef<'TITLE' | 'TOWN'>('TITLE');

  const activeStaticManifest =
    viewMode === 'TOWN'
      ? TOWN_STATIC_MANIFEST
      : viewMode === 'DUNGEON'
        ? DUNGEON_STATIC_MANIFEST
        : TITLE_STATIC_MANIFEST;
  const {assets, isReady: assetsReady} = useAssets(activeStaticManifest);
  const isMobile = useIsMobile();
  const lastSeededAssetsRef = useRef<Record<
    string,
    HTMLImageElement | null
  > | null>(null);
  if (lastSeededAssetsRef.current !== assets) {
    lastSeededAssetsRef.current = assets;
    seedMonsterImageCache(assets);
    canvasDirtyRef.current = true;
  }

  const [, setSpriteLoadTick] = useState(0);
  const canvasWidth = getConfig('baseCanvasWidth') as number;
  const canvasHeight = getConfig('baseCanvasHeight') as number;
  const dungeonSizeRef = useRef<{width: number; height: number}>({
    width:
      typeof window !== 'undefined'
        ? Math.max(320, window.innerWidth)
        : canvasWidth,
    height:
      typeof window !== 'undefined'
        ? Math.max(200, window.innerHeight - 48)
        : canvasHeight,
  });
  const viewportMetrics = useViewportMetrics();
  const isShortLandscape = viewportMetrics.isShortLandscape;

  if (!stepperRef.current) {
    stepperRef.current = createFixedStepper(
      getConfig('stepMs'),
      getConfig('maxSubSteps'),
    );
  }

  useLayoutEffect(() => {
    injectCrtThemeStyles();
  }, []);

  // Persistent Town Save & Suspended Delve
  const [townSave, setTownSave] = useState<TownSaveState>(() => loadTownSave());
  const townSaveRef = useRef(townSave);
  townSaveRef.current = townSave;

  const [suspendedRun, setSuspendedRun] = useState<SuspendedRunSave | null>(
    () => loadSuspendedRun(),
  );
  const suspendedRunRef = useRef<SuspendedRunSave | null>(suspendedRun);
  suspendedRunRef.current = suspendedRun;
  const debouncedSaveTimerRef = useRef<number | null>(null);
  const [saveDelveFeedback, setSaveDelveFeedback] = useState<string | null>(
    null,
  );
  const saveDelveFeedbackTimerRef = useRef<number | null>(null);

  const townMetrics = useMemo<TownMetrics>(
    () => computeTownMetrics(townSave),
    [townSave],
  );
  const townMetricsRef = useRef(townMetrics);
  townMetricsRef.current = townMetrics;
  const townBonuses = useMemo(() => computeTownBonuses(townSave), [townSave]);
  const townBonusesRef = useRef(townBonuses);
  townBonusesRef.current = townBonuses;

  const updateTownSave = useCallback(
    (updater: (prev: TownSaveState) => TownSaveState) => {
      const next = updater(townSaveRef.current);
      if (next === townSaveRef.current) return;
      townSaveRef.current = next;
      saveTownSave(next);
      setTownSave(next);
    },
    [],
  );

  // Merge legacy suspended run relics into discoveredRelics on boot
  useEffect(() => {
    const saved = suspendedRunRef.current;
    if (!saved || saved.relics.length === 0) return;
    const heldIds = saved.relics.map((r) => normalizeRelicCodexId(r.itemId));
    const existing = new Set(
      (townSaveRef.current.discoveredRelics ?? []).map((id) =>
        normalizeRelicCodexId(id),
      ),
    );
    if (heldIds.some((id) => !existing.has(id))) {
      updateTownSave((prev) => ({
        ...prev,
        discoveredRelics: Array.from(
          new Set([
            ...(prev.discoveredRelics ?? []).map((id) =>
              normalizeRelicCodexId(id),
            ),
            ...heldIds,
          ]),
        ).sort(),
      }));
    }
  }, [updateTownSave]);

  // Modal & Town Builder State
  const [builderTab, setBuilderTab] = useState<TownBuilderTab>('structures');
  const [placingType, setPlacingType] = useState<BuildingType | null>(null);
  const [paintingRoad, setPaintingRoad] = useState<RoadTileType | null>(null);
  const [paintingDecor, setPaintingDecor] = useState<DecorTileType | null>(
    null,
  );
  const [eraseMode, setEraseMode] = useState(false);
  const [showSynergies, setShowSynergies] = useState(false);
  const [moveMode, setMoveMode] = useState(false);
  const [movingBuildingId, setMovingBuildingId] = useState<string | null>(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(
    null,
  );
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [isTownStatsOpen, setIsTownStatsOpen] = useState(false);
  const [isKennelOpen, setIsKennelOpen] = useState(false);
  const [kennelSearch, setKennelSearch] = useState('');
  const [kennelTypeFilter, setKennelTypeFilter] = useState<'ALL' | ElementType>(
    'ALL',
  );
  const [kennelTierFilter, setKennelTierFilter] = useState<
    'ALL' | Exclude<RarityCategory, 'God'>
  >('ALL');
  const [isMoveCompilerOpen, setIsMoveCompilerOpen] = useState(false);
  const [compilerSearch, setCompilerSearch] = useState('');
  const [compilerTypeFilter, setCompilerTypeFilter] = useState<
    'ALL' | ElementType
  >('ALL');
  const [compilerSpeciesId, setCompilerSpeciesId] =
    useState<number>(STARTER_SPECIES_ID);
  const [compilerActiveSlot, setCompilerActiveSlot] = useState<
    0 | 1 | 2 | 3 | 4
  >(0);
  const [isInRunMovesOpen, setIsInRunMovesOpen] = useState(false);
  const [inRunMovesPartyIdx, setInRunMovesPartyIdx] = useState(0);
  const [inRunMovesSlot, setInRunMovesSlot] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [statsPartyIdx, setStatsPartyIdx] = useState(0);
  const [statsAnimateMove, setStatsAnimateMove] = useState(false);
  const [pendingEvolutionBatches, setPendingEvolutionBatches] = useState<
    EvolutionStageItem[][]
  >([]);
  const [pendingMoveChoices, setPendingMoveChoices] = useState<
    PendingMoveChoice[]
  >([]);
  const [pendingBranchEvolutions, setPendingBranchEvolutions] = useState<
    PendingBranchEvolution[]
  >([]);
  const [pendingChestOffer, setPendingChestOffer] =
    useState<PendingChestOffer | null>(null);
  const [pendingRecruitOffers, setPendingRecruitOffers] = useState<
    PendingRecruitOffer[]
  >([]);
  const [selectedBranchEvoId, setSelectedBranchEvoId] = useState<number | null>(
    null,
  );
  const [selectedLevelUpOption, setSelectedLevelUpOption] =
    useState<LevelUpOptionSelection>(null);
  const [levelUpStep, setLevelUpStep] = useState<
    'CHOICE' | 'UPGRADE' | 'SKILL'
  >('CHOICE');
  const [selectedLevelUpSkillSlot, setSelectedLevelUpSkillSlot] = useState<
    number | null
  >(null);
  const [selectedLevelUpReplaceSlot, setSelectedLevelUpReplaceSlot] = useState<
    number | null
  >(null);
  const [hasVisitedTown, setHasVisitedTown] = useState(false);
  const [skillMenuEquipMoveId, setSkillMenuEquipMoveId] = useState<
    string | null
  >(null);
  const [skillMenuConfirmSwap, setSkillMenuConfirmSwap] = useState<{
    partyIdx: number;
    incomingMoveId: string;
    targetSlotIdx: number;
  } | null>(null);
  const [inRunMoveConfirmReplace, setInRunMoveConfirmReplace] = useState<{
    partyIdx: number;
    slotIdx: 0 | 1 | 2 | 3 | 4;
    moveId: string;
  } | null>(null);
  const [selectedChestItemId, setSelectedChestItemId] = useState<string | null>(
    null,
  );
  const [selectedRecruitReplaceSlot, setSelectedRecruitReplaceSlot] = useState<
    number | null
  >(null);
  const [modalArmed, setModalArmed] = useState(true);
  const modalArmedRef = useRef(true);
  const modalOpenTimestampRef = useRef(0);
  const modalArmTimerRef = useRef<number | null>(null);
  const [isRelicsOpen, setIsRelicsOpen] = useState(false);
  const [isPortalModalOpen, setIsPortalModalOpen] = useState(false);
  const [confirmPortalOverwrite, setConfirmPortalOverwrite] = useState(false);
  const [portalOverwritePreconfirmed, setPortalOverwritePreconfirmed] =
    useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isSaveDataOpen, setIsSaveDataOpen] = useState(false);
  const [isSignalTraderOpen, setIsSignalTraderOpen] = useState(false);
  const [colosseumTrialResult, setColosseumTrialResult] =
    useState<ColosseumTrialResult | null>(null);
  const [isInRunPngDexOpen, setIsInRunPngDexOpen] = useState(false);
  const [codexInitialTab, setCodexInitialTab] = useState<CodexTab>('ROSTER');
  const [codexInitialRelicId, setCodexInitialRelicId] = useState<string | null>(
    null,
  );
  const [isAbandonConfirmOpen, setIsAbandonConfirmOpen] = useState(false);
  const [isControlsOpen, setIsControlsOpen] = useState(false);
  const [controlsTab, setControlsTab] = useState<'gamepad' | 'keyboard'>(
    'gamepad',
  );
  const [capturingControl, setCapturingControl] = useState<{
    mode: 'gamepad' | 'keyboard';
    action: ControlAction;
  } | null>(null);
  const [controlsNotice, setControlsNotice] = useState<string | null>(null);
  const [controlConfig, setControlConfig] = useState<ControlConfig>(() => {
    const loaded = loadControlConfig();
    if (
      typeof window !== 'undefined' &&
      !window.localStorage?.getItem('pngmon_md_controls_v1') &&
      townSaveRef.current.controlConfig
    ) {
      return townSaveRef.current.controlConfig;
    }
    return loaded;
  });
  const controlConfigRef = useRef(controlConfig);
  controlConfigRef.current = controlConfig;

  const [activeInputMode, setActiveInputMode] =
    useState<ActiveInputMode>('keyboard');
  const activeInputModeRef = useRef<ActiveInputMode>(activeInputMode);
  activeInputModeRef.current = activeInputMode;

  const [gamepadToast, setGamepadToast] = useState<string | null>(null);
  const gamepadToastTimerRef = useRef<number | null>(null);
  const showGamepadToast = useCallback((msg: string) => {
    setGamepadToast(msg);
    if (gamepadToastTimerRef.current !== null)
      window.clearTimeout(gamepadToastTimerRef.current);
    gamepadToastTimerRef.current = window.setTimeout(() => {
      setGamepadToast(null);
      gamepadToastTimerRef.current = null;
    }, 2800);
  }, []);

  const [townToast, setTownToast] = useState<string | null>(null);
  const townToastTimerRef = useRef<number | null>(null);
  const showTownToast = useCallback((msg: string) => {
    setTownToast(msg);
    if (townToastTimerRef.current !== null)
      window.clearTimeout(townToastTimerRef.current);
    townToastTimerRef.current = window.setTimeout(() => {
      setTownToast(null);
      townToastTimerRef.current = null;
    }, 2600);
  }, []);

  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isTitleSubModalOpen, setIsTitleSubModalOpen] = useState(false);
  const [isTypeChartOpen, setIsTypeChartOpen] = useState(false);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [howToPlaySource, setHowToPlaySource] = useState<
    'START' | 'MENU' | 'TOWN'
  >('START');
  const [sfxMuted, setSfxMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [bgmAutoplayBlocked, setBgmAutoplayBlocked] = useState(false);
  const [audioUnlockTick, setAudioUnlockTick] = useState(0);
  const [assistOn, setAssistOn] = useState(false);
  const [zoomDisplay, setZoomDisplay] = useState<number>(() =>
    getConfig('defaultCameraZoom'),
  );
  const [zoomPillVisible, setZoomPillVisible] = useState(false);
  const zoomFadeTimerRef = useRef<number | null>(null);

  const [activeCutscene, setActiveCutscene] = useState<{
    kind: 'intro' | 'floor100';
    mode: CutsceneMode;
    lines: readonly string[];
  } | null>(null);
  const activeCutsceneRef = useRef(activeCutscene);
  activeCutsceneRef.current = activeCutscene;
  const introTriggerAttemptedRef = useRef(false);

  // Synced refs for event handlers & loop
  const placingTypeRef = useRef(placingType);
  placingTypeRef.current = placingType;
  const paintingRoadRef = useRef(paintingRoad);
  paintingRoadRef.current = paintingRoad;
  const paintingDecorRef = useRef(paintingDecor);
  paintingDecorRef.current = paintingDecor;
  const eraseModeRef = useRef(eraseMode);
  eraseModeRef.current = eraseMode;
  const showSynergiesRef = useRef(showSynergies);
  showSynergiesRef.current = showSynergies;
  const moveModeRef = useRef(moveMode);
  moveModeRef.current = moveMode;
  const movingBuildingIdRef = useRef(movingBuildingId);
  movingBuildingIdRef.current = movingBuildingId;
  const selectedBuildingIdRef = useRef(selectedBuildingId);
  selectedBuildingIdRef.current = selectedBuildingId;
  const builderTabRef = useRef(builderTab);
  builderTabRef.current = builderTab;
  const isPortalModalOpenRef = useRef(isPortalModalOpen);
  isPortalModalOpenRef.current = isPortalModalOpen;
  const isInspectorOpenRef = useRef(isInspectorOpen);
  isInspectorOpenRef.current = isInspectorOpen;
  const isTownStatsOpenRef = useRef(isTownStatsOpen);
  isTownStatsOpenRef.current = isTownStatsOpen;
  const isKennelOpenRef = useRef(isKennelOpen);
  isKennelOpenRef.current = isKennelOpen;
  const isMoveCompilerOpenRef = useRef(isMoveCompilerOpen);
  isMoveCompilerOpenRef.current = isMoveCompilerOpen;
  const isInRunMovesOpenRef = useRef(isInRunMovesOpen);
  isInRunMovesOpenRef.current = isInRunMovesOpen;
  const isStatsOpenRef = useRef(isStatsOpen);
  isStatsOpenRef.current = isStatsOpen;
  const isRelicsOpenRef = useRef(isRelicsOpen);
  isRelicsOpenRef.current = isRelicsOpen;
  const isResetConfirmOpenRef = useRef(isResetConfirmOpen);
  isResetConfirmOpenRef.current = isResetConfirmOpen;
  const isSaveDataOpenRef = useRef(isSaveDataOpen);
  isSaveDataOpenRef.current = isSaveDataOpen;
  const isSignalTraderOpenRef = useRef(isSignalTraderOpen);
  isSignalTraderOpenRef.current = isSignalTraderOpen;
  const isColosseumTrialOpenRef = useRef(colosseumTrialResult !== null);
  isColosseumTrialOpenRef.current = colosseumTrialResult !== null;
  const isInRunPngDexOpenRef = useRef(isInRunPngDexOpen);
  isInRunPngDexOpenRef.current = isInRunPngDexOpen;
  const isAbandonConfirmOpenRef = useRef(isAbandonConfirmOpen);
  isAbandonConfirmOpenRef.current = isAbandonConfirmOpen;
  const isControlsOpenRef = useRef(isControlsOpen);
  isControlsOpenRef.current = isControlsOpen;
  const capturingControlRef = useRef(capturingControl);
  capturingControlRef.current = capturingControl;
  const isGameMenuOpenRef = useRef(isGameMenuOpen);
  isGameMenuOpenRef.current = isGameMenuOpen;
  const isHowToPlayOpenRef = useRef(isHowToPlayOpen);
  isHowToPlayOpenRef.current = isHowToPlayOpen;
  const isTitleSubModalOpenRef = useRef(isTitleSubModalOpen);
  isTitleSubModalOpenRef.current = isTitleSubModalOpen;
  const isTypeChartOpenRef = useRef(isTypeChartOpen);
  isTypeChartOpenRef.current = isTypeChartOpen;
  const isBagOpenRef = useRef(isBagOpen);
  isBagOpenRef.current = isBagOpen;
  const isMapModalOpenRef = useRef(isMapModalOpen);
  isMapModalOpenRef.current = isMapModalOpen;
  const isEvolutionOverlayOpen = pendingEvolutionBatches.length > 0;
  const isEvolutionOverlayOpenRef = useRef(isEvolutionOverlayOpen);
  isEvolutionOverlayOpenRef.current = isEvolutionOverlayOpen;
  const isLevelUpChooserOpen = pendingMoveChoices.length > 0;
  const isLevelUpChooserOpenRef = useRef(isLevelUpChooserOpen);
  isLevelUpChooserOpenRef.current = isLevelUpChooserOpen;
  const isBranchEvoOpen = pendingBranchEvolutions.length > 0;
  const isBranchEvoOpenRef = useRef(isBranchEvoOpen);
  isBranchEvoOpenRef.current = isBranchEvoOpen;
  const isChestOfferOpen = pendingChestOffer !== null;
  const isChestOfferOpenRef = useRef(isChestOfferOpen);
  isChestOfferOpenRef.current = isChestOfferOpen;
  const isRecruitOfferOpen = pendingRecruitOffers.length > 0;
  const isRecruitOfferOpenRef = useRef(isRecruitOfferOpen);
  isRecruitOfferOpenRef.current = isRecruitOfferOpen;
  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;
  const sfxMutedRef = useRef(sfxMuted);
  sfxMutedRef.current = sfxMuted;
  const musicMutedRef = useRef(musicMuted);
  musicMutedRef.current = musicMuted;
  const bgmAutoplayBlockedRef = useRef(bgmAutoplayBlocked);
  bgmAutoplayBlockedRef.current = bgmAutoplayBlocked;
  const lastAutoplayUnlockedAtRef = useRef(0);

  // Town camera, residents & VFX refs
  const townCursorRef = useRef({gx: 7, gy: 3});
  const townHoverGridRef = useRef<{gx: number; gy: number} | null>(null);
  const townHoverPortalRef = useRef(false);
  const townElapsedRef = useRef(0);
  const townCameraRef = useRef<TownCamera>(computeFitTownCamera(1280, 580));
  const townCameraFittedRef = useRef(false);
  const townUserTransformedRef = useRef(false);
  const townResidentsRef = useRef<TownResident[]>([]);
  const townVisitGiftsRef = useRef(0);
  const townTurretZapsRef = useRef<TownTurretZapFx[]>([]);
  const townPopupsRef = useRef<TownFloatingPopup[]>([]);
  const townWorkerBubblesRef = useRef<TownWorkerBubble[]>([]);
  const turretZapTimerRef = useRef(1.2);
  const townDragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    camStartX: number;
    camStartY: number;
    didPan: boolean;
    isPainting: boolean;
    lastPaintedKey: string | null;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    camStartX: 0,
    camStartY: 0,
    didPan: false,
    isPainting: false,
    lastPaintedKey: null,
  });
  const townPinchRef = useRef({
    active: false,
    startDist: 1,
    startZoom: 1,
    startMidX: 0,
    startMidY: 0,
    camStartX: 0,
    camStartY: 0,
  });
  const townSuppressClickRef = useRef(false);

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      assetsReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const startLevel = Math.min(
    initialLevel,
    townBonusesRef.current.maxUnlockedDepth,
  );
  const startScore = initialScore;
  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);
  const runCommittedRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
  });
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const [lastRunSummary, setLastRunSummary] = useState<RunSummaryData | null>(
    null,
  );

  // Simulation state ref (60 FPS mutable state)
  const [initialSim] = useState<SimState>(() =>
    buildInitialSim(startLevel, townSaveRef.current, townBonusesRef.current),
  );
  const simRef = useRef<SimState>(initialSim);

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    party: simRef.current.party,
    activeIndex: simRef.current.activeIndex,
    combatLog: simRef.current.combatLog,
    movePreviews: buildMovePreviews(simRef.current),
    adjEnemyName: null,
    rangedEnemyName: null,
    lockedTargetId: null,
    inRangeTargetCount: 0,
    targetName: null,
    targetHp: 0,
    targetMaxHp: 0,
    targetShieldHp: 0,
    targetStatuses: [],
    targetSkillUpgradeTier: 0,
    targetDepth: simRef.current.targetDepth,
    activeThemeTypes: simRef.current.activeThemeTypes,
    boss: null,
    stats: simRef.current.stats,
    bag: simRef.current.bag,
    runItems: [],
    bootLoadRelicId: simRef.current.bootLoadRelicId,
    activePrototypeMod: simRef.current.activePrototypeMod,
    floorsWithoutRelic: simRef.current.floorsWithoutRelic,
    nextFloorRelicChancePct: 25,
    starterFallenName: null,
    inCombatSpeed: false,
    playerCombatMovesMax: 1,
    playerCombatMovesLeft: 1,
  }));

  const syncHud = useCallback(() => {
    const sim = simRef.current;
    const activeLeader = sim.party[sim.activeIndex];
    const maxAttackRange = getPartyMemberMaxAttackRange(activeLeader);
    if (
      sim.lockedTargetId &&
      !sim.enemies.some(
        (e) =>
          e.uid === sim.lockedTargetId &&
          e.hp > 0 &&
          canSkillHitEnemy(
            sim.map,
            sim.player.gx,
            sim.player.gy,
            e,
            maxAttackRange,
            true,
          ),
      )
    ) {
      sim.lockedTargetId = null;
    }
    const inRangeTargets = getEnemiesInChebyshevRange(
      sim.map,
      sim.enemies,
      sim.player.gx,
      sim.player.gy,
      maxAttackRange,
    );
    const adj = findAdjacentTarget(
      sim.enemies,
      sim.player.gx,
      sim.player.gy,
      sim.player.lastDir,
      sim.lockedTargetId,
      sim.map,
    );
    const ranged = findRangedTarget8Way(
      sim.map,
      sim.enemies,
      sim.player.gx,
      sim.player.gy,
      maxAttackRange,
      sim.player.lastDir,
      sim.lockedTargetId,
    );
    const reticleTarget =
      (sim.lockedTargetId
        ? inRangeTargets.find((e) => e.uid === sim.lockedTargetId)
        : null) ??
      adj ??
      ranged;
    const aliveBoss = sim.enemies.find((e) => e.isBoss && e.hp > 0);
    setHud({
      party: sim.party.map((m) => ({
        ...m,
        types: [...m.types],
        equippedMoves: m.equippedMoves.map((s) =>
          s ? {...s, affixes: s.affixes ? {...s.affixes} : {}} : null,
        ),
        moveSlots: [...m.moveSlots],
        moveUpgrades: Object.fromEntries(
          Object.entries(m.moveUpgrades ?? {}).map(([k, v]) => [k, {...v}]),
        ),
        extraMoveIds: [...(m.extraMoveIds ?? [])],
        recordedSkills: (m.recordedSkills ?? []).map((r) => ({
          ...r,
          affixes: {},
        })),
        statuses: m.statuses.map((st) => ({...st})),
        wanderTarget: m.wanderTarget ? {...m.wanderTarget} : null,
      })),
      activeIndex: sim.activeIndex,
      combatLog: [...sim.combatLog],
      movePreviews: buildMovePreviews(sim),
      adjEnemyName: adj ? adj.name : null,
      rangedEnemyName: ranged ? ranged.name : null,
      lockedTargetId: sim.lockedTargetId,
      inRangeTargetCount: inRangeTargets.length,
      targetName: reticleTarget ? reticleTarget.name : null,
      targetHp: reticleTarget ? reticleTarget.hp : 0,
      targetMaxHp: reticleTarget ? reticleTarget.maxHp : 0,
      targetShieldHp: reticleTarget ? reticleTarget.shieldHp : 0,
      targetStatuses: reticleTarget
        ? reticleTarget.statuses.map((st) => ({...st}))
        : [],
      targetSkillUpgradeTier: reticleTarget?.skillUpgradeTier ?? 0,
      targetDepth: sim.targetDepth,
      activeThemeTypes: [...sim.activeThemeTypes],
      boss: aliveBoss
        ? {
            name: aliveBoss.name,
            speciesId: aliveBoss.speciesId,
            types: [...aliveBoss.types],
            rarityCategory: getSpecies(aliveBoss.speciesId).rarityCategory,
            hp: aliveBoss.hp,
            maxHp: aliveBoss.maxHp,
            shieldHp: aliveBoss.shieldHp,
            statuses: aliveBoss.statuses.map((st) => ({...st})),
            floor: sim.floor,
            isMiniBoss: Boolean(aliveBoss.isMiniBoss),
            isFinalBoss: Boolean(aliveBoss.isFinalBoss),
            isDelveEndBoss: Boolean(aliveBoss.isDelveEndBoss),
            atkBuffTurns: aliveBoss.atkBuffTurns,
            defBuffTurns: aliveBoss.defBuffTurns,
            bossPhase: aliveBoss.bossPhase ?? 1,
            skillUpgradeTier: aliveBoss.skillUpgradeTier ?? 0,
          }
        : null,
      stats: {...sim.stats},
      bag: {...sim.bag},
      runItems: sim.runItems.map((it) => ({...it})),
      bootLoadRelicId: sim.bootLoadRelicId,
      activePrototypeMod: sim.activePrototypeMod,
      floorsWithoutRelic: sim.floorsWithoutRelic,
      nextFloorRelicChancePct: Math.round(
        Math.min(
          1,
          townBonusesRef.current.baseRelicSpawnChance +
            sim.floorsWithoutRelic * 0.2,
        ) * 100,
      ),
      starterFallenName: sim.starterFallenName,
      inCombatSpeed: sim.inCombatSpeed,
      playerCombatMovesMax: sim.playerCombatMovesMax,
      playerCombatMovesLeft: sim.playerCombatMovesLeft,
    });
  }, []);

  // Input & Radar Refs
  const activePointersRef = useRef<Map<number, {x: number; y: number}>>(
    new Map(),
  );
  const pinchStateRef = useRef({active: false, startDist: 0, startZoom: 1});
  const pinchBlockUntilRef = useRef(0);
  const keyRepeatTimerRef = useRef(0);
  const lastDirKeyRef = useRef('');
  const waitKeyHeldRef = useRef(false);
  const waitKeyRepeatTimerRef = useRef(0);
  const waitKeyBlockedUntilReleaseRef = useRef(false);
  const pressedKeyCodesRef = useRef<Set<string>>(new Set());
  const resetGamepadRepeatRef = useRef<() => void>(() => {});
  const skipCooldownTickRef = useRef(false);
  const justUsedCooldownSlotsRef = useRef<Set<string>>(new Set());
  const playerFacingDirRef = useRef<{dx: number; dy: number}>({dx: 1, dy: 0});
  const radarTimeoutRef = useRef<number | null>(null);
  const radarWasAlignedRef = useRef(false);
  const radarLastDistRef = useRef<number | null>(null);
  const radarLastPingAtRef = useRef(0);

  const touchRef = useRef(createTouchState());
  const showTouchControls = useTouchMode(touchRef);
  const swipeRef = useRef<SwipeEvent | null>(null);

  const clearTownBuildTools = useCallback(() => {
    setPlacingType(null);
    setPaintingRoad(null);
    setPaintingDecor(null);
    setEraseMode(false);
    setMoveMode(false);
    setMovingBuildingId(null);
  }, []);

  const closeAllNonChoiceModals = useCallback(() => {
    setIsTypeChartOpen(false);
    setIsStatsOpen(false);
    setIsRelicsOpen(false);
    setIsMapModalOpen(false);
    setIsInRunPngDexOpen(false);
    setIsBagOpen(false);
    setIsInRunMovesOpen(false);
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    setIsTitleSubModalOpen(false);
    setIsPortalModalOpen(false);
    setIsInspectorOpen(false);
    setIsTownStatsOpen(false);
    setIsKennelOpen(false);
    setIsMoveCompilerOpen(false);
    setIsSignalTraderOpen(false);
    setColosseumTrialResult(null);
    setSelectedBuildingId(null);
    clearTownBuildTools();
  }, [clearTownBuildTools]);

  // Forward-declared helpers used by hooks
  const pushLog = useCallback((msg: string) => {
    const sim = simRef.current;
    sim.combatLog = [msg, ...sim.combatLog].slice(0, 3);
  }, []);

  const spawnBurst = useCallback(
    (gx: number, gy: number, color: string, count = 12) => {
      const tileSize = getConfig('tileSize');
      const cx = (gx + 0.5) * tileSize;
      const cy = (gy + 0.5) * tileSize;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 140;
        simRef.current.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.25,
          color,
          size: 3 + Math.floor(Math.random() * 4),
        });
      }
    },
    [],
  );

  const spawnFloatingText = useCallback(
    (gx: number, gy: number, text: string, color: string) => {
      const sim = simRef.current;
      const tileSize = getConfig('tileSize');
      const now = sim.elapsed;
      const baseX = (gx + 0.5) * tileSize;
      const baseY = gy * tileSize + 8;
      const STAGGER_PX = 19;
      let overlapCount = 0;
      for (const ft of sim.floatingTexts) {
        if (now - ft.spawnedAt > 0.45) continue;
        if (
          Math.hypot(ft.originGx - gx, ft.originGy - gy) <= 0.72 ||
          (Math.abs(ft.x - baseX) <= tileSize * 0.72 &&
            Math.abs(ft.y - baseY) <= tileSize * 1.4)
        ) {
          overlapCount += 1;
        }
      }
      let targetY = baseY - overlapCount * STAGGER_PX;
      for (let pass = 0; pass < 8; pass++) {
        let collided = false;
        for (const ft of sim.floatingTexts) {
          if (Math.abs(ft.x - baseX) > tileSize * 0.75) continue;
          if (Math.abs(ft.y - targetY) < STAGGER_PX - 1) {
            targetY = Math.min(targetY, ft.y - STAGGER_PX);
            collided = true;
          }
        }
        if (!collided) break;
      }
      sim.floatingTexts.push({
        x: baseX,
        y: targetY,
        originGx: gx,
        originGy: gy,
        spawnedAt: now,
        delay: Math.min(0.28, overlapCount * 0.055),
        text,
        color,
        life: 0,
        maxLife: 1.05,
      });
    },
    [],
  );

  const triggerShake = useCallback((intensity: number, duration = 0.2) => {
    simRef.current.shake = {intensity, timer: duration};
  }, []);

  const spawnStepParticles = useCallback(
    (
      speciesId: number,
      isFinalBoss: boolean,
      gx: number,
      gy: number,
      dirX: number,
      dirY: number,
      footprintSize = 1,
      isLanding = false,
      bossPhase: 1 | 2 | 3 = 1,
    ) => {
      const sim = simRef.current;
      if (sim.particles.length >= MAX_PARTICLES) return;
      const style = getMonsterParticleStyle(speciesId, isFinalBoss, bossPhase);
      const tileSize = getConfig('tileSize');
      const footW = footprintSize * tileSize;
      const footH = footprintSize * tileSize;
      const baseX = gx * tileSize + footW * 0.5;
      const baseY = gy * tileSize + footH * 0.82;
      const count = Math.min(
        isLanding
          ? Math.max(3, Math.round(style.stepCount * 0.85))
          : style.stepCount,
        MAX_PARTICLES - sim.particles.length,
      );
      for (let i = 0; i < count; i++) {
        const color = style.stepColors[i % style.stepColors.length];
        const spreadX =
          (Math.random() - 0.5) *
          (isFinalBoss ? 48 : footprintSize > 1 ? 38 : 20);
        const backVx =
          -dirX * (26 + Math.random() * 44) + (Math.random() - 0.5) * 34;
        const backVy =
          style.idleMotion === 'steam' || style.idleMotion === 'ember'
            ? -(26 + Math.random() * 40)
            : -dirY * (18 + Math.random() * 34) -
              (isLanding ? 14 + Math.random() * 24 : 6 + Math.random() * 16);
        sim.particles.push({
          x: baseX + spreadX - dirX * (isLanding ? 0 : 8),
          y: baseY + (Math.random() - 0.5) * 10,
          vx: backVx,
          vy: backVy,
          life: 0,
          maxLife: 0.26 + Math.random() * 0.22,
          color,
          size:
            isFinalBoss || footprintSize > 1
              ? 3 + Math.floor(Math.random() * 3)
              : 2 + Math.floor(Math.random() * 3),
        });
      }
    },
    [],
  );

  const updatePartyVisibility = useCallback(
    (sim: SimState, scoutAlly?: {name: string; gx: number; gy: number}) => {
      const map = sim.map;
      const stairs = map.stairs;
      const stairsWasExplored = Boolean(
        stairs && map.explored[stairs.gy]?.[stairs.gx],
      );
      const chestWasExplored = new Map<string, boolean>();
      for (const c of sim.chests) {
        if (!c.opened) {
          chestWasExplored.set(c.uid, Boolean(map.explored[c.gy]?.[c.gx]));
        }
      }
      computePartyVisibility(
        map,
        getLivingPartyVisionSources(
          sim.party,
          sim.activeIndex,
          sim.player.gx,
          sim.player.gy,
        ),
        getConfig('sightRadius'),
      );
      sim.mapTerrainVersion += 1;
      if (map.isBossArenaFloor) return;
      let pinged = false;
      if (stairs && map.explored[stairs.gy]?.[stairs.gx]) {
        if (!stairsWasExplored && !sim.scoutedStairs && scoutAlly) {
          pushLog(`[SCOUT] ${scoutAlly.name} spotted the Stairs!`);
          spawnFloatingText(
            scoutAlly.gx,
            scoutAlly.gy - 0.35,
            'STAIRS SPOTTED!',
            '#22d3ee',
          );
          pinged = true;
        }
        sim.scoutedStairs = true;
      }
      for (const c of sim.chests) {
        if (c.opened || !map.explored[c.gy]?.[c.gx]) continue;
        if (!chestWasExplored.get(c.uid) && !sim.scoutedChestUids.has(c.uid)) {
          if (scoutAlly) {
            pushLog(`[SCOUT] ${scoutAlly.name} spotted a Cyber Data Chest!`);
            spawnFloatingText(
              scoutAlly.gx,
              scoutAlly.gy - 0.35,
              'CHEST SPOTTED!',
              '#facc15',
            );
            pinged = true;
          }
        }
        sim.scoutedChestUids.add(c.uid);
      }
      if (pinged) gameAudio.playConfirmSelect();
    },
    [pushLog, spawnFloatingText],
  );

  // Suspended delve persistence helpers
  const clearSuspendedRunState = useCallback(() => {
    if (debouncedSaveTimerRef.current !== null) {
      window.clearTimeout(debouncedSaveTimerRef.current);
      debouncedSaveTimerRef.current = null;
    }
    clearSuspendedRun();
    suspendedRunRef.current = null;
    setSuspendedRun(null);
  }, []);

  const persistActiveDelveNowRef = useRef<
    (syncReactState?: boolean) => SuspendedRunSave | null
  >(() => null);
  const cancelTurnSequenceRef = useRef<() => void>(() => {});
  const openStarterSelectRef = useRef<(origin: 'TITLE' | 'TOWN') => void>(
    () => {},
  );
  const resetAllInputsRef = useRef<() => void>(() => {});

  // Tutorial Controller Hook
  const tut = useTutorialController({
    simRef,
    viewModeRef,
    gameStateRef,
    townSaveRef,
    townResidentsRef,
    canvasDirtyRef,
    isPortalModalOpenRef,
    townCameraFittedRef,
    townUserTransformedRef,
    setViewMode,
    setGameState,
    setTownSave,
    setHasVisitedTown,
    setBuilderTab,
    setSelectedBuildingId,
    setIsInspectorOpen,
    setIsTypeChartOpen,
    setIsStatsOpen,
    setStatsPartyIdx,
    setIsPortalModalOpen,
    setConfirmPortalOverwrite,
    setPortalOverwritePreconfirmed,
    cancelTurnSequence: () => cancelTurnSequenceRef.current(),
    closeAllShowcaseModals: closeAllNonChoiceModals,
    clearTownBuildTools,
    resetAllInputsForOverlay: () => resetAllInputsRef.current(),
    persistActiveDelveNow: (syncReact) =>
      persistActiveDelveNowRef.current(syncReact),
    openStarterSelect: (origin) => openStarterSelectRef.current(origin),
    pushLog,
    spawnBurst,
    spawnFloatingText,
    triggerShake,
    syncHud,
    showTownToast,
  });

  const persistActiveDelveNow = useCallback(
    (syncReactState = false): SuspendedRunSave | null => {
      if (debouncedSaveTimerRef.current !== null) {
        window.clearTimeout(debouncedSaveTimerRef.current);
        debouncedSaveTimerRef.current = null;
      }
      if (
        tut.isTutorialSandboxRef.current ||
        tut.tutorialActiveRef.current ||
        viewModeRef.current !== 'DUNGEON' ||
        gameStateRef.current.status !== 'PLAYING'
      ) {
        return null;
      }
      const snapshot = serializeSimToSuspendedRun(
        simRef.current,
        gameStateRef.current.score,
        townBonusesRef.current.activeOverclockTier,
      );
      if (!snapshot) return null;
      saveSuspendedRun(snapshot);
      suspendedRunRef.current = snapshot;
      if (syncReactState) setSuspendedRun(snapshot);
      return snapshot;
    },
    [tut.isTutorialSandboxRef, tut.tutorialActiveRef],
  );
  persistActiveDelveNowRef.current = persistActiveDelveNow;

  const scheduleDebouncedDelveSave = useCallback(() => {
    if (
      tut.isTutorialSandboxRef.current ||
      tut.tutorialActiveRef.current ||
      viewModeRef.current !== 'DUNGEON' ||
      gameStateRef.current.status !== 'PLAYING'
    ) {
      return;
    }
    if (debouncedSaveTimerRef.current !== null) {
      window.clearTimeout(debouncedSaveTimerRef.current);
    }
    debouncedSaveTimerRef.current = window.setTimeout(() => {
      debouncedSaveTimerRef.current = null;
      persistActiveDelveNow(false);
    }, 600);
  }, [persistActiveDelveNow, tut.isTutorialSandboxRef, tut.tutorialActiveRef]);

  const anyModalOpen =
    isGameMenuOpen ||
    isHowToPlayOpen ||
    tut.isTutorialLauncherOpen ||
    isTitleSubModalOpen ||
    isInRunPngDexOpen ||
    isAbandonConfirmOpen ||
    isTypeChartOpen ||
    isBagOpen ||
    isMapModalOpen ||
    isInRunMovesOpen ||
    isStatsOpen ||
    isRelicsOpen ||
    isMoveCompilerOpen ||
    isEvolutionOverlayOpen ||
    isLevelUpChooserOpen ||
    isBranchEvoOpen ||
    isChestOfferOpen ||
    isRecruitOfferOpen ||
    isInspectorOpen ||
    isTownStatsOpen ||
    isKennelOpen ||
    isPortalModalOpen ||
    isResetConfirmOpen ||
    isSaveDataOpen ||
    isSignalTraderOpen ||
    colosseumTrialResult !== null ||
    isControlsOpen ||
    activeCutscene !== null;
  const anyModalOpenRef = useRef(anyModalOpen);
  anyModalOpenRef.current = anyModalOpen;

  const isFullScreenOpaqueModalOpen =
    isGameMenuOpen ||
    isHowToPlayOpen ||
    tut.isTutorialLauncherOpen ||
    isTitleSubModalOpen ||
    isInRunPngDexOpen ||
    isAbandonConfirmOpen ||
    isTypeChartOpen ||
    isMapModalOpen ||
    isMoveCompilerOpen ||
    isEvolutionOverlayOpen ||
    isBranchEvoOpen ||
    isInspectorOpen ||
    isTownStatsOpen ||
    isKennelOpen ||
    isPortalModalOpen ||
    isResetConfirmOpen ||
    isSaveDataOpen ||
    isSignalTraderOpen ||
    colosseumTrialResult !== null ||
    isControlsOpen ||
    activeCutscene !== null ||
    (viewMode === 'DUNGEON' &&
      (gameState.status === 'GAME_OVER' || gameState.status === 'VICTORY'));
  const isFullScreenOpaqueModalOpenRef = useRef(isFullScreenOpaqueModalOpen);
  isFullScreenOpaqueModalOpenRef.current = isFullScreenOpaqueModalOpen;

  const inputRef = useInput(canvasRef, !tut.tutorialActive, {
    width: canvasWidth,
    height: canvasHeight,
  });

  useTouchReset(
    touchRef,
    gameState.status,
    showTouchControls,
    anyModalOpen || tut.tutorialActive,
  );
  useSwipes(
    swipeRef,
    viewMode === 'DUNGEON' &&
      gameState.status === 'PLAYING' &&
      !anyModalOpen &&
      !tut.tutorialActive,
    pinchBlockUntilRef,
  );

  const resetAllInputs = useCallback(() => {
    Object.assign(touchRef.current, {
      stickX: 0,
      stickY: 0,
      stickActive: false,
      held: {},
      taps: {},
    });
    swipeRef.current = null;
    activePointersRef.current.clear();
    pinchStateRef.current.active = false;
    townPinchRef.current.active = false;
    townDragRef.current.active = false;
    townDragRef.current.pointerId = null;
    townDragRef.current.isPainting = false;
    townDragRef.current.lastPaintedKey = null;
    lastDirKeyRef.current = '';
    keyRepeatTimerRef.current = 0;
    waitKeyHeldRef.current = false;
    waitKeyRepeatTimerRef.current = 0;
    waitKeyBlockedUntilReleaseRef.current = false;
    pressedKeyCodesRef.current.clear();
    resetGamepadRepeatRef.current();
    if (inputRef.current) {
      inputRef.current.actions = {
        left: false,
        right: false,
        up: false,
        down: false,
        confirm: false,
        cancel: false,
        tap: false,
      };
      inputRef.current.pointer.down = false;
    }
  }, [inputRef]);
  resetAllInputsRef.current = resetAllInputs;

  // Choice modal 700ms anti-misclick arming guard
  const activeChoiceModalKey =
    viewMode === 'DUNGEON' && gameState.status === 'PLAYING'
      ? pendingEvolutionBatches.length > 0
        ? `evo_stage:${pendingEvolutionBatches[0].map((e) => `${e.partyUid}:${e.toSpecies.id}`).join(',')}`
        : pendingBranchEvolutions.length > 0
          ? `evo:${pendingBranchEvolutions[0].partyUid}:${pendingBranchEvolutions[0].newLevel}`
          : pendingMoveChoices.length > 0
            ? `lvl:${pendingMoveChoices[0].partyUid}:${pendingMoveChoices[0].newLevel}`
            : pendingChestOffer !== null
              ? `chest:${pendingChestOffer.chestUid}`
              : pendingRecruitOffers.length > 0
                ? `recruit:${pendingRecruitOffers[0].id}`
                : null
      : null;
  const activeChoiceModalKeyRef = useRef<string | null>(activeChoiceModalKey);
  activeChoiceModalKeyRef.current = activeChoiceModalKey;

  const isModalArmedNow = useCallback((): boolean => {
    if (!activeChoiceModalKeyRef.current) return true;
    return (
      modalArmedRef.current &&
      performance.now() - modalOpenTimestampRef.current >= MODAL_ARMING_MS
    );
  }, []);

  useEffect(() => {
    if (modalArmTimerRef.current !== null) {
      window.clearTimeout(modalArmTimerRef.current);
      modalArmTimerRef.current = null;
    }
    if (!activeChoiceModalKey) {
      modalArmedRef.current = true;
      setModalArmed(true);
      setSelectedBranchEvoId(null);
      setLevelUpStep('CHOICE');
      setSelectedLevelUpOption(null);
      setSelectedLevelUpSkillSlot(null);
      setSelectedLevelUpReplaceSlot(null);
      setSelectedChestItemId(null);
      setSelectedRecruitReplaceSlot(null);
      return;
    }
    resetAllInputs();
    if (
      typeof document !== 'undefined' &&
      document.activeElement instanceof HTMLElement
    ) {
      document.activeElement.blur();
    }
    setSelectedBranchEvoId(null);
    setLevelUpStep('CHOICE');
    setSelectedLevelUpOption(null);
    setSelectedLevelUpSkillSlot(null);
    setSelectedLevelUpReplaceSlot(null);
    setSelectedChestItemId(null);
    setSelectedRecruitReplaceSlot(null);
    modalOpenTimestampRef.current = performance.now();
    modalArmedRef.current = false;
    setModalArmed(false);
    modalArmTimerRef.current = window.setTimeout(() => {
      modalArmTimerRef.current = null;
      modalArmedRef.current = true;
      setModalArmed(true);
    }, MODAL_ARMING_MS);
    return () => {
      if (modalArmTimerRef.current !== null) {
        window.clearTimeout(modalArmTimerRef.current);
        modalArmTimerRef.current = null;
      }
    };
  }, [activeChoiceModalKey, resetAllInputs]);

  useEffect(() => {
    if (!activeChoiceModalKey) return;
    const onCaptureKeyDown = (e: KeyboardEvent) => {
      if (isModalArmedNow()) return;
      if (
        [
          '1',
          '2',
          '3',
          '4',
          '5',
          'Enter',
          ' ',
          'Space',
          'Tab',
          'q',
          'Q',
          'w',
          'a',
          's',
          'd',
          'W',
          'A',
          'S',
          'D',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'Escape',
        ].includes(e.key) ||
        e.code === 'Space'
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onCaptureKeyDown, true);
    return () => window.removeEventListener('keydown', onCaptureKeyDown, true);
  }, [activeChoiceModalKey, isModalArmedNow]);

  // Directional Hot/Cold Stairs Radar Sensor (Assist: On)
  const clearRadarTimer = useCallback(() => {
    if (radarTimeoutRef.current !== null) {
      window.clearTimeout(radarTimeoutRef.current);
      radarTimeoutRef.current = null;
    }
  }, []);

  const readStairsRadarSample = useCallback(() => {
    if (
      !assistOnRef.current ||
      viewModeRef.current !== 'DUNGEON' ||
      gameStateRef.current.status !== 'PLAYING' ||
      anyModalOpenRef.current
    ) {
      return null;
    }
    return computeStairsRadarSample(simRef.current, playerFacingDirRef.current);
  }, []);

  const fireStairsRadarPing = useCallback(
    (proximity: number, fdx: number, fdy: number) => {
      radarLastPingAtRef.current = performance.now();
      gameAudio.playStairsRadarDing(proximity);
      const sim = simRef.current;
      sim.radarPulses.push({
        gx: sim.player.gx,
        gy: sim.player.gy,
        dx: fdx,
        dy: fdy,
        proximity,
        life: 0,
        maxLife: 0.28,
      });
      if (sim.radarPulses.length > 6) sim.radarPulses.shift();
      canvasDirtyRef.current = true;
    },
    [],
  );

  const scheduleNextRadarBeat = useCallback(
    (delayMs: number) => {
      clearRadarTimer();
      radarTimeoutRef.current = window.setTimeout(() => {
        radarTimeoutRef.current = null;
        const sample = readStairsRadarSample();
        if (!sample || !sample.aligned) {
          radarWasAlignedRef.current = false;
          radarLastDistRef.current = sample ? sample.dist : null;
          return;
        }
        radarWasAlignedRef.current = true;
        radarLastDistRef.current = sample.dist;
        fireStairsRadarPing(sample.proximity, sample.fdx, sample.fdy);
        scheduleNextRadarBeat(sample.intervalMs);
      }, Math.max(140, Math.round(delayMs)));
    },
    [clearRadarTimer, fireStairsRadarPing, readStairsRadarSample],
  );

  const syncStairsRadar = useCallback(
    (opts?: {immediateCheck?: boolean}) => {
      const sample = readStairsRadarSample();
      if (!sample || !sample.aligned) {
        clearRadarTimer();
        radarWasAlignedRef.current = false;
        radarLastDistRef.current = sample ? sample.dist : null;
        return;
      }
      const wasAligned = radarWasAlignedRef.current;
      const prevDist = radarLastDistRef.current;
      const steppedCloser = prevDist !== null && sample.dist < prevDist - 0.01;
      radarWasAlignedRef.current = true;
      radarLastDistRef.current = sample.dist;
      const elapsedSincePing = performance.now() - radarLastPingAtRef.current;
      if (
        Boolean(opts?.immediateCheck) &&
        (!wasAligned || steppedCloser) &&
        elapsedSincePing >= 140
      ) {
        fireStairsRadarPing(sample.proximity, sample.fdx, sample.fdy);
        scheduleNextRadarBeat(sample.intervalMs);
      } else if (radarTimeoutRef.current === null) {
        scheduleNextRadarBeat(
          elapsedSincePing >= sample.intervalMs
            ? 140
            : Math.max(140, sample.intervalMs - elapsedSincePing),
        );
      }
    },
    [
      clearRadarTimer,
      fireStairsRadarPing,
      readStairsRadarSample,
      scheduleNextRadarBeat,
    ],
  );

  useEffect(() => {
    const active =
      assistOn &&
      viewMode === 'DUNGEON' &&
      gameState.status === 'PLAYING' &&
      !anyModalOpen;
    if (!active) {
      clearRadarTimer();
      radarWasAlignedRef.current = false;
      radarLastDistRef.current = null;
      return;
    }
    syncStairsRadar({immediateCheck: true});
    return () => clearRadarTimer();
  }, [
    assistOn,
    viewMode,
    gameState.status,
    anyModalOpen,
    gameState.level,
    clearRadarTimer,
    syncStairsRadar,
  ]);

  // Species Unlock & Codex Discovery helpers
  const unlockSpeciesInTown = useCallback(
    (speciesId: number): boolean => {
      if (isUntameableSpecies(speciesId)) return false;
      const sim = simRef.current;
      const already =
        townSaveRef.current.kennelRoster.some(
          (m) => m.speciesId === speciesId,
        ) || sim.newlyUnlocked.some((m) => m.speciesId === speciesId);
      if (already) return false;
      const entry = createUnlockEntry(speciesId);
      sim.newlyUnlocked.push(entry);
      sim.stats.recruitedCount += 1;
      updateTownSave((prev) => {
        if (prev.kennelRoster.some((m) => m.speciesId === speciesId))
          return prev;
        const nextRoster = [...prev.kennelRoster, entry];
        return {
          ...prev,
          kennelRoster: nextRoster,
          discoveredSpeciesIds: Array.from(
            new Set([
              ...(prev.discoveredSpeciesIds ?? []),
              ...nextRoster.map((m) => m.speciesId),
              ...(prev.encounteredGodIds ?? []),
            ]),
          ).sort((a, b) => a - b),
        };
      });
      return true;
    },
    [updateTownSave],
  );

  const recordEncounteredGodBoss = useCallback(
    (speciesId: number): boolean => {
      if (!GOD_PHASE_IDS.includes(speciesId)) return false;
      const sim = simRef.current;
      if (!sim.encounteredGodsThisRun.includes(speciesId)) {
        sim.encounteredGodsThisRun.push(speciesId);
      }
      if ((townSaveRef.current.encounteredGodIds ?? []).includes(speciesId)) {
        return false;
      }
      if (!sim.newlyEncounteredGods.includes(speciesId)) {
        sim.newlyEncounteredGods.push(speciesId);
      }
      updateTownSave((prev) => {
        const prevGods = prev.encounteredGodIds ?? [];
        if (prevGods.includes(speciesId)) return prev;
        const nextGods = [...prevGods, speciesId].sort((a, b) => a - b);
        const playableIds = prev.kennelRoster
          .filter((m) => !isUntameableSpecies(m.speciesId))
          .map((m) => m.speciesId);
        return {
          ...prev,
          encounteredGodIds: nextGods,
          discoveredSpeciesIds: Array.from(
            new Set([
              ...(prev.discoveredSpeciesIds ?? []),
              ...playableIds,
              ...nextGods,
            ]),
          ).sort((a, b) => a - b),
        };
      });
      return true;
    },
    [updateTownSave],
  );

  const recordDiscoveredBossInDex = useCallback(
    (speciesId: number) => {
      if (!SPECIES_BY_ID[speciesId]) return;
      updateTownSave((prev) => {
        if ((prev.discoveredSpeciesIds ?? []).includes(speciesId)) return prev;
        return {
          ...prev,
          discoveredSpeciesIds: Array.from(
            new Set([...(prev.discoveredSpeciesIds ?? []), speciesId]),
          ).sort((a, b) => a - b),
        };
      });
    },
    [updateTownSave],
  );

  const enqueueEvolutionBatch = useCallback((items: EvolutionStageItem[]) => {
    if (items.length === 0) return;
    const coalesced: EvolutionStageItem[] = [];
    for (const item of items) {
      const idx = coalesced.findIndex((e) => e.partyUid === item.partyUid);
      if (idx >= 0) {
        coalesced[idx] = {
          ...coalesced[idx],
          toSpecies: item.toSpecies,
          newStats: item.newStats,
          level: item.level,
          gainedNewType: coalesced[idx].gainedNewType || item.gainedNewType,
        };
      } else {
        coalesced.push(item);
      }
    }
    ensureSpeciesSpritesLoaded(
      coalesced.flatMap((i) => [i.fromSpecies.id, i.toSpecies.id]),
      {priority: true},
    );
    setPendingEvolutionBatches((prev) => [...prev, coalesced]);
  }, []);

  const enqueueBranchEvolutions = useCallback(
    (entries: PendingBranchEvolution[]) => {
      if (entries.length === 0) return;
      preloadMonsterImages(EMBRAURA_BRANCH_IDS);
      setPendingBranchEvolutions((prev) => {
        const next = [...prev];
        let changed = false;
        for (const entry of entries) {
          const idx = next.findIndex((i) => i.partyUid === entry.partyUid);
          if (idx >= 0) {
            next[idx] = {...next[idx], ...entry};
            changed = true;
          } else {
            next.push(entry);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    },
    [],
  );

  const isGameplayBlockedNow = useCallback(
    () =>
      tut.tutorialActiveRef.current ||
      viewModeRef.current !== 'DUNGEON' ||
      gameStateRef.current.status !== 'PLAYING' ||
      anyModalOpenRef.current,
    [tut.tutorialActiveRef],
  );

  // Dungeon Actions Hook (Godot `DungeonController`)
  const dungeonActionsRef = useRef<ReturnType<typeof useDungeonActions> | null>(
    null,
  );
  const getCombatContext = useCallback((): CombatContext => {
    const da = dungeonActionsRef.current;
    return {
      sim: simRef.current,
      bonuses: townBonusesRef.current,
      townSave: townSaveRef.current,
      isTurnResolving: () => Boolean(da?.isTurnResolvingRef.current),
      pushLog,
      spawnBurst,
      spawnFloatingText,
      triggerShake,
      updatePartyVisibility,
      spawnStepParticles,
      addScore: (delta) =>
        setGameState((prev) => ({...prev, score: prev.score + delta})),
      setGameStatus: (status) => setGameState((prev) => ({...prev, status})),
      unlockSpeciesInTown,
      recordEncounteredGodBoss,
      recordDiscoveredBossInDex,
      queueEvolutionBatch: (items) => {
        if (da?.isTurnResolvingRef.current) {
          for (const item of items) {
            const idx = da.deferredModalsRef.current.evolutions.findIndex(
              (e) => e.partyUid === item.partyUid,
            );
            if (idx >= 0) {
              da.deferredModalsRef.current.evolutions[idx] = {
                ...da.deferredModalsRef.current.evolutions[idx],
                toSpecies: item.toSpecies,
                newStats: item.newStats,
                level: item.level,
                gainedNewType:
                  da.deferredModalsRef.current.evolutions[idx].gainedNewType ||
                  item.gainedNewType,
              };
            } else {
              da.deferredModalsRef.current.evolutions.push(item);
            }
          }
        } else {
          enqueueEvolutionBatch(items);
        }
      },
      queueBranchEvolutions: (entries) => {
        if (da?.isTurnResolvingRef.current) {
          da.deferredModalsRef.current.branchEvos.push(...entries);
        } else {
          enqueueBranchEvolutions(entries);
        }
      },
      queueMoveChoices: (entries) => {
        if (da?.isTurnResolvingRef.current) {
          da.deferredModalsRef.current.moveChoices.push(...entries);
        } else {
          setPendingMoveChoices((prev) => [...prev, ...entries]);
        }
      },
      queueRecruitOffer: (offer) => {
        if (da?.isTurnResolvingRef.current) {
          da.deferredModalsRef.current.recruitOffers.push(offer);
        } else {
          setPendingRecruitOffers((prev) => [...prev, offer]);
        }
      },
      onStairsUnlocked: () => {
        radarWasAlignedRef.current = false;
        radarLastDistRef.current = null;
        syncStairsRadar({immediateCheck: true});
      },
      persistActiveDelveNow,
    };
  }, [
    enqueueBranchEvolutions,
    enqueueEvolutionBatch,
    persistActiveDelveNow,
    pushLog,
    recordDiscoveredBossInDex,
    recordEncounteredGodBoss,
    spawnBurst,
    spawnFloatingText,
    spawnStepParticles,
    syncStairsRadar,
    triggerShake,
    unlockSpeciesInTown,
    updatePartyVisibility,
  ]);

  const da = useDungeonActions({
    simRef,
    viewModeRef,
    gameStateRef,
    townSaveRef,
    townBonusesRef,
    anyModalOpenRef,
    tutorialActiveRef: tut.tutorialActiveRef,
    swipeRef,
    playerFacingDirRef,
    radarWasAlignedRef,
    radarLastDistRef,
    canvasDirtyRef,
    skipCooldownTickRef,
    justUsedCooldownSlotsRef,
    pendingChestOffer,
    pendingRecruitOffers,
    isModalArmedNow,
    isGameplayBlockedNow,
    getCombatContext,
    syncStairsRadar,
    setGameState,
    updateTownSave,
    enqueueEvolutionBatch,
    enqueueBranchEvolutions,
    setPendingMoveChoices,
    setPendingBranchEvolutions,
    setPendingChestOffer,
    setPendingRecruitOffers,
    setLevelUpStep,
    setSelectedLevelUpOption,
    setSelectedLevelUpSkillSlot,
    setSelectedLevelUpReplaceSlot,
    setSelectedBranchEvoId,
    setSelectedChestItemId,
    setSelectedRecruitReplaceSlot,
    setSkillMenuEquipMoveId,
    setSkillMenuConfirmSwap,
    setInRunMoveConfirmReplace,
    setIsBagOpen,
    triggerFloor100Cutscene: () =>
      setActiveCutscene({
        kind: 'floor100',
        mode: 'encounter',
        lines: FLOOR_100_CUTSCENE_LINES,
      }),
    syncHud,
    persistActiveDelveNow,
    scheduleDebouncedDelveSave,
    unlockSpeciesInTown,
  });
  dungeonActionsRef.current = da;
  cancelTurnSequenceRef.current = da.cancelTurnSequence;

  // Audio, Zoom & Cutscene Handlers
  const handleAutoplayBlockedChange = useCallback((blocked: boolean) => {
    if (bgmAutoplayBlockedRef.current && !blocked) {
      lastAutoplayUnlockedAtRef.current = performance.now();
    }
    bgmAutoplayBlockedRef.current = blocked;
    setBgmAutoplayBlocked(blocked);
  }, []);

  const toggleAllAudio = useCallback(() => {
    const justUnlocked =
      performance.now() - lastAutoplayUnlockedAtRef.current < 450;
    if (sfxMutedRef.current || musicMutedRef.current) {
      gameAudio.setMuted(false);
      gameAudio.resume();
      setSfxMuted(false);
      setMusicMuted(false);
      setAudioUnlockTick((t) => t + 1);
      gameAudio.playConfirmSelect();
    } else if (bgmAutoplayBlockedRef.current || justUnlocked) {
      gameAudio.setMuted(false);
      gameAudio.resume();
      setAudioUnlockTick((t) => t + 1);
      gameAudio.playConfirmSelect();
    } else {
      gameAudio.setMuted(true);
      setSfxMuted(true);
      setMusicMuted(true);
    }
  }, []);

  const notifyZoomChanged = useCallback((nextZoom: number) => {
    setZoomDisplay(Math.round(nextZoom * 100) / 100);
    setZoomPillVisible(true);
    if (zoomFadeTimerRef.current !== null)
      window.clearTimeout(zoomFadeTimerRef.current);
    zoomFadeTimerRef.current = window.setTimeout(() => {
      setZoomPillVisible(false);
      zoomFadeTimerRef.current = null;
    }, 1200);
  }, []);

  const resetCameraZoom = useCallback(() => {
    const defZoom = getConfig('defaultCameraZoom');
    simRef.current.targetZoom = defZoom;
    notifyZoomChanged(defZoom);
    gameAudio.playCrispClick();
  }, [notifyZoomChanged]);

  const handleUpdateControlConfig = useCallback(
    (next: ControlConfig, notice?: string | null) => {
      controlConfigRef.current = next;
      setControlConfig(next);
      saveControlConfig(next);
      updateTownSave((prev) => ({...prev, controlConfig: next}));
      if (notice !== undefined) setControlsNotice(notice);
    },
    [updateTownSave],
  );

  const openControlsModal = useCallback(
    (preferredTab?: 'gamepad' | 'keyboard') => {
      setIsGameMenuOpen(false);
      setControlsNotice(null);
      setCapturingControl(null);
      if (preferredTab) setControlsTab(preferredTab);
      setIsControlsOpen(true);
      gameAudio.playCrispClick();
    },
    [],
  );

  const openStatsInspector = useCallback((partyIdx?: number) => {
    setIsTypeChartOpen(false);
    setIsBagOpen(false);
    setIsMapModalOpen(false);
    setIsInRunMovesOpen(false);
    setIsRelicsOpen(false);
    setSkillMenuEquipMoveId(null);
    setSkillMenuConfirmSwap(null);
    setStatsPartyIdx(partyIdx ?? simRef.current.activeIndex);
    setIsStatsOpen(true);
    gameAudio.playCrispClick();
  }, []);

  // Lifecycle & Mode Transitions
  const commitRunRewards = useCallback(
    (won: boolean) => {
      if (runCommittedRef.current) return;
      runCommittedRef.current = true;
      const sim = simRef.current;
      const echoesEarned = Math.max(0, sim.stats.echoesCollected);
      const seenUnlocked = new Set<number>();
      const newlyUnlocked: SavedMonster[] = [];
      for (const u of sim.newlyUnlocked) {
        if (!isUntameableSpecies(u.speciesId) && !seenUnlocked.has(u.speciesId)) {
          seenUnlocked.add(u.speciesId);
          newlyUnlocked.push(createUnlockEntry(u.speciesId));
        }
      }
      const encounteredGods = Array.from(
        new Set(
          sim.encounteredGodsThisRun.filter((id) => GOD_PHASE_IDS.includes(id)),
        ),
      ).sort((a, b) => a - b);
      const newlyEncounteredGods = Array.from(
        new Set(
          sim.newlyEncounteredGods.filter((id) => GOD_PHASE_IDS.includes(id)),
        ),
      ).sort((a, b) => a - b);
      const nextBanked = townSaveRef.current.bankedCodeEchoes + echoesEarned;
      const floorsReached = Math.max(
        sim.floor,
        sim.stats.floorsCleared + (won ? 0 : 1),
      );
      const dividendEarned = computePostRunDividendCE(
        townSaveRef.current,
        floorsReached,
      );

      updateTownSave((prev) => {
        const existingSpecies = new Set<number>(
          prev.kennelRoster
            .filter((m) => !isUntameableSpecies(m.speciesId))
            .map((m) => m.speciesId),
        );
        const mergedRoster = prev.kennelRoster.filter(
          (m) => !isUntameableSpecies(m.speciesId),
        );
        for (const entry of newlyUnlocked) {
          if (!existingSpecies.has(entry.speciesId)) {
            existingSpecies.add(entry.speciesId);
            mergedRoster.push(entry);
          }
        }
        const mergedGods = Array.from(
          new Set([...(prev.encounteredGodIds ?? []), ...encounteredGods]),
        ).sort((a, b) => a - b);
        const mergedDiscovered = Array.from(
          new Set([
            ...(prev.discoveredSpeciesIds ?? []),
            ...mergedRoster.map((m) => m.speciesId),
            ...mergedGods,
          ]),
        ).sort((a, b) => a - b);
        const mergedRelics = Array.from(
          new Set([
            ...(prev.discoveredRelics ?? []).map((id) =>
              normalizeRelicCodexId(id),
            ),
            ...sim.runItems.map((r) => normalizeRelicCodexId(r.itemId)),
          ]),
        ).sort();
        const kioskBld = prev.buildings.find((b) => b.type === 'data_kiosk');
        const nextKioskOffer = kioskBld
          ? rollKioskDiscountItem(
              kioskBld.level,
              getBuildingWorkerStats(prev, kioskBld.id, 'data_kiosk')
                .affinityBonusPct,
            )
          : null;
        const postRunBase: TownSaveState = {
          ...prev,
          bankedCodeEchoes: prev.bankedCodeEchoes + echoesEarned,
          pendingDividendCE: Math.min(
            2500,
            (prev.pendingDividendCE ?? 0) + dividendEarned,
          ),
          kennelRoster: mergedRoster,
          encounteredGodIds: mergedGods,
          discoveredSpeciesIds: mergedDiscovered,
          discoveredRelics: mergedRelics,
          totalRuns: prev.totalRuns + 1,
          totalVictories: prev.totalVictories + (won ? 1 : 0),
          bestFloor: Math.max(
            prev.bestFloor ?? 0,
            won ? sim.targetDepth : sim.stats.floorsCleared,
          ),
          preloadedRelicId: null,
          activePrototypeMod: null,
          colosseumTrialReady: true,
          kioskDiscountItem: nextKioskOffer,
          pendingCrateOrbs: 0,
          pendingCrateChips: 0,
        };
        return {
          ...postRunBase,
          activeStreetEvents: spawnPostRunStreetEvents(postRunBase, true),
        };
      });

      setLastRunSummary({
        echoesEarned,
        bankedTotal: nextBanked,
        dividendEarned,
        newlyUnlocked,
        encounteredGods,
        newlyEncounteredGods,
      });
    },
    [updateTownSave],
  );

  const startRun = useCallback(
    (
      level: number,
      score: number,
      depthOverride?: number,
      preserveTownState = false,
    ) => {
      da.cancelTurnSequence();
      const bonuses = townBonusesRef.current;
      const targetDepth = Math.max(
        MIN_DELVE_DEPTH,
        Math.min(
          bonuses.maxUnlockedDepth,
          Math.floor(
            depthOverride ?? bonuses.selectedDelveDepth ?? BASE_MAX_FLOOR,
          ),
        ),
      );
      const clampedLevel = Math.max(1, Math.min(level, targetDepth));
      levelStartScoreRef.current = score;
      prevLevelRef.current = clampedLevel;
      runWonRef.current = false;
      runCommittedRef.current = false;
      justUsedCooldownSlotsRef.current.clear();
      setLastRunSummary(null);

      simRef.current = buildInitialSim(
        clampedLevel,
        townSaveRef.current,
        bonuses,
        targetDepth,
      );
      if (!preserveTownState) {
        updateTownSave((prev) => ({
          ...prev,
          activeStreetEvents: [],
          kioskDiscountItem: null,
          pendingCrateOrbs: 0,
          pendingCrateChips: 0,
        }));
      }
      syncPlayerCombatSpeedState(simRef.current, true);
      ensureSpeciesSpritesLoaded(collectActiveSimSpeciesIds(simRef.current), {
        priority: true,
      });
      if (isBossFloor(clampedLevel, targetDepth)) {
        simRef.current.player.lastDir = {dx: 0, dy: -1};
      }
      playerFacingDirRef.current = {...simRef.current.player.lastDir};
      radarWasAlignedRef.current = false;
      radarLastDistRef.current = null;
      if (clampedLevel === GOD_GAUNTLET_FLOOR) {
        recordEncounteredGodBoss(GOD_PHASE_IDS[0]);
        simRef.current.floor100IntroSeen = true;
        setActiveCutscene({
          kind: 'floor100',
          mode: 'encounter',
          lines: FLOOR_100_CUTSCENE_LINES,
        });
      } else {
        setActiveCutscene(null);
      }
      clearMinimapCache();
      if (!preserveTownState) clearSuspendedRunState();
      closeAllNonChoiceModals();
      setIsAbandonConfirmOpen(false);
      setSaveDelveFeedback(null);
      setConfirmPortalOverwrite(false);
      setPendingEvolutionBatches([]);
      setPendingMoveChoices([]);
      setPendingBranchEvolutions([]);
      setPendingChestOffer(null);
      setPendingRecruitOffers([]);
      setIsSaveDataOpen(false);
      setIsControlsOpen(false);
      setCapturingControl(null);
      activePointersRef.current.clear();
      pinchStateRef.current.active = false;
      setZoomDisplay(getConfig('defaultCameraZoom'));
      setZoomPillVisible(false);

      viewModeRef.current = 'DUNGEON';
      setViewMode('DUNGEON');
      gameStateRef.current = {
        ...gameStateRef.current,
        status: 'PLAYING',
        level: clampedLevel,
        score,
      };
      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level: clampedLevel,
        score,
      }));
      syncHud();
      if (!preserveTownState) persistActiveDelveNow(true);

      const armed = tut.armedDungeonTutorialRef.current;
      tut.armedDungeonTutorialRef.current = null;
      if (armed) tut.startTutorial('dungeon', armed.autoTour);
      else {
        tut.tutorialTitlePreviewRef.current = false;
        tut.stopTutorialClean(false, false);
      }
      if (sdk) sdk.startGame();
    },
    [
      clearSuspendedRunState,
      closeAllNonChoiceModals,
      da,
      persistActiveDelveNow,
      recordEncounteredGodBoss,
      sdk,
      syncHud,
      tut,
      updateTownSave,
    ],
  );

  const resumeSuspendedDelve = useCallback(() => {
    da.cancelTurnSequence();
    const saved = suspendedRunRef.current ?? loadSuspendedRun();
    if (!saved) {
      gameAudio.playErrorBuzz();
      return;
    }
    const hydrated = hydrateSimFromSuspendedRun(saved);
    if (!hydrated) {
      clearSuspendedRunState();
      gameAudio.playErrorBuzz();
      return;
    }
    clearMinimapCache();
    levelStartScoreRef.current = saved.score;
    prevLevelRef.current = saved.floorNum;
    runWonRef.current = false;
    runCommittedRef.current = false;
    justUsedCooldownSlotsRef.current.clear();
    setLastRunSummary(null);
    simRef.current = hydrated;
    playerFacingDirRef.current = {...hydrated.player.lastDir};
    radarWasAlignedRef.current = false;
    radarLastDistRef.current = null;
    syncPlayerCombatSpeedState(simRef.current, true);
    ensureSpeciesSpritesLoaded(collectActiveSimSpeciesIds(hydrated), {
      priority: true,
    });
    if (saved.floorNum === GOD_GAUNTLET_FLOOR) {
      recordEncounteredGodBoss(GOD_PHASE_IDS[0]);
    }
    const resumedBranchEvos: PendingBranchEvolution[] = [];
    hydrated.party.forEach((m, idx) => {
      if (m && m.hp > 0 && canTriggerBranchEvolution(m)) {
        resumedBranchEvos.push({
          partyUid: m.uid,
          partyIndex: idx,
          newLevel: m.level,
          memberName: m.name,
          slotBadge: getPartyMemberSlotBadge(m, idx, hydrated.activeIndex),
        });
      }
    });
    if (resumedBranchEvos.length > 0) preloadMonsterImages(EMBRAURA_BRANCH_IDS);

    setActiveCutscene(null);
    closeAllNonChoiceModals();
    setIsAbandonConfirmOpen(false);
    setSaveDelveFeedback(null);
    setConfirmPortalOverwrite(false);
    setPendingEvolutionBatches([]);
    setPendingMoveChoices([]);
    setPendingBranchEvolutions(resumedBranchEvos);
    setPendingChestOffer(null);
    setPendingRecruitOffers([]);
    setIsSaveDataOpen(false);
    setIsControlsOpen(false);
    setCapturingControl(null);
    activePointersRef.current.clear();
    pinchStateRef.current.active = false;
    setZoomDisplay(getConfig('defaultCameraZoom'));
    setZoomPillVisible(false);

    viewModeRef.current = 'DUNGEON';
    setViewMode('DUNGEON');
    gameStateRef.current = {
      ...gameStateRef.current,
      status: 'PLAYING',
      level: saved.floorNum,
      score: saved.score,
    };
    setGameState((prev) => ({
      ...prev,
      status: 'PLAYING',
      level: saved.floorNum,
      score: saved.score,
    }));
    canvasDirtyRef.current = true;
    syncHud();
    gameAudio.playLevelUpStinger();
    tut.stopTutorialClean(false, false);
    if (sdk) sdk.startGame();
  }, [
    clearSuspendedRunState,
    closeAllNonChoiceModals,
    da,
    recordEncounteredGodBoss,
    sdk,
    syncHud,
    tut,
  ]);

  const enterTownHub = useCallback(() => {
    da.cancelTurnSequence();
    setHasVisitedTown(true);
    if (
      viewModeRef.current === 'DUNGEON' &&
      gameStateRef.current.status === 'PLAYING' &&
      !tut.tutorialTitlePreviewRef.current
    ) {
      persistActiveDelveNow(true);
    }
    setActiveCutscene(null);
    closeAllNonChoiceModals();
    tut.setIsTutorialLauncherOpen(false);
    setIsAbandonConfirmOpen(false);
    setSaveDelveFeedback(null);
    setConfirmPortalOverwrite(false);
    setPendingEvolutionBatches([]);
    setPendingMoveChoices([]);
    setPendingBranchEvolutions([]);
    setPendingChestOffer(null);
    setPendingRecruitOffers([]);
    setIsResetConfirmOpen(false);
    setIsSaveDataOpen(false);
    setIsControlsOpen(false);
    setCapturingControl(null);
    setBuilderTab('structures');
    resetAllInputs();
    townSuppressClickRef.current = false;
    townVisitGiftsRef.current = 0;
    townCameraFittedRef.current = false;
    townUserTransformedRef.current = false;
    townTurretZapsRef.current = [];
    townPopupsRef.current = [];
    townWorkerBubblesRef.current = [];
    turretZapTimerRef.current = 1.2;

    const curTown = townSaveRef.current;
    const hasUnresolvedEvents = (curTown.activeStreetEvents ?? []).some(
      (ev) => !ev.resolved,
    );
    const kioskBld = curTown.buildings.find((b) => b.type === 'data_kiosk');
    if (!hasUnresolvedEvents || (kioskBld && !curTown.kioskDiscountItem)) {
      updateTownSave((prev) => {
        const kBld = prev.buildings.find((b) => b.type === 'data_kiosk');
        return {
          ...prev,
          activeStreetEvents: hasUnresolvedEvents
            ? prev.activeStreetEvents
            : spawnPostRunStreetEvents(prev, true),
          kioskDiscountItem:
            prev.kioskDiscountItem ??
            (kBld
              ? rollKioskDiscountItem(
                  kBld.level,
                  getBuildingWorkerStats(prev, kBld.id, 'data_kiosk')
                    .affinityBonusPct,
                )
              : null),
        };
      });
    }
    townResidentsRef.current = syncTownResidents(
      townResidentsRef.current,
      townSaveRef.current,
    );
    viewModeRef.current = 'TOWN';
    setViewMode('TOWN');
    gameStateRef.current = {
      ...gameStateRef.current,
      status: 'START',
      level: 1,
      score: 0,
    };
    setGameState((prev) => ({...prev, status: 'START', level: 1, score: 0}));
    canvasDirtyRef.current = true;
    gameAudio.playConfirmSelect();

    const armedTown = tut.armedTownTutorialRef.current;
    tut.armedTownTutorialRef.current = null;
    if (armedTown) tut.startTutorial('town', armedTown.autoTour);
    else if (!tut.tutorialActiveRef.current) tut.stopTutorialClean(false, false);
  }, [
    closeAllNonChoiceModals,
    da,
    persistActiveDelveNow,
    resetAllInputs,
    tut,
    updateTownSave,
  ]);

  const returnToTitleScreen = useCallback(() => {
    da.cancelTurnSequence();
    tut.stopTutorialClean(false, false);
    setActiveCutscene(null);
    closeAllNonChoiceModals();
    setIsAbandonConfirmOpen(false);
    setSaveDelveFeedback(null);
    setConfirmPortalOverwrite(false);
    setPendingEvolutionBatches([]);
    setPendingMoveChoices([]);
    setPendingBranchEvolutions([]);
    setPendingChestOffer(null);
    setPendingRecruitOffers([]);
    setIsResetConfirmOpen(false);
    setIsSaveDataOpen(false);
    setIsControlsOpen(false);
    setCapturingControl(null);
    resetAllInputs();
    viewModeRef.current = 'TITLE';
    setViewMode('TITLE');
    gameStateRef.current = {...gameStateRef.current, status: 'START'};
    setGameState((prev) => ({...prev, status: 'START'}));
    gameAudio.playCrispClick();
  }, [closeAllNonChoiceModals, da, resetAllInputs, tut]);

  const initGame = useCallback(() => {
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(1, 0);
    }
  }, [startRun, persistenceEnabled]);

  const openStarterSelect = useCallback(
    (origin: 'TITLE' | 'TOWN') => {
      da.cancelTurnSequence();
      if (tut.tutorialActiveRef.current) tut.stopTutorialClean(true, false);
      starterReturnTargetRef.current = origin;
      closeAllNonChoiceModals();
      tut.setIsTutorialLauncherOpen(false);
      setIsResetConfirmOpen(false);
      setIsSaveDataOpen(false);
      setIsControlsOpen(false);
      setCapturingControl(null);
      resetAllInputs();
      townSuppressClickRef.current = false;
      gameStateRef.current = {...gameStateRef.current, status: 'START'};
      setGameState((prev) =>
        prev.status === 'START' ? prev : {...prev, status: 'START'},
      );
      viewModeRef.current = 'STARTER_SELECT';
      setViewMode('STARTER_SELECT');
    },
    [closeAllNonChoiceModals, da, resetAllInputs, tut],
  );
  openStarterSelectRef.current = openStarterSelect;

  const handleConfirmStarter = useCallback(
    (chosenSpeciesId: number) => {
      const unlockEntry = createUnlockEntry(chosenSpeciesId);
      const prev = townSaveRef.current;
      const mergedRoster = prev.kennelRoster.some(
        (m) => m.speciesId === chosenSpeciesId,
      )
        ? prev.kennelRoster
        : [unlockEntry, ...prev.kennelRoster];
      const nextSave: TownSaveState = {
        ...prev,
        hasChosenStarter: true,
        starterSpeciesId: chosenSpeciesId,
        kennelRoster: mergedRoster,
        activeSquadIds: [unlockEntry.uid],
        discoveredSpeciesIds: Array.from(
          new Set([
            ...(prev.discoveredSpeciesIds ?? []),
            ...mergedRoster.map((m) => m.speciesId),
            ...(prev.encounteredGodIds ?? []),
          ]),
        ).sort((a, b) => a - b),
      };
      townSaveRef.current = nextSave;
      setTownSave(nextSave);
      saveTownSave(nextSave);
      gameAudio.playLevelUpStinger();
      gameAudio.playPowerupChime();
      startRun(1, 0);
    },
    [startRun],
  );

  const handleStarterSelectBack = useCallback(() => {
    const dest = starterReturnTargetRef.current;
    gameStateRef.current = {...gameStateRef.current, status: 'START'};
    setGameState((prev) =>
      prev.status === 'START' ? prev : {...prev, status: 'START'},
    );
    if (dest === 'TOWN') {
      setBuilderTab('structures');
      clearTownBuildTools();
      townCameraFittedRef.current = false;
      townUserTransformedRef.current = false;
      townSuppressClickRef.current = false;
      canvasDirtyRef.current = true;
    }
    viewModeRef.current = dest;
    setViewMode(dest);
  }, [clearTownBuildTools]);

  usePlaygroundGameLifecycle(gameState, sdk);

  // Effects: Level score sync, Game Over / Victory commit, Back key, Auto-save, Resize, Cache disposal, Sprite loading
  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      da.cancelTurnSequence();
      tut.stopTutorialClean(false, false);
      runWonRef.current = true;
      clearSuspendedRunState();
      commitRunRewards(true);
      gameAudio.playVictoryFanfare();
    } else if (gameState.status === 'GAME_OVER') {
      da.cancelTurnSequence();
      tut.stopTutorialClean(false, false);
      clearSuspendedRunState();
      commitRunRewards(false);
      gameAudio.playDefeatMotif();
    }
  }, [gameState.status, clearSuspendedRunState, commitRunRewards, da, tut]);

  useEffect(() => {
    const canHandleBackKey =
      viewMode !== 'TITLE' || gameState.status !== 'START' || anyModalOpen;
    (window as CustomWindow).canHandleBackKey = canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY', value: canHandleBackKey},
        '*',
      );
    }
  }, [viewMode, gameState.status, anyModalOpen]);

  useEffect(() => {
    const flushSaveSync = () => {
      if (
        viewModeRef.current === 'DUNGEON' &&
        gameStateRef.current.status === 'PLAYING'
      ) {
        persistActiveDelveNow(false);
      }
    };
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSaveSync();
        wasThrottledRef.current = true;
      } else {
        canvasDirtyRef.current = true;
      }
    };
    window.addEventListener('beforeunload', flushSaveSync);
    window.addEventListener('pagehide', flushSaveSync);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('beforeunload', flushSaveSync);
      window.removeEventListener('pagehide', flushSaveSync);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [persistActiveDelveNow]);

  useEffect(() => {
    if (
      assetsReady &&
      !autoStartPending &&
      viewMode === 'TITLE' &&
      gameState.status === 'START' &&
      !introTriggerAttemptedRef.current &&
      !hasSeenIntroCutscene()
    ) {
      introTriggerAttemptedRef.current = true;
      setActiveCutscene({
        kind: 'intro',
        mode: 'disembodied',
        lines: INTRO_CUTSCENE_LINES,
      });
    }
  }, [assetsReady, autoStartPending, viewMode, gameState.status]);

  useEffect(() => {
    if (activeCutscene) resetAllInputs();
  }, [activeCutscene, resetAllInputs]);

  useEffect(() => {
    if (showTouchControls) {
      activeInputModeRef.current = 'touch';
      setActiveInputMode('touch');
    } else if (activeInputModeRef.current === 'touch') {
      activeInputModeRef.current = 'keyboard';
      setActiveInputMode('keyboard');
    }
  }, [showTouchControls]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.classList.toggle(
        'pngmon-gamepad-active',
        activeInputMode === 'gamepad',
      );
    }
  }, [activeInputMode]);

  useEffect(() => {
    const onPointerSwitch = (e: PointerEvent) => {
      const next: ActiveInputMode =
        e.pointerType === 'touch' || e.pointerType === 'pen'
          ? 'touch'
          : 'keyboard';
      if (activeInputModeRef.current !== next) {
        activeInputModeRef.current = next;
        setActiveInputMode(next);
      }
    };
    const onKeyDownTrack = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.isContentEditable || el?.closest?.('input, textarea, select'))
        return;
      if (e.code) pressedKeyCodesRef.current.add(e.code);
      if (activeInputModeRef.current !== 'keyboard') {
        activeInputModeRef.current = 'keyboard';
        setActiveInputMode('keyboard');
      }
    };
    const onKeyUpTrack = (e: KeyboardEvent) => {
      if (e.code) pressedKeyCodesRef.current.delete(e.code);
    };
    const clearKeys = () => {
      pressedKeyCodesRef.current.clear();
      waitKeyHeldRef.current = false;
      waitKeyRepeatTimerRef.current = 0;
      waitKeyBlockedUntilReleaseRef.current = false;
    };
    const onVis = () => {
      if (document.hidden) clearKeys();
    };
    window.addEventListener('pointerdown', onPointerSwitch, true);
    window.addEventListener('keydown', onKeyDownTrack, true);
    window.addEventListener('keyup', onKeyUpTrack, true);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pointerdown', onPointerSwitch, true);
      window.removeEventListener('keydown', onKeyDownTrack, true);
      window.removeEventListener('keyup', onKeyUpTrack, true);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  useEffect(() => {
    const syncViewport = () => {
      const container = canvasContainerRef.current;
      const vv = window.visualViewport;
      const w = vv?.width || window.innerWidth || canvasWidth;
      const h = vv?.height || window.innerHeight || canvasHeight;
      const nextW = container
        ? Math.max(240, Math.round(container.getBoundingClientRect().width))
        : Math.max(240, Math.round(w));
      const nextH = container
        ? Math.max(140, Math.round(container.getBoundingClientRect().height))
        : Math.max(140, Math.round(h - 44));
      const changed =
        dungeonSizeRef.current.width !== nextW ||
        dungeonSizeRef.current.height !== nextH;
      if (changed) {
        dungeonSizeRef.current = {width: nextW, height: nextH};
        canvasDirtyRef.current = true;
      }
      if (viewModeRef.current === 'TOWN') {
        if (!townUserTransformedRef.current || !townCameraFittedRef.current) {
          townCameraRef.current = computeFitTownCamera(nextW, nextH);
          townCameraFittedRef.current = true;
          canvasDirtyRef.current = true;
        } else if (changed) {
          townCameraRef.current = clampTownCamera(
            townCameraRef.current,
            nextW,
            nextH,
          );
          canvasDirtyRef.current = true;
        }
      }
    };
    syncViewport();
    const ro =
      typeof ResizeObserver !== 'undefined' && canvasContainerRef.current
        ? new ResizeObserver(syncViewport)
        : null;
    if (ro && canvasContainerRef.current)
      ro.observe(canvasContainerRef.current);
    const onOri = () => {
      syncViewport();
      window.requestAnimationFrame(syncViewport);
      window.setTimeout(syncViewport, 120);
    };
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', onOri);
    window.visualViewport?.addEventListener?.('resize', syncViewport);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', onOri);
      window.visualViewport?.removeEventListener?.('resize', syncViewport);
    };
  }, [assetsReady, viewMode, canvasWidth, canvasHeight]);

  useEffect(() => {
    canvasDirtyRef.current = true;
  }, [anyModalOpen, isFullScreenOpaqueModalOpen, viewMode, gameState.status]);

  useEffect(() => {
    if (viewMode !== 'DUNGEON' && floorCacheCanvasRef.current) {
      floorCacheCanvasRef.current.width = 1;
      floorCacheCanvasRef.current.height = 1;
      floorCacheCanvasRef.current = null;
      floorCacheMetaRef.current = {mapRef: null, key: '', cacheTilePx: 64};
    }
    if (viewMode !== 'TOWN') disposeTownTerrainCache();
  }, [viewMode]);

  useEffect(() => {
    return () => {
      if (floorCacheCanvasRef.current) {
        floorCacheCanvasRef.current.width = 1;
        floorCacheCanvasRef.current.height = 1;
        floorCacheCanvasRef.current = null;
      }
      disposeTownTerrainCache();
      if (townToastTimerRef.current !== null)
        window.clearTimeout(townToastTimerRef.current);
      if (gamepadToastTimerRef.current !== null)
        window.clearTimeout(gamepadToastTimerRef.current);
      if (zoomFadeTimerRef.current !== null)
        window.clearTimeout(zoomFadeTimerRef.current);
      if (debouncedSaveTimerRef.current !== null)
        window.clearTimeout(debouncedSaveTimerRef.current);
      if (saveDelveFeedbackTimerRef.current !== null)
        window.clearTimeout(saveDelveFeedbackTimerRef.current);
    };
  }, []);

  useEffect(() => {
    return subscribeMonsterImageLoad(() => {
      canvasDirtyRef.current = true;
      if (
        isEvolutionOverlayOpenRef.current ||
        isBranchEvoOpenRef.current ||
        isRecruitOfferOpenRef.current ||
        isStatsOpenRef.current
      ) {
        setSpriteLoadTick((t) => (t + 1) & 0xffff);
      }
    });
  }, []);

  useEffect(() => {
    if (viewMode === 'DUNGEON') {
      ensureSpeciesSpritesLoaded(collectActiveSimSpeciesIds(simRef.current), {
        priority: true,
      });
    }
  }, [viewMode]);

  useEffect(() => {
    townResidentsRef.current = syncTownResidents(
      townResidentsRef.current,
      townSave,
    );
    if (assetsReady && viewMode === 'TOWN') {
      ensureSpeciesSpritesLoaded(
        [
          ...townResidentsRef.current.map((r) => r.speciesId),
          ...buildStaffedWorkerVisuals(townSave).map((w) => w.speciesId),
          SIGNAL_TRADER_SPECIES_ID,
          19,
        ],
        {priority: true},
      );
    }
  }, [townSave, viewMode, assetsReady]);

  useEffect(() => {
    if (!assetsReady) return;
    if (isKennelOpen || isMoveCompilerOpen) {
      const save = townSaveRef.current;
      const byUid = new Map(save.kennelRoster.map((m) => [m.uid, m.speciesId]));
      ensureSpeciesSpritesLoaded([
        ...save.activeSquadIds
          .map((uid) => byUid.get(uid))
          .filter((id): id is number => typeof id === 'number'),
        ...save.kennelRoster.slice(0, 12).map((m) => m.speciesId),
      ]);
    }
  }, [assetsReady, isKennelOpen, isMoveCompilerOpen]);

  useEffect(() => {
    if (assetsReady && pendingRecruitOffers.length > 0) {
      ensureSpeciesSpritesLoaded(
        pendingRecruitOffers.map((o) => o.candidate.speciesId),
        {priority: true},
      );
    }
  }, [assetsReady, pendingRecruitOffers]);

  useEffect(() => {
    if (pendingBranchEvolutions.length === 0) return;
    const resolved = findPartyMemberForBranchEvolution(
      simRef.current.party,
      pendingBranchEvolutions[0],
    );
    if (!resolved || resolved.member.speciesId !== EMBRAURA_SPECIES_ID) {
      setPendingBranchEvolutions((prev) => prev.slice(1));
    } else if (assetsReady) {
      preloadMonsterImages(EMBRAURA_BRANCH_IDS);
    }
  }, [assetsReady, pendingBranchEvolutions]);

  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [initGame]);

  // Town Hub Helpers (delegated to src/game/townActions.ts)
  const applyTownResult = useCallback(
    (res: TownActionResult) => {
      if (res.nextSave) {
        townSaveRef.current = res.nextSave;
        saveTownSave(res.nextSave);
        setTownSave(res.nextSave);
      }
      if (res.clearPlacing) setPlacingType(null);
      if (res.placedBuildingId) setSelectedBuildingId(res.placedBuildingId);
      if (res.popup) {
        townPopupsRef.current.push({
          id: `pop_${Date.now()}_${Math.random()}`,
          wx: res.popup.wx,
          wy: res.popup.wy,
          text: res.popup.text,
          color: res.popup.color,
          life: 0,
          maxLife: res.popup.maxLife,
        });
      }
      playTownSfx(res.sfx);
      if (res.toast) showTownToast(res.toast);
    },
    [showTownToast],
  );

  const applyTownTilePaintOrErase = useCallback(
    (gx: number, gy: number): boolean => {
      const res = applyTownTileTool({
        save: townSaveRef.current,
        gx,
        gy,
        eraseMode: eraseModeRef.current,
        paintingRoad: paintingRoadRef.current,
        paintingDecor: paintingDecorRef.current,
        placingType: placingTypeRef.current,
      });
      applyTownResult(res);
      return Boolean(res.nextSave);
    },
    [applyTownResult],
  );

  const fitTownView = useCallback(() => {
    townCameraRef.current = computeFitTownCamera(
      Math.max(240, dungeonSizeRef.current.width),
      Math.max(160, dungeonSizeRef.current.height),
    );
    townCameraFittedRef.current = true;
    townUserTransformedRef.current = false;
    canvasDirtyRef.current = true;
    gameAudio.playCrispClick();
  }, []);

  const collectTownDividend = useCallback(() => {
    const amt = townSaveRef.current.pendingDividendCE ?? 0;
    if (amt <= 0) return;
    updateTownSave((prev) => ({
      ...prev,
      bankedCodeEchoes: prev.bankedCodeEchoes + (prev.pendingDividendCE ?? 0),
      pendingDividendCE: 0,
    }));
    gameAudio.playCoinPickup();
    gameAudio.playLevelUpStinger();
    showTownToast(`Collected Town Dividend: +${amt} CE!`);
  }, [updateTownSave, showTownToast]);

  const handleResolveGlitchPest = useCallback(
    (ev: StreetEvent, viaTurret = false) => {
      const ce = ev.rewardCe ?? 35;
      updateTownSave((prev) => ({
        ...prev,
        bankedCodeEchoes: prev.bankedCodeEchoes + ce,
        activeStreetEvents: (prev.activeStreetEvents ?? []).map((item) =>
          item.id === ev.id ? {...item, resolved: true} : item,
        ),
      }));
      townPopupsRef.current.push({
        id: `pop_${Date.now()}_${Math.random()}`,
        wx: (ev.gx + 0.5) * TOWN_TILE_SIZE,
        wy: (ev.gy + 0.2) * TOWN_TILE_SIZE,
        text: viaTurret ? `+${ce} CE (TURRET ZAP!)` : `+${ce} CE!`,
        color: viaTurret ? '#22d3ee' : '#facc15',
        life: 0,
        maxLife: 1.45,
      });
      gameAudio.playArcadeLaser();
      gameAudio.playCoinPickup();
      showTownToast(
        viaTurret
          ? `Firewall Turret zapped Glitch Pest! +${ce} CE`
          : `Squashed Glitch Pest Outbreak! +${ce} CE`,
      );
    },
    [updateTownSave, showTownToast],
  );

  const handleSelectToolbarBuilding = useCallback(
    (type: BuildingType) => {
      const existing = townSaveRef.current.buildings.find(
        (b) => b.type === type,
      );
      if (existing) {
        clearTownBuildTools();
        setSelectedBuildingId(existing.id);
        setIsInspectorOpen(true);
        gameAudio.playCrispClick();
        return;
      }
      const cost = getBuildingUpgradeCost(type, 0);
      if (cost === null) return;
      if (townSaveRef.current.bankedCodeEchoes < cost) {
        gameAudio.playErrorBuzz();
        showTownToast(
          `Need ${cost} CE to build ${BUILDING_DEFS[type].name}! Delve the Portal to earn CE.`,
        );
        return;
      }
      setPaintingRoad(null);
      setPaintingDecor(null);
      setEraseMode(false);
      setMoveMode(false);
      setMovingBuildingId(null);
      setSelectedBuildingId(null);
      setIsInspectorOpen(false);
      setPlacingType((prev) => (prev === type ? null : type));
      gameAudio.playCrispClick();
    },
    [clearTownBuildTools, showTownToast],
  );

  const handleUpgradeBuilding = useCallback(
    (buildingId: string) => {
      const bld = townSaveRef.current.buildings.find(
        (b) => b.id === buildingId,
      );
      if (!bld) return;
      const cost = getBuildingUpgradeCost(bld.type, bld.level);
      if (cost === null) return;
      if (townSaveRef.current.bankedCodeEchoes < cost) {
        gameAudio.playErrorBuzz();
        showTownToast(
          `Need ${cost} CE to upgrade ${BUILDING_DEFS[bld.type].name}!`,
        );
        return;
      }
      const nextLevel = Math.min(MAX_BUILDING_LEVEL, bld.level + 1);
      updateTownSave((prev) => ({
        ...prev,
        bankedCodeEchoes: prev.bankedCodeEchoes - cost,
        activeOverclockTier:
          bld.type === 'overclock_spire'
            ? Math.min(nextLevel, Math.max(0, prev.activeOverclockTier ?? 0) + 1)
            : prev.activeOverclockTier ?? 0,
        buildings: prev.buildings.map((b) =>
          b.id === buildingId ? {...b, level: nextLevel} : b,
        ),
      }));
      gameAudio.playLevelUpStinger();
      showTownToast(
        `${BUILDING_DEFS[bld.type].name} upgraded to Lv.${nextLevel}!`,
      );
    },
    [updateTownSave, showTownToast],
  );

  const handleSelectDelveDepth = useCallback(
    (depth: number, silent = false) => {
      const maxUnlocked = townBonusesRef.current.maxUnlockedDepth;
      const requested = Math.floor(depth);
      if (requested > maxUnlocked) {
        gameAudio.playErrorBuzz();
        const reqLvl = getRequiredResonatorLevelForDepth(requested);
        showTownToast(
          reqLvl === 1 && townBonusesRef.current.depthResonatorLevel === 0
            ? 'Build Depth Resonator (Lv.1) to unlock up to 50F!'
            : `Upgrade Depth Resonator to Lv.${reqLvl} to unlock ${requested}F dives!`,
        );
        return;
      }
      const clamped = Math.max(MIN_DELVE_DEPTH, Math.min(maxUnlocked, requested));
      if (clamped === townSaveRef.current.selectedDelveDepth) return;
      updateTownSave((prev) => ({...prev, selectedDelveDepth: clamped}));
      if (!silent) {
        gameAudio.playCrispClick();
        showTownToast(
          clamped === GOD_GAUNTLET_FLOOR
            ? 'Delve Depth set to 100 Floors (★ F100: God Boss Gauntlet!).'
            : `Delve Depth set to ${clamped} Floors.`,
        );
      }
    },
    [updateTownSave, showTownToast],
  );

  const handleToggleThemeRun = useCallback(() => {
    if (!townSaveRef.current.buildings.some((b) => b.type === 'theme_filter')) {
      gameAudio.playErrorBuzz();
      showTownToast('Build Sector Filter first to enable 4-Type Theme Runs!');
      return;
    }
    const nextEnabled = !townSaveRef.current.themeRunEnabled;
    if (nextEnabled && (townSaveRef.current.themeRunTypes?.length ?? 0) === 0) {
      gameAudio.playErrorBuzz();
      showTownToast('Select at least 1 Monster Type before enabling Theme Run!');
      return;
    }
    updateTownSave((prev) => ({...prev, themeRunEnabled: nextEnabled}));
    if (nextEnabled) {
      gameAudio.playPowerupChime();
      showTownToast(
        `Theme Run ENABLED: ${townSaveRef.current.themeRunTypes.join('·')}!`,
      );
    } else {
      gameAudio.playCrispClick();
      showTownToast('Theme Run disabled (all 13 types active).');
    }
  }, [updateTownSave, showTownToast]);

  const executeTownGridTileAction = useCallback(
    (gx: number, gy: number, fromGamepad = false) => {
      const save = townSaveRef.current;
      if (
        fromGamepad &&
        (paintingRoadRef.current ||
          paintingDecorRef.current ||
          eraseModeRef.current)
      ) {
        applyTownTilePaintOrErase(gx, gy);
        return;
      }
      if (fromGamepad && (save.pendingDividendCE ?? 0) > 0) {
        const beaconPos = getDividendBeaconWorldPos(save);
        if (
          Math.hypot(
            (gx + 0.5) * TOWN_TILE_SIZE - beaconPos.wx,
            (gy + 0.5) * TOWN_TILE_SIZE - beaconPos.wy,
          ) <=
          TOWN_TILE_SIZE * 1.15
        ) {
          collectTownDividend();
          return;
        }
      }
      if (isPortalTile(gx, gy)) {
        clearTownBuildTools();
        gameAudio.playConfirmSelect();
        if (!save.hasChosenStarter) {
          openStarterSelect('TOWN');
          return;
        }
        if (tut.tutorialActiveRef.current) tut.stopTutorialClean(true, false);
        setConfirmPortalOverwrite(false);
        setPortalOverwritePreconfirmed(false);
        setIsPortalModalOpen(true);
        return;
      }
      const existingAtTile = getBuildingAtTile(save.buildings, gx, gy);
      if (placingTypeRef.current) {
        applyTownResult(commitPlaceBuilding(save, placingTypeRef.current, gx, gy));
        return;
      }
      if (moveModeRef.current) {
        const pickedId = movingBuildingIdRef.current;
        if (!pickedId || (existingAtTile && existingAtTile.id !== pickedId)) {
          if (existingAtTile) {
            const mFp = getBuildingFootprint(existingAtTile.type);
            setMovingBuildingId(existingAtTile.id);
            setSelectedBuildingId(existingAtTile.id);
            gameAudio.playCrispClick();
            showTownToast(
              `Picked up ${BUILDING_DEFS[existingAtTile.type].name}. Select an open ${mFp.w}×${mFp.h} plot!`,
            );
          } else {
            showTownToast('Select any building to pick it up & relocate it.');
          }
          return;
        }
        const res = commitMoveBuilding(save, pickedId, gx, gy);
        applyTownResult(res);
        if (res.nextSave) setMovingBuildingId(null);
        return;
      }
      if (existingAtTile) {
        setSelectedBuildingId(existingAtTile.id);
        setIsInspectorOpen(true);
        gameAudio.playCrispClick();
        return;
      }
      if (fromGamepad) {
        const res = townResidentsRef.current.find(
          (r) => Math.round(r.vx) === gx && Math.round(r.vy) === gy,
        );
        if (res) {
          const sp = getSpecies(res.speciesId);
          res.bubbleText = '♥';
          res.bubbleColor = '#fb7185';
          res.bubbleTimer = 1.6;
          gameAudio.playConfirmSelect();
          showTownToast(`${sp.name} is enjoying your city!`);
          return;
        }
      }
      setSelectedBuildingId(null);
    },
    [
      applyTownResult,
      applyTownTilePaintOrErase,
      clearTownBuildTools,
      collectTownDividend,
      openStarterSelect,
      showTownToast,
      tut,
    ],
  );

  // Dismiss Topmost Modal & Camera Zoom Step
  const dismissTopmostModalOrToggleMenu = useCallback(
    (allowToggleGameMenu: boolean): boolean => {
      if (tut.isTutorialLauncherOpenRef.current) {
        tut.setIsTutorialLauncherOpen(false);
        gameAudio.playCrispClick();
        return true;
      }
      if (isControlsOpenRef.current) {
        setCapturingControl(null);
        setIsControlsOpen(false);
        gameAudio.playCrispClick();
        return true;
      }
      if (isAbandonConfirmOpenRef.current) {
        setIsAbandonConfirmOpen(false);
        gameAudio.playCrispClick();
        return true;
      }
      if (isInRunPngDexOpenRef.current) {
        window.dispatchEvent(new CustomEvent('pngmon-pngdex-close'));
        return true;
      }
      if (
        isEvolutionOverlayOpenRef.current ||
        isBranchEvoOpenRef.current ||
        isLevelUpChooserOpenRef.current ||
        isChestOfferOpenRef.current
      ) {
        return true;
      }
      if (isRecruitOfferOpenRef.current) {
        if (isModalArmedNow()) da.handleDeclineRecruitOffer();
        return true;
      }
      const closeFlags: Array<[React.MutableRefObject<boolean>, () => void]> = [
        [isRelicsOpenRef, () => setIsRelicsOpen(false)],
        [isColosseumTrialOpenRef, () => setColosseumTrialResult(null)],
        [isSignalTraderOpenRef, () => setIsSignalTraderOpen(false)],
        [isSaveDataOpenRef, () => setIsSaveDataOpen(false)],
        [isResetConfirmOpenRef, () => setIsResetConfirmOpen(false)],
        [isMoveCompilerOpenRef, () => setIsMoveCompilerOpen(false)],
        [isKennelOpenRef, () => setIsKennelOpen(false)],
        [isTownStatsOpenRef, () => setIsTownStatsOpen(false)],
        [isInspectorOpenRef, () => setIsInspectorOpen(false)],
        [isStatsOpenRef, () => setIsStatsOpen(false)],
        [isInRunMovesOpenRef, () => setIsInRunMovesOpen(false)],
        [
          isPortalModalOpenRef,
          () => {
            setConfirmPortalOverwrite(false);
            setIsPortalModalOpen(false);
          },
        ],
        [isMapModalOpenRef, () => setIsMapModalOpen(false)],
        [isBagOpenRef, () => setIsBagOpen(false)],
        [isTypeChartOpenRef, () => setIsTypeChartOpen(false)],
        [isHowToPlayOpenRef, () => setIsHowToPlayOpen(false)],
        [isGameMenuOpenRef, () => setIsGameMenuOpen(false)],
      ];
      for (const [flagRef, closeFn] of closeFlags) {
        if (flagRef.current) {
          closeFn();
          gameAudio.playCrispClick();
          return true;
        }
      }
      if (isTitleSubModalOpenRef.current && viewModeRef.current === 'TITLE') {
        window.dispatchEvent(new CustomEvent('pngmon-title-close-submodal'));
        return true;
      }
      if (viewModeRef.current === 'STARTER_SELECT') {
        gameAudio.playCrispClick();
        handleStarterSelectBack();
        return true;
      }
      if (viewModeRef.current === 'TOWN') {
        if (
          placingTypeRef.current ||
          paintingRoadRef.current ||
          paintingDecorRef.current ||
          eraseModeRef.current ||
          moveModeRef.current
        ) {
          clearTownBuildTools();
          gameAudio.playCrispClick();
          return true;
        }
        if (allowToggleGameMenu) {
          setIsGameMenuOpen((p) => !p);
          gameAudio.playCrispClick();
          return true;
        }
        return false;
      }
      if (
        allowToggleGameMenu &&
        viewModeRef.current === 'DUNGEON' &&
        gameStateRef.current.status === 'PLAYING'
      ) {
        setIsGameMenuOpen((p) => !p);
        gameAudio.playCrispClick();
        return true;
      }
      return false;
    },
    [
      clearTownBuildTools,
      da,
      handleStarterSelectBack,
      isModalArmedNow,
      tut,
    ],
  );

  const stepCameraZoom = useCallback(
    (delta: number) => {
      if (anyModalOpenRef.current) return;
      if (viewModeRef.current === 'TOWN') {
        const cur = townCameraRef.current;
        townUserTransformedRef.current = true;
        townCameraRef.current = clampTownCamera(
          {
            x: cur.x,
            y: cur.y,
            zoom: clamp(cur.zoom + delta, TOWN_MIN_ZOOM, TOWN_MAX_ZOOM),
          },
          Math.max(240, dungeonSizeRef.current.width),
          Math.max(160, dungeonSizeRef.current.height),
        );
        return;
      }
      if (
        viewModeRef.current === 'DUNGEON' &&
        gameStateRef.current.status === 'PLAYING'
      ) {
        const nextZoom = clamp(
          simRef.current.targetZoom + delta,
          getConfig('minCameraZoom'),
          getConfig('maxCameraZoom'),
        );
        simRef.current.targetZoom = nextZoom;
        notifyZoomChanged(nextZoom);
      }
    },
    [notifyZoomChanged],
  );

  // Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        tut.tutorialActiveRef.current ||
        capturingControlRef.current ||
        activeCutsceneRef.current ||
        isEvolutionOverlayOpenRef.current
      ) {
        return;
      }
      const cfg = controlConfigRef.current;
      const targetEl = e.target as HTMLElement | null;
      const inFormField = Boolean(
        targetEl?.isContentEditable ||
          targetEl?.closest?.('input, textarea, select'),
      );
      const isCancelKey =
        e.key === 'Escape' ||
        e.code === 'Escape' ||
        matchesKeyboardAction(cfg, 'uiCancel', e.code, e.key);
      const isMenuKey = matchesKeyboardAction(cfg, 'openMenu', e.code, e.key);
      if (isCancelKey || (isMenuKey && !inFormField)) {
        if (inFormField) {
          targetEl?.blur();
          return;
        }
        if (dismissTopmostModalOrToggleMenu(isMenuKey || isCancelKey)) {
          e.preventDefault();
          return;
        }
      }
      if (
        !inFormField &&
        cfg.keyboard.uiConfirm !== 'Enter' &&
        (anyModalOpenRef.current ||
          viewModeRef.current === 'TITLE' ||
          viewModeRef.current === 'STARTER_SELECT' ||
          (viewModeRef.current === 'DUNGEON' &&
            gameStateRef.current.status !== 'PLAYING')) &&
        matchesKeyboardAction(cfg, 'uiConfirm', e.code, e.key)
      ) {
        if (!activeChoiceModalKeyRef.current || isModalArmedNow()) {
          e.preventDefault();
          activateFocusedModalElement(!activeChoiceModalKeyRef.current);
          return;
        }
      }
      if (inFormField) return;
      if (matchesKeyboardAction(cfg, 'toggleMute', e.code, e.key)) {
        e.preventDefault();
        toggleAllAudio();
        return;
      }
      if (
        viewModeRef.current === 'TOWN' &&
        !anyModalOpenRef.current &&
        matchesKeyboardAction(cfg, 'openTypes', e.code, e.key)
      ) {
        e.preventDefault();
        clearTownBuildTools();
        setIsTypeChartOpen((p) => !p);
        gameAudio.playCrispClick();
        return;
      }
      if (
        !anyModalOpenRef.current &&
        (viewModeRef.current === 'TOWN' ||
          (viewModeRef.current === 'DUNGEON' &&
            gameStateRef.current.status === 'PLAYING'))
      ) {
        if (matchesKeyboardAction(cfg, 'zoomIn', e.code, e.key)) {
          e.preventDefault();
          stepCameraZoom(0.18);
          return;
        }
        if (matchesKeyboardAction(cfg, 'zoomOut', e.code, e.key)) {
          e.preventDefault();
          stepCameraZoom(-0.18);
          return;
        }
      }
      if (
        viewModeRef.current !== 'DUNGEON' ||
        gameStateRef.current.status !== 'PLAYING' ||
        isGameMenuOpenRef.current ||
        isInRunPngDexOpenRef.current ||
        isAbandonConfirmOpenRef.current ||
        isHowToPlayOpenRef.current ||
        isControlsOpenRef.current ||
        isBranchEvoOpenRef.current ||
        isLevelUpChooserOpenRef.current ||
        isChestOfferOpenRef.current ||
        isRecruitOfferOpenRef.current
      ) {
        return;
      }
      if (matchesKeyboardAction(cfg, 'openRelics', e.code, e.key)) {
        e.preventDefault();
        setIsTypeChartOpen(false);
        setIsBagOpen(false);
        setIsMapModalOpen(false);
        setIsStatsOpen(false);
        setIsInRunMovesOpen(false);
        setIsRelicsOpen((p) => !p);
        gameAudio.playCrispClick();
        return;
      }
      if (matchesKeyboardAction(cfg, 'openStats', e.code, e.key)) {
        e.preventDefault();
        if (isStatsOpenRef.current) {
          setIsStatsOpen(false);
          gameAudio.playCrispClick();
        } else {
          openStatsInspector(simRef.current.activeIndex);
        }
        return;
      }
      if (matchesKeyboardAction(cfg, 'openMap', e.code, e.key)) {
        e.preventDefault();
        setIsTypeChartOpen(false);
        setIsBagOpen(false);
        setIsStatsOpen(false);
        setIsMapModalOpen((p) => !p);
        gameAudio.playCrispClick();
        return;
      }
      if (matchesKeyboardAction(cfg, 'openTypes', e.code, e.key)) {
        e.preventDefault();
        setIsBagOpen(false);
        setIsMapModalOpen(false);
        setIsStatsOpen(false);
        setIsTypeChartOpen((p) => !p);
        return;
      }
      if (anyModalOpenRef.current) return;
      if (matchesKeyboardAction(cfg, 'skill1', e.code, e.key)) {
        e.preventDefault();
        da.triggerMoveAction(1);
      } else if (matchesKeyboardAction(cfg, 'skill2', e.code, e.key)) {
        e.preventDefault();
        da.triggerMoveAction(2);
      } else if (matchesKeyboardAction(cfg, 'skill3', e.code, e.key)) {
        e.preventDefault();
        da.triggerMoveAction(3);
      } else if (matchesKeyboardAction(cfg, 'skill4', e.code, e.key)) {
        e.preventDefault();
        da.triggerMoveAction(4);
      } else if (matchesKeyboardAction(cfg, 'skill5', e.code, e.key)) {
        e.preventDefault();
        da.triggerMoveAction(5);
      } else if (matchesKeyboardAction(cfg, 'useHealOrb', e.code, e.key)) {
        e.preventDefault();
        da.consumeBagItem('ORB');
      } else if (matchesKeyboardAction(cfg, 'useAtkChip', e.code, e.key)) {
        e.preventDefault();
        da.consumeBagItem('CHIP');
      } else if (matchesKeyboardAction(cfg, 'wait', e.code, e.key)) {
        e.preventDefault();
        if (
          document.activeElement instanceof HTMLElement &&
          document.activeElement.tagName === 'BUTTON'
        ) {
          document.activeElement.blur();
        }
        if (e.repeat) return;
        waitKeyHeldRef.current = true;
        waitKeyRepeatTimerRef.current = 0.22;
        waitKeyBlockedUntilReleaseRef.current = !da.handleWaitTurn(false);
      } else if (matchesKeyboardAction(cfg, 'targetCycle', e.code, e.key)) {
        e.preventDefault();
        da.cycleLockedTarget();
      } else if (matchesKeyboardAction(cfg, 'partySwitch', e.code, e.key)) {
        e.preventDefault();
        da.switchPartyMember();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    clearTownBuildTools,
    da,
    dismissTopmostModalOrToggleMenu,
    isModalArmedNow,
    openStatsInspector,
    stepCameraZoom,
    toggleAllAudio,
    tut.tutorialActiveRef,
  ]);

  // Gamepad Integration
  const {connectedGamepad, resetDirectionalRepeat} = useGamepad(
    controlConfig,
    capturingControl?.mode === 'gamepad',
    {
      onConnected: (info) => {
        showGamepadToast(`🎮 Controller Connected: ${info.shortName}`);
        gameAudio.playConfirmSelect();
      },
      onDisconnected: (info) =>
        showGamepadToast(`🎮 Controller Disconnected (${info.shortName})`),
      onAnyGamepadActivity: () => {
        if (activeInputModeRef.current !== 'gamepad') {
          activeInputModeRef.current = 'gamepad';
          setActiveInputMode('gamepad');
        }
      },
      onCaptureButton: (buttonIndex) => {
        const cap = capturingControlRef.current;
        if (!cap || cap.mode !== 'gamepad') return;
        const {config: updated, swappedWith} = rebindGamepadAction(
          controlConfigRef.current,
          cap.action,
          buttonIndex,
        );
        const btnLabel = formatGamepadButton(buttonIndex, updated.glyphStyle);
        const targetLabel = CONTROL_ACTION_META[cap.action].label;
        handleUpdateControlConfig(
          updated,
          swappedWith
            ? `Bound ${targetLabel} to [${btnLabel}] (swapped with ${CONTROL_ACTION_META[swappedWith].label}).`
            : `Bound ${targetLabel} to [${btnLabel}].`,
        );
        setCapturingControl(null);
        gameAudio.playConfirmSelect();
      },
      onRightStickZoom: (axisY, dt) => {
        if (anyModalOpenRef.current || tut.tutorialActiveRef.current) return;
        stepCameraZoom(-axisY * 1.15 * dt);
      },
      onDirectionStep: (dx, dy) => {
        if (
          tut.tutorialActiveRef.current ||
          activeCutsceneRef.current ||
          isEvolutionOverlayOpenRef.current
        )
          return;
        if (activeChoiceModalKeyRef.current && !isModalArmedNow()) return;
        const inUi =
          anyModalOpenRef.current ||
          viewModeRef.current === 'TITLE' ||
          viewModeRef.current === 'STARTER_SELECT' ||
          (viewModeRef.current === 'DUNGEON' &&
            gameStateRef.current.status !== 'PLAYING');
        if (inUi) {
          if (navigateActiveModalFocus(dx, dy)) gameAudio.playCrispClick();
          return;
        }
        if (viewModeRef.current === 'TOWN') {
          const nx = clamp(
            townCursorRef.current.gx + dx,
            TOWN_MIN_GX,
            TOWN_MAX_GX,
          );
          const ny = clamp(
            townCursorRef.current.gy + dy,
            TOWN_MIN_GY,
            TOWN_MAX_GY,
          );
          townCursorRef.current = {gx: nx, gy: ny};
          townHoverPortalRef.current = isPortalTile(nx, ny);
          townHoverGridRef.current = townHoverPortalRef.current
            ? null
            : {gx: nx, gy: ny};
          const cur = townCameraRef.current;
          townCameraRef.current = clampTownCamera(
            {
              x: cur.x + ((nx + 0.5) * TOWN_TILE_SIZE - cur.x) * 0.45,
              y: cur.y + ((ny + 0.5) * TOWN_TILE_SIZE - cur.y) * 0.45,
              zoom: cur.zoom,
            },
            Math.max(320, dungeonSizeRef.current.width),
            Math.max(180, dungeonSizeRef.current.height),
          );
          gameAudio.playCrispClick();
          return;
        }
        da.stepDirection(dx, dy);
      },
      onButtonPress: (btnIdx) => {
        if (tut.tutorialActiveRef.current) return;
        if (activeCutsceneRef.current) {
          if (btnIdx === controlConfigRef.current.gamepad.uiConfirm) {
            window.dispatchEvent(new CustomEvent(CUTSCENE_ADVANCE_EVENT));
          }
          return;
        }
        if (isEvolutionOverlayOpenRef.current) {
          if (btnIdx === controlConfigRef.current.gamepad.uiConfirm) {
            window.dispatchEvent(new CustomEvent(EVOLUTION_ADVANCE_EVENT));
          }
          return;
        }
        if (activeChoiceModalKeyRef.current && !isModalArmedNow()) return;
        const cfg = controlConfigRef.current;
        const inUi =
          anyModalOpenRef.current ||
          viewModeRef.current === 'TITLE' ||
          viewModeRef.current === 'STARTER_SELECT' ||
          (viewModeRef.current === 'DUNGEON' &&
            gameStateRef.current.status !== 'PLAYING');
        if (inUi) {
          if (btnIdx === cfg.gamepad.uiConfirm) {
            activateFocusedModalElement(!activeChoiceModalKeyRef.current);
          } else if (btnIdx === cfg.gamepad.uiCancel) {
            dismissTopmostModalOrToggleMenu(false);
          } else if (btnIdx === 4 || btnIdx === 5) {
            const step = btnIdx === 5 ? 1 : -1;
            if (isControlsOpenRef.current) {
              setControlsTab((p) => (p === 'gamepad' ? 'keyboard' : 'gamepad'));
            } else if (
              isStatsOpenRef.current &&
              simRef.current.party.length > 1
            ) {
              setStatsPartyIdx(
                (p) =>
                  (p + step + simRef.current.party.length) %
                  simRef.current.party.length,
              );
            } else if (
              isTitleSubModalOpenRef.current ||
              isInRunPngDexOpenRef.current
            ) {
              window.dispatchEvent(
                new CustomEvent('pngmon-modal-tab-cycle', {detail: {step}}),
              );
            }
            gameAudio.playCrispClick();
          } else if (btnIdx === cfg.gamepad.openMenu) {
            dismissTopmostModalOrToggleMenu(false);
          }
          return;
        }
        if (viewModeRef.current === 'TOWN') {
          if (btnIdx === cfg.gamepad.uiConfirm) {
            executeTownGridTileAction(
              townCursorRef.current.gx,
              townCursorRef.current.gy,
              true,
            );
          } else if (btnIdx === cfg.gamepad.uiCancel) {
            clearTownBuildTools();
            setSelectedBuildingId(null);
            gameAudio.playCrispClick();
          } else if (btnIdx === 4 || btnIdx === 5) {
            const idx = TOWN_BUILDER_TABS.indexOf(builderTabRef.current);
            setBuilderTab(
              TOWN_BUILDER_TABS[
                (idx + (btnIdx === 5 ? 1 : -1) + TOWN_BUILDER_TABS.length) %
                  TOWN_BUILDER_TABS.length
              ],
            );
            gameAudio.playCrispClick();
          } else if (btnIdx === 6 || btnIdx === 7) {
            const step = btnIdx === 7 ? 1 : -1;
            const curTab = builderTabRef.current;
            if (curTab === 'structures') {
              const curIdx = placingTypeRef.current
                ? BUILDING_ORDER.indexOf(placingTypeRef.current)
                : -1;
              const nextType =
                BUILDING_ORDER[
                  (curIdx + step + BUILDING_ORDER.length) %
                    BUILDING_ORDER.length
                ];
              handleSelectToolbarBuilding(nextType);
            } else if (curTab === 'infra') {
              const opts: Array<RoadTileType | 'erase'> = [
                'road',
                'conduit',
                'erase',
              ];
              const curIdx = eraseModeRef.current
                ? 2
                : paintingRoadRef.current
                  ? opts.indexOf(paintingRoadRef.current)
                  : -1;
              const next = opts[(curIdx + step + opts.length) % opts.length];
              clearTownBuildTools();
              if (next === 'erase') setEraseMode(true);
              else setPaintingRoad(next);
              gameAudio.playCrispClick();
            } else if (curTab === 'decor') {
              const curIdx = paintingDecorRef.current
                ? DECOR_ORDER.indexOf(paintingDecorRef.current)
                : -1;
              const next =
                DECOR_ORDER[
                  (curIdx + step + DECOR_ORDER.length) % DECOR_ORDER.length
                ];
              clearTownBuildTools();
              setPaintingDecor(next);
              gameAudio.playCrispClick();
            }
          } else if (btnIdx === 2) {
            clearTownBuildTools();
            if (!townSaveRef.current.hasChosenStarter) openStarterSelect('TOWN');
            else setIsPortalModalOpen(true);
            gameAudio.playConfirmSelect();
          } else if (btnIdx === 3) {
            clearTownBuildTools();
            setIsTypeChartOpen(true);
            gameAudio.playCrispClick();
          } else if (btnIdx === cfg.gamepad.openMenu) {
            clearTownBuildTools();
            openControlsModal('gamepad');
          } else if (btnIdx === cfg.gamepad.toggleMute) {
            toggleAllAudio();
          }
          return;
        }
        if (btnIdx === cfg.gamepad.skill1) da.triggerMoveAction(1);
        else if (btnIdx === cfg.gamepad.skill2) da.triggerMoveAction(2);
        else if (btnIdx === cfg.gamepad.skill3) da.triggerMoveAction(3);
        else if (btnIdx === cfg.gamepad.skill4) da.triggerMoveAction(4);
        else if (btnIdx === cfg.gamepad.skill5) da.triggerMoveAction(5);
        else if (btnIdx === cfg.gamepad.partySwitch) da.switchPartyMember();
        else if (btnIdx === cfg.gamepad.useHealOrb) da.consumeBagItem('ORB');
        else if (btnIdx === cfg.gamepad.useAtkChip) da.consumeBagItem('CHIP');
        else if (btnIdx === cfg.gamepad.wait) {
          if (!da.handleWaitTurn(false)) resetGamepadRepeatRef.current();
        } else if (btnIdx === cfg.gamepad.targetCycle) da.cycleLockedTarget();
        else if (btnIdx === cfg.gamepad.toggleMute) toggleAllAudio();
        else if (btnIdx === cfg.gamepad.openMap) {
          setIsMapModalOpen((p) => !p);
          gameAudio.playCrispClick();
        } else if (btnIdx === cfg.gamepad.openMenu) {
          setIsGameMenuOpen((p) => !p);
          gameAudio.playCrispClick();
        } else if (btnIdx === cfg.gamepad.openStats)
          openStatsInspector(simRef.current.activeIndex);
        else if (btnIdx === cfg.gamepad.openRelics) {
          setIsRelicsOpen((p) => !p);
          gameAudio.playCrispClick();
        } else if (btnIdx === cfg.gamepad.openTypes) {
          setIsTypeChartOpen((p) => !p);
          gameAudio.playCrispClick();
        } else if (btnIdx === cfg.gamepad.zoomIn) stepCameraZoom(0.2);
        else if (btnIdx === cfg.gamepad.zoomOut) stepCameraZoom(-0.2);
      },
      onWaitHoldRepeat: () =>
        isGameplayBlockedNow() ? false : da.handleWaitTurn(true),
    },
  );
  resetGamepadRepeatRef.current = resetDirectionalRepeat;

  // Global Pointer Cleanup & Scroll-Wheel Zoom
  useEffect(() => {
    const cleanupPointer = (e: PointerEvent) => {
      if (townDragRef.current.pointerId === e.pointerId) {
        townDragRef.current.active = false;
        townDragRef.current.pointerId = null;
        townDragRef.current.isPainting = false;
        townDragRef.current.lastPaintedKey = null;
      }
      if (!activePointersRef.current.has(e.pointerId)) return;
      activePointersRef.current.delete(e.pointerId);
      if (townPinchRef.current.active && activePointersRef.current.size < 2)
        townPinchRef.current.active = false;
      if (pinchStateRef.current.active && activePointersRef.current.size < 2) {
        pinchStateRef.current.active = false;
        pinchBlockUntilRef.current = performance.now() + 380;
      }
    };
    const clearAll = () => {
      activePointersRef.current.clear();
      pinchStateRef.current.active = false;
      townPinchRef.current.active = false;
      townDragRef.current.active = false;
      townDragRef.current.pointerId = null;
      townDragRef.current.isPainting = false;
    };
    window.addEventListener('pointerup', cleanupPointer);
    window.addEventListener('pointercancel', cleanupPointer);
    window.addEventListener('blur', clearAll);
    return () => {
      window.removeEventListener('pointerup', cleanupPointer);
      window.removeEventListener('pointercancel', cleanupPointer);
      window.removeEventListener('blur', clearAll);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      if (anyModalOpenRef.current || tut.tutorialActiveRef.current) return;
      if (viewModeRef.current === 'TOWN') {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const cur = townCameraRef.current;
        const before = screenToTownWorld(e.clientX, e.clientY, rect, cur);
        const nextZoom = clamp(
          cur.zoom * Math.exp(-e.deltaY * 0.0014),
          TOWN_MIN_ZOOM,
          TOWN_MAX_ZOOM,
        );
        townUserTransformedRef.current = true;
        townCameraRef.current = clampTownCamera(
          {
            x: before.wx - (e.clientX - rect.left - rect.width / 2) / nextZoom,
            y: before.wy - (e.clientY - rect.top - rect.height / 2) / nextZoom,
            zoom: nextZoom,
          },
          rect.width,
          rect.height,
        );
        return;
      }
      if (
        viewModeRef.current !== 'DUNGEON' ||
        gameStateRef.current.status !== 'PLAYING'
      )
        return;
      e.preventDefault();
      const nextZoom = clamp(
        simRef.current.targetZoom * Math.exp(-e.deltaY * 0.0014),
        getConfig('minCameraZoom'),
        getConfig('maxCameraZoom'),
      );
      simRef.current.targetZoom = nextZoom;
      notifyZoomChanged(nextZoom);
    };
    canvas.addEventListener('wheel', onWheel, {passive: false});
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [assetsReady, notifyZoomChanged, tut.tutorialActiveRef]);

  const screenToDungeonTile = (
    clientX: number,
    clientY: number,
    rect: DOMRect,
  ) => {
    const sim = simRef.current;
    const tileSize = getConfig('tileSize');
    const viewW = Math.max(1, rect.width);
    const viewH = Math.max(1, rect.height);
    const effectiveZoom = Math.max(
      0.1,
      (sim.cameraZoom || 1) * computeDungeonBaseScale(viewW, viewH, tileSize),
    );
    return {
      gx: Math.floor(
        ((clientX - rect.left - viewW / 2) / effectiveZoom + sim.camera.x) /
          tileSize,
      ),
      gy: Math.floor(
        ((clientY - rect.top - viewH / 2) / effectiveZoom + sim.camera.y) /
          tileSize,
      ),
    };
  };

  const handleCanvasPointerDown = (
    e: React.PointerEvent<HTMLCanvasElement>,
  ) => {
    if (anyModalOpenRef.current || tut.tutorialActiveRef.current) return;
    if (viewModeRef.current === 'TOWN') {
      activePointersRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
      if (activePointersRef.current.size >= 2) {
        const pts = Array.from(activePointersRef.current.values());
        townPinchRef.current = {
          active: true,
          startDist: Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
          startZoom: townCameraRef.current.zoom,
          startMidX: (pts[0].x + pts[1].x) / 2,
          startMidY: (pts[0].y + pts[1].y) / 2,
          camStartX: townCameraRef.current.x,
          camStartY: townCameraRef.current.y,
        };
        townDragRef.current.active = false;
        townDragRef.current.isPainting = false;
        townSuppressClickRef.current = true;
        return;
      }
      const rect = canvasRef.current?.getBoundingClientRect();
      const hasPaintTool = Boolean(
        paintingRoadRef.current ||
          paintingDecorRef.current ||
          eraseModeRef.current,
      );
      townDragRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        camStartX: townCameraRef.current.x,
        camStartY: townCameraRef.current.y,
        didPan: false,
        isPainting: hasPaintTool,
        lastPaintedKey: null,
      };
      townSuppressClickRef.current = false;
      if (hasPaintTool && rect && rect.width > 0 && rect.height > 0) {
        const cell = screenToTownGrid(
          e.clientX,
          e.clientY,
          rect,
          townCameraRef.current,
        );
        if (cell.inBounds) {
          townDragRef.current.lastPaintedKey = tileKey(cell.gx, cell.gy);
          applyTownTilePaintOrErase(cell.gx, cell.gy);
          townSuppressClickRef.current = true;
        }
      }
      return;
    }
    if (
      viewModeRef.current !== 'DUNGEON' ||
      gameStateRef.current.status !== 'PLAYING'
    )
      return;
    activePointersRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (activePointersRef.current.size >= 2) {
      const pts = Array.from(activePointersRef.current.values());
      pinchStateRef.current = {
        active: true,
        startDist: Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
        startZoom: simRef.current.cameraZoom,
      };
      pinchBlockUntilRef.current = performance.now() + 450;
      swipeRef.current = null;
      simRef.current.hoverTile = null;
    }
  };

  const handleCanvasPointerMove = (
    e: React.PointerEvent<HTMLCanvasElement>,
  ) => {
    if (tut.tutorialActiveRef.current) return;
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
    }
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    if (viewModeRef.current === 'TOWN') {
      if (
        townPinchRef.current.active &&
        activePointersRef.current.size >= 2 &&
        !anyModalOpenRef.current
      ) {
        const pts = Array.from(activePointersRef.current.values());
        const nextZoom = clamp(
          townPinchRef.current.startZoom *
            (Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) /
              Math.max(12, townPinchRef.current.startDist)),
          TOWN_MIN_ZOOM,
          TOWN_MAX_ZOOM,
        );
        townUserTransformedRef.current = true;
        townCameraRef.current = clampTownCamera(
          {
            x:
              townPinchRef.current.camStartX -
              ((pts[0].x + pts[1].x) / 2 - townPinchRef.current.startMidX) /
                nextZoom,
            y:
              townPinchRef.current.camStartY -
              ((pts[0].y + pts[1].y) / 2 - townPinchRef.current.startMidY) /
                nextZoom,
            zoom: nextZoom,
          },
          rect.width,
          rect.height,
        );
        return;
      }
      const drag = townDragRef.current;
      if (
        drag.active &&
        drag.pointerId === e.pointerId &&
        !anyModalOpenRef.current
      ) {
        if (drag.isPainting) {
          const cell = screenToTownGrid(
            e.clientX,
            e.clientY,
            rect,
            townCameraRef.current,
          );
          if (cell.inBounds) {
            const k = tileKey(cell.gx, cell.gy);
            if (k !== drag.lastPaintedKey) {
              drag.lastPaintedKey = k;
              applyTownTilePaintOrErase(cell.gx, cell.gy);
            }
          }
        } else if (
          Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) >= 8 ||
          drag.didPan
        ) {
          drag.didPan = true;
          townSuppressClickRef.current = true;
          townUserTransformedRef.current = true;
          const z = townCameraRef.current.zoom;
          townCameraRef.current = clampTownCamera(
            {
              x: drag.camStartX - (e.clientX - drag.startX) / z,
              y: drag.camStartY - (e.clientY - drag.startY) / z,
              zoom: z,
            },
            rect.width,
            rect.height,
          );
        }
      }
      const cell = screenToTownGrid(
        e.clientX,
        e.clientY,
        rect,
        townCameraRef.current,
      );
      townHoverPortalRef.current = cell.inBounds && isPortalTile(cell.gx, cell.gy);
      townHoverGridRef.current =
        cell.inBounds && !townHoverPortalRef.current
          ? {gx: cell.gx, gy: cell.gy}
          : null;
      return;
    }
    if (
      pinchStateRef.current.active &&
      activePointersRef.current.size >= 2 &&
      viewModeRef.current === 'DUNGEON' &&
      gameStateRef.current.status === 'PLAYING' &&
      !anyModalOpenRef.current
    ) {
      const pts = Array.from(activePointersRef.current.values());
      const nextZoom = clamp(
        pinchStateRef.current.startZoom *
          (Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) /
            Math.max(12, pinchStateRef.current.startDist)),
        getConfig('minCameraZoom'),
        getConfig('maxCameraZoom'),
      );
      simRef.current.cameraZoom = nextZoom;
      simRef.current.targetZoom = nextZoom;
      pinchBlockUntilRef.current = performance.now() + 380;
      notifyZoomChanged(nextZoom);
      return;
    }
    if (
      viewModeRef.current === 'DUNGEON' &&
      gameStateRef.current.status === 'PLAYING' &&
      !anyModalOpenRef.current
    ) {
      simRef.current.hoverTile = screenToDungeonTile(
        e.clientX,
        e.clientY,
        rect,
      );
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (townDragRef.current.pointerId === e.pointerId) {
      townDragRef.current.active = false;
      townDragRef.current.pointerId = null;
      townDragRef.current.isPainting = false;
      townDragRef.current.lastPaintedKey = null;
    }
    activePointersRef.current.delete(e.pointerId);
    if (townPinchRef.current.active && activePointersRef.current.size < 2)
      townPinchRef.current.active = false;
    if (pinchStateRef.current.active && activePointersRef.current.size < 2) {
      pinchStateRef.current.active = false;
      pinchBlockUntilRef.current = performance.now() + 380;
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (tut.tutorialActiveRef.current) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    if (viewModeRef.current === 'TOWN') {
      if (townSuppressClickRef.current) {
        townSuppressClickRef.current = false;
        return;
      }
      if (anyModalOpenRef.current) return;
      const save = townSaveRef.current;
      const {wx, wy} = screenToTownWorld(
        e.clientX,
        e.clientY,
        rect,
        townCameraRef.current,
      );
      if ((save.pendingDividendCE ?? 0) > 0) {
        const bp = getDividendBeaconWorldPos(save);
        if (Math.hypot(wx - bp.wx, wy - (bp.wy - 22)) <= 52) {
          collectTownDividend();
          return;
        }
      }
      if (
        !placingTypeRef.current &&
        !moveModeRef.current &&
        !paintingRoadRef.current &&
        !paintingDecorRef.current &&
        !eraseModeRef.current
      ) {
        const hitEvent = hitTestStreetEvent(save.activeStreetEvents, wx, wy);
        if (hitEvent) {
          if (hitEvent.kind === 'glitch_pest')
            handleResolveGlitchPest(hitEvent, false);
          else if (hitEvent.kind === 'packet_drop')
            applyTownResult(
              commitPacketDropResolution(save, hitEvent, TOWN_TILE_SIZE),
            );
          else if (hitEvent.kind === 'signal_trader') {
            setIsSignalTraderOpen(true);
            gameAudio.playConfirmSelect();
          }
          return;
        }
        const hitWorker = hitTestStaffedWorker(
          buildStaffedWorkerVisuals(save),
          wx,
          wy,
        );
        if (hitWorker) {
          const sp = getSpecies(hitWorker.speciesId);
          const msg = hitWorker.isColosseum
            ? `Sparring at ${hitWorker.buildingName}!`
            : hitWorker.hasAffinity
              ? `Boosting ${hitWorker.buildingName} (+15%)!`
              : `Calibrating ${hitWorker.buildingName} relays...`;
          townWorkerBubblesRef.current = [
            ...townWorkerBubblesRef.current.filter(
              (b) =>
                !(
                  b.uid === hitWorker.uid &&
                  b.buildingId === hitWorker.buildingId
                ),
            ),
            {
              uid: hitWorker.uid,
              buildingId: hitWorker.buildingId,
              wx: hitWorker.wx,
              wy: hitWorker.wy,
              text: msg,
              color: hitWorker.hasAffinity ? '#4ade80' : '#22d3ee',
              timer: 2.6,
            },
          ];
          gameAudio.playConfirmSelect();
          showTownToast(`${sp.name}: "${msg}"`);
          return;
        }
        const hitResident = hitTestTownResident(townResidentsRef.current, wx, wy);
        if (hitResident) {
          const sp = getSpecies(hitResident.speciesId);
          if (hitResident.giftCooldown <= 0 && townVisitGiftsRef.current < 5) {
            townVisitGiftsRef.current += 1;
            hitResident.giftCooldown = 45;
            hitResident.bubbleText = '+2 CE';
            hitResident.bubbleColor = '#facc15';
            hitResident.bubbleTimer = 1.8;
            updateTownSave((prev) => ({
              ...prev,
              bankedCodeEchoes: prev.bankedCodeEchoes + 2,
            }));
            gameAudio.playCoinPickup();
            showTownToast(`${sp.name} found +2 CE for you!`);
          } else {
            hitResident.bubbleText = '♥';
            hitResident.bubbleColor = '#fb7185';
            hitResident.bubbleTimer = 1.6;
            gameAudio.playConfirmSelect();
            showTownToast(`${sp.name} is enjoying your city!`);
          }
          return;
        }
      }
      const cell = screenToTownGrid(
        e.clientX,
        e.clientY,
        rect,
        townCameraRef.current,
      );
      if (!cell.inBounds) {
        setSelectedBuildingId(null);
        return;
      }
      executeTownGridTileAction(cell.gx, cell.gy, false);
      return;
    }

    if (
      da.isTurnResolvingRef.current ||
      isGameplayBlockedNow() ||
      pinchStateRef.current.active ||
      activePointersRef.current.size > 1 ||
      performance.now() < pinchBlockUntilRef.current
    ) {
      return;
    }
    const sim = simRef.current;
    const {gx, gy} = screenToDungeonTile(e.clientX, e.clientY, rect);
    if (
      gx < 0 ||
      gx >= sim.map.cols ||
      gy < 0 ||
      gy >= sim.map.rows ||
      !sim.map.explored[gy]?.[gx]
    ) {
      return;
    }
    const dx = gx - sim.player.gx;
    const dy = gy - sim.player.gy;
    const manhattan = Math.abs(dx) + Math.abs(dy);
    const tappedChest = sim.chests.find(
      (c) => !c.opened && c.gx === gx && c.gy === gy,
    );
    if (tappedChest && manhattan <= 1) {
      da.openTreasureChest(tappedChest);
      return;
    }
    const tappedEnemy = sim.enemies.find(
      (en) => en.hp > 0 && isTileOccupiedByEnemy(en, gx, gy),
    );
    if (tappedEnemy) {
      if (
        getEnemyChebyshevDistanceToPoint(tappedEnemy, sim.player.gx, sim.player.gy) ===
          1 &&
        isEnemyInChebyshevAttackRange(
          sim.map,
          tappedEnemy,
          sim.player.gx,
          sim.player.gy,
          1,
        )
      ) {
        sim.lockedTargetId = tappedEnemy.uid;
        da.executeBumpAttack(tappedEnemy);
        return;
      }
      const active = sim.party[sim.activeIndex];
      const maxRange = getPartyMemberMaxAttackRange(active);
      if (
        canSkillHitEnemy(
          sim.map,
          sim.player.gx,
          sim.player.gy,
          tappedEnemy,
          maxRange,
          true,
        )
      ) {
        const wasLocked = sim.lockedTargetId === tappedEnemy.uid;
        sim.lockedTargetId = tappedEnemy.uid;
        if (dx !== 0) sim.player.facing = dx > 0 ? 'right' : 'left';
        sim.player.lastDir = {
          dx: dx === 0 ? 0 : Math.sign(dx),
          dy: dy === 0 ? 0 : Math.sign(dy),
        };
        if (!wasLocked) {
          spawnBurst(gx, gy, '#22d3ee', 6);
          pushLog(
            `Target locked: ${formatEnemyLogName(tappedEnemy)} (Keys 1-5 to strike)`,
          );
          gameAudio.playCrispClick();
          syncHud();
          return;
        }
        const rangedIdx = active?.equippedMoves.findIndex((s) => {
          if (!s || (s.cooldown ?? 0) > 0) return false;
          const mv = getMove(s.moveId);
          return (
            isMoveOffensive(mv) &&
            canSkillHitEnemy(
              sim.map,
              sim.player.gx,
              sim.player.gy,
              tappedEnemy,
              getSkillEffectiveRange(mv, s.affixes),
              true,
            )
          );
        });
        if (rangedIdx !== undefined && rangedIdx >= 0) {
          da.triggerMoveAction((rangedIdx + 1) as 1 | 2 | 3 | 4 | 5);
          return;
        }
      } else if (sim.map.visible[gy]?.[gx]) {
        sim.lockedTargetId = null;
      }
    }
    if (manhattan === 1) {
      da.stepDirection(dx, dy);
      return;
    }
    const step = findNextStepBFS(
      sim.map,
      sim.enemies,
      sim.player.gx,
      sim.player.gy,
      gx,
      gy,
    );
    if (step) da.stepDirection(step.dx, step.dy);
  };

  // Ref-Cached Game Loop (update & draw)
  const update = (dt: number) => {
    if (viewModeRef.current === 'TOWN') {
      townElapsedRef.current += dt;
      updateTownResidents(townResidentsRef.current, townSaveRef.current, dt);
      for (let i = townTurretZapsRef.current.length - 1; i >= 0; i--) {
        townTurretZapsRef.current[i].life += dt;
        if (
          townTurretZapsRef.current[i].life >=
          townTurretZapsRef.current[i].maxLife
        )
          townTurretZapsRef.current.splice(i, 1);
      }
      for (let i = townPopupsRef.current.length - 1; i >= 0; i--) {
        townPopupsRef.current[i].life += dt;
        if (townPopupsRef.current[i].life >= townPopupsRef.current[i].maxLife)
          townPopupsRef.current.splice(i, 1);
      }
      for (let i = townWorkerBubblesRef.current.length - 1; i >= 0; i--) {
        townWorkerBubblesRef.current[i].timer -= dt;
        if (townWorkerBubblesRef.current[i].timer <= 0)
          townWorkerBubblesRef.current.splice(i, 1);
      }
      if (!anyModalOpenRef.current && !tut.tutorialActiveRef.current) {
        const save = townSaveRef.current;
        const turret = save.buildings.find((b) => b.type === 'firewall_turret');
        const pest = (save.activeStreetEvents ?? []).find(
          (ev) => ev.kind === 'glitch_pest' && !ev.resolved,
        );
        if (
          turret &&
          pest &&
          Math.max(Math.abs(turret.gx - pest.gx), Math.abs(turret.gy - pest.gy)) <=
            5
        ) {
          turretZapTimerRef.current -= dt;
          if (turretZapTimerRef.current <= 0) {
            turretZapTimerRef.current = 1.2;
            townTurretZapsRef.current.push({
              id: `zap_${Date.now()}`,
              fromX: (turret.gx + 0.5) * TOWN_TILE_SIZE,
              fromY: (turret.gy + 0.32) * TOWN_TILE_SIZE,
              toX: (pest.gx + 0.5) * TOWN_TILE_SIZE,
              toY: (pest.gy + 0.45) * TOWN_TILE_SIZE,
              life: 0,
              maxLife: 0.42,
            });
            handleResolveGlitchPest(pest, true);
          }
        }
      }
      return;
    }

    const sim = simRef.current;
    sim.elapsed += dt;
    const isTutorialLiveCanvas =
      tut.tutorialActiveRef.current &&
      viewModeRef.current === 'DUNGEON' &&
      gameStateRef.current.status === 'PLAYING' &&
      !anyModalOpenRef.current;
    const isCompactFloatingModal =
      viewModeRef.current === 'DUNGEON' &&
      gameStateRef.current.status === 'PLAYING' &&
      !isFullScreenOpaqueModalOpenRef.current &&
      anyModalOpenRef.current;

    if (
      !isTutorialLiveCanvas &&
      (tut.tutorialActiveRef.current ||
        viewModeRef.current !== 'DUNGEON' ||
        gameStateRef.current.status !== 'PLAYING' ||
        isFullScreenOpaqueModalOpenRef.current)
    ) {
      return;
    }

    if (!isTutorialLiveCanvas && isCompactFloatingModal) {
      tickDungeonVisualsOnly(sim, dt);
      return;
    }

    const cfg = controlConfigRef.current;
    const pressed = pressedKeyCodesRef.current;
    const t = touchRef.current;
    if (!isTutorialLiveCanvas && !da.isTurnResolvingRef.current) {
      const moveL = isAnyKeyboardActionPressed(cfg, 'moveLeft', pressed);
      const moveR = isAnyKeyboardActionPressed(cfg, 'moveRight', pressed);
      const moveU = isAnyKeyboardActionPressed(cfg, 'moveUp', pressed);
      const moveD = isAnyKeyboardActionPressed(cfg, 'moveDown', pressed);
      const kdx = moveL && !moveR ? -1 : moveR && !moveL ? 1 : 0;
      const kdy = moveU && !moveD ? -1 : moveD && !moveU ? 1 : 0;
      const dirKey = `${kdx},${kdy}`;
      if (kdx !== 0 || kdy !== 0) {
        if (dirKey !== lastDirKeyRef.current) {
          lastDirKeyRef.current = dirKey;
          keyRepeatTimerRef.current = 0.22;
          da.stepDirection(kdx, kdy);
        } else {
          keyRepeatTimerRef.current -= dt;
          if (keyRepeatTimerRef.current <= 0) {
            keyRepeatTimerRef.current = Math.max(
              0.12,
              cfg.repeatDelayMs / 1000,
            );
            da.stepDirection(kdx, kdy);
          }
        }
      } else {
        lastDirKeyRef.current = '';
        keyRepeatTimerRef.current = 0;
      }

      if (isAnyKeyboardActionPressed(cfg, 'wait', pressed)) {
        if (!waitKeyHeldRef.current) {
          waitKeyHeldRef.current = true;
          waitKeyRepeatTimerRef.current = 0.22;
          waitKeyBlockedUntilReleaseRef.current = !da.handleWaitTurn(false);
        } else if (!waitKeyBlockedUntilReleaseRef.current) {
          waitKeyRepeatTimerRef.current -= dt;
          if (waitKeyRepeatTimerRef.current <= 0) {
            waitKeyRepeatTimerRef.current = Math.max(
              0.12,
              cfg.repeatDelayMs / 1000,
            );
            if (!da.handleWaitTurn(true))
              waitKeyBlockedUntilReleaseRef.current = true;
          }
        }
      } else {
        waitKeyHeldRef.current = false;
        waitKeyRepeatTimerRef.current = 0;
        waitKeyBlockedUntilReleaseRef.current = false;
      }

      const swipe = swipeRef.current;
      if (swipe) {
        if (
          !pinchStateRef.current.active &&
          performance.now() >= pinchBlockUntilRef.current &&
          performance.now() - swipe.at <= 160
        ) {
          if (swipe.dir === 'left') da.stepDirection(-1, 0);
          else if (swipe.dir === 'right') da.stepDirection(1, 0);
          else if (swipe.dir === 'up') da.stepDirection(0, -1);
          else if (swipe.dir === 'down') da.stepDirection(0, 1);
        }
        swipeRef.current = null;
      }
      for (const s of [1, 2, 3, 4, 5] as const) {
        const k = `move${s}`;
        if ((t.taps[k] ?? 0) > 0) {
          t.taps[k] = 0;
          da.triggerMoveAction(s);
        }
      }
      if ((t.taps.switchParty ?? 0) > 0) {
        t.taps.switchParty = 0;
        da.switchPartyMember();
      }
      if ((t.taps.targetCycle ?? 0) > 0) {
        t.taps.targetCycle = 0;
        da.cycleLockedTarget();
      }
      if ((t.taps.bagOrb ?? 0) > 0) {
        t.taps.bagOrb = 0;
        da.consumeBagItem('ORB');
      }
      if ((t.taps.bagChip ?? 0) > 0) {
        t.taps.bagChip = 0;
        da.consumeBagItem('CHIP');
      }
    } else {
      swipeRef.current = null;
      for (const k of [
        'move1',
        'move2',
        'move3',
        'move4',
        'move5',
        'switchParty',
        'bagOrb',
        'bagChip',
      ]) {
        t.taps[k] = 0;
      }
    }
    if (!isTutorialLiveCanvas) {
      if ((t.taps.openMoves ?? 0) > 0) {
        t.taps.openMoves = 0;
        setInRunMovesPartyIdx(sim.activeIndex);
        setInRunMovesSlot(1);
        setIsInRunMovesOpen(true);
        gameAudio.playCrispClick();
      }
      if ((t.taps.openStats ?? 0) > 0) {
        t.taps.openStats = 0;
        openStatsInspector(sim.activeIndex);
      }
      if ((t.taps.openRelics ?? 0) > 0) {
        t.taps.openRelics = 0;
        setIsRelicsOpen(true);
        gameAudio.playCrispClick();
      }
    }

    tickDungeonEntitiesAndCamera({
      sim,
      dt,
      isTutorialLiveCanvas,
      isPinchActive: pinchStateRef.current.active,
      spawnStepParticles,
    });
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    if (viewModeRef.current === 'TOWN') {
      const viewW = Math.max(240, dungeonSizeRef.current.width);
      const viewH = Math.max(160, dungeonSizeRef.current.height);
      if (!townCameraFittedRef.current) {
        townCameraRef.current = computeFitTownCamera(viewW, viewH);
        townCameraFittedRef.current = true;
      }
      prepareCanvasCapped(ctx, viewW, viewH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, viewW, viewH);
      drawTownScene(
        ctx,
        viewW,
        viewH,
        townSaveRef.current,
        {
          placingType: placingTypeRef.current,
          paintingRoad: paintingRoadRef.current,
          paintingDecor: paintingDecorRef.current,
          eraseMode: eraseModeRef.current,
          moveMode: moveModeRef.current,
          movingBuildingId: movingBuildingIdRef.current,
          selectedBuildingId: selectedBuildingIdRef.current,
          hoverGrid: townHoverGridRef.current,
          hoverPortal: townHoverPortalRef.current,
          portalSelected: isPortalModalOpenRef.current,
          showSynergies: showSynergiesRef.current,
          controllerCursor:
            activeInputModeRef.current === 'gamepad' && !anyModalOpenRef.current
              ? townCursorRef.current
              : null,
          turretZaps: townTurretZapsRef.current,
          floatingPopups: townPopupsRef.current,
          workerBubbles: townWorkerBubblesRef.current,
        },
        assets,
        townElapsedRef.current,
        townCameraRef.current,
        townMetricsRef.current,
        townResidentsRef.current,
      );
      return;
    }

    const viewW = Math.max(320, dungeonSizeRef.current.width);
    const viewH = Math.max(180, dungeonSizeRef.current.height);
    renderDungeonFrame({
      ctx,
      viewW,
      viewH,
      sim: simRef.current,
      assets,
      floorCacheCanvasRef,
      floorCacheMetaRef,
    });

    if (
      viewModeRef.current === 'DUNGEON' &&
      gameStateRef.current.status === 'PLAYING'
    ) {
      const mmCanvas = minimapCanvasRef.current;
      const mmCtx = mmCanvas?.getContext('2d');
      if (mmCanvas && mmCtx) {
        renderMinimap(
          mmCtx,
          mmCanvas.width,
          mmCanvas.height,
          simRef.current,
          false,
        );
      }
      if (isMapModalOpenRef.current) {
        const expCanvas = expandedMapCanvasRef.current;
        const expCtx = expCanvas?.getContext('2d');
        if (expCanvas && expCtx) {
          renderMinimap(
            expCtx,
            expCanvas.width,
            expCanvas.height,
            simRef.current,
            true,
          );
        }
      }
    }
  };

  const updateRef = useRef(update);
  const drawRef = useRef(draw);
  updateRef.current = update;
  drawRef.current = draw;

  useEffect(() => {
    let raf = 0;
    let lastModalMapDrawAt = 0;
    const loop = (time: number) => {
      raf = requestAnimationFrame(loop);

      if (inputRef.current && !tut.tutorialActiveRef.current) {
        const cancelPressed = inputRef.current.actions.cancel;
        if (cancelPressed && !lastCancelRef.current) {
          const st = gameStateRef.current.status;
          if (
            viewModeRef.current === 'TITLE' &&
            st === 'START' &&
            !isHowToPlayOpenRef.current &&
            !isTitleSubModalOpenRef.current &&
            activeCutsceneRef.current === null
          ) {
            exitChat({}).catch(() => {});
          } else if (['GAME_OVER', 'VICTORY', 'LEVEL_COMPLETE'].includes(st)) {
            viewModeRef.current = 'TITLE';
            setViewMode('TITLE');
            setGameState((prev) => ({...prev, status: 'START'}));
          }
        }
        lastCancelRef.current = cancelPressed;
      }

      if (
        viewModeRef.current === 'TITLE' ||
        viewModeRef.current === 'STARTER_SELECT' ||
        (typeof document !== 'undefined' &&
          (document.hidden || document.visibilityState === 'hidden'))
      ) {
        wasThrottledRef.current = true;
        return;
      }

      const isTutorialLiveBattle =
        tut.tutorialActiveRef.current &&
        viewModeRef.current === 'DUNGEON' &&
        gameStateRef.current.status === 'PLAYING' &&
        !isTypeChartOpenRef.current &&
        !isStatsOpenRef.current &&
        !isGameMenuOpenRef.current;

      if (!isTutorialLiveBattle && isFullScreenOpaqueModalOpenRef.current) {
        wasThrottledRef.current = true;
        if (isMapModalOpenRef.current && time - lastModalMapDrawAt >= 80) {
          lastModalMapDrawAt = time;
          simRef.current.elapsed += 0.08;
          const expCanvas = expandedMapCanvasRef.current;
          const expCtx = expCanvas?.getContext('2d');
          if (expCanvas && expCtx) {
            renderMinimap(
              expCtx,
              expCanvas.width,
              expCanvas.height,
              simRef.current,
              true,
            );
          }
        } else if (
          canvasDirtyRef.current &&
          (gameStateRef.current.status === 'GAME_OVER' ||
            gameStateRef.current.status === 'VICTORY')
        ) {
          canvasDirtyRef.current = false;
          const ctx = canvasRef.current?.getContext('2d');
          if (ctx) drawRef.current(ctx);
        }
        return;
      }

      if (!isTutorialLiveBattle && anyModalOpenRef.current) {
        const sim = simRef.current;
        const hasFx =
          viewModeRef.current === 'DUNGEON' &&
          (sim.attackVfx.effects.length > 0 ||
            sim.particles.length > 0 ||
            sim.floatingTexts.length > 0 ||
            sim.projectiles.length > 0 ||
            sim.player.lungeTimer > 0 ||
            sim.player.hitFlash > 0 ||
            sim.phaseFlash.timer > 0);
        if (!hasFx) {
          wasThrottledRef.current = true;
          if (canvasDirtyRef.current) {
            canvasDirtyRef.current = false;
            const ctx = canvasRef.current?.getContext('2d');
            if (ctx) drawRef.current(ctx);
          }
          return;
        }
      }

      if (wasThrottledRef.current) {
        wasThrottledRef.current = false;
        stepperRef.current = createFixedStepper(
          getConfig('stepMs'),
          getConfig('maxSubSteps'),
        );
      }

      stepperRef.current?.(time, (dt) => updateRef.current(dt));
      canvasDirtyRef.current = false;
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) drawRef.current(ctx);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Memoized Derived Town & Kennel Data
  const isMusicPlaying =
    (viewMode === 'TITLE' ||
      viewMode === 'STARTER_SELECT' ||
      viewMode === 'TOWN' ||
      (viewMode === 'DUNGEON' && gameState.status === 'PLAYING')) &&
    !isGameMenuOpen;

  const kennelBuildCost = getBuildingUpgradeCost('monster_kennel', 0) ?? 150;
  const compilerBuildCost = getBuildingUpgradeCost('move_compiler', 0) ?? 165;
  const selectedBuilding =
    townSave.buildings.find((b) => b.id === selectedBuildingId) ?? null;
  const kennelBuilt = townSave.buildings.some(
    (b) => b.type === 'monster_kennel',
  );
  const compilerBuilt = townSave.buildings.some(
    (b) => b.type === 'move_compiler',
  );
  const maxKennelStartingSlots = getMaxKennelStartingSlots(
    townBonuses.kennelLevel,
  );
  const activeSquadMonsters = useMemo(() => {
    const byUid = new Map(townSave.kennelRoster.map((m) => [m.uid, m]));
    return townSave.activeSquadIds
      .slice(0, maxKennelStartingSlots)
      .map((uid) => byUid.get(uid))
      .filter((m): m is SavedMonster => Boolean(m));
  }, [townSave.kennelRoster, townSave.activeSquadIds, maxKennelStartingSlots]);

  const unlockedRoster = useMemo(() => {
    const order = new Map(MONSTER_ROSTER.map((sp, i) => [sp.id, i]));
    const map = new Map<number, SavedMonster>();
    for (const m of townSave.kennelRoster) {
      if (!isUntameableSpecies(m.speciesId) && !map.has(m.speciesId)) {
        map.set(m.speciesId, m);
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => (order.get(a.speciesId) ?? 999) - (order.get(b.speciesId) ?? 999),
    );
  }, [townSave.kennelRoster]);

  const squadSlotBySpeciesId = useMemo(
    () => new Map(activeSquadMonsters.map((m, i) => [m.speciesId, i])),
    [activeSquadMonsters],
  );

  const filteredKennelRoster = useMemo(() => {
    const q = kennelSearch.trim().toLowerCase().replace(/^#/, '');
    return unlockedRoster.filter((mon) => {
      const sp = getSpecies(mon.speciesId);
      if (kennelTierFilter !== 'ALL' && sp.rarityCategory !== kennelTierFilter)
        return false;
      if (kennelTypeFilter !== 'ALL' && !sp.types.includes(kennelTypeFilter))
        return false;
      return !q || sp.name.toLowerCase().includes(q) || String(sp.id).includes(q) || sp.types.some((t) => t.toLowerCase().includes(q));
    });
  }, [unlockedRoster, kennelTierFilter, kennelTypeFilter, kennelSearch]);

  const filteredCompilerRoster = useMemo(() => {
    const q = compilerSearch.trim().toLowerCase().replace(/^#/, '');
    return unlockedRoster.filter((u) => {
      const sp = getSpecies(u.speciesId);
      if (compilerTypeFilter !== 'ALL' && !sp.types.includes(compilerTypeFilter))
        return false;
      return !q || sp.name.toLowerCase().includes(q) || String(sp.id).includes(q);
    });
  }, [unlockedRoster, compilerTypeFilter, compilerSearch]);

  const placedBuildingByType = useMemo(
    () => new Map(townSave.buildings.map((b) => [b.type, b])),
    [townSave.buildings],
  );

  const isTitleSceneActive =
    viewMode === 'TITLE' && gameState.status === 'START';
  const isStarterSelectActive = viewMode === 'STARTER_SELECT';
  const isTutorialSuppressed =
    activeCutscene !== null ||
    isEvolutionOverlayOpen ||
    isBranchEvoOpen ||
    isLevelUpChooserOpen ||
    isChestOfferOpen ||
    isRecruitOfferOpen ||
    viewMode === 'TITLE' ||
    viewMode === 'STARTER_SELECT' ||
    (viewMode === 'DUNGEON' && gameState.status !== 'PLAYING');

  const handleResetTownSave = useCallback(() => {
    clearSuspendedRunState();
    tut.resetTutorialPersistence();
    introTriggerAttemptedRef.current = false;
    const fresh = resetAllPersistentSaves();
    townSaveRef.current = fresh;
    setTownSave(fresh);
    setSelectedBuildingId(null);
    clearTownBuildTools();
    townCameraFittedRef.current = false;
    townUserTransformedRef.current = false;
    setIsResetConfirmOpen(false);
    if (viewModeRef.current === 'TITLE') {
      introTriggerAttemptedRef.current = true;
      setActiveCutscene({
        kind: 'intro',
        mode: 'disembodied',
        lines: INTRO_CUTSCENE_LINES,
      });
    }
    gameAudio.playChiptuneExplosion();
    showTownToast('Town save reset to fresh start!');
  }, [clearSuspendedRunState, clearTownBuildTools, showTownToast, tut]);

  const handleImportTownSave = useCallback(
    (
      imported: TownSaveState,
      summary: {
        speciesCount: number;
        encounteredGodCount: number;
        loggedCount: number;
        relicsDiscoveredCount: number;
        ce: number;
        buildingCount: number;
        runs: number;
        suspendedRunInfo: SuspendedRunSummary | null;
      },
      importedSuspendedRun: SuspendedRunSave | null,
    ) => {
      const merged: TownSaveState =
        importedSuspendedRun && importedSuspendedRun.relics.length > 0
          ? {
              ...imported,
              discoveredRelics: Array.from(
                new Set([
                  ...(imported.discoveredRelics ?? []).map((id) =>
                    normalizeRelicCodexId(id),
                  ),
                  ...importedSuspendedRun.relics.map((r) =>
                    normalizeRelicCodexId(r.itemId),
                  ),
                ]),
              ).sort(),
            }
          : imported;
      saveTownSave(merged);
      townSaveRef.current = merged;
      setTownSave(merged);
      if (importedSuspendedRun) {
        saveSuspendedRun(importedSuspendedRun);
        suspendedRunRef.current = importedSuspendedRun;
        setSuspendedRun(importedSuspendedRun);
      } else {
        clearSuspendedRunState();
      }
      if (imported.controlConfig) {
        controlConfigRef.current = imported.controlConfig;
        setControlConfig(imported.controlConfig);
        saveControlConfig(imported.controlConfig);
      }
      setSelectedBuildingId(null);
      clearTownBuildTools();
      townCameraFittedRef.current = false;
      townUserTransformedRef.current = false;
      setIsInspectorOpen(false);
      showTownToast(
        `Save Imported! (${summary.loggedCount}/${MONSTER_ROSTER.length} Logged, Relics: ${summary.relicsDiscoveredCount}/${RELIC_CODEX_TOTAL}, ${summary.ce} CE)`,
      );
    },
    [clearSuspendedRunState, clearTownBuildTools, showTownToast],
  );

  return (
    <div
      className="fixed inset-0 h-[100dvh] w-[100dvw] overflow-hidden touch-none flex flex-col bg-[#030907] text-emerald-50 select-none tabular-nums"
      style={{fontFamily: getConfig('fontFamily')}}>
      <div aria-hidden="true" className="crt-scanlines z-[1]" />
      {!assetsReady && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#030907] text-emerald-300">
          <div className="crt-display text-base sm:text-lg tracking-widest animate-pulse text-center px-4">
            // BOOTING PNGMON ROGUE DUNGEON...
          </div>
        </div>
      )}

      <DungeonMusicPlayer
        url={BACKGROUND_MUSIC_URL}
        isPlaying={isMusicPlaying}
        isMuted={musicMuted}
        volume={getConfig('defaultMusicVolume')}
        unlockTrigger={audioUnlockTick}
        onAutoplayBlockedChange={handleAutoplayBlockedChange}
      />

      {!isTitleSceneActive && !isStarterSelectActive && (
        <TopTelemetryHeader
          viewMode={viewMode}
          gameState={gameState}
          isShortLandscape={isShortLandscape}
          hud={hud}
          townSave={townSave}
          townMetrics={townMetrics}
          townBonuses={townBonuses}
          suspendedRun={suspendedRun}
          activeSquadMonsters={activeSquadMonsters}
          maxKennelStartingSlots={maxKennelStartingSlots}
          kennelBuilt={kennelBuilt}
          compilerBuilt={compilerBuilt}
          kennelBuildCost={kennelBuildCost}
          compilerBuildCost={compilerBuildCost}
          unlockedRoster={unlockedRoster}
          compilerSpeciesId={compilerSpeciesId}
          sfxMuted={sfxMuted}
          musicMuted={musicMuted}
          onOpenTownStats={() => {
            setIsTownStatsOpen(true);
            gameAudio.playCrispClick();
          }}
          onCollectDividend={collectTownDividend}
          onInspectBuildingByType={(bType) => {
            const bld = townSave.buildings.find((b) => b.type === bType);
            if (bld) {
              clearTownBuildTools();
              setSelectedBuildingId(bld.id);
              setIsInspectorOpen(true);
              gameAudio.playCrispClick();
            }
          }}
          onOpenPortalFromDepthPill={() => {
            clearTownBuildTools();
            setIsPortalModalOpen(true);
            gameAudio.playCrispClick();
          }}
          onResumeSuspendedDelve={() => {
            clearTownBuildTools();
            resumeSuspendedDelve();
          }}
          onOpenKennel={() => setIsKennelOpen(true)}
          onOpenMoveCompiler={(spId) => {
            setCompilerSpeciesId(spId);
            setCompilerActiveSlot(1);
            setIsMoveCompilerOpen(true);
          }}
          onOpenSaveData={() => {
            clearTownBuildTools();
            setIsSaveDataOpen(true);
            gameAudio.playCrispClick();
          }}
          onOpenControls={() => {
            clearTownBuildTools();
            openControlsModal();
          }}
          onToggleTypeChart={() => {
            if (viewMode === 'TOWN') clearTownBuildTools();
            setIsTypeChartOpen((v) => !v);
            gameAudio.playCrispClick();
          }}
          onClickTownDelve={() => {
            clearTownBuildTools();
            gameAudio.playConfirmSelect();
            if (!townSaveRef.current.hasChosenStarter) {
              openStarterSelect('TOWN');
              return;
            }
            if (tut.tutorialActiveRef.current)
              tut.stopTutorialClean(true, false, true);
            setConfirmPortalOverwrite(false);
            setPortalOverwritePreconfirmed(false);
            setIsPortalModalOpen(true);
          }}
          onToggleGameMenu={() => setIsGameMenuOpen((v) => !v)}
          onOpenStatsInspector={openStatsInspector}
          onSwitchPartyMember={(idx) => da.switchPartyMember(idx)}
          onToggleRelics={() => {
            setIsTypeChartOpen(false);
            setIsBagOpen(false);
            setIsMapModalOpen(false);
            setIsStatsOpen(false);
            setIsInRunMovesOpen(false);
            setIsRelicsOpen((v) => !v);
            gameAudio.playCrispClick();
          }}
          onToggleAllAudio={toggleAllAudio}
          onShowTownToast={showTownToast}
        />
      )}

      {assetsReady && (
        <div
          ref={canvasContainerRef}
          className="flex-1 w-full min-h-0 flex items-center justify-center bg-[#0a0b14] relative overflow-hidden">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onClick={handleCanvasClick}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            onPointerLeave={() => {
              simRef.current.hoverTile = null;
              townHoverGridRef.current = null;
              townHoverPortalRef.current = false;
            }}
            className={
              viewMode === 'TOWN'
                ? 'w-full h-full touch-none cursor-grab active:cursor-grabbing block'
                : 'w-full h-full touch-none cursor-crosshair block'
            }
          />

          {viewMode === 'DUNGEON' && gameState.status === 'PLAYING' && (
            <DungeonCanvasOverlays
              hud={hud}
              isShortLandscape={isShortLandscape}
              anyModalOpen={anyModalOpen}
              zoomDisplay={zoomDisplay}
              zoomPillVisible={zoomPillVisible}
              controlConfig={controlConfig}
              activeInputMode={activeInputMode}
              minimapCanvasRef={minimapCanvasRef}
              onResetZoom={resetCameraZoom}
              onToggleMapModal={() => {
                setIsTypeChartOpen(false);
                setIsBagOpen(false);
                setIsMapModalOpen((p) => !p);
                gameAudio.playCrispClick();
              }}
            />
          )}

          {viewMode === 'TOWN' && (
            <TownCanvasOverlays
              townToast={townToast}
              activeInputMode={activeInputMode}
              anyModalOpen={anyModalOpen}
              controlConfig={controlConfig}
            />
          )}
        </div>
      )}

      {viewMode === 'TOWN' && assetsReady && (
        <TownBuilderDock
          townSave={townSave}
          townMetrics={townMetrics}
          builderTab={builderTab}
          showSynergies={showSynergies}
          placingType={placingType}
          paintingRoad={paintingRoad}
          paintingDecor={paintingDecor}
          eraseMode={eraseMode}
          moveMode={moveMode}
          movingBuildingId={movingBuildingId}
          selectedBuildingId={selectedBuildingId}
          placedBuildingByType={placedBuildingByType}
          onSelectTab={(tab) => {
            setBuilderTab(tab);
            gameAudio.playCrispClick();
          }}
          onToggleSynergies={() => {
            setShowSynergies((v) => !v);
            gameAudio.playCrispClick();
          }}
          onFitTownView={fitTownView}
          onClearBuildTools={() => {
            clearTownBuildTools();
            gameAudio.playCrispClick();
          }}
          onSelectToolbarBuilding={handleSelectToolbarBuilding}
          onToggleRoadTool={(rType) => {
            setPlacingType(null);
            setPaintingDecor(null);
            setEraseMode(false);
            setMoveMode(false);
            setMovingBuildingId(null);
            setPaintingRoad((p) => (p === rType ? null : rType));
            gameAudio.playCrispClick();
          }}
          onToggleEraseTool={() => {
            setPlacingType(null);
            setPaintingRoad(null);
            setPaintingDecor(null);
            setMoveMode(false);
            setMovingBuildingId(null);
            setEraseMode((p) => !p);
            gameAudio.playCrispClick();
          }}
          onToggleDecorTool={(dType) => {
            setPlacingType(null);
            setPaintingRoad(null);
            setEraseMode(false);
            setMoveMode(false);
            setMovingBuildingId(null);
            setPaintingDecor((p) => (p === dType ? null : dType));
            gameAudio.playCrispClick();
          }}
          onToggleMoveMode={() => {
            if (townSave.buildings.length === 0) {
              gameAudio.playErrorBuzz();
              showTownToast('Build a structure first before moving!');
              return;
            }
            setPlacingType(null);
            setPaintingRoad(null);
            setPaintingDecor(null);
            setEraseMode(false);
            setIsInspectorOpen(false);
            setMoveMode((p) => {
              if (p) setMovingBuildingId(null);
              return !p;
            });
            gameAudio.playCrispClick();
          }}
          onOpenTownStats={() => {
            setIsTownStatsOpen(true);
            gameAudio.playCrispClick();
          }}
        />
      )}

      {viewMode === 'DUNGEON' &&
        gameState.status === 'PLAYING' &&
        !anyModalOpen && (
          <DungeonControlsOverlay
            hud={hud}
            isShortLandscape={isShortLandscape}
            anyModalOpen={anyModalOpen}
            tutorialActive={tut.tutorialActive}
            showTouchControls={showTouchControls}
            touchRef={touchRef}
            controlConfig={controlConfig}
            activeInputMode={activeInputMode}
            onStepDirection={da.stepDirection}
            onWaitTurn={da.handleWaitTurn}
            onTriggerMoveAction={da.triggerMoveAction}
            onSwitchPartyMember={() => da.switchPartyMember()}
            onCycleLockedTarget={da.cycleLockedTarget}
            onConsumeBagItem={da.consumeBagItem}
            onOpenStatsInspector={() => openStatsInspector(hud.activeIndex)}
            onOpenRelics={() => {
              setIsTypeChartOpen(false);
              setIsBagOpen(false);
              setIsMapModalOpen(false);
              setIsStatsOpen(false);
              setIsInRunMovesOpen(false);
              setIsRelicsOpen(true);
              gameAudio.playCrispClick();
            }}
            onOpenInRunMoves={() => {
              setIsTypeChartOpen(false);
              setIsBagOpen(false);
              setIsMapModalOpen(false);
              setIsStatsOpen(false);
              setIsRelicsOpen(false);
              setInRunMovesPartyIdx(hud.activeIndex);
              setInRunMovesSlot(1);
              setIsInRunMovesOpen(true);
              gameAudio.playCrispClick();
            }}
          />
        )}

      {isTitleSceneActive && !autoStartPending && assetsReady && (
        <TitleScreen
          townSave={townSave}
          suspendedRun={suspendedRun}
          assetsManifest={ASSETS_MANIFEST}
          audioMuted={sfxMuted && musicMuted}
          bgmAutoplayBlocked={bgmAutoplayBlocked}
          isAnySubModalOpen={
            isHowToPlayOpen ||
            tut.isTutorialLauncherOpen ||
            isResetConfirmOpen ||
            isSaveDataOpen ||
            isControlsOpen ||
            isPortalModalOpen ||
            activeCutscene !== null
          }
          activeInputMode={activeInputMode}
          controlConfig={controlConfig}
          onStartDelve={(preconfirmed = false) => {
            if (!townSaveRef.current.hasChosenStarter) {
              openStarterSelect('TITLE');
              return;
            }
            setConfirmPortalOverwrite(false);
            setPortalOverwritePreconfirmed(Boolean(preconfirmed));
            setIsPortalModalOpen(true);
          }}
          onResumeSuspendedDelve={resumeSuspendedDelve}
          onEnterTownHub={enterTownHub}
          onOpenHowToPlay={() => {
            setHowToPlaySource('START');
            setIsHowToPlayOpen(true);
          }}
          onOpenTutorial={() => {
            tut.setIsTutorialLauncherOpen(false);
            setIsHowToPlayOpen(false);
            setIsGameMenuOpen(false);
            tut.tutorialTitlePreviewRef.current = true;
            tut.startTutorial('dungeon', false);
          }}
          onOpenSaveData={() => setIsSaveDataOpen(true)}
          onOpenControls={() => openControlsModal()}
          onToggleAudioMute={toggleAllAudio}
          onResetSaveConfirmed={handleResetTownSave}
          onSubModalChange={setIsTitleSubModalOpen}
        />
      )}

      {isStarterSelectActive && assetsReady && (
        <StarterSelectScreen
          assetsManifest={ASSETS_MANIFEST}
          dojoLevel={townBonuses.dojoLevel}
          onConfirmStarter={handleConfirmStarter}
          onBack={handleStarterSelectBack}
        />
      )}

      {viewMode === 'TOWN' && (
        <TownModalsLayer
          townSave={townSave}
          townMetrics={townMetrics}
          townBonuses={townBonuses}
          selectedBuilding={selectedBuilding}
          isInspectorOpen={isInspectorOpen}
          isTownStatsOpen={isTownStatsOpen}
          isKennelOpen={isKennelOpen}
          isMoveCompilerOpen={isMoveCompilerOpen}
          activeSquadMonsters={activeSquadMonsters}
          maxKennelStartingSlots={maxKennelStartingSlots}
          unlockedRoster={unlockedRoster}
          unlockedSpeciesCount={unlockedRoster.length}
          squadSlotBySpeciesId={squadSlotBySpeciesId}
          filteredKennelRoster={filteredKennelRoster}
          kennelSearch={kennelSearch}
          kennelTypeFilter={kennelTypeFilter}
          kennelTierFilter={kennelTierFilter}
          filteredCompilerRoster={filteredCompilerRoster}
          compilerSearch={compilerSearch}
          compilerTypeFilter={compilerTypeFilter}
          compilerSpeciesId={compilerSpeciesId}
          compilerActiveSlot={compilerActiveSlot}
          onCloseInspector={() => setIsInspectorOpen(false)}
          onCloseTownStats={() => setIsTownStatsOpen(false)}
          onCloseKennel={() => setIsKennelOpen(false)}
          onCloseMoveCompiler={() => setIsMoveCompilerOpen(false)}
          onOpenKennelFromInspector={() => {
            setIsInspectorOpen(false);
            setIsKennelOpen(true);
          }}
          onOpenMoveCompilerFromInspector={() => {
            const firstUnlocked =
              unlockedRoster[0]?.speciesId ?? STARTER_SPECIES_ID;
            if (!unlockedRoster.some((u) => u.speciesId === compilerSpeciesId))
              setCompilerSpeciesId(firstUnlocked);
            setCompilerActiveSlot(1);
            setIsInspectorOpen(false);
            setIsMoveCompilerOpen(true);
            gameAudio.playConfirmSelect();
          }}
          onUpgradeBuilding={handleUpgradeBuilding}
          onStartMoveBuilding={(bld) => {
            const def = BUILDING_DEFS[bld.type];
            setIsInspectorOpen(false);
            setPlacingType(null);
            setMoveMode(true);
            setMovingBuildingId(bld.id);
            gameAudio.playCrispClick();
            showTownToast(
              `Tap an open ${def.width}×${def.height} plot to relocate ${def.name}!`,
            );
          }}
          onSetOverclockTier={(tier) => {
            const maxT =
              townSaveRef.current.buildings.find(
                (b) => b.type === 'overclock_spire',
              )?.level ?? 0;
            const c = Math.max(0, Math.min(maxT, Math.floor(tier)));
            updateTownSave((prev) => ({...prev, activeOverclockTier: c}));
            if (c > 0) gameAudio.playPowerupChime();
            else gameAudio.playCrispClick();
          }}
          onSelectDelveDepth={handleSelectDelveDepth}
          onToggleThemeRun={handleToggleThemeRun}
          onSelectThemePreset={(types, name) => {
            updateTownSave((prev) => ({
              ...prev,
              themeRunTypes: [...types].slice(0, 4),
              themeRunEnabled: prev.buildings.some(
                (b) => b.type === 'theme_filter',
              ),
            }));
            gameAudio.playConfirmSelect();
            showTownToast(`Theme Preset: ${name} (${types.join('·')})`);
          }}
          onToggleThemeType={(t) => {
            const cur = townSaveRef.current.themeRunTypes ?? [];
            if (cur.includes(t)) {
              if (cur.length <= 1) {
                gameAudio.playErrorBuzz();
                return;
              }
              updateTownSave((prev) => ({
                ...prev,
                themeRunTypes: prev.themeRunTypes.filter((x) => x !== t),
              }));
            } else {
              if (cur.length >= 4) {
                gameAudio.playErrorBuzz();
                return;
              }
              updateTownSave((prev) => ({
                ...prev,
                themeRunTypes: [...prev.themeRunTypes, t].slice(0, 4),
              }));
            }
            gameAudio.playCrispClick();
          }}
          onLaunchColosseumTrial={(bld) => {
            const save = townSaveRef.current;
            if (save.colosseumTrialReady === false) {
              gameAudio.playErrorBuzz();
              return;
            }
            const wStats = getBuildingWorkerStats(
              save,
              bld.id,
              'mainframe_colosseum',
            );
            const rosterMap = new Map(save.kennelRoster.map((m) => [m.uid, m]));
            const champions = (
              wStats.speciesIds.length > 0
                ? wStats.speciesIds
                : save.activeSquadIds
                    .map((u) => rosterMap.get(u)?.speciesId)
                    .filter((id): id is number => typeof id === 'number')
            ).map((id) => {
              const sp = getSpecies(id);
              return {speciesId: sp.id, name: sp.name, types: sp.types};
            });
            const result = runColosseumAlphaTrial({
              bestFloor: save.bestFloor ?? 0,
              colosseumLevel: bld.level,
              isLinked: townMetricsRef.current.connectedBuildingIds.has(bld.id),
              workerAffinityPct: wStats.affinityBonusPct,
              champions,
              discoveredRelics: save.discoveredRelics ?? [],
              championCircuitSynergy:
                townMetricsRef.current.activeSynergies.some(
                  (s) => s.id === 'champion_circuit',
                ),
            });
            updateTownSave((prev) => ({
              ...prev,
              bankedCodeEchoes: prev.bankedCodeEchoes + result.ceReward,
              colosseumTrialReady: false,
              discoveredRelics:
                result.discoveredRelicId && !result.alreadyHadRelic
                  ? Array.from(
                      new Set([
                        ...(prev.discoveredRelics ?? []),
                        result.discoveredRelicId,
                      ]),
                    ).sort()
                  : prev.discoveredRelics,
            }));
            setIsInspectorOpen(false);
            setColosseumTrialResult(result);
            if (result.victory) gameAudio.playVictoryFanfare();
            else gameAudio.playCoinPickup();
          }}
          onOpenCodexFromArchive={(tab) => {
            setIsInspectorOpen(false);
            setCodexInitialTab(tab);
            setCodexInitialRelicId(null);
            setIsInRunPngDexOpen(true);
            gameAudio.playConfirmSelect();
          }}
          onBuyKioskDiscountItem={() => {
            const item = townSaveRef.current.kioskDiscountItem;
            if (!item || item.purchased) return;
            if (townSaveRef.current.bankedCodeEchoes < item.cost) {
              gameAudio.playErrorBuzz();
              return;
            }
            updateTownSave((prev) => ({
              ...prev,
              bankedCodeEchoes: prev.bankedCodeEchoes - item.cost,
              kioskDiscountItem: prev.kioskDiscountItem
                ? {...prev.kioskDiscountItem, purchased: true}
                : null,
            }));
            gameAudio.playCoinPickup();
            showTownToast(
              `Stocked +1 discounted ${item.kind === 'orb' ? 'Healing Orb' : 'Attack Boost Chip'}!`,
            );
          }}
          onAssignWorker={(bldId, bldType, uid) => {
            const def = BUILDING_DEFS[bldType];
            updateTownSave((prev) => {
              const cur = prev.assignedWorkers?.[bldId] ?? [];
              if (cur.includes(uid) || cur.length >= def.workerSlots)
                return prev;
              const nextWorkers: Record<string, string[]> = {};
              for (const [k, list] of Object.entries(
                prev.assignedWorkers ?? {},
              )) {
                const cleaned = list.filter((u) => u !== uid);
                if (cleaned.length > 0) nextWorkers[k] = cleaned;
              }
              nextWorkers[bldId] = [...cur, uid];
              return {...prev, assignedWorkers: nextWorkers};
            });
            gameAudio.playConfirmSelect();
          }}
          onUnassignWorker={(bldId, uid) => {
            updateTownSave((prev) => {
              const nextWorkers = {...(prev.assignedWorkers ?? {})};
              const filtered = (nextWorkers[bldId] ?? []).filter(
                (u) => u !== uid,
              );
              if (filtered.length > 0) nextWorkers[bldId] = filtered;
              else delete nextWorkers[bldId];
              return {...prev, assignedWorkers: nextWorkers};
            });
            gameAudio.playCrispClick();
          }}
          onToggleSquadMember={(spId) =>
            applyTownResult(
              commitToggleSquadMember(
                townSaveRef.current,
                townBonusesRef.current.kennelLevel,
                spId,
              ),
            )
          }
          onSetKennelSearch={setKennelSearch}
          onSetKennelTypeFilter={setKennelTypeFilter}
          onSetKennelTierFilter={setKennelTierFilter}
          onSetCompilerSearch={setCompilerSearch}
          onSetCompilerTypeFilter={setCompilerTypeFilter}
          onSetCompilerSpeciesId={setCompilerSpeciesId}
          onSetCompilerActiveSlot={setCompilerActiveSlot}
          onCompilerSetMove={(spId, sIdx, mId) =>
            applyTownResult(
              commitCompilerSetMove(
                townSaveRef.current,
                townBonusesRef.current.maxMoveUpgrades,
                spId,
                sIdx,
                mId,
              ),
            )
          }
          onCompilerToggleUpgrade={(spId, sIdx, uId) =>
            applyTownResult(
              commitCompilerToggleUpgrade(
                townSaveRef.current,
                townBonusesRef.current.maxMoveUpgrades,
                spId,
                sIdx,
                uId,
              ),
            )
          }
          onCompilerResetDefaults={(spId) => {
            updateTownSave((prev) => {
              const next = {...prev.customMoveLoadouts};
              delete next[spId];
              return {...prev, customMoveLoadouts: next};
            });
            gameAudio.playCrispClick();
          }}
        />
      )}

      {viewMode === 'DUNGEON' && isInRunMovesOpen && (
        <InRunMovesModal
          hud={hud}
          partyIdx={inRunMovesPartyIdx}
          activeSlot={inRunMovesSlot}
          confirmReplace={inRunMoveConfirmReplace}
          onSelectPartyIdx={setInRunMovesPartyIdx}
          onSelectSlot={setInRunMovesSlot}
          onClearConfirmReplace={() => setInRunMoveConfirmReplace(null)}
          onEquipMove={da.handleInRunEquipMove}
          onClose={() => {
            setInRunMoveConfirmReplace(null);
            setIsInRunMovesOpen(false);
          }}
        />
      )}

      {viewMode === 'DUNGEON' &&
        gameState.status === 'PLAYING' &&
        pendingEvolutionBatches.length > 0 && (
          <EvolutionOverlay
            evolutions={pendingEvolutionBatches[0]}
            activeInputMode={activeInputMode}
            controlConfig={controlConfig}
            onComplete={() => {
              setPendingEvolutionBatches((prev) => prev.slice(1));
              canvasDirtyRef.current = true;
              syncHud();
              persistActiveDelveNow(false);
            }}
          />
        )}

      {viewMode === 'DUNGEON' &&
        gameState.status === 'PLAYING' &&
        pendingEvolutionBatches.length === 0 &&
        pendingBranchEvolutions.length > 0 && (
          <EmbrauraBranchModal
            hud={hud}
            evoChoice={pendingBranchEvolutions[0]}
            queueCount={pendingBranchEvolutions.length}
            selectedBranchEvoId={selectedBranchEvoId}
            modalArmed={modalArmed}
            armKey={activeChoiceModalKey ?? 'evo'}
            isModalArmedNow={isModalArmedNow}
            onSelectBranchId={setSelectedBranchEvoId}
            onConfirmBranch={da.handleSelectBranchEvolution}
          />
        )}

      {viewMode === 'DUNGEON' &&
        gameState.status === 'PLAYING' &&
        pendingEvolutionBatches.length === 0 &&
        pendingBranchEvolutions.length === 0 &&
        pendingMoveChoices.length > 0 && (
          <LevelUpChoiceModal
            hud={hud}
            choice={pendingMoveChoices[0]}
            levelUpStep={levelUpStep}
            selectedOption={selectedLevelUpOption}
            selectedSkillSlot={selectedLevelUpSkillSlot}
            selectedReplaceSlot={selectedLevelUpReplaceSlot}
            modalArmed={modalArmed}
            armKey={activeChoiceModalKey ?? 'lvl'}
            isModalArmedNow={isModalArmedNow}
            onSetStep={setLevelUpStep}
            onSetSelectedOption={setSelectedLevelUpOption}
            onSetSelectedSkillSlot={setSelectedLevelUpSkillSlot}
            onSetSelectedReplaceSlot={setSelectedLevelUpReplaceSlot}
            onPickAuto={da.handlePickLevelUpAuto}
            onPickNewSkill={da.handlePickLevelUpNewSkill}
            onPickAffix={da.handlePickLevelUpAffix}
          />
        )}

      {viewMode === 'DUNGEON' &&
        gameState.status === 'PLAYING' &&
        pendingEvolutionBatches.length === 0 &&
        pendingBranchEvolutions.length === 0 &&
        pendingMoveChoices.length === 0 &&
        pendingChestOffer !== null && (
          <ChestChoiceModal
            floor={gameState.level}
            score={gameState.score}
            hud={hud}
            townBonuses={townBonuses}
            offer={pendingChestOffer}
            selectedChestItemId={selectedChestItemId}
            modalArmed={modalArmed}
            armKey={activeChoiceModalKey ?? 'chest'}
            isModalArmedNow={isModalArmedNow}
            onSelectChestItemId={setSelectedChestItemId}
            onConfirmSelectItem={da.handleSelectChestItem}
            onReroll={da.handleRerollChest}
            onSalvage={da.handleSalvageChest}
          />
        )}

      {viewMode === 'DUNGEON' && isRelicsOpen && (
        <RunRelicsModal
          hud={hud}
          townBonuses={townBonuses}
          onInspectRelicInCodex={(codexRelicId) => {
            gameAudio.playConfirmSelect();
            setIsRelicsOpen(false);
            setCodexInitialTab('RELICS');
            setCodexInitialRelicId(codexRelicId);
            setIsInRunPngDexOpen(true);
          }}
          onClose={() => setIsRelicsOpen(false)}
        />
      )}

      {viewMode === 'DUNGEON' &&
        gameState.status === 'PLAYING' &&
        pendingEvolutionBatches.length === 0 &&
        pendingBranchEvolutions.length === 0 &&
        pendingMoveChoices.length === 0 &&
        pendingChestOffer === null &&
        pendingRecruitOffers.length > 0 && (
          <RecruitReplaceModal
            hud={hud}
            offer={pendingRecruitOffers[0]}
            selectedSlot={selectedRecruitReplaceSlot}
            modalArmed={modalArmed}
            armKey={activeChoiceModalKey ?? 'recruit'}
            isModalArmedNow={isModalArmedNow}
            onSelectSlot={setSelectedRecruitReplaceSlot}
            onAcceptReplace={da.handleAcceptRecruitReplace}
            onDecline={da.handleDeclineRecruitOffer}
          />
        )}

      {(viewMode === 'TOWN' || viewMode === 'TITLE') && isPortalModalOpen && (
        <DelveLaunchModal
          viewMode={viewMode}
          isShortLandscape={isShortLandscape}
          townSave={townSave}
          townBonuses={townBonuses}
          suspendedRun={suspendedRun}
          activeSquadMonsters={activeSquadMonsters}
          maxKennelStartingSlots={maxKennelStartingSlots}
          confirmPortalOverwrite={confirmPortalOverwrite}
          portalOverwritePreconfirmed={portalOverwritePreconfirmed}
          onSelectDelveDepth={handleSelectDelveDepth}
          onResumeSuspendedDelve={resumeSuspendedDelve}
          onToggleThemeRun={handleToggleThemeRun}
          onSetConfirmOverwrite={setConfirmPortalOverwrite}
          onLaunchDelve={() => {
            setConfirmPortalOverwrite(false);
            setPortalOverwritePreconfirmed(false);
            if (!townSaveRef.current.hasChosenStarter) {
              openStarterSelect(viewMode === 'TITLE' ? 'TITLE' : 'TOWN');
              return;
            }
            startRun(1, 0, townBonusesRef.current.selectedDelveDepth);
          }}
          onClose={() => {
            setConfirmPortalOverwrite(false);
            setPortalOverwritePreconfirmed(false);
            setIsPortalModalOpen(false);
          }}
        />
      )}

      {viewMode === 'DUNGEON' && isBagOpen && (
        <DungeonBagModal
          hud={hud}
          onConsumeItem={da.consumeBagItem}
          onClose={() => setIsBagOpen(false)}
        />
      )}

      {isGameMenuOpen && (
        <PauseMenuModal
          viewMode={viewMode}
          isShortLandscape={isShortLandscape}
          hud={hud}
          saveDelveFeedback={saveDelveFeedback}
          sfxMuted={sfxMuted}
          musicMuted={musicMuted}
          assistOn={assistOn}
          onResume={() => setIsGameMenuOpen(false)}
          onSetAllAlliesBehavior={(beh: AllyBehavior) => {
            simRef.current.party.forEach((m) => {
              m.behavior = beh;
              if (beh !== 'wander') m.wanderTarget = null;
            });
            gameAudio.playConfirmSelect();
            pushLog(
              `All allies set to ${ALLY_BEHAVIOR_META[beh].label} tactics.`,
            );
            syncHud();
            persistActiveDelveNow(false);
          }}
          onSaveAndExitToTitle={() => {
            persistActiveDelveNow(true);
            gameAudio.playConfirmSelect();
            returnToTitleScreen();
          }}
          onSaveDelveManual={() => {
            const saved = persistActiveDelveNow(true);
            if (!saved) {
              gameAudio.playErrorBuzz();
              return;
            }
            gameAudio.playConfirmSelect();
            setSaveDelveFeedback(
              `✓ Saved! (F${saved.floorNum}/${saved.targetDepth})`,
            );
            if (saveDelveFeedbackTimerRef.current !== null)
              window.clearTimeout(saveDelveFeedbackTimerRef.current);
            saveDelveFeedbackTimerRef.current = window.setTimeout(
              () => setSaveDelveFeedback(null),
              3500,
            );
          }}
          onReplayTutorial={(phase: TutorialPhase) => {
            gameAudio.playConfirmSelect();
            tut.startTutorial(phase, false);
          }}
          onOpenCodex={() => {
            gameAudio.playConfirmSelect();
            setIsGameMenuOpen(false);
            setCodexInitialTab('ROSTER');
            setCodexInitialRelicId(null);
            setIsInRunPngDexOpen(true);
          }}
          onOpenControls={() => openControlsModal()}
          onToggleSfx={() => setSfxMuted(gameAudio.toggleMute())}
          onToggleMusic={() =>
            setMusicMuted((m) => {
              const next = !m;
              if (!next) {
                gameAudio.resume();
                setAudioUnlockTick((t) => t + 1);
              }
              return next;
            })
          }
          onToggleAssist={() => {
            gameAudio.playCrispClick();
            setAssistOn((v) => !v);
          }}
          onOpenGuide={(src) => {
            setHowToPlaySource(src);
            setIsHowToPlayOpen(true);
          }}
          onOpenAbandonConfirm={() => {
            gameAudio.playCrispClick();
            setIsAbandonConfirmOpen(true);
          }}
          onOpenSaveData={() => {
            setIsGameMenuOpen(false);
            setIsSaveDataOpen(true);
            gameAudio.playCrispClick();
          }}
          onReturnToTitle={returnToTitleScreen}
          onOpenResetConfirm={() => {
            setIsGameMenuOpen(false);
            setIsResetConfirmOpen(true);
          }}
        />
      )}

      {(viewMode === 'DUNGEON' || viewMode === 'TOWN') && isInRunPngDexOpen && (
        <PngDexModal
          key={`codex-${codexInitialTab}-${codexInitialRelicId ?? 'none'}`}
          townSave={townSave}
          assetsManifest={ASSETS_MANIFEST}
          activeInputMode={activeInputMode}
          controlConfig={controlConfig}
          initialTab={codexInitialTab}
          initialRelicId={codexInitialRelicId}
          hasVisitedTown={hasVisitedTown || viewMode === 'TOWN'}
          extraUnlockedSpeciesIds={
            viewMode === 'DUNGEON'
              ? simRef.current.newlyUnlocked.map((m) => m.speciesId)
              : []
          }
          extraEncounteredGodIds={
            viewMode === 'DUNGEON' ? simRef.current.encounteredGodsThisRun : []
          }
          extraDiscoveredRelicIds={
            viewMode === 'DUNGEON'
              ? hud.runItems.map((r) => normalizeRelicCodexId(r.itemId))
              : suspendedRun
                ? suspendedRun.relics.map((r) =>
                    normalizeRelicCodexId(r.itemId),
                  )
                : []
          }
          onClose={() => setIsInRunPngDexOpen(false)}
        />
      )}

      {isAbandonConfirmOpen && (
        <AbandonDelveConfirmModal
          floor={gameState.level}
          targetDepth={hud.targetDepth}
          onConfirm={() => {
            clearSuspendedRunState();
            updateTownSave((prev) => ({
              ...prev,
              preloadedRelicId: null,
              activePrototypeMod: null,
            }));
            setIsAbandonConfirmOpen(false);
            setIsGameMenuOpen(false);
            gameAudio.playErrorBuzz();
            returnToTitleScreen();
          }}
          onCancel={() => {
            setIsAbandonConfirmOpen(false);
            gameAudio.playCrispClick();
          }}
        />
      )}

      {viewMode === 'TOWN' &&
        isSignalTraderOpen &&
        (() => {
          const traderEv = (townSave.activeStreetEvents ?? []).find(
            (ev) => ev.kind === 'signal_trader' && !ev.resolved,
          );
          return traderEv ? (
            <SignalTraderModal
              event={traderEv}
              townSave={townSave}
              assetsManifest={ASSETS_MANIFEST}
              onBuyBootRelic={(id) =>
                applyTownResult(
                  commitSignalTraderPurchase(townSaveRef.current, {
                    kind: 'boot_relic',
                    codexRelicId: id,
                  }),
                )
              }
              onRerollBootRelics={() =>
                applyTownResult(
                  commitSignalTraderPurchase(townSaveRef.current, {
                    kind: 'reroll_relics',
                  }),
                )
              }
              onBuyPrototype={(protoId: PrototypeModId) =>
                applyTownResult(
                  commitSignalTraderPurchase(townSaveRef.current, {
                    kind: 'prototype',
                    protoId,
                  }),
                )
              }
              onBuyCodexOffer={() =>
                applyTownResult(
                  commitSignalTraderPurchase(townSaveRef.current, {
                    kind: 'codex_offer',
                  }),
                )
              }
              onClose={() => setIsSignalTraderOpen(false)}
            />
          ) : null;
        })()}

      {viewMode === 'TOWN' && colosseumTrialResult && (
        <ColosseumTrialModal
          result={colosseumTrialResult}
          assetsManifest={ASSETS_MANIFEST}
          onClose={() => setColosseumTrialResult(null)}
        />
      )}

      {isSaveDataOpen && (
        <SaveDataModal
          townSave={{...townSave, controlConfig}}
          inputConfig={controlConfig}
          suspendedRun={suspendedRun}
          onClose={() => setIsSaveDataOpen(false)}
          onImportSave={handleImportTownSave}
        />
      )}

      {isControlsOpen && (
        <ControlsModal
          config={controlConfig}
          connectedGamepad={connectedGamepad}
          activeTab={controlsTab}
          capturingAction={capturingControl}
          notice={controlsNotice}
          onChangeTab={setControlsTab}
          onStartCapture={(mode, action) => setCapturingControl({mode, action})}
          onCancelCapture={() => setCapturingControl(null)}
          onUpdateConfig={handleUpdateControlConfig}
          onClose={() => {
            setCapturingControl(null);
            setIsControlsOpen(false);
          }}
        />
      )}

      {gamepadToast && (
        <div
          data-testid="gamepad-toast"
          className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-[65] max-w-[92%] px-3.5 py-2 rounded-xl bg-slate-950/95 border-2 border-cyan-400/85 text-cyan-200 text-xs font-bold shadow-[0_0_24px_rgba(34,211,238,0.35)] text-center whitespace-nowrap overflow-hidden text-ellipsis">
          {gamepadToast}
        </div>
      )}

      {isResetConfirmOpen && (
        <ResetSaveConfirmModal
          onConfirm={handleResetTownSave}
          onCancel={() => setIsResetConfirmOpen(false)}
        />
      )}

      {viewMode === 'DUNGEON' && isStatsOpen && (
        <PartyStatsModal
          hud={hud}
          statsPartyIdx={statsPartyIdx}
          statsAnimateMove={statsAnimateMove}
          tutorialActive={tut.tutorialActive}
          skillMenuEquipMoveId={skillMenuEquipMoveId}
          skillMenuConfirmSwap={skillMenuConfirmSwap}
          onSelectPartyIdx={setStatsPartyIdx}
          onToggleAnimateMove={() => {
            setStatsAnimateMove((v) => !v);
            gameAudio.playCrispClick();
          }}
          onSetMemberBehavior={(pIdx, beh) => {
            const m = simRef.current.party[pIdx];
            if (!m) return;
            m.behavior = beh;
            if (beh !== 'wander') m.wanderTarget = null;
            gameAudio.playCrispClick();
            pushLog(
              `${m.name} tactics set to ${ALLY_BEHAVIOR_META[beh].label}.`,
            );
            syncHud();
            persistActiveDelveNow(false);
          }}
          onSetAllAlliesBehavior={(beh) => {
            simRef.current.party.forEach((m) => {
              m.behavior = beh;
              if (beh !== 'wander') m.wanderTarget = null;
            });
            gameAudio.playConfirmSelect();
            pushLog(
              `All allies set to ${ALLY_BEHAVIOR_META[beh].label} tactics.`,
            );
            syncHud();
            persistActiveDelveNow(false);
          }}
          onOpenRelics={() => {
            setIsStatsOpen(false);
            setIsRelicsOpen(true);
            gameAudio.playCrispClick();
          }}
          onSetEquipMoveId={setSkillMenuEquipMoveId}
          onSetConfirmSwap={setSkillMenuConfirmSwap}
          onSwapRecordedSkill={da.handleSwapRecordedSkillIntoSlot}
          onSetAsLeader={(idx) => {
            isStatsOpenRef.current = false;
            setIsStatsOpen(false);
            da.switchPartyMember(idx);
          }}
          onOpenEditMoves={(pIdx) => {
            setIsStatsOpen(false);
            setInRunMovesPartyIdx(pIdx);
            setInRunMovesSlot(1);
            setIsInRunMovesOpen(true);
            gameAudio.playCrispClick();
          }}
          onClose={() => setIsStatsOpen(false)}
        />
      )}

      {viewMode === 'DUNGEON' && isMapModalOpen && (
        <ExpandedFloorMapModal
          floor={gameState.level}
          targetDepth={hud.targetDepth}
          mapWidth={simRef.current.map.width}
          mapHeight={simRef.current.map.height}
          roomCount={simRef.current.map.rooms.length}
          expandedMapCanvasRef={expandedMapCanvasRef}
          onClose={() => setIsMapModalOpen(false)}
        />
      )}

      {isHowToPlayOpen && (
        <HowToPlayModal
          isMobile={isMobile}
          onLaunchTutorial={() => {
            gameAudio.playConfirmSelect();
            setIsHowToPlayOpen(false);
            if (viewMode === 'DUNGEON' && gameState.status === 'PLAYING') {
              tut.startTutorial('dungeon', false);
            } else if (viewMode === 'TOWN') {
              tut.startTutorial('town', false);
            } else {
              tut.setIsTutorialLauncherOpen(true);
            }
          }}
          onClose={() => {
            setIsHowToPlayOpen(false);
            if (howToPlaySource === 'MENU' || howToPlaySource === 'TOWN')
              setIsGameMenuOpen(true);
          }}
        />
      )}

      {tut.isTutorialLauncherOpen && (
        <TutorialLauncherModal
          onLaunch={(phase, autoTour) => {
            gameAudio.playConfirmSelect();
            tut.setIsTutorialLauncherOpen(false);
            setIsHowToPlayOpen(false);
            setIsGameMenuOpen(false);
            if (viewModeRef.current !== 'DUNGEON')
              tut.tutorialTitlePreviewRef.current = true;
            tut.startTutorial(phase, autoTour);
          }}
          onClose={() => {
            gameAudio.playCrispClick();
            tut.setIsTutorialLauncherOpen(false);
          }}
        />
      )}

      {isTypeChartOpen && (
        <TypeChartModal
          tutorialActive={tut.tutorialActive}
          initialHighlight={tut.tutorialActive ? {atk: 'VOL', def: 'FLO'} : null}
          onClose={() => setIsTypeChartOpen(false)}
        />
      )}

      {(gameState.status === 'GAME_OVER' || gameState.status === 'VICTORY') && (
        <RunSummaryModal
          outcome={gameState.status}
          score={gameState.score}
          hud={hud}
          townSave={townSave}
          townBonuses={townBonuses}
          lastRunSummary={lastRunSummary}
          onEnterTownHub={enterTownHub}
          onPrimaryRetry={
            gameState.status === 'VICTORY' ? () => startRun(1, 0) : initGame
          }
        />
      )}

      <TutorialOverlay
        active={tut.tutorialActive && !isTutorialSuppressed}
        stepIndex={tut.tutorialStepIdx}
        autoTour={tut.tutorialAutoTour}
        autoTourPaused={tut.tutorialAutoPaused}
        hasShowcaseModalOpen={tut.tutorialShowcaseModalOpen}
        battleBeat={tut.tutorialBattleBeat}
        onStepAction={tut.handleTutorialStepAction}
        onPrev={tut.prevTutorialStep}
        onNext={tut.advanceTutorialStep}
        onClose={() =>
          tut.stopTutorialClean(
            true,
            tut.tutorialStepIdxRef.current >= TUTORIAL_STEPS.length - 1,
          )
        }
        onToggleAutoTour={tut.toggleTutorialAutoTour}
        onToggleAutoTourPause={tut.toggleTutorialAutoTourPause}
      />

      {activeCutscene && (
        <CutsceneOverlay
          mode={activeCutscene.mode}
          lines={activeCutscene.lines}
          speciesId={AETHEL_PRIME_SPECIES_ID}
          spriteSrc={getMonsterSpriteSrc(
            AETHEL_PRIME_SPECIES_ID,
            ASSETS_MANIFEST,
          )}
          activeInputMode={activeInputMode}
          controlConfig={controlConfig}
          onComplete={() => {
            if (activeCutsceneRef.current?.kind === 'intro')
              markIntroCutsceneSeen();
            activeCutsceneRef.current = null;
            setActiveCutscene(null);
            canvasDirtyRef.current = true;
          }}
        />
      )}
    </div>
  );
}
