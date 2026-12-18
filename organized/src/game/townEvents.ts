// tslint:disable
/* eslint-disable */
import {
  ElementType,
  getSpecies,
  isUntameableSpecies,
  MONSTER_ROSTER,
  PSEUDO_IDS,
} from '../../gameData';
import {getItem, ITEM_BY_ID, ITEM_ROSTER, ItemRarity} from '../../itemsData';
import {
  normalizeRelicCodexId,
  RELIC_CODEX_ORDER,
  RELIC_LORE_META,
  toGameplayRelicId,
} from './relicLore';

export type StreetEventKind = 'glitch_pest' | 'packet_drop' | 'signal_trader';

export interface TraderCodexOffer {
  mode: 'decrypt_relic' | 'decrypt_species' | 'recruit_stray';
  targetId: string | number;
  label: string;
  sublabel: string;
  cost: number;
  claimed?: boolean;
}

export interface StreetEvent {
  id: string;
  kind: StreetEventKind;
  gx: number;
  gy: number;
  rewardCe?: number;
  resolved?: boolean;
  // Signal Trader (#60 Logic-Core) state
  traderRelicIds?: string[]; // Up to 3 Codex IDs drawn strictly from discoveredRelics
  traderPrototypeId?: PrototypeModId;
  traderCodexOffer?: TraderCodexOffer | null;
  traderRerollsUsed?: number;
  traderRelicPurchased?: boolean;
  traderPrototypePurchased?: boolean;
}

export interface KioskDiscountItem {
  kind: 'orb' | 'chip';
  cost: number;
  purchased: boolean;
}

export type PrototypeModId =
  | 'overdrive_pulse'
  | 'echo_surge'
  | 'glass_protocol';

export interface PrototypeModDef {
  id: PrototypeModId;
  name: string;
  shortName: string;
  cost: number;
  upside: string;
  downside: string;
  summary: string;
  accentHex: string;
  badgeClass: string;
  critBonusPct: number;
  spdMult: number;
  ceMult: number;
  playerDmgMult: number;
  playerMaxHpMult: number;
  enemyAtkMult: number;
  enemyHpMult: number;
}

export const PROTOTYPE_MOD_ORDER: PrototypeModId[] = [
  'overdrive_pulse',
  'echo_surge',
  'glass_protocol',
];

export const PROTOTYPE_MODS: Record<PrototypeModId, PrototypeModDef> = {
  overdrive_pulse: {
    id: 'overdrive_pulse',
    name: 'Overdrive Pulse',
    shortName: 'OVERDRIVE',
    cost: 120,
    upside: '+25% Crit & +20% SPD',
    downside: 'Enemies +15% ATK',
    summary: '+25% Crit & +20% SPD / Enemies +15% ATK',
    accentHex: '#22d3ee',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400',
    critBonusPct: 25,
    spdMult: 1.2,
    ceMult: 1,
    playerDmgMult: 1,
    playerMaxHpMult: 1,
    enemyAtkMult: 1.15,
    enemyHpMult: 1,
  },
  echo_surge: {
    id: 'echo_surge',
    name: 'Echo Surge',
    shortName: 'ECHO 2×',
    cost: 120,
    upside: '2× Code Echo gain',
    downside: 'Enemies +18% HP & faster scaling',
    summary: '2× Code Echo gain / Enemies +18% HP & faster scaling',
    accentHex: '#eab308',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400',
    critBonusPct: 0,
    spdMult: 1,
    ceMult: 2,
    playerDmgMult: 1,
    playerMaxHpMult: 1,
    enemyAtkMult: 1.08,
    enemyHpMult: 1.18,
  },
  glass_protocol: {
    id: 'glass_protocol',
    name: 'Glass Protocol',
    shortName: 'GLASS +30%',
    cost: 120,
    upside: '+30% Player Damage',
    downside: '-15% Max HP',
    summary: '+30% Player Damage / -15% Max HP',
    accentHex: '#e879f9',
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400',
    critBonusPct: 0,
    spdMult: 1,
    ceMult: 1,
    playerDmgMult: 1.3,
    playerMaxHpMult: 0.85,
    enemyAtkMult: 1,
    enemyHpMult: 1,
  },
};

export const BOOT_RELIC_PRICES: Record<ItemRarity, number> = {
  COMMON: 150,
  UNCOMMON: 350,
  RARE: 800,
  LEGENDARY: 2000,
};

export const BOOT_RELIC_REROLL_COST = 100;
export const SIGNAL_TRADER_SPECIES_ID = 60; // #60 Logic-Core (DAT)

export function getBootRelicPrice(codexRelicId: string): number {
  const gameplayId = toGameplayRelicId(codexRelicId);
  const item = ITEM_BY_ID[gameplayId] ?? getItem(gameplayId);
  return BOOT_RELIC_PRICES[item.rarity] ?? 150;
}

export interface TownTurretZapFx {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  life: number;
  maxLife: number;
}

