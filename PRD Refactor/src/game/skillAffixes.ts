// tslint:disable
/* eslint-disable */
import {
  isHealMove,
  isMoveOffensive,
  isNeutralBasicStrike,
  MoveDefinition,
  MoveUpgradeMap,
} from '../../movesData';

export type SkillAffixRarity = 'common' | 'uncommon' | 'rare' | 'super_rare';

export type SkillAffixCategory = 'attack' | 'heal' | 'buff';

export type SkillAffixId =
  // Attack affixes
  | 'power_up'
  | 'range_up'
  | 'crit_edge'
  | 'precision_focus'
  | 'armor_pierce'
  | 'status_potency'
  | 'cd_trim'
  | 'siphon_spark'
  | 'guard_crack'
  | 'echo_strike'
  | 'arc_splash'
  // Heal affixes
  | 'heal_power'
  | 'vital_buffer'
  | 'overheal_ward'
  | 'regen_pulse'
  | 'ally_radiance'
  | 'swift_recovery'
  | 'purify_cleanse'
  // Buff / Shield affixes
  | 'buff_power'
  | 'thorns_mesh'
  | 'duration_ext'
  | 'squad_link'
  | 'aegis_purge';

export type SkillAffixMap = Record<string, number>;

export interface SkillAffixDefinition {
  id: SkillAffixId;
  name: string;
  rarity: SkillAffixRarity;
  categories: SkillAffixCategory[];
  maxStacks: number | null; // null = unlimited, 1 = unique one-time perk
  shortTag: string;
  description: string;
  /** Optional dynamic eligibility check against a specific move and current affix stacks */
  isEligible?: (
    move: MoveDefinition,
    currentAffixes: SkillAffixMap,
    effectiveBaseCooldown: number,
  ) => boolean;
}

export const MAX_SKILL_RANGE = 8;

export const AFFIX_RARITY_META: Record<
  SkillAffixRarity,
  {
    label: string;
    shortLabel: string;
    weight: number;
    colorHex: string;
    badgeClass: string;
    borderClass: string;
    selectedClass: string;
    titleClass: string;
  }
> = {
  common: {
    label: 'COMMON',
    shortLabel: 'CMN',
    weight: 55,
    colorHex: '#22c55e',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/75',
    borderClass: 'border-emerald-500/55 hover:border-emerald-300 bg-[#05120b]',
    selectedClass:
      'border-emerald-300 bg-emerald-950/90 ring-2 ring-emerald-300/75',
    titleClass: 'text-emerald-200',
  },
  uncommon: {
    label: 'UNCOMMON',
    shortLabel: 'UNC',
    weight: 28,
    colorHex: '#3b82f6',
    badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-400/75',
    borderClass: 'border-blue-500/55 hover:border-blue-300 bg-[#050d1c]',
    selectedClass: 'border-blue-300 bg-blue-950/90 ring-2 ring-blue-300/75',
    titleClass: 'text-blue-200',
  },
  rare: {
    label: 'RARE',
    shortLabel: 'RARE',
    weight: 13,
    colorHex: '#a855f7',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-400/75',
    borderClass: 'border-purple-500/60 hover:border-purple-300 bg-[#120620]',
    selectedClass:
      'border-purple-300 bg-purple-950/90 ring-2 ring-purple-300/75',
    titleClass: 'text-purple-200',
  },
  super_rare: {
    label: 'SUPER RARE',
    shortLabel: 'S-RARE',
    weight: 4,
    colorHex: '#eab308',
    badgeClass: 'bg-amber-400/25 text-amber-200 border-amber-300',
    borderClass: 'border-amber-400/75 hover:border-amber-200 bg-[#1a1304]',
    selectedClass: 'border-amber-300 bg-amber-950/90 ring-2 ring-amber-300/85',
    titleClass: 'text-amber-200',
  },
};

export function getSkillAffixCategory(
  move: MoveDefinition,
): SkillAffixCategory {
  if (isHealMove(move)) return 'heal';
  if (isMoveOffensive(move)) return 'attack';
  return 'buff';
}

export function getSkillBaseRange(move: MoveDefinition): number {
  if (!isMoveOffensive(move)) return 0;
  if (isNeutralBasicStrike(move)) return 1;
  return move.category === 'basic_attack' ? 2 : 3;
}

