// tslint:disable
/* eslint-disable */
import {AllElementType, ElementType} from './gameData';

export type ItemRarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'LEGENDARY';

export interface RogueliteItem {
  id: string;
  name: string;
  rarity: ItemRarity;
  focus: string;
  description: string;
  shortEffect: string;
  resistType?: ElementType;
  statBoostKey?: 'HP' | 'STR' | 'INT' | 'DEF' | 'WIL' | 'SPD';
}

export interface RunItemStack {
  itemId: string;
  stacks: number;
}

export interface RarityStyle {
  label: string;
  cardBorder: string;
  cardBg: string;
  badgeClass: string;
  titleColor: string;
  accentHex: string;
}

export const RARITY_STYLES: Record<ItemRarity, RarityStyle> = {
  COMMON: {
    label: 'COMMON',
    cardBorder: 'border-green-500/75 hover:border-green-400',
    cardBg: 'bg-green-500/15 hover:bg-green-500/20',
    badgeClass: 'bg-green-500/15 text-green-400 border-green-500',
    titleColor: 'text-green-400',
    accentHex: '#22c55e',
  },
  UNCOMMON: {
    label: 'UNCOMMON',
    cardBorder: 'border-blue-500/80 hover:border-blue-400',
    cardBg: 'bg-blue-500/15 hover:bg-blue-500/20',
    badgeClass: 'bg-blue-500/15 text-blue-400 border-blue-500',
    titleColor: 'text-blue-400',
    accentHex: '#3b82f6',
  },
  RARE: {
    label: 'RARE',
    cardBorder: 'border-purple-500/85 hover:border-purple-400',
    cardBg: 'bg-purple-500/15 hover:bg-purple-500/25',
    badgeClass: 'bg-purple-500/15 text-purple-400 border-purple-500',
    titleColor: 'text-purple-400',
    accentHex: '#a855f7',
  },
  LEGENDARY: {
    label: 'LEGENDARY',
    cardBorder:
      'border-yellow-500 hover:border-yellow-400 shadow-[0_0_20px_rgba(234,179,8,0.28)]',
    cardBg: 'bg-yellow-500/15 hover:bg-yellow-500/25',
    badgeClass: 'bg-yellow-500/15 text-yellow-400 border-yellow-500',
    titleColor: 'text-yellow-400',
    accentHex: '#eab308',
  },
};

/**
 * Complete 40-Item Roguelite Roster (6 Legendary, 8 Rare, 12 Uncommon, 14 Common).
 * Normalized BUG -> GLI (UC8) and FIR -> WRD (UC11) to align with the 13-type chart.
 */
