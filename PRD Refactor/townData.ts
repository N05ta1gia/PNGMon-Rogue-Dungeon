// tslint:disable
/* eslint-disable */
import {BUILDING_SPRITE_META, DEPTH_RESONATOR_DESCRIPTION} from './constants';
import {
  ABSOLUTE_MAX_FLOOR,
  ALL_MONSTER_TYPES,
  BASE_MAX_FLOOR,
  BASE_RELIC_SPAWN_CHANCE,
  ElementType,
  getMaxUnlockedDepth,
  getSpecies,
  GOD_GAUNTLET_FLOOR,
  GOD_PHASE_IDS,
  isUntameableSpecies,
  MAX_BASE_RELIC_SPAWN_CHANCE,
  MIN_DELVE_DEPTH,
  MONSTER_ROSTER,
  RECRUITABLE_SPECIES_COUNT,
  RELIC_SCRAPER_BONUS_PER_LEVEL,
  resolveLegacySpeciesId,
  SPECIES_BY_ID,
  STARTER_SPECIES_ID,
} from './gameData';
import {
  advanceMonsterAnim,
  createMonsterAnimState,
  MonsterAnimState,
  triggerMonsterStep,
} from './monsterAnimations';
import {
  EquippedMoveSlot,
  getDefaultHealMove,
  getLearnableMovesForTypes,
  getMove,
  isBasicAttackMove,
  isHealMove,
  isMoveUpgradeable,
  MOVE_SLOT_COUNT,
  NEUTRAL_BASIC_STRIKE_ID,
} from './movesData';
import {getMonsterCanvasSource} from './src/game/proceduralMonsterSprites';
import {drawArticulatedMonster} from './src/game/spriteAnimator';
import {
  ControlConfig,
  sanitizeControlConfig,
} from './src/game/inputConfig';
import {
  computeTrimmedFitBox,
  drawCrispMipmappedAsset,
} from './src/game/spriteCache';
import {
  normalizeRelicCodexId,
  RELIC_CODEX_ORDER,
  RELIC_LORE_META,
} from './src/game/relicLore';
import {
  getSuspendedRunSummary,
  sanitizeSuspendedRun,
  SuspendedRunSave,
  SuspendedRunSummary,
} from './src/game/suspendedRunSave';
import {
  drawIsometricDecorSprite,
  drawLockedSiliconTile,
  drawRoadDataPulses,
  drawStaffedWorkersOnCanvas,
  drawStreetEventsOnCanvas,
  drawTurretZapsAndPopups,
} from './src/game/townDecorRenderer';
import {
  KioskDiscountItem,
  PROTOTYPE_MOD_ORDER,
  PROTOTYPE_MODS,
  PrototypeModId,
  rollKioskDiscountItem,
  rollTraderCodexOffer,
  rollTraderRelicsFromDiscovered,
  StaffedWorkerVisual,
  StreetEvent,
  TownFloatingPopup,
  TownTurretZapFx,
  TownWorkerBubble,
} from './src/game/townEvents';

export {
  BOOT_RELIC_PRICES,
  BOOT_RELIC_REROLL_COST,
  getBootRelicPrice,
  PROTOTYPE_MOD_ORDER,
  PROTOTYPE_MODS,
  rollKioskDiscountItem,
  rollTraderCodexOffer,
  rollTraderRelicsFromDiscovered,
  runColosseumAlphaTrial,
  SIGNAL_TRADER_SPECIES_ID,
  type ColosseumTrialResult,
  type KioskDiscountItem,
  type PrototypeModDef,
  type PrototypeModId,
  type StaffedWorkerVisual,
  type StreetEvent,
  type StreetEventKind,
  type TownFloatingPopup,
  type TownTurretZapFx,
  type TownWorkerBubble,
  type TraderCodexOffer,
} from './src/game/townEvents';

export const TOWN_SAVE_KEY = 'pngmon_md_save_v1';
// 18x14 outer PCB motherboard centered seamlessly around existing 16x12 coordinates (0..15, 0..11)!
export const TOWN_MIN_GX = -1;
export const TOWN_MAX_GX = 16;
export const TOWN_MIN_GY = -1;
export const TOWN_MAX_GY = 12;
export const TOWN_COLS = 18; // -1..16
export const TOWN_ROWS = 14; // -1..12
export const TOWN_GRID_COLS = TOWN_COLS;
export const TOWN_GRID_ROWS = TOWN_ROWS;
export const BUILDING_FOOTPRINT = 2; // Dungeon Portal & standard 2x2 building default
export const MAX_BUILDING_LEVEL = 5;

export const TOWN_TILE_SIZE = 72;
export const TOWN_WORLD_MIN_X = TOWN_MIN_GX * TOWN_TILE_SIZE; // -72
export const TOWN_WORLD_MIN_Y = TOWN_MIN_GY * TOWN_TILE_SIZE; // -72
export const TOWN_WORLD_W = TOWN_COLS * TOWN_TILE_SIZE; // 1296
export const TOWN_WORLD_H = TOWN_ROWS * TOWN_TILE_SIZE; // 1008
export const TOWN_WORLD_CENTER_X = TOWN_WORLD_MIN_X + TOWN_WORLD_W / 2; // 576
export const TOWN_WORLD_CENTER_Y = TOWN_WORLD_MIN_Y + TOWN_WORLD_H / 2; // 432
export const TOWN_MIN_ZOOM = 0.22;
export const TOWN_MAX_ZOOM = 1.8;

// Monumental 2x2 Dungeon Portal at top-center north gate (7,0)..(8,1)
export const PORTAL_ORIGIN = {gx: 7, gy: 0} as const;

export interface UnlockedSectorBounds {
  minGx: number;
  maxGx: number;
  minGy: number;
  maxGy: number;
  cols: number;
  rows: number;
  label: string;
  nextMilestone: number | null;
}

export type BuildingType =
  | 'training_dojo'
  | 'data_scraper'
  | 'echo_harvester'
  | 'monster_kennel'
  | 'schema_foundry'
  | 'move_compiler'
  | 'overclock_spire'
  | 'relic_scraper'
  | 'depth_resonator'
  | 'theme_filter'
  | 'mainframe_colosseum'
  | 'aethal_archive'
  | 'echo_relay'
  | 'firewall_turret'
  | 'data_kiosk';

export interface ThemeRunPreset {
  id: string;
  name: string;
  types: [ElementType, ElementType, ElementType, ElementType];
  description: string;
}

export const THEME_RUN_PRESETS: ThemeRunPreset[] = [
  {
    id: 'elemental_surge',
    name: 'Elemental Surge',
    types: ['HEA', 'FLO', 'VOL', 'MIN'],
    description: 'Classic elemental clash of Heat, Flow, Volt & Mineral.',
  },
  {
    id: 'malware_breach',
    name: 'Malware Breach',
    types: ['DAT', 'GLI', 'FAB', 'VIR'],
    description: 'Cyber-breach raid of Data, Glitch, Fabricated & Virus.',
  },
  {
    id: 'astral_occult',
    name: 'Astral Occult',
    types: ['OCC', 'APP', 'WRD', 'ORI'],
    description: 'Mystic convergence of Occult, Apparition, Ward & Origin.',
  },
  {
    id: 'bio_construct',
    name: 'Bio-Construct',
    types: ['BIO', 'MIN', 'FAB', 'FLO'],
    description: 'Living biome of Bio, Mineral, Fabricated & Flow.',
  },
];

export const DEFAULT_THEME_RUN_TYPES: ElementType[] = [
  'HEA',
  'FLO',
  'VOL',
  'MIN',
];

export type RoadTileType = 'road' | 'conduit';

export type DecorTileType =
  | 'data_tree'
  | 'streetlamp'
  | 'crystal_fountain'
  | 'holo_banner'
  | 'bench_plaza'
  | 'pcb_plaza'
  | 'neon_archway'
  | 'aethal_monument';

export type TownBuilderTab = 'structures' | 'infra' | 'decor' | 'tools';

export interface PlacedBuilding {
  id: string;
  type: BuildingType;
  gx: number;
  gy: number;
  level: number;
}

export interface SavedMonster {
  uid: string;
  speciesId: number;
  type: ElementType;
  level: number;
  xp: number;
}

export interface CustomMoveLoadout {
  moves: [string, string, string | null, string | null, string | null];
  upgrades: [
    string | null,
    string | null,
    string | null,
    string | null,
    string | null,
  ];
}

export interface TownSaveState {
  version: 1;
  townGridVersion: 2;
  hasChosenStarter: boolean;
  starterSpeciesId?: number;
  bankedCodeEchoes: number;
  buildings: PlacedBuilding[];
  roads: Record<string, RoadTileType>;
  decor: Record<string, DecorTileType>;
  pendingDividendCE: number;
  activeOverclockTier: number;
  selectedDelveDepth: number;
  themeRunEnabled: boolean;
  themeRunTypes: ElementType[];
  kennelRoster: SavedMonster[];
  activeSquadIds: string[];
  encounteredGodIds: number[];
  discoveredSpeciesIds: number[];
  discoveredRelics: string[];
  customMoveLoadouts: Record<number, CustomMoveLoadout>;
  totalRuns: number;
  totalVictories: number;
  bestFloor?: number;
  controlConfig?: ControlConfig;
  // Cyber City Hub Upgrade optional fields (100% backward compatible!)
  assignedWorkers?: Record<string, string[]>;
  activeStreetEvents?: StreetEvent[];
  preloadedRelicId?: string | null;
  activePrototypeMod?: PrototypeModId | null;
  kioskDiscountItem?: KioskDiscountItem | null;
  colosseumTrialReady?: boolean;
  pendingCrateOrbs?: number;
  pendingCrateChips?: number;
}

export interface RoadTileDef {
  type: RoadTileType;
  name: string;
  shortName: string;
  cost: number;
  refund: number;
  color: string;
  accentColor: string;
  description: string;
}

export interface DecorTileDef {
  type: DecorTileType;
  name: string;
  shortName: string;
  spriteAssetId: string;
  width: number;
  height: number;
  roadPassable?: boolean;
  walkable?: boolean;
  speedBoost?: boolean;
  cost: number;
  refund: number;
  harmony: number;
  color: string;
  accentColor: string;
  description: string;
}

export const ROAD_ORDER: RoadTileType[] = ['road', 'conduit'];

export const ROAD_DEFS: Record<RoadTileType, RoadTileDef> = {
  road: {
    type: 'road',
    name: 'Circuit Road',
    shortName: 'Road',
    cost: 5,
    refund: 3,
    color: '#38bdf8',
    accentColor: '#f59e0b',
    description:
      'Auto-tiling cyber-cobblestone road. Links buildings to the Portal (+10% efficiency) and guides wandering PNGMons.',
  },
  conduit: {
    type: 'conduit',
    name: 'Power Conduit',
    shortName: 'Conduit',
    cost: 12,
    refund: 6,
    color: '#22d3ee',
    accentColor: '#67e8f9',
    description:
      'Auto-tiling electric PCB power bus. Links buildings to the Portal AND bridges Adjacency Synergies across distance!',
  },
};

export const DECOR_ORDER: DecorTileType[] = [
  'data_tree',
  'streetlamp',
  'crystal_fountain',
  'holo_banner',
  'bench_plaza',
  'pcb_plaza',
  'neon_archway',
  'aethal_monument',
];

export const DECOR_DEFS: Record<DecorTileType, DecorTileDef> = {
  data_tree: {
    type: 'data_tree',
    name: 'Data-Cherry Bonsai',
    shortName: 'Bonsai',
    spriteAssetId: 'decor_data_tree',
    width: 1,
    height: 1,
    cost: 15,
    refund: 8,
    harmony: 10,
    color: '#e879f9',
    accentColor: '#22d3ee',
    description:
      'Glowing cyan/magenta fiber-optic bonsai shedding pixel cherry leaves (+10 Harmony).',
  },
  streetlamp: {
    type: 'streetlamp',
    name: 'Neon Streetlamp',
    shortName: 'Lamp',
    spriteAssetId: 'decor_streetlamp',
    width: 1,
    height: 1,
    cost: 10,
    refund: 5,
    harmony: 6,
    color: '#fde047',
    accentColor: '#22d3ee',
    description:
      'Tall cyber-lamp casting a pulsing radial cyan/amber light pool onto adjacent PCB tiles (+6 Harmony).',
  },
  crystal_fountain: {
    type: 'crystal_fountain',
    name: 'Data Fountain',
    shortName: 'Fountain',
    spriteAssetId: 'decor_crystal_fountain',
    width: 1,
    height: 1,
    cost: 35,
    refund: 18,
    harmony: 22,
    color: '#22d3ee',
    accentColor: '#e879f9',
    description:
      'Cascading cyan/magenta light-water fountain with animated ripples & rising sparkles (+22 Harmony).',
  },
  holo_banner: {
    type: 'holo_banner',
    name: 'Holo-Banner',
    shortName: 'Banner',
    spriteAssetId: 'decor_holo_banner',
    width: 1,
    height: 1,
    cost: 20,
    refund: 10,
    harmony: 12,
    color: '#e879f9',
    accentColor: '#22d3ee',
    description:
      'Floating digital pennant pulsing with oscillating glow and flickering elemental runes (+12 Harmony).',
  },
  bench_plaza: {
    type: 'bench_plaza',
    name: 'Cyber-Bench Plaza',
    shortName: 'Bench',
    spriteAssetId: 'decor_bench_plaza',
    width: 1,
    height: 1,
    walkable: true,
    cost: 12,
    refund: 6,
    harmony: 8,
    color: '#38bdf8',
    accentColor: '#facc15',
    description:
      'Illuminated circuit-plaza bench where roaming PNGMons rest and Packet Drop Crates can land (+8 Harmony).',
  },
  pcb_plaza: {
    type: 'pcb_plaza',
    name: 'PCB Plaza Tile',
    shortName: 'PCB Pad',
    spriteAssetId: 'decor_pcb_plaza',
    width: 1,
    height: 1,
    walkable: true,
    speedBoost: true,
    cost: 8,
    refund: 4,
    harmony: 6,
    color: '#22d3ee',
    accentColor: '#facc15',
    description:
      'Walkable glowing circuit-tile walkway boosting PNGMon roaming speed & accepting Packet Drop Crates (+6 Harmony).',
  },
  neon_archway: {
    type: 'neon_archway',
    name: 'Neon Archway',
    shortName: 'Archway',
    spriteAssetId: 'decor_neon_archway',
    width: 1,
    height: 2,
    roadPassable: true,
    walkable: true,
    cost: 30,
    refund: 15,
    harmony: 18,
    color: '#e879f9',
    accentColor: '#22d3ee',
    description:
      '1×2 road-spanning holographic gate placeable directly OVER Roads & Conduits! Roaming PNGMons glide cleanly underneath (+18 Harmony).',
  },
  aethal_monument: {
    type: 'aethal_monument',
    name: 'Aethal-Prime Monument',
    shortName: 'Monument',
    spriteAssetId: 'decor_aethal_monument',
    width: 2,
    height: 2,
    cost: 90,
    refund: 45,
    harmony: 45,
    color: '#facc15',
    accentColor: '#22d3ee',
    description:
      'Grand 2×2 centerpiece plaza statue projecting an animated rotating cyan/gold Aethal-Prime wireframe hologram (+45 Harmony).',
  },
};

export interface TownSynergyInfo {
  id:
    | 'squad_conditioning'
    | 'data_mining_hub'
    | 'tactical_armory'
    | 'direct_voltage_tap'
    | 'apex_sparring_ring'
    | 'deep_data_sweep'
    | 'abyssal_conduit'
    | 'targeted_capture_net'
    | 'genesis_archive'
    | 'champion_circuit';
  name: string;
  effectText: string;
  nodeA: BuildingType | 'portal';
  nodeB: BuildingType | 'portal';
  color: string;
  viaConduit: boolean;
}

export const TOTAL_TOWN_SYNERGIES = 10;

export interface TownProsperityRank {
  rank: number;
  title: string;
  minScore: number;
  nextScore: number | null;
  color: string;
}

export const TOWN_PROSPERITY_RANKS: TownProsperityRank[] = [
  {
    rank: 1,
    title: 'Circuit Outpost',
    minScore: 0,
    nextScore: 80,
    color: '#94a3b8',
  },
  {
    rank: 2,
    title: 'Silicon Hamlet',
    minScore: 80,
    nextScore: 200,
    color: '#34d399',
  },
  {
    rank: 3,
    title: 'Cobalt Ward',
    minScore: 200,
    nextScore: 360,
    color: '#38bdf8',
  },
  {
    rank: 4,
    title: 'Neon District',
    minScore: 360,
    nextScore: 560,
    color: '#e879f9',
  },
  {
    rank: 5,
    title: 'Mainframe City',
    minScore: 560,
    nextScore: 800,
    color: '#facc15',
  },
  {
    rank: 6,
    title: 'Apex Metropolis',
    minScore: 800,
    nextScore: null,
    color: '#fb923c',
  },
];

export interface TownMetrics {
  connectedRoadKeys: Set<string>;
  connectedConduitKeys: Set<string>;
  roadFlowParent: Map<string, {gx: number; gy: number}>;
  connectedBuildingIds: Set<string>;
  connectedBuildingTypes: Set<BuildingType>;
  activeSynergies: TownSynergyInfo[];
  harmonyScore: number;
  borderingDecorCount: number;
  borderingDecorByBuilding: Record<string, number>;
  totalBuildingLevels: number;
  prosperityScore: number;
  prosperityRank: TownProsperityRank;
  estimatedDividendCE: number;
  unlockedBounds: UnlockedSectorBounds;
}

export interface TownBonuses {
  dojoLevel: number;
  statBonusPct: number;
  statMult: number;
  scraperLevel: number;
  xpBonusPct: number;
  xpMult: number;
  harvesterLevel: number;
  ceBonusPct: number;
  ceMult: number;
  kennelLevel: number;
  recruitBonusPct: number;
  foundryLevel: number;
  startingOrbs: number;
  startingChips: number;
  chipAtkBonusPct: number;
  compilerLevel: number;
  maxMoveUpgrades: number;
  moveMasteryBonus: number;
  overclockSpireLevel: number;
  activeOverclockTier: number;
  overclockEnemyStatPct: number;
  overclockEnemyStatMult: number;
  overclockXpBonusPct: number;
  overclockCeBonusPct: number;
  // New Expansion Structures (Relic Scraper, Depth Resonator, Sector Filter)
  relicScraperLevel: number;
  baseRelicSpawnChance: number;
  baseRelicSpawnChancePct: number;
  relicScraperBuildingBonusPct: number;
  relicScraperLinkedBonusPct: number;
  relicScraperSynergyBonusPct: number;
  depthResonatorLevel: number;
  maxUnlockedDepth: number;
  selectedDelveDepth: number;
  deepFloorCeBonusPct: number;
  themeFilterLevel: number;
  themeRunActive: boolean;
  themeRunTypes: ElementType[];
  themeXpBonusPct: number;
  themeCeBonusPct: number;
  themeRecruitBonusPct: number;
  // 5 New Cyber City Buildings
  colosseumLevel: number;
  aethalArchiveLevel: number;
  aethalArchiveBonusPct: number;
  echoRelayLevel: number;
  echoRelayCePerFloor: number;
  firewallTurretLevel: number;
  firewallTurretShieldPct: number;
  dataKioskLevel: number;
  // City-Builder Synergy & Connectivity bonuses
  critChanceBonusPct: number;
  connectedCount: number;
  activeSynergyCount: number;
  prosperityRank: TownProsperityRank;
  harmonyScore: number;
}

export interface BuildingDefinition {
  type: BuildingType;
  name: string;
  shortName: string;
  spriteAssetId: string;
  width: number;
  height: number;
  preferredTypes: [ElementType, ElementType];
  workerSlots: number;
  color: string;
  accentColor: string;
  badgeClass: string;
  costs: [number, number, number, number, number]; // Lv1..Lv5
  description: string;
  bonusForLevel: (level: number) => string;
}

export const BUILDING_ORDER: BuildingType[] = [
  'training_dojo',
  'data_scraper',
  'echo_harvester',
  'monster_kennel',
  'schema_foundry',
  'move_compiler',
  'overclock_spire',
  'relic_scraper',
  'depth_resonator',
  'theme_filter',
  'mainframe_colosseum',
  'aethal_archive',
  'echo_relay',
  'firewall_turret',
  'data_kiosk',
];

export const TOTAL_TOWN_BUILDINGS = BUILDING_ORDER.length;