export function getSkillEffectiveRange(
  move: MoveDefinition,
  affixes?: SkillAffixMap | null,
): number {
  if (!isMoveOffensive(move)) return 0;
  if (isNeutralBasicStrike(move)) return 1;
  const base = getSkillBaseRange(move);
  const bonus = Math.max(0, Math.floor(affixes?.range_up ?? 0));
  return Math.max(1, Math.min(MAX_SKILL_RANGE, base + bonus));
}

function moveHasDebuffOrDot(move: MoveDefinition): boolean {
  if (move.category === 'dot_debuff') return true;
  return move.effects.some(
    (e) =>
      e.target !== 'self' &&
      (e.kind === 'burn' ||
        e.kind === 'poison' ||
        e.kind === 'corruption' ||
        e.kind === 'slow' ||
        e.kind === 'def_down' ||
        e.kind === 'wil_down' ||
        e.kind === 'atk_down' ||
        e.kind === 'random_debuff' ||
        e.kind === 'stun_chance' ||
        e.kind === 'stun' ||
        e.kind === 'confuse' ||
        e.kind === 'trap' ||
        e.kind === 'phase_debuff' ||
        e.kind === 'all_damage_reduction'),
  );
}

export const SKILL_AFFIX_DEFINITIONS: Record<
  SkillAffixId,
  SkillAffixDefinition
