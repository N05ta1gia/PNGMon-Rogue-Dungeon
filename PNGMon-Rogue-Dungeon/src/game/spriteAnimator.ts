// tslint:disable
/* eslint-disable */
import {ElementType, getSpecies, LINE_VISUALS} from '../../gameData';
import {
  computeMonsterAnimTransform,
  getMonsterArchetype,
  isEldritchCosmicSpecies,
  isVehicleLineSpecies,
  MonsterAnimContext,
  MonsterAnimState,
} from '../../monsterAnimations';
import {
  getTrimmedMipmap,
  selectBestMipSource,
  TrimmedSpriteMipmap,
} from './spriteCache';
import {
  drawSpeciesSpriteSheetFrame,
  getSpeciesSpriteSheetSpec,
  hasSpeciesSpriteSheet,
  SpriteSheetAnimState,
} from './spriteSheetAnimator';

export type DrawableSpriteSource = HTMLImageElement | HTMLCanvasElement;

export interface ArticulatedDrawOptions {
  ctx: CanvasRenderingContext2D;
  img: DrawableSpriteSource | null | undefined;
  speciesId: number;
  lineType: ElementType;
  stage: 1 | 2 | 3;
  types: ElementType[];
  baseFacing: 'left' | 'right';
  facing: 'left' | 'right';
  isBoss: boolean;
  isFinalBoss: boolean;
  footCenterX: number;
  footBottomY: number;
  tileSize: number;
  footprintSize: number;
  w: number;
  h: number;
  shadowRx: number;
  shadowRy: number;
  hitFlash: number;
  elapsed: number;
  anim: MonsterAnimState;
  animCtx?: MonsterAnimContext;
  drawShadow?: boolean;
  drawStageAura?: boolean;
  /** Optional 0..1 lunge progress (0 = none) for expressive 3-beat attack wind-up/strike/settle */
  attackProgress?: number;
  attackDirX?: number;
  attackDirY?: number;
  /** Optional UI-only extra hop Y offset (pixels) */
  extraOffsetY?: number;
  /** Optional explicit sprite-sheet state override (e.g. Codex state previewer) */
  spriteSheetState?: SpriteSheetAnimState;
  /** Optional explicit elapsed seconds inside `spriteSheetState` */
  spriteSheetStateTimeSec?: number;
  /** Optional opt-out for locked/silhouette previews (e.g. undiscovered Codex entries) */
  disableSpriteSheet?: boolean;
}

export interface ArticulatedDrawResult {
  topY: number;
  leftX: number;
  centerX: number;
  centerY: number;
}