export const ITEM_ROSTER: RogueliteItem[] = [
  // =========================================================================
  // LEGENDARY ITEMS (6)
  // =========================================================================
  {
    id: 'L1',
    name: 'The Corruption Engine',
    rarity: 'LEGENDARY',
    focus: 'DOT Amplifier & Jump',
    description:
      'Amplifies all enemy Burn, Poison, and Corruption DOT damage by +50% (+50%/stack) and jumps ticking DOTs to adjacent foes (or cascades a bonus DOT on isolated targets).',
    shortEffect: '+50% DOT dmg + Jump/Cascade',
  },
  {
    id: 'L2',
    name: 'The Defrag Protocol',
    rarity: 'LEGENDARY',
    focus: 'Risk/Reward',
    description:
      'Every player-side attack rolls 50/50: +200% damage (3.0x DEFRAG!) or -50% damage (0.5x). Extra stacks boost high roll by +50%.',
    shortEffect: '50% 3.0x Dmg / 50% 0.5x Dmg',
  },
  {
    id: 'L3',
    name: 'The Core Resurgence',
    rarity: 'LEGENDARY',
    focus: 'One-Time Life',
    description:
      'Once per floor per party member (per stack), lethal damage revives at 50% Max HP and grants +50% Damage for the rest of that floor.',
    shortEffect: 'Revive 50% HP +50% Dmg / floor',
  },
  {
    id: 'L4',
    name: 'The Triple Gateway',
    rarity: 'LEGENDARY',
    focus: 'Type Mastery',
    description:
      'Immediately picks a random type your leader lacks and permanently unlocks 3 moves of that type for your run move pool.',
    shortEffect: 'Unlock 3 off-type moves now',
  },
  {
    id: 'L5',
    name: 'The Echo Accelerator',
    rarity: 'LEGENDARY',
    focus: 'Metagame',
    description:
      'Increases all Code Echoes (CE) earned from kills, pickups, floors, and salvage during this run by +25% per stack.',
    shortEffect: '+25% all Code Echoes (CE)',
  },
  {
    id: 'L6',
    name: 'The Paradox Script',
    rarity: 'LEGENDARY',
    focus: 'Critical Sustain',
    description:
      'Every Critical Hit restores 25% of damage dealt (+25%/stack, max 75%, min 1 HP) to the attacking party member.',
    shortEffect: 'Crits heal 25% of dmg dealt',
  },

  // =========================================================================
  // RARE ITEMS (8)
  // =========================================================================
  {
    id: 'R1',
    name: 'Thermal Coil',
    rarity: 'RARE',
    focus: 'On-Hit Burn',
    description:
      '25% chance (+10%/extra stack) on player-side attacks to inflict Burn (HEA DOT, 3t).',
    shortEffect: '25% on-hit Burn (3t)',
  },
  {
    id: 'R2',
    name: 'Venom Sac',
    rarity: 'RARE',
    focus: 'On-Hit Poison',
    description:
      '25% chance (+10%/extra stack) on player-side attacks to inflict Poison (BIO DOT, 3t).',
    shortEffect: '25% on-hit Poison (3t)',
  },
  {
    id: 'R3',
    name: 'Tidal Residue',
    rarity: 'RARE',
    focus: 'On-Hit Slow',
    description:
      '25% chance (+10%/extra stack) on player-side attacks to inflict Slow (-35% SPD, 3t).',
    shortEffect: '25% on-hit Slow (3t)',
  },
  {
    id: 'R4',
    name: 'Virulent Shard',
    rarity: 'RARE',
    focus: 'On-Hit Corrupt',
    description:
      '25% chance (+10%/extra stack) on player-side attacks to inflict spreading Corruption (VIR DOT, 3t).',
    shortEffect: '25% on-hit Corruption (3t)',
  },
  {
    id: 'R5',
    name: 'Capacitor Spike',
    rarity: 'RARE',
    focus: 'On-Hit Stun',
    description:
      '25% chance (+10%/extra stack, max 60%) on attacks to Stun the target (respecting boss stun immunity).',
    shortEffect: '25% on-hit Stun (1t)',
  },
  {
    id: 'R6',
    name: 'Crit Conduit',
    rarity: 'RARE',
    focus: 'Crit Heal',
    description:
      '30% chance per stack (max 90%) on Critical Hit to restore 15% Max HP to the attacker.',
    shortEffect: '30% on Crit -> Heal 15% HP',
  },
  {
    id: 'R7',
    name: 'Catalyst Drive',
    rarity: 'RARE',
    focus: 'Dual-Type Fusion',
    description:
      'Dual-type PNGMons evaluate typed attacks using BOTH of their types, taking the strongest coverage & synergy bonus.',
    shortEffect: 'Dual-type attacks fuse coverage',
  },
  {
    id: 'R8',
    name: 'First Strike Algorithm',
    rarity: 'RARE',
    focus: 'Extra Turn',
    description:
      '10% chance per stack (max 50%) when the leader attacks to trigger FIRST STRIKE — enemies skip their counter-turn!',
    shortEffect: '10% attack -> Free Extra Turn',
  },

  // =========================================================================
  // UNCOMMON ITEMS (12)
  // =========================================================================
  {
    id: 'UC1',
    name: 'Heat-Sink Band',
    rarity: 'UNCOMMON',
    focus: 'HEA Resist',
    description:
      'Grants +25% Damage Resistance (0.75x incoming, stacks multiplicatively) against Heat (HEA) attacks.',
    shortEffect: '+25% DR vs HEA attacks',
    resistType: 'HEA',
  },
  {
    id: 'UC2',
    name: 'Flow-Stabilizer',
    rarity: 'UNCOMMON',
    focus: 'FLO Resist',
    description:
      'Grants +25% Damage Resistance (0.75x incoming, stacks multiplicatively) against Flow (FLO) attacks.',
    shortEffect: '+25% DR vs FLO attacks',
    resistType: 'FLO',
  },
  {
    id: 'UC3',
    name: 'Volt-Insulator',
    rarity: 'UNCOMMON',
    focus: 'VOL Resist',
    description:
      'Grants +25% Damage Resistance (0.75x incoming, stacks multiplicatively) against Volt (VOL) attacks.',
    shortEffect: '+25% DR vs VOL attacks',
    resistType: 'VOL',
  },
  {
    id: 'UC4',
    name: 'Bio-Quarantine',
    rarity: 'UNCOMMON',
    focus: 'BIO Resist',
    description:
      'Grants +25% Damage Resistance (0.75x incoming, stacks multiplicatively) against Bio (BIO) attacks.',
    shortEffect: '+25% DR vs BIO attacks',
    resistType: 'BIO',
  },
  {
    id: 'UC5',
    name: 'Mineral-Hardener',
    rarity: 'UNCOMMON',
    focus: 'MIN Resist',
    description:
      'Grants +25% Damage Resistance (0.75x incoming, stacks multiplicatively) against Mineral (MIN) attacks.',
    shortEffect: '+25% DR vs MIN attacks',
    resistType: 'MIN',
  },
  {
    id: 'UC6',
    name: 'Fab-Scrap Plate',
    rarity: 'UNCOMMON',
    focus: 'FAB Resist',
    description:
      'Grants +25% Damage Resistance (0.75x incoming, stacks multiplicatively) against Fabricated (FAB) attacks.',
    shortEffect: '+25% DR vs FAB attacks',
    resistType: 'FAB',
  },
  {
    id: 'UC7',
    name: 'Apparition-Veil',
    rarity: 'UNCOMMON',
    focus: 'APP Resist',
    description:
      'Grants +25% Damage Resistance (0.75x incoming, stacks multiplicatively) against Apparition (APP) attacks.',
    shortEffect: '+25% DR vs APP attacks',
    resistType: 'APP',
  },
  {
    id: 'UC8',
    name: 'Bug-Patch',
    rarity: 'UNCOMMON',
    focus: 'GLI Resist',
    description:
      'Grants +25% Damage Resistance (0.75x incoming, stacks multiplicatively) against Glitch (GLI) attacks.',
    shortEffect: '+25% DR vs GLI attacks',
    resistType: 'GLI',
  },
  {
    id: 'UC9',
    name: 'Data-Encryptor',
    rarity: 'UNCOMMON',
    focus: 'DAT Resist',
    description:
      'Grants +25% Damage Resistance (0.75x incoming, stacks multiplicatively) against Data (DAT) attacks.',
    shortEffect: '+25% DR vs DAT attacks',
    resistType: 'DAT',
  },
  {
    id: 'UC10',
    name: 'Occult-Warding',
    rarity: 'UNCOMMON',
    focus: 'OCC Resist',
    description:
      'Grants +25% Damage Resistance (0.75x incoming, stacks multiplicatively) against Occult (OCC) attacks.',
    shortEffect: '+25% DR vs OCC attacks',
    resistType: 'OCC',
  },
  {
    id: 'UC11',
    name: 'Firewall-Bypass',
    rarity: 'UNCOMMON',
    focus: 'WRD Resist',
    description:
      'Grants +25% Damage Resistance (0.75x incoming, stacks multiplicatively) against Ward (WRD) attacks.',
    shortEffect: '+25% DR vs WRD attacks',
    resistType: 'WRD',
  },
  {
    id: 'UC12',
    name: 'Code Scraper',
    rarity: 'UNCOMMON',
    focus: 'Progression',
    description:
      'Increases XP gained from all defeated wild PNGMons and Bosses by +15% per stack.',
    shortEffect: '+15% Monster XP gained',
  },

  // =========================================================================
  // COMMON ITEMS (14)
  // =========================================================================
  {
    id: 'C1',
    name: 'Data Boost Chip',
    rarity: 'COMMON',
    focus: 'Party Max HP',
    description:
      'Permanently boosts whole-party Max HP by +15% per stack for this run (immediately heals the gained HP).',
    shortEffect: '+15% Party Max HP',
    statBoostKey: 'HP',
  },
  {
    id: 'C2',
    name: 'Vector Edge',
    rarity: 'COMMON',
    focus: 'Party STR',
    description:
      'Permanently boosts whole-party STR (ATK) by +15% per stack for this run.',
    shortEffect: '+15% Party STR',
    statBoostKey: 'STR',
  },
  {
    id: 'C3',
    name: 'Aether Amplifier',
    rarity: 'COMMON',
    focus: 'Party INT',
    description:
      'Permanently boosts whole-party INT (SPATK) by +15% per stack for this run.',
    shortEffect: '+15% Party INT',
    statBoostKey: 'INT',
  },
  {
    id: 'C4',
    name: 'Secure Firewall',
    rarity: 'COMMON',
    focus: 'Party DEF',
    description:
      'Permanently boosts whole-party DEF by +15% per stack for this run.',
    shortEffect: '+15% Party DEF',
    statBoostKey: 'DEF',
  },
  {
    id: 'C5',
    name: 'Digital Shell',
    rarity: 'COMMON',
    focus: 'Party WIL',
    description:
      'Permanently boosts whole-party WIL (SPDEF) by +15% per stack for this run.',
    shortEffect: '+15% Party WIL',
    statBoostKey: 'WIL',
  },
  {
    id: 'C6',
    name: 'Packet Accelerator',
    rarity: 'COMMON',
    focus: 'Party SPD',
    description:
      'Permanently boosts whole-party SPD by +15% per stack for this run.',
    shortEffect: '+15% Party SPD',
    statBoostKey: 'SPD',
  },
  {
    id: 'C7',
    name: 'Healing Node',
    rarity: 'COMMON',
    focus: 'Healing Power',
    description:
      'Increases effectiveness of all healing skills, HP regen, and Healing Orbs by +15% per stack.',
    shortEffect: '+15% Healing & Orbs',
  },
  {
    id: 'C8',
    name: 'Echo Magnet',
    rarity: 'COMMON',
    focus: 'Bonus CE Drops',
    description:
      '+25% chance per stack on every enemy kill to drop bonus Code Echoes (+35% CE, min +2).',
    shortEffect: '+25% bonus CE drop on kill',
  },
  {
    id: 'C9',
    name: 'Material Compressor',
    rarity: 'COMMON',
    focus: 'Economy & Bag',
    description:
      'Reduces Chest Reroll costs by 5% per stack (min -1 CE) and restores +1 Healing Orb or ATK Chip every 5 floors cleared.',
    shortEffect: '-5% Reroll + Bag charge / 5F',
  },
  {
    id: 'C10',
    name: 'Debuff Injector',
    rarity: 'COMMON',
    focus: 'Status Potency',
    description:
      'Increases player debuff/DOT potency by +15%, status proc chance by +10%, and adds +15% chance per stack for +1 bonus turn duration.',
    shortEffect: '+15% DOT/Debuff +10% proc +dur',
  },
  {
    id: 'C11',
    name: 'Defense Script',
    rarity: 'COMMON',
    focus: 'Debuff Ward',
    description:
      '10% chance per stack (max 70%) to completely negate any incoming enemy debuff or DOT.',
    shortEffect: '10% negate enemy debuffs',
  },
  {
    id: 'C12',
    name: 'Guardian Bit',
    rarity: 'COMMON',
    focus: 'Flat Armor',
    description:
      'Grants -2 Flat Damage Reduction per stack (min 1 damage taken) against all incoming enemy hits.',
    shortEffect: '-2 Flat Damage Taken',
  },
  {
    id: 'C13',
    name: 'Core Deflect',
    rarity: 'COMMON',
    focus: 'Ricochet',
    description:
      '10% chance per stack (max 50%) when hit by an enemy attack to deflect it onto another visible enemy (or back at the attacker).',
    shortEffect: '10% deflect enemy attacks',
  },
  {
    id: 'C14',
    name: 'System Cache',
    rarity: 'COMMON',
    focus: 'Floor Surge',
    description:
      'Automatically grants +20% (+20%/stack) to a random stat (STR/DEF/INT/WIL/SPD) for the first 3 turns of every floor & Boss stage.',
    shortEffect: '+20% random stat 3t / floor',
  },
];

