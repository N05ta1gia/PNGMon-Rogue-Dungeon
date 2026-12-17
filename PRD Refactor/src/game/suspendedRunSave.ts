// tslint:disable
/* eslint-disable */
import {
  ABSOLUTE_MAX_FLOOR,
  ALL_MONSTER_TYPES,
  ALLY_BEHAVIOR_ORDER,
  AllyBehavior,
  BossKind,
  buildRoomGrid,
  computeMonsterStats,
  DungeonTrap,
  DungeonTrapKind,
  ElementType,
  FINAL_BOSS_SPECIES_ID,
  FloorMap,
  getSpecies,
  getXpToNextLevel,
  GOD_PHASE_IDS,
  isUntameableSpecies,
  MAX_MONSTER_LEVEL,
  MAX_SPECIES_ID,
  MIN_DELVE_DEPTH,
  PartyMonster,
  PickupItem,
  Room,
  SPECIES_BY_ID,
  TileKind,
  TRAP_KINDS,
  TreasureChest,
  WildMonster,
} from '../../gameData';
import {
  ChestTier,
  getRunItemStatMultipliers,
  ITEM_BY_ID,
  RunItemStack,
} from '../../itemsData';
import {toGameplayRelicId} from './relicLore';
import {sanitizeSkillAffixes} from './skillAffixes';
import {createMonsterAnimState} from '../../monsterAnimations';
import {
  ActiveStatus,
  EquippedMoveSlot,
  extractMoveSlotIds,
  getDefaultHealMove,
  getMove,
  isHealMove,
  MOVE_BY_ID,
  MOVE_SLOT_COUNT,
  MoveUpgradeMap,
  NEUTRAL_BASIC_STRIKE_ID,
  normalizeStatusKind,
  RecordedSkill,
  resetSkillToBase,
  sanitizeMoveLoadoutForTypes,
  sanitizeMoveUpgrades,
  StatusEffectKind,
} from '../../movesData';

export const SUSPENDED_RUN_KEY = 'pngmon_md_suspended_run_v1';

export interface SerializedPartyMember {
  uid: string;
  speciesId: number;
  level: number;
  xp: number;
  nextXp: number;
  hp: number;
  maxHp: number;
  dojoLevel: number;
  statMult: number;
  atkBuffTurns: number;
  atkBuffPct?: number;
  defBuffTurns: number;
  equippedMoves: (EquippedMoveSlot | null)[];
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
  lastHitByType?: ElementType;
  stunImmunityTurns: number;
  gx: number;
  gy: number;
  facing: 'left' | 'right';
  skillCd: number;
  healCd: number;
  behavior: AllyBehavior;
  isRunStarter: boolean;
  wanderTarget: {gx: number; gy: number} | null;
}

export interface SerializedWildMonster {
  uid: string;
  speciesId: number;
  name: string;
  gx: number;
  gy: number;
  size: number;
  facing: 'left' | 'right';
  hp: number;
  maxHp: number;
  str: number;
  int: number;
  atk: number;
  def: number;
  wil: number;
  spd: number;
  bst: number;
  level: number;
  equippedMoves: (EquippedMoveSlot | null)[];
  moveUpgrades: MoveUpgradeMap;
  skillUpgradeTier: number;
  statuses: ActiveStatus[];
  shieldHp: number;
  shieldMaxHp: number;
  lastDamageTaken: number;
  lastHitByType?: ElementType;
  isBoss: boolean;
  isMiniBoss?: boolean;
  isFinalBoss?: boolean;
  isDelveEndBoss?: boolean;
  stunImmunityTurns: number;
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
}

export interface SerializedFloorData {
  width: number;
  height: number;
  tiles: string; // Compact RLE-encoded TileKind grid ('R:...') or raw '0'|'1'|'2' string
  explored: string; // Compact RLE-encoded boolean grid ('R:...') or raw '0'|'1' string
  rooms: Room[];
  spawn: {gx: number; gy: number};
  stairs: {gx: number; gy: number} | null;
  bossArena: {gx: number; gy: number} | null;
  isBossFloor: boolean;
  bossKind?: BossKind;
  arenaCenter?: {gx: number; gy: number};
  bossDefeated: boolean;
  isRelicFloor?: boolean;
  bonusRelicTriggered?: boolean;
  relicSpawned?: boolean;
  relicRollChancePct?: number;
  nextFloorsWithoutRelic?: number;
}

export interface SuspendedRunSave {
  version: 1;
  savedAt: number;
  floorNum: number;
  targetDepth: number;
  score: number;
  activeOverclockTier: number;
  themeRunActive: boolean;
  activeThemeTypes: ElementType[];
  party: SerializedPartyMember[];
  activePartyIndex: number;
  player: {
    gx: number;
    gy: number;
    facing: 'left' | 'right';
    lastDir: {dx: number; dy: number};
  };
  bag: {
    healingOrbs: number;
    attackChips: number;
    chipAtkBonusPct: number;
  };
  relics: RunItemStack[];
  bootLoadRelicId?: string | null;
  activePrototypeMod?: string | null;
  extraUnlockedMoveIds: string[];
  firstStrikeActive: boolean;
  runCodeEchoes: number;
  runKills: number;
  floorsCleared: number;
  recruitedCount: number;
  runNewUnlocks: number[];
  runEncounteredGodIds: number[];
  runNewlyEncounteredGodIds: number[];
  stepsTaken: number;
  stepsSinceRespawn: number;
  peacefulStepCounter: number;
  floorsWithoutRelic: number;
  usedPseudoBossIds: number[];
  usedLegendBossIds: number[];
  bossStage: number;
  bossPhase: 1 | 2 | 3;
  leaderPrevPos: {gx: number; gy: number} | null;
  leaderTrail: Array<{gx: number; gy: number}>;
  lockedTargetId: string | null;
  lastPlayerAttackedEnemyId: string | null;
  combatLog: string[];
  floor: SerializedFloorData;
  enemies: SerializedWildMonster[];
  chests: TreasureChest[];
  pickups: PickupItem[];
  traps?: DungeonTrap[];
}

export interface SuspendedRunSummary {
  floorNum: number;
  targetDepth: number;
  starterName: string;
  starterSpeciesId: number;
  starterLevel: number;
  partyCount: number;
  alivePartyCount: number;
  savedAt: number;
}

