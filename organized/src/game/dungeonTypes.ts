// tslint:disable
/* eslint-disable */
import {
  BUILDING_SPRITE_MANIFEST,
  CORE_MONSTER_PRELOAD_MANIFEST,
  DECOR_SPRITE_MANIFEST,
  MONSTER_SPRITE_MANIFEST,
  TITLE_BACKDROP_PATH,
} from '../../constants';
import {
  ALL_TYPE_CHART_LIST,
  DungeonTrap,
  ElementType,
  FINAL_BOSS_ASSET_ID,
  FloorMap,
  PartyMonster,
  PickupItem,
  RarityCategory,
  TreasureChest,
  WildMonster,
} from '../../gameData';
import {ChestTier, RogueliteItem, RunItemStack} from '../../itemsData';
import {MonsterAnimState} from '../../monsterAnimations';
import {
  ActiveStatus,
  MoveDefinition,
  MoveElementType,
} from '../../movesData';
import {
  PrototypeModId,
  SavedMonster,
  TownBuilderTab,
} from '../../townData';
import {AttackVfxSystem} from './attackVfx';
import {SkillAffixId} from './skillAffixes';

export const MODAL_ARMING_MS = 700;
export const MAX_PARTICLES = 120;
export const ATTACK_LUNGE_DURATION = 0.3;

export const TOWN_BUILDER_TABS: TownBuilderTab[] = [
  'structures',
  'infra',
  'decor',
  'tools',
];

// Mode-scoped lazy static asset manifests (instant Frame-1 boot)
export const TITLE_STATIC_MANIFEST: Record<string, string> = {
  title_backdrop: TITLE_BACKDROP_PATH,
};

export const DUNGEON_STATIC_MANIFEST: Record<string, string> = {
  title_backdrop: TITLE_BACKDROP_PATH,
  code_echo_pickup: 'assets/images/code_echo_pickup.png',
  healing_orb_pickup: 'assets/images/healing_orb_pickup.png',
  cyber_chest: 'assets/images/cyber_chest.png',
};

export const TOWN_STATIC_MANIFEST: Record<string, string> = {
  title_backdrop: TITLE_BACKDROP_PATH,
  ...BUILDING_SPRITE_MANIFEST,
  ...DECOR_SPRITE_MANIFEST,
  logic_core: 'assets/images/logic_core.png',
  glitch_monster: 'assets/images/glitch_monster.png',
};

// Complete manifest mapping all 155/155 bespoke monster PNGs + Final Boss + core assets for UI thumbnails & lookup.
export const ASSETS_MANIFEST: Record<string, string> = {
  ...DUNGEON_STATIC_MANIFEST,
  ...CORE_MONSTER_PRELOAD_MANIFEST,
  ...BUILDING_SPRITE_MANIFEST,
  ...DECOR_SPRITE_MANIFEST,
  [FINAL_BOSS_ASSET_ID]: 'assets/images/new_asset_1796432241064.png',
  ...MONSTER_SPRITE_MANIFEST,
};

export const TYPE_BADGE_STYLES: Record<ElementType, string> = {
  FLO: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/60',
  HEA: 'bg-orange-500/20 text-orange-300 border-orange-400/60',
  BIO: 'bg-lime-500/20 text-lime-300 border-lime-400/60',
  VOL: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/60',
  MIN: 'bg-amber-700/30 text-amber-200 border-amber-500/60',
  FAB: 'bg-teal-500/20 text-teal-300 border-teal-400/60',
  APP: 'bg-indigo-500/25 text-indigo-300 border-indigo-400/60',
  GLI: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/60',
  DAT: 'bg-sky-500/20 text-sky-300 border-sky-400/60',
  OCC: 'bg-fuchsia-600/25 text-fuchsia-200 border-amber-400/60',
  WRD: 'bg-blue-500/20 text-blue-300 border-blue-400/60',
  ORI: 'bg-teal-500/20 text-teal-200 border-teal-400/60',
  VIR: 'bg-rose-500/25 text-rose-300 border-rose-400/60',
};

export const ALL_TYPE_BADGE_STYLES: Record<MoveElementType, string> = {
  NEUTRAL: 'bg-slate-700/60 text-slate-200 border-slate-400/70',
  ...(Object.fromEntries(
    ALL_TYPE_CHART_LIST.map((entry) => [entry.code, entry.badgeClass]),
  ) as Record<Exclude<MoveElementType, 'NEUTRAL'>, string>),
};

