// tslint:disable
/* eslint-disable */
import {BossKind, FloorMap} from '../../gameData';

/**
 * 6-Zone Progressive Printed Circuit Board (PCB) Dungeon Floor Renderer for PNGMon Mainframe Delve.
 *
 * Progresses across 6 authentic FR-4 solder-mask PCB color zones over 25 floors:
 *   - Floors 1–4:  BLACK PCB  (Matte Obsidian-Black Board + silver-slate traces, gold pads, white silkscreen)
 *   - Floors 5–8:  WHITE PCB  (Ceramic Pearl-White Board + slate-blue traces, amber-gold pads, charcoal silkscreen)
 *   - Floors 9–12: YELLOW PCB (Industrial Amber-Yellow Board + brass traces, chrome/tin pads, dark ink silkscreen)
 *   - Floors 13–16: GREEN PCB (Classic Motherboard Emerald-Green Board + emerald traces, gold pads, white silkscreen)
 *   - Floors 17–20: RED PCB   (High-Performance Crimson-Red Board + scarlet traces, gold pads, white silkscreen)
 *   - Floors 21–25: BLUE PCB  (Endgame Royal Cobalt-Blue Board + cerulean traces, gold pads, white silkscreen)
 *
 * Performance:
 * - Bounded offscreen stamp cache keyed by theme ID + tile topology (ZERO `shadowBlur`) for locked 60fps on 84x60 floors.
 * - Lightweight animated signal pulses gliding along connected visible floor traces.
 */

export type PcbThemeId =
  | 'BLACK'
  | 'WHITE'
  | 'YELLOW'
  | 'GREEN'
  | 'RED'
  | 'BLUE';

export interface PcbTheme {
  id: PcbThemeId;
  shortLabel: string;
  sectorName: string;
  floorRange: string;
  isLightBoard: boolean;
  // Substrate & Boss Arena Substrate
  substrateA: string;
  substrateB: string;
  bossSubstrateA: string;
  bossSubstrateB: string;
  finalBossSubstrateA: string;
  finalBossSubstrateB: string;
  weaveH: string;
  weaveV: string;
  seamStroke: string;
  edgeShadow: string;
  wallGroundRail: string;
  // Connected 45° Traces
  traceMain: string;
  traceSub: string;
  bossTraceMain: string;
  bossTraceSub: string;
  traceHighlight: string;
  traceBorder: string | null;
  // Solder Pads & Sockets
  padRing: string;
  padHighlight: string;
  padRim: string | null;
  altPadRing: string;
  altPadHighlight: string;
  pinHole: string;
  socketBody: string;
  socketInner: string;
  socketBorder: string;
  socketNotch: string;
  mountHoleBorder: string;
  // Silkscreen
  silkStroke: string;
  silkText: string;
  silkDot: string;
  // Signal Pulses
  pulsePrimaryWake: string;
  pulsePrimaryHead: string;
  pulseSecondaryWake: string;
  pulseSecondaryHead: string;
  // Minimap, Expanded Floor Map & Fog
  minimapLit: string;
  minimapBossLit: string;
  minimapSeen: string;
  minimapGridStroke: string;
  fogOverlay: string;
  // Top HUD Stratum Pill Styling
  hudDotColor: string;
  hudBadgeClass: string;
}