export const BUILDING_DEFS: Record<BuildingType, BuildingDefinition> = {
  training_dojo: {
    type: 'training_dojo',
    name: 'Training Dojo',
    shortName: 'Dojo',
    spriteAssetId: 'building_training_dojo',
    width: 2,
    height: 2,
    preferredTypes: ['MIN', 'FAB'],
    workerSlots: 2,
    color: '#fb923c',
    accentColor: '#facc15',
    badgeClass: 'border-orange-400/70 text-orange-300 bg-orange-500/15',
    costs: [180, 360, 630, 960, 1380],
    description:
      'Hardens your active squad with cyber-martial drills across all 6 stats before every run.',
    bonusForLevel: (lvl) =>
      lvl <= 0
        ? '+0% All 6 Stats'
        : `+${lvl * 10}% All 6 Stats (HP/STR/DEF/INT/WIL/SPD)`,
  },
  data_scraper: {
    type: 'data_scraper',
    name: 'Data Scraper Tower',
    shortName: 'Scraper',
    spriteAssetId: 'building_data_scraper',
    width: 2,
    height: 2,
    preferredTypes: ['DAT', 'APP'],
    workerSlots: 2,
    color: '#38bdf8',
    accentColor: '#22d3ee',
    badgeClass: 'border-sky-400/70 text-sky-300 bg-sky-500/15',
    costs: [150, 315, 555, 870, 1260],
    description:
      'Extracts extra combat telemetry from defeated wild PNGMons.',
    bonusForLevel: (lvl) =>
      lvl <= 0 ? '+0% XP Gain' : `+${lvl * 15}% Monster XP Gain`,
  },
  echo_harvester: {
    type: 'echo_harvester',
    name: 'Echo Harvester',
    shortName: 'Harvester',
    spriteAssetId: 'building_echo_harvester',
    width: 2,
    height: 2,
    preferredTypes: ['BIO', 'FLO'],
    workerSlots: 2,
    color: '#facc15',
    accentColor: '#fde047',
    badgeClass: 'border-amber-400/70 text-amber-300 bg-amber-500/15',
    costs: [135, 285, 510, 810, 1170],
    description:
      'Refines stray dungeon fragments into pure banked Code Echoes and collects your Post-Run Town Dividend.',
    bonusForLevel: (lvl) =>
      lvl <= 0 ? '+0% Code Echoes' : `+${lvl * 20}% Code Echo Drops`,
  },
  monster_kennel: {
    type: 'monster_kennel',
    name: 'Monster Kennel',
    shortName: 'Kennel',
    spriteAssetId: 'building_monster_kennel',
    width: 2,
    height: 2,
    preferredTypes: ['BIO', 'HEA'],
    workerSlots: 2,
    color: '#34d399',
    accentColor: '#a3e635',
    badgeClass: 'border-emerald-400/70 text-emerald-300 bg-emerald-500/15',
    costs: [150, 330, 570, 900, 1320],
    description: `Tracks permanently unlocked playable PNGMons (up to ${RECRUITABLE_SPECIES_COUNT}) & boosts recruit chance (+2%/Lv, +10% Linked). Lv.1–3: Swap Starter (1 Starting Slot) · Lv.4: Unlocks 2nd Starting Party Slot · Lv.5: Unlocks 3rd Starting Party Slot.`,
    bonusForLevel: (lvl) => {
      if (lvl <= 0) {
        return 'Lv.1–3: Swap Starter + +2% Recruit/Lv (1 Starting Slot) · Lv.4: Slot 2 · Lv.5: Slot 3';
      }
      if (lvl < 4) {
        return `Swap Starter + +${lvl * 2}% Recruit (1 Starting Slot · Slot 2 at Lv.4)`;
      }
      if (lvl === 4) {
        return `Unlocks 2nd Starting Party Slot (+8% Recruit · Slot 3 at Lv.5)`;
      }
      return `Unlocks 3rd Starting Party Slot (+10% Recruit · Full 3-Slot Squad)`;
    },
  },
  schema_foundry: {
    type: 'schema_foundry',
    name: 'Schema Foundry',
    shortName: 'Foundry',
    spriteAssetId: 'building_schema_foundry',
    width: 2,
    height: 2,
    preferredTypes: ['HEA', 'FAB'],
    workerSlots: 2,
    color: '#e879f9',
    accentColor: '#c084fc',
    badgeClass: 'border-fuchsia-400/70 text-fuchsia-300 bg-fuchsia-500/15',
    costs: [195, 390, 660, 1020, 1500],
    description:
      'Forges Healing Orbs & Attack Boost Chips into your Bag at run start (0 starting Orbs at Lv.0).',
    bonusForLevel: (lvl) => {
      if (lvl <= 0) return '0 Orbs, 0 Chips · Build Lv.1+ to stock Bag Orbs & ATK Chips';
      const {orbs, chips, chipAtkPct} = getFoundryLoadout(lvl);
      return `${orbs} Orb${orbs > 1 ? 's' : ''}, ${chips} Chip${chips > 1 ? 's' : ''} (+${chipAtkPct}% ATK)`;
    },
  },
  move_compiler: {
    type: 'move_compiler',
    name: 'Move Compiler',
    shortName: 'Compiler',
    spriteAssetId: 'building_move_compiler',
    width: 2,
    height: 2,
    preferredTypes: ['OCC', 'DAT'],
    workerSlots: 2,
    color: '#22d3ee',
    accentColor: '#e879f9',
    badgeClass: 'border-cyan-400/70 text-cyan-200 bg-cyan-500/15',
    costs: [165, 345, 600, 930, 1350],
    description:
      'Programs Lv.1 Starting Heal Skills (Player: 1T CD | Enemies: 4T CD), optional Level-Up auto-learn presets, and permanent starting upgrade stacks (Lv.2-5).',
    bonusForLevel: (lvl) => {
      if (lvl <= 0) return 'Unlocks 5-Slot Move Plans';
      const {maxUpgrades, masteryPct} = getMoveCompilerBonuses(lvl);
      if (maxUpgrades === 0) return '5-Slot Move Plans';
      if (masteryPct > 0) {
        return `5-Slot Plans + ${maxUpgrades} Start Upgrades + ${masteryPct}% Mastery`;
      }
      return `5-Slot Plans + ${maxUpgrades} Start Upgrade${maxUpgrades > 1 ? 's' : ''}`;
    },
  },
  overclock_spire: {
    type: 'overclock_spire',
    name: 'Overclock Spire',
    shortName: 'Overclock',
    spriteAssetId: 'building_overclock_spire',
    width: 2,
    height: 2,
    preferredTypes: ['VOL', 'DAT'],
    workerSlots: 2,
    color: '#f43f5e',
    accentColor: '#f59e0b',
    badgeClass: 'border-rose-400/75 text-rose-300 bg-rose-500/15',
    costs: [210, 420, 720, 1110, 1620],
    description:
      'Overvolts dungeon foes & bosses (+2 Lv & +20% all stats per tier above your Starter) for massive +35% XP and +40% Code Echo rewards. Freely dial active tier 0..Lv.',
    bonusForLevel: (lvl) =>
      lvl <= 0
        ? '+2 Lv & +20% Foes | +35% XP | +40% CE / Tier'
        : `Up to T${lvl}: +${lvl * 2} Lv & +${lvl * 20}% Foes | +${lvl * 35}% XP | +${lvl * 40}% CE`,
  },
  relic_scraper: {
    type: 'relic_scraper',
    name: 'Relic Scraper',
    shortName: 'Relics',
    spriteAssetId: 'building_relic_scraper',
    width: 2,
    height: 2,
    preferredTypes: ['MIN', 'OCC'],
    workerSlots: 2,
    color: '#10b981',
    accentColor: '#facc15',
    badgeClass: 'border-emerald-400/75 text-emerald-200 bg-emerald-500/15',
    costs: [175, 350, 610, 940, 1360],
    description:
      'Boosts base per-floor Cyber Data Chest odds (+8%/Lv, +10% Linked Efficiency, strictly capped at 75% max — never guarantees every floor). Each dry floor adds +20%.',
    bonusForLevel: (lvl) => {
      const basePct = Math.round(BASE_RELIC_SPAWN_CHANCE * 100);
      const stepPct = Math.round(RELIC_SCRAPER_BONUS_PER_LEVEL * 100);
      const capPct = Math.round(MAX_BASE_RELIC_SPAWN_CHANCE * 100);
      if (lvl <= 0) {
        return `Base Relic Odds: ${basePct}% (max ${capPct}% cap)`;
      }
      const nextPct = Math.min(capPct, basePct + lvl * stepPct);
      return `Base Relic Odds: ${nextPct}% (+${lvl * stepPct}%, max ${capPct}% cap)`;
    },
  },
  depth_resonator: {
    type: 'depth_resonator',
    name: 'Depth Resonator',
    shortName: 'Depth',
    spriteAssetId: 'building_depth_resonator',
    width: 2,
    height: 2,
    preferredTypes: ['APP', 'ORI'],
    workerSlots: 2,
    color: '#6366f1',
    accentColor: '#38bdf8',
    badgeClass: 'border-indigo-400/75 text-indigo-200 bg-indigo-500/15',
    costs: [275, 550, 940, 1430, 2060],
    description: DEPTH_RESONATOR_DESCRIPTION,
    bonusForLevel: (lvl) => {
      const cap = getMaxUnlockedDepth(lvl);
      if (lvl <= 0) {
        return `Base Max Depth: ${BASE_MAX_FLOOR}F (Lv.1 unlocks any depth up to 50F)`;
      }
      if (cap >= GOD_GAUNTLET_FLOOR) {
        return `Max Depth: ${cap}F (★ F100: God Boss Gauntlet!)`;
      }
      return `Max Depth: ${cap}F (Choose any floor ${MIN_DELVE_DEPTH}–${cap}F)`;
    },
  },
  theme_filter: {
    type: 'theme_filter',
    name: 'Sector Filter',
    shortName: 'Filter',
    spriteAssetId: 'building_theme_filter',
    width: 2,
    height: 2,
    preferredTypes: ['WRD', 'GLI'],
    workerSlots: 2,
    color: '#c084fc',
    accentColor: '#38bdf8',
    badgeClass: 'border-purple-400/75 text-purple-200 bg-purple-500/15',
    costs: [190, 380, 650, 990, 1440],
    description:
      'Tunes dungeon spawns to 4-Type Theme Runs (4 curated presets or custom 13-type picker) with scaling CE, XP (+6%/Lv) & Recruit (+1%/Lv) bonuses.',
    bonusForLevel: (lvl) =>
      lvl <= 0
        ? 'Unlocks 4-Type Theme Runs'
        : `Theme Run: +${lvl * 6}% CE & XP · +${lvl * 1}% Recruit`,
  },
  mainframe_colosseum: {
    type: 'mainframe_colosseum',
    name: 'Mainframe Colosseum',
    shortName: 'Colosseum',
    spriteAssetId: 'building_mainframe_colosseum',
    width: 3,
    height: 2,
    preferredTypes: ['VOL', 'VIR'],
    workerSlots: 3,
    color: '#22d3ee',
    accentColor: '#e879f9',
    badgeClass: 'border-cyan-400/80 text-cyan-200 bg-cyan-500/15',
    costs: [240, 480, 820, 1240, 1800],
    description:
      'Grand 3×2 cyber-arena landmark. Unlocks 1 Post-Run Alpha Trial per delve return for bonus CE + guaranteed Relic discovery, and hosts up to 3 sparring PNGMon workers outside!',
    bonusForLevel: (lvl) =>
      lvl <= 0
        ? 'Unlocks Post-Run Alpha Trial + 3 Sparring Slots'
        : `Alpha Trial Lv.${lvl} (+${lvl * 2}% Party Crit · +${lvl * 18} Base Trial CE)`,
  },
  aethal_archive: {
    type: 'aethal_archive',
    name: 'Aethal-Prime Archive',
    shortName: 'Archive',
    spriteAssetId: 'building_aethal_archive',
    width: 3,
    height: 2,
    preferredTypes: ['DAT', 'ORI'],
    workerSlots: 2,
    color: '#eab308',
    accentColor: '#22d3ee',
    badgeClass: 'border-amber-400/80 text-amber-200 bg-amber-500/15',
    costs: [230, 460, 780, 1180, 1700],
    description:
      'Glowing 3×2 cyan-and-gold cathedral spire. Quick-launches Monster Codex, Relic Codex & World Genesis Lore, AND boosts Relic chest drop rate by +5%/Lv (75% cap).',
    bonusForLevel: (lvl) =>
      lvl <= 0
        ? '+5% Relic Drop / Lv + Quick Codex & Lore Access'
        : `+${lvl * 5}% Relic Drop Rate (75% cap) + Instant Codex & World Genesis`,
  },
  echo_relay: {
    type: 'echo_relay',
    name: 'Echo Relay Tower',
    shortName: 'Relay',
    spriteAssetId: 'building_echo_relay',
    width: 1,
    height: 2,
    preferredTypes: ['VOL', 'APP'],
    workerSlots: 2,
    color: '#e879f9',
    accentColor: '#22d3ee',
    badgeClass: 'border-fuchsia-400/80 text-fuchsia-200 bg-fuchsia-500/15',
    costs: [120, 250, 440, 700, 1020],
    description:
      'Sleek 1×2 vertical neon antenna array that fits narrow gaps and broadcasts +8 passive CE per dungeon floor cleared per level!',
    bonusForLevel: (lvl) =>
      lvl <= 0
        ? '+8 CE / Floor Cleared per Lv'
        : `+${lvl * 8} Passive CE per Floor Cleared`,
  },
  firewall_turret: {
    type: 'firewall_turret',
    name: 'Firewall Turret',
    shortName: 'Turret',
    spriteAssetId: 'building_firewall_turret',
    width: 1,
    height: 1,
    preferredTypes: ['WRD', 'VOL'],
    workerSlots: 1,
    color: '#22d3ee',
    accentColor: '#fbbf24',
    badgeClass: 'border-cyan-400/80 text-cyan-200 bg-cyan-500/15',
    costs: [110, 230, 410, 650, 960],
    description:
      'Compact 1×1 defense pylon. Auto-zaps nearby Glitch Pest Outbreaks on the city map with cyan laser pulses AND grants starting floor barrier shield when linked to the Portal!',
    bonusForLevel: (lvl) =>
      lvl <= 0
        ? 'Auto-Zaps Glitch Pests + +10% Starting Barrier (Linked)'
        : `Auto-Zaps Glitch Pests (5-tile) + +${7 + lvl * 3}% Floor Barrier (Linked)`,
  },
  data_kiosk: {
    type: 'data_kiosk',
    name: 'Data Kiosk',
    shortName: 'Kiosk',
    spriteAssetId: 'building_data_kiosk',
    width: 1,
    height: 1,
    preferredTypes: ['FLO', 'FAB'],
    workerSlots: 1,
    color: '#38bdf8',
    accentColor: '#e879f9',
    badgeClass: 'border-sky-400/80 text-sky-200 bg-sky-500/15',
    costs: [100, 210, 380, 610, 900],
    description:
      'Miniature 1×1 street-side cyber-stall offering 1 discounted pre-run Healing Orb or Attack Boost Chip stocked into your next delve Bag!',
    bonusForLevel: (lvl) =>
      lvl <= 0
        ? '1 Discounted Pre-Run Bag Consumable / Cycle'
        : `1 Discounted Orb/Chip (-${Math.min(20, (lvl - 1) * 4)} CE extra off · Lv.${lvl})`,
  },
};

export function tileKey(gx: number, gy: number): string {
  return `${gx},${gy}`;
}

export function getBuildingFootprint(type: BuildingType): {
  w: number;
  h: number;
} {
  const def = BUILDING_DEFS[type];
  return {w: def?.width ?? 2, h: def?.height ?? 2};
}

export function getDecorFootprint(type: DecorTileType): {
  w: number;
  h: number;
} {
  const def = DECOR_DEFS[type];
  return {w: def?.width ?? 1, h: def?.height ?? 1};
}

export function isPortalTile(gx: number, gy: number): boolean {
  return (
    gx >= PORTAL_ORIGIN.gx &&
    gx < PORTAL_ORIGIN.gx + BUILDING_FOOTPRINT &&
    gy >= PORTAL_ORIGIN.gy &&
    gy < PORTAL_ORIGIN.gy + BUILDING_FOOTPRINT
  );
}

/**
 * Computes progressive motherboard sector bounds based on `bestFloor`:
 * - 0F–24F:  12x10 (gx 2..13, gy 0..9)
 * - 25F–49F: 14x12 (gx 1..14, gy 0..11)
 * - 50F–74F: 16x12 (gx 0..15, gy 0..11) — matches existing townGridVersion: 2 seamlessly
 * - 75F+:    18x14 (gx -1..16, gy -1..12) — full motherboard reclaimed
 * Backward-Compatibility Safety: expands effective bounds to encompass any already-placed
 * building, road, or decor in `save` so ZERO saved structures are ever deleted or stranded!
 */
export function getUnlockedSectorBounds(
  save?: Pick<TownSaveState, 'bestFloor' | 'buildings' | 'roads' | 'decor'> | null,
): UnlockedSectorBounds {
  const best = Math.max(0, Math.floor(save?.bestFloor ?? 0));
  let minGx = 2;
  let maxGx = 13;
  let minGy = 0;
  let maxGy = 9;
  let label = '12×10';
  let nextMilestone: number | null = 25;

  if (best >= 75) {
    minGx = TOWN_MIN_GX;
    maxGx = TOWN_MAX_GX;
    minGy = TOWN_MIN_GY;
    maxGy = TOWN_MAX_GY;
    label = '18×14';
    nextMilestone = null;
  } else if (best >= 50) {
    minGx = 0;
    maxGx = 15;
    minGy = 0;
    maxGy = 11;
    label = '16×12';
    nextMilestone = 75;
  } else if (best >= 25) {
    minGx = 1;
    maxGx = 14;
    minGy = 0;
    maxGy = 11;
    label = '14×12';
    nextMilestone = 50;
  }

  // Auto-preserve any already-placed buildings, roads, or decor from legacy saves
  if (save) {
    for (const b of save.buildings ?? []) {
      const fp = getBuildingFootprint(b.type);
      minGx = Math.max(TOWN_MIN_GX, Math.min(minGx, b.gx));
      maxGx = Math.min(TOWN_MAX_GX, Math.max(maxGx, b.gx + fp.w - 1));
      minGy = Math.max(TOWN_MIN_GY, Math.min(minGy, b.gy));
      maxGy = Math.min(TOWN_MAX_GY, Math.max(maxGy, b.gy + fp.h - 1));
    }
    for (const k of Object.keys(save.roads ?? {})) {
      const [gx, gy] = k.split(',').map(Number);
      if (!Number.isFinite(gx) || !Number.isFinite(gy)) continue;
      minGx = Math.max(TOWN_MIN_GX, Math.min(minGx, gx));
      maxGx = Math.min(TOWN_MAX_GX, Math.max(maxGx, gx));
      minGy = Math.max(TOWN_MIN_GY, Math.min(minGy, gy));
      maxGy = Math.min(TOWN_MAX_GY, Math.max(maxGy, gy));
    }
    for (const [k, dType] of Object.entries(save.decor ?? {})) {
      const [gx, gy] = k.split(',').map(Number);
      if (!Number.isFinite(gx) || !Number.isFinite(gy)) continue;
      const fp = getDecorFootprint(dType);
      minGx = Math.max(TOWN_MIN_GX, Math.min(minGx, gx));
      maxGx = Math.min(TOWN_MAX_GX, Math.max(maxGx, gx + fp.w - 1));
      minGy = Math.max(TOWN_MIN_GY, Math.min(minGy, gy));
      maxGy = Math.min(TOWN_MAX_GY, Math.max(maxGy, gy + fp.h - 1));
    }
  }

  const cols = maxGx - minGx + 1;
  const rows = maxGy - minGy + 1;
  return {
    minGx,
    maxGx,
    minGy,
    maxGy,
    cols,
    rows,
    label: `${cols}×${rows}`,
    nextMilestone,
  };
}

export function isTileUnlocked(
  gx: number,
  gy: number,
  bounds: UnlockedSectorBounds,
): boolean {
  return (
    gx >= bounds.minGx &&
    gx <= bounds.maxGx &&
    gy >= bounds.minGy &&
    gy <= bounds.maxGy
  );
}

export function getDecorAtTile(
  decor: Record<string, DecorTileType> | undefined,
  gx: number,
  gy: number,
): {originGx: number; originGy: number; key: string; type: DecorTileType} | null {
  if (!decor) return null;
  for (const [k, type] of Object.entries(decor)) {
    const [ox, oy] = k.split(',').map(Number);
    if (!Number.isFinite(ox) || !Number.isFinite(oy)) continue;
    const fp = getDecorFootprint(type);
    if (gx >= ox && gx < ox + fp.w && gy >= oy && gy < oy + fp.h) {
      return {originGx: ox, originGy: oy, key: k, type};
    }
  }
  return null;
}

export function canPlaceDecorAt(
  save: TownSaveState,
  type: DecorTileType,
  gx: number,
  gy: number,
  bounds?: UnlockedSectorBounds,
): boolean {
  const b = bounds ?? getUnlockedSectorBounds(save);
  const def = DECOR_DEFS[type];
  const fp = {w: def.width, h: def.height};
  const roads = save.roads ?? {};
  for (let dy = 0; dy < fp.h; dy++) {
    for (let dx = 0; dx < fp.w; dx++) {
      const tx = gx + dx;
      const ty = gy + dy;
      if (!isTileUnlocked(tx, ty, b)) return false;
      if (isPortalTile(tx, ty)) return false;
      if (getBuildingAtTile(save.buildings, tx, ty)) return false;
      const existingDecor = getDecorAtTile(save.decor, tx, ty);
      if (existingDecor && existingDecor.key !== tileKey(gx, gy)) return false;
      if (!def.roadPassable && roads[tileKey(tx, ty)]) return false;
    }
  }
  return true;
}

export function getAllAssignedWorkerUids(
  save: TownSaveState,
  excludeBuildingId?: string,
): Set<string> {
  const set = new Set<string>();
  for (const [bldId, uids] of Object.entries(save.assignedWorkers ?? {})) {
    if (excludeBuildingId && bldId === excludeBuildingId) continue;
    for (const uid of uids ?? []) {
      set.add(uid);
    }
  }
  return set;
}

export function getBuildingWorkerStats(
  save: TownSaveState,
  buildingId: string,
  buildingType: BuildingType,
): {
  assignedUids: string[];
  speciesIds: number[];
  matchingCount: number;
  affinityBonusPct: number;
  maxSlots: number;
  preferredTypes: [ElementType, ElementType];
} {
  const def = BUILDING_DEFS[buildingType];
  const rawUids = (save.assignedWorkers?.[buildingId] ?? []).slice(
    0,
    def.workerSlots,
  );
  const rosterByUid = new Map(save.kennelRoster.map((m) => [m.uid, m]));
  const activeSet = new Set(save.activeSquadIds);
  const assignedUids: string[] = [];
  const speciesIds: number[] = [];
  let matchingCount = 0;

  for (const uid of rawUids) {
    if (activeSet.has(uid)) continue;
    const mon = rosterByUid.get(uid);
    if (!mon || isUntameableSpecies(mon.speciesId)) continue;
    assignedUids.push(uid);
    speciesIds.push(mon.speciesId);
    const sp = getSpecies(mon.speciesId);
    if (sp.types.some((t) => def.preferredTypes.includes(t))) {
      matchingCount += 1;
    }
  }

  return {
    assignedUids,
    speciesIds,
    matchingCount,
    affinityBonusPct: matchingCount * 15,
    maxSlots: def.workerSlots,
    preferredTypes: def.preferredTypes,
  };
}

export function getEligibleBenchWorkers(
  save: TownSaveState,
  buildingId: string,
): SavedMonster[] {
  const activeSet = new Set(save.activeSquadIds);
  const assignedElsewhere = getAllAssignedWorkerUids(save, buildingId);
  return save.kennelRoster.filter(
    (m) =>
      !isUntameableSpecies(m.speciesId) &&
      !activeSet.has(m.uid) &&
      !assignedElsewhere.has(m.uid),
  );
}

export function buildStaffedWorkerVisuals(
  save: TownSaveState,
): StaffedWorkerVisual[] {
  const visuals: StaffedWorkerVisual[] = [];
  const rosterByUid = new Map(save.kennelRoster.map((m) => [m.uid, m]));
  const activeSet = new Set(save.activeSquadIds);

  for (const b of save.buildings) {
    const def = BUILDING_DEFS[b.type];
    const uids = (save.assignedWorkers?.[b.id] ?? []).slice(0, def.workerSlots);
    const valid = uids
      .filter((uid) => !activeSet.has(uid) && rosterByUid.has(uid))
      .map((uid) => rosterByUid.get(uid)!);
    if (valid.length === 0) continue;

    const total = valid.length;
    const baseY = (b.gy + def.height) * TOWN_TILE_SIZE + 14;
    const spanW = def.width * TOWN_TILE_SIZE;
    const leftX = b.gx * TOWN_TILE_SIZE;

    valid.forEach((mon, idx) => {
      const sp = getSpecies(mon.speciesId);
      const hasAffinity = sp.types.some((t) => def.preferredTypes.includes(t));
      const frac = (idx + 1) / (total + 1);
      const wx = leftX + spanW * frac;
      const wy =
        b.type === 'mainframe_colosseum' && idx === 2 ? baseY + 12 : baseY;
      const facing: 'left' | 'right' =
        b.type === 'mainframe_colosseum'
          ? idx === 0
            ? 'right'
            : 'left'
          : idx % 2 === 0
            ? 'right'
            : 'left';

      visuals.push({
        uid: mon.uid,
        speciesId: mon.speciesId,
        buildingId: b.id,
        buildingName: def.name,
        isColosseum: b.type === 'mainframe_colosseum',
        slotIndex: idx,
        totalInBuilding: total,
        hasAffinity,
        wx,
        wy,
        facing,
      });
    });
  }
  return visuals;
}

export function hitTestStaffedWorker(
  workers: StaffedWorkerVisual[],
  wx: number,
  wy: number,
): StaffedWorkerVisual | null {
  for (let i = workers.length - 1; i >= 0; i--) {
    const w = workers[i];
    if (Math.hypot(wx - w.wx, wy - (w.wy - 20)) <= TOWN_TILE_SIZE * 0.42) {
      return w;
    }
  }
  return null;
}

export function hitTestStreetEvent(
  events: StreetEvent[] | undefined,
  wx: number,
  wy: number,
): StreetEvent | null {
  if (!events?.length) return null;
  for (let i = events.length - 1; i >= 0; i--) {
    const ev = events[i];
    if (ev.resolved) continue;
    const cx = (ev.gx + 0.5) * TOWN_TILE_SIZE;
    const cy = (ev.gy + 0.42) * TOWN_TILE_SIZE;
    if (Math.hypot(wx - cx, wy - cy) <= TOWN_TILE_SIZE * 0.55) {
      return ev;
    }
  }
  return null;
}

/**
 * Spawns fresh post-run Street Events on valid Cyber City road & plaza tiles:
 * - 1 Glitch Pest Outbreak on a road tile
 * - 1 Packet Drop Crate on a bench_plaza / pcb_plaza tile (or road fallback)
 * - 1 Wandering Signal Trader (#60 Logic-Core) beside/on a road tile
 */
export function spawnPostRunStreetEvents(
  save: TownSaveState,
  includeSignalTrader = true,
): StreetEvent[] {
  const bounds = getUnlockedSectorBounds(save);
  const roads = save.roads ?? {};
  const decor = save.decor ?? {};
  const usedKeys = new Set<string>();
  const events: StreetEvent[] = [];

  const isFreeEventTile = (gx: number, gy: number): boolean => {
    const k = tileKey(gx, gy);
    if (usedKeys.has(k)) return false;
    if (!isTileUnlocked(gx, gy, bounds)) return false;
    if (isPortalTile(gx, gy)) return false;
    if (getBuildingAtTile(save.buildings, gx, gy)) return false;
    return true;
  };

  const roadTiles = Object.keys(roads)
    .map((k) => {
      const [gx, gy] = k.split(',').map(Number);
      return {gx, gy};
    })
    .filter((pt) => isFreeEventTile(pt.gx, pt.gy));

  const plazaTiles = Object.entries(decor)
    .filter(([, dType]) => dType === 'bench_plaza' || dType === 'pcb_plaza')
    .map(([k]) => {
      const [gx, gy] = k.split(',').map(Number);
      return {gx, gy};
    })
    .filter((pt) => isFreeEventTile(pt.gx, pt.gy));

  const fallbackTiles: Array<{gx: number; gy: number}> = [
    {gx: 6, gy: 3},
    {gx: 9, gy: 3},
    {gx: 7, gy: 4},
    {gx: 8, gy: 4},
    {gx: 5, gy: 3},
    {gx: 10, gy: 3},
  ].filter((pt) => isFreeEventTile(pt.gx, pt.gy));

  const pickTile = (
    preferred: Array<{gx: number; gy: number}>,
  ): {gx: number; gy: number} | null => {
    const avail = preferred.filter((pt) => !usedKeys.has(tileKey(pt.gx, pt.gy)));
    const pool =
      avail.length > 0
        ? avail
        : roadTiles.filter((pt) => !usedKeys.has(tileKey(pt.gx, pt.gy)));
    const finalPool =
      pool.length > 0
        ? pool
        : fallbackTiles.filter((pt) => !usedKeys.has(tileKey(pt.gx, pt.gy)));
    if (finalPool.length === 0) return null;
    const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
    usedKeys.add(tileKey(chosen.gx, chosen.gy));
    return chosen;
  };

  const bestFloor = Math.max(1, save.bestFloor ?? 1);
  const stamp = Date.now();

  // 1. Glitch Pest Outbreak on road tile
  const pestTile = pickTile(roadTiles);
  if (pestTile) {
    const rewardCe = Math.min(
      60,
      Math.max(25, Math.round(25 + bestFloor * 0.5 + Math.random() * 12)),
    );
    events.push({
      id: `evt_pest_${stamp}`,
      kind: 'glitch_pest',
      gx: pestTile.gx,
      gy: pestTile.gy,
      rewardCe,
      resolved: false,
    });
  }

  // 2. Packet Drop Crate on bench_plaza / pcb_plaza (or road fallback)
  const crateTile = pickTile(plazaTiles.length > 0 ? plazaTiles : roadTiles);
  if (crateTile) {
    events.push({
      id: `evt_crate_${stamp}`,
      kind: 'packet_drop',
      gx: crateTile.gx,
      gy: crateTile.gy,
      rewardCe: Math.min(55, 25 + Math.round(bestFloor * 0.4)),
      resolved: false,
    });
  }

  // 3. Wandering Signal Trader (#60 Logic-Core) beside/on road tile
  if (includeSignalTrader) {
    const traderTile = pickTile(roadTiles);
    if (traderTile) {
      const traderRelicIds = rollTraderRelicsFromDiscovered(
        save.discoveredRelics ?? [],
      );
      const traderPrototypeId =
        PROTOTYPE_MOD_ORDER[
          Math.floor(Math.random() * PROTOTYPE_MOD_ORDER.length)
        ];
      const traderCodexOffer = rollTraderCodexOffer({
        discoveredRelics: save.discoveredRelics ?? [],
        discoveredSpeciesIds: save.discoveredSpeciesIds ?? [],
        kennelSpeciesIds: (save.kennelRoster ?? []).map((m) => m.speciesId),
        bestFloor,
      });
      events.push({
        id: `evt_trader_${stamp}`,
        kind: 'signal_trader',
        gx: traderTile.gx,
        gy: traderTile.gy,
        resolved: false,
        traderRelicIds,
        traderPrototypeId,
        traderCodexOffer,
        traderRerollsUsed: 0,
        traderRelicPurchased: false,
        traderPrototypePurchased: false,
      });
    }
  }

  return events;
}

export function createStarterTownRoads(): Record<string, RoadTileType> {
  // Welcoming starter cyber-road plaza directly in front of the North Gate Dungeon Portal (7,0)..(8,1)
  return {
    '7,2': 'road',
    '8,2': 'road',
    '7,3': 'road',
    '8,3': 'road',
    '6,3': 'road',
    '9,3': 'road',
    '5,3': 'road',
    '10,3': 'road',
    '7,4': 'road',
    '8,4': 'road',
  };
}

/**
 * Strict Monster Kennel starting party slot cap:
 * - Lv. 0–3: 1 starting slot (Run Starter only; Kennel Lv. 1–3 lets you swap your Slot 1 Starter)
 * - Lv. 4:   2 starting slots (unlocks 2nd starting party member)
 * - Lv. 5+:  3 starting slots (unlocks 3rd starting party member)
 */
export function getMaxKennelStartingSlots(kennelLevel: number): number {
  if (kennelLevel >= 5) return 3;
  if (kennelLevel === 4) return 2;
  return 1;
}