> = {
  // ===========================================================================
  // ATTACK AFFIX POOL (Melee, Ranged, Debuff/DOT, Heavy/AoE)
  // ===========================================================================
  power_up: {
    id: 'power_up',
    name: 'Power Surge',
    rarity: 'common',
    categories: ['attack'],
    maxStacks: 8,
    shortTag: '+10% PWR',
    description: '+10% Skill Power per stack',
  },
  range_up: {
    id: 'range_up',
    name: 'Range Extension',
    rarity: 'uncommon',
    categories: ['attack'],
    maxStacks: 7,
    shortTag: '+1 RNG',
    description:
      '+1 Tile Range (up to 8 tiles; line of sight & visible, blocked by walls, not in Fog of War)',
    isEligible: (move, affixes) =>
      isMoveOffensive(move) &&
      !isNeutralBasicStrike(move) &&
      getSkillEffectiveRange(move, affixes) < MAX_SKILL_RANGE,
  },
  crit_edge: {
    id: 'crit_edge',
    name: 'Critical Edge',
    rarity: 'common',
    categories: ['attack'],
    maxStacks: 5,
    shortTag: '+7% CRIT',
    description: '+7% Critical Hit Chance per stack',
  },
  precision_focus: {
    id: 'precision_focus',
    name: 'Exploit Weakness',
    rarity: 'common',
    categories: ['attack'],
    maxStacks: 4,
    shortTag: '+6% vs DEB',
    description: '+6% Bonus Damage vs Debuffed targets',
  },
  armor_pierce: {
    id: 'armor_pierce',
    name: 'Armor Pierce',
    rarity: 'uncommon',
    categories: ['attack'],
    maxStacks: 3,
    shortTag: '10% PIERCE',
    description: 'Ignores 10% Target DEF/WIL per stack',
  },
  status_potency: {
    id: 'status_potency',
    name: 'Status Potency',
    rarity: 'uncommon',
    categories: ['attack'],
    maxStacks: 3,
    shortTag: '+10% PROC',
    description: '+10% Debuff/DOT Proc Chance (+1T duration on 1st stack)',
    isEligible: (move) => moveHasDebuffOrDot(move),
  },
  cd_trim: {
    id: 'cd_trim',
    name: 'Cooldown Trim',
    rarity: 'rare',
    categories: ['attack', 'buff'],
    maxStacks: 2,
    shortTag: '-1T CD',
    description: '-1 Turn Cooldown (min 1T)',
    isEligible: (move, affixes, effectiveBaseCooldown) =>
      !isHealMove(move) &&
      effectiveBaseCooldown - Math.max(0, affixes.cd_trim ?? 0) > 1,
  },
  siphon_spark: {
    id: 'siphon_spark',
    name: 'Siphon Spark',
    rarity: 'rare',
    categories: ['attack'],
    maxStacks: 2,
    shortTag: '7% LEECH',
    description: 'Restores 7% of Damage Dealt as HP per stack',
  },
  guard_crack: {
    id: 'guard_crack',
    name: 'Guard Crack',
    rarity: 'rare',
    categories: ['attack'],
    maxStacks: 1,
    shortTag: '22% CRACK',
    description: '22% chance to inflict DEF-/WIL- (2T) on hit',
  },
  echo_strike: {
    id: 'echo_strike',
    name: 'Echo Strike',
    rarity: 'super_rare',
    categories: ['attack'],
    maxStacks: 1,
    shortTag: '18% ECHO',
    description: '18% chance to trigger a 35% power Echo Follow-Up hit',
  },
  arc_splash: {
    id: 'arc_splash',
    name: 'Arc Splash',
    rarity: 'super_rare',
    categories: ['attack'],
    maxStacks: 1,
    shortTag: '22% SPLASH',
    description:
      'Deals 22% splash damage to visible enemies adjacent to target (blocked by walls, not in Fog of War)',
    isEligible: (move) =>
      isMoveOffensive(move) && move.targets === 'single_enemy',
  },

  // ===========================================================================
  // HEALING AFFIX POOL (Slot 2 Starting Heal & drafted heals)
  // ===========================================================================
  heal_power: {
    id: 'heal_power',
    name: 'Vital Surge',
    rarity: 'common',
    categories: ['heal'],
    maxStacks: 8,
    shortTag: '+10% HEAL',
    description: '+10% Heal Potency per stack',
  },
  vital_buffer: {
    id: 'vital_buffer',
    name: 'Crisis Triage',
    rarity: 'common',
    categories: ['heal'],
    maxStacks: 4,
    shortTag: '+6% LOW HP',
    description: '+6% Bonus Heal when target is below 50% HP',
  },
  overheal_ward: {
    id: 'overheal_ward',
    name: 'Overheal Ward',
    rarity: 'uncommon',
    categories: ['heal'],
    maxStacks: 3,
    shortTag: '+8% BARRIER',
    description: 'Grants an 8% Max HP Barrier after healing',
  },
  regen_pulse: {
    id: 'regen_pulse',
    name: 'Regen Pulse',
    rarity: 'uncommon',
    categories: ['heal'],
    maxStacks: 3,
    shortTag: '+4% REGEN',
    description: 'Applies +4% Max HP Regen for 2 turns',
  },
  ally_radiance: {
    id: 'ally_radiance',
    name: 'Ally Radiance',
    rarity: 'rare',
    categories: ['heal'],
    maxStacks: 2,
    shortTag: '25% SQUAD',
    description: 'Also heals party allies within 3 tiles for 25% of heal',
  },
  swift_recovery: {
    id: 'swift_recovery',
    name: 'Swift Recovery',
    rarity: 'rare',
    categories: ['heal'],
    maxStacks: 1,
    shortTag: '+15% SPD',
    description: 'Grants +15% SPD boost for 2 turns after healing',
  },
  purify_cleanse: {
    id: 'purify_cleanse',
    name: 'Purify Cleanse',
    rarity: 'super_rare',
    categories: ['heal'],
    maxStacks: 1,
    shortTag: 'CLEANSE ALL',
    description:
      'Cleanses all active debuffs & DOTs (Burn, Poison, Corrupt, Slow, Stat Downs) on cast',
  },

  // ===========================================================================
  // BUFF / SHIELD AFFIX POOL
  // ===========================================================================
  buff_power: {
    id: 'buff_power',
    name: 'Amplified Matrix',
    rarity: 'common',
    categories: ['buff'],
    maxStacks: 8,
    shortTag: '+12% EFF',
    description: '+12% Shield / Buff Potency per stack',
  },
  thorns_mesh: {
    id: 'thorns_mesh',
    name: 'Thorns Mesh',
    rarity: 'common',
    categories: ['buff'],
    maxStacks: 4,
    shortTag: '8% THORNS',
    description: 'Reflects 8% melee damage while active',
  },
  duration_ext: {
    id: 'duration_ext',
    name: 'Extended Cycle',
    rarity: 'uncommon',
    categories: ['buff'],
    maxStacks: 2,
    shortTag: '+1T DUR',
    description: '+1 Turn Buff/Shield Duration per stack',
  },
  squad_link: {
    id: 'squad_link',
    name: 'Squad Link',
    rarity: 'rare',
    categories: ['buff'],
    maxStacks: 1,
    shortTag: '45% SHARE',
    description: 'Shares 45% of Shield/Buff with party allies within 3 tiles',
  },
  aegis_purge: {
    id: 'aegis_purge',
    name: 'Aegis Purge',
    rarity: 'super_rare',
    categories: ['buff'],
    maxStacks: 1,
    shortTag: 'PURGE+STN',
    description: 'Cleanses 1 active debuff & grants 1T Stun Immunity on cast',
  },
};