export type ViewMode = 'TITLE' | 'STARTER_SELECT' | 'TOWN' | 'DUNGEON';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface ProjectileFx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface RadarSonarPulse {
  gx: number;
  gy: number;
  dx: number;
  dy: number;
  proximity: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  originGx: number;
  originGy: number;
  spawnedAt: number;
  delay: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RunStats {
  floorsCleared: number;
  recruitedCount: number;
  foesDefeated: number;
  echoesCollected: number;
}

export interface BagState {
  healingOrbs: number;
  attackChips: number;
  chipAtkBonusPct: number;
}

export interface RunSummaryData {
  echoesEarned: number;
  bankedTotal: number;
  dividendEarned: number;
  newlyUnlocked: SavedMonster[];
  encounteredGods: number[];
  newlyEncounteredGods: number[];
}

export interface BossHudInfo {
  name: string;
  speciesId: number;
  types: ElementType[];
  rarityCategory: RarityCategory;
  hp: number;
  maxHp: number;
  shieldHp: number;
  statuses: ActiveStatus[];
  floor: number;
  isMiniBoss: boolean;
  isFinalBoss: boolean;
  isDelveEndBoss: boolean;
  atkBuffTurns: number;
  defBuffTurns: number;
  bossPhase: 1 | 2 | 3;
  skillUpgradeTier: number;
}

export interface MoveSlotHudPreview {
  slotIndex: number;
  isOpen: boolean;
  move: MoveDefinition | null;
  cooldown: number;
  baseCooldown: number;
  fullHpBlocked: boolean;
  upgradeRank: number;
  upgradeBreakdown: string[];
  effectiveRange: number;
  affixTags: string[];
  targetName: string | null;
  mult: number | null;
  inRange: boolean;
}

export interface PendingMoveChoice {
  partyUid: string;
  newLevel: number;
  rolledAffixesBySlot: Record<number, SkillAffixId[]>;
}

export interface PendingBranchEvolution {
  partyUid: string;
  partyIndex: number;
  newLevel: number;
  memberName: string;
  slotBadge: string;
}

export interface PendingRecruitOffer {
  id: string;
  candidate: PartyMonster;
  defeatedGx: number;
  defeatedGy: number;
  defeatedFacing: 'left' | 'right';
  isNewKennelUnlock: boolean;
  declineBonusCe: number;
}

export interface PendingChestOffer {
  chestUid: string;
  tier: ChestTier;
  choices: RogueliteItem[];
  rerollsUsed: number;
}

export interface HudSnapshot {
  party: PartyMonster[];
  activeIndex: number;
  combatLog: string[];
  movePreviews: MoveSlotHudPreview[];
  adjEnemyName: string | null;
  rangedEnemyName: string | null;
  lockedTargetId: string | null;
  inRangeTargetCount: number;
  targetName: string | null;
  targetHp: number;
  targetMaxHp: number;
  targetShieldHp: number;
  targetStatuses: ActiveStatus[];
  targetSkillUpgradeTier: number;
  targetDepth: number;
  activeThemeTypes: ElementType[];
  boss: BossHudInfo | null;
  stats: RunStats;
  bag: BagState;
  runItems: RunItemStack[];
  bootLoadRelicId: string | null;
  activePrototypeMod: PrototypeModId | null;
  floorsWithoutRelic: number;
  nextFloorRelicChancePct: number;
  starterFallenName: string | null;
  inCombatSpeed: boolean;
  playerCombatMovesMax: 1 | 2 | 3;
  playerCombatMovesLeft: number;
}

export interface SimState {
  floor: number;
  targetDepth: number;
  activeThemeTypes: ElementType[];
  floorsWithoutRelic: number;
  usedPseudoBossIds: number[];
  usedLegendBossIds: number[];
  map: FloorMap;
  player: {
    gx: number;
    gy: number;
    vx: number;
    vy: number;
    facing: 'left' | 'right';
    lastDir: {dx: number; dy: number};
    lungeX: number;
    lungeY: number;
    lungeTimer: number;
    hitFlash: number;
    evolutionFlash: number;
    anim: MonsterAnimState;
  };
  party: PartyMonster[];
  activeIndex: number;
  leaderPrevPos: {gx: number; gy: number} | null;
  leaderTrail: Array<{gx: number; gy: number}>;
  lastPlayerAttackedEnemyId: string | null;
  lockedTargetId: string | null;
  stepsTaken: number;
  stepsSinceRespawn: number;
  starterFallenName: string | null;
  enemies: WildMonster[];
  pickups: PickupItem[];
  chests: TreasureChest[];
  traps: DungeonTrap[];
  hasWarnedTraps: boolean;
  runItems: RunItemStack[];
  bootLoadRelicId: string | null;
  activePrototypeMod: PrototypeModId | null;
  extraUnlockedMoveIds: string[];
  firstStrikeActive: boolean;
  particles: Particle[];
  projectiles: ProjectileFx[];
  radarPulses: RadarSonarPulse[];
  attackVfx: AttackVfxSystem;
  floatingTexts: FloatingText[];
  combatLog: string[];
  camera: {x: number; y: number};
  cameraZoom: number;
  targetZoom: number;
  shake: {intensity: number; timer: number};
  phaseFlash: {color: string; timer: number; maxTimer: number};
  bossStageBanner: {
    title: string;
    subtitle: string;
    color: string;
    timer: number;
    maxTimer: number;
  } | null;
  hoverTile: {gx: number; gy: number} | null;
  stats: RunStats;
  bag: BagState;
  newlyUnlocked: SavedMonster[];
  encounteredGodsThisRun: number[];
  newlyEncounteredGods: number[];
  peacefulStepCounter: number;
  floor100IntroSeen: boolean;
  inCombatSpeed: boolean;
  playerCombatMovesMax: 1 | 2 | 3;
  playerCombatMovesLeft: number;
  scoutedStairs: boolean;
  scoutedChestUids: Set<string>;
  mapTerrainVersion: number;
  elapsed: number;
}

export interface FloorCacheMeta {
  mapRef: FloorMap | null;
  key: string;
  cacheTilePx: number;
}

export function getDynamicHpBarColor(hpRatio: number): string {
  if (hpRatio > 0.5) return '#4ade80'; // Bright phosphor green
  if (hpRatio > 0.25) return '#fbbf24'; // Warm amber
  return '#f43f5e'; // High-contrast crimson
}

export function getDynamicHpBarTailwindClass(
  hp: number,
  maxHp: number,
): string {
  const ratio = maxHp > 0 ? hp / maxHp : 0;
  if (ratio > 0.5) return 'bg-emerald-400';
  if (ratio > 0.25) return 'bg-amber-400';
  return 'bg-rose-500';
}

export function getDynamicHpTextTailwindClass(
  hp: number,
  maxHp: number,
): string {
  const ratio = maxHp > 0 ? hp / maxHp : 0;
  if (ratio > 0.5) return 'text-emerald-300';
  if (ratio > 0.25) return 'text-amber-300';
  return 'text-rose-400';
}