const VALID_ELEMENTS = new Set<string>(ALL_MONSTER_TYPES);
const VALID_BEHAVIORS = new Set<string>(ALLY_BEHAVIOR_ORDER);
const VALID_TRAP_KINDS = new Set<string>(TRAP_KINDS);
const VALID_BOSS_KINDS = new Set<string>([
  'MINIBOSS_1',
  'MINIBOSS_2',
  'MINIBOSS_3',
  'MINIBOSS_4',
  'FINAL_BOSS',
]);
const VALID_CHEST_TIERS = new Set<string>([
  'NORMAL',
  'MINI_BOSS_1',
  'MINI_BOSS_2',
  'MINI_BOSS_3',
  'MINI_BOSS_4',
]);
const VALID_STATUS_KINDS = new Set<string>([
  'burn',
  'poison',
  'corruption',
  'hp_regen',
  'atk_boost',
  'spatk_boost',
  'int_boost',
  'def_boost',
  'def_boost_massive',
  'spdef_boost',
  'spd_boost',
  'all_stats_boost',
  'hp_boost',
  'slow',
  'def_down',
  'wil_down',
  'atk_down',
  'random_stat_down',
  'phase_debuff',
  'all_damage_reduction',
  'invulnerable',
  'heat_resist',
  'all_resist',
  'all_resist_boost',
  'adaptive_resist',
  'dot_resist',
  'flat_reduction',
  'absorb_shield',
  'shield_strengthen',
  'evasion_boost',
  'untargetable',
  'stun',
  'confuse',
  'trap',
  'debuff_immunity',
  'status_resist',
  'status_immunity',
  'crit_boost',
  'crit_damage_boost',
  'priority_boost',
  'first_strike',
  'dot_duration_boost',
  'thorns_mesh',
]);

/**
 * Compact RLE encoder for 2D tile & fog-of-war grids (compresses 84x60 = 5,040 tiles to ~1 KB).
 * Format: 'R:' + alternating symbol ('0'|'1'|'2') + optional base-36 run length when > 1,
 * e.g. 'R:0a132' means 10x '0', 3x '1', 1x '2'. Wait — symbols are '0','1','2', so let's
 * map symbols to letters 'a' (0), 'b' (1), 'c' (2) followed by decimal count (omitted if 1)!
 * Example: 'R:a40b5a2c1' — completely unambiguous and ultra-fast to encode/decode!
 */
export function encodeTilesCompact(tiles: TileKind[][]): string {
  const sym = ['a', 'b', 'c'] as const;
  const parts: string[] = ['R:'];
  let prev = -1;
  let count = 0;

  for (let y = 0; y < tiles.length; y++) {
    const row = tiles[y];
    for (let x = 0; x < row.length; x++) {
      const v = row[x] === 2 ? 2 : row[x] === 1 ? 1 : 0;
      if (v === prev) {
        count++;
      } else {
        if (prev !== -1) {
          parts.push(count > 1 ? `${sym[prev]}${count}` : sym[prev]);
        }
        prev = v;
        count = 1;
      }
    }
  }
  if (prev !== -1) {
    parts.push(count > 1 ? `${sym[prev]}${count}` : sym[prev]);
  }
  return parts.join('');
}

export function decodeTilesCompact(
  encoded: string,
  width: number,
  height: number,
): TileKind[][] | null {
  const expected = width * height;
  if (expected <= 0 || expected > 20000) return null;
  const flat: TileKind[] = [];

  if (encoded.startsWith('R:')) {
    const body = encoded.slice(2);
    let i = 0;
    while (i < body.length) {
      const ch = body[i++];
      const val: TileKind =
        ch === 'a' ? 0 : ch === 'b' ? 1 : ch === 'c' ? 2 : (255 as TileKind);
      if (val > 2) return null;
      let numStr = '';
      while (i < body.length && body[i] >= '0' && body[i] <= '9') {
        numStr += body[i++];
      }
      const count = numStr.length > 0 ? parseInt(numStr, 10) : 1;
      if (!Number.isFinite(count) || count <= 0 || flat.length + count > expected) {
        return null;
      }
      for (let k = 0; k < count; k++) flat.push(val);
    }
  } else {
    if (encoded.length !== expected) return null;
    for (let i = 0; i < encoded.length; i++) {
      const ch = encoded[i];
      if (ch === '0') flat.push(0);
      else if (ch === '1') flat.push(1);
      else if (ch === '2') flat.push(2);
      else return null;
    }
  }

  if (flat.length !== expected) return null;
  const grid: TileKind[][] = [];
  for (let y = 0; y < height; y++) {
    grid.push(flat.slice(y * width, (y + 1) * width));
  }
  return grid;
}

export function encodeBoolGridCompact(grid: boolean[][]): string {
  const parts: string[] = ['R:'];
  let prev = -1;
  let count = 0;

  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const v = row[x] ? 1 : 0;
      if (v === prev) {
        count++;
      } else {
        if (prev !== -1) {
          const ch = prev === 1 ? 'b' : 'a';
          parts.push(count > 1 ? `${ch}${count}` : ch);
        }
        prev = v;
        count = 1;
      }
    }
  }
  if (prev !== -1) {
    const ch = prev === 1 ? 'b' : 'a';
    parts.push(count > 1 ? `${ch}${count}` : ch);
  }
  return parts.join('');
}