export const ALL_SKILL_AFFIX_IDS = Object.keys(
  SKILL_AFFIX_DEFINITIONS,
) as SkillAffixId[];

const VALID_AFFIX_SET = new Set<string>(ALL_SKILL_AFFIX_IDS);

export function isValidSkillAffixId(id: string): id is SkillAffixId {
  return VALID_AFFIX_SET.has(id);
}

export function sanitizeSkillAffixes(raw: unknown): SkillAffixMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const cleaned: SkillAffixMap = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!isValidSkillAffixId(key)) continue;
    const def = SKILL_AFFIX_DEFINITIONS[key];
    const num = Math.floor(Number(val));
    if (!Number.isFinite(num) || num <= 0) continue;
    const capped =
      def.maxStacks !== null ? Math.min(def.maxStacks, num) : Math.min(99, num);
    if (capped > 0) cleaned[key] = capped;
  }
  return cleaned;
}

export function getSkillAffixStack(
  affixes: SkillAffixMap | undefined | null,
  affixId: SkillAffixId,
): number {
  if (!affixes) return 0;
  const v = affixes[affixId];
  return typeof v === 'number' && Number.isFinite(v) && v > 0
    ? Math.floor(v)
    : 0;
}

export function getTotalAffixRanks(
  affixes: SkillAffixMap | undefined | null,
): number {
  if (!affixes) return 0;
  let total = 0;
  for (const [k, v] of Object.entries(affixes)) {
    if (isValidSkillAffixId(k) && typeof v === 'number' && v > 0) {
      total += Math.floor(v);
    }
  }
  return total;
}

export function canApplyAffixToSkill(
  move: MoveDefinition,
  affixes: SkillAffixMap | undefined | null,
  affixId: SkillAffixId,
): boolean {
  if (isNeutralBasicStrike(move) || move.upgradeable === false) return false;
  const def = SKILL_AFFIX_DEFINITIONS[affixId];
  if (!def) return false;
  const cat = getSkillAffixCategory(move);
  if (!def.categories.includes(cat)) return false;
  const safeAffixes = affixes ?? {};
  const cur = getSkillAffixStack(safeAffixes, affixId);
  if (def.maxStacks !== null && cur >= def.maxStacks) return false;
  const baseCd = move.cooldown ?? 0;
  if (def.isEligible && !def.isEligible(move, safeAffixes, baseCd)) {
    return false;
  }
  return true;
}

export function getEligibleAffixesForSkill(
  move: MoveDefinition,
  affixes?: SkillAffixMap | null,
): SkillAffixDefinition[] {
  if (isNeutralBasicStrike(move) || move.upgradeable === false) return [];
  const cat = getSkillAffixCategory(move);
  const safeAffixes = affixes ?? {};
  const baseCd = move.cooldown ?? 0;
  return ALL_SKILL_AFFIX_IDS.map((id) => SKILL_AFFIX_DEFINITIONS[id]).filter(
    (def) => {
      if (!def.categories.includes(cat)) return false;
      const cur = getSkillAffixStack(safeAffixes, def.id);
      if (def.maxStacks !== null && cur >= def.maxStacks) return false;
      if (def.isEligible && !def.isEligible(move, safeAffixes, baseCd)) {
        return false;
      }
      return true;
    },
  );
}

/**
 * Rolls `count` (default 3) distinct affixes from the skill's eligible upgrade pool,
 * strictly weighted by rarity (`common: 55`, `uncommon: 28`, `rare: 13`, `super_rare: 4`).
 */
export function rollSkillAffixChoices(
  move: MoveDefinition,
  affixes?: SkillAffixMap | null,
  count = 3,
): SkillAffixId[] {
  const pool = getEligibleAffixesForSkill(move, affixes);
  if (pool.length <= count) {
    return pool.map((d) => d.id);
  }
  const remaining = [...pool];
  const picked: SkillAffixId[] = [];
  for (let i = 0; i < count && remaining.length > 0; i++) {
    const totalWeight = remaining.reduce(
      (sum, d) => sum + AFFIX_RARITY_META[d.rarity].weight,
      0,
    );
    let roll = Math.random() * totalWeight;
    let chosenIdx = remaining.length - 1;
    for (let j = 0; j < remaining.length; j++) {
      roll -= AFFIX_RARITY_META[remaining[j].rarity].weight;
      if (roll <= 0) {
        chosenIdx = j;
        break;
      }
    }
    picked.push(remaining[chosenIdx].id);
    remaining.splice(chosenIdx, 1);
  }
  return picked;
}

