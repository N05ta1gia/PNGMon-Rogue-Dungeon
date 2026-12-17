// tslint:disable
/* eslint-disable */
import {AllElementType, MonsterRole} from './gameData';

export type MoveCategory =
  | 'basic_attack'
  | 'dot_debuff'
  | 'protective'
  | 'buff'
  | 'restorative';

export type MoveElementType = AllElementType | 'NEUTRAL';

export type MoveScaleStat = 'STR' | 'INT' | 'DEF' | 'HIGHEST' | 'NONE';

export type MoveTargetType =
  | 'single_enemy'
  | 'double_enemy'
  | 'self'
  | 'self_and_ally'
  | 'all_allies';

export type StatusEffectKind =
  | 'burn'
  | 'poison'
  | 'corruption'
  | 'hp_regen'
  | 'atk_boost'
  | 'spatk_boost'
  | 'int_boost'
  | 'def_boost'
  | 'def_boost_massive'
  | 'spdef_boost'
  | 'spd_boost'
  | 'all_stats_boost'
  | 'hp_boost'
  | 'slow'
  | 'def_down'
  | 'wil_down'
  | 'atk_down'
  | 'random_stat_down'
  | 'phase_debuff'
  | 'all_damage_reduction'
  | 'invulnerable'
  | 'heat_resist'
  | 'all_resist'
  | 'all_resist_boost'
  | 'adaptive_resist'
  | 'dot_resist'
  | 'flat_reduction'
  | 'absorb_shield'
  | 'shield_strengthen'
  | 'evasion_boost'
  | 'untargetable'
  | 'stun'
  | 'confuse'
  | 'trap'
  | 'debuff_immunity'
  | 'status_resist'
  | 'status_immunity'
  | 'crit_boost'
  | 'crit_damage_boost'
  | 'priority_boost'
  | 'first_strike'
  | 'dot_duration_boost'
  | 'thorns_mesh';

export interface MoveEffectSpec {
  kind:
    | StatusEffectKind
    | 'heal_pct'
    | 'heal_stat'
    | 'restore_last_damage'
    | 'cleanse'
    | 'cleanse_all'
    | 'random_debuff'
    | 'stun_chance';
  value?: number; // percentage, flat raw value, or count
  duration?: number; // turns
  target?: 'self' | 'target'; // defaults to move target semantics
  stat?: 'STR' | 'INT' | 'DEF';
  resistsTypes?: AllElementType[];
}

export type UpgradeAspectKey =
  | 'damage'
  | 'crit'
  | 'target_count'
  | 'magnitude'
  | 'duration'
  | 'healing'
  | 'healing_surge'
  | 'cooldown'
  | 'status_chance';

export type MoveUpgradeMap = Record<string, Record<string, number>>;

export interface MoveUpgradePath {
  upgrade_id: string;
  name: string;
  description: string;
  aspectKey?: UpgradeAspectKey;
  effect?:
    | 'base_power_bonus'
    | 'crit_chance'
    | 'targets'
    | 'status_magnitude_bonus'
    | 'status_duration_bonus'
    | 'status_chance'
    | 'healing_bonus'
    | 'cooldown_reduction';
  value?: number;
  max_upgrades?: number;
  powerDelta?: number;
  critBonusPct?: number;
  targetsOverride?: MoveTargetType;
  splitDamageMult?: number;
  durationDelta?: number;
  cooldownDelta?: number; // negative integer, e.g. -1 turn cooldown per rank
  healingDelta?: number; // stackable +% Max HP heal amount per rank
  effectValueOverride?: number;
  priorityOverride?: boolean;
  removeSelfDebuff?: boolean;
  extraEffects?: MoveEffectSpec[];
  doubleRandomDebuff?: boolean;
  stunBonusPct?: number;
  statusChanceBonusPct?: number;
}

export interface MoveDefinition {
  move_id: string;
  name: string;
  type: MoveElementType;
  category: MoveCategory;
  priority: boolean;
  base_power: number; // raw scale (50, 45, 15, or 0); scaled by /10 in combat
  scales_with: MoveScaleStat;
  targets: MoveTargetType;
  cooldown?: number; // base turn cooldown after casting (e.g. 3t on Starting Heal Skills)
  effects: MoveEffectSpec[];
  summary: string;
  upgradeable?: boolean;
  upgrade_paths: MoveUpgradePath[];
}

export const PLAYER_HEAL_SKILL_COOLDOWN = 1;
export const ENEMY_HEAL_COOLDOWN = 4;
export const BASE_HEAL_SKILL_COOLDOWN = PLAYER_HEAL_SKILL_COOLDOWN;
export const MIN_HEAL_SKILL_COOLDOWN = 1;

export const MOVE_SLOT_COUNT = 5;
export const UNLOCK_LEVELS = [1, 1, 2, 4, 6] as const;
export const NEUTRAL_BASIC_STRIKE_ID = 'neutral_basic_strike';

export interface EquippedMoveSlot {
  moveId: string;
  upgradeId: string | null;
  cooldown: number;
  affixes?: Record<string, number>;
}

export type RecordedSkillSource = 'archived' | 'gateway';

export interface RecordedSkill {
  moveId: string;
  upgradeId: null;
  cooldown: 0;
  affixes: Record<string, number>;
  source: RecordedSkillSource;
}

/**
 * Produces a pristine base-rank copy of a skill with all affixes, upgrade paths,
 * and cooldowns cleared back to the canonical template in MOVE_POOL.
 * Canonical base heal cooldown (1T CD for player/ally) and base attack range are
 * automatically derived from the base MoveDefinition with empty affixes.
 */
export function resetSkillToBase(
  slotOrMoveId: EquippedMoveSlot | RecordedSkill | string,
  source: RecordedSkillSource = 'archived',
): RecordedSkill {
  const rawId =
    typeof slotOrMoveId === 'string' ? slotOrMoveId : slotOrMoveId.moveId;
  const canonical = getMove(rawId);
  return {
    moveId: canonical.move_id,
    upgradeId: null,
    cooldown: 0,
    affixes: {},
    source,
  };
}

/**
 * Strips all upgrades, affixes, legacy MoveUpgradeMap ranks, and cooldowns from
 * an active move slot, returning a clean base-rank EquippedMoveSlot.
 */
export function stripSkillUpgrades(
  slot: EquippedMoveSlot,
  moveUpgrades?: MoveUpgradeMap,
): EquippedMoveSlot {
  const canonical = getMove(slot.moveId);
  if (moveUpgrades && moveUpgrades[canonical.move_id]) {
    delete moveUpgrades[canonical.move_id];
  }
  return {
    moveId: canonical.move_id,
    upgradeId: null,
    cooldown: 0,
    affixes: {},
  };
}

/**
 * Records a replaced active skill at base rank into a monster's `recordedSkills`
 * list, stripping all upgrades/affixes, deduplicating cleanly by moveId, never
 * recording Neutral Basic Strike, and never duplicating any skill currently
 * equipped in active Slots 1–5.
 */
export function recordReplacedSkill(
  existingRecorded: ReadonlyArray<RecordedSkill> | undefined,
  outgoingSlot: EquippedMoveSlot | null | undefined,
  equippedMoves: ReadonlyArray<EquippedMoveSlot | null>,
  moveUpgrades?: MoveUpgradeMap,
  source: RecordedSkillSource = 'archived',
): RecordedSkill[] {
  const equippedIds = new Set(
    equippedMoves
      .filter((s): s is EquippedMoveSlot => s !== null)
      .map((s) => s.moveId),
  );
  const result: RecordedSkill[] = [];
  const seen = new Set<string>();

  for (const entry of existingRecorded ?? []) {
    if (
      !entry ||
      typeof entry.moveId !== 'string' ||
      !MOVE_BY_ID[entry.moveId] ||
      entry.moveId === NEUTRAL_BASIC_STRIKE_ID ||
      equippedIds.has(entry.moveId) ||
      seen.has(entry.moveId)
    ) {
      continue;
    }
    seen.add(entry.moveId);
    result.push(
      resetSkillToBase(
        entry.moveId,
        entry.source === 'gateway' ? 'gateway' : 'archived',
      ),
    );
  }

  if (outgoingSlot && outgoingSlot.moveId !== NEUTRAL_BASIC_STRIKE_ID) {
    const clean = stripSkillUpgrades(outgoingSlot, moveUpgrades);
    if (
      MOVE_BY_ID[clean.moveId] &&
      !equippedIds.has(clean.moveId) &&
      !seen.has(clean.moveId)
    ) {
      seen.add(clean.moveId);
      result.push(resetSkillToBase(clean, source));
    }
  }

  return result;
}

/**
 * Removes a skill from `recordedSkills` when it is moved back into an active slot.
 */
export function removeSkillFromRecorded(
  existingRecorded: ReadonlyArray<RecordedSkill> | undefined,
  moveId: string,
): RecordedSkill[] {
  return (existingRecorded ?? []).filter(
    (entry) => entry && entry.moveId !== moveId,
  );
}

export interface ActiveStatus {
  kind: StatusEffectKind;
  turns: number;
  value: number; // pct or flat DR
  subStat?: 'STR' | 'INT' | 'DEF' | 'WIL' | 'SPD';
  resistsTypes?: AllElementType[];
  sourceInt?: number; // caster INT at application for INT vs WIL DOT scaling
  tickCount?: number; // escalating DOT tick counter (e.g. Poison)
  skipFirstTick?: boolean; // preserves full duration on same-round enemy/trap application
}

export interface CombatEntityLike {
  hp: number;
  maxHp: number;
  str: number;
  int: number;
  atk: number;
  def: number;
  wil: number;
  spd: number;
  statuses: ActiveStatus[];
  shieldHp: number;
  shieldMaxHp: number;
  lastDamageTaken: number;
  lastHitByType?: AllElementType;
  atkBuffTurns: number;
  atkBuffPct?: number;
  defBuffTurns: number;
  isBoss?: boolean;
  isEnemy?: boolean;
  stunImmunityTurns?: number;
}

/**
 * Normalizes legacy JSON type aliases (BUG -> GLI, FIR -> WRD) to match the
 * game's official 13-type chart.
 */
export function normalizeMoveType(rawType: string): AllElementType {
  const up = rawType.trim().toUpperCase();
  if (up === 'BUG') return 'GLI';
  if (up === 'FIR') return 'WRD';
  return up as AllElementType;
}

const STANDARD_ATTACK_UPGRADES = (
  splitId: string,
  splitName: string,
): MoveUpgradePath[] => [
  {
    upgrade_id: 'intensify',
    aspectKey: 'damage',
    name: 'Intensify',
    description: '+15 base power (+1.5 scaled)',
    effect: 'base_power_bonus',
    value: 15,
    powerDelta: 15,
  },
  {
    upgrade_id: 'precision_strike',
    aspectKey: 'crit',
    name: 'Precision Strike',
    description: '+10% critical hit chance',
    effect: 'crit_chance',
    value: 0.1,
    critBonusPct: 10,
  },
  {
    upgrade_id: splitId,
    aspectKey: 'target_count',
    name: splitName,
    description: 'Hits 2 enemies (70% dmg each)',
    effect: 'targets',
    max_upgrades: 1,
    targetsOverride: 'double_enemy',
    splitDamageMult: 0.7,
  },
];

/**
 * Universal Slot 1 (Lv. 1) Neutral / Typeless Basic Strike.
 * Deals 1.0x against ALL types and scales with whichever attack stat (STR vs INT)
 * is higher (STR vs DEF or INT vs WIL). Fixed non-upgradeable neutral starter.
 */
export const NEUTRAL_BASIC_STRIKE: MoveDefinition = {
  move_id: NEUTRAL_BASIC_STRIKE_ID,
  name: 'Basic Strike',
  type: 'NEUTRAL',
  category: 'basic_attack',
  priority: false,
  base_power: 45,
  scales_with: 'HIGHEST',
  targets: 'single_enemy',
  effects: [],
  summary: 'Fixed Neutral Starter — typeless 1.0x adjacent strike (uses higher STR/INT).',
  upgradeable: false,
  upgrade_paths: [],
};

/**
 * Authoritative 65-Move Database (13 types x 5 moves each).
 * Normalized BUG -> GLI and FIR -> WRD.
 */