export function decodeBoolGridCompact(
  encoded: string,
  width: number,
  height: number,
): boolean[][] | null {
  const expected = width * height;
  if (expected <= 0 || expected > 20000) return null;
  const flat: boolean[] = [];

  if (encoded.startsWith('R:')) {
    const body = encoded.slice(2);
    let i = 0;
    while (i < body.length) {
      const ch = body[i++];
      if (ch !== 'a' && ch !== 'b') return null;
      const val = ch === 'b';
      let numStr = '';
      while (i < body.length && body[i] >= '0' && body[i] <= '9') {
        numStr += body[i++];
      }
      const count = numStr.length > 0 ? parseInt(numStr, 10) : 1;
      if (!Number.isFinite(count) || count <= 0 || flat.length + count > expected) {
        return null;
      }
      for (let k = 0; k < count; k++) flat.push(val);
    }
  } else {
    if (encoded.length !== expected) return null;
    for (let i = 0; i < encoded.length; i++) {
      const ch = encoded[i];
      if (ch === '0') flat.push(false);
      else if (ch === '1') flat.push(true);
      else return null;
    }
  }

  if (flat.length !== expected) return null;
  const grid: boolean[][] = [];
  for (let y = 0; y < height; y++) {
    grid.push(flat.slice(y * width, (y + 1) * width));
  }
  return grid;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeStatuses(raw: unknown): ActiveStatus[] {
  if (!Array.isArray(raw)) return [];
  const out: ActiveStatus[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<ActiveStatus>;
    if (typeof obj.kind !== 'string') continue;
    const normalizedKind = normalizeStatusKind(obj.kind);
    if (!normalizedKind || !VALID_STATUS_KINDS.has(normalizedKind)) {
      continue;
    }
    const turns = clampInt(obj.turns, 1, 99, 0);
    if (turns <= 0) continue;
    const value = clampNum(obj.value, 0, 500, 0);
    const cleaned: ActiveStatus = {
      kind: normalizedKind,
      turns,
      value,
    };
    if (
      obj.subStat === 'STR' ||
      obj.subStat === 'INT' ||
      obj.subStat === 'DEF' ||
      obj.subStat === 'WIL' ||
      obj.subStat === 'SPD'
    ) {
      cleaned.subStat = obj.subStat;
    }
    if (Array.isArray(obj.resistsTypes)) {
      const validTypes = obj.resistsTypes.filter(
        (t): t is ElementType => typeof t === 'string' && VALID_ELEMENTS.has(t),
      );
      if (validTypes.length > 0) cleaned.resistsTypes = validTypes;
    }
    if (typeof obj.sourceInt === 'number' && Number.isFinite(obj.sourceInt) && obj.sourceInt > 0) {
      cleaned.sourceInt = Math.min(9999, obj.sourceInt);
    }
    if (typeof obj.tickCount === 'number' && Number.isFinite(obj.tickCount) && obj.tickCount >= 0) {
      cleaned.tickCount = clampInt(obj.tickCount, 0, 10, 0);
    }
    if (obj.skipFirstTick === true) {
      cleaned.skipFirstTick = true;
    }
    out.push(cleaned);
  }
  return out;
}

function sanitizeEquippedSlots(raw: unknown): (EquippedMoveSlot | null)[] {
  const out: (EquippedMoveSlot | null)[] = Array.from(
    {length: MOVE_SLOT_COUNT},
    () => null,
  );
  if (!Array.isArray(raw)) return out;
  for (let i = 0; i < MOVE_SLOT_COUNT; i++) {
    const slot = raw[i];
    if (!slot || typeof slot !== 'object') continue;
    const s = slot as Partial<EquippedMoveSlot>;
    if (typeof s.moveId !== 'string' || !MOVE_BY_ID[s.moveId]) continue;
    out[i] = {
      moveId: s.moveId,
      upgradeId: typeof s.upgradeId === 'string' ? s.upgradeId : null,
      cooldown: clampInt(s.cooldown, 0, 20, 0),
      affixes: sanitizeSkillAffixes(s.affixes),
    };
  }
  return out;
}

function sanitizeRecordedSkills(
  raw: unknown,
  equippedMoves: ReadonlyArray<EquippedMoveSlot | null>,
): RecordedSkill[] {
  if (!Array.isArray(raw)) return [];
  const equippedIds = new Set(
    equippedMoves
      .filter((s): s is EquippedMoveSlot => s !== null)
      .map((s) => s.moveId),
  );
  const seen = new Set<string>();
  const out: RecordedSkill[] = [];
  for (const item of raw) {
    if (!item) continue;
    const moveId =
      typeof item === 'string'
        ? item
        : typeof (item as Partial<RecordedSkill>).moveId === 'string'
          ? (item as Partial<RecordedSkill>).moveId!
          : '';
    if (
      !moveId ||
      moveId === NEUTRAL_BASIC_STRIKE_ID ||
      !MOVE_BY_ID[moveId] ||
      equippedIds.has(moveId) ||
      seen.has(moveId)
    ) {
      continue;
    }
    seen.add(moveId);
    const source =
      typeof item === 'object' &&
      (item as Partial<RecordedSkill>).source === 'gateway'
        ? 'gateway'
        : 'archived';
    out.push(resetSkillToBase(moveId, source));
  }
  return out;
}

function sanitizeRelics(raw: unknown): RunItemStack[] {
  if (!Array.isArray(raw)) return [];
  const merged = new Map<string, number>();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Partial<RunItemStack>;
    if (typeof e.itemId !== 'string') continue;
    const gameplayId = ITEM_BY_ID[e.itemId]
      ? e.itemId
      : toGameplayRelicId(e.itemId);
    if (!ITEM_BY_ID[gameplayId]) continue;
    const stacks = clampInt(e.stacks, 1, 99, 0);
    if (stacks <= 0) continue;
    merged.set(gameplayId, Math.min(99, (merged.get(gameplayId) ?? 0) + stacks));
  }
  return Array.from(merged.entries()).map(([itemId, stacks]) => ({
    itemId,
    stacks,
  }));
}

export function getSuspendedRunSummary(
  save: SuspendedRunSave,
): SuspendedRunSummary {
  const starter =
    save.party.find((m) => m.isRunStarter) ??
    save.party[save.activePartyIndex] ??
    save.party[0];
  const sp = getSpecies(starter.speciesId);
  const alivePartyCount = save.party.filter((m) => m.hp > 0).length;
  return {
    floorNum: save.floorNum,
    targetDepth: save.targetDepth,
    starterName: sp.name,
    starterSpeciesId: sp.id,
    starterLevel: starter.level,
    partyCount: save.party.length,
    alivePartyCount,
    savedAt: save.savedAt,
  };
}

export function formatRelativeSavedTime(savedAt: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - savedAt) / 1000));
  if (diffSec < 45) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/**
 * Strictly validates and sanitizes any raw parsed `SuspendedRunSave` object.
 * Returns `null` cleanly on corrupted/incompatible/dead runs without ever throwing.
 */