export function applyAffixToSkillMap(
  affixes: SkillAffixMap | undefined | null,
  move: MoveDefinition,
  affixId: SkillAffixId,
): SkillAffixMap {
  const next: SkillAffixMap = {...(affixes ?? {})};
  if (!canApplyAffixToSkill(move, next, affixId)) return next;
  const cur = getSkillAffixStack(next, affixId);
  next[affixId] = cur + 1;
  return next;
}

export function formatAffixProgressLabel(
  move: MoveDefinition,
  affixes: SkillAffixMap | undefined | null,
  affixId: SkillAffixId,
): string {
  const def = SKILL_AFFIX_DEFINITIONS[affixId];
  const cur = getSkillAffixStack(affixes, affixId);
  if (affixId === 'range_up') {
    const curRng = getSkillEffectiveRange(move, affixes);
    const nextRng = Math.min(MAX_SKILL_RANGE, curRng + 1);
    return `RNG ${curRng}→${nextRng}/${MAX_SKILL_RANGE}`;
  }
  if (def.maxStacks === 1) {
    return cur >= 1 ? 'UNIQUE 1/1' : 'UNIQUE 0/1';
  }
  if (def.maxStacks !== null) {
    return `LV ${cur}→${cur + 1}/${def.maxStacks}`;
  }
  return `LV ${cur}→${cur + 1}`;
}

export function getAffixSummaryTags(
  move: MoveDefinition,
  affixes: SkillAffixMap | undefined | null,
): string[] {
  if (!affixes) return [];
  const tags: string[] = [];
  for (const id of ALL_SKILL_AFFIX_IDS) {
    const stacks = getSkillAffixStack(affixes, id);
    if (stacks <= 0) continue;
    switch (id) {
      case 'power_up':
        tags.push(`+${stacks * 10}% PWR`);
        break;
      case 'range_up':
        tags.push(`RNG ${getSkillEffectiveRange(move, affixes)}`);
        break;
      case 'crit_edge':
        tags.push(`+${stacks * 7}% CRIT`);
        break;
      case 'precision_focus':
        tags.push(`+${stacks * 6}% vs DEB`);
        break;
      case 'armor_pierce':
        tags.push(`${stacks * 10}% PIERCE`);
        break;
      case 'status_potency':
        tags.push(`+${stacks * 10}% PROC/+1T`);
        break;
      case 'cd_trim':
        tags.push(`-${stacks}T CD`);
        break;
      case 'siphon_spark':
        tags.push(`${stacks * 7}% LEECH`);
        break;
      case 'guard_crack':
        tags.push('GUARD CRACK');
        break;
      case 'echo_strike':
        tags.push('ECHO STRIKE');
        break;
      case 'arc_splash':
        tags.push('ARC SPLASH');
        break;
      case 'heal_power':
        tags.push(`+${stacks * 10}% HEAL`);
        break;
      case 'vital_buffer':
        tags.push(`+${stacks * 6}% LOW-HP`);
        break;
      case 'overheal_ward':
        tags.push(`+${stacks * 8}% BARRIER`);
        break;
      case 'regen_pulse':
        tags.push(`+${stacks * 4}% REGEN`);
        break;
      case 'ally_radiance':
        tags.push(`${stacks * 25}% AOE HEAL`);
        break;
      case 'swift_recovery':
        tags.push('+15% SPD');
        break;
      case 'purify_cleanse':
        tags.push('PURIFY ALL');
        break;
      case 'buff_power':
        tags.push(`+${stacks * 12}% EFF`);
        break;
      case 'thorns_mesh':
        tags.push(`${stacks * 8}% THORNS`);
        break;
      case 'duration_ext':
        tags.push(`+${stacks}T DUR`);
        break;
      case 'squad_link':
        tags.push('SQUAD LINK');
        break;
      case 'aegis_purge':
        tags.push('AEGIS PURGE');
        break;
    }
  }
  return tags;
}