export const ITEM_BY_ID: Record<string, RogueliteItem> = Object.fromEntries(
  ITEM_ROSTER.map((item) => [item.id, item]),
);

const ITEMS_BY_RARITY: Record<ItemRarity, RogueliteItem[]> = {
  COMMON: ITEM_ROSTER.filter((i) => i.rarity === 'COMMON'),
  UNCOMMON: ITEM_ROSTER.filter((i) => i.rarity === 'UNCOMMON'),
  RARE: ITEM_ROSTER.filter((i) => i.rarity === 'RARE'),
  LEGENDARY: ITEM_ROSTER.filter((i) => i.rarity === 'LEGENDARY'),
};

export function getItem(itemId: string): RogueliteItem {
  return ITEM_BY_ID[itemId] ?? ITEM_ROSTER[0];
}

export function getItemStack(
  runItems: RunItemStack[],
  itemId: string,
): number {
  return runItems.find((s) => s.itemId === itemId)?.stacks ?? 0;
}

export function getTotalRelicCount(runItems: RunItemStack[]): number {
  let total = 0;
  for (const s of runItems) total += s.stacks;
  return total;
}

export function addRunItem(
  runItems: RunItemStack[],
  itemId: string,
): RunItemStack[] {
  const existingIdx = runItems.findIndex((s) => s.itemId === itemId);
  if (existingIdx >= 0) {
    return runItems.map((s, idx) =>
      idx === existingIdx ? {...s, stacks: s.stacks + 1} : s,
    );
  }
  return [...runItems, {itemId, stacks: 1}];
}