export const PCB_THEMES: Record<PcbThemeId, PcbTheme> = {
  BLACK: {
    id: 'BLACK',
    shortLabel: 'BLACK',
    sectorName: 'Matte Black PCB Sector',
    floorRange: 'F1-F4',
    isLightBoard: false,
    substrateA: '#171b22',
    substrateB: '#1d222b',
    bossSubstrateA: '#13171e',
    bossSubstrateB: '#181d26',
    finalBossSubstrateA: '#11141a',
    finalBossSubstrateB: '#161a22',
    weaveH: 'rgba(37, 43, 54, 0.62)',
    weaveV: 'rgba(45, 53, 66, 0.38)',
    seamStroke: 'rgba(17, 20, 26, 0.56)',
    edgeShadow: '#11141a',
    wallGroundRail: 'rgba(85, 100, 124, 0.72)',
    traceSub: '#3c4759',
    traceMain: '#55647c',
    bossTraceSub: '#343e4f',
    bossTraceMain: '#4a586e',
    traceHighlight: 'rgba(56, 189, 248, 0.36)',
    traceBorder: null,
    padRing: '#eab308',
    padHighlight: '#facc15',
    padRim: null,
    altPadRing: '#94a3b8',
    altPadHighlight: '#e2e8f0',
    pinHole: '#04070d',
    socketBody: '#0b0e14',
    socketInner: '#11161f',
    socketBorder: '#334155',
    socketNotch: '#242c3a',
    mountHoleBorder: '#475569',
    silkStroke: 'rgba(226, 232, 240, 0.42)',
    silkText: 'rgba(226, 232, 240, 0.66)',
    silkDot: 'rgba(241, 245, 249, 0.76)',
    pulsePrimaryWake: 'rgba(56, 189, 248, 0.38)',
    pulsePrimaryHead: 'rgba(224, 242, 254, 0.92)',
    pulseSecondaryWake: 'rgba(250, 204, 21, 0.36)',
    pulseSecondaryHead: 'rgba(254, 240, 138, 0.90)',
    minimapLit: '#343f52',
    minimapBossLit: '#3e4a60',
    minimapSeen: '#1b2029',
    minimapGridStroke: 'rgba(9, 12, 18, 0.50)',
    fogOverlay: 'rgba(4, 7, 13, 0.64)',
    hudDotColor: '#1f2937',
    hudBadgeClass: 'bg-slate-900/95 border-slate-400/75 text-slate-200',
  },
  WHITE: {
    id: 'WHITE',
    shortLabel: 'WHITE',
    sectorName: 'Ceramic White PCB Sector',
    floorRange: 'F5-F8',
    isLightBoard: true,
    substrateA: '#cbd3df',
    substrateB: '#d8e0eb',
    bossSubstrateA: '#c2cbd8',
    bossSubstrateB: '#cfd8e5',
    finalBossSubstrateA: '#bcc5d4',
    finalBossSubstrateB: '#c9d2e0',
    weaveH: 'rgba(188, 198, 212, 0.82)',
    weaveV: 'rgba(174, 184, 200, 0.56)',
    seamStroke: 'rgba(148, 163, 184, 0.54)',
    edgeShadow: '#aeb8c8',
    wallGroundRail: 'rgba(100, 116, 139, 0.74)',
    traceSub: '#8d9db3',
    traceMain: '#64748b',
    bossTraceSub: '#7e8fa6',
    bossTraceMain: '#526278',
    traceHighlight: 'rgba(2, 132, 199, 0.42)',
    traceBorder: null,
    padRing: '#d97706',
    padHighlight: '#f59e0b',
    padRim: 'rgba(69, 26, 3, 0.42)',
    altPadRing: '#475569',
    altPadHighlight: '#94a3b8',
    pinHole: '#0f172a',
    socketBody: '#1e293b',
    socketInner: '#0f172a',
    socketBorder: '#475569',
    socketNotch: '#334155',
    mountHoleBorder: '#475569',
    silkStroke: 'rgba(15, 23, 42, 0.52)',
    silkText: 'rgba(15, 23, 42, 0.76)',
    silkDot: 'rgba(15, 23, 42, 0.82)',
    pulsePrimaryWake: 'rgba(2, 132, 199, 0.46)',
    pulsePrimaryHead: 'rgba(14, 165, 233, 0.96)',
    pulseSecondaryWake: 'rgba(217, 119, 6, 0.46)',
    pulseSecondaryHead: 'rgba(245, 158, 11, 0.96)',
    minimapLit: '#cfd8e5',
    minimapBossLit: '#bcc7d8',
    minimapSeen: '#6b788c',
    minimapGridStroke: 'rgba(30, 41, 59, 0.36)',
    fogOverlay: 'rgba(15, 23, 42, 0.54)',
    hudDotColor: '#f1f5f9',
    hudBadgeClass: 'bg-slate-200/95 border-slate-400 text-slate-950',
  },
  YELLOW: {
    id: 'YELLOW',
    shortLabel: 'YELLOW',
    sectorName: 'Amber Yellow PCB Sector',
    floorRange: 'F9-F12',
    isLightBoard: true,
    substrateA: '#a17e18',
    substrateB: '#b8901d',
    bossSubstrateA: '#947214',
    bossSubstrateB: '#aa8419',
    finalBossSubstrateA: '#8a6911',
    finalBossSubstrateB: '#9e7a16',
    weaveH: 'rgba(140, 109, 18, 0.76)',
    weaveV: 'rgba(117, 89, 13, 0.50)',
    seamStroke: 'rgba(117, 89, 13, 0.62)',
    edgeShadow: '#75590d',
    wallGroundRail: 'rgba(235, 208, 96, 0.78)',
    traceSub: '#d4aa2c',
    traceMain: '#ebd060',
    bossTraceSub: '#cca125',
    bossTraceMain: '#e3c550',
    traceHighlight: 'rgba(254, 249, 195, 0.52)',
    traceBorder: 'rgba(92, 66, 8, 0.62)',
    padRing: '#e2e8f0',
    padHighlight: '#f8fafc',
    padRim: '#5c4208',
    altPadRing: '#cbd5e1',
    altPadHighlight: '#f1f5f9',
    pinHole: '#0c0a04',
    socketBody: '#1c1608',
    socketInner: '#110d04',
    socketBorder: '#5c4208',
    socketNotch: '#3b2c0a',
    mountHoleBorder: '#5c4208',
    silkStroke: 'rgba(24, 18, 4, 0.55)',
    silkText: 'rgba(24, 18, 4, 0.78)',
    silkDot: 'rgba(24, 18, 4, 0.85)',
    pulsePrimaryWake: 'rgba(6, 182, 212, 0.48)',
    pulsePrimaryHead: 'rgba(224, 242, 254, 0.96)',
    pulseSecondaryWake: 'rgba(248, 250, 252, 0.45)',
    pulseSecondaryHead: 'rgba(255, 255, 255, 0.96)',
    minimapLit: '#c99f22',
    minimapBossLit: '#b58c1b',
    minimapSeen: '#69500d',
    minimapGridStroke: 'rgba(38, 27, 4, 0.42)',
    fogOverlay: 'rgba(20, 14, 4, 0.56)',
    hudDotColor: '#eab308',
    hudBadgeClass: 'bg-amber-400/95 border-amber-200 text-slate-950',
  },
  GREEN: {
    id: 'GREEN',
    shortLabel: 'GREEN',
    sectorName: 'Emerald Green PCB Sector',
    floorRange: 'F13-F16',
    isLightBoard: false,
    substrateA: '#104a2e',
    substrateB: '#155c39',
    bossSubstrateA: '#0c3b24',
    bossSubstrateB: '#114d2f',
    finalBossSubstrateA: '#0a331f',
    finalBossSubstrateB: '#0e4329',
    weaveH: 'rgba(27, 110, 69, 0.55)',
    weaveV: 'rgba(32, 128, 80, 0.34)',
    seamStroke: 'rgba(11, 54, 33, 0.52)',
    edgeShadow: '#0b3621',
    wallGroundRail: 'rgba(52, 171, 109, 0.68)',
    traceSub: '#248755',
    traceMain: '#34ab6d',
    bossTraceSub: '#1f754a',
    bossTraceMain: '#2c945e',
    traceHighlight: 'rgba(74, 222, 128, 0.36)',
    traceBorder: null,
    padRing: '#eab308',
    padHighlight: '#facc15',
    padRim: null,
    altPadRing: '#94a3b8',
    altPadHighlight: '#e2e8f0',
    pinHole: '#040d08',
    socketBody: '#07170e',
    socketInner: '#0a2114',
    socketBorder: '#1e613e',
    socketNotch: '#14452b',
    mountHoleBorder: '#247349',
    silkStroke: 'rgba(240, 253, 244, 0.45)',
    silkText: 'rgba(240, 253, 244, 0.68)',
    silkDot: 'rgba(240, 253, 244, 0.78)',
    pulsePrimaryWake: 'rgba(74, 222, 128, 0.40)',
    pulsePrimaryHead: 'rgba(220, 252, 231, 0.94)',
    pulseSecondaryWake: 'rgba(250, 204, 21, 0.38)',
    pulseSecondaryHead: 'rgba(254, 240, 138, 0.92)',
    minimapLit: '#1c7c4d',
    minimapBossLit: '#196d43',
    minimapSeen: '#0d3d25',
    minimapGridStroke: 'rgba(5, 24, 14, 0.45)',
    fogOverlay: 'rgba(4, 14, 9, 0.62)',
    hudDotColor: '#22c55e',
    hudBadgeClass: 'bg-emerald-950/95 border-emerald-400/75 text-emerald-200',
  },
  RED: {
    id: 'RED',
    shortLabel: 'RED',
    sectorName: 'Crimson Red PCB Sector',
    floorRange: 'F17-F20',
    isLightBoard: false,
    substrateA: '#5e121a',
    substrateB: '#731722',
    bossSubstrateA: '#4f0e15',
    bossSubstrateB: '#63131d',
    finalBossSubstrateA: '#460c12',
    finalBossSubstrateB: '#591019',
    weaveH: 'rgba(135, 29, 41, 0.56)',
    weaveV: 'rgba(153, 35, 49, 0.34)',
    seamStroke: 'rgba(71, 12, 18, 0.55)',
    edgeShadow: '#470c12',
    wallGroundRail: 'rgba(207, 54, 72, 0.70)',
    traceSub: '#a82433',
    traceMain: '#cf3648',
    bossTraceSub: '#941e2b',
    bossTraceMain: '#b82c3d',
    traceHighlight: 'rgba(251, 113, 133, 0.38)',
    traceBorder: null,
    padRing: '#eab308',
    padHighlight: '#facc15',
    padRim: null,
    altPadRing: '#94a3b8',
    altPadHighlight: '#e2e8f0',
    pinHole: '#140406',
    socketBody: '#1c070a',
    socketInner: '#290b0f',
    socketBorder: '#7a1d28',
    socketNotch: '#52121a',
    mountHoleBorder: '#8c222f',
    silkStroke: 'rgba(255, 241, 242, 0.45)',
    silkText: 'rgba(255, 241, 242, 0.68)',
    silkDot: 'rgba(255, 241, 242, 0.78)',
    pulsePrimaryWake: 'rgba(250, 204, 21, 0.42)',
    pulsePrimaryHead: 'rgba(254, 249, 195, 0.94)',
    pulseSecondaryWake: 'rgba(251, 146, 60, 0.40)',
    pulseSecondaryHead: 'rgba(255, 237, 213, 0.92)',
    minimapLit: '#9c2231',
    minimapBossLit: '#8a1d2a',
    minimapSeen: '#4d1018',
    minimapGridStroke: 'rgba(28, 5, 8, 0.46)',
    fogOverlay: 'rgba(18, 4, 7, 0.62)',
    hudDotColor: '#ef4444',
    hudBadgeClass: 'bg-rose-950/95 border-rose-400/75 text-rose-200',
  },
  BLUE: {
    id: 'BLUE',
    shortLabel: 'BLUE',
    sectorName: 'Cobalt Blue PCB Sector',
    floorRange: 'F21-F25',
    isLightBoard: false,
    substrateA: '#0f2a52',
    substrateB: '#123363',
    bossSubstrateA: '#0d244d',
    bossSubstrateB: '#112d5e',
    finalBossSubstrateA: '#0c2046',
    finalBossSubstrateB: '#102957',
    weaveH: 'rgba(23, 61, 116, 0.52)',
    weaveV: 'rgba(30, 77, 145, 0.32)',
    seamStroke: 'rgba(11, 32, 64, 0.50)',
    edgeShadow: '#0b2040',
    wallGroundRail: 'rgba(40, 104, 184, 0.68)',
    traceSub: '#1f5499',
    traceMain: '#2868b8',
    bossTraceSub: '#1b4b8c',
    bossTraceMain: '#245ea8',
    traceHighlight: 'rgba(56, 189, 248, 0.40)',
    traceBorder: null,
    padRing: '#eab308',
    padHighlight: '#facc15',
    padRim: null,
    altPadRing: '#94a3b8',
    altPadHighlight: '#e2e8f0',
    pinHole: '#040914',
    socketBody: '#070e1b',
    socketInner: '#0a162a',
    socketBorder: '#1e467a',
    socketNotch: '#15345e',
    mountHoleBorder: '#274f87',
    silkStroke: 'rgba(224, 242, 254, 0.46)',
    silkText: 'rgba(224, 242, 254, 0.68)',
    silkDot: 'rgba(248, 250, 252, 0.78)',
    pulsePrimaryWake: 'rgba(56, 189, 248, 0.38)',
    pulsePrimaryHead: 'rgba(224, 242, 254, 0.92)',
    pulseSecondaryWake: 'rgba(250, 204, 21, 0.36)',
    pulseSecondaryHead: 'rgba(254, 240, 138, 0.90)',
    minimapLit: '#2055ad',
    minimapBossLit: '#1e4ea0',
    minimapSeen: '#102a56',
    minimapGridStroke: 'rgba(7, 15, 34, 0.42)',
    fogOverlay: 'rgba(4, 10, 22, 0.64)',
    hudDotColor: '#3b82f6',
    hudBadgeClass: 'bg-blue-950/95 border-sky-400/75 text-sky-200',
  },
};

