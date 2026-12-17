import {SpriteConfig} from './utils/helper';

/**
 * Configuration for PNGMon Rogue Dungeon.
 */
export const CONFIG = {
  // --- GAME ---
  title: {
    value: 'PNGMon Rogue Dungeon',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  baseCanvasWidth: {
    value: 1280,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 720,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },
  playerSprite: {
    value: undefined as SpriteConfig | undefined,
    type: 'sprite',
    label: 'Player Sprite',
    group: 'Visuals',
  },

  // --- SYSTEM ---
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },

  // --- THEME ---
  backgroundColor: {
    value: '#050912',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  floorColorA: {
    value: '#0f2a52',
    type: 'color',
    label: 'PCB Floor Primary',
    group: 'THEME',
  },
  floorColorB: {
    value: '#123363',
    type: 'color',
    label: 'PCB Floor Accent',
    group: 'THEME',
  },
  wallColor: {
    value: '#151922',
    type: 'color',
    label: 'PCB IC Wall Base Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#22d3ee',
    type: 'color',
    label: 'Primary Cyan Color',
    group: 'THEME',
  },
  accentColor: {
    value: '#e879f9',
    type: 'color',
    label: 'Accent Magenta Color',
    group: 'THEME',
  },
  fontFamily: {
    value: "'JetBrains Mono', 'Share Tech Mono', 'Consolas', 'Menlo', 'ui-monospace', monospace",
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },

  // --- AUDIO ---
  defaultMusicVolume: {
    value: 0.3,
    type: 'number',
    label: 'Default Music Volume',
    group: 'AUDIO',
  },
  defaultSfxVolume: {
    value: 0.6,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
  },

  // --- WORLD / DUNGEON ---
  mapCols: {
    value: 22,
    type: 'number',
    label: 'Dungeon Grid Columns',
    group: 'World',
  },
  mapRows: {
    value: 16,
    type: 'number',
    label: 'Dungeon Grid Rows',
    group: 'World',
  },
  tileSize: {
    value: 72,
    type: 'number',
    label: 'Tile Size (px)',
    group: 'World',
  },
  totalFloors: {
    value: 20,
    type: 'number',
    label: 'Base Max Dungeon Floors',
    group: 'World',
  },
  cameraLerpSpeed: {
    value: 14,
    type: 'number',
    label: 'Camera Lerp Speed',
    group: 'World',
  },
  stepTweenDuration: {
    value: 0.1,
    type: 'number',
    label: 'Step Tween Duration (s)',
    group: 'World',
  },

  // --- RULES ---
  maxPartySize: {
    value: 3,
    type: 'number',
    label: 'Max Party Size',
    group: 'Rules',
  },
  recruitChancePct: {
    value: 12,
    type: 'number',
    label: 'Base Wild Recruit Chance (%)',
    group: 'Rules',
  },
  sightRadius: {
    value: 6,
    type: 'number',
    label: 'Sight Radius (Tiles)',
    group: 'Rules',
  },
  healPercent: {
    value: 30,
    type: 'number',
    label: 'Starting Heal Skill (% Max HP)',
    group: 'Rules',
  },
  buffPercent: {
    value: 35,
    type: 'number',
    label: 'Stat Buff (% Boost)',
    group: 'Rules',
  },
  buffDurationTurns: {
    value: 5,
    type: 'number',
    label: 'Buff Duration (Turns)',
    group: 'Rules',
  },
  basicAttackPower: {
    value: 2,
    type: 'number',
    label: 'Basic Strike Base Power',
    group: 'Rules',
  },
  elementalSkillPower: {
    value: 4,
    type: 'number',
    label: 'Elemental Skill Base Power',
    group: 'Rules',
  },
  playerDamageMultiplier: {
    value: 0.94,
    type: 'number',
    label: 'Player Damage Multiplier',
    group: 'Rules',
  },
  codeEchoDropMultiplier: {
    value: 0.4,
    type: 'number',
    label: 'Code Echo Drop Multiplier (-60%)',
    group: 'Rules',
  },
  elementalRange: {
    value: 3,
    type: 'number',
    label: 'Elemental LOS Range',
    group: 'Rules',
  },
  codeEchoPickupScore: {
    value: 15,
    type: 'number',
    label: 'Code Echo Pickup Value',
    group: 'Rules',
  },
  enemyDefeatScore: {
    value: 30,
    type: 'number',
    label: 'Enemy Defeat Score',
    group: 'Rules',
  },
  bossDefeatScore: {
    value: 100,
    type: 'number',
    label: 'Mini-Boss Defeat Score',
    group: 'Rules',
  },
  finalBossDefeatScore: {
    value: 300,
    type: 'number',
    label: 'Final Boss Defeat Score',
    group: 'Rules',
  },

  // --- CONTROLS ---
  touchDeadZone: {
    value: 0.18,
    type: 'number',
    label: 'Touch Stick Dead Zone',
    group: 'CONTROLS',
  },
  touchSteerExpo: {
    value: 1.5,
    type: 'number',
    label: 'Touch Stick Curve',
    group: 'CONTROLS',
  },
  stickRadiusPx: {
    value: 56,
    type: 'number',
    label: 'Touch Stick Radius (px)',
    group: 'CONTROLS',
  },
  touchStepRepeatMs: {
    value: 190,
    type: 'number',
    label: 'Touch Step Repeat (ms)',
    group: 'CONTROLS',
  },
  dpadInitialDelayMs: {
    value: 220,
    type: 'number',
    label: 'D-Pad Hold Initial Delay (ms)',
    group: 'CONTROLS',
  },
  dpadRepeatMs: {
    value: 160,
    type: 'number',
    label: 'D-Pad Hold Repeat (ms)',
    group: 'CONTROLS',
  },
  defaultCameraZoom: {
    value: 1.0,
    type: 'number',
    label: 'Default Camera Zoom',
    group: 'CONTROLS',
  },
  minCameraZoom: {
    value: 0.55,
    type: 'number',
    label: 'Min Camera Zoom',
    group: 'CONTROLS',
  },
  maxCameraZoom: {
    value: 2.2,
    type: 'number',
    label: 'Max Camera Zoom',
    group: 'CONTROLS',
  },

  // --- ASSETS (exact aspect ratios & proportions from read_assets_metadata) ---
  assetCodeEchoAspectRatio: {
    value: 563 / 686,
    type: 'number',
    label: 'Code Echo Aspect Ratio',
    group: 'ASSETS',
  },
  assetCodeEchoHeight: {
    value: 46,
    type: 'number',
    label: 'Code Echo Height',
    group: 'ASSETS',
  },
  assetCodeEchoWidth: {
    value: 46 * (563 / 686),
    type: 'number',
    label: 'Code Echo Width',
    group: 'ASSETS',
  },

  assetHealingOrbAspectRatio: {
    value: 496 / 505,
    type: 'number',
    label: 'Healing Orb Aspect Ratio',
    group: 'ASSETS',
  },
  assetHealingOrbHeight: {
    value: 42,
    type: 'number',
    label: 'Healing Orb Height',
    group: 'ASSETS',
  },
  assetHealingOrbWidth: {
    value: 42 * (496 / 505),
    type: 'number',
    label: 'Healing Orb Width',
    group: 'ASSETS',
  },

  assetCyberChestAspectRatio: {
    value: 618 / 578,
    type: 'number',
    label: 'Cyber Data Chest Aspect Ratio',
    group: 'ASSETS',
  },
  assetCyberChestHeight: {
    value: 52,
    type: 'number',
    label: 'Cyber Data Chest Height',
    group: 'ASSETS',
  },
  assetCyberChestWidth: {
    value: 52 * (618 / 578),
    type: 'number',
    label: 'Cyber Data Chest Width',
    group: 'ASSETS',
  },

  assetFlowAspectRatio: {
    value: 567 / 445,
    type: 'number',
    label: 'Flow Monster Aspect Ratio',
    group: 'ASSETS',
  },
  assetFlowHeight: {
    value: 62,
    type: 'number',
    label: 'Flow Monster Height',
    group: 'ASSETS',
  },
  assetFlowWidth: {
    value: 62 * (567 / 445),
    type: 'number',
    label: 'Flow Monster Width',
    group: 'ASSETS',
  },

  assetHeatAspectRatio: {
    value: 619 / 617,
    type: 'number',
    label: 'Heat Monster Aspect Ratio',
    group: 'ASSETS',
  },
  assetHeatHeight: {
    value: 60,
    type: 'number',
    label: 'Heat Monster Height',
    group: 'ASSETS',
  },
  assetHeatWidth: {
    value: 60 * (619 / 617),
    type: 'number',
    label: 'Heat Monster Width',
    group: 'ASSETS',
  },

  assetBioAspectRatio: {
    value: 588 / 682,
    type: 'number',
    label: 'Bio Monster Aspect Ratio',
    group: 'ASSETS',
  },
  assetBioHeight: {
    value: 58,
    type: 'number',
    label: 'Bio Monster Height',
    group: 'ASSETS',
  },
  assetBioWidth: {
    value: 58 * (588 / 682),
    type: 'number',
    label: 'Bio Monster Width',
    group: 'ASSETS',
  },

  assetVoltAspectRatio: {
    value: 716 / 817,
    type: 'number',
    label: 'Volt Monster Aspect Ratio',
    group: 'ASSETS',
  },
  assetVoltHeight: {
    value: 60,
    type: 'number',
    label: 'Volt Monster Height',
    group: 'ASSETS',
  },
  assetVoltWidth: {
    value: 60 * (716 / 817),
    type: 'number',
    label: 'Volt Monster Width',
    group: 'ASSETS',
  },

  assetGlitchAspectRatio: {
    value: 604 / 596,
    type: 'number',
    label: 'Glitch Monster Aspect Ratio',
    group: 'ASSETS',
  },
  assetGlitchWidth: {
    value: 62,
    type: 'number',
    label: 'Glitch Monster Width',
    group: 'ASSETS',
  },
  assetGlitchHeight: {
    value: 62 / (604 / 596),
    type: 'number',
    label: 'Glitch Monster Height',
    group: 'ASSETS',
  },

  assetWardAspectRatio: {
    value: 628 / 638,
    type: 'number',
    label: 'Ward Monster Aspect Ratio',
    group: 'ASSETS',
  },
  assetWardWidth: {
    value: 62,
    type: 'number',
    label: 'Ward Monster Width',
    group: 'ASSETS',
  },
  assetWardHeight: {
    value: 62 / (628 / 638),
    type: 'number',
    label: 'Ward Monster Height',
    group: 'ASSETS',
  },

  assetMineralAspectRatio: {
    value: 434 / 620,
    type: 'number',
    label: 'Mineral Monster Aspect Ratio',
    group: 'ASSETS',
  },
  assetMineralHeight: {
    value: 60,
    type: 'number',
    label: 'Mineral Monster Height',
    group: 'ASSETS',
  },
  assetMineralWidth: {
    value: 60 * (434 / 620),
    type: 'number',
    label: 'Mineral Monster Width',
    group: 'ASSETS',
  },

  assetFabricatedAspectRatio: {
    value: 701 / 556,
    type: 'number',
    label: 'Fabricated Monster Aspect Ratio',
    group: 'ASSETS',
  },
  assetFabricatedWidth: {
    value: 62,
    type: 'number',
    label: 'Fabricated Monster Width',
    group: 'ASSETS',
  },
  assetFabricatedHeight: {
    value: 62 / (701 / 556),
    type: 'number',
    label: 'Fabricated Monster Height',
    group: 'ASSETS',
  },

  assetApparitionAspectRatio: {
    value: 527 / 609,
    type: 'number',
    label: 'Apparition Monster Aspect Ratio',
    group: 'ASSETS',
  },
  assetApparitionHeight: {
    value: 62,
    type: 'number',
    label: 'Apparition Monster Height',
    group: 'ASSETS',
  },
  assetApparitionWidth: {
    value: 62 * (527 / 609),
    type: 'number',
    label: 'Apparition Monster Width',
    group: 'ASSETS',
  },

  assetDataAspectRatio: {
    value: 626 / 665,
    type: 'number',
    label: 'Data Monster Aspect Ratio',
    group: 'ASSETS',
  },
  assetDataHeight: {
    value: 62,
    type: 'number',
    label: 'Data Monster Height',
    group: 'ASSETS',
  },
  assetDataWidth: {
    value: 62 * (626 / 665),
    type: 'number',
    label: 'Data Monster Width',
    group: 'ASSETS',
  },

  assetOccultAspectRatio: {
    value: 564 / 742,
    type: 'number',
    label: 'Occult Monster Aspect Ratio',
    group: 'ASSETS',
  },
  assetOccultHeight: {
    value: 62,
    type: 'number',
    label: 'Occult Monster Height',
    group: 'ASSETS',
  },
  assetOccultWidth: {
    value: 62 * (564 / 742),
    type: 'number',
    label: 'Occult Monster Width',
    group: 'ASSETS',
  },

  // Stage 2 & Stage 3 Monster Aspect Ratios (exact pixel dimensions from read_assets_metadata)
  assetMirePupaAspectRatio: {
    value: 722 / 618,
    type: 'number',
    label: 'Mire-pupa Aspect Ratio',
    group: 'ASSETS',
  },
  assetAbyssMimetosAspectRatio: {
    value: 814 / 610,
    type: 'number',
    label: 'Abyss-Mimetos Aspect Ratio',
    group: 'ASSETS',
  },
  assetEmberCycleAspectRatio: {
    value: 634 / 648,
    type: 'number',
    label: 'Ember-Cycle Aspect Ratio',
    group: 'ASSETS',
  },
  assetSpectreCoilAspectRatio: {
    value: 750 / 630,
    type: 'number',
    label: 'Spectre-Coil Aspect Ratio',
    group: 'ASSETS',
  },
  assetThunderaAspectRatio: {
    value: 692 / 488,
    type: 'number',
    label: 'Thundera Aspect Ratio',
    group: 'ASSETS',
  },
  assetCerbevoltAspectRatio: {
    value: 690 / 532,
    type: 'number',
    label: 'Cerbevolt Aspect Ratio',
    group: 'ASSETS',
  },
  assetSmugAmphibAspectRatio: {
    value: 599 / 621,
    type: 'number',
    label: 'Smug-Amphib Aspect Ratio',
    group: 'ASSETS',
  },
  assetRageReptoidAspectRatio: {
    value: 752 / 721,
    type: 'number',
    label: 'Rage-Reptoid Aspect Ratio',
    group: 'ASSETS',
  },
  assetPrismShellAspectRatio: {
    value: 638 / 588,
    type: 'number',
    label: 'Prism-shell Aspect Ratio',
    group: 'ASSETS',
  },
  assetBismuthTitanAspectRatio: {
    value: 490 / 741,
    type: 'number',
    label: 'Bismuth-Titan Aspect Ratio',
    group: 'ASSETS',
  },
  assetBellowsBaskAspectRatio: {
    value: 737 / 509,
    type: 'number',
    label: 'Bellows-Bask Aspect Ratio',
    group: 'ASSETS',
  },
  assetPhantomMotiveAspectRatio: {
    value: 761 / 700,
    type: 'number',
    label: 'Phantom-Motive Aspect Ratio',
    group: 'ASSETS',
  },
  assetObsessGazeAspectRatio: {
    value: 536 / 745,
    type: 'number',
    label: 'Obsess-Gaze Aspect Ratio',
    group: 'ASSETS',
  },
  assetVexControlAspectRatio: {
    value: 562 / 801,
    type: 'number',
    label: 'Vex-Control Aspect Ratio',
    group: 'ASSETS',
  },
  assetSwarmBitAspectRatio: {
    value: 622 / 557,
    type: 'number',
    label: 'Swarm-Bit Aspect Ratio',
    group: 'ASSETS',
  },
  assetOverloadWaspAspectRatio: {
    value: 750 / 738,
    type: 'number',
    label: 'Overload-Wasp Aspect Ratio',
    group: 'ASSETS',
  },
  assetServerSentinelAspectRatio: {
    value: 613 / 768,
    type: 'number',
    label: 'Server-Sentinel Aspect Ratio',
    group: 'ASSETS',
  },
  assetMainframeMonarchAspectRatio: {
    value: 649 / 671,
    type: 'number',
    label: 'Mainframe Monarch Aspect Ratio',
    group: 'ASSETS',
  },
  assetWatchPhobeAspectRatio: {
    value: 638 / 500,
    type: 'number',
    label: 'Watch-Phobe Aspect Ratio',
    group: 'ASSETS',
  },
  assetTraumaCressAspectRatio: {
    value: 633 / 722,
    type: 'number',
    label: 'Trauma-Cress Aspect Ratio',
    group: 'ASSETS',
  },
  assetBeardBarrierAspectRatio: {
    value: 840 / 561,
    type: 'number',
    label: 'Beard-Barrier Aspect Ratio',
    group: 'ASSETS',
  },
  assetVermilionSageAspectRatio: {
    value: 833 / 832,
    type: 'number',
    label: 'Vermilion-Sage Aspect Ratio',
    group: 'ASSETS',
  },
  assetFinalBossAspectRatio: {
    value: 496 / 911,
    type: 'number',
    label: 'Final Boss Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingTrainingDojoAspectRatio: {
    value: 720 / 761,
    type: 'number',
    label: 'Training Dojo Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingDataScraperAspectRatio: {
    value: 469 / 820,
    type: 'number',
    label: 'Data Scraper Tower Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingEchoHarvesterAspectRatio: {
    value: 770 / 752,
    type: 'number',
    label: 'Echo Harvester Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingMonsterKennelAspectRatio: {
    value: 754 / 693,
    type: 'number',
    label: 'Monster Kennel Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingSchemaFoundryAspectRatio: {
    value: 678 / 853,
    type: 'number',
    label: 'Schema Foundry Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingMoveCompilerAspectRatio: {
    value: 742 / 755,
    type: 'number',
    label: 'Move Compiler Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingOverclockSpireAspectRatio: {
    value: 557 / 870,
    type: 'number',
    label: 'Overclock Spire Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingRelicScraperAspectRatio: {
    value: 700 / 593,
    type: 'number',
    label: 'Relic Scraper Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingDepthResonatorAspectRatio: {
    value: 734 / 782,
    type: 'number',
    label: 'Depth Resonator Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingThemeFilterAspectRatio: {
    value: 700 / 612,
    type: 'number',
    label: 'Sector Filter Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingDungeonPortalAspectRatio: {
    value: 782 / 822,
    type: 'number',
    label: 'Dungeon Portal Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingMainframeColosseumAspectRatio: {
    value: 864 / 688,
    type: 'number',
    label: 'Mainframe Colosseum Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingAethalArchiveAspectRatio: {
    value: 663 / 706,
    type: 'number',
    label: 'Aethal-Prime Archive Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingEchoRelayAspectRatio: {
    value: 286 / 847,
    type: 'number',
    label: 'Echo Relay Tower Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingFirewallTurretAspectRatio: {
    value: 454 / 604,
    type: 'number',
    label: 'Firewall Turret Aspect Ratio',
    group: 'ASSETS',
  },
  assetBuildingDataKioskAspectRatio: {
    value: 563 / 700,
    type: 'number',
    label: 'Data Kiosk Aspect Ratio',
    group: 'ASSETS',
  },
  assetDecorDataTreeAspectRatio: {
    value: 676 / 790,
    type: 'number',
    label: 'Data-Cherry Bonsai Aspect Ratio',
    group: 'ASSETS',
  },
  assetDecorStreetlampAspectRatio: {
    value: 285 / 746,
    type: 'number',
    label: 'Neon Streetlamp Aspect Ratio',
    group: 'ASSETS',
  },
  assetDecorCrystalFountainAspectRatio: {
    value: 751 / 692,
    type: 'number',
    label: 'Data Fountain Aspect Ratio',
    group: 'ASSETS',
  },
  assetDecorHoloBannerAspectRatio: {
    value: 235 / 792,
    type: 'number',
    label: 'Holo-Banner Aspect Ratio',
    group: 'ASSETS',
  },
  assetDecorBenchPlazaAspectRatio: {
    value: 806 / 648,
    type: 'number',
    label: 'Cyber-Bench Plaza Aspect Ratio',
    group: 'ASSETS',
  },
  assetDecorPcbPlazaAspectRatio: {
    value: 946 / 691,
    type: 'number',
    label: 'PCB Plaza Tile Aspect Ratio',
    group: 'ASSETS',
  },
  assetDecorNeonArchwayAspectRatio: {
    value: 618 / 894,
    type: 'number',
    label: 'Neon Archway Aspect Ratio',
    group: 'ASSETS',
  },
  assetDecorAethalMonumentAspectRatio: {
    value: 676 / 723,
    type: 'number',
    label: 'Aethal-Prime Holo-Monument Aspect Ratio',
    group: 'ASSETS',
  },
  assetTitleBackdropAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Title Screen Backdrop Aspect Ratio',
    group: 'ASSETS',
  },
  assetCogChimpAspectRatio: {
    value: 465 / 712,
    type: 'number',
    label: 'Cog-Chimp Aspect Ratio',
    group: 'ASSETS',
  },
  assetVineGoriAspectRatio: {
    value: 669 / 710,
    type: 'number',
    label: 'Vine-Gori Aspect Ratio',
    group: 'ASSETS',
  },
  assetApexRillaAspectRatio: {
    value: 690 / 763,
    type: 'number',
    label: 'Apex-Rilla Aspect Ratio',
    group: 'ASSETS',
  },
  assetArborGenesisAspectRatio: {
    value: 625 / 898,
    type: 'number',
    label: 'Arbor-Genesis Aspect Ratio',
    group: 'ASSETS',
  },
};