export type ChestTier =
  | 'NORMAL'
  | 'MINI_BOSS_1'
  | 'MINI_BOSS_2'
  | 'MINI_BOSS_3'
  | 'MINI_BOSS_4';

function pickRarityForChest(floor: number, tier: ChestTier): ItemRarity {
  const roll = Math.random() * 100;
  if (tier === 'MINI_BOSS_1') {
    // Floor 5 Boss Chest: exclusively Rare & Legendary!
    return roll < 30 ? 'LEGENDARY' : 'RARE';
  }
  if (tier === 'MINI_BOSS_2') {
    // Floor 10 Boss Chest: Rare & Legendary!
    return roll < 45 ? 'LEGENDARY' : 'RARE';
  }
  if (tier === 'MINI_BOSS_3') {
    // Floor 15 Boss Chest: strongly weighted toward Legendary/Rare!
    return roll < 60 ? 'LEGENDARY' : 'RARE';
  }
  if (tier === 'MINI_BOSS_4') {
    // Floor 20+ Legendary Guardian Boss Chest: 75% (82% on F50+) Legendary / Rare!
    const legThreshold = floor >= 50 ? 82 : 75;
    return roll < legThreshold ? 'LEGENDARY' : 'RARE';
  }
  if (floor <= 4) {
    if (roll < 4) return 'LEGENDARY';
    if (roll < 16) return 'RARE';
    if (roll < 44) return 'UNCOMMON';
    return 'COMMON';
  }
  if (floor <= 9) {
    if (roll < 8) return 'LEGENDARY';
    if (roll < 26) return 'RARE';
    if (roll < 56) return 'UNCOMMON';
    return 'COMMON';
  }
  if (floor <= 14) {
    if (roll < 14) return 'LEGENDARY';
    if (roll < 40) return 'RARE';
    if (roll < 70) return 'UNCOMMON';
    return 'COMMON';
  }
  if (floor <= 19) {
    if (roll < 20) return 'LEGENDARY';
    if (roll < 52) return 'RARE';
    if (roll < 80) return 'UNCOMMON';
    return 'COMMON';
  }
  if (floor <= 40) {
    // Deep Apex Floors 21-40: rich Rare & Legendary odds
    if (roll < 28) return 'LEGENDARY';
    if (roll < 62) return 'RARE';
    if (roll < 86) return 'UNCOMMON';
    return 'COMMON';
  }
  // Abyssal Deep Floors 41-100: top-tier Rare & Legendary odds
  if (roll < 34) return 'LEGENDARY';
  if (roll < 70) return 'RARE';
  if (roll < 90) return 'UNCOMMON';
  return 'COMMON';
}