export const MOVE_POOL: MoveDefinition[] = [
  // ==========================================================================
  // 1. HEA (Heat)
  // ==========================================================================
  {
    move_id: 'flash_burn',
    name: 'Flash-Burn',
    type: 'HEA',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'STR',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Heat strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES('split_flame', 'Split Flame'),
  },
  {
    move_id: 'overclock',
    name: 'Overclock',
    type: 'HEA',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [{kind: 'burn', value: 6, duration: 3, target: 'target'}],
    summary: '15 PWR + Burn (6%/t & -15% ATK, 3t).',
    upgrade_paths: [
      {
        upgrade_id: 'longer_burn',
        name: 'Longer Burn',
        description: '+1 turn Burn duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'searing_heat',
        name: 'Searing Heat',
        description: '+3% Burn HP/turn per rank',
        effectValueOverride: 9,
      },
      {
        upgrade_id: 'splash_burn',
        name: 'Splash Burn',
        description: 'Hits & burns 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'thermal_dampening',
    name: 'Thermal Dampening',
    type: 'HEA',
    category: 'protective',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {
        kind: 'heat_resist',
        value: 50,
        duration: 2,
        target: 'self',
        resistsTypes: ['HEA', 'FLO', 'VOL'],
      },
    ],
    summary: '50% DR vs HEA/FLO/VOL (2t).',
    upgrade_paths: [
      {
        upgrade_id: 'extended_dampening',
        name: 'Extend Duration',
        description: '+1 turn resistance',
        durationDelta: 1,
      },
      {
        upgrade_id: 'reinforced_dampening',
        name: 'Reinforced Shield',
        description: '65% DR vs HEA/FLO/VOL',
        effectValueOverride: 65,
      },
      {
        upgrade_id: 'team_dampening',
        name: 'Team Buff',
        description: 'Applies to self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'supercharge',
    name: 'Supercharge',
    type: 'HEA',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'atk_boost', value: 50, duration: 3, target: 'self'},
      {kind: 'spatk_boost', value: 50, duration: 3, target: 'self'},
    ],
    summary: '+50% STR & +50% INT (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'sustained_charge',
        name: 'Extend Duration',
        description: '+1 turn buff duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'overdrive',
        name: 'Overdrive',
        description: '+65% STR & INT boost',
        effectValueOverride: 65,
      },
      {
        upgrade_id: 'shared_charge',
        name: 'Team Buff',
        description: 'Buffs self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'thermal_recycle',
    name: 'Thermal Recycle',
    type: 'HEA',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [{kind: 'heal_pct', value: 30, target: 'self'}],
    summary: 'Heal 30% Max HP (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'deep_recycle',
        aspectKey: 'healing',
        name: 'Deep Recycle',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 40,
      },
      {
        upgrade_id: 'rapid_recycle',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'shared_warmth',
        name: 'Team Heal',
        description: 'Heals self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },

  // ==========================================================================
  // 2. FLO (Flow)
  // ==========================================================================
  {
    move_id: 'tidal_stream',
    name: 'Tidal Stream',
    type: 'FLO',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'STR',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Flow strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES('forked_current', 'Forked Current'),
  },
  {
    move_id: 'drowning_tide',
    name: 'Drowning Tide',
    type: 'FLO',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [{kind: 'slow', value: 35, duration: 3, target: 'target'}],
    summary: '15 PWR + Slow (-35% SPD, 3t).',
    upgrade_paths: [
      {
        upgrade_id: 'lingering_tide',
        name: 'Extend Duration',
        description: '+1 turn Slow duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'crushing_current',
        name: 'Crushing Current',
        description: 'Slows SPD by -50%',
        effectValueOverride: 50,
      },
      {
        upgrade_id: 'riptide',
        name: 'Riptide',
        description: 'Hits & slows 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'data_buffer',
    name: 'Data Buffer',
    type: 'FLO',
    category: 'protective',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'def_boost_massive', value: 100, duration: 1, target: 'self'},
    ],
    summary: '+100% DEF massive guard (1t).',
    upgrade_paths: [
      {
        upgrade_id: 'extended_buffer',
        name: 'Extend Duration',
        description: 'Lasts 2 turns',
        durationDelta: 1,
      },
      {
        upgrade_id: 'iron_buffer',
        name: 'Iron Buffer',
        description: '+130% DEF guard',
        effectValueOverride: 130,
      },
      {
        upgrade_id: 'team_buffer',
        name: 'Team Buff',
        description: 'Guards self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'deep_current',
    name: 'Deep Current',
    type: 'FLO',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [{kind: 'hp_regen', value: 10, duration: 3, target: 'self'}],
    summary: '10% HP Regen/turn (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'flowing_tide',
        name: 'Extend Duration',
        description: '+1 turn Regen duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'rich_current',
        name: 'Rich Current',
        description: '15% HP Regen/turn',
        effectValueOverride: 15,
      },
      {
        upgrade_id: 'squad_current',
        name: 'Team Buff',
        description: 'Regen for all allies',
        targetsOverride: 'all_allies',
      },
    ],
  },
  {
    move_id: 'system_refresh',
    name: 'System Refresh',
    type: 'FLO',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [
      {kind: 'heal_pct', value: 30, target: 'self'},
      {kind: 'cleanse', value: 1, target: 'self'},
    ],
    summary: 'Heal 30% HP + Cleanse 1 (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'full_refresh',
        aspectKey: 'healing',
        name: 'Full Refresh',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 40,
      },
      {
        upgrade_id: 'quick_refresh',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'team_refresh',
        name: 'Team Heal',
        description: 'Heals self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },

  // ==========================================================================
  // 3. VOL (Volt)
  // ==========================================================================
  {
    move_id: 'arc_strike',
    name: 'Arc Strike',
    type: 'VOL',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'STR',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Volt strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES(
      'chain_lightning',
      'Chain Lightning',
    ),
  },
  {
    move_id: 'static_burst',
    name: 'Static Burst',
    type: 'VOL',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [{kind: 'stun_chance', value: 45, duration: 1, target: 'target'}],
    summary: '15 PWR + Stun check (SPD, 1t).',
    upgrade_paths: [
      {
        upgrade_id: 'high_voltage',
        name: 'High Voltage',
        description: '+20% Stun probability',
        stunBonusPct: 20,
      },
      {
        upgrade_id: 'jolt_power',
        name: 'Intensify',
        description: '+15 base power',
        powerDelta: 15,
      },
      {
        upgrade_id: 'arc_scatter',
        name: 'Arc Scatter',
        description: 'Zaps 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'circuit_breaker',
    name: 'Circuit Breaker',
    type: 'VOL',
    category: 'protective',
    priority: true,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [{kind: 'invulnerable', value: 100, duration: 1, target: 'self'}],
    summary: 'Priority: Invulnerable (1t).',
    upgrade_paths: [
      {
        upgrade_id: 'capacitor_heal',
        name: 'Capacitor Mend',
        description: 'Also heals 15% Max HP',
        extraEffects: [{kind: 'heal_pct', value: 15, target: 'self'}],
      },
      {
        upgrade_id: 'surge_guard',
        name: 'Surge Guard',
        description: 'Also grants +35% SPD (2t)',
        extraEffects: [
          {kind: 'spd_boost', value: 35, duration: 2, target: 'self'},
        ],
      },
      {
        upgrade_id: 'squad_breaker',
        name: 'Team Shield',
        description: 'Protects self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'overvolt',
    name: 'Overvolt',
    type: 'VOL',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'spd_boost', value: 50, duration: 3, target: 'self'},
      {kind: 'crit_boost', value: 20, duration: 3, target: 'self'},
    ],
    summary: '+50% SPD & +20% Crit (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'sustained_volt',
        name: 'Extend Duration',
        description: '+1 turn buff duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'hyper_crit',
        name: 'Hyper Crit',
        description: '+35% Crit chance',
        extraEffects: [
          {kind: 'crit_boost', value: 35, duration: 3, target: 'self'},
        ],
      },
      {
        upgrade_id: 'team_overvolt',
        name: 'Team Buff',
        description: 'Buffs self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'short_circuit',
    name: 'Recharge Pulse',
    type: 'VOL',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [{kind: 'heal_pct', value: 32, target: 'self'}],
    summary: 'Heal 32% Max HP (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'surge_mend',
        aspectKey: 'healing',
        name: 'Surge Mend',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 42,
      },
      {
        upgrade_id: 'fast_recharge',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'team_recharge',
        name: 'Team Heal',
        description: 'Heals self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },

  // ==========================================================================
  // 4. BIO (Bio)
  // ==========================================================================
  {
    move_id: 'viral_spore',
    name: 'Viral Spore',
    type: 'BIO',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'STR',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Bio strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES('spore_cloud', 'Spore Cloud'),
  },
  {
    move_id: 'poison_toxin',
    name: 'Poison Toxin',
    type: 'BIO',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [{kind: 'poison', value: 7, duration: 3, target: 'target'}],
    summary: '15 PWR + Poison (7%/t escalating, 3t).',
    upgrade_paths: [
      {
        upgrade_id: 'lingering_venom',
        name: 'Extend Duration',
        description: '+1 turn Poison duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'potent_toxin',
        name: 'Potent Toxin',
        description: '+3% Poison HP/turn per rank',
        effectValueOverride: 10,
      },
      {
        upgrade_id: 'toxic_mist',
        name: 'Toxic Mist',
        description: 'Poisons 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'fungal_growth',
    name: 'Fungal Growth',
    type: 'BIO',
    category: 'protective',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'heal_pct', value: 30, target: 'self'},
      {kind: 'dot_resist', value: 50, duration: 3, target: 'self'},
    ],
    summary: 'Heal 30% + 50% DOT Resist (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'thick_mycelium',
        name: 'Thick Mycelium',
        description: 'Heals 45% Max HP',
        effectValueOverride: 45,
      },
      {
        upgrade_id: 'spore_immunity',
        name: 'Spore Immunity',
        description: '100% DOT Resistance',
        extraEffects: [
          {kind: 'dot_resist', value: 100, duration: 3, target: 'self'},
        ],
      },
      {
        upgrade_id: 'symbiotic_growth',
        name: 'Team Buff',
        description: 'Applies to self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'adaptation',
    name: 'Adaptation',
    type: 'BIO',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'hp_boost', value: 35, duration: 3, target: 'self'},
      {kind: 'status_resist', value: 50, duration: 3, target: 'self'},
    ],
    summary: '+35% HP & 50% Status Res (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'enduring_strain',
        name: 'Extend Duration',
        description: '+1 turn buff duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'apex_biology',
        name: 'Apex Biology',
        description: '+50% Max HP surge',
        effectValueOverride: 50,
      },
      {
        upgrade_id: 'herd_immunity',
        name: 'Team Buff',
        description: 'Buffs all allies',
        targetsOverride: 'all_allies',
      },
    ],
  },
  {
    move_id: 'spore_regeneration',
    name: 'Spore Regeneration',
    type: 'BIO',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [
      {kind: 'heal_pct', value: 26, target: 'self'},
      {kind: 'hp_regen', value: 6, duration: 2, target: 'self'},
    ],
    summary: 'Heal 26% HP + 6% Regen 2t (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'lush_regen',
        aspectKey: 'healing',
        name: 'Lush Bloom',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 36,
      },
      {
        upgrade_id: 'rapid_bloom',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'canopy_regen',
        name: 'Team Heal',
        description: 'Heals all allies',
        targetsOverride: 'all_allies',
      },
    ],
  },

  // ==========================================================================
  // 5. MIN (Mineral)
  // ==========================================================================
  {
    move_id: 'earthen_shard',
    name: 'Earthen Shard',
    type: 'MIN',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'STR',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Mineral strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES(
      'splinter_shard',
      'Splinter Shard',
    ),
  },
  {
    move_id: 'crushing_grip',
    name: 'Crushing Grip',
    type: 'MIN',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [{kind: 'def_down', value: 25, duration: 3, target: 'target'}],
    summary: '15 PWR + -25% DEF debuff (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'shatter_armor',
        name: 'Shatter Armor',
        description: '-40% enemy DEF',
        effectValueOverride: 40,
      },
      {
        upgrade_id: 'prolonged_grip',
        name: 'Extend Duration',
        description: '+1 turn debuff duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'tectonic_crush',
        name: 'Tectonic Crush',
        description: 'Hits & shreds 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'diamond_shield',
    name: 'Diamond Shield',
    type: 'MIN',
    category: 'protective',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [{kind: 'def_boost', value: 75, duration: 3, target: 'self'}],
    summary: '+75% DEF bastion (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'faceted_bastion',
        name: 'Faceted Bastion',
        description: '+100% DEF boost',
        effectValueOverride: 100,
      },
      {
        upgrade_id: 'enduring_diamond',
        name: 'Extend Duration',
        description: '+1 turn shield duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'prism_guard',
        name: 'Team Buff',
        description: 'Shields self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'fortify',
    name: 'Fortify',
    type: 'MIN',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'def_boost', value: 35, duration: 3, target: 'self'},
      {kind: 'spdef_boost', value: 35, duration: 3, target: 'self'},
    ],
    summary: '+35% DEF & +35% WIL (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'citadel_wall',
        name: 'Citadel Wall',
        description: '+50% DEF & WIL boost',
        effectValueOverride: 50,
      },
      {
        upgrade_id: 'sustained_fortify',
        name: 'Extend Duration',
        description: '+1 turn buff duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'squad_fortify',
        name: 'Team Buff',
        description: 'Fortifies all allies',
        targetsOverride: 'all_allies',
      },
    ],
  },
  {
    move_id: 'crystalize',
    name: 'Crystal Patch',
    type: 'MIN',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [{kind: 'heal_pct', value: 30, target: 'self'}],
    summary: 'Heal 30% Max HP (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'pure_crystal',
        aspectKey: 'healing',
        name: 'Pure Crystal',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 40,
      },
      {
        upgrade_id: 'quick_facet',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'shared_crystal',
        name: 'Team Heal',
        description: 'Heals self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },

  // ==========================================================================
  // 6. FAB (Fabricated)
  // ==========================================================================
  {
    move_id: 'machine_shot',
    name: 'Machine Shot',
    type: 'FAB',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'STR',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Fabricated strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES('burst_fire', 'Burst Fire'),
  },
  {
    move_id: 'system_glitch',
    name: 'System Glitch',
    type: 'FAB',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [{kind: 'atk_down', value: 22, duration: 3, target: 'target'}],
    summary: '15 PWR + Weaken (-22% STR/INT, 3t).',
    upgrade_paths: [
      {
        upgrade_id: 'deep_fault',
        name: 'Deep Fault',
        description: '-35% enemy STR & INT',
        effectValueOverride: 35,
      },
      {
        upgrade_id: 'persistent_glitch',
        name: 'Extend Duration',
        description: '+1 turn debuff duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'signal_jam',
        name: 'Signal Jam',
        description: 'Hits & weakens 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'aegis_protocol',
    name: 'Aegis Protocol',
    type: 'FAB',
    category: 'protective',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'flat_reduction', value: 28, duration: 3, target: 'self'},
    ],
    summary: 'Blocks ~28% dmg (2-4 flat, 3t).',
    upgrade_paths: [
      {
        upgrade_id: 'heavy_plating',
        name: 'Heavy Plating',
        description: 'Blocks ~36% dmg (3-6 flat)',
        effectValueOverride: 36,
      },
      {
        upgrade_id: 'extended_aegis',
        name: 'Extend Duration',
        description: '+1 turn reduction',
        durationDelta: 1,
      },
      {
        upgrade_id: 'squad_aegis',
        name: 'Team Buff',
        description: 'Protects self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'optimization',
    name: 'Optimization',
    type: 'FAB',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'all_stats_boost', value: 15, duration: 3, target: 'self'},
    ],
    summary: '+15% All Stats (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'over_optimized',
        name: 'Over-Optimized',
        description: '+25% All Stats boost',
        effectValueOverride: 25,
      },
      {
        upgrade_id: 'long_compile',
        name: 'Extend Duration',
        description: '+1 turn buff duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'network_sync',
        name: 'Team Buff',
        description: 'Optimizes all allies',
        targetsOverride: 'all_allies',
      },
    ],
  },
  {
    move_id: 're_assembly',
    name: 'Weld Repair',
    type: 'FAB',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [{kind: 'heal_pct', value: 30, target: 'self'}],
    summary: 'Heal 30% Max HP (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'full_rebuild',
        aspectKey: 'healing',
        name: 'Full Rebuild',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 40,
      },
      {
        upgrade_id: 'rapid_weld',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'field_repair',
        name: 'Team Heal',
        description: 'Heals self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },

  // ==========================================================================
  // 7. APP (Apparition)
  // ==========================================================================
  {
    move_id: 'ephemeral_hit',
    name: 'Ephemeral Hit',
    type: 'APP',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'STR',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Apparition strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES('phantom_twin', 'Phantom Twin'),
  },
  {
    move_id: 'incorporeal_touch',
    name: 'Incorporeal Touch',
    type: 'APP',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [{kind: 'phase_debuff', value: 25, duration: 2, target: 'target'}],
    summary: '15 PWR + Phase Debuff (2t).',
    upgrade_paths: [
      {
        upgrade_id: 'spectral_chill',
        name: 'Extend Duration',
        description: '+1 turn Phase Debuff',
        durationDelta: 1,
      },
      {
        upgrade_id: 'soul_drain',
        name: 'Soul Drain',
        description: 'Heals caster 15% Max HP',
        extraEffects: [{kind: 'heal_pct', value: 15, target: 'self'}],
      },
      {
        upgrade_id: 'haunt_pair',
        name: 'Haunt Pair',
        description: 'Hits & phases 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'phase_shift',
    name: 'Phase Shift',
    type: 'APP',
    category: 'protective',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'evasion_boost', value: 75, duration: 1, target: 'self'},
      {kind: 'untargetable', value: 1, duration: 1, target: 'self'},
    ],
    summary: '+75% Evasion & Untargetable 1t.',
    upgrade_paths: [
      {
        upgrade_id: 'extended_phase',
        name: 'Extend Duration',
        description: 'Lasts 2 turns',
        durationDelta: 1,
      },
      {
        upgrade_id: 'priority_shift',
        name: 'Priority Shift',
        description: 'Gains Priority speed',
        priorityOverride: true,
      },
      {
        upgrade_id: 'ghost_cloak',
        name: 'Team Buff',
        description: 'Phases self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'stealth_code',
    name: 'Stealth Code',
    type: 'APP',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'evasion_boost', value: 35, duration: 3, target: 'self'},
      {kind: 'first_strike', value: 20, duration: 3, target: 'self'},
    ],
    summary: '+35% Evasion & First Strike 3t.',
    upgrade_paths: [
      {
        upgrade_id: 'shadow_protocol',
        name: 'Shadow Protocol',
        description: '+50% Evasion boost',
        effectValueOverride: 50,
      },
      {
        upgrade_id: 'sustained_stealth',
        name: 'Extend Duration',
        description: '+1 turn Stealth duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'team_stealth',
        name: 'Team Buff',
        description: 'Buffs self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'soul_siphon',
    name: 'Cleanse Cache',
    type: 'APP',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [
      {kind: 'heal_pct', value: 30, target: 'self'},
      {kind: 'evasion_boost', value: 15, duration: 1, target: 'self'},
    ],
    summary: 'Heal 30% HP + 15% Evasion 1t (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'deep_siphon',
        aspectKey: 'healing',
        name: 'Deep Mend',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 40,
      },
      {
        upgrade_id: 'quick_siphon',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'shared_siphon',
        name: 'Team Heal',
        description: 'Heals self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },

  // ==========================================================================
  // 8. GLI (Glitch — normalized from JSON BUG)
  // ==========================================================================
  {
    move_id: 'code_splice',
    name: 'Code Splice',
    type: 'GLI',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'STR',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Glitch strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES('multi_splice', 'Multi-Splice'),
  },
  {
    move_id: 'error_injection',
    name: 'Error Injection',
    type: 'GLI',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [{kind: 'random_debuff', value: 1, duration: 3, target: 'target'}],
    summary: '15 PWR + Random Debuff (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'double_fault',
        name: 'Double Fault',
        description: 'Inflicts 2 random debuffs',
        doubleRandomDebuff: true,
      },
      {
        upgrade_id: 'extended_crash',
        name: 'Extend Duration',
        description: '+1 turn debuff duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'broadcast_error',
        name: 'Broadcast Error',
        description: 'Injects 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'hard_reset',
    name: 'Hard Reset',
    type: 'GLI',
    category: 'protective',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'cleanse_all', target: 'self'},
      {kind: 'debuff_immunity', value: 100, duration: 1, target: 'self'},
    ],
    summary: 'Cleanse All + Debuff Immune 1t.',
    upgrade_paths: [
      {
        upgrade_id: 'clean_reboot',
        name: 'Clean Reboot',
        description: 'Also heals 20% Max HP',
        extraEffects: [{kind: 'heal_pct', value: 20, target: 'self'}],
      },
      {
        upgrade_id: 'extended_immunity',
        name: 'Extend Duration',
        description: '2t Debuff Immunity',
        durationDelta: 1,
      },
      {
        upgrade_id: 'squad_reset',
        name: 'Team Cleanse',
        description: 'Resets all allies',
        targetsOverride: 'all_allies',
      },
    ],
  },
  {
    move_id: 'unique_loop',
    name: 'Unique Loop',
    type: 'GLI',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'crit_damage_boost', value: 50, duration: 3, target: 'self'},
      {kind: 'priority_boost', value: 15, duration: 3, target: 'self'},
    ],
    summary: '+50% Crit Dmg & Priority (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'infinite_loop',
        name: 'Extend Duration',
        description: '+1 turn buff duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'fatal_exception',
        name: 'Fatal Exception',
        description: '+80% Crit Damage boost',
        effectValueOverride: 80,
      },
      {
        upgrade_id: 'shared_loop',
        name: 'Team Buff',
        description: 'Buffs self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'patch_update',
    name: 'Rollback Stitch',
    type: 'GLI',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [
      {kind: 'heal_pct', value: 30, target: 'self'},
      {kind: 'cleanse', value: 1, target: 'self'},
    ],
    summary: 'Heal 30% HP + Cleanse 1 (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'major_patch',
        aspectKey: 'healing',
        name: 'Major Patch',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 40,
      },
      {
        upgrade_id: 'hotfix',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'rolling_update',
        name: 'Team Heal',
        description: 'Heals all allies',
        targetsOverride: 'all_allies',
      },
    ],
  },

  // ==========================================================================
  // 9. DAT (Data)
  // ==========================================================================
  {
    move_id: 'pure_logic',
    name: 'Pure Logic',
    type: 'DAT',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Data strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES(
      'parallel_thread',
      'Parallel Thread',
    ),
  },
  {
    move_id: 'entropy_field',
    name: 'Entropy Field',
    type: 'DAT',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [
      {kind: 'all_damage_reduction', value: 30, duration: 3, target: 'target'},
    ],
    summary: '15 PWR + -30% Enemy Dmg (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'deep_entropy',
        name: 'Deep Entropy',
        description: '-45% enemy damage output',
        effectValueOverride: 45,
      },
      {
        upgrade_id: 'sustained_field',
        name: 'Extend Duration',
        description: '+1 turn field duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'wide_entropy',
        name: 'Wide Entropy',
        description: 'Weakens 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'encryption',
    name: 'Encryption',
    type: 'DAT',
    category: 'protective',
    priority: false,
    base_power: 0,
    scales_with: 'INT',
    targets: 'self',
    effects: [
      {kind: 'absorb_shield', value: 75, duration: 3, stat: 'INT', target: 'self'},
    ],
    summary: 'Absorb Shield (75% INT, 3t).',
    upgrade_paths: [
      {
        upgrade_id: 'cipher_256',
        name: '256-Bit Cipher',
        description: 'Shield scales to 110% INT',
        effectValueOverride: 110,
      },
      {
        upgrade_id: 'extended_key',
        name: 'Extend Duration',
        description: '+1 turn shield duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'squad_encryption',
        name: 'Team Shield',
        description: 'Shields self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'data_stream',
    name: 'Data Stream',
    type: 'DAT',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [{kind: 'int_boost', value: 50, duration: 3, target: 'self'}],
    summary: '+50% INT boost (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'broadband',
        name: 'Broadband',
        description: '+70% INT boost',
        effectValueOverride: 70,
      },
      {
        upgrade_id: 'sustained_stream',
        name: 'Extend Duration',
        description: '+1 turn buff duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'shared_stream',
        name: 'Team Buff',
        description: 'Buffs self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'backup_restore',
    name: 'Restore Backup',
    type: 'DAT',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [{kind: 'heal_pct', value: 30, target: 'self'}],
    summary: 'Heal 30% Max HP (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'full_snapshot',
        aspectKey: 'healing',
        name: 'Full Snapshot',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 40,
      },
      {
        upgrade_id: 'verified_backup',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'cloud_restore',
        name: 'Team Heal',
        description: 'Restores self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },

  // ==========================================================================
  // 10. OCC (Occult)
  // ==========================================================================
  {
    move_id: 'chaos_bolt',
    name: 'Chaos Bolt',
    type: 'OCC',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Occult strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES('split_bolt', 'Split Bolt'),
  },
  {
    move_id: 'maddening_whisper',
    name: 'Maddening Whisper',
    type: 'OCC',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [
      {kind: 'confuse', value: 35, duration: 2, target: 'target'},
      {kind: 'wil_down', value: 25, duration: 2, target: 'target'},
    ],
    summary: '15 PWR + Confuse (35%) & -25% WIL (2t).',
    upgrade_paths: [
      {
        upgrade_id: 'deep_madness',
        name: 'Deep Madness',
        description: '50% self-hit Confuse chance',
        effectValueOverride: 50,
      },
      {
        upgrade_id: 'echoing_whisper',
        name: 'Extend Duration',
        description: '+1 turn Confuse duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'mass_hysteria',
        name: 'Mass Hysteria',
        description: 'Confuses 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'veil_of_chaos',
    name: 'Veil of Chaos',
    type: 'OCC',
    category: 'protective',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'all_allies',
    effects: [{kind: 'evasion_boost', value: 40, duration: 2, target: 'self'}],
    summary: 'All Allies: +40% Evasion (2t).',
    upgrade_paths: [
      {
        upgrade_id: 'thick_veil',
        name: 'Thick Veil',
        description: '+55% Evasion for squad',
        effectValueOverride: 55,
      },
      {
        upgrade_id: 'lingering_veil',
        name: 'Extend Duration',
        description: '+1 turn Veil duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'chaos_guard',
        name: 'Chaos Guard',
        description: 'Also +15% All Resist (2t)',
        extraEffects: [
          {kind: 'all_resist_boost', value: 15, duration: 2, target: 'self'},
        ],
      },
    ],
  },
  {
    move_id: 'aether_surge',
    name: 'Aether Surge',
    type: 'OCC',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'int_boost', value: 50, duration: 3, target: 'self'},
      {kind: 'dot_duration_boost', value: 1, duration: 3, target: 'self'},
    ],
    summary: '+50% INT & +1t DOT dur (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'abyssal_surge',
        name: 'Abyssal Surge',
        description: '+70% INT boost',
        effectValueOverride: 70,
      },
      {
        upgrade_id: 'extended_surge',
        name: 'Extend Duration',
        description: '+1 turn Surge duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'shared_aether',
        name: 'Team Buff',
        description: 'Buffs self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'eldritch_pact',
    name: 'Soul Siphon Mend',
    type: 'OCC',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [{kind: 'heal_pct', value: 32, target: 'self'}],
    summary: 'Heal 32% Max HP (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'greater_pact',
        aspectKey: 'healing',
        name: 'Greater Mend',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 42,
      },
      {
        upgrade_id: 'bloodless_pact',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'dark_covenant',
        name: 'Team Heal',
        description: 'Heals self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },

  // ==========================================================================
  // 11. WRD (Ward — normalized from JSON FIR)
  // ==========================================================================
  {
    move_id: 'sentinel_barrage',
    name: 'Sentinel Barrage',
    type: 'WRD',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'STR',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Ward strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES(
      'suppressive_fire',
      'Suppressive Fire',
    ),
  },
  {
    move_id: 'quarantine_lock',
    name: 'Quarantine Lock',
    type: 'WRD',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [{kind: 'trap', value: 1, duration: 3, target: 'target'}],
    summary: '15 PWR + Trap root (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'iron_lock',
        name: 'Extend Duration',
        description: '+1 turn Trap duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'firewall_burn',
        name: 'Firewall Burn',
        description: 'Also inflicts Burn (6%/t, 2t)',
        extraEffects: [
          {kind: 'burn', value: 6, duration: 2, target: 'target'},
        ],
      },
      {
        upgrade_id: 'area_quarantine',
        name: 'Area Quarantine',
        description: 'Traps 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'immovable_barrier',
    name: 'Immovable Barrier',
    type: 'WRD',
    category: 'protective',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [{kind: 'all_resist', value: 75, duration: 1, target: 'self'}],
    summary: '75% All Damage Resist (1t).',
    upgrade_paths: [
      {
        upgrade_id: 'extended_barrier',
        name: 'Extend Duration',
        description: 'Lasts 2 turns',
        durationDelta: 1,
      },
      {
        upgrade_id: 'priority_guard',
        name: 'Priority Guard',
        description: 'Gains Priority speed',
        priorityOverride: true,
      },
      {
        upgrade_id: 'bastion_wall',
        name: 'Team Buff',
        description: 'Shields self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'order_decree',
    name: 'Order Decree',
    type: 'WRD',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'all_resist_boost', value: 25, duration: 3, target: 'self'},
      {kind: 'hp_boost', value: 35, duration: 3, target: 'self'},
    ],
    summary: '25% DR & +35% HP (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'supreme_decree',
        name: 'Supreme Decree',
        description: '35% All Damage Resist',
        effectValueOverride: 35,
      },
      {
        upgrade_id: 'sustained_order',
        name: 'Extend Duration',
        description: '+1 turn buff duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'squad_decree',
        name: 'Team Buff',
        description: 'Buffs all allies',
        targetsOverride: 'all_allies',
      },
    ],
  },
  {
    move_id: 'integrity_check',
    name: 'Ward Recovery',
    type: 'WRD',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [
      {kind: 'heal_pct', value: 30, target: 'self'},
      {kind: 'shield_strengthen', value: 25, duration: 2, target: 'self'},
    ],
    summary: 'Heal 30% HP + +25% Shield Str (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'deep_audit',
        aspectKey: 'healing',
        name: 'Deep Recovery',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 40,
      },
      {
        upgrade_id: 'reinforce_shield',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'squad_audit',
        name: 'Team Heal',
        description: 'Heals self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },

  // ==========================================================================
  // 12. ORI (Origin — Final Boss & future use)
  // ==========================================================================
  {
    move_id: 'primal_law',
    name: 'Primal Law',
    type: 'ORI',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Origin strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES('dual_decree', 'Dual Decree'),
  },
  {
    move_id: 'code_bind',
    name: 'Code Bind',
    type: 'ORI',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [
      {kind: 'trap', value: 1, duration: 2, target: 'target'},
      {kind: 'def_down', value: 25, duration: 2, target: 'target'},
    ],
    summary: '15 PWR + Trap & -25% DEF 2t.',
    upgrade_paths: [
      {
        upgrade_id: 'eternal_bind',
        name: 'Extend Duration',
        description: '+1 turn Bind duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'unravel',
        name: 'Unravel',
        description: '-40% enemy DEF',
        effectValueOverride: 40,
      },
      {
        upgrade_id: 'wide_bind',
        name: 'Wide Bind',
        description: 'Binds 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'sanctuary',
    name: 'Sanctuary',
    type: 'ORI',
    category: 'protective',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'all_allies',
    effects: [
      {kind: 'all_resist', value: 50, duration: 2, target: 'self'},
      {kind: 'status_immunity', value: 100, duration: 2, target: 'self'},
    ],
    summary: '50% DR & Status Immune (2t).',
    upgrade_paths: [
      {
        upgrade_id: 'hallowed_ground',
        name: 'Extend Duration',
        description: '+1 turn Sanctuary',
        durationDelta: 1,
      },
      {
        upgrade_id: 'radiant_ward',
        name: 'Radiant Ward',
        description: '65% All Damage Resist',
        effectValueOverride: 65,
      },
      {
        upgrade_id: 'sanctuary_mend',
        name: 'Sanctuary Mend',
        description: 'Also heals 20% Max HP',
        extraEffects: [{kind: 'heal_pct', value: 20, target: 'self'}],
      },
    ],
  },
  {
    move_id: 'true_form',
    name: 'True Form',
    type: 'ORI',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'all_stats_boost', value: 25, duration: 3, target: 'self'},
    ],
    summary: '+25% All Stats (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'ascendant_form',
        name: 'Ascendant Form',
        description: '+35% All Stats',
        effectValueOverride: 35,
      },
      {
        upgrade_id: 'sustained_form',
        name: 'Extend Duration',
        description: '+1 turn buff duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'shared_origin',
        name: 'Team Buff',
        description: 'Buffs self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'primordial_mending',
    name: 'Primordial Mending',
    type: 'ORI',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [
      {kind: 'heal_pct', value: 34, target: 'self'},
      {kind: 'cleanse_all', target: 'self'},
    ],
    summary: 'Heal 34% HP + Cleanse All (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'genesis_mend',
        aspectKey: 'healing',
        name: 'Genesis Mend',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 44,
      },
      {
        upgrade_id: 'vitality_aura',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'squad_mending',
        name: 'Team Heal',
        description: 'Heals all allies',
        targetsOverride: 'all_allies',
      },
    ],
  },

  // ==========================================================================
  // 13. VIR (Virus — stored in pool for completeness)
  // ==========================================================================
  {
    move_id: 'infect',
    name: 'Infect',
    type: 'VIR',
    category: 'basic_attack',
    priority: false,
    base_power: 50,
    scales_with: 'STR',
    targets: 'single_enemy',
    effects: [],
    summary: '50 PWR Virus strike (higher STR/INT).',
    upgrade_paths: STANDARD_ATTACK_UPGRADES(
      'contagion_strike',
      'Contagion Strike',
    ),
  },
  {
    move_id: 'decay',
    name: 'Decay',
    type: 'VIR',
    category: 'dot_debuff',
    priority: false,
    base_power: 15,
    scales_with: 'INT',
    targets: 'single_enemy',
    effects: [{kind: 'corruption', value: 8, duration: 3, target: 'target'}],
    summary: '15 PWR + Corruption (8%/t & -12% DEF/WIL, 3t).',
    upgrade_paths: [
      {
        upgrade_id: 'virulent_decay',
        name: 'Virulent Decay',
        description: '+3% Corruption HP/turn per rank',
        effectValueOverride: 11,
      },
      {
        upgrade_id: 'lingering_rot',
        name: 'Extend Duration',
        description: '+1 turn Corruption',
        durationDelta: 1,
      },
      {
        upgrade_id: 'outbreak',
        name: 'Outbreak',
        description: 'Corrupts 2 enemies',
        targetsOverride: 'double_enemy',
        splitDamageMult: 0.85,
      },
    ],
  },
  {
    move_id: 'adaptive_shell',
    name: 'Adaptive Shell',
    type: 'VIR',
    category: 'protective',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'adaptive_resist', value: 50, duration: 3, target: 'self'},
    ],
    summary: '50% DR vs last hit type (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'hardened_shell',
        name: 'Hardened Shell',
        description: '70% Adaptive Resist',
        effectValueOverride: 70,
      },
      {
        upgrade_id: 'extended_shell',
        name: 'Extend Duration',
        description: '+1 turn duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'swarm_shell',
        name: 'Team Buff',
        description: 'Applies to self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
  {
    move_id: 'propagation',
    name: 'Propagation',
    type: 'VIR',
    category: 'buff',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    effects: [
      {kind: 'atk_boost', value: 40, duration: 3, target: 'self'},
      {kind: 'spd_boost', value: 40, duration: 3, target: 'self'},
    ],
    summary: '+40% STR & +40% SPD (3t).',
    upgrade_paths: [
      {
        upgrade_id: 'rapid_spread',
        name: 'Rapid Spread',
        description: '+55% STR & SPD',
        effectValueOverride: 55,
      },
      {
        upgrade_id: 'sustained_strain',
        name: 'Extend Duration',
        description: '+1 turn duration',
        durationDelta: 1,
      },
      {
        upgrade_id: 'swarm_surge',
        name: 'Team Buff',
        description: 'Buffs all allies',
        targetsOverride: 'all_allies',
      },
    ],
  },
  {
    move_id: 'cellular_feast',
    name: 'Parasitic Patch',
    type: 'VIR',
    category: 'restorative',
    priority: false,
    base_power: 0,
    scales_with: 'NONE',
    targets: 'self',
    cooldown: PLAYER_HEAL_SKILL_COOLDOWN,
    effects: [{kind: 'heal_pct', value: 32, target: 'self'}],
    summary: 'Heal 32% Max HP (1T CD · Foe 4T CD).',
    upgrade_paths: [
      {
        upgrade_id: 'ravenous_feast',
        aspectKey: 'healing',
        name: 'Ravenous Patch',
        description: '+10% Max HP healed per rank',
        effect: 'healing_bonus',
        effectValueOverride: 42,
      },
      {
        upgrade_id: 'extended_feast',
        aspectKey: 'healing_surge',
        name: 'Increase Heal Amount',
        description: '+15% Max HP healed per rank',
        effect: 'healing_bonus',
        healingDelta: 15,
      },
      {
        upgrade_id: 'pack_feast',
        name: 'Team Heal',
        description: 'Heals self & followers',
        targetsOverride: 'self_and_ally',
      },
    ],
  },
];