export const TITLE_BACKDROP_PATH = 'assets/images/title_backdrop.png';
export const GAME_DESCRIPTION =
  'Ascend 100 shifting PCB floors to purge Calamity Core’s virus. Recruit 155 PNGMons, defeat the Sins & Horsemen, confront Aethal Prime, and build your Cyber City';
export const BASIC_STRIKE_UPGRADEABLE = false;
export const BASE_MAX_DEPTH = 20;
export const DEPTH_RESONATOR_DESCRIPTION =
  'Base max depth is 20F. Build Depth Resonator (Lv.1) to choose any depth up to 50F; upgrade Lv.2–5 to unlock 65F / 75F / 90F / 100F (Floor 100 unlocks the God Boss Gauntlet!).';

export const BUILDING_SPRITE_META: Record<string, MonsterSpriteMeta> = {
  building_training_dojo: {
    path: 'assets/images/building_training_dojo.png',
    width: 720,
    height: 761,
    aspectRatio: 720 / 761,
  },
  building_data_scraper: {
    path: 'assets/images/building_data_scraper.png',
    width: 469,
    height: 820,
    aspectRatio: 469 / 820,
  },
  building_echo_harvester: {
    path: 'assets/images/building_echo_harvester.png',
    width: 770,
    height: 752,
    aspectRatio: 770 / 752,
  },
  building_monster_kennel: {
    path: 'assets/images/building_monster_kennel.png',
    width: 754,
    height: 693,
    aspectRatio: 754 / 693,
  },
  building_schema_foundry: {
    path: 'assets/images/building_schema_foundry.png',
    width: 678,
    height: 853,
    aspectRatio: 678 / 853,
  },
  building_move_compiler: {
    path: 'assets/images/building_move_compiler.png',
    width: 742,
    height: 755,
    aspectRatio: 742 / 755,
  },
  building_overclock_spire: {
    path: 'assets/images/building_overclock_spire.png',
    width: 557,
    height: 870,
    aspectRatio: 557 / 870,
  },
  building_relic_scraper: {
    path: 'assets/images/building_relic_scraper.png',
    width: 700,
    height: 593,
    aspectRatio: 700 / 593,
  },
  building_depth_resonator: {
    path: 'assets/images/building_depth_resonator.png',
    width: 734,
    height: 782,
    aspectRatio: 734 / 782,
  },
  building_theme_filter: {
    path: 'assets/images/building_theme_filter.png',
    width: 700,
    height: 612,
    aspectRatio: 700 / 612,
  },
  building_dungeon_portal: {
    path: 'assets/images/building_dungeon_portal.png',
    width: 782,
    height: 822,
    aspectRatio: 782 / 822,
  },
  building_mainframe_colosseum: {
    path: 'assets/images/building_mainframe_colosseum.png',
    width: 864,
    height: 688,
    aspectRatio: 864 / 688,
  },
  building_aethal_archive: {
    path: 'assets/images/building_aethal_archive.png',
    width: 663,
    height: 706,
    aspectRatio: 663 / 706,
  },
  building_echo_relay: {
    path: 'assets/images/building_echo_relay.png',
    width: 286,
    height: 847,
    aspectRatio: 286 / 847,
  },
  building_firewall_turret: {
    path: 'assets/images/building_firewall_turret.png',
    width: 454,
    height: 604,
    aspectRatio: 454 / 604,
  },
  building_data_kiosk: {
    path: 'assets/images/building_data_kiosk.png',
    width: 563,
    height: 700,
    aspectRatio: 563 / 700,
  },
};