export function sanitizeSuspendedRun(raw: unknown): SuspendedRunSave | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Partial<SuspendedRunSave>;
  if (obj.version !== 1) return null;

  const targetDepth = clampInt(obj.targetDepth, MIN_DELVE_DEPTH, ABSOLUTE_MAX_FLOOR, 0);
  const floorNum = clampInt(obj.floorNum, 1, ABSOLUTE_MAX_FLOOR, 0);
  if (targetDepth < MIN_DELVE_DEPTH || floorNum < 1 || floorNum > targetDepth) {
    return null;
  }

  // Validate floor grid
  const rawFloor = obj.floor;
  if (!rawFloor || typeof rawFloor !== 'object') return null;
  const width = clampInt(rawFloor.width, 5, 120, 0);
  const height = clampInt(rawFloor.height, 5, 120, 0);
  if (width < 5 || height < 5) return null;
  if (typeof rawFloor.tiles !== 'string' || typeof rawFloor.explored !== 'string') {
    return null;
  }
  const decodedTiles = decodeTilesCompact(rawFloor.tiles, width, height);
  const decodedExplored = decodeBoolGridCompact(rawFloor.explored, width, height);
  if (!decodedTiles || !decodedExplored) return null;

  // Validate rooms
  const rooms: Room[] = [];
  if (Array.isArray(rawFloor.rooms)) {
    for (let i = 0; i < rawFloor.rooms.length; i++) {
      const r = rawFloor.rooms[i];
      if (!r || typeof r !== 'object') continue;
      const rx = clampInt(r.x, 0, width - 1, -1);
      const ry = clampInt(r.y, 0, height - 1, -1);
      const rw = clampInt(r.w, 1, width - Math.max(0, rx), 0);
      const rh = clampInt(r.h, 1, height - Math.max(0, ry), 0);
      if (rx < 0 || ry < 0 || rw <= 0 || rh <= 0) continue;
      rooms.push({
        id: clampInt(r.id, 0, 500, i),
        x: rx,
        y: ry,
        w: rw,
        h: rh,
        cx: clampInt(r.cx, rx, rx + rw - 1, Math.floor(rx + rw / 2)),
        cy: clampInt(r.cy, ry, ry + rh - 1, Math.floor(ry + rh / 2)),
      });
    }
  }

  const spawn =
    rawFloor.spawn && typeof rawFloor.spawn === 'object'
      ? {
          gx: clampInt(rawFloor.spawn.gx, 0, width - 1, Math.floor(width / 2)),
          gy: clampInt(rawFloor.spawn.gy, 0, height - 1, Math.floor(height / 2)),
        }
      : {gx: Math.floor(width / 2), gy: Math.floor(height / 2)};

  const stairs =
    rawFloor.stairs && typeof rawFloor.stairs === 'object'
      ? {
          gx: clampInt(rawFloor.stairs.gx, 0, width - 1, 0),
          gy: clampInt(rawFloor.stairs.gy, 0, height - 1, 0),
        }
      : null;

  const bossArena =
    rawFloor.bossArena && typeof rawFloor.bossArena === 'object'
      ? {
          gx: clampInt(rawFloor.bossArena.gx, 0, width - 1, 0),
          gy: clampInt(rawFloor.bossArena.gy, 0, height - 1, 0),
        }
      : null;

  const arenaCenter =
    rawFloor.arenaCenter && typeof rawFloor.arenaCenter === 'object'
      ? {
          gx: clampInt(rawFloor.arenaCenter.gx, 0, width - 1, Math.floor(width / 2)),
          gy: clampInt(rawFloor.arenaCenter.gy, 0, height - 1, Math.floor(height / 2)),
        }
      : undefined;

  const relics = sanitizeRelics(obj.relics);
  const relicMults = getRunItemStatMultipliers(relics);
  const extraUnlockedMoveIds = Array.isArray(obj.extraUnlockedMoveIds)
    ? obj.extraUnlockedMoveIds.filter(
        (m): m is string => typeof m === 'string' && Boolean(MOVE_BY_ID[m]),
      )
    : [];

  // Validate party (must have >= 1 valid playable member and living starter)
  if (!Array.isArray(obj.party) || obj.party.length === 0) return null;
  const party: SerializedPartyMember[] = [];
  for (let i = 0; i < Math.min(3, obj.party.length); i++) {
    const rawM = obj.party[i];
    if (!rawM || typeof rawM !== 'object') continue;
    const spId = clampInt(rawM.speciesId, 1, MAX_SPECIES_ID, 0);
    if (!SPECIES_BY_ID[spId] || isUntameableSpecies(spId)) continue;
    const sp = getSpecies(spId);
    const level = clampInt(rawM.level, 1, MAX_MONSTER_LEVEL, 1);
    const dojoLevel = clampNum(rawM.dojoLevel, 0, 20, 0);
    const computed = computeMonsterStats(spId, level, dojoLevel, relicMults);
    const maxHp = Math.max(
      1,
      clampInt(rawM.maxHp, 1, 99999, computed.maxHp),
    );
    const hp = clampInt(rawM.hp, 0, maxHp, maxHp);
    const nextXp = getXpToNextLevel(level);
    const xp = clampInt(rawM.xp, 0, nextXp * 10, 0);
    const extraMoveIds = Array.isArray(rawM.extraMoveIds)
      ? rawM.extraMoveIds.filter(
          (id): id is string => typeof id === 'string' && Boolean(MOVE_BY_ID[id]),
        )
      : [...extraUnlockedMoveIds];
    const preSanitizedSlots = sanitizeEquippedSlots(rawM.equippedMoves);
    const rawRecordedIds = Array.isArray(rawM.recordedSkills)
      ? rawM.recordedSkills
          .map((entry) =>
            typeof entry === 'string'
              ? entry
              : entry && typeof entry === 'object'
                ? (entry as Partial<RecordedSkill>).moveId ?? ''
                : '',
          )
          .filter((id) => Boolean(id && MOVE_BY_ID[id]))
      : [];
    const allowedExtraForLoadout = Array.from(
      new Set([
        ...extraMoveIds,
        ...rawRecordedIds,
        ...preSanitizedSlots
          .filter(
            (s): s is EquippedMoveSlot =>
              s !== null && s.moveId !== NEUTRAL_BASIC_STRIKE_ID,
          )
          .map((s) => s.moveId),
      ]),
    );
    const sanitizedMoves = sanitizeMoveLoadoutForTypes(
      preSanitizedSlots,
      sp.types,
      sp.role,
      level,
      false,
      allowedExtraForLoadout,
    );
    const recordedSkills = sanitizeRecordedSkills(
      rawM.recordedSkills,
      sanitizedMoves,
    );
    const compilerPlan = Array.isArray(rawM.compilerPlan)
      ? sanitizeEquippedSlots(rawM.compilerPlan)
      : undefined;
    const behavior: AllyBehavior =
      typeof rawM.behavior === 'string' && VALID_BEHAVIORS.has(rawM.behavior)
        ? (rawM.behavior as AllyBehavior)
        : 'tactical';
    const gx = clampInt(rawM.gx, 0, width - 1, spawn.gx);
    const gy = clampInt(rawM.gy, 0, height - 1, spawn.gy);

    party.push({
      uid:
        typeof rawM.uid === 'string' && rawM.uid.length > 0
          ? rawM.uid
          : `party_restored_${i}_${spId}`,
      speciesId: spId,
      level,
      xp,
      nextXp,
      hp,
      maxHp,
      dojoLevel,
      statMult: 1 + dojoLevel * 0.1,
      atkBuffTurns: clampInt(rawM.atkBuffTurns, 0, 99, 0),
      atkBuffPct:
        typeof rawM.atkBuffPct === 'number' && Number.isFinite(rawM.atkBuffPct)
          ? clampNum(rawM.atkBuffPct, 0, 300, 40)
          : undefined,
      defBuffTurns: clampInt(rawM.defBuffTurns, 0, 99, 0),
      equippedMoves: sanitizedMoves,
      moveUpgrades: sanitizeMoveUpgrades(rawM.moveUpgrades),
      extraMoveIds,
      recordedSkills,
      compilerPlan,
      resurgenceUsedOnFloor: clampInt(rawM.resurgenceUsedOnFloor, 0, 99, 0),
      resurgenceDmgBonus: clampNum(rawM.resurgenceDmgBonus, 0, 20, 0),
      statuses: sanitizeStatuses(rawM.statuses),
      shieldHp: clampInt(rawM.shieldHp, 0, 99999, 0),
      shieldMaxHp: clampInt(rawM.shieldMaxHp, 0, 99999, 0),
      lastDamageTaken: clampInt(rawM.lastDamageTaken, 0, 99999, 0),
      lastHitByType:
        typeof rawM.lastHitByType === 'string' &&
        VALID_ELEMENTS.has(rawM.lastHitByType)
          ? (rawM.lastHitByType as ElementType)
          : undefined,
      stunImmunityTurns: clampInt(rawM.stunImmunityTurns, 0, 20, 0),
      gx,
      gy,
      facing: rawM.facing === 'left' ? 'left' : 'right',
      skillCd: clampInt(rawM.skillCd, 0, 20, 0),
      healCd: clampInt(rawM.healCd, 0, 20, 0),
      behavior,
      isRunStarter: Boolean(rawM.isRunStarter),
      wanderTarget:
        rawM.wanderTarget && typeof rawM.wanderTarget === 'object'
          ? {
              gx: clampInt(rawM.wanderTarget.gx, 0, width - 1, gx),
              gy: clampInt(rawM.wanderTarget.gy, 0, height - 1, gy),
            }
          : null,
    });
  }

  if (party.length === 0) return null;
  // Ensure exactly one Run Starter exists and is alive (cannot resume a dead run)
  let starterIdx = party.findIndex((m) => m.isRunStarter);
  if (starterIdx < 0) {
    starterIdx = 0;
    party[0].isRunStarter = true;
  } else {
    party.forEach((m, idx) => {
      m.isRunStarter = idx === starterIdx;
    });
  }
  if (party[starterIdx].hp <= 0) return null;

  let activePartyIndex = clampInt(obj.activePartyIndex, 0, party.length - 1, starterIdx);
  if (party[activePartyIndex].hp <= 0) {
    activePartyIndex = starterIdx;
  }

  // Validate player coordinates (fall back to spawn if saved on a wall)
  const rawPlayerGx = clampInt(obj.player?.gx, 0, width - 1, spawn.gx);
  const rawPlayerGy = clampInt(obj.player?.gy, 0, height - 1, spawn.gy);
  const playerGx = decodedTiles[rawPlayerGy]?.[rawPlayerGx] !== 0 ? rawPlayerGx : spawn.gx;
  const playerGy = decodedTiles[rawPlayerGy]?.[rawPlayerGx] !== 0 ? rawPlayerGy : spawn.gy;

  // Validate living enemies
  const enemies: SerializedWildMonster[] = [];
  if (Array.isArray(obj.enemies)) {
    for (let i = 0; i < obj.enemies.length; i++) {
      const rawE = obj.enemies[i];
      if (!rawE || typeof rawE !== 'object') continue;
      const spId = clampInt(rawE.speciesId, 1, 999, 0);
      if (spId !== FINAL_BOSS_SPECIES_ID && !SPECIES_BY_ID[spId]) continue;
      const sp = getSpecies(spId);
      const maxHp = clampInt(rawE.maxHp, 1, 999999, 10);
      const hp = clampInt(rawE.hp, 0, maxHp, 0);
      if (hp <= 0) continue; // Only retain living enemies
      const size = rawE.isBoss ? 2 : 1;
      const gx = clampInt(rawE.gx, 0, Math.max(0, width - size), 1);
      const gy = clampInt(rawE.gy, 0, Math.max(0, height - size), 1);
      const rawPhase = clampInt(rawE.bossPhase, 1, 3, 1);
      const bossPhase: 1 | 2 | 3 = rawPhase === 3 ? 3 : rawPhase === 2 ? 2 : 1;
      const equippedMoves = sanitizeEquippedSlots(rawE.equippedMoves);
      // Auto-migrate any legacy saved wild enemy/boss Slot 1/Slot 2 so Slot 1 is Basic Strike
      // and Slot 2 is always a type-matched Healing Skill
      if (
        !equippedMoves[0] ||
        equippedMoves[0].moveId !== NEUTRAL_BASIC_STRIKE_ID
      ) {
        equippedMoves[0] = {
          moveId: NEUTRAL_BASIC_STRIKE_ID,
          upgradeId: null,
          cooldown: 0,
        };
      }
      if (!equippedMoves[1] || !isHealMove(getMove(equippedMoves[1].moveId))) {
        const defHeal = getDefaultHealMove(sp.types);
        equippedMoves[1] = {
          moveId: defHeal.move_id,
          upgradeId: null,
          cooldown: 0,
        };
      }
      const telegraphTiles: Array<{gx: number; gy: number}> = [];
      if (Array.isArray(rawE.telegraphTiles)) {
        for (const pt of rawE.telegraphTiles) {
          if (pt && typeof pt === 'object') {
            telegraphTiles.push({
              gx: clampInt(pt.gx, 0, width - 1, 0),
              gy: clampInt(pt.gy, 0, height - 1, 0),
            });
          }
        }
      }

      enemies.push({
        uid:
          typeof rawE.uid === 'string' && rawE.uid.length > 0
            ? rawE.uid
            : `enemy_restored_${i}_${spId}`,
        speciesId: spId,
        name:
          typeof rawE.name === 'string' && rawE.name.length > 0
            ? rawE.name
            : sp.name,
        gx,
        gy,
        size,
        facing: rawE.facing === 'right' ? 'right' : 'left',
        hp,
        maxHp,
        str: clampNum(rawE.str, 1, 9999, sp.baseStr),
        int: clampNum(rawE.int, 1, 9999, sp.baseInt),
        atk: clampNum(rawE.atk, 1, 9999, sp.baseAtk),
        def: clampNum(rawE.def, 1, 9999, sp.baseDef),
        wil: clampNum(rawE.wil, 1, 9999, sp.baseWil),
        spd: clampNum(rawE.spd, 1, 9999, sp.baseSpd),
        bst: clampNum(rawE.bst, 1, 9999, sp.bst),
        level: clampInt(rawE.level, 1, MAX_MONSTER_LEVEL, floorNum),
        equippedMoves,
        moveUpgrades: sanitizeMoveUpgrades(rawE.moveUpgrades),
        skillUpgradeTier: clampInt(rawE.skillUpgradeTier, 0, 20, 0),
        statuses: sanitizeStatuses(rawE.statuses),
        shieldHp: clampInt(rawE.shieldHp, 0, 999999, 0),
        shieldMaxHp: clampInt(rawE.shieldMaxHp, 0, 999999, 0),
        lastDamageTaken: clampInt(rawE.lastDamageTaken, 0, 999999, 0),
        lastHitByType:
          typeof rawE.lastHitByType === 'string' &&
          VALID_ELEMENTS.has(rawE.lastHitByType)
            ? (rawE.lastHitByType as ElementType)
            : undefined,
        isBoss: Boolean(rawE.isBoss),
        isMiniBoss: Boolean(rawE.isMiniBoss),
        isFinalBoss: Boolean(rawE.isFinalBoss),
        isDelveEndBoss: Boolean(rawE.isDelveEndBoss),
        stunImmunityTurns: clampInt(rawE.stunImmunityTurns, 0, 20, 0),
        atkBuffTurns: clampInt(rawE.atkBuffTurns, 0, 99, 0),
        defBuffTurns: clampInt(rawE.defBuffTurns, 0, 99, 0),
        elementalCooldown: clampInt(rawE.elementalCooldown, 0, 20, 0),
        protectiveCooldown: clampInt(rawE.protectiveCooldown, 0, 20, 0),
        buffCooldown: clampInt(rawE.buffCooldown, 0, 20, 0),
        healCooldown: clampInt(rawE.healCooldown, 0, 20, 0),
        healsUsed: clampInt(rawE.healsUsed, 0, 20, 0),
        surgeUsed: Boolean(rawE.surgeUsed),
        bossPhase,
        pulseCooldown: clampInt(rawE.pulseCooldown, 0, 20, 0),
        telegraphPulseTurns: clampInt(rawE.telegraphPulseTurns, 0, 10, 0),
        telegraphTiles,
      });
    }
  }

  // Validate chests
  const chests: TreasureChest[] = [];
  if (Array.isArray(obj.chests)) {
    for (let i = 0; i < obj.chests.length; i++) {
      const c = obj.chests[i];
      if (!c || typeof c !== 'object') continue;
      chests.push({
        uid:
          typeof c.uid === 'string' && c.uid.length > 0
            ? c.uid
            : `chest_restored_${i}`,
        gx: clampInt(c.gx, 0, width - 1, 1),
        gy: clampInt(c.gy, 0, height - 1, 1),
        opened: Boolean(c.opened),
        tier:
          typeof c.tier === 'string' && VALID_CHEST_TIERS.has(c.tier)
            ? (c.tier as ChestTier)
            : 'NORMAL',
        bobOffset: clampNum(c.bobOffset, 0, 20, i * 1.1),
      });
    }
  }

  // Validate pickups
  const pickups: PickupItem[] = [];
  if (Array.isArray(obj.pickups)) {
    for (let i = 0; i < obj.pickups.length; i++) {
      const p = obj.pickups[i];
      if (!p || typeof p !== 'object') continue;
      if (p.kind !== 'ECHO' && p.kind !== 'HEAL') continue;
      pickups.push({
        uid:
          typeof p.uid === 'string' && p.uid.length > 0
            ? p.uid
            : `pickup_restored_${i}`,
        kind: p.kind,
        gx: clampInt(p.gx, 0, width - 1, 1),
        gy: clampInt(p.gy, 0, height - 1, 1),
        bobOffset: clampNum(p.bobOffset, 0, 20, i * 0.7),
      });
    }
  }

  // Validate Floor 31+ Hidden PCB Traps
  const traps: DungeonTrap[] = [];
  const seenTrapKeys = new Set<string>();
  if (Array.isArray(obj.traps)) {
    for (let i = 0; i < obj.traps.length; i++) {
      const tr = obj.traps[i];
      if (!tr || typeof tr !== 'object') continue;
      if (typeof tr.kind !== 'string' || !VALID_TRAP_KINDS.has(tr.kind)) {
        continue;
      }
      const tx = clampInt(tr.x, 0, width - 1, -1);
      const ty = clampInt(tr.y, 0, height - 1, -1);
      if (tx < 0 || ty < 0) continue;
      if (decodedTiles[ty]?.[tx] !== 1) continue;
      const key = `${tx},${ty}`;
      if (seenTrapKeys.has(key)) continue;
      seenTrapKeys.add(key);
      const triggered = Boolean(tr.triggered);
      traps.push({
        id:
          typeof tr.id === 'string' && tr.id.length > 0
            ? tr.id
            : `trap_restored_${i}`,
        x: tx,
        y: ty,
        kind: tr.kind as DungeonTrapKind,
        triggered,
        revealed: triggered || Boolean(tr.revealed),
      });
    }
  }

  const activeThemeTypes: ElementType[] = Array.isArray(obj.activeThemeTypes)
    ? obj.activeThemeTypes
        .filter((t): t is ElementType => typeof t === 'string' && VALID_ELEMENTS.has(t))
        .slice(0, 4)
    : [];

  const leaderTrail: Array<{gx: number; gy: number}> = [];
  if (Array.isArray(obj.leaderTrail)) {
    for (const pt of obj.leaderTrail.slice(0, 12)) {
      if (pt && typeof pt === 'object') {
        leaderTrail.push({
          gx: clampInt(pt.gx, 0, width - 1, playerGx),
          gy: clampInt(pt.gy, 0, height - 1, playerGy),
        });
      }
    }
  }
  if (leaderTrail.length === 0) {
    leaderTrail.push({gx: playerGx, gy: playerGy});
  }

  const filterSpeciesArray = (arr: unknown): number[] => {
    if (!Array.isArray(arr)) return [];
    const seen = new Set<number>();
    const res: number[] = [];
    for (const v of arr) {
      const id = clampInt(v, 1, MAX_SPECIES_ID, 0);
      if (SPECIES_BY_ID[id] && !seen.has(id)) {
        seen.add(id);
        res.push(id);
      }
    }
    return res;
  };

  const aliveBoss = enemies.find((e) => e.isBoss && e.hp > 0);
  const savedAt =
    typeof obj.savedAt === 'number' && Number.isFinite(obj.savedAt) && obj.savedAt > 0
      ? obj.savedAt
      : Date.now();

  return {
    version: 1,
    savedAt,
    floorNum,
    targetDepth,
    score: clampInt(obj.score, 0, 99999999, 0),
    activeOverclockTier: clampInt(obj.activeOverclockTier, 0, 5, 0),
    themeRunActive: Boolean(obj.themeRunActive && activeThemeTypes.length > 0),
    activeThemeTypes,
    party,
    activePartyIndex,
    player: {
      gx: playerGx,
      gy: playerGy,
      facing: obj.player?.facing === 'left' ? 'left' : 'right',
      lastDir: {
        dx: clampInt(obj.player?.lastDir?.dx, -1, 1, 1),
        dy: clampInt(obj.player?.lastDir?.dy, -1, 1, 0),
      },
    },
    bag: {
      healingOrbs: clampInt(obj.bag?.healingOrbs, 0, 99, 0),
      attackChips: clampInt(obj.bag?.attackChips, 0, 99, 0),
      chipAtkBonusPct: clampInt(obj.bag?.chipAtkBonusPct, 10, 300, 40),
    },
    relics,
    bootLoadRelicId:
      typeof obj.bootLoadRelicId === 'string' && obj.bootLoadRelicId.length > 0
        ? obj.bootLoadRelicId
        : null,
    activePrototypeMod:
      typeof obj.activePrototypeMod === 'string' &&
      obj.activePrototypeMod.length > 0
        ? obj.activePrototypeMod
        : null,
    extraUnlockedMoveIds,
    firstStrikeActive: Boolean(obj.firstStrikeActive),
    runCodeEchoes: clampInt(obj.runCodeEchoes, 0, 99999999, clampInt(obj.score, 0, 99999999, 0)),
    runKills: clampInt(obj.runKills, 0, 999999, 0),
    floorsCleared: clampInt(obj.floorsCleared, 0, targetDepth, Math.max(0, floorNum - 1)),
    recruitedCount: clampInt(obj.recruitedCount, 0, 500, 0),
    runNewUnlocks: filterSpeciesArray(obj.runNewUnlocks).filter(
      (id) => !isUntameableSpecies(id),
    ),
    runEncounteredGodIds: filterSpeciesArray(obj.runEncounteredGodIds).filter(
      (id) => GOD_PHASE_IDS.includes(id),
    ),
    runNewlyEncounteredGodIds: filterSpeciesArray(
      obj.runNewlyEncounteredGodIds,
    ).filter((id) => GOD_PHASE_IDS.includes(id)),
    stepsTaken: clampInt(obj.stepsTaken, 0, 9999999, 0),
    stepsSinceRespawn: clampInt(obj.stepsSinceRespawn, 0, 100, 0),
    peacefulStepCounter: clampInt(obj.peacefulStepCounter, 0, 20, 0),
    floorsWithoutRelic: clampInt(obj.floorsWithoutRelic, 0, 100, 0),
    usedPseudoBossIds: filterSpeciesArray(obj.usedPseudoBossIds),
    usedLegendBossIds: filterSpeciesArray(obj.usedLegendBossIds),
    bossStage: aliveBoss ? aliveBoss.bossPhase : clampInt(obj.bossStage, 1, 3, 1),
    bossPhase: aliveBoss
      ? aliveBoss.bossPhase
      : clampInt(obj.bossPhase, 1, 3, 1) === 3
        ? 3
        : clampInt(obj.bossPhase, 1, 3, 1) === 2
          ? 2
          : 1,
    leaderPrevPos:
      obj.leaderPrevPos && typeof obj.leaderPrevPos === 'object'
        ? {
            gx: clampInt(obj.leaderPrevPos.gx, 0, width - 1, playerGx),
            gy: clampInt(obj.leaderPrevPos.gy, 0, height - 1, playerGy),
          }
        : null,
    leaderTrail,
    lockedTargetId:
      typeof obj.lockedTargetId === 'string' &&
      enemies.some((e) => e.uid === obj.lockedTargetId)
        ? obj.lockedTargetId
        : null,
    lastPlayerAttackedEnemyId:
      typeof obj.lastPlayerAttackedEnemyId === 'string' &&
      enemies.some((e) => e.uid === obj.lastPlayerAttackedEnemyId)
        ? obj.lastPlayerAttackedEnemyId
        : null,
    combatLog: Array.isArray(obj.combatLog)
      ? obj.combatLog
          .filter((line): line is string => typeof line === 'string')
          .slice(0, 6)
      : [`Resumed Floor ${floorNum}/${targetDepth}!`],
    floor: {
      width,
      height,
      tiles: encodeTilesCompact(decodedTiles),
      explored: encodeBoolGridCompact(decodedExplored),
      rooms,
      spawn,
      stairs,
      bossArena,
      isBossFloor: Boolean(rawFloor.isBossFloor),
      bossKind:
        typeof rawFloor.bossKind === 'string' &&
        VALID_BOSS_KINDS.has(rawFloor.bossKind)
          ? (rawFloor.bossKind as BossKind)
          : undefined,
      arenaCenter,
      bossDefeated: Boolean(rawFloor.bossDefeated),
      isRelicFloor: Boolean(rawFloor.isRelicFloor),
      bonusRelicTriggered: Boolean(rawFloor.bonusRelicTriggered),
      relicSpawned: Boolean(rawFloor.relicSpawned),
      relicRollChancePct:
        typeof rawFloor.relicRollChancePct === 'number' &&
        Number.isFinite(rawFloor.relicRollChancePct)
          ? clampInt(rawFloor.relicRollChancePct, 0, 100, 25)
          : undefined,
      nextFloorsWithoutRelic:
        typeof rawFloor.nextFloorsWithoutRelic === 'number' &&
        Number.isFinite(rawFloor.nextFloorsWithoutRelic)
          ? clampInt(rawFloor.nextFloorsWithoutRelic, 0, 100, 0)
          : undefined,
    },
    enemies,
    chests,
    pickups,
    traps,
  };
}