export const MOVE_BY_ID: Record<string, MoveDefinition> = {
  [NEUTRAL_BASIC_STRIKE_ID]: NEUTRAL_BASIC_STRIKE,
  ...Object.fromEntries(MOVE_POOL.map((m) => [m.move_id, m])),
};

export function getMove(moveId: string): MoveDefinition {
  return MOVE_BY_ID[moveId] ?? NEUTRAL_BASIC_STRIKE;
}

export function getMoveTypeDisplayCode(type: MoveElementType): string {
  return type === 'NEUTRAL' ? 'NEU' : type;
}

export function isMoveUpgradeable(move: MoveDefinition): boolean {
  return (
    move.move_id !== NEUTRAL_BASIC_STRIKE_ID &&
    move.type !== 'NEUTRAL' &&
    move.upgradeable !== false &&
    move.upgrade_paths.length > 0
  );
}

export function sanitizeMoveUpgrades(
  moveUpgrades: MoveUpgradeMap | undefined,
): MoveUpgradeMap {
  if (!moveUpgrades || typeof moveUpgrades !== 'object') return {};
  const cleaned: MoveUpgradeMap = {};
  for (const [moveId, rec] of Object.entries(moveUpgrades)) {
    if (moveId === NEUTRAL_BASIC_STRIKE_ID) continue;
    const mv = MOVE_BY_ID[moveId];
    if (!mv || !isMoveUpgradeable(mv) || !rec || typeof rec !== 'object') {
      continue;
    }
    const cleanRec: Record<string, number> = {};
    for (const [aspectKey, count] of Object.entries(rec)) {
      if (typeof count === 'number' && Number.isFinite(count) && count > 0) {
        cleanRec[aspectKey] = Math.floor(count);
      }
    }
    if (Object.keys(cleanRec).length > 0) {
      cleaned[moveId] = cleanRec;
    }
  }
  return cleaned;
}