export const PCB_THEME_ORDER: readonly PcbThemeId[] = [
  'BLACK',
  'WHITE',
  'YELLOW',
  'GREEN',
  'RED',
  'BLUE',
];

/**
 * Returns the active PCB solder-mask color theme scaled evenly across ANY target depth
 * (15F, 25F, 35F, 50F, 60F..100F): Black → White → Yellow → Green → Red → Blue.
 */
export function getPcbTheme(floorNum: number, targetDepth = 20): PcbTheme {
  const safeDepth = Math.max(1, targetDepth);
  const clampedFloor = Math.max(1, Math.min(safeDepth, floorNum));
  const stratumIdx = Math.min(
    5,
    Math.floor(((clampedFloor - 1) / safeDepth) * 6),
  );
  return PCB_THEMES[PCB_THEME_ORDER[stratumIdx]];
}

/**
 * Computes the dynamic floor range string (e.g. "F1-F9" on a 50F run, "F84-F100" on a 100F run)
 * for the stratum containing `floorNum`.
 */
export function getPcbFloorRangeLabel(
  floorNum: number,
  targetDepth = 20,
): string {
  const safeDepth = Math.max(1, targetDepth);
  const clampedFloor = Math.max(1, Math.min(safeDepth, floorNum));
  const stratumIdx = Math.min(
    5,
    Math.floor(((clampedFloor - 1) / safeDepth) * 6),
  );
  let startF = safeDepth;
  let endF = 1;
  for (let f = 1; f <= safeDepth; f++) {
    const idx = Math.min(5, Math.floor(((f - 1) / safeDepth) * 6));
    if (idx === stratumIdx) {
      if (f < startF) startF = f;
      if (f > endF) endF = f;
    }
  }
  return `F${startF}-F${endF}`;
}

type PcbFeatureKind =
  | 'none'
  | 'dip_h'
  | 'dip_v'
  | 'qfp'
  | 'pin_h'
  | 'pin_v'
  | 'pin_2x3'
  | 'via_cluster'
  | 'mount_hole'
  | 'smd_a'
  | 'smd_b'
  | 'test_pads';

const SILKSCREEN_LABELS = [
  'U4',
  'R12',
  'C7',
  'J3',
  'GND',
  '+5V',
  'U7',
  'U12',
  'R8',
  'C14',
  'J6',
  'TP1',
  'TP4',
  'TP9',
];

const STAMP_RES = 144; // 2x crisp internal stamp resolution (72px logical * 2)
const MAX_STAMP_CACHE = 260;
const stampCache = new Map<string, HTMLCanvasElement>();

