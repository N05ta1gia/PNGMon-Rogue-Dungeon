// tslint:disable
/* eslint-disable */
import {
  ActiveStatus,
  isHealMove,
  isMoveOffensive,
  isNeutralBasicStrike,
  MoveDefinition,
  MoveElementType,
  normalizeMoveType,
} from '../../movesData';

export type AttackVfxArchetype =
  | 'ranged'
  | 'debuff_dot'
  | 'melee'
  | 'aoe_heavy'
  | 'heal'
  | 'buff_shield'
  | 'basic';

export interface AttackVfxSpawnRequest {
  type: MoveElementType;
  attackerElement?: MoveElementType;
  archetype?: AttackVfxArchetype;
  move?: MoveDefinition | null;
  fromGx: number;
  fromGy: number;
  toGx: number;
  toGy: number;
  chebyshevDist?: number;
  targetSize?: number;
  aoeTiles?: Array<{gx: number; gy: number}>;
  isHeavy?: boolean;
  isCrit?: boolean;
  effectivenessMult?: number;
  intensity?: number;
  hasDebuffAccent?: boolean;
}

interface VfxSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  outline?: string;
  shape: 'square' | 'circle' | 'shard' | 'star' | 'glyph' | 'ring' | 'leaf' | 'diamond';
  rot: number;
  vRot: number;
  glyph?: string;
}

interface ActiveAttackVfx {
  id: number;
  type: MoveElementType;
  archetype: AttackVfxArchetype;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  targetRadius: number;
  aoePoints: Array<{x: number; y: number}>;
  life: number;
  duration: number;
  impactAt: number;
  impactSpawned: boolean;
  isCrit: boolean;
  isHeavy: boolean;
  isCloseRange: boolean;
  hasDebuffAccent: boolean;
  intensity: number;
  effectivenessMult: number;
  seed: number;
  angle: number;
  dist: number;
}

export interface AttackVfxSystem {
  effects: ActiveAttackVfx[];
  sparks: VfxSpark[];
  nextId: number;
}

const MAX_ACTIVE_VFX = 28;
const MAX_VFX_SPARKS = 280;
const DARK_OUTLINE = '#050912';

const TYPE_PALETTES: Record<
  MoveElementType,
  {primary: string; secondary: string; core: string; dark: string}
> = {
  NEUTRAL: {
    primary: '#e2e8f0',
    secondary: '#38bdf8',
    core: '#ffffff',
    dark: '#0f172a',
  },
  MIN: {
    primary: '#d99b38',
    secondary: '#a87c4f',
    core: '#fef08a',
    dark: '#2b1c10',
  },
  HEA: {
    primary: '#f97316',
    secondary: '#ef4444',
    core: '#fef9c3',
    dark: '#3b0d06',
  },
  FLO: {
    primary: '#0ea5e9',
    secondary: '#22d3ee',
    core: '#e0f2fe',
    dark: '#082f49',
  },
  VOL: {
    primary: '#facc15',
    secondary: '#38bdf8',
    core: '#ffffff',
    dark: '#1e1b08',
  },
  BIO: {
    primary: '#22c55e',
    secondary: '#a3e635',
    core: '#ecfccb',
    dark: '#0c2912',
  },
  FAB: {
    primary: '#cbd5e1',
    secondary: '#f59e0b',
    core: '#ffffff',
    dark: '#1e293b',
  },
  APP: {
    primary: '#38bdf8',
    secondary: '#818cf8',
    core: '#e0f2fe',
    dark: '#0f172a',
  },
  GLI: {
    primary: '#e879f9',
    secondary: '#22d3ee',
    core: '#4ade80',
    dark: '#1a0624',
  },
  DAT: {
    primary: '#4ade80',
    secondary: '#22d3ee',
    core: '#ecfdf5',
    dark: '#042014',
  },
  OCC: {
    primary: '#a855f7',
    secondary: '#ec4899',
    core: '#f5d0fe',
    dark: '#1f0730',
  },
  WRD: {
    primary: '#fde047',
    secondary: '#60a5fa',
    core: '#ffffff',
    dark: '#172554',
  },
  ORI: {
    primary: '#fde047',
    secondary: '#2dd4bf',
    core: '#ffffff',
    dark: '#14292b',
  },
  VIR: {
    primary: '#f43f5e',
    secondary: '#a21caf',
    core: '#ffe4e6',
    dark: '#1f050b',
  },
};

export function createAttackVfxSystem(): AttackVfxSystem {
  return {
    effects: [],
    sparks: [],
    nextId: 1,
  };
}

export function clearAttackVfx(system: AttackVfxSystem): void {
  system.effects.length = 0;
  system.sparks.length = 0;
}

function moveHasHostileDebuffEffect(
  move: MoveDefinition | null | undefined,
): boolean {
  if (!move) return false;
  if (move.category === 'dot_debuff') return true;
  return move.effects.some(
    (e) =>
      e.target !== 'self' &&
      (e.kind === 'burn' ||
        e.kind === 'poison' ||
        e.kind === 'corruption' ||
        e.kind === 'stun' ||
        e.kind === 'stun_chance' ||
        e.kind === 'slow' ||
        e.kind === 'def_down' ||
        e.kind === 'wil_down' ||
        e.kind === 'atk_down' ||
        e.kind === 'random_debuff' ||
        e.kind === 'phase_debuff' ||
        e.kind === 'all_damage_reduction' ||
        e.kind === 'confuse' ||
        e.kind === 'trap'),
  );
}

/**
 * Deterministically maps any executed move + combat range into its exact visual archetype.
 * All single-target adjacent-tile (`chebyshevDist <= 1`) offensive attacks — including
 * Basic Strikes, bump attacks, melee/heavy skills, and point-blank ranged/debuff casts —
 * dispatch into bespoke 13-type close-range elemental animations rather than generic ripples.
 */
export function classifyMoveVfxArchetype(
  move: MoveDefinition | null | undefined,
  chebyshevDist: number,
  options?: {isAoe?: boolean; isHeavy?: boolean},
): AttackVfxArchetype {
  if (options?.isAoe) return 'aoe_heavy';
  if (!move || isNeutralBasicStrike(move)) return 'basic';
  if (isHealMove(move)) return 'heal';
  if (!isMoveOffensive(move)) return 'buff_shield';

  // Close-range adjacent tile (orthogonal or diagonal, dist <= 1):
  // NEVER collapse into a tiny ranged line, debuff-only floor effect, or AoE ripple!
  if (chebyshevDist <= 1) {
    return 'melee';
  }

  if (moveHasHostileDebuffEffect(move)) return 'debuff_dot';
  return 'ranged';
}

function hashRand(seed: number, salt: number): number {
  const x = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function easeOutCubic(t: number): number {
  const u = 1 - Math.max(0, Math.min(1, t));
  return 1 - u * u * u;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const clamped = Math.max(0, Math.min(1, t));
  return 1 + c3 * Math.pow(clamped - 1, 3) + c1 * Math.pow(clamped - 1, 2);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function getArchetypeTiming(archetype: AttackVfxArchetype): {
  duration: number;
  impactAt: number;
} {
  switch (archetype) {
    case 'ranged':
      return {duration: 0.72, impactAt: 0.56};
    case 'debuff_dot':
      return {duration: 0.72, impactAt: 0.28};
    case 'melee':
      return {duration: 0.54, impactAt: 0.22};
    case 'aoe_heavy':
      return {duration: 0.72, impactAt: 0.28};
    case 'heal':
      return {duration: 0.68, impactAt: 0.2};
    case 'buff_shield':
      return {duration: 0.64, impactAt: 0.2};
    case 'basic':
      return {duration: 0.46, impactAt: 0.2};
  }
}

/**
 * Returns the readable sequential turn pacing wait duration (ms) for an action's
 * VFX archetype so each combatant visibly completes its attack animation before
 * the next actor moves or fires.
 */
export function getAttackVfxWaitMs(
  archetype: AttackVfxArchetype,
  actorSide: 'player' | 'ally' | 'enemy' = 'player',
): number {
  if (actorSide === 'player') {
    switch (archetype) {
      case 'ranged':
      case 'debuff_dot':
      case 'aoe_heavy':
        return 490;
      case 'heal':
      case 'buff_shield':
        return 430;
      case 'melee':
        return 420;
      case 'basic':
        return 380;
    }
  }
  if (actorSide === 'ally') {
    switch (archetype) {
      case 'ranged':
      case 'debuff_dot':
      case 'aoe_heavy':
        return 440;
      case 'heal':
      case 'buff_shield':
        return 390;
      case 'melee':
      case 'basic':
        return 350;
    }
  }
  switch (archetype) {
    case 'ranged':
    case 'debuff_dot':
    case 'aoe_heavy':
      return 410;
    case 'heal':
    case 'buff_shield':
      return 360;
    case 'melee':
    case 'basic':
      return 330;
  }
}

function pushSpark(system: AttackVfxSystem, spark: VfxSpark): void {
  if (system.sparks.length >= MAX_VFX_SPARKS) {
    system.sparks.shift();
  }
  system.sparks.push(spark);
}

function spawnImpactSparks(
  system: AttackVfxSystem,
  fx: ActiveAttackVfx,
): void {
  const pal = TYPE_PALETTES[fx.type] ?? TYPE_PALETTES.NEUTRAL;
  const tx = fx.toX;
  const ty = fx.toY;
  const intensityScale = Math.max(0.65, Math.min(1.5, fx.intensity));
  const rawBaseCount =
    fx.type === 'MIN' || fx.type === 'FAB'
      ? fx.isHeavy || fx.isCrit
        ? 18
        : 12
      : fx.isHeavy || fx.isCrit
        ? 16
        : 11;
  const baseCount = Math.max(7, Math.round(rawBaseCount * intensityScale));

  if (fx.archetype === 'heal' || fx.archetype === 'buff_shield') {
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + fx.seed;
      const r = 10 + hashRand(fx.seed, i + 3) * 20;
      pushSpark(system, {
        x: tx + Math.cos(ang) * r,
        y: ty + 14 + Math.sin(ang) * 8,
        vx: Math.cos(ang) * 14,
        vy: -(48 + hashRand(fx.seed, i + 17) * 44),
        gravity: -10,
        drag: 0.96,
        life: 0,
        maxLife: 0.42 + hashRand(fx.seed, i + 31) * 0.2,
        size: i % 2 === 0 ? 4.5 : 3.2,
        color:
          fx.archetype === 'heal'
            ? i % 3 === 0
              ? pal.core
              : '#4ade80'
            : i % 2 === 0
              ? pal.primary
              : pal.core,
        outline: DARK_OUTLINE,
        shape:
          fx.type === 'DAT'
            ? 'glyph'
            : fx.type === 'ORI' || fx.type === 'WRD'
              ? 'star'
              : fx.type === 'FLO'
                ? 'circle'
                : 'square',
        rot: 0,
        vRot: (hashRand(fx.seed, i + 45) - 0.5) * 6,
        glyph: i % 2 === 0 ? '+' : '1',
      });
    }
    return;
  }

  for (let i = 0; i < baseCount; i++) {
    const ang =
      (i / baseCount) * Math.PI * 2 +
      (hashRand(fx.seed, i * 3 + 1) - 0.5) * 0.45;
    const spd =
      (fx.isHeavy ? 115 : 80) + hashRand(fx.seed, i * 3 + 2) * 125;
    const isUpwardErupt =
      fx.archetype === 'debuff_dot' &&
      (fx.type === 'MIN' || fx.type === 'HEA' || fx.type === 'VIR');
    const vx = Math.cos(ang) * spd * (isUpwardErupt ? 0.72 : 1);
    const vy = isUpwardErupt
      ? -(75 + hashRand(fx.seed, i * 3 + 5) * 125)
      : Math.sin(ang) * spd;

    let shape: VfxSpark['shape'] = 'square';
    let glyph: string | undefined;
    let gravity = 0;
    let color =
      i % 3 === 0 ? pal.core : i % 3 === 1 ? pal.primary : pal.secondary;

    if (fx.type === 'MIN') {
      shape = i < 9 ? 'shard' : 'circle';
      gravity = i < 9 ? 340 : -35;
      color =
        i >= 9
          ? '#d6d3d1'
          : i % 3 === 0
            ? '#e5b869'
            : i % 3 === 1
              ? '#9a7348'
              : '#6b4d31';
    } else if (fx.type === 'FLO') {
      shape = 'circle';
      gravity = 230;
    } else if (fx.type === 'HEA') {
      shape = i % 3 === 0 ? 'circle' : 'diamond';
      gravity = -105;
      color =
        i % 4 === 0
          ? '#fefce8'
          : i % 4 === 1
            ? '#fbbf24'
            : i % 4 === 2
              ? '#f97316'
              : '#dc2626';
    } else if (fx.type === 'VOL') {
      shape = i % 2 === 0 ? 'star' : 'shard';
      gravity = 60;
    } else if (fx.type === 'BIO') {
      shape = i % 2 === 0 ? 'leaf' : 'circle';
      gravity = i % 2 === 0 ? 55 : 140;
      color = i % 2 === 0 ? '#22c55e' : '#a3e635';
    } else if (fx.type === 'FAB') {
      shape = i % 3 === 0 ? 'diamond' : 'shard';
      gravity = 280;
      color = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#fbbf24' : '#f97316';
    } else if (fx.type === 'DAT') {
      shape = i % 2 === 0 ? 'glyph' : 'square';
      glyph = i % 2 === 0 ? '0' : '1';
      gravity = -28;
    } else if (fx.type === 'APP') {
      shape = i % 2 === 0 ? 'glyph' : 'square';
      glyph = i % 4 === 0 ? '[X]' : i % 4 === 2 ? '[!]' : '[]';
    } else if (fx.type === 'GLI') {
      shape = 'square';
      color =
        i % 4 === 0
          ? '#ffffff'
          : i % 4 === 1
            ? '#e879f9'
            : i % 4 === 2
              ? '#22d3ee'
              : '#4ade80';
    } else if (fx.type === 'WRD') {
      shape = i % 2 === 0 ? 'diamond' : 'star';
    } else if (fx.type === 'ORI' || fx.archetype === 'basic') {
      shape = i % 2 === 0 ? 'star' : 'diamond';
    } else if (fx.type === 'OCC') {
      shape = i % 3 === 0 ? 'diamond' : 'circle';
      gravity = -65;
    } else if (fx.type === 'VIR') {
      shape = i % 2 === 0 ? 'shard' : 'circle';
      gravity = 135;
      color = i % 3 === 0 ? '#f43f5e' : i % 3 === 1 ? '#9f1239' : '#d946ef';
    }

    pushSpark(system, {
      x: tx + Math.cos(ang) * 4,
      y: ty + Math.sin(ang) * 4,
      vx,
      vy,
      gravity,
      drag: fx.type === 'MIN' || fx.type === 'FAB' ? 0.94 : 0.91,
      life: 0,
      maxLife: 0.28 + hashRand(fx.seed, i * 3 + 9) * 0.24,
      size:
        (fx.isCrit || fx.isHeavy ? 5.2 : 4.2) +
        hashRand(fx.seed, i * 3 + 11) * 3.2,
      color,
      outline: DARK_OUTLINE,
      shape,
      rot: ang,
      vRot: (hashRand(fx.seed, i * 3 + 13) - 0.5) * 15,
      glyph,
    });
  }
}

export function spawnAttackVfx(
  system: AttackVfxSystem,
  req: AttackVfxSpawnRequest,
  tileSize: number,
): void {
  const safeTile = Math.max(16, tileSize);
  const targetScale = Math.max(1, req.targetSize ?? 1);
  const fromX = (req.fromGx + 0.5) * safeTile;
  const fromY = (req.fromGy + 0.5) * safeTile;
  const toX = (req.toGx + 0.5 * targetScale) * safeTile;
  const toY = (req.toGy + 0.5 * targetScale) * safeTile;
  const inferredCheb = Math.max(
    Math.abs(Math.round(req.toGx - req.fromGx)),
    Math.abs(Math.round(req.toGy - req.fromGy)),
  );
  const chebDist =
    typeof req.chebyshevDist === 'number' && Number.isFinite(req.chebyshevDist)
      ? Math.max(0, Math.round(req.chebyshevDist))
      : inferredCheb;
  const isTrueAoe = Boolean(req.aoeTiles && req.aoeTiles.length > 0);

  let archetype =
    req.archetype ??
    classifyMoveVfxArchetype(req.move, chebDist, {
      isAoe: isTrueAoe,
      isHeavy: req.isHeavy,
    });

  let hasDebuffAccent =
    Boolean(req.hasDebuffAccent) || moveHasHostileDebuffEffect(req.move);

  // Safeguard: any single-target adjacent offensive attack (including point-blank
  // ranged or debuff skills) promotes cleanly into our close-range elemental renderer.
  if (
    !isTrueAoe &&
    chebDist <= 1 &&
    (archetype === 'ranged' || archetype === 'debuff_dot')
  ) {
    if (archetype === 'debuff_dot') hasDebuffAccent = true;
    archetype = 'melee';
  }
  if (!isTrueAoe && chebDist <= 1 && archetype === 'aoe_heavy') {
    archetype = 'melee';
  }

  const isCloseRange = archetype === 'melee' || archetype === 'basic';

  // Resolve attacker primary elemental type for Basic Strike / bump / neutral attacks
  let resolvedType: MoveElementType =
    req.type === 'NEUTRAL' ? 'NEUTRAL' : normalizeMoveType(req.type);
  if (
    resolvedType === 'NEUTRAL' &&
    req.attackerElement &&
    req.attackerElement !== 'NEUTRAL'
  ) {
    resolvedType = normalizeMoveType(req.attackerElement);
  }

  const defaultIntensity =
    archetype === 'basic'
      ? req.isCrit
        ? 0.96
        : 0.85
      : req.isHeavy || req.isCrit || (req.effectivenessMult ?? 1) >= 2
        ? 1.3
        : 1.16;
  const intensity =
    typeof req.intensity === 'number' && Number.isFinite(req.intensity)
      ? Math.max(0.65, Math.min(1.5, req.intensity))
      : defaultIntensity;

  const timing = getArchetypeTiming(archetype);
  const dx = toX - fromX;
  const dy = toY - fromY;
  const dist = Math.hypot(dx, dy);
  const angle = dist > 0.001 ? Math.atan2(dy, dx) : 0;

  if (system.effects.length >= MAX_ACTIVE_VFX) {
    system.effects.shift();
  }

  const fx: ActiveAttackVfx = {
    id: system.nextId++,
    type: resolvedType,
    archetype,
    fromX,
    fromY,
    toX,
    toY,
    targetRadius: safeTile * (targetScale > 1 ? 0.78 : 0.44),
    aoePoints: (req.aoeTiles ?? []).map((pt) => ({
      x: (pt.gx + 0.5) * safeTile,
      y: (pt.gy + 0.5) * safeTile,
    })),
    life: 0,
    duration: timing.duration,
    impactAt: timing.impactAt,
    impactSpawned: false,
    isCrit: Boolean(req.isCrit),
    isHeavy: Boolean(req.isHeavy || targetScale > 1),
    isCloseRange,
    hasDebuffAccent: isCloseRange && hasDebuffAccent,
    intensity,
    effectivenessMult: req.effectivenessMult ?? 1,
    seed: (system.nextId * 1.6180339) % 97,
    angle,
    dist,
  };

  system.effects.push(fx);
}

export function updateAttackVfx(system: AttackVfxSystem, rawDt: number): void {
  const dt = Math.min(0.05, Math.max(0, Number.isFinite(rawDt) ? rawDt : 0));
  if (dt <= 0) return;

  for (let i = system.effects.length - 1; i >= 0; i--) {
    const fx = system.effects[i];
    fx.life += dt;
    const t = fx.duration > 0 ? fx.life / fx.duration : 1;

    // Continuous mid-flight trail puffs for select projectile types
    if (
      fx.archetype === 'ranged' &&
      t < fx.impactAt &&
      Math.random() < 0.65
    ) {
      const flightT = clamp01(t / Math.max(0.05, fx.impactAt));
      const pal = TYPE_PALETTES[fx.type] ?? TYPE_PALETTES.NEUTRAL;
      if (fx.type === 'MIN') {
        const arcH = Math.max(34, fx.dist * 0.34);
        const px = fx.fromX + (fx.toX - fx.fromX) * flightT;
        const py =
          fx.fromY +
          (fx.toY - fx.fromY) * flightT -
          Math.sin(flightT * Math.PI) * arcH;
        pushSpark(system, {
          x: px + (Math.random() - 0.5) * 8,
          y: py + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 26,
          vy: 12 + Math.random() * 24,
          gravity: 110,
          drag: 0.94,
          life: 0,
          maxLife: 0.24,
          size: 3 + Math.random() * 2.5,
          color: Math.random() < 0.5 ? '#d6d3d1' : '#a8a29e',
          outline: DARK_OUTLINE,
          shape: 'square',
          rot: 0,
          vRot: 5,
        });
      } else if (fx.type === 'HEA') {
        const px = fx.fromX + (fx.toX - fx.fromX) * flightT;
        const py = fx.fromY + (fx.toY - fx.fromY) * flightT;
        pushSpark(system, {
          x: px + (Math.random() - 0.5) * 16,
          y: py + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 28,
          vy: -(38 + Math.random() * 48),
          gravity: -40,
          drag: 0.95,
          life: 0,
          maxLife: 0.3,
          size: 2.5 + Math.random() * 2.5,
          color: Math.random() < 0.5 ? pal.core : pal.primary,
          shape: 'circle',
          rot: 0,
          vRot: 0,
        });
      } else if (fx.type === 'FLO') {
        const perpX = -Math.sin(fx.angle);
        const perpY = Math.cos(fx.angle);
        const px = fx.fromX + (fx.toX - fx.fromX) * flightT;
        const py = fx.fromY + (fx.toY - fx.fromY) * flightT;
        const side = Math.random() < 0.5 ? 1 : -1;
        pushSpark(system, {
          x: px + perpX * side * 8,
          y: py + perpY * side * 8,
          vx: perpX * side * (42 + Math.random() * 44),
          vy: perpY * side * 34 - (28 + Math.random() * 34),
          gravity: 220,
          drag: 0.95,
          life: 0,
          maxLife: 0.28,
          size: 2.6 + Math.random() * 2.2,
          color: Math.random() < 0.45 ? '#e0f2fe' : '#22d3ee',
          outline: DARK_OUTLINE,
          shape: 'circle',
          rot: 0,
          vRot: 0,
        });
      } else if (fx.type === 'FAB') {
        const perpX = -Math.sin(fx.angle);
        const perpY = Math.cos(fx.angle);
        const arcOff = Math.sin(flightT * Math.PI) * 14;
        const px = fx.fromX + (fx.toX - fx.fromX) * flightT + perpX * arcOff;
        const py = fx.fromY + (fx.toY - fx.fromY) * flightT + perpY * arcOff;
        pushSpark(system, {
          x: px,
          y: py,
          vx: -Math.cos(fx.angle) * 62 + (Math.random() - 0.5) * 44,
          vy: -Math.sin(fx.angle) * 62 + (Math.random() - 0.5) * 44,
          gravity: 165,
          drag: 0.92,
          life: 0,
          maxLife: 0.2,
          size: 2.8,
          color: Math.random() < 0.5 ? '#fde047' : '#f97316',
          outline: DARK_OUTLINE,
          shape: 'diamond',
          rot: fx.angle,
          vRot: 12,
        });
      } else if (fx.type === 'WRD' || fx.type === 'ORI') {
        const perpX = -Math.sin(fx.angle);
        const perpY = Math.cos(fx.angle);
        const arcOff = Math.sin(flightT * Math.PI) * (fx.type === 'ORI' ? -24 : 16);
        const px = fx.fromX + (fx.toX - fx.fromX) * flightT + perpX * arcOff;
        const py = fx.fromY + (fx.toY - fx.fromY) * flightT + perpY * arcOff;
        pushSpark(system, {
          x: px + (Math.random() - 0.5) * 10,
          y: py + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 26,
          vy: (Math.random() - 0.5) * 26 - 10,
          gravity: -15,
          drag: 0.94,
          life: 0,
          maxLife: 0.26,
          size: 3.4,
          color:
            fx.type === 'ORI'
              ? Math.random() < 0.5
                ? '#fde047'
                : '#2dd4bf'
              : Math.random() < 0.5
                ? '#fde047'
                : '#93c5fd',
          outline: DARK_OUTLINE,
          shape: fx.type === 'ORI' ? 'star' : 'diamond',
          rot: Math.random() * 6,
          vRot: 7,
        });
      }
    }

    if (!fx.impactSpawned && t >= fx.impactAt) {
      fx.impactSpawned = true;
      spawnImpactSparks(system, fx);
    }

    if (fx.life >= fx.duration) {
      system.effects.splice(i, 1);
    }
  }

  for (let i = system.sparks.length - 1; i >= 0; i--) {
    const s = system.sparks[i];
    s.life += dt;
    if (s.life >= s.maxLife) {
      system.sparks.splice(i, 1);
      continue;
    }
    s.vy += s.gravity * dt;
    const damp = Math.pow(s.drag, dt * 60);
    s.vx *= damp;
    s.vy *= damp;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.rot += s.vRot * dt;
  }
}

// ============================================================================
// DRAWING PRIMITIVES (BOLD DARK PIXEL OUTLINES FOR ALL 6 PCB FLOOR COLORS)
// ============================================================================

function drawStar4(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  rot: number,
): void {
  const oR = Math.max(0, outerR);
  const iR = Math.max(0, innerR);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? oR : iR;
    const a = rot + (i * Math.PI) / 4;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
): void {
  const sx = Math.max(0.5, rx);
  const sy = Math.max(0.5, ry);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(sx, 0);
  ctx.lineTo(0, -sy);
  ctx.lineTo(-sx, 0);
  ctx.lineTo(0, sy);
  ctx.closePath();
  ctx.restore();
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sides: number,
  r: number,
  rot: number,
): void {
  const safeR = Math.max(0, r);
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i * Math.PI * 2) / sides;
    const px = x + Math.cos(a) * safeR;
    const py = y + Math.sin(a) * safeR;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawIsometricDataCube(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  edgeColor: string,
  fillTop: string,
  fillSide: string,
): void {
  const r = Math.max(3, size);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  const pts: Array<{x: number; y: number}> = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    pts.push({x: Math.cos(a) * r, y: Math.sin(a) * r});
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < 6; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = fillSide;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = DARK_OUTLINE;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(pts[3].x, pts[3].y);
  ctx.lineTo(pts[4].x, pts[4].y);
  ctx.lineTo(pts[5].x, pts[5].y);
  ctx.closePath();
  ctx.fillStyle = fillTop;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < 6; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.moveTo(0, 0);
  ctx.lineTo(pts[1].x, pts[1].y);
  ctx.moveTo(0, 0);
  ctx.lineTo(pts[3].x, pts[3].y);
  ctx.moveTo(0, 0);
  ctx.lineTo(pts[5].x, pts[5].y);
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.restore();
}

function drawSlashArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  startAng: number,
  endAng: number,
  width: number,
  outerColor: string,
  innerColor: string,
): void {
  const r = Math.max(2, radius);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, r, startAng, endAng);
  ctx.strokeStyle = DARK_OUTLINE;
  ctx.lineWidth = width + 5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, r, startAng, endAng);
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = width;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, r, startAng, endAng);
  ctx.strokeStyle = innerColor;
  ctx.lineWidth = Math.max(1.5, width * 0.42);
  ctx.stroke();
}

