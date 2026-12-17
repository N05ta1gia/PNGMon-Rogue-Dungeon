import {
  FINAL_BOSS_SPRITE_META,
  getConfig,
  MONSTER_SPRITE_META,
  SPECIES_STATIC_ASSET_ID,
} from './constants';
import {
  createMonsterAnimState,
  MonsterAnimState,
  syncMonsterAnimPosition,
} from './monsterAnimations';
import {
  ActiveStatus,
  applyHeal,
  canUpgradeMovePath,
  clampUnitHp,
  EquippedMoveSlot,
  extractMoveSlotIds,
  getDefaultHealMove,
  getDefaultMoveLoadout,
  getMove,
  getMoveUpgrade,
  incrementMoveUpgrade,
  isMoveUpgradeable,
  MOVE_SLOT_COUNT,
  MoveElementType,
  MoveUpgradeMap,
  NEUTRAL_BASIC_STRIKE_ID,
  pickBestNextMoveForSlot,
  RecordedSkill,
  sanitizeMoveLoadoutForTypes,
} from './movesData';

export const ROSTER_VERSION = '2.2-full-155';
export const BASE_MAX_FLOOR = 20;
export const BASE_MAX_DEPTH = BASE_MAX_FLOOR;
export const MIN_DELVE_DEPTH = 5;
export const ABSOLUTE_MAX_FLOOR = 100;
export const GOD_GAUNTLET_FLOOR = 100;
export const MAX_FLOOR = BASE_MAX_FLOOR;
export const MAX_FLOORS = BASE_MAX_FLOOR;
export const MAX_MONSTER_LEVEL = 100;
export const DEPTH_RESONATOR_CAPS = [20, 50, 65, 75, 90, 100] as const;
export const DELVE_DEPTH_PRESETS = [
  20, 30, 40, 50, 65, 75, 90, 100,
] as const;
export const FLOOR_MINIBOSS_1 = 5;
export const FLOOR_MINIBOSS_2 = 10;
export const FLOOR_MINIBOSS_3 = 15;
export const FLOOR_MINIBOSS_4 = 20;
export const FLOOR_FINAL_BOSS = GOD_GAUNTLET_FLOOR;

export const BASE_RELIC_SPAWN_CHANCE = 0.25;
export const RELIC_SCRAPER_BONUS_PER_LEVEL = 0.08;
export const MAX_BASE_RELIC_SPAWN_CHANCE = 0.75;
export const DRY_FLOOR_RELIC_ESCALATION = 0.2;

export const WILD_RECRUIT_CAP_PCT = 35;
export const MINIBOSS_BASE_RECRUIT_PCT = 22;
export const MINIBOSS_RECRUIT_CAP_PCT = 45;
export const TRAP_START_FLOOR = 31;

export type DungeonTrapKind =
  | 'voltage_spike'
  | 'corrosion_leak'
  | 'stun_circuit'
  | 'warp_glitch'
  | 'firewall_drain';

export interface DungeonTrap {
  id: string;
  x: number;
  y: number;
  kind: DungeonTrapKind;
  triggered: boolean;
  revealed: boolean;
}

export const TRAP_KINDS: readonly DungeonTrapKind[] = [
  'voltage_spike',
  'corrosion_leak',
  'stun_circuit',
  'warp_glitch',
  'firewall_drain',
];

export const TRAP_META: Record<
  DungeonTrapKind,
  {
    name: string;
    shortTag: string;
    color: string;
    accentColor: string;
  }
> = {
  voltage_spike: {
    name: 'Voltage Spike Trap',
    shortTag: 'VOLT',
    color: '#facc15',
    accentColor: '#38bdf8',
  },
  corrosion_leak: {
    name: 'Corrosion Leak Trap',
    shortTag: 'ACID',
    color: '#a3e635',
    accentColor: '#fb923c',
  },
  stun_circuit: {
    name: 'Short-Circuit Trap',
    shortTag: 'STUN',
    color: '#38bdf8',
    accentColor: '#facc15',
  },
  warp_glitch: {
    name: 'Warp Glitch Trap',
    shortTag: 'WARP',
    color: '#e879f9',
    accentColor: '#22d3ee',
  },
  firewall_drain: {
    name: 'Scramble Pad Trap',
    shortTag: 'SCRM',
    color: '#f472b6',
    accentColor: '#fb7185',
  },
};

export function getEffectiveRelicSpawnChance(
  baseChance: number,
  floorsWithoutRelic: number,
): number {
  const clampedBase = Math.max(
    0,
    Math.min(
      MAX_BASE_RELIC_SPAWN_CHANCE,
      Number.isFinite(baseChance) ? baseChance : BASE_RELIC_SPAWN_CHANCE,
    ),
  );
  const dryFloors = Math.max(0, Math.floor(floorsWithoutRelic || 0));
  return Math.min(1.0, clampedBase + dryFloors * DRY_FLOOR_RELIC_ESCALATION);
}

/**
 * Exact Depth Resonator depth unlock curve:
 * - Lv. 0 (not built): 20F max
 * - Lv. 1 (built, unupgraded): up to 50F
 * - Lv. 2: up to 65F
 * - Lv. 3: up to 75F
 * - Lv. 4: up to 90F
 * - Lv. 5 (max): up to 100F (Floor 100 God Boss Gauntlet!)
 */
export function getMaxUnlockedDepth(
  depthResonatorLevelOrSave:
    | number
    | {buildings?: ReadonlyArray<{type: string; level: number}>},
): number {
  const rawLevel =
    typeof depthResonatorLevelOrSave === 'number'
      ? depthResonatorLevelOrSave
      : depthResonatorLevelOrSave?.buildings?.find(
          (b) => b.type === 'depth_resonator',
        )?.level ?? 0;
  const lvl = Math.max(0, Math.min(5, Math.floor(rawLevel || 0)));
  return DEPTH_RESONATOR_CAPS[lvl];
}

export function getRequiredResonatorLevelForDepth(depth: number): number {
  for (let lvl = 0; lvl < DEPTH_RESONATOR_CAPS.length; lvl++) {
    if (depth <= DEPTH_RESONATOR_CAPS[lvl]) return lvl;
  }
  return 5;
}

export type BossKind =
  | 'MINIBOSS_1'
  | 'MINIBOSS_2'
  | 'MINIBOSS_3'
  | 'MINIBOSS_4'
  | 'FINAL_BOSS';
export const FINAL_BOSS_SPECIES_ID = 999;
export const FINAL_BOSS_ASSET_ID = 'new_asset_1796432241064';
export const PLAYER_DAMAGE_MULTIPLIER = 0.94;
export const ENEMY_OUTGOING_BALANCE_SCALAR = 0.72;
export const CODE_ECHO_DROP_MULTIPLIER = 0.4;
export const EVOLVE_STAGE2_LEVEL = 15;
export const EVOLVE_2STAGE_LEVEL = 22;
export const EVOLVE_STAGE3_LEVEL = 30;
export const EMBRAURA_SPECIES_ID = 44;
export const EMBRAURA_BRANCH_IDS: number[] = [
  45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55,
];
export const GOD_PHASE_IDS: number[] = [149, 150, 151];
export const UNTAMEABLE_SPECIES_IDS: number[] = [...GOD_PHASE_IDS];
export const STARTER_SPECIES_ID = 1; // Default Stage 1 starter (ShiZap)
export const STARTER_CHOICE_IDS: number[] = [
  1, // ShiZap [VOL]
  4, // Squiddybyte-S [FLO]
  7, // Geode-ling [MIN]
];
export const STARTER_IDS: number[] = STARTER_CHOICE_IDS;

export type AllElementType =
  | 'HEA'
  | 'FLO'
  | 'VOL'
  | 'BIO'
  | 'MIN'
  | 'FAB'
  | 'APP'
  | 'GLI'
  | 'DAT'
  | 'OCC'
  | 'WRD'
  | 'ORI'
  | 'VIR';

export type ElementType = AllElementType;

export const ALL_MONSTER_TYPES: ElementType[] = [
  'FLO',
  'HEA',
  'VOL',
  'BIO',
  'MIN',
  'FAB',
  'APP',
  'GLI',
  'DAT',
  'OCC',
  'WRD',
  'ORI',
  'VIR',
];

export interface TypeChartEntry {
  code: AllElementType;
  name: string;
  badgeClass: string;
  strongAgainst: AllElementType[];
  resistedBy: AllElementType[];
}

export type SupportKind = 'HEAL' | 'BUFF_ATK' | 'BUFF_DEF';
export type AllyBehavior = 'follow_close' | 'tactical' | 'wander';

export const ALLY_BEHAVIOR_ORDER: AllyBehavior[] = [
  'follow_close',
  'tactical',
  'wander',
];

export const ALLY_BEHAVIOR_META: Record<
  AllyBehavior,
  {label: string; shortTag: string; description: string}
> = {
  follow_close: {
    label: 'Follow Close',
    shortTag: 'CLOSE',
    description:
      'Hugs within 2 tiles of you and never leaves your room. Attacks only adjacent/in-range foes without breaking formation.',
  },
  tactical: {
    label: 'Tactical',
    shortTag: 'TACT',
    description:
      'Stays within 4 tiles & your room, flanks engaged foes, heals/retreats below 35% HP, and immediately BFS-regroups when you enter a hall or new room.',
  },
  wander: {
    label: 'Wander',
    shortTag: 'WAND',
    description:
      'Actively scouts unexplored rooms & corridors (revealing the map & spotting Stairs/Chests for you), battles wild foes, and collects pickups.',
  },
};

export type MonsterRole =
  | 'control'
  | 'gc'
  | 'balance'
  | 'brawler'
  | 'tank'
  | 'support';
export type SnipDifficulty = 'Low' | 'Medium' | 'High';
export type AttackCategory = 'physical' | 'special';
export type RarityCategory =
  | 'Base'
  | 'Stage 2'
  | 'Final'
  | 'Single'
  | 'Pseudo'
  | 'Legend'
  | 'God';

export type AssetWidthKey =
  | 'assetFlowWidth'
  | 'assetHeatWidth'
  | 'assetBioWidth'
  | 'assetVoltWidth'
  | 'assetGlitchWidth'
  | 'assetWardWidth'
  | 'assetMineralWidth'
  | 'assetFabricatedWidth'
  | 'assetApparitionWidth'
  | 'assetDataWidth'
  | 'assetOccultWidth';

export type AssetHeightKey =
  | 'assetFlowHeight'
  | 'assetHeatHeight'
  | 'assetBioHeight'
  | 'assetVoltHeight'
  | 'assetGlitchHeight'
  | 'assetWardHeight'
  | 'assetMineralHeight'
  | 'assetFabricatedHeight'
  | 'assetApparitionHeight'
  | 'assetDataHeight'
  | 'assetOccultHeight';

export interface LineVisualMeta {
  lineType: ElementType;
  assetKey: string;
  widthConfigKey: AssetWidthKey;
  heightConfigKey: AssetHeightKey;
  color: string;
  accentColor: string;
}

export interface MonsterMoveSet {
  basic: {name: string};
  elemental: {name: string};
  support: {name: string; kind: SupportKind; label: string};
}

export interface RawMonsterStats {
  hp: number;
  strength: number;
  defense: number;
  intelligence: number;
  willpower: number;
  speed: number;
}

export interface RoleGrowthProfile {
  hp: number;
  str: number;
  def: number;
  int: number;
  wil: number;
  spd: number;
  badgeTag: string;
  shortDesc: string;
}

export const ROLE_GROWTH_PROFILES: Record<MonsterRole, RoleGrowthProfile> = {
  tank: {
    hp: 1.22,
    str: 1.3,
    def: 1.55,
    int: 0.7,
    wil: 1.05,
    spd: 0.65,
    badgeTag: 'TANK [++DEF / +STR]',
    shortDesc: 'Heavy DEF growth (blocks STR) + strong secondary STR, HP & WIL',
  },
  support: {
    hp: 1.05,
    str: 0.65,
    def: 0.8,
    int: 1.45,
    wil: 1.5,
    spd: 1.05,
    badgeTag: 'SUPPORT [++INT/WIL vs INT]',
    shortDesc: 'Heavy INT & WIL growth (blocks INT) + steady HP & SPD',
  },
  brawler: {
    hp: 1.5,
    str: 1.28,
    def: 0.95,
    int: 0.7,
    wil: 0.9,
    spd: 0.85,
    badgeTag: 'BRAWLER [++HP > +STR]',
    shortDesc: 'Scales more HP than STR for bulky front-line brawling',
  },
  balance: {
    hp: 1.05,
    str: 1.05,
    def: 1.05,
    int: 1.05,
    wil: 1.05,
    spd: 1.05,
    badgeTag: 'BALANCE [EVEN ALL]',
    shortDesc: 'Even per-level growth across all 6 stats',
  },
  gc: {
    hp: 0.78,
    str: 1.5,
    def: 0.7,
    int: 1.0,
    wil: 0.72,
    spd: 1.5,
    badgeTag: 'GLASS CANNON [++ATK/SPD]',
    shortDesc: 'High primary ATK (STR/INT) & SPD growth, light defenses',
  },
  control: {
    hp: 0.95,
    str: 0.75,
    def: 1.0,
    int: 1.35,
    wil: 1.25,
    spd: 1.1,
    badgeTag: 'CONTROL [++INT/WIL]',
    shortDesc: 'Strong INT & WIL scaling with smooth SPD/DEF growth',
  },
};

export interface MonsterSpecies {
  id: number;
  name: string;
  concept: string;
  lineType: ElementType;
  types: ElementType[];
  stage: 1 | 2 | 3;
  stageLabel: string;
  rarityCategory: RarityCategory;
  role: MonsterRole;
  snipDifficulty: SnipDifficulty;
  evoLvlRaw: string | null;
  evoLevel: number | null;
  evolvesToId: number | null;
  evolvesToChoices?: number[];
  isProceduralSprite: boolean;
  raw: RawMonsterStats;
  // Full unsquished 10x stats (exact dataset values: BST 300/420/540/660/720/780/840)
  // baseHpStat is the Codex HP stat (e.g. 65, 140); baseHp is the Lv.1 combat HP pool (baseHpStat * 2)
  baseHpStat: number;
  baseHp: number;
  baseStr: number;
  baseInt: number;
  baseAtk: number;
  attackCategory: AttackCategory;
  baseDef: number;
  baseWil: number;
  baseSpd: number;
  bst: number;
  spriteAssetId: string;
  assetKey: string;
  aspectRatio: number;
  baseFacing: 'right' | 'left';
  widthConfigKey: AssetWidthKey;
  heightConfigKey: AssetHeightKey;
  color: string;
  accentColor: string;
  moves: MonsterMoveSet;
}

export interface PartyMonster {
  uid: string;
  speciesId: number;
  lineType: ElementType;
  type: ElementType; // Primary type
  types: ElementType[];
  stage: 1 | 2 | 3;
  name: string;
  level: number;
  xp: number;
  nextXp: number;
  hp: number;
  maxHp: number;
  str: number;
  int: number;
  atk: number;
  attackCategory: AttackCategory;
  def: number;
  wil: number;
  spd: number;
  bst: number;
  dojoLevel: number;
  statMult: number;
  atkBuffTurns: number;
  atkBuffPct?: number;
  defBuffTurns: number;
  equippedMoves: (EquippedMoveSlot | null)[];
  moveSlots: (string | null)[];
  moveUpgrades: MoveUpgradeMap;
  extraMoveIds: string[];
  recordedSkills?: RecordedSkill[];
  compilerPlan?: (EquippedMoveSlot | null)[];
  resurgenceUsedOnFloor: number;
  resurgenceDmgBonus: number;
  statuses: ActiveStatus[];
  shieldHp: number;
  shieldMaxHp: number;
  lastDamageTaken: number;
  lastHitByType?: AllElementType;
  isBoss?: boolean;
  isEnemy?: boolean;
  stunImmunityTurns: number;
  // Physical grid-dungeon floor presence & ally AI state
  gx: number;
  gy: number;
  vx: number;
  vy: number;
  facing: 'left' | 'right';
  lungeX: number;
  lungeY: number;
  lungeTimer: number;
  flashTimer: number;
  evolutionFlash: number;
  skillCd: number;
  healCd: number;
  behavior: AllyBehavior;
  isRunStarter: boolean;
  wanderTarget: {gx: number; gy: number} | null;
  anim: MonsterAnimState;
}

export interface WildMonster {
  uid: string;
  speciesId: number;
  lineType: ElementType;
  type: ElementType;
  types: ElementType[];
  stage: 1 | 2 | 3;
  name: string;
  gx: number;
  gy: number;
  vx: number;
  vy: number;
  size: number;
  facing: 'left' | 'right';
  hp: number;
  maxHp: number;
  str: number;
  int: number;
  atk: number;
  attackCategory: AttackCategory;
  def: number;
  wil: number;
  spd: number;
  bst: number;
  level: number;
  equippedMoves: (EquippedMoveSlot | null)[];
  moveSlots: (string | null)[];
  moveUpgrades: MoveUpgradeMap;
  skillUpgradeTier: number;
  statuses: ActiveStatus[];
  shieldHp: number;
  shieldMaxHp: number;
  lastDamageTaken: number;
  lastHitByType?: AllElementType;
  isBoss: boolean;
  isMiniBoss?: boolean;
  isFinalBoss?: boolean;
  isDelveEndBoss?: boolean;
  isEnemy: true;
  stunImmunityTurns: number;
  hitFlash: number;
  lungeX: number;
  lungeY: number;
  lungeTimer: number;
  atkBuffTurns: number;
  defBuffTurns: number;
  elementalCooldown: number;
  protectiveCooldown: number;
  buffCooldown: number;
  healCooldown: number;
  healsUsed: number;
  surgeUsed?: boolean;
  bossPhase: 1 | 2 | 3;
  pulseCooldown: number;
  telegraphPulseTurns: number;
  telegraphTiles: Array<{gx: number; gy: number}>;
  anim: MonsterAnimState;
}

export interface PickupItem {
  uid: string;
  kind: 'ECHO' | 'HEAL';
  gx: number;
  gy: number;
  bobOffset: number;
}

export interface TreasureChest {
  uid: string;
  gx: number;
  gy: number;
  opened: boolean;
  tier: 'NORMAL' | 'MINI_BOSS_1' | 'MINI_BOSS_2' | 'MINI_BOSS_3' | 'MINI_BOSS_4';
  bobOffset: number;
}