export function getMoveUpgrade(
  move: MoveDefinition,
  upgradeId: string | null | undefined,
): MoveUpgradePath | null {
  if (!upgradeId || !isMoveUpgradeable(move)) return null;
  return (
    move.upgrade_paths.find(
      (u) =>
        u.upgrade_id === upgradeId ||
        getUpgradeAspectKey(move, u) === upgradeId,
    ) ?? null
  );
}

/**
 * Resolves the canonical aspect key for any MoveUpgradePath across all 66 moves.
 */
export function getUpgradeAspectKey(
  move: MoveDefinition,
  path: MoveUpgradePath,
): string {
  if (path.aspectKey) return path.aspectKey;
  if (path.targetsOverride) return 'target_count';
  if (path.powerDelta) return 'damage';
  if (path.critBonusPct) return 'crit';
  if (path.durationDelta) return 'duration';
  if (path.cooldownDelta) return 'cooldown';
  if (
    move.category === 'restorative' &&
    (path.effectValueOverride !== undefined ||
      path.extraEffects?.some((e) => e.kind === 'heal_pct'))
  ) {
    return 'healing';
  }
  if (path.stunBonusPct !== undefined || path.statusChanceBonusPct !== undefined) {
    return 'status_chance';
  }
  if (path.effectValueOverride !== undefined) {
    return 'magnitude';
  }
  return path.upgrade_id;
}

/**
 * Returns max stack limit for an upgrade path (`1` for target_count / one-time perks,
 * `null` for infinitely stackable aspects like damage, crit, duration, healing, magnitude).
 */
export function getUpgradeMaxStacks(path: MoveUpgradePath): number | null {
  if (path.max_upgrades !== undefined) return path.max_upgrades;
  if (
    path.targetsOverride !== undefined ||
    path.priorityOverride ||
    path.removeSelfDebuff ||
    path.doubleRandomDebuff ||
    (path.extraEffects && path.extraEffects.length > 0)
  ) {
    return 1;
  }
  return null;
}

export function getUpgradeStackCount(
  moveUpgrades: MoveUpgradeMap | undefined,
  move: MoveDefinition,
  path: MoveUpgradePath,
): number {
  const rec = moveUpgrades?.[move.move_id];
  if (!rec) return 0;
  const aspect = getUpgradeAspectKey(move, path);
  if (aspect === path.upgrade_id) {
    return Math.max(0, rec[aspect] ?? 0);
  }
  return Math.max(0, (rec[aspect] ?? 0) + (rec[path.upgrade_id] ?? 0));
}

export function canUpgradeMovePath(
  moveUpgrades: MoveUpgradeMap | undefined,
  move: MoveDefinition,
  path: MoveUpgradePath,
): boolean {
  if (!isMoveUpgradeable(move)) return false;
  const max = getUpgradeMaxStacks(path);
  if (max === null) return true;
  return getUpgradeStackCount(moveUpgrades, move, path) < max;
}

export function incrementMoveUpgrade(
  moveUpgrades: MoveUpgradeMap,
  move: MoveDefinition,
  path: MoveUpgradePath,
): number {
  if (!isMoveUpgradeable(move)) return 0;
  const aspect = getUpgradeAspectKey(move, path);
  if (!moveUpgrades[move.move_id]) {
    moveUpgrades[move.move_id] = {};
  }
  const cur = getUpgradeStackCount(moveUpgrades, move, path);
  const max = getUpgradeMaxStacks(path);
  const next = max !== null ? Math.min(max, cur + 1) : cur + 1;
  // Normalize under canonical aspect key
  if (aspect !== path.upgrade_id && moveUpgrades[move.move_id][path.upgrade_id]) {
    delete moveUpgrades[move.move_id][path.upgrade_id];
  }
  moveUpgrades[move.move_id][aspect] = next;
  return next;
}

export function getMoveTotalUpgradeRank(
  moveUpgrades: MoveUpgradeMap | undefined,
  moveId: string,
): number {
  if (moveId === NEUTRAL_BASIC_STRIKE_ID) return 0;
  const mv = MOVE_BY_ID[moveId];
  if (mv && !isMoveUpgradeable(mv)) return 0;
  const rec = moveUpgrades?.[moveId];
  if (!rec) return 0;
  let sum = 0;
  for (const val of Object.values(rec)) {
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) sum += val;
  }
  return sum;
}

export function getShortUpgradeTag(
  move: MoveDefinition,
  path: MoveUpgradePath,
): string {
  if (path.powerDelta) return `+${path.powerDelta} PWR`;
  if (path.critBonusPct) return `+${path.critBonusPct}% CRIT`;
  if (path.targetsOverride === 'double_enemy') return 'Hit 2 Foes';
  if (
    path.targetsOverride === 'self_and_ally' ||
    path.targetsOverride === 'all_allies'
  ) {
    return 'Squad Wide';
  }
  if (path.durationDelta) return `+${path.durationDelta}t Dur`;
  if (path.healingDelta) return `+${path.healingDelta}% Heal`;
  if (path.cooldownDelta) return `${path.cooldownDelta}t CD`;
  if (path.stunBonusPct) return `+${path.stunBonusPct}% Stun`;
  if (path.statusChanceBonusPct) return `+${path.statusChanceBonusPct}% Proc`;
  if (path.removeSelfDebuff) return 'No Penalty';
  if (path.priorityOverride) return 'Priority';
  if (path.doubleRandomDebuff) return '2x Debuffs';
  if (path.effectValueOverride !== undefined) {
    if (move.category === 'restorative') return '+10% Heal';
    const firstEff =
      move.effects.find((e) => e.kind !== 'trap') ?? move.effects[0];
    if (
      firstEff &&
      (firstEff.kind === 'burn' ||
        firstEff.kind === 'poison' ||
        firstEff.kind === 'corruption')
    ) {
      return '+3% DOT';
    }
    return '+10% Effect';
  }
  return path.name;
}

