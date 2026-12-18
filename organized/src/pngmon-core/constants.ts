// tslint:disable
/* eslint-disable */
/**
 * PNGMon Core — Game Config, Asset Path Constants & 155-Monster Sprite Manifest.
 * Self-contained inside `src/pngmon-core/` (zero outbound relative imports).
 */

export interface SpriteConfig {
  url: string;
  frameWidth?: number;
  frameHeight?: number;
  frameCount?: number;
}

export interface MonsterSpriteMeta {
  path: string;
  width: number;
  height: number;
  aspectRatio: number;
}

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
    value:
      "'JetBrains Mono', 'Share Tech Mono', 'Consolas', 'Menlo', 'ui-monospace', monospace",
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

  // --- ASSETS (exact aspect ratios & proportions) ---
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

  // Stage 2 & Stage 3 Monster Aspect Ratios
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

/**
 * Authoritative 1-to-1 registry of ALL 155/155 bespoke static monster PNG assets
 * (#1-#155) with exact pixel resolutions and explicit static string literal paths.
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

export type ConfigKey = keyof typeof CONFIG;

export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

export const PRESETS = {};

export {
  CODEX_LORE_CHAPTERS,
  getMonsterLore,
  getMonsterLoreMeta,
  getRelicLore,
  getRelicLoreMeta,
  MONSTER_LORE,
  MONSTER_LORE_META,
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
  type MonsterLoreMeta,
  type MonsterLoreTier,
  type RelicLoreMeta,
  type RelicLoreTier,
} from './lore';