export function getMoveCompilerBonuses(level: number): {
  maxUpgrades: number;
  masteryPct: number;
} {
  if (level <= 1) return {maxUpgrades: 0, masteryPct: 0};
  if (level === 2) return {maxUpgrades: 1, masteryPct: 0};
  if (level === 3) return {maxUpgrades: 2, masteryPct: 0};
  if (level === 4) return {maxUpgrades: 3, masteryPct: 0};
  return {maxUpgrades: 4, masteryPct: 10};
}

export const BASE_STARTING_HEALING_ORBS = 0;

export function getFoundryLoadout(level: number): {
  orbs: number;
  chips: number;
  chipAtkPct: number;
} {
  if (level <= 0) return {orbs: 0, chips: 0, chipAtkPct: 40};
  if (level === 1) return {orbs: 1, chips: 1, chipAtkPct: 40};
  if (level === 2) return {orbs: 2, chips: 1, chipAtkPct: 40};
  if (level === 3) return {orbs: 2, chips: 2, chipAtkPct: 40};
  if (level === 4) return {orbs: 3, chips: 2, chipAtkPct: 40};
  return {orbs: 3, chips: 3, chipAtkPct: 50};
}

export function getBuildingUpgradeCost(
  type: BuildingType,
  currentLevel: number,
): number | null {
  if (currentLevel >= MAX_BUILDING_LEVEL) return null;
  const idx = Math.max(0, Math.min(4, currentLevel));
  return BUILDING_DEFS[type].costs[idx];
}

// ============================================================================
// CITY BUILDER METRICS: ROAD NETWORK BFS, CONDUIT SYNERGIES & PROSPERITY
// ============================================================================

const ORTHO_DIRS = [
  {dx: 0, dy: -1},
  {dx: 1, dy: 0},
  {dx: 0, dy: 1},
  {dx: -1, dy: 0},
];

function getFootprintBorderTiles(
  originGx: number,
  originGy: number,
  w = BUILDING_FOOTPRINT,
  h = BUILDING_FOOTPRINT,
): Array<{gx: number; gy: number}> {
  const res: Array<{gx: number; gy: number}> = [];
  for (let dx = 0; dx < w; dx++) {
    res.push({gx: originGx + dx, gy: originGy - 1}); // North
    res.push({gx: originGx + dx, gy: originGy + h}); // South
  }
  for (let dy = 0; dy < h; dy++) {
    res.push({gx: originGx - 1, gy: originGy + dy}); // West
    res.push({gx: originGx + w, gy: originGy + dy}); // East
  }
  return res.filter(
    (t) =>
      t.gx >= TOWN_MIN_GX &&
      t.gx <= TOWN_MAX_GX &&
      t.gy >= TOWN_MIN_GY &&
      t.gy <= TOWN_MAX_GY,
  );
}

/**
 * Returns the minimum Chebyshev tile gap between two variable w x h footprints.
 * `0` = touching (edge or corner), `1` = separated by 1 tile (e.g. a road between them).
 */
function getFootprintTileGap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): number {
  const gapX = Math.max(0, bx - (ax + aw), ax - (bx + bw));
  const gapY = Math.max(0, by - (ay + ah), ay - (by + bh));
  return Math.max(gapX, gapY);
}

function areFootprintsLinkedByConduit(
  roads: Record<string, RoadTileType>,
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  const startSeeds = getFootprintBorderTiles(ax, ay, aw, ah).filter(
    (t) => roads[tileKey(t.gx, t.gy)] === 'conduit',
  );
  if (startSeeds.length === 0) return false;
  const targetKeys = new Set(
    getFootprintBorderTiles(bx, by, bw, bh)
      .filter((t) => roads[tileKey(t.gx, t.gy)] === 'conduit')
      .map((t) => tileKey(t.gx, t.gy)),
  );
  if (targetKeys.size === 0) return false;

  const visited = new Set<string>();
  const queue: Array<{gx: number; gy: number}> = [];
  for (const s of startSeeds) {
    const k = tileKey(s.gx, s.gy);
    if (targetKeys.has(k)) return true;
    visited.add(k);
    queue.push(s);
  }
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const d of ORTHO_DIRS) {
      const nx = cur.gx + d.dx;
      const ny = cur.gy + d.dy;
      const nk = tileKey(nx, ny);
      if (visited.has(nk)) continue;
      if (roads[nk] !== 'conduit') continue;
      if (targetKeys.has(nk)) return true;
      visited.add(nk);
      queue.push({gx: nx, gy: ny});
    }
  }
  return false;
}

export function getProsperityRankForScore(score: number): TownProsperityRank {
  let matched = TOWN_PROSPERITY_RANKS[0];
  for (const rank of TOWN_PROSPERITY_RANKS) {
    if (score >= rank.minScore) matched = rank;
  }
  return matched;
}

export function computeTownMetrics(save: TownSaveState): TownMetrics {
  const roads = save.roads ?? {};
  const decor = save.decor ?? {};
  const buildings = save.buildings ?? [];
  const unlockedBounds = getUnlockedSectorBounds(save);

  // 1. BFS from the 2x2 Dungeon Portal across all connected Roads & Power Conduits
  //    Also builds `roadFlowParent` so animated cyan/gold data pulses glide strictly toward the Portal!
  const connectedRoadKeys = new Set<string>();
  const connectedConduitKeys = new Set<string>();
  const roadFlowParent = new Map<string, {gx: number; gy: number}>();
  const portalBorders = getFootprintBorderTiles(
    PORTAL_ORIGIN.gx,
    PORTAL_ORIGIN.gy,
    BUILDING_FOOTPRINT,
    BUILDING_FOOTPRINT,
  );
  const queue: Array<{gx: number; gy: number}> = [];

  for (const t of portalBorders) {
    const k = tileKey(t.gx, t.gy);
    if (roads[k] && !connectedRoadKeys.has(k)) {
      connectedRoadKeys.add(k);
      if (roads[k] === 'conduit') connectedConduitKeys.add(k);
      // Point flow directly into the closest tile of the 2x2 Portal
      const targetGx = Math.max(
        PORTAL_ORIGIN.gx,
        Math.min(PORTAL_ORIGIN.gx + BUILDING_FOOTPRINT - 1, t.gx),
      );
      const targetGy = Math.max(
        PORTAL_ORIGIN.gy,
        Math.min(PORTAL_ORIGIN.gy + BUILDING_FOOTPRINT - 1, t.gy),
      );
      roadFlowParent.set(k, {gx: targetGx, gy: targetGy});
      queue.push(t);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const d of ORTHO_DIRS) {
      const nx = cur.gx + d.dx;
      const ny = cur.gy + d.dy;
      const nk = tileKey(nx, ny);
      if (connectedRoadKeys.has(nk)) continue;
      if (!roads[nk]) continue;
      connectedRoadKeys.add(nk);
      if (roads[nk] === 'conduit') connectedConduitKeys.add(nk);
      roadFlowParent.set(nk, {gx: cur.gx, gy: cur.gy});
      queue.push({gx: nx, gy: ny});
    }
  }

  // 2. Check which variable-footprint buildings touch the Portal Road Network (or Portal directly)
  const connectedBuildingIds = new Set<string>();
  const connectedBuildingTypes = new Set<BuildingType>();
  const borderingDecorByBuilding: Record<string, number> = {};
  const countedBorderingDecorKeys = new Set<string>();
  let totalBuildingLevels = 0;

  for (const b of buildings) {
    totalBuildingLevels += b.level;
    const fp = getBuildingFootprint(b.type);
    const borders = getFootprintBorderTiles(b.gx, b.gy, fp.w, fp.h);
    let linked = false;
    const nearDecorOrigins = new Set<string>();
    for (const t of borders) {
      const k = tileKey(t.gx, t.gy);
      if (connectedRoadKeys.has(k) || isPortalTile(t.gx, t.gy)) {
        linked = true;
      }
      const dHit = getDecorAtTile(decor, t.gx, t.gy);
      if (dHit) {
        nearDecorOrigins.add(dHit.key);
        countedBorderingDecorKeys.add(dHit.key);
      }
    }
    borderingDecorByBuilding[b.id] = nearDecorOrigins.size;
    if (linked) {
      connectedBuildingIds.add(b.id);
      connectedBuildingTypes.add(b.type);
    }
  }

  // 3. Evaluate all 10 Building-to-Building Adjacency / Conduit Synergies (variable w x h!)
  const byType = new Map<BuildingType, PlacedBuilding>(
    buildings.map((b) => [b.type, b]),
  );
  const activeSynergies: TownSynergyInfo[] = [];

  const checkPair = (
    id: TownSynergyInfo['id'],
    name: string,
    effectText: string,
    nodeA: BuildingType | 'portal',
    nodeB: BuildingType | 'portal',
    color: string,
  ) => {
    const rectA =
      nodeA === 'portal'
        ? {
            gx: PORTAL_ORIGIN.gx,
            gy: PORTAL_ORIGIN.gy,
            w: BUILDING_FOOTPRINT,
            h: BUILDING_FOOTPRINT,
          }
        : byType.get(nodeA)
          ? {
              gx: byType.get(nodeA)!.gx,
              gy: byType.get(nodeA)!.gy,
              ...getBuildingFootprint(nodeA),
            }
          : null;
    const rectB =
      nodeB === 'portal'
        ? {
            gx: PORTAL_ORIGIN.gx,
            gy: PORTAL_ORIGIN.gy,
            w: BUILDING_FOOTPRINT,
            h: BUILDING_FOOTPRINT,
          }
        : byType.get(nodeB)
          ? {
              gx: byType.get(nodeB)!.gx,
              gy: byType.get(nodeB)!.gy,
              ...getBuildingFootprint(nodeB),
            }
          : null;
    if (!rectA || !rectB) return;
    const gap = getFootprintTileGap(
      rectA.gx,
      rectA.gy,
      rectA.w,
      rectA.h,
      rectB.gx,
      rectB.gy,
      rectB.w,
      rectB.h,
    );
    if (gap <= 1) {
      activeSynergies.push({
        id,
        name,
        effectText,
        nodeA,
        nodeB,
        color,
        viaConduit: false,
      });
      return;
    }
    if (
      areFootprintsLinkedByConduit(
        roads,
        rectA.gx,
        rectA.gy,
        rectA.w,
        rectA.h,
        rectB.gx,
        rectB.gy,
        rectB.w,
        rectB.h,
      )
    ) {
      activeSynergies.push({
        id,
        name,
        effectText,
        nodeA,
        nodeB,
        color,
        viaConduit: true,
      });
    }
  };

  checkPair(
    'squad_conditioning',
    'Squad Conditioning',
    '+6% Starting 6-Stats',
    'training_dojo',
    'monster_kennel',
    '#34d399',
  );
  checkPair(
    'data_mining_hub',
    'Data Mining Hub',
    '+12% XP & +12% Code Echoes',
    'data_scraper',
    'echo_harvester',
    '#38bdf8',
  );
  checkPair(
    'tactical_armory',
    'Tactical Armory',
    '+1 Starting ATK Chip & +1 Heal Orb',
    'schema_foundry',
    'move_compiler',
    '#e879f9',
  );
  checkPair(
    'direct_voltage_tap',
    'Direct Voltage Tap',
    '+15% Overclock Code Echoes',
    'overclock_spire',
    'portal',
    '#facc15',
  );
  checkPair(
    'apex_sparring_ring',
    'Apex Sparring Ring',
    '+5% Party Crit Chance',
    'training_dojo',
    'overclock_spire',
    '#fb923c',
  );
  checkPair(
    'deep_data_sweep',
    'Deep Data Sweep',
    '+5% Base Relic Odds (75% cap) & +10% XP',
    'relic_scraper',
    'data_scraper',
    '#10b981',
  );
  checkPair(
    'abyssal_conduit',
    'Abyssal Conduit',
    '+12% Code Echoes on Floors 26+',
    'depth_resonator',
    'overclock_spire',
    '#818cf8',
  );
  checkPair(
    'targeted_capture_net',
    'Targeted Capture Net',
    '+3% Recruit Chance in Theme Runs',
    'theme_filter',
    'monster_kennel',
    '#c084fc',
  );
  checkPair(
    'genesis_archive',
    'Genesis Archive',
    '+4% Relic Odds (75% cap) & +10% Dividend',
    'aethal_archive',
    'relic_scraper',
    '#eab308',
  );
  checkPair(
    'champion_circuit',
    'Champion Circuit',
    '+8% Starting 6-Stats & +25% Alpha Trial CE',
    'mainframe_colosseum',
    'training_dojo',
    '#22d3ee',
  );

  // 4. Decor Harmony Score
  let harmonyScore = 0;
  for (const decorType of Object.values(decor)) {
    const def = DECOR_DEFS[decorType];
    if (def) harmonyScore += def.harmony;
  }

  // 5. Town Prosperity Score & Rank
  const unlockedCount = save.kennelRoster.filter(
    (m) => !isUntameableSpecies(m.speciesId),
  ).length;
  const prosperityScore =
    totalBuildingLevels * 20 +
    connectedBuildingIds.size * 15 +
    activeSynergies.length * 35 +
    harmonyScore +
    unlockedCount * 2;
  const prosperityRank = getProsperityRankForScore(prosperityScore);

  const borderingDecorCount = countedBorderingDecorKeys.size;
  const baseDiv =
    12 +
    prosperityRank.rank * 10 +
    connectedBuildingIds.size * 6 +
    Math.floor(harmonyScore * 0.25);
  const archiveDivMult = activeSynergies.some((s) => s.id === 'genesis_archive')
    ? 1.1
    : 1;
  const estimatedDividendCE = Math.round(
    baseDiv * (1 + borderingDecorCount * 0.03) * archiveDivMult,
  );

  return {
    connectedRoadKeys,
    connectedConduitKeys,
    roadFlowParent,
    connectedBuildingIds,
    connectedBuildingTypes,
    activeSynergies,
    harmonyScore,
    borderingDecorCount,
    borderingDecorByBuilding,
    totalBuildingLevels,
    prosperityScore,
    prosperityRank,
    estimatedDividendCE,
    unlockedBounds,
  };
}

/**
 * Computes Post-Run Town Dividend CE earned whenever the player reaches Floor 2+.
 */
export function computePostRunDividendCE(
  save: TownSaveState,
  floorsReached: number,
): number {
  if (floorsReached < 2) return 0;
  const metrics = computeTownMetrics(save);
  const depthScale = 1 + Math.min(1.6, (floorsReached - 1) * 0.075);
  return Math.max(8, Math.round(metrics.estimatedDividendCE * depthScale));
}

/**
 * Computes base per-floor Cyber Data Chest spawn chance (0.25..0.75):
 * - 25% default without Relic Scraper
 * - +8% per Relic Scraper level (Lv.1..5 -> 33%..65%)
 * - +10% Road-Linked Efficiency of Relic Scraper's building bonus when linked to Portal
 * - +5% Deep Data Sweep synergy when paired with Data Scraper Tower
 * - Strictly capped at 75% (0.75) so Relic Scraper never guarantees a relic on every floor.
 */
export function getBaseRelicSpawnChance(
  saveOrBuildings: TownSaveState | PlacedBuilding[],
  precomputedMetrics?: TownMetrics | null,
): number {
  const isFullSave = !Array.isArray(saveOrBuildings);
  const buildings = isFullSave ? saveOrBuildings.buildings : saveOrBuildings;
  const metrics =
    precomputedMetrics !== undefined
      ? precomputedMetrics
      : isFullSave
        ? computeTownMetrics(saveOrBuildings)
        : null;
  const relicScraperBld = buildings.find((b) => b.type === 'relic_scraper');
  const relicScraperLevel = relicScraperBld?.level ?? 0;
  const archiveBld = buildings.find((b) => b.type === 'aethal_archive');
  const archiveLevel = archiveBld?.level ?? 0;
  const basePct = Math.round(BASE_RELIC_SPAWN_CHANCE * 100);

  const scraperAff =
    isFullSave && relicScraperBld
      ? getBuildingWorkerStats(
          saveOrBuildings,
          relicScraperBld.id,
          'relic_scraper',
        ).affinityBonusPct
      : 0;
  const buildingBonusPct = Math.round(
    relicScraperLevel *
      Math.round(RELIC_SCRAPER_BONUS_PER_LEVEL * 100) *
      (1 + scraperAff / 100),
  );
  const linkedBonusPct =
    relicScraperLevel > 0 && metrics?.connectedBuildingTypes.has('relic_scraper')
      ? Math.max(1, Math.round(buildingBonusPct * 0.1))
      : 0;

  const archiveAff =
    isFullSave && archiveBld
      ? getBuildingWorkerStats(saveOrBuildings, archiveBld.id, 'aethal_archive')
          .affinityBonusPct
      : 0;
  const archiveBasePct = Math.round(archiveLevel * 5 * (1 + archiveAff / 100));
  const archiveLinkedPct =
    archiveLevel > 0 && metrics?.connectedBuildingTypes.has('aethal_archive')
      ? Math.max(1, Math.round(archiveBasePct * 0.1))
      : 0;

  const synergyBonusPct =
    (metrics?.activeSynergies.some((s) => s.id === 'deep_data_sweep') ? 5 : 0) +
    (metrics?.activeSynergies.some((s) => s.id === 'genesis_archive') ? 4 : 0);
  const capPct = Math.round(MAX_BASE_RELIC_SPAWN_CHANCE * 100);
  const totalPct = Math.min(
    capPct,
    basePct +
      buildingBonusPct +
      linkedBonusPct +
      archiveBasePct +
      archiveLinkedPct +
      synergyBonusPct,
  );
  return totalPct / 100;
}

export function computeTownBonuses(
  saveOrBuildings: TownSaveState | PlacedBuilding[],
  requestedOverclockTier = 0,
): TownBonuses {
  const isFullSave = !Array.isArray(saveOrBuildings);
  const buildings = isFullSave ? saveOrBuildings.buildings : saveOrBuildings;
  const metrics = isFullSave ? computeTownMetrics(saveOrBuildings) : null;
  const ocRequested = isFullSave
    ? saveOrBuildings.activeOverclockTier ?? 0
    : requestedOverclockTier;

  const levelOf = (type: BuildingType) =>
    buildings.find((b) => b.type === type)?.level ?? 0;
  const isLinked = (type: BuildingType) =>
    metrics ? metrics.connectedBuildingTypes.has(type) : false;
  const hasSynergy = (id: TownSynergyInfo['id']) =>
    metrics ? metrics.activeSynergies.some((s) => s.id === id) : false;

  const workerMultOf = (type: BuildingType): number => {
    if (!isFullSave) return 1;
    const b = buildings.find((x) => x.type === type);
    if (!b) return 1;
    return 1 + getBuildingWorkerStats(saveOrBuildings, b.id, type).affinityBonusPct / 100;
  };

  const dojoLevel = levelOf('training_dojo');
  const scraperLevel = levelOf('data_scraper');
  const harvesterLevel = levelOf('echo_harvester');
  const kennelLevel = levelOf('monster_kennel');
  const foundryLevel = levelOf('schema_foundry');
  const compilerLevel = levelOf('move_compiler');
  const overclockSpireLevel = levelOf('overclock_spire');
  const relicScraperLevel = levelOf('relic_scraper');
  const depthResonatorLevel = levelOf('depth_resonator');
  const themeFilterLevel = levelOf('theme_filter');
  const colosseumLevel = levelOf('mainframe_colosseum');
  const aethalArchiveLevel = levelOf('aethal_archive');
  const echoRelayLevel = levelOf('echo_relay');
  const firewallTurretLevel = levelOf('firewall_turret');
  const dataKioskLevel = levelOf('data_kiosk');

  const maxUnlockedDepth = getMaxUnlockedDepth(depthResonatorLevel);
  const rawSelectedDepth = isFullSave
    ? saveOrBuildings.selectedDelveDepth ?? BASE_MAX_FLOOR
    : BASE_MAX_FLOOR;
  const selectedDelveDepth = Math.max(
    MIN_DELVE_DEPTH,
    Math.min(maxUnlockedDepth, Math.floor(rawSelectedDepth || BASE_MAX_FLOOR)),
  );

  // Relic Scraper + Aethal Archive (capped at 75% max!)
  const relicScraperBuildingBonusPct = Math.round(
    relicScraperLevel *
      Math.round(RELIC_SCRAPER_BONUS_PER_LEVEL * 100) *
      workerMultOf('relic_scraper'),
  );
  const relicScraperLinkedBonusPct =
    relicScraperLevel > 0 && isLinked('relic_scraper')
      ? Math.max(1, Math.round(relicScraperBuildingBonusPct * 0.1))
      : 0;
  const aethalArchiveBase = Math.round(
    aethalArchiveLevel * 5 * workerMultOf('aethal_archive'),
  );
  const aethalArchiveBonusPct =
    aethalArchiveBase +
    (aethalArchiveLevel > 0 && isLinked('aethal_archive')
      ? Math.max(1, Math.round(aethalArchiveBase * 0.1))
      : 0);
  const relicScraperSynergyBonusPct =
    (hasSynergy('deep_data_sweep') ? 5 : 0) +
    (hasSynergy('genesis_archive') ? 4 : 0);
  const baseRelicSpawnChance = getBaseRelicSpawnChance(
    saveOrBuildings,
    metrics,
  );
  const baseRelicSpawnChancePct = Math.round(baseRelicSpawnChance * 100);

  // Depth Resonator: Abyssal Conduit synergy (+12% CE on F26+) + Linked (+5% CE on F26+) + Worker affinity
  const deepFloorCeBase =
    (hasSynergy('abyssal_conduit') ? 12 : 0) +
    (depthResonatorLevel > 0 && isLinked('depth_resonator') ? 5 : 0);
  const deepFloorCeBonusPct = Math.round(
    deepFloorCeBase * workerMultOf('depth_resonator'),
  );

  // Sector Filter (4-Type Theme Run): +6% CE/XP & +1% Recruit per level (+10% Linked + Worker affinity)
  const rawThemeTypes = isFullSave
    ? (saveOrBuildings.themeRunTypes ?? []).slice(0, 4)
    : [];
  const themeRunActive =
    themeFilterLevel > 0 &&
    isFullSave &&
    Boolean(saveOrBuildings.themeRunEnabled) &&
    rawThemeTypes.length > 0;
  const themeRunTypes = themeRunActive ? rawThemeTypes : [];
  const themeBaseXpCe = themeRunActive
    ? Math.round(themeFilterLevel * 6 * workerMultOf('theme_filter'))
    : 0;
  const themeLinkedXpCe =
    themeRunActive && isLinked('theme_filter')
      ? Math.max(1, Math.round(themeBaseXpCe * 0.1))
      : 0;
  const themeXpBonusPct = themeBaseXpCe + themeLinkedXpCe;
  const themeCeBonusPct = themeBaseXpCe + themeLinkedXpCe;
  const themeBaseRecruit = themeRunActive ? themeFilterLevel * 1 : 0;
  const themeLinkedRecruit =
    themeRunActive && isLinked('theme_filter')
      ? Math.max(1, Math.round(themeBaseRecruit * 0.1))
      : 0;
  const themeCaptureNetBonus =
    themeRunActive && hasSynergy('targeted_capture_net') ? 3 : 0;
  const themeRecruitBonusPct =
    themeBaseRecruit + themeLinkedRecruit + themeCaptureNetBonus;

  const activeOverclockTier = Math.max(
    0,
    Math.min(
      overclockSpireLevel,
      Math.floor(Number.isFinite(ocRequested) ? ocRequested : 0),
    ),
  );
  const overclockEnemyStatPct = activeOverclockTier * 20;
  const ocWorkerMult = workerMultOf('overclock_spire');
  const baseOcXp = Math.round(activeOverclockTier * 35 * ocWorkerMult);
  const baseOcCe = Math.round(activeOverclockTier * 40 * ocWorkerMult);
  const ocLinkedBonusCe =
    activeOverclockTier > 0 && isLinked('overclock_spire')
      ? Math.max(4, Math.round(baseOcCe * 0.1))
      : 0;
  const ocVoltageTapBonus =
    activeOverclockTier > 0 && hasSynergy('direct_voltage_tap') ? 15 : 0;
  const overclockXpBonusPct =
    baseOcXp +
    (activeOverclockTier > 0 && isLinked('overclock_spire')
      ? Math.max(3, Math.round(baseOcXp * 0.1))
      : 0);
  const overclockCeBonusPct = baseOcCe + ocLinkedBonusCe + ocVoltageTapBonus;

  // Apply +10% Connected Efficiency + Worker Affinity (+15%/matching worker)
  const dojoBase = Math.round(dojoLevel * 10 * workerMultOf('training_dojo'));
  const dojoLinked =
    dojoLevel > 0 && isLinked('training_dojo')
      ? Math.max(1, Math.round(dojoBase * 0.1))
      : 0;
  const statBonusPct =
    dojoBase +
    dojoLinked +
    (hasSynergy('squad_conditioning') ? 6 : 0) +
    (hasSynergy('champion_circuit') ? 8 : 0);

  const scraperBase = Math.round(
    scraperLevel * 15 * workerMultOf('data_scraper'),
  );
  const scraperLinked =
    scraperLevel > 0 && isLinked('data_scraper')
      ? Math.max(2, Math.round(scraperBase * 0.1))
      : 0;
  const xpBonusPct =
    scraperBase +
    scraperLinked +
    overclockXpBonusPct +
    themeXpBonusPct +
    (hasSynergy('data_mining_hub') ? 12 : 0) +
    (hasSynergy('deep_data_sweep') ? 10 : 0);

  const harvesterBase = Math.round(
    harvesterLevel * 20 * workerMultOf('echo_harvester'),
  );
  const harvesterLinked =
    harvesterLevel > 0 && isLinked('echo_harvester')
      ? Math.max(2, Math.round(harvesterBase * 0.1))
      : 0;
  const ceBonusPct =
    harvesterBase +
    harvesterLinked +
    overclockCeBonusPct +
    themeCeBonusPct +
    (hasSynergy('data_mining_hub') ? 12 : 0);

  const kennelBase = Math.round(
    kennelLevel * 2 * workerMultOf('monster_kennel'),
  );
  const kennelLinked =
    kennelLevel > 0 && isLinked('monster_kennel')
      ? Math.max(1, Math.round(kennelBase * 0.1))
      : 0;
  const recruitBonusPct = kennelBase + kennelLinked + themeRecruitBonusPct;

  const foundry = getFoundryLoadout(foundryLevel);
  const foundryLinkedChipBonus =
    foundryLevel > 0 && isLinked('schema_foundry') ? 5 : 0;
  const foundryWorkerBonus =
    foundryLevel > 0
      ? Math.round((workerMultOf('schema_foundry') - 1) * 40)
      : 0;
  const armoryBonus = hasSynergy('tactical_armory') ? 1 : 0;

  const compiler = getMoveCompilerBonuses(compilerLevel);
  const compilerLinkedMastery =
    compilerLevel > 0 && isLinked('move_compiler') ? 3 : 0;
  const compilerWorkerMastery =
    compilerLevel > 0
      ? Math.round((workerMultOf('move_compiler') - 1) * 20)
      : 0;

  // Echo Relay Tower: +8 CE/floor per Lv, boosted by road link + worker affinity
  const relayBase = echoRelayLevel * 8;
  const relayLinkMult =
    echoRelayLevel > 0 && isLinked('echo_relay') ? 1.1 : 1.0;
  const echoRelayCePerFloor = Math.round(
    relayBase * relayLinkMult * workerMultOf('echo_relay'),
  );

  // Firewall Turret: +10% starting barrier at Lv.1 (+3%/Lv up to +22%) when connected to Portal
  const turretLinked =
    firewallTurretLevel > 0 && isLinked('firewall_turret');
  const firewallTurretShieldPct = turretLinked
    ? Math.min(
        35,
        Math.round((7 + firewallTurretLevel * 3) * workerMultOf('firewall_turret')),
      )
    : 0;

  // Colosseum Crit bonus (+2%/Lv + worker affinity) + Apex Sparring Ring (+5%)
  const colosseumCrit = Math.round(
    colosseumLevel * 2 * workerMultOf('mainframe_colosseum'),
  );
  const critChanceBonusPct =
    (hasSynergy('apex_sparring_ring') ? 5 : 0) + colosseumCrit;

  return {
    dojoLevel,
    statBonusPct,
    statMult: 1 + statBonusPct / 100,
    scraperLevel,
    xpBonusPct,
    xpMult: 1 + xpBonusPct / 100,
    harvesterLevel,
    ceBonusPct,
    ceMult: 1 + ceBonusPct / 100,
    kennelLevel,
    recruitBonusPct,
    foundryLevel,
    startingOrbs: foundry.orbs + armoryBonus,
    startingChips: foundry.chips + armoryBonus,
    chipAtkBonusPct:
      foundry.chipAtkPct + foundryLinkedChipBonus + foundryWorkerBonus,
    compilerLevel,
    maxMoveUpgrades: compiler.maxUpgrades,
    moveMasteryBonus:
      (compiler.masteryPct + compilerLinkedMastery + compilerWorkerMastery) /
      100,
    overclockSpireLevel,
    activeOverclockTier,
    overclockEnemyStatPct,
    overclockEnemyStatMult: 1 + overclockEnemyStatPct / 100,
    overclockXpBonusPct,
    overclockCeBonusPct,
    relicScraperLevel,
    baseRelicSpawnChance,
    baseRelicSpawnChancePct,
    relicScraperBuildingBonusPct,
    relicScraperLinkedBonusPct,
    relicScraperSynergyBonusPct,
    depthResonatorLevel,
    maxUnlockedDepth,
    selectedDelveDepth,
    deepFloorCeBonusPct,
    themeFilterLevel,
    themeRunActive,
    themeRunTypes,
    themeXpBonusPct,
    themeCeBonusPct,
    themeRecruitBonusPct,
    colosseumLevel,
    aethalArchiveLevel,
    aethalArchiveBonusPct,
    echoRelayLevel,
    echoRelayCePerFloor,
    firewallTurretLevel,
    firewallTurretShieldPct,
    dataKioskLevel,
    critChanceBonusPct,
    connectedCount: metrics?.connectedBuildingIds.size ?? 0,
    activeSynergyCount: metrics?.activeSynergies.length ?? 0,
    prosperityRank: metrics?.prosperityRank ?? TOWN_PROSPERITY_RANKS[0],
    harmonyScore: metrics?.harmonyScore ?? 0,
  };
}