export function hydratePartyMember(
  raw: SerializedPartyMember,
  relics: RunItemStack[],
): PartyMonster {
  const sp = getSpecies(raw.speciesId);
  const relicMults = getRunItemStatMultipliers(relics);
  const stats = computeMonsterStats(
    raw.speciesId,
    raw.level,
    raw.dojoLevel,
    relicMults,
  );
  const rawMax = Math.max(1, raw.maxHp || stats.maxHp);
  const isLegacySquishedHp = rawMax < stats.maxHp * 0.5;
  const maxHp = isLegacySquishedHp ? stats.maxHp : rawMax;
  const hp = isLegacySquishedHp
    ? raw.hp <= 0
      ? 0
      : Math.max(1, Math.min(maxHp, Math.round((raw.hp / rawMax) * maxHp)))
    : Math.max(0, Math.min(maxHp, raw.hp));
  const equippedMoves = raw.equippedMoves.map((s, idx) => {
    if (!s) return null;
    const isBasic = idx === 0 || s.moveId === NEUTRAL_BASIC_STRIKE_ID;
    const rawCd =
      typeof s.cooldown === 'number' && Number.isFinite(s.cooldown)
        ? Math.floor(s.cooldown)
        : 0;
    const normalizedCd = isBasic ? 0 : Math.max(0, Math.min(6, rawCd));
    return {
      ...s,
      cooldown: normalizedCd,
      affixes: isBasic ? {} : sanitizeSkillAffixes(s.affixes),
    };
  });
  return {
    uid: raw.uid,
    speciesId: sp.id,
    lineType: sp.lineType,
    type: sp.types[0],
    types: [...sp.types],
    stage: sp.stage,
    name: sp.name,
    level: raw.level,
    xp: raw.xp,
    nextXp: raw.nextXp || getXpToNextLevel(raw.level),
    hp,
    maxHp,
    str: stats.str,
    int: stats.int,
    atk: stats.atk,
    attackCategory: sp.attackCategory,
    def: stats.def,
    wil: stats.wil,
    spd: stats.spd,
    bst: stats.bst,
    dojoLevel: raw.dojoLevel,
    statMult: raw.statMult || 1 + raw.dojoLevel * 0.1,
    atkBuffTurns: raw.atkBuffTurns,
    atkBuffPct: raw.atkBuffPct,
    defBuffTurns: raw.defBuffTurns,
    equippedMoves,
    moveSlots: extractMoveSlotIds(equippedMoves),
    moveUpgrades: Object.fromEntries(
      Object.entries(raw.moveUpgrades ?? {}).map(([k, v]) => [k, {...v}]),
    ),
    extraMoveIds: [...(raw.extraMoveIds ?? [])],
    recordedSkills: sanitizeRecordedSkills(raw.recordedSkills, equippedMoves),
    compilerPlan: raw.compilerPlan
      ? raw.compilerPlan.map((s) => (s ? {...s} : null))
      : undefined,
    resurgenceUsedOnFloor: raw.resurgenceUsedOnFloor ?? 0,
    resurgenceDmgBonus: raw.resurgenceDmgBonus ?? 0,
    statuses: raw.statuses.map((st) => ({
      ...st,
      resistsTypes: st.resistsTypes ? [...st.resistsTypes] : undefined,
    })),
    shieldHp: raw.shieldHp,
    shieldMaxHp: raw.shieldMaxHp,
    lastDamageTaken: raw.lastDamageTaken,
    lastHitByType: raw.lastHitByType,
    isBoss: false,
    isEnemy: false,
    stunImmunityTurns: raw.stunImmunityTurns,
    gx: raw.gx,
    gy: raw.gy,
    vx: raw.gx,
    vy: raw.gy,
    facing: raw.facing,
    lungeX: 0,
    lungeY: 0,
    lungeTimer: 0,
    flashTimer: 0,
    evolutionFlash: 0,
    skillCd: raw.skillCd,
    healCd: raw.healCd,
    behavior: raw.behavior,
    isRunStarter: raw.isRunStarter,
    wanderTarget: raw.wanderTarget ? {...raw.wanderTarget} : null,
    anim: createMonsterAnimState(raw.gx, raw.gy),
  };
}