export interface StackedMoveModifiers {
  totalRanks: number;
  powerDelta: number;
  critBonusPct: number;
  targetsOverride?: MoveTargetType;
  splitDamageMult?: number;
  durationDelta: number;
  cooldownReduction: number;
  healingBonusPct: number;
  statusMagnitudeBonus: number;
  stunBonusPct: number;
  priorityOverride: boolean;
  removeSelfDebuff: boolean;
  doubleRandomDebuff: boolean;
  extraEffects: MoveEffectSpec[];
  breakdownTags: string[];
}

/**
 * Aggregates all stacked roguelite upgrades for `move` (from `moveUpgrades` plus any
 * unmigrated single `slotUpgradeId` fallback) into active combat modifiers & UI breakdown tags.
 */
export function computeStackedMoveModifiers(
  move: MoveDefinition,
  moveUpgrades: MoveUpgradeMap | undefined,
  slotUpgradeId?: string | null,
): StackedMoveModifiers {
  let totalRanks = 0;
  let powerDelta = 0;
  let critBonusPct = 0;
  let targetsOverride: MoveTargetType | undefined;
  let splitDamageMult: number | undefined;
  let durationDelta = 0;
  let cooldownReduction = 0;
  let healingBonusPct = 0;
  let statusMagnitudeBonus = 0;
  let stunBonusPct = 0;
  let priorityOverride = false;
  let removeSelfDebuff = false;
  let doubleRandomDebuff = false;
  const extraEffects: MoveEffectSpec[] = [];
  const breakdownTags: string[] = [];

  if (!isMoveUpgradeable(move)) {
    return {
      totalRanks: 0,
      powerDelta: 0,
      critBonusPct: 0,
      targetsOverride: undefined,
      splitDamageMult: undefined,
      durationDelta: 0,
      cooldownReduction: 0,
      healingBonusPct: 0,
      statusMagnitudeBonus: 0,
      stunBonusPct: 0,
      priorityOverride: false,
      removeSelfDebuff: false,
      doubleRandomDebuff: false,
      extraEffects: [],
      breakdownTags: [],
    };
  }

  for (const path of move.upgrade_paths) {
    let stacks = getUpgradeStackCount(moveUpgrades, move, path);
    // Fallback if a legacy slotUpgradeId is present but not yet recorded in moveUpgrades
    if (
      stacks === 0 &&
      slotUpgradeId &&
      (path.upgrade_id === slotUpgradeId ||
        getUpgradeAspectKey(move, path) === slotUpgradeId)
    ) {
      stacks = 1;
    }
    if (stacks <= 0) continue;

    totalRanks += stacks;

    if (path.powerDelta) {
      const add = path.powerDelta * stacks;
      powerDelta += add;
      breakdownTags.push(`+${add} PWR`);
    } else if (path.critBonusPct) {
      const add = path.critBonusPct * stacks;
      critBonusPct += add;
      breakdownTags.push(`+${add}% CRIT`);
    } else if (path.targetsOverride) {
      targetsOverride = path.targetsOverride;
      splitDamageMult = path.splitDamageMult ?? 0.7;
      breakdownTags.push(
        path.targetsOverride === 'double_enemy' ? '2 TARGETS' : 'SQUAD',
      );
    } else if (path.durationDelta) {
      const add = path.durationDelta * stacks;
      durationDelta += add;
      breakdownTags.push(`+${add}t DUR`);
    } else if (path.healingDelta) {
      const add = path.healingDelta * stacks;
      healingBonusPct += add;
      breakdownTags.push(`+${add}% HEAL`);
    } else if (path.cooldownDelta) {
      const maxEffectiveRed = Math.max(
        0,
        (move.cooldown ?? 0) - MIN_HEAL_SKILL_COOLDOWN,
      );
      const rawRed = Math.abs(path.cooldownDelta) * stacks;
      const red =
        maxEffectiveRed > 0 ? Math.min(rawRed, maxEffectiveRed) : rawRed;
      cooldownReduction += red;
      if (red > 0) breakdownTags.push(`-${red}t CD`);
    } else if (path.stunBonusPct || path.statusChanceBonusPct) {
      const add = (path.stunBonusPct ?? path.statusChanceBonusPct ?? 0) * stacks;
      stunBonusPct += add;
      breakdownTags.push(`+${add}% ${path.stunBonusPct ? 'STUN' : 'PROC'}`);
    } else if (path.effectValueOverride !== undefined) {
      const firstEff =
        move.effects.find((e) => e.kind !== 'trap') ?? move.effects[0];
      const baseVal = firstEff?.value ?? 0;
      const firstStep = Math.max(3, path.effectValueOverride - baseVal);
      if (firstEff?.kind === 'hp_regen') {
        const add = 5 * stacks;
        healingBonusPct += add;
        breakdownTags.push(`+${add}% REGEN`);
      } else if (
        move.category === 'restorative' ||
        firstEff?.kind === 'heal_pct' ||
        firstEff?.kind === 'heal_stat' ||
        firstEff?.kind === 'restore_last_damage'
      ) {
        const step = firstEff?.kind === 'heal_stat' ? 15 : 10;
        const add = step * stacks;
        healingBonusPct += add;
        breakdownTags.push(`+${add}% HEAL`);
      } else if (
        firstEff &&
        (firstEff.kind === 'burn' ||
          firstEff.kind === 'poison' ||
          firstEff.kind === 'corruption')
      ) {
        const add = 3 * stacks;
        statusMagnitudeBonus += add;
        breakdownTags.push(`+${add}% DOT`);
      } else {
        const step = Math.min(20, Math.max(10, Math.round(firstStep)));
        const add = step * stacks;
        statusMagnitudeBonus += add;
        breakdownTags.push(`+${add}% EFF`);
      }
    } else if (path.removeSelfDebuff) {
      removeSelfDebuff = true;
      breakdownTags.push('NO PENALTY');
    } else if (path.priorityOverride) {
      priorityOverride = true;
      breakdownTags.push('PRIORITY');
    } else if (path.doubleRandomDebuff) {
      doubleRandomDebuff = true;
      breakdownTags.push('2x DEBUFF');
    } else if (path.extraEffects && path.extraEffects.length > 0) {
      extraEffects.push(...path.extraEffects);
      breakdownTags.push(path.name.toUpperCase());
    }
  }

  return {
    totalRanks,
    powerDelta,
    critBonusPct,
    targetsOverride,
    splitDamageMult,
    durationDelta,
    cooldownReduction,
    healingBonusPct,
    statusMagnitudeBonus,
    stunBonusPct,
    priorityOverride,
    removeSelfDebuff,
    doubleRandomDebuff,
    extraEffects,
    breakdownTags,
  };
}

/**
 * Returns the effective post-cast turn cooldown for `move`:
 * - Player & Party Ally Healing Skills: STRICTLY 1-turn cooldown (`PLAYER_HEAL_SKILL_COOLDOWN = 1`)
 *   so after casting Heal on Turn N it is blocked on Turn N+1 (`1T CD`) and ready again on Turn N+2.
 * - Wild Enemy, Mini-Boss & Floor 100 God Boss Healing Skills: STRICTLY 4 turns minimum
 *   (enemy skill upgrades can NEVER reduce enemy heal cooldown below ENEMY_HEAL_COOLDOWN = 4).
 */
export function getEffectiveMoveCooldown(
  move: MoveDefinition,
  moveUpgrades?: MoveUpgradeMap,
  slotUpgradeId?: string | null,
  isEnemy = false,
  affixCooldownTrim = 0,
): number {
  if (isHealMove(move)) {
    return isEnemy ? ENEMY_HEAL_COOLDOWN : PLAYER_HEAL_SKILL_COOLDOWN;
  }
  const baseCd = move.cooldown ?? 0;
  if (baseCd <= 0) return 0;
  const mods = computeStackedMoveModifiers(move, moveUpgrades, slotUpgradeId);
  const trim = Math.max(0, Math.floor(affixCooldownTrim || 0));
  return Math.max(1, baseCd - mods.cooldownReduction - trim);
}

/**
 * Picks a smart non-maxed upgrade for an autonomous party follower when leveling up.
 */
export function pickSmartFollowerUpgrade(
  equippedMoves: (EquippedMoveSlot | null)[],
  moveUpgrades: MoveUpgradeMap,
): {move: MoveDefinition; path: MoveUpgradePath} | null {
  const candidates: Array<{
    move: MoveDefinition;
    path: MoveUpgradePath;
    weight: number;
  }> = [];

  for (const slot of equippedMoves) {
    if (!slot) continue;
    const move = getMove(slot.moveId);
    if (!isMoveUpgradeable(move)) continue;
    for (const path of move.upgrade_paths) {
      if (!canUpgradeMovePath(moveUpgrades, move, path)) continue;
      const curStacks = getUpgradeStackCount(moveUpgrades, move, path);
      let weight = isMoveOffensive(move) ? 10 : 7;
      if (path.targetsOverride) weight += 6;
      if (path.powerDelta) weight += 5;
      if (path.critBonusPct) weight += 3;
      if (move.category === 'restorative') weight += 3;
      weight = Math.max(1, weight - curStacks * 2);
      candidates.push({move, path, weight});
    }
  }

  if (candidates.length === 0) return null;
  const totalWeight = candidates.reduce((acc, c) => acc + c.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const c of candidates) {
    roll -= c.weight;
    if (roll <= 0) return {move: c.move, path: c.path};
  }
  return {move: candidates[0].move, path: candidates[0].path};
}

const LEARN_SORT_ORDER: Record<MoveCategory, number> = {
  basic_attack: 0,
  dot_debuff: 1,
  restorative: 2,
  protective: 3,
  buff: 4,
};

/**
 * Returns every typed move from MOVE_POOL whose normalized type matches any type in `types`
 * (plus any off-type moves unlocked via L4 The Triple Gateway), sorted so typed attacks
 * (`basic_attack`, `dot_debuff`) appear prominently at the top!
 */
export function getLearnableMovesForTypes(
  types: AllElementType[],
  extraMoveIds?: string[],
): MoveDefinition[] {
  const allowed = new Set(types.map((t) => normalizeMoveType(t)));
  const extraSet = new Set(extraMoveIds ?? []);
  const primary = normalizeMoveType(types[0] ?? 'FLO');
  return MOVE_POOL.filter(
    (m) =>
      m.type !== 'NEUTRAL' &&
      (allowed.has(m.type as AllElementType) || extraSet.has(m.move_id)),
  ).sort((a, b) => {
    const catDiff = LEARN_SORT_ORDER[a.category] - LEARN_SORT_ORDER[b.category];
    if (catDiff !== 0) return catDiff;
    const aPrimary = a.type === primary ? 0 : 1;
    const bPrimary = b.type === primary ? 0 : 1;
    return aPrimary - bPrimary;
  });
}

export function isMoveOffensive(move: MoveDefinition): boolean {
  return move.category === 'basic_attack' || move.category === 'dot_debuff';
}

export function isBasicAttackMove(move: MoveDefinition): boolean {
  return move.category === 'basic_attack';
}

export function isNeutralBasicStrike(move: MoveDefinition): boolean {
  return move.move_id === NEUTRAL_BASIC_STRIKE_ID || move.type === 'NEUTRAL';
}

export function isHealMove(move: MoveDefinition): boolean {
  return move.category === 'restorative';
}

export function isSupportMove(move: MoveDefinition): boolean {
  return (
    move.category === 'protective' ||
    move.category === 'buff' ||
    move.category === 'restorative'
  );
}

/**
 * Returns valid moves for a specific slot (0..4):
 * - Slot 0 (Lv. 1): fixed as Neutral / Typeless Basic Strike
 * - Slot 1 (Lv. 1): strictly Healing Skills (`restorative`) matching typing(s)
 * - Slots 2, 3, 4 (Level-Up Drafts): any typed move from MOVE_POOL matching typing(s)
 *   (typed attacks, debuffs, shields/protective, buffs, and secondary heals)
 */
export function getLearnableMovesForSlot(
  types: AllElementType[],
  slotIndex: number,
  extraMoveIds?: string[],
  allowAnyInSlot2 = false,
): MoveDefinition[] {
  if (slotIndex === 0) return [NEUTRAL_BASIC_STRIKE];
  const all = getLearnableMovesForTypes(types, extraMoveIds);
  if (slotIndex === 1 && !allowAnyInSlot2) return all.filter(isHealMove);
  return all;
}

export function getDefaultBasicMove(_types?: AllElementType[]): MoveDefinition {
  return NEUTRAL_BASIC_STRIKE;
}

/**
 * Guarantees every PNGMon across all 13 types starts with a type-matched
 * Healing Skill (`category: 'restorative'`) in Slot 2 instead of a buff/shield.
 */
export function getDefaultHealMove(types: AllElementType[]): MoveDefinition {
  const primary = normalizeMoveType(types[0] ?? 'FLO');
  const primaryHeal = MOVE_POOL.find(
    (m) => m.type === primary && m.category === 'restorative',
  );
  if (primaryHeal) return primaryHeal;
  for (let i = 1; i < types.length; i++) {
    const sec = normalizeMoveType(types[i]);
    const secHeal = MOVE_POOL.find(
      (m) => m.type === sec && m.category === 'restorative',
    );
    if (secHeal) return secHeal;
  }
  return (
    MOVE_POOL.find((m) => m.move_id === 'system_refresh') ??
    MOVE_POOL.find((m) => m.category === 'restorative')!
  );
}

export function getDefaultSupportMove(
  types: AllElementType[],
  _role?: MonsterRole,
): MoveDefinition {
  return getDefaultHealMove(types);
}

/**
 * Picks the strongest next unlearned typing move for a level-up slot (2, 3, or 4):
 * - Slot 3 (idx 2, Lv. 3): prioritizes primary-type `basic_attack` (first typed attack!)
 * - Slot 4 (idx 3, Lv. 6): prioritizes newly gained secondary-type attack OR primary `dot_debuff`
 * - Slot 5 (idx 4, Lv. 9): prioritizes remaining typed attack / `dot_debuff` / support
 */
