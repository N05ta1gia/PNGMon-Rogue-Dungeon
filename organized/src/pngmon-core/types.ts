// tslint:disable
/* eslint-disable */
/**
 * PNGMon Core — 13-Type System, Roles, Visual Palettes & Unified Damage Math.
 * Zero outbound dependencies; drop-in reusable across any PNGMon title.
 */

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
export type MoveElementType = AllElementType | 'NEUTRAL';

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

export const TYPE_CHART: Record<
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

export function formatHpPercent(hp: number, maxHp: number): string {
  if (!Number.isFinite(hp) || !Number.isFinite(maxHp) || hp <= 0 || maxHp <= 0) {
    return '0%';
  }
  return `${Math.max(1, Math.min(100, Math.round((hp / maxHp) * 100)))}%`;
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
 *     steep progressive reduction `Math.max(0.16, Math.pow(ratio, 1.85))`.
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
 * Unsquished 10x Combat Damage Formula powered by `computeDefenseMitigation`.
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