export interface TownFloatingPopup {
  id: string;
  wx: number;
  wy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface TownWorkerBubble {
  uid: string;
  buildingId: string;
  wx: number;
  wy: number;
  text: string;
  color: string;
  timer: number;
}

export interface StaffedWorkerVisual {
  uid: string;
  speciesId: number;
  buildingId: string;
  buildingName: string;
  isColosseum: boolean;
  slotIndex: number;
  totalInBuilding: number;
  hasAffinity: boolean;
  wx: number;
  wy: number;
  facing: 'left' | 'right';
}

export function rollTraderRelicsFromDiscovered(
  discoveredRelics: ReadonlyArray<string>,
  excludeIds?: Set<string>,
): string[] {
  const pool = Array.from(
    new Set(
      discoveredRelics
        .map((id) => normalizeRelicCodexId(id))
        .filter((id) => id in RELIC_LORE_META),
    ),
  );
  if (pool.length === 0) return [];
  const preferred =
    excludeIds && pool.length > 3
      ? pool.filter((id) => !excludeIds.has(id))
      : pool;
  const source = preferred.length >= 3 ? [...preferred] : [...pool];
  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }
  return source.slice(0, 3);
}

export function rollTraderCodexOffer(params: {
  discoveredRelics: ReadonlyArray<string>;
  discoveredSpeciesIds: ReadonlyArray<number>;
  kennelSpeciesIds: ReadonlyArray<number>;
  bestFloor: number;
}): TraderCodexOffer | null {
  const discRelics = new Set(
    params.discoveredRelics.map((id) => normalizeRelicCodexId(id)),
  );
  const discSpecies = new Set(params.discoveredSpeciesIds);
  const kennelSet = new Set(params.kennelSpeciesIds);

  const lockedRelics = RELIC_CODEX_ORDER.filter((id) => !discRelics.has(id));
  const lockedSpecies = MONSTER_ROSTER.filter(
    (sp) => !isUntameableSpecies(sp.id) && !discSpecies.has(sp.id),
  );
  const strayRarePool = MONSTER_ROSTER.filter(
    (sp) =>
      !isUntameableSpecies(sp.id) &&
      !kennelSet.has(sp.id) &&
      (sp.rarityCategory === 'Single' ||
        sp.rarityCategory === 'Stage 2' ||
        (params.bestFloor >= 20 && sp.rarityCategory === 'Final') ||
        (params.bestFloor >= 30 && PSEUDO_IDS.includes(sp.id))),
  );

  const options: Array<() => TraderCodexOffer | null> = [];
  if (lockedRelics.length > 0) {
    options.push(() => {
      const pick =
        lockedRelics[Math.floor(Math.random() * lockedRelics.length)];
      const meta = RELIC_LORE_META[pick];
      return {
        mode: 'decrypt_relic',
        targetId: pick,
        label: `Decrypt Relic ${pick}`,
        sublabel: `Unlocks ${meta?.groupBadge ?? 'Relic'} Codex data & Boot-Sector Synthesis`,
        cost: 220,
        claimed: false,
      };
    });
  }
  if (strayRarePool.length > 0) {
    options.push(() => {
      const pick =
        strayRarePool[Math.floor(Math.random() * strayRarePool.length)];
      return {
        mode: 'recruit_stray',
        targetId: pick.id,
        label: `Recruit Stray #${String(pick.id).padStart(3, '0')} ${pick.name}`,
        sublabel: `${pick.types.join('/')} · ${pick.rarityCategory} — Joins Kennel Roster`,
        cost: pick.rarityCategory === 'Pseudo' ? 480 : 320,
        claimed: false,
      };
    });
  }
  if (lockedSpecies.length > 0) {
    options.push(() => {
      const pick =
        lockedSpecies[Math.floor(Math.random() * lockedSpecies.length)];
      return {
        mode: 'decrypt_species',
        targetId: pick.id,
        label: `Decrypt PNGDex #${String(pick.id).padStart(3, '0')}`,
        sublabel: `Logs ${pick.types.join('/')} ${pick.rarityCategory} entry in Codex`,
        cost: 160,
        claimed: false,
      };
    });
  }
  if (options.length === 0) return null;
  return options[Math.floor(Math.random() * options.length)]();
}

export function rollKioskDiscountItem(
  kioskLevel: number,
  workerAffinityPct: number,
): KioskDiscountItem {
  const kind: 'orb' | 'chip' = Math.random() < 0.55 ? 'orb' : 'chip';
  const baseCost = kind === 'orb' ? 45 : 55;
  const levelDiscount = Math.min(20, Math.max(0, kioskLevel - 1) * 4);
  const affDiscount = Math.round(workerAffinityPct * 0.2);
  const cost = Math.max(15, baseCost - levelDiscount - affDiscount);
  return {kind, cost, purchased: false};
}

export interface ColosseumTrialResult {
  victory: boolean;
  challengerSpeciesId: number;
  challengerName: string;
  challengerTypes: ElementType[];
  challengerLevel: number;
  squadPower: number;
  enemyPower: number;
  ceReward: number;
  discoveredRelicId: string | null;
  discoveredRelicName: string | null;
  alreadyHadRelic: boolean;
  battleLog: string[];
}