function tileHash(floor: number, gx: number, gy: number): number {
  let h =
    Math.imul(gx + 17, 374761393) ^
    Math.imul(gy + 31, 668265263) ^
    Math.imul(floor + 11, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function isWalkable(map: FloorMap, gx: number, gy: number): boolean {
  if (gx < 0 || gx >= map.cols || gy < 0 || gy >= map.rows) return false;
  return map.tiles[gy]?.[gx] !== 0;
}

/**
 * Computes 4-bit cardinal walkability bitmask:
 * Bit 0 (1): North, Bit 1 (2): East, Bit 2 (4): South, Bit 3 (8): West.
 */
function getNeighborMask(map: FloorMap, gx: number, gy: number): number {
  let m = 0;
  if (isWalkable(map, gx, gy - 1)) m |= 1;
  if (isWalkable(map, gx + 1, gy)) m |= 2;
  if (isWalkable(map, gx, gy + 1)) m |= 4;
  if (isWalkable(map, gx - 1, gy)) m |= 8;
  return m;
}

/**
 * Determines which deterministic PCB hardware landmark sits on tile `(gx, gy)`.
 * Keeps ~24-26% of room & corridor tiles richly adorned while guaranteeing
 * stairs, spawn, and boss arena pads remain completely unobstructed.
 */
function resolveTileFeature(
  map: FloorMap,
  floor: number,
  gx: number,
  gy: number,
  mask: number,
  isBossPad: boolean,
  isStairs: boolean,
): {feature: PcbFeatureKind; silkIndex: number; traceVariant: number} {
  const h = tileHash(floor, gx, gy);
  const traceVariant = h & 3;
  const silkIndex = (h >>> 8) % SILKSCREEN_LABELS.length;

  if (
    isStairs ||
    isBossPad ||
    (map.spawn && gx === map.spawn.gx && gy === map.spawn.gy)
  ) {
    return {feature: 'none', silkIndex: -1, traceVariant};
  }

  const nCount =
    (mask & 1 ? 1 : 0) +
    (mask & 2 ? 1 : 0) +
    (mask & 4 ? 1 : 0) +
    (mask & 8 ? 1 : 0);

  const isCornerOfRoom =
    nCount === 2 &&
    ((mask === 6 && isWalkable(map, gx + 1, gy + 1)) ||
      (mask === 12 && isWalkable(map, gx - 1, gy + 1)) ||
      (mask === 3 && isWalkable(map, gx + 1, gy - 1)) ||
      (mask === 9 && isWalkable(map, gx - 1, gy - 1)));

  if (isCornerOfRoom && (h % 100) < 42) {
    return {feature: 'mount_hole', silkIndex, traceVariant};
  }

  const parityBoost = ((gx + gy) & 1) === 0 ? 4 : -4;
  const roll = h % 100;

  if (nCount >= 3) {
    if (roll < 5) return {feature: 'dip_h', silkIndex, traceVariant};
    if (roll < 9) return {feature: 'dip_v', silkIndex, traceVariant};
    if (roll < 13) return {feature: 'qfp', silkIndex, traceVariant};
    if (roll < 17) return {feature: 'pin_2x3', silkIndex, traceVariant};
    if (roll < 20) return {feature: 'pin_h', silkIndex, traceVariant};
    if (roll < 23 + Math.max(0, parityBoost)) {
      return {feature: 'smd_a', silkIndex, traceVariant};
    }
    if (roll < 27) return {feature: 'test_pads', silkIndex, traceVariant};
    if (roll < 31) return {feature: 'via_cluster', silkIndex: -1, traceVariant};
    return {feature: 'none', silkIndex: -1, traceVariant};
  }

  if (roll < 6) {
    return {
      feature: mask === 10 ? 'pin_h' : 'pin_v',
      silkIndex,
      traceVariant,
    };
  }
  if (roll < 12) return {feature: 'via_cluster', silkIndex: -1, traceVariant};
  if (roll < 17) return {feature: 'smd_b', silkIndex, traceVariant};
  if (roll < 21) return {feature: 'test_pads', silkIndex, traceVariant};

  return {feature: 'none', silkIndex: -1, traceVariant};
}

/**
 * Draws an annular gold/silver solder pad with an optional dark contrast rim
 * (used on Yellow/White boards) and a dark drilled center pin hole.
 */
function drawSolderHole(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  ringColor: string,
  highlightColor: string,
  pinHoleColor: string,
  rimColor: string | null = null,
  square = false,
): void {
  if (square) {
    if (rimColor) {
      ctx.fillStyle = rimColor;
      ctx.fillRect(
        cx - outerR - 0.7,
        cy - outerR - 0.7,
        (outerR + 0.7) * 2,
        (outerR + 0.7) * 2,
      );
    }
    ctx.fillStyle = ringColor;
    ctx.fillRect(cx - outerR, cy - outerR, outerR * 2, outerR * 2);
    ctx.fillStyle = highlightColor;
    ctx.fillRect(cx - outerR, cy - outerR, outerR * 2, 1);
  } else {
    if (rimColor) {
      ctx.fillStyle = rimColor;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(0, outerR + 0.75), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = ringColor;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, outerR), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = highlightColor;
    ctx.beginPath();
    ctx.arc(
      cx - outerR * 0.22,
      cy - outerR * 0.22,
      Math.max(0, outerR * 0.42),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.fillStyle = pinHoleColor;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(0, innerR), 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draws a single themed PCB floor tile directly in logical `size x size` coordinates (default 72x72).
 */
function paintPcbTileLogical(
  ctx: CanvasRenderingContext2D,
  theme: PcbTheme,
  size: number,
  alt: number,
  mask: number,
  busH: boolean,
  busV: boolean,
  traceVariant: number,
  feature: PcbFeatureKind,
  silkLabel: string | null,
  isBossArena: boolean,
  isBossPad: boolean,
  isRim: boolean,
  bossKind?: BossKind,
): void {
  const N = (mask & 1) !== 0;
  const E = (mask & 2) !== 0;
  const S = (mask & 4) !== 0;
  const W = (mask & 8) !== 0;
  const nCount = (N ? 1 : 0) + (E ? 1 : 0) + (S ? 1 : 0) + (W ? 1 : 0);

  // 1. FR-4 PCB solder-mask base substrate
  if (isBossArena) {
    if (bossKind === 'FINAL_BOSS') {
      ctx.fillStyle =
        alt === 0 ? theme.finalBossSubstrateA : theme.finalBossSubstrateB;
    } else {
      ctx.fillStyle = alt === 0 ? theme.bossSubstrateA : theme.bossSubstrateB;
    }
  } else {
    ctx.fillStyle = alt === 0 ? theme.substrateA : theme.substrateB;
  }
  ctx.fillRect(0, 0, size, size);

  // Authentic FR-4 fiberglass cross-hatch weave
  ctx.fillStyle = theme.weaveH;
  for (let y = 3; y < size; y += 9) {
    ctx.fillRect(0, y, size, 1);
  }
  ctx.fillStyle = theme.weaveV;
  for (let x = 4; x < size; x += 9) {
    ctx.fillRect(x, 0, 1, size);
  }

  // Crisp solder-mask tile micro-seam
  ctx.strokeStyle = theme.seamStroke;
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, size - 1, size - 1);

  // Wall-edge solder-mask ambient shading so raised matte charcoal CPU walls pop cleanly
  const edgeShade = 5;
  ctx.fillStyle = theme.edgeShadow;
  if (!N) ctx.fillRect(0, 0, size, edgeShade);
  if (!S) ctx.fillRect(0, size - edgeShade, size, edgeShade);
  if (!W) ctx.fillRect(0, 0, edgeShade, size);
  if (!E) ctx.fillRect(size - edgeShade, 0, edgeShade, size);

  // 2. Peripheral ground rail along wall-adjacent edges
  const railInset = 6;
  ctx.fillStyle = isBossArena
    ? bossKind === 'FINAL_BOSS'
      ? 'rgba(244, 63, 94, 0.48)'
      : theme.isLightBoard
        ? 'rgba(180, 83, 9, 0.55)'
        : 'rgba(234, 179, 8, 0.44)'
    : theme.wallGroundRail;
  if (!N) ctx.fillRect(0, railInset, size, 2);
  if (!S) ctx.fillRect(0, size - railInset - 2, size, 2);
  if (!W) ctx.fillRect(railInset, 0, 2, size);
  if (!E) ctx.fillRect(size - railInset - 2, 0, 2, size);

  // Grounding stitch vias along wall borders
  if (!N || !S || !W || !E) {
    const stitchRing = theme.padRing;
    const stitchHi = theme.padHighlight;
    const stitchHole = theme.pinHole;
    const stitchRim = theme.padRim;
    if (!N) {
      drawSolderHole(
        ctx,
        18,
        railInset + 1,
        2.3,
        0.95,
        stitchRing,
        stitchHi,
        stitchHole,
        stitchRim,
      );
      drawSolderHole(
        ctx,
        size - 18,
        railInset + 1,
        2.3,
        0.95,
        stitchRing,
        stitchHi,
        stitchHole,
        stitchRim,
      );
    }
    if (!S) {
      drawSolderHole(
        ctx,
        18,
        size - railInset - 1,
        2.3,
        0.95,
        stitchRing,
        stitchHi,
        stitchHole,
        stitchRim,
      );
      drawSolderHole(
        ctx,
        size - 18,
        size - railInset - 1,
        2.3,
        0.95,
        stitchRing,
        stitchHi,
        stitchHole,
        stitchRim,
      );
    }
    if (!W) {
      drawSolderHole(
        ctx,
        railInset + 1,
        18,
        2.3,
        0.95,
        stitchRing,
        stitchHi,
        stitchHole,
        stitchRim,
      );
      drawSolderHole(
        ctx,
        railInset + 1,
        size - 18,
        2.3,
        0.95,
        stitchRing,
        stitchHi,
        stitchHole,
        stitchRim,
      );
    }
    if (!E) {
      drawSolderHole(
        ctx,
        size - railInset - 1,
        18,
        2.3,
        0.95,
        stitchRing,
        stitchHi,
        stitchHole,
        stitchRim,
      );
      drawSolderHole(
        ctx,
        size - railInset - 1,
        size - 18,
        2.3,
        0.95,
        stitchRing,
        stitchHi,
        stitchHole,
        stitchRim,
      );
    }
  }

  // 3. Neighbor-Connected Multi-Lane 45° Chamfered PCB Bus Traces
  const copperMain = isBossArena ? theme.bossTraceMain : theme.traceMain;
  const copperSub = isBossArena ? theme.bossTraceSub : theme.traceSub;
  const copperHighlight =
    isBossArena && bossKind === 'FINAL_BOSS'
      ? 'rgba(250, 204, 21, 0.44)'
      : theme.traceHighlight;
  const traceBorder = theme.traceBorder;

  const mid = size * 0.5; // 36
  const laneOffsets = [-10, 0, 10];

  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';

  // Helper that strokes an optional dark contrast under-border (e.g. Yellow PCB) before the trace stroke
  const strokeTracePath = (color: string, width: number) => {
    if (traceBorder) {
      ctx.strokeStyle = traceBorder;
      ctx.lineWidth = width + 1.4;
      ctx.stroke();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };

  const drawChamferCornerBus = (
    edgeA: 'N' | 'E' | 'S' | 'W',
    edgeB: 'N' | 'E' | 'S' | 'W',
  ) => {
    laneOffsets.forEach((off, idx) => {
      const color =
        idx === 1 ? copperHighlight : idx === 0 ? copperMain : copperSub;
      const lw = idx === 1 ? 2.2 : 1.7;
      ctx.beginPath();
      const ch = 12;
      if (
        (edgeA === 'N' && edgeB === 'E') ||
        (edgeA === 'E' && edgeB === 'N')
      ) {
        const vx = mid + off;
        const hy = mid - off;
        ctx.moveTo(vx, 0);
        ctx.lineTo(vx, Math.max(0, hy - ch));
        ctx.lineTo(Math.min(size, vx + ch), hy);
        ctx.lineTo(size, hy);
      } else if (
        (edgeA === 'E' && edgeB === 'S') ||
        (edgeA === 'S' && edgeB === 'E')
      ) {
        const vx = mid - off;
        const hy = mid - off;
        ctx.moveTo(size, hy);
        ctx.lineTo(Math.min(size, vx + ch), hy);
        ctx.lineTo(vx, Math.min(size, hy + ch));
        ctx.lineTo(vx, size);
      } else if (
        (edgeA === 'S' && edgeB === 'W') ||
        (edgeA === 'W' && edgeB === 'S')
      ) {
        const vx = mid - off;
        const hy = mid + off;
        ctx.moveTo(0, hy);
        ctx.lineTo(Math.max(0, vx - ch), hy);
        ctx.lineTo(vx, Math.min(size, hy + ch));
        ctx.lineTo(vx, size);
      } else if (
        (edgeA === 'W' && edgeB === 'N') ||
        (edgeA === 'N' && edgeB === 'W')
      ) {
        const vx = mid + off;
        const hy = mid + off;
        ctx.moveTo(0, hy);
        ctx.lineTo(Math.max(0, vx - ch), hy);
        ctx.lineTo(vx, Math.max(0, hy - ch));
        ctx.lineTo(vx, 0);
      }
      strokeTracePath(color, lw);
    });
  };

  if (nCount === 2 && ((N && S) || (E && W))) {
    laneOffsets.forEach((off, idx) => {
      const color =
        idx === 1 ? copperHighlight : idx === 0 ? copperMain : copperSub;
      const lw = idx === 1 ? 2.2 : 1.7;
      ctx.beginPath();
      if (N && S) {
        ctx.moveTo(mid + off, 0);
        ctx.lineTo(mid + off, size);
      } else {
        ctx.moveTo(0, mid + off);
        ctx.lineTo(size, mid + off);
      }
      strokeTracePath(color, lw);
    });
  } else if (nCount === 2) {
    if (N && E) drawChamferCornerBus('N', 'E');
    else if (E && S) drawChamferCornerBus('E', 'S');
    else if (S && W) drawChamferCornerBus('S', 'W');
    else if (W && N) drawChamferCornerBus('W', 'N');
  } else {
    const drawH = (E || W) && (busH || nCount <= 2);
    const drawV = (N || S) && (busV || nCount <= 2);

    if (drawH) {
      const xStart = W ? 0 : mid - 12;
      const xEnd = E ? size : mid + 12;
      [-7, 7].forEach((off, idx) => {
        ctx.beginPath();
        ctx.moveTo(xStart, mid + off);
        ctx.lineTo(xEnd, mid + off);
        strokeTracePath(idx === 0 ? copperMain : copperSub, 1.8);
      });
      if (traceVariant === 0) {
        ctx.strokeStyle = copperHighlight;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xStart, mid);
        ctx.lineTo(xEnd, mid);
        ctx.stroke();
      }
    }

    if (drawV) {
      const yStart = N ? 0 : mid - 12;
      const yEnd = S ? size : mid + 12;
      [-7, 7].forEach((off, idx) => {
        ctx.beginPath();
        ctx.moveTo(mid + off, yStart);
        ctx.lineTo(mid + off, yEnd);
        strokeTracePath(idx === 0 ? copperMain : copperSub, 1.8);
      });
      if (traceVariant === 1) {
        ctx.strokeStyle = copperHighlight;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(mid, yStart);
        ctx.lineTo(mid, yEnd);
        ctx.stroke();
      }
    }

    if (!drawH && !drawV) {
      ctx.beginPath();
      if (traceVariant === 0) {
        ctx.moveTo(0, 18);
        ctx.lineTo(18, 18);
        ctx.lineTo(34, 34);
        ctx.lineTo(54, 34);
      } else if (traceVariant === 1) {
        ctx.moveTo(size, 20);
        ctx.lineTo(52, 20);
        ctx.lineTo(36, 36);
        ctx.lineTo(36, 56);
      } else if (traceVariant === 2) {
        ctx.moveTo(16, 0);
        ctx.lineTo(16, 22);
        ctx.lineTo(32, 38);
        ctx.lineTo(32, size);
      } else {
        ctx.moveTo(18, size);
        ctx.lineTo(18, 50);
        ctx.lineTo(36, 32);
        ctx.lineTo(54, 32);
      }
      strokeTracePath(copperSub, 1.6);
      const vx = traceVariant === 1 ? 36 : traceVariant === 2 ? 16 : 54;
      const vy = traceVariant === 1 ? 56 : traceVariant === 2 ? 22 : 34;
      drawSolderHole(
        ctx,
        vx,
        vy,
        2.9,
        1.2,
        theme.padRing,
        theme.padHighlight,
        theme.pinHole,
        theme.padRim,
      );
    } else if (drawH && drawV) {
      drawSolderHole(
        ctx,
        mid - 7,
        mid - 7,
        2.6,
        1.05,
        theme.padRing,
        theme.padHighlight,
        theme.pinHole,
        theme.padRim,
      );
      drawSolderHole(
        ctx,
        mid + 7,
        mid + 7,
        2.6,
        1.05,
        theme.padRing,
        theme.padHighlight,
        theme.pinHole,
        theme.padRim,
      );
    }
  }

  // 4. Walkable PCB Hardware Floor Landmarks (theme-matched pads, sockets & silkscreen ink)
  const padRing = theme.padRing;
  const padHi = theme.padHighlight;
  const padRim = theme.padRim;
  const altRing = theme.altPadRing;
  const altHi = theme.altPadHighlight;
  const pinHole = theme.pinHole;
  const silkStroke = theme.silkStroke;
  const silkText = theme.silkText;

  if (feature === 'dip_h' || feature === 'dip_v') {
    const horiz = feature === 'dip_h';
    const sx = horiz ? 14 : 21;
    const sy = horiz ? 21 : 14;
    const sw = horiz ? 44 : 30;
    const sh = horiz ? 30 : 44;

    ctx.strokeStyle = copperMain;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (horiz) {
      for (let i = 0; i < 5; i++) {
        const px = sx + 6 + i * 8;
        ctx.moveTo(px, sy - 6);
        ctx.lineTo(px, sy + sh + 6);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const py = sy + 6 + i * 8;
        ctx.moveTo(sx - 6, py);
        ctx.lineTo(sx + sw + 6, py);
      }
    }
    ctx.stroke();

    // Recessed matte dark DIP socket body
    ctx.fillStyle = theme.socketBody;
    ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = theme.socketBorder;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);

    ctx.fillStyle = theme.socketInner;
    ctx.fillRect(sx + 5, sy + 5, sw - 10, sh - 10);

    ctx.fillStyle = theme.socketNotch;
    ctx.beginPath();
    if (horiz) {
      ctx.arc(sx, sy + sh / 2, 4.5, -Math.PI / 2, Math.PI / 2);
    } else {
      ctx.arc(sx + sw / 2, sy, 4.5, 0, Math.PI);
    }
    ctx.fill();

    for (let i = 0; i < 5; i++) {
      if (horiz) {
        const px = sx + 6 + i * 8;
        drawSolderHole(
          ctx,
          px,
          sy + 3.5,
          2.7,
          1.2,
          padRing,
          padHi,
          pinHole,
          padRim,
          i === 0,
        );
        drawSolderHole(
          ctx,
          px,
          sy + sh - 3.5,
          2.7,
          1.2,
          padRing,
          padHi,
          pinHole,
          padRim,
        );
      } else {
        const py = sy + 6 + i * 8;
        drawSolderHole(
          ctx,
          sx + 3.5,
          py,
          2.7,
          1.2,
          padRing,
          padHi,
          pinHole,
          padRim,
          i === 0,
        );
        drawSolderHole(
          ctx,
          sx + sw - 3.5,
          py,
          2.7,
          1.2,
          padRing,
          padHi,
          pinHole,
          padRim,
        );
      }
    }

    ctx.strokeStyle = silkStroke;
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - 2, sy - 2, sw + 4, sh + 4);
    if (silkLabel) {
      ctx.font = 'bold 6px "JetBrains Mono", monospace';
      ctx.fillStyle = silkText;
      ctx.textAlign = 'left';
      ctx.fillText(silkLabel, sx, sy - 4);
    }
  } else if (feature === 'qfp') {
    const qx = 18;
    const qy = 18;
    const qs = 36;

    // Fine-pitch metallic solder pad fingers on all 4 sides
    ctx.fillStyle = theme.id === 'YELLOW' ? padRing : altRing;
    for (let i = 0; i < 6; i++) {
      const off = qx + 5 + i * 5;
      ctx.fillRect(off, qy - 5, 2.6, 6);
      ctx.fillRect(off, qy + qs - 1, 2.6, 6);
      ctx.fillRect(qx - 5, off, 6, 2.6);
      ctx.fillRect(qx + qs - 1, off, 6, 2.6);
    }

    ctx.fillStyle = theme.socketBody;
    ctx.fillRect(qx + 2, qy + 2, qs - 4, qs - 4);
    ctx.strokeStyle = silkStroke;
    ctx.lineWidth = 1;
    ctx.strokeRect(qx + 1.5, qy + 1.5, qs - 3, qs - 3);

    ctx.fillStyle =
      theme.id === 'YELLOW'
        ? 'rgba(226, 232, 240, 0.22)'
        : 'rgba(234, 179, 8, 0.24)';
    ctx.fillRect(qx + 10, qy + 10, qs - 20, qs - 20);
    drawSolderHole(
      ctx,
      qx + 14,
      qy + 14,
      2.1,
      0.9,
      padRing,
      padHi,
      pinHole,
      padRim,
    );
    drawSolderHole(
      ctx,
      qx + qs - 14,
      qy + 14,
      2.1,
      0.9,
      padRing,
      padHi,
      pinHole,
      padRim,
    );
    drawSolderHole(
      ctx,
      qx + 14,
      qy + qs - 14,
      2.1,
      0.9,
      padRing,
      padHi,
      pinHole,
      padRim,
    );
    drawSolderHole(
      ctx,
      qx + qs - 14,
      qy + qs - 14,
      2.1,
      0.9,
      padRing,
      padHi,
      pinHole,
      padRim,
    );

    ctx.fillStyle = theme.silkDot;
    ctx.beginPath();
    ctx.arc(qx + 5, qy + 5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    if (silkLabel) {
      ctx.font = 'bold 6px "JetBrains Mono", monospace';
      ctx.fillStyle = silkText;
      ctx.textAlign = 'left';
      ctx.fillText(silkLabel, qx - 4, qy - 7);
    }
  } else if (feature === 'pin_h' || feature === 'pin_v') {
    const horiz = feature === 'pin_h';
    const count = 5;
    const spacing = 9;
    const start = mid - ((count - 1) * spacing) / 2;

    ctx.strokeStyle = silkStroke;
    ctx.lineWidth = 1;
    if (horiz) {
      ctx.strokeRect(start - 5.5, mid - 6, (count - 1) * spacing + 11, 12);
    } else {
      ctx.strokeRect(mid - 6, start - 5.5, 12, (count - 1) * spacing + 11);
    }

    for (let i = 0; i < count; i++) {
      const px = horiz ? start + i * spacing : mid;
      const py = horiz ? mid : start + i * spacing;
      drawSolderHole(
        ctx,
        px,
        py,
        3.2,
        1.45,
        i % 2 === 0 ? padRing : altRing,
        i % 2 === 0 ? padHi : altHi,
        pinHole,
        padRim,
        i === 0,
      );
    }
    if (silkLabel) {
      ctx.font = 'bold 6px "JetBrains Mono", monospace';
      ctx.fillStyle = silkText;
      ctx.textAlign = 'left';
      ctx.fillText(
        silkLabel,
        horiz ? start - 4 : mid + 8,
        horiz ? mid - 8 : start,
      );
    }
  } else if (feature === 'pin_2x3') {
    const ox = 24;
    const oy = 28;
    const sp = 11;
    ctx.fillStyle = theme.socketBody;
    ctx.fillRect(ox - 6, oy - 6, sp * 2 + 12, sp + 12);
    ctx.strokeStyle = silkStroke;
    ctx.lineWidth = 1;
    ctx.strokeRect(ox - 6.5, oy - 6.5, sp * 2 + 13, sp + 13);

    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        drawSolderHole(
          ctx,
          ox + c * sp,
          oy + r * sp,
          3.4,
          1.55,
          padRing,
          padHi,
          pinHole,
          padRim,
          r === 0 && c === 0,
        );
      }
    }
    if (silkLabel) {
      ctx.font = 'bold 6px "JetBrains Mono", monospace';
      ctx.fillStyle = silkText;
      ctx.textAlign = 'left';
      ctx.fillText(silkLabel, ox - 5, oy - 9);
    }
  } else if (feature === 'via_cluster') {
    const pts = [
      {x: 20, y: 22},
      {x: 30, y: 22},
      {x: 25, y: 31},
      {x: 48, y: 46},
      {x: 56, y: 38},
    ];
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.moveTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[4].x, pts[4].y);
    strokeTracePath(copperMain, 1.4);

    for (let i = 0; i < pts.length; i++) {
      drawSolderHole(
        ctx,
        pts[i].x,
        pts[i].y,
        2.7,
        1.15,
        i % 2 === 0 ? padRing : altRing,
        i % 2 === 0 ? padHi : altHi,
        pinHole,
        padRim,
      );
    }
  } else if (feature === 'mount_hole') {
    const cx = mid;
    const cy = mid;
    if (padRim) {
      ctx.fillStyle = padRim;
      ctx.beginPath();
      ctx.arc(cx, cy, 14.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = padRing;
    ctx.beginPath();
    ctx.arc(cx, cy, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = padHi;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 12.2, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();

    ctx.fillStyle = pinHole;
    ctx.beginPath();
    ctx.arc(cx, cy, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = theme.mountHoleBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const vx = cx + Math.cos(ang) * 10.3;
      const vy = cy + Math.sin(ang) * 10.3;
      ctx.fillStyle = pinHole;
      ctx.beginPath();
      ctx.arc(vx, vy, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    if (silkLabel) {
      ctx.font = 'bold 6px "JetBrains Mono", monospace';
      ctx.fillStyle = silkText;
      ctx.textAlign = 'center';
      ctx.fillText('GND', cx, cy + 21);
    }
  } else if (feature === 'smd_a' || feature === 'smd_b') {
    const drawSmdPart = (
      x: number,
      y: number,
      horiz: boolean,
      isCap: boolean,
    ) => {
      if (horiz) {
        ctx.fillStyle = altRing;
        ctx.fillRect(x, y, 3, 5);
        ctx.fillRect(x + 9, y, 3, 5);
        ctx.fillStyle = altHi;
        ctx.fillRect(x, y, 3, 1.2);
        ctx.fillRect(x + 9, y, 3, 1.2);
        ctx.fillStyle = isCap ? '#946b31' : '#111722';
        ctx.fillRect(x + 3, y + 0.5, 6, 4);
      } else {
        ctx.fillStyle = altRing;
        ctx.fillRect(x, y, 5, 3);
        ctx.fillRect(x, y + 9, 5, 3);
        ctx.fillStyle = altHi;
        ctx.fillRect(x, y, 1.2, 3);
        ctx.fillRect(x, y + 9, 1.2, 3);
        ctx.fillStyle = isCap ? '#946b31' : '#111722';
        ctx.fillRect(x + 0.5, y + 3, 4, 6);
      }
    };

    if (feature === 'smd_a') {
      drawSmdPart(15, 17, true, false);
      drawSmdPart(15, 26, true, true);
      drawSmdPart(46, 42, false, false);
      drawSolderHole(ctx, 35, 20, 2.2, 0.9, padRing, padHi, pinHole, padRim);
    } else {
      drawSmdPart(20, 44, true, true);
      drawSmdPart(44, 18, false, false);
      drawSolderHole(ctx, 22, 24, 2.2, 0.9, altRing, altHi, pinHole, padRim);
    }

    if (silkLabel) {
      ctx.font = 'bold 6px "JetBrains Mono", monospace';
      ctx.fillStyle = silkText;
      ctx.textAlign = 'left';
      ctx.fillText(silkLabel, 14, 14);
    }
  } else if (feature === 'test_pads') {
    const pads = [
      {x: 21, y: 22},
      {x: 50, y: 49},
    ];
    for (const p of pads) {
      ctx.fillStyle = padRing;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = padHi;
      ctx.beginPath();
      ctx.arc(p.x - 1.1, p.y - 1.1, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = padRim ?? 'rgba(6, 15, 32, 0.68)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (silkLabel) {
      ctx.font = 'bold 6px "JetBrains Mono", monospace';
      ctx.fillStyle = silkText;
      ctx.textAlign = 'left';
      ctx.fillText(
        silkLabel.startsWith('TP') || silkLabel === '+5V' ? silkLabel : 'TP2',
        27,
        24,
      );
    }
  }

  // 5. Boss Arena rim & boss spawn pad accents cleanly adapted for all 6 PCB colors
  if (isBossArena) {
    const isFinal = bossKind === 'FINAL_BOSS';
    const isMini1 = bossKind === 'MINIBOSS_1';
    if (isRim) {
      ctx.strokeStyle = isFinal
        ? 'rgba(244, 63, 94, 0.62)'
        : theme.isLightBoard
          ? isMini1
            ? 'rgba(180, 83, 9, 0.68)'
            : 'rgba(190, 18, 60, 0.66)'
          : isMini1
            ? 'rgba(250, 204, 21, 0.52)'
            : 'rgba(244, 63, 94, 0.54)';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, size - 8, size - 8);
    }
    if (isBossPad) {
      ctx.fillStyle = isFinal
        ? 'rgba(244, 63, 94, 0.24)'
        : theme.isLightBoard
          ? 'rgba(190, 18, 60, 0.20)'
          : isMini1
            ? 'rgba(250, 204, 21, 0.16)'
            : 'rgba(244, 63, 94, 0.18)';
      ctx.fillRect(2, 2, size - 4, size - 4);
      ctx.strokeStyle = isFinal
        ? 'rgba(250, 204, 21, 0.86)'
        : theme.isLightBoard
          ? 'rgba(120, 53, 15, 0.85)'
          : isMini1
            ? 'rgba(250, 204, 21, 0.76)'
            : 'rgba(250, 204, 21, 0.80)';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, size - 8, size - 8);
      ctx.fillStyle = isFinal
        ? 'rgba(244, 63, 94, 0.80)'
        : theme.isLightBoard
          ? 'rgba(190, 18, 60, 0.80)'
          : 'rgba(250, 204, 21, 0.72)';
      ctx.fillRect(8, 8, 6, 3);
      ctx.fillRect(size - 14, size - 11, 6, 3);
    }
  }
}

function getOrCreateTileStamp(
  cacheKey: string,
  theme: PcbTheme,
  alt: number,
  mask: number,
  busH: boolean,
  busV: boolean,
  traceVariant: number,
  feature: PcbFeatureKind,
  silkLabel: string | null,
  isBossArena: boolean,
  isBossPad: boolean,
  isRim: boolean,
  bossKind?: BossKind,
): HTMLCanvasElement | null {
  const existing = stampCache.get(cacheKey);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;

  if (stampCache.size >= MAX_STAMP_CACHE) {
    const oldestKey = stampCache.keys().next().value;
    if (oldestKey !== undefined) {
      stampCache.delete(oldestKey);
    }
  }

  const off = document.createElement('canvas');
  off.width = STAMP_RES;
  off.height = STAMP_RES;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const logicalSize = 72;
  const scale = STAMP_RES / logicalSize;
  octx.save();
  octx.scale(scale, scale);
  paintPcbTileLogical(
    octx,
    theme,
    logicalSize,
    alt,
    mask,
    busH,
    busV,
    traceVariant,
    feature,
    silkLabel,
    isBossArena,
    isBossPad,
    isRim,
    bossKind,
  );
  octx.restore();

  stampCache.set(cacheKey, off);
  return off;
}

/**
 * Renders a single walkable PCB dungeon floor tile using cached high-res offscreen stamps
 * automatically colored by the active floor's PCB zone (`getPcbTheme(floor)`).
 */
export function drawRichPcbFloorTile(
  ctx: CanvasRenderingContext2D,
  map: FloorMap,
  floor: number,
  gx: number,
  gy: number,
  px: number,
  py: number,
  tileSize: number,
  isBossArena: boolean,
  isBossPad: boolean,
  isRim: boolean,
  bossKind?: BossKind,
  targetDepth = 20,
): void {
  const theme = getPcbTheme(floor, targetDepth);
  const mask = getNeighborMask(map, gx, gy);
  const isStairs = map.tiles[gy]?.[gx] === 2;
  const {feature, silkIndex, traceVariant} = resolveTileFeature(
    map,
    floor,
    gx,
    gy,
    mask,
    isBossPad,
    isStairs,
  );

  const alt = (gx + gy) & 1;
  const busH = gy % 3 === 1;
  const busV = gx % 3 === 1;
  const silkLabel = silkIndex >= 0 ? SILKSCREEN_LABELS[silkIndex % 6] : null;

  const bossTag = isBossArena ? (bossKind ?? 'B') : 'N';
  const cacheKey = `${theme.id}|${bossTag}|${alt}|${mask}|${busH ? 1 : 0}${busV ? 1 : 0}|${traceVariant}|${feature}|${silkLabel ?? ''}|${isBossPad ? 1 : 0}${isRim ? 1 : 0}`;

  const stamp = getOrCreateTileStamp(
    cacheKey,
    theme,
    alt,
    mask,
    busH,
    busV,
    traceVariant,
    feature,
    silkLabel,
    isBossArena,
    isBossPad,
    isRim,
    bossKind,
  );

  if (stamp) {
    ctx.drawImage(stamp, px, py, tileSize, tileSize);
  } else {
    ctx.save();
    ctx.translate(px, py);
    const scale = tileSize / 72;
    ctx.scale(scale, scale);
    paintPcbTileLogical(
      ctx,
      theme,
      72,
      alt,
      mask,
      busH,
      busV,
      traceVariant,
      feature,
      silkLabel,
      isBossArena,
      isBossPad,
      isRim,
      bossKind,
    );
    ctx.restore();
  }
}

/**
 * Lightweight 60fps animated PCB circuit signal pulses gliding along connected
 * visible floor traces using the active floor's PCB theme colors (ZERO `shadowBlur`, ZERO GC).
 */
export function drawPcbFloorSignalPulses(
  ctx: CanvasRenderingContext2D,
  map: FloorMap,
  floor: number,
  startCol: number,
  endCol: number,
  startRow: number,
  endRow: number,
  tileSize: number,
  elapsed: number,
  targetDepth = 20,
): void {
  const theme = getPcbTheme(floor, targetDepth);
  const scale = tileSize / 72;
  ctx.save();

  for (let gy = startRow; gy <= endRow; gy++) {
    const rowTiles = map.tiles[gy];
    const rowVis = map.visible[gy];
    if (!rowTiles || !rowVis) continue;

    for (let gx = startCol; gx <= endCol; gx++) {
      if (!rowVis[gx] || rowTiles[gx] !== 1) continue;

      const h = tileHash(floor, gx, gy);
      if ((h & 7) !== 0) continue;

      const mask = getNeighborMask(map, gx, gy);
      const isHorizCorridor = mask === 10;
      const isVertCorridor = mask === 5;
      const isHorizBus = (mask & 10) === 10 && gy % 3 === 1;
      const isVertBus = (mask & 5) === 5 && gx % 3 === 1;

      if (!isHorizCorridor && !isVertCorridor && !isHorizBus && !isVertBus) {
        continue;
      }

      const horizontal =
        isHorizCorridor || (!isVertCorridor && (isHorizBus || (h & 16) === 0));
      const dir = (h & 32) === 0 ? 1 : -1;
      const speed = 0.42 + ((h >>> 6) & 3) * 0.14;
      const phase = ((h >>> 10) & 255) / 255;
      const rawT = (elapsed * speed + phase) % 1;
      const t = dir > 0 ? rawT : 1 - rawT;

      const isSecondary = (h & 64) !== 0;
      const laneOff =
        isHorizCorridor || isVertCorridor
          ? ((h >>> 8) & 1) === 0
            ? -10
            : 10
          : ((h >>> 8) & 1) === 0
            ? -7
            : 7;

      const px = gx * tileSize;
      const py = gy * tileSize;

      let dotX: number;
      let dotY: number;
      if (horizontal) {
        dotX = px + t * tileSize;
        dotY = py + (36 + laneOff) * scale;
      } else {
        dotX = px + (36 + laneOff) * scale;
        dotY = py + t * tileSize;
      }

      ctx.fillStyle = isSecondary
        ? theme.pulseSecondaryWake
        : theme.pulsePrimaryWake;
      if (horizontal) {
        ctx.fillRect(
          Math.round(dotX - dir * 5 * scale) - 1,
          Math.round(dotY) - 1,
          Math.max(2, Math.round(6 * scale)),
          Math.max(2, Math.round(2.5 * scale)),
        );
      } else {
        ctx.fillRect(
          Math.round(dotX) - 1,
          Math.round(dotY - dir * 5 * scale) - 1,
          Math.max(2, Math.round(2.5 * scale)),
          Math.max(2, Math.round(6 * scale)),
        );
      }

      ctx.fillStyle = isSecondary
        ? theme.pulseSecondaryHead
        : theme.pulsePrimaryHead;
      const headSize = Math.max(2, Math.round(3 * scale));
      ctx.fillRect(
        Math.round(dotX - headSize / 2),
        Math.round(dotY - headSize / 2),
        headSize,
        headSize,
      );
    }
  }

  ctx.restore();
}