/**
 * Rolls 3 distinct items from the 40-item roster using floor-scaled rarity weights.
 */
export function rollChestChoices(
  floor: number,
  tier: ChestTier,
  excludeIds?: Set<string>,
): RogueliteItem[] {
  const picked: RogueliteItem[] = [];
  const used = new Set<string>(excludeIds ? Array.from(excludeIds) : []);
  const allowPool =
    tier === 'NORMAL'
      ? ITEM_ROSTER
      : [...ITEMS_BY_RARITY.LEGENDARY, ...ITEMS_BY_RARITY.RARE];

  for (let i = 0; i < 3; i++) {
    let chosen: RogueliteItem | null = null;
    for (let attempt = 0; attempt < 24; attempt++) {
      const rarity = pickRarityForChest(floor, tier);
      const bucket = ITEMS_BY_RARITY[rarity].filter((it) => !used.has(it.id));
      if (bucket.length > 0) {
        chosen = bucket[Math.floor(Math.random() * bucket.length)];
        break;
      }
    }
    if (!chosen) {
      const fallback = allowPool.filter((it) => !used.has(it.id));
      if (fallback.length > 0) {
        chosen = fallback[Math.floor(Math.random() * fallback.length)];
      } else {
        const anyUnused = ITEM_ROSTER.filter(
          (it) => !picked.some((p) => p.id === it.id),
        );
        chosen =
          anyUnused[Math.floor(Math.random() * anyUnused.length)] ??
          ITEM_ROSTER[i];
      }
    }
    used.add(chosen.id);
    picked.push(chosen);
  }
  return picked;
}