export function hydrateWildMonster(raw: SerializedWildMonster): WildMonster {
  const sp = getSpecies(raw.speciesId);
  const equippedMoves = raw.equippedMoves.map((s) =>
    s ? {...s, affixes: sanitizeSkillAffixes(s.affixes)} : null,
  );
  return {
    uid: raw.uid,
    speciesId: raw.speciesId,
    lineType: sp.lineType,
    type: sp.types[0],
    types: [...sp.types],
    stage: sp.stage,
    name: raw.name || sp.name,
    gx: raw.gx,
    gy: raw.gy,
    vx: raw.gx,
    vy: raw.gy,
    size: raw.size || (raw.isBoss ? 2 : 1),
    facing: raw.facing,
    hp: Math.max(1, Math.min(raw.maxHp, raw.hp)),
    maxHp: Math.max(1, raw.maxHp),
    str: raw.str,
    int: raw.int,
    atk: raw.atk,
    attackCategory: sp.attackCategory,
    def: raw.def,
    wil: raw.wil,
    spd: raw.spd,
    bst: raw.bst,
    level: raw.level,
    equippedMoves,
    moveSlots: extractMoveSlotIds(equippedMoves),
    moveUpgrades: Object.fromEntries(
      Object.entries(raw.moveUpgrades ?? {}).map(([k, v]) => [k, {...v}]),
    ),
    skillUpgradeTier: raw.skillUpgradeTier ?? 0,
    statuses: raw.statuses.map((st) => ({
      ...st,
      resistsTypes: st.resistsTypes ? [...st.resistsTypes] : undefined,
    })),
    shieldHp: raw.shieldHp,
    shieldMaxHp: raw.shieldMaxHp,
    lastDamageTaken: raw.lastDamageTaken,
    lastHitByType: raw.lastHitByType,
    isBoss: raw.isBoss,
    isMiniBoss: raw.isMiniBoss,
    isFinalBoss: raw.isFinalBoss,
    isDelveEndBoss: raw.isDelveEndBoss,
    isEnemy: true,
    stunImmunityTurns: raw.stunImmunityTurns,
    hitFlash: 0,
    lungeX: 0,
    lungeY: 0,
    lungeTimer: 0,
    atkBuffTurns: raw.atkBuffTurns,
    defBuffTurns: raw.defBuffTurns,
    elementalCooldown: raw.elementalCooldown,
    protectiveCooldown: raw.protectiveCooldown,
    buffCooldown: raw.buffCooldown,
    healCooldown: raw.healCooldown,
    healsUsed: raw.healsUsed,
    surgeUsed: raw.surgeUsed,
    bossPhase: raw.bossPhase,
    pulseCooldown: raw.pulseCooldown,
    telegraphPulseTurns: raw.telegraphPulseTurns,
    telegraphTiles: raw.telegraphTiles.map((pt) => ({...pt})),
    anim: createMonsterAnimState(raw.gx, raw.gy),
  };
}