export interface Room {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

export type TileKind = 0 | 1 | 2; // 0 = WALL, 1 = FLOOR, 2 = STAIRS

export interface FloorMap {
  cols: number;
  rows: number;
  width: number;
  height: number;
  tiles: TileKind[][];
  roomGrid: number[][];
  explored: boolean[][];
  visible: boolean[][];
  rooms: Room[];
  spawn: {gx: number; gy: number};
  stairs: {gx: number; gy: number} | null;
  bossArena: {gx: number; gy: number} | null;
  isBossArenaFloor?: boolean;
  bossKind?: BossKind;
  arenaCenter?: {gx: number; gy: number};
  isRelicFloor?: boolean;
  bonusRelicTriggered?: boolean;
  relicSpawned?: boolean;
  relicRollChancePct?: number;
  nextFloorsWithoutRelic?: number;
}

export const LINE_VISUALS: Record<ElementType, LineVisualMeta> = {
  FLO: {
    lineType: 'FLO',
    assetKey: 'flow_monster',
    widthConfigKey: 'assetFlowWidth',
    heightConfigKey: 'assetFlowHeight',
    color: '#22d3ee',
    accentColor: '#a855f7',
  },
  HEA: {
    lineType: 'HEA',
    assetKey: 'heat_monster',
    widthConfigKey: 'assetHeatWidth',
    heightConfigKey: 'assetHeatHeight',
    color: '#fb923c',
    accentColor: '#ef4444',
  },
  VOL: {
    lineType: 'VOL',
    assetKey: 'volt_monster',
    widthConfigKey: 'assetVoltWidth',
    heightConfigKey: 'assetVoltHeight',
    color: '#facc15',
    accentColor: '#38bdf8',
  },
  BIO: {
    lineType: 'BIO',
    assetKey: 'bio_monster',
    widthConfigKey: 'assetBioWidth',
    heightConfigKey: 'assetBioHeight',
    color: '#a3e635',
    accentColor: '#9333ea',
  },
  MIN: {
    lineType: 'MIN',
    assetKey: 'mineral_monster',
    widthConfigKey: 'assetMineralWidth',
    heightConfigKey: 'assetMineralHeight',
    color: '#d99b38',
    accentColor: '#f5c26b',
  },
  FAB: {
    lineType: 'FAB',
    assetKey: 'fabricated_monster',
    widthConfigKey: 'assetFabricatedWidth',
    heightConfigKey: 'assetFabricatedHeight',
    color: '#2dd4bf',
    accentColor: '#fb923c',
  },
  APP: {
    lineType: 'APP',
    assetKey: 'apparition_monster',
    widthConfigKey: 'assetApparitionWidth',
    heightConfigKey: 'assetApparitionHeight',
    color: '#818cf8',
    accentColor: '#c4b5fd',
  },
  GLI: {
    lineType: 'GLI',
    assetKey: 'glitch_monster',
    widthConfigKey: 'assetGlitchWidth',
    heightConfigKey: 'assetGlitchHeight',
    color: '#f472b6',
    accentColor: '#22d3ee',
  },
  DAT: {
    lineType: 'DAT',
    assetKey: 'data_monster',
    widthConfigKey: 'assetDataWidth',
    heightConfigKey: 'assetDataHeight',
    color: '#38bdf8',
    accentColor: '#bae6fd',
  },
  OCC: {
    lineType: 'OCC',
    assetKey: 'occult_monster',
    widthConfigKey: 'assetOccultWidth',
    heightConfigKey: 'assetOccultHeight',
    color: '#d946ef',
    accentColor: '#facc15',
  },
  WRD: {
    lineType: 'WRD',
    assetKey: 'ward_monster',
    widthConfigKey: 'assetWardWidth',
    heightConfigKey: 'assetWardHeight',
    color: '#60a5fa',
    accentColor: '#cbd5e1',
  },
  ORI: {
    lineType: 'ORI',
    assetKey: 'ward_monster',
    widthConfigKey: 'assetWardWidth',
    heightConfigKey: 'assetWardHeight',
    color: '#2dd4bf',
    accentColor: '#fde047',
  },
  VIR: {
    lineType: 'VIR',
    assetKey: 'glitch_monster',
    widthConfigKey: 'assetGlitchWidth',
    heightConfigKey: 'assetGlitchHeight',
    color: '#f43f5e',
    accentColor: '#a855f7',
  },
};

/**
 * Original 33 bespoke PNGMon sprite bindings, concepts, lineTypes, and custom move names
 * preserved 100% untouched.
 */
const BESPOKE_33_OVERRIDES: Record<
  number,
  {
    spriteAssetId: string;
    lineType: ElementType;
    concept: string;
    snipDifficulty: SnipDifficulty;
    moves: MonsterMoveSet;
  }
> = {
  1: {
    spriteAssetId: 'volt_monster',
    lineType: 'VOL',
    concept: 'Armored pale-yellow & electric-cyan baby guardian lion cub',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Static Nip'},
      elemental: {name: 'Jolt Bolt'},
      support: {name: 'Charge Up', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  2: {
    spriteAssetId: 'thundera',
    lineType: 'VOL',
    concept: 'Power-grid pylon thunderstorm big cat',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Volt Claw'},
      elemental: {name: 'Arc Surge'},
      support: {name: 'Overclock', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  3: {
    spriteAssetId: 'cerbevolt',
    lineType: 'VOL',
    concept: 'Three-headed transformer Lion Cerberus',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Tri-Fang Slam'},
      elemental: {name: 'Aegis Thunder'},
      support: {name: 'Storm Guard', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  4: {
    spriteAssetId: 'flow_monster',
    lineType: 'FLO',
    concept: '8-bit byte-tentacle cuttlefish',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Tentacle Tap'},
      elemental: {name: 'Ink Stream'},
      support: {name: 'Phase Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  5: {
    spriteAssetId: 'mire_pupa',
    lineType: 'FLO',
    concept: 'Hypnotic strobe-mantle cyber-cuttlefish',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Mire Lash'},
      elemental: {name: 'Silt Surge'},
      support: {name: 'Cocoon Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  6: {
    spriteAssetId: 'abyss_mimetos',
    lineType: 'FLO',
    concept: 'Deep-sea mimicry cuttlekraken leviathan',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Abyssal Crush'},
      elemental: {name: 'Tidal Hex'},
      support: {name: 'Deep Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  7: {
    spriteAssetId: 'mineral_monster',
    lineType: 'MIN',
    concept: 'Cracked basalt crystal-core geode hatchling',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Pebble Bash'},
      elemental: {name: 'Quartz Shard'},
      support: {name: 'Rock Shell', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  8: {
    spriteAssetId: 'prism_shell',
    lineType: 'MIN',
    concept: 'Refractive crystal-carapace prism tortoise',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Facet Ram'},
      elemental: {name: 'Prism Spike'},
      support: {name: 'Crystal Guard', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  9: {
    spriteAssetId: 'bismuth_titan',
    lineType: 'MIN',
    concept: 'Iridescent hopper-crystal industrial titan',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Monolith Slam'},
      elemental: {name: 'Lattice Beam'},
      support: {name: 'Core Bastion', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  10: {
    spriteAssetId: 'occult_monster',
    lineType: 'OCC',
    concept: 'Cobalt-blue husk covered in living worry-warts & writhing anxiety tendrils',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Hex Tap'},
      elemental: {name: 'Dread Sigil'},
      support: {name: 'Astral Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  11: {
    spriteAssetId: 'watch_phobe',
    lineType: 'OCC',
    concept: 'Surveillance-cloak CCTV camera phantom',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Omen Claw'},
      elemental: {name: 'Phobia Pulse'},
      support: {name: 'Wick Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  12: {
    spriteAssetId: 'trauma_cress',
    lineType: 'OCC',
    concept: 'Overgrown mossy-ruins watercress guardian',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Bramble Rend'},
      elemental: {name: 'Curse Vine'},
      support: {name: 'Dark Bloom', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  19: {
    spriteAssetId: 'glitch_monster',
    lineType: 'GLI',
    concept: 'Minimalist RGB glitch cyber-wasp nymph',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Byte Nip'},
      elemental: {name: 'Jitter Ray'},
      support: {name: 'Patch Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  20: {
    spriteAssetId: 'swarm_bit',
    lineType: 'GLI',
    concept: 'Network-linked cyber-wasp hive swarm',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Hive Sting'},
      elemental: {name: 'Corrupt Pulse'},
      support: {name: 'Sync Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  21: {
    spriteAssetId: 'overload_wasp',
    lineType: 'GLI',
    concept: 'DDoS error-glyph cyber-wasp dreadnought',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Surge Stinger'},
      elemental: {name: 'Null Swarm'},
      support: {name: 'System Restore', kind: 'HEAL', label: 'Heal'},
    },
  },
  22: {
    spriteAssetId: 'bio_monster',
    lineType: 'BIO',
    concept: 'Whimsical cyber-jester spore frog',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Cheek Slap'},
      elemental: {name: 'Spore Spit'},
      support: {name: 'Bio Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  23: {
    spriteAssetId: 'smug_amphib',
    lineType: 'BIO',
    concept: 'Sly rune-collared horned cyber-amphibian',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Tongue Whip'},
      elemental: {name: 'Venom Hex'},
      support: {name: 'Bog Regen', kind: 'HEAL', label: 'Heal'},
    },
  },
  24: {
    spriteAssetId: 'rage_reptoid',
    lineType: 'BIO',
    concept: 'Hulking berserker occult cyber-reptoid',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Fury Maul'},
      elemental: {name: 'Dread Bloom'},
      support: {name: 'Apex Surge', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  28: {
    spriteAssetId: 'heat_monster',
    lineType: 'HEA',
    concept: 'Agile crimson flaming serpent hatchling',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Cinder Fang'},
      elemental: {name: 'Spark Spit'},
      support: {name: 'Heat Up', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  29: {
    spriteAssetId: 'ember_cycle',
    lineType: 'HEA',
    concept: 'Blazing molten-ring serpent ouroboros',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Wheel Burn'},
      elemental: {name: 'Magma Loop'},
      support: {name: 'Nitro Spark', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  30: {
    spriteAssetId: 'spectre_coil',
    lineType: 'HEA',
    concept: 'Ectoplasmic knotted flame-coil ouroboros',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Phantom Coil'},
      elemental: {name: 'Wraith Flare'},
      support: {name: 'Soul Overdrive', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  31: {
    spriteAssetId: 'fabricated_monster',
    lineType: 'FAB',
    concept: 'Mechanical steel rail-caboose alligator',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Clamp Bite'},
      elemental: {name: 'Piston Pulse'},
      support: {name: 'Auto Weld', kind: 'HEAL', label: 'Heal'},
    },
  },
  32: {
    spriteAssetId: 'bellows_bask',
    lineType: 'FAB',
    concept: 'Riveted boiler-plate alligator locomotive',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Forge Chomp'},
      elemental: {name: 'Steam Wisp'},
      support: {name: 'Nano Repair', kind: 'HEAL', label: 'Heal'},
    },
  },
  33: {
    spriteAssetId: 'phantom_motive',
    lineType: 'FAB',
    concept: 'Haunted steam-locomotive alligator juggernaut',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Rail Ram'},
      elemental: {name: 'Ghost Engine'},
      support: {name: 'Full Steam', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  56: {
    spriteAssetId: 'apparition_monster',
    lineType: 'APP',
    concept: 'Shadowy crimson-haired spectral goblin',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Mist Swipe'},
      elemental: {name: 'Fade Wisp'},
      support: {name: 'Phase Shift', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  57: {
    spriteAssetId: 'obsess_gaze',
    lineType: 'APP',
    concept: 'Hypnotic crimson-haired occult hobgoblin',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Glare Rend'},
      elemental: {name: 'Null Stare'},
      support: {name: 'Focus Hex', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  58: {
    spriteAssetId: 'vex_control',
    lineType: 'APP',
    concept: 'Arcane-ring spectral goblin matron phantom',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Shadow Lash'},
      elemental: {name: 'Arcane Sigil'},
      support: {name: 'Veil Surge', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  82: {
    spriteAssetId: 'ward_monster',
    lineType: 'WRD',
    concept: 'Crimson red bearded dragon wizard hatchling wielding fireball',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Staff Bonk'},
      elemental: {name: 'Rune Bolt'},
      support: {name: 'Ward Shield', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  83: {
    spriteAssetId: 'beard_barrier',
    lineType: 'WRD',
    concept: 'Ruby-red bearded dragon with puffed flame frill & hex barriers',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Aegis Ram'},
      elemental: {name: 'Hearth Ward'},
      support: {name: 'Rune Wall', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  84: {
    spriteAssetId: 'vermilion_sage',
    lineType: 'WRD',
    concept: 'Elder vermilion-red bearded dragon archmage with ward crystals',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Sage Smash'},
      elemental: {name: 'Solar Seal'},
      support: {name: 'Citadel Aura', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  114: {
    spriteAssetId: 'data_monster',
    lineType: 'DAT',
    concept: 'Holographic network-topology cyber-knight',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Packet Slash'},
      elemental: {name: 'Logic Lance'},
      support: {name: 'Compile Buff', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  115: {
    spriteAssetId: 'server_sentinel',
    lineType: 'DAT',
    concept: 'Bipedal LED blade-rack server sentinel',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Rack Strike'},
      elemental: {name: 'Bus Beam'},
      support: {name: 'Firewall', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  116: {
    spriteAssetId: 'mainframe_monarch',
    lineType: 'DAT',
    concept: 'Golden-crowned CPU mainframe sovereign',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Sovereign Blade'},
      elemental: {name: 'Kernel Ray'},
      support: {name: 'Root Overclock', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
};

type CompactMonsterRow = [
  number, // id
  string, // name
  string, // types ("VOL" or "WRD/VOL")
  string, // stageLabel ("3S Base", "2S Base", "DNA Base", "Stage 2", "Stage 3", "Final", "Single", "Legend", "Phase 1 (Chosen God)", ...)
  MonsterRole, // role
  number, // hp
  number, // str
  number, // def
  number, // int
  number, // wil
  number, // spd
  number, // bst
  string | null, // evoLvl ("14", "21", "28", "28+choice", null)
  string | null, // evoToId ("2", "45-55", null)
];

/**
 * Authoritative Complete 151-PNGMon Compact Dataset:
 * - Rebalanced #1-#24 (exact raw/10 stat precision)
 * - Updated mid-roster (#60-#120) types, stages, stats & evolutions
 * - 6 Pseudo Elites (#121-#126, 660 BST)
 * - 22 Legendaries (#127-#137 VIR Legends + #138-#148 ORI Legends, 720 BST)
 * - 3 Untameable Floor 15 God Boss Encounters (#149-#151, 780-840 BST)
 */
const RAW_151_MONSTERS: CompactMonsterRow[] = [
  [1, 'ShiZap', 'VOL', '3S Base', 'brawler', 65, 65, 38, 47, 37, 48, 300, '14', '2'],
  [2, 'Thundera', 'VOL', 'Stage 2', 'brawler', 85, 95, 58, 62, 61, 59, 420, '28', '3'],
  [3, 'Cerbevolt', 'WRD/VOL', 'Final', 'brawler', 104, 123, 72, 90, 71, 80, 540, null, null],
  [4, 'Squiddybyte-S', 'FLO', '3S Base', 'control', 57, 29, 48, 75, 53, 38, 300, '14', '5'],
  [5, 'Mire-pupa', 'FLO', 'Stage 2', 'control', 81, 57, 59, 93, 79, 51, 420, '28', '6'],
  [6, 'Abyss-Mimetos', 'FLO/OCC', 'Final', 'control', 92, 77, 78, 122, 103, 68, 540, null, null],
  [7, 'Geode-ling', 'MIN', '3S Base', 'tank', 63, 48, 76, 39, 51, 23, 300, '14', '8'],
  [8, 'Prism-shell', 'MIN', 'Stage 2', 'tank', 92, 68, 94, 56, 72, 38, 420, '28', '9'],
  [9, 'Bismuth-Titan', 'DAT/MIN', 'Final', 'tank', 113, 80, 121, 80, 102, 44, 540, null, null],
  [10, 'Worrywart', 'OCC', '3S Base', 'balance', 53, 67, 39, 31, 49, 61, 300, '14', '11'],
  [11, 'Watch-Phobe', 'OCC/APP', 'Stage 2', 'balance', 82, 88, 59, 49, 52, 70, 420, '28', '12'],
  [12, 'Trauma-Cress', 'BIO/OCC', 'Final', 'balance', 95, 125, 78, 52, 82, 98, 540, null, null],
  [13, 'Chromaggro', 'FAB/HEA', '3S Base', 'brawler', 68, 67, 52, 45, 53, 15, 300, '14', '14'],
  [14, 'Magnavile', 'FAB/HEA', 'Stage 2', 'brawler', 94, 83, 81, 52, 80, 30, 420, '28', '15'],
  [15, 'Kiln-fiend', 'FAB/HEA', 'Final', 'brawler', 123, 114, 110, 70, 83, 40, 540, null, null],
  [16, 'Capa-boom', 'VOL', '2S Base', 'gc', 55, 104, 51, 53, 51, 106, 420, '21', '17'],
  [17, 'Plasmodoom', 'HEA/VOL', 'Final', 'gc', 60, 143, 50, 90, 53, 144, 540, null, null],
  [18, 'Buffering Beast', 'OCC/VOL', 'Single', 'control', 95, 83, 104, 103, 93, 62, 540, null, null],
  [19, 'Bit-Tick', 'GLI', '3S Base', 'support', 53, 37, 46, 46, 62, 56, 300, '14', '20'],
  [20, 'Swarm-Bit', 'GLI/BIO', 'Stage 2', 'support', 73, 57, 57, 68, 82, 83, 420, '28', '21'],
  [21, 'Overload-Wasp', 'GLI/BIO', 'Final', 'support', 93, 67, 67, 88, 122, 103, 540, null, null],
  [22, 'Meme-Mirth', 'BIO', '3S Base', 'balance', 64, 74, 46, 28, 51, 37, 300, '14', '23'],
  [23, 'Smug-Amphib', 'BIO/OCC', 'Stage 2', 'control', 89, 101, 72, 38, 72, 48, 420, '28', '24'],
  [24, 'Rage-Reptoid', 'BIO/OCC', 'Final', 'brawler', 118, 127, 90, 45, 92, 68, 540, null, null],
  [25, 'Pixel-Seah', 'FLO', '3S Base', 'control', 50, 40, 40, 50, 60, 60, 300, '14', '26'],
  [26, 'Tide-Hoof', 'FLO', 'Stage 2', 'control', 70, 60, 60, 70, 80, 80, 420, '28', '27'],
  [27, 'Antler-Rune', 'FLO/APP', 'Final', 'control', 90, 70, 70, 90, 110, 110, 540, null, null],
  [28, 'Scorchlisk', 'HEA', '3S Base', 'gc', 30, 80, 30, 50, 30, 80, 300, '14', '29'],
  [29, 'Ember-Cycle', 'HEA', 'Stage 2', 'gc', 50, 100, 50, 70, 50, 100, 420, '28', '30'],
  [30, 'Spectre-Coil', 'HEA/APP', 'Final', 'gc', 70, 120, 70, 70, 120, 90, 540, null, null],
  [31, 'Caboose-Caiman', 'FAB', '3S Base', 'brawler', 50, 60, 40, 40, 60, 50, 300, '14', '32'],
  [32, 'Bellows-Bask', 'FAB/APP', 'Stage 2', 'brawler', 70, 80, 60, 60, 80, 70, 420, '28', '33'],
  [33, 'Phantom-Motive', 'FAB/APP', 'Final', 'brawler', 90, 100, 80, 80, 100, 90, 540, null, null],
  [34, 'Pup-point', 'FLO', '3S Base', 'control', 40, 60, 40, 60, 40, 60, 300, '14', '35'],
  [35, 'Kobe-Collie', 'FLO/HEA', 'Stage 2', 'control', 50, 90, 50, 90, 50, 90, 420, '28', '36'],
  [36, 'Zen-Kobe', 'FLO/HEA', 'Final', 'control', 60, 120, 60, 120, 60, 120, 540, null, null],
  [37, 'Spore-spora', 'BIO', '3S Base', 'balance', 50, 50, 50, 50, 50, 50, 300, '14', '38'],
  [38, 'Amanita-Aura', 'BIO/OCC', 'Stage 2', 'balance', 70, 70, 70, 70, 70, 70, 420, '28', '39'],
  [39, 'Amanita-Core', 'BIO/OCC', 'Final', 'balance', 90, 70, 70, 100, 100, 90, 540, null, null],
  [40, 'Floe-Bit', 'MIN/FLO', '3S Base', 'control', 60, 30, 70, 50, 60, 30, 300, '14', '41'],
  [41, 'Berg-watch', 'MIN/FLO', 'Stage 2', 'control', 80, 40, 100, 70, 90, 40, 420, '28', '42'],
  [42, 'Glaci-goliath', 'MIN/FLO', 'Final', 'control', 110, 50, 130, 100, 110, 40, 540, null, null],
  [43, 'Losthelix', 'DAT', 'DNA Base', 'balance', 50, 50, 50, 50, 50, 50, 300, '14', '44'],
  [44, 'Embraura', 'DAT', 'Stage 2', 'balance', 80, 70, 70, 60, 70, 70, 420, '28+choice', '45-55'],
  [45, 'Omnifirm', 'DAT', 'Stage 3', 'balance', 90, 90, 90, 90, 90, 90, 540, null, null],
  [46, 'Corpsehermit', 'DAT/FLO', 'Stage 3', 'control', 100, 70, 80, 120, 110, 60, 540, null, null],
  [47, 'Thermosaur', 'DAT/HEA', 'Stage 3', 'brawler', 90, 120, 80, 80, 80, 90, 540, null, null],
  [48, 'Platyvolt', 'DAT/VOL', 'Stage 3', 'balance', 80, 100, 70, 90, 70, 130, 540, null, null],
  [49, 'Talpterra', 'DAT/MIN', 'Stage 3', 'tank', 110, 90, 140, 60, 100, 40, 540, null, null],
  [50, 'Elephantogeno', 'DAT/BIO', 'Stage 3', 'tank', 140, 90, 100, 60, 100, 50, 540, null, null],
  [51, 'Ewekorn', 'DAT/FAB', 'Stage 3', 'gc', 70, 140, 60, 90, 60, 120, 540, null, null],
  [52, 'Scoloborous', 'DAT/GLI', 'Stage 3', 'control', 80, 60, 80, 130, 110, 80, 540, null, null],
  [53, 'Octohelix', 'DAT/OCC', 'Stage 3', 'control', 90, 80, 80, 140, 90, 60, 540, null, null],
  [54, 'Sylph-Signal', 'DAT/APP', 'Stage 3', 'support', 80, 70, 70, 100, 100, 120, 540, null, null],
  [55, 'Pangoproxy', 'DAT/WRD', 'Stage 3', 'tank', 100, 90, 130, 70, 110, 40, 540, null, null],
  [56, 'Quiet-Haze', 'APP', '3S Base', 'gc', 30, 70, 30, 50, 40, 80, 300, '14', '57'],
  [57, 'Obsess-Gaze', 'APP/OCC', 'Stage 2', 'gc', 40, 100, 40, 70, 50, 120, 420, '28', '58'],
  [58, 'Vex-Control', 'APP/OCC', 'Final', 'gc', 50, 140, 50, 90, 60, 150, 540, null, null],
  [59, 'Koko-Defiance', 'BIO/FAB', 'Single', 'tank', 130, 70, 120, 50, 130, 40, 540, null, null],
  [60, 'Logic-Core', 'DAT', '3S Base', 'control', 40, 40, 60, 70, 50, 40, 300, '14', '61'],
  [61, 'Rupture-Frame', 'GLI', 'Stage 2', 'control', 50, 50, 80, 100, 80, 60, 420, '28', '62'],
  [62, 'Malice-Shade', 'GLI/DAT', 'Final', 'control', 70, 60, 100, 140, 100, 70, 540, null, null],
  [63, 'Moorich-Charger', 'BIO/VOL', 'Single', 'brawler', 60, 150, 50, 70, 60, 150, 540, null, null],
  [64, 'Wild-Stallion', 'BIO', '2S Base', 'brawler', 60, 110, 50, 50, 50, 100, 420, '21', '65'],
  [65, 'Cimmer-Beast', 'VOL/BIO', 'Final', 'brawler', 70, 150, 60, 80, 60, 120, 540, null, null],
  [66, 'Cinder-Pebble', 'MIN', '3S Base', 'balance', 50, 60, 60, 40, 50, 40, 300, '14', '67'],
  [67, 'Magma-Shell', 'MIN/HEA', 'Stage 2', 'balance', 70, 80, 80, 60, 70, 60, 420, '28', '68'],
  [68, 'Strata-Forge', 'HEA/MIN', 'Final', 'balance', 90, 110, 110, 70, 90, 70, 540, null, null],
  [69, 'Trial-Jot', 'DAT', '3S Base', 'support', 50, 40, 50, 50, 60, 50, 300, '14', '70'],
  [70, 'Plea-Scribe', 'DAT/MIN', 'Stage 2', 'support', 70, 50, 70, 70, 90, 70, 420, '28', '71'],
  [71, 'Aegis-Codex', 'DAT/MIN', 'Final', 'support', 90, 60, 90, 90, 120, 90, 540, null, null],
  [72, 'Gargo-Rune', 'MIN', '3S Base', 'support', 60, 50, 60, 40, 60, 30, 300, '14', '73'],
  [73, 'Aura-Gryph', 'MIN/WRD', 'Stage 2', 'support', 80, 60, 80, 60, 90, 50, 420, '28', '74'],
  [74, 'Sentinel-Aegis', 'WRD/MIN', 'Final', 'support', 100, 70, 110, 80, 120, 60, 540, null, null],
  [75, 'Quartz-Shunt', 'MIN', '3S Base', 'support', 50, 50, 50, 50, 50, 50, 300, '14', '76'],
  [76, 'Kineti-Stone', 'MIN/VOL', 'Stage 2', 'support', 60, 60, 60, 70, 80, 90, 420, '28', '77'],
  [77, 'Reso-Clap', 'VOL/MIN', 'Final', 'support', 80, 70, 80, 90, 100, 120, 540, null, null],
  [78, 'Bald Sentinel', 'WRD/DAT', 'Single', 'support', 100, 50, 120, 70, 120, 80, 540, null, null],
  [79, 'Channel-Crash', 'GLI/FLO', 'Single', 'control', 70, 60, 90, 140, 110, 70, 540, null, null],
  [80, 'Outboard', 'FAB', '2S Base', 'tank', 70, 50, 70, 40, 50, 20, 420, '21', '81'],
  [81, 'Dredge-Wreck', 'FAB/FLO', 'Final', 'tank', 130, 70, 140, 60, 110, 30, 540, null, null],
  [82, 'Wiz-Liz', 'WRD', '3S Base', 'brawler', 50, 50, 50, 50, 50, 50, 300, '14', '83'],
  [83, 'Beard-Barrier', 'WRD/HEA', 'Stage 2', 'brawler', 70, 80, 70, 60, 80, 60, 420, '28', '84'],
  [84, 'Vermilion-Sage', 'WRD/HEA', 'Final', 'brawler', 90, 100, 90, 80, 100, 80, 540, null, null],
  [85, 'Wire-Gnaw', 'GLI', '3S Base', 'control', 40, 50, 40, 70, 40, 60, 300, '14', '86'],
  [86, 'Volt-Vermin', 'GLI/VOL', 'Stage 2', 'control', 50, 70, 50, 90, 60, 100, 420, '28', '87'],
  [87, 'Short-Scurry', 'GLI/VOL', 'Final', 'control', 70, 90, 70, 120, 80, 110, 540, null, null],
  [88, 'Static-Skate', 'FLO', '3S Base', 'control', 60, 30, 50, 70, 50, 40, 300, '30', '89'],
  [89, 'Volt-Vane', 'FLO/VOL', 'Stage 2', 'control', 80, 50, 60, 90, 70, 50, 420, '40', '90'],
  [90, 'Amp-Manta', 'FLO/VOL', 'Final', 'control', 90, 60, 80, 130, 100, 60, 540, null, null],
  [91, 'Kindle-Cone', 'BIO', '2S Base', 'gc', 40, 90, 30, 50, 30, 60, 300, '21', '92'],
  [92, 'Jack-Pyre', 'BIO/HEA', 'Final', 'gc', 60, 150, 50, 80, 60, 140, 540, null, null],
  [93, 'Mercurial-amalgan', 'GLI/MIN', 'Single', 'balance', 90, 90, 90, 90, 90, 90, 540, null, null],
  [94, 'Mani-Prophet', 'GLI', '2S Base', 'control', 40, 40, 50, 70, 60, 40, 300, '21', '95'],
  [95, 'Rave-Messiah', 'GLI/OCC', 'Final', 'control', 80, 60, 80, 130, 110, 80, 540, null, null],
  [96, 'Kappa-pad', 'FLO/BIO', 'Single', 'support', 120, 40, 80, 100, 120, 80, 540, null, null],
  [97, 'Mist-Echo', 'FLO', '2S Base', 'support', 50, 40, 50, 50, 50, 60, 300, '21', '98'],
  [98, 'Murk-hag', 'FLO/APP', 'Final', 'support', 90, 70, 80, 90, 100, 110, 540, null, null],
  [99, 'Ward-Seraph', 'APP/WRD', 'Single', 'tank', 130, 60, 130, 60, 110, 50, 540, null, null],
  [100, 'Volt-Skid', 'FAB', '3S Base', 'gc', 50, 80, 30, 50, 30, 60, 300, '14', '101'],
  [101, 'Neon-Drift', 'FAB/VOL', 'Stage 2', 'gc', 60, 110, 40, 60, 50, 100, 420, '28', '102'],
  [102, 'Velo-Prime', 'FAB/VOL', 'Final', 'gc', 70, 150, 50, 80, 60, 130, 540, null, null],
  [103, 'Pavise-Bot', 'FAB/WRD', '2S Base', 'tank', 70, 60, 100, 50, 100, 40, 420, '21', '104'],
  [104, 'Bastion-Gate', 'WRD/FAB', 'Final', 'tank', 110, 80, 150, 70, 100, 30, 540, null, null],
  [105, 'Script-Mite', 'FAB/GLI', '3S Base', 'balance', 40, 50, 40, 70, 40, 60, 300, '14', '106'],
  [106, 'Mainframe-Stalker', 'FAB/GLI', 'Stage 2', 'balance', 60, 70, 60, 90, 60, 80, 420, '28', '107'],
  [107, 'Ransom-Crawler', 'FAB/GLI', 'Final', 'balance', 80, 90, 80, 120, 80, 90, 540, null, null],
  [108, 'Grant-Mite', 'WRD/GLI', '3S Base', 'control', 50, 40, 50, 70, 60, 30, 300, '14', '109'],
  [109, 'Binder-Jin', 'WRD/GLI', 'Stage 2', 'control', 70, 60, 70, 100, 90, 30, 420, '28', '110'],
  [110, 'Paw-Solomon', 'WRD/GLI', 'Final', 'control', 100, 80, 100, 140, 110, 10, 540, null, null],
  [111, 'Buff-Ember', 'GLI', '3S Base', 'control', 50, 40, 50, 70, 50, 40, 300, '14', '112'],
  [112, 'Jitter-Clast', 'GLI/HEA', 'Stage 2', 'control', 60, 60, 60, 100, 80, 60, 420, '28', '113'],
  [113, 'Ping-Ferno', 'GLI/HEA', 'Final', 'control', 80, 80, 80, 130, 100, 70, 540, null, null],
  [114, 'Knight-Node', 'DAT', '3S Base', 'balance', 50, 50, 50, 50, 50, 50, 300, '14', '115'],
  [115, 'Server-Sentinel', 'DAT/VOL', 'Stage 2', 'balance', 60, 80, 60, 70, 60, 90, 420, '28', '116'],
  [116, 'Mainframe Monarch', 'DAT/VOL', 'Final', 'balance', 80, 110, 80, 90, 80, 100, 540, null, null],
  [117, 'Canal-Det', 'FLO', '2S Base', 'tank', 70, 40, 70, 40, 50, 30, 300, '21', '118'],
  [118, 'Grid-Loch', 'FLO/WRD', 'Final', 'tank', 140, 70, 150, 60, 100, 20, 540, null, null],
  [119, 'Wire-Wisp', 'DAT/APP', '2S Base', 'support', 40, 40, 40, 70, 50, 60, 300, '21', '120'],
  [120, 'Poly-Gone', 'DAT/APP', 'Final', 'support', 80, 60, 80, 110, 90, 120, 540, null, null],
  [121, 'Glimmer-Flare', 'ORI/HEA', 'Pseudo', 'balance', 100, 120, 100, 110, 120, 110, 660, null, null],
  [122, 'Quetzal-Strike', 'ORI/VOL', 'Pseudo', 'support', 90, 110, 90, 120, 110, 140, 660, null, null],
  [123, 'Ocelot-Frame', 'ORI/APP', 'Pseudo', 'gc', 80, 150, 70, 100, 80, 180, 660, null, null],
  [124, 'Terraguard', 'MIN', 'Pseudo', 'control', 120, 100, 150, 100, 120, 70, 660, null, null],
  [125, 'Tentacle-Tipper', 'OCC/APP', 'Pseudo', 'tank', 160, 80, 130, 110, 130, 50, 660, null, null],
  [126, 'Jingle-Logic', 'FAB/DAT', 'Pseudo', 'control', 90, 90, 100, 150, 120, 110, 660, null, null],
  [127, 'Anglure-Phage', 'VIR/FLO', 'Legend', 'support', 140, 100, 120, 120, 120, 120, 720, null, null],
  [128, 'Keylog-Host', 'VIR/APP', 'Legend', 'control', 100, 100, 100, 160, 120, 140, 720, null, null],
  [129, 'Wendigo-Virion', 'VIR/BIO', 'Legend', 'balance', 130, 130, 110, 110, 120, 120, 720, null, null],
  [130, 'Nyx-Husk', 'VIR/OCC', 'Legend', 'support', 120, 100, 100, 140, 160, 100, 720, null, null],
  [131, 'Mandate-Aegis', 'VIR/FAB', 'Legend', 'tank', 150, 120, 150, 100, 120, 80, 720, null, null],
  [132, 'Babel-Contagion', 'VIR/DAT', 'Legend', 'control', 110, 110, 110, 160, 130, 100, 720, null, null],
  [133, 'Trojan-Mirage', 'VIR/GLI', 'Legend', 'control', 100, 130, 100, 130, 120, 140, 720, null, null],
  [134, 'Codebreaker-Ball', 'VIR/WRD', 'Legend', 'balance', 120, 120, 140, 100, 140, 100, 720, null, null],
  [135, 'Cherno-Flare', 'VIR/HEA', 'Legend', 'gc', 100, 160, 80, 120, 100, 160, 720, null, null],
  [136, 'Amp-Leech', 'VIR/VOL', 'Legend', 'support', 110, 120, 100, 130, 120, 140, 720, null, null],
  [137, 'Strata-Erode', 'VIR/MIN', 'Legend', 'control', 140, 100, 160, 110, 110, 100, 720, null, null],
  [138, 'Nabu-Scribe', 'ORI/DAT', 'Legend', 'control', 100, 100, 100, 160, 140, 120, 720, null, null],
  [139, 'Apu-Titan', 'ORI/MIN', 'Legend', 'balance', 130, 130, 130, 110, 110, 110, 720, null, null],
  [140, 'Hel-Dominion', 'ORI/APP', 'Legend', 'balance', 110, 140, 100, 130, 100, 140, 720, null, null],
  [141, 'Kaji-Forge', 'ORI/FAB', 'Legend', 'support', 120, 120, 140, 110, 130, 100, 720, null, null],
  [142, 'Cernunnos-Core', 'ORI/BIO', 'Legend', 'support', 140, 110, 120, 120, 130, 100, 720, null, null],
  [143, 'Sutekh-Volt', 'ORI/VOL', 'Legend', 'control', 100, 120, 100, 140, 110, 150, 720, null, null],
  [144, 'Sol-Lyre', 'ORI/HEA', 'Legend', 'gc', 100, 160, 80, 120, 100, 160, 720, null, null],
  [145, 'Rta-Leviathan', 'ORI/FLO', 'Legend', 'balance', 140, 110, 130, 120, 120, 100, 720, null, null],
  [146, 'Nezha-Guard', 'ORI/WRD', 'Legend', 'support', 120, 100, 150, 100, 150, 100, 720, null, null],
  [147, 'Natara-Code', 'ORI/OCC', 'Legend', 'tank', 160, 110, 140, 110, 120, 80, 720, null, null],
  [148, 'Veles-Entropy', 'ORI/GLI', 'Legend', 'tank', 140, 130, 150, 100, 120, 80, 720, null, null],
  [149, 'Aethel-Prime', 'ORI', 'Phase 1 (Chosen God)', 'balance', 130, 130, 120, 140, 140, 120, 780, null, null],
  [150, 'Calamity-Core', 'VIR', 'Phase 2 (Opposing God)', 'balance', 130, 140, 140, 120, 120, 130, 780, null, null],
  [151, 'Omega-Frame', 'ORI/VIR', 'Phase 3 (Corrupted God)', 'balance', 140, 140, 140, 140, 140, 140, 840, null, null],
  [152, 'Cog-Chimp', 'BIO/FAB', '3S Base', 'brawler', 64, 74, 52, 26, 34, 50, 300, '14', '153'],
  [153, 'Vine-Gori', 'BIO/FAB', 'Stage 2', 'brawler', 88, 106, 72, 34, 46, 74, 420, '28', '154'],
  [154, 'Apex-Rilla', 'BIO/FAB', 'Final', 'brawler', 118, 142, 96, 42, 58, 84, 540, null, null],
  [155, 'Arbor-Genesis', 'BIO/ORI', 'Pseudo', 'balance', 114, 108, 110, 112, 112, 104, 660, null, null],
];

const VEHICLE_LINE_CONCEPTS: Record<number, string> = {
  100: 'Hot-pink miniature toy car with chunky wheels and a tiny sparking roof antenna',
  101: 'Hot-pink RC drift car with a glowing whip antenna, neon racing stripes, and wide treaded tires',
  102: 'Vivid solid hot-pink low-slung aerodynamic wedge sports coupe with glossy pink highlights, black tires, glowing headlight eyes, and rear spoiler',
  152: 'Tiny cute chibi baby robot-chimp seedling with a glowing two-leaf head sprout, mini brass ear cogs, and cheerful cyan LED eyes',
  153: 'Lean scrappy adolescent robotic bio-ape with a spiky emerald-leaf head crest, lanky steel joints wrapped in young glowing vines, and a compact chest LED',
  154: 'Towering biomechanical alpha silverback with canopy ferns, chrome pauldrons, and bio-plasma gauntlets',
  155: 'Majestic ancient ent tree-guardian with dark circuit-etched bark, emerald-and-gold blossom canopy, and a glowing Origin core',
};

const ROLE_FLAVOR: Record<MonsterRole, string> = {
  control: 'tactician',
  gc: 'striker',
  balance: 'all-rounder',
  brawler: 'bruiser',
  tank: 'bulwark',
  support: 'conduit',
};

function roundToTenth(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10) / 10;
}

function normalizeElementToken(raw: string): ElementType {
  const up = raw.trim().toUpperCase();
  if (up === 'VOLT') return 'VOL';
  if (up === 'MINERAL') return 'MIN';
  return up as ElementType;
}

function deriveStageNumber(stageLabel: string): 1 | 2 | 3 {
  if (
    stageLabel === '3S Base' ||
    stageLabel === '2S Base' ||
    stageLabel === 'DNA Base'
  ) {
    return 1;
  }
  if (stageLabel === 'Stage 2') return 2;
  return 3;
}

function deriveRarityCategory(stageLabel: string): RarityCategory {
  if (
    stageLabel === '3S Base' ||
    stageLabel === '2S Base' ||
    stageLabel === 'DNA Base'
  ) {
    return 'Base';
  }
  if (stageLabel === 'Stage 2') return 'Stage 2';
  if (stageLabel === 'Final' || stageLabel === 'Stage 3') return 'Final';
  if (stageLabel === 'Single') return 'Single';
  if (stageLabel === 'Pseudo') return 'Pseudo';
  if (stageLabel === 'Legend') return 'Legend';
  return 'God';
}

function deriveInRunEvoLevel(
  evoLvlRaw: string | null,
  stageLabel: string,
): number | null {
  if (!evoLvlRaw) return null;
  if (evoLvlRaw === '14' || evoLvlRaw === '30' || stageLabel === '3S Base' || stageLabel === 'DNA Base') {
    return EVOLVE_STAGE2_LEVEL;
  }
  if (evoLvlRaw === '21' || stageLabel === '2S Base') {
    return EVOLVE_2STAGE_LEVEL;
  }
  if (
    evoLvlRaw === '28' ||
    evoLvlRaw === '28+choice' ||
    evoLvlRaw === '40' ||
    stageLabel === 'Stage 2'
  ) {
    return EVOLVE_STAGE3_LEVEL;
  }
  return null;
}

function buildSpeciesFromCompactRow(row: CompactMonsterRow): MonsterSpecies {
  const [
    id,
    name,
    typeStr,
    stageLabel,
    rawRole,
    hp,
    strength,
    defense,
    intelligence,
    willpower,
    speed,
    _rawBst,
    evoLvlRaw,
    evoToRaw,
  ] = row;

  const role = String(rawRole).trim().toLowerCase() as MonsterRole;
  const types = typeStr
    .split('/')
    .map((t) => normalizeElementToken(t));
  const bespoke = BESPOKE_33_OVERRIDES[id];
  const lineType: ElementType = bespoke?.lineType ?? types[0];
  const vis = LINE_VISUALS[lineType] ?? LINE_VISUALS.DAT;
  const stage = deriveStageNumber(stageLabel);
  const rarityCategory = deriveRarityCategory(stageLabel);
  const evoLevel = deriveInRunEvoLevel(evoLvlRaw, stageLabel);
  const isBranchEvo =
    evoLvlRaw === '28+choice' ||
    Boolean(evoToRaw && (evoToRaw.includes('-') || evoToRaw.includes(',')));
  const evolvesToChoices = isBranchEvo ? [...EMBRAURA_BRANCH_IDS] : undefined;
  const evolvesToId =
    evoToRaw && !isBranchEvo ? Number(evoToRaw) : null;

  const staticAssetId = SPECIES_STATIC_ASSET_ID[id] ?? bespoke?.spriteAssetId;
  const spriteAssetId = staticAssetId ?? `proc_mon_${id}`;
  const isProceduralSprite = !staticAssetId;
  const spriteMeta = staticAssetId
    ? MONSTER_SPRITE_META[staticAssetId]
    : undefined;
  const aspectRatio = spriteMeta ? spriteMeta.aspectRatio : 1;

  const raw: RawMonsterStats = {
    hp,
    strength,
    defense,
    intelligence,
    willpower,
    speed,
  };
  const attackCategory: AttackCategory =
    intelligence > strength ? 'special' : 'physical';
  // Full unsquished 10x dataset stats (e.g. ShiZap HP 65, STR 65, DEF 38, INT 47, WIL 37, SPD 48, BST 300)
  const baseHpStat = Math.max(10, Math.round(hp));
  const baseHp = Math.max(20, Math.round(baseHpStat * 2));
  const baseStr = Math.max(10, Math.round(strength));
  const baseInt = Math.max(10, Math.round(intelligence));
  const baseAtk = Math.max(baseStr, baseInt);
  const baseDef = Math.max(10, Math.round(defense));
  const baseWil = Math.max(10, Math.round(willpower));
  const baseSpd = Math.max(10, Math.round(speed));
  const bst = Math.round(
    hp + strength + defense + intelligence + willpower + speed,
  );

  const snipDifficulty: SnipDifficulty =
    bespoke?.snipDifficulty ??
    (rarityCategory === 'Legend' ||
    rarityCategory === 'God' ||
    rarityCategory === 'Pseudo'
      ? 'High'
      : stage === 3
        ? 'Medium'
        : 'Low');

  const concept =
    bespoke?.concept ??
    VEHICLE_LINE_CONCEPTS[id] ??
    (rarityCategory === 'God'
      ? `${stageLabel} — transcendent ${types.join('/')} mainframe deity`
      : rarityCategory === 'Legend'
        ? types.includes('VIR')
          ? `Mythic ${types.join('/')} Virus legendary ${ROLE_FLAVOR[role]}`
          : `Mythic ${types.join('/')} Origin guardian ${ROLE_FLAVOR[role]}`
        : rarityCategory === 'Pseudo'
          ? `Elite ${types.join('/')} Pseudo-Legendary ${ROLE_FLAVOR[role]} powerhouse`
          : `${stageLabel} ${types.join('/')} PCB ${ROLE_FLAVOR[role]} construct`);

  const defaultHeal = getDefaultHealMove(types);
  const moves: MonsterMoveSet = bespoke?.moves
    ? {
        ...bespoke.moves,
        support: {name: defaultHeal.name, kind: 'HEAL', label: 'Heal'},
      }
    : {
        basic: {name: `${types[0]} Strike`},
        elemental: {name: `${types[types.length - 1]} Pulse`},
        support: {name: defaultHeal.name, kind: 'HEAL', label: 'Heal'},
      };

  return {
    id,
    name,
    concept,
    lineType,
    types,
    stage,
    stageLabel,
    rarityCategory,
    role,
    snipDifficulty,
    evoLvlRaw,
    evoLevel,
    evolvesToId,
    evolvesToChoices,
    isProceduralSprite,
    raw,
    baseHpStat,
    baseHp,
    baseStr,
    baseInt,
    baseAtk,
    attackCategory,
    baseDef,
    baseWil,
    baseSpd,
    bst,
    spriteAssetId,
    assetKey: spriteAssetId,
    aspectRatio,
    baseFacing: id === 102 ? 'left' : 'right',
    widthConfigKey: vis.widthConfigKey,
    heightConfigKey: vis.heightConfigKey,
    color: id === 102 ? '#FF2E93' : vis.color,
    accentColor:
      id === 102
        ? '#facc15'
        : types.length > 1
          ? LINE_VISUALS[types[1]]?.color ?? vis.accentColor
          : vis.accentColor,
    moves,
  };
}

/**
 * Computes crisp aspect-ratio-preserving dimensions fitted inside [maxW, maxH].
 * Supports BOTH HTMLImageElement (33 PNGs + Final Boss) AND HTMLCanvasElement (118 procedural sprites).
 */
export function computeFitSpriteBox(
  img: HTMLImageElement | HTMLCanvasElement | null | undefined,
  fallbackAspectRatio: number,
  maxW: number,
  maxH: number,
): {w: number; h: number} {
  let rawRatio = fallbackAspectRatio;
  if (img) {
    if ('naturalWidth' in img) {
      if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
        rawRatio = img.naturalWidth / img.naturalHeight;
      }
    } else if (img.width > 0 && img.height > 0) {
      rawRatio = img.width / img.height;
    }
  }
  const ratio = Number.isFinite(rawRatio) && rawRatio > 0 ? rawRatio : 1;
  if (ratio >= maxW / maxH) {
    return {w: maxW, h: maxW / ratio};
  }
  return {w: maxH * ratio, h: maxH};
}

export const MONSTER_ROSTER: MonsterSpecies[] = RAW_151_MONSTERS.map(
  buildSpeciesFromCompactRow,
);

export const TOTAL_SPECIES_COUNT = MONSTER_ROSTER.length;

export const MAX_SPECIES_ID = MONSTER_ROSTER.reduce(
  (max, s) => (s.id > max ? s.id : max),
  0,
);

export const RECRUITABLE_SPECIES_COUNT = MONSTER_ROSTER.filter(
  (s) => !UNTAMEABLE_SPECIES_IDS.includes(s.id),
).length;

export function isUntameableSpecies(speciesId: number): boolean {
  return (
    UNTAMEABLE_SPECIES_IDS.includes(speciesId) ||
    speciesId === FINAL_BOSS_SPECIES_ID
  );
}

export function isLegendarySpecies(speciesId: number): boolean {
  return getSpecies(speciesId).rarityCategory === 'Legend';
}

export function isPseudoSpecies(speciesId: number): boolean {
  return getSpecies(speciesId).rarityCategory === 'Pseudo';
}

export const SPECIES_BY_ID: Record<number, MonsterSpecies> = Object.fromEntries(
  MONSTER_ROSTER.map((s) => [s.id, s]),
);

export const MONSTERS_BY_ID: Record<number, MonsterSpecies> = SPECIES_BY_ID;

export const STAGE1_SPECIES_BY_LINE: Record<ElementType, number> = {
  FLO: 4,
  HEA: 28,
  VOL: 1,
  BIO: 22,
  MIN: 7,
  FAB: 31,
  APP: 56,
  GLI: 19,
  DAT: 114,
  OCC: 10,
  WRD: 82,
  ORI: 138,
  VIR: 127,
};

export const LEGACY_SPECIES_MIGRATION: Record<string, number> = {
  flow: 4,
  FLO: 4,
  heat: 28,
  HEA: 28,
  volt: 1,
  VOL: 1,
  bio: 22,
  BIO: 22,
  mineral: 7,
  MIN: 7,
  fabricated: 31,
  FAB: 31,
  apparition: 56,
  APP: 56,
  glitch: 19,
  GLI: 19,
  data: 114,
  DAT: 114,
  occult: 10,
  OCC: 10,
  ward: 82,
  WRD: 82,
};

// Strictly Tier-Gated Encounter Pools across all 151 PNGMons
// Stage 1 Base forms ONLY: 3S Base, 2S Base, and #43 Losthelix (DNA Base)
export const BASE_3S_AND_DNA_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.stageLabel === '3S Base' || s.stageLabel === 'DNA Base',
).map((s) => s.id);

export const BASE_2S_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.stageLabel === '2S Base',
).map((s) => s.id);

export const ALL_BASE_STAGE_IDS: number[] = MONSTER_ROSTER.filter(
  (s) =>
    s.stageLabel === '3S Base' ||
    s.stageLabel === '2S Base' ||
    s.stageLabel === 'DNA Base',
).map((s) => s.id);

export const STAGE1_IDS: number[] = ALL_BASE_STAGE_IDS;

// Stage 2 (3S Mid) forms ONLY
export const STAGE2_MID_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.stageLabel === 'Stage 2',
).map((s) => s.id);

export const STAGE2_AND_2S_IDS: number[] = STAGE2_MID_IDS;
export const STAGE2_IDS: number[] = STAGE2_MID_IDS;

export const SINGLE_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.stageLabel === 'Single',
).map((s) => s.id);

export const FINAL_AND_STAGE3_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.stageLabel === 'Final' || s.stageLabel === 'Stage 3',
).map((s) => s.id);

export const STAGE3_IDS: number[] = [...FINAL_AND_STAGE3_IDS, ...SINGLE_IDS];

export const PSEUDO_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.rarityCategory === 'Pseudo',
).map((s) => s.id);

export const LEGENDARY_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.rarityCategory === 'Legend',
).map((s) => s.id);

// Floor 5 Boss 1: Stage 1 Base or early 2S Base boss ONLY (never Stage 2 Mid / Final / Pseudo)
export const MINI_BOSS_FLOOR5_POOL: number[] = ALL_BASE_STAGE_IDS;

// Floor 10 Boss 2: Stage 2 (3S Mid) boss ONLY (never Stage 3 Final / Pseudo)
export const MINI_BOSS_FLOOR10_POOL: number[] = STAGE2_MID_IDS;

export const BOSS_SPECIES_POOL: number[] = [
  ...FINAL_AND_STAGE3_IDS,
  ...SINGLE_IDS,
];

/**
 * Dedicated Floor 15 Final Boss entity (rendered with `new_asset_1796432241064` 496x911).
 * Dynamically shifts across the 3 God Phases:
 * - > 65% HP: Phase 1 — Aethel-Prime (ORI)
 * - <= 65% HP: Phase 2 — Calamity-Core (VIR)
 * - <= 30% HP: Phase 3 — Omega-Frame (ORI/VIR)
 */
export const FINAL_BOSS_SPECIES: MonsterSpecies = {
  id: FINAL_BOSS_SPECIES_ID,
  name: 'Aethel-Prime',
  concept: '3-Phase Sovereign God Boss (Aethel-Prime → Calamity-Core → Omega-Frame)',
  lineType: 'ORI',
  types: ['ORI'],
  stage: 3,
  stageLabel: 'Phase 1 (Chosen God)',
  rarityCategory: 'God',
  role: 'balance',
  snipDifficulty: 'High',
  evoLvlRaw: null,
  evoLevel: null,
  evolvesToId: null,
  isProceduralSprite: false,
  raw: {
    hp: 140,
    strength: 140,
    defense: 140,
    intelligence: 140,
    willpower: 140,
    speed: 140,
  },
  baseHpStat: 140,
  baseHp: 280,
  baseStr: 140,
  baseInt: 140,
  baseAtk: 140,
  attackCategory: 'special',
  baseDef: 140,
  baseWil: 140,
  baseSpd: 140,
  bst: 840,
  spriteAssetId: FINAL_BOSS_ASSET_ID,
  assetKey: FINAL_BOSS_ASSET_ID,
  aspectRatio: FINAL_BOSS_SPRITE_META.aspectRatio,
  baseFacing: 'right',
  widthConfigKey: 'assetWardWidth',
  heightConfigKey: 'assetWardHeight',
  color: '#2dd4bf',
  accentColor: '#f43f5e',
  moves: {
    basic: {name: 'Primal Law'},
    elemental: {name: 'Decay'},
    support: {name: 'True Form', kind: 'BUFF_ATK', label: '+ATK'},
  },
};

export function isBossFloor(
  floor: number,
  targetDepth = BASE_MAX_FLOOR,
): boolean {
  const safeDepth = Math.max(
    MIN_DELVE_DEPTH,
    Math.min(ABSOLUTE_MAX_FLOOR, Math.floor(targetDepth || BASE_MAX_FLOOR)),
  );
  if (floor >= safeDepth) return true;
  return floor > 0 && floor % 5 === 0 && floor < safeDepth;
}

/**
 * Returns the skill upgrade stack budget per typed move for wild monsters & bosses
 * on Floors 16+ (0 on Floors 1-15; +1 extra stack for Mini-Bosses & Final Boss).
 */
export function getWildSkillUpgradeStacks(
  floor: number,
  isBoss: boolean,
): number {
  if (floor <= 15) return 0;
  const base =
    floor <= 20
      ? 1
      : floor <= 30
        ? 2
        : floor <= 45
          ? 3
          : floor <= 65
            ? 4
            : floor <= 85
              ? 5
              : 6;
  return base + (isBoss ? 1 : 0);
}

/**
 * Populates real `MoveUpgradeMap` stacks onto every typed move of a Floor 16+ wild PNGMon
 * or Boss using the exact same upgrade paths & stacking rules as the player (NEVER upgrading
 * `neutral_basic_strike`!).
 */
export function populateWildMoveUpgrades(
  equippedMoves: (EquippedMoveSlot | null)[],
  floor: number,
  isBoss: boolean,
): MoveUpgradeMap {
  const stacksPerMove = getWildSkillUpgradeStacks(floor, isBoss);
  const upgrades: MoveUpgradeMap = {};
  if (stacksPerMove <= 0) return upgrades;

  for (const slot of equippedMoves) {
    if (!slot) continue;
    const mv = getMove(slot.moveId);
    if (!isMoveUpgradeable(mv)) continue;

    for (let s = 0; s < stacksPerMove; s++) {
      const validPaths = mv.upgrade_paths.filter((path) =>
        canUpgradeMovePath(upgrades, mv, path),
      );
      if (validPaths.length === 0) break;

      // Weight combat-impactful aspects cleanly for enemies while still using real upgrade_paths
      const weighted = validPaths.map((path) => {
        let w = 6;
        if (path.powerDelta) w += 5;
        if (path.critBonusPct) w += 4;
        if (path.effectValueOverride !== undefined) w += 4;
        if (path.durationDelta) w += 3;
        if (path.stunBonusPct) w += 3;
        if (path.targetsOverride === 'double_enemy') w += isBoss ? 4 : 2;
        if (
          path.targetsOverride === 'self_and_ally' ||
          path.targetsOverride === 'all_allies'
        ) {
          w = Math.max(1, w - 4);
        }
        return {path, w};
      });

      const totalW = weighted.reduce((acc, item) => acc + item.w, 0);
      let roll = Math.random() * totalW;
      let chosen = weighted[0].path;
      for (const item of weighted) {
        roll -= item.w;
        if (roll <= 0) {
          chosen = item.path;
          break;
        }
      }
      incrementMoveUpgrade(upgrades, mv, chosen);
    }
  }

  return upgrades;
}

export function getSpecies(speciesId: number): MonsterSpecies {
  if (speciesId === FINAL_BOSS_SPECIES_ID) return FINAL_BOSS_SPECIES;
  return SPECIES_BY_ID[speciesId] ?? SPECIES_BY_ID[STARTER_SPECIES_ID];
}

export function resolveLegacySpeciesId(
  speciesId?: unknown,
  legacyType?: unknown,
): number {
  if (typeof speciesId === 'number' && SPECIES_BY_ID[speciesId]) {
    return speciesId;
  }
  if (typeof speciesId === 'string') {
    const num = Number(speciesId);
    if (Number.isFinite(num) && SPECIES_BY_ID[num]) return num;
    if (LEGACY_SPECIES_MIGRATION[speciesId]) {
      return LEGACY_SPECIES_MIGRATION[speciesId];
    }
  }
  if (typeof legacyType === 'string' && LEGACY_SPECIES_MIGRATION[legacyType]) {
    return LEGACY_SPECIES_MIGRATION[legacyType];
  }
  return STARTER_SPECIES_ID;
}

export function getSnipDifficultyBonus(diff: SnipDifficulty): number {
  if (diff === 'Low') return 8;
  if (diff === 'High') return -5;
  return 0;
}

export function getWildBaseRecruitChancePct(speciesId: number): number {
  if (isUntameableSpecies(speciesId)) return 0;
  const sp = getSpecies(speciesId);
  if (sp.rarityCategory === 'God') return 0;
  if (sp.rarityCategory === 'Pseudo') return 6;
  if (sp.rarityCategory === 'Legend') return 10;
  if (sp.stageLabel === '3S Base' || sp.stageLabel === 'DNA Base') return 12;
  if (sp.stageLabel === 'Stage 2' || sp.stageLabel === '2S Base') return 10;
  if (
    sp.stageLabel === 'Final' ||
    sp.stageLabel === 'Stage 3' ||
    sp.stageLabel === 'Single'
  ) {
    return 8;
  }
  return 10;
}

export function getRecruitChancePct(
  speciesId: number,
  kennelBonusPct: number,
  assistBonusPct: number,
): number {
  if (isUntameableSpecies(speciesId)) return 0;
  const sp = getSpecies(speciesId);
  if (sp.rarityCategory === 'God') return 0;
  const stageBase = getWildBaseRecruitChancePct(speciesId);
  const configBaseDelta = Math.round((getConfig('recruitChancePct') ?? 12) - 12);
  const raw = stageBase + configBaseDelta + kennelBonusPct + assistBonusPct;
  return Math.max(2, Math.min(WILD_RECRUIT_CAP_PCT, Math.round(raw)));
}

export function getMiniBossRecruitChancePct(
  speciesId: number,
  kennelBonusPct: number,
  assistBonusPct: number,
): number {
  if (isUntameableSpecies(speciesId)) return 0;
  const sp = getSpecies(speciesId);
  if (sp.rarityCategory === 'God') return 0;
  const raw = MINIBOSS_BASE_RECRUIT_PCT + kennelBonusPct + assistBonusPct;
  return Math.max(5, Math.min(MINIBOSS_RECRUIT_CAP_PCT, Math.round(raw)));
}

export function getXpToNextLevel(level: number): number {
  const lvl = Math.max(1, level);
  if (lvl === 1) return 28;
  return Math.round(36 + (lvl - 1) * 30 + Math.pow(lvl - 1, 1.52) * 11);
}

export function formatHpPercent(hp: number, maxHp: number): string {
  if (!Number.isFinite(hp) || !Number.isFinite(maxHp) || hp <= 0 || maxHp <= 0) {
    return '0%';
  }
  return `${Math.max(1, Math.min(100, Math.round((hp / maxHp) * 100)))}%`;
}

export const PLAYER_BASE_HP_OFFSET = 0;

/**
 * XP pacing calibrated for Lv. 15 / Lv. 22 / Lv. 30 evolutions:
 * - Floors 1–5: brisk Lv. 1->6+ early progression so Lv. 2/4 skill drafts feel snappy
 * - Floors 10–15: exploring player naturally reaches ~Lv. 15 (Stage 1 -> Stage 2 evolution!)
 * - Floors 17–21: 2-stage lines naturally reach ~Lv. 22
 * - Floors 25–35: exploring player naturally reaches ~Lv. 30 (Stage 2 -> Stage 3 Final evolution!)
 */
export function getWildXpReward(
  floor: number,
  stage: 1 | 2 | 3,
  isMiniBoss = false,
  isFinalBoss = false,
): number {
  const f = Math.max(1, floor);
  if (isFinalBoss) {
    return Math.max(1200, Math.round(700 + f * 36));
  }
  if (isMiniBoss) {
    if (f <= FLOOR_MINIBOSS_1) return 260;
    if (f <= FLOOR_MINIBOSS_2) return 440;
    if (f <= FLOOR_MINIBOSS_3) return 620;
    if (f <= FLOOR_MINIBOSS_4) return 840;
    return Math.round(840 + (f - 20) * 64 + Math.pow(f - 20, 1.3) * 6.5);
  }
  const deepExtra =
    f > 25 ? (f - 25) * 16 + Math.pow(f - 25, 1.32) * 3.4 : 0;
  const base =
    25 +
    (f - 1) * 11.5 +
    Math.max(0, f - 5) * 3.8 +
    Math.max(0, f - 15) * 4.8 +
    deepExtra;
  const earlyXpBoost = f <= 4 ? 1.15 : 1.0;
  const stageMult = stage === 3 ? 1.15 : stage === 2 ? 1.05 : 1.0;
  return Math.max(18, Math.round(base * stageMult * earlyXpBoost));
}

export interface ComputedMonsterStats {
  hpStat: number;
  maxHp: number;
  str: number;
  def: number;
  int: number;
  wil: number;
  spd: number;
  atk: number;
  bst: number;
}

export interface RelicStatMultOverride {
  hpMult: number;
  strMult: number;
  intMult: number;
  defMult: number;
  wilMult: number;
  spdMult: number;
}

export function getRoleGrowthWeights(species: MonsterSpecies): {
  hp: number;
  str: number;
  def: number;
  int: number;
  wil: number;
  spd: number;
} {
  const base = ROLE_GROWTH_PROFILES[species.role] ?? ROLE_GROWTH_PROFILES.balance;
  if (species.role === 'gc') {
    const favorsInt = species.baseInt > species.baseStr;
    return {
      hp: base.hp,
      str: favorsInt ? 1.0 : 1.5,
      def: base.def,
      int: favorsInt ? 1.5 : 1.0,
      wil: base.wil,
      spd: base.spd,
    };
  }
  return {
    hp: base.hp,
    str: base.str,
    def: base.def,
    int: base.int,
    wil: base.wil,
    spd: base.spd,
  };
}

export function computeMonsterStats(
  speciesId: number,
  level: number,
  dojoLevel = 0,
  relicMults?: RelicStatMultOverride,
): ComputedMonsterStats {
  const species = getSpecies(speciesId);
  const statMult = 1 + Math.max(0, dojoLevel) * 0.1;
  return computeScaledPartyStats(species, level, statMult, relicMults);
}

/**
 * Unsquished 10x Role-Based Stat Growth Formula (zero +26 HP offset):
 * - tank:    heavy DEF (1.55) + strong secondary STR (1.30) + solid HP (1.22) & WIL (1.05)
 * - support: heavy INT & WIL (++INT/WIL blocking INT) + steady HP/SPD
 * - brawler: scales more HP than STR (hp 1.50 > str 1.28)
 * - balance: scales evenly across all 6 stats (1.05 each)
 * - gc:      high primary offense (STR or INT = 1.50) & SPD (1.50), thinner bulk
 * - control: strong INT (1.35) & WIL (1.25) with smooth SPD/DEF
 */
export function computeScaledPartyStats(
  species: MonsterSpecies,
  level: number,
  statMult: number,
  relicMults?: RelicStatMultOverride,
): ComputedMonsterStats {
  const lvlBonus = Math.max(0, Math.floor(level) - 1);
  const safeMult = Number.isFinite(statMult) && statMult > 0 ? statMult : 1;
  const rm = relicMults ?? {
    hpMult: 1,
    strMult: 1,
    intMult: 1,
    defMult: 1,
    wilMult: 1,
    spdMult: 1,
  };
  const w = getRoleGrowthWeights(species);
  const growStat = (baseVal: number, weight: number): number =>
    baseVal + lvlBonus * (baseVal * 0.045 + 3.2) * weight;

  const hpStat = Math.max(
    10,
    Math.round(growStat(species.baseHpStat, w.hp) * safeMult * rm.hpMult),
  );
  const maxHp = Math.max(20, Math.round(hpStat * 2));
  const str = Math.max(
    10,
    Math.round(growStat(species.baseStr, w.str) * safeMult * rm.strMult),
  );
  const def = Math.max(
    10,
    Math.round(growStat(species.baseDef, w.def) * safeMult * rm.defMult),
  );
  const int = Math.max(
    10,
    Math.round(growStat(species.baseInt, w.int) * safeMult * rm.intMult),
  );
  const wil = Math.max(
    10,
    Math.round(growStat(species.baseWil, w.wil) * safeMult * rm.wilMult),
  );
  const spd = Math.max(
    10,
    Math.round(growStat(species.baseSpd, w.spd) * safeMult * rm.spdMult),
  );
  return {
    hpStat,
    maxHp,
    str,
    def,
    int,
    wil,
    spd,
    atk: Math.max(str, int),
    bst: species.bst,
  };
}

export interface EvolutionResult {
  evolved: boolean;
  oldName: string;
  newSpecies: MonsterSpecies;
  gainedNewType: boolean;
  hpGain: number;
  bstGain: number;
}

/**
 * Applies evolution from `mon` to any target species ID (linear or Embraura branching),
 * recalculating all 6 stats, preserving move progression, and healing gained HP + 15%.
 */
export function applyEvolutionToSpecies(
  mon: PartyMonster,
  targetSpeciesId: number,
  relicMults?: RelicStatMultOverride,
): EvolutionResult {
  const nextSp = getSpecies(targetSpeciesId);
  const oldName = mon.name;
  const oldMaxHp = mon.maxHp;
  const oldBst = mon.bst;
  const prevTypeSet = new Set(mon.types);
  const gainedNewType = nextSp.types.some((t) => !prevTypeSet.has(t));

  const stats = computeMonsterStats(
    nextSp.id,
    mon.level,
    mon.dojoLevel,
    relicMults,
  );
  const hpGain = Math.max(0, stats.maxHp - oldMaxHp);
  const evoBonusHeal = Math.max(2, Math.round(stats.maxHp * 0.15));

  mon.speciesId = nextSp.id;
  mon.lineType = nextSp.lineType;
  mon.type = nextSp.types[0];
  mon.types = [...nextSp.types];
  mon.stage = nextSp.stage;
  mon.name = nextSp.name;
  mon.maxHp = stats.maxHp;
  if (mon.hp > 0) {
    applyHeal(mon, hpGain + evoBonusHeal);
  }
  clampUnitHp(mon, mon.hp > 0 ? 1 : 0);
  mon.str = stats.str;
  mon.def = stats.def;
  mon.int = stats.int;
  mon.wil = stats.wil;
  mon.spd = stats.spd;
  mon.atk = stats.atk;
  mon.bst = stats.bst;
  mon.attackCategory = nextSp.attackCategory;
  const evoAllowedExtraIds = Array.from(
    new Set([
      ...(mon.extraMoveIds ?? []),
      ...(mon.recordedSkills ?? []).map((r) => r.moveId),
      ...mon.equippedMoves
        .filter((s): s is EquippedMoveSlot => s !== null && s.moveId !== NEUTRAL_BASIC_STRIKE_ID)
        .map((s) => s.moveId),
    ]),
  );
  mon.equippedMoves = sanitizeMoveLoadoutForTypes(
    mon.equippedMoves,
    nextSp.types,
    nextSp.role,
    mon.level,
    false,
    evoAllowedExtraIds,
  );
  mon.moveSlots = extractMoveSlotIds(mon.equippedMoves);

  return {
    evolved: true,
    oldName,
    newSpecies: nextSp,
    gainedNewType,
    hpGain,
    bstGain: Math.max(0, stats.bst - oldBst),
  };
}

/**
 * Returns the 11 Stage 3 branch choices (#45..#55) if `mon` is #44 Embraura at Lv. 30+.
 */
export function canTriggerBranchEvolution(mon: PartyMonster): number[] | null {
  const sp = getSpecies(mon.speciesId);
  if (
    sp.evolvesToChoices &&
    sp.evolvesToChoices.length > 0 &&
    sp.evoLevel !== null &&
    mon.level >= sp.evoLevel
  ) {
    return sp.evolvesToChoices;
  }
  return null;
}

/**
 * Checks linear in-run evolution:
 * - "14" (3S Base / DNA Base) -> Lv. 15
 * - "21" (2S Base) -> Lv. 22
 * - "28" (Stage 2) -> Lv. 30
 * (#44 Embraura's "28+choice" is handled via `canTriggerBranchEvolution` + `applyEvolutionToSpecies`.)
 */
export function checkAndApplyEvolution(
  mon: PartyMonster,
  relicMults?: RelicStatMultOverride,
): EvolutionResult | null {
  const currentSp = getSpecies(mon.speciesId);
  if (!currentSp.evolvesToId || currentSp.evoLevel === null) return null;
  if (mon.level < currentSp.evoLevel) return null;
  return applyEvolutionToSpecies(mon, currentSp.evolvesToId, relicMults);
}

export function drawMonsterFallbackSprite(
  ctx: CanvasRenderingContext2D,
  type: ElementType,
  x: number,
  y: number,
  w: number,
  h: number,
  speciesId?: number,
): void {
  const vis = LINE_VISUALS[type] ?? LINE_VISUALS.DAT;
  const px = Math.round(x);
  const py = Math.round(y);
  const pw = Math.max(16, Math.round(w));
  const ph = Math.max(16, Math.round(h));
  const cx = px + Math.round(pw / 2);
  const cy = py + Math.round(ph / 2);

  ctx.save();
  ctx.fillStyle = '#070912';

  if (speciesId === FINAL_BOSS_SPECIES_ID) {
    ctx.fillRect(px + Math.round(pw * 0.2), py + Math.round(ph * 0.14), Math.round(pw * 0.6), Math.round(ph * 0.82));
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(px + Math.round(pw * 0.22), py + Math.round(ph * 0.18), Math.round(pw * 0.28), Math.round(ph * 0.72));
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(px + Math.round(pw * 0.5), py + Math.round(ph * 0.18), Math.round(pw * 0.28), Math.round(ph * 0.72));
    ctx.fillStyle = '#67e8f9';
    ctx.fillRect(px + Math.round(pw * 0.28), py + Math.round(ph * 0.02), Math.round(pw * 0.12), Math.round(ph * 0.14));
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(px + Math.round(pw * 0.6), py + Math.round(ph * 0.02), Math.round(pw * 0.12), Math.round(ph * 0.14));
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(px + Math.round(pw * 0.36), py + Math.round(ph * 0.08), Math.round(pw * 0.28), Math.round(ph * 0.12));
    ctx.fillStyle = '#facc15';
    ctx.fillRect(px + Math.round(pw * 0.45), py + Math.round(ph * 0.44), Math.round(pw * 0.1), Math.round(ph * 0.42));
    ctx.restore();
    return;
  }

  if (speciesId === 58) {
    ctx.fillRect(px + Math.round(pw * 0.16), py + Math.round(ph * 0.08), Math.round(pw * 0.68), Math.round(ph * 0.82));
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(px + Math.round(pw * 0.18), py + Math.round(ph * 0.1), Math.round(pw * 0.64), Math.round(ph * 0.26));
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(px + Math.round(pw * 0.2), py + Math.round(ph * 0.34), Math.round(pw * 0.6), Math.round(ph * 0.52));
    ctx.fillStyle = '#581c87';
    ctx.fillRect(px + Math.round(pw * 0.28), py + Math.round(ph * 0.22), Math.round(pw * 0.44), Math.round(ph * 0.26));
    ctx.fillStyle = '#e9d5ff';
    ctx.fillRect(px + Math.round(pw * 0.38), py + Math.round(ph * 0.3), 5, 5);
    ctx.fillRect(px + Math.round(pw * 0.58), py + Math.round(ph * 0.3), 5, 5);
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + Math.round(ph * 0.06), Math.max(4, pw * 0.46), Math.max(2, ph * 0.16), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.fillRect(px + 4, py + 6, pw - 8, ph - 10);
  ctx.fillStyle = vis.color;
  ctx.fillRect(px + 7, py + 9, pw - 14, ph - 16);
  ctx.fillStyle = vis.accentColor;
  ctx.fillRect(px + 9, py + 11, Math.round((pw - 18) * 0.5), 5);
  ctx.fillStyle = '#05070f';
  ctx.fillRect(px + Math.round(pw * 0.56), py + Math.round(ph * 0.38), 5, 6);
  ctx.fillRect(px + Math.round(pw * 0.72), py + Math.round(ph * 0.38), 5, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(px + Math.round(pw * 0.58), py + Math.round(ph * 0.39), 2, 2);
  ctx.fillRect(px + Math.round(pw * 0.74), py + Math.round(ph * 0.39), 2, 2);
  ctx.restore();
}

export const ALL_TYPE_CHART_LIST: TypeChartEntry[] = [
  {
    code: 'HEA',
    name: 'Heat',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-400/60',
    strongAgainst: ['BIO', 'FAB'],
    resistedBy: ['HEA', 'FLO', 'MIN'],
  },
  {
    code: 'FLO',
    name: 'Flow',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/60',
    strongAgainst: ['HEA', 'MIN'],
    resistedBy: ['FLO', 'VOL', 'BIO'],
  },
  {
    code: 'VOL',
    name: 'Volt',
    badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/60',
    strongAgainst: ['FLO', 'FAB'],
    resistedBy: ['VOL', 'MIN'],
  },
  {
    code: 'BIO',
    name: 'Bio',
    badgeClass: 'bg-lime-500/20 text-lime-300 border-lime-400/60',
    strongAgainst: ['FLO', 'MIN'],
    resistedBy: ['HEA', 'BIO', 'FAB', 'VIR'],
  },
  {
    code: 'MIN',
    name: 'Mineral',
    badgeClass: 'bg-amber-700/30 text-amber-200 border-amber-500/60',
    strongAgainst: ['HEA', 'VOL'],
    resistedBy: ['MIN', 'BIO'],
  },
  {
    code: 'FAB',
    name: 'Fabricated',
    badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-400/60',
    strongAgainst: ['VOL', 'BIO'],
    resistedBy: ['HEA', 'FAB', 'WRD', 'ORI'],
  },
  {
    code: 'APP',
    name: 'Apparition',
    badgeClass: 'bg-indigo-500/25 text-indigo-300 border-indigo-400/60',
    strongAgainst: ['DAT', 'WRD'],
    resistedBy: ['APP', 'GLI', 'ORI'],
  },
  {
    code: 'GLI',
    name: 'Glitch',
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/60',
    strongAgainst: ['APP', 'OCC'],
    resistedBy: ['GLI', 'DAT', 'WRD', 'VIR'],
  },
  {
    code: 'DAT',
    name: 'Data',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/60',
    strongAgainst: ['GLI', 'OCC'],
    resistedBy: ['APP', 'DAT', 'WRD', 'VIR'],
  },
  {
    code: 'OCC',
    name: 'Occult',
    badgeClass: 'bg-fuchsia-600/25 text-fuchsia-200 border-amber-400/60',
    strongAgainst: ['APP', 'WRD'],
    resistedBy: ['GLI', 'DAT', 'OCC', 'ORI'],
  },
  {
    code: 'WRD',
    name: 'Ward',
    badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-400/60',
    strongAgainst: ['GLI', 'DAT'],
    resistedBy: ['APP', 'OCC', 'WRD'],
  },
  {
    code: 'ORI',
    name: 'Origin',
    badgeClass: 'bg-teal-500/20 text-teal-200 border-teal-400/60',
    strongAgainst: ['GLI', 'VIR'],
    resistedBy: ['DAT'],
  },
  {
    code: 'VIR',
    name: 'Virus',
    badgeClass: 'bg-rose-500/25 text-rose-300 border-rose-400/60',
    strongAgainst: ['DAT', 'ORI'],
    resistedBy: ['GLI'],
  },
];

const TYPE_CHART: Record<
  AllElementType,
  Partial<Record<AllElementType, number>>
> = {
  HEA: {BIO: 2, FAB: 2, HEA: 0.5, FLO: 0.5, MIN: 0.5},
  FLO: {HEA: 2, MIN: 2, FLO: 0.5, VOL: 0.5, BIO: 0.5},
  VOL: {FLO: 2, FAB: 2, VOL: 0.5, MIN: 0.5},
  BIO: {FLO: 2, MIN: 2, HEA: 0.5, BIO: 0.5, FAB: 0.5, VIR: 0.5},
  MIN: {HEA: 2, VOL: 2, MIN: 0.5, BIO: 0.5},
  FAB: {VOL: 2, BIO: 2, HEA: 0.5, FAB: 0.5, WRD: 0.5, ORI: 0.5},
  APP: {DAT: 2, WRD: 2, APP: 0.5, GLI: 0.5, ORI: 0.5},
  GLI: {APP: 2, OCC: 2, GLI: 0.5, DAT: 0.5, WRD: 0.5, VIR: 0.5},
  DAT: {GLI: 2, OCC: 2, APP: 0.5, DAT: 0.5, WRD: 0.5, VIR: 0.5},
  OCC: {APP: 2, WRD: 2, GLI: 0.5, DAT: 0.5, OCC: 0.5, ORI: 0.5},
  WRD: {GLI: 2, DAT: 2, APP: 0.5, OCC: 0.5, WRD: 0.5},
  ORI: {GLI: 2, VIR: 2, DAT: 0.5},
  VIR: {DAT: 2, ORI: 2, GLI: 0.5},
};

export function getTypeMultiplier(
  attacker: AllElementType,
  defender: AllElementType,
): number {
  return TYPE_CHART[attacker]?.[defender] ?? 1;
}

export function getDualTypeMultiplier(
  attackType: MoveElementType,
  defenderTypes: AllElementType[],
): number {
  if (attackType === 'NEUTRAL') return 1;
  let mult = 1;
  const seen = new Set<AllElementType>();
  for (const defType of defenderTypes) {
    if (seen.has(defType)) continue;
    seen.add(defType);
    mult *= getTypeMultiplier(attackType, defType);
  }
  return mult;
}

export function getBestAttackTypeAndMult(
  attackerTypes: ElementType[],
  defenderTypes: ElementType[],
): {attackType: ElementType; multiplier: number} {
  let bestType = attackerTypes[0] ?? 'FLO';
  let bestMult = getDualTypeMultiplier(bestType, defenderTypes);
  for (let i = 1; i < attackerTypes.length; i++) {
    const candidate = attackerTypes[i];
    const m = getDualTypeMultiplier(candidate, defenderTypes);
    if (m > bestMult) {
      bestType = candidate;
      bestMult = m;
    }
  }
  return {attackType: bestType, multiplier: bestMult};
}

export function getEffectiveAtk(
  baseAtk: number,
  atkBuffTurns: number,
  buffPctOverride?: number,
): number {
  if (atkBuffTurns <= 0) return baseAtk;
  const pct = buffPctOverride ?? getConfig('buffPercent');
  return Math.round(baseAtk * (1 + pct / 100));
}

export function getEffectiveDef(
  baseDef: number,
  defBuffTurns: number,
): number {
  if (defBuffTurns <= 0) return baseDef;
  return Math.round(baseDef * (1 + getConfig('buffPercent') / 100));
}

export interface DefenseMitigationResult {
  mult: number;
  isWalled: boolean;
  reductionPct: number;
  effectiveDef: number;
  ratio: number;
}

/**
 * Unified threshold-based DEF-vs-STR and WIL-vs-INT mitigation curve shared by
 * ALL damage-dealing moves (player, ally, wild enemy, and boss):
 * - Crits slightly pierce defense (`effectiveDef = defStat * 0.85`).
 * - Heavy Armor / Will Wall (`effectiveDef > atkStat`, ratio < 1.0):
 *     steep progressive reduction `Math.max(0.16, Math.pow(ratio, 1.85))`
 *     (e.g. 1.25x -> -34%, 1.5x -> -53%, 2.0x -> -72%, 2.5x -> -82%).
 * - Offense Breakthrough (`atkStat > effectiveDef`, ratio > 1.0):
 *     smooth scaling `Math.min(1.85, Math.pow(ratio, 0.72))`.
 */
export function computeDefenseMitigation(
  atkStat: number,
  defStat: number,
  isCrit = false,
): DefenseMitigationResult {
  const safeAtk = Number.isFinite(atkStat) ? Math.max(0.05, atkStat) : 50;
  const safeDef = Number.isFinite(defStat) ? Math.max(1, defStat) : 50;
  const effectiveDef = isCrit ? Math.max(1, safeDef * 0.85) : safeDef;
  const ratio = Math.max(0.05, safeAtk) / Math.max(1, effectiveDef);

  let mult: number;
  if (ratio < 1.0) {
    mult = Math.max(0.16, Math.pow(ratio, 1.85));
  } else if (ratio > 1.0) {
    mult = Math.min(1.85, Math.pow(ratio, 0.72));
  } else {
    mult = 1.0;
  }

  const isWalled = effectiveDef > safeAtk * 1.15;
  const reductionPct = mult < 1.0 ? Math.round((1 - mult) * 100) : 0;

  return {
    mult,
    isWalled,
    reductionPct,
    effectiveDef,
    ratio,
  };
}

/**
 * Unsquished 10x Combat Damage Formula powered by `computeDefenseMitigation`:
 * - Physical (STR >= INT): attackerAtk = STR mitigated directly by defenderStat = DEF
 * - Special  (INT > STR):  attackerAtk = INT mitigated directly by defenderStat = WIL
 * Calibrated around `mult = 1.0` at equal stats (`Basic Strike` ~16-22% Max HP,
 * typed skills ~24-34% Max HP), while DEF > STR Tanks and WIL > INT Supports
 * dramatically blunt incoming damage (always clamping final hit >= 1).
 */
export function calculateDamage(
  basePower: number,
  attackerAtk: number,
  defenderStat: number,
  typeMultiplier: number,
  damageScale = 1,
  isCrit = false,
): number {
  const safePower = Number.isFinite(basePower) ? Math.max(0.5, basePower) : 2;
  const safeAtk = Number.isFinite(attackerAtk) ? Math.max(1, attackerAtk) : 50;
  const safeDef = Number.isFinite(defenderStat) ? Math.max(1, defenderStat) : 50;
  const safeMult = Number.isFinite(typeMultiplier)
    ? Math.max(0.25, typeMultiplier)
    : 1;
  const safeScale = Number.isFinite(damageScale) ? Math.max(0.1, damageScale) : 1;
  const powerFactor = 0.25 + safePower * 0.17;
  const {mult: defMitMult} = computeDefenseMitigation(safeAtk, safeDef, isCrit);
  const baseHit = (4.5 + safeAtk * 0.52) * powerFactor * defMitMult;
  const raw = baseHit * safeMult * safeScale;
  return Number.isFinite(raw) ? Math.max(1, Math.round(raw)) : 1;
}

/**
 * Asymmetric tactical-delve enemy outgoing damage curve:
 * - Non-Overclocked Wilds: 0.55x (F1-4) -> 0.62x (F5-14) -> 0.68x (F15-29) -> 0.74x (F30+)
 * - Non-Overclocked Bosses: 0.62x (F5 Boss 1) -> 0.64x (F10) -> 0.70x (F15-29) -> 0.75x (F30+) -> 0.78x (F100 God Boss)
 * - Scales higher (+8%/tier) when Overclock Spire is active!
 */
export function getWildDamageScale(
  floor: number,
  isBoss: boolean,
  isFinalBoss = false,
  activeOverclockTier = 0,
): number {
  let base: number;
  if (isFinalBoss) {
    base = 0.78;
  } else if (isBoss) {
    if (floor <= FLOOR_MINIBOSS_1) base = 0.62;
    else if (floor <= 14) base = 0.64;
    else if (floor <= 29) base = 0.7;
    else base = 0.75;
  } else {
    if (floor <= 4) base = 0.55;
    else if (floor <= 14) base = 0.62;
    else if (floor <= 29) base = 0.68;
    else base = 0.74;
  }
  const ocTier = Math.max(0, Math.floor(activeOverclockTier || 0));
  const ocScale = ocTier > 0 ? 1 + ocTier * 0.08 : 1;
  return base * ocScale;
}

/**
 * Speed-based combat movement allowance (only used while in combat or with an enemy in sight):
 * - actorSpd >= rivalSpd * 1.65 -> 3 tiles/turn
 * - actorSpd >= rivalSpd * 1.22 -> 2 tiles/turn
 * - otherwise -> 1 tile/turn
 */
export function getCombatMoveAllowance(
  actorSpd: number,
  rivalSpd: number,
): 1 | 2 | 3 {
  const safeActor = Number.isFinite(actorSpd) ? Math.max(1, actorSpd) : 50;
  const safeRival = Number.isFinite(rivalSpd) ? Math.max(1, rivalSpd) : 50;
  if (safeActor >= safeRival * 1.65) return 3;
  if (safeActor >= safeRival * 1.22) return 2;
  return 1;
}

/**
 * Returns all living enemies currently in combat or in sight with the player
 * (any boss arena enemy, any enemy sharing the player's current room, or any
 * visible enemy within 7 tiles). Empty array = out of combat (1 tile/turn).
 */
export function getVisibleCombatEnemies(
  map: FloorMap | undefined,
  enemies: WildMonster[],
  px: number,
  py: number,
): WildMonster[] {
  if (!map) return [];
  const playerRoomId = getRoomIdAt(map, px, py);
  const list: WildMonster[] = [];
  for (const en of enemies) {
    if (en.hp <= 0) continue;
    if (map.isBossArenaFloor) {
      list.push(en);
      continue;
    }
    const sz = en.size || 1;
    let inSameRoom = false;
    let visibleNearby = false;
    const cheb = getEnemyChebyshevDistanceToPoint(en, px, py);
    for (let oy = 0; oy < sz; oy++) {
      for (let ox = 0; ox < sz; ox++) {
        const tx = en.gx + ox;
        const ty = en.gy + oy;
        if (playerRoomId >= 0 && getRoomIdAt(map, tx, ty) === playerRoomId) {
          inSameRoom = true;
        }
        if (cheb <= 7 && map.visible[ty]?.[tx]) {
          visibleNearby = true;
        }
      }
    }
    if (inSameRoom || visibleNearby) {
      list.push(en);
    }
  }
  return list;
}

export function getRunStarterLevel(party: ReadonlyArray<PartyMonster>): number {
  const starter = party.find((m) => m.isRunStarter) ?? party[0];
  return Math.max(
    1,
    Math.min(MAX_MONSTER_LEVEL, Math.floor(starter?.level ?? 1)),
  );
}

export function getWildMovePower(floor: number, isElemental: boolean): number {
  if (floor <= 2) return isElemental ? 2 : 1;
  if (floor <= 9) return isElemental ? 3 : 2;
  if (floor <= 15) return isElemental ? 4 : 2;
  return isElemental ? 5 : 3;
}

let uidCounter = 1;
function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}`;
}

export function createPartyMonster(
  speciesId: number,
  level = 1,
  statMult = 1,
  uidOverride?: string,
  customPlan?: (EquippedMoveSlot | null)[],
  dojoLevelOverride?: number,
  relicMults?: RelicStatMultOverride,
  extraMoveIds: string[] = [],
): PartyMonster {
  const sp = getSpecies(speciesId);
  const dojoLevel =
    dojoLevelOverride !== undefined
      ? Math.max(0, dojoLevelOverride)
      : Math.max(0, Math.round((statMult - 1) * 1000) / 100);
  const stats = computeMonsterStats(speciesId, level, dojoLevel, relicMults);
  const equippedMoves = customPlan
    ? sanitizeMoveLoadoutForTypes(customPlan, sp.types, sp.role, level, true)
    : getDefaultMoveLoadout(sp.types, sp.role, level);
  const moveSlots = extractMoveSlotIds(equippedMoves);
  const compilerPlan = customPlan
    ? Array.from({length: MOVE_SLOT_COUNT}, (_, i) => {
        const s = customPlan[i];
        return s ? {...s} : null;
      })
    : undefined;
  const moveUpgrades: MoveUpgradeMap = {};
  const seedSlotUpgrade = (s: EquippedMoveSlot | null | undefined) => {
    if (!s || !s.upgradeId) return;
    const mv = getMove(s.moveId);
    if (!isMoveUpgradeable(mv)) return;
    const path = getMoveUpgrade(mv, s.upgradeId);
    if (path) {
      incrementMoveUpgrade(moveUpgrades, mv, path);
    }
  };
  for (const s of equippedMoves) {
    seedSlotUpgrade(s);
  }
  if (compilerPlan) {
    for (let i = 2; i < compilerPlan.length; i++) {
      const ps = compilerPlan[i];
      if (ps && !equippedMoves.some((e) => e && e.moveId === ps.moveId)) {
        seedSlotUpgrade(ps);
      }
    }
  }
  return {
    uid: uidOverride ?? nextUid('party'),
    speciesId: sp.id,
    lineType: sp.lineType,
    type: sp.types[0],
    types: [...sp.types],
    stage: sp.stage,
    name: sp.name,
    level,
    xp: 0,
    nextXp: getXpToNextLevel(level),
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    str: stats.str,
    int: stats.int,
    atk: stats.atk,
    attackCategory: sp.attackCategory,
    def: stats.def,
    wil: stats.wil,
    spd: stats.spd,
    bst: stats.bst,
    dojoLevel,
    statMult: 1 + dojoLevel * 0.1,
    atkBuffTurns: 0,
    defBuffTurns: 0,
    equippedMoves,
    moveSlots,
    moveUpgrades,
    extraMoveIds: [...extraMoveIds],
    recordedSkills: [],
    compilerPlan,
    resurgenceUsedOnFloor: 0,
    resurgenceDmgBonus: 0,
    statuses: [],
    shieldHp: 0,
    shieldMaxHp: 0,
    lastDamageTaken: 0,
    isBoss: false,
    isEnemy: false,
    stunImmunityTurns: 0,
    gx: 0,
    gy: 0,
    vx: 0,
    vy: 0,
    facing: 'right',
    lungeX: 0,
    lungeY: 0,
    lungeTimer: 0,
    flashTimer: 0,
    evolutionFlash: 0,
    skillCd: 0,
    healCd: 0,
    behavior: 'tactical',
    isRunStarter: false,
    wanderTarget: null,
    anim: createMonsterAnimState(0, 0),
  };
}

export interface FinalBossStageConfig {
  stage: 1 | 2 | 3;
  speciesId: number;
  name: string;
  types: ElementType[];
  lineType: ElementType;
  maxHp: number;
  str: number;
  def: number;
  int: number;
  wil: number;
  spd: number;
  bst: number;
  moveIds: string[];
}

/**
 * Authoritative 3-Stage Sequential Floor 100 Final Boss Gauntlet configurations:
 * - Stage 1 / 3: #149 Aethel-Prime (ORI, aethel_prime.png, 780 BST)
 * - Stage 2 / 3: #150 Calamity-Core (VIR, calamity_core.png, 780 BST)
 * - Stage 3 / 3: #151 Omega-Frame (ORI/VIR, omega_frame.png, 840 BST)
 * Anchored strictly to the Run Starter's level (1.0x combat stats when not Overclocked),
 * scaling higher ONLY when Overclock Spire is active (+2 Lv/tier & +20% stats/tier).
 */
export function getFinalBossStageConfig(
  stage: 1 | 2 | 3,
  overclockStatMult = 1,
  _targetDepth = GOD_GAUNTLET_FLOOR,
  starterLevel = 1,
  activeOverclockTier?: number,
): FinalBossStageConfig {
  const inferredTier =
    activeOverclockTier !== undefined
      ? Math.max(0, Math.floor(activeOverclockTier))
      : Math.max(0, Math.round(((overclockStatMult || 1) - 1) / 0.2));
  const ocMult = inferredTier > 0 ? 1 + inferredTier * 0.2 : 1;
  const bossLevel = Math.max(
    1,
    Math.min(MAX_MONSTER_LEVEL, Math.floor(starterLevel || 1) + inferredTier * 2),
  );

  const stageIdx = stage === 1 ? 0 : stage === 2 ? 1 : 2;
  const sp = getSpecies(GOD_PHASE_IDS[stageIdx]);
  const scaled = computeScaledPartyStats(sp, bossLevel, ocMult);
  const bossHpMult = stage === 1 ? 2.4 : stage === 2 ? 2.7 : 3.0;

  if (stage === 1) {
    return {
      stage: 1,
      speciesId: sp.id,
      name: sp.name,
      types: ['ORI'],
      lineType: 'ORI',
      maxHp: Math.round(scaled.maxHp * bossHpMult),
      str: scaled.str,
      def: scaled.def,
      int: scaled.int,
      wil: scaled.wil,
      spd: scaled.spd,
      bst: sp.bst,
      moveIds: [
        NEUTRAL_BASIC_STRIKE_ID,
        'primordial_mending',
        'primal_law',
        'code_bind',
        'sanctuary',
      ],
    };
  }
  if (stage === 2) {
    return {
      stage: 2,
      speciesId: sp.id,
      name: sp.name,
      types: ['VIR'],
      lineType: 'VIR',
      maxHp: Math.round(scaled.maxHp * bossHpMult),
      str: scaled.str,
      def: scaled.def,
      int: scaled.int,
      wil: scaled.wil,
      spd: scaled.spd,
      bst: sp.bst,
      moveIds: [
        NEUTRAL_BASIC_STRIKE_ID,
        'cellular_feast',
        'infect',
        'decay',
        'propagation',
      ],
    };
  }
  return {
    stage: 3,
    speciesId: sp.id,
    name: sp.name,
    types: ['ORI', 'VIR'],
    lineType: 'ORI',
    maxHp: Math.round(scaled.maxHp * bossHpMult),
    str: scaled.str,
    def: scaled.def,
    int: scaled.int,
    wil: scaled.wil,
    spd: scaled.spd,
    bst: sp.bst,
    moveIds: [
      NEUTRAL_BASIC_STRIKE_ID,
      'primordial_mending',
      'primal_law',
      'infect',
      'decay',
    ],
  };
}

/**
 * Morphs the Final Boss cleanly into Stage 2 (Calamity-Core) or Stage 3 (Omega-Frame)
 * anchored strictly to the Run Starter's level (+ Overclock Spire if active).
 */
export function applyFinalBossStageTransform(
  boss: WildMonster,
  nextStage: 2 | 3,
  overclockStatMult = 1,
  targetDepth = GOD_GAUNTLET_FLOOR,
  starterLevel = 1,
  activeOverclockTier?: number,
): FinalBossStageConfig {
  const inferredTier =
    activeOverclockTier !== undefined
      ? Math.max(0, Math.floor(activeOverclockTier))
      : Math.max(0, Math.round(((overclockStatMult || 1) - 1) / 0.2));
  const cfg = getFinalBossStageConfig(
    nextStage,
    overclockStatMult,
    targetDepth,
    starterLevel,
    inferredTier,
  );
  const sp = getSpecies(cfg.speciesId);
  const slots: (EquippedMoveSlot | null)[] = Array.from(
    {length: MOVE_SLOT_COUNT},
    (_, idx) =>
      cfg.moveIds[idx]
        ? {moveId: cfg.moveIds[idx], upgradeId: null, cooldown: 0}
        : null,
  );

  boss.bossPhase = nextStage;
  boss.speciesId = cfg.speciesId;
  boss.name = cfg.name;
  boss.types = [...cfg.types];
  boss.type = cfg.types[0];
  boss.lineType = cfg.lineType;
  boss.stage = sp.stage;
  boss.level = Math.max(
    1,
    Math.min(MAX_MONSTER_LEVEL, Math.floor(starterLevel || 1) + inferredTier * 2),
  );
  boss.attackCategory = sp.attackCategory;
  boss.maxHp = cfg.maxHp;
  boss.hp = cfg.maxHp;
  boss.str = cfg.str;
  boss.def = cfg.def;
  boss.int = cfg.int;
  boss.wil = cfg.wil;
  boss.spd = cfg.spd;
  boss.atk = Math.max(cfg.str, cfg.int);
  boss.bst = cfg.bst;
  boss.equippedMoves = slots;
  boss.moveSlots = extractMoveSlotIds(slots);
  boss.moveUpgrades = populateWildMoveUpgrades(slots, targetDepth, true);
  boss.skillUpgradeTier = getWildSkillUpgradeStacks(targetDepth, true);
  boss.statuses = [];
  boss.shieldHp = 0;
  boss.shieldMaxHp = 0;
  boss.lastDamageTaken = 0;
  boss.atkBuffTurns = nextStage === 2 ? 4 : 5;
  boss.defBuffTurns = 0;
  boss.elementalCooldown = 0;
  boss.protectiveCooldown = 1;
  boss.buffCooldown = 1;
  boss.healCooldown = 0;
  boss.healsUsed = 0;
  boss.stunImmunityTurns = 1;
  boss.telegraphPulseTurns = 0;
  boss.telegraphTiles = [];
  boss.pulseCooldown = nextStage === 3 ? 2 : 0;
  boss.hitFlash = 0.35;
  return cfg;
}

function buildWildMoveLoadout(
  sp: MonsterSpecies,
  level: number,
  isFinalBoss: boolean,
): (EquippedMoveSlot | null)[] {
  if (isFinalBoss) {
    // Stage 1 / 3: #149 Aethel-Prime (ORI) dedicated moveset (Slot 1 Basic Strike + Slot 2 Primordial Mending)
    const cfg = getFinalBossStageConfig(1);
    return Array.from({length: MOVE_SLOT_COUNT}, (_, idx) =>
      cfg.moveIds[idx]
        ? {moveId: cfg.moveIds[idx], upgradeId: null, cooldown: 0}
        : null,
    );
  }
  // Every wild PNGMon, respawn & Mini-Boss across all 13 types starts with Slot 1 Basic Strike
  // and Slot 2 guaranteed Healing Skill matching its typing (buffs/shields appear in Slots 3-5).
  const startingHeal = getDefaultHealMove(sp.types);

  const used = new Set<string>([NEUTRAL_BASIC_STRIKE_ID, startingHeal.move_id]);
  const slots: (EquippedMoveSlot | null)[] = [
    {moveId: NEUTRAL_BASIC_STRIKE_ID, upgradeId: null, cooldown: 0},
    {moveId: startingHeal.move_id, upgradeId: null, cooldown: 0},
    null,
    null,
    null,
  ];

  const targetSlots = Math.min(
    MOVE_SLOT_COUNT,
    2 + Math.floor(Math.max(1, level) / 2),
  );
  for (let idx = 2; idx < targetSlots; idx++) {
    const next = pickBestNextMoveForSlot(sp.types, sp.role, used, idx);
    if (next) {
      used.add(next.move_id);
      slots[idx] = {moveId: next.move_id, upgradeId: null, cooldown: 0};
    }
  }
  return slots;
}

export function createWildMonster(
  speciesId: number,
  gx: number,
  gy: number,
  floor: number,
  isBoss = false,
  bossKind?: BossKind,
  overclockStatMult = 1,
  targetDepth = BASE_MAX_FLOOR,
  starterLevel = 1,
  activeOverclockTier?: number,
): WildMonster {
  const sp = getSpecies(speciesId);
  const isFinalBoss =
    floor === GOD_GAUNTLET_FLOOR &&
    (bossKind === 'FINAL_BOSS' ||
      speciesId === FINAL_BOSS_SPECIES_ID ||
      GOD_PHASE_IDS.includes(speciesId));
  const isMiniBoss = isBoss && !isFinalBoss;
  const isDelveEndBoss = isBoss && floor >= targetDepth;

  // STRICT STARTER-LEVEL SCALING:
  // - Overclock OFF (tier 0): level = starterLevel, 1.0x combat stats (NO floor-depth inflation!)
  // - Overclock ON (T1..T5):  level = starterLevel + tier * 2, stats * (1 + tier * 0.20)
  const inferredTier =
    activeOverclockTier !== undefined
      ? Math.max(0, Math.floor(activeOverclockTier))
      : Math.max(0, Math.round(((overclockStatMult || 1) - 1) / 0.2));
  const ocMult = inferredTier > 0 ? 1 + inferredTier * 0.2 : 1;
  const baseStarterLvl = Math.max(
    1,
    Math.min(MAX_MONSTER_LEVEL, Math.floor(starterLevel || 1)),
  );
  const level = Math.min(MAX_MONSTER_LEVEL, baseStarterLvl + inferredTier * 2);

  let maxHp: number;
  let str: number;
  let int: number;
  let atk: number;
  let def: number;
  let wil: number;
  let spd: number;
  let name: string;

  if (isFinalBoss) {
    const stage1Cfg = getFinalBossStageConfig(
      1,
      ocMult,
      targetDepth,
      baseStarterLvl,
      inferredTier,
    );
    maxHp = stage1Cfg.maxHp;
    str = stage1Cfg.str;
    int = stage1Cfg.int;
    atk = Math.max(stage1Cfg.str, stage1Cfg.int);
    def = stage1Cfg.def;
    wil = stage1Cfg.wil;
    spd = stage1Cfg.spd;
    name = stage1Cfg.name;
  } else if (isMiniBoss) {
    // Staged Mini-Bosses (F5-F20 standard/apex, F25-50 Pseudos, F55-95 Legends):
    // Fair 1.75x HP on Floor 5 Boss 1 so any starter can clear it with smart play, ramping to 2.55x deeper!
    const scaled = computeScaledPartyStats(sp, level, ocMult);
    const bossHpMult =
      bossKind === 'MINIBOSS_1' || floor <= FLOOR_MINIBOSS_1
        ? 1.75
        : bossKind === 'MINIBOSS_2' || floor <= FLOOR_MINIBOSS_2
          ? 2.1
          : bossKind === 'MINIBOSS_3' || floor <= FLOOR_MINIBOSS_3
            ? 2.35
            : 2.55;
    maxHp = Math.max(40, Math.round(scaled.maxHp * bossHpMult));
    str = scaled.str;
    int = scaled.int;
    atk = scaled.atk;
    def = scaled.def;
    wil = scaled.wil;
    spd = scaled.spd;
    name = sp.name;
  } else {
    // Wild PNGMons (floor spawns & empty-room respawns):
    // Early wild HP factor (0.82x on F1-4, 0.90x on F6-9, 1.00x on F11+) at starterLevel (+ Overclock if active)
    const scaled = computeScaledPartyStats(sp, level, ocMult);
    const wildHpFactor = floor <= 4 ? 0.82 : floor <= 9 ? 0.9 : 1.0;
    maxHp = Math.max(20, Math.round(scaled.maxHp * wildHpFactor));
    str = scaled.str;
    int = scaled.int;
    atk = scaled.atk;
    def = scaled.def;
    wil = scaled.wil;
    spd = scaled.spd;
    name = sp.name;
  }

  return {
    uid: nextUid(isFinalBoss ? 'final_boss' : isMiniBoss ? 'miniboss' : 'wild'),
    speciesId: sp.id,
    lineType: sp.lineType,
    type: sp.types[0],
    types: [...sp.types],
    stage: sp.stage,
    name,
    gx,
    gy,
    vx: gx,
    vy: gy,
    size: isBoss ? 2 : 1,
    facing: 'left',
    hp: maxHp,
    maxHp,
    str,
    int,
    atk,
    attackCategory: sp.attackCategory,
    def,
    wil,
    spd,
    bst: sp.bst,
    level,
    ...(() => {
      const equippedMoves = buildWildMoveLoadout(sp, level, isFinalBoss);
      const effectiveFloor = isFinalBoss ? targetDepth : floor;
      const moveUpgrades = populateWildMoveUpgrades(
        equippedMoves,
        effectiveFloor,
        isBoss,
      );
      return {
        equippedMoves,
        moveSlots: extractMoveSlotIds(equippedMoves),
        moveUpgrades,
        skillUpgradeTier: getWildSkillUpgradeStacks(effectiveFloor, isBoss),
      };
    })(),
    statuses: [],
    shieldHp: 0,
    shieldMaxHp: 0,
    lastDamageTaken: 0,
    isBoss,
    isMiniBoss,
    isFinalBoss,
    isDelveEndBoss,
    isEnemy: true,
    stunImmunityTurns: 0,
    hitFlash: 0,
    lungeX: 0,
    lungeY: 0,
    lungeTimer: 0,
    atkBuffTurns: 0,
    defBuffTurns: 0,
    elementalCooldown: 0,
    protectiveCooldown: 0,
    buffCooldown: 0,
    healCooldown: 0,
    healsUsed: 0,
    surgeUsed: false,
    bossPhase: 1,
    pulseCooldown: 0,
    telegraphPulseTurns: 0,
    telegraphTiles: [],
    anim: createMonsterAnimState(gx, gy),
  };
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleList<T>(items: T[]): T[] {
  const arr = [...items];
  for (let idx = arr.length - 1; idx > 0; idx--) {
    const swap = Math.floor(Math.random() * (idx + 1));
    [arr[idx], arr[swap]] = [arr[swap], arr[idx]];
  }
  return arr;
}

export interface FloorDimensionSpec {
  cols: number;
  rows: number;
  width: number;
  height: number;
  minRooms: number;
  maxRooms: number;
  minEnemies: number;
  maxEnemies: number;
  baseEnemies: number;
  echoCount: number;
  healCount: number;
  chestsMin: number;
  chestsMax: number;
}

const PROGRESSIVE_FLOOR_STEPS: ReadonlyArray<{
  cols: number;
  rows: number;
  minRooms: number;
  maxRooms: number;
  minEnemies: number;
  maxEnemies: number;
  echoCount: number;
  healCount: number;
  chestsMin: number;
  chestsMax: number;
}> = [
  // Step 0 (Floors 1-4): Compact & snappy
  {cols: 22, rows: 16, minRooms: 4, maxRooms: 5, minEnemies: 4, maxEnemies: 6, echoCount: 5, healCount: 3, chestsMin: 1, chestsMax: 2},
  // Step 1 (Floors 6-9)
  {cols: 26, rows: 18, minRooms: 5, maxRooms: 6, minEnemies: 5, maxEnemies: 7, echoCount: 6, healCount: 3, chestsMin: 1, chestsMax: 2},
  // Step 2 (Floors 11-14)
  {cols: 30, rows: 22, minRooms: 6, maxRooms: 7, minEnemies: 6, maxEnemies: 8, echoCount: 7, healCount: 4, chestsMin: 1, chestsMax: 2},
  // Step 3 (Floors 16-19)
  {cols: 34, rows: 24, minRooms: 6, maxRooms: 8, minEnemies: 7, maxEnemies: 9, echoCount: 8, healCount: 4, chestsMin: 2, chestsMax: 2},
  // Step 4 (Floors 21-24)
  {cols: 38, rows: 28, minRooms: 7, maxRooms: 9, minEnemies: 8, maxEnemies: 10, echoCount: 9, healCount: 5, chestsMin: 2, chestsMax: 3},
  // Step 5 (Floors 26-29)
  {cols: 38, rows: 28, minRooms: 7, maxRooms: 9, minEnemies: 8, maxEnemies: 11, echoCount: 10, healCount: 5, chestsMin: 2, chestsMax: 3},
  // Step 6 (Floors 31-34)
  {cols: 42, rows: 30, minRooms: 8, maxRooms: 10, minEnemies: 9, maxEnemies: 12, echoCount: 11, healCount: 6, chestsMin: 2, chestsMax: 3},
  // Step 7 (Floors 36-39)
  {cols: 42, rows: 30, minRooms: 8, maxRooms: 10, minEnemies: 9, maxEnemies: 12, echoCount: 12, healCount: 6, chestsMin: 2, chestsMax: 3},
  // Step 8 (Floors 41-44)
  {cols: 44, rows: 32, minRooms: 8, maxRooms: 10, minEnemies: 9, maxEnemies: 13, echoCount: 12, healCount: 6, chestsMin: 2, chestsMax: 3},
  // Step 9 (Floors 46-49)
  {cols: 44, rows: 32, minRooms: 8, maxRooms: 10, minEnemies: 10, maxEnemies: 13, echoCount: 13, healCount: 7, chestsMin: 2, chestsMax: 3},
  // Step 10+ (Floors 51-100): Crisp hard upper cap at 46x34 (9-11 well-connected rooms, 10-14 foes)
  {cols: 46, rows: 34, minRooms: 9, maxRooms: 11, minEnemies: 10, maxEnemies: 14, echoCount: 14, healCount: 7, chestsMin: 2, chestsMax: 3},
];

/**
 * Progressive dungeon floor scaling (`step = Math.floor((floorNum - 1) / 5)`):
 * - F1-4: 22x16 (4-5 rooms, 4-6 foes) -> F6-9: 26x18 -> F11-14: 30x22 -> F16-19: 34x24
 *   -> F21-29: 38x28 -> F31-39: 42x30 -> F41-49: 44x32 -> F51-100: 46x34 hard cap (9-11 rooms, 10-14 foes)
 * - Boss Arenas: F5 17x13, F10 19x13, F15 21x15, F20-100 23x17 max
 */
export function getFloorDimensions(
  floorNum: number,
  targetDepth = BASE_MAX_FLOOR,
): FloorDimensionSpec {
  const safeDepth = Math.max(
    MIN_DELVE_DEPTH,
    Math.min(ABSOLUTE_MAX_FLOOR, Math.floor(targetDepth || BASE_MAX_FLOOR)),
  );
  if (floorNum === GOD_GAUNTLET_FLOOR) {
    return {
      cols: 23,
      rows: 17,
      width: 23,
      height: 17,
      minRooms: 1,
      maxRooms: 1,
      minEnemies: 1,
      maxEnemies: 1,
      baseEnemies: 1,
      echoCount: 4,
      healCount: 5,
      chestsMin: 0,
      chestsMax: 0,
    };
  }
  if (isBossFloor(floorNum, safeDepth)) {
    if (floorNum <= FLOOR_MINIBOSS_1) {
      return {
        cols: 17,
        rows: 13,
        width: 17,
        height: 13,
        minRooms: 1,
        maxRooms: 1,
        minEnemies: 1,
        maxEnemies: 1,
        baseEnemies: 1,
        echoCount: 2,
        healCount: 3,
        chestsMin: 0,
        chestsMax: 0,
      };
    }
    if (floorNum <= FLOOR_MINIBOSS_2) {
      return {
        cols: 19,
        rows: 13,
        width: 19,
        height: 13,
        minRooms: 1,
        maxRooms: 1,
        minEnemies: 1,
        maxEnemies: 1,
        baseEnemies: 1,
        echoCount: 2,
        healCount: 4,
        chestsMin: 0,
        chestsMax: 0,
      };
    }
    if (floorNum <= FLOOR_MINIBOSS_3) {
      return {
        cols: 21,
        rows: 15,
        width: 21,
        height: 15,
        minRooms: 1,
        maxRooms: 1,
        minEnemies: 1,
        maxEnemies: 1,
        baseEnemies: 1,
        echoCount: 3,
        healCount: 4,
        chestsMin: 0,
        chestsMax: 0,
      };
    }
    // Floor 20..99 Boss Arenas (crisp 23x17 max)
    return {
      cols: 23,
      rows: 17,
      width: 23,
      height: 17,
      minRooms: 1,
      maxRooms: 1,
      minEnemies: 1,
      maxEnemies: 1,
      baseEnemies: 1,
      echoCount: 4,
      healCount: 5,
      chestsMin: 0,
      chestsMax: 0,
    };
  }

  const step = Math.max(
    0,
    Math.min(
      PROGRESSIVE_FLOOR_STEPS.length - 1,
      Math.floor((Math.max(1, floorNum) - 1) / 5),
    ),
  );
  const spec = PROGRESSIVE_FLOOR_STEPS[step];
  return {
    ...spec,
    width: spec.cols,
    height: spec.rows,
    baseEnemies: Math.round((spec.minEnemies + spec.maxEnemies) / 2),
  };
}

/**
 * Builds an exact `rows x cols` room-ID lookup grid (`-1` for corridors & walls,
 * `0..N-1` for each room; Boss Arena floor tiles all share room `0`).
 * If a legacy saved floor lacks `rooms`, reconstructs room regions via open-tile flood-fill.
 */
export function buildRoomGrid(
  cols: number,
  rows: number,
  tiles: TileKind[][],
  rooms: Room[],
  isBossArenaFloor = false,
): number[][] {
  const grid: number[][] = Array.from({length: rows}, () =>
    Array<number>(cols).fill(-1),
  );
  if (isBossArenaFloor) {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (tiles[y]?.[x] !== 0) grid[y][x] = 0;
      }
    }
    return grid;
  }
  if (rooms && rooms.length > 0) {
    for (const room of rooms) {
      for (let y = room.y; y < room.y + room.h; y++) {
        if (y < 0 || y >= rows) continue;
        for (let x = room.x; x < room.x + room.w; x++) {
          if (x < 0 || x >= cols) continue;
          if (tiles[y]?.[x] !== 0) {
            grid[y][x] = room.id;
          }
        }
      }
    }
    return grid;
  }

  // Legacy fallback: detect interior room tiles (part of a 2x2 floor block) & flood-fill into room IDs
  const isRoomTile: boolean[][] = Array.from({length: rows}, () =>
    Array<boolean>(cols).fill(false),
  );
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < cols - 1; x++) {
      if (
        tiles[y]?.[x] !== 0 &&
        tiles[y]?.[x + 1] !== 0 &&
        tiles[y + 1]?.[x] !== 0 &&
        tiles[y + 1]?.[x + 1] !== 0
      ) {
        isRoomTile[y][x] = true;
        isRoomTile[y][x + 1] = true;
        isRoomTile[y + 1][x] = true;
        isRoomTile[y + 1][x + 1] = true;
      }
    }
  }
  let nextRoomId = 0;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!isRoomTile[y][x] || grid[y][x] >= 0) continue;
      const rid = nextRoomId++;
      const stack: Array<[number, number]> = [[x, y]];
      grid[y][x] = rid;
      while (stack.length > 0) {
        const [cx, cy] = stack.pop()!;
        for (const [dx, dy] of dirs) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (
            nx >= 0 &&
            nx < cols &&
            ny >= 0 &&
            ny < rows &&
            isRoomTile[ny][nx] &&
            grid[ny][nx] < 0
          ) {
            grid[ny][nx] = rid;
            stack.push([nx, ny]);
          }
        }
      }
    }
  }
  return grid;
}

/**
 * Returns the room ID (`>= 0`) containing tile `(gx, gy)`, or `-1` if in a corridor/wall.
 */
export function getRoomIdAt(map: FloorMap, gx: number, gy: number): number {
  if (!map) return -1;
  if (
    map.roomGrid &&
    gy >= 0 &&
    gy < map.roomGrid.length &&
    gx >= 0 &&
    gx < (map.roomGrid[gy]?.length ?? 0)
  ) {
    return map.roomGrid[gy][gx];
  }
  if (!map.rooms?.length) return -1;
  for (const room of map.rooms) {
    if (
      gx >= room.x &&
      gx < room.x + room.w &&
      gy >= room.y &&
      gy < room.y + room.h
    ) {
      return room.id;
    }
  }
  return -1;
}

/**
 * Strict floor-tier-safe Theme Run pool filter:
 * Filters `pool` to species matching `themeRunTypes`. If empty, checks ONLY
 * `allowedFallbackTiers` (strictly same-or-lower tiers allowed on that floor),
 * and otherwise falls back directly to `pool` — NEVER leaking Stage 3 Finals,
 * Singles, Pseudos, Legends, or Gods onto early floors!
 */
export function filterSpeciesPoolByTheme(
  pool: number[],
  themeRunTypes?: ElementType[] | null,
  allowedFallbackTiers?: number[][],
): number[] {
  if (!themeRunTypes || themeRunTypes.length === 0) return pool;
  const allowed = new Set<ElementType>(themeRunTypes);
  const matches = (id: number) =>
    getSpecies(id).types.some((t) => allowed.has(t));

  const primary = pool.filter(matches);
  if (primary.length > 0) return primary;

  if (allowedFallbackTiers) {
    for (const tier of allowedFallbackTiers) {
      const fb = tier.filter(matches);
      if (fb.length > 0) return fb;
    }
  }

  return pool;
}

function pickRandomFromPool(pool: number[]): number {
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Strictly gated wild & respawn species selection across Floors 1–99:
 * - Floors 1–10 (Early Strata): 100% Stage 1 Base forms ONLY (`3S Base`, `2S Base`, `#43 Losthelix`).
 *     STRICTLY ZERO Stage 2, Stage 3 Finals, Singles, Pseudos, or Legends!
 * - Floors 11–20 (Mid Strata): Base (45%) + Stage 2 Mid (50%, or 55% F11–15) + rare Single (5%, F16+ ONLY).
 *     STRICTLY ZERO Stage 3 Finals, Pseudos, or Legends!
 * - Floors 21–35 (Deep Strata): Floor 21 = Stage 2 (68%) + Single (32%);
 *     Floors 22–35 = Stage 2 (48%) + Single (24%) + Stage 3 Finals (28%, F22+ ONLY!).
 *     STRICTLY ZERO wild Pseudos or Legends!
 * - Floors 36–55 (High Strata): Floors 36–40 = Stage 3 Finals (68%) + Single (24%) + Stage 2 (8%);
 *     Floors 41–55 = Stage 3 Finals (65%) + Single (22%) + Stage 2 (8%) + rare wild Pseudos (5%, F41+ ONLY!).
 *     STRICTLY ZERO wild Legends!
 * - Floors 56–99 (Endgame Strata): Floors 56–60 = Stage 3 Finals (68%) + Single (16%) + Pseudos (16%);
 *     Floors 61–99 = Stage 3 Finals (65%) + Single (15%) + Pseudos (14%) + rare wild Legends (6%, F61+ ONLY!).
 * - Floor 100 Gods (#149–#151) NEVER spawn in wild encounters!
 */
export function pickWildSpeciesForFloor(
  floor: number,
  themeRunTypes?: ElementType[] | null,
): number {
  const f = Math.max(1, Math.floor(floor));
  const roll = Math.random();

  // Floors 1–10: 100% Stage 1 Base forms ONLY (3S Base, 2S Base, #43 Losthelix)
  if (f <= 10) {
    const basePool = filterSpeciesPoolByTheme(ALL_BASE_STAGE_IDS, themeRunTypes);
    return pickRandomFromPool(basePool);
  }

  // Floors 11–20: Base (45%) + Stage 2 (50% / 55% on F11–15) + rare Single (5%, F16+ ONLY)
  if (f <= 20) {
    const basePool = filterSpeciesPoolByTheme(ALL_BASE_STAGE_IDS, themeRunTypes);
    const s2Pool = filterSpeciesPoolByTheme(STAGE2_MID_IDS, themeRunTypes, [
      ALL_BASE_STAGE_IDS,
    ]);
    if (f >= 16) {
      const singlePool = filterSpeciesPoolByTheme(SINGLE_IDS, themeRunTypes, [
        STAGE2_MID_IDS,
        ALL_BASE_STAGE_IDS,
      ]);
      if (roll < 0.05) return pickRandomFromPool(singlePool);
      if (roll < 0.5) return pickRandomFromPool(basePool);
      return pickRandomFromPool(s2Pool);
    }
    if (roll < 0.45) return pickRandomFromPool(basePool);
    return pickRandomFromPool(s2Pool);
  }

  // Floors 21–35: Floor 21 = Stage 2 (68%) + Single (32%); Floors 22–35 = Stage 2 (48%) + Single (24%) + Stage 3 Finals (28%)
  if (f <= 35) {
    const s2Pool = filterSpeciesPoolByTheme(STAGE2_MID_IDS, themeRunTypes, [
      SINGLE_IDS,
      ALL_BASE_STAGE_IDS,
    ]);
    const singlePool = filterSpeciesPoolByTheme(SINGLE_IDS, themeRunTypes, [
      STAGE2_MID_IDS,
    ]);
    if (f < 22) {
      if (roll < 0.32) return pickRandomFromPool(singlePool);
      return pickRandomFromPool(s2Pool);
    }
    const finalPool = filterSpeciesPoolByTheme(
      FINAL_AND_STAGE3_IDS,
      themeRunTypes,
      [STAGE2_MID_IDS, SINGLE_IDS],
    );
    if (roll < 0.28) return pickRandomFromPool(finalPool);
    if (roll < 0.52) return pickRandomFromPool(singlePool);
    return pickRandomFromPool(s2Pool);
  }

  // Floors 36–55: Stage 3 Finals (65%) + Single (22%) + Stage 2 (8%) + rare wild Pseudo (5%, F41+ ONLY!)
  if (f <= 55) {
    const finalPool = filterSpeciesPoolByTheme(
      FINAL_AND_STAGE3_IDS,
      themeRunTypes,
      [SINGLE_IDS, STAGE2_MID_IDS],
    );
    const singlePool = filterSpeciesPoolByTheme(SINGLE_IDS, themeRunTypes, [
      FINAL_AND_STAGE3_IDS,
      STAGE2_MID_IDS,
    ]);
    const s2Pool = filterSpeciesPoolByTheme(STAGE2_MID_IDS, themeRunTypes, [
      FINAL_AND_STAGE3_IDS,
    ]);
    if (f >= 41) {
      const pseudoPool = filterSpeciesPoolByTheme(PSEUDO_IDS, themeRunTypes, [
        FINAL_AND_STAGE3_IDS,
        SINGLE_IDS,
      ]);
      if (roll < 0.05) return pickRandomFromPool(pseudoPool);
      if (roll < 0.13) return pickRandomFromPool(s2Pool);
      if (roll < 0.35) return pickRandomFromPool(singlePool);
      return pickRandomFromPool(finalPool);
    }
    if (roll < 0.08) return pickRandomFromPool(s2Pool);
    if (roll < 0.32) return pickRandomFromPool(singlePool);
    return pickRandomFromPool(finalPool);
  }

  // Floors 56–99: Stage 3 Finals (65%) + Single (15%) + Pseudo elites (14%) + rare wild Legend (6%, F61+ ONLY!)
  const finalPool = filterSpeciesPoolByTheme(
    FINAL_AND_STAGE3_IDS,
    themeRunTypes,
    [SINGLE_IDS, PSEUDO_IDS],
  );
  const singlePool = filterSpeciesPoolByTheme(SINGLE_IDS, themeRunTypes, [
    FINAL_AND_STAGE3_IDS,
  ]);
  const pseudoPool = filterSpeciesPoolByTheme(PSEUDO_IDS, themeRunTypes, [
    FINAL_AND_STAGE3_IDS,
    SINGLE_IDS,
  ]);
  if (f >= 61) {
    const legendPool = filterSpeciesPoolByTheme(LEGENDARY_IDS, themeRunTypes, [
      PSEUDO_IDS,
      FINAL_AND_STAGE3_IDS,
    ]);
    if (roll < 0.06) return pickRandomFromPool(legendPool);
    if (roll < 0.2) return pickRandomFromPool(pseudoPool);
    if (roll < 0.35) return pickRandomFromPool(singlePool);
    return pickRandomFromPool(finalPool);
  }
  if (roll < 0.16) return pickRandomFromPool(pseudoPool);
  if (roll < 0.32) return pickRandomFromPool(singlePool);
  return pickRandomFromPool(finalPool);
}

/**
 * Spawns a dynamic wild PNGMon inside an empty room away from the player and party.
 * Disabled on Boss Arena floors and capped at `Math.min(26, baseEnemies + 7)`.
 */
export function spawnRespawnEnemyInEmptyRoom(
  map: FloorMap,
  floor: number,
  enemies: WildMonster[],
  party: PartyMonster[],
  activeIndex: number,
  leaderGx: number,
  leaderGy: number,
  pickups: PickupItem[],
  chests: TreasureChest[],
  overclockStatMult = 1,
  targetDepth = BASE_MAX_FLOOR,
  themeRunTypes?: ElementType[] | null,
  starterLevelOverride?: number,
  activeOverclockTier?: number,
): WildMonster | null {
  if (map.isBossArenaFloor || map.rooms.length < 2) return null;

  const livingEnemies = enemies.filter((e) => e.hp > 0);
  const {baseEnemies} = getFloorDimensions(floor, targetDepth);
  const cap =
    floor <= 4
      ? Math.min(7, baseEnemies + 2)
      : Math.min(16, baseEnemies + 4);
  if (livingEnemies.length >= cap) return null;

  const playerRoomId = getRoomIdAt(map, leaderGx, leaderGy);

  // Collect rooms currently occupied by any living enemy or party member
  const occupiedRoomIds = new Set<number>();
  if (playerRoomId >= 0) occupiedRoomIds.add(playerRoomId);

  for (const e of livingEnemies) {
    const rid = getRoomIdAt(map, e.gx, e.gy);
    if (rid >= 0) occupiedRoomIds.add(rid);
  }
  party.forEach((m, idx) => {
    if (!m || m.hp <= 0) return;
    const mx = idx === activeIndex ? leaderGx : m.gx;
    const my = idx === activeIndex ? leaderGy : m.gy;
    const rid = getRoomIdAt(map, mx, my);
    if (rid >= 0) occupiedRoomIds.add(rid);
  });

  // Candidate empty rooms away from the controlled player (center dist >= 6 or contains a tile dist >= 6)
  const emptyRooms = shuffleList(
    map.rooms.filter((room) => !occupiedRoomIds.has(room.id)),
  );
  if (emptyRooms.length === 0) return null;

  // Build occupied tile set so respawn never overlaps stairs, chests, pickups, or entities
  const blockedTiles = new Set<string>([`${leaderGx},${leaderGy}`]);
  if (map.stairs) blockedTiles.add(`${map.stairs.gx},${map.stairs.gy}`);
  for (const p of pickups) blockedTiles.add(`${p.gx},${p.gy}`);
  for (const c of chests) blockedTiles.add(`${c.gx},${c.gy}`);
  for (const e of livingEnemies) {
    const sz = e.size || 1;
    for (let oy = 0; oy < sz; oy++) {
      for (let ox = 0; ox < sz; ox++) {
        blockedTiles.add(`${e.gx + ox},${e.gy + oy}`);
      }
    }
  }
  party.forEach((m, idx) => {
    if (!m || m.hp <= 0 || idx === activeIndex) return;
    blockedTiles.add(`${m.gx},${m.gy}`);
  });

  for (const room of emptyRooms) {
    const openTiles: Array<{gx: number; gy: number}> = [];
    for (let gy = room.y; gy < room.y + room.h; gy++) {
      for (let gx = room.x; gx < room.x + room.w; gx++) {
        if (map.tiles[gy]?.[gx] !== 1) continue;
        if (blockedTiles.has(`${gx},${gy}`)) continue;
        if (Math.abs(gx - leaderGx) + Math.abs(gy - leaderGy) < 6) continue;
        openTiles.push({gx, gy});
      }
    }
    if (openTiles.length === 0) continue;
    const spot = openTiles[Math.floor(Math.random() * openTiles.length)];
    const speciesId = pickWildSpeciesForFloor(floor, themeRunTypes);
    const resolvedStarterLevel =
      starterLevelOverride ?? getRunStarterLevel(party);
    const spawned = createWildMonster(
      speciesId,
      spot.gx,
      spot.gy,
      floor,
      false,
      undefined,
      overclockStatMult,
      targetDepth,
      resolvedStarterLevel,
      activeOverclockTier,
    );
    enemies.push(spawned);
    return spawned;
  }

  return null;
}

export interface FloorGenOptions {
  targetDepth?: number;
  overclockStatMult?: number;
  activeOverclockTier?: number;
  starterLevel?: number;
  baseRelicSpawnChance?: number;
  floorsWithoutRelic?: number;
  themeRunTypes?: ElementType[] | null;
  usedPseudoBossIds?: number[];
  usedLegendBossIds?: number[];
}

function filterExactPoolByTheme(
  pool: number[],
  themeRunTypes?: ElementType[] | null,
): number[] {
  if (!themeRunTypes || themeRunTypes.length === 0) return pool;
  const allowed = new Set<ElementType>(themeRunTypes);
  return pool.filter((id) => getSpecies(id).types.some((t) => allowed.has(t)));
}

function generateBossArenaFloor(
  floor: number,
  options: FloorGenOptions,
): {
  map: FloorMap;
  enemies: WildMonster[];
  pickups: PickupItem[];
  chests: TreasureChest[];
  traps: DungeonTrap[];
} {
  const targetDepth = Math.max(
    MIN_DELVE_DEPTH,
    Math.min(
      ABSOLUTE_MAX_FLOOR,
      Math.floor(options.targetDepth ?? BASE_MAX_FLOOR),
    ),
  );
  const overclockStatMult = options.overclockStatMult ?? 1;
  const themeTypes = options.themeRunTypes ?? null;
  const usedPseudoSet = new Set<number>(options.usedPseudoBossIds ?? []);
  const usedLegendSet = new Set<number>(options.usedLegendBossIds ?? []);

  // STRICT RULE: FINAL_BOSS (Aethel-Prime -> Calamity-Core -> Omega-Frame) ONLY spawns on Floor 100!
  const bossKind: BossKind =
    floor === GOD_GAUNTLET_FLOOR
      ? 'FINAL_BOSS'
      : floor <= FLOOR_MINIBOSS_1
        ? 'MINIBOSS_1'
        : floor <= FLOOR_MINIBOSS_2
          ? 'MINIBOSS_2'
          : floor <= FLOOR_MINIBOSS_3
            ? 'MINIBOSS_3'
            : 'MINIBOSS_4';

  const dim = getFloorDimensions(floor, targetDepth);
  const cols = dim.cols;
  const rows = dim.rows;
  const tiles: TileKind[][] = Array.from({length: rows}, (_, y) =>
    Array.from({length: cols}, (__, x) =>
      x === 0 || x === cols - 1 || y === 0 || y === rows - 1 ? 0 : 1,
    ),
  );

  const pillarInsetX = cols >= 23 ? 5 : cols >= 19 ? 4 : 3;
  const pillarInsetY = rows >= 17 ? 5 : rows >= 15 ? 4 : 3;
  const pillars = [
    {gx: pillarInsetX, gy: pillarInsetY},
    {gx: cols - 1 - pillarInsetX, gy: pillarInsetY},
    {gx: pillarInsetX, gy: rows - 1 - pillarInsetY},
    {gx: cols - 1 - pillarInsetX, gy: rows - 1 - pillarInsetY},
  ];
  for (const p of pillars) {
    tiles[p.gy][p.gx] = 0;
  }

  const explored: boolean[][] = Array.from({length: rows}, () =>
    Array<boolean>(cols).fill(true),
  );
  const visible: boolean[][] = Array.from({length: rows}, () =>
    Array<boolean>(cols).fill(true),
  );

  const spawn = {gx: Math.floor(cols / 2), gy: rows - 3};
  const bossOrigin = {
    gx: Math.floor(cols / 2) - 1,
    gy: bossKind === 'FINAL_BOSS' ? 3 : 2,
  };
  const arenaCenter = {gx: Math.floor(cols / 2), gy: Math.floor(rows / 2)};

  // Strictly Gated Boss Progression Across Floors:
  // - Floor 5 Boss 1: Stage 1 Base or early 2S Base boss ONLY (NEVER Stage 2 Mid, Stage 3 Final, or Pseudo!)
  // - Floor 10 Boss 2: Stage 2 (3S Mid) boss ONLY (NEVER Stage 3 Final or Pseudo!)
  // - Floor 15 Boss 3: Stage 2 (3S Mid) or Single-stage boss ONLY (NO Stage 3 Final / Pseudo!)
  // - Floor 20 Boss 4 (and custom final depths F21-24): Stage 3 Final (3S Final / 2S Final) apex boss ONLY!
  // - Bosses F25–F50: No-repeat Pseudo Bosses (#121–#126, #155) strictly!
  // - Bosses F55–F95 (and custom final depths F51-99): No-repeat Legend Bosses (#127–#148) strictly!
  // - Floor 100 ONLY: Exclusive 3-Stage God Gauntlet (#149 Aethel-Prime -> #150 Calamity-Core -> #151 Omega-Frame)!
  const pickTierCappedBossPool = (
    allowedPool: number[],
    lowerFallbackPool?: number[],
  ): number[] => {
    const themed = filterExactPoolByTheme(allowedPool, themeTypes);
    if (themed.length > 0) return themed;
    if (lowerFallbackPool) {
      const themedLower = filterExactPoolByTheme(lowerFallbackPool, themeTypes);
      if (themedLower.length > 0) return themedLower;
    }
    return allowedPool;
  };

  let bossSpeciesId: number;
  if (floor === GOD_GAUNTLET_FLOOR) {
    bossSpeciesId = GOD_PHASE_IDS[0];
  } else if (floor <= FLOOR_MINIBOSS_1) {
    // Floor 5 Boss 1: Stage 1 Base / 2S Base ONLY
    const pool = pickTierCappedBossPool(ALL_BASE_STAGE_IDS);
    bossSpeciesId = pickRandomFromPool(pool);
  } else if (floor <= FLOOR_MINIBOSS_2) {
    // Floor 10 Boss 2: Stage 2 (3S Mid) ONLY (theme fallback stays within Stage 2 / Base, NEVER Stage 3!)
    const pool = pickTierCappedBossPool(STAGE2_MID_IDS, ALL_BASE_STAGE_IDS);
    bossSpeciesId = pickRandomFromPool(pool);
  } else if (floor <= FLOOR_MINIBOSS_3) {
    // Floor 15 Boss 3: Stage 2 (3S Mid) or Single-stage ONLY (NO Stage 3 / Pseudo!)
    const pool = pickTierCappedBossPool(
      [...STAGE2_MID_IDS, ...SINGLE_IDS],
      ALL_BASE_STAGE_IDS,
    );
    bossSpeciesId = pickRandomFromPool(pool);
  } else if (floor < 25) {
    // Floor 20 Boss 4 (and custom final depths 21-24): Stage 3 Final (3S Final / 2S Final) apex boss
    const pool = pickTierCappedBossPool(FINAL_AND_STAGE3_IDS, [
      ...SINGLE_IDS,
      ...STAGE2_MID_IDS,
    ]);
    bossSpeciesId = pickRandomFromPool(pool);
  } else if (floor <= 50) {
    // Floors 25–50: No-repeat Pseudo Bosses (#121–#126, #155) strictly!
    const hasTheme = Boolean(themeTypes && themeTypes.length > 0);
    const matchingPseudos = hasTheme
      ? filterExactPoolByTheme(PSEUDO_IDS, themeTypes)
      : PSEUDO_IDS;
    const unusedMatchingPseudos = matchingPseudos.filter(
      (id) => !usedPseudoSet.has(id),
    );
    const unusedAnyPseudos = PSEUDO_IDS.filter((id) => !usedPseudoSet.has(id));
    const drawPool =
      unusedMatchingPseudos.length > 0
        ? unusedMatchingPseudos
        : unusedAnyPseudos.length > 0
          ? unusedAnyPseudos
          : PSEUDO_IDS;
    bossSpeciesId = pickRandomFromPool(drawPool);
  } else {
    // Floors 55–95 (and custom final depths 51–99): No-repeat Legend Guardians (#127–#148) strictly!
    const hasTheme = Boolean(themeTypes && themeTypes.length > 0);
    const matchingLegends = hasTheme
      ? filterExactPoolByTheme(LEGENDARY_IDS, themeTypes)
      : LEGENDARY_IDS;
    const unusedMatchingLegends = matchingLegends.filter(
      (id) => !usedLegendSet.has(id),
    );
    const unusedAnyLegends = LEGENDARY_IDS.filter(
      (id) => !usedLegendSet.has(id),
    );
    const drawPool =
      unusedMatchingLegends.length > 0
        ? unusedMatchingLegends
        : unusedAnyLegends.length > 0
          ? unusedAnyLegends
          : LEGENDARY_IDS;
    bossSpeciesId = pickRandomFromPool(drawPool);
  }

  const enemies: WildMonster[] = [
    createWildMonster(
      bossSpeciesId,
      bossOrigin.gx,
      bossOrigin.gy,
      floor,
      true,
      bossKind,
      overclockStatMult,
      targetDepth,
      options.starterLevel ?? 1,
      options.activeOverclockTier,
    ),
  ];

  const pickups: PickupItem[] =
    bossKind === 'MINIBOSS_1'
      ? [
          {uid: nextUid('heal'), kind: 'HEAL', gx: 2, gy: 3, bobOffset: 0},
          {
            uid: nextUid('heal'),
            kind: 'HEAL',
            gx: cols - 3,
            gy: 3,
            bobOffset: 1.6,
          },
          {
            uid: nextUid('heal'),
            kind: 'HEAL',
            gx: Math.floor(cols / 2),
            gy: rows - 2,
            bobOffset: 3.2,
          },
          {
            uid: nextUid('echo'),
            kind: 'ECHO',
            gx: 2,
            gy: rows - 3,
            bobOffset: 0.8,
          },
          {
            uid: nextUid('echo'),
            kind: 'ECHO',
            gx: cols - 3,
            gy: rows - 3,
            bobOffset: 2.4,
          },
        ]
      : [
          {uid: nextUid('heal'), kind: 'HEAL', gx: 2, gy: 2, bobOffset: 0},
          {
            uid: nextUid('heal'),
            kind: 'HEAL',
            gx: cols - 3,
            gy: 2,
            bobOffset: 1.4,
          },
          {
            uid: nextUid('heal'),
            kind: 'HEAL',
            gx: 2,
            gy: rows - 3,
            bobOffset: 2.8,
          },
          {
            uid: nextUid('heal'),
            kind: 'HEAL',
            gx: cols - 3,
            gy: rows - 3,
            bobOffset: 4.2,
          },
          {
            uid: nextUid('echo'),
            kind: 'ECHO',
            gx: 2,
            gy: Math.floor(rows / 2),
            bobOffset: 0.7,
          },
          {
            uid: nextUid('echo'),
            kind: 'ECHO',
            gx: cols - 3,
            gy: Math.floor(rows / 2),
            bobOffset: 2.1,
          },
        ];

  const arenaRooms: Room[] = [
    {
      id: 0,
      x: 1,
      y: 1,
      w: cols - 2,
      h: rows - 2,
      cx: arenaCenter.gx,
      cy: arenaCenter.gy,
    },
  ];
  const roomGrid = buildRoomGrid(cols, rows, tiles, arenaRooms, true);

  return {
    map: {
      cols,
      rows,
      width: cols,
      height: rows,
      tiles,
      roomGrid,
      explored,
      visible,
      rooms: arenaRooms,
      spawn,
      stairs: null,
      bossArena: bossOrigin,
      isBossArenaFloor: true,
      bossKind,
      arenaCenter,
      relicSpawned: false,
      nextFloorsWithoutRelic: Math.max(
        0,
        Math.floor(options.floorsWithoutRelic ?? 0),
      ),
    },
    enemies,
    pickups,
    chests: [],
    traps: [],
  };
}

export function generateFloor(
  floor: number,
  optionsOrOverclock: FloorGenOptions | number = 1,
): {
  map: FloorMap;
  enemies: WildMonster[];
  pickups: PickupItem[];
  chests: TreasureChest[];
  traps: DungeonTrap[];
} {
  const options: FloorGenOptions =
    typeof optionsOrOverclock === 'number'
      ? {overclockStatMult: optionsOrOverclock}
      : optionsOrOverclock;
  const targetDepth = Math.max(
    MIN_DELVE_DEPTH,
    Math.min(
      ABSOLUTE_MAX_FLOOR,
      Math.floor(options.targetDepth ?? BASE_MAX_FLOOR),
    ),
  );
  const overclockStatMult = options.overclockStatMult ?? 1;
  const baseRelicSpawnChance = Math.max(
    0,
    Math.min(
      MAX_BASE_RELIC_SPAWN_CHANCE,
      options.baseRelicSpawnChance ?? BASE_RELIC_SPAWN_CHANCE,
    ),
  );
  const prevFloorsWithoutRelic = Math.max(
    0,
    Math.floor(options.floorsWithoutRelic ?? 0),
  );
  const themeRunTypes =
    options.themeRunTypes && options.themeRunTypes.length > 0
      ? options.themeRunTypes
      : null;

  if (isBossFloor(floor, targetDepth)) {
    return generateBossArenaFloor(floor, {
      targetDepth,
      overclockStatMult,
      activeOverclockTier: options.activeOverclockTier,
      starterLevel: options.starterLevel ?? 1,
      baseRelicSpawnChance,
      floorsWithoutRelic: prevFloorsWithoutRelic,
      themeRunTypes,
      usedPseudoBossIds: options.usedPseudoBossIds,
      usedLegendBossIds: options.usedLegendBossIds,
    });
  }

  const dim = getFloorDimensions(floor, targetDepth);
  const cols = dim.cols;
  const rows = dim.rows;

  const tiles: TileKind[][] = Array.from({length: rows}, () =>
    Array<TileKind>(cols).fill(0),
  );
  const explored: boolean[][] = Array.from({length: rows}, () =>
    Array<boolean>(cols).fill(false),
  );
  const visible: boolean[][] = Array.from({length: rows}, () =>
    Array<boolean>(cols).fill(false),
  );

  const rooms: Room[] = [];
  const connectedPairs = new Set<string>();
  const roomDegree = new Map<number, number>();
  const edgeKeyOf = (idA: number, idB: number) =>
    idA < idB ? `${idA}-${idB}` : `${idB}-${idA}`;
  const connectRoomPair = (a: Room, b: Room) => {
    const key = edgeKeyOf(a.id, b.id);
    if (connectedPairs.has(key)) return false;
    connectedPairs.add(key);
    roomDegree.set(a.id, (roomDegree.get(a.id) ?? 0) + 1);
    roomDegree.set(b.id, (roomDegree.get(b.id) ?? 0) + 1);
    if (Math.random() < 0.5) {
      carveH(tiles, a.cx, b.cx, a.cy);
      carveV(tiles, a.cy, b.cy, b.cx);
    } else {
      carveV(tiles, a.cy, b.cy, a.cx);
      carveH(tiles, a.cx, b.cx, b.cy);
    }
    return true;
  };

  const targetRooms = randInt(dim.minRooms, dim.maxRooms);
  const maxAttempts = Math.max(320, targetRooms * 55);
  const isCompactGrid = cols <= 30;
  const minMargin = isCompactGrid ? 1 : 2;
  const roomGap = isCompactGrid ? 1 : 2;
  const maxRoomW = cols <= 24 ? 6 : cols <= 30 ? 7 : floor >= 16 ? 9 : 8;
  const minRoomH = cols <= 24 ? 3 : 4;
  const maxRoomH = cols <= 24 ? 5 : cols <= 30 ? 6 : floor >= 16 ? 8 : 7;

  const tryPlaceRoom = (x: number, y: number, w: number, h: number): boolean => {
    if (
      x < minMargin ||
      y < minMargin ||
      x + w > cols - minMargin ||
      y + h > rows - minMargin
    ) {
      return false;
    }
    const overlaps = rooms.some(
      (r) =>
        x < r.x + r.w + roomGap &&
        x + w + roomGap > r.x &&
        y < r.y + r.h + roomGap &&
        y + h + roomGap > r.y,
    );
    if (overlaps) return false;

    for (let ry = y; ry < y + h; ry++) {
      for (let rx = x; rx < x + w; rx++) {
        tiles[ry][rx] = 1;
      }
    }

    const room: Room = {
      id: rooms.length,
      x,
      y,
      w,
      h,
      cx: Math.floor(x + w / 2),
      cy: Math.floor(y + h / 2),
    };
    roomDegree.set(room.id, 0);

    if (rooms.length > 0) {
      // Connect each new room to its nearest existing room for clean grid-dungeon layouts
      let nearest = rooms[rooms.length - 1];
      let nearestDist = Infinity;
      for (const existing of rooms) {
        const d =
          Math.abs(existing.cx - room.cx) + Math.abs(existing.cy - room.cy);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = existing;
        }
      }
      connectRoomPair(nearest, room);
    }

    rooms.push(room);
    return true;
  };

  for (
    let attempt = 0;
    attempt < maxAttempts && rooms.length < targetRooms;
    attempt++
  ) {
    const w = randInt(4, maxRoomW);
    const h = randInt(minRoomH, maxRoomH);
    const maxX = Math.max(minMargin, cols - w - minMargin);
    const maxY = Math.max(minMargin, rows - h - minMargin);
    const x = randInt(minMargin, maxX);
    const y = randInt(minMargin, maxY);
    tryPlaceRoom(x, y, w, h);
  }

  // Deterministic compact-grid fallback so 22x16 / 26x18 ALWAYS reaches dim.minRooms cleanly (zero deadlocks!)
  if (rooms.length < dim.minRooms) {
    for (
      let gy = minMargin;
      gy <= rows - minRoomH - minMargin && rooms.length < dim.minRooms;
      gy++
    ) {
      for (
        let gx = minMargin;
        gx <= cols - 4 - minMargin && rooms.length < dim.minRooms;
        gx++
      ) {
        tryPlaceRoom(gx, gy, 4, minRoomH);
      }
    }
  }

  // Carve 2-3 shortcut loop corridors between nearby non-adjacent rooms (prioritizing dead-end degree-1 rooms)
  // so floors form fast interconnected circuits instead of long backtracking dead-end trees!
  if (rooms.length >= 4) {
    const targetLoops =
      floor >= 16 ? randInt(2, 3) : rooms.length >= 5 ? 2 : 1;
    let carvedLoops = 0;
    for (let pass = 0; pass < targetLoops; pass++) {
      let bestPair: {a: Room; b: Room; score: number} | null = null;
      for (let i = 0; i < rooms.length; i++) {
        for (let j = i + 1; j < rooms.length; j++) {
          const a = rooms[i];
          const b = rooms[j];
          if (connectedPairs.has(edgeKeyOf(a.id, b.id))) continue;
          const dist = Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
          const degA = roomDegree.get(a.id) ?? 1;
          const degB = roomDegree.get(b.id) ?? 1;
          // Strongly favor tying dead-end rooms (degree 1) into nearby non-adjacent rooms
          const deadEndBonus =
            (degA === 1 ? -14 : 0) + (degB === 1 ? -14 : 0);
          const score = dist + deadEndBonus + Math.random() * 2.5;
          if (!bestPair || score < bestPair.score) {
            bestPair = {a, b, score};
          }
        }
      }
      if (!bestPair) break;
      if (connectRoomPair(bestPair.a, bestPair.b)) {
        carvedLoops += 1;
      }
    }
    void carvedLoops;
  }

  if (rooms.length < 2) {
    const r1: Room = {id: 0, x: 3, y: 3, w: 6, h: 5, cx: 6, cy: 5};
    const r2x = Math.max(11, Math.min(cols - 9, 18));
    const r2y = Math.max(9, Math.min(rows - 8, 12));
    const r2: Room = {
      id: 1,
      x: r2x,
      y: r2y,
      w: 6,
      h: 5,
      cx: r2x + 3,
      cy: r2y + 2,
    };
    [r1, r2].forEach((r) => {
      for (let ry = r.y; ry < r.y + r.h; ry++) {
        for (let rx = r.x; rx < r.x + r.w; rx++) {
          tiles[ry][rx] = 1;
        }
      }
    });
    carveH(tiles, r1.cx, r2.cx, r1.cy);
    carveV(tiles, r1.cy, r2.cy, r2.cx);
    rooms.push(r1, r2);
  }

  const spawnRoom = rooms[0];
  const spawn = {gx: spawnRoom.cx, gy: spawnRoom.cy};

  let goalRoom = rooms[rooms.length - 1];
  let bestDist = -1;
  for (let i = 1; i < rooms.length; i++) {
    const d =
      Math.abs(rooms[i].cx - spawn.gx) + Math.abs(rooms[i].cy - spawn.gy);
    if (d > bestDist) {
      bestDist = d;
      goalRoom = rooms[i];
    }
  }

  const stairs = {gx: goalRoom.cx, gy: goalRoom.cy};
  tiles[stairs.gy][stairs.gx] = 2;

  const occupied = new Set<string>([
    `${spawn.gx},${spawn.gy}`,
    `${stairs.gx},${stairs.gy}`,
  ]);

  const enemies: WildMonster[] = [];
  const pickups: PickupItem[] = [];
  const chests: TreasureChest[] = [];

  // Strictly Gated 1..99-Floor Wild Spawns (identical floor-tier brackets as empty-room respawns!):
  const enemyCount = randInt(dim.minEnemies, dim.maxEnemies);
  const spawnQueue: number[] = [];
  const usedOnFloor = new Set<number>();
  for (let i = 0; i < enemyCount; i++) {
    let picked = pickWildSpeciesForFloor(floor, themeRunTypes);
    // Lightly reduce duplicates on the same floor while strictly staying inside pickWildSpeciesForFloor
    for (let retry = 0; retry < 3 && usedOnFloor.has(picked); retry++) {
      picked = pickWildSpeciesForFloor(floor, themeRunTypes);
    }
    usedOnFloor.add(picked);
    spawnQueue.push(picked);
  }

  const candidateRooms = rooms.slice(1).sort((a, b) => {
    const da = Math.abs(a.cx - spawn.gx) + Math.abs(a.cy - spawn.gy);
    const db = Math.abs(b.cx - spawn.gx) + Math.abs(b.cy - spawn.gy);
    return da - db;
  });

  const roomEnemyCounts = new Map<number, number>();
  const maxEnemiesPerRoom = floor <= 4 ? 2 : 99;
  const minSpawnDist = cols <= 24 ? 3 : 4;

  for (let i = 0; i < enemyCount && candidateRooms.length > 0; i++) {
    let chosenRoom: Room | null = null;
    for (let rOff = 0; rOff < candidateRooms.length; rOff++) {
      const cand = candidateRooms[(i + rOff) % candidateRooms.length];
      if ((roomEnemyCounts.get(cand.id) ?? 0) < maxEnemiesPerRoom) {
        chosenRoom = cand;
        break;
      }
    }
    if (!chosenRoom) break;

    const spot =
      findFreeTileInRoom(chosenRoom, occupied, spawn, minSpawnDist) ??
      findFreeTileInRoom(chosenRoom, occupied, spawn, 2);
    if (!spot) continue;
    occupied.add(`${spot.gx},${spot.gy}`);
    roomEnemyCounts.set(
      chosenRoom.id,
      (roomEnemyCounts.get(chosenRoom.id) ?? 0) + 1,
    );
    const speciesId = spawnQueue[i % spawnQueue.length];
    enemies.push(
      createWildMonster(
        speciesId,
        spot.gx,
        spot.gy,
        floor,
        false,
        undefined,
        overclockStatMult,
        targetDepth,
        options.starterLevel ?? 1,
        options.activeOverclockTier,
      ),
    );
  }

  const echoCount = dim.echoCount;
  const healCount = dim.healCount;

  for (let i = 0; i < echoCount; i++) {
    const room = rooms[(i + 1) % rooms.length];
    const spot = findFreeTileInRoom(room, occupied);
    if (!spot) continue;
    occupied.add(`${spot.gx},${spot.gy}`);
    pickups.push({
      uid: nextUid('echo'),
      kind: 'ECHO',
      gx: spot.gx,
      gy: spot.gy,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  for (let i = 0; i < healCount; i++) {
    const room = rooms[randInt(0, rooms.length - 1)];
    const spot = findFreeTileInRoom(room, occupied);
    if (!spot) continue;
    occupied.add(`${spot.gx},${spot.gy}`);
    pickups.push({
      uid: nextUid('heal'),
      kind: 'HEAL',
      gx: spot.gx,
      gy: spot.gy,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  // Per-Floor Percentage Relic Spawn + Consecutive Dry-Floor Pity Escalation:
  // - Base odds: 25% + Relic Scraper (+8%/Lv + Linked + Synergy, strictly capped at 75% max)
  // - Dry-floor pity: +20% per consecutive procedural floor without a relic (up to 100%)
  const effectiveRelicChance = getEffectiveRelicSpawnChance(
    baseRelicSpawnChance,
    prevFloorsWithoutRelic,
  );
  const relicRollChancePct = Math.round(effectiveRelicChance * 100);
  const rolledRelicHit = Math.random() < effectiveRelicChance;
  const chestTargetCount = rolledRelicHit
    ? floor >= 20 && Math.random() < 0.2
      ? 2
      : 1
    : 0;

  const chestRooms = shuffleList(rooms.slice(1));
  for (let i = 0; i < chestTargetCount && chestRooms.length > 0; i++) {
    const room = chestRooms[i % chestRooms.length];
    const spot =
      findFreeTileInRoom(room, occupied, spawn, 3) ??
      findFreeTileInRoom(room, occupied);
    if (!spot) continue;
    occupied.add(`${spot.gx},${spot.gy}`);
    chests.push({
      uid: nextUid('chest'),
      gx: spot.gx,
      gy: spot.gy,
      opened: false,
      tier: 'NORMAL',
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  const relicSpawned = chests.length > 0;
  const nextFloorsWithoutRelic = relicSpawned ? 0 : prevFloorsWithoutRelic + 1;

  // Hidden Non-Lethal PCB Traps on Procedural Floors 31–99 (floor > 30):
  // - Floors 31-45: 4–6 traps | Floors 46-70: 5–8 traps | Floors 71-99: 7–10 traps
  // - Never spawns in starting room, on spawn tile, stairs, Cyber Data Chests, or pickups!
  const traps: DungeonTrap[] = [];
  if (floor >= TRAP_START_FLOOR) {
    const trapTargetCount =
      floor <= 45
        ? randInt(4, 6)
        : floor <= 70
          ? randInt(5, 8)
          : randInt(7, 10);

    const trapBlocked = new Set<string>(occupied);
    // Protect the entire starting room so players never step on a trap immediately on entry
    for (let ry = spawnRoom.y; ry < spawnRoom.y + spawnRoom.h; ry++) {
      for (let rx = spawnRoom.x; rx < spawnRoom.x + spawnRoom.w; rx++) {
        trapBlocked.add(`${rx},${ry}`);
      }
    }

    const candidateTiles: Array<{gx: number; gy: number}> = [];
    for (let ty = 1; ty < rows - 1; ty++) {
      for (let tx = 1; tx < cols - 1; tx++) {
        if (tiles[ty]?.[tx] !== 1) continue;
        if (trapBlocked.has(`${tx},${ty}`)) continue;
        candidateTiles.push({gx: tx, gy: ty});
      }
    }

    const shuffledTiles = shuffleList(candidateTiles);
    for (const spot of shuffledTiles) {
      if (traps.length >= trapTargetCount) break;
      // Keep traps lightly spaced out (at least Manhattan distance 3 apart)
      const tooClose = traps.some(
        (existing) =>
          Math.abs(existing.x - spot.gx) + Math.abs(existing.y - spot.gy) < 3,
      );
      if (tooClose) continue;
      const kind = TRAP_KINDS[Math.floor(Math.random() * TRAP_KINDS.length)];
      traps.push({
        id: nextUid('trap'),
        x: spot.gx,
        y: spot.gy,
        kind,
        triggered: false,
        revealed: false,
      });
    }
  }

  const roomGrid = buildRoomGrid(cols, rows, tiles, rooms, false);

  return {
    map: {
      cols,
      rows,
      width: cols,
      height: rows,
      tiles,
      roomGrid,
      explored,
      visible,
      rooms,
      spawn,
      stairs,
      bossArena: null,
      isBossArenaFloor: false,
      isRelicFloor: relicSpawned,
      bonusRelicTriggered: relicSpawned && prevFloorsWithoutRelic > 0,
      relicSpawned,
      relicRollChancePct,
      nextFloorsWithoutRelic,
    },
    enemies,
    pickups,
    chests,
    traps,
  };
}

function carveH(tiles: TileKind[][], x1: number, x2: number, y: number) {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  for (let x = minX; x <= maxX; x++) {
    if (tiles[y]?.[x] === 0) tiles[y][x] = 1;
  }
}

function carveV(tiles: TileKind[][], y1: number, y2: number, x: number) {
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  for (let y = minY; y <= maxY; y++) {
    if (tiles[y]?.[x] === 0) tiles[y][x] = 1;
  }
}

function findFreeTileInRoom(
  room: Room,
  occupied: Set<string>,
  avoidTile?: {gx: number; gy: number},
  minDist = 0,
): {gx: number; gy: number} | null {
  for (let attempt = 0; attempt < 30; attempt++) {
    const gx = randInt(room.x, room.x + room.w - 1);
    const gy = randInt(room.y, room.y + room.h - 1);
    if (occupied.has(`${gx},${gy}`)) continue;
    if (
      avoidTile &&
      minDist > 0 &&
      Math.abs(gx - avoidTile.gx) + Math.abs(gy - avoidTile.gy) < minDist
    ) {
      continue;
    }
    return {gx, gy};
  }
  return null;
}

export function isTileOccupiedByEnemy(
  enemy: WildMonster,
  gx: number,
  gy: number,
): boolean {
  const sz = enemy.size || 1;
  return (
    gx >= enemy.gx &&
    gx < enemy.gx + sz &&
    gy >= enemy.gy &&
    gy < enemy.gy + sz
  );
}

export function getEnemyDistanceToPoint(
  enemy: WildMonster,
  px: number,
  py: number,
): number {
  const sz = enemy.size || 1;
  const dx = Math.max(0, enemy.gx - px, px - (enemy.gx + sz - 1));
  const dy = Math.max(0, enemy.gy - py, py - (enemy.gy + sz - 1));
  return dx + dy;
}

/**
 * 8-Directional Chebyshev distance from point `(px, py)` to the nearest tile
 * of `enemy`'s footprint (`1x1` wild or `2x2` boss). Diagonally adjacent = `1`!
 */
export function getEnemyChebyshevDistanceToPoint(
  enemy: WildMonster,
  px: number,
  py: number,
): number {
  const sz = enemy.size || 1;
  const dx = Math.max(0, enemy.gx - px, px - (enemy.gx + sz - 1));
  const dy = Math.max(0, enemy.gy - py, py - (enemy.gy + sz - 1));
  return Math.max(dx, dy);
}

/**
 * Prevents diagonal melee strikes from cutting through two solid orthogonal wall corners
 * while allowing all open-room and doorway-mouth diagonal attacks.
 */
export function canStrikeDiagonalCorner(
  map: FloorMap | undefined,
  px: number,
  py: number,
  tx: number,
  ty: number,
): boolean {
  if (!map) return true;
  const dx = tx - px;
  const dy = ty - py;
  if (Math.abs(dx) === 1 && Math.abs(dy) === 1) {
    const cornerAOpen = map.tiles[py]?.[px + dx] !== 0;
    const cornerBOpen = map.tiles[py + dy]?.[px] !== 0;
    return cornerAOpen || cornerBOpen;
  }
  return true;
}

/**
 * Supercover Bresenham wall-free line-of-sight check:
 * Steps across every tile touched by the ray from `(x0, y0)` to `(x1, y1)`.
 * Returns `false` if ANY tile along the ray is a wall OR if a diagonal step
 * squeezes through two solid orthogonal wall corners.
 */
export function hasStrictWallFreeLOS(
  tiles: TileKind[][],
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): boolean {
  if (x0 === x1 && y0 === y1) return true;
  if (tiles[y1]?.[x1] === 0 || tiles[y1]?.[x1] === undefined) return false;

  let cx = x0;
  let cy = y0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  while (cx !== x1 || cy !== y1) {
    const prevX = cx;
    const prevY = cy;
    const e2 = 2 * err;
    let movedX = false;
    let movedY = false;

    if (e2 > -dy) {
      err -= dy;
      cx += sx;
      movedX = true;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
      movedY = true;
    }

    if (movedX && movedY) {
      // Diagonal step: block if either orthogonal corner is a solid wall so shots never graze/clip wall corners
      const cornerA = tiles[prevY]?.[cx];
      const cornerB = tiles[cy]?.[prevX];
      if (cornerA === 0 && cornerB === 0) return false;
      if (cornerA === 0 || cornerB === 0) return false;
    }

    const tile = tiles[cy]?.[cx];
    if (tile === 0 || tile === undefined) return false;
  }

  return true;
}

export interface SkillHitTargetOptions {
  /** Active Fog of War live-vision grid (defaults to `map.visible`). */
  visibleGrid?: boolean[][];
  /** Require target tile to be currently visible and not hidden by Fog of War (default `true`). */
  requireTargetVisible?: boolean;
  /** Require attacker tile to be currently visible for ranged attacks (`dist >= 2`, default `true`). */
  requireAttackerVisible?: boolean;
}

/**
 * Unified targeting, Line-of-Sight & Fog-of-War validator shared across Player, Ally AI, and Enemy AI:
 * 1. Chebyshev distance `1 <= dist <= Math.min(8, effectiveRange)`.
 * 2. Target tile must be walkable and currently visible in active Fog of War (`map.visible[ty][tx]`, NOT merely `explored`).
 * 3. Adjacent (`dist === 1`): allowed unless cutting across two solid diagonal wall corners.
 * 4. Ranged (`dist >= 2`):
 *    - Works freely across open doorways, hallways, and connected rooms (no same-room block).
 *    - Strictly wall-free supercover line of sight (`hasStrictWallFreeLOS`) so shots never pass
 *      through walls or clip diagonally through solid wall corners.
 *    - Active Fog of War check: neither side can shoot into or out of hidden Fog of War.
 */
export function canSkillHitTarget(
  map: FloorMap,
  attackerGx: number,
  attackerGy: number,
  targetGx: number,
  targetGy: number,
  effectiveRange: number,
  options?: SkillHitTargetOptions,
): boolean {
  if (!map?.tiles?.length) return false;
  const maxR = Math.max(1, Math.min(8, Math.floor(effectiveRange || 1)));
  const dist = Math.max(
    Math.abs(targetGx - attackerGx),
    Math.abs(targetGy - attackerGy),
  );
  if (dist < 1 || dist > maxR) return false;
  const targetTile = map.tiles[targetGy]?.[targetGx];
  if (targetTile === 0 || targetTile === undefined) return false;

  const visGrid = options?.visibleGrid ?? map.visible;
  const requireTargetVisible = options?.requireTargetVisible ?? true;
  const requireAttackerVisible = options?.requireAttackerVisible ?? true;

  if (requireTargetVisible && visGrid && !visGrid[targetGy]?.[targetGx]) {
    return false;
  }

  if (dist === 1) {
    return canStrikeDiagonalCorner(map, attackerGx, attackerGy, targetGx, targetGy);
  }

  if (requireAttackerVisible && visGrid && !visGrid[attackerGy]?.[attackerGx]) {
    return false;
  }

  return hasStrictWallFreeLOS(map.tiles, attackerGx, attackerGy, targetGx, targetGy);
}

/**
 * Checks whether `enemy` (`1x1` or `2x2`) can be hit by a skill from `(attackerGx, attackerGy)`
 * using the unified `canSkillHitTarget` wall-free LOS + active Fog of War visibility rule.
 */
export function canSkillHitEnemy(
  map: FloorMap,
  attackerGx: number,
  attackerGy: number,
  enemy: WildMonster,
  effectiveRange: number,
  requireVisible = true,
): boolean {
  if (enemy.hp <= 0) return false;
  const maxR = Math.max(1, Math.min(8, Math.floor(effectiveRange || 1)));
  const cheb = getEnemyChebyshevDistanceToPoint(enemy, attackerGx, attackerGy);
  if (cheb < 1 || cheb > maxR) return false;

  const sz = enemy.size || 1;
  for (let oy = 0; oy < sz; oy++) {
    for (let ox = 0; ox < sz; ox++) {
      const tx = enemy.gx + ox;
      const ty = enemy.gy + oy;
      if (
        canSkillHitTarget(map, attackerGx, attackerGy, tx, ty, maxR, {
          visibleGrid: map.visible,
          requireTargetVisible: requireVisible,
          requireAttackerVisible: false,
        })
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Checks whether `enemy` (`1x1` or `2x2`) is validly targetable from `(px, py)`
 * within 8-directional Chebyshev distance `<= maxRange` (wall-free LOS & visible, not hidden by Fog of War).
 */
export function isEnemyInChebyshevAttackRange(
  map: FloorMap,
  enemy: WildMonster,
  px: number,
  py: number,
  maxRange: number,
): boolean {
  return canSkillHitEnemy(map, px, py, enemy, maxRange, true);
}

/**
 * Returns all living enemies in 8-way Chebyshev range `<= maxRange` with valid LOS,
 * sorted deterministically (nearest Chebyshev distance first, orthogonal before diagonal on ties).
 */
export function getEnemiesInChebyshevRange(
  map: FloorMap,
  enemies: WildMonster[],
  px: number,
  py: number,
  maxRange: number,
): WildMonster[] {
  const list = enemies.filter((e) =>
    isEnemyInChebyshevAttackRange(map, e, px, py, maxRange),
  );
  list.sort((a, b) => {
    const ca = getEnemyChebyshevDistanceToPoint(a, px, py);
    const cb = getEnemyChebyshevDistanceToPoint(b, px, py);
    if (ca !== cb) return ca - cb;
    const ma = getEnemyDistanceToPoint(a, px, py);
    const mb = getEnemyDistanceToPoint(b, px, py);
    if (ma !== mb) return ma - mb;
    return a.uid.localeCompare(b.uid);
  });
  return list;
}

export function getClosestEnemyTile(
  enemy: WildMonster,
  px: number,
  py: number,
): {gx: number; gy: number} {
  const sz = enemy.size || 1;
  const gx = Math.max(enemy.gx, Math.min(px, enemy.gx + sz - 1));
  const gy = Math.max(enemy.gy, Math.min(py, enemy.gy + sz - 1));
  return {gx, gy};
}

export function canEnemyOccupyFootprint(
  map: FloorMap,
  enemies: WildMonster[],
  self: WildMonster,
  gx: number,
  gy: number,
  playerGx: number,
  playerGy: number,
  extraBlockedTiles?: Array<{gx: number; gy: number}>,
): boolean {
  const sz = self.size || 1;
  for (let oy = 0; oy < sz; oy++) {
    for (let ox = 0; ox < sz; ox++) {
      const tx = gx + ox;
      const ty = gy + oy;
      if (tx < 0 || tx >= map.cols || ty < 0 || ty >= map.rows) return false;
      if (map.tiles[ty]?.[tx] === 0) return false;
      if (tx === playerGx && ty === playerGy) return false;
      if (extraBlockedTiles) {
        for (const blk of extraBlockedTiles) {
          if (blk.gx === tx && blk.gy === ty) return false;
        }
      }
      for (const other of enemies) {
        if (other.uid === self.uid || other.hp <= 0) continue;
        if (isTileOccupiedByEnemy(other, tx, ty)) return false;
      }
    }
  }
  return true;
}

export function findNearestOpenTileForAlly(
  map: FloorMap,
  enemies: WildMonster[],
  occupiedKeys: Set<string>,
  originGx: number,
  originGy: number,
  maxRadius = 3,
): {gx: number; gy: number} | null {
  const dirs = [
    {dx: -1, dy: 0},
    {dx: 1, dy: 0},
    {dx: 0, dy: 1},
    {dx: 0, dy: -1},
  ];
  const isFreeGround = (x: number, y: number, allowStairs: boolean): boolean => {
    if (x < 0 || x >= map.cols || y < 0 || y >= map.rows) return false;
    const tile = map.tiles[y]?.[x];
    if (tile === 0 || tile === undefined) return false;
    if (!allowStairs && tile === 2) return false;
    if (occupiedKeys.has(`${x},${y}`)) return false;
    for (const e of enemies) {
      if (e.hp > 0 && isTileOccupiedByEnemy(e, x, y)) return false;
    }
    return true;
  };

  const runBfs = (
    radiusLimit: number,
    allowStairs: boolean,
  ): {gx: number; gy: number} | null => {
    const visited = new Set<string>([`${originGx},${originGy}`]);
    const queue: Array<{x: number; y: number; dist: number}> = [
      {x: originGx, y: originGy, dist: 0},
    ];
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      if (cur.dist >= radiusLimit) continue;
      for (const d of dirs) {
        const nx = cur.x + d.dx;
        const ny = cur.y + d.dy;
        const key = `${nx},${ny}`;
        if (visited.has(key)) continue;
        if (nx < 0 || nx >= map.cols || ny < 0 || ny >= map.rows) continue;
        if (map.tiles[ny]?.[nx] === 0) continue;
        visited.add(key);
        if (isFreeGround(nx, ny, allowStairs)) {
          return {gx: nx, gy: ny};
        }
        queue.push({x: nx, y: ny, dist: cur.dist + 1});
      }
    }
    return null;
  };

  return (
    runBfs(maxRadius, false) ??
    runBfs(Math.max(maxRadius + 5, 8), false) ??
    runBfs(Math.max(maxRadius + 5, 8), true)
  );
}

export function placePartyFollowersNearLeader(
  map: FloorMap,
  enemies: WildMonster[],
  party: PartyMonster[],
  activeIndex: number,
  leaderGx: number,
  leaderGy: number,
  facing: 'left' | 'right' = 'right',
): void {
  const occupied = new Set<string>([`${leaderGx},${leaderGy}`]);
  const leader = party[activeIndex];
  if (leader) {
    leader.gx = leaderGx;
    leader.gy = leaderGy;
    leader.vx = leaderGx;
    leader.vy = leaderGy;
    leader.facing = facing;
    leader.lungeX = 0;
    leader.lungeY = 0;
    leader.lungeTimer = 0;
    leader.flashTimer = 0;
    leader.skillCd = 0;
    leader.healCd = 0;
    syncMonsterAnimPosition(leader.anim, leaderGx, leaderGy);
  }

  for (let i = 0; i < party.length; i++) {
    if (i === activeIndex) continue;
    const member = party[i];
    if (!member || member.hp <= 0) continue;
    const spot = findNearestOpenTileForAlly(
      map,
      enemies,
      occupied,
      leaderGx,
      leaderGy,
      3,
    );
    const gx = spot ? spot.gx : leaderGx;
    const gy = spot ? spot.gy : leaderGy;
    occupied.add(`${gx},${gy}`);
    member.gx = gx;
    member.gy = gy;
    member.vx = gx;
    member.vy = gy;
    member.facing = facing;
    member.lungeX = 0;
    member.lungeY = 0;
    member.lungeTimer = 0;
    member.flashTimer = 0;
    member.skillCd = 0;
    member.healCd = 0;
    syncMonsterAnimPosition(member.anim, gx, gy);
  }
}

/**
 * Corridor-aware BFS step finder for allies targeting any set of goal tiles.
 * - First attempts a path avoiding other followers entirely.
 * - If another follower blocks a narrow 1-tile corridor or doorway ahead, re-runs
 *   BFS treating other followers as passable BEYOND step 1 so the 3rd ally ALWAYS
 *   navigates around corners and marches right up behind Ally #2 without ever stalling!
 */
export function findNextStepToTargetsBFS(
  map: FloorMap,
  enemies: WildMonster[],
  otherFollowerTiles: Set<string>,
  leaderGx: number,
  leaderGy: number,
  sx: number,
  sy: number,
  goalTiles: Array<{gx: number; gy: number}>,
  options?: {
    stopAdjacentToGoals?: boolean;
    restrictToRoomId?: number;
    maxLeashToLeader?: number;
  },
): {dx: number; dy: number} | null {
  if (goalTiles.length === 0) return null;

  const stopAdjacent = options?.stopAdjacentToGoals ?? false;
  const restrictRoomId = options?.restrictToRoomId;
  const maxLeash = options?.maxLeashToLeader;

  const enemyBlocked = new Set<string>();
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const sz = e.size || 1;
    for (let oy = 0; oy < sz; oy++) {
      for (let ox = 0; ox < sz; ox++) {
        enemyBlocked.add(`${e.gx + ox},${e.gy + oy}`);
      }
    }
  }

  const goalKeySet = new Set<string>(goalTiles.map((g) => `${g.gx},${g.gy}`));
  const isGoal = (x: number, y: number): boolean => {
    if (!stopAdjacent) {
      return goalKeySet.has(`${x},${y}`);
    }
    for (const g of goalTiles) {
      if (Math.abs(x - g.gx) + Math.abs(y - g.gy) <= 1) return true;
    }
    return false;
  };

  if (isGoal(sx, sy)) return null;

  const dirs = [
    {dx: 0, dy: -1},
    {dx: 0, dy: 1},
    {dx: -1, dy: 0},
    {dx: 1, dy: 0},
  ];
  const leaderKey = `${leaderGx},${leaderGy}`;

  const runPass = (
    blockFollowersAfterStep1: boolean,
  ): {dx: number; dy: number} | null => {
    const visited = new Set<string>([`${sx},${sy}`]);
    const queue: Array<{
      x: number;
      y: number;
      firstDx: number;
      firstDy: number;
    }> = [];

    for (const d of dirs) {
      const nx = sx + d.dx;
      const ny = sy + d.dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || nx >= map.cols || ny < 0 || ny >= map.rows) continue;
      if (map.tiles[ny]?.[nx] === 0) continue;
      if (key === leaderKey) continue;
      if (enemyBlocked.has(key)) continue;
      if (otherFollowerTiles.has(key)) continue;
      if (
        restrictRoomId !== undefined &&
        restrictRoomId >= 0 &&
        getRoomIdAt(map, nx, ny) !== restrictRoomId
      ) {
        continue;
      }
      if (
        maxLeash !== undefined &&
        Math.max(Math.abs(nx - leaderGx), Math.abs(ny - leaderGy)) > maxLeash
      ) {
        continue;
      }
      if (isGoal(nx, ny)) return d;
      visited.add(key);
      queue.push({x: nx, y: ny, firstDx: d.dx, firstDy: d.dy});
    }

    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      for (const d of dirs) {
        const nx = cur.x + d.dx;
        const ny = cur.y + d.dy;
        const key = `${nx},${ny}`;
        if (visited.has(key)) continue;
        if (nx < 0 || nx >= map.cols || ny < 0 || ny >= map.rows) continue;
        if (map.tiles[ny]?.[nx] === 0) continue;
        if (enemyBlocked.has(key)) continue;
        if (blockFollowersAfterStep1 && otherFollowerTiles.has(key)) continue;
        if (
          restrictRoomId !== undefined &&
          restrictRoomId >= 0 &&
          getRoomIdAt(map, nx, ny) !== restrictRoomId
        ) {
          continue;
        }
        if (
          maxLeash !== undefined &&
          Math.max(Math.abs(nx - leaderGx), Math.abs(ny - leaderGy)) > maxLeash
        ) {
          continue;
        }
        if (isGoal(nx, ny)) {
          return {dx: cur.firstDx, dy: cur.firstDy};
        }
        // Leader's own tile is passable only as an endpoint when stopAdjacent=true, not mid-path
        if (key === leaderKey) continue;
        visited.add(key);
        queue.push({x: nx, y: ny, firstDx: cur.firstDx, firstDy: cur.firstDy});
      }
    }

    return null;
  };

  return runPass(true) ?? runPass(false);
}

export function findNextStepForAllyBFS(
  map: FloorMap,
  enemies: WildMonster[],
  blockedTiles: Set<string>,
  sx: number,
  sy: number,
  leaderGx: number,
  leaderGy: number,
  leaderTrail?: Array<{gx: number; gy: number}>,
): {dx: number; dy: number} | null {
  const startDist = Math.abs(sx - leaderGx) + Math.abs(sy - leaderGy);
  if (startDist <= 1) return null;

  // Primary goal: reach any tile adjacent to the controlled leader (pass-through planning handles narrow corridors)
  const stepToLeader = findNextStepToTargetsBFS(
    map,
    enemies,
    blockedTiles,
    leaderGx,
    leaderGy,
    sx,
    sy,
    [{gx: leaderGx, gy: leaderGy}],
    {stopAdjacentToGoals: true},
  );
  if (stepToLeader) return stepToLeader;

  // Secondary goal: follow the controlled leader's recent trail tiles (newest first)
  if (leaderTrail && leaderTrail.length > 0) {
    const validTrail = leaderTrail.filter(
      (pt) =>
        !(pt.gx === leaderGx && pt.gy === leaderGy) &&
        !(pt.gx === sx && pt.gy === sy) &&
        map.tiles[pt.gy]?.[pt.gx] !== 0,
    );
    if (validTrail.length > 0) {
      const stepToTrail = findNextStepToTargetsBFS(
        map,
        enemies,
        blockedTiles,
        leaderGx,
        leaderGy,
        sx,
        sy,
        validTrail.slice(0, 6),
        {stopAdjacentToGoals: false},
      );
      if (stepToTrail) return stepToTrail;
    }
  }

  return null;
}

function revealVisibilityFromPoint(
  map: FloorMap,
  px: number,
  py: number,
  radius: number,
): void {
  const {cols, rows, tiles, visible, explored, rooms} = map;
  if (px < 0 || px >= cols || py < 0 || py >= rows) return;

  for (const room of rooms) {
    if (
      px >= room.x &&
      px < room.x + room.w &&
      py >= room.y &&
      py < room.y + room.h
    ) {
      for (
        let y = Math.max(0, room.y - 1);
        y <= Math.min(rows - 1, room.y + room.h);
        y++
      ) {
        for (
          let x = Math.max(0, room.x - 1);
          x <= Math.min(cols - 1, room.x + room.w);
          x++
        ) {
          visible[y][x] = true;
          explored[y][x] = true;
        }
      }
    }
  }

  const r2 = radius * radius;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > r2) continue;
      const tx = px + dx;
      const ty = py + dy;
      if (tx < 0 || tx >= cols || ty < 0 || ty >= rows) continue;
      if (hasLineOfSight(tiles, px, py, tx, ty, true)) {
        visible[ty][tx] = true;
        explored[ty][tx] = true;
      }
    }
  }
}

/**
 * Shared Party Fog-of-War & Map Reveal:
 * Clears active `visible[][]` then casts exact room + corridor LOS vision from
 * EVERY provided living party member position, permanently updating `explored[][]`
 * and actively illuminating `visible[][]` around each member simultaneously.
 */
export function computePartyVisibility(
  map: FloorMap,
  sources: ReadonlyArray<{gx: number; gy: number}>,
  radius: number,
): void {
  const {cols, rows, visible, explored, isBossArenaFloor} = map;
  if (isBossArenaFloor) {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        visible[y][x] = true;
        explored[y][x] = true;
      }
    }
    return;
  }

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      visible[y][x] = false;
    }
  }

  const seenSources = new Set<string>();
  for (const src of sources) {
    const key = `${src.gx},${src.gy}`;
    if (seenSources.has(key)) continue;
    seenSources.add(key);
    revealVisibilityFromPoint(map, src.gx, src.gy, radius);
  }
}

export function computeVisibility(
  map: FloorMap,
  px: number,
  py: number,
  radius: number,
): void {
  computePartyVisibility(map, [{gx: px, gy: py}], radius);
}

/**
 * Frontier scouting BFS for `Wander` allies: finds the first orthogonal step
 * from `(sx, sy)` toward the nearest unexplored walkable tile (`!map.explored[y][x]`),
 * avoiding walls, enemies, the leader's tile, and other followers (with pass-through
 * beyond step 1 in narrow corridors so allies never stall).
 */
export function findNextStepToUnexploredBFS(
  map: FloorMap,
  enemies: WildMonster[],
  otherFollowerTiles: Set<string>,
  leaderGx: number,
  leaderGy: number,
  sx: number,
  sy: number,
): {dx: number; dy: number; targetGx: number; targetGy: number} | null {
  const enemyBlocked = new Set<string>();
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const sz = e.size || 1;
    for (let oy = 0; oy < sz; oy++) {
      for (let ox = 0; ox < sz; ox++) {
        enemyBlocked.add(`${e.gx + ox},${e.gy + oy}`);
      }
    }
  }

  const dirs = [
    {dx: 0, dy: -1},
    {dx: 0, dy: 1},
    {dx: -1, dy: 0},
    {dx: 1, dy: 0},
  ];
  const leaderKey = `${leaderGx},${leaderGy}`;

  const runPass = (
    blockFollowersAfterStep1: boolean,
  ): {dx: number; dy: number; targetGx: number; targetGy: number} | null => {
    const visited = new Set<string>([`${sx},${sy}`]);
    const queue: Array<{
      x: number;
      y: number;
      firstDx: number;
      firstDy: number;
    }> = [];

    for (const d of dirs) {
      const nx = sx + d.dx;
      const ny = sy + d.dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || nx >= map.cols || ny < 0 || ny >= map.rows) continue;
      if (map.tiles[ny]?.[nx] === 0) continue;
      if (key === leaderKey) continue;
      if (enemyBlocked.has(key)) continue;
      if (otherFollowerTiles.has(key)) continue;
      if (!map.explored[ny]?.[nx]) {
        return {dx: d.dx, dy: d.dy, targetGx: nx, targetGy: ny};
      }
      visited.add(key);
      queue.push({x: nx, y: ny, firstDx: d.dx, firstDy: d.dy});
    }

    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      for (const d of dirs) {
        const nx = cur.x + d.dx;
        const ny = cur.y + d.dy;
        const key = `${nx},${ny}`;
        if (visited.has(key)) continue;
        if (nx < 0 || nx >= map.cols || ny < 0 || ny >= map.rows) continue;
        if (map.tiles[ny]?.[nx] === 0) continue;
        if (enemyBlocked.has(key)) continue;
        if (blockFollowersAfterStep1 && otherFollowerTiles.has(key)) continue;
        if (!map.explored[ny]?.[nx]) {
          return {
            dx: cur.firstDx,
            dy: cur.firstDy,
            targetGx: nx,
            targetGy: ny,
          };
        }
        if (key === leaderKey) continue;
        visited.add(key);
        queue.push({x: nx, y: ny, firstDx: cur.firstDx, firstDy: cur.firstDy});
      }
    }

    return null;
  };

  return runPass(true) ?? runPass(false);
}

export function hasLineOfSight(
  tiles: TileKind[][],
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  includeTargetWall = false,
): boolean {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  if (steps === 0) return true;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const gx = Math.round(x0 + (x1 - x0) * t);
    const gy = Math.round(y0 + (y1 - y0) * t);
    const isEnd = gx === x1 && gy === y1;
    if (tiles[gy]?.[gx] === 0) {
      if (includeTargetWall && isEnd) return true;
      return false;
    }
  }
  return true;
}

/**
 * Full 8-directional Chebyshev ranged/melee target finder with LOS and target-lock priority.
 */
export function findRangedTarget8Way(
  map: FloorMap,
  enemies: WildMonster[],
  px: number,
  py: number,
  range: number,
  preferredDir?: {dx: number; dy: number},
  lockedTargetId?: string | null,
): WildMonster | null {
  const candidates = getEnemiesInChebyshevRange(map, enemies, px, py, range);
  if (candidates.length === 0) return null;

  if (lockedTargetId) {
    const locked = candidates.find((e) => e.uid === lockedTargetId);
    if (locked) return locked;
  }

  if (preferredDir && (preferredDir.dx !== 0 || preferredDir.dy !== 0)) {
    const dirMatches = candidates.filter((e) => {
      const closest = getClosestEnemyTile(e, px, py);
      const sdx = Math.sign(closest.gx - px);
      const sdy = Math.sign(closest.gy - py);
      return sdx === preferredDir.dx && sdy === preferredDir.dy;
    });
    if (dirMatches.length > 0) return dirMatches[0];
  }

  return candidates[0];
}

export function findCardinalRangedTarget(
  map: FloorMap,
  enemies: WildMonster[],
  px: number,
  py: number,
  range: number,
  preferredDir?: {dx: number; dy: number},
  lockedTargetId?: string | null,
): WildMonster | null {
  return findRangedTarget8Way(
    map,
    enemies,
    px,
    py,
    range,
    preferredDir,
    lockedTargetId,
  );
}

export function findSecondaryEnemyTarget(
  map: FloorMap,
  enemies: WildMonster[],
  primaryUid: string,
  originGx: number,
  originGy: number,
  maxRange = 3,
): WildMonster | null {
  const candidates = getEnemiesInChebyshevRange(
    map,
    enemies,
    originGx,
    originGy,
    maxRange,
  ).filter((e) => e.uid !== primaryUid);
  return candidates[0] ?? null;
}

/**
 * Full 8-directional Chebyshev adjacent target finder (orthogonal + all 4 diagonals NW/NE/SW/SE).
 * Prioritizes `lockedTargetId` if in Chebyshev range 1, then `preferredDir`, then orthogonal before diagonal.
 */
export function findAdjacentTarget(
  enemies: WildMonster[],
  px: number,
  py: number,
  preferredDir?: {dx: number; dy: number},
  lockedTargetId?: string | null,
  map?: FloorMap,
): WildMonster | null {
  const adj = enemies.filter((e) => {
    if (e.hp <= 0) return false;
    if (getEnemyChebyshevDistanceToPoint(e, px, py) !== 1) return false;
    if (!map) return true;
    const sz = e.size || 1;
    for (let oy = 0; oy < sz; oy++) {
      for (let ox = 0; ox < sz; ox++) {
        const tx = e.gx + ox;
        const ty = e.gy + oy;
        if (Math.max(Math.abs(tx - px), Math.abs(ty - py)) !== 1) continue;
        if (map.visible && !map.visible[ty]?.[tx]) continue;
        if (canStrikeDiagonalCorner(map, px, py, tx, ty)) return true;
      }
    }
    return false;
  });
  if (adj.length === 0) return null;

  if (lockedTargetId) {
    const locked = adj.find((e) => e.uid === lockedTargetId);
    if (locked) return locked;
  }
  if (preferredDir && (preferredDir.dx !== 0 || preferredDir.dy !== 0)) {
    const exact = adj.find((e) =>
      isTileOccupiedByEnemy(e, px + preferredDir.dx, py + preferredDir.dy),
    );
    if (exact) return exact;
  }
  adj.sort((a, b) => {
    const ma = getEnemyDistanceToPoint(a, px, py);
    const mb = getEnemyDistanceToPoint(b, px, py);
    if (ma !== mb) return ma - mb;
    return a.uid.localeCompare(b.uid);
  });
  return adj[0];
}

export function findNextStepBFS(
  map: FloorMap,
  enemies: WildMonster[],
  sx: number,
  sy: number,
  tx: number,
  ty: number,
): {dx: number; dy: number} | null {
  if (sx === tx && sy === ty) return null;
  if (tx < 0 || tx >= map.cols || ty < 0 || ty >= map.rows) return null;
  if (map.tiles[ty][tx] === 0) return null;

  const targetEnemy = enemies.find(
    (e) => e.hp > 0 && isTileOccupiedByEnemy(e, tx, ty),
  );

  const blocked = new Set<string>();
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const sz = e.size || 1;
    for (let oy = 0; oy < sz; oy++) {
      for (let ox = 0; ox < sz; ox++) {
        const ex = e.gx + ox;
        const ey = e.gy + oy;
        if (targetEnemy && e.uid === targetEnemy.uid) continue;
        blocked.add(`${ex},${ey}`);
      }
    }
  }

  const isGoalTile = (x: number, y: number): boolean => {
    if (x === tx && y === ty) return true;
    return targetEnemy ? isTileOccupiedByEnemy(targetEnemy, x, y) : false;
  };

  const queue: Array<{x: number; y: number; firstDx: number; firstDy: number}> =
    [];
  const visited = new Set<string>([`${sx},${sy}`]);
  const dirs = [
    {dx: 0, dy: -1},
    {dx: 0, dy: 1},
    {dx: -1, dy: 0},
    {dx: 1, dy: 0},
  ];

  for (const d of dirs) {
    const nx = sx + d.dx;
    const ny = sy + d.dy;
    const key = `${nx},${ny}`;
    if (nx < 0 || nx >= map.cols || ny < 0 || ny >= map.rows) continue;
    if (map.tiles[ny][nx] === 0) continue;
    if (isGoalTile(nx, ny)) return d;
    if (blocked.has(key)) continue;
    visited.add(key);
    queue.push({x: nx, y: ny, firstDx: d.dx, firstDy: d.dy});
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const d of dirs) {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      if (nx < 0 || nx >= map.cols || ny < 0 || ny >= map.rows) continue;
      if (map.tiles[ny][nx] === 0) continue;
      if (isGoalTile(nx, ny)) {
        return {dx: cur.firstDx, dy: cur.firstDy};
      }
      if (blocked.has(key)) continue;
      visited.add(key);
      queue.push({x: nx, y: ny, firstDx: cur.firstDx, firstDy: cur.firstDy});
    }
  }

  return null;
}