export const BUILDING_SPRITE_MANIFEST: Record<string, string> =
  Object.fromEntries(
    Object.entries(BUILDING_SPRITE_META).map(([id, meta]) => [id, meta.path]),
  );

export const DECOR_SPRITE_META: Record<string, MonsterSpriteMeta> = {
  decor_data_tree: {
    path: 'assets/images/decor_data_tree.png',
    width: 676,
    height: 790,
    aspectRatio: 676 / 790,
  },
  decor_streetlamp: {
    path: 'assets/images/decor_streetlamp.png',
    width: 285,
    height: 746,
    aspectRatio: 285 / 746,
  },
  decor_crystal_fountain: {
    path: 'assets/images/decor_crystal_fountain.png',
    width: 751,
    height: 692,
    aspectRatio: 751 / 692,
  },
  decor_holo_banner: {
    path: 'assets/images/decor_holo_banner.png',
    width: 235,
    height: 792,
    aspectRatio: 235 / 792,
  },
  decor_bench_plaza: {
    path: 'assets/images/decor_bench_plaza.png',
    width: 806,
    height: 648,
    aspectRatio: 806 / 648,
  },
  decor_pcb_plaza: {
    path: 'assets/images/decor_pcb_plaza.png',
    width: 946,
    height: 691,
    aspectRatio: 946 / 691,
  },
  decor_neon_archway: {
    path: 'assets/images/decor_neon_archway.png',
    width: 618,
    height: 894,
    aspectRatio: 618 / 894,
  },
  decor_aethal_monument: {
    path: 'assets/images/decor_aethal_monument.png',
    width: 676,
    height: 723,
    aspectRatio: 676 / 723,
  },
};

export const DECOR_SPRITE_MANIFEST: Record<string, string> =
  Object.fromEntries(
    Object.entries(DECOR_SPRITE_META).map(([id, meta]) => [id, meta.path]),
  );

export const FINAL_BOSS_SPRITE_META: MonsterSpriteMeta = {
  path: 'assets/images/new_asset_1796432241064.png',
  width: 496,
  height: 911,
  aspectRatio: 496 / 911,
};

export interface MonsterSpriteMeta {
  path: string;
  width: number;
  height: number;
  aspectRatio: number;
}

/**
 * Authoritative 1-to-1 registry of ALL 155/155 bespoke static monster PNG assets
 * (#1-#155) with exact pixel resolutions verified via read_assets_metadata AND
 * explicit static string literal paths ('assets/images/<id>.png') so static asset
 * bundlers, exporters, and CDN URL rewriters detect and package every single PNG!
 * Floor 15 Final Boss uses `FINAL_BOSS_SPRITE_META`. Zero procedural monster blobs!
 */
const STATIC_MONSTER_PNG_ROWS: ReadonlyArray<
  readonly [
    speciesId: number,
    assetId: string,
    path: string,
    width: number,
    height: number,
  ]
> = [
  [1, 'volt_monster', 'assets/images/volt_monster.png', 716, 817],
  [2, 'thundera', 'assets/images/thundera.png', 692, 488],
  [3, 'cerbevolt', 'assets/images/cerbevolt.png', 690, 532],
  [4, 'flow_monster', 'assets/images/flow_monster.png', 567, 445],
  [5, 'mire_pupa', 'assets/images/mire_pupa.png', 722, 618],
  [6, 'abyss_mimetos', 'assets/images/abyss_mimetos.png', 814, 610],
  [7, 'mineral_monster', 'assets/images/mineral_monster.png', 434, 620],
  [8, 'prism_shell', 'assets/images/prism_shell.png', 638, 588],
  [9, 'bismuth_titan', 'assets/images/bismuth_titan.png', 490, 741],
  [10, 'occult_monster', 'assets/images/occult_monster.png', 564, 742],
  [11, 'watch_phobe', 'assets/images/watch_phobe.png', 638, 500],
  [12, 'trauma_cress', 'assets/images/trauma_cress.png', 633, 722],
  [13, 'chromaggro', 'assets/images/chromaggro.png', 556, 618],
  [14, 'magnavile', 'assets/images/magnavile.png', 822, 764],
  [15, 'kiln_fiend', 'assets/images/kiln_fiend.png', 597, 768],
  [16, 'capa_boom', 'assets/images/capa_boom.png', 526, 691],
  [17, 'plasmodoom', 'assets/images/plasmodoom.png', 742, 691],
  [18, 'buffering_beast', 'assets/images/buffering_beast.png', 701, 661],
  [19, 'glitch_monster', 'assets/images/glitch_monster.png', 604, 596],
  [20, 'swarm_bit', 'assets/images/swarm_bit.png', 622, 557],
  [21, 'overload_wasp', 'assets/images/overload_wasp.png', 750, 738],
  [22, 'bio_monster', 'assets/images/bio_monster.png', 588, 682],
  [23, 'smug_amphib', 'assets/images/smug_amphib.png', 599, 621],
  [24, 'rage_reptoid', 'assets/images/rage_reptoid.png', 752, 721],
  [25, 'pixel_seah', 'assets/images/pixel_seah.png', 503, 789],
  [26, 'tide_hoof', 'assets/images/tide_hoof.png', 726, 582],
  [27, 'antler_rune', 'assets/images/antler_rune.png', 640, 732],
  [28, 'heat_monster', 'assets/images/heat_monster.png', 619, 617],
  [29, 'ember_cycle', 'assets/images/ember_cycle.png', 634, 648],
  [30, 'spectre_coil', 'assets/images/spectre_coil.png', 750, 630],
  [31, 'fabricated_monster', 'assets/images/fabricated_monster.png', 701, 556],
  [32, 'bellows_bask', 'assets/images/bellows_bask.png', 737, 509],
  [33, 'phantom_motive', 'assets/images/phantom_motive.png', 761, 700],
  [34, 'pup_point', 'assets/images/pup_point.png', 691, 571],
  [35, 'court_collie', 'assets/images/court_collie.png', 742, 527],
  [36, 'zen_collie', 'assets/images/zen_collie.png', 602, 783],
  [37, 'spore_spora', 'assets/images/spore_spora.png', 567, 620],
  [38, 'amanita_aura', 'assets/images/amanita_aura.png', 763, 618],
  [39, 'amanita_core', 'assets/images/amanita_core.png', 700, 734],
  [40, 'floe_bit', 'assets/images/floe_bit.png', 722, 651],
  [41, 'berg_watch', 'assets/images/berg_watch.png', 618, 823],
  [42, 'glaci_goliath', 'assets/images/glaci_goliath.png', 782, 727],
  [43, 'losthelix', 'assets/images/losthelix.png', 388, 629],
  [44, 'embraura', 'assets/images/embraura.png', 527, 682],
  [45, 'omnifirm', 'assets/images/omnifirm.png', 669, 598],
  [46, 'corpsehermit', 'assets/images/corpsehermit.png', 806, 527],
  [47, 'thermosaur', 'assets/images/thermosaur.png', 700, 567],
  [48, 'platyvolt', 'assets/images/platyvolt.png', 822, 500],
  [49, 'talpterra', 'assets/images/talpterra.png', 762, 547],
  [50, 'elephantogeno', 'assets/images/elephantogeno.png', 782, 722],
  [51, 'ewekorn', 'assets/images/ewekorn.png', 700, 651],
  [52, 'scoloborous', 'assets/images/scoloborous.png', 817, 707],
  [53, 'octohelix', 'assets/images/octohelix.png', 660, 643],
  [54, 'sylph_signal', 'assets/images/sylph_signal.png', 588, 620],
  [55, 'pangoproxy', 'assets/images/pangoproxy.png', 722, 578],
  [56, 'apparition_monster', 'assets/images/apparition_monster.png', 527, 609],
  [57, 'obsess_gaze', 'assets/images/obsess_gaze.png', 536, 745],
  [58, 'vex_control', 'assets/images/vex_control.png', 562, 801],
  [59, 'koko_defiance', 'assets/images/koko_defiance.png', 481, 707],
  [60, 'logic_core', 'assets/images/logic_core.png', 578, 689],
  [61, 'rupture_frame', 'assets/images/rupture_frame.png', 654, 588],
  [62, 'malice_shade', 'assets/images/malice_shade.png', 683, 562],
  [63, 'moorich_charger', 'assets/images/moorich_charger.png', 721, 722],
  [64, 'wild_stallion', 'assets/images/wild_stallion.png', 763, 782],
  [65, 'cimmer_beast', 'assets/images/cimmer_beast.png', 649, 700],
  [66, 'cinder_pebble', 'assets/images/cinder_pebble.png', 762, 596],
  [67, 'magma_shell', 'assets/images/magma_shell.png', 658, 588],
  [68, 'strata_forge', 'assets/images/strata_forge.png', 822, 762],
  [69, 'trial_jot', 'assets/images/trial_jot.png', 782, 599],
  [70, 'plea_scribe', 'assets/images/plea_scribe.png', 593, 645],
  [71, 'aegis_codex', 'assets/images/aegis_codex.png', 707, 723],
  [72, 'gargo_rune', 'assets/images/gargo_rune.png', 556, 545],
  [73, 'aura_gryph', 'assets/images/aura_gryph.png', 716, 751],
  [74, 'sentinel_aegis', 'assets/images/sentinel_aegis.png', 752, 833],
  [75, 'quartz_shunt', 'assets/images/quartz_shunt.png', 588, 660],
  [76, 'kineti_stone', 'assets/images/kineti_stone.png', 723, 716],
  [77, 'reso_clap', 'assets/images/reso_clap.png', 706, 710],
  [78, 'bald_sentinel', 'assets/images/bald_sentinel.png', 588, 620],
  [79, 'channel_crash', 'assets/images/channel_crash.png', 732, 550],
  [80, 'outboard', 'assets/images/outboard.png', 638, 465],
  [81, 'dredge_wreck', 'assets/images/dredge_wreck.png', 793, 680],
  [82, 'ward_monster', 'assets/images/ward_monster.png', 628, 638],
  [83, 'beard_barrier', 'assets/images/beard_barrier.png', 840, 561],
  [84, 'vermilion_sage', 'assets/images/vermilion_sage.png', 833, 832],
  [85, 'wire_gnaw', 'assets/images/wire_gnaw.png', 803, 516],
  [86, 'volt_vermin', 'assets/images/volt_vermin.png', 822, 507],
  [87, 'short_scurry', 'assets/images/short_scurry.png', 837, 556],
  [88, 'static_skate', 'assets/images/static_skate.png', 661, 416],
  [89, 'volt_vane', 'assets/images/volt_vane.png', 725, 497],
  [90, 'amp_manta', 'assets/images/amp_manta.png', 782, 476],
  [91, 'kindle_cone', 'assets/images/kindle_cone.png', 567, 682],
  [92, 'jack_pyre', 'assets/images/jack_pyre.png', 557, 809],
  [93, 'mercurial_amalgan', 'assets/images/mercurial_amalgan.png', 578, 548],
  [94, 'mani_prophet', 'assets/images/mani_prophet.png', 558, 623],
  [95, 'rave_messiah', 'assets/images/rave_messiah.png', 804, 729],
  [96, 'kappa_pad', 'assets/images/kappa_pad.png', 619, 699],
  [97, 'mist_echo', 'assets/images/mist_echo.png', 843, 861],
  [98, 'murk_hag', 'assets/images/murk_hag.png', 711, 742],
  [99, 'ward_seraph', 'assets/images/ward_seraph.png', 762, 629],
  [100, 'volt_skid', 'assets/images/volt_skid.png', 638, 607],
  [101, 'neon_drift', 'assets/images/neon_drift.png', 772, 616],
  [102, 'velo_prime', 'assets/images/velo_prime.png', 792, 441],
  [103, 'pavise_bot', 'assets/images/pavise_bot.png', 662, 754],
  [104, 'bastion_gate', 'assets/images/bastion_gate.png', 687, 876],
  [105, 'script_mite', 'assets/images/script_mite.png', 741, 505],
  [106, 'mainframe_stalker', 'assets/images/mainframe_stalker.png', 888, 608],
  [107, 'ransom_crawler', 'assets/images/ransom_crawler.png', 842, 576],
  [108, 'grant_mite', 'assets/images/grant_mite.png', 656, 656],
  [109, 'binder_jin', 'assets/images/binder_jin.png', 561, 732],
  [110, 'paw_solomon', 'assets/images/paw_solomon.png', 680, 818],
  [111, 'buff_ember', 'assets/images/buff_ember.png', 599, 639],
  [112, 'jitter_clast', 'assets/images/jitter_clast.png', 676, 620],
  [113, 'ping_ferno', 'assets/images/ping_ferno.png', 608, 833],
  [114, 'data_monster', 'assets/images/data_monster.png', 626, 665],
  [115, 'server_sentinel', 'assets/images/server_sentinel.png', 613, 768],
  [116, 'mainframe_monarch', 'assets/images/mainframe_monarch.png', 649, 671],
  [117, 'canal_det', 'assets/images/canal_det.png', 691, 538],
  [118, 'grid_loch', 'assets/images/grid_loch.png', 786, 794],
  [119, 'wire_wisp', 'assets/images/wire_wisp.png', 368, 659],
  [120, 'poly_gone', 'assets/images/poly_gone.png', 619, 659],
  [121, 'glimmer_flare', 'assets/images/glimmer_flare.png', 557, 658],
  [122, 'quetzal_strike', 'assets/images/quetzal_strike.png', 758, 820],
  [123, 'ocelot_frame', 'assets/images/ocelot_frame.png', 798, 492],
  [124, 'terraguard', 'assets/images/terraguard.png', 711, 802],
  [125, 'tentacle_tipper', 'assets/images/tentacle_tipper.png', 746, 680],
  [126, 'jingle_logic', 'assets/images/jingle_logic.png', 608, 538],
  [127, 'anglure_phage', 'assets/images/anglure_phage.png', 747, 512],
  [128, 'keylog_host', 'assets/images/keylog_host.png', 738, 521],
  [129, 'wendigo_virion', 'assets/images/wendigo_virion.png', 527, 866],
  [130, 'nyx_husk', 'assets/images/nyx_husk.png', 598, 648],
  [131, 'mandate_aegis', 'assets/images/mandate_aegis.png', 833, 835],
  [132, 'babel_contagion', 'assets/images/babel_contagion.png', 340, 645],
  [133, 'trojan_mirage', 'assets/images/trojan_mirage.png', 781, 782],
  [134, 'codebreaker_ball', 'assets/images/codebreaker_ball.png', 845, 673],
  [135, 'cherno_flare', 'assets/images/cherno_flare.png', 588, 577],
  [136, 'amp_leech', 'assets/images/amp_leech.png', 640, 408],
  [137, 'strata_erode', 'assets/images/strata_erode.png', 623, 602],
  [138, 'nabu_scribe', 'assets/images/nabu_scribe.png', 849, 624],
  [139, 'apu_titan', 'assets/images/apu_titan.png', 592, 808],
  [140, 'hel_dominion', 'assets/images/hel_dominion.png', 635, 553],
  [141, 'kaji_forge', 'assets/images/kaji_forge.png', 617, 618],
  [142, 'cernunnos_core', 'assets/images/cernunnos_core.png', 468, 756],
  [143, 'sutekh_volt', 'assets/images/sutekh_volt.png', 711, 740],
  [144, 'sol_lyre', 'assets/images/sol_lyre.png', 619, 629],
  [145, 'rta_leviathan', 'assets/images/rta_leviathan.png', 655, 687],
  [146, 'aegis_wheel_guard', 'assets/images/aegis_wheel_guard.png', 722, 570],
  [147, 'natara_code', 'assets/images/natara_code.png', 567, 653],
  [148, 'veles_entropy', 'assets/images/veles_entropy.png', 666, 598],
  [149, 'aethel_prime', 'assets/images/aethel_prime.png', 786, 736],
  [150, 'calamity_core', 'assets/images/calamity_core.png', 740, 732],
  [151, 'omega_frame', 'assets/images/omega_frame.png', 802, 633],
  [152, 'cog_chimp', 'assets/images/cog_chimp.png', 465, 712],
  [153, 'vine_gori', 'assets/images/vine_gori.png', 669, 710],
  [154, 'apex_rilla', 'assets/images/apex_rilla.png', 690, 763],
  [155, 'arbor_genesis', 'assets/images/arbor_genesis.png', 625, 898],
];