export function hydrateFloorMap(raw: SerializedFloorData): FloorMap | null {
  const tiles = decodeTilesCompact(raw.tiles, raw.width, raw.height);
  const explored = decodeBoolGridCompact(raw.explored, raw.width, raw.height);
  if (!tiles || !explored) return null;
  const visible: boolean[][] = Array.from({length: raw.height}, () =>
    Array<boolean>(raw.width).fill(false),
  );
  const hydratedRooms = raw.rooms.map((r) => ({...r}));
  const roomGrid = buildRoomGrid(
    raw.width,
    raw.height,
    tiles,
    hydratedRooms,
    Boolean(raw.isBossFloor),
  );
  return {
    cols: raw.width,
    rows: raw.height,
    width: raw.width,
    height: raw.height,
    tiles,
    roomGrid,
    explored,
    visible,
    rooms: hydratedRooms,
    spawn: {...raw.spawn},
    stairs: raw.stairs ? {...raw.stairs} : null,
    bossArena: raw.bossArena ? {...raw.bossArena} : null,
    isBossArenaFloor: raw.isBossFloor,
    bossKind: raw.bossKind,
    arenaCenter: raw.arenaCenter ? {...raw.arenaCenter} : undefined,
    isRelicFloor: raw.isRelicFloor,
    bonusRelicTriggered: raw.bonusRelicTriggered,
    relicSpawned: raw.relicSpawned,
    relicRollChancePct: raw.relicRollChancePct,
    nextFloorsWithoutRelic: raw.nextFloorsWithoutRelic,
  };
}

export function loadSuspendedRun(): SuspendedRunSave | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(SUSPENDED_RUN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const sanitized = sanitizeSuspendedRun(parsed);
    if (!sanitized) {
      window.localStorage.removeItem(SUSPENDED_RUN_KEY);
      return null;
    }
    return sanitized;
  } catch {
    return null;
  }
}

export function saveSuspendedRun(snapshot: SuspendedRunSave): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.setItem(SUSPENDED_RUN_KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

export function clearSuspendedRun(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(SUSPENDED_RUN_KEY);
  } catch {
    // Ignore storage errors
  }
}