export interface ComputedAffixEffects {
  totalRanks: number;
  powerMult: number;
  effectiveRange: number;
  critBonusPct: number;
  vsDebuffedDmgMult: number;
  armorPierceFrac: number;
  statusProcBonusPct: number;
  statusDurationBonus: number;
  cooldownTrim: number;
  siphonFrac: number;
  guardCrackChancePct: number;
  echoStrikeChancePct: number;
  arcSplashFrac: number;
  healPowerMult: number;
  lowHpBonusHealFrac: number;
  overhealWardFrac: number;
  regenPulsePct: number;
  allyRadianceFrac: number;
  swiftRecoverySpdPct: number;
  purifyCleanseAll: boolean;
  buffPowerMult: number;
  thornsReflectPct: number;
  buffDurationBonus: number;
  squadLinkFrac: number;
  aegisPurge: boolean;
  tags: string[];
}

export function computeSkillAffixEffects(
  move: MoveDefinition,
  affixes?: SkillAffixMap | null,
): ComputedAffixEffects {
  const s = (id: SkillAffixId) => getSkillAffixStack(affixes, id);
  const powerStacks = s('power_up');
  const critStacks = s('crit_edge');
  const focusStacks = s('precision_focus');
  const pierceStacks = s('armor_pierce');
  const statusStacks = s('status_potency');
  const cdTrimStacks = s('cd_trim');
  const siphonStacks = s('siphon_spark');
  const guardCrackStacks = s('guard_crack');
  const echoStacks = s('echo_strike');
  const splashStacks = s('arc_splash');

  const healPowerStacks = s('heal_power');
  const vitalStacks = s('vital_buffer');
  const wardStacks = s('overheal_ward');
  const regenStacks = s('regen_pulse');
  const radianceStacks = s('ally_radiance');
  const swiftStacks = s('swift_recovery');
  const purifyStacks = s('purify_cleanse');

  const buffPowerStacks = s('buff_power');
  const thornsStacks = s('thorns_mesh');
  const durExtStacks = s('duration_ext');
  const squadLinkStacks = s('squad_link');
  const aegisPurgeStacks = s('aegis_purge');

  return {
    totalRanks: getTotalAffixRanks(affixes),
    powerMult: 1 + powerStacks * 0.1,
    effectiveRange: getSkillEffectiveRange(move, affixes),
    critBonusPct: critStacks * 7,
    vsDebuffedDmgMult: 1 + focusStacks * 0.06,
    armorPierceFrac: Math.min(0.45, pierceStacks * 0.1),
    statusProcBonusPct: statusStacks * 10,
    statusDurationBonus: statusStacks > 0 ? 1 : 0,
    cooldownTrim: cdTrimStacks,
    siphonFrac: siphonStacks * 0.07,
    guardCrackChancePct: guardCrackStacks > 0 ? 22 : 0,
    echoStrikeChancePct: echoStacks > 0 ? 18 : 0,
    arcSplashFrac: splashStacks > 0 ? 0.22 : 0,
    healPowerMult: 1 + healPowerStacks * 0.1,
    lowHpBonusHealFrac: vitalStacks * 0.06,
    overhealWardFrac: wardStacks * 0.08,
    regenPulsePct: regenStacks * 4,
    allyRadianceFrac: radianceStacks * 0.25,
    swiftRecoverySpdPct: swiftStacks > 0 ? 15 : 0,
    purifyCleanseAll: purifyStacks > 0,
    buffPowerMult: 1 + buffPowerStacks * 0.12,
    thornsReflectPct: thornsStacks * 8,
    buffDurationBonus: durExtStacks,
    squadLinkFrac: squadLinkStacks > 0 ? 0.45 : 0,
    aegisPurge: aegisPurgeStacks > 0,
    tags: getAffixSummaryTags(move, affixes),
  };
}

/**
 * Helper to merge legacy `MoveUpgradeMap` rank count with new `slot.affixes` rank count
 * so both old saves and new affix upgrades show accurate combined upgrade ranks.
 */
export function getCombinedSkillRank(
  move: MoveDefinition,
  legacyMoveUpgrades: MoveUpgradeMap | undefined,
  affixes?: SkillAffixMap | null,
): number {
  if (isNeutralBasicStrike(move) || move.upgradeable === false) return 0;
  let legacy = 0;
  const rec = legacyMoveUpgrades?.[move.move_id];
  if (rec) {
    for (const v of Object.values(rec)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        legacy += Math.floor(v);
      }
    }
  }
  return legacy + getTotalAffixRanks(affixes);
}