export function pickBestNextMoveForSlot(
  types: AllElementType[],
  role: MonsterRole,
  usedMoveIds: Set<string>,
  slotIndex: number,
): MoveDefinition | null {
  const primary = normalizeMoveType(types[0] ?? 'FLO');
  const secondary = types[1] ? normalizeMoveType(types[1]) : null;
  const learnable = getLearnableMovesForSlot(types, slotIndex).filter(
    (m) => !usedMoveIds.has(m.move_id),
  );
  if (learnable.length === 0) return null;

  if (slotIndex === 2) {
    return (
      learnable.find(
        (m) => m.type === primary && m.category === 'basic_attack',
      ) ??
      learnable.find((m) => m.category === 'basic_attack') ??
      learnable.find(
        (m) => m.type === primary && m.category === 'dot_debuff',
      ) ??
      learnable[0]
    );
  }

  // Slots 3 & 4 (Lv. 6 / Lv. 9): favor secondary-type attack coverage if evolved into dual-type,
  // otherwise grab primary dot_debuff / basic_attack / support in balanced order.
  if (secondary) {
    const secPool = learnable.filter((m) => m.type === secondary);
    if (secPool.length > 0) {
      if (role === 'brawler') {
        return (
          secPool.find(
            (m) => m.category === 'basic_attack' && m.scales_with === 'STR',
          ) ??
          secPool.find((m) => m.category === 'basic_attack') ??
          secPool.find((m) => m.category === 'buff') ??
          secPool.find((m) => m.category === 'protective') ??
          secPool.find((m) => m.category === 'dot_debuff') ??
          secPool.find((m) => m.category === 'restorative') ??
          secPool[0]
        );
      }
      return (
        secPool.find((m) => m.category === 'basic_attack') ??
        secPool.find((m) => m.category === 'dot_debuff') ??
        secPool.find((m) => m.category === 'restorative') ??
        secPool[0]
      );
    }
  }

  if (role === 'brawler') {
    const physicalStrike = learnable.find(
      (m) => m.category === 'basic_attack' && m.scales_with === 'STR',
    );
    if (physicalStrike) return physicalStrike;
  }

  const fallbackOrder: MoveCategory[] =
    role === 'tank'
      ? ['dot_debuff', 'basic_attack', 'restorative', 'buff', 'protective']
      : role === 'brawler'
        ? ['basic_attack', 'buff', 'protective', 'dot_debuff', 'restorative']
        : role === 'gc'
          ? ['basic_attack', 'dot_debuff', 'restorative', 'protective', 'buff']
          : ['dot_debuff', 'basic_attack', 'protective', 'buff', 'restorative'];
  for (const cat of fallbackOrder) {
    const found = learnable.find((m) => m.category === cat);
    if (found) return found;
  }
  return learnable[0];
}

export function extractMoveSlotIds(
  slots: (EquippedMoveSlot | null)[],
): (string | null)[] {
  return Array.from({length: MOVE_SLOT_COUNT}, (_, idx) => {
    const slot = slots[idx];
    return slot ? slot.moveId : null;
  });
}

export function getMoveCategoryLabel(category: MoveCategory): string {
  switch (category) {
    case 'basic_attack':
      return 'BASIC';
    case 'dot_debuff':
      return 'DEBUFF';
    case 'protective':
      return 'GUARD';
    case 'buff':
      return 'BUFF';
    case 'restorative':
      return 'HEAL';
  }
}

export function getMoveCategoryColor(category: MoveCategory): string {
  switch (category) {
    case 'basic_attack':
      return 'border-slate-400/80 text-white bg-slate-800/90';
    case 'dot_debuff':
      return 'border-fuchsia-400/80 text-fuchsia-200 bg-fuchsia-950/80';
    case 'protective':
      return 'border-sky-400/80 text-sky-200 bg-sky-950/80';
    case 'buff':
      return 'border-amber-400/80 text-amber-200 bg-amber-950/80';
    case 'restorative':
      return 'border-emerald-400/80 text-emerald-200 bg-emerald-950/80';
  }
}

/**
 * Builds the default 5-slot move loadout for a PNGMon at a given level:
 * - Slot 1 (Lv. 1): Neutral Basic Strike (typeless 1.0x, scales off max(STR, INT))
 * - Slot 2 (Lv. 1): Guaranteed Starting Heal Skill matching monster's typing (1T CD)
 * - Slots 3, 4, 5: Open at Lv. 1; populated on level-up drafts (attacks, debuffs, buffs, shields)
 *   when spawning battle-ready recruits or wild monsters at higher levels.
 */
export function getDefaultMoveLoadout(
  types: AllElementType[],
  role: MonsterRole,
  level = 1,
): (EquippedMoveSlot | null)[] {
  const basic = NEUTRAL_BASIC_STRIKE;
  const support = getDefaultHealMove(types);
  const used = new Set<string>([basic.move_id, support.move_id]);
  const result: (EquippedMoveSlot | null)[] = [
    {moveId: basic.move_id, upgradeId: null, cooldown: 0},
    {moveId: support.move_id, upgradeId: null, cooldown: 0},
    null,
    null,
    null,
  ];

  const targetSlots = Math.min(
    MOVE_SLOT_COUNT,
    2 + Math.floor(Math.max(1, level) / 2),
  );
  for (let idx = 2; idx < targetSlots; idx++) {
    const next = pickBestNextMoveForSlot(types, role, used, idx);
    if (next) {
      used.add(next.move_id);
      result[idx] = {moveId: next.move_id, upgradeId: null, cooldown: 0};
    }
  }
  return result;
}

// ============================================================================
// STATUS EFFECTS ENGINE & STAT CALCULATION HELPERS
// ============================================================================

const NEGATIVE_STATUS_KINDS = new Set<StatusEffectKind>([
  'burn',
  'poison',
  'corruption',
  'slow',
  'def_down',
  'wil_down',
  'atk_down',
  'random_stat_down',
  'phase_debuff',
  'all_damage_reduction',
  'stun',
  'confuse',
  'trap',
]);

const CANONICAL_STATUS_KINDS = new Set<string>([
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

const STATUS_KIND_ALIASES: Record<string, StatusEffectKind> = {
  corrupt: 'corruption',
  corruption: 'corruption',
  defdown: 'def_down',
  def_down: 'def_down',
  armor_break: 'def_down',
  armorbreak: 'def_down',
  wildown: 'wil_down',
  wil_down: 'wil_down',
  mind_break: 'wil_down',
  mindbreak: 'wil_down',
  spdef_down: 'wil_down',
  spdefdown: 'wil_down',
  atkdown: 'atk_down',
  atk_down: 'atk_down',
  weaken: 'atk_down',
  spd_down: 'slow',
  spddown: 'slow',
  slow: 'slow',
  burned: 'burn',
  poisoned: 'poison',
  stunned: 'stun',
};

/**
 * Normalizes any status/debuff ID or legacy alias into a canonical `StatusEffectKind`
 * so string mismatches (e.g. 'corrupt' vs 'corruption', 'defDown' vs 'def_down') never occur.
 */
export function normalizeStatusKind(raw: string): StatusEffectKind | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (CANONICAL_STATUS_KINDS.has(trimmed)) return trimmed as StatusEffectKind;
  const lower = trimmed.toLowerCase();
  if (CANONICAL_STATUS_KINDS.has(lower)) return lower as StatusEffectKind;
  if (STATUS_KIND_ALIASES[lower]) return STATUS_KIND_ALIASES[lower];
  return null;
}

export function isNegativeStatus(kind: StatusEffectKind): boolean {
  const normalized = normalizeStatusKind(kind) ?? kind;
  return NEGATIVE_STATUS_KINDS.has(normalized);
}

export interface StatusPillDisplay {
  tag: string;
  turns: number;
  className: string;
  dotColor: string;
}

export function getStatusPillInfo(status: ActiveStatus): StatusPillDisplay {
  switch (status.kind) {
    case 'burn':
      return {
        tag: 'BRN',
        turns: status.turns,
        className: 'bg-orange-500/25 text-orange-300 border-orange-400/70',
        dotColor: '#fb923c',
      };
    case 'poison':
      return {
        tag: 'PSN',
        turns: status.turns,
        className: 'bg-lime-500/25 text-lime-300 border-lime-400/70',
        dotColor: '#a3e635',
      };
    case 'corruption':
      return {
        tag: 'COR',
        turns: status.turns,
        className: 'bg-fuchsia-600/30 text-fuchsia-200 border-fuchsia-400/70',
        dotColor: '#e879f9',
      };
    case 'hp_regen':
      return {
        tag: 'REG',
        turns: status.turns,
        className: 'bg-emerald-500/25 text-emerald-300 border-emerald-400/70',
        dotColor: '#34d399',
      };
    case 'atk_boost':
      return {
        tag: 'STR+',
        turns: status.turns,
        className: 'bg-orange-500/20 text-orange-200 border-orange-400/60',
        dotColor: '#fb923c',
      };
    case 'spatk_boost':
    case 'int_boost':
      return {
        tag: 'INT+',
        turns: status.turns,
        className: 'bg-sky-500/20 text-sky-200 border-sky-400/60',
        dotColor: '#38bdf8',
      };
    case 'def_boost':
    case 'def_boost_massive':
      return {
        tag: 'DEF+',
        turns: status.turns,
        className: 'bg-blue-500/25 text-blue-200 border-blue-400/70',
        dotColor: '#60a5fa',
      };
    case 'spdef_boost':
      return {
        tag: 'WIL+',
        turns: status.turns,
        className: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/70',
        dotColor: '#818cf8',
      };
    case 'spd_boost':
      return {
        tag: 'SPD+',
        turns: status.turns,
        className: 'bg-yellow-500/20 text-yellow-200 border-yellow-400/60',
        dotColor: '#facc15',
      };
    case 'all_stats_boost':
      return {
        tag: 'ALL+',
        turns: status.turns,
        className: 'bg-amber-500/25 text-amber-200 border-amber-400/70',
        dotColor: '#fbbf24',
      };
    case 'hp_boost':
      return {
        tag: 'HP+',
        turns: status.turns,
        className: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60',
        dotColor: '#10b981',
      };
    case 'slow':
      return {
        tag: 'SLW',
        turns: status.turns,
        className: 'bg-cyan-700/35 text-cyan-200 border-cyan-400/60',
        dotColor: '#22d3ee',
      };
    case 'def_down':
      return {
        tag: 'DEF-',
        turns: status.turns,
        className: 'bg-rose-600/25 text-rose-200 border-rose-400/70',
        dotColor: '#fb7185',
      };
    case 'wil_down':
      return {
        tag: 'WIL-',
        turns: status.turns,
        className: 'bg-indigo-600/30 text-indigo-200 border-indigo-400/70',
        dotColor: '#818cf8',
      };
    case 'atk_down':
      return {
        tag: 'ATK-',
        turns: status.turns,
        className: 'bg-rose-600/25 text-rose-200 border-rose-400/70',
        dotColor: '#f43f5e',
      };
    case 'random_stat_down':
      return {
        tag: `${status.subStat ?? 'ST'}-`,
        turns: status.turns,
        className: 'bg-rose-700/30 text-rose-200 border-rose-400/60',
        dotColor: '#f43f5e',
      };
    case 'phase_debuff':
      return {
        tag: 'PHS',
        turns: status.turns,
        className: 'bg-indigo-600/30 text-indigo-200 border-indigo-400/70',
        dotColor: '#a78bfa',
      };
    case 'all_damage_reduction':
      return {
        tag: 'DMG-',
        turns: status.turns,
        className: 'bg-sky-700/35 text-sky-200 border-sky-400/60',
        dotColor: '#38bdf8',
      };
    case 'invulnerable':
      return {
        tag: 'INV',
        turns: status.turns,
        className: 'bg-yellow-400/30 text-yellow-200 border-yellow-300',
        dotColor: '#fde047',
      };
    case 'heat_resist':
    case 'all_resist':
    case 'all_resist_boost':
    case 'adaptive_resist':
    case 'dot_resist':
    case 'flat_reduction':
      return {
        tag: 'RES',
        turns: status.turns,
        className: 'bg-blue-500/25 text-cyan-200 border-cyan-400/70',
        dotColor: '#38bdf8',
      };
    case 'absorb_shield':
      return {
        tag: 'SHD',
        turns: status.turns,
        className: 'bg-cyan-500/25 text-cyan-200 border-cyan-300',
        dotColor: '#22d3ee',
      };
    case 'shield_strengthen':
      return {
        tag: 'SHD+',
        turns: status.turns,
        className: 'bg-cyan-500/25 text-cyan-200 border-cyan-400/70',
        dotColor: '#67e8f9',
      };
    case 'evasion_boost':
    case 'untargetable':
      return {
        tag: 'EVA',
        turns: status.turns,
        className: 'bg-violet-500/25 text-violet-200 border-violet-400/70',
        dotColor: '#c084fc',
      };
    case 'stun':
      return {
        tag: 'STN',
        turns: status.turns,
        className: 'bg-yellow-500/30 text-yellow-200 border-yellow-400',
        dotColor: '#facc15',
      };
    case 'confuse':
      return {
        tag: 'CNF',
        turns: status.turns,
        className: 'bg-fuchsia-500/30 text-fuchsia-200 border-fuchsia-400',
        dotColor: '#e879f9',
      };
    case 'trap':
      return {
        tag: 'TRP',
        turns: status.turns,
        className: 'bg-amber-600/30 text-amber-200 border-amber-400',
        dotColor: '#f59e0b',
      };
    case 'debuff_immunity':
    case 'status_resist':
    case 'status_immunity':
      return {
        tag: 'IMM',
        turns: status.turns,
        className: 'bg-teal-500/25 text-teal-200 border-teal-400/70',
        dotColor: '#2dd4bf',
      };
    case 'crit_boost':
    case 'crit_damage_boost':
    case 'priority_boost':
    case 'first_strike':
      return {
        tag: 'CRT+',
        turns: status.turns,
        className: 'bg-amber-500/25 text-amber-200 border-amber-400/70',
        dotColor: '#facc15',
      };
    case 'dot_duration_boost':
      return {
        tag: 'DOT+',
        turns: status.turns,
        className: 'bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/70',
        dotColor: '#d946ef',
      };
    case 'thorns_mesh':
      return {
        tag: 'THRN',
        turns: status.turns,
        className: 'bg-emerald-600/30 text-emerald-200 border-emerald-400/75',
        dotColor: '#22c55e',
      };
  }
}

export function hasStatus(
  entity: CombatEntityLike,
  kind: StatusEffectKind,
): boolean {
  return entity.statuses.some((s) => s.kind === kind && s.turns > 0);
}

export function getStatusValue(
  entity: CombatEntityLike,
  kind: StatusEffectKind,
): number {
  let maxVal = 0;
  for (const s of entity.statuses) {
    if (s.kind === kind && s.turns > 0 && s.value > maxVal) {
      maxVal = s.value;
    }
  }
  return maxVal;
}

export function applyStatusToEntity(
  entity: CombatEntityLike,
  spec: ActiveStatus,
): {applied: boolean; resisted?: boolean} {
  const normalizedKind = normalizeStatusKind(spec.kind);
  if (!normalizedKind) return {applied: false};
  const cappedTurns =
    normalizedKind === 'stun'
      ? Math.min(2, Math.max(1, Math.floor(spec.turns || 1)))
      : Math.max(1, Math.floor(spec.turns || 1));
  const cleanSpec: ActiveStatus = {
    ...spec,
    kind: normalizedKind,
    turns: cappedTurns,
  };

  if (isNegativeStatus(normalizedKind)) {
    if (
      hasStatus(entity, 'debuff_immunity') ||
      hasStatus(entity, 'status_immunity')
    ) {
      return {applied: false, resisted: true};
    }
    // 1-turn stun immunity grace period for bosses & players (prevents infinite stunlock!)
    if (
      normalizedKind === 'stun' &&
      (hasStatus(entity, 'stun') || (entity.stunImmunityTurns ?? 0) > 0)
    ) {
      return {applied: false, resisted: true};
    }
    const statusResist = getStatusValue(entity, 'status_resist');
    if (statusResist > 0 && Math.random() * 100 < statusResist) {
      return {applied: false, resisted: true};
    }
  }

  const existing = entity.statuses.find(
    (s) => s.kind === normalizedKind && s.subStat === cleanSpec.subStat,
  );
  if (existing) {
    existing.turns = Math.max(existing.turns, cleanSpec.turns);
    existing.value = Math.max(existing.value, cleanSpec.value);
    if (cleanSpec.sourceInt !== undefined) {
      existing.sourceInt = Math.max(existing.sourceInt ?? 0, cleanSpec.sourceInt);
    }
    if (normalizedKind === 'poison') {
      existing.tickCount = Math.min(4, (existing.tickCount ?? 0) + 1);
    }
    if (cleanSpec.resistsTypes) {
      existing.resistsTypes = [...cleanSpec.resistsTypes];
    }
    existing.skipFirstTick = Boolean(
      existing.skipFirstTick && cleanSpec.skipFirstTick,
    );
  } else {
    entity.statuses.push({
      ...cleanSpec,
      tickCount: normalizedKind === 'poison' ? cleanSpec.tickCount ?? 0 : undefined,
      resistsTypes: cleanSpec.resistsTypes
        ? [...cleanSpec.resistsTypes]
        : undefined,
    });
  }
  if (normalizedKind === 'stun') {
    // Active stun duration + 1 full follow-up immune turn so bosses & players cannot be stunlocked
    const immunityBase = cappedTurns + 1 + (cleanSpec.skipFirstTick ? 1 : 0);
    entity.stunImmunityTurns = Math.max(
      entity.stunImmunityTurns ?? 0,
      immunityBase,
    );
  }
  return {applied: true};
}

export function cleanseDebuffs(
  entity: CombatEntityLike,
  count: number | 'all',
): number {
  let removed = 0;
  for (let i = entity.statuses.length - 1; i >= 0; i--) {
    if (isNegativeStatus(entity.statuses[i].kind)) {
      entity.statuses.splice(i, 1);
      removed += 1;
      if (count !== 'all' && removed >= count) break;
    }
  }
  return removed;
}

export function getStatusDisplayName(status: ActiveStatus): string {
  switch (status.kind) {
    case 'burn':
      return 'Burn (-15% ATK)';
    case 'poison':
      return 'Poison (Escalating)';
    case 'corruption':
      return 'Corruption (-12% DEF/WIL)';
    case 'hp_regen':
      return `HP Regen (+${status.value}%)`;
    case 'atk_boost':
      return `STR +${status.value}%`;
    case 'spatk_boost':
    case 'int_boost':
      return `INT +${status.value}%`;
    case 'def_boost':
    case 'def_boost_massive':
      return `DEF +${status.value}%`;
    case 'spdef_boost':
      return `WIL +${status.value}%`;
    case 'spd_boost':
      return `SPD +${status.value}%`;
    case 'all_stats_boost':
      return `All Stats +${status.value}%`;
    case 'hp_boost':
      return `Max HP +${status.value}%`;
    case 'slow':
      return `Slow (-${status.value}% SPD)`;
    case 'def_down':
      return `DEF -${status.value || 25}%`;
    case 'wil_down':
      return `WIL -${status.value || 25}%`;
    case 'atk_down':
      return `ATK -${status.value || 22}% (STR/INT)`;
    case 'random_stat_down':
      return `${status.subStat ?? 'Stat'} -${status.value}%`;
    case 'phase_debuff':
      return `Phase (-${status.value || 25}% DEF/WIL)`;
    case 'all_damage_reduction':
      return `Output -${status.value}%`;
    case 'invulnerable':
      return 'Invulnerable';
    case 'heat_resist':
      return `Element Resist (${status.value}%)`;
    case 'all_resist':
    case 'all_resist_boost':
      return `All Resist (${status.value}%)`;
    case 'adaptive_resist':
      return `Adaptive Resist (${status.value}%)`;
    case 'dot_resist':
      return `DOT Resist (${status.value}%)`;
    case 'flat_reduction':
      return `Aegis Plating`;
    case 'absorb_shield':
      return 'Absorb Shield';
    case 'shield_strengthen':
      return `Shield +${status.value}%`;
    case 'evasion_boost':
      return `Evasion +${status.value}%`;
    case 'untargetable':
      return 'Untargetable';
    case 'stun':
      return 'Stunned';
    case 'confuse':
      return 'Confused';
    case 'trap':
      return 'Trapped';
    case 'debuff_immunity':
      return 'Debuff Immune';
    case 'status_resist':
      return `Status Res (${status.value}%)`;
    case 'status_immunity':
      return 'Status Immune';
    case 'crit_boost':
      return `Crit +${status.value}%`;
    case 'crit_damage_boost':
      return `Crit Dmg +${status.value}%`;
    case 'priority_boost':
    case 'first_strike':
      return 'First Strike';
    case 'dot_duration_boost':
      return `DOT Dur +${status.value}t`;
    case 'thorns_mesh':
      return `Thorns (${status.value}% Reflect)`;
  }
}

/**
 * Safely applies healing to any combatant/monster, strictly clamping HP to [0, maxHp]
 * and guarding against NaN / Infinity / negative values. Never reduces HP and never
 * over-heals beyond `unit.maxHp`.
 */
export function applyHeal(
  unit: {hp: number; maxHp: number},
  amount: number,
): number {
  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !Number.isFinite(unit.maxHp) ||
    unit.maxHp <= 0
  ) {
    return 0;
  }
  const safeMax = Math.max(1, Math.round(unit.maxHp));
  unit.maxHp = safeMax;
  const prev = Number.isFinite(unit.hp)
    ? Math.max(0, Math.min(safeMax, Math.round(unit.hp)))
    : 0;
  if (prev <= 0) return 0;
  const next = Math.min(safeMax, Math.round(prev + amount));
  unit.hp = next;
  return Math.max(0, next - prev);
}