export function getUnlockUid(speciesId: number): string {
  return `unlock_${speciesId}`;
}

export function createUnlockEntry(speciesId: number): SavedMonster {
  const sp = getSpecies(speciesId);
  return {
    uid: getUnlockUid(sp.id),
    speciesId: sp.id,
    type: sp.types[0],
    level: 1,
    xp: 0,
  };
}

export function getLoggedSpeciesCount(save: TownSaveState): number {
  const logged = new Set<number>();
  for (const m of save.kennelRoster) {
    if (!isUntameableSpecies(m.speciesId)) {
      logged.add(m.speciesId);
    }
  }
  for (const godId of save.encounteredGodIds ?? []) {
    if (GOD_PHASE_IDS.includes(godId)) {
      logged.add(godId);
    }
  }
  for (const rawId of save.discoveredSpeciesIds ?? []) {
    if (typeof rawId === 'number' && Boolean(SPECIES_BY_ID[rawId])) {
      logged.add(rawId);
    }
  }
  return logged.size;
}

export const STARTING_CODE_ECHOES = 150;

export function createDefaultTownSave(): TownSaveState {
  return {
    version: 1,
    townGridVersion: 2,
    hasChosenStarter: false,
    starterSpeciesId: undefined,
    bankedCodeEchoes: STARTING_CODE_ECHOES,
    buildings: [],
    roads: createStarterTownRoads(),
    decor: {},
    pendingDividendCE: 0,
    activeOverclockTier: 0,
    selectedDelveDepth: BASE_MAX_FLOOR,
    themeRunEnabled: false,
    themeRunTypes: [...DEFAULT_THEME_RUN_TYPES],
    kennelRoster: [],
    activeSquadIds: [],
    encounteredGodIds: [],
    discoveredSpeciesIds: [],
    discoveredRelics: [],
    customMoveLoadouts: {},
    totalRuns: 0,
    totalVictories: 0,
    bestFloor: 0,
    assignedWorkers: {},
    activeStreetEvents: [],
    preloadedRelicId: null,
    activePrototypeMod: null,
    kioskDiscountItem: null,
    colosseumTrialReady: true,
    pendingCrateOrbs: 0,
    pendingCrateChips: 0,
  };
}

export function getCustomMoveSlotsForSpecies(
  save: TownSaveState,
  speciesId: number,
  maxUpgrades: number,
): (EquippedMoveSlot | null)[] {
  const sp = getSpecies(speciesId);
  const learnableIds = new Set(
    getLearnableMovesForTypes(sp.types).map((m) => m.move_id),
  );
  const defHeal = getDefaultHealMove(sp.types);
  const custom = save.customMoveLoadouts?.[speciesId];

  if (!custom) {
    return [
      {moveId: NEUTRAL_BASIC_STRIKE_ID, upgradeId: null, cooldown: 0},
      {moveId: defHeal.move_id, upgradeId: null, cooldown: 0},
      null,
      null,
      null,
    ];
  }

  let usedUpgrades = 0;
  const validateUpgrade = (
    moveId: string,
    rawUp: string | null | undefined,
  ): string | null => {
    if (!rawUp || usedUpgrades >= maxUpgrades) return null;
    const mv = getMove(moveId);
    if (!isMoveUpgradeable(mv)) return null;
    if (!mv.upgrade_paths.some((u) => u.upgrade_id === rawUp)) {
      return null;
    }
    usedUpgrades += 1;
    return rawUp;
  };

  const usedMoves = new Set<string>();
  const m0 = NEUTRAL_BASIC_STRIKE_ID;
  usedMoves.add(m0);
  const slot0: EquippedMoveSlot = {
    moveId: m0,
    upgradeId: null,
    cooldown: 0,
  };

  const raw1 = custom.moves?.[1];
  const slot1IsValidHeal =
    typeof raw1 === 'string' &&
    learnableIds.has(raw1) &&
    !usedMoves.has(raw1) &&
    isHealMove(getMove(raw1));
  const m1 = slot1IsValidHeal ? raw1 : defHeal.move_id;
  usedMoves.add(m1);
  const slot1: EquippedMoveSlot = {
    moveId: m1,
    upgradeId: slot1IsValidHeal
      ? validateUpgrade(m1, custom.upgrades?.[1])
      : null,
    cooldown: 0,
  };

  const result: (EquippedMoveSlot | null)[] = [slot0, slot1, null, null, null];

  for (let idx = 2; idx < MOVE_SLOT_COUNT; idx++) {
    const rawM = custom.moves?.[idx];
    if (
      typeof rawM === 'string' &&
      rawM.length > 0 &&
      learnableIds.has(rawM) &&
      !usedMoves.has(rawM)
    ) {
      usedMoves.add(rawM);
      result[idx] = {
        moveId: rawM,
        upgradeId: validateUpgrade(rawM, custom.upgrades?.[idx]),
        cooldown: 0,
      };
    } else {
      result[idx] = null;
    }
  }

  return result;
}

const VALID_BUILDINGS = new Set<BuildingType>(BUILDING_ORDER);
const VALID_ROADS = new Set<RoadTileType>(ROAD_ORDER);
const VALID_DECORS = new Set<DecorTileType>(DECOR_ORDER);

export function getBuildingAtTile(
  buildings: PlacedBuilding[],
  gx: number,
  gy: number,
  ignoreBuildingId?: string | null,
): PlacedBuilding | null {
  for (const b of buildings) {
    if (ignoreBuildingId && b.id === ignoreBuildingId) continue;
    const fp = getBuildingFootprint(b.type);
    if (gx >= b.gx && gx < b.gx + fp.w && gy >= b.gy && gy < b.gy + fp.h) {
      return b;
    }
  }
  return null;
}

export function clampPlacementOrigin(
  gx: number,
  gy: number,
  width = BUILDING_FOOTPRINT,
  height = BUILDING_FOOTPRINT,
  bounds?: UnlockedSectorBounds,
): {gx: number; gy: number} {
  const minX = bounds ? bounds.minGx : TOWN_MIN_GX;
  const maxX = bounds ? bounds.maxGx : TOWN_MAX_GX;
  const minY = bounds ? bounds.minGy : TOWN_MIN_GY;
  const maxY = bounds ? bounds.maxGy : TOWN_MAX_GY;
  return {
    gx: Math.max(minX, Math.min(maxX - width + 1, gx)),
    gy: Math.max(minY, Math.min(maxY - height + 1, gy)),
  };
}

export function canPlaceBuildingAt(
  buildings: PlacedBuilding[],
  gx: number,
  gy: number,
  ignoreBuildingId?: string | null,
  width = BUILDING_FOOTPRINT,
  height = BUILDING_FOOTPRINT,
  bounds?: UnlockedSectorBounds,
): boolean {
  const minX = bounds ? bounds.minGx : TOWN_MIN_GX;
  const maxX = bounds ? bounds.maxGx : TOWN_MAX_GX;
  const minY = bounds ? bounds.minGy : TOWN_MIN_GY;
  const maxY = bounds ? bounds.maxGy : TOWN_MAX_GY;
  if (
    gx < minX ||
    gy < minY ||
    gx + width - 1 > maxX ||
    gy + height - 1 > maxY
  ) {
    return false;
  }
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) {
      if (isPortalTile(gx + dx, gy + dy)) return false;
      if (getBuildingAtTile(buildings, gx + dx, gy + dy, ignoreBuildingId)) {
        return false;
      }
    }
  }
  return true;
}