function drawLightningPath(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  segments: number,
  jitter: number,
  seed: number,
  outerColor: string,
  coreColor: string,
  lineWidth: number,
): Array<{x: number; y: number}> {
  const pts: Array<{x: number; y: number}> = [{x: x1, y: y1}];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;

  for (let i = 1; i < segments; i++) {
    const f = i / segments;
    const sign = i % 2 === 0 ? 1 : -1;
    const mag = 0.45 + hashRand(seed, i * 11) * 0.75;
    const off = sign * mag * jitter;
    pts.push({
      x: x1 + dx * f + nx * off,
      y: y1 + dy * f + ny * off,
    });
  }
  pts.push({x: x2, y: y2});

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
  };

  ctx.lineJoin = 'miter';
  ctx.lineCap = 'round';
  trace();
  ctx.strokeStyle = DARK_OUTLINE;
  ctx.lineWidth = lineWidth + 5;
  ctx.stroke();

  trace();
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = lineWidth + 1.5;
  ctx.stroke();

  trace();
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = Math.max(1.5, lineWidth * 0.48);
  ctx.stroke();

  return pts;
}

function drawImpactShockRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  postT: number,
  maxRadius: number,
  primary: string,
  core: string,
): void {
  if (postT <= 0 || postT >= 1) return;
  const r = Math.max(2, maxRadius * easeOutCubic(postT));
  const alpha = Math.max(0, 1 - postT);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = DARK_OUTLINE;
  ctx.lineWidth = 6 * alpha + 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = primary;
  ctx.lineWidth = 3.5 * alpha + 1;
  ctx.stroke();

  if (postT < 0.45) {
    const coreAlpha = 1 - postT / 0.45;
    ctx.globalAlpha = coreAlpha * 0.75;
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, maxRadius * 0.36 * (1 - postT)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// GROUND LAYER VFX (RENDERED BELOW MONSTER SPRITES FOR REAL 3D DEPTH)
// ============================================================================

export function drawAttackVfxGround(
  ctx: CanvasRenderingContext2D,
  system: AttackVfxSystem,
  tileSize: number,
): void {
  if (system.effects.length === 0) return;

  for (const fx of system.effects) {
    const t = clamp01(fx.life / Math.max(0.01, fx.duration));
    const pal = TYPE_PALETTES[fx.type] ?? TYPE_PALETTES.NEUTRAL;
    const footY = fx.toY + fx.targetRadius * 0.62;
    const fadeOut = t > 0.72 ? clamp01(1 - (t - 0.72) / 0.28) : 1;

    ctx.save();

    // 1. MIN Ranged Rock Throw: moving ground contact shadow + dust impact ring
    if (fx.type === 'MIN' && fx.archetype === 'ranged') {
      const flightT = clamp01(t / fx.impactAt);
      if (t < fx.impactAt) {
        const sx = fx.fromX + (fx.toX - fx.fromX) * flightT;
        const sy = fx.fromY + (fx.toY - fx.fromY) * flightT + tileSize * 0.26;
        const arcFactor = Math.sin(flightT * Math.PI);
        const rx = Math.max(4, 15 - arcFactor * 5);
        const ry = Math.max(2, 6.5 - arcFactor * 2.2);
        ctx.fillStyle = `rgba(5, 9, 18, ${0.58 - arcFactor * 0.22})`;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const postT = (t - fx.impactAt) / Math.max(0.01, 1 - fx.impactAt);
        ctx.globalAlpha = Math.max(0, 1 - postT);
        for (let d = 0; d < 6; d++) {
          const da = (d * Math.PI) / 3 + fx.seed;
          const dist = 10 + postT * 28;
          const dr = Math.max(2, (8 + (d % 2) * 3) * (1 - postT * 0.55));
          ctx.fillStyle = '#d6d3d1';
          ctx.beginPath();
          ctx.arc(
            fx.toX + Math.cos(da) * dist,
            footY + Math.sin(da) * dist * 0.45,
            dr,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(
          fx.toX,
          footY,
          Math.max(2, 12 + postT * 36),
          Math.max(1, 5 + postT * 15),
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
        ctx.strokeStyle = '#d6d3d1';
        ctx.lineWidth = 2.8;
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }

    // 1b. FLO Ranged Impact: multi-ring water ripple splash under target
    if (fx.type === 'FLO' && fx.archetype === 'ranged' && t >= fx.impactAt) {
      const postT = (t - fx.impactAt) / Math.max(0.01, 1 - fx.impactAt);
      for (let r = 0; r < 2; r++) {
        const rt = clamp01(postT * 1.15 - r * 0.22);
        if (rt <= 0) continue;
        ctx.globalAlpha = Math.max(0, 1 - rt);
        ctx.beginPath();
        ctx.ellipse(
          fx.toX,
          footY,
          Math.max(2, fx.targetRadius * (0.4 + rt * 1.15)),
          Math.max(1, fx.targetRadius * (0.18 + rt * 0.48)),
          0,
          0,
          Math.PI * 2,
        );
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = r === 0 ? '#22d3ee' : '#e0f2fe';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }

    // 1c. VOL Ranged: sharp golden-cyan ground shock ring at target feet
    if (fx.type === 'VOL' && fx.archetype === 'ranged' && t > 0.1) {
      const shockT = clamp01((t - 0.1) / 0.75);
      ctx.globalAlpha = Math.max(0, 1 - shockT);
      ctx.beginPath();
      ctx.ellipse(
        fx.toX,
        footY,
        Math.max(2, fx.targetRadius * (0.45 + shockT * 0.9)),
        Math.max(1, fx.targetRadius * (0.18 + shockT * 0.36)),
        0,
        0,
        Math.PI * 2,
      );
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = shockT < 0.4 ? '#facc15' : '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // 1d. BESPOKE 13-TYPE CLOSE-RANGE GROUND DEPTH LAYER (ZERO PLAIN CIRCLE RIPPLES!)
    if (fx.isCloseRange) {
      const grow = easeOutCubic(clamp01(t / 0.24));
      const closeFade = t > 0.62 ? clamp01(1 - (t - 0.62) / 0.38) : 1;
      const sc = fx.intensity;
      const cos = Math.cos(fx.angle);
      const sin = Math.sin(fx.angle);
      const perpX = -sin;
      const perpY = cos;
      ctx.globalAlpha = closeFade;

      switch (fx.type) {
        case 'MIN': {
          // Jagged obsidian-amber tectonic fracture lines splitting under target
          for (let i = 0; i < 6; i++) {
            const a = fx.angle + (i - 2.5) * 0.92 + fx.seed * 0.15;
            const len = fx.targetRadius * (0.9 + hashRand(fx.seed, i) * 0.55) * grow * sc;
            const mx = fx.toX + Math.cos(a + 0.22) * len * 0.52;
            const my = footY + Math.sin(a + 0.22) * len * 0.24;
            const ex = fx.toX + Math.cos(a) * len;
            const ey = footY + Math.sin(a) * len * 0.46;
            ctx.beginPath();
            ctx.moveTo(fx.toX, footY);
            ctx.lineTo(mx, my);
            ctx.lineTo(ex, ey);
            ctx.strokeStyle = DARK_OUTLINE;
            ctx.lineWidth = 5.2;
            ctx.stroke();
            ctx.strokeStyle = i % 2 === 0 ? '#d99b38' : '#fef08a';
            ctx.lineWidth = 2.1;
            ctx.stroke();
          }
          break;
        }
        case 'HEA': {
          // Charred directional scorch streak + glowing ember fissures along strike vector
          ctx.save();
          ctx.translate(fx.toX - cos * 4, footY - 2);
          ctx.rotate(fx.angle);
          ctx.fillStyle = 'rgba(38, 10, 4, 0.74)';
          ctx.beginPath();
          ctx.ellipse(0, 0, Math.max(2, fx.targetRadius * 1.15 * grow * sc), Math.max(1, fx.targetRadius * 0.36 * grow), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ea580c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-fx.targetRadius * 0.85 * grow, -4);
          ctx.lineTo(fx.targetRadius * 0.75 * grow, 0);
          ctx.lineTo(-fx.targetRadius * 0.65 * grow, 5);
          ctx.stroke();
          ctx.restore();
          break;
        }
        case 'FLO': {
          // Sweeping directional foam wake fan under target feet (NOT a circular ripple!)
          ctx.save();
          ctx.translate(fx.toX, footY);
          ctx.rotate(fx.angle);
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(-fx.targetRadius * 0.65, 0);
            ctx.quadraticCurveTo(
              fx.targetRadius * 0.1,
              side * fx.targetRadius * 0.55 * grow * sc,
              fx.targetRadius * 0.95 * grow * sc,
              side * fx.targetRadius * 0.25 * grow,
            );
            ctx.strokeStyle = DARK_OUTLINE;
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.stroke();
            ctx.strokeStyle = side > 0 ? '#22d3ee' : '#0ea5e9';
            ctx.lineWidth = 2.5;
            ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case 'VOL': {
          // Scorched zigzag static ground forks radiating from target feet
          const jTick = Math.floor(fx.life * 55);
          for (let i = 0; i < 3; i++) {
            const a = fx.angle + (i - 1) * 1.15;
            const len = fx.targetRadius * (0.95 + (i % 2) * 0.25) * grow * sc;
            drawLightningPath(
              ctx,
              fx.toX - cos * 6,
              footY,
              fx.toX + Math.cos(a) * len,
              footY + Math.sin(a) * len * 0.45,
              3,
              5.5,
              fx.seed + jTick + i * 17,
              i === 1 ? '#facc15' : '#38bdf8',
              '#ffffff',
              2,
            );
          }
          break;
        }
        case 'BIO': {
          // Tangled dark-emerald root fissures + toxic-lime pollen scatter on tile
          for (let i = 0; i < 4; i++) {
            const side = i % 2 === 0 ? 1 : -1;
            const reach = fx.targetRadius * (0.85 + (i % 2) * 0.25) * grow * sc;
            ctx.beginPath();
            ctx.moveTo(fx.toX - cos * 12, footY);
            ctx.quadraticCurveTo(
              fx.toX + perpX * side * 16,
              footY + perpY * side * 8,
              fx.toX + cos * reach + perpX * side * 8,
              footY + sin * reach * 0.45,
            );
            ctx.strokeStyle = DARK_OUTLINE;
            ctx.lineWidth = 4.6;
            ctx.stroke();
            ctx.strokeStyle = i % 2 === 0 ? '#15803d' : '#84cc16';
            ctx.lineWidth = 2.1;
            ctx.stroke();
          }
          break;
        }
        case 'FAB': {
          // Parallel steel grind gouges etched into PCB floor under clamping jaws
          for (const off of [-8, 0, 8]) {
            const gx1 = fx.toX - cos * fx.targetRadius * 0.75 + perpX * off;
            const gy1 = footY - sin * fx.targetRadius * 0.3 + perpY * off * 0.45;
            const gx2 = fx.toX + cos * fx.targetRadius * 0.8 * grow * sc + perpX * off;
            const gy2 = footY + sin * fx.targetRadius * 0.35 * grow * sc + perpY * off * 0.45;
            ctx.beginPath();
            ctx.moveTo(gx1, gy1);
            ctx.lineTo(gx2, gy2);
            ctx.strokeStyle = DARK_OUTLINE;
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.strokeStyle = off === 0 ? '#f59e0b' : '#cbd5e1';
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
          break;
        }
        case 'APP': {
          // Ghostly cyan-indigo phase-rift diamond shadow on floor under target
          ctx.save();
          ctx.translate(fx.toX, footY);
          ctx.scale(1, 0.45);
          drawDiamond(ctx, 0, 0, fx.targetRadius * 1.1 * grow * sc, fx.targetRadius * 0.75 * grow * sc, fx.angle);
          ctx.fillStyle = 'rgba(30, 27, 75, 0.72)';
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.restore();
          break;
        }
        case 'GLI': {
          // Offset RGB horizontal floor scan-tear bars
          const gTick = Math.floor(fx.life / 0.045);
          const barCols = ['#e879f9', '#22d3ee', '#4ade80'];
          for (let i = 0; i < 4; i++) {
            const bw = (22 + (i % 2) * 14) * grow * sc;
            const jx = (hashRand(fx.seed + gTick, i * 5) - 0.5) * 18;
            ctx.fillStyle = barCols[(i + gTick) % 3];
            ctx.fillRect(fx.toX - bw / 2 + jx, footY - 8 + i * 4.5, bw, 2.8);
          }
          break;
        }
        case 'DAT': {
          // Isometric holographic diamond grid tile flashing under target
          ctx.save();
          ctx.translate(fx.toX, footY);
          ctx.scale(1, 0.5);
          const r = fx.targetRadius * 1.08 * grow * sc;
          drawPolygon(ctx, 0, 0, 4, r, Math.PI / 4);
          ctx.fillStyle = 'rgba(4, 32, 20, 0.72)';
          ctx.fill();
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          drawPolygon(ctx, 0, 0, 4, r * 0.62, Math.PI / 4 + t * 1.5);
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
          break;
        }
        case 'OCC': {
          // Eerie flickering amethyst-violet runic hex sigil beneath target
          const r = Math.max(4, fx.targetRadius * 1.18 * grow * sc);
          const flicker = 0.72 + 0.28 * Math.sin(t * 44 + fx.seed);
          ctx.save();
          ctx.globalAlpha = closeFade * flicker;
          ctx.translate(fx.toX, footY);
          ctx.scale(1, 0.46);
          ctx.rotate(t * 2.8);
          ctx.fillStyle = 'rgba(31, 7, 48, 0.78)';
          drawPolygon(ctx, 0, 0, 6, r, 0);
          ctx.fill();
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 5.5;
          ctx.stroke();
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2.6;
          ctx.stroke();
          drawPolygon(ctx, 0, 0, 3, r * 0.84, 0);
          ctx.strokeStyle = '#ec4899';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          drawPolygon(ctx, 0, 0, 3, r * 0.84, Math.PI);
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();
          break;
        }
        case 'WRD': {
          // Golden hard-light hexagonal prism grid flash on floor
          ctx.save();
          ctx.translate(fx.toX, footY);
          ctx.scale(1, 0.48);
          const r = Math.max(4, fx.targetRadius * 1.08 * grow * sc);
          drawPolygon(ctx, 0, 0, 6, r, fx.angle);
          ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
          ctx.fill();
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.6;
          ctx.stroke();
          drawPolygon(ctx, 0, 0, 6, r * 0.56, fx.angle + Math.PI / 6);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
          break;
        }
        case 'ORI': {
          // Radiant golden-cyan celestial star-crest on floor anchoring twin light shafts
          ctx.save();
          ctx.translate(fx.toX, footY);
          ctx.scale(1, 0.48);
          const r = Math.max(4, fx.targetRadius * 1.2 * grow * sc);
          drawStar4(ctx, 0, 0, r, r * 0.34, t * 3.4);
          ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
          ctx.fill();
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 4.5;
          ctx.stroke();
          ctx.strokeStyle = '#2dd4bf';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();
          break;
        }
        case 'VIR': {
          // Pulsing bio-digital crimson-magenta corruption veins cracking across target tile
          const pulse = 0.78 + 0.22 * Math.sin(t * 36);
          ctx.globalAlpha = closeFade * pulse;
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3 + fx.angle * 0.35;
            const len = fx.targetRadius * (1.02 + (i % 2) * 0.24) * grow * sc;
            const b1x = fx.toX + Math.cos(a) * len * 0.52;
            const b1y = footY + Math.sin(a) * len * 0.24;
            const b2x = b1x + Math.cos(a + (i % 2 === 0 ? 0.52 : -0.52)) * len * 0.52;
            const b2y = b1y + Math.sin(a + (i % 2 === 0 ? 0.52 : -0.52)) * len * 0.24;
            ctx.beginPath();
            ctx.moveTo(fx.toX, footY);
            ctx.lineTo(b1x, b1y);
            ctx.lineTo(b2x, b2y);
            ctx.strokeStyle = DARK_OUTLINE;
            ctx.lineWidth = 5;
            ctx.stroke();
            ctx.strokeStyle = i % 2 === 0 ? '#f43f5e' : '#d946ef';
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }
          break;
        }
        default:
          break;
      }

      // Optional point-blank debuff hex accent when a debuff/DOT skill is cast at dist <= 1
      if (fx.hasDebuffAccent && fx.type !== 'OCC') {
        ctx.save();
        ctx.globalAlpha = closeFade * 0.85;
        ctx.translate(fx.toX, footY);
        ctx.scale(1, 0.44);
        drawPolygon(ctx, 0, 0, 6, Math.max(4, fx.targetRadius * 1.18 * grow), -t * 3.2);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = pal.secondary;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      continue;
    }

    // 2. MIN Debuff/DOT (ranged): jagged dark seismic floor crack spreads first before rock spires erupt!
    if (fx.type === 'MIN' && (fx.archetype === 'debuff_dot' || fx.archetype === 'aoe_heavy')) {
      const crackScale = easeOutCubic(clamp01(t / 0.22));
      ctx.globalAlpha = fadeOut;
      ctx.fillStyle = 'rgba(10, 7, 4, 0.88)';
      ctx.beginPath();
      ctx.ellipse(
        fx.toX,
        footY,
        Math.max(2, fx.targetRadius * 1.05 * crackScale),
        Math.max(1, fx.targetRadius * 0.42 * crackScale),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7 + fx.seed * 0.2;
        const len = fx.targetRadius * (1.05 + hashRand(fx.seed, i) * 0.5) * crackScale;
        const midX = fx.toX + Math.cos(a + 0.16) * len * 0.55;
        const midY = footY + Math.sin(a + 0.16) * len * 0.25;
        const endX = fx.toX + Math.cos(a) * len;
        const endY = footY + Math.sin(a) * len * 0.44;
        ctx.beginPath();
        ctx.moveTo(fx.toX, footY);
        ctx.lineTo(midX, midY);
        ctx.lineTo(endX, endY);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 5.5;
        ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? '#d99b38' : '#fef08a';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }

    // 3. HEA Debuff/DOT: scorched radiant ember ring on ground
    if (fx.type === 'HEA' && fx.archetype === 'debuff_dot') {
      const grow = easeOutCubic(clamp01(t / 0.26));
      ctx.globalAlpha = fadeOut;
      ctx.fillStyle = 'rgba(28, 7, 4, 0.62)';
      ctx.beginPath();
      ctx.ellipse(
        fx.toX,
        footY,
        Math.max(2, fx.targetRadius * 0.95 * grow),
        Math.max(1, fx.targetRadius * 0.38 * grow),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(
        fx.toX,
        footY,
        Math.max(1, fx.targetRadius * 0.68 * grow),
        Math.max(1, fx.targetRadius * 0.26 * grow),
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // 4. FLO Debuff/DOT: spinning concentric sapphire-cyan whirlpool undertow!
    if (fx.type === 'FLO' && fx.archetype === 'debuff_dot') {
      const grow = easeOutCubic(clamp01(t / 0.25));
      const spin = t * 9.5;
      ctx.globalAlpha = fadeOut;
      ctx.fillStyle = 'rgba(8, 47, 73, 0.72)';
      ctx.beginPath();
      ctx.ellipse(
        fx.toX,
        footY,
        Math.max(2, fx.targetRadius * 1.15 * grow),
        Math.max(1, fx.targetRadius * 0.48 * grow),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 4;
      ctx.stroke();

      for (let ring = 0; ring < 3; ring++) {
        const rr = fx.targetRadius * (0.42 + ring * 0.34) * grow;
        const start = spin * (ring % 2 === 0 ? 1 : -1.2) + ring * 1.6;
        ctx.beginPath();
        ctx.ellipse(
          fx.toX,
          footY,
          Math.max(1, rr),
          Math.max(1, rr * 0.42),
          0,
          start,
          start + Math.PI * 1.35,
        );
        ctx.strokeStyle = ring === 0 ? '#e0f2fe' : ring === 1 ? '#22d3ee' : '#0284c7';
        ctx.lineWidth = ring === 0 ? 2.5 : 3;
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }

    // 5. OCC Debuff/DOT: rotating glowing violet-crimson Arcane Hex Sigil Circle!
    if (fx.type === 'OCC' && fx.archetype === 'debuff_dot') {
      const grow = easeOutCubic(clamp01(t / 0.24));
      const r = Math.max(4, fx.targetRadius * 1.15 * grow);
      ctx.save();
      ctx.globalAlpha = fadeOut;
      ctx.translate(fx.toX, footY);
      ctx.scale(1, 0.46);
      ctx.rotate(t * 2.6);

      ctx.fillStyle = 'rgba(31, 7, 48, 0.72)';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Inscribed 6-point hexagram (two opposing triangles)
      drawPolygon(ctx, 0, 0, 3, r * 0.86, 0);
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      drawPolygon(ctx, 0, 0, 3, r * 0.86, Math.PI);
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
      ctx.restore();
      continue;
    }

    // 6. WRD & ORI Debuff/DOT: rotating golden-cyan Sanctuary / Genesis Seal on floor!
    if ((fx.type === 'WRD' || fx.type === 'ORI') && fx.archetype === 'debuff_dot') {
      const grow = easeOutCubic(clamp01(t / 0.22));
      const r = Math.max(4, fx.targetRadius * 1.12 * grow);
      ctx.save();
      ctx.globalAlpha = fadeOut;
      ctx.translate(fx.toX, footY);
      ctx.scale(1, 0.46);
      ctx.rotate(t * (fx.type === 'ORI' ? 2.4 : -2.2));
      drawPolygon(ctx, 0, 0, 8, r, 0);
      ctx.fillStyle =
        fx.type === 'ORI'
          ? 'rgba(20, 41, 43, 0.65)'
          : 'rgba(23, 37, 84, 0.68)';
      ctx.fill();
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 3;
      ctx.stroke();

      drawStar4(ctx, 0, 0, r * 0.85, r * 0.34, Math.PI / 4);
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
      ctx.restore();
      continue;
    }

    // 7. VIR Debuff/DOT: dark crimson-magenta spreading circuit veins across target tile!
    if (fx.type === 'VIR' && fx.archetype === 'debuff_dot') {
      const grow = easeOutCubic(clamp01(t / 0.32));
      ctx.globalAlpha = fadeOut;
      ctx.fillStyle = 'rgba(31, 5, 11, 0.72)';
      ctx.beginPath();
      ctx.ellipse(
        fx.toX,
        footY,
        Math.max(2, fx.targetRadius * 0.95 * grow),
        Math.max(1, fx.targetRadius * 0.42 * grow),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + 0.25;
        const len = fx.targetRadius * 1.15 * grow;
        const b1x = fx.toX + Math.cos(a) * len * 0.55;
        const b1y = footY + Math.sin(a) * len * 0.24;
        const b2x = b1x + Math.cos(a + 0.55) * len * 0.5;
        const b2y = b1y + Math.sin(a + 0.55) * len * 0.22;
        ctx.beginPath();
        ctx.moveTo(fx.toX, footY);
        ctx.lineTo(b1x, b1y);
        ctx.lineTo(b2x, b2y);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? '#f43f5e' : '#d946ef';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }

    // 8. BIO Debuff/DOT: toxic bubbling spore puddle beneath erupting vines
    if (fx.type === 'BIO' && fx.archetype === 'debuff_dot') {
      const grow = easeOutCubic(clamp01(t / 0.26));
      ctx.globalAlpha = fadeOut;
      ctx.fillStyle = 'rgba(22, 101, 52, 0.65)';
      ctx.beginPath();
      ctx.ellipse(
        fx.toX,
        footY,
        Math.max(2, fx.targetRadius * 1.05 * grow),
        Math.max(1, fx.targetRadius * 0.44 * grow),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // 9. Heal / Buff / Shield: thematic glowing ground aura ring under target
    if (fx.archetype === 'heal' || fx.archetype === 'buff_shield') {
      const grow = easeOutCubic(clamp01(t / 0.28));
      ctx.globalAlpha = fadeOut * 0.9;
      const rx = Math.max(4, fx.targetRadius * (0.72 + 0.35 * grow));
      const ry = Math.max(2, rx * 0.42);
      ctx.beginPath();
      ctx.ellipse(fx.toX, footY, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = fx.archetype === 'heal' ? '#34d399' : pal.primary;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // 10. AoE Heavy ground shockwave across all affected tiles
    if (fx.archetype === 'aoe_heavy') {
      const expand = easeOutCubic(t);
      ctx.globalAlpha = Math.max(0, 1 - t);
      const maxR = Math.max(fx.targetRadius * 2.4, tileSize * 2.1);
      ctx.beginPath();
      ctx.arc(fx.fromX, fx.fromY, Math.max(4, maxR * expand), 0, Math.PI * 2);
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 10 * (1 - t) + 2;
      ctx.stroke();
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 5 * (1 - t) + 1.5;
      ctx.stroke();

      for (const pt of fx.aoePoints) {
        const pr = Math.max(2, tileSize * 0.42 * expand);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pr, 0, Math.PI * 2);
        ctx.strokeStyle = pal.secondary;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

// ============================================================================
// FOREGROUND LAYER VFX (RENDERED ABOVE MONSTER SPRITES)
// ============================================================================

function drawRangedVfx(
  ctx: CanvasRenderingContext2D,
  fx: ActiveAttackVfx,
  t: number,
  tileSize: number,
): void {
  const pal = TYPE_PALETTES[fx.type] ?? TYPE_PALETTES.NEUTRAL;
  const flightT = clamp01(t / Math.max(0.05, fx.impactAt));
  const postT =
    t > fx.impactAt
      ? clamp01((t - fx.impactAt) / Math.max(0.05, 1 - fx.impactAt))
      : 0;
  const cx = fx.fromX + (fx.toX - fx.fromX) * flightT;
  const cy = fx.fromY + (fx.toY - fx.fromY) * flightT;
  const cos = Math.cos(fx.angle);
  const sin = Math.sin(fx.angle);
  const perpX = -sin;
  const perpY = cos;

  switch (fx.type) {
    case 'MIN': {
      // TUMBLING FACETED BOULDER THROW along a high parabolic arc
      if (t < fx.impactAt) {
        const arcH = Math.max(44, fx.dist * 0.42);
        const rx = cx;
        const ry = cy - Math.sin(flightT * Math.PI) * arcH;
        const rockR = 15.5 + Math.sin(flightT * Math.PI) * 4;
        const rot = flightT * Math.PI * 4.2 + fx.seed;

        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(rot);

        ctx.beginPath();
        const verts: Array<{x: number; y: number}> = [];
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI * 2) / 8;
          const rr = rockR * (0.78 + hashRand(fx.seed, i + 4) * 0.36);
          const vx = Math.cos(a) * rr;
          const vy = Math.sin(a) * rr;
          verts.push({x: vx, y: vy});
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fillStyle = '#8b6a46';
        ctx.fill();
        ctx.lineWidth = 3.4;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(1, 1);
        ctx.lineTo(verts[3].x, verts[3].y);
        ctx.lineTo(verts[4].x, verts[4].y);
        ctx.lineTo(verts[5].x, verts[5].y);
        ctx.lineTo(verts[6].x, verts[6].y);
        ctx.closePath();
        ctx.fillStyle = '#4e351e';
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-2, -2);
        ctx.lineTo(verts[0].x * 0.88, verts[0].y * 0.88);
        ctx.lineTo(verts[1].x * 0.88, verts[1].y * 0.88);
        ctx.lineTo(verts[7].x * 0.88, verts[7].y * 0.88);
        ctx.closePath();
        ctx.fillStyle = '#e5b869';
        ctx.fill();

        ctx.strokeStyle = '#2b1c10';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-5, -3);
        ctx.lineTo(2, 1);
        ctx.lineTo(6, -4);
        ctx.moveTo(2, 1);
        ctx.lineTo(4, 7);
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-5, -6, 4.5, 4.5);
        ctx.restore();
      } else {
        drawImpactShockRing(
          ctx,
          fx.toX,
          fx.toY,
          postT,
          fx.targetRadius * 1.2,
          '#d99b38',
          '#fef08a',
        );
      }
      break;
    }

    case 'HEA': {
      // VOLUMETRIC FLAMETHROWER PLUME (ZERO STRAIGHT BEAM!)
      const streamFade = t > 0.7 ? clamp01(1 - (t - 0.7) / 0.3) : 1;
      const reach = easeOutCubic(clamp01(t / 0.48));
      const puffCount = 16;

      ctx.save();
      ctx.globalAlpha = streamFade;

      if (t < 0.56) {
        const muzzleR = 11 + Math.sin(t * 48) * 3.5;
        const mx = fx.fromX + cos * 12;
        const my = fx.fromY + sin * 12;
        ctx.fillStyle = 'rgba(249, 115, 22, 0.55)';
        ctx.beginPath();
        ctx.arc(mx, my, Math.max(3, muzzleR * 1.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(mx, my, Math.max(2, muzzleR * 0.65), 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = puffCount - 1; i >= 0; i--) {
        const frac = (i + 0.45) / puffCount;
        if (frac > reach) continue;
        const ageFactor = clamp01((reach - frac) / 0.65);
        const billowAmp = 4 + frac * 15;
        const sway =
          Math.sin(t * 24 - i * 0.95 + fx.seed) * billowAmp +
          (hashRand(fx.seed, i * 5) - 0.5) * frac * 10;
        const riseLift = -frac * 8 - ageFactor * 5;
        const px = fx.fromX + (fx.toX - fx.fromX) * frac + perpX * sway;
        const py =
          fx.fromY + (fx.toY - fx.fromY) * frac + perpY * sway + riseLift;
        const rOuter = Math.max(
          5,
          6.5 + frac * 18 + Math.sin(t * 30 + i * 1.3) * 3,
        );

        ctx.fillStyle = DARK_OUTLINE;
        ctx.beginPath();
        ctx.arc(px, py, rOuter + 2.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle =
          frac > 0.78 ? '#991b1b' : frac > 0.52 ? '#dc2626' : '#ea580c';
        ctx.beginPath();
        ctx.arc(px, py, rOuter, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = frac > 0.72 ? '#f97316' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(
          px - cos * 1.5,
          py - sin * 1.5,
          Math.max(2, rOuter * 0.68),
          0,
          Math.PI * 2,
        );
        ctx.fill();

        if (frac < 0.76) {
          ctx.fillStyle = '#fefce8';
          ctx.beginPath();
          ctx.arc(px, py, Math.max(1.5, rOuter * 0.34), 0, Math.PI * 2);
          ctx.fill();
        }

        if (i % 2 === 0 && frac > 0.18) {
          const tongueDir = i % 4 === 0 ? 1 : -1;
          const tx = px + perpX * tongueDir * (rOuter * 0.95);
          const ty = py + perpY * tongueDir * (rOuter * 0.95) - 7;
          ctx.beginPath();
          ctx.moveTo(px - 4, py);
          ctx.quadraticCurveTo(
            (px + tx) * 0.5 + perpX * tongueDir * 4,
            (py + ty) * 0.5 - 5,
            tx,
            ty,
          );
          ctx.quadraticCurveTo(px + 3, py - 2, px + 4, py);
          ctx.closePath();
          ctx.fillStyle = '#fde047';
          ctx.fill();
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      if (postT > 0) {
        const burstAlpha = clamp01(1 - postT);
        ctx.globalAlpha = burstAlpha;
        for (let f = 0; f < 6; f++) {
          const a = (f * Math.PI) / 3 + postT * 1.6 + fx.seed;
          const dist = 10 + easeOutCubic(postT) * (fx.targetRadius * 0.95);
          const bx = fx.toX + Math.cos(a) * dist;
          const by = fx.toY + Math.sin(a) * dist - postT * 12;
          const fr = Math.max(2, 12 - postT * 7);
          ctx.fillStyle = DARK_OUTLINE;
          ctx.beginPath();
          ctx.arc(bx, by, fr + 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = f % 2 === 0 ? '#f97316' : '#fbbf24';
          ctx.beginPath();
          ctx.arc(bx, by, fr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (postT > 0) {
        drawImpactShockRing(
          ctx,
          fx.toX,
          fx.toY,
          postT,
          fx.targetRadius * 1.25,
          '#f97316',
          '#fef9c3',
        );
      }
      break;
    }

    case 'FLO': {
      // SURGING HYDRO WAVE & GEYSER STREAM (ZERO STRAIGHT BEAM!)
      const streamFade = t > 0.7 ? clamp01(1 - (t - 0.7) / 0.3) : 1;
      const waveCount = 5;

      ctx.save();
      ctx.globalAlpha = streamFade;

      for (let g = 0; g < 9; g++) {
        const delay = g * 0.042;
        const localT = clamp01((t - delay) / Math.max(0.22, fx.impactAt));
        if (t < delay || localT >= 1) continue;
        const side = g % 2 === 0 ? 1 : -1;
        const lateral =
          Math.sin(localT * Math.PI * 2 + g * 0.9) * (6 + (g % 3) * 4) * side;
        const hopY = -Math.sin(localT * Math.PI) * (8 + (g % 3) * 5);
        const gx = fx.fromX + (fx.toX - fx.fromX) * localT + perpX * lateral;
        const gy =
          fx.fromY + (fx.toY - fx.fromY) * localT + perpY * lateral + hopY;
        const rad = Math.max(3, 5.5 + (g % 3) * 2.2);

        ctx.fillStyle = DARK_OUTLINE;
        ctx.beginPath();
        ctx.arc(gx, gy, rad + 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = g % 2 === 0 ? '#0284c7' : '#0ea5e9';
        ctx.beginPath();
        ctx.arc(gx, gy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(
          gx - rad * 0.25,
          gy - rad * 0.25,
          Math.max(1.5, rad * 0.45),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      for (let w = 0; w < waveCount; w++) {
        const delay = w * 0.07;
        const localT = clamp01((t - delay) / Math.max(0.22, fx.impactAt - 0.04));
        if (t < delay || localT >= 1) continue;
        const wx = fx.fromX + (fx.toX - fx.fromX) * localT;
        const wy =
          fx.fromY +
          (fx.toY - fx.fromY) * localT -
          Math.sin(localT * Math.PI) * 10;
        const waveR = 12 + localT * 10;

        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(fx.angle);
        ctx.beginPath();
        ctx.arc(0, 0, waveR, -1.08, 1.08);
        ctx.arc(-waveR * 0.42, 0, waveR * 0.78, 0.92, -0.92, true);
        ctx.closePath();
        ctx.fillStyle = w % 2 === 0 ? '#0284c7' : '#0ea5e9';
        ctx.fill();
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, waveR * 0.92, -0.95, 0.95);
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(waveR * 0.65, -waveR * 0.75, 2.8, 0, Math.PI * 2);
        ctx.arc(waveR * 0.65, waveR * 0.75, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (postT > 0) {
        const crownAlpha = clamp01(1 - postT);
        ctx.globalAlpha = crownAlpha;
        for (let p = 0; p < 7; p++) {
          const ang = -Math.PI * 0.92 + (p / 6) * Math.PI * 0.84;
          const reach = (16 + (p % 2) * 8) * easeOutCubic(postT);
          const px = fx.toX + Math.cos(ang) * reach * 1.15;
          const py = fx.toY + Math.sin(ang) * reach * 1.35 + postT * postT * 14;
          ctx.beginPath();
          ctx.moveTo(fx.toX + Math.cos(ang) * 5, fx.toY + 6);
          ctx.quadraticCurveTo((fx.toX + px) * 0.5, py - 8, px, py);
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 6.5;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.strokeStyle = p % 2 === 0 ? '#22d3ee' : '#0ea5e9';
          ctx.lineWidth = 3.4;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px, py, Math.max(1.5, 3.6 * crownAlpha), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (postT > 0) {
        drawImpactShockRing(
          ctx,
          fx.toX,
          fx.toY,
          postT,
          fx.targetRadius * 1.3,
          '#22d3ee',
          '#f0f9ff',
        );
      }
      break;
    }

    case 'VOL': {
      // CRACKLING FORKED LIGHTNING + BALL-LIGHTNING SPARKS (re-jitters EVERY frame!)
      const boltFade = t > 0.5 ? clamp01(1 - (t - 0.5) / 0.5) : 1;
      const frameTick = Math.floor(fx.life * 60);
      const boltSeed = fx.seed + frameTick * 13.7;

      ctx.save();
      ctx.globalAlpha = boltFade;
      const mainPts = drawLightningPath(
        ctx,
        fx.fromX,
        fx.fromY,
        fx.toX,
        fx.toY,
        8,
        16,
        boltSeed,
        '#facc15',
        '#ffffff',
        5.2,
      );

      if (mainPts.length >= 7) {
        const branchSpecs = [
          {idx: 2, side: 1, len: 30, color: '#38bdf8', salt: 31},
          {idx: 4, side: -1, len: 32, color: '#facc15', salt: 59},
          {idx: 6, side: 1, len: 24, color: '#38bdf8', salt: 83},
        ];
        for (const br of branchSpecs) {
          const origin = mainPts[br.idx];
          drawLightningPath(
            ctx,
            origin.x,
            origin.y,
            origin.x + cos * (br.len * 0.72) + perpX * br.side * br.len,
            origin.y + sin * (br.len * 0.72) + perpY * br.side * br.len,
            3,
            9,
            boltSeed + br.salt,
            br.color,
            '#ffffff',
            2.4,
          );
        }
      }

      if (t < 0.78) {
        const orbT = clamp01(t / 0.56);
        const ox = fx.fromX + (fx.toX - fx.fromX) * orbT;
        const oy = fx.fromY + (fx.toY - fx.fromY) * orbT;
        ctx.fillStyle = DARK_OUTLINE;
        ctx.beginPath();
        ctx.arc(ox, oy, 11.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(ox, oy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(ox, oy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ox, oy, 3.2, 0, Math.PI * 2);
        ctx.fill();

        for (let a = 0; a < 2; a++) {
          const ang = t * 24 + a * Math.PI;
          drawLightningPath(
            ctx,
            ox + Math.cos(ang) * 14,
            oy + Math.sin(ang) * 14,
            ox + Math.cos(ang + 1.3) * 14,
            oy + Math.sin(ang + 1.3) * 14,
            3,
            4,
            boltSeed + a * 19,
            '#38bdf8',
            '#ffffff',
            1.8,
          );
        }
      }
      ctx.restore();

      drawImpactShockRing(
        ctx,
        fx.toX,
        fx.toY,
        clamp01((t - 0.1) / 0.72),
        fx.targetRadius * 1.2,
        '#facc15',
        '#ffffff',
      );
      break;
    }

    case 'BIO': {
      // SWIRLING RAZOR LEAF & BARBED THORN VOLLEY (7 individually drawn leaves & thorns!)
      const volleyCount = 7;
      for (let i = 0; i < volleyCount; i++) {
        const delay = i * 0.048;
        const localT = clamp01((t - delay) / Math.max(0.2, fx.impactAt - 0.06));
        if (t < delay || localT >= 1) continue;
        const curveSign = i % 2 === 0 ? 1 : -1;
        const arcAmp = (12 + (i % 4) * 5.5) * curveSign;
        const curveOff =
          Math.sin(localT * Math.PI) * arcAmp +
          Math.sin(localT * Math.PI * 3 + i) * 3.5;
        const px = fx.fromX + (fx.toX - fx.fromX) * localT + perpX * curveOff;
        const py = fx.fromY + (fx.toY - fx.fromY) * localT + perpY * curveOff;
        const isThorn = i % 3 === 1;

        ctx.save();
        ctx.translate(px, py);
        if (isThorn) {
          ctx.rotate(fx.angle + Math.sin(localT * 10 + i) * 0.35);
          ctx.beginPath();
          ctx.moveTo(13, 0);
          ctx.lineTo(-4, -5.5);
          ctx.lineTo(-1, -1.5);
          ctx.lineTo(-10, -3.5);
          ctx.lineTo(-6, 0);
          ctx.lineTo(-10, 3.5);
          ctx.lineTo(-1, 1.5);
          ctx.lineTo(-4, 5.5);
          ctx.closePath();
          ctx.fillStyle = '#15803d';
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.stroke();
          ctx.fillStyle = '#a3e635';
          ctx.fillRect(-1, -1, 8, 2);
        } else {
          ctx.rotate(fx.angle + localT * 12 * curveSign + i);
          const flutterY = 0.65 + 0.35 * Math.abs(Math.cos(localT * 16 + i));
          ctx.scale(1, flutterY);
          ctx.beginPath();
          ctx.moveTo(13, 0);
          ctx.quadraticCurveTo(2, -7.5, -11, 0);
          ctx.quadraticCurveTo(2, 7.5, 13, 0);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? '#22c55e' : '#84cc16';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.stroke();
          ctx.strokeStyle = '#ecfccb';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-7, 0);
          ctx.lineTo(9, 0);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (postT > 0) {
        drawImpactShockRing(
          ctx,
          fx.toX,
          fx.toY,
          postT,
          fx.targetRadius * 1.12,
          '#4ade80',
          '#ecfccb',
        );
      }
      break;
    }

    case 'FAB': {
      // SPINNING TOOTHED SAWBLADE & RIVET BARRAGE (brushed steel + red hub + trailing hex rivets)
      if (t < 0.16) {
        const mfAlpha = 1 - t / 0.16;
        ctx.save();
        ctx.globalAlpha = mfAlpha;
        drawStar4(
          ctx,
          fx.fromX + cos * 16,
          fx.fromY + sin * 16,
          16,
          6,
          fx.angle + t * 8,
        );
        ctx.fillStyle = '#fbbf24';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      if (t < fx.impactAt) {
        const spin = flightT * Math.PI * 10;
        const arcOff = Math.sin(flightT * Math.PI) * 14;
        const sx = cx + perpX * arcOff;
        const sy = cy + perpY * arcOff;

        for (let r = 1; r <= 4; r++) {
          const rf = clamp01(flightT - r * 0.085);
          if (rf <= 0.02) continue;
          const rArc =
            Math.sin(rf * Math.PI) * 14 + (r % 2 === 0 ? 1 : -1) * (5 + r * 1.5);
          const rx = fx.fromX + (fx.toX - fx.fromX) * rf + perpX * rArc;
          const ry = fx.fromY + (fx.toY - fx.fromY) * rf + perpY * rArc;
          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(rf * 14 + r);
          drawPolygon(ctx, 0, 0, 6, 4.5, 0);
          ctx.fillStyle = r % 2 === 0 ? '#94a3b8' : '#cbd5e1';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.stroke();
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(spin);
        const teeth = 10;
        ctx.beginPath();
        for (let i = 0; i < teeth; i++) {
          const a0 = (i * Math.PI * 2) / teeth;
          const aTip = a0 + 0.16;
          const aRoot = a0 + (Math.PI * 2) / teeth - 0.12;
          if (i === 0) ctx.moveTo(Math.cos(a0) * 10.5, Math.sin(a0) * 10.5);
          else ctx.lineTo(Math.cos(a0) * 10.5, Math.sin(a0) * 10.5);
          ctx.lineTo(Math.cos(aTip) * 16.5, Math.sin(aTip) * 16.5);
          ctx.lineTo(Math.cos(aRoot) * 10.5, Math.sin(aRoot) * 10.5);
        }
        ctx.closePath();
        ctx.fillStyle = '#cbd5e1';
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, 9, -2.1, -0.4);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fef2f2';
        ctx.beginPath();
        ctx.arc(0, 0, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        drawImpactShockRing(
          ctx,
          fx.toX,
          fx.toY,
          postT,
          fx.targetRadius * 1.18,
          '#f59e0b',
          '#ffffff',
        );
      }
      break;
    }

    case 'APP': {
      // FLYING OS CURSOR & MINI-WINDOW DART SWARM (4 cursors + framed [X]/[!] windows)
      for (let i = 0; i < 4; i++) {
        const delay = i * 0.065;
        const localT = clamp01((t - delay) / Math.max(0.2, fx.impactAt - 0.05));
        if (t < delay || localT >= 1) continue;
        const lane = i - 1.5;
        const spread = lane * 13 * Math.sin(localT * Math.PI);
        const px = fx.fromX + (fx.toX - fx.fromX) * localT + perpX * spread;
        const py = fx.fromY + (fx.toY - fx.fromY) * localT + perpY * spread;

        ctx.save();
        ctx.translate(px, py);
        if (i % 2 === 0) {
          ctx.rotate(fx.angle + 0.35);
          ctx.beginPath();
          ctx.moveTo(13, 0);
          ctx.lineTo(-6, -8.5);
          ctx.lineTo(-2.5, -2);
          ctx.lineTo(-10, -2);
          ctx.lineTo(-10, 2.5);
          ctx.lineTo(-2.5, 2.5);
          ctx.lineTo(-6, 8.5);
          ctx.closePath();
          ctx.fillStyle = '#f8fafc';
          ctx.fill();
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(-7, -1, 10, 2);
        } else {
          ctx.rotate(Math.sin(localT * 8 + i) * 0.18);
          const ww = 20;
          const wh = 15;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-ww / 2, -wh / 2, ww, wh);
          ctx.fillStyle = i === 1 ? '#38bdf8' : '#818cf8';
          ctx.fillRect(-ww / 2, -wh / 2, ww, 4.5);
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 2.4;
          ctx.strokeRect(-ww / 2, -wh / 2, ww, wh);
          ctx.font = '700 8px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#e0f2fe';
          ctx.fillText(i === 1 ? '[X]' : '[!]', 0, 2.5);
        }
        ctx.restore();
      }
      if (postT > 0) {
        drawImpactShockRing(
          ctx,
          fx.toX,
          fx.toY,
          postT,
          fx.targetRadius * 1.15,
          '#38bdf8',
          '#e0f2fe',
        );
        if (postT < 0.72) {
          ctx.save();
          ctx.globalAlpha = 1 - postT / 0.72;
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 3;
          ctx.strokeText('[X] [404]', fx.toX, fx.toY - 12 - postT * 14);
          ctx.fillStyle = '#38bdf8';
          ctx.fillText('[X] [404]', fx.toX, fx.toY - 12 - postT * 14);
          ctx.restore();
        }
      }
      break;
    }

    case 'GLI': {
      // TELEPORTING CHROMATIC PIXEL-SLICE SHARDS (ZERO STRAIGHT BEAM!)
      const glitchFade = t > 0.65 ? clamp01(1 - (t - 0.65) / 0.35) : 1;
      const quantTick = Math.floor(fx.life / 0.036);
      const rgbColors = ['#22d3ee', '#e879f9', '#4ade80'];

      ctx.save();
      ctx.globalAlpha = glitchFade;
      if (t < fx.impactAt + 0.1) {
        const hopCount = 9;
        for (let h = 0; h < hopCount; h++) {
          const hopF = clamp01((h / hopCount) * 0.55 + Math.floor(flightT * 7) / 7);
          if (h > Math.floor(flightT * (hopCount + 2))) continue;
          const jx = (hashRand(fx.seed + quantTick, h * 7 + 1) - 0.5) * 28;
          const jy = (hashRand(fx.seed + quantTick, h * 7 + 2) - 0.5) * 28;
          const bx = fx.fromX + (fx.toX - fx.fromX) * hopF + jx;
          const by = fx.fromY + (fx.toY - fx.fromY) * hopF + jy;
          const bw = 12 + Math.floor(hashRand(fx.seed + quantTick, h * 7 + 3) * 16);
          const bh = 3.5 + (h % 3) * 2;

          ctx.fillStyle = DARK_OUTLINE;
          ctx.fillRect(bx - bw / 2 - 4, by - bh / 2 - 1.5, bw + 8, bh + 3);
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(bx - bw / 2 - 3, by - bh / 2, bw * 0.72, bh);
          ctx.fillStyle = '#e879f9';
          ctx.fillRect(bx - bw / 2 + 3, by - bh / 2, bw * 0.72, bh);
          ctx.fillStyle = rgbColors[(h + quantTick) % 3];
          ctx.fillRect(bx - bw / 2, by - bh / 2 + 0.5, bw * 0.55, Math.max(2, bh - 1));
        }
      }

      if (postT > 0) {
        const staticAlpha = clamp01(1 - postT);
        ctx.globalAlpha = staticAlpha;
        for (let s = 0; s < 8; s++) {
          const ang = (s * Math.PI) / 4 + fx.seed;
          const rad = 10 + easeOutCubic(postT) * (fx.targetRadius * 1.15);
          const sx = fx.toX + Math.cos(ang) * rad;
          const sy = fx.toY + Math.sin(ang) * rad;
          const sz = Math.max(4, 10 - postT * 5);
          ctx.fillStyle = DARK_OUTLINE;
          ctx.fillRect(sx - sz / 2 - 1.5, sy - sz / 2 - 1.5, sz + 3, sz + 3);
          ctx.fillStyle =
            (s + quantTick) % 3 === 0
              ? '#ffffff'
              : rgbColors[(s + quantTick) % 3];
          ctx.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
        }
      }
      ctx.restore();

      if (postT > 0) {
        drawImpactShockRing(
          ctx,
          fx.toX,
          fx.toY,
          postT,
          fx.targetRadius * 1.15,
          '#e879f9',
          '#22d3ee',
        );
      }
      break;
    }

    case 'DAT': {
      // SWIRLING BINARY DATA-CUBE & GLYPH PACKET STREAM (ZERO LASER LINE!)
      const streamFade = t > 0.68 ? clamp01(1 - (t - 0.68) / 0.32) : 1;

      ctx.save();
      ctx.globalAlpha = streamFade;

      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let g = 0; g < 8; g++) {
        const delay = g * 0.04;
        const localT = clamp01((t - delay) / Math.max(0.2, fx.impactAt));
        if (t < delay || localT >= 1) continue;
        const strandSign = g % 2 === 0 ? 1 : -1;
        const helix = Math.sin(localT * Math.PI * 3.2 + g * 0.7) * 16 * strandSign;
        const gx = fx.fromX + (fx.toX - fx.fromX) * localT + perpX * helix;
        const gy = fx.fromY + (fx.toY - fx.fromY) * localT + perpY * helix;
        const bit = (g + Math.floor(t * 18)) % 2 === 0 ? '1' : '0';
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 3.2;
        ctx.strokeText(bit, gx, gy);
        ctx.fillStyle = g % 2 === 0 ? '#4ade80' : '#67e8f9';
        ctx.fillText(bit, gx, gy);
      }

      for (let c = 0; c < 5; c++) {
        const delay = c * 0.06;
        const localT = clamp01((t - delay) / Math.max(0.2, fx.impactAt - 0.03));
        if (t < delay || localT >= 1) continue;
        const strandSign = c % 2 === 0 ? -1 : 1;
        const helix = Math.sin(localT * Math.PI * 2.8 + c) * 14 * strandSign;
        const bx = fx.fromX + (fx.toX - fx.fromX) * localT + perpX * helix;
        const by = fx.fromY + (fx.toY - fx.fromY) * localT + perpY * helix;
        drawIsometricDataCube(
          ctx,
          bx,
          by,
          8 + (c % 2) * 2.5,
          localT * 6.5 * strandSign + c,
          c % 2 === 0 ? '#4ade80' : '#22d3ee',
          c % 2 === 0 ? 'rgba(74, 222, 128, 0.55)' : 'rgba(34, 211, 238, 0.55)',
          'rgba(4, 32, 20, 0.85)',
        );
      }
      ctx.restore();

      if (postT > 0) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - postT);
        const outerHexR = fx.targetRadius * (0.42 + 1.05 * easeOutCubic(postT));
        drawPolygon(ctx, fx.toX, fx.toY, 6, outerHexR, postT * 1.4);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 3;
        ctx.stroke();

        drawPolygon(ctx, fx.toX, fx.toY, 6, outerHexR * 0.65, -postT * 1.8);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'OCC': {
      // WEAVING PHANTOM SPIRIT WISPS (3 spectral flame-wisps with ghostly eyes & smoky S-tails!)
      if (t < fx.impactAt + 0.08) {
        const wf = clamp01(t / fx.impactAt);
        const wispConfigs = [
          {amp: 24, phase: 0, delay: 0.0, col: '#a855f7'},
          {amp: -24, phase: 0.35, delay: 0.05, col: '#c084fc'},
          {amp: 15, phase: Math.PI, delay: 0.1, col: '#ec4899'},
        ];
        for (let w = 0; w < wispConfigs.length; w++) {
          const cfg = wispConfigs[w];
          const localF = clamp01((wf - cfg.delay) / Math.max(0.2, 1 - cfg.delay));
          if (wf < cfg.delay) continue;

          ctx.save();
          for (let seg = 6; seg >= 1; seg--) {
            const sf = clamp01(localF - seg * 0.055);
            const sway = Math.sin(sf * Math.PI * 2 + cfg.phase) * cfg.amp;
            const sx = fx.fromX + (fx.toX - fx.fromX) * sf + perpX * sway;
            const sy = fx.fromY + (fx.toY - fx.fromY) * sf + perpY * sway;
            const rr = Math.max(2, 9.5 - seg * 1.15);
            ctx.globalAlpha = clamp01(0.92 - seg * 0.13);
            ctx.fillStyle = DARK_OUTLINE;
            ctx.beginPath();
            ctx.arc(sx, sy, rr + 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = seg > 3 ? '#581c87' : cfg.col;
            ctx.beginPath();
            ctx.arc(sx, sy, rr, 0, Math.PI * 2);
            ctx.fill();
          }

          const headSway = Math.sin(localF * Math.PI * 2 + cfg.phase) * cfg.amp;
          const hx = fx.fromX + (fx.toX - fx.fromX) * localF + perpX * headSway;
          const hy = fx.fromY + (fx.toY - fx.fromY) * localF + perpY * headSway;
          ctx.globalAlpha = 1;
          ctx.fillStyle = DARK_OUTLINE;
          ctx.beginPath();
          ctx.arc(hx, hy, 11.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = cfg.col;
          ctx.beginPath();
          ctx.arc(hx, hy, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f5d0fe';
          ctx.beginPath();
          ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1f0730';
          ctx.fillRect(hx - 3.6, hy - 1.8, 2.2, 3);
          ctx.fillRect(hx + 1.4, hy - 1.8, 2.2, 3);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(hx - 3.1, hy - 1.2, 1.2, 1.4);
          ctx.fillRect(hx + 1.9, hy - 1.2, 1.2, 1.4);
          ctx.restore();
        }
      }

      if (postT > 0) {
        ctx.save();
        ctx.globalAlpha = clamp01(1 - postT);
        for (let m = 0; m < 6; m++) {
          const ang = (m * Math.PI) / 3 + postT * 3.5;
          const rad = 12 + easeOutCubic(postT) * fx.targetRadius * 0.95;
          const mx = fx.toX + Math.cos(ang) * rad;
          const my = fx.toY + Math.sin(ang) * rad;
          ctx.fillStyle = m % 2 === 0 ? 'rgba(88, 28, 135, 0.8)' : '#c084fc';
          ctx.beginPath();
          ctx.arc(mx, my, Math.max(2, 9 * (1 - postT * 0.5)), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        drawImpactShockRing(
          ctx,
          fx.toX,
          fx.toY,
          postT,
          fx.targetRadius * 1.25,
          '#c084fc',
          '#f5d0fe',
        );
      }
      break;
    }

    case 'WRD': {
      // SPINNING GOLDEN PRISM-CHAKRAM / WINGED SIGIL (ZERO LASER BEAM!)
      if (t < fx.impactAt) {
        const arcOff = Math.sin(flightT * Math.PI) * 16;
        const px = cx + perpX * arcOff;
        const py = cy + perpY * arcOff;

        for (let f = 1; f <= 6; f++) {
          const ff = clamp01(flightT - f * 0.075);
          if (ff <= 0.02) continue;
          const fArc =
            Math.sin(ff * Math.PI) * 16 + (f % 2 === 0 ? 1 : -1) * (4 + f * 2);
          const fxPos = fx.fromX + (fx.toX - fx.fromX) * ff + perpX * fArc;
          const fyPos = fx.fromY + (fx.toY - fx.fromY) * ff + perpY * fArc;
          ctx.save();
          ctx.globalAlpha = clamp01(1 - f * 0.13);
          drawDiamond(
            ctx,
            fxPos,
            fyPos,
            Math.max(3, 8.5 - f * 0.8),
            Math.max(1.5, 3.6 - f * 0.3),
            fx.angle + (f % 2 === 0 ? 0.25 : -0.25),
          );
          ctx.fillStyle = f % 2 === 0 ? '#fef9c3' : '#93c5fd';
          ctx.fill();
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(flightT * Math.PI * 6);
        drawStar4(ctx, 0, 0, 17, 7, 0);
        ctx.fillStyle = '#fde047';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        drawStar4(ctx, 0, 0, 14.5, 6, Math.PI / 4);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#60a5fa';
        ctx.beginPath();
        ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - postT);
        const haloR = fx.targetRadius * (0.48 + easeOutCubic(postT) * 1.05);
        drawPolygon(ctx, fx.toX, fx.toY, 8, haloR, postT * 1.2);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 6.5;
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        drawPolygon(ctx, fx.toX, fx.toY, 8, haloR * 0.72, -postT * 1.6);
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 2;
        ctx.stroke();

        const starR = fx.targetRadius * (0.55 + postT * 0.7);
        drawStar4(ctx, fx.toX, fx.toY, starR, starR * 0.24, postT * 0.8);
        ctx.fillStyle = '#fde047';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        drawStar4(
          ctx,
          fx.toX,
          fx.toY,
          starR * 0.7,
          starR * 0.18,
          Math.PI / 4 - postT * 0.8,
        );
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'ORI': {
      // CELESTIAL CRESCENT COMET & ORBITING STAR SWARM (ZERO LASER BEAM!)
      if (t < fx.impactAt + 0.04) {
        const cf = clamp01(t / fx.impactAt);
        const cometArc = -Math.sin(cf * Math.PI) * 26;
        const headX = fx.fromX + (fx.toX - fx.fromX) * cf + perpX * cometArc;
        const headY = fx.fromY + (fx.toY - fx.fromY) * cf + perpY * cometArc;

        ctx.save();
        for (let s = 1; s <= 10; s++) {
          const sf = clamp01(cf - s * 0.055);
          if (sf <= 0.01) continue;
          const sArc =
            -Math.sin(sf * Math.PI) * 26 +
            Math.sin(sf * Math.PI * 4 + s) * 6;
          const sx = fx.fromX + (fx.toX - fx.fromX) * sf + perpX * sArc;
          const sy = fx.fromY + (fx.toY - fx.fromY) * sf + perpY * sArc;
          const rad = Math.max(1.8, 7.5 - s * 0.55);
          ctx.globalAlpha = clamp01(0.95 - s * 0.085);
          ctx.fillStyle = DARK_OUTLINE;
          ctx.beginPath();
          ctx.arc(sx, sy, rad + 1.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle =
            s % 3 === 0 ? '#ffffff' : s % 3 === 1 ? '#fde047' : '#2dd4bf';
          ctx.beginPath();
          ctx.arc(sx, sy, rad, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = 1;
        for (let k = 0; k < 5; k++) {
          const orbA = t * 13 + (k * Math.PI * 2) / 5;
          const ox = headX + Math.cos(orbA) * (15 + (k % 2) * 6);
          const oy = headY + Math.sin(orbA) * (15 + (k % 2) * 6);
          drawStar4(ctx, ox, oy, 6.5, 2.2, t * 7 + k);
          ctx.fillStyle = k % 2 === 0 ? '#fde047' : '#5eead4';
          ctx.fill();
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        ctx.translate(headX, headY);
        ctx.rotate(fx.angle + Math.cos(cf * Math.PI) * -0.25);
        ctx.beginPath();
        ctx.arc(0, 0, 15, -1.35, 1.35);
        ctx.arc(-6, 0, 11, 1.05, -1.05, true);
        ctx.closePath();
        ctx.fillStyle = '#fde047';
        ctx.fill();
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();

        drawStar4(ctx, 2, 0, 11, 4, t * 8);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      if (postT > 0) {
        const bloomAlpha = clamp01(1 - postT);
        ctx.save();
        ctx.globalAlpha = bloomAlpha;
        const r = fx.targetRadius * (0.45 + easeOutCubic(postT) * 1.15);
        drawStar4(ctx, fx.toX, fx.toY, r, r * 0.25, postT * 1.6);
        ctx.fillStyle = '#fde047';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        drawStar4(
          ctx,
          fx.toX,
          fx.toY,
          r * 0.85,
          r * 0.22,
          Math.PI / 4 - postT * 1.8,
        );
        ctx.fillStyle = '#2dd4bf';
        ctx.fill();

        drawStar4(ctx, fx.toX, fx.toY, r * 0.55, r * 0.16, postT * 3);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.restore();

        drawImpactShockRing(
          ctx,
          fx.toX,
          fx.toY,
          postT,
          fx.targetRadius * 1.45,
          '#fde047',
          '#2dd4bf',
        );
      }
      break;
    }

    case 'VIR': {
      // WRITHING MALWARE TENDRIL & VIRAL FANG SWARM (ZERO STRAIGHT BEAM!)
      const tendrilFade = t > 0.65 ? clamp01(1 - (t - 0.65) / 0.35) : 1;
      const reach = easeOutCubic(clamp01(t / 0.46));

      ctx.save();
      ctx.globalAlpha = tendrilFade;

      const segs = 14;
      for (let i = 0; i <= segs; i++) {
        const f = (i / segs) * reach;
        const wave =
          Math.sin(f * Math.PI * 3.2 - t * 22 + fx.seed) *
          (15 * Math.sin(f * Math.PI + 0.2));
        const sx = fx.fromX + (fx.toX - fx.fromX) * f + perpX * wave;
        const sy = fx.fromY + (fx.toY - fx.fromY) * f + perpY * wave;
        const segR = Math.max(3, 8.5 * (1 - f * 0.32));

        if (i > 1 && i < segs && i % 2 === 0) {
          const spSide = i % 4 === 0 ? 1 : -1;
          const tipX = sx + perpX * spSide * 14 - cos * 4;
          const tipY = sy + perpY * spSide * 14 - sin * 4;
          ctx.beginPath();
          ctx.moveTo(sx - cos * 4, sy - sin * 4);
          ctx.lineTo(tipX, tipY);
          ctx.lineTo(sx + cos * 4, sy + sin * 4);
          ctx.closePath();
          ctx.fillStyle = '#d946ef';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.stroke();
        }

        ctx.fillStyle = DARK_OUTLINE;
        ctx.beginPath();
        ctx.arc(sx, sy, segR + 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = i % 2 === 0 ? '#9f1239' : '#f43f5e';
        ctx.beginPath();
        ctx.arc(sx, sy, segR, 0, Math.PI * 2);
        ctx.fill();
        if (i === segs) {
          ctx.fillStyle = '#ffe4e6';
          ctx.beginPath();
          ctx.arc(sx + cos * 2, sy + sin * 2, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (let i = 0; i < 3; i++) {
        const delay = i * 0.065;
        const nf = clamp01((t - delay) / Math.max(0.18, fx.impactAt - 0.04));
        if (t < delay || nf >= 1) continue;
        const spread = (i - 1) * 16 * Math.sin(nf * Math.PI);
        const nx = fx.fromX + (fx.toX - fx.fromX) * nf + perpX * spread;
        const ny = fx.fromY + (fx.toY - fx.fromY) * nf + perpY * spread;
        ctx.save();
        ctx.translate(nx, ny);
        ctx.rotate(fx.angle + (i - 1) * 0.14);
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(-4, -5.5);
        ctx.lineTo(-12, 0);
        ctx.lineTo(-4, 5.5);
        ctx.closePath();
        ctx.fillStyle = '#f43f5e';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();
        ctx.fillStyle = '#ffe4e6';
        ctx.fillRect(-2, -1, 8, 2);
        ctx.restore();
      }
      ctx.restore();

      if (postT > 0) {
        drawImpactShockRing(
          ctx,
          fx.toX,
          fx.toY,
          postT,
          fx.targetRadius * 1.25,
          '#f43f5e',
          '#e879f9',
        );
      }
      break;
    }

    default: {
      if (t < fx.impactAt) {
        const arc = Math.sin(flightT * Math.PI) * 14;
        const ox = cx + perpX * arc;
        const oy = cy + perpY * arc;
        ctx.save();
        drawStar4(ctx, ox, oy, 12, 5, flightT * 10);
        ctx.fillStyle = pal.primary;
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();
      } else {
        drawImpactShockRing(
          ctx,
          fx.toX,
          fx.toY,
          postT,
          fx.targetRadius * 1.1,
          pal.primary,
          pal.core,
        );
      }
      break;
    }
  }
}

function drawDebuffDotVfx(
  ctx: CanvasRenderingContext2D,
  fx: ActiveAttackVfx,
  t: number,
  tileSize: number,
): void {
  const pal = TYPE_PALETTES[fx.type] ?? TYPE_PALETTES.NEUTRAL;
  const fadeOut = t > 0.72 ? clamp01(1 - (t - 0.72) / 0.28) : 1;
  const footY = fx.toY + fx.targetRadius * 0.65;

  // Curved thematic cast pulse motes when cast from range >= 2 (zero straight laser lines!)
  if (fx.dist > tileSize * 1.25 && t < 0.28) {
    const perpX = -Math.sin(fx.angle);
    const perpY = Math.cos(fx.angle);
    ctx.save();
    for (let m = 0; m < 4; m++) {
      const mt = clamp01(t / 0.24 - m * 0.08);
      if (mt <= 0 || mt >= 1) continue;
      const side = m % 2 === 0 ? 1 : -1;
      const curve = Math.sin(mt * Math.PI) * 16 * side;
      const mx = fx.fromX + (fx.toX - fx.fromX) * mt + perpX * curve;
      const my = fx.fromY + (fx.toY - fx.fromY) * mt + perpY * curve;
      const r = Math.max(2, 5.2 - m * 0.7);
      ctx.globalAlpha = clamp01((1 - t / 0.28) * 0.9);
      ctx.fillStyle = DARK_OUTLINE;
      ctx.beginPath();
      ctx.arc(mx, my, r + 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m % 2 === 0 ? pal.primary : pal.core;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  switch (fx.type) {
    case 'MIN': {
      // ERUPTING GROUND ROCK SPIRES: crack spreads first, then 6 shaded granite & crystal spires thrust upward!
      const spireSpecs = [
        {ox: -23, h: 30, w: 12, delay: 0.12, lean: -0.22, color: '#8b6a46', crystal: false},
        {ox: -13, h: 46, w: 15, delay: 0.09, lean: -0.1, color: '#c89242', crystal: true},
        {ox: -2, h: 55, w: 18, delay: 0.1, lean: -0.02, color: '#d99b38', crystal: false},
        {ox: 9, h: 48, w: 15, delay: 0.13, lean: 0.08, color: '#b48345', crystal: true},
        {ox: 19, h: 36, w: 13, delay: 0.15, lean: 0.18, color: '#9a7348', crystal: false},
        {ox: 26, h: 25, w: 10, delay: 0.17, lean: 0.26, color: '#785a3a', crystal: false},
      ];

      ctx.save();
      ctx.globalAlpha = fadeOut;
      for (let i = 0; i < spireSpecs.length; i++) {
        const sp = spireSpecs[i];
        const riseT = clamp01((t - sp.delay) / 0.24);
        if (riseT <= 0) continue;
        const scaleY = easeOutBack(riseT);
        const h = sp.h * scaleY;
        const bx = fx.toX + sp.ox;
        const tipX = bx + sp.lean * h;
        const tipY = footY - h;

        ctx.beginPath();
        ctx.moveTo(bx - sp.w * 0.56, footY);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(bx + sp.w * 0.56, footY);
        ctx.closePath();
        ctx.fillStyle = sp.color;
        ctx.fill();
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(bx, footY);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(bx + sp.w * 0.52, footY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(43, 28, 16, 0.56)';
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(bx - sp.w * 0.36, footY - 3);
        ctx.lineTo(tipX, tipY + 3);
        ctx.strokeStyle = sp.crystal ? '#fef9c3' : '#f5c26b';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      if (t > 0.14 && t < 0.78) {
        const dt = clamp01((t - 0.14) / 0.64);
        ctx.globalAlpha = clamp01((1 - dt) * 0.78);
        for (let d = 0; d < 5; d++) {
          const dx = fx.toX + (d - 2) * 14 * (0.7 + dt * 0.7);
          const dy = footY - 2 - dt * 10;
          ctx.fillStyle = '#d6d3d1';
          ctx.beginPath();
          ctx.arc(dx, dy, Math.max(2, 6.5 - dt * 3), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      break;
    }

    case 'HEA': {
      // TARGET IGNITION: spiraling flame tongues & 4 dancing fire pillars engulfing the target!
      const rise = easeOutCubic(clamp01(t / 0.22));
      ctx.save();
      ctx.globalAlpha = fadeOut;

      for (let i = 0; i < 4; i++) {
        const ang = t * 7.5 + (i * Math.PI) / 2;
        const orbitR = fx.targetRadius * 0.62 * (0.85 + 0.15 * Math.sin(t * 14 + i));
        const px = fx.toX + Math.cos(ang) * orbitR;
        const baseY = footY - 2 + Math.sin(ang) * 7;
        const flameH = (26 + (i % 2) * 14 + Math.sin(t * 24 + i * 2) * 6) * rise;
        const sway = Math.sin(t * 26 + i * 1.8) * 6;
        const w = 11;

        ctx.beginPath();
        ctx.moveTo(px - w, baseY);
        ctx.quadraticCurveTo(px - w * 0.7, baseY - flameH * 0.55, px + sway, baseY - flameH);
        ctx.quadraticCurveTo(px + w * 0.7, baseY - flameH * 0.55, px + w, baseY);
        ctx.closePath();
        ctx.fillStyle = '#ea580c';
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(px - w * 0.5, baseY - 2);
        ctx.quadraticCurveTo(px - w * 0.3, baseY - flameH * 0.42, px + sway * 0.7, baseY - flameH * 0.72);
        ctx.quadraticCurveTo(px + w * 0.3, baseY - flameH * 0.42, px + w * 0.5, baseY - 2);
        ctx.closePath();
        ctx.fillStyle = '#fef08a';
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'FLO': {
      // WHIRLPOOL UNDERTOW FOREGROUND: rising glossy bubbles & slowing mist rings!
      ctx.save();
      ctx.globalAlpha = fadeOut;
      for (let r = 0; r < 2; r++) {
        const ringT = (t * 1.4 + r * 0.5) % 1;
        const ry = footY - ringT * 38;
        const rad = fx.targetRadius * (0.9 - ringT * 0.22);
        ctx.beginPath();
        ctx.ellipse(fx.toX, ry, Math.max(2, rad), Math.max(1, rad * 0.34), 0, 0, Math.PI * 2);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.strokeStyle = r === 0 ? '#22d3ee' : '#bae6fd';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      for (let b = 0; b < 6; b++) {
        const bt = (t * 1.6 + b * 0.17) % 1;
        const bx = fx.toX + Math.sin(t * 7 + b * 2.1) * (fx.targetRadius * 0.72);
        const by = footY - bt * 48;
        const br = 3.2 + (b % 3) * 1.4;
        ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'VOL': {
      // TESLA SHOCK CAGE: sky-to-ground lightning pillar + orbiting crackling static rings (re-jitters every frame!)
      const jitterTick = Math.floor(fx.life * 60);
      ctx.save();
      ctx.globalAlpha = fadeOut;

      if (t < 0.65) {
        drawLightningPath(
          ctx,
          fx.toX + (hashRand(fx.seed, jitterTick) - 0.5) * 14,
          fx.toY - tileSize * 1.45,
          fx.toX,
          footY,
          7,
          13,
          fx.seed + jitterTick * 11,
          '#facc15',
          '#ffffff',
          5.2,
        );
      }

      // Two orbiting crackling static rings around target
      for (let r = 0; r < 2; r++) {
        const ry = fx.toY - 8 + r * 20;
        const rx = fx.targetRadius * 0.88;
        const segs = 12;
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2 + t * (r === 0 ? 5 : -5);
          const jag = (hashRand(fx.seed + jitterTick + r * 17, i) - 0.5) * 6;
          const px = fx.toX + Math.cos(a) * (rx + jag);
          const py = ry + Math.sin(a) * (rx * 0.34 + jag * 0.4);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.strokeStyle = r === 0 ? '#facc15' : '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'BIO': {
      // ERUPTING VENOM VINES & TOXIC SPORE CLOUD: 4 thorny vines coiling upward + purple-lime spore haze!
      const rise = easeOutCubic(clamp01(t / 0.32));
      ctx.save();
      ctx.globalAlpha = fadeOut;

      // Bubbling purple-lime toxic spore cloud puffs
      for (let p = 0; p < 5; p++) {
        const ang = (p * Math.PI * 2) / 5 + t * 1.8;
        const px = fx.toX + Math.cos(ang) * fx.targetRadius * 0.65;
        const py = fx.toY - 6 + Math.sin(ang) * 14 - t * 12;
        const pr = 9 + (p % 2) * 4;
        ctx.fillStyle =
          p % 2 === 0
            ? 'rgba(168, 85, 247, 0.42)'
            : 'rgba(163, 230, 53, 0.42)';
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4 coiling thorny emerald vines bursting upward
      for (let v = 0; v < 4; v++) {
        const startX = fx.toX + (v - 1.5) * 14;
        const vineH = (44 + (v % 2) * 10) * rise;
        const curlDir = v % 2 === 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(startX, footY);
        ctx.bezierCurveTo(
          startX + 16 * curlDir,
          footY - vineH * 0.35,
          startX - 16 * curlDir,
          footY - vineH * 0.7,
          fx.toX + (v - 1.5) * 8,
          footY - vineH,
        );
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.strokeStyle = '#84cc16';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'FAB': {
      // HYDRAULIC CLAMP & SLAG BOLTS: heavy steel jaws slamming shut from both sides + steam jets!
      const slamT = easeOutCubic(clamp01(t / 0.24));
      const gap = 36 * (1 - slamT) + 6;
      ctx.save();
      ctx.globalAlpha = fadeOut;

      for (const side of [-1, 1]) {
        const jx = fx.toX + side * gap;
        ctx.beginPath();
        ctx.moveTo(jx + side * 22, fx.toY - 22);
        ctx.lineTo(jx, fx.toY - 14);
        ctx.lineTo(jx + side * 5, fx.toY);
        ctx.lineTo(jx, fx.toY + 14);
        ctx.lineTo(jx + side * 22, fx.toY + 22);
        ctx.lineTo(jx + side * 26, fx.toY);
        ctx.closePath();
        ctx.fillStyle = '#94a3b8';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();

        // Amber hydraulic bolt accent
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(jx + side * 12 - 3, fx.toY - 4, 6, 8);
      }

      // Hissing white steam jets puffing upward after clamp slams shut
      if (t > 0.22) {
        const st = clamp01((t - 0.22) / 0.55);
        for (let i = 0; i < 4; i++) {
          const sx = fx.toX + (i - 1.5) * 11;
          const sy = fx.toY - 14 - st * 30 - (i % 2) * 6;
          ctx.globalAlpha = (1 - st) * 0.78;
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(sx, sy, 5 + st * 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      break;
    }

    case 'APP': {
      // QUARANTINE POPUP LOCK: cascading retro cyber-window frames + neon lock brackets snapping tight!
      const snap = easeOutBack(clamp01(t / 0.28));
      const boxR = 38 - snap * 12;
      const arm = 12;
      ctx.save();
      ctx.globalAlpha = fadeOut;

      // Translucent retro cyber-window frame behind brackets
      const winW = boxR * 2;
      const winH = boxR * 1.8;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
      ctx.fillRect(fx.toX - boxR, fx.toY - winH / 2, winW, winH);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(fx.toX - boxR, fx.toY - winH / 2, winW, 6);
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(fx.toX - boxR, fx.toY - winH / 2, winW, winH);

      // 4 clamping neon corner brackets
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
      ctx.lineCap = 'square';
      for (const [cxDir, cyDir] of corners) {
        const bx = fx.toX + cxDir * (boxR + 4);
        const by = fx.toY + cyDir * (boxR + 4);
        ctx.beginPath();
        ctx.moveTo(bx - cxDir * arm, by);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx, by - cyDir * arm);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 5.5;
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 3;
      const tag = Math.floor(t * 8) % 2 === 0 ? '[LOCK]' : '[ERR]';
      ctx.strokeText(tag, fx.toX, fx.toY - boxR - 7);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText(tag, fx.toX, fx.toY - boxR - 7);
      ctx.restore();
      break;
    }

    case 'GLI': {
      // REALITY-TEAR MEMORY CORRUPTION: violent scanline displacements & flashing inverted noise rects!
      const jitterTick = Math.floor(fx.life / 0.045);
      const colors = ['#e879f9', '#22d3ee', '#4ade80', '#ffffff'];
      ctx.save();
      ctx.globalAlpha = fadeOut;
      for (let i = 0; i < 8; i++) {
        const sliceY = fx.toY - 26 + i * 7.2;
        const disp = (hashRand(fx.seed + jitterTick, i * 3) - 0.5) * 34;
        const w = 18 + hashRand(fx.seed + jitterTick, i * 3 + 1) * 30;
        const h = 3.5 + (i % 2) * 2;
        ctx.fillStyle = DARK_OUTLINE;
        ctx.fillRect(fx.toX + disp - w / 2 - 1, sliceY - 1, w + 2, h + 2);
        ctx.fillStyle = colors[(i + jitterTick) % colors.length];
        ctx.fillRect(fx.toX + disp - w / 2, sliceY, w, h);
      }
      ctx.restore();
      break;
    }

    case 'DAT': {
      // BINARY DRAIN RAIN: cascading green-cyan 0/1 matrix columns pouring onto target!
      ctx.save();
      ctx.globalAlpha = fadeOut;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const cols = [-22, -11, 0, 11, 22];
      for (let c = 0; c < cols.length; c++) {
        const colX = fx.toX + cols[c];
        for (let r = 0; r < 4; r++) {
          const fall = ((t * 1.9 + c * 0.23 + r * 0.25) % 1);
          const gy = fx.toY - 46 + fall * 72;
          const bit = (c + r + Math.floor(t * 12)) % 2 === 0 ? '0' : '1';
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 3;
          ctx.strokeText(bit, colX, gy);
          ctx.fillStyle = r === 0 ? '#ecfdf5' : c % 2 === 0 ? '#4ade80' : '#22d3ee';
          ctx.fillText(bit, colX, gy);
        }
      }
      ctx.restore();
      break;
    }

    case 'OCC': {
      // ARCANE HEX SIGIL FOREGROUND: spectral flames & eerie phantom wisps curling upward!
      ctx.save();
      ctx.globalAlpha = fadeOut;
      for (let i = 0; i < 4; i++) {
        const ang = t * 5.8 + (i * Math.PI) / 2;
        const rise = ((t * 1.4 + i * 0.25) % 1);
        const wx = fx.toX + Math.cos(ang) * fx.targetRadius * 0.72;
        const wy = footY - rise * 50;
        const rr = 6.5 * (1 - rise * 0.35);
        ctx.fillStyle = DARK_OUTLINE;
        ctx.beginPath();
        ctx.arc(wx, wy, rr + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = i % 2 === 0 ? '#a855f7' : '#ec4899';
        ctx.beginPath();
        ctx.arc(wx, wy, rr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5d0fe';
        ctx.beginPath();
        ctx.arc(wx, wy, rr * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'WRD': {
      // SANCTUARY BINDING SEAL FOREGROUND: 4 tapered rune-crystal obelisks + clamping octagonal halo
      const clampScale = 1.25 - 0.35 * easeOutCubic(clamp01(t / 0.28));
      const r = fx.targetRadius * 0.85 * clampScale;
      ctx.save();
      ctx.globalAlpha = fadeOut;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4 + t * 0.9;
        const px = fx.toX + Math.cos(a) * r;
        const pillarH = 42 * easeOutCubic(clamp01(t / 0.25));
        ctx.beginPath();
        ctx.moveTo(px - 4.5, footY);
        ctx.lineTo(px, footY - pillarH);
        ctx.lineTo(px + 4.5, footY);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#60a5fa';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();
      }
      // Clamping mid-height octagon ring
      ctx.save();
      ctx.translate(fx.toX, fx.toY - 2);
      ctx.scale(1, 0.44);
      drawPolygon(ctx, 0, 0, 8, r, t * 2.2);
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
      ctx.restore();
      break;
    }

    case 'ORI': {
      // GENESIS ASTRAL PILLARS: converging golden-prismatic celestial rings descending + upward light flares!
      const descend = easeOutCubic(clamp01(t / 0.35));
      ctx.save();
      ctx.globalAlpha = fadeOut;
      for (let i = 0; i < 2; i++) {
        const ry = fx.toY - 34 + descend * (24 + i * 16);
        const rad = fx.targetRadius * (1.15 - descend * 0.25);
        ctx.beginPath();
        ctx.ellipse(fx.toX, ry, Math.max(2, rad), Math.max(1, rad * 0.38), 0, 0, Math.PI * 2);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 5.5;
        ctx.stroke();
        ctx.strokeStyle = i === 0 ? '#fde047' : '#2dd4bf';
        ctx.lineWidth = 2.8;
        ctx.stroke();
      }
      // Radiant upward star flare
      drawStar4(ctx, fx.toX, fx.toY - 8, 22 * descend, 7 * descend, t * 4);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'VIR': {
      // VIRAL INFECTION ERUPTION: jagged crimson-black malware shards erupting upward!
      const rise = easeOutBack(clamp01(t / 0.28));
      ctx.save();
      ctx.globalAlpha = fadeOut;
      const shards = [-18, -7, 5, 17];
      for (let i = 0; i < shards.length; i++) {
        const sx = fx.toX + shards[i];
        const sh = (26 + (i % 2) * 16) * rise;
        ctx.beginPath();
        ctx.moveTo(sx - 6, footY);
        ctx.lineTo(sx + (i % 2 ? 3 : -3), footY - sh);
        ctx.lineTo(sx + 6, footY);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#881337';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx, footY - 4);
        ctx.lineTo(sx + (i % 2 ? 2 : -2), footY - sh * 0.78);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    default:
      drawImpactShockRing(ctx, fx.toX, fx.toY, t, fx.targetRadius * 1.1, pal.primary, pal.core);
      break;
  }
}

/**
 * Draws a tapered, curved blade/claw stroke oriented along a quadratic path
 * with bold dark pixel outline + outer elemental fill + luminous inner core.
 */
function drawTaperedClawStroke(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  maxWidth: number,
  outerColor: string,
  innerColor: string,
  progress: number,
): void {
  const p = clamp01(progress);
  if (p <= 0.02) return;
  const steps = 10;
  const maxStep = Math.max(2, Math.round(steps * p));
  const leftPts: Array<{x: number; y: number}> = [];
  const rightPts: Array<{x: number; y: number}> = [];

  for (let i = 0; i <= maxStep; i++) {
    const u = (i / steps);
    const inv = 1 - u;
    const x = inv * inv * x0 + 2 * inv * u * cx + u * u * x1;
    const y = inv * inv * y0 + 2 * inv * u * cy + u * u * y1;
    const tx = 2 * inv * (cx - x0) + 2 * u * (x1 - cx);
    const ty = 2 * inv * (cy - y0) + 2 * u * (y1 - cy);
    const tLen = Math.max(0.001, Math.hypot(tx, ty));
    const nx = -ty / tLen;
    const ny = tx / tLen;
    const taper = Math.sin((i / maxStep) * Math.PI);
    const halfW = Math.max(0.6, maxWidth * 0.5 * taper);
    leftPts.push({x: x + nx * halfW, y: y + ny * halfW});
    rightPts.push({x: x - nx * halfW, y: y - ny * halfW});
  }

  ctx.beginPath();
  ctx.moveTo(leftPts[0].x, leftPts[0].y);
  for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
  for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
  ctx.closePath();
  ctx.fillStyle = outerColor;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = DARK_OUTLINE;
  ctx.stroke();

  // Inner bright core ribbon
  ctx.beginPath();
  const midStart = Math.floor(maxStep * 0.15);
  const midEnd = Math.max(midStart + 1, Math.floor(maxStep * 0.88));
  for (let i = midStart; i <= midEnd; i++) {
    const mx = (leftPts[i].x + rightPts[i].x) * 0.5;
    const my = (leftPts[i].y + rightPts[i].y) * 0.5;
    if (i === midStart) ctx.moveTo(mx, my);
    else ctx.lineTo(mx, my);
  }
  ctx.strokeStyle = innerColor;
  ctx.lineWidth = Math.max(1.5, maxWidth * 0.28);
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * Bespoke 13-type Close-Range Elemental Attack Animations (`dist <= 1`, orthogonal & diagonal),
 * plus boss multi-tile AoE heavy attacks. Zero generic circle ripples, zero straight laser tubes!
 */
function drawMeleeOrHeavyVfx(
  ctx: CanvasRenderingContext2D,
  fx: ActiveAttackVfx,
  t: number,
  tileSize: number,
): void {
  const pal = TYPE_PALETTES[fx.type] ?? TYPE_PALETTES.NEUTRAL;
  const sc = fx.intensity;
  const isAmplified = sc >= 1.05;
  const sweepT = easeOutCubic(clamp01(t / 0.36));
  const impactT = clamp01((t - 0.12) / 0.55);
  const fade = t > 0.62 ? clamp01(1 - (t - 0.62) / 0.38) : 1;
  const baseR =
    fx.targetRadius *
    (fx.archetype === 'aoe_heavy' ? 1.38 : 0.98) *
    (0.82 + 0.24 * sc);
  const cos = Math.cos(fx.angle);
  const sin = Math.sin(fx.angle);
  const perpX = -sin;
  const perpY = cos;
  const footY = fx.toY + fx.targetRadius * 0.62;
  // Directional approach origin (between attacker edge and target center so strikes feel grounded)
  const originDist = Math.min(Math.max(tileSize * 0.58, fx.dist * 0.62), tileSize * 1.15);
  const startX = fx.toX - cos * originDist;
  const startY = fx.toY - sin * originDist;

  ctx.save();
  ctx.globalAlpha = fade;

  switch (fx.type) {
    case 'HEA': {
      // 1. HEAT: Blazing diagonal fiery claw-slash arc + billowing volumetric orange-gold flame plume + rising embers & heat shimmer
      const plumeCount = isAmplified ? 9 : 6;
      const plumeReach = easeOutCubic(clamp01(t / 0.38));
      for (let i = plumeCount - 1; i >= 0; i--) {
        const frac = (i + 0.3) / plumeCount;
        if (frac > plumeReach + 0.12) continue;
        const sway =
          Math.sin(t * 26 - i * 1.1 + fx.seed) * (5 + frac * 11) +
          (i % 2 === 0 ? 1 : -1) * frac * 6;
        const px =
          startX +
          (fx.toX + cos * baseR * 0.35 - startX) * frac +
          perpX * sway;
        const py =
          startY +
          (fx.toY + sin * baseR * 0.35 - startY) * frac +
          perpY * sway -
          frac * (10 + t * 14);
        const rOuter = Math.max(4, (7 + frac * 13) * sc * (1 - t * 0.25));

        ctx.fillStyle = DARK_OUTLINE;
        ctx.beginPath();
        ctx.arc(px, py, rOuter + 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = frac > 0.68 ? '#dc2626' : '#ea580c';
        ctx.beginPath();
        ctx.arc(px, py, rOuter, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = frac > 0.6 ? '#f97316' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(px, py - 1, Math.max(2, rOuter * 0.66), 0, Math.PI * 2);
        ctx.fill();
        if (frac < 0.78) {
          ctx.fillStyle = '#fefce8';
          ctx.beginPath();
          ctx.arc(px, py - 1.5, Math.max(1.2, rOuter * 0.32), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Blazing 3-claw diagonal fiery slash sweeping across target
      const clawOffsets = isAmplified ? [-12, 0, 12] : [-9, 0, 9];
      for (let c = 0; c < clawOffsets.length; c++) {
        const off = clawOffsets[c];
        const x0 = fx.toX - cos * baseR * 0.85 - perpX * (baseR * 0.62 - off);
        const y0 = fx.toY - sin * baseR * 0.85 - perpY * (baseR * 0.62 - off);
        const cx = fx.toX + cos * baseR * 0.25 + perpX * (off * 1.15);
        const cy = fx.toY + sin * baseR * 0.25 + perpY * (off * 1.15) - 8;
        const x1 = fx.toX + cos * baseR * 0.85 + perpX * (baseR * 0.62 + off);
        const y1 = fx.toY + sin * baseR * 0.85 + perpY * (baseR * 0.62 + off);
        drawTaperedClawStroke(
          ctx,
          x0,
          y0,
          cx,
          cy,
          x1,
          y1,
          (c === 1 ? 10 : 6.8) * sc,
          c === 1 ? '#f97316' : '#dc2626',
          '#fef9c3',
          clamp01(sweepT * 1.15 - c * 0.08),
        );
      }

      // Wavy rising charred heat-shimmer ribbons & incandescent embers
      for (let h = 0; h < (isAmplified ? 5 : 3); h++) {
        const emT = clamp01(t * 1.25 - h * 0.08);
        const ex = fx.toX + (h - 2) * 10 + Math.sin(t * 20 + h * 2) * 5;
        const ey = fx.toY + 12 - emT * (38 * sc);
        ctx.fillStyle = h % 2 === 0 ? '#fef08a' : '#fb923c';
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 1.4;
        ctx.fillRect(ex - 2.2, ey - 2.2, 4.4, 4.4);
        ctx.strokeRect(ex - 2.2, ey - 2.2, 4.4, 4.4);
      }
      break;
    }

    case 'FLO': {
      // 2. FLOW: Sweeping crescent hydro wave slash + pressurized azure water-jet crash + arcing white-cyan foam ribbons & flying droplets
      const jetReach = easeOutCubic(clamp01(t / 0.32));
      // Pressurized azure water-jet surging from attacker into target
      const jetSteps = 6;
      for (let i = 0; i < jetSteps; i++) {
        const f = (i / (jetSteps - 1)) * jetReach;
        const waveOff = Math.sin(f * Math.PI * 2 - t * 18) * 5;
        const jx = startX + (fx.toX - startX) * f + perpX * waveOff;
        const jy = startY + (fx.toY - startY) * f + perpY * waveOff;
        const jr = Math.max(3, (6 + f * 6.5) * sc * (1 - t * 0.35));
        ctx.fillStyle = DARK_OUTLINE;
        ctx.beginPath();
        ctx.arc(jx, jy, jr + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = i % 2 === 0 ? '#0284c7' : '#0ea5e9';
        ctx.beginPath();
        ctx.arc(jx, jy, jr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(jx - 1.5, jy - 1.5, Math.max(1.2, jr * 0.38), 0, Math.PI * 2);
        ctx.fill();
      }

      // Sculpted sweeping crescent hydro wave blade crashing across target
      const waveSweep = fx.angle - 1.1 + 2.2 * sweepT;
      ctx.save();
      ctx.translate(fx.toX - cos * 6, fx.toY - sin * 6);
      ctx.rotate(waveSweep);
      const wr = baseR * 0.95;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, wr), -1.05, 1.05);
      ctx.arc(-wr * 0.36, 0, Math.max(2, wr * 0.78), 0.92, -0.92, true);
      ctx.closePath();
      ctx.fillStyle = '#0284c7';
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, wr * 0.92), -0.95, 0.95);
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 3.4 * sc;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();

      // Arcing white-cyan foam ribbons & flying splash droplets
      const ribbonCount = isAmplified ? 6 : 4;
      for (let r = 0; r < ribbonCount; r++) {
        const side = r % 2 === 0 ? 1 : -1;
        const spreadA = fx.angle + side * (0.45 + Math.floor(r / 2) * 0.42);
        const reach = baseR * (0.75 + impactT * 0.85) * sc;
        const tipX = fx.toX + Math.cos(spreadA) * reach;
        const tipY = fx.toY + Math.sin(spreadA) * reach + impactT * impactT * 14;
        const ctrlX = fx.toX + Math.cos(spreadA) * reach * 0.55 + perpX * side * 12;
        const ctrlY = fx.toY + Math.sin(spreadA) * reach * 0.55 - 12;
        ctx.beginPath();
        ctx.moveTo(fx.toX, fx.toY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 5.4;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = r % 2 === 0 ? '#22d3ee' : '#e0f2fe';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Glossy splash droplet at ribbon tip
        ctx.fillStyle = DARK_OUTLINE;
        ctx.beginPath();
        ctx.arc(tipX, tipY, Math.max(1.5, 4.4 * (1 - t * 0.4)), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(tipX, tipY, Math.max(1, 2.8 * (1 - t * 0.4)), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'VOL': {
      // 3. VOLT: Jagged frame-jittered high-voltage lightning fangs & branching electric claw-arcs snapping from attacker into target
      const jTick = Math.floor(fx.life * 60);
      const boltSeed = fx.seed + jTick * 13.3;
      const clampClose = easeOutCubic(clamp01(t / 0.28));
      const jawGap = (22 * (1 - clampClose) + 4) * sc;

      // 3 branching electric claw-arcs snapping directly from attacker into target
      const arcOffsets = isAmplified ? [-13, 0, 13] : [-10, 0, 10];
      for (let a = 0; a < arcOffsets.length; a++) {
        const off = arcOffsets[a];
        const pts = drawLightningPath(
          ctx,
          startX + perpX * (off * 0.45),
          startY + perpY * (off * 0.45),
          fx.toX + cos * baseR * 0.45 + perpX * off,
          fx.toY + sin * baseR * 0.45 + perpY * off,
          5,
          9.5 * sc,
          boltSeed + a * 23,
          a === 1 ? '#facc15' : '#38bdf8',
          '#ffffff',
          (a === 1 ? 4.4 : 3.0) * sc,
        );
        if (pts.length >= 4 && (isAmplified || a === 1)) {
          const brOrigin = pts[2];
          const side = a % 2 === 0 ? 1 : -1;
          drawLightningPath(
            ctx,
            brOrigin.x,
            brOrigin.y,
            brOrigin.x + cos * 16 + perpX * side * (18 * sc),
            brOrigin.y + sin * 16 + perpY * side * (18 * sc),
            3,
            6,
            boltSeed + a * 41 + 9,
            '#38bdf8',
            '#ffffff',
            2.1,
          );
        }
      }

      // Snapping high-voltage lightning fangs clamping top & bottom across target
      for (const dir of [-1, 1]) {
        for (const fOff of [-12, 0, 12]) {
          const baseFx = fx.toX + perpX * fOff + cos * dir * (jawGap + 10);
          const baseFy = fx.toY + perpY * fOff + sin * dir * (jawGap + 10);
          const tipFx = fx.toX + perpX * fOff + cos * dir * (jawGap - 14);
          const tipFy = fx.toY + perpY * fOff + sin * dir * (jawGap - 14);
          drawLightningPath(
            ctx,
            baseFx,
            baseFy,
            tipFx,
            tipFy,
            3,
            4.5,
            boltSeed + fOff + dir * 19,
            '#facc15',
            '#ffffff',
            3.2 * sc,
          );
        }
      }

      // Bright yellow-white static spark stars flickering around impact
      for (let s = 0; s < (isAmplified ? 5 : 3); s++) {
        const ang = (s * Math.PI * 2) / 5 + t * 8;
        const rad = baseR * (0.52 + 0.4 * impactT);
        drawStar4(
          ctx,
          fx.toX + Math.cos(ang) * rad,
          fx.toY + Math.sin(ang) * rad,
          (6.5 + (s % 2) * 3) * sc,
          2.2,
          t * 14 + s,
        );
        ctx.fillStyle = s % 2 === 0 ? '#ffffff' : '#facc15';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      break;
    }

    case 'BIO': {
      // 4. BIO: Twin lashing barbed emerald-lime vines + swirling razor-leaf cross-slashes + glowing toxic-green pollen motes
      const vineReach = easeOutCubic(clamp01(t / 0.36));
      const vineSides = isAmplified ? [-1, 1, 0] : [-1, 1];
      for (let v = 0; v < vineSides.length; v++) {
        const side = vineSides[v];
        const amp = (side === 0 ? 12 : 24 * side) * sc;
        const endX = fx.toX + cos * baseR * 0.65 * vineReach + perpX * (side * 6);
        const endY = fx.toY + sin * baseR * 0.65 * vineReach + perpY * (side * 6);
        const c1x = startX + (endX - startX) * 0.35 + perpX * amp;
        const c1y = startY + (endY - startY) * 0.35 + perpY * amp;
        const c2x = startX + (endX - startX) * 0.72 - perpX * (amp * 0.85);
        const c2y = startY + (endY - startY) * 0.72 - perpY * (amp * 0.85);

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, endX, endY);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 7.5 * sc;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 4.4 * sc;
        ctx.stroke();
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Sharp emerald barbs along each lashing vine
        for (const bf of [0.35, 0.62, 0.85]) {
          if (bf > vineReach + 0.05) continue;
          const bx = startX + (endX - startX) * bf + perpX * amp * Math.sin(bf * Math.PI * 2) * 0.4;
          const by = startY + (endY - startY) * bf + perpY * amp * Math.sin(bf * Math.PI * 2) * 0.4;
          const barbSide = bf === 0.62 ? -1 : 1;
          ctx.beginPath();
          ctx.moveTo(bx - cos * 3, by - sin * 3);
          ctx.lineTo(bx + perpX * barbSide * 10 * sc, by + perpY * barbSide * 10 * sc);
          ctx.lineTo(bx + cos * 4, by + sin * 4);
          ctx.closePath();
          ctx.fillStyle = '#a3e635';
          ctx.fill();
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }

      // Razor-leaf X cross-slash across target + swirling detailed leaves
      const xR = baseR * 0.82;
      drawTaperedClawStroke(
        ctx,
        fx.toX - xR * 0.85,
        fx.toY - xR * 0.65,
        fx.toX,
        fx.toY - 5,
        fx.toX + xR * 0.85,
        fx.toY + xR * 0.65,
        6.5 * sc,
        '#22c55e',
        '#ecfccb',
        sweepT,
      );
      drawTaperedClawStroke(
        ctx,
        fx.toX + xR * 0.85,
        fx.toY - xR * 0.65,
        fx.toX,
        fx.toY + 5,
        fx.toX - xR * 0.85,
        fx.toY + xR * 0.65,
        6.5 * sc,
        '#84cc16',
        '#ecfccb',
        clamp01(sweepT * 1.15 - 0.12),
      );

      const leafCount = isAmplified ? 6 : 4;
      for (let l = 0; l < leafCount; l++) {
        const ang = (l * Math.PI * 2) / leafCount + t * 9.5;
        const rad = baseR * (0.42 + impactT * 0.68);
        const lx = fx.toX + Math.cos(ang) * rad;
        const ly = fx.toY + Math.sin(ang) * rad;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(ang + Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(9 * sc, 0);
        ctx.quadraticCurveTo(1, -5 * sc, -8 * sc, 0);
        ctx.quadraticCurveTo(1, 5 * sc, 9 * sc, 0);
        ctx.closePath();
        ctx.fillStyle = l % 2 === 0 ? '#22c55e' : '#a3e635';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'MIN': {
      // 5. MINERAL: Heavy tectonic earth-shatter strike erupting 3 jagged amber-obsidian crystal/rock spikes diagonally up from under target + tumbling pixel stone chunks
      const spikes = isAmplified
        ? [
            {ox: -18, h: 36, w: 13, delay: 0.05, lean: -0.24, col: '#9a7348', edge: '#fef08a'},
            {ox: -8, h: 52, w: 17, delay: 0.02, lean: -0.06, col: '#d99b38', edge: '#fef9c3'},
            {ox: 4, h: 58, w: 18, delay: 0.06, lean: 0.12, col: '#b48345', edge: '#fef08a'},
            {ox: 16, h: 40, w: 14, delay: 0.1, lean: 0.28, col: '#785a3a', edge: '#f5c26b'},
          ]
        : [
            {ox: -14, h: 42, w: 15, delay: 0.04, lean: -0.2, col: '#9a7348', edge: '#f5c26b'},
            {ox: 0, h: 54, w: 18, delay: 0.01, lean: 0.05, col: '#d99b38', edge: '#fef9c3'},
            {ox: 14, h: 40, w: 14, delay: 0.08, lean: 0.25, col: '#785a3a', edge: '#fef08a'},
          ];

      for (let i = 0; i < spikes.length; i++) {
        const sp = spikes[i];
        const riseT = clamp01((t - sp.delay) / 0.24);
        if (riseT <= 0) continue;
        const h = sp.h * easeOutBack(riseT) * sc;
        const w = sp.w * sc;
        const bx = fx.toX + sp.ox * sc;
        // Tilt spikes slightly along attacker->target strike direction for unmistakable directional force!
        const dirTilt = cos * 0.22 + sp.lean;
        const tipX = bx + dirTilt * h;
        const tipY = footY - h;

        // Main jagged spire body
        ctx.beginPath();
        ctx.moveTo(bx - w * 0.56, footY);
        ctx.lineTo(bx - w * 0.28, footY - h * 0.58);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(bx + w * 0.34, footY - h * 0.48);
        ctx.lineTo(bx + w * 0.56, footY);
        ctx.closePath();
        ctx.fillStyle = sp.col;
        ctx.fill();
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();

        // Obsidian shadow facet on right half
        ctx.beginPath();
        ctx.moveTo(bx, footY);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(bx + w * 0.34, footY - h * 0.48);
        ctx.lineTo(bx + w * 0.54, footY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(20, 14, 10, 0.65)';
        ctx.fill();

        // Bright amber-gold crystal ridge highlight
        ctx.beginPath();
        ctx.moveTo(bx - w * 0.32, footY - 4);
        ctx.lineTo(tipX, tipY + 4);
        ctx.strokeStyle = sp.edge;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Tumbling pixel stone chunks launched upward & outward
      const chunkCount = isAmplified ? 6 : 4;
      for (let c = 0; c < chunkCount; c++) {
        const ct = clamp01((t - 0.06) / 0.85);
        const ang = -Math.PI * 0.85 + (c / Math.max(1, chunkCount - 1)) * Math.PI * 0.7;
        const vx = Math.cos(ang) * (36 + (c % 2) * 14) * sc;
        const vy = Math.sin(ang) * (46 + (c % 3) * 10) * sc;
        const cx = fx.toX + vx * ct;
        const cy = footY - 8 + vy * ct + 52 * ct * ct;
        const sz = (5.5 + (c % 2) * 2.5) * sc;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ct * 9 * (c % 2 === 0 ? 1 : -1));
        ctx.fillStyle = c % 2 === 0 ? '#a87c4f' : '#574231';
        ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 2;
        ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-sz * 0.3, -sz * 0.3, sz * 0.35, sz * 0.35);
        ctx.restore();
      }
      break;
    }

    case 'FAB': {
      // 6. FABRICATED: Gleaming high-speed spinning toothed steel saw-arc + slamming hydraulic metallic jaws clamping across target + white-hot grinding sparks
      const clampT = easeOutCubic(clamp01(t / 0.25));
      const jawGap = (24 * (1 - clampT) + 4) * sc;

      // High-speed spinning toothed saw-disc sweeping along strike vector
      const sawFrac = easeOutCubic(clamp01(t / 0.36));
      const sawX = startX + (fx.toX + cos * 6 - startX) * sawFrac;
      const sawY = startY + (fx.toY + sin * 6 - startY) * sawFrac;
      const sawR = (14.5 + (isAmplified ? 3.5 : 0)) * sc;
      ctx.save();
      ctx.translate(sawX, sawY);
      ctx.rotate(t * Math.PI * 16);
      const teeth = 10;
      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a0 = (i * Math.PI * 2) / teeth;
        const aTip = a0 + 0.18;
        const aRoot = a0 + (Math.PI * 2) / teeth - 0.1;
        if (i === 0) ctx.moveTo(Math.cos(a0) * sawR * 0.68, Math.sin(a0) * sawR * 0.68);
        else ctx.lineTo(Math.cos(a0) * sawR * 0.68, Math.sin(a0) * sawR * 0.68);
        ctx.lineTo(Math.cos(aTip) * sawR, Math.sin(aTip) * sawR);
        ctx.lineTo(Math.cos(aRoot) * sawR * 0.68, Math.sin(aRoot) * sawR * 0.68);
      }
      ctx.closePath();
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, sawR * 0.34), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Slamming hydraulic steel jaws clamping perpendicular to strike vector
      ctx.save();
      ctx.translate(fx.toX, fx.toY);
      ctx.rotate(fx.angle);
      for (const side of [-1, 1]) {
        const jy = side * jawGap;
        ctx.beginPath();
        ctx.moveTo(-16 * sc, jy + side * 16 * sc);
        ctx.lineTo(-10 * sc, jy);
        ctx.lineTo(0, jy - side * 5 * sc);
        ctx.lineTo(10 * sc, jy);
        ctx.lineTo(16 * sc, jy + side * 16 * sc);
        ctx.lineTo(0, jy + side * 20 * sc);
        ctx.closePath();
        ctx.fillStyle = '#94a3b8';
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-4 * sc, jy + side * 7 * sc - 2, 8 * sc, 4);
      }
      ctx.restore();

      // White-hot grinding spark streaks spraying off impact
      const sparkCount = isAmplified ? 8 : 5;
      for (let s = 0; s < sparkCount; s++) {
        const ang = fx.angle + Math.PI + (s - (sparkCount - 1) / 2) * 0.42;
        const d1 = (8 + impactT * 14) * sc;
        const d2 = d1 + (12 + (s % 2) * 6) * sc * (1 - t * 0.35);
        ctx.beginPath();
        ctx.moveTo(fx.toX + Math.cos(ang) * d1, fx.toY + Math.sin(ang) * d1);
        ctx.lineTo(fx.toX + Math.cos(ang) * d2, fx.toY + Math.sin(ang) * d2);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.strokeStyle = s % 2 === 0 ? '#ffffff' : '#fbbf24';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      break;
    }

    case 'APP': {
      // 7. APPARITION: Phase-tearing ghostly ectoplasm claw-swipe + offset translucent cyan-indigo phantom afterimages + flickering OS cursor-glitch shards
      const passes = isAmplified ? [0, 1, 2] : [0, 1];
      for (const pass of passes) {
        const delay = pass * 0.1;
        const pProg = clamp01((t - delay) / 0.34);
        if (pProg <= 0) continue;
        const shiftX = -cos * (pass * 9) + perpX * (pass * 6);
        const shiftY = -sin * (pass * 9) + perpY * (pass * 6);
        ctx.save();
        ctx.globalAlpha = fade * (pass === 0 ? 1 : pass === 1 ? 0.56 : 0.34);
        for (const off of [-10, 0, 10]) {
          const x0 = fx.toX + shiftX - cos * baseR * 0.8 - perpX * (baseR * 0.55 - off);
          const y0 = fx.toY + shiftY - sin * baseR * 0.8 - perpY * (baseR * 0.55 - off);
          const cx = fx.toX + shiftX + cos * baseR * 0.18 + perpX * off;
          const cy = fx.toY + shiftY + sin * baseR * 0.18 + perpY * off;
          const x1 = fx.toX + shiftX + cos * baseR * 0.85 + perpX * (baseR * 0.55 + off);
          const y1 = fx.toY + shiftY + sin * baseR * 0.85 + perpY * (baseR * 0.55 + off);
          drawTaperedClawStroke(
            ctx,
            x0,
            y0,
            cx,
            cy,
            x1,
            y1,
            (off === 0 ? 8.5 : 5.5) * sc,
            pass === 0 ? '#38bdf8' : '#818cf8',
            '#e0f2fe',
            pProg,
          );
        }
        ctx.restore();
      }

      // Flickering OS cursor & mini error window shards bursting out of the phase tear
      const shardCount = isAmplified ? 4 : 3;
      for (let i = 0; i < shardCount; i++) {
        const ang = fx.angle + (i - 1) * 1.05 + t * 1.4;
        const rad = baseR * (0.48 + impactT * 0.65);
        const sx = fx.toX + Math.cos(ang) * rad;
        const sy = fx.toY + Math.sin(ang) * rad;
        ctx.save();
        ctx.translate(sx, sy);
        if (i % 2 === 0) {
          ctx.rotate(fx.angle + 0.35);
          ctx.beginPath();
          ctx.moveTo(9 * sc, 0);
          ctx.lineTo(-5 * sc, -6 * sc);
          ctx.lineTo(-2 * sc, -1.5);
          ctx.lineTo(-8 * sc, -1.5);
          ctx.lineTo(-8 * sc, 2);
          ctx.lineTo(-2 * sc, 2);
          ctx.lineTo(-5 * sc, 6 * sc);
          ctx.closePath();
          ctx.fillStyle = '#f8fafc';
          ctx.fill();
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          const ww = 16 * sc;
          const wh = 12 * sc;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-ww / 2, -wh / 2, ww, wh);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(-ww / 2, -wh / 2, ww, 3.8);
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.lineWidth = 2;
          ctx.strokeRect(-ww / 2, -wh / 2, ww, wh);
          ctx.font = '700 7px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#e0f2fe';
          ctx.fillText('[X]', 0, 2);
        }
        ctx.restore();
      }
      break;
    }

    case 'GLI': {
      // 8. GLITCH: Violent chromatic-aberration RGB pixel-tear cross-slash (offset magenta, cyan, lime horizontal scan-slices) + scattered static blocks
      const qTick = Math.floor(fx.life / 0.04);
      const r = baseR * 0.92;
      const rgbLayers = [
        {dx: -6 * sc, dy: -2, col: '#22d3ee', core: '#ffffff'},
        {dx: 6 * sc, dy: 2, col: '#e879f9', core: '#f5d0fe'},
        {dx: 0, dy: 0, col: '#4ade80', core: '#ffffff'},
      ];

      // RGB offset cross-slash X-tear
      for (const layer of rgbLayers) {
        drawTaperedClawStroke(
          ctx,
          fx.toX - r * 0.85 + layer.dx,
          fx.toY - r * 0.72 + layer.dy,
          fx.toX + layer.dx,
          fx.toY + layer.dy,
          fx.toX + r * 0.85 + layer.dx,
          fx.toY + r * 0.72 + layer.dy,
          6.8 * sc,
          layer.col,
          layer.core,
          sweepT,
        );
        drawTaperedClawStroke(
          ctx,
          fx.toX + r * 0.85 + layer.dx,
          fx.toY - r * 0.72 + layer.dy,
          fx.toX + layer.dx,
          fx.toY + layer.dy,
          fx.toX - r * 0.85 + layer.dx,
          fx.toY + r * 0.72 + layer.dy,
          6.2 * sc,
          layer.col,
          layer.core,
          clamp01(sweepT * 1.12 - 0.1),
        );
      }

      // Shredding horizontal RGB scan-slices & scattered static blocks
      const sliceCount = isAmplified ? 8 : 6;
      const rgbCols = ['#e879f9', '#22d3ee', '#4ade80', '#ffffff'];
      for (let i = 0; i < sliceCount; i++) {
        const sy = fx.toY - 22 * sc + (i / (sliceCount - 1)) * 44 * sc;
        const jx = (hashRand(fx.seed + qTick, i * 7) - 0.5) * 34 * sc;
        const sw = (14 + hashRand(fx.seed + qTick, i * 7 + 1) * 24) * sc;
        const sh = 3 + (i % 2) * 2;
        ctx.fillStyle = DARK_OUTLINE;
        ctx.fillRect(fx.toX + jx - sw / 2 - 1.5, sy - 1.5, sw + 3, sh + 3);
        ctx.fillStyle = rgbCols[(i + qTick) % rgbCols.length];
        ctx.fillRect(fx.toX + jx - sw / 2, sy, sw, sh);
      }
      break;
    }

    case 'DAT': {
      // 9. DATA: Razor-sharp isometric holographic voxel slash shattering a spinning cyan wireframe data-cube into cascading 0/1 binary fragments
      // Spinning wireframe data-cube over target that splits apart after impact
      const shatterT = clamp01((t - 0.18) / 0.65);
      if (shatterT < 0.28) {
        drawIsometricDataCube(
          ctx,
          fx.toX,
          fx.toY - 2,
          (14 + (isAmplified ? 3 : 0)) * sc * (1 - shatterT * 0.4),
          t * 7 + fx.angle,
          '#22d3ee',
          'rgba(34, 211, 238, 0.35)',
          'rgba(4, 32, 20, 0.72)',
        );
      } else {
        // Shattered wireframe cube halves & tumbling triangular voxel shards
        const sep = easeOutCubic(shatterT) * 24 * sc;
        for (const side of [-1, 1]) {
          drawIsometricDataCube(
            ctx,
            fx.toX + perpX * side * sep + cos * sep * 0.35,
            fx.toY + perpY * side * sep + sin * sep * 0.35,
            Math.max(4, 9 * sc * (1 - shatterT * 0.45)),
            t * 9 * side + fx.angle,
            side > 0 ? '#22d3ee' : '#4ade80',
            'rgba(74, 222, 128, 0.3)',
            'rgba(4, 32, 20, 0.7)',
          );
        }
      }

      // Razor-sharp holographic chevron voxel slash cleaving across target
      drawTaperedClawStroke(
        ctx,
        startX + perpX * 16,
        startY + perpY * 16,
        fx.toX + cos * 6,
        fx.toY + sin * 6,
        fx.toX + cos * baseR * 0.9 - perpX * 18,
        fx.toY + sin * baseR * 0.9 - perpY * 18,
        8.2 * sc,
        '#22d3ee',
        '#ecfdf5',
        sweepT,
      );
      if (isAmplified) {
        drawTaperedClawStroke(
          ctx,
          startX - perpX * 16,
          startY - perpY * 16,
          fx.toX + cos * 6,
          fx.toY + sin * 6,
          fx.toX + cos * baseR * 0.9 + perpX * 18,
          fx.toY + sin * baseR * 0.9 + perpY * 18,
          6.4 * sc,
          '#4ade80',
          '#ecfdf5',
          clamp01(sweepT * 1.15 - 0.1),
        );
      }

      // Cascading 0 / 1 binary pixel fragments pouring out of the shattered cube
      ctx.font = `700 ${Math.round(11 * sc)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const bitCount = isAmplified ? 8 : 6;
      for (let b = 0; b < bitCount; b++) {
        const ang = (b * Math.PI * 2) / bitCount + fx.angle;
        const distOut = (10 + easeOutCubic(impactT) * 28) * sc;
        const bx = fx.toX + Math.cos(ang) * distOut;
        const by = fx.toY + Math.sin(ang) * distOut + impactT * 10;
        const bit = (b + Math.floor(t * 14)) % 2 === 0 ? '0' : '1';
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 3;
        ctx.strokeText(bit, bx, by);
        ctx.fillStyle = b % 2 === 0 ? '#4ade80' : '#22d3ee';
        ctx.fillText(bit, bx, by);
      }
      break;
    }

    case 'OCC': {
      // 10. OCCULT: Snapping twin amethyst-violet shadow talons weaving from runic hex sigil + swirling purple spirit wisps
      const talonOffsets = isAmplified ? [-13, 0, 13] : [-10, 10];
      for (let i = 0; i < talonOffsets.length; i++) {
        const off = talonOffsets[i];
        const side = off === 0 ? 0 : Math.sign(off);
        const x0 = fx.toX - cos * baseR * 0.72 + perpX * (off * 1.4);
        const y0 = footY - 4 + perpY * (off * 0.5);
        const cx = fx.toX + perpX * (off * 1.65 + side * 10);
        const cy = fx.toY - 12 * sc;
        const x1 = fx.toX + cos * baseR * 0.78 - perpX * (off * 0.5);
        const y1 = fx.toY - 18 * sc + sin * baseR * 0.4;
        drawTaperedClawStroke(
          ctx,
          x0,
          y0,
          cx,
          cy,
          x1,
          y1,
          (off === 0 ? 9.5 : 8.0) * sc,
          i % 2 === 0 ? '#a855f7' : '#c026d3',
          '#f5d0fe',
          clamp01(sweepT * 1.12 - i * 0.07),
        );
      }

      // Swirling purple-pink spirit wisps curling upward around the target
      const wispCount = isAmplified ? 5 : 3;
      for (let w = 0; w < wispCount; w++) {
        const ang = t * 7.5 + (w * Math.PI * 2) / wispCount;
        const rad = baseR * (0.55 + 0.35 * impactT);
        const wx = fx.toX + Math.cos(ang) * rad;
        const wy = fx.toY + Math.sin(ang) * rad * 0.55 - t * 22;
        const wr = Math.max(2.5, (5.8 + (w % 2) * 1.8) * sc * (1 - t * 0.35));
        ctx.fillStyle = DARK_OUTLINE;
        ctx.beginPath();
        ctx.arc(wx, wy, wr + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = w % 2 === 0 ? '#a855f7' : '#ec4899';
        ctx.beginPath();
        ctx.arc(wx, wy, wr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5d0fe';
        ctx.beginPath();
        ctx.arc(wx, wy, Math.max(1, wr * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'WRD': {
      // 11. WARD: Sweeping golden hard-light prism-blade cleave + interlocking hexagonal shield-bash flash scattering crisp gold-white geometric light shards
      const bashT = easeOutCubic(clamp01(t / 0.28));
      const bashX = startX + (fx.toX - startX) * bashT;
      const bashY = startY + (fx.toY - startY) * bashT;

      // Interlocking hexagonal hard-light shield-bash flash slamming into target
      const hexR = baseR * (0.68 + 0.28 * bashT);
      for (const side of isAmplified ? [-1, 0, 1] : [-1, 1]) {
        const hx = bashX + perpX * side * 12 * sc;
        const hy = bashY + perpY * side * 12 * sc;
        drawPolygon(ctx, hx, hy, 6, Math.max(4, hexR * (side === 0 ? 0.92 : 0.62)), fx.angle + t * 1.4);
        ctx.fillStyle = side === 0 ? 'rgba(253, 224, 71, 0.32)' : 'rgba(96, 165, 250, 0.26)';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 4.6;
        ctx.stroke();
        ctx.strokeStyle = side === 0 ? '#ffffff' : '#fde047';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }

      // Sweeping golden prism-blade cleave cutting cleanly across target
      drawTaperedClawStroke(
        ctx,
        fx.toX - cos * baseR * 0.78 - perpX * baseR * 0.72,
        fx.toY - sin * baseR * 0.78 - perpY * baseR * 0.72,
        fx.toX + cos * baseR * 0.32,
        fx.toY + sin * baseR * 0.32,
        fx.toX + cos * baseR * 0.78 + perpX * baseR * 0.72,
        fx.toY + sin * baseR * 0.78 + perpY * baseR * 0.72,
        9.5 * sc,
        '#fde047',
        '#ffffff',
        sweepT,
      );

      // Scattering crisp geometric gold-white light shards
      const shardCount = isAmplified ? 6 : 4;
      for (let s = 0; s < shardCount; s++) {
        const ang = fx.angle + (s - (shardCount - 1) / 2) * 0.72;
        const d = baseR * (0.45 + impactT * 0.85);
        drawDiamond(
          ctx,
          fx.toX + Math.cos(ang) * d,
          fx.toY + Math.sin(ang) * d,
          7.5 * sc * (1 - t * 0.35),
          3.4 * sc * (1 - t * 0.35),
          ang,
        );
        ctx.fillStyle = s % 2 === 0 ? '#ffffff' : '#fde047';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      break;
    }

    case 'ORI': {
      // 12. ORIGIN: Radiant celestial starlight crescent cleave + twin ascending golden-cyan genesis light shafts bursting with orbiting 4-point starlight motes
      const shaftRise = easeOutCubic(clamp01(t / 0.34));
      // Twin ascending golden-cyan genesis light shafts flanking target
      const shaftOffsets = isAmplified ? [-15, 0, 15] : [-12, 12];
      for (let i = 0; i < shaftOffsets.length; i++) {
        const sx = fx.toX + shaftOffsets[i] * sc;
        const sh = (46 + (i === 1 ? 14 : 0)) * shaftRise * sc;
        const sw = (i === 1 ? 7.5 : 5.5) * sc * (1 - t * 0.35);
        ctx.beginPath();
        ctx.moveTo(sx - sw, footY);
        ctx.lineTo(sx - sw * 0.35, footY - sh);
        ctx.lineTo(sx + sw * 0.35, footY - sh);
        ctx.lineTo(sx + sw, footY);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.65)' : 'rgba(45, 212, 191, 0.65)';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx, footY - 3);
        ctx.lineTo(sx, footY - sh * 0.92);
        ctx.stroke();
      }

      // Radiant celestial starlight crescent cleave sweeping across target
      ctx.save();
      ctx.translate(fx.toX - cos * 5, fx.toY - sin * 5);
      ctx.rotate(fx.angle - 0.95 + 1.9 * sweepT);
      const cr = baseR * 0.98;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, cr), -1.18, 1.18);
      ctx.arc(-cr * 0.38, 0, Math.max(2, cr * 0.78), 0.96, -0.96, true);
      ctx.closePath();
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, cr * 0.88), -1.0, 1.0);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.restore();

      // Orbiting 4-point starlight motes bursting around target
      const starCount = isAmplified ? 6 : 4;
      for (let s = 0; s < starCount; s++) {
        const ang = (s * Math.PI * 2) / starCount + t * 6.5;
        const rad = baseR * (0.48 + 0.52 * impactT);
        const sx = fx.toX + Math.cos(ang) * rad;
        const sy = fx.toY + Math.sin(ang) * rad * 0.75 - t * 14;
        drawStar4(ctx, sx, sy, (7.5 + (s % 2) * 2.5) * sc, 2.4, t * 7 + s);
        ctx.fillStyle = s % 2 === 0 ? '#ffffff' : '#2dd4bf';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      break;
    }

    case 'VIR': {
      // 13. VIRUS: Lashing crimson-magenta malware tendrils + jagged viral fang-bite cracking the target tile
      const lashReach = easeOutCubic(clamp01(t / 0.32));
      const tendrilCount = isAmplified ? 3 : 2;
      for (let i = 0; i < tendrilCount; i++) {
        const side = i === 2 ? 0 : i === 0 ? -1 : 1;
        const amp = (side === 0 ? 12 : 22 * side) * sc;
        const ex = fx.toX + cos * baseR * 0.7 * lashReach;
        const ey = fx.toY + sin * baseR * 0.7 * lashReach;
        const c1x = startX + (ex - startX) * 0.4 + perpX * amp;
        const c1y = startY + (ey - startY) * 0.4 + perpY * amp;
        const c2x = startX + (ex - startX) * 0.72 - perpX * amp * 0.7;
        const c2y = startY + (ey - startY) * 0.72 - perpY * amp * 0.7;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 7.4 * sc;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? '#be123c' : '#f43f5e';
        ctx.lineWidth = 4.2 * sc;
        ctx.stroke();
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Jagged viral fang-bite clamping violently across target
      const biteT = easeOutCubic(clamp01(t / 0.26));
      const gap = (22 * (1 - biteT) + 2.5) * sc;
      ctx.save();
      ctx.translate(fx.toX, fx.toY);
      ctx.rotate(fx.angle);
      for (const dir of [-1, 1]) {
        for (const ox of [-12, 0, 12]) {
          const baseY = dir * (gap + 12 * sc);
          const tipY = dir * (gap - (ox === 0 ? 13 : 9) * sc);
          ctx.beginPath();
          ctx.moveTo(ox * sc - 5 * sc, baseY);
          ctx.lineTo(ox * sc, tipY);
          ctx.lineTo(ox * sc + 5 * sc, baseY);
          ctx.closePath();
          ctx.fillStyle = ox === 0 ? '#f43f5e' : '#a21caf';
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = DARK_OUTLINE;
          ctx.stroke();
          ctx.fillStyle = '#ffe4e6';
          ctx.fillRect(ox * sc - 1, tipY - dir * 3, 2, 4);
        }
      }
      ctx.restore();
      break;
    }

    default: {
      // Non-ripple crisp kinetic cross-cleave fallback if an untyped entity ever strikes
      drawTaperedClawStroke(
        ctx,
        fx.toX - baseR * 0.85,
        fx.toY - baseR * 0.65,
        fx.toX,
        fx.toY - 4,
        fx.toX + baseR * 0.85,
        fx.toY + baseR * 0.65,
        8 * sc,
        pal.secondary,
        '#ffffff',
        sweepT,
      );
      if (t < 0.65) {
        drawStar4(ctx, fx.toX, fx.toY, baseR * 0.48 * (1 - t * 0.45), baseR * 0.14, fx.angle + 0.35);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      break;
    }
  }

  // Extra impact bursts across AoE tiles on boss multi-tile signature attacks ONLY
  if (fx.archetype === 'aoe_heavy' && fx.aoePoints.length > 0 && t > 0.16) {
    const aoeT = clamp01((t - 0.16) / 0.84);
    for (let i = 0; i < fx.aoePoints.length; i++) {
      const pt = fx.aoePoints[i];
      if (i % 2 === 0 || fx.aoePoints.length <= 10) {
        drawImpactShockRing(ctx, pt.x, pt.y, aoeT, 26, pal.primary, pal.core);
      }
    }
  }

  ctx.restore();
}

function drawHealOrBuffVfx(
  ctx: CanvasRenderingContext2D,
  fx: ActiveAttackVfx,
  t: number,
): void {
  const pal = TYPE_PALETTES[fx.type] ?? TYPE_PALETTES.NEUTRAL;
  const fade = t > 0.72 ? clamp01(1 - (t - 0.72) / 0.28) : 1;
  const r = fx.targetRadius * 0.95;

  ctx.save();
  ctx.globalAlpha = fade;

  switch (fx.type) {
    case 'MIN': {
      // Interlocking hexagonal crystal mineral plates rising and gleaming
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + t * 2.2;
        const px = fx.toX + Math.cos(ang) * r * 0.78;
        const py = fx.toY + 12 - t * 34 + Math.sin(ang) * 8;
        drawPolygon(ctx, px, py, 6, 8.5, t * 2 + i);
        ctx.fillStyle = i % 2 === 0 ? '#d99b38' : '#fde047';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      break;
    }
    case 'HEA': {
      // Thermal Furnace Mend: warm golden-amber hearth ring + rising bright embers
      const yPos = fx.toY + 16 - easeOutCubic(t) * 34;
      ctx.beginPath();
      ctx.ellipse(fx.toX, yPos, r * 0.85, r * 0.34, 0, 0, Math.PI * 2);
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 5.5;
      ctx.stroke();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      break;
    }
    case 'FLO': {
      // Aqua Fountain Mist: orbiting glossy restorative droplets
      for (let i = 0; i < 5; i++) {
        const ang = (i * Math.PI * 2) / 5 + t * 5.2;
        const px = fx.toX + Math.cos(ang) * r * 0.82;
        const py = fx.toY + 14 - t * 32 + Math.sin(ang) * 9;
        ctx.fillStyle = DARK_OUTLINE;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px - 1.2, py - 1.2, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'VOL': {
      // Capacitor Recharge Pulse: snappy concentric electric-gold rings + node sparks
      for (let i = 0; i < 2; i++) {
        const rt = (t * 1.6 + i * 0.45) % 1;
        drawImpactShockRing(ctx, fx.toX, fx.toY, rt, r * 1.2, '#facc15', '#38bdf8');
      }
      break;
    }
    case 'BIO': {
      // Bloom Canopy: unfurling luminous green leaf petals radiating around sprite
      for (let i = 0; i < 5; i++) {
        const ang = (i * Math.PI * 2) / 5 + t * 2.8;
        const dist = r * (0.45 + 0.55 * easeOutCubic(t));
        const px = fx.toX + Math.cos(ang) * dist;
        const py = fx.toY + Math.sin(ang) * dist * 0.72 - t * 14;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, 7.5, 4, 0, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#4ade80' : '#a3e635';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'FAB': {
      // Orbiting chrome armor hex-plates + golden arc-weld crescent sparks (zero straight bar!)
      const sweepY = fx.toY + 14 - t * 30;
      drawSlashArc(ctx, fx.toX, sweepY, r * 0.78, t * 5, t * 5 + 2.2, 5, '#f59e0b', '#ffffff');
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3 - t * 4;
        const gx = fx.toX + Math.cos(ang) * r * 0.75;
        const gy = fx.toY + Math.sin(ang) * r * 0.4 - t * 12;
        drawPolygon(ctx, gx, gy, 6, 5.5, t * 5 + i);
        ctx.fillStyle = '#cbd5e1';
        ctx.fill();
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      break;
    }
    case 'APP': {
      // Defrag Scanline Sweep: bright vertical phosphor-green diagnostic bar sweeping upward + [OK]
      const barY = fx.toY + 22 - easeOutCubic(t) * 46;
      ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
      ctx.fillRect(fx.toX - r, barY, r * 2, 10);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(fx.toX - r, barY);
      ctx.lineTo(fx.toX + r, barY);
      ctx.stroke();
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 3;
      ctx.strokeText('[OK]', fx.toX, barY - 4);
      ctx.fillStyle = '#4ade80';
      ctx.fillText('[OK]', fx.toX, barY - 4);
      break;
    }
    case 'GLI': {
      // Rollback Stitch: scattered glitch blocks snapping cleanly back inward into green pulse
      const pull = 1 - easeOutCubic(t);
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + fx.seed;
        const d = r * 1.25 * pull;
        const bx = fx.toX + Math.cos(ang) * d;
        const by = fx.toY + Math.sin(ang) * d;
        ctx.fillStyle = DARK_OUTLINE;
        ctx.fillRect(bx - 5, by - 4, 10, 8);
        ctx.fillStyle = pull < 0.25 ? '#4ade80' : i % 2 === 0 ? '#e879f9' : '#22d3ee';
        ctx.fillRect(bx - 4, by - 3, 8, 6);
      }
      break;
    }
    case 'DAT': {
      // Backup Restore Helix: twin rising green-cyan wireframe sinusoidal data strands
      for (let strand = 0; strand < 2; strand++) {
        const phase = strand * Math.PI;
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) {
          const f = i / 10;
          const hy = fx.toY + 20 - f * 44 * easeOutCubic(t);
          const hx = fx.toX + Math.sin(f * Math.PI * 2.5 + t * 10 + phase) * (r * 0.65);
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = strand === 0 ? '#4ade80' : '#22d3ee';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      break;
    }
    case 'OCC': {
      // Soul Siphon Mend: orbiting lavender wisps spiraling inward
      const inward = 1 - t * 0.55;
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + t * 6;
        const px = fx.toX + Math.cos(ang) * r * inward;
        const py = fx.toY + Math.sin(ang) * r * 0.55 * inward;
        ctx.fillStyle = DARK_OUTLINE;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d8b4fe';
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'WRD': {
      // Aegis Halo Dome: luminous golden-white geometric barrier shimmer
      const domeR = r * (0.88 + 0.14 * Math.sin(t * Math.PI));
      drawPolygon(ctx, fx.toX, fx.toY, 8, domeR, t * 1.4);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
      ctx.fill();
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 5.5;
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      break;
    }
    case 'ORI': {
      // Origin Harmonic Pulse: expanding celestial gold-cyan wave + twinkling 4-point stars
      drawImpactShockRing(ctx, fx.toX, fx.toY, t, r * 1.45, '#fde047', '#2dd4bf');
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + t * 3;
        drawStar4(
          ctx,
          fx.toX + Math.cos(a) * r * 0.85,
          fx.toY + Math.sin(a) * r * 0.65 - t * 16,
          7,
          2.2,
          t * 5,
        );
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
      break;
    }
    case 'VIR': {
      // Parasitic Patch: curving crimson-violet siphon tendrils spiraling inward to core
      const pull = 1 - easeOutCubic(t);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + t * 3.2;
        const startX = fx.toX + Math.cos(a) * r * 1.25 * pull;
        const startY = fx.toY + Math.sin(a) * r * 1.25 * pull;
        const ctrlX = fx.toX + Math.cos(a + 0.9) * r * 0.7 * pull;
        const ctrlY = fx.toY + Math.sin(a + 0.9) * r * 0.7 * pull;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, fx.toX, fx.toY);
        ctx.strokeStyle = DARK_OUTLINE;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? '#f43f5e' : '#c026d3';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      break;
    }
    default:
      drawImpactShockRing(ctx, fx.toX, fx.toY, t, r * 1.2, pal.primary, pal.core);
      break;
  }

  ctx.restore();
}

export function drawAttackVfxForeground(
  ctx: CanvasRenderingContext2D,
  system: AttackVfxSystem,
  tileSize: number,
): void {
  if (system.effects.length === 0 && system.sparks.length === 0) return;

  for (const fx of system.effects) {
    const t = clamp01(fx.life / Math.max(0.01, fx.duration));
    if (fx.archetype === 'ranged') {
      drawRangedVfx(ctx, fx, t, tileSize);
    } else if (fx.archetype === 'debuff_dot') {
      drawDebuffDotVfx(ctx, fx, t, tileSize);
    } else if (
      fx.archetype === 'melee' ||
      fx.archetype === 'aoe_heavy' ||
      fx.archetype === 'basic'
    ) {
      drawMeleeOrHeavyVfx(ctx, fx, t, tileSize);
    } else {
      drawHealOrBuffVfx(ctx, fx, t);
    }
  }

  // Secondary debris, embers, droplets, matrix glyphs & star sparks
  for (const s of system.sparks) {
    const alpha = clamp01(1 - s.life / Math.max(0.01, s.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    if (s.shape === 'circle') {
      const r = Math.max(0.8, s.size * 0.55);
      if (s.outline) {
        ctx.fillStyle = s.outline;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r + 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.shape === 'shard') {
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      const sz = s.size;
      ctx.beginPath();
      ctx.moveTo(sz, 0);
      ctx.lineTo(-sz * 0.5, -sz * 0.65);
      ctx.lineTo(-sz * 0.7, sz * 0.55);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
      if (s.outline) {
        ctx.strokeStyle = s.outline;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    } else if (s.shape === 'leaf') {
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      const sz = s.size * 1.1;
      ctx.beginPath();
      ctx.moveTo(sz, 0);
      ctx.quadraticCurveTo(0, -sz * 0.65, -sz, 0);
      ctx.quadraticCurveTo(0, sz * 0.65, sz, 0);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
      if (s.outline) {
        ctx.strokeStyle = s.outline;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    } else if (s.shape === 'diamond') {
      drawDiamond(ctx, s.x, s.y, s.size * 1.15, s.size * 0.52, s.rot);
      ctx.fillStyle = s.color;
      ctx.fill();
      if (s.outline) {
        ctx.strokeStyle = s.outline;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    } else if (s.shape === 'star') {
      drawStar4(ctx, s.x, s.y, s.size * 1.15, s.size * 0.35, s.rot);
      ctx.fillStyle = s.color;
      ctx.fill();
      if (s.outline) {
        ctx.strokeStyle = s.outline;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    } else if (s.shape === 'glyph' && s.glyph) {
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 2.6;
      ctx.strokeText(s.glyph, s.x, s.y);
      ctx.fillStyle = s.color;
      ctx.fillText(s.glyph, s.x, s.y);
    } else {
      const half = s.size * 0.5;
      if (s.outline) {
        ctx.fillStyle = s.outline;
        ctx.fillRect(s.x - half - 1, s.y - half - 1, s.size + 2, s.size + 2);
      }
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - half, s.y - half, s.size, s.size);
    }
    ctx.restore();
  }
}

// ============================================================================
// AMBIENT LIVE STATUS PARTICLES ON AFFECTED MONSTERS (ZERO ALLOCATIONS / FRAME)
// ============================================================================

export function drawAmbientStatusVfx(
  ctx: CanvasRenderingContext2D,
  params: {
    centerX: number;
    centerY: number;
    footY: number;
    topY: number;
    width: number;
    height: number;
    statuses: ReadonlyArray<ActiveStatus>;
    elapsed: number;
    seed: number;
  },
): void {
  const {centerX, centerY, footY, topY, width, height, statuses, elapsed, seed} =
    params;
  if (!statuses || statuses.length === 0) return;

  let hasBurn = false;
  let hasPoison = false;
  let hasCorrupt = false;
  let hasStun = false;
  let hasSlow = false;
  let hasStatDown = false;
  let hasConfuse = false;
  let hasTrap = false;

  for (let i = 0; i < statuses.length; i++) {
    const st = statuses[i];
    if (st.turns <= 0) continue;
    switch (st.kind) {
      case 'burn':
        hasBurn = true;
        break;
      case 'poison':
        hasPoison = true;
        break;
      case 'corruption':
        hasCorrupt = true;
        break;
      case 'stun':
        hasStun = true;
        break;
      case 'slow':
        hasSlow = true;
        break;
      case 'def_down':
      case 'wil_down':
      case 'atk_down':
      case 'phase_debuff':
      case 'random_stat_down':
      case 'all_damage_reduction':
        hasStatDown = true;
        break;
      case 'confuse':
        hasConfuse = true;
        break;
      case 'trap':
        hasTrap = true;
        break;
    }
  }

  if (
    !hasBurn &&
    !hasPoison &&
    !hasCorrupt &&
    !hasStun &&
    !hasSlow &&
    !hasStatDown &&
    !hasConfuse &&
    !hasTrap
  ) {
    return;
  }

  const rx = Math.max(14, width * 0.42);
  const bodyH = Math.max(24, height * 0.65);

  ctx.save();

  // 1. SLOW: subtle pale-blue weighted concentric ring at the feet
  if (hasSlow) {
    const pulse = 0.55 + 0.35 * Math.sin(elapsed * 4.5 + seed);
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.ellipse(centerX, footY, rx * 1.05, Math.max(4, rx * 0.36), 0, 0, Math.PI * 2);
    ctx.strokeStyle = DARK_OUTLINE;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 2. TRAP: subtle amber locking corner brackets at feet
  if (hasTrap) {
    ctx.globalAlpha = 0.85;
    const bw = rx * 0.95;
    ctx.strokeStyle = DARK_OUTLINE;
    ctx.lineWidth = 4;
    ctx.strokeRect(centerX - bw, footY - 5, bw * 2, 10);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(centerX - bw, footY - 5, bw * 2, 10);
  }

  // 3. BURN: tiny flickering orange-gold flame tongues rising around the monster
  if (hasBurn) {
    for (let i = 0; i < 3; i++) {
      const cyc = (elapsed * 1.7 + i * 0.33 + seed * 0.1) % 1;
      const fx = centerX + Math.sin(elapsed * 5 + i * 2.1 + seed) * (rx * 0.78);
      const fy = footY - 4 - cyc * bodyH;
      const fh = (7 + (i % 2) * 3) * (1 - cyc * 0.45);
      ctx.globalAlpha = clamp01((1 - cyc) * 1.25);
      ctx.beginPath();
      ctx.moveTo(fx - 3.5, fy);
      ctx.quadraticCurveTo(fx - 2, fy - fh * 0.6, fx, fy - fh);
      ctx.quadraticCurveTo(fx + 2, fy - fh * 0.6, fx + 3.5, fy);
      ctx.closePath();
      ctx.fillStyle = '#f97316';
      ctx.fill();
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(fx, fy - fh * 0.35, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. POISON: rising glowing purple-lime toxic bubbles
  if (hasPoison) {
    for (let i = 0; i < 3; i++) {
      const cyc = (elapsed * 1.25 + i * 0.34 + seed * 0.2) % 1;
      const bx = centerX + Math.cos(elapsed * 3.2 + i * 2.2 + seed) * (rx * 0.72);
      const by = footY - 6 - cyc * (bodyH + 8);
      const br = 2.8 + (i % 2) * 1.2;
      ctx.globalAlpha = clamp01((1 - cyc) * 1.2);
      ctx.fillStyle = i % 2 === 0 ? '#a3e635' : '#c084fc';
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ecfccb';
      ctx.fillRect(bx - 1, by - 1.5, 1.4, 1.4);
    }
  }

  // 5. CORRUPTION: jittering crimson-magenta glitch blocks
  if (hasCorrupt) {
    const tick = Math.floor(elapsed * 12);
    for (let i = 0; i < 3; i++) {
      const gx = centerX + (hashRand(seed + tick, i * 5) - 0.5) * rx * 1.85;
      const gy = centerY + (hashRand(seed + tick, i * 5 + 1) - 0.5) * bodyH;
      const gw = 5 + (i % 2) * 4;
      const gh = 3 + ((i + 1) % 2) * 2;
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = DARK_OUTLINE;
      ctx.fillRect(gx - gw / 2 - 1, gy - gh / 2 - 1, gw + 2, gh + 2);
      ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#e879f9';
      ctx.fillRect(gx - gw / 2, gy - gh / 2, gw, gh);
    }
  }

  // 6. STUN: orbiting golden-cyan electric sparks above the head
  if (hasStun) {
    const haloY = topY + 6;
    for (let i = 0; i < 3; i++) {
      const ang = elapsed * 6.5 + (i * Math.PI * 2) / 3;
      const sx = centerX + Math.cos(ang) * Math.max(12, rx * 0.65);
      const sy = haloY + Math.sin(ang) * 4.5;
      ctx.globalAlpha = 0.95;
      drawStar4(ctx, sx, sy, 5, 1.8, elapsed * 5);
      ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  // 7. CONFUSE: orbiting magenta motes above head
  if (hasConfuse) {
    const haloY = topY + 4;
    for (let i = 0; i < 2; i++) {
      const ang = -elapsed * 5.2 + i * Math.PI;
      const cx = centerX + Math.cos(ang) * Math.max(11, rx * 0.55);
      const cy = haloY + Math.sin(ang) * 4;
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = DARK_OUTLINE;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e879f9';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 8. STAT DEBUFFS (def_down / wil_down / atk_down / phase_debuff): subtle downward amber/crimson micro-chevrons
  if (hasStatDown) {
    for (let i = 0; i < 2; i++) {
      const cyc = (elapsed * 1.1 + i * 0.5 + seed * 0.15) % 1;
      const dx = centerX + (i === 0 ? -rx * 0.72 : rx * 0.72);
      const dy = centerY - 10 + cyc * 24;
      ctx.globalAlpha = clamp01(Math.sin(cyc * Math.PI) * 0.9);
      ctx.beginPath();
      ctx.moveTo(dx - 4, dy - 2.5);
      ctx.lineTo(dx, dy + 2.5);
      ctx.lineTo(dx + 4, dy - 2.5);
      ctx.strokeStyle = DARK_OUTLINE;
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.strokeStyle = i === 0 ? '#fb7185' : '#fbbf24';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  ctx.restore();
}
