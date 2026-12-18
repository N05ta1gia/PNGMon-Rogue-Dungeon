import {getConfig} from './constants';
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
  MoveUpgradeMap,
  NEUTRAL_BASIC_STRIKE_ID,
  pickBestNextMoveForSlot,
  RecordedSkill,
  sanitizeMoveLoadoutForTypes,
} from './movesData';
import {
  ALL_BASE_STAGE_IDS,
  computeMonsterStats,
  computeScaledPartyStats,
  FINAL_AND_STAGE3_IDS,
  FINAL_BOSS_SPECIES_ID,
  getSpecies,
  getWildBaseRecruitChancePct,
  getXpToNextLevel,
  GOD_PHASE_IDS,
  isUntameableSpecies,
  LEGENDARY_IDS,
  MAX_MONSTER_LEVEL,
  MonsterSpecies,
  PSEUDO_IDS,
  RelicStatMultOverride,
  SINGLE_IDS,
  STAGE2_MID_IDS,
} from './src/pngmon-core/species';
import {
  AllElementType,
  AttackCategory,
  ElementType,
} from './src/pngmon-core/types';

// Re-export reusable PNGMon Core species roster & 13-type foundation (single source of truth).
export * from './src/pngmon-core/species';
export * from './src/pngmon-core/types';

export const BASE_MAX_FLOOR = 20;
export const BASE_MAX_DEPTH = BASE_MAX_FLOOR;
export const MIN_DELVE_DEPTH = 5;
export const ABSOLUTE_MAX_FLOOR = 100;
export const GOD_GAUNTLET_FLOOR = 100;
export const MAX_FLOOR = BASE_MAX_FLOOR;
export const MAX_FLOORS = BASE_MAX_FLOOR;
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
export const PLAYER_DAMAGE_MULTIPLIER = 0.94;
export const ENEMY_OUTGOING_BALANCE_SCALAR = 0.72;
export const CODE_ECHO_DROP_MULTIPLIER = 0.4;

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