/**
 * Enforces that a unit's HP is always a clean finite integer in [minHp, maxHp].
 */
export function clampUnitHp(
  unit: {hp: number; maxHp: number},
  minHp = 0,
): number {
  const safeMax =
    Number.isFinite(unit.maxHp) && unit.maxHp > 0
      ? Math.max(1, Math.round(unit.maxHp))
      : 1;
  unit.maxHp = safeMax;
  const safeMin = Math.max(0, Math.min(safeMax, Math.round(minHp)));
  const raw = Number.isFinite(unit.hp) ? Math.round(unit.hp) : safeMin;
  const clamped = Math.max(safeMin, Math.min(safeMax, raw));
  unit.hp = clamped;
  return clamped;
}

export function getEffectiveCombatStats(entity: CombatEntityLike): {
  str: number;
  int: number;
  def: number;
  wil: number;
  spd: number;
  strPct: number;
  intPct: number;
  defPct: number;
  wilPct: number;
  spdPct: number;
  maxHpEffective: number;
  critChancePct: number;
  critDamageMult: number;
  evasionPct: number;
  dmgOutputMult: number;
  dotDurationBonus: number;
} {
  let strMult = 1;
  let intMult = 1;
  let defMult = 1;
  let wilMult = 1;
  let spdMult = 1;
  let critChancePct = 6;
  let critDamageMult = 1.5;
  let evasionPct = 0;
  let dmgOutputMult = 1;
  let dotDurationBonus = 0;

  // Preserve Bag Attack Boost Chip & legacy boss buff counters
  if (entity.atkBuffTurns > 0) {
    const pct =
      typeof entity.atkBuffPct === 'number' && Number.isFinite(entity.atkBuffPct)
        ? entity.atkBuffPct
        : 35;
    strMult += pct / 100;
    intMult += pct / 100;
  }
  if (entity.defBuffTurns > 0) {
    defMult += 0.35;
    wilMult += 0.35;
  }

  for (const s of entity.statuses) {
    if (s.turns <= 0) continue;
    const sVal = Number.isFinite(s.value) ? s.value : 0;
    switch (s.kind) {
      case 'atk_boost':
        strMult += sVal / 100;
        break;
      case 'spatk_boost':
      case 'int_boost':
        intMult += sVal / 100;
        break;
      case 'def_boost':
      case 'def_boost_massive':
        defMult += sVal / 100;
        break;
      case 'spdef_boost':
        wilMult += sVal / 100;
        break;
      case 'spd_boost':
        spdMult += sVal / 100;
        break;
      case 'all_stats_boost': {
        const add = sVal / 100;
        strMult += add;
        intMult += add;
        defMult += add;
        wilMult += add;
        spdMult += add;
        break;
      }
      case 'hp_boost':
        // Vitality surge grants a clean Shield + clamped heal (never over-heals beyond maxHp)
        break;
      case 'burn':
        strMult -= 0.15;
        intMult -= 0.15;
        break;
      case 'corruption':
        defMult -= 0.12;
        wilMult -= 0.12;
        break;
      case 'slow':
        spdMult -= (sVal || 35) / 100;
        break;
      case 'def_down':
        defMult -= (sVal || 25) / 100;
        break;
      case 'wil_down':
        wilMult -= (sVal || 25) / 100;
        break;
      case 'atk_down': {
        const drop = (sVal || 22) / 100;
        strMult -= drop;
        intMult -= drop;
        break;
      }
      case 'random_stat_down': {
        const sub = sVal / 100;
        if (s.subStat === 'STR') strMult -= sub;
        else if (s.subStat === 'INT') intMult -= sub;
        else if (s.subStat === 'DEF') defMult -= sub;
        else if (s.subStat === 'WIL') wilMult -= sub;
        else spdMult -= sub;
        break;
      }
      case 'phase_debuff':
        defMult -= sVal / 100;
        wilMult -= sVal / 100;
        dmgOutputMult *= 0.85;
        break;
      case 'all_damage_reduction':
        dmgOutputMult *= Math.max(0.3, 1 - sVal / 100);
        break;
      case 'evasion_boost': {
        const cap = entity.isEnemy ? 45 : 75;
        evasionPct = Math.min(cap, Math.max(evasionPct, sVal));
        break;
      }
      case 'untargetable': {
        const cap = entity.isEnemy ? 45 : 80;
        evasionPct = Math.min(cap, Math.max(evasionPct, cap));
        break;
      }
      case 'crit_boost':
        critChancePct += sVal;
        break;
      case 'priority_boost':
      case 'first_strike':
        critChancePct += sVal;
        break;
      case 'crit_damage_boost':
        critDamageMult += sVal / 100;
        break;
      case 'dot_duration_boost':
        dotDurationBonus += sVal;
        break;
    }
  }

  const baseStr = Number.isFinite(entity.str) ? Math.max(1, entity.str) : 50;
  const baseInt = Number.isFinite(entity.int) ? Math.max(1, entity.int) : 50;
  const baseDef = Number.isFinite(entity.def) ? Math.max(1, entity.def) : 50;
  const baseWil = Number.isFinite(entity.wil) ? Math.max(1, entity.wil) : 50;
  const baseSpd = Number.isFinite(entity.spd) ? Math.max(1, entity.spd) : 50;
  const safeMaxHp = Number.isFinite(entity.maxHp)
    ? Math.max(1, Math.round(entity.maxHp))
    : 100;

  const clampStr = Math.max(0.35, strMult);
  const clampInt = Math.max(0.35, intMult);
  const clampDef = Math.max(0.35, defMult);
  const clampWil = Math.max(0.35, wilMult);
  const clampSpd = Math.max(0.35, spdMult);

  return {
    str: Math.max(1, Math.round(baseStr * clampStr)),
    int: Math.max(1, Math.round(baseInt * clampInt)),
    def: Math.max(1, Math.round(baseDef * clampDef)),
    wil: Math.max(1, Math.round(baseWil * clampWil)),
    spd: Math.max(1, Math.round(baseSpd * clampSpd)),
    strPct: Math.round((clampStr - 1) * 100),
    intPct: Math.round((clampInt - 1) * 100),
    defPct: Math.round((clampDef - 1) * 100),
    wilPct: Math.round((clampWil - 1) * 100),
    spdPct: Math.round((clampSpd - 1) * 100),
    maxHpEffective: safeMaxHp,
    critChancePct: Math.min(90, critChancePct),
    critDamageMult,
    evasionPct,
    dmgOutputMult,
    dotDurationBonus,
  };
}

/**
 * Applies defensive status mitigation (invulnerable, heat_resist, all_resist,
 * adaptive_resist, flat_reduction, and absorb_shield) + SPD evasion edge to incoming hit damage.
 */