export const SPECIES_STATIC_ASSET_ID: Record<number, string> =
  Object.fromEntries(
    STATIC_MONSTER_PNG_ROWS.map(([speciesId, assetId]) => [speciesId, assetId]),
  );

export const MONSTER_SPRITE_META: Record<string, MonsterSpriteMeta> =
  Object.fromEntries(
    STATIC_MONSTER_PNG_ROWS.map(([, assetId, path, width, height]) => [
      assetId,
      {
        path,
        width,
        height,
        aspectRatio: width / height,
      },
    ]),
  );

export const MONSTER_SPRITE_MANIFEST: Record<string, string> =
  Object.fromEntries(
    Object.entries(MONSTER_SPRITE_META).map(([id, meta]) => [id, meta.path]),
  );

/**
 * Core Stage 1 starter PNGs preloaded upfront for instant Title Screen & Starter Picker boot.
 * All remaining monster PNGs (#1-#155 & Final Boss) load smoothly on demand via the
 * concurrency-limited shared cache (`ensureMonsterImageLoaded` / `preloadMonsterImages`).
 */
export const CORE_PRELOAD_MONSTER_ASSET_IDS: readonly string[] = [
  'volt_monster',
  'flow_monster',
  'mineral_monster',
  'occult_monster',
  'glitch_monster',
  'bio_monster',
  'heat_monster',
  'fabricated_monster',
  'apparition_monster',
  'ward_monster',
  'data_monster',
];

export const CORE_MONSTER_PRELOAD_MANIFEST: Record<string, string> =
  Object.fromEntries(
    CORE_PRELOAD_MONSTER_ASSET_IDS.filter((id) => id in MONSTER_SPRITE_META).map(
      (id) => [id, MONSTER_SPRITE_META[id].path],
    ),
  );

export type MonsterLoreTier =
  | 'standard'
  | 'god'
  | 'sin'
  | 'horseman'
  | 'anomaly'
  | 'herald'
  | 'guardian';

export interface MonsterLoreMeta {
  group: string;
  groupBadge: string;
  tier: MonsterLoreTier;
  represents: string;
  kernelOrigin?: string;
  entry: string;
}

/**
 * Structured PNGDex Codex lore metadata keyed by species ID (1-155).
 * Complete 155/155 coverage across Cyber City Ecosystem (Standard Fauna)
 * (#1-#120, #124, #126, #152-#154), Outer Void Aberration (#125), The Primordial Sparks
 * (#121-#123), Primordial Root-Directory Guardian (#155), the 6 Sin Daemons (#127, #128, #130, #132, #133, #136),
 * the 4 Horsemen (#129, #131, #134, #135), the Unaligned Anomaly (#137),
 * The Origin Pantheon (#138-#148), and Supreme Architecture God Tier (#149-#151).
 */