export function runColosseumAlphaTrial(params: {
  bestFloor: number;
  colosseumLevel: number;
  isLinked: boolean;
  workerAffinityPct: number;
  champions: Array<{speciesId: number; name: string; types: ElementType[]}>;
  discoveredRelics: ReadonlyArray<string>;
  championCircuitSynergy: boolean;
}): ColosseumTrialResult {
  const effFloor = Math.max(5, params.bestFloor);
  const challengerLevel = Math.min(
    60,
    Math.max(8, Math.round(effFloor * 0.75 + params.colosseumLevel * 3)),
  );
  const pool = MONSTER_ROSTER.filter(
    (sp) =>
      !isUntameableSpecies(sp.id) &&
      (effFloor >= 45
        ? sp.rarityCategory === 'Legend' || sp.rarityCategory === 'Pseudo'
        : effFloor >= 20
          ? sp.rarityCategory === 'Final' || sp.rarityCategory === 'Pseudo'
          : sp.rarityCategory === 'Stage 2' || sp.rarityCategory === 'Single'),
  );
  const fallbackPool = MONSTER_ROSTER.filter((sp) => !isUntameableSpecies(sp.id));
  const challenger =
    (pool.length > 0 ? pool : fallbackPool)[
      Math.floor(Math.random() * (pool.length > 0 ? pool : fallbackPool).length)
    ] ?? getSpecies(1);

  const champCount = Math.max(1, params.champions.length);
  const champBst = params.champions.reduce(
    (sum, c) => sum + getSpecies(c.speciesId).bst,
    0,
  );
  const squadPower = Math.round(
    (champBst / champCount +
      params.colosseumLevel * 55 +
      (params.isLinked ? 45 : 0) +
      params.workerAffinityPct * 2.5 +
      (params.championCircuitSynergy ? 60 : 0)) *
      (0.95 + Math.random() * 0.22),
  );
  const enemyPower = Math.round(
    (challenger.bst * 0.82 + challengerLevel * 6) * (0.9 + Math.random() * 0.16),
  );
  const victory = squadPower >= enemyPower * 0.82;

  const baseCe = 45 + Math.round(effFloor * 2.2) + params.colosseumLevel * 18;
  const mult =
    1 +
    (params.isLinked ? 0.1 : 0) +
    params.workerAffinityPct / 100 +
    (params.championCircuitSynergy ? 0.25 : 0);
  const ceReward = Math.max(
    25,
    Math.round(baseCe * mult * (victory ? 1 : 0.45)),
  );

  // Guaranteed Relic discovery on victory (prefers undiscovered relic first!)
  let discoveredRelicId: string | null = null;
  let discoveredRelicName: string | null = null;
  let alreadyHadRelic = false;
  if (victory) {
    const discSet = new Set(
      params.discoveredRelics.map((id) => normalizeRelicCodexId(id)),
    );
    const undiscovered = RELIC_CODEX_ORDER.filter((id) => !discSet.has(id));
    if (undiscovered.length > 0) {
      discoveredRelicId =
        undiscovered[Math.floor(Math.random() * undiscovered.length)];
      discoveredRelicName =
        RELIC_LORE_META[discoveredRelicId]?.name ?? discoveredRelicId;
      alreadyHadRelic = false;
    } else {
      const anyItem =
        ITEM_ROSTER[Math.floor(Math.random() * ITEM_ROSTER.length)];
      discoveredRelicId = normalizeRelicCodexId(anyItem.id);
      discoveredRelicName = anyItem.name;
      alreadyHadRelic = true;
    }
  }

  const leadName = params.champions[0]?.name ?? 'Squad Vanguard';
  const battleLog: string[] = [
    `ALPHA TRIAL INITIATED: Lv.${challengerLevel} ${challenger.name} (${challenger.types.join('/')}) enters the Colosseum!`,
    `${leadName} & arena squad surge forward (Combat Rating ${squadPower} vs ${enemyPower}).`,
    victory
      ? `${leadName} lands a decisive Cyber-Finish! Alpha ${challenger.name} yields — +${ceReward} CE awarded!`
      : `Alpha ${challenger.name} held the arena! Salvage payout: +${ceReward} CE (staff VOL/VIR workers to boost power!).`,
  ];
  if (victory && discoveredRelicId && discoveredRelicName) {
    battleLog.push(
      alreadyHadRelic
        ? `Arena Trophy Vault yielded duplicate Relic ${discoveredRelicId} (${discoveredRelicName}) — converted to bonus CE!`
        : `★ GUARANTEED RELIC DISCOVERY: Unlocked ${discoveredRelicId} — ${discoveredRelicName} in Relic Codex!`,
    );
  }

  return {
    victory,
    challengerSpeciesId: challenger.id,
    challengerName: challenger.name,
    challengerTypes: [...challenger.types],
    challengerLevel,
    squadPower,
    enemyPower,
    ceReward: victory && alreadyHadRelic ? ceReward + 40 : ceReward,
    discoveredRelicId,
    discoveredRelicName,
    alreadyHadRelic,
    battleLog,
  };
}