let scratchFlashCanvas: HTMLCanvasElement | null = null;
let scratchTintCanvas: HTMLCanvasElement | null = null;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function isDrawableReady(img: DrawableSpriteSource | null | undefined): boolean {
  if (!img) return false;
  if ('naturalWidth' in img) {
    return Boolean(img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
  }
  return img.width > 0 && img.height > 0;
}

/**
 * Computes an expressive 3-beat attack lunge curve:
 * - 0.00..0.28: Brief anticipation pull-back + squash
 * - 0.28..0.64: Snappy forward strike peak + stretch
 * - 0.64..1.00: Crisp elastic settle
 */
export function computeAttackBeat(
  progress01: number,
  dirX: number,
  dirY: number,
  tileSize: number,
): {dx: number; dy: number; scaleX: number; scaleY: number} {
  if (progress01 <= 0 || progress01 >= 1) {
    return {dx: 0, dy: 0, scaleX: 1, scaleY: 1};
  }
  const len = Math.max(1, Math.hypot(dirX, dirY));
  const nx = dirX / len;
  const ny = dirY / len;

  if (progress01 < 0.28) {
    const p = Math.sin((progress01 / 0.28) * Math.PI);
    const pull = -tileSize * 0.14 * p;
    return {
      dx: nx * pull,
      dy: ny * pull,
      scaleX: 1 + 0.1 * p,
      scaleY: 1 - 0.09 * p,
    };
  }
  if (progress01 < 0.64) {
    const p = Math.sin(((progress01 - 0.28) / 0.36) * Math.PI);
    const thrust = tileSize * 0.42 * p;
    return {
      dx: nx * thrust,
      dy: ny * thrust,
      scaleX: 1 + 0.11 * p,
      scaleY: 1 - 0.06 * p,
    };
  }
  const p = 1 - (progress01 - 0.64) / 0.36;
  const settle = Math.sin(p * Math.PI) * 0.05;
  return {
    dx: nx * tileSize * 0.06 * p,
    dy: ny * tileSize * 0.06 * p,
    scaleX: 1 - settle,
    scaleY: 1 + settle,
  };
}

/**
 * Minimal pulsing cyan holographic data-silhouette placeholder displayed ONLY
 * while a bespoke monster PNG is still downloading over the network.
 * Replaced immediately on `img.onload` by the crisp trimmed PNG mipmap.
 */
function drawLoadingDataPlaceholder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsed: number,
): void {
  const pulse = 0.55 + 0.45 * Math.sin(elapsed * 5.2);
  const rx = Math.max(8, w * 0.3);
  const ry = Math.max(10, h * 0.36);
  const cy = -h * 0.48;

  ctx.save();
  const grad = ctx.createRadialGradient(0, cy, 2, 0, cy, Math.max(rx, ry));
  grad.addColorStop(0, `rgba(103, 232, 249, ${(0.34 * pulse).toFixed(3)})`);
  grad.addColorStop(0.65, `rgba(34, 211, 238, ${(0.18 * pulse).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(103, 232, 249, ${(0.45 + 0.35 * pulse).toFixed(3)})`;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.ellipse(0, cy, rx * 0.82, ry * 0.82, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Orbiting tiny cyan data loading mote
  const ang = elapsed * 4.5;
  ctx.fillStyle = '#a5f3fc';
  ctx.beginPath();
  ctx.arc(
    Math.cos(ang) * rx * 0.82,
    cy + Math.sin(ang) * ry * 0.82,
    2.2,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a crisp, tear-free white silhouette hit-flash using an offscreen
 * `source-atop` mask directly from the trimmed mipmap (zero ugly white boxes!).
 */
function drawCrispSilhouetteHitFlash(
  ctx: CanvasRenderingContext2D,
  drawable: HTMLCanvasElement | HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  w: number,
  h: number,
  alpha: number,
): void {
  if (typeof document === 'undefined' || alpha <= 0.03) return;
  try {
    const cw = Math.max(8, Math.min(256, Math.ceil(w * 2)));
    const ch = Math.max(8, Math.min(256, Math.ceil(h * 2)));
    if (!scratchFlashCanvas) {
      scratchFlashCanvas = document.createElement('canvas');
    }
    if (scratchFlashCanvas.width !== cw || scratchFlashCanvas.height !== ch) {
      scratchFlashCanvas.width = cw;
      scratchFlashCanvas.height = ch;
    }
    const fctx = scratchFlashCanvas.getContext('2d');
    if (!fctx) return;

    fctx.clearRect(0, 0, cw, ch);
    fctx.imageSmoothingEnabled = true;
    fctx.imageSmoothingQuality = 'high';
    fctx.globalCompositeOperation = 'source-over';
    fctx.drawImage(drawable, sx, sy, sw, sh, 0, 0, cw, ch);
    fctx.globalCompositeOperation = 'source-atop';
    fctx.fillStyle = '#ffffff';
    fctx.fillRect(0, 0, cw, ch);
    fctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.globalAlpha *= clamp(alpha, 0, 0.78);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(scratchFlashCanvas, 0, 0, cw, ch, -w / 2, -h, w, h);
    ctx.restore();
  } catch {
    // Reset scratch canvas & gracefully no-op if canvas is cross-origin tainted
    scratchFlashCanvas = null;
  }
}

/**
 * Draws a clean tinted translucent silhouette for spectral/phase-glide afterimages.
 */
function drawTintedAfterimage(
  ctx: CanvasRenderingContext2D,
  drawable: HTMLCanvasElement | HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  w: number,
  h: number,
  tintColor: string,
  alpha: number,
): void {
  if (typeof document === 'undefined' || alpha <= 0.02) return;
  try {
    const cw = Math.max(8, Math.min(160, Math.ceil(w * 1.5)));
    const ch = Math.max(8, Math.min(160, Math.ceil(h * 1.5)));
    if (!scratchTintCanvas) {
      scratchTintCanvas = document.createElement('canvas');
    }
    if (scratchTintCanvas.width !== cw || scratchTintCanvas.height !== ch) {
      scratchTintCanvas.width = cw;
      scratchTintCanvas.height = ch;
    }
    const tctx = scratchTintCanvas.getContext('2d');
    if (!tctx) return;

    tctx.clearRect(0, 0, cw, ch);
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = 'high';
    tctx.globalCompositeOperation = 'source-over';
    tctx.drawImage(drawable, sx, sy, sw, sh, 0, 0, cw, ch);
    tctx.globalCompositeOperation = 'source-atop';
    tctx.fillStyle = tintColor;
    tctx.globalAlpha = 0.65;
    tctx.fillRect(0, 0, cw, ch);
    tctx.globalAlpha = 1;
    tctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.globalAlpha *= clamp(alpha, 0, 0.5);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(scratchTintCanvas, 0, 0, cw, ch, -w / 2, -h, w, h);
    ctx.restore();
  } catch {
    // Reset scratch canvas & fallback: draw raw translucent sprite cleanly
    scratchTintCanvas = null;
    try {
      ctx.save();
      ctx.globalAlpha *= clamp(alpha * 0.75, 0, 0.35);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(drawable, sx, sy, sw, sh, -w / 2, -h, w, h);
      ctx.restore();
    } catch {
      // Ignore if drawable is temporarily unavailable
    }
  }
}

/**
 * Draws a subtle, tasteful radial elemental aura & tiny glowing spark motes
 * strictly BEHIND and around the outer perimeter of the sprite (never covering
 * faces, eyes, or pixel linework).
 */
function drawBehindSpriteElementalAura(
  ctx: CanvasRenderingContext2D,
  speciesId: number,
  stage: 1 | 2 | 3,
  types: ElementType[],
  w: number,
  h: number,
  elapsed: number,
  isBoss: boolean,
  isFinalBoss: boolean,
  isLegendOrGod: boolean,
  isPseudo: boolean,
  bossPhase: 1 | 2 | 3,
): void {
  const isShiZap = speciesId === 1;
  const isMandateAegis = speciesId === 131;
  const isVeloPrime = speciesId === 102;
  const isArborGenesis = speciesId === 155;
  const isVehicleLine = isVehicleLineSpecies(speciesId);
  const isEldritchCosmic = isEldritchCosmicSpecies(speciesId);
  const primaryColor = isShiZap
    ? '#fde047'
    : isArborGenesis
      ? '#34d399'
      : isEldritchCosmic
        ? '#8b5cf6'
        : isVeloPrime
          ? '#FF2E93'
          : isVehicleLine
            ? '#ec4899'
            : isMandateAegis
              ? '#d4a017'
              : isPseudo
                ? '#34d399'
                : LINE_VISUALS[types[0]]?.color ?? '#22d3ee';
  const secondaryColor = isShiZap
    ? '#38bdf8'
    : isArborGenesis
      ? '#facc15'
      : isEldritchCosmic
        ? '#10b981'
        : isVeloPrime
          ? '#ff77b7'
          : isVehicleLine
            ? '#22d3ee'
            : isMandateAegis
              ? '#ef4444'
              : isPseudo
                ? '#a78bfa'
                : types.length > 1
                  ? LINE_VISUALS[types[1]]?.color ?? '#e879f9'
                  : LINE_VISUALS[types[0]]?.accentColor ?? '#facc15';

  const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.2 + speciesId * 0.9);
  const auraCenterY = -h * 0.5;
  const baseRadius = Math.max(
    14,
    Math.max(w, h) *
      (isFinalBoss
        ? 0.62
        : isBoss
          ? 0.58
          : isLegendOrGod
            ? 0.56
            : isPseudo
              ? 0.53
              : 0.48),
  );

  // Very subtle, low-alpha soft radial glow strictly behind sprite
  const auraAlpha = isFinalBoss
    ? bossPhase >= 3
      ? 0.24 + 0.08 * pulse
      : 0.18 + 0.06 * pulse
    : isBoss
      ? 0.18 + 0.06 * pulse
      : isLegendOrGod
        ? 0.17 + 0.06 * pulse
        : isPseudo
          ? 0.14 + 0.05 * pulse
          : stage === 3
            ? 0.12 + 0.04 * pulse
            : stage === 2
              ? 0.09 + 0.03 * pulse
              : isShiZap
                ? 0.085 + 0.03 * pulse
                : 0.07 + 0.025 * pulse;

  ctx.save();
  const grad = ctx.createRadialGradient(
    0,
    auraCenterY,
    Math.max(1, baseRadius * 0.12),
    0,
    auraCenterY,
    baseRadius,
  );
  if (isShiZap) {
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.45, '#fde047');
    grad.addColorStop(0.75, '#38bdf8');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else if (isEldritchCosmic) {
    grad.addColorStop(0, '#7c3aed');
    grad.addColorStop(0.45, '#a855f7');
    grad.addColorStop(0.76, '#10b981');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else if (isVeloPrime) {
    grad.addColorStop(0, '#ff77b7');
    grad.addColorStop(0.48, '#FF2E93');
    grad.addColorStop(0.8, '#db2777');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else if (isVehicleLine) {
    grad.addColorStop(0, '#f472b6');
    grad.addColorStop(0.48, '#22d3ee');
    grad.addColorStop(0.78, '#ec4899');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else if (isMandateAegis) {
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.42, '#d4a017');
    grad.addColorStop(0.78, '#ef4444');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else if (isLegendOrGod && !isFinalBoss) {
    grad.addColorStop(0, '#fde047');
    grad.addColorStop(0.42, primaryColor);
    grad.addColorStop(0.76, secondaryColor);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    grad.addColorStop(0, primaryColor);
    grad.addColorStop(0.55, secondaryColor);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  }
  ctx.globalAlpha = auraAlpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, auraCenterY, baseRadius, 0, Math.PI * 2);
  ctx.fill();

  // Subtle floor ring / neon chassis underglow for Stage 2/3, vehicle line, Pseudo elites, Legendaries, Gods, and Bosses
  if (stage >= 2 || isVehicleLine || isBoss || isLegendOrGod || isPseudo) {
    if (isVehicleLine) {
      const underRx = Math.max(10, w * 0.46);
      const underRy = Math.max(3.5, Math.min(11, h * 0.14));
      ctx.globalAlpha = (isVeloPrime ? 0.36 : stage === 2 ? 0.28 : 0.2) + 0.12 * pulse;
      ctx.fillStyle = isVeloPrime ? '#FF2E93' : '#ec4899';
      ctx.beginPath();
      ctx.ellipse(0, -1.5, underRx, underRy, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha =
      isBoss || isLegendOrGod
        ? 0.4 + 0.18 * pulse
        : isPseudo
          ? 0.34 + 0.14 * pulse
          : isVehicleLine
            ? (isVeloPrime ? 0.44 : stage === 2 ? 0.32 : 0.24) + 0.14 * pulse
            : 0.24 + 0.12 * pulse;
    ctx.strokeStyle = isMandateAegis
      ? '#d4a017'
      : isLegendOrGod
        ? '#fde047'
        : isEldritchCosmic
          ? '#a855f7'
          : isPseudo
            ? '#34d399'
            : isVeloPrime
              ? '#FF2E93'
              : isVehicleLine
                ? '#22d3ee'
                : primaryColor;
    ctx.lineWidth = isBoss || isLegendOrGod ? 2 : isPseudo || isVeloPrime ? 1.7 : 1.4;
    ctx.beginPath();
    ctx.ellipse(
      0,
      -2,
      Math.max(6, w * 0.46),
      Math.max(2.5, Math.min(12, h * 0.12)),
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  }

  // Tiny crisp glowing spark motes drifting strictly around the OUTER perimeter
  const moteCount = isFinalBoss
    ? 6
    : isBoss || isLegendOrGod || isEldritchCosmic
      ? 5
      : isPseudo
        ? 4
        : isVehicleLine
          ? stage === 3
            ? 4
            : stage === 2
              ? 3
              : 2
          : stage === 3
            ? 3
            : stage === 2 || isShiZap
              ? 2
              : 0;

  if (moteCount > 0) {
    const orbitRx = w * 0.56;
    const orbitRy = h * 0.46;
    for (let i = 0; i < moteCount; i++) {
      const ang = elapsed * (isLegendOrGod ? 1.55 : 1.9) + (i * Math.PI * 2) / moteCount + speciesId;
      const mx = Math.cos(ang) * orbitRx;
      const my = auraCenterY + Math.sin(ang * 1.15) * orbitRy;
      const moteTwinkle = 0.45 + 0.55 * Math.sin(elapsed * 4.8 + i * 2.1);
      const r = isBoss || isLegendOrGod ? 2.2 : isShiZap ? 1.5 : 1.7;

      ctx.globalAlpha = (isShiZap ? 0.58 : 0.65) * moteTwinkle;
      ctx.fillStyle = isShiZap
        ? i % 2 === 0
          ? '#fef08a'
          : '#22d3ee'
        : isEldritchCosmic
          ? i % 3 === 0
            ? '#c084fc'
            : i % 3 === 1
              ? '#34d399'
              : '#2dd4bf'
        : isVeloPrime
          ? i % 3 === 0
            ? '#FF2E93'
            : i % 3 === 1
              ? '#ff77b7'
              : '#facc15'
          : isVehicleLine
            ? i % 3 === 0
              ? '#f472b6'
              : i % 3 === 1
                ? '#22d3ee'
                : '#fde047'
            : isMandateAegis
              ? i % 3 === 0
                ? '#f8fafc'
                : i % 3 === 1
                  ? '#d4a017'
                  : '#ef4444'
              : i % 2 === 0
                ? primaryColor
                : secondaryColor;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.8 * moteTwinkle;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(0.7, r * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Clean, Tear-Free Studio-Grade HD-2D Monster Sprite Renderer for ALL 151/151
 * bespoke PNGMons + Floor 5/10 Mini-Bosses + Floor 15 Final Boss.
 *
 * - ZERO horizontal strip-slicing or jagged staircase tears!
 * - ZERO blocky JS rectangle overlays pasted over monster faces!
 * - Renders trimmed multi-step 2x-halved mipmaps at full retina DPR with
 *   `imageSmoothingEnabled = true; imageSmoothingQuality = 'high'`.
 * - Grounded on a soft radial elliptical contact shadow at bottom-center pivot.
 * - Expressive tear-free per-archetype affine breathing, squash-and-stretch,
 *   parabolic hops/pounces, locomotive chug, spectral figure-8 levitation with
 *   clean phase-glide afterimages, radiant Legendary/God hover, 3-beat attack
 *   lunge, and crisp `source-atop` white silhouette hit-flash.
 */
export function drawArticulatedMonster(
  opts: ArticulatedDrawOptions,
): ArticulatedDrawResult {
  const {
    ctx,
    img,
    speciesId,
    stage,
    types,
    baseFacing,
    facing,
    isBoss,
    isFinalBoss,
    footCenterX,
    footBottomY,
    tileSize,
    footprintSize,
    w,
    h,
    shadowRx,
    shadowRy,
    hitFlash,
    elapsed,
    anim,
    animCtx,
    drawShadow = true,
    drawStageAura = true,
    attackProgress = 0,
    attackDirX = 0,
    attackDirY = 0,
    extraOffsetY = 0,
    spriteSheetState,
    spriteSheetStateTimeSec,
    disableSpriteSheet = false,
  } = opts;

  const sp = getSpecies(speciesId);
  const isLegendOrGod =
    isFinalBoss ||
    sp.rarityCategory === 'Legend' ||
    sp.rarityCategory === 'God' ||
    (speciesId >= 127 && speciesId <= 151);
  const isPseudo = sp.rarityCategory === 'Pseudo';

  const archetype = getMonsterArchetype(speciesId, isFinalBoss);
  const transform = computeMonsterAnimTransform(
    speciesId,
    isFinalBoss,
    elapsed,
    anim,
    animCtx,
  );

  const bossPhase = animCtx?.bossPhase ?? 1;
  const flip = facing !== baseFacing;

  // Expressive 3-beat attack lunge (anticipation pull-back -> strike -> settle)
  const atkBeat = computeAttackBeat(
    attackProgress,
    attackDirX,
    attackDirY,
    tileSize,
  );

  // Subtle majestic hover lift for Legendaries (#127-#148) & Gods (#149-#151);
  // keep #131 Mandate-Aegis grounded in its armored sovereign-knight stance.
  const majesticHoverY =
    isLegendOrGod && !isFinalBoss && speciesId !== 131
      ? -3.5 + Math.sin(elapsed * 2.4 + anim.idleSeed) * 3.0
      : 0;

  // Smooth, tear-free affine offsets & elastic squash/stretch
  const hitShakeX = hitFlash > 0 ? Math.sin(elapsed * 88) * 3.4 : 0;
  const hitRecoilRot = hitFlash > 0 ? Math.sin(elapsed * 66) * 0.075 : 0;

  // Keep glitch jitter subtle & non-destructive (no tearing)
  const safeGlitchX = clamp(transform.glitchOffsetX * 0.45, -2.5, 2.5);

  const effectiveOffsetX = transform.offsetX * 0.7 + atkBeat.dx + safeGlitchX;
  const effectiveOffsetY =
    transform.offsetY * 0.8 + majesticHoverY + atkBeat.dy + extraOffsetY;

  // Crisp vehicular acceleration pitch & forward skew during attack lunges (never bipedal hop!)
  let vehicleAttackSkew = 0;
  let vehicleAttackRot = 0;
  if (archetype === 'VEHICLE' && attackProgress > 0 && attackProgress < 1) {
    const atkSign =
      attackDirX !== 0
        ? Math.sign(attackDirX)
        : facing === 'right'
          ? 1
          : -1;
    if (attackProgress < 0.28) {
      const p = Math.sin((attackProgress / 0.28) * Math.PI);
      vehicleAttackSkew = atkSign * 0.08 * p;
      vehicleAttackRot = -atkSign * 0.055 * p;
    } else if (attackProgress < 0.64) {
      const p = Math.sin(((attackProgress - 0.28) / 0.36) * Math.PI);
      vehicleAttackSkew = -atkSign * 0.14 * p;
      vehicleAttackRot = atkSign * 0.035 * p;
    } else {
      const p = Math.sin(((attackProgress - 0.64) / 0.36) * Math.PI);
      vehicleAttackRot = atkSign * 0.045 * p;
    }
  }

  const globalScaleX = transform.scaleX * atkBeat.scaleX;
  const globalScaleY = transform.scaleY * atkBeat.scaleY;
  const globalRot =
    transform.rotation * 0.65 + vehicleAttackRot + hitRecoilRot;
  const globalSkewX = clamp(
    transform.skewX *
      (archetype === 'VEHICLE'
        ? 0.75
        : archetype === 'ELDRITCH'
          ? 0.74
          : 0.55) +
      vehicleAttackSkew,
    -0.16,
    0.16,
  );

  const anchorX = footCenterX + effectiveOffsetX + hitShakeX;
  const anchorY = footBottomY + effectiveOffsetY;
  const topY = anchorY - h * globalScaleY;
  const leftX = anchorX - (w * globalScaleX) / 2;
  const centerY = anchorY - (h * globalScaleY) / 2;

  // Resolve trimmed multi-step mipmap when HTMLImageElement is loaded
  const imgReady = isDrawableReady(img);
  let mipEntry: TrimmedSpriteMipmap | null = null;
  if (imgReady && img && 'naturalWidth' in img) {
    mipEntry = getTrimmedMipmap(img, sp.spriteAssetId);
  }

  // =========================================================================
  // 1. SOFT RADIAL ELLIPTICAL CONTACT SHADOW (grounded under bottom-center pivot)
  // =========================================================================
  if (drawShadow) {
    const liftRatio = clamp(1 + effectiveOffsetY / Math.max(44, h), 0.55, 1.15);
    const sScale = clamp(transform.shadowScale * liftRatio, 0.52, 1.25);
    const sRx = Math.max(6, shadowRx * sScale);
    const sRy = Math.max(2.5, shadowRy * sScale);
    const shadowX = footCenterX + effectiveOffsetX * 0.45;
    const shadowY = footBottomY;

    ctx.save();
    ctx.translate(shadowX, shadowY);
    ctx.scale(1, sRy / sRx);
    const sGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, sRx);
    const coreAlpha = clamp(0.52 + 0.18 * sScale, 0.42, 0.72);
    sGrad.addColorStop(0, `rgba(5, 10, 20, ${coreAlpha.toFixed(3)})`);
    sGrad.addColorStop(0.65, `rgba(5, 10, 20, ${(coreAlpha * 0.58).toFixed(3)})`);
    sGrad.addColorStop(1, 'rgba(5, 10, 20, 0)');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(0, 0, sRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // 2. CLEAN PHASE-GLIDE AFTERIMAGES (behind sprite during movement)
  // =========================================================================
  if (anim.afterimages.length > 0 && imgReady && img) {
    const footW = footprintSize * tileSize;
    const footH = footprintSize * tileSize;
    const pick = mipEntry
      ? selectBestMipSource(mipEntry, w, h)
      : {
          drawable: img,
          sx: 0,
          sy: 0,
          sw: 'naturalWidth' in img ? img.naturalWidth : img.width,
          sh: 'naturalHeight' in img ? img.naturalHeight : img.height,
        };

    for (const ghost of anim.afterimages) {
      const lifeRatio = Math.max(0, 1 - ghost.life / ghost.maxLife);
      if (lifeRatio <= 0.03) continue;
      const gFootX = ghost.x * tileSize + footW / 2 + ghost.offsetX * 0.6;
      const gFootY =
        ghost.y * tileSize +
        footH * (isFinalBoss ? 0.92 : isBoss ? 0.87 : 0.86) +
        ghost.offsetY * 0.7;
      const gFlip = ghost.facing !== baseFacing;

      ctx.save();
      ctx.translate(gFootX, gFootY);
      if (ghost.rotation !== 0) ctx.rotate(ghost.rotation * 0.55);
      ctx.scale((gFlip ? -1 : 1) * ghost.scaleX, ghost.scaleY);
      drawTintedAfterimage(
        ctx,
        pick.drawable,
        pick.sx,
        pick.sy,
        pick.sw,
        pick.sh,
        w,
        h,
        ghost.color,
        lifeRatio * 0.36,
      );
      ctx.restore();
    }
  }

  // =========================================================================
  // 3. BEHIND-SPRITE SUBTLE ELEMENTAL AURA + PERIMETER SPARK MOTES
  // =========================================================================
  ctx.save();
  ctx.translate(anchorX, anchorY);

  if (drawStageAura) {
    drawBehindSpriteElementalAura(
      ctx,
      speciesId,
      stage,
      types,
      w * globalScaleX,
      h * globalScaleY,
      elapsed,
      isBoss,
      isFinalBoss,
      isLegendOrGod,
      isPseudo,
      bossPhase,
    );
  }

  // =========================================================================
  // 4. SPRITE-SHEET ANIMATION PATH (FOR REGISTERED MULTI-STATE SPECIES)
  //    Falls back seamlessly to the HD-2D procedural path below if unregistered
  //    or while the static source image is still downloading.
  // =========================================================================
  if (
    imgReady &&
    img &&
    !disableSpriteSheet &&
    hasSpeciesSpriteSheet(speciesId)
  ) {
    const sheetSpec = getSpeciesSpriteSheetSpec(speciesId);
    let resolvedState: SpriteSheetAnimState;
    let resolvedTimeSec: number;

    if (spriteSheetState) {
      resolvedState = spriteSheetState;
      resolvedTimeSec =
        spriteSheetStateTimeSec !== undefined ? spriteSheetStateTimeSec : elapsed;
    } else if (hitFlash > 0) {
      resolvedState = 'hurt';
      const hurtCfg = sheetSpec?.states.hurt;
      const hurtDur = hurtCfg ? hurtCfg.frames / Math.max(1, hurtCfg.fps) : 4 / 12;
      resolvedTimeSec = (Math.max(0, 0.24 - hitFlash) / 0.24) * hurtDur;
    } else if (attackProgress > 0 && attackProgress < 1) {
      resolvedState = 'attack';
      const atkCfg = sheetSpec?.states.attack;
      const atkDur = atkCfg ? atkCfg.frames / Math.max(1, atkCfg.fps) : 6 / 14;
      resolvedTimeSec = attackProgress * atkDur;
    } else if (anim.moveProgress < 1) {
      resolvedState = 'move';
      const mvCfg = sheetSpec?.states.move;
      const mvDur = mvCfg ? mvCfg.frames / Math.max(1, mvCfg.fps) : 6 / 10;
      resolvedTimeSec = anim.moveProgress * mvDur;
    } else {
      resolvedState = 'idle';
      resolvedTimeSec = elapsed + anim.idleSeed;
    }

    // Compensate outer affine hover/squash so the baked stepped sprite-sheet frames
    // stay crisp and grounded without double-squishing, while preserving directional
    // attack lunge nudge & tap-to-hop offset!
    const sheetAnchorX = footCenterX + atkBeat.dx * 0.45;
    const sheetAnchorY = footBottomY + atkBeat.dy * 0.45 + extraOffsetY;
    const drewSheet = drawSpeciesSpriteSheetFrame(
      ctx,
      speciesId,
      resolvedState,
      resolvedTimeSec,
      sheetAnchorX - anchorX - w / 2,
      sheetAnchorY - anchorY - h,
      w,
      h,
      facing === 'left',
      {
        sourceImage: img,
        baseFacing,
        alpha: transform.alpha,
        pixelCrisp: true,
      },
    );

    if (drewSheet) {
      ctx.restore();
      return {
        topY: sheetAnchorY - h,
        leftX: sheetAnchorX - w / 2,
        centerX: sheetAnchorX,
        centerY: sheetAnchorY - h / 2,
      };
    }
  }

  // =========================================================================
  // 5. TEAR-FREE FULL-SPRITE RENDER AT HIGH QUALITY RETINA SMOOTHING (FALLBACK)
  // =========================================================================
  const prevSmooth = ctx.imageSmoothingEnabled;
  const prevQuality = ctx.imageSmoothingQuality;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.globalAlpha *= transform.alpha;
  if (globalRot !== 0) ctx.rotate(globalRot);
  if (globalSkewX !== 0) {
    ctx.transform(1, 0, globalSkewX, 1, 0, 0);
  }
  ctx.scale((flip ? -1 : 1) * globalScaleX, globalScaleY);

  if (!imgReady || !img) {
    // Clean minimal pulsing cyan loading silhouette while PNG fetches
    drawLoadingDataPlaceholder(ctx, w, h, elapsed);
  } else {
    const pick = mipEntry
      ? selectBestMipSource(mipEntry, w, h)
      : {
          drawable: img,
          sx: 0,
          sy: 0,
          sw: 'naturalWidth' in img ? img.naturalWidth : img.width,
          sh: 'naturalHeight' in img ? img.naturalHeight : img.height,
        };

    // Crisp high-quality sprite draw without expensive per-frame GPU shadowBlur stalls
    // (separation is already provided cleanly by the radial contact shadow & behind-sprite aura).
    try {
      ctx.drawImage(
        pick.drawable,
        pick.sx,
        pick.sy,
        pick.sw,
        pick.sh,
        -w / 2,
        -h,
        w,
        h,
      );
    } catch {
      // Fallback cleanly to drawing the raw HTMLImageElement with high-quality smoothing
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, -w / 2, -h, w, h);
    }

    // Crisp offscreen `source-atop` white silhouette hit-flash (zero ugly boxes!)
    if (hitFlash > 0) {
      drawCrispSilhouetteHitFlash(
        ctx,
        pick.drawable,
        pick.sx,
        pick.sy,
        pick.sw,
        pick.sh,
        w,
        h,
        (hitFlash / 0.2) * 0.72,
      );
    }
  }

  ctx.imageSmoothingEnabled = prevSmooth;
  ctx.imageSmoothingQuality = prevQuality;
  ctx.restore();

  return {topY, leftX, centerX: anchorX, centerY};
}