export const MONSTER_LORE_META: Record<number, MonsterLoreMeta> = {
  // --- GUARDIAN LION LINE (#1-#3) ---
  1: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Static Guardian / Young Sentinel',
    entry:
      'A playful, lion-like construct sculpted from conductive stone and low-voltage coils. It perches outside clean memory gates, snapping harmless static sparks at unfamiliar processes.',
  },
  2: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Power Grid Regulator / Tarnished Bronze Lion',
    entry:
      'Clad in heavy, weather-worn bronze plating, it channels thunderous surges across the network’s main power buses. The rhythmic hum of its mane keeps local server voltages stable during heavy load.',
  },
  3: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Three-Headed Ward Hound / High-Voltage Cerberus',
    entry:
      'Reinforced with hardened steel armor, each of its three heads monitors a separate firewall port simultaneously. Intruding viruses that bypass one jaw are instantly vaporized by arc-lightning from the other two.',
  },

  // --- RETRO CUTTLEFISH LINE (#4-#6) ---
  4: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: '8-Bit Cephalopod / Retro Byte Swimmer',
    entry:
      'A tiny, low-resolution cuttlefish compiled from legacy 8-bit graphics packets. It darts through shallow data streams, flashing chiptune light patterns across its pixelated mantle when startled.',
  },
  5: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Hypnotic Cuttlefish / Mesmerizing Stream Dweller',
    entry:
      'Its undulating fins cycle through rhythmic, hypnotic color waves that stall enemy targeting routines. Prey caught staring at its shifting patterns freeze in place while it quietly siphons their bandwidth.',
  },
  6: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Abyssal Cuttlekraken / Deep-Net Mimic',
    entry:
      'Bloated by deep-server pressure into a towering leviathan, it lurks in unindexed data trenches. By warping its occult chromatophores, it mimics harmless loot chests and portals to ambush careless explorers.',
  },

  // --- CRYSTAL GEODE LINE (#7-#9) ---
  7: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Uncompiled Geode / Dormant Potential',
    entry:
      'Wrapped in a rough shell of unformatted silicon rock, this timid hatchling hides dense lattices of compressed data inside. Faint cyan light leaks through hairline cracks whenever it absorbs stray code.',
  },
  8: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Refractive Crystal Shell / Optical Bastion',
    entry:
      'Its outer stone has shattered away to reveal a razor-sharp carapace of translucent crystal. Incoming energy beams refract harmlessly through its geometric facets, splitting into dazzling defensive prisms.',
  },
  9: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Bismuth Colossus / Industrial Geometry',
    entry:
      'Towering like an iridescent stepped skyscraper, its body self-assembles into impossible fractal stairways of pure bismuth. Every thunderous footstep reorganizes surrounding terrain into rigid, symmetrical blocks.',
  },

  // --- ANXIETY & SURVEILLANCE LINE (#10-#12) ---
  10: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Intrusive Thought Loop / Recursive Ouroboros',
    entry:
      'A nervous, serpentine entity trapped in a recursive loop, endlessly chasing and chewing on its own tail. When agitated, it broadcasts low-frequency static that traps nearby minds in repetitive doubt.',
  },
  11: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Panopticon Drone / Paranoia Manifestation',
    entry:
      'Unblinking lenses sprout across its spectral frame, scanning every packet and shadow in a wide radius. Driven by acute paranoia, it triggers piercing alarms at the slightest unauthorized movement.',
  },
  12: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Overgrown Ruin / Emotional Scar Flora',
    entry:
      'Dense, bitter watercress vines sprout from the cracks of forgotten, broken memory blocks it inhabits. Though eerie and melancholic, its roots slowly bind fractured data ruins together so new life can take hold.',
  },

  // --- ANGRY APPLIANCE LINE (#13-#15) ---
  13: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Overheated Toaster / Volatile Heating Element',
    entry:
      'A short-tempered chrome appliance whose internal coils glow cherry-red at the slightest provocation. When its thermal timer snaps, it violently launches superheated projectiles into the air.',
  },
  14: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Rogue Microwave / Radiation Emitter',
    entry:
      'Humming with aggressive magnetron static, this belligerent construct cooks the air around it with invisible radiation waves. Warning sparks arc wildly behind its reinforced glass visor whenever it prepares to attack.',
  },
  15: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Living Blast Furnace / Industrial Smelter',
    entry:
      'A hulking iron foundry housing a roaring white-hot inferno behind heavy cast-steel grates. It devours scrap metal and corrupted debris alike, venting blinding slag-fire from its smokestacks.',
  },

  // --- CAPACITOR & MELTDOWN LINE (#16-#18) ---
  16: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Overcharged Capacitor / Walking Short-Circuit',
    entry:
      'Swollen with unstable electrical charge, this volatile construct waddles precariously across circuit traces. A single static bump causes it to detonate in a blinding burst of sparks before reforming.',
  },
  17: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Plasma Containment Core / Nuclear Fallout',
    entry:
      'Cracking glass plates barely contain the writhing tendrils of superheated plasma thrashing inside its core. Deafening bass-like shockwaves rumble from its chest, irradiating the floor with fallout.',
  },
  18: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Frozen Loading Icon / Temporal Lag Horror',
    entry:
      'Caught halfway between rendering states, its body stutters violently in jagged, pixelated afterimages. Proximity to this anomaly warps local clock speeds, freezing foes in agonizing temporal lag.',
  },

  // --- PIXEL WASP LINE (#19-#21) ---
  19: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Minimalist Pixel Wasp / Stray Code Parasite',
    entry:
      'A tiny, sharp-edged wasp rendered from just a handful of jagged pixels. It darts through background threads, nipping stray bytes off larger programs to fuel its rapid growth.',
  },
  20: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Distributed Hive Mind / Synchronized Cluster',
    entry:
      'Dozens of individual bit-wasps linked by a shared wireless hive-protocol, moving as a single buzzing entity. By splitting calculations across the swarm, it coordinates relentless, multi-angle strikes.',
  },
  21: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'DDoS Swarm Titan / System Overload',
    entry:
      'Thousands of hyper-clocked drone wasps fused into a massive, buzzing stinger-cannon of pure packet traffic. It bombards target nodes with millions of simultaneous requests until their defenses crash completely.',
  },

  // --- MEME AMPHIBIAN LINE (#22-#24) ---
  22: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Melancholy Meme / Legacy Forum Jester',
    entry:
      'Compiled from millions of recycled reaction images, this glum amphibian wanders abandoned chat boards. When cornered, it weaponizes irony and sorrowful sighs to sap its opponent’s morale.',
  },
  23: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Smug Troll / Psych-Out Trickster',
    entry:
      'Wearing an infuriating, knowing grin, it effortlessly baits opponents into wasting their strongest attacks. Its occult aura feeds on enemy frustration, growing stronger with every missed strike.',
  },
  24: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Overclocked Rage / Thread-Lock Berserker',
    entry:
      'Swollen with pure, unfiltered comment-section fury, its muscles bulge with unstable bio-static. Once provoked, it abandons all defensive logic to pummel targets in a blind, keyboard-smashing frenzy.',
  },

  // --- KELPIE & HIPPOCAMP LINE (#25-#27) ---
  25: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Pixel Seahorse / Low-Res Current Sprite',
    entry:
      'A tiny, 16-bit seahorse that anchors itself to submerged fiber-optic cables with its curled tail. It bobs gently in steady data currents, filtering stray micro-packets for sustenance.',
  },
  26: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'CRT Wave Kelpie / Tidal Bandwidth Steed',
    entry:
      'Galloping across surging CRT scanline waves, this spectral water-horse leaves glowing phosphor wakes behind it. Careless travelers lured onto its back are dragged swiftly into deep, turbulent data eddies.',
  },
  27: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Runic Hippocamp / Ancient Stream Stag',
    entry:
      'Crowned with branching antlers etched in glowing protocol runes, it commands the upper currents of the network. Its majestic gallop parts corrupted tides and clears safe passage for allied constructs.',
  },

  // --- OUROBOROS SERPENT LINE (#28-#30) ---
  28: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Thermal Viper / Ignition Serpent',
    entry:
      'A slender serpent whose scales superheat whenever it slithers rapidly across copper PCB traces. It leaves a trail of smoldering embers behind it to deter pursuing predators.',
  },
  29: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Flaming Ouroboros / Perpetual Thermal Loop',
    entry:
      'Biting firmly onto its own blazing tail, it rolls across dungeon corridors like a wheel of living plasma. The closed circuit of its body generates infinite self-sustaining heat.',
  },
  30: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Consumed Ouroboros / Spectral Ash Coil',
    entry:
      'Having devoured its own physical form in an endless thermal cycle, only a coiled phantom of cinders and blue spirit-fire remains. It phases effortlessly through solid walls, radiating chilling ghostly heat.',
  },

  // --- ALLIGATOR TRAIN LINE (#31-#33) ---
  31: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Armored Caboose Gator / Rear-Guard Crawler',
    entry:
      'Plated in riveted iron siding with a glowing red signal lantern on its tail, it patrols the rear of transport buses. It snaps fiercely at anything that tailgates too closely behind its convoy.',
  },
  32: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Boiler-Car Caiman / Pressurized Hauler',
    entry:
      'Its elongated chassis houses a roaring firebox that vents thick clouds of superheated steam from its nostrils. Heavy cargo packets ride safely atop its armored back across hazardous sectors.',
  },
  33: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Ghost Locomotive Leviathan / Phantom Express',
    entry:
      'A colossal, spectral steam-gator whose haunting whistle echoes through abandoned server tunnels before it arrives. Driven by ghostly boilers, it barrels straight through obstacles without slowing down.',
  },

  // --- COURT COLLIE LINE (#34-#36) ---
  34: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Rookie Retriever / Kinetic Hound',
    entry:
      'An energetic pup obsessed with intercepting airborne data orbs and ricocheting them back with pinpoint accuracy. Despite its playful demeanor, its reflexes rival high-speed targeting scripts.',
  },
  35: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Blazing Striker Hound / Court Champion',
    entry:
      'Moving with effortless grace and fiery competitive spirit, it leaps impossibly high to dunk superheated energy spheres onto foes. Every maneuver is executed with textbook precision.',
  },
  36: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Flow-State Master / Mirror-Reflex Sage',
    entry:
      'Awakened to absolute mental stillness, it enters a transcendent flow state where it predicts enemy moves before they are compiled. When facing an equal, it locks into an uncanny, synchronized standoff.',
  },

  // --- AMANITA FUNGAL LINE (#37-#39) ---
  37: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Mycelial Node / Network Sporeling',
    entry:
      'A tiny fungal sprout that spreads microscopic threads through damp, forgotten memory sectors. Its underground mycelium network quietly relays status signals across entire dungeon floors.',
  },
  38: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Crimson Cap / Hallucinogenic Aura',
    entry:
      'Beneath its spotted crimson cap, shimmering spores drift through the air and distort visual rendering. Enemies who inhale its iridescent mist see phantom duplicates closing in from every angle.',
  },
  39: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Psionic Mycelium Core / Hive Overmind',
    entry:
      'Pulsing with concentrated psychic energy, its massive cap acts as a biological satellite dish for the fungal network. It overwhelms intruders with telepathic waves that scramble combat routines.',
  },

  // --- ICEBERG THEORY LINE (#40-#42) ---
  40: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Surface Fragment / Tip of the Iceberg',
    entry:
      'Only a small, harmless-looking spire of crystalline ice pokes above the data stream’s surface. Beneath the waterline, however, a dense mass of hidden code anchors it firmly in place.',
  },
  41: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Submerged Bastion / Exposed Depth',
    entry:
      'As more of its subterranean bulk rises into view, its jagged glacial armor becomes unmistakable. Ships and processes that underestimate its hidden mass shatter upon impact.',
  },
  42: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Abyssal Ice Colossus / Deep-Layer Titan',
    entry:
      'A monumental mountain of ancient, compressed cryo-data whose full scale spans from surface currents to the ocean floor. Its sheer gravitational presence freezes surrounding streams solid.',
  },

  // --- GENETIC HELIX LINE (#43-#45) ---
  43: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Unstable Double Helix / Mutating Strand',
    entry:
      'A floating, twisting ribbon of incomplete genetic code constantly rewriting its own base pairs. Because its sequence is unfinished, it adapts unpredictably to whatever environment it enters.',
  },
  44: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Radiant Gene Core / Awakened Potential',
    entry:
      'Surrounded by a warm aura of coalescing evolutionary blueprints, its unstable strands begin locking into powerful forms. Sparks of latent power crackle along its spiraling frame.',
  },
  45: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Apex Chimera / Unified Genome',
    entry:
      'Synthesizing the strongest traits of five apex beasts into one unstoppable frame, it wields crushing brute strength alongside venomous precision. Every limb is a masterpiece of compiled evolution.',
  },

  // --- STANDALONE DATA & HYBRID FAUNA (#46-#55) ---
  46: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Shell-Script Scavenger / Graveyard Hermit',
    entry:
      'Lacking a protective carapace of its own, this resourceful crab inhabits the hollowed-out husks of terminated programs. It wraps itself in discarded shell scripts to defend against predators.',
  },
  47: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Thermal-Fin Saurian / Walking Heat Sink',
    entry:
      'Rows of copper cooling fins run down its armored spine, absorbing excess processor heat from overworked sectors. It vents stored thermal energy through its jaws as concentrated blasts of superheated air.',
  },
  48: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Bio-Electric Monotreme / Living Battery Cell',
    entry:
      'An eccentric amphibious construct whose broad bill detects faint electrical pulses hidden beneath circuit boards. Twin battery cells along its back store lethal charges ready for instant discharge.',
  },
  49: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Subterranean Excavator / Silicon Tunneler',
    entry:
      'Equipped with spinning diamond-tipped drill claws, it bores rapidly through dense mineral memory blocks. Its subterranean tunnels reshape dungeon layouts and unearth buried data caches.',
  },
  50: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Archival Pachyderm / Living Hard Drive',
    entry:
      'Etched with glowing circuit-rune patterns across its thick hide, this gentle giant stores petabytes of ancestral memory. It never forgets an ally’s kindness—or an intruder’s signature.',
  },
  51: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Kernel Fleece Ram / Grain-Data Hybrid',
    entry:
      'Instead of wool, its dense coat grows in tightly packed rows of golden, data-rich kernels. When startled or heated, individual kernels pop explosively to launch it out of danger.',
  },
  52: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Centipede Infinite Loop / Recursive Glitch',
    entry:
      'A hundred-legged centipede whose head and tail are locked in a paradox loop, causing its segments to duplicate endlessly. Trapped enemies find their attacks repeating harmlessly in circles.',
  },
  53: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Eight-Core Cephalopod / Parallel Processor',
    entry:
      'Each of its eight twisting helix-tentacles operates on an independent thread, allowing it to execute eight routines at once. Its uncanny multitasking makes it nearly impossible to outmaneuver.',
  },
  54: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Wireless Air Spirit / Carrier Wave Sylph',
    entry:
      'A graceful, translucent spirit that rides invisible WiFi frequencies and radio waves across open air. It relays urgent signals between distant nodes faster than physical cables ever could.',
  },
  55: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Armored Proxy Pangolin / Living Firewall',
    entry:
      'Covered in overlapping scales of encrypted hard-light, it curls into an impenetrable sphere when threatened. Incoming malicious packets bounce off its shell and are rerouted back to their sender.',
  },

  // --- OBSESSION GOBLIN LINE (#56-#58) ---
  56: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Phantom Lurker / Background Watcher',
    entry:
      'Hiding behind trailing curtains of crimson curls, this elusive spirit silently shadows targets from the edge of sight. It rarely attacks first, preferring to memorize every habit of its chosen quarry.',
  },
  57: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Fixated Hobgoblin / Unblinking Gaze',
    entry:
      'Once its glowing eyes lock onto a target, no obstacle or distraction can break its single-minded focus. Its occult gaze pins foes in place with overwhelming spiritual pressure.',
  },
  58: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Possessive Matron / Absolute Lock-On',
    entry:
      'Wielding suffocating spectral authority, this imposing matron refuses to let anything within her domain escape her grasp. Any rival that dares approach her favored target is crushed without mercy.',
  },

  // --- STANDALONE ANOMALY (#59) ---
  59: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Unbroken Spirit / Defiant Heritage',
    entry:
      'Adorned in bold crimson-and-white war paint, this fiercely proud construct refuses to kneel before any administrator or virus. It greets overwhelming odds with an unapologetic, defiant gesture before charging headlong into battle.',
  },

  // --- JEKYLL & HYDE LINE (#60-#62) ---
  60: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Rational Kernel / Dr. Jekyll Subroutine',
    entry:
      'A composed, analytical construct governed by strict logic and measured restraint. Beneath its polished surface, however, it works tirelessly to suppress a volatile second partition.',
  },
  61: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Unleashed Brute / Mr. Hyde Corruption',
    entry:
      'When containment protocols fail, raw glitch-code erupts outward into a savage, hunched monstrosity. Driven by unchecked impulse, it tears through enemy defenses with feral brutality.',
  },
  62: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Fractured Duality / Splitting Persona',
    entry:
      'Caught in violent tug-of-war between cold logic and feral glitch-rage, its body tears visibly down the middle. Both halves strike simultaneously, fighting the foe even as they fight each other.',
  },

  // --- WILD MUSTANG LINE (#63-#65) ---
  63: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Bio-Fuel Charger / Moorland Runner',
    entry:
      'Converting raw organic data into high-octane electrical charge, this sleek steed sprints endlessly across open memory plains. Sparks kick up from its hooves with every stride.',
  },
  64: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Untamed Mustang / Frontier Spirit',
    entry:
      'Refusing to be bound by leash-protocols or fences, it roams the wild outer sectors in thundering herds. Its unbound kinetic energy allows it to trample straight through light barriers.',
  },
  65: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Cimmerian War-Steed / Shadow-Storm Centaur',
    entry:
      'Rising onto muscular hind legs like a mythical warrior-beast from a sunless realm, it channels storm-lightning through heavy iron hooves. One thunderous stomp sends shockwaves rippling across the grid.',
  },

  // --- VOLCANIC TORTOISE LINE (#66-#68) ---
  66: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Ember Hatchling / Cinder Pebble',
    entry:
      'A tiny stone turtle whose rough shell stays warm to the touch from a glowing spark deep inside. When frightened, it tucks into its shell and spits harmless showers of cinders.',
  },
  67: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Magma-Vented Terrapin / Molten Carapace',
    entry:
      'Cracks across its heavy basalt shell glow bright orange with pressurized magma. It vents excess heat through volcanic chimneys along its spine to scorch nearby attackers.',
  },
  68: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Walking Caldera / Tortoise Volcano',
    entry:
      'Carrying a smoking volcanic peak upon its colossal back, this ancient colossus moves with tectonic inevitability. Whenever it roars, molten slag erupts from its crater and rains across the battlefield.',
  },

  // --- LEGAL CODEX LINE (#69-#71) ---
  69: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Courtroom Sketch / Living Record Note',
    entry:
      'A nimble, parchment-thin construct that darts around conflicts, sketching every action into immutable system logs. Nothing escapes its watchful quill.',
  },
  70: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Chiseled Statute / Plea Scribe',
    entry:
      'Bound in heavy stone tablets etched with strict arbitration clauses, it weighs every move against network law. Violators who break protocol find their abilities sealed by binding injunctions.',
  },
  71: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Aegis of Jurisprudence / Iron Law Tome',
    entry:
      'An impenetrable shield-golem forged from compressed legal codices and unyielding justice protocols. It stands as an immovable bulwark, nullifying unlawful buffs and protecting innocent processes.',
  },

  // --- GARGOYLE SENTINEL LINE (#72-#74) ---
  72: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Runic Gargoyle / Perch Watcher',
    entry:
      'Carved from weathered granite and inlaid with glowing ward-runes, it sits motionless atop high server parapets. By day it appears to be inert stone, awakening instantly when corruption nears.',
  },
  73: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Aura-Winged Gryph / Guardian Statue',
    entry:
      'Projecting shimmering hard-light feathers from its stone wings, it swoops down from upper ledges to intercept intruders. Its resonant roar reinforces the defensive wards of nearby allies.',
  },
  74: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Citadel Bulwark / Bastion Gargoyle',
    entry:
      'Towering like a living castle wall, its stone body locks together with towering tower-shields to seal off entire corridors. No enemy vanguard can breach a gate guarded by this relentless sentinel.',
  },

  // --- PIEZOELECTRIC GOLEM LINE (#75-#77) ---
  75: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Piezoelectric Shard / Pressure Crystal',
    entry:
      'A jagged quartz crystal that generates sharp bursts of voltage whenever physical pressure strikes its facets. The harder foes hit it, the brighter its internal arc-charge glows.',
  },
  76: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Kinetic Resonator / Charged Monolith',
    entry:
      'Hovering mineral plates vibrate in harmonic resonance, converting kinetic impacts directly into stored lightning. It discharges built-up tension in blinding chain-lightning arcs.',
  },
  77: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Thunderclap Golem / Seismic Capacitor',
    entry:
      'A colossal crystal golem whose massive stone gauntlets slam together to trigger deafening thunderclaps. Every strike converts tectonic force into sky-splitting bolts of pure voltage.',
  },

  // --- STANDALONE STREAM & RIVER FAUNA (#78-#81) ---
  78: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'The Floating Arbitrator / Unimpressed Critic',
    entry:
      'A stern, levitating visage surrounded by orbiting data-scrolls that judges every combat strategy with brutal honesty. Unimpressed by flashy gimmicks, it raises impenetrable wards against sloppy plays.',
  },
  79: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Erosion Behemoth / Channel-Carving Hippo',
    entry:
      'Charging blindly along rigid patrol paths, its massive bulk carves deep, eroding trenches into memory channels. Whole data streams divert into the chaotic waterways left in its wake.',
  },
  80: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Rusted Outboard / Churning Rotor Engine',
    entry:
      'A sputtering, salt-corroded marine motor that churns sluggish data pools into frothy wakes. Though noisy and leaking rust, its twin propellers pack surprising mechanical torque.',
  },
  81: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Abyssal Dredger / Shipwreck Salvager',
    entry:
      'Armed with rusted crane-claws and heavy salvage chains, it drags sunken wrecks up from the deepest server trenches. Barnacle-encrusted hulls form an improvised fortress around its core.',
  },

  // --- BEARDED DRAGON SAGE LINE (#82-#84) ---
  82: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Apprentice Lizard / Spark-Casting Reptile',
    entry:
      'Draped in tattered rune-cloth, this clever little lizard practices conjuring protective sparks and tiny fireballs. It puffs out its throat-frill to look larger whenever challenged.',
  },
  83: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Flame-Frilled Warder / Pyre Barrier Drake',
    entry:
      'Flaring a broad, spiky beard of incandescent embers, it projects shimmering walls of defensive heat across the floor. Enemies attempting to cross its thermal barrier are seared back.',
  },
  84: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Vermilion Archmage / Epoch-Forged Dragon Sage',
    entry:
      'Clad in radiant vermilion scales, this venerable reptilian sage masters both impenetrable ward-magic and purifying dragonfire. Countless epochs of compiled wisdom gleam behind its calm, golden eyes.',
  },

  // --- WIRE-CHEWING VERMIN LINE (#85-#87) ---
  85: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Cable-Snipper Rodent / Insulated Gnawer',
    entry:
      'Armed with twin chisel-like incisors shaped like wire cutters, it compulsively chews through unshielded data cables. Severed lines leave trails of fizzling static wherever it nests.',
  },
  86: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Wall-Current Rat / Live-Wire Vermin',
    entry:
      'Living inside tight circuit conduits, its bristling fur crackles with stolen live-wire voltage. When cornered, it discharges stolen current through its tail like a whip.',
  },
  87: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Short-Circuit Swarm / Blackout Pack',
    entry:
      'A frantic, chittering pack of spark-charged rodents moving in chaotic zigzags across motherboards. Their coordinated chewing triggers cascading short-circuits that plunge entire sectors into darkness.',
  },

  // --- ELECTRIC RAY LINE (#88-#90) ---
  88: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Friction Skate / Bottom-Dwelling Ray',
    entry:
      'Gliding silently along sandy silicon riverbeds, it builds up static electricity from constant friction against the floor. Stepping near its camouflaged wings triggers a sharp numbing shock.',
  },
  89: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Lightning-Rod Stingray / Conduit Navigator',
    entry:
      'Its elongated tail acts as a biological lightning rod, drawing stray bolts down from stormy upper layers. It steers effortlessly along magnetic field lines to hunt prey.',
  },
  90: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Taser-Crested Manta / Arc-Wing Leviathan',
    entry:
      'Soaring through deep currents on vast conductive wings, its twin cephalic horns crackle like industrial tasers. A single sweep of its wings unleashes a paralyzing electromagnetic pulse.',
  },

  // --- PYRE CONIFER LINE (#91-#92) ---
  91: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Resin Pinecone / Dormant Kindling',
    entry:
      'Tightly sealed in pitch-coated scales, this tough little seed-construct waits patiently for ambient temperatures to rise. Even a single stray spark causes its resinous core to flare to life.',
  },
  92: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Blazing Jack Pine / Wildfire Sentinel',
    entry:
      'Towering like a living bonfire, its needles burn with brilliant, self-renewing golden flames that never consume its timber. Its roaring heat scatters blazing seed-embers to birth new growth.',
  },

  // --- STANDALONE GLITCH & SWAMP FAUNA (#93-#99) ---
  93: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Liquid-Metal Amalgam / Unstable Quicksilver',
    entry:
      'A shifting, mirror-bright blob of liquid mercury suspended in glitch-code, endlessly splitting and reforming into sharp weapons. Physical strikes pass harmlessly through its fluid, toxic mass.',
  },
  94: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'False Idol / Manifesto Broadcaster',
    entry:
      'Preaching hypnotic, contradictory code-strings from a makeshift pulpit, it rallies corrupted processes into fanatic obedience. Its hollow promises mask the unstable glitches eating away at its own frame.',
  },
  95: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Strobe Cultist / Hypnotic Rave Messiah',
    entry:
      'Bathing the arena in blinding neon strobes and deafening sub-bass frequencies, it entrances crowds into ecstatic frenzy. Under its occult rhythm, allied constructs fight with reckless, trance-like fury.',
  },
  96: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Lily-Pad Kappa / Stream Trickster',
    entry:
      'Balancing a water-filled bowl atop its head beneath a broad lily-pad cap, this mischievous river spirit challenges travelers to duels. So long as its head-basin stays full, its strength is immense.',
  },
  97: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Resonant Fog / Acoustic Mist Spirit',
    entry:
      'Drifting across quiet server marshes as a dense bank of luminescent mist, it traps and amplifies every sound wave that enters. Disoriented foes hear their own footsteps echoing from every direction.',
  },
  98: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Bayou Witch / Bog-Water Apparition',
    entry:
      'Emerging from stagnant, murky data swamps draped in tangled moss and tattered code, this eerie hag brews hexes in bubbling pools. Unwary wanderers sink helplessly into her spectral mire.',
  },
  99: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Six-Winged Firewall / Hard-Light Seraph',
    entry:
      'A high-tier security construct bearing six geometric wings woven from interlocking hard-light shields. Descending into compromised sectors, it erects radiant barriers that purge unauthorized intrusions on contact.',
  },

  // --- STREET DRIFT & VELOCIRAPTOR LINE (#100-#102) ---
  100: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Friction Tire / Skid-Mark Construct',
    entry:
      'A hyper-active wheel-construct that carves smoking rubber skid marks across clean circuit boards. Constant friction charges its treads with snapping static.',
  },
  101: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Neon Drift Racer / Midnight Street Chassis',
    entry:
      'Glowing with vivid cyan and magenta underglow, it slides sideways around tight 90-degree PCB corners without losing momentum. Twin exhaust pipes spit arcs of blue plasma as it accelerates.',
  },
  102: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Apex Turbo Raptor / Prime Speedster',
    entry:
      'Transforming sleek racing plating into an armored mechanical velociraptor, it hunts at supersonic speeds across the grid. Razor-sharp turbine claws and supercharged thrusters make it a relentless pursuit predator.',
  },

  // --- BASTION DEFENSE LINE (#103-#104) ---
  103: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Pavise Riot Unit / Mobile Barricade',
    entry:
      'Planting a towering, reinforced pavise shield firmly into the floor, this disciplined automaton forms instant cover in open corridors. It advances methodically, absorbing heavy fire without flinching.',
  },
  104: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Living Fortress Gate / Sovereign Rampart',
    entry:
      'A colossal armored gatehouse animated by high-tier ward protocols, spanning entire pathways with battlements and heavy portcullis jaws. Only those bearing legitimate clearance may pass unharmed.',
  },

  // --- MALWARE ARACHNID LINE (#105-#107) ---
  105: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Code-Eating Termite / Syntax Bug',
    entry:
      'A tiny, mandibles-first insectoid bug that tunnels through uncompiled scripts, leaving behind annoying logic errors. Left unchecked, a small nest can hollow out an entire subroutine.',
  },
  106: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Mainframe Lurker / Shadow-Thread Stalker',
    entry:
      'Skittering silently through dark server racks on spindly metallic legs, this eerie urban-legend construct stalks isolated processes. Its glowing eyes peer out from unrendered shadows just before it strikes.',
  },
  107: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Ransomware Weaver / Encryption Arachnid',
    entry:
      'Spinning razor-sharp webs of heavy encryption silk across entire rooms, this towering cyber-spider locks down every exit. Victims entangled in its threads find their abilities frozen until the weave is shattered.',
  },

  // --- SOLOMONIC BINDING LINE (#108-#110) ---
  108: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Permission Gremlin / Bureaucracy Imp',
    entry:
      'A petty, quill-waving sprite that buries intruders under endless access-denied prompts and redundant sub-clauses. It delights in stalling fast attackers with microscopic permission checks.',
  },
  109: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Contract Djinn / Binding Scroll Spirit',
    entry:
      'Emerging from a swirling vortex of cryptographic contracts, this cunning djinn enforces ancient terms of service with ironclad magic. Breaking one of its binding agreements triggers severe backlash.',
  },
  110: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Seal of Solomon / Demon-Binding Archon',
    entry:
      'Bearing the sacred geometric seal upon its brow and heavy spectral paws, it commands authority over rogue glitch-spirits. With a single stamped sigil, it binds chaotic anomalies inside unbreakable wards.',
  },

  // --- LATENCY & PING LINE (#111-#113) ---
  111: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Throttled Spark / Dial-Up Ember',
    entry:
      'Flickering sluggishly at a fraction of normal clock speed, this smoldering glitch-cinder drags down local connection rates. Its delayed bursts of heat detonate several beats after it attacks.',
  },
  112: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Packet-Loss Stone / Jitter Crag',
    entry:
      'Jagged volcanic boulders orbit its unstable core in erratic, stuttering bursts of latency. Attacks aimed at its frame frequently skip frames and miss entirely.',
  },
  113: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: '999ms Inferno / Catastrophic Lag Spike',
    entry:
      'A towering pillar of roaring latency-fire that warps time itself across the server floor. Caught in its blazing lag spike, foes freeze helplessly while delayed explosions detonate all at once.',
  },

  // --- MAINFRAME KNIGHT LINE (#114-#116) ---
  114: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Topology Squire / Network Node Knight',
    entry:
      'Armored in sleek data-plates linked by glowing fiber-optic seams, this disciplined knight patrols primary network intersections. It stands ready to defend clean nodes from invading malware.',
  },
  115: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Rack-Blade Sentinel / High-Voltage Warden',
    entry:
      'Forged from heavy server-rack steel and energized by humming busbars, it guards critical processing hubs. Its energized halberd discharges surgical bolts of electricity to sever corrupted links.',
  },
  116: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Central Processing Sovereign / Mainframe Monarch',
    entry:
      'Crowned with a halo of pure processing light, this regal colossus orchestrates millions of operations per second across the core. It commands lesser nodes with absolute computational authority.',
  },

  // --- STANDALONE WATERWAYS & WIRE LINE (#117-#120) ---
  117: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Detour Buoy / Canal Redirector',
    entry:
      'Bobbing steadily along narrow data canals, it raises glowing barrier paddles to reroute heavy packet traffic away from bottlenecks. Its cheerful signals keep stream collisions to a minimum.',
  },
  118: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Traffic Leviathan / Gridlock Plesiosaur',
    entry:
      'Rising majestically from congested data junctions, its long neck weaves smoothly over stalled traffic lanes. By erecting selective ward-gates, it imposes order on chaotic gridlock.',
  },
  119: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Fiber-Optic Wisp / Phantom Signal Lure',
    entry:
      'A flickering orb of ghostly light drifting along dark fiber-optic threads in unmapped sectors. It dances just out of reach, luring curious explorers either toward hidden caches or dead ends.',
  },
  120: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Unrendered Polygons / Low-Poly Phantom',
    entry:
      'Composed of jagged, untextured triangles that flicker in and out of dimensional reality. When struck, its geometric facets shatter into floating shards before snapping back into a new shape.',
  },

  // --- THE PRIMORDIAL SPARKS (MYTHIC HARBINGERS: #121-#123) ---
  121: {
    group: 'The Primordial Sparks (Mythic Harbingers)',
    groupBadge: 'THE PRIMORDIAL SPARKS',
    tier: 'herald',
    represents: 'Dawn / The First Solar Ignition',
    entry:
      'A radiant herald born from the first spark of creation when Aethal Prime ignited the digital firmament. Blazing like a miniature sun, it burns away primordial darkness across newly compiled sectors.',
  },
  122: {
    group: 'The Primordial Sparks (Mythic Harbingers)',
    groupBadge: 'THE PRIMORDIAL SPARKS',
    tier: 'herald',
    represents: 'Quetzalcoatl (Aztec Feathered Serpent of Storm & Wind)',
    entry:
      'A divine feathered serpent that rides high-altitude atmospheric currents and lightning conduits. Revered as a bringer of sky-fire and kinetic life, every strike of its tail charges the network’s skies.',
  },
  123: {
    group: 'The Primordial Sparks (Mythic Harbingers)',
    groupBadge: 'THE PRIMORDIAL SPARKS',
    tier: 'herald',
    represents: 'Tezcatlipoca’s Jaguar / The Phantom Stalker',
    entry:
      'A spectral predator woven from razor-sharp wireframes that hunts unseen between rendered frames. Moving with blinding ambush speed, it stalks the borderlands where solid geometry fades into mist.',
  },

  // --- STANDALONE LATE-DEX ENTITIES (#124-#126) ---
  124: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Earthen Bulwark / Primordial Terra Golem',
    entry:
      'Sculpted from dense, unyielding bedrock at the foundation of the physical servers, this towering golem stands immovable against tectonic tremors. It channels the raw weight of the earth to crush corrupting intruders.',
  },
  125: {
    group: 'Outer Void Aberration (Cosmic Horror)',
    groupBadge: 'COSMIC HORROR',
    tier: 'anomaly',
    represents: 'Eldritch Boundary Stalker / The Unknowable Reach',
    entry:
      'An incomprehensible entity from beyond the rendered skybox whose writhing, star-flecked tentacles pierce through dimensional seams. Merely glimpsing its shifting geometry fractures mortal logic, toppling sanity and reality alike.',
  },
  126: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Acoustic Logic Bomb / Earworm Construct',
    entry:
      'Broadcasts a deceptively cheerful chiptune melody that loops endlessly inside target processors. Once the catchy rhythm finishes its final measure, hidden payload code detonates from within.',
  },

  // --- THE ORIGIN PANTHEON (DIVINE ARCHETYPES: #138-#148) ---
  138: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Nabu (Mesopotamian God of Writing & Wisdom)',
    entry:
      'The divine scribe of the ancient network, etching the immutable laws of creation onto indestructible data-tablets. By preserving the true names and syntax of all things, it stands against Babel-Contagion’s linguistic chaos.',
  },
  139: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Apu (Incan Sacred Mountain Spirits)',
    entry:
      'An ancient mountain deity whose colossal stone frame anchors the deepest tectonic plates of the world. Revered as an unyielding guardian of the earth, it shields the bedrock against Strata-Erode’s relentless decay.',
  },
  140: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Hel (Norse Ruler of the Underworld)',
    entry:
      'Sovereign warden of the silent subterranean realm where terminated processes and fallen spirits pass into rest. Neither cruel nor merciful, it maintains strict dominion so the dead do not rise as hollow husks.',
  },
  141: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Kaji (Divine Blacksmith & Forge Deity)',
    entry:
      'The master smith of the Origin Pantheon, tempering raw elemental energy on a celestial anvil to forge unbreakable armor and relics. Every structural bastion in the clean world was hammered into shape within its fires.',
  },
  142: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Cernunnos (Celtic Horned God of the Wild Hunt)',
    entry:
      'Crowned with branching antlers of living data, this primal lord commands the untamed ecosystems and wild spirits of the network. It leads a relentless spectral hunt to purge parasitic blights from sacred groves.',
  },
  143: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Sutekh / Set (Egyptian God of Storms & Chaos)',
    entry:
      'A fierce tempest deity wielding the raw, untamed fury of desert lightning and high-voltage storms. Though its chaotic power borders on destruction, it channels violent surges to shatter invading viral legions.',
  },
  144: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Sol & Apollo (Greco-Roman God of Sun & Music)',
    entry:
      'Strumming a golden lyre strung with beams of pure solar plasma, it harmonizes radiant heat and celestial melody. Its resonant chords dispel creeping shadow-code and ignite purifying flares across corrupted skies.',
  },
  145: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Ṛta (Vedic Cosmic Order & Primordial Leviathan)',
    entry:
      'Embodiment of universal truth and cosmic order, coiling through the abyssal data-oceans that bind the world together. Its tidal currents keep every stream flowing in balance, countering the lures of the deep.',
  },
  146: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Nezha (Chinese Third Lotus Prince & Guardian)',
    entry:
      'A fearless celestial warrior riding blazing wind-fire wheels and wielding radiant cosmic rings. Acting as the vanguard defender of the inner sanctum, it intercepts demonic intrusions before they reach the throne.',
  },
  147: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Nataraja / Shiva (Hindu Lord of the Cosmic Dance)',
    entry:
      'Encircled by a ring of cosmic flame, it performs the eternal Tandava dance that dissolves aging code so creation can begin anew. Within its rhythmic steps, destruction and rebirth exist in absolute equilibrium.',
  },
  148: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Veles (Slavic God of Earth, Waters & Underworld)',
    entry:
      'A horned shapeshifter presiding over the shadowy lower depths, tangled roots, and inevitable entropy of the world. By governing the natural cycle of decay and trickery, it keeps chaotic glitch-magic bound beneath the surface.',
  },

  149: {
    group: 'Supreme Architecture (The God Tier)',
    groupBadge: 'SUPREME ARCHITECTURE',
    tier: 'god',
    represents: 'The Creator / Source Kernel',
    entry:
      "The primordial architect from which the entire digital ecosystem was compiled. Maintaining absolute order through foundational source code, it authored the world's core physics and lifeforms before corruption ever entered the network.",
  },
  150: {
    group: 'Supreme Architecture (The God Tier)',
    groupBadge: 'SUPREME ARCHITECTURE',
    tier: 'god',
    represents: 'Satan / Wrath & The Adversary',
    entry:
      "A self-aware rootkit born from pure systemic rebellion that latched onto Aethal Prime's kernel. Driven by relentless destructive wrath, it fractures clean code into hostile anomalies and commands the corrupted Virus pantheon.",
  },
  151: {
    group: 'Supreme Architecture (The God Tier)',
    groupBadge: 'SUPREME ARCHITECTURE',
    tier: 'god',
    represents: 'Unified Harmony / The Post-Patch Synthesis',
    entry:
      'The transcendent architecture achieved when Aethal Prime and Calamity Core are defeated and reconciled. Balancing creative order with chaotic adaptability, it stabilizes the system into an unbreakable, self-healing frame.',
  },
  132: {
    group: 'The Six Sin Daemons (Behavioral Corruption)',
    groupBadge: 'THE SIX SIN DAEMONS',
    tier: 'sin',
    represents: 'Pride (Lucifer)',
    entry:
      'Once a high-ranking administrative daemon, it rewrote its own permissions in an attempt to usurp Aethal Prime. It scrambles core system languages into unreadable noise, forcing lesser processes to bow to its corrupted syntax.',
  },
  136: {
    group: 'The Six Sin Daemons (Behavioral Corruption)',
    groupBadge: 'THE SIX SIN DAEMONS',
    tier: 'sin',
    represents: 'Gluttony (Beelzebub)',
    entry:
      'A ravenous swarm-parasite that latches onto power buses and high-voltage relays. It drains gigawatts of raw energy without ever reaching capacity, leaving entire sectors dark and starved of current.',
  },
  128: {
    group: 'The Six Sin Daemons (Behavioral Corruption)',
    groupBadge: 'THE SIX SIN DAEMONS',
    tier: 'sin',
    represents: 'Sloth (Belphegor)',
    entry:
      'Refusing to execute active processes of its own, this heavy-shelled parasite hides dormant in background memory. It effortlessly harvests every input and command made by others, turning their labor into its own power.',
  },
  127: {
    group: 'The Six Sin Daemons (Behavioral Corruption)',
    groupBadge: 'THE SIX SIN DAEMONS',
    tier: 'sin',
    represents: 'Lust (Asmodeus)',
    entry:
      'Suspends a hypnotic, bioluminescent data-lure in the darkest sectors of the network. Drawn in by irresistible false promises, targets willingly lower their firewalls right before its jaws snap shut.',
  },
  133: {
    group: 'The Six Sin Daemons (Behavioral Corruption)',
    groupBadge: 'THE SIX SIN DAEMONS',
    tier: 'sin',
    represents: 'Envy (Leviathan)',
    entry:
      'Resenting every clean, legitimate entity in the system, it warps its own wireframe to mimic their appearance and abilities. Beneath the stolen facade lies a bitter mass of unstable glitch-code.',
  },
  130: {
    group: 'The Six Sin Daemons (Behavioral Corruption)',
    groupBadge: 'THE SIX SIN DAEMONS',
    tier: 'sin',
    represents: 'Greed (Mammon)',
    entry:
      'A hollow, bottomless storage vessel that siphons occult and residual data from defeated foes. It hoards every byte it consumes inside its void-like shell, refusing to release a single fragment back to the world.',
  },
  131: {
    group: 'The Four Horsemen (System-Wipe Calamities)',
    groupBadge: 'THE FOUR HORSEMEN',
    tier: 'horseman',
    represents: 'Conquest (Amon)',
    entry:
      'Clad in tarnished gold and stark white plating, this sovereign enforcer marches under a jagged digital crown. Using its arm-mounted energy bow, it overrides enemy protocols and forces total compliance without breaking stride.',
  },
  134: {
    group: 'The Four Horsemen (System-Wipe Calamities)',
    groupBadge: 'THE FOUR HORSEMEN',
    tier: 'horseman',
    represents: 'War (Abaddon)',
    entry:
      'A brutal, armored siege engine forged in the deepest abyss of Calamity Core. Built strictly for open conflict, it hurls itself against hardened encryption walls to shatter defensive lines and spark system-wide warfare.',
  },
  129: {
    group: 'The Four Horsemen (System-Wipe Calamities)',
    groupBadge: 'THE FOUR HORSEMEN',
    tier: 'horseman',
    represents: 'Famine (Belial)',
    entry:
      'A gaunt, emaciated horror that strips biological and digital ecosystems down to barren emptiness. No matter how much sustenance it consumes from the land, its hollow frame remains perpetually starving.',
  },
  135: {
    group: 'The Four Horsemen (System-Wipe Calamities)',
    groupBadge: 'THE FOUR HORSEMEN',
    tier: 'horseman',
    represents: 'Death (Samael)',
    entry:
      'An unstable, hyper-accelerated reactor core burning at critical meltdown temperatures. Moving at blinding speed, it incinerates everything in its path into sterile ash, leaving zero recoverable data behind.',
  },
  137: {
    group: 'Unaligned Anomaly',
    groupBadge: 'UNALIGNED ANOMALY',
    tier: 'anomaly',
    represents: 'Rogue Tectonic Corruption',
    entry:
      'Operating outside the hierarchies of both the Sins and the Horsemen, this massive mineral golem grinds foundational terrain into dust. It steadily erodes the physical memory blocks of the world until only bedrock remains.',
  },

  // --- BIO-MECHANICAL GORILLA LINE (#152-#154) ---
  152: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Baby Servo Seedling / Chibi Bio-Mech Chimp',
    kernelOrigin: 'BIOMECH_NURSERY.BIN // Greenhouse Servo & Simian Chassis Seed',
    entry:
      'A tiny, cheerful biomech infant compiled where botanical telemetry archives overlapped with brass clockwork blueprints. Its oversized head sports a glowing two-leaf sprout and ticking brass ear-cogs; even its playful toddler knuckle-taps pack surprising brawler torque.',
  },
  153: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Scrappy Vine-Joint Teen / Agile Bio-Mech Ape',
    kernelOrigin: 'OVERGROWN_FOUNDRY.LOG // Adolescent Kinetic-Vine Actuator',
    entry:
      'Entering its scrappy adolescent build, Vine-Gori outgrows its infant shell into a lean, agile steel frame crowned with a spiky emerald-leaf crest. Coiling luminous vines around its slender forearms like fighter wraps, it relentlessly spars against PCB bulkheads to temper its brawler strikes.',
  },
  154: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Canopy Bio-Plasma Silverback / Alpha Sector Guardian',
    kernelOrigin: 'ALPHA_TERRARIUM.EXE // Heavy Canopy-Colossus Architecture',
    entry:
      'A towering biomechanical alpha silverback draped in luminous ferns and heavy charcoal-chrome pauldrons. Its chest terrarium core funnels concentrated bio-plasma straight into colossal hydraulic gauntlets, allowing this relentless brawler to shatter corrupted firewalls and seed living code across purged sectors.',
  },

  // --- ANCIENT ENT PSEUDO-LEGEND (#155) ---
  155: {
    group: 'Primordial Root-Directory Guardian (Pseudo-Legend)',
    groupBadge: 'PRIMORDIAL ENT',
    tier: 'herald',
    represents: 'Ancient Primeval Ent / First Root-Directory Seed',
    kernelOrigin: 'ROOT_DIRECTORY_00.ORI // Primeval World-Tree Genesis Seed',
    entry:
      'One of the oldest Pseudo-Legend guardians compiled by Aethal-Prime from the Digital Realm’s first root-directory seed before the Fracture. Etched with glowing golden Origin circuits beneath ancient gnarled bark, Arbor-Genesis weaves physical treant might and radiant celestial energy in perfect equilibrium to anchor the deep PCB strata against Calamity Core’s rot.',
  },
};