export function getChestRerollCost(
  floor: number,
  rerollsUsed: number,
  runItems: RunItemStack[],
): number {
  const effectiveFloor =
    Math.min(floor, 30) * 1.5 + Math.max(0, floor - 30) * 0.55;
  const base = Math.max(
    4,
    Math.round((5 + effectiveFloor) * Math.pow(1.4, rerollsUsed)),
  );
  const c9 = getItemStack(runItems, 'C9');
  if (c9 <= 0) return base;
  const pctDiscount = Math.min(0.65, c9 * 0.05);
  const reduced = Math.round(base * (1 - pctDiscount));
  return Math.max(1, Math.min(base - 1, reduced));
}

export function getChestSalvageBaseCe(
  floor: number,
  tier: ChestTier,
): number {
  if (tier === 'MINI_BOSS_4') {
    return Math.min(80, 36 + Math.max(0, Math.floor((floor - 20) / 5)) * 4);
  }
  if (tier === 'MINI_BOSS_3') return 28;
  if (tier === 'MINI_BOSS_2') return 20;
  if (tier === 'MINI_BOSS_1') return 14;
  return Math.min(95, Math.max(4, Math.round(4 + floor * 0.85)));
}

export interface RunItemStatMultipliers {
  hpMult: number;
  strMult: number;
  intMult: number;
  defMult: number;
  wilMult: number;
  spdMult: number;
}

export function getRunItemStatMultipliers(
  runItems: RunItemStack[],
): RunItemStatMultipliers {
  return {
    hpMult: 1 + getItemStack(runItems, 'C1') * 0.15,
    strMult: 1 + getItemStack(runItems, 'C2') * 0.15,
    intMult: 1 + getItemStack(runItems, 'C3') * 0.15,
    defMult: 1 + getItemStack(runItems, 'C4') * 0.15,
    wilMult: 1 + getItemStack(runItems, 'C5') * 0.15,
    spdMult: 1 + getItemStack(runItems, 'C6') * 0.15,
  };
}

const RESIST_ITEM_BY_TYPE: Partial<Record<AllElementType, string>> = {
  HEA: 'UC1',
  FLO: 'UC2',
  VOL: 'UC3',
  BIO: 'UC4',
  MIN: 'UC5',
  FAB: 'UC6',
  APP: 'UC7',
  GLI: 'UC8',
  DAT: 'UC9',
  OCC: 'UC10',
  WRD: 'UC11',
};

export function getRunItemTypeResistMult(
  runItems: RunItemStack[],
  incomingType: AllElementType | 'NEUTRAL',
): number {
  if (incomingType === 'NEUTRAL') return 1;
  const itemId = RESIST_ITEM_BY_TYPE[incomingType];
  if (!itemId) return 1;
  const stacks = getItemStack(runItems, itemId);
  if (stacks <= 0) return 1;
  return Math.pow(0.75, stacks);
}