export function findNearestValid2x2Plot(
  buildings: PlacedBuilding[],
  prefGx: number,
  prefGy: number,
  width = BUILDING_FOOTPRINT,
  height = BUILDING_FOOTPRINT,
  bounds?: UnlockedSectorBounds,
): {gx: number; gy: number} | null {
  const minX = bounds ? bounds.minGx : 0;
  const maxX = bounds ? bounds.maxGx : 15;
  const minY = bounds ? bounds.minGy : 0;
  const maxY = bounds ? bounds.maxGy : 11;
  const candidates: Array<{gx: number; gy: number; dist: number}> = [];
  for (let y = minY; y <= maxY - height + 1; y++) {
    for (let x = minX; x <= maxX - width + 1; x++) {
      if (!canPlaceBuildingAt(buildings, x, y, null, width, height, bounds)) {
        continue;
      }
      const dist = Math.abs(x - prefGx) + Math.abs(y - prefGy);
      candidates.push({gx: x, gy: y, dist});
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.dist - b.dist || a.gy - b.gy || a.gx - b.gx);
  return {gx: candidates[0].gx, gy: candidates[0].gy};
}

export const SAVE_CODE_PREFIX = 'PNGMON1:';

function computeFnv1aChecksum(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function encodeBase64Utf8(str: string): string {
  if (typeof TextEncoder !== 'undefined') {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
  return btoa(unescape(encodeURIComponent(str)));
}

function decodeBase64Utf8(b64: string): string {
  const binary = atob(b64);
  if (typeof TextDecoder !== 'undefined') {
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }
  return decodeURIComponent(escape(binary));
}

/**
 * Validates, sanitizes, and migrates any parsed save object (including v1 10x8 -> v2 16x12!).
 * Zero lost buildings: legacy v1 10x8 building coordinates shift neatly by (+3, +2) into
 * the center of the 16x12 Town Grid and auto-paint starter cyber-roads in front of the Portal.
 */
export function sanitizeAndMigrateTownSave(rawParsed: unknown): {
  save: TownSaveState;
  migrated: boolean;
} {
  const fallback = createDefaultTownSave();
  if (!rawParsed || typeof rawParsed !== 'object' || Array.isArray(rawParsed)) {
    return {save: fallback, migrated: false};
  }
  const parsed = rawParsed as Partial<TownSaveState> & {
    kennelUnlockedSpeciesIds?: unknown;
    encounteredSpeciesIds?: unknown;
  };

  const bankedCodeEchoes =
    typeof parsed.bankedCodeEchoes === 'number' &&
    Number.isFinite(parsed.bankedCodeEchoes)
      ? Math.max(0, Math.floor(parsed.bankedCodeEchoes))
      : 0;

  let needsSaveMigration = false;
  const isLegacyV1Grid = parsed.townGridVersion !== 2;
  if (isLegacyV1Grid) {
    needsSaveMigration = true;
  }

  // Validate & safely migrate buildings to 2x2 footprints on the 16x12 grid
  const seenTypes = new Set<BuildingType>();
  const buildings: PlacedBuilding[] = [];
  if (Array.isArray(parsed.buildings)) {
    for (const b of parsed.buildings) {
      if (!b || typeof b !== 'object') continue;
      if (!VALID_BUILDINGS.has(b.type as BuildingType)) continue;
      if (seenTypes.has(b.type as BuildingType)) continue;
      const rawGx = Math.floor(Number(b.gx));
      const rawGy = Math.floor(Number(b.gy));
      if (!Number.isFinite(rawGx) || !Number.isFinite(rawGy)) {
        needsSaveMigration = true;
        continue;
      }
      // Shift legacy 10x8 buildings neatly into the center of the city grid (preserving townGridVersion: 2 coords!)
      const bType = b.type as BuildingType;
      const fp = getBuildingFootprint(bType);
      const shiftedGx = isLegacyV1Grid ? rawGx + 3 : rawGx;
      const shiftedGy = isLegacyV1Grid ? rawGy + 2 : rawGy;
      const clamped = clampPlacementOrigin(shiftedGx, shiftedGy, fp.w, fp.h);
      let finalGx = clamped.gx;
      let finalGy = clamped.gy;
      if (finalGx !== rawGx || finalGy !== rawGy) {
        needsSaveMigration = true;
      }
      if (!canPlaceBuildingAt(buildings, finalGx, finalGy, null, fp.w, fp.h)) {
        const relocated = findNearestValid2x2Plot(
          buildings,
          finalGx,
          finalGy,
          fp.w,
          fp.h,
        );
        if (!relocated) continue;
        finalGx = relocated.gx;
        finalGy = relocated.gy;
        needsSaveMigration = true;
      }
      const level = Math.max(
        1,
        Math.min(MAX_BUILDING_LEVEL, Math.floor(Number(b.level) || 1)),
      );
      seenTypes.add(b.type as BuildingType);
      buildings.push({
        id: typeof b.id === 'string' && b.id ? b.id : `bld_${b.type}`,
        type: b.type as BuildingType,
        gx: finalGx,
        gy: finalGy,
        level,
      });
    }
  }

  // Validate roads & power conduits (never overlapping portal or buildings)
  const roads: Record<string, RoadTileType> = {};
  if (
    parsed.roads &&
    typeof parsed.roads === 'object' &&
    !Array.isArray(parsed.roads)
  ) {
    for (const [k, v] of Object.entries(parsed.roads)) {
      if (!VALID_ROADS.has(v as RoadTileType)) continue;
      const parts = k.split(',');
      if (parts.length !== 2) continue;
      const gx = Math.floor(Number(parts[0]));
      const gy = Math.floor(Number(parts[1]));
      if (
        !Number.isFinite(gx) ||
        !Number.isFinite(gy) ||
        gx < TOWN_MIN_GX ||
        gx > TOWN_MAX_GX ||
        gy < TOWN_MIN_GY ||
        gy > TOWN_MAX_GY
      ) {
        continue;
      }
      if (isPortalTile(gx, gy) || getBuildingAtTile(buildings, gx, gy)) {
        continue;
      }
      roads[tileKey(gx, gy)] = v as RoadTileType;
    }
  }

  // Seed welcoming starter road plaza on fresh or migrated v1 saves with zero roads
  if (Object.keys(roads).length === 0 && (isLegacyV1Grid || !parsed.roads)) {
    const starterRoads = createStarterTownRoads();
    for (const [k, v] of Object.entries(starterRoads)) {
      const [gxStr, gyStr] = k.split(',');
      const gx = Number(gxStr);
      const gy = Number(gyStr);
      if (!isPortalTile(gx, gy) && !getBuildingAtTile(buildings, gx, gy)) {
        roads[k] = v;
      }
    }
    needsSaveMigration = true;
  }

  // Validate decor (supports 1x1, 1x2 road-passable Neon Archway & 2x2 Aethal-Prime Monument!)
  const decor: Record<string, DecorTileType> = {};
  if (
    parsed.decor &&
    typeof parsed.decor === 'object' &&
    !Array.isArray(parsed.decor)
  ) {
    for (const [k, v] of Object.entries(parsed.decor)) {
      if (!VALID_DECORS.has(v as DecorTileType)) continue;
      const dType = v as DecorTileType;
      const dDef = DECOR_DEFS[dType];
      const parts = k.split(',');
      if (parts.length !== 2) continue;
      const gx = Math.floor(Number(parts[0]));
      const gy = Math.floor(Number(parts[1]));
      if (
        !Number.isFinite(gx) ||
        !Number.isFinite(gy) ||
        gx < TOWN_MIN_GX ||
        gx + dDef.width - 1 > TOWN_MAX_GX ||
        gy < TOWN_MIN_GY ||
        gy + dDef.height - 1 > TOWN_MAX_GY
      ) {
        continue;
      }
      let blocked = false;
      for (let dy = 0; dy < dDef.height && !blocked; dy++) {
        for (let dx = 0; dx < dDef.width; dx++) {
          const tx = gx + dx;
          const ty = gy + dy;
          const tk = tileKey(tx, ty);
          if (
            isPortalTile(tx, ty) ||
            getBuildingAtTile(buildings, tx, ty) ||
            getDecorAtTile(decor, tx, ty) ||
            (!dDef.roadPassable && roads[tk])
          ) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) continue;
      decor[tileKey(gx, gy)] = dType;
    }
  }

  const pendingDividendCE =
    typeof parsed.pendingDividendCE === 'number' &&
    Number.isFinite(parsed.pendingDividendCE)
      ? Math.max(0, Math.min(2500, Math.floor(parsed.pendingDividendCE)))
      : 0;

  // Track untameable Final Boss God encounters (#149, #150, #151) separately
  const encounteredGodSet = new Set<number>();
  const collectEncounteredGod = (rawId: unknown) => {
    const spId = Math.floor(Number(rawId));
    if (Number.isFinite(spId) && GOD_PHASE_IDS.includes(spId)) {
      encounteredGodSet.add(spId);
    }
  };
  if (Array.isArray(parsed.encounteredGodIds)) {
    for (const rawId of parsed.encounteredGodIds) {
      collectEncounteredGod(rawId);
    }
  }
  if (Array.isArray(parsed.encounteredSpeciesIds)) {
    for (const rawId of parsed.encounteredSpeciesIds) {
      collectEncounteredGod(rawId);
    }
    needsSaveMigration = true;
  }
  if (Array.isArray(parsed.discoveredSpeciesIds)) {
    for (const rawId of parsed.discoveredSpeciesIds) {
      collectEncounteredGod(rawId);
    }
  }

  // Validate & migrate kennelRoster
  const roster: SavedMonster[] = [];
  const seenSpeciesIds = new Set<number>();
  const legacyUidToSpeciesId = new Map<string, number>();

  if (Array.isArray(parsed.kennelRoster)) {
    for (const m of parsed.kennelRoster) {
      if (!m || typeof m !== 'object') {
        needsSaveMigration = true;
        continue;
      }
      const speciesId = resolveLegacySpeciesId(
        (m as {speciesId?: unknown}).speciesId,
        (m as {type?: unknown}).type,
      );
      if (!SPECIES_BY_ID[speciesId]) {
        needsSaveMigration = true;
        continue;
      }
      if (isUntameableSpecies(speciesId)) {
        collectEncounteredGod(speciesId);
        needsSaveMigration = true;
        continue;
      }
      const canonicalUid = getUnlockUid(speciesId);
      if (typeof m.uid === 'string' && m.uid) {
        legacyUidToSpeciesId.set(m.uid, speciesId);
        if (m.uid !== canonicalUid) {
          needsSaveMigration = true;
        }
      } else {
        needsSaveMigration = true;
      }

      if (seenSpeciesIds.has(speciesId)) {
        needsSaveMigration = true;
        continue;
      }

      seenSpeciesIds.add(speciesId);
      if (m.level !== 1 || m.xp !== 0) {
        needsSaveMigration = true;
      }
      roster.push(createUnlockEntry(speciesId));
    }
  } else if (Array.isArray(parsed.kennelUnlockedSpeciesIds)) {
    for (const rawId of parsed.kennelUnlockedSpeciesIds) {
      const spId = Math.floor(Number(rawId));
      if (Number.isFinite(spId) && Boolean(SPECIES_BY_ID[spId])) {
        if (isUntameableSpecies(spId)) {
          collectEncounteredGod(spId);
          needsSaveMigration = true;
          continue;
        }
        if (!seenSpeciesIds.has(spId)) {
          seenSpeciesIds.add(spId);
          roster.push(createUnlockEntry(spId));
        }
      }
    }
  }

  const totalRuns = Math.max(0, Math.floor(Number(parsed.totalRuns) || 0));
  const totalVictories = Math.max(
    0,
    Math.floor(Number(parsed.totalVictories) || 0),
  );
  const bestFloor = Math.max(
    0,
    Math.min(ABSOLUTE_MAX_FLOOR, Math.floor(Number(parsed.bestFloor) || 0)),
  );

  let hasChosenStarter: boolean;
  if (typeof parsed.hasChosenStarter === 'boolean') {
    hasChosenStarter = parsed.hasChosenStarter;
  } else {
    needsSaveMigration = true;
    const hasRealProgression =
      bankedCodeEchoes > 0 ||
      buildings.length > 0 ||
      roster.length > 1 ||
      totalRuns > 0 ||
      encounteredGodSet.size > 0 ||
      (roster.length === 1 && roster[0].speciesId !== STARTER_SPECIES_ID);
    hasChosenStarter = hasRealProgression;
    if (!hasChosenStarter) {
      roster.length = 0;
      seenSpeciesIds.clear();
    }
  }

  let starterSpeciesId: number | undefined =
    typeof parsed.starterSpeciesId === 'number' &&
    Boolean(SPECIES_BY_ID[parsed.starterSpeciesId]) &&
    !isUntameableSpecies(parsed.starterSpeciesId)
      ? parsed.starterSpeciesId
      : undefined;

  if (hasChosenStarter) {
    if (starterSpeciesId === undefined) {
      starterSpeciesId = roster[0]?.speciesId ?? STARTER_SPECIES_ID;
      needsSaveMigration = true;
    }
    if (roster.length === 0) {
      roster.push(createUnlockEntry(starterSpeciesId));
      seenSpeciesIds.add(starterSpeciesId);
      needsSaveMigration = true;
    }
  } else {
    starterSpeciesId = undefined;
  }

  const kennelLevel =
    buildings.find((b) => b.type === 'monster_kennel')?.level ?? 0;
  const maxStartingSlots = getMaxKennelStartingSlots(kennelLevel);

  const activeSquadIds: string[] = [];
  if (hasChosenStarter && Array.isArray(parsed.activeSquadIds)) {
    for (const rawUid of parsed.activeSquadIds) {
      if (typeof rawUid !== 'string' || !rawUid) {
        needsSaveMigration = true;
        continue;
      }
      if (rawUid.startsWith('unlock_')) {
        const directId = Number(rawUid.slice('unlock_'.length));
        if (Number.isFinite(directId) && isUntameableSpecies(directId)) {
          collectEncounteredGod(directId);
          needsSaveMigration = true;
          continue;
        }
      }
      let mappedSpeciesId = legacyUidToSpeciesId.get(rawUid);
      if (mappedSpeciesId === undefined && rawUid === 'starter_flow') {
        mappedSpeciesId = STARTER_SPECIES_ID;
      }
      if (mappedSpeciesId === undefined && rawUid.startsWith('unlock_')) {
        const parsedId = Number(rawUid.slice('unlock_'.length));
        if (Number.isFinite(parsedId) && seenSpeciesIds.has(parsedId)) {
          mappedSpeciesId = parsedId;
        }
      }
      if (
        mappedSpeciesId === undefined ||
        isUntameableSpecies(mappedSpeciesId) ||
        !seenSpeciesIds.has(mappedSpeciesId)
      ) {
        needsSaveMigration = true;
        continue;
      }
      const canonicalUid = getUnlockUid(mappedSpeciesId);
      if (canonicalUid !== rawUid) {
        needsSaveMigration = true;
      }
      if (!activeSquadIds.includes(canonicalUid)) {
        if (activeSquadIds.length < maxStartingSlots) {
          activeSquadIds.push(canonicalUid);
        } else {
          needsSaveMigration = true;
        }
      } else {
        needsSaveMigration = true;
      }
    }
  }
  if (hasChosenStarter && activeSquadIds.length === 0) {
    const fallbackStarterId =
      starterSpeciesId && seenSpeciesIds.has(starterSpeciesId)
        ? starterSpeciesId
        : roster[0]?.speciesId ?? STARTER_SPECIES_ID;
    if (!seenSpeciesIds.has(fallbackStarterId)) {
      roster.push(createUnlockEntry(fallbackStarterId));
      seenSpeciesIds.add(fallbackStarterId);
    }
    activeSquadIds.push(getUnlockUid(fallbackStarterId));
    needsSaveMigration = true;
  }

  const customMoveLoadouts: Record<number, CustomMoveLoadout> = {};
  if (
    parsed.customMoveLoadouts &&
    typeof parsed.customMoveLoadouts === 'object' &&
    !Array.isArray(parsed.customMoveLoadouts)
  ) {
    for (const [key, val] of Object.entries(parsed.customMoveLoadouts)) {
      const spId = Number(key);
      if (
        !Number.isFinite(spId) ||
        !SPECIES_BY_ID[spId] ||
        isUntameableSpecies(spId)
      ) {
        if (isUntameableSpecies(spId)) needsSaveMigration = true;
        continue;
      }
      if (!val || typeof val !== 'object' || !Array.isArray(val.moves)) {
        continue;
      }
      const sp = SPECIES_BY_ID[spId];
      const learnableIds = new Set(
        getLearnableMovesForTypes(sp.types).map((m) => m.move_id),
      );
      const defHeal = getDefaultHealMove(sp.types);
      const rawMoves = val.moves as Array<string | null | undefined>;
      const rawUpgrades = Array.isArray(val.upgrades)
        ? (val.upgrades as Array<string | null | undefined>)
        : [];
      const isLegacyThreeSlot = rawMoves.length < MOVE_SLOT_COUNT;
      const hadLegacyTypedSlot0 =
        typeof rawMoves[0] === 'string' &&
        rawMoves[0] !== NEUTRAL_BASIC_STRIKE_ID;
      const hadLegacySlot0Upgrade =
        typeof rawUpgrades[0] === 'string' && rawUpgrades[0].length > 0;
      const hadLegacyNonHealSlot1 =
        typeof rawMoves[1] === 'string' &&
        !isHealMove(getMove(rawMoves[1]));
      if (
        isLegacyThreeSlot ||
        hadLegacyTypedSlot0 ||
        hadLegacySlot0Upgrade ||
        hadLegacyNonHealSlot1
      ) {
        needsSaveMigration = true;
      }

      const safeUpgrade = (
        mId: string | null,
        rawUp: string | null | undefined,
      ): string | null => {
        if (!mId || typeof rawUp !== 'string') return null;
        if (mId === NEUTRAL_BASIC_STRIKE_ID) return null;
        const mv = getMove(mId);
        if (!isMoveUpgradeable(mv)) return null;
        return mv.upgrade_paths.some((u) => u.upgrade_id === rawUp)
          ? rawUp
          : null;
      };

      const used = new Set<string>([NEUTRAL_BASIC_STRIKE_ID]);
      const pairs: Array<{moveId: string; upgradeId: string | null}> = [];
      rawMoves.slice(0, MOVE_SLOT_COUNT).forEach((mId, idx) => {
        if (typeof mId === 'string' && learnableIds.has(mId)) {
          pairs.push({
            moveId: mId,
            upgradeId: safeUpgrade(mId, rawUpgrades[idx]),
          });
        }
      });

      const m0 = NEUTRAL_BASIC_STRIKE_ID;
      let m1 = defHeal.move_id;
      let u1: string | null = null;
      const movesOut: [
        string,
        string,
        string | null,
        string | null,
        string | null,
      ] = [m0, m1, null, null, null];
      const upOut: [
        string | null,
        string | null,
        string | null,
        string | null,
        string | null,
      ] = [null, null, null, null, null];

      if (isLegacyThreeSlot) {
        const foundHeal = pairs.find(
          (p) => !used.has(p.moveId) && isHealMove(getMove(p.moveId)),
        );
        if (foundHeal) {
          m1 = foundHeal.moveId;
          u1 = foundHeal.upgradeId;
        }
        used.add(m1);
        movesOut[1] = m1;
        upOut[1] = u1;

        const displacedBasic = pairs.find(
          (p) => !used.has(p.moveId) && isBasicAttackMove(getMove(p.moveId)),
        );
        let nextSlot = 2;
        if (displacedBasic) {
          used.add(displacedBasic.moveId);
          movesOut[nextSlot] = displacedBasic.moveId;
          upOut[nextSlot] = displacedBasic.upgradeId;
          nextSlot += 1;
        }
        for (const p of pairs) {
          if (nextSlot >= MOVE_SLOT_COUNT) break;
          if (!used.has(p.moveId)) {
            used.add(p.moveId);
            movesOut[nextSlot] = p.moveId;
            upOut[nextSlot] = p.upgradeId;
            nextSlot += 1;
          }
        }
      } else {
        const r1 = rawMoves[1];
        if (
          typeof r1 === 'string' &&
          learnableIds.has(r1) &&
          !used.has(r1) &&
          isHealMove(getMove(r1))
        ) {
          m1 = r1;
          u1 = safeUpgrade(r1, rawUpgrades[1]);
        }
        used.add(m1);
        movesOut[1] = m1;
        upOut[1] = u1;

        for (let idx = 2; idx < MOVE_SLOT_COUNT; idx++) {
          const rm = rawMoves[idx];
          if (
            typeof rm === 'string' &&
            learnableIds.has(rm) &&
            !used.has(rm)
          ) {
            used.add(rm);
            movesOut[idx] = rm;
            upOut[idx] = safeUpgrade(rm, rawUpgrades[idx]);
          } else {
            movesOut[idx] = null;
            upOut[idx] = null;
          }
        }

        const legacyR0 = rawMoves[0];
        if (
          hadLegacyTypedSlot0 &&
          typeof legacyR0 === 'string' &&
          learnableIds.has(legacyR0) &&
          !used.has(legacyR0) &&
          movesOut[2] === null
        ) {
          used.add(legacyR0);
          movesOut[2] = legacyR0;
          upOut[2] = safeUpgrade(legacyR0, rawUpgrades[0]);
        }
      }

      customMoveLoadouts[spId] = {
        moves: movesOut,
        upgrades: upOut,
      };
    }
  }

  const overclockSpireLevel =
    buildings.find((b) => b.type === 'overclock_spire')?.level ?? 0;
  const rawOverclockTier =
    typeof parsed.activeOverclockTier === 'number' &&
    Number.isFinite(parsed.activeOverclockTier)
      ? Math.floor(parsed.activeOverclockTier)
      : 0;
  const activeOverclockTier = Math.max(
    0,
    Math.min(overclockSpireLevel, rawOverclockTier),
  );
  if (
    parsed.activeOverclockTier !== undefined &&
    parsed.activeOverclockTier !== activeOverclockTier
  ) {
    needsSaveMigration = true;
  }

  // Depth Resonator & Selected Delve Depth (base 20F at Lv.0, free choice 5..maxUnlockedDepth)
  const depthResonatorLevel =
    buildings.find((b) => b.type === 'depth_resonator')?.level ?? 0;
  const maxUnlockedDepth = getMaxUnlockedDepth(depthResonatorLevel);
  const rawDepth =
    typeof parsed.selectedDelveDepth === 'number' &&
    Number.isFinite(parsed.selectedDelveDepth)
      ? Math.floor(parsed.selectedDelveDepth)
      : BASE_MAX_FLOOR;
  const selectedDelveDepth = Math.max(
    MIN_DELVE_DEPTH,
    Math.min(maxUnlockedDepth, rawDepth),
  );
  if (
    parsed.selectedDelveDepth !== undefined &&
    parsed.selectedDelveDepth !== selectedDelveDepth
  ) {
    needsSaveMigration = true;
  }

  // Sector Filter (4-Type Theme Runs)
  const validElementSet = new Set<string>(ALL_MONSTER_TYPES);
  const themeRunTypes: ElementType[] = [];
  if (Array.isArray(parsed.themeRunTypes)) {
    for (const rawT of parsed.themeRunTypes) {
      if (
        typeof rawT === 'string' &&
        validElementSet.has(rawT) &&
        !themeRunTypes.includes(rawT as ElementType)
      ) {
        themeRunTypes.push(rawT as ElementType);
        if (themeRunTypes.length >= 4) break;
      }
    }
  }
  if (themeRunTypes.length === 0) {
    themeRunTypes.push(...DEFAULT_THEME_RUN_TYPES);
  }
  const themeFilterBuilt = buildings.some((b) => b.type === 'theme_filter');
  const themeRunEnabled =
    themeFilterBuilt && Boolean(parsed.themeRunEnabled) && themeRunTypes.length > 0;

  const unlockedSpeciesIds = roster.map((m) => m.speciesId);
  const encounteredGodIds = Array.from(encounteredGodSet).sort((a, b) => a - b);
  const discoveredSet = new Set<number>([
    ...unlockedSpeciesIds,
    ...encounteredGodIds,
  ]);
  if (Array.isArray(parsed.discoveredSpeciesIds)) {
    for (const rawId of parsed.discoveredSpeciesIds) {
      const spId = Math.floor(Number(rawId));
      if (Number.isFinite(spId) && Boolean(SPECIES_BY_ID[spId])) {
        discoveredSet.add(spId);
      }
    }
  }
  const discoveredSpeciesIds = Array.from(discoveredSet).sort((a, b) => a - b);

  const discoveredRelicSet = new Set<string>();
  if (Array.isArray(parsed.discoveredRelics)) {
    for (const rawRelicId of parsed.discoveredRelics) {
      if (typeof rawRelicId !== 'string') {
        needsSaveMigration = true;
        continue;
      }
      const norm = normalizeRelicCodexId(rawRelicId);
      if (norm !== rawRelicId) {
        needsSaveMigration = true;
      }
      if (norm in RELIC_LORE_META) {
        discoveredRelicSet.add(norm);
      } else {
        needsSaveMigration = true;
      }
    }
  } else {
    needsSaveMigration = true;
  }
  const discoveredRelics = Array.from(discoveredRelicSet).sort();

  if (!Array.isArray(parsed.encounteredGodIds)) {
    needsSaveMigration = true;
  }
  const sanitizedControls =
    parsed.controlConfig &&
    typeof parsed.controlConfig === 'object' &&
    !Array.isArray(parsed.controlConfig)
      ? sanitizeControlConfig(parsed.controlConfig)
      : undefined;

  // Sanitize optional Cyber City Hub Upgrade fields (100% backward compatible!)
  const validBuildingIds = new Map(buildings.map((b) => [b.id, b]));
  const rosterUidSet = new Set(roster.map((m) => m.uid));
  const activeSquadSet = new Set(activeSquadIds);
  const usedWorkerUids = new Set<string>();
  const assignedWorkers: Record<string, string[]> = {};
  if (
    parsed.assignedWorkers &&
    typeof parsed.assignedWorkers === 'object' &&
    !Array.isArray(parsed.assignedWorkers)
  ) {
    for (const [bldId, rawList] of Object.entries(parsed.assignedWorkers)) {
      const bld = validBuildingIds.get(bldId);
      if (!bld || !Array.isArray(rawList)) continue;
      const maxSlots = BUILDING_DEFS[bld.type].workerSlots;
      const cleanList: string[] = [];
      for (const rawUid of rawList) {
        if (typeof rawUid !== 'string') continue;
        if (
          !rosterUidSet.has(rawUid) ||
          activeSquadSet.has(rawUid) ||
          usedWorkerUids.has(rawUid)
        ) {
          continue;
        }
        usedWorkerUids.add(rawUid);
        cleanList.push(rawUid);
        if (cleanList.length >= maxSlots) break;
      }
      if (cleanList.length > 0) {
        assignedWorkers[bldId] = cleanList;
      }
    }
  }

  const activeStreetEvents: StreetEvent[] = [];
  if (Array.isArray(parsed.activeStreetEvents)) {
    for (const rawEv of parsed.activeStreetEvents) {
      if (!rawEv || typeof rawEv !== 'object') continue;
      const ev = rawEv as Partial<StreetEvent>;
      if (
        ev.kind !== 'glitch_pest' &&
        ev.kind !== 'packet_drop' &&
        ev.kind !== 'signal_trader'
      ) {
        continue;
      }
      const gx = Math.floor(Number(ev.gx));
      const gy = Math.floor(Number(ev.gy));
      if (
        !Number.isFinite(gx) ||
        !Number.isFinite(gy) ||
        gx < TOWN_MIN_GX ||
        gx > TOWN_MAX_GX ||
        gy < TOWN_MIN_GY ||
        gy > TOWN_MAX_GY
      ) {
        continue;
      }
      const cleanRelics = Array.isArray(ev.traderRelicIds)
        ? ev.traderRelicIds
            .filter((r): r is string => typeof r === 'string')
            .map((r) => normalizeRelicCodexId(r))
            .filter((r) => r in RELIC_LORE_META)
            .slice(0, 3)
        : undefined;
      const cleanProto =
        typeof ev.traderPrototypeId === 'string' &&
        ev.traderPrototypeId in PROTOTYPE_MODS
          ? (ev.traderPrototypeId as PrototypeModId)
          : undefined;
      activeStreetEvents.push({
        id:
          typeof ev.id === 'string' && ev.id
            ? ev.id
            : `evt_${ev.kind}_${gx}_${gy}`,
        kind: ev.kind,
        gx,
        gy,
        rewardCe:
          typeof ev.rewardCe === 'number' && Number.isFinite(ev.rewardCe)
            ? Math.max(10, Math.min(500, Math.floor(ev.rewardCe)))
            : undefined,
        resolved: Boolean(ev.resolved),
        ...(cleanRelics ? {traderRelicIds: cleanRelics} : {}),
        ...(cleanProto ? {traderPrototypeId: cleanProto} : {}),
        ...(ev.traderCodexOffer && typeof ev.traderCodexOffer === 'object'
          ? {traderCodexOffer: ev.traderCodexOffer}
          : {}),
        traderRerollsUsed:
          typeof ev.traderRerollsUsed === 'number' &&
          Number.isFinite(ev.traderRerollsUsed)
            ? Math.max(0, Math.floor(ev.traderRerollsUsed))
            : 0,
        traderRelicPurchased: Boolean(ev.traderRelicPurchased),
        traderPrototypePurchased: Boolean(ev.traderPrototypePurchased),
      });
    }
  }

  let preloadedRelicId: string | null = null;
  if (typeof parsed.preloadedRelicId === 'string' && parsed.preloadedRelicId) {
    const norm = normalizeRelicCodexId(parsed.preloadedRelicId);
    if (norm in RELIC_LORE_META) {
      preloadedRelicId = norm;
    }
  }

  const activePrototypeMod: PrototypeModId | null =
    typeof parsed.activePrototypeMod === 'string' &&
    parsed.activePrototypeMod in PROTOTYPE_MODS
      ? (parsed.activePrototypeMod as PrototypeModId)
      : null;

  let kioskDiscountItem: KioskDiscountItem | null = null;
  if (
    parsed.kioskDiscountItem &&
    typeof parsed.kioskDiscountItem === 'object' &&
    (parsed.kioskDiscountItem.kind === 'orb' ||
      parsed.kioskDiscountItem.kind === 'chip')
  ) {
    kioskDiscountItem = {
      kind: parsed.kioskDiscountItem.kind,
      cost: Math.max(
        10,
        Math.min(200, Math.floor(Number(parsed.kioskDiscountItem.cost) || 35)),
      ),
      purchased: Boolean(parsed.kioskDiscountItem.purchased),
    };
  }

  const colosseumTrialReady =
    typeof parsed.colosseumTrialReady === 'boolean'
      ? parsed.colosseumTrialReady
      : true;
  const pendingCrateOrbs = Math.max(
    0,
    Math.min(10, Math.floor(Number(parsed.pendingCrateOrbs) || 0)),
  );
  const pendingCrateChips = Math.max(
    0,
    Math.min(10, Math.floor(Number(parsed.pendingCrateChips) || 0)),
  );

  const sanitized: TownSaveState = {
    version: 1,
    townGridVersion: 2,
    hasChosenStarter,
    ...(starterSpeciesId !== undefined ? {starterSpeciesId} : {}),
    bankedCodeEchoes,
    buildings,
    roads,
    decor,
    pendingDividendCE,
    activeOverclockTier,
    selectedDelveDepth,
    themeRunEnabled,
    themeRunTypes,
    kennelRoster: roster,
    activeSquadIds,
    encounteredGodIds,
    discoveredSpeciesIds,
    discoveredRelics,
    customMoveLoadouts,
    totalRuns,
    totalVictories,
    bestFloor,
    assignedWorkers,
    activeStreetEvents,
    preloadedRelicId,
    activePrototypeMod,
    kioskDiscountItem,
    colosseumTrialReady,
    pendingCrateOrbs,
    pendingCrateChips,
    ...(sanitizedControls ? {controlConfig: sanitizedControls} : {}),
  };

  return {save: sanitized, migrated: needsSaveMigration};
}

export const SAVE_JSON_FORMAT = 'PNGMON_MD_SAVE_JSON';

export function normalizeDiscoveredRelics(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const set = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const norm = normalizeRelicCodexId(item);
    if (norm in RELIC_LORE_META) {
      set.add(norm);
    }
  }
  return Array.from(set).sort();
}

export function exportTownSaveCode(
  state: TownSaveState,
  suspendedRun?: SuspendedRunSave | null,
): string {
  const {save} = sanitizeAndMigrateTownSave(state);
  const cleanRun = suspendedRun ? sanitizeSuspendedRun(suspendedRun) : null;
  const mergedRelics = normalizeDiscoveredRelics([
    ...save.discoveredRelics,
    ...(cleanRun ? cleanRun.relics.map((r) => r.itemId) : []),
  ]);
  const saveWithRelics: TownSaveState = {
    ...save,
    discoveredRelics: mergedRelics,
  };
  const payload = cleanRun
    ? {...saveWithRelics, suspendedRun: cleanRun}
    : saveWithRelics;
  const json = JSON.stringify(payload);
  const checksum = computeFnv1aChecksum(json);
  const encoded = encodeBase64Utf8(json);
  return `${SAVE_CODE_PREFIX}${checksum}:${encoded}`;
}

/**
 * Pure, circular-reference-free JSON save serializer returning a pretty-printed
 * `PNGMON_MD_SAVE_JSON` envelope containing `townSave`, `inputConfig`, and `suspendedRun` (when active).
 */
export function buildExportSaveJson(
  state: TownSaveState,
  inputConfig?: ControlConfig | null,
  suspendedRun?: SuspendedRunSave | null,
): string {
  const {save} = sanitizeAndMigrateTownSave(state);
  const cleanInputConfig = inputConfig
    ? sanitizeControlConfig(inputConfig)
    : save.controlConfig
      ? sanitizeControlConfig(save.controlConfig)
      : undefined;
  const cleanRun = suspendedRun ? sanitizeSuspendedRun(suspendedRun) : null;
  const mergedRelics = normalizeDiscoveredRelics([
    ...save.discoveredRelics,
    ...(cleanRun ? cleanRun.relics.map((r) => r.itemId) : []),
  ]);
  const cleanTownSave: TownSaveState = cleanInputConfig
    ? {...save, discoveredRelics: mergedRelics, controlConfig: cleanInputConfig}
    : {...save, discoveredRelics: mergedRelics};
  const exportEnvelope = {
    format: SAVE_JSON_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    townSave: cleanTownSave,
    ...(cleanInputConfig ? {inputConfig: cleanInputConfig} : {}),
    ...(cleanRun ? {suspendedRun: cleanRun} : {}),
  };
  return JSON.stringify(exportEnvelope, null, 2);
}

export function exportTownSaveJson(
  state: TownSaveState,
  suspendedRun?: SuspendedRunSave | null,
  inputConfig?: ControlConfig | null,
): string {
  return buildExportSaveJson(state, inputConfig, suspendedRun);
}

export const PLAYTEST_SAVE_CODEWORDS = new Set<string>([
  'PLAYTEST155',
  'MAXPLAYTEST',
  'MAXSAVE155',
]);

/**
 * Builds a deterministic, 100% schema-validated maxed-out 155-PNGMon playtest save
 * directly from live roster, relic, building, road, decor, and worker definitions:
 * - bestFloor: 100 (full 18x14 Cyber City, 100F Depth Resonator, all 6 Codex Lore chapters)
 * - 250,000 CE, 25 total runs, 12 victories, zero suspended run
 * - 155/155 discovered species, 152/152 recruitable Kennel roster (excl. untameable Gods 149-151)
 * - Active 3-slot starting squad: [#154 Apex-Rilla (Starter), #155 Arbor-Genesis, #1 ShiZap]
 * - 40/40 discovered relics
 * - All 15 buildings at Lv.5 placed with zero overlaps on 18x14, 100% Portal-linked with
 *   10/10 active synergies, all 8 animated decor types, and 29 unique affinity-matched workers.
 */
export function buildMaxedPlaytestSave(): TownSaveState {
  const kennelRoster: SavedMonster[] = MONSTER_ROSTER.filter(
    (sp) => !isUntameableSpecies(sp.id),
  ).map((sp) => createUnlockEntry(sp.id));

  const discoveredSpeciesIds: number[] = MONSTER_ROSTER.map((sp) => sp.id).sort(
    (a, b) => a - b,
  );
  const encounteredGodIds: number[] = [...GOD_PHASE_IDS].sort((a, b) => a - b);
  const discoveredRelics: string[] = [...RELIC_CODEX_ORDER].sort();

  const starterSpeciesId = 154; // #154 Apex-Rilla
  const activeSquadIds: string[] = [
    getUnlockUid(154), // ★ Starter: #154 Apex-Rilla (BIO/FAB)
    getUnlockUid(155), // Slot 2:    #155 Arbor-Genesis (BIO/ORI)
    getUnlockUid(1), //   Slot 3:    #1 ShiZap (VOL)
  ];

  // Verified zero-overlap 18x14 layout (gx -1..16, gy -1..12) around Portal (7..8, 0..1)
  // with all 15 buildings at Lv.5, 100% Portal-linked, and all 10/10 synergies active.
  const buildings: PlacedBuilding[] = [
    // Band A (y = 0..1)
    {id: 'bld_mainframe_colosseum', type: 'mainframe_colosseum', gx: 0, gy: 0, level: 5},
    {id: 'bld_training_dojo', type: 'training_dojo', gx: 4, gy: 0, level: 5},
    {id: 'bld_overclock_spire', type: 'overclock_spire', gx: 10, gy: 0, level: 5},
    {id: 'bld_depth_resonator', type: 'depth_resonator', gx: 13, gy: 0, level: 5},
    {id: 'bld_echo_relay', type: 'echo_relay', gx: 16, gy: 0, level: 5},
    // Band B (y = 3..4)
    {id: 'bld_theme_filter', type: 'theme_filter', gx: 0, gy: 3, level: 5},
    {id: 'bld_monster_kennel', type: 'monster_kennel', gx: 3, gy: 3, level: 5},
    {id: 'bld_firewall_turret', type: 'firewall_turret', gx: 6, gy: 3, level: 5},
    {id: 'bld_data_kiosk', type: 'data_kiosk', gx: 9, gy: 3, level: 5},
    {id: 'bld_data_scraper', type: 'data_scraper', gx: 11, gy: 3, level: 5},
    {id: 'bld_echo_harvester', type: 'echo_harvester', gx: 14, gy: 3, level: 5},
    // Band C (y = 6..7)
    {id: 'bld_schema_foundry', type: 'schema_foundry', gx: 1, gy: 6, level: 5},
    {id: 'bld_move_compiler', type: 'move_compiler', gx: 4, gy: 6, level: 5},
    {id: 'bld_relic_scraper', type: 'relic_scraper', gx: 10, gy: 6, level: 5},
    {id: 'bld_aethal_archive', type: 'aethal_archive', gx: 13, gy: 6, level: 5},
  ];

  // Clean symmetric Road & Conduit grid connecting Portal (7..8, 0..1) to all 15 buildings
  const roads: Record<string, RoadTileType> = {};
  // North Boulevard (y = 2, x = 0..16): Power Conduit core across x = 4..11 links Dojo <-> Portal <-> Overclock
  for (let gx = 0; gx <= 16; gx++) {
    roads[tileKey(gx, 2)] = gx >= 4 && gx <= 11 ? 'conduit' : 'road';
  }
  // Midtown Avenue (y = 5, x = 0..15)
  for (let gx = 0; gx <= 15; gx++) {
    roads[tileKey(gx, 5)] = gx === 7 || gx === 8 ? 'conduit' : 'road';
  }
  // South Avenue (y = 8, x = 1..15)
  for (let gx = 1; gx <= 15; gx++) {
    roads[tileKey(gx, 8)] = 'road';
  }
  // Central Promenade & Monument Ring + Side Connector Lanes
  const connectorCoords: Array<[number, number, RoadTileType]> = [
    [7, 3, 'road'],
    [8, 3, 'road'],
    [7, 4, 'road'],
    [8, 4, 'road'],
    [6, 6, 'road'],
    [6, 7, 'road'],
    [9, 6, 'road'],
    [9, 7, 'road'],
    [2, 3, 'road'],
    [2, 4, 'road'],
    [13, 3, 'road'],
    [13, 4, 'road'],
    [3, 6, 'road'],
    [3, 7, 'road'],
    [12, 6, 'road'],
    [12, 7, 'road'],
  ];
  for (const [gx, gy, kind] of connectorCoords) {
    roads[tileKey(gx, gy)] = kind;
  }

  // All 8 animated isometric decor types placed cleanly with zero conflicts
  // (1x2 road-passable Neon Archways span the west & east avenues cleanly)
  const decor: Record<string, DecorTileType> = {
    '7,6': 'aethal_monument',
    '2,3': 'neon_archway',
    '13,3': 'neon_archway',
    '6,4': 'crystal_fountain',
    '9,4': 'crystal_fountain',
    '-1,0': 'data_tree',
    '-1,4': 'data_tree',
    '16,4': 'data_tree',
    '5,9': 'data_tree',
    '10,9': 'data_tree',
    '3,1': 'streetlamp',
    '6,1': 'streetlamp',
    '9,1': 'streetlamp',
    '12,1': 'streetlamp',
    '0,6': 'streetlamp',
    '16,6': 'streetlamp',
    '6,-1': 'holo_banner',
    '9,-1': 'holo_banner',
    '3,9': 'holo_banner',
    '12,9': 'holo_banner',
    '6,9': 'bench_plaza',
    '9,9': 'bench_plaza',
    '7,9': 'pcb_plaza',
    '8,9': 'pcb_plaza',
    '7,10': 'pcb_plaza',
    '8,10': 'pcb_plaza',
  };

  // 29 unique affinity-matched benched PNGMon workers (zero duplicates, none in active squad [154, 155, 1])
  const assignedWorkers: Record<string, string[]> = {
    bld_training_dojo: [getUnlockUid(152), getUnlockUid(9)],
    bld_data_scraper: [getUnlockUid(116), getUnlockUid(58)],
    bld_echo_harvester: [getUnlockUid(153), getUnlockUid(6)],
    bld_monster_kennel: [getUnlockUid(24), getUnlockUid(30)],
    bld_schema_foundry: [getUnlockUid(15), getUnlockUid(33)],
    bld_move_compiler: [getUnlockUid(12), getUnlockUid(45)],
    bld_overclock_spire: [getUnlockUid(3), getUnlockUid(102)],
    bld_relic_scraper: [getUnlockUid(124), getUnlockUid(125)],
    bld_depth_resonator: [getUnlockUid(123), getUnlockUid(140)],
    bld_theme_filter: [getUnlockUid(21), getUnlockUid(84)],
    bld_mainframe_colosseum: [
      getUnlockUid(135),
      getUnlockUid(136),
      getUnlockUid(143),
    ],
    bld_aethal_archive: [getUnlockUid(138), getUnlockUid(147)],
    bld_echo_relay: [getUnlockUid(122), getUnlockUid(54)],
    bld_firewall_turret: [getUnlockUid(146)],
    bld_data_kiosk: [getUnlockUid(81)],
  };

  const activeStreetEvents: StreetEvent[] = [
    {
      id: 'evt_pest_playtest155',
      kind: 'glitch_pest',
      gx: 10,
      gy: 8,
      rewardCe: 60,
      resolved: false,
    },
    {
      id: 'evt_crate_playtest155',
      kind: 'packet_drop',
      gx: 6,
      gy: 9,
      rewardCe: 55,
      resolved: false,
    },
    {
      id: 'evt_trader_playtest155',
      kind: 'signal_trader',
      gx: 8,
      gy: 4,
      resolved: false,
      traderRelicIds: ['L01', 'R06', 'UC12'],
      traderPrototypeId: 'overdrive_pulse',
      traderCodexOffer: null,
      traderRerollsUsed: 0,
      traderRelicPurchased: false,
      traderPrototypePurchased: false,
    },
  ];

  const rawSave: TownSaveState = {
    version: 1,
    townGridVersion: 2,
    hasChosenStarter: true,
    starterSpeciesId,
    bankedCodeEchoes: 250000,
    buildings,
    roads,
    decor,
    pendingDividendCE: 0,
    activeOverclockTier: 0,
    selectedDelveDepth: GOD_GAUNTLET_FLOOR,
    themeRunEnabled: false,
    themeRunTypes: [...DEFAULT_THEME_RUN_TYPES],
    kennelRoster,
    activeSquadIds,
    encounteredGodIds,
    discoveredSpeciesIds,
    discoveredRelics,
    customMoveLoadouts: {},
    totalRuns: 25,
    totalVictories: 12,
    bestFloor: GOD_GAUNTLET_FLOOR,
    assignedWorkers,
    activeStreetEvents,
    preloadedRelicId: null,
    activePrototypeMod: null,
    kioskDiscountItem: {kind: 'orb', cost: 22, purchased: false},
    colosseumTrialReady: true,
    pendingCrateOrbs: 0,
    pendingCrateChips: 0,
  };

  return sanitizeAndMigrateTownSave(rawSave).save;
}

export type ImportSaveResult =
  | {
      ok: true;
      save: TownSaveState;
      suspendedRun: SuspendedRunSave | null;
      isPlaytestPreset?: boolean;
      summary: {
        speciesCount: number;
        encounteredGodCount: number;
        loggedCount: number;
        relicsDiscoveredCount: number;
        ce: number;
        buildingCount: number;
        runs: number;
        suspendedRunInfo: SuspendedRunSummary | null;
      };
    }
  | {
      ok: false;
      error: string;
    };

function hasRecognizableSaveKeys(obj: Record<string, unknown>): boolean {
  return (
    'bankedCodeEchoes' in obj ||
    'kennelRoster' in obj ||
    'kennelUnlockedSpeciesIds' in obj ||
    'encounteredGodIds' in obj ||
    'discoveredRelics' in obj ||
    'buildings' in obj ||
    'hasChosenStarter' in obj ||
    'activeSquadIds' in obj
  );
}

export function parseAndValidateImportedSave(rawInput: string): ImportSaveResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Paste a PNGMON1 Save Code or load a pngmon-md-save.json file.',
    };
  }

  const upperCode = trimmed.toUpperCase();
  if (PLAYTEST_SAVE_CODEWORDS.has(upperCode)) {
    const maxedSave = buildMaxedPlaytestSave();
    return {
      ok: true,
      save: maxedSave,
      suspendedRun: null,
      isPlaytestPreset: true,
      summary: {
        speciesCount: maxedSave.kennelRoster.length,
        encounteredGodCount: maxedSave.encounteredGodIds.length,
        loggedCount: getLoggedSpeciesCount(maxedSave),
        relicsDiscoveredCount: maxedSave.discoveredRelics.length,
        ce: maxedSave.bankedCodeEchoes,
        buildingCount: maxedSave.buildings.length,
        runs: maxedSave.totalRuns,
        suspendedRunInfo: null,
      },
    };
  }

  try {
    let rawPayload: unknown;
    let envelopeInputConfig: unknown;
    let envelopeSuspendedRun: unknown;

    if (trimmed.startsWith(SAVE_CODE_PREFIX)) {
      const rest = trimmed.slice(SAVE_CODE_PREFIX.length).replace(/\s+/g, '');
      const colonIdx = rest.indexOf(':');
      let expectedChecksum: string | null = null;
      let b64Part = rest;
      if (colonIdx === 8) {
        expectedChecksum = rest.slice(0, 8).toLowerCase();
        b64Part = rest.slice(9);
      }
      if (!b64Part) {
        return {
          ok: false,
          error: 'Save Code payload is empty or incomplete.',
        };
      }
      let decodedJson: string;
      try {
        decodedJson = decodeBase64Utf8(b64Part);
      } catch {
        return {
          ok: false,
          error: 'Save Code is malformed (invalid Base64 encoding).',
        };
      }
      if (expectedChecksum) {
        const actualChecksum = computeFnv1aChecksum(decodedJson);
        if (actualChecksum !== expectedChecksum) {
          return {
            ok: false,
            error:
              'Checksum mismatch — Save Code appears truncated or modified.',
          };
        }
      }
      rawPayload = JSON.parse(decodedJson);
    } else if (trimmed.startsWith('{')) {
      const parsedJson = JSON.parse(trimmed) as Record<string, unknown>;
      if (
        parsedJson &&
        typeof parsedJson === 'object' &&
        !Array.isArray(parsedJson) &&
        (parsedJson.format === SAVE_JSON_FORMAT ||
          (parsedJson.townSave &&
            typeof parsedJson.townSave === 'object' &&
            !Array.isArray(parsedJson.townSave)))
      ) {
        rawPayload = parsedJson.townSave;
        envelopeInputConfig = parsedJson.inputConfig;
        envelopeSuspendedRun = parsedJson.suspendedRun;
      } else if (
        parsedJson &&
        typeof parsedJson === 'object' &&
        !Array.isArray(parsedJson) &&
        parsedJson.format === 'PNGMON1' &&
        parsedJson.data &&
        typeof parsedJson.data === 'object'
      ) {
        if (typeof parsedJson.checksum === 'string') {
          const checkStr = JSON.stringify(parsedJson.data);
          const actual = computeFnv1aChecksum(checkStr);
          if (
            actual !== parsedJson.checksum.toLowerCase() &&
            !hasRecognizableSaveKeys(parsedJson.data as Record<string, unknown>)
          ) {
            return {
              ok: false,
              error: 'Exported JSON file failed integrity validation.',
            };
          }
        }
        rawPayload = parsedJson.data;
        envelopeInputConfig = parsedJson.inputConfig;
        envelopeSuspendedRun = parsedJson.suspendedRun;
      } else {
        rawPayload = parsedJson;
      }
    } else {
      return {
        ok: false,
        error:
          'Unrecognized format — Save Code must start with "PNGMON1:" or be valid .json save data.',
      };
    }

    if (
      !rawPayload ||
      typeof rawPayload !== 'object' ||
      Array.isArray(rawPayload) ||
      !hasRecognizableSaveKeys(rawPayload as Record<string, unknown>)
    ) {
      return {
        ok: false,
        error:
          'JSON does not contain valid PNGMon Rogue Dungeon save fields (bankedCodeEchoes, kennelRoster, buildings).',
      };
    }

    const {save: migratedSave} = sanitizeAndMigrateTownSave(rawPayload);
    const mergedControls =
      envelopeInputConfig &&
      typeof envelopeInputConfig === 'object' &&
      !Array.isArray(envelopeInputConfig)
        ? sanitizeControlConfig(envelopeInputConfig)
        : migratedSave.controlConfig;
    const save: TownSaveState = mergedControls
      ? {...migratedSave, controlConfig: mergedControls}
      : migratedSave;
    const rawSuspended =
      envelopeSuspendedRun ??
      (rawPayload as {suspendedRun?: unknown}).suspendedRun;
    const suspendedRun = rawSuspended ? sanitizeSuspendedRun(rawSuspended) : null;
    const mergedDiscoveredRelics = normalizeDiscoveredRelics([
      ...(save.discoveredRelics ?? []),
      ...(suspendedRun ? suspendedRun.relics.map((r) => r.itemId) : []),
    ]);
    const finalSave: TownSaveState = {
      ...save,
      discoveredRelics: mergedDiscoveredRelics,
    };
    const suspendedRunInfo = suspendedRun
      ? getSuspendedRunSummary(suspendedRun)
      : null;
    return {
      ok: true,
      save: finalSave,
      suspendedRun,
      summary: {
        speciesCount: finalSave.kennelRoster.length,
        encounteredGodCount: finalSave.encounteredGodIds.length,
        loggedCount: getLoggedSpeciesCount(finalSave),
        relicsDiscoveredCount: finalSave.discoveredRelics.length,
        ce: finalSave.bankedCodeEchoes,
        buildingCount: finalSave.buildings.length,
        runs: finalSave.totalRuns,
        suspendedRunInfo,
      },
    };
  } catch {
    return {
      ok: false,
      error:
        'Could not parse Save Data. Make sure the full PNGMON1 code or JSON file was pasted.',
    };
  }
}