export function applyIncomingDamageMitigation(
  defender: CombatEntityLike,
  rawDamage: number,
  incomingType: MoveElementType,
  bonusEvasionPct = 0,
): {
  hpDamage: number;
  shieldAbsorbed: number;
  blocked: boolean;
  dodged: boolean;
} {
  // 1. Evasion / Untargetable + SPD dodge edge check
  const eff = getEffectiveCombatStats(defender);
  const totalEvasion = Math.min(
    defender.isEnemy ? 50 : 82,
    eff.evasionPct + Math.max(0, bonusEvasionPct),
  );
  if (totalEvasion > 0 && Math.random() * 100 < totalEvasion) {
    return {hpDamage: 0, shieldAbsorbed: 0, blocked: false, dodged: true};
  }

  // 2. Invulnerable check
  if (hasStatus(defender, 'invulnerable')) {
    return {hpDamage: 0, shieldAbsorbed: 0, blocked: true, dodged: false};
  }

  // 3. Percentage DR (highest single resist + stacking small boost)
  let drPct = 0;
  for (const s of defender.statuses) {
    if (s.turns <= 0) continue;
    if (s.kind === 'all_resist' || s.kind === 'all_resist_boost') {
      drPct = Math.max(drPct, s.value);
    } else if (
      incomingType !== 'NEUTRAL' &&
      s.kind === 'heat_resist' &&
      (s.resistsTypes ?? ['HEA', 'FLO', 'VOL']).includes(incomingType)
    ) {
      drPct = Math.max(drPct, s.value);
    } else if (
      incomingType !== 'NEUTRAL' &&
      s.kind === 'adaptive_resist' &&
      defender.lastHitByType === incomingType
    ) {
      drPct = Math.max(drPct, s.value);
    }
  }

  const safeRawDamage = Number.isFinite(rawDamage) ? Math.max(1, rawDamage) : 1;
  let dmg = Math.max(
    1,
    Math.round(safeRawDamage * (1 - Math.min(0.85, drPct / 100))),
  );

  // 4. Flat reduction (Aegis Protocol calibrated for 10x unsquished HP & damage pools: ~28-36%)
  const flatRaw = getStatusValue(defender, 'flat_reduction');
  if (flatRaw > 0) {
    const pct =
      flatRaw >= 100 ? Math.min(36, Math.round(flatRaw / 5.5)) : flatRaw;
    const minFlat = pct >= 34 ? 10 : 6;
    const maxFlat = Math.max(minFlat, Math.round(dmg * 0.42));
    const reduction = Math.min(
      maxFlat,
      Math.max(minFlat, Math.round((dmg * pct) / 100)),
    );
    dmg = Math.max(1, dmg - reduction);
  }

  // 5. Absorb Shield (strengthened by shield_strengthen)
  let shieldAbsorbed = 0;
  if (defender.shieldHp > 0 && dmg > 0) {
    const absorb = Math.min(defender.shieldHp, dmg);
    defender.shieldHp -= absorb;
    dmg -= absorb;
    shieldAbsorbed = absorb;
    if (defender.shieldHp <= 0) {
      defender.shieldHp = 0;
      defender.statuses = defender.statuses.filter(
        (s) => s.kind !== 'absorb_shield',
      );
    }
  }

  if (incomingType !== 'NEUTRAL') {
    defender.lastHitByType = incomingType;
  }
  if (dmg > 0) {
    defender.lastDamageTaken = dmg;
  }

  return {hpDamage: dmg, shieldAbsorbed, blocked: false, dodged: false};
}

export interface TurnTickEvent {
  kind: 'burn' | 'poison' | 'corruption' | 'regen';
  amount: number;
  spreadCorruption?: boolean;
}

/**
 * Ticks DOTs (affected by caster INT vs defender WIL), HP Regen, and decrements status durations at turn end.
 */
export function tickEntityStatuses(
  entity: CombatEntityLike,
  options?: {dotDamageMult?: number},
): TurnTickEvent[] {
  const events: TurnTickEvent[] = [];
  clampUnitHp(entity, 0);
  if (entity.hp <= 0) return events;

  const effEntity = getEffectiveCombatStats(entity);
  const dotResistPct = getStatusValue(entity, 'dot_resist');
  const dotMult = Math.max(0, 1 - dotResistPct / 100);
  const externalDotMult =
    options?.dotDamageMult !== undefined && Number.isFinite(options.dotDamageMult)
      ? Math.max(0.1, options.dotDamageMult)
      : 1;

  for (const s of entity.statuses) {
    if (s.turns <= 0 || s.skipFirstTick) continue;
    const sVal = Number.isFinite(s.value) ? Math.max(0, s.value) : 0;
    if (s.kind === 'burn' || s.kind === 'poison' || s.kind === 'corruption') {
      if (entity.hp <= 0) break;
      const safeSourceInt =
        s.sourceInt !== undefined && Number.isFinite(s.sourceInt)
          ? Math.max(1, s.sourceInt)
          : undefined;
      const intWilRatio =
        safeSourceInt !== undefined
          ? Math.max(
              0.75,
              Math.min(
                1.35,
                Math.sqrt(
                  (safeSourceInt + 60) / (Math.max(1, effEntity.wil) + 60),
                ),
              ),
            )
          : 1;
      const isPlayerSide = !entity.isEnemy;
      const defaultPct = isPlayerSide
        ? s.kind === 'burn'
          ? 4
          : 5
        : s.kind === 'burn'
          ? 6
          : s.kind === 'poison'
            ? 7
            : 8;
      const maxPlayerDotBase = s.kind === 'burn' ? 4 : 5;
      const basePct =
        sVal > 0
          ? isPlayerSide
            ? Math.min(maxPlayerDotBase, sVal)
            : sVal
          : defaultPct;
      const maxPoisonEsc = isPlayerSide ? 2 : 4;
      const poisonEscalation =
        s.kind === 'poison'
          ? Math.min(maxPoisonEsc, Math.max(0, s.tickCount ?? 0))
          : 0;
      const effectivePct = basePct + poisonEscalation;
      const minDotFloor = Math.min(entity.maxHp, isPlayerSide ? 2 : 4);
      const rawDot = Math.max(
        minDotFloor,
        Math.round(((entity.maxHp * effectivePct) / 100) * intWilRatio * externalDotMult),
      );
      const dmg =
        dotMult <= 0
          ? 0
          : Math.max(Math.min(minDotFloor, rawDot), Math.round(rawDot * dotMult));
      if (s.kind === 'poison') {
        s.tickCount = Math.min(maxPoisonEsc, (s.tickCount ?? 0) + 1);
      }
      if (dmg > 0) {
        entity.hp = Math.max(0, Math.min(entity.maxHp, entity.hp - dmg));
        events.push({
          kind: s.kind,
          amount: dmg,
          spreadCorruption: s.kind === 'corruption',
        });
        if (entity.hp <= 0) break;
      }
    } else if (s.kind === 'hp_regen') {
      if (entity.hp <= 0) continue;
      const pct = sVal > 0 ? sVal : 10;
      const heal = Math.max(1, Math.round((entity.maxHp * pct) / 100));
      const actual = applyHeal(entity, heal);
      if (actual > 0) {
        events.push({kind: 'regen', amount: actual});
      }
    }
  }

  // Decrement turns & prune expired statuses (preserving same-round skipFirstTick statuses)
  for (let i = entity.statuses.length - 1; i >= 0; i--) {
    const st = entity.statuses[i];
    if (st.skipFirstTick) {
      st.skipFirstTick = false;
      continue;
    }
    st.turns -= 1;
    if (st.turns <= 0) {
      entity.statuses.splice(i, 1);
      if (st.kind === 'absorb_shield') {
        entity.shieldHp = 0;
        entity.shieldMaxHp = 0;
      } else if (st.kind === 'hp_boost') {
        clampUnitHp(entity, 0);
      }
    }
  }

  if ((entity.stunImmunityTurns ?? 0) > 0) {
    entity.stunImmunityTurns = Math.max(0, (entity.stunImmunityTurns ?? 0) - 1);
  }

  clampUnitHp(entity, 0);
  return events;
}

export function pickRandomDebuffSpec(
  turns: number,
  excludeKinds?: Set<StatusEffectKind>,
): ActiveStatus {
  const pool: ActiveStatus[] = [
    {kind: 'burn', value: 6, turns},
    {kind: 'poison', value: 7, turns},
    {kind: 'corruption', value: 8, turns},
    {kind: 'slow', value: 35, turns},
    {kind: 'def_down', value: 25, turns},
    {kind: 'wil_down', value: 25, turns},
    {kind: 'atk_down', value: 22, turns},
  ];
  const filtered = excludeKinds
    ? pool.filter((s) => !excludeKinds.has(s.kind))
    : pool;
  const source = filtered.length > 0 ? filtered : pool;
  return source[Math.floor(Math.random() * source.length)];
}

export function pickRandomStatKey(): 'STR' | 'INT' | 'DEF' | 'WIL' | 'SPD' {
  const keys: Array<'STR' | 'INT' | 'DEF' | 'WIL' | 'SPD'> = [
    'STR',
    'INT',
    'DEF',
    'WIL',
    'SPD',
  ];
  return keys[Math.floor(Math.random() * keys.length)];
}

export const ALL_ELEMENT_COLORS: Record<MoveElementType, string> = {
  NEUTRAL: '#cbd5e1',
  FLO: '#22d3ee',
  HEA: '#fb923c',
  VOL: '#facc15',
  BIO: '#a3e635',
  MIN: '#d99b38',
  FAB: '#2dd4bf',
  APP: '#818cf8',
  GLI: '#f472b6',
  DAT: '#38bdf8',
  OCC: '#d946ef',
  WRD: '#60a5fa',
  ORI: '#2dd4bf',
  VIR: '#fb7185',
};

export function mapNeutralBasicUpgrade(
  _rawUpgradeId: string | null | undefined,
): string | null {
  // Basic Strike is a fixed non-upgradeable neutral starter across all PNGMons.
  return null;
}

/**
 * Ensures any 5-slot move array stays valid for a monster's current typing(s) & level:
 * - Slot 0 (Lv. 1): ALWAYS Neutral / Typeless Basic Strike (`neutral_basic_strike`)
 * - Slot 1 (Lv. 1): ALWAYS a valid Healing Skill (`restorative`) matching `types`
 *   (auto-migrating any legacy buff/shield Slot 2 preset to a valid Healing Skill!)
 * - Slots 2, 3, 4: open at Lv. 1 (learned via level-up drafts Lv. 2+);
 *   preserves valid unique typing moves (typed attacks, debuffs, buffs, shields).
 */
export function sanitizeMoveLoadoutForTypes(
  slots: (EquippedMoveSlot | null)[] | undefined,
  types: AllElementType[],
  role: MonsterRole,
  level = 1,
  fillUnlockedNulls = true,
  extraMoveIds?: string[],
): (EquippedMoveSlot | null)[] {
  const allowedMoves = getLearnableMovesForTypes(types, extraMoveIds);
  const allowedIds = new Set(allowedMoves.map((m) => m.move_id));
  const used = new Set<string>();

  const validateSlot = (
    s: EquippedMoveSlot | null | undefined,
  ): EquippedMoveSlot | null => {
    if (!s || !allowedIds.has(s.moveId) || used.has(s.moveId)) return null;
    const mv = getMove(s.moveId);
    const validUpgrade =
      s.upgradeId &&
      mv.upgrade_paths.some(
        (u) =>
          u.upgrade_id === s.upgradeId ||
          getUpgradeAspectKey(mv, u) === s.upgradeId,
      )
        ? s.upgradeId
        : null;
    const safeCd =
      typeof s.cooldown === 'number' && Number.isFinite(s.cooldown)
        ? Math.max(0, Math.floor(s.cooldown))
        : 0;
    const preservedAffixes =
      s.affixes && typeof s.affixes === 'object' ? {...s.affixes} : {};
    return {
      moveId: s.moveId,
      upgradeId: validUpgrade,
      cooldown: safeCd,
      affixes: preservedAffixes,
    };
  };

  // Slot 0: Fixed Neutral / Typeless Basic Strike (Lv. 1) — never upgradeable
  const slot0: EquippedMoveSlot = {
    moveId: NEUTRAL_BASIC_STRIKE_ID,
    upgradeId: null,
    cooldown: 0,
  };
  used.add(slot0.moveId);

  // Slot 1: Starts as guaranteed Starting Heal Skill when initializing loadouts (fillUnlockedNulls = true),
  // while preserving intentional in-run Slot 2 replacements when fillUnlockedNulls = false.
  let slot1: EquippedMoveSlot | null = null;
  const cand1 = validateSlot(slots?.[1]);
  if (cand1 && (!fillUnlockedNulls || isHealMove(getMove(cand1.moveId)))) {
    slot1 = cand1;
  } else if (slots) {
    for (const s of slots) {
      const c = validateSlot(s);
      if (c && isHealMove(getMove(c.moveId))) {
        slot1 = c;
        break;
      }
    }
  }
  if (!slot1) {
    const defHeal = getDefaultHealMove(types);
    slot1 = {moveId: defHeal.move_id, upgradeId: null, cooldown: 0};
  }
  used.add(slot1.moveId);

  const result: (EquippedMoveSlot | null)[] = [slot0, slot1, null, null, null];
  const autoFillSlots = Math.min(
    MOVE_SLOT_COUNT,
    2 + Math.floor(Math.max(1, level) / 2),
  );

  // Slots 2, 3, 4: Open slots filled by every-2-levels choices (Lv. 2, 4, 6...)
  for (let idx = 2; idx < MOVE_SLOT_COUNT; idx++) {
    const raw = slots?.[idx];
    // At Lv. 1, keep Slots 3-5 open (null) so players learn new skills on Lv. 2, 3, 4+
    if (level <= 1 && fillUnlockedNulls) {
      result[idx] = null;
      continue;
    }
    const valid = validateSlot(raw);
    if (valid) {
      used.add(valid.moveId);
      result[idx] = valid;
    } else if (raw !== null && raw !== undefined && level > 1) {
      // Previously held a move that became invalid (e.g. type change on evolution) -> replace cleanly
      const replacement = pickBestNextMoveForSlot(types, role, used, idx);
      if (replacement) {
        used.add(replacement.move_id);
        result[idx] = {moveId: replacement.move_id, upgradeId: null, cooldown: 0};
      }
    } else if (fillUnlockedNulls && idx < autoFillSlots) {
      const picked = pickBestNextMoveForSlot(types, role, used, idx);
      if (picked) {
        used.add(picked.move_id);
        result[idx] = {moveId: picked.move_id, upgradeId: null, cooldown: 0};
      }
    }
  }

  return result;
}