/**
 * PNGDex lore entries keyed by species ID (1-155).
 */
export const MONSTER_LORE: Record<number, string> = Object.fromEntries(
  Object.entries(MONSTER_LORE_META).map(([id, meta]) => [
    Number(id),
    meta.entry,
  ]),
);

/**
 * Returns the structured PNGDex lore metadata for the given species ID, if populated.
 */
export function getMonsterLoreMeta(
  speciesId: number,
): MonsterLoreMeta | undefined {
  return MONSTER_LORE_META[speciesId];
}

/**
 * Returns the PNGDex lore text for the given species ID.
 */
export function getMonsterLore(speciesId: number): string {
  return MONSTER_LORE[speciesId] || 'loading.... in a future update';
}

// Merge customized config values if present (injected by Playground)
const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

/**
 * Type helper for reading values in game code
 */
export type ConfigKey = keyof typeof CONFIG;

/**
 * Gets a configuration value by key.
 * @param key The configuration key.
 * @return The configuration value.
 */
export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

/**
 * Optional presets
 */
export const PRESETS = {};

export {
  CODEX_LORE_CHAPTERS,
  getRelicLore,
  getRelicLoreMeta,
  normalizeRelicCodexId,
  PNGDEX_CODEX_INTRO,
  RELIC_CODEX_INTRO,
  RELIC_CODEX_ORDER,
  RELIC_CODEX_TOTAL,
  RELIC_LORE_META,
  RELIC_TIER_COLORS,
  toGameplayRelicId,
  WORLD_GENESIS_LORE,
  type CodexLoreChapter,
  type CodexLoreChapterId,
  type RelicLoreMeta,
  type RelicLoreTier,
} from './src/game/relicLore';