export function loadTownSave(): TownSaveState {
  const fallback = createDefaultTownSave();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(TOWN_SAVE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const {save, migrated} = sanitizeAndMigrateTownSave(parsed);
    if (migrated) {
      saveTownSave(save);
    }
    return save;
  } catch {
    return fallback;
  }
}

export function saveTownSave(state: TownSaveState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const normalized: TownSaveState = {
      ...state,
      discoveredRelics: normalizeDiscoveredRelics(state.discoveredRelics),
    };
    window.localStorage.setItem(TOWN_SAVE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function resetTownSave(): TownSaveState {
  const fresh = createDefaultTownSave();
  saveTownSave(fresh);
  return fresh;
}

export function createSavedMonsterUid(speciesId: number): string {
  return getUnlockUid(speciesId);
}

// ============================================================================
// TOWN CAMERA (PAN / ZOOM / FIT VIEW) & WORLD COORDINATE PROJECTION
// ============================================================================

export interface TownCamera {
  x: number; // world center X
  y: number; // world center Y
  zoom: number; // 0.65..1.8
}

export function computeFitTownCamera(viewW: number, viewH: number): TownCamera {
  const safeW = Math.max(200, viewW);
  const safeH = Math.max(140, viewH);
  const padX = Math.min(36, Math.max(10, Math.round(safeW * 0.03)));
  const padY = Math.min(36, Math.max(10, Math.round(safeH * 0.03)));
  const totalW = TOWN_WORLD_W + 84;
  const totalH = TOWN_WORLD_H + 84;
  const fitZoom = Math.min(
    Math.max(120, safeW - padX) / totalW,
    Math.max(100, safeH - padY) / totalH,
  );
  const clamped = Math.max(TOWN_MIN_ZOOM, Math.min(TOWN_MAX_ZOOM, fitZoom));
  return {
    x: TOWN_WORLD_CENTER_X,
    y: TOWN_WORLD_CENTER_Y,
    zoom: clamped,
  };
}

export function clampTownCamera(
  cam: TownCamera,
  viewW: number,
  viewH: number,
): TownCamera {
  const zoom = Math.max(TOWN_MIN_ZOOM, Math.min(TOWN_MAX_ZOOM, cam.zoom));
  const marginX = Math.max(140, (viewW / (2 * zoom)) * 0.45);
  const marginY = Math.max(120, (viewH / (2 * zoom)) * 0.45);
  const minX = TOWN_WORLD_MIN_X + TOWN_WORLD_W * 0.12 - marginX;
  const maxX = TOWN_WORLD_MIN_X + TOWN_WORLD_W * 0.88 + marginX;
  const minY = TOWN_WORLD_MIN_Y + TOWN_WORLD_H * 0.12 - marginY;
  const maxY = TOWN_WORLD_MIN_Y + TOWN_WORLD_H * 0.88 + marginY;
  return {
    x: Math.max(minX, Math.min(maxX, cam.x)),
    y: Math.max(minY, Math.min(maxY, cam.y)),
    zoom,
  };
}

export function screenToTownWorld(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  cam: TownCamera,
): {wx: number; wy: number} {
  const sx = clientX - rect.left;
  const sy = clientY - rect.top;
  const wx = (sx - rect.width / 2) / cam.zoom + cam.x;
  const wy = (sy - rect.height / 2) / cam.zoom + cam.y;
  return {wx, wy};
}

export function screenToTownGrid(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  cam: TownCamera,
): {gx: number; gy: number; inBounds: boolean} {
  const {wx, wy} = screenToTownWorld(clientX, clientY, rect, cam);
  const gx = Math.floor(wx / TOWN_TILE_SIZE);
  const gy = Math.floor(wy / TOWN_TILE_SIZE);
  const inBounds =
    gx >= TOWN_MIN_GX &&
    gx <= TOWN_MAX_GX &&
    gy >= TOWN_MIN_GY &&
    gy <= TOWN_MAX_GY;
  return {gx, gy, inBounds};
}

export function getDividendBeaconWorldPos(save: TownSaveState): {
  wx: number;
  wy: number;
} {
  const harvester = save.buildings.find((b) => b.type === 'echo_harvester');
  if (harvester) {
    return {
      wx: (harvester.gx + 1) * TOWN_TILE_SIZE,
      wy: (harvester.gy + 0.35) * TOWN_TILE_SIZE,
    };
  }
  return {
    wx: 8 * TOWN_TILE_SIZE,
    wy: 3.3 * TOWN_TILE_SIZE,
  };
}

// ============================================================================
// LIVING TOWN RESIDENTS (UP TO 8 WANDERING UNLOCKED PNGMONS)
// ============================================================================

export interface TownResident {
  uid: string;
  speciesId: number;
  gx: number;
  gy: number;
  vx: number;
  vy: number;
  facing: 'left' | 'right';
  waitTimer: number;
  bubbleText: string | null;
  bubbleColor: string;
  bubbleTimer: number;
  giftCooldown: number;
  anim: MonsterAnimState;
}

function isResidentWalkableTile(
  save: TownSaveState,
  gx: number,
  gy: number,
  bounds?: UnlockedSectorBounds,
): boolean {
  const b = bounds ?? getUnlockedSectorBounds(save);
  if (!isTileUnlocked(gx, gy, b)) return false;
  if (isPortalTile(gx, gy)) return false;
  if (getBuildingAtTile(save.buildings, gx, gy)) return false;
  const dHit = getDecorAtTile(save.decor, gx, gy);
  if (dHit && !DECOR_DEFS[dHit.type].walkable) return false;
  return true;
}

export function syncTownResidents(
  existing: TownResident[],
  save: TownSaveState,
): TownResident[] {
  const desiredIds: number[] = [];
  const seen = new Set<number>();
  const staffedUids = getAllAssignedWorkerUids(save);
  const bounds = getUnlockedSectorBounds(save);

  // 1. Prioritize active 3-slot squad first
  const byUid = new Map(save.kennelRoster.map((m) => [m.uid, m]));
  for (const uid of save.activeSquadIds) {
    const mon = byUid.get(uid);
    if (mon && !isUntameableSpecies(mon.speciesId) && !seen.has(mon.speciesId)) {
      seen.add(mon.speciesId);
      desiredIds.push(mon.speciesId);
    }
  }
  // 2. Then recently unlocked unassigned Kennel species up to 8 roaming residents total
  for (let i = save.kennelRoster.length - 1; i >= 0 && desiredIds.length < 8; i--) {
    const mon = save.kennelRoster[i];
    if (
      !staffedUids.has(mon.uid) &&
      !isUntameableSpecies(mon.speciesId) &&
      !seen.has(mon.speciesId)
    ) {
      seen.add(mon.speciesId);
      desiredIds.push(mon.speciesId);
    }
  }
  // If no unlocked species yet (fresh visit before first delve), spawn 2 friendly preview guides
  if (desiredIds.length === 0) {
    desiredIds.push(STARTER_SPECIES_ID, 1);
  }

  const existingBySpecies = new Map(existing.map((r) => [r.speciesId, r]));
  const roadSpots = Object.keys(save.roads ?? {})
    .map((k) => {
      const [x, y] = k.split(',').map(Number);
      return {gx: x, gy: y};
    })
    .filter((pt) => isResidentWalkableTile(save, pt.gx, pt.gy));

  const fallbackSpots: Array<{gx: number; gy: number}> = [
    {gx: 7, gy: 3},
    {gx: 8, gy: 3},
    {gx: 6, gy: 4},
    {gx: 9, gy: 4},
    {gx: 5, gy: 5},
    {gx: 10, gy: 5},
    {gx: 7, gy: 6},
    {gx: 8, gy: 6},
  ];

  return desiredIds.map((spId, idx) => {
    const prev = existingBySpecies.get(spId);
    if (prev && isResidentWalkableTile(save, prev.gx, prev.gy)) {
      return prev;
    }
    const pool = roadSpots.length > 0 ? roadSpots : fallbackSpots;
    const pick =
      pool[idx % pool.length] ??
      fallbackSpots[idx % fallbackSpots.length] ?? {gx: 7, gy: 3};
    const spot = isResidentWalkableTile(save, pick.gx, pick.gy)
      ? pick
      : {gx: 7, gy: 3};
    return {
      uid: `res_${spId}`,
      speciesId: spId,
      gx: spot.gx,
      gy: spot.gy,
      vx: spot.gx,
      vy: spot.gy,
      facing: idx % 2 === 0 ? 'right' : 'left',
      waitTimer: 0.6 + (idx % 4) * 0.55,
      bubbleText: null,
      bubbleColor: '#fde047',
      bubbleTimer: 0,
      giftCooldown: 0,
      anim: createMonsterAnimState(spot.gx, spot.gy),
    };
  });
}

export function updateTownResidents(
  residents: TownResident[],
  save: TownSaveState,
  dt: number,
): void {
  const roads = save.roads ?? {};
  const decor = save.decor ?? {};
  const buildings = save.buildings ?? [];

  // Points of interest: Fountains, Data Trees, Monster Kennel, Training Dojo
  const pois: Array<{gx: number; gy: number}> = [];
  for (const [k, dType] of Object.entries(decor)) {
    if (dType === 'crystal_fountain' || dType === 'data_tree' || dType === 'bench_plaza') {
      const [x, y] = k.split(',').map(Number);
      pois.push({gx: x, gy: y});
    }
  }
  for (const b of buildings) {
    if (b.type === 'monster_kennel' || b.type === 'training_dojo') {
      pois.push({gx: b.gx + 1, gy: b.gy + 2});
    }
  }

  for (const r of residents) {
    const step = advanceMonsterAnim(r.anim, dt, r.gx, r.gy);
    r.vx = step.visualX;
    r.vy = step.visualY;

    if (r.bubbleTimer > 0) {
      r.bubbleTimer = Math.max(0, r.bubbleTimer - dt);
      if (r.bubbleTimer === 0) r.bubbleText = null;
    }
    if (r.giftCooldown > 0) {
      r.giftCooldown = Math.max(0, r.giftCooldown - dt);
    }

    if (step.isMoving) continue;
    const standingDecor = getDecorAtTile(decor, r.gx, r.gy);
    const speedFactor =
      standingDecor && DECOR_DEFS[standingDecor.type].speedBoost ? 1.85 : 1;
    r.waitTimer -= dt * speedFactor;
    if (r.waitTimer > 0) continue;

    // Pause longer to sit & relax on Cyber-Bench Plaza, zip faster across PCB Plaza Tiles!
    if (standingDecor?.type === 'bench_plaza') {
      r.waitTimer = 2.6 + Math.random() * 2.2;
    } else if (standingDecor?.type === 'pcb_plaza') {
      r.waitTimer = 0.45 + Math.random() * 0.65;
    } else {
      r.waitTimer = 1.0 + Math.random() * 1.6;
    }

    const bounds = getUnlockedSectorBounds(save);
    const candidates: Array<{gx: number; gy: number; weight: number}> = [];
    for (const d of ORTHO_DIRS) {
      const nx = r.gx + d.dx;
      const ny = r.gy + d.dy;
      if (!isResidentWalkableTile(save, nx, ny, bounds)) continue;
      if (
        residents.some(
          (other) => other.uid !== r.uid && other.gx === nx && other.gy === ny,
        )
      ) {
        continue;
      }
      let w = 1.0;
      const rk = roads[tileKey(nx, ny)];
      if (rk === 'road') w += 4.2;
      else if (rk === 'conduit') w += 2.2;

      const decNext = getDecorAtTile(decor, nx, ny);
      if (decNext?.type === 'pcb_plaza') w += 3.8;
      else if (decNext?.type === 'bench_plaza') w += 3.0;
      else if (decNext?.type === 'neon_archway') w += 3.5;

      for (const p of pois) {
        const dist = Math.abs(nx - p.gx) + Math.abs(ny - p.gy);
        if (dist <= 2) w += 2.2;
      }
      candidates.push({gx: nx, gy: ny, weight: w});
    }

    if (candidates.length === 0) continue;
    let totalW = 0;
    for (const c of candidates) totalW += c.weight;
    let roll = Math.random() * totalW;
    let chosen = candidates[0];
    for (const c of candidates) {
      roll -= c.weight;
      if (roll <= 0) {
        chosen = c;
        break;
      }
    }

    const dx = chosen.gx - r.gx;
    if (dx !== 0) r.facing = dx > 0 ? 'right' : 'left';
    const prevGx = r.gx;
    const prevGy = r.gy;
    r.gx = chosen.gx;
    r.gy = chosen.gy;
    triggerMonsterStep(r.anim, prevGx, prevGy, chosen.gx, chosen.gy);
  }
}

export function hitTestTownResident(
  residents: TownResident[],
  wx: number,
  wy: number,
): TownResident | null {
  for (let i = residents.length - 1; i >= 0; i--) {
    const r = residents[i];
    const cx = (r.vx + 0.5) * TOWN_TILE_SIZE;
    const cy = (r.vy + 0.52) * TOWN_TILE_SIZE;
    if (Math.hypot(wx - cx, wy - cy) <= TOWN_TILE_SIZE * 0.48) {
      return r;
    }
  }
  return null;
}

// ============================================================================
// 16-BIT CITY BUILDER CANVAS RENDERER (ROADS, CONDUITS, DECOR, SYNERGIES, RESIDENTS)
// ============================================================================

export interface TownRenderOverlayState {
  placingType: BuildingType | null;
  paintingRoad: RoadTileType | null;
  paintingDecor: DecorTileType | null;
  eraseMode: boolean;
  moveMode: boolean;
  movingBuildingId: string | null;
  selectedBuildingId: string | null;
  hoverGrid: {gx: number; gy: number} | null;
  hoverPortal: boolean;
  portalSelected: boolean;
  showSynergies: boolean;
  controllerCursor?: {gx: number; gy: number} | null;
  turretZaps?: TownTurretZapFx[];
  floatingPopups?: TownFloatingPopup[];
  workerBubbles?: TownWorkerBubble[];
}

// ============================================================================
// OFFSCREEN STATIC TOWN TERRAIN CACHE (Baked ONLY on grid/road/layout changes)
// ============================================================================

const TOWN_TERRAIN_PAD = 36;
const TOWN_TERRAIN_CACHE_W = TOWN_WORLD_W + TOWN_TERRAIN_PAD * 2;
const TOWN_TERRAIN_CACHE_H = TOWN_WORLD_H + TOWN_TERRAIN_PAD * 2;

let townTerrainCacheCanvas: HTMLCanvasElement | null = null;
let townTerrainCacheKey = '';
let townConnectedConduitCoords: Array<{
  gx: number;
  gy: number;
  hasHoriz: boolean;
  hasVert: boolean;
}> = [];
let townLockedPulseCoords: Array<{gx: number; gy: number; hash: number}> = [];

/**
 * Releases the Cyber City Hub offscreen terrain canvas cleanly when leaving Town Hub.
 */
export function disposeTownTerrainCache(): void {
  if (townTerrainCacheCanvas) {
    townTerrainCacheCanvas.width = 1;
    townTerrainCacheCanvas.height = 1;
    townTerrainCacheCanvas = null;
  }
  townTerrainCacheKey = '';
  townConnectedConduitCoords = [];
  townLockedPulseCoords = [];
}

function buildTownTerrainCacheKey(
  save: TownSaveState,
  metrics: TownMetrics,
): string {
  const b = metrics.unlockedBounds;
  const roads = save.roads ?? {};
  const decor = save.decor ?? {};
  const roadParts = Object.keys(roads)
    .sort()
    .map(
      (k) =>
        `${k}:${roads[k] === 'conduit' ? 'c' : 'r'}:${metrics.connectedRoadKeys.has(k) ? 1 : 0}`,
    )
    .join(';');
  const bldParts = save.buildings
    .map((bld) => {
      const fp = getBuildingFootprint(bld.type);
      return `${bld.gx},${bld.gy},${fp.w}x${fp.h}`;
    })
    .sort()
    .join(';');
  const decorParts = Object.keys(decor)
    .sort()
    .map((k) => `${k}:${decor[k]}`)
    .join(';');
  return `${b.minGx},${b.maxGx},${b.minGy},${b.maxGy},${b.nextMilestone ?? 'M'}|R:${roadParts}|B:${bldParts}|D:${decorParts}`;
}

function drawStaticRoadOrConduitTile(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  tx: number,
  ty: number,
  tileSize: number,
  kind: RoadTileType,
  roads: Record<string, RoadTileType>,
  buildingOccSet: Set<string>,
  isConnectedToPortal: boolean,
): {n: boolean; e: boolean; s: boolean; w: boolean} {
  const connectsTo = (nx: number, ny: number): boolean => {
    if (
      nx < TOWN_MIN_GX ||
      nx > TOWN_MAX_GX ||
      ny < TOWN_MIN_GY ||
      ny > TOWN_MAX_GY
    ) {
      return false;
    }
    const nk = tileKey(nx, ny);
    if (roads[nk]) return true;
    if (isPortalTile(nx, ny)) return true;
    if (buildingOccSet.has(nk)) return true;
    return false;
  };

  const n = connectsTo(gx, gy - 1);
  const e = connectsTo(gx + 1, gy);
  const s = connectsTo(gx, gy + 1);
  const w = connectsTo(gx - 1, gy);
  const mid = tileSize / 2;

  ctx.save();
  if (kind === 'road') {
    // 16-bit Auto-tiling Cyber-Cobblestone Circuit Road with crisp curbs & glowing copper/cyan centerlines
    const armHalf = 19;
    const curbColor = '#0c1322';
    const stoneFill = '#24304a';
    const stoneHi = '#324264';
    const lineColor = isConnectedToPortal
      ? 'rgba(56, 189, 248, 0.72)'
      : 'rgba(245, 158, 11, 0.55)';

    // Outer dark curb pass
    ctx.fillStyle = curbColor;
    ctx.fillRect(
      tx + mid - armHalf - 3,
      ty + mid - armHalf - 3,
      (armHalf + 3) * 2,
      (armHalf + 3) * 2,
    );
    if (n) ctx.fillRect(tx + mid - armHalf - 3, ty, (armHalf + 3) * 2, mid);
    if (s) ctx.fillRect(tx + mid - armHalf - 3, ty + mid, (armHalf + 3) * 2, mid);
    if (w) ctx.fillRect(tx, ty + mid - armHalf - 3, mid, (armHalf + 3) * 2);
    if (e) ctx.fillRect(tx + mid, ty + mid - armHalf - 3, mid, (armHalf + 3) * 2);

    // Main slate cobblestone road fill
    ctx.fillStyle = stoneFill;
    ctx.fillRect(tx + mid - armHalf, ty + mid - armHalf, armHalf * 2, armHalf * 2);
    if (n) ctx.fillRect(tx + mid - armHalf, ty, armHalf * 2, mid);
    if (s) ctx.fillRect(tx + mid - armHalf, ty + mid, armHalf * 2, mid);
    if (w) ctx.fillRect(tx, ty + mid - armHalf, mid, armHalf * 2);
    if (e) ctx.fillRect(tx + mid, ty + mid - armHalf, mid, armHalf * 2);

    // Subtle cobblestone pixel block highlights
    ctx.fillStyle = stoneHi;
    ctx.fillRect(tx + mid - 12, ty + mid - 12, 9, 6);
    ctx.fillRect(tx + mid + 4, ty + mid + 5, 10, 6);
    if (n) ctx.fillRect(tx + mid - 11, ty + 6, 8, 7);
    if (s) ctx.fillRect(tx + mid + 3, ty + tileSize - 14, 8, 7);
    if (w) ctx.fillRect(tx + 6, ty + mid + 3, 8, 7);
    if (e) ctx.fillRect(tx + tileSize - 14, ty + mid - 10, 8, 7);

    // Glowing recessed circuit strip centerline
    ctx.fillStyle = lineColor;
    ctx.fillRect(tx + mid - 2, ty + mid - 2, 4, 4);
    if (n) ctx.fillRect(tx + mid - 1.5, ty, 3, mid);
    if (s) ctx.fillRect(tx + mid - 1.5, ty + mid, 3, mid);
    if (w) ctx.fillRect(tx, ty + mid - 1.5, mid, 3);
    if (e) ctx.fillRect(tx + mid, ty + mid - 1.5, mid, 3);
  } else {
    // Auto-tiling Power Conduit PCB Bus Rail (static housing & core trace; sparks animate dynamically on top)
    const railHalf = 11;

    // Recessed metallic housing trench
    ctx.fillStyle = '#091224';
    ctx.fillRect(
      tx + mid - railHalf - 2,
      ty + mid - railHalf - 2,
      (railHalf + 2) * 2,
      (railHalf + 2) * 2,
    );
    if (n) ctx.fillRect(tx + mid - railHalf - 2, ty, (railHalf + 2) * 2, mid);
    if (s) ctx.fillRect(tx + mid - railHalf - 2, ty + mid, (railHalf + 2) * 2, mid);
    if (w) ctx.fillRect(tx, ty + mid - railHalf - 2, mid, (railHalf + 2) * 2);
    if (e) ctx.fillRect(tx + mid, ty + mid - railHalf - 2, mid, (railHalf + 2) * 2);

    // Brushed cobalt bus housing
    ctx.fillStyle = '#142a4c';
    ctx.fillRect(tx + mid - railHalf, ty + mid - railHalf, railHalf * 2, railHalf * 2);
    if (n) ctx.fillRect(tx + mid - railHalf, ty, railHalf * 2, mid);
    if (s) ctx.fillRect(tx + mid - railHalf, ty + mid, railHalf * 2, mid);
    if (w) ctx.fillRect(tx, ty + mid - railHalf, mid, railHalf * 2);
    if (e) ctx.fillRect(tx + mid, ty + mid - railHalf, mid, railHalf * 2);

    // Static electric-cyan core trace
    ctx.fillStyle = isConnectedToPortal
      ? 'rgba(34, 211, 238, 0.84)'
      : 'rgba(56, 189, 248, 0.42)';
    ctx.fillRect(tx + mid - 4, ty + mid - 4, 8, 8);
    if (n) ctx.fillRect(tx + mid - 3, ty, 6, mid);
    if (s) ctx.fillRect(tx + mid - 3, ty + mid, 6, mid);
    if (w) ctx.fillRect(tx, ty + mid - 3, mid, 6);
    if (e) ctx.fillRect(tx + mid, ty + mid - 3, mid, 6);

    // Center gold/white energy node
    ctx.fillStyle = isConnectedToPortal ? '#ecfeff' : '#94a3b8';
    ctx.fillRect(tx + mid - 2, ty + mid - 2, 4, 4);
  }
  ctx.restore();
  return {n, e, s, w};
}

function getOrBakeTownTerrainCache(
  save: TownSaveState,
  metrics: TownMetrics,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = buildTownTerrainCacheKey(save, metrics);
  if (
    townTerrainCacheCanvas &&
    townTerrainCacheKey === key &&
    townTerrainCacheCanvas.width === TOWN_TERRAIN_CACHE_W &&
    townTerrainCacheCanvas.height === TOWN_TERRAIN_CACHE_H
  ) {
    return townTerrainCacheCanvas;
  }

  const off = townTerrainCacheCanvas ?? document.createElement('canvas');
  if (off.width !== TOWN_TERRAIN_CACHE_W) off.width = TOWN_TERRAIN_CACHE_W;
  if (off.height !== TOWN_TERRAIN_CACHE_H) off.height = TOWN_TERRAIN_CACHE_H;
  const tctx = off.getContext('2d');
  if (!tctx) return null;

  tctx.imageSmoothingEnabled = false;
  tctx.clearRect(0, 0, TOWN_TERRAIN_CACHE_W, TOWN_TERRAIN_CACHE_H);

  const bounds = metrics.unlockedBounds;
  const pad = TOWN_TERRAIN_PAD;
  const worldLeft = TOWN_WORLD_MIN_X;
  const worldTop = TOWN_WORLD_MIN_Y;
  const roads = save.roads ?? {};
  const decor = save.decor ?? {};

  // Precompute O(1) occupied tile sets for buildings & decor once per bake
  const buildingOccSet = new Set<string>();
  for (const b of save.buildings) {
    const fp = getBuildingFootprint(b.type);
    for (let dy = 0; dy < fp.h; dy++) {
      for (let dx = 0; dx < fp.w; dx++) {
        buildingOccSet.add(tileKey(b.gx + dx, b.gy + dy));
      }
    }
  }
  const decorOccSet = new Set<string>();
  for (const [dk, dType] of Object.entries(decor)) {
    const [ox, oy] = dk.split(',').map(Number);
    if (!Number.isFinite(ox) || !Number.isFinite(oy)) continue;
    const fp = getDecorFootprint(dType);
    for (let dy = 0; dy < fp.h; dy++) {
      for (let dx = 0; dx < fp.w; dx++) {
        decorOccSet.add(tileKey(ox + dx, oy + dy));
      }
    }
  }

  tctx.save();
  tctx.translate(pad - worldLeft, pad - worldTop);

  // 1. Outer 18x14 Motherboard Chassis Perimeter
  tctx.fillStyle = '#070e1d';
  tctx.fillRect(
    worldLeft - pad,
    worldTop - pad,
    TOWN_WORLD_W + pad * 2,
    TOWN_WORLD_H + pad * 2,
  );
  tctx.strokeStyle = '#18345c';
  tctx.lineWidth = 4;
  tctx.strokeRect(
    worldLeft - pad,
    worldTop - pad,
    TOWN_WORLD_W + pad * 2,
    TOWN_WORLD_H + pad * 2,
  );

  // Subtle cyan motherboard trace border
  tctx.strokeStyle = 'rgba(34, 211, 238, 0.2)';
  tctx.lineWidth = 2;
  tctx.strokeRect(
    worldLeft - pad + 12,
    worldTop - pad + 12,
    TOWN_WORLD_W + pad * 2 - 24,
    TOWN_WORLD_H + pad * 2 - 24,
  );

  // Inner board foundation slab
  tctx.fillStyle = '#0b1426';
  tctx.fillRect(
    worldLeft - 8,
    worldTop - 8,
    TOWN_WORLD_W + 16,
    TOWN_WORLD_H + 16,
  );
  tctx.strokeStyle = '#1e3a63';
  tctx.lineWidth = 3;
  tctx.strokeRect(
    worldLeft - 8,
    worldTop - 8,
    TOWN_WORLD_W + 16,
    TOWN_WORLD_H + 16,
  );

  // 2. Bake 18x14 Base Grid (Unlocked PCB Tiles + Static Locked Corrupted Silicon)
  const nextLockedPulses: Array<{gx: number; gy: number; hash: number}> = [];
  for (let gy = TOWN_MIN_GY; gy <= TOWN_MAX_GY; gy++) {
    for (let gx = TOWN_MIN_GX; gx <= TOWN_MAX_GX; gx++) {
      const tx = gx * TOWN_TILE_SIZE;
      const ty = gy * TOWN_TILE_SIZE;
      const k = tileKey(gx, gy);

      if (!isTileUnlocked(gx, gy, bounds)) {
        drawLockedSiliconTile(tctx, gx, gy, tx, ty, TOWN_TILE_SIZE, 0);
        const hash = Math.abs((gx * 37 + gy * 71) % 29);
        if (hash % 4 === 0) {
          nextLockedPulses.push({gx, gy, hash});
        }
        continue;
      }

      const isEdge =
        gx === bounds.minGx ||
        gx === bounds.maxGx ||
        gy === bounds.minGy ||
        gy === bounds.maxGy;
      if (isEdge) {
        tctx.fillStyle = (gx + gy) % 2 === 0 ? '#0e223d' : '#102747';
      } else {
        tctx.fillStyle = (gx + gy) % 2 === 0 ? '#0f203a' : '#122645';
      }
      tctx.fillRect(tx, ty, TOWN_TILE_SIZE, TOWN_TILE_SIZE);

      tctx.strokeStyle = 'rgba(34, 211, 238, 0.13)';
      tctx.lineWidth = 1;
      tctx.strokeRect(
        tx + 0.5,
        ty + 0.5,
        TOWN_TILE_SIZE - 1,
        TOWN_TILE_SIZE - 1,
      );

      if (
        !roads[k] &&
        !decorOccSet.has(k) &&
        !isPortalTile(gx, gy) &&
        !buildingOccSet.has(k) &&
        Math.abs(gx * 11 + gy * 17) % 5 === 0
      ) {
        tctx.fillStyle = 'rgba(34, 211, 238, 0.18)';
        tctx.fillRect(tx + 14, ty + 18, 4, 4);
        tctx.fillRect(tx + 20, ty + 20, 3, 3);
      }
    }
  }

  // Unlocked sector cyan border & locked silicon milestone hint banner
  const sectorX = bounds.minGx * TOWN_TILE_SIZE;
  const sectorY = bounds.minGy * TOWN_TILE_SIZE;
  const sectorW = bounds.cols * TOWN_TILE_SIZE;
  const sectorH = bounds.rows * TOWN_TILE_SIZE;
  tctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
  tctx.lineWidth = 2.5;
  tctx.strokeRect(sectorX + 1, sectorY + 1, sectorW - 2, sectorH - 2);

  if (bounds.nextMilestone !== null) {
    const hintText = `LOCKED SILICON · CLEAR 25F / 50F / 75F TO RECLAIM SECTOR (NEXT: ${bounds.nextMilestone}F)`;
    tctx.save();
    tctx.font = '700 11px "JetBrains Mono", "Consolas", monospace';
    const tw = Math.ceil(tctx.measureText(hintText).width);
    const pw = tw + 20;
    const bx = Math.round(TOWN_WORLD_CENTER_X - pw / 2);
    const by = Math.round(worldTop + TOWN_WORLD_H - 24);
    tctx.fillStyle = 'rgba(5, 9, 18, 0.94)';
    tctx.fillRect(bx, by, pw, 20);
    tctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
    tctx.lineWidth = 1.25;
    tctx.strokeRect(bx + 0.5, by + 0.5, pw - 1, 19);
    tctx.fillStyle = '#fda4af';
    tctx.textAlign = 'center';
    tctx.fillText(hintText, TOWN_WORLD_CENTER_X, by + 13.5);
    tctx.restore();
  }

  // 3. Bake Static Auto-Tiling Roads & Power Conduits
  const nextConduitCoords: Array<{
    gx: number;
    gy: number;
    hasHoriz: boolean;
    hasVert: boolean;
  }> = [];
  for (let gy = TOWN_MIN_GY; gy <= TOWN_MAX_GY; gy++) {
    for (let gx = TOWN_MIN_GX; gx <= TOWN_MAX_GX; gx++) {
      const k = tileKey(gx, gy);
      const rKind = roads[k];
      if (!rKind) continue;
      const isConnected = metrics.connectedRoadKeys.has(k);
      const conn = drawStaticRoadOrConduitTile(
        tctx,
        gx,
        gy,
        gx * TOWN_TILE_SIZE,
        gy * TOWN_TILE_SIZE,
        TOWN_TILE_SIZE,
        rKind,
        roads,
        buildingOccSet,
        isConnected,
      );
      if (rKind === 'conduit' && isConnected) {
        nextConduitCoords.push({
          gx,
          gy,
          hasHoriz: conn.e || conn.w,
          hasVert: conn.n || conn.s,
        });
      }
    }
  }

  tctx.restore();

  townTerrainCacheCanvas = off;
  townTerrainCacheKey = key;
  townConnectedConduitCoords = nextConduitCoords;
  townLockedPulseCoords = nextLockedPulses;
  return off;
}

// Isometric decor sprites & animations live in src/game/townDecorRenderer.ts


export function drawBuildingPixelSprite(
  ctx: CanvasRenderingContext2D,
  type: BuildingType,
  level: number,
  x: number,
  y: number,
  plotW: number,
  plotH: number,
  elapsed: number,
  assets: Record<string, HTMLImageElement | null>,
  options?: {
    isSelected?: boolean;
    isMoving?: boolean;
    isHovered?: boolean;
    isGhost?: boolean;
    ghostValid?: boolean;
    activeOverclockTier?: number;
    isConnected?: boolean;
    workerCount?: number;
  },
): void {
  const def = BUILDING_DEFS[type];
  const img = assets[def.spriteAssetId];
  const meta = BUILDING_SPRITE_META[def.spriteAssetId];
  const fallbackRatio = meta?.aspectRatio ?? 1;
  const cx = x + plotW / 2;
  const padInset = plotW <= TOWN_TILE_SIZE ? 3 : 5;
  const padX = Math.round(x + padInset);
  const padY = Math.round(y + padInset);
  const padW = Math.round(plotW - padInset * 2);
  const padH = Math.round(plotH - padInset * 2);
  const pulse = 0.55 + 0.45 * Math.sin(elapsed * 4 + x * 0.02);

  ctx.save();
  if (options?.isGhost) {
    ctx.globalAlpha = 0.6;
  }

  // 1. Beveled dark-PCB cyber-stone 2x2 foundation pad
  ctx.fillStyle = '#0b101d';
  ctx.fillRect(padX, padY, padW, padH);
  ctx.fillStyle = '#141d31';
  ctx.fillRect(padX + 3, padY + 3, padW - 6, padH - 6);

  ctx.strokeStyle = options?.isConnected
    ? 'rgba(52, 211, 153, 0.45)'
    : 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(padX + 6, padY + 6, padW - 12, padH - 12);

  const isOverclockActive =
    type === 'overclock_spire' &&
    !options?.isGhost &&
    (options?.activeOverclockTier ?? 0) > 0;

  if (isOverclockActive) {
    ctx.strokeStyle = pulse > 0.72 ? '#fbbf24' : '#f43f5e';
    ctx.globalAlpha = 0.55 + 0.4 * pulse;
    ctx.lineWidth = 3;
    ctx.strokeRect(padX + 2, padY + 2, padW - 4, padH - 4);
    ctx.globalAlpha = 1;
  } else if (level >= 2 && !options?.isGhost) {
    ctx.strokeStyle = level >= 5 ? '#facc15' : def.color;
    ctx.globalAlpha = 0.35 + 0.3 * pulse;
    ctx.lineWidth = level >= 4 ? 3 : 2;
    ctx.strokeRect(padX + 2, padY + 2, padW - 4, padH - 4);
    ctx.globalAlpha = 1;
  } else {
    ctx.strokeStyle = options?.isGhost
      ? options.ghostValid
        ? '#34d399'
        : '#f43f5e'
      : '#2e3c5e';
    ctx.lineWidth = 2;
    ctx.strokeRect(padX + 1, padY + 1, padW - 2, padH - 2);
  }

  // Corner status LEDs
  const corners = [
    {lx: padX + 5, ly: padY + 5},
    {lx: padX + padW - 10, ly: padY + 5},
    {lx: padX + 5, ly: padY + padH - 10},
    {lx: padX + padW - 10, ly: padY + padH - 10},
  ];
  for (let i = 0; i < corners.length; i++) {
    ctx.fillStyle =
      level >= 5
        ? '#fde047'
        : i < level
          ? def.color
          : 'rgba(100, 116, 139, 0.4)';
    ctx.fillRect(corners[i].lx, corners[i].ly, 5, 5);
  }

  // Grounded elliptical contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.54)';
  ctx.beginPath();
  ctx.ellipse(
    cx,
    y + plotH * 0.82,
    Math.max(4, plotW * 0.41),
    Math.max(4, plotH * 0.17),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  const maxDrawW = plotW * 0.97;
  const maxDrawH =
    type === 'data_scraper' || type === 'overclock_spire' || type === 'echo_relay'
      ? plotH * 1.4
      : type === 'depth_resonator' || type === 'aethal_archive'
        ? plotH * 1.32
        : type === 'mainframe_colosseum'
          ? plotH * 1.25
          : plotH * 1.22;
  const fitted = computeTrimmedFitBox(
    img,
    fallbackRatio,
    maxDrawW,
    maxDrawH,
    def.spriteAssetId,
  );
  const drawW = fitted.w;
  const drawH = fitted.h;
  const drawX = Math.round(cx - drawW / 2);
  const anchorBottomY = y + plotH - (plotH <= TOWN_TILE_SIZE ? 6 : 10);
  const drawY = Math.round(anchorBottomY - drawH);

  drawCrispMipmappedAsset(ctx, img, drawX, drawY, drawW, drawH, (fCtx) => {
    fCtx.fillStyle = '#0f172a';
    fCtx.fillRect(padX + 6, padY + 6, Math.max(8, padW - 12), Math.max(8, padH - 12));
    fCtx.strokeStyle = def.color;
    fCtx.lineWidth = 2.5;
    fCtx.strokeRect(padX + 6, padY + 6, Math.max(8, padW - 12), Math.max(8, padH - 12));
    fCtx.fillStyle = def.accentColor;
    fCtx.fillRect(cx - 10, y + plotH * 0.35, 20, 16);
  });

  // Animated tier particles
  if ((level >= 3 || isOverclockActive) && !options?.isGhost) {
    const sparkCount = isOverclockActive
      ? Math.max(4, (options?.activeOverclockTier ?? 1) + 2)
      : level >= 5
        ? 5
        : 3;
    for (let i = 0; i < sparkCount; i++) {
      const cycle = (elapsed * 0.7 + i / sparkCount) % 1;
      const px = cx + Math.sin(elapsed * 2.4 + i * 2.1) * (plotW * 0.36);
      const py = anchorBottomY - 14 - cycle * (drawH * 0.85);
      const sparkAlpha = Math.sin(cycle * Math.PI);
      ctx.save();
      ctx.globalAlpha = Math.max(0, sparkAlpha * 0.9);
      ctx.fillStyle =
        level >= 5 && i % 2 === 0
          ? '#fde047'
          : i % 2 === 0
            ? def.color
            : def.accentColor;
      ctx.fillRect(Math.round(px), Math.round(py), 3, 3);
      ctx.restore();
    }
  }

  // Selection / Move / Hover highlight ring
  if (options?.isMoving || options?.isSelected || options?.isHovered) {
    const selPulse = 0.65 + 0.35 * Math.sin(elapsed * 7);
    ctx.strokeStyle = options.isMoving
      ? `rgba(34, 211, 238, ${selPulse})`
      : options.isSelected
        ? '#facc15'
        : 'rgba(253, 224, 71, 0.8)';
    ctx.lineWidth = options.isMoving || options.isSelected ? 3 : 2;
    ctx.strokeRect(x + 2, y + 2, plotW - 4, plotH - 4);
  }

  // Crisp Floating Nameplate + Level Badge + tiny green/cyan Plug icon when LINKED!
  if (!options?.isGhost) {
    const ocSuffix = isOverclockActive
      ? ` T${options?.activeOverclockTier}`
      : '';
    const linkMark = options?.isConnected ? '⚡' : '';
    const isTiny = plotW <= TOWN_TILE_SIZE;
    const labelText = isTiny
      ? `${linkMark}${def.shortName.toUpperCase()} L${level}`
      : `${linkMark ? `${linkMark} ` : ''}${def.shortName.toUpperCase()} LV.${level}${ocSuffix}`;
    ctx.font = isTiny
      ? '700 9.5px "JetBrains Mono", "Consolas", monospace'
      : '700 11px "JetBrains Mono", "Consolas", monospace';
    const textW = Math.ceil(ctx.measureText(labelText).width);
    const pillW = Math.max(isTiny ? 58 : 88, textW + 12);
    const pillH = isTiny ? 15 : 18;
    const pillX = Math.round(cx - pillW / 2);
    const pillY = Math.round(y + plotH - (isTiny ? 9 : 11));

    ctx.fillStyle = isOverclockActive
      ? 'rgba(22, 5, 10, 0.96)'
      : 'rgba(3, 9, 7, 0.95)';
    ctx.fillRect(pillX, pillY, pillW, pillH);
    ctx.strokeStyle = isOverclockActive
      ? '#fbbf24'
      : options?.isConnected
        ? '#4ade80'
        : def.color;
    ctx.lineWidth = 1.25;
    ctx.strokeRect(pillX + 0.5, pillY + 0.5, pillW - 1, pillH - 1);

    ctx.textAlign = 'center';
    ctx.fillStyle = isOverclockActive
      ? '#fde047'
      : options?.isConnected
        ? '#86efac'
        : '#ecfdf5';
    ctx.fillText(labelText, cx, pillY + 13);
  }

  ctx.restore();
}

function drawDungeonPortalInGrid(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  assets: Record<string, HTMLImageElement | null>,
  hovered: boolean,
  selected: boolean,
): void {
  const px = PORTAL_ORIGIN.gx * TOWN_TILE_SIZE;
  const py = PORTAL_ORIGIN.gy * TOWN_TILE_SIZE;
  const plotPx = TOWN_TILE_SIZE * BUILDING_FOOTPRINT;
  const cx = px + plotPx / 2;
  const cy = py + plotPx / 2;
  const pulse = 0.6 + 0.4 * Math.sin(elapsed * 4.2);

  ctx.save();
  // Monumental stone dais
  ctx.fillStyle = '#0d1426';
  ctx.fillRect(px + 2, py + 2, plotPx - 4, plotPx - 4);
  ctx.strokeStyle = hovered || selected ? '#fde047' : '#22d3ee';
  ctx.lineWidth = hovered || selected ? 3.5 : 2.5;
  ctx.strokeRect(px + 2, py + 2, plotPx - 4, plotPx - 4);

  // Ambient cyan-violet aura
  ctx.save();
  ctx.globalAlpha = 0.24 + 0.14 * pulse;
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 62, 54, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a855f7';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 42, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dedicated 16-bit pixel Dungeon Portal sprite rising proudly from north gate
  const portalImg = assets.building_dungeon_portal;
  const portalMeta = BUILDING_SPRITE_META.building_dungeon_portal;
  const fit = computeTrimmedFitBox(
    portalImg,
    portalMeta?.aspectRatio ?? 782 / 822,
    plotPx * 0.98,
    plotPx * 1.18,
    'building_dungeon_portal',
  );
  const drawX = Math.round(cx - fit.w / 2);
  const drawY = Math.round(py + plotPx - 12 - fit.h);
  drawCrispMipmappedAsset(ctx, portalImg, drawX, drawY, fit.w, fit.h, (fCtx) => {
    for (let ring = 3; ring >= 1; ring--) {
      fCtx.beginPath();
      fCtx.ellipse(cx, cy, ring * 16, ring * 18, 0, 0, Math.PI * 2);
      fCtx.strokeStyle = ring % 2 === 0 ? '#22d3ee' : '#e879f9';
      fCtx.lineWidth = 3;
      fCtx.stroke();
    }
  });

  // Orbiting glowing cyan-violet vortex pixels
  for (let i = 0; i < 6; i++) {
    const ang = elapsed * 2.2 + (i * Math.PI * 2) / 6;
    const rx = cx + Math.cos(ang) * 46;
    const ry = cy - 4 + Math.sin(ang) * 34;
    ctx.fillStyle = i % 2 === 0 ? '#67e8f9' : '#e879f9';
    ctx.fillRect(Math.round(rx - 2), Math.round(ry - 2), 4, 4);
  }

  // Prominent ENTER PORTAL pill badge
  const label = '[PORTAL // DELVE]';
  ctx.font = '700 11px "JetBrains Mono", "Consolas", monospace';
  const tw = Math.ceil(ctx.measureText(label).width);
  const pw = tw + 14;
  const bx = Math.round(cx - pw / 2);
  const by = Math.round(py + plotPx - 13);
  ctx.fillStyle = hovered || selected ? '#fbbf24' : '#22d3ee';
  ctx.fillRect(bx, by, pw, 19);
  ctx.strokeStyle = '#030907';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx + 0.5, by + 0.5, pw - 1, 18);
  ctx.fillStyle = '#030907';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, by + 13.5);
  ctx.restore();
}

export function drawTownScene(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  save: TownSaveState,
  ui: TownRenderOverlayState,
  assets: Record<string, HTMLImageElement | null>,
  elapsed: number,
  camera: TownCamera,
  metrics: TownMetrics,
  residents: TownResident[],
): void {
  // 1. Deep PCB Dark-Navy Cyber City Exterior Backdrop (#050912)
  ctx.fillStyle = '#050912';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(Math.round(viewW / 2), Math.round(viewH / 2));
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  const bounds = metrics.unlockedBounds;
  const pad = TOWN_TERRAIN_PAD;
  const worldLeft = TOWN_WORLD_MIN_X;
  const worldTop = TOWN_WORLD_MIN_Y;
  const isTargetingPlot =
    ui.placingType !== null || (ui.moveMode && ui.movingBuildingId !== null);
  const movingBld = ui.movingBuildingId
    ? save.buildings.find((b) => b.id === ui.movingBuildingId) ?? null
    : null;
  const roads = save.roads ?? {};
  const decor = save.decor ?? {};

  // 2. Single-DrawImage Blit of Offscreen Cached Static Town Terrain (Board, Grid, Locked Silicon, Roads & Conduits!)
  const terrainCache = getOrBakeTownTerrainCache(save, metrics);
  if (terrainCache) {
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(terrainCache, worldLeft - pad, worldTop - pad);
    ctx.imageSmoothingEnabled = prevSmooth;
  }

  // 2b. Lightweight Dynamic Terrain Accents (Corner Cyan Beacons + Locked Silicon Flicker Pips + Active Conduit Sparks)
  const corners = [
    {x: worldLeft - 14, y: worldTop - 14},
    {x: worldLeft + TOWN_WORLD_W + 6, y: worldTop - 14},
    {x: worldLeft - 14, y: worldTop + TOWN_WORLD_H + 6},
    {x: worldLeft + TOWN_WORLD_W + 6, y: worldTop + TOWN_WORLD_H + 6},
  ];
  for (const c of corners) {
    const g = 0.6 + 0.4 * Math.sin(elapsed * 3.5 + c.x);
    ctx.fillStyle = `rgba(34, 211, 238, ${g})`;
    ctx.fillRect(c.x, c.y, 8, 8);
  }

  if (townLockedPulseCoords.length > 0) {
    for (const lp of townLockedPulseCoords) {
      const pulse =
        0.35 +
        0.45 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 2.2 + lp.hash * 0.6), 2);
      ctx.fillStyle = `rgba(244, 63, 94, ${0.28 + 0.34 * pulse})`;
      ctx.fillRect(
        lp.gx * TOWN_TILE_SIZE + Math.round(TOWN_TILE_SIZE * 0.45),
        lp.gy * TOWN_TILE_SIZE + Math.round(TOWN_TILE_SIZE * 0.45),
        5,
        5,
      );
    }
  }

  // 3. Targeting Plot Pulse Highlight (ONLY rendered while actively placing or relocating a building)
  if (isTargetingPlot) {
    const pulse = 0.18 + 0.1 * Math.sin(elapsed * 5);
    ctx.fillStyle = `rgba(34, 211, 238, ${pulse * 0.32})`;
    for (let gy = bounds.minGy; gy <= bounds.maxGy; gy++) {
      for (let gx = bounds.minGx; gx <= bounds.maxGx; gx++) {
        if (isPortalTile(gx, gy) || getBuildingAtTile(save.buildings, gx, gy)) {
          continue;
        }
        ctx.fillRect(
          gx * TOWN_TILE_SIZE + 2,
          gy * TOWN_TILE_SIZE + 2,
          TOWN_TILE_SIZE - 4,
          TOWN_TILE_SIZE - 4,
        );
      }
    }
  }

  // 4. Animated Conduit Energy Sparks + Animated Portal-Bound Cyan/Gold Road Data-Pulses
  if (townConnectedConduitCoords.length > 0) {
    const mid = TOWN_TILE_SIZE / 2;
    ctx.fillStyle = '#fef08a';
    for (const c of townConnectedConduitCoords) {
      const tx = c.gx * TOWN_TILE_SIZE;
      const ty = c.gy * TOWN_TILE_SIZE;
      const flow = (elapsed * 1.45 + (c.gx * 0.21 + c.gy * 0.37)) % 1;
      if (c.hasHoriz) {
        ctx.fillRect(
          Math.round(tx + flow * TOWN_TILE_SIZE) - 2,
          Math.round(ty + mid - 2),
          5,
          4,
        );
      }
      if (c.hasVert) {
        ctx.fillRect(
          Math.round(tx + mid - 2),
          Math.round(ty + flow * TOWN_TILE_SIZE) - 2,
          4,
          5,
        );
      }
    }
  }
  drawRoadDataPulses(
    ctx,
    roads,
    metrics.roadFlowParent,
    TOWN_TILE_SIZE,
    elapsed,
    metrics.activeSynergies.length,
  );

  // 4b. Flat ground-level PCB Plaza Tiles rendered beneath entities & residents
  for (const [k, dKind] of Object.entries(decor)) {
    if (dKind !== 'pcb_plaza') continue;
    const [gx, gy] = k.split(',').map(Number);
    const def = DECOR_DEFS[dKind];
    drawIsometricDecorSprite(ctx, {
      kind: dKind,
      spriteAssetId: def.spriteAssetId,
      width: def.width,
      height: def.height,
      color: def.color,
      tx: gx * TOWN_TILE_SIZE,
      ty: gy * TOWN_TILE_SIZE,
      tileSize: TOWN_TILE_SIZE,
      elapsed,
      assets,
    });
  }

  // 5. Hover / Variable-Size Building / Decor / Paint / Erase Preview
  let ghostBuilding: {
    type: BuildingType;
    level: number;
    gx: number;
    gy: number;
    w: number;
    h: number;
    valid: boolean;
  } | null = null;

  if (ui.hoverGrid) {
    const {gx, gy} = ui.hoverGrid;
    if (isTargetingPlot) {
      const previewType = ui.placingType ?? movingBld?.type ?? null;
      const fp = previewType
        ? getBuildingFootprint(previewType)
        : {w: BUILDING_FOOTPRINT, h: BUILDING_FOOTPRINT};
      const snapped = clampPlacementOrigin(gx, gy, fp.w, fp.h, bounds);
      const valid = canPlaceBuildingAt(
        save.buildings,
        snapped.gx,
        snapped.gy,
        ui.movingBuildingId,
        fp.w,
        fp.h,
        bounds,
      );
      if (previewType) {
        ghostBuilding = {
          type: previewType,
          level: movingBld?.level ?? 1,
          gx: snapped.gx,
          gy: snapped.gy,
          w: fp.w,
          h: fp.h,
          valid,
        };
      }
      const px = snapped.gx * TOWN_TILE_SIZE;
      const py = snapped.gy * TOWN_TILE_SIZE;
      const gw = fp.w * TOWN_TILE_SIZE;
      const gh = fp.h * TOWN_TILE_SIZE;
      ctx.save();
      ctx.fillStyle = valid
        ? 'rgba(52, 211, 153, 0.28)'
        : 'rgba(244, 63, 94, 0.32)';
      ctx.fillRect(px + 2, py + 2, gw - 4, gh - 4);
      ctx.strokeStyle = valid ? '#34d399' : '#f43f5e';
      ctx.lineWidth = 3;
      ctx.strokeRect(px + 2, py + 2, gw - 4, gh - 4);
      ctx.restore();
    } else if (ui.paintingRoad) {
      const dHit = getDecorAtTile(decor, gx, gy);
      const canPaint =
        isTileUnlocked(gx, gy, bounds) &&
        !isPortalTile(gx, gy) &&
        !getBuildingAtTile(save.buildings, gx, gy) &&
        (!dHit || Boolean(DECOR_DEFS[dHit.type].roadPassable));
      ctx.save();
      ctx.fillStyle = canPaint
        ? 'rgba(34, 211, 238, 0.25)'
        : 'rgba(244, 63, 94, 0.28)';
      ctx.fillRect(
        gx * TOWN_TILE_SIZE + 2,
        gy * TOWN_TILE_SIZE + 2,
        TOWN_TILE_SIZE - 4,
        TOWN_TILE_SIZE - 4,
      );
      ctx.strokeStyle = canPaint ? '#22d3ee' : '#f43f5e';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(
        gx * TOWN_TILE_SIZE + 2,
        gy * TOWN_TILE_SIZE + 2,
        TOWN_TILE_SIZE - 4,
        TOWN_TILE_SIZE - 4,
      );
      ctx.restore();
    } else if (ui.paintingDecor) {
      const dDef = DECOR_DEFS[ui.paintingDecor];
      const snapped = clampPlacementOrigin(
        gx,
        gy,
        dDef.width,
        dDef.height,
        bounds,
      );
      const canPlace = canPlaceDecorAt(
        save,
        ui.paintingDecor,
        snapped.gx,
        snapped.gy,
        bounds,
      );
      const gw = dDef.width * TOWN_TILE_SIZE;
      const gh = dDef.height * TOWN_TILE_SIZE;
      ctx.save();
      ctx.fillStyle = canPlace
        ? 'rgba(52, 211, 153, 0.24)'
        : 'rgba(244, 63, 94, 0.28)';
      ctx.fillRect(
        snapped.gx * TOWN_TILE_SIZE + 2,
        snapped.gy * TOWN_TILE_SIZE + 2,
        gw - 4,
        gh - 4,
      );
      ctx.strokeStyle = canPlace ? '#34d399' : '#f43f5e';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(
        snapped.gx * TOWN_TILE_SIZE + 2,
        snapped.gy * TOWN_TILE_SIZE + 2,
        gw - 4,
        gh - 4,
      );
      ctx.restore();
      drawIsometricDecorSprite(ctx, {
        kind: ui.paintingDecor,
        spriteAssetId: dDef.spriteAssetId,
        width: dDef.width,
        height: dDef.height,
        color: dDef.color,
        tx: snapped.gx * TOWN_TILE_SIZE,
        ty: snapped.gy * TOWN_TILE_SIZE,
        tileSize: TOWN_TILE_SIZE,
        elapsed,
        assets,
        isGhost: true,
        ghostValid: canPlace,
      });
    } else if (ui.eraseMode) {
      const k = tileKey(gx, gy);
      const erasable = Boolean(roads[k] || getDecorAtTile(decor, gx, gy));
      ctx.save();
      ctx.fillStyle = erasable
        ? 'rgba(244, 63, 94, 0.34)'
        : 'rgba(148, 163, 184, 0.14)';
      ctx.fillRect(
        gx * TOWN_TILE_SIZE + 2,
        gy * TOWN_TILE_SIZE + 2,
        TOWN_TILE_SIZE - 4,
        TOWN_TILE_SIZE - 4,
      );
      ctx.strokeStyle = erasable ? '#f43f5e' : '#64748b';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(
        gx * TOWN_TILE_SIZE + 2,
        gy * TOWN_TILE_SIZE + 2,
        TOWN_TILE_SIZE - 4,
        TOWN_TILE_SIZE - 4,
      );
      ctx.restore();
    } else if (
      isTileUnlocked(gx, gy, bounds) &&
      !isPortalTile(gx, gy) &&
      !getBuildingAtTile(save.buildings, gx, gy)
    ) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(
        gx * TOWN_TILE_SIZE + 2,
        gy * TOWN_TILE_SIZE + 2,
        TOWN_TILE_SIZE - 4,
        TOWN_TILE_SIZE - 4,
      );
    }
  }

  // 6. Y-Sorted Painter's Order: Portal, Buildings, Decor (non-archway), Residents, Workers, Street Events, Foreground Archways!
  type RenderableItem = {sortY: number; draw: () => void};
  const renderables: RenderableItem[] = [];

  // Portal
  renderables.push({
    sortY: (PORTAL_ORIGIN.gy + BUILDING_FOOTPRINT) * TOWN_TILE_SIZE,
    draw: () =>
      drawDungeonPortalInGrid(
        ctx,
        elapsed,
        assets,
        ui.hoverPortal,
        ui.portalSelected,
      ),
  });

  // Variable-Size Buildings
  const hoveredBld = ui.hoverGrid
    ? getBuildingAtTile(save.buildings, ui.hoverGrid.gx, ui.hoverGrid.gy)
    : null;
  for (const b of save.buildings) {
    const fp = getBuildingFootprint(b.type);
    const workerCount = (save.assignedWorkers?.[b.id] ?? []).length;
    renderables.push({
      sortY: (b.gy + fp.h) * TOWN_TILE_SIZE,
      draw: () =>
        drawBuildingPixelSprite(
          ctx,
          b.type,
          b.level,
          b.gx * TOWN_TILE_SIZE,
          b.gy * TOWN_TILE_SIZE,
          fp.w * TOWN_TILE_SIZE,
          fp.h * TOWN_TILE_SIZE,
          elapsed,
          assets,
          {
            isSelected: ui.selectedBuildingId === b.id,
            isMoving: ui.movingBuildingId === b.id,
            isHovered: hoveredBld?.id === b.id,
            activeOverclockTier:
              b.type === 'overclock_spire' ? save.activeOverclockTier : 0,
            isConnected: metrics.connectedBuildingIds.has(b.id),
            workerCount,
          },
        ),
    });
  }

  // Decor (standard Y-sorted props — pcb_plaza drawn on ground, neon_archway drawn in foreground!)
  for (const [k, dKind] of Object.entries(decor)) {
    if (dKind === 'pcb_plaza' || dKind === 'neon_archway') continue;
    const [gx, gy] = k.split(',').map(Number);
    const dDef = DECOR_DEFS[dKind];
    renderables.push({
      sortY: (gy + dDef.height - 0.08) * TOWN_TILE_SIZE,
      draw: () =>
        drawIsometricDecorSprite(ctx, {
          kind: dKind,
          spriteAssetId: dDef.spriteAssetId,
          width: dDef.width,
          height: dDef.height,
          color: dDef.color,
          tx: gx * TOWN_TILE_SIZE,
          ty: gy * TOWN_TILE_SIZE,
          tileSize: TOWN_TILE_SIZE,
          elapsed,
          assets,
        }),
    });
  }

  // Living Wandering PNGMon Residents!
  for (const res of residents) {
    const sp = getSpecies(res.speciesId);
    renderables.push({
      sortY: (res.vy + 0.95) * TOWN_TILE_SIZE,
      draw: () => {
        const img = getMonsterCanvasSource(res.speciesId, assets);
        const residentBox =
          sp.id === 152
            ? TOWN_TILE_SIZE * 0.72
            : sp.id === 153
              ? TOWN_TILE_SIZE * 0.84
              : sp.id === 154
                ? TOWN_TILE_SIZE * 0.98
                : sp.id === 155
                  ? TOWN_TILE_SIZE * 1.02
                  : TOWN_TILE_SIZE * 0.88;
        const fit = computeTrimmedFitBox(
          img,
          sp.aspectRatio,
          residentBox,
          residentBox,
          sp.spriteAssetId,
        );
        const footX = (res.vx + 0.5) * TOWN_TILE_SIZE;
        const footY = (res.vy + 0.84) * TOWN_TILE_SIZE;
        const drawn = drawArticulatedMonster({
          ctx,
          img,
          speciesId: sp.id,
          lineType: sp.lineType,
          stage: sp.stage,
          types: sp.types,
          baseFacing: sp.baseFacing,
          facing: res.facing,
          isBoss: false,
          isFinalBoss: false,
          footCenterX: footX,
          footBottomY: footY,
          tileSize: TOWN_TILE_SIZE,
          footprintSize: 1,
          w: fit.w,
          h: fit.h,
          shadowRx: Math.max(14, fit.w * 0.34),
          shadowRy: 6.5,
          hitFlash: 0,
          elapsed,
          anim: res.anim,
          drawStageAura: false,
        });

        if (res.bubbleText && res.bubbleTimer > 0) {
          const alpha = Math.min(1, res.bubbleTimer / 0.35);
          const lift = (1.6 - Math.min(1.6, res.bubbleTimer)) * 10;
          const bx = Math.round(footX);
          const by = Math.round(drawn.topY - 12 - lift);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = '700 12px "JetBrains Mono", "Consolas", monospace';
          const tw = Math.ceil(ctx.measureText(res.bubbleText).width);
          const bw = Math.max(30, tw + 12);
          ctx.fillStyle = 'rgba(3, 9, 7, 0.95)';
          ctx.fillRect(bx - bw / 2, by - 15, bw, 19);
          ctx.strokeStyle = res.bubbleColor;
          ctx.lineWidth = 1.25;
          ctx.strokeRect(bx - bw / 2 + 0.5, by - 14.5, bw - 1, 18);
          ctx.fillStyle = res.bubbleColor;
          ctx.textAlign = 'center';
          ctx.fillText(res.bubbleText, bx, by - 1.5);
          ctx.restore();
        }
      },
    });
  }

  renderables.sort((a, b) => a.sortY - b.sortY);
  for (const item of renderables) {
    item.draw();
  }

  // 6b. Staffed Building Workers (including sparring Colosseum champions!)
  const workerVisuals = buildStaffedWorkerVisuals(save);
  if (workerVisuals.length > 0) {
    drawStaffedWorkersOnCanvas(
      ctx,
      workerVisuals,
      ui.workerBubbles ?? [],
      assets,
      TOWN_TILE_SIZE,
      elapsed,
    );
  }

  // 6c. Post-Run Street Events (Glitch Pest, Packet Drop Crate, Wandering Signal Trader #60 Logic-Core)
  if ((save.activeStreetEvents?.length ?? 0) > 0) {
    drawStreetEventsOnCanvas(
      ctx,
      save.activeStreetEvents!,
      assets,
      TOWN_TILE_SIZE,
      elapsed,
    );
  }

  // 6d. Foreground Pass: Road-Passable Neon Archways drawn ABOVE roaming PNGMons passing underneath!
  for (const [k, dKind] of Object.entries(decor)) {
    if (dKind !== 'neon_archway') continue;
    const [gx, gy] = k.split(',').map(Number);
    const dDef = DECOR_DEFS[dKind];
    drawIsometricDecorSprite(ctx, {
      kind: dKind,
      spriteAssetId: dDef.spriteAssetId,
      width: dDef.width,
      height: dDef.height,
      color: dDef.color,
      tx: gx * TOWN_TILE_SIZE,
      ty: gy * TOWN_TILE_SIZE,
      tileSize: TOWN_TILE_SIZE,
      elapsed,
      assets,
    });
  }

  // Translucent variable-size ghost building on top
  if (ghostBuilding) {
    drawBuildingPixelSprite(
      ctx,
      ghostBuilding.type,
      ghostBuilding.level,
      ghostBuilding.gx * TOWN_TILE_SIZE,
      ghostBuilding.gy * TOWN_TILE_SIZE,
      ghostBuilding.w * TOWN_TILE_SIZE,
      ghostBuilding.h * TOWN_TILE_SIZE,
      elapsed,
      assets,
      {isGhost: true, ghostValid: ghostBuilding.valid},
    );
  }

  // 7. Visual Adjacency Synergy Overlay (glowing dashed cyan/gold link lines)
  const selectedType = ui.selectedBuildingId
    ? save.buildings.find((b) => b.id === ui.selectedBuildingId)?.type ?? null
    : null;
  const hoveredType = hoveredBld?.type ?? (ui.hoverPortal ? 'portal' : null);
  const focusNode = hoveredType ?? selectedType;

  if (metrics.activeSynergies.length > 0 && (ui.showSynergies || focusNode)) {
    const getCenter = (node: BuildingType | 'portal') => {
      if (node === 'portal') {
        return {
          x: (PORTAL_ORIGIN.gx + 1) * TOWN_TILE_SIZE,
          y: (PORTAL_ORIGIN.gy + 1) * TOWN_TILE_SIZE,
        };
      }
      const b = save.buildings.find((x) => x.type === node);
      if (!b) return null;
      const fp = getBuildingFootprint(b.type);
      return {
        x: (b.gx + fp.w / 2) * TOWN_TILE_SIZE,
        y: (b.gy + fp.h / 2) * TOWN_TILE_SIZE,
      };
    };

    ctx.save();
    for (const syn of metrics.activeSynergies) {
      if (
        !ui.showSynergies &&
        focusNode &&
        syn.nodeA !== focusNode &&
        syn.nodeB !== focusNode
      ) {
        continue;
      }
      const pA = getCenter(syn.nodeA);
      const pB = getCenter(syn.nodeB);
      if (!pA || !pB) continue;

      ctx.strokeStyle = syn.color;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = -elapsed * 32;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Midpoint synergy pill
      const mx = (pA.x + pB.x) / 2;
      const my = (pA.y + pB.y) / 2;
      const tag = `★ ${syn.name.toUpperCase()}`;
      ctx.font = '700 11px "JetBrains Mono", "Consolas", monospace';
      const tw = Math.ceil(ctx.measureText(tag).width);
      const pw = tw + 14;
      ctx.fillStyle = 'rgba(3, 9, 7, 0.95)';
      ctx.fillRect(mx - pw / 2, my - 10, pw, 18);
      ctx.strokeStyle = syn.color;
      ctx.lineWidth = 1.25;
      ctx.strokeRect(mx - pw / 2 + 0.5, my - 9.5, pw - 1, 17);
      ctx.fillStyle = syn.color;
      ctx.textAlign = 'center';
      ctx.fillText(tag, mx, my + 3);
    }
    ctx.restore();
  }

  // 8. Bouncing Golden Post-Run Town Dividend Crate / Beacon
  if ((save.pendingDividendCE ?? 0) > 0) {
    const pos = getDividendBeaconWorldPos(save);
    const bounce = Math.abs(Math.sin(elapsed * 4.5)) * 8;
    const bx = Math.round(pos.wx);
    const by = Math.round(pos.wy - 22 - bounce);
    const label = `COLLECT +${save.pendingDividendCE} CE`;

    ctx.save();
    // Pulsing golden halo
    const glow = 0.45 + 0.35 * Math.sin(elapsed * 6);
    ctx.fillStyle = `rgba(250, 204, 21, ${glow * 0.45})`;
    ctx.beginPath();
    ctx.arc(bx, by + 4, 26, 0, Math.PI * 2);
    ctx.fill();

    // Golden pixel crate icon
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(bx - 12, by - 4, 24, 18);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bx - 10, by - 2, 20, 14);
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx - 11.5, by - 3.5, 23, 17);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(bx - 3, by + 2, 6, 6);

    // Floating COLLECT pill
    ctx.font = '700 11px "JetBrains Mono", "Consolas", monospace';
    const tw = Math.ceil(ctx.measureText(label).width);
    const pw = tw + 16;
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bx - pw / 2, by - 27, pw, 19);
    ctx.strokeStyle = '#030907';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx - pw / 2 + 0.5, by - 26.5, pw - 1, 18);
    ctx.fillStyle = '#030907';
    ctx.textAlign = 'center';
    ctx.fillText(label, bx, by - 14);
    ctx.restore();
  }

  // 8a. Animated Firewall Turret Cyan Laser Zaps & Floating +CE Popups
  if ((ui.turretZaps?.length ?? 0) > 0 || (ui.floatingPopups?.length ?? 0) > 0) {
    drawTurretZapsAndPopups(
      ctx,
      ui.turretZaps ?? [],
      ui.floatingPopups ?? [],
    );
  }

  // 8b. Crisp Glowing Cyan Gamepad Controller Tile Cursor on 18x14 Grid
  if (ui.controllerCursor) {
    const cgx = Math.max(
      TOWN_MIN_GX,
      Math.min(TOWN_MAX_GX, ui.controllerCursor.gx),
    );
    const cgy = Math.max(
      TOWN_MIN_GY,
      Math.min(TOWN_MAX_GY, ui.controllerCursor.gy),
    );
    const cx0 = cgx * TOWN_TILE_SIZE;
    const cy0 = cgy * TOWN_TILE_SIZE;
    const pulse = 0.65 + 0.35 * Math.sin(elapsed * 8);
    const padC = 2 + Math.sin(elapsed * 7) * 1.5;
    const arm = 16;

    ctx.save();
    ctx.fillStyle = `rgba(34, 211, 238, ${0.14 + 0.08 * pulse})`;
    ctx.fillRect(cx0 + padC, cy0 + padC, TOWN_TILE_SIZE - padC * 2, TOWN_TILE_SIZE - padC * 2);

    const rx = cx0 + padC;
    const ry = cy0 + padC;
    const rw = TOWN_TILE_SIZE - padC * 2;
    const rh = TOWN_TILE_SIZE - padC * 2;

    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(rx, ry + arm);
    ctx.lineTo(rx, ry);
    ctx.lineTo(rx + arm, ry);
    ctx.moveTo(rx + rw - arm, ry);
    ctx.lineTo(rx + rw, ry);
    ctx.lineTo(rx + rw, ry + arm);
    ctx.moveTo(rx + rw, ry + rh - arm);
    ctx.lineTo(rx + rw, ry + rh);
    ctx.lineTo(rx + rw - arm, ry + rh);
    ctx.moveTo(rx + arm, ry + rh);
    ctx.lineTo(rx, ry + rh);
    ctx.lineTo(rx, ry + rh - arm);

    ctx.strokeStyle = 'rgba(2, 6, 23, 0.92)';
    ctx.lineWidth = 6.5;
    ctx.stroke();

    ctx.strokeStyle = `rgba(34, 211, 238, ${0.85 + 0.15 * pulse})`;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Small glowing center reticle pip
    ctx.fillStyle = '#ecfeff';
    ctx.fillRect(
      Math.round(cx0 + TOWN_TILE_SIZE / 2 - 2),
      Math.round(cy0 + TOWN_TILE_SIZE / 2 - 2),
      4,
      4,
    );
    ctx.restore();
  }

  // 9. Ambient Animated Fireflies / Data Motes drifting over the cyber-town
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const fx =
      worldLeft +
      (((i * 173 + elapsed * (14 + (i % 4) * 5)) % (TOWN_WORLD_W + 60)) - 30);
    const fy =
      worldTop +
      ((i * 97 + Math.sin(elapsed * 1.4 + i) * 32 + TOWN_WORLD_H) %
        TOWN_WORLD_H);
    const alpha = 0.28 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 3.1 + i * 1.7), 2);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = i % 3 === 0 ? '#fde047' : i % 2 === 0 ? '#67e8f9' : '#34d399';
    ctx.fillRect(Math.round(fx), Math.round(fy), 3, 3);
  }
  ctx.restore();

  ctx.restore();
}
