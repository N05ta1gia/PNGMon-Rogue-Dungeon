// tslint:disable
/* eslint-disable */
import {
  FINAL_BOSS_SPECIES_ID,
  getSpecies,
  LINE_VISUALS,
  MONSTER_ROSTER,
} from '../../gameData';
import {getTrimmedMipmap} from './spriteCache';

/**
 * Universal Multi-State Sprite-Sheet Animation Engine
 * for PNGMon Rogue Dungeon.
 *
 * Covers ALL 155/155 PNGMons (#1-#155, plus Final Boss ID 999) with lazy,
 * on-demand 4-state (`IDLE` 6f, `MOVE` 6f, `ATTACK` 6f, `HURT` 4f) 6x4
 * pixel-art sprite-sheet atlases baked directly from each species' trimmed
 * static PNG source and tailored across 10 anatomical locomotion archetypes:
 *
 *   1. `cephalopod`       (#4 Squiddybyte-S bespoke + #5, #6, #53, #125)
 *   2. `serpent`          (#10, #28-#30, #43-#44, #52, #122, #145)
 *   3. `aquatic`          (#25-#27, #40-#42, #80-#81, #88-#90, #96, #117-#118)
 *   4. `wheeled`          (#31-#33, #100-#102, #146)
 *   5. `winged_insect`    (#19-#21, #73, #99, #105-#108)
 *   6. `quadruped_hopper` (#1-#3, #22-#24, #34-#35, #45, #47-#51, #63-#68, #79, #82-#87, #123, #142, #148, #152)
 *   7. `biped_warrior`    (#9, #13-#17, #36, #59-#62, #69-#72, #74-#77, #94-#95, #103-#104, #109-#110, #114-#116, #124, #138-#141, #143-#144, #147, #153-#154)
 *   8. `spectral_glitch`  (#11, #18, #37-#39, #54, #56-#58, #78, #93, #97-#98, #111-#113, #119-#120, #126)
 *   9. `flora_crystal`    (#7-#8, #12, #46, #55, #91-#92, #155)
 *  10. `divine_radiance`  (#121, #127-#137, #149-#151)
 *
 * Memory Safety: Uses a bounded LRU canvas cache (`MAX_CACHED_SHEETS = 48`) that
 * lazily bakes only visible monsters and releases evicted offscreen canvases
 * (`width = 0; height = 0`) so RAM stays compact on mobile & low-end devices.
 */

export type SpriteSheetAnimState = 'idle' | 'move' | 'attack' | 'hurt';

export const SPRITE_SHEET_ANIM_STATES: readonly SpriteSheetAnimState[] = [
  'idle',
  'move',
  'attack',
  'hurt',
];

export type SpriteSheetArchetype =
  | 'cephalopod'
  | 'serpent'
  | 'aquatic'
  | 'wheeled'
  | 'winged_insect'
  | 'quadruped_hopper'
  | 'biped_warrior'
  | 'spectral_glitch'
  | 'flora_crystal'
  | 'divine_radiance';

export const SPRITE_SHEET_ARCHETYPE_LABELS: Record<
  SpriteSheetArchetype,
  string
> = {
  cephalopod: 'CEPHALOPOD',
  serpent: 'SERPENT',
  aquatic: 'AQUATIC',
  wheeled: 'WHEELED',
  winged_insect: 'WINGED',
  quadruped_hopper: 'QUADRUPED',
  biped_warrior: 'WARRIOR',
  spectral_glitch: 'SPECTRAL',
  flora_crystal: 'FLORA',
  divine_radiance: 'DIVINE',
};

export const MAX_CACHED_SHEETS = 48;
export const SQUIDDYBYTE_SPECIES_ID = 4;

export interface SpriteSheetStateConfig {
  /** Zero-based row index inside the sprite sheet atlas */
  row: number;
  /** Number of sequential frames on this row */
  frames: number;
  /** Stepped animation playback rate in frames per second */
  fps: number;
  /** Whether the animation loops continuously (`true`) or clamps on its final frame (`false`) */
  loop: boolean;
  /** Normalized vertical foot/ground anchor inside each cell (`0..1`, e.g. `0.86`) */
  anchorY: number;
}

export interface SpriteSheetAtlas {
  speciesId: number;
  archetype: SpriteSheetArchetype;
  sourceImage: HTMLImageElement | HTMLCanvasElement;
  canvas: HTMLCanvasElement | HTMLImageElement;
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  /** Embedded neutral sprite dimensions inside each cell (for exact box alignment) */
  spriteDrawW: number;
  spriteDrawH: number;
  spriteAspectRatio: number;
  states: Record<SpriteSheetAnimState, SpriteSheetStateConfig>;
  pixelArt: boolean;
  isBaked: boolean;
}

export interface SpriteSheetSpec {
  speciesId: number;
  archetype: SpriteSheetArchetype;
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  pixelArt?: boolean;
  /** Optional external pre-baked sprite sheet image path */
  externalImageUrl?: string;
  /** Optional neutral sprite occupancy ratio inside external sheets (defaults to 1.0) */
  externalOccupancyW?: number;
  externalOccupancyH?: number;
  states: Record<SpriteSheetAnimState, SpriteSheetStateConfig>;
  /** Optional runtime baker keyed off the species' static PNG source */
  bake?: (
    source: HTMLImageElement | HTMLCanvasElement,
    spec: SpriteSheetSpec,
  ) => SpriteSheetAtlas | null;
}

export interface DrawSpeciesSpriteSheetOptions {
  /** Optional loaded static PNG source (required for runtime-baked atlases) */
  sourceImage?: HTMLImageElement | HTMLCanvasElement | null;
  /** Natural horizontal orientation of the art asset (default `'right'`) */
  baseFacing?: 'left' | 'right';
  /** Multiplicative opacity (`0..1`) */
  alpha?: number;
  /** Enforce pixel-crisp `imageSmoothingEnabled = false` (default from atlas.pixelArt) */
  pixelCrisp?: boolean;
  /** Optional extra translation offsets in destination space */
  offsetX?: number;
  offsetY?: number;
  /** Optional extra scale multipliers */
  scaleX?: number;
  scaleY?: number;
  /** Optional extra rotation in radians */
  rotation?: number;
}

export interface SpriteSheetFrameSample {
  col: number;
  row: number;
  frameIndex: number;
  totalFrames: number;
  cfg: SpriteSheetStateConfig;
}

// ============================================================================
// EXPLICIT 151/151 SPECIES-TO-ARCHETYPE REGISTRY
// ============================================================================

const ARCHETYPE_SPECIES_LISTS: Record<SpriteSheetArchetype, readonly number[]> =
  {
    cephalopod: [4, 5, 6, 53, 125],
    serpent: [10, 28, 29, 30, 43, 44, 52, 122, 145],
    aquatic: [25, 26, 27, 40, 41, 42, 80, 81, 88, 89, 90, 96, 117, 118],
    wheeled: [31, 32, 33, 100, 101, 102, 146],
    winged_insect: [19, 20, 21, 73, 99, 105, 106, 107, 108],
    quadruped_hopper: [
      1, 2, 3, 22, 23, 24, 34, 35, 45, 47, 48, 49, 50, 51, 63, 64, 65, 66, 67,
      68, 79, 82, 83, 84, 85, 86, 87, 123, 142, 148, 152,
    ],
    biped_warrior: [
      9, 13, 14, 15, 16, 17, 36, 59, 60, 61, 62, 69, 70, 71, 72, 74, 75, 76, 77,
      94, 95, 103, 104, 109, 110, 114, 115, 116, 124, 138, 139, 140, 141, 143,
      144, 147, 153, 154,
    ],
    spectral_glitch: [
      11, 18, 37, 38, 39, 54, 56, 57, 58, 78, 93, 97, 98, 111, 112, 113, 119,
      120, 126,
    ],
    flora_crystal: [7, 8, 12, 46, 55, 91, 92, 155],
    divine_radiance: [
      121, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 149, 150, 151,
      FINAL_BOSS_SPECIES_ID,
    ],
  };

const SPECIES_TO_ARCHETYPE = new Map<number, SpriteSheetArchetype>();
for (const [archetype, ids] of Object.entries(ARCHETYPE_SPECIES_LISTS) as Array<
  [SpriteSheetArchetype, readonly number[]]
>) {
  for (const id of ids) {
    SPECIES_TO_ARCHETYPE.set(id, archetype);
  }
}

export function getSpeciesSpriteSheetArchetype(
  speciesId: number,
): SpriteSheetArchetype {
  return SPECIES_TO_ARCHETYPE.get(speciesId) ?? 'biped_warrior';
}

export function getSpeciesSpriteSheetLabel(speciesId: number): string {
  const arch = getSpeciesSpriteSheetArchetype(speciesId);
  return `SHEET // ${SPRITE_SHEET_ARCHETYPE_LABELS[arch]}`;
}

// ============================================================================
// REGISTRY & BOUNDED LRU ATLAS CACHE (MAX_CACHED_SHEETS = 48)
// ============================================================================

const speciesSpriteSheetSpecs = new Map<number, SpriteSheetSpec>();
const atlasCache = new Map<number, SpriteSheetAtlas>();
const externalSheetImages = new Map<string, HTMLImageElement>();

let sharedScratchCanvas: HTMLCanvasElement | null = null;
let sharedTintCanvas: HTMLCanvasElement | null = null;

function getSharedScratchCanvas(
  w: number,
  h: number,
  which: 'body' | 'tint',
): HTMLCanvasElement {
  let c = which === 'body' ? sharedScratchCanvas : sharedTintCanvas;
  if (!c) {
    c = document.createElement('canvas');
    if (which === 'body') sharedScratchCanvas = c;
    else sharedTintCanvas = c;
  }
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  return c;
}

function disposeAtlasCanvas(atlas: SpriteSheetAtlas | undefined): void {
  if (!atlas || !atlas.isBaked) return;
  if (
    typeof HTMLCanvasElement !== 'undefined' &&
    atlas.canvas instanceof HTMLCanvasElement
  ) {
    atlas.canvas.width = 0;
    atlas.canvas.height = 0;
  }
}

function touchAtlasLru(speciesId: number, atlas: SpriteSheetAtlas): void {
  atlasCache.delete(speciesId);
  atlasCache.set(speciesId, atlas);
}

function storeAtlasLru(speciesId: number, atlas: SpriteSheetAtlas): void {
  const existing = atlasCache.get(speciesId);
  if (existing && existing.canvas !== atlas.canvas) {
    disposeAtlasCanvas(existing);
  }
  atlasCache.delete(speciesId);

  while (atlasCache.size >= MAX_CACHED_SHEETS) {
    const oldestKey = atlasCache.keys().next().value;
    if (oldestKey === undefined) break;
    const evicted = atlasCache.get(oldestKey);
    disposeAtlasCanvas(evicted);
    atlasCache.delete(oldestKey);
  }

  atlasCache.set(speciesId, atlas);
}

export function getCachedSpriteSheetCount(): number {
  return atlasCache.size;
}

export function evictAllSpriteSheetAtlases(): void {
  for (const atlas of atlasCache.values()) {
    disposeAtlasCanvas(atlas);
  }
  atlasCache.clear();
}

function isDrawableReady(
  img: HTMLImageElement | HTMLCanvasElement | null | undefined,
): img is HTMLImageElement | HTMLCanvasElement {
  if (!img) return false;
  if ('naturalWidth' in img) {
    return Boolean(
      img.complete && img.naturalWidth > 0 && img.naturalHeight > 0,
    );
  }
  return img.width > 0 && img.height > 0;
}

/**
 * Registers a sprite-sheet specification (external image or runtime-baked)
 * for any PNGMon `speciesId`.
 */
export function registerSpeciesSpriteSheet(spec: SpriteSheetSpec): void {
  speciesSpriteSheetSpecs.set(spec.speciesId, spec);
  const prev = atlasCache.get(spec.speciesId);
  if (prev) {
    disposeAtlasCanvas(prev);
    atlasCache.delete(spec.speciesId);
  }
}

/**
 * Returns `true` if `speciesId` has a registered multi-state sprite-sheet animation.
 * True for all 151/151 PNGMons (#1..#151) plus Final Boss ID 999.
 */
export function hasSpeciesSpriteSheet(speciesId: number): boolean {
  return speciesSpriteSheetSpecs.has(speciesId);
}

/**
 * Returns the registered sprite-sheet specification for `speciesId`, if any.
 */
export function getSpeciesSpriteSheetSpec(
  speciesId: number,
): SpriteSheetSpec | undefined {
  return speciesSpriteSheetSpecs.get(speciesId);
}

/**
 * Computes the exact stepped frame `(col, row)` for a registered species/state
 * at `stateTimeSec`.
 */
export function getSpeciesSpriteSheetFrameIndex(
  speciesId: number,
  state: SpriteSheetAnimState,
  stateTimeSec: number,
): SpriteSheetFrameSample | null {
  const spec = speciesSpriteSheetSpecs.get(speciesId);
  if (!spec) return null;
  const cfg = spec.states[state] ?? spec.states.idle;
  const totalFrames = Math.max(1, cfg.frames);
  const safeTime = Number.isFinite(stateTimeSec) ? Math.max(0, stateTimeSec) : 0;
  const rawFrame = Math.floor(safeTime * cfg.fps);
  const frameIndex = cfg.loop
    ? ((rawFrame % totalFrames) + totalFrames) % totalFrames
    : Math.min(totalFrames - 1, rawFrame);
  return {
    col: frameIndex,
    row: cfg.row,
    frameIndex,
    totalFrames,
    cfg,
  };
}

/**
 * Lazily retrieves (or bakes on demand) the LRU-cached `SpriteSheetAtlas` for `speciesId`.
 */
export function getSpeciesSpriteSheetAtlas(
  speciesId: number,
  sourceImage?: HTMLImageElement | HTMLCanvasElement | null,
): SpriteSheetAtlas | null {
  const spec = speciesSpriteSheetSpecs.get(speciesId);
  if (!spec) return null;

  // 1. External image sprite-sheet path (lazy Image load + LRU cache)
  if (spec.externalImageUrl) {
    const cached = atlasCache.get(speciesId);
    if (cached && !cached.isBaked) {
      touchAtlasLru(speciesId, cached);
      return cached;
    }
    if (typeof window === 'undefined') return null;
    let extImg = externalSheetImages.get(spec.externalImageUrl);
    if (!extImg) {
      extImg = new Image();
      extImg.src = spec.externalImageUrl;
      externalSheetImages.set(spec.externalImageUrl, extImg);
    }
    if (!isDrawableReady(extImg)) {
      return null;
    }
    const cellW = Math.max(
      1,
      spec.cellW || Math.floor(extImg.naturalWidth / spec.cols),
    );
    const cellH = Math.max(
      1,
      spec.cellH || Math.floor(extImg.naturalHeight / spec.rows),
    );
    const spriteDrawW = cellW * (spec.externalOccupancyW ?? 1);
    const spriteDrawH = cellH * (spec.externalOccupancyH ?? 1);
    const atlas: SpriteSheetAtlas = {
      speciesId,
      archetype: spec.archetype,
      sourceImage: extImg,
      canvas: extImg,
      cols: spec.cols,
      rows: spec.rows,
      cellW,
      cellH,
      spriteDrawW,
      spriteDrawH,
      spriteAspectRatio: spriteDrawW / Math.max(1, spriteDrawH),
      states: spec.states,
      pixelArt: spec.pixelArt ?? true,
      isBaked: false,
    };
    storeAtlasLru(speciesId, atlas);
    return atlas;
  }

  // 2. Runtime-baked offscreen pixel-art atlas keyed by speciesId (bounded LRU)
  const cached = atlasCache.get(speciesId);
  if (cached) {
    if (!sourceImage || cached.sourceImage === sourceImage) {
      touchAtlasLru(speciesId, cached);
      return cached;
    }
  }

  if (!spec.bake || !isDrawableReady(sourceImage)) {
    return cached ?? null;
  }

  const baked = spec.bake(sourceImage, spec);
  if (baked) {
    storeAtlasLru(speciesId, baked);
  }
  return baked;
}

/**
 * Draws the exact stepped `(col, row)` sprite-sheet frame for `speciesId` into
 * the destination box `(destX, destY, destW, destH)` with pixel-crisp rendering
 * and safe horizontal flip (`scale(-1, 1)` when facing opposes `baseFacing`).
 */
export function drawSpeciesSpriteSheetFrame(
  ctx: CanvasRenderingContext2D,
  speciesId: number,
  state: SpriteSheetAnimState,
  stateTimeSec: number,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
  facingLeft: boolean,
  options?: DrawSpeciesSpriteSheetOptions,
): boolean {
  if (
    !Number.isFinite(destW) ||
    !Number.isFinite(destH) ||
    destW <= 0 ||
    destH <= 0
  ) {
    return false;
  }

  const atlas = getSpeciesSpriteSheetAtlas(speciesId, options?.sourceImage);
  if (!atlas) return false;

  const sample = getSpeciesSpriteSheetFrameIndex(speciesId, state, stateTimeSec);
  if (!sample) return false;

  const sx = sample.col * atlas.cellW;
  const sy = sample.row * atlas.cellH;
  const sw = atlas.cellW;
  const sh = atlas.cellH;

  const scaleFactorX = destW / Math.max(1, atlas.spriteDrawW);
  const scaleFactorY = destH / Math.max(1, atlas.spriteDrawH);
  const cellDestW = atlas.cellW * scaleFactorX;
  const cellDestH = atlas.cellH * scaleFactorY;

  const anchorX = destX + destW * 0.5 + (options?.offsetX ?? 0);
  const anchorY = destY + destH + (options?.offsetY ?? 0);
  const baseFacing = options?.baseFacing ?? 'right';
  const shouldFlip = baseFacing === 'right' ? facingLeft : !facingLeft;

  const extraScaleX = options?.scaleX ?? 1;
  const extraScaleY = options?.scaleY ?? 1;
  const extraRot = options?.rotation ?? 0;
  const pixelCrisp = options?.pixelCrisp ?? atlas.pixelArt;

  ctx.save();
  if (typeof options?.alpha === 'number' && Number.isFinite(options.alpha)) {
    ctx.globalAlpha *= Math.max(0, Math.min(1, options.alpha));
  }

  ctx.translate(Math.round(anchorX), Math.round(anchorY));
  if (extraRot !== 0) {
    ctx.rotate(extraRot);
  }
  ctx.scale((shouldFlip ? -1 : 1) * extraScaleX, extraScaleY);

  const prevSmooth = ctx.imageSmoothingEnabled;
  const prevQuality = ctx.imageSmoothingQuality;
  if (pixelCrisp) {
    ctx.imageSmoothingEnabled = false;
  } else {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }

  const drawLeft = Math.round(-cellDestW * 0.5);
  const drawTop = Math.round(-cellDestH * sample.cfg.anchorY);

  try {
    ctx.drawImage(
      atlas.canvas,
      sx,
      sy,
      sw,
      sh,
      drawLeft,
      drawTop,
      Math.round(cellDestW),
      Math.round(cellDestH),
    );
  } catch {
    ctx.imageSmoothingEnabled = prevSmooth;
    ctx.imageSmoothingQuality = prevQuality;
    ctx.restore();
    return false;
  }

  ctx.imageSmoothingEnabled = prevSmooth;
  ctx.imageSmoothingQuality = prevQuality;
  ctx.restore();
  return true;
}

// ============================================================================
// SHARED ELEMENTAL PALETTE & CLEAN TRIMMED BASE BUFFER HELPERS
// ============================================================================

interface SpeciesAccentPalette {
  primary: string;
  secondary: string;
  highlight: string;
  isViral: boolean;
  isOrigin: boolean;
  isVehicleNeon: boolean;
  isEldritch: boolean;
}

function getSpeciesAccentPalette(speciesId: number): SpeciesAccentPalette {
  const sp = getSpecies(speciesId);
  const t0 = sp.types[0];
  const t1 = sp.types[1];
  const isViral = t0 === 'VIR' || (speciesId >= 127 && speciesId <= 137) || speciesId === 150;
  const isOrigin = t0 === 'ORI' || speciesId === 121 || speciesId === 149 || speciesId === 151;
  const isVehicleNeon = speciesId >= 100 && speciesId <= 102;
  const isEldritch = speciesId === 125;

  let primary = LINE_VISUALS[t0]?.color ?? '#22d3ee';
  let secondary = t1
    ? (LINE_VISUALS[t1]?.color ?? LINE_VISUALS[t0]?.accentColor ?? '#e879f9')
    : (LINE_VISUALS[t0]?.accentColor ?? '#facc15');
  let highlight = '#ecfeff';

  if (speciesId === 152) {
    primary = '#a3e635';
    secondary = '#22d3ee';
    highlight = '#ecfeff';
  } else if (speciesId === 153) {
    primary = '#4ade80';
    secondary = '#22d3ee';
    highlight = '#dcfce7';
  } else if (speciesId === 154) {
    primary = '#10b981';
    secondary = '#38bdf8';
    highlight = '#a7f3d0';
  } else if (speciesId === 155) {
    primary = '#34d399';
    secondary = '#facc15';
    highlight = '#fef9c3';
  } else if (isVehicleNeon) {
    primary = '#FF2E93';
    secondary = speciesId === 102 ? '#fde047' : '#22d3ee';
    highlight = '#fff1f2';
  } else if (isEldritch) {
    primary = '#a855f7';
    secondary = '#10b981';
    highlight = '#f3e8ff';
  } else if (speciesId === 151) {
    primary = '#facc15';
    secondary = '#f43f5e';
    highlight = '#22d3ee';
  } else if (isViral && !isOrigin) {
    primary = '#f43f5e';
    secondary = '#e879f9';
    highlight = '#ffe4e6';
  } else if (isOrigin) {
    primary = '#facc15';
    secondary = '#22d3ee';
    highlight = '#fef9c3';
  } else if (t0 === 'HEA') {
    highlight = '#fef08a';
  } else if (t0 === 'VOL') {
    highlight = '#fefce8';
  } else if (t0 === 'BIO') {
    highlight = '#ecfccb';
  }

  return {
    primary,
    secondary,
    highlight,
    isViral,
    isOrigin,
    isVehicleNeon,
    isEldritch,
  };
}

/**
 * Downscales any species' exact trimmed opaque bounds onto a crisp pixel-aligned
 * neutral buffer using a 2-step halving pass so every dark outline and eye detail
 * stays sharp inside its 128×128 sprite-sheet cell.
 */
function buildCleanSpeciesBaseBuffer(
  source: HTMLImageElement | HTMLCanvasElement,
  assetKey: string,
  maxBaseW: number,
  maxBaseH: number,
): {canvas: HTMLCanvasElement; w: number; h: number} | null {
  if (typeof document === 'undefined') return null;

  let sx = 0;
  let sy = 0;
  let sw = 'naturalWidth' in source ? source.naturalWidth : source.width;
  let sh = 'naturalHeight' in source ? source.naturalHeight : source.height;
  let srcDrawable: HTMLImageElement | HTMLCanvasElement = source;

  if ('naturalWidth' in source) {
    const mip = getTrimmedMipmap(source, assetKey);
    if (mip) {
      if (mip.mip256) {
        srcDrawable = mip.mip256;
        sx = 0;
        sy = 0;
        sw = mip.mip256.width;
        sh = mip.mip256.height;
      } else {
        sx = mip.cropX;
        sy = mip.cropY;
        sw = mip.cropW;
        sh = mip.cropH;
      }
    }
  }

  if (sw <= 0 || sh <= 0) return null;
  const aspect = sw / sh;
  let targetW: number;
  let targetH: number;
  if (aspect >= maxBaseW / maxBaseH) {
    targetW = Math.round(maxBaseW);
    targetH = Math.max(16, Math.round(maxBaseW / aspect));
  } else {
    targetH = Math.round(maxBaseH);
    targetW = Math.max(16, Math.round(maxBaseH * aspect));
  }

  let cur: HTMLImageElement | HTMLCanvasElement = srcDrawable;
  let curSx = sx;
  let curSy = sy;
  let curSw = sw;
  let curSh = sh;
  let tempMidCanvas: HTMLCanvasElement | null = null;
  if (curSw > targetW * 2.2 || curSh > targetH * 2.2) {
    const midW = Math.max(targetW, Math.round(curSw * 0.5));
    const midH = Math.max(targetH, Math.round(curSh * 0.5));
    tempMidCanvas = document.createElement('canvas');
    tempMidCanvas.width = midW;
    tempMidCanvas.height = midH;
    const mctx = tempMidCanvas.getContext('2d');
    if (mctx) {
      mctx.imageSmoothingEnabled = true;
      mctx.imageSmoothingQuality = 'high';
      mctx.drawImage(cur, curSx, curSy, curSw, curSh, 0, 0, midW, midH);
      cur = tempMidCanvas;
      curSx = 0;
      curSy = 0;
      curSw = midW;
      curSh = midH;
    }
  }

  const out = document.createElement('canvas');
  out.width = targetW;
  out.height = targetH;
  const octx = out.getContext('2d');
  if (!octx) {
    if (tempMidCanvas) {
      tempMidCanvas.width = 0;
      tempMidCanvas.height = 0;
    }
    return null;
  }
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(cur, curSx, curSy, curSw, curSh, 0, 0, targetW, targetH);

  if (tempMidCanvas) {
    tempMidCanvas.width = 0;
    tempMidCanvas.height = 0;
  }
  return {canvas: out, w: targetW, h: targetH};
}

/**
 * Helper: renders a tinted silhouette copy of `srcCanvas` onto `destCtx` for
 * retro RGB chromatic pixel-jitter echoes or spectral trails.
 */
function drawTintedCellEcho(
  destCtx: CanvasRenderingContext2D,
  srcCanvas: HTMLCanvasElement,
  tintScratch: HTMLCanvasElement,
  destX: number,
  destY: number,
  color: string,
  alpha: number,
): void {
  const tctx = tintScratch.getContext('2d');
  if (!tctx) return;
  const w = tintScratch.width;
  const h = tintScratch.height;
  tctx.clearRect(0, 0, w, h);
  tctx.imageSmoothingEnabled = false;
  tctx.globalCompositeOperation = 'source-over';
  tctx.drawImage(srcCanvas, 0, 0);
  tctx.globalCompositeOperation = 'source-atop';
  tctx.fillStyle = color;
  tctx.fillRect(0, 0, w, h);
  tctx.globalCompositeOperation = 'source-over';

  destCtx.save();
  destCtx.globalAlpha = alpha;
  destCtx.imageSmoothingEnabled = false;
  destCtx.drawImage(tintScratch, destX, destY);
  destCtx.restore();
}

// ============================================================================
// SIGNATURE #4 SQUIDDYBYTE-S (AND CEPHALOPOD FAMILY) PIXEL SHEET BAKER
// ============================================================================

interface SquidBodyFrameParams {
  shiftX: number;
  shiftY: number;
  tilt: number;
  mantleScaleX: number;
  mantleScaleY: number;
  mantleShiftY: number;
  tentacleWaveAmp: number;
  tentacleWavePhase: number;
  tentacleSweepX: number;
  tentacleSpreadX: number;
  chromatophoreIndex: number;
  chromatophoreAlpha: number;
  chargeGlowAlpha?: number;
  hitFlashAlpha?: number;
  chromaticJitterPx?: number;
}

function renderCephalopodBodyIntoScratch(
  scratch: HTMLCanvasElement,
  base: {canvas: HTMLCanvasElement; w: number; h: number},
  anchorY: number,
  params: SquidBodyFrameParams,
  palette: SpeciesAccentPalette,
): void {
  const sctx = scratch.getContext('2d');
  if (!sctx) return;
  const cellW = scratch.width;
  const cellH = scratch.height;
  sctx.clearRect(0, 0, cellW, cellH);

  const cx = Math.round(cellW * 0.5 + params.shiftX);
  const bottomY = Math.round(cellH * anchorY + params.shiftY);
  const splitSrcY = Math.round(base.h * 0.65);
  const tentacleSrcH = Math.max(4, base.h - splitSrcY);

  sctx.save();
  sctx.translate(cx, bottomY);
  if (params.tilt !== 0) {
    sctx.rotate(params.tilt);
  }
  sctx.imageSmoothingEnabled = false;

  // 1. UPPER MANTLE + HEAD + EYE (solid tear-free block with stepped breathing)
  const mantleW = Math.round(base.w * params.mantleScaleX);
  const mantleH = Math.round(splitSrcY * params.mantleScaleY);
  const bodyTopY = Math.round(-base.h + params.mantleShiftY);
  const upperDrawH = mantleH + 1;
  sctx.drawImage(
    base.canvas,
    0,
    0,
    base.w,
    splitSrcY,
    Math.round(-mantleW * 0.5),
    bodyTopY,
    mantleW,
    upperDrawH,
  );

  // 2. LOWER ~35% TENTACLE ZONE (crisp 2px stepped horizontal pixel-row wave undulation)
  const seamY = bodyTopY + mantleH;
  const destTentacleH = Math.max(
    4,
    Math.round(tentacleSrcH * (0.55 + 0.45 * params.mantleScaleY)),
  );
  const stripStep = 2;
  for (let dy = 0; dy < destTentacleH; dy += stripStep) {
    const bandH = Math.min(stripStep, destTentacleH - dy);
    const t0 = dy / Math.max(1, destTentacleH);
    const t1 = (dy + bandH) / Math.max(1, destTentacleH);
    const srcY0 = splitSrcY + Math.floor(t0 * tentacleSrcH);
    const srcY1 = Math.min(
      base.h,
      Math.max(srcY0 + 1, splitSrcY + Math.ceil(t1 * tentacleSrcH)),
    );
    const srcSliceH = Math.max(1, srcY1 - srcY0);

    const tipWeight = Math.pow(t0, 1.15);
    const waveOffset = Math.round(
      Math.sin(params.tentacleWavePhase + t0 * Math.PI * 1.45) *
        params.tentacleWaveAmp *
        tipWeight,
    );
    const sweepOffset = Math.round(params.tentacleSweepX * tipWeight);
    const rowSpread = 1 + (params.tentacleSpreadX - 1) * tipWeight;
    const rowW = Math.round(mantleW * rowSpread);

    sctx.drawImage(
      base.canvas,
      0,
      srcY0,
      base.w,
      srcSliceH,
      Math.round(-rowW * 0.5) + waveOffset + sweepOffset,
      seamY + dy,
      rowW,
      bandH,
    );
  }

  // 3. PULSING BIOLUMINESCENT / CHIPTUNE ACCENT PIXELS (clipped cleanly inside silhouette)
  if (params.chromatophoreAlpha > 0.01) {
    sctx.save();
    sctx.globalCompositeOperation = 'source-atop';
    const mLeft = Math.round(-mantleW * 0.46);
    const mTop = bodyTopY + Math.round(mantleH * 0.14);
    const cIdx = ((params.chromatophoreIndex % 6) + 6) % 6;

    const spots: ReadonlyArray<readonly [number, number]> = [
      [0.14, 0.18],
      [0.26, 0.28],
      [0.39, 0.22],
      [0.51, 0.34],
      [0.31, 0.44],
    ];
    for (let i = 0; i < spots.length; i++) {
      const activePhase = (i + cIdx) % 3;
      if (activePhase === 2) continue;
      const px = mLeft + Math.round(spots[i][0] * mantleW);
      const py = mTop + Math.round(spots[i][1] * mantleH);
      const isPrimary = (i + cIdx) % 2 === 0;
      sctx.globalAlpha =
        params.chromatophoreAlpha * (activePhase === 0 ? 0.95 : 0.65);
      sctx.fillStyle = isPrimary ? palette.primary : palette.secondary;
      sctx.fillRect(px, py, 3, 2);
      if (activePhase === 0) {
        sctx.fillStyle = palette.highlight;
        sctx.fillRect(px + 1, py, 1, 1);
      }
    }
    sctx.restore();
  }

  // 4. OPTIONAL CHARGED MANTLE TRIM (Attack coil-back frames 0-1)
  if (params.chargeGlowAlpha && params.chargeGlowAlpha > 0.01) {
    sctx.save();
    sctx.globalCompositeOperation = 'source-atop';
    sctx.globalAlpha = params.chargeGlowAlpha;
    sctx.fillStyle = palette.primary;
    sctx.fillRect(
      Math.round(-mantleW * 0.5),
      bodyTopY,
      mantleW,
      Math.round(mantleH * 0.72),
    );
    sctx.globalAlpha = Math.min(1, params.chargeGlowAlpha * 1.15);
    sctx.fillStyle = palette.highlight;
    sctx.fillRect(
      Math.round(-mantleW * 0.38),
      bodyTopY + Math.round(mantleH * 0.16),
      Math.round(mantleW * 0.45),
      3,
    );
    sctx.restore();
  }

  // 5. OPTIONAL CRISP WHITE SILHOUETTE HIT FLASH (Hurt frames 0-1)
  if (params.hitFlashAlpha && params.hitFlashAlpha > 0.01) {
    sctx.save();
    sctx.globalCompositeOperation = 'source-atop';
    sctx.globalAlpha = params.hitFlashAlpha;
    sctx.fillStyle =
      params.hitFlashAlpha > 0.65 ? '#ffffff' : palette.highlight;
    sctx.fillRect(-cellW, -cellH, cellW * 2, cellH * 2);
    sctx.restore();
  }

  sctx.restore();
}

/**
 * Bakes the signature `cephalopod` 4-state (`6 cols x 4 rows`, `128x128` cells)
 * pixel-art sprite sheet. Keeps #4 Squiddybyte-S 100% identical to its original
 * beloved cyan/magenta chiptune sheet while dynamically tinting #5, #6, #53 & #125!
 */
function bakeCephalopodSpriteSheet(
  source: HTMLImageElement | HTMLCanvasElement,
  spec: SpriteSheetSpec,
): SpriteSheetAtlas | null {
  if (typeof document === 'undefined') return null;
  const sp = getSpecies(spec.speciesId);
  const isSquiddy = spec.speciesId === SQUIDDYBYTE_SPECIES_ID;
  const palette: SpeciesAccentPalette = isSquiddy
    ? {
        primary: '#22d3ee',
        secondary: '#e879f9',
        highlight: '#ecfeff',
        isViral: false,
        isOrigin: false,
        isVehicleNeon: false,
        isEldritch: false,
      }
    : getSpeciesAccentPalette(spec.speciesId);

  const {cols, rows, cellW, cellH, states} = spec;
  const base = buildCleanSpeciesBaseBuffer(source, sp.spriteAssetId, 84, 68);
  if (!base) return null;

  const atlasCanvas = document.createElement('canvas');
  atlasCanvas.width = cols * cellW;
  atlasCanvas.height = rows * cellH;
  const actx = atlasCanvas.getContext('2d');
  if (!actx) {
    base.canvas.width = 0;
    base.canvas.height = 0;
    return null;
  }
  actx.imageSmoothingEnabled = false;

  const scratch = getSharedScratchCanvas(cellW, cellH, 'body');
  const tintScratch = getSharedScratchCanvas(cellW, cellH, 'tint');

  const drawCell = (
    row: number,
    col: number,
    params: SquidBodyFrameParams,
    postFx?: (cctx: CanvasRenderingContext2D, ox: number, oy: number) => void,
  ) => {
    const anchorY =
      row === 0
        ? states.idle.anchorY
        : row === 1
          ? states.move.anchorY
          : row === 2
            ? states.attack.anchorY
            : states.hurt.anchorY;
    renderCephalopodBodyIntoScratch(scratch, base, anchorY, params, palette);

    const ox = col * cellW;
    const oy = row * cellH;

    if (params.chromaticJitterPx && params.chromaticJitterPx > 0) {
      const j = params.chromaticJitterPx;
      drawTintedCellEcho(
        actx,
        scratch,
        tintScratch,
        ox - j,
        oy - 1,
        palette.primary,
        0.58,
      );
      drawTintedCellEcho(
        actx,
        scratch,
        tintScratch,
        ox + j,
        oy + 1,
        palette.secondary,
        0.58,
      );
    }

    actx.imageSmoothingEnabled = false;
    actx.drawImage(scratch, ox, oy);

    if (postFx) {
      actx.save();
      actx.imageSmoothingEnabled = false;
      postFx(actx, ox, oy);
      actx.restore();
    }
  };

  // ROW 0 — IDLE (6 frames)
  const idleMantleY = [0, -1, -2, -2, -1, 0];
  const idleMantleSX = [1.0, 1.024, 1.042, 1.026, 0.992, 0.985];
  const idleMantleSY = [1.0, 0.982, 0.964, 0.98, 1.012, 1.018];
  const idleTilt = [-0.02, -0.008, 0.014, 0.022, 0.008, -0.012];

  for (let f = 0; f < 6; f++) {
    const phase = (f / 6) * Math.PI * 2;
    drawCell(
      0,
      f,
      {
        shiftX: 0,
        shiftY: idleMantleY[f],
        tilt: idleTilt[f],
        mantleScaleX: idleMantleSX[f],
        mantleScaleY: idleMantleSY[f],
        mantleShiftY: idleMantleY[f],
        tentacleWaveAmp: 2.8,
        tentacleWavePhase: phase,
        tentacleSweepX: 0,
        tentacleSpreadX: 1.0,
        chromatophoreIndex: f,
        chromatophoreAlpha: 0.78,
      },
      (cctx, ox, oy) => {
        if (f >= 2) {
          const rise = (f - 2) * 5;
          const bx = ox + 98 + (f % 2 === 0 ? 1 : -1);
          const by = oy + 52 - rise;
          cctx.globalAlpha = f === 5 ? 0.45 : 0.92;
          cctx.fillStyle = palette.primary;
          cctx.fillRect(bx, by, 3, 3);
          cctx.fillStyle = palette.highlight;
          cctx.fillRect(bx, by, 1, 1);
          if (palette.isEldritch) {
            cctx.fillStyle = palette.secondary;
            cctx.fillRect(ox + 26, oy + 42 - (f - 2) * 4, 3, 3);
          }
        }
      },
    );
  }

  // ROW 1 — MOVE (6 frames: jet-propulsion intake -> surge -> glide)
  const moveFrames: ReadonlyArray<SquidBodyFrameParams> = [
    {
      shiftX: -2,
      shiftY: -2,
      tilt: 0.04,
      mantleScaleX: 1.07,
      mantleScaleY: 0.94,
      mantleShiftY: -1,
      tentacleWaveAmp: 2.2,
      tentacleWavePhase: 0.4,
      tentacleSweepX: 2,
      tentacleSpreadX: 1.1,
      chromatophoreIndex: 0,
      chromatophoreAlpha: 0.85,
    },
    {
      shiftX: -4,
      shiftY: -4,
      tilt: 0.06,
      mantleScaleX: 1.1,
      mantleScaleY: 0.9,
      mantleShiftY: -2,
      tentacleWaveAmp: 2.8,
      tentacleWavePhase: 1.2,
      tentacleSweepX: 4,
      tentacleSpreadX: 1.16,
      chromatophoreIndex: 1,
      chromatophoreAlpha: 0.95,
    },
    {
      shiftX: 6,
      shiftY: -5,
      tilt: -0.075,
      mantleScaleX: 1.15,
      mantleScaleY: 0.84,
      mantleShiftY: 1,
      tentacleWaveAmp: 3.4,
      tentacleWavePhase: 2.4,
      tentacleSweepX: -6,
      tentacleSpreadX: 0.9,
      chromatophoreIndex: 2,
      chromatophoreAlpha: 1.0,
    },
    {
      shiftX: 8,
      shiftY: -4,
      tilt: -0.055,
      mantleScaleX: 1.12,
      mantleScaleY: 0.87,
      mantleShiftY: 0,
      tentacleWaveAmp: 3.0,
      tentacleWavePhase: 3.6,
      tentacleSweepX: -7,
      tentacleSpreadX: 0.92,
      chromatophoreIndex: 3,
      chromatophoreAlpha: 0.95,
    },
    {
      shiftX: 4,
      shiftY: -2,
      tilt: -0.015,
      mantleScaleX: 1.03,
      mantleScaleY: 0.96,
      mantleShiftY: -1,
      tentacleWaveAmp: 2.5,
      tentacleWavePhase: 4.7,
      tentacleSweepX: -3,
      tentacleSpreadX: 1.0,
      chromatophoreIndex: 4,
      chromatophoreAlpha: 0.8,
    },
    {
      shiftX: 0,
      shiftY: -1,
      tilt: 0.015,
      mantleScaleX: 0.99,
      mantleScaleY: 1.01,
      mantleShiftY: 0,
      tentacleWaveAmp: 2.0,
      tentacleWavePhase: 5.5,
      tentacleSweepX: 0,
      tentacleSpreadX: 1.04,
      chromatophoreIndex: 5,
      chromatophoreAlpha: 0.72,
    },
  ];

  for (let f = 0; f < 6; f++) {
    drawCell(1, f, moveFrames[f], (cctx, ox, oy) => {
      if (f === 2) {
        cctx.fillStyle = palette.primary;
        cctx.fillRect(ox + 16, oy + 58, 12, 3);
        cctx.fillRect(ox + 12, oy + 66, 15, 3);
        cctx.fillRect(ox + 18, oy + 74, 10, 2);
        cctx.fillStyle = palette.highlight;
        cctx.fillRect(ox + 22, oy + 59, 6, 1);
        cctx.fillRect(ox + 20, oy + 67, 7, 1);
        cctx.fillStyle = palette.isEldritch ? palette.secondary : palette.primary;
        cctx.fillRect(ox + 10, oy + 54, 4, 4);
        cctx.fillRect(ox + 8, oy + 70, 5, 5);
        cctx.fillStyle = palette.highlight;
        cctx.fillRect(ox + 9, oy + 71, 2, 2);
      } else if (f === 3) {
        cctx.fillStyle = palette.primary;
        cctx.fillRect(ox + 12, oy + 60, 9, 2);
        cctx.fillRect(ox + 14, oy + 70, 10, 2);
        cctx.fillStyle = palette.isEldritch ? palette.secondary : palette.primary;
        cctx.fillRect(ox + 8, oy + 52, 5, 5);
        cctx.fillRect(ox + 14, oy + 76, 4, 4);
        cctx.fillRect(ox + 6, oy + 65, 3, 3);
        cctx.fillStyle = palette.highlight;
        cctx.fillRect(ox + 9, oy + 53, 2, 2);
        cctx.fillRect(ox + 15, oy + 77, 1, 1);
      } else if (f === 4) {
        cctx.globalAlpha = 0.72;
        cctx.fillStyle = palette.primary;
        cctx.fillRect(ox + 10, oy + 48, 4, 4);
        cctx.fillRect(ox + 15, oy + 74, 3, 3);
        cctx.fillStyle = palette.highlight;
        cctx.fillRect(ox + 11, oy + 49, 1, 1);
      } else if (f === 5) {
        cctx.globalAlpha = 0.42;
        cctx.fillStyle = palette.primary;
        cctx.fillRect(ox + 12, oy + 43, 3, 3);
      }
    });
  }

  // ROW 2 — ATTACK (6 frames: coil charge -> tentacle-splay hydro/void burst -> settle)
  const attackFrames: ReadonlyArray<SquidBodyFrameParams> = [
    {
      shiftX: -5,
      shiftY: 1,
      tilt: -0.07,
      mantleScaleX: 0.91,
      mantleScaleY: 1.08,
      mantleShiftY: -2,
      tentacleWaveAmp: 2.0,
      tentacleWavePhase: 0.3,
      tentacleSweepX: -3,
      tentacleSpreadX: 0.92,
      chromatophoreIndex: 0,
      chromatophoreAlpha: 1.0,
      chargeGlowAlpha: 0.24,
    },
    {
      shiftX: -10,
      shiftY: 2,
      tilt: -0.11,
      mantleScaleX: 0.85,
      mantleScaleY: 1.13,
      mantleShiftY: -3,
      tentacleWaveAmp: 2.6,
      tentacleWavePhase: 1.4,
      tentacleSweepX: -5,
      tentacleSpreadX: 0.88,
      chromatophoreIndex: 2,
      chromatophoreAlpha: 1.0,
      chargeGlowAlpha: 0.44,
    },
    {
      shiftX: 11,
      shiftY: -4,
      tilt: 0.08,
      mantleScaleX: 1.19,
      mantleScaleY: 0.83,
      mantleShiftY: 1,
      tentacleWaveAmp: 3.2,
      tentacleWavePhase: 2.8,
      tentacleSweepX: 7,
      tentacleSpreadX: 1.2,
      chromatophoreIndex: 3,
      chromatophoreAlpha: 1.0,
      chargeGlowAlpha: 0.2,
    },
    {
      shiftX: 14,
      shiftY: -3,
      tilt: 0.06,
      mantleScaleX: 1.15,
      mantleScaleY: 0.87,
      mantleShiftY: 0,
      tentacleWaveAmp: 3.6,
      tentacleWavePhase: 3.9,
      tentacleSweepX: 8,
      tentacleSpreadX: 1.22,
      chromatophoreIndex: 4,
      chromatophoreAlpha: 0.95,
    },
    {
      shiftX: 3,
      shiftY: 1,
      tilt: -0.025,
      mantleScaleX: 0.96,
      mantleScaleY: 1.04,
      mantleShiftY: 0,
      tentacleWaveAmp: 2.4,
      tentacleWavePhase: 5.0,
      tentacleSweepX: 2,
      tentacleSpreadX: 1.05,
      chromatophoreIndex: 5,
      chromatophoreAlpha: 0.82,
    },
    {
      shiftX: 0,
      shiftY: 0,
      tilt: 0,
      mantleScaleX: 1.0,
      mantleScaleY: 1.0,
      mantleShiftY: 0,
      tentacleWaveAmp: 1.5,
      tentacleWavePhase: 5.8,
      tentacleSweepX: 0,
      tentacleSpreadX: 1.0,
      chromatophoreIndex: 0,
      chromatophoreAlpha: 0.72,
    },
  ];

  for (let f = 0; f < 6; f++) {
    drawCell(2, f, attackFrames[f], (cctx, ox, oy) => {
      if (f === 0 || f === 1) {
        const r = f === 0 ? 11 : 6;
        const fx = ox + 96 - f * 4;
        const fy = oy + 82;
        cctx.fillStyle = palette.primary;
        cctx.fillRect(fx + r, fy - r, 3, 3);
        cctx.fillRect(fx + r + 2, fy + Math.round(r * 0.6), 3, 3);
        cctx.fillStyle = palette.highlight;
        cctx.fillRect(fx + Math.round(r * 0.6), fy - 2, 3, 3);
        if (f === 1) {
          cctx.fillStyle = palette.secondary;
          cctx.fillRect(ox + 26, oy + 46, 3, 3);
          cctx.fillRect(ox + 44, oy + 36, 3, 3);
        }
      } else if (f === 2) {
        cctx.fillStyle = palette.primary;
        cctx.fillRect(ox + 106, oy + 56, 6, 12);
        cctx.fillRect(ox + 110, oy + 64, 7, 18);
        cctx.fillRect(ox + 106, oy + 80, 6, 12);
        cctx.fillStyle = palette.highlight;
        cctx.fillRect(ox + 111, oy + 62, 4, 22);
        cctx.fillStyle = palette.primary;
        cctx.fillRect(ox + 118, oy + 54, 4, 4);
        cctx.fillRect(ox + 120, oy + 72, 5, 4);
        cctx.fillRect(ox + 116, oy + 92, 4, 4);
        cctx.fillStyle = palette.secondary;
        cctx.fillRect(ox + 102, oy + 50, 3, 3);
        cctx.fillRect(ox + 114, oy + 86, 3, 3);
      } else if (f === 3) {
        cctx.fillStyle = palette.primary;
        cctx.fillRect(ox + 114, oy + 50, 4, 4);
        cctx.fillRect(ox + 121, oy + 64, 4, 5);
        cctx.fillRect(ox + 120, oy + 82, 5, 4);
        cctx.fillRect(ox + 112, oy + 96, 4, 4);
        cctx.fillStyle = palette.highlight;
        cctx.fillRect(ox + 118, oy + 72, 4, 4);
        cctx.fillRect(ox + 115, oy + 51, 2, 2);
        cctx.fillStyle = palette.secondary;
        cctx.fillRect(ox + 110, oy + 60, 3, 3);
        cctx.fillRect(ox + 116, oy + 90, 3, 3);
      } else if (f === 4) {
        cctx.globalAlpha = 0.65;
        cctx.fillStyle = palette.primary;
        cctx.fillRect(ox + 116, oy + 58, 3, 3);
        cctx.fillRect(ox + 119, oy + 78, 3, 3);
        cctx.fillRect(ox + 112, oy + 94, 3, 3);
      }
    });
  }

  // ROW 3 — HURT (4 frames)
  const hurtFrames: ReadonlyArray<SquidBodyFrameParams> = [
    {
      shiftX: -9,
      shiftY: -2,
      tilt: -0.17,
      mantleScaleX: 0.89,
      mantleScaleY: 1.11,
      mantleShiftY: -2,
      tentacleWaveAmp: 3.5,
      tentacleWavePhase: 0.8,
      tentacleSweepX: 5,
      tentacleSpreadX: 1.12,
      chromatophoreIndex: 0,
      chromatophoreAlpha: 0,
      hitFlashAlpha: 0.84,
    },
    {
      shiftX: -7,
      shiftY: -1,
      tilt: -0.13,
      mantleScaleX: 0.93,
      mantleScaleY: 1.07,
      mantleShiftY: -1,
      tentacleWaveAmp: 3.2,
      tentacleWavePhase: 2.2,
      tentacleSweepX: 3,
      tentacleSpreadX: 1.08,
      chromatophoreIndex: 1,
      chromatophoreAlpha: 0.25,
      hitFlashAlpha: 0.5,
    },
    {
      shiftX: -3,
      shiftY: 0,
      tilt: -0.05,
      mantleScaleX: 0.98,
      mantleScaleY: 1.02,
      mantleShiftY: 0,
      tentacleWaveAmp: 2.6,
      tentacleWavePhase: 3.9,
      tentacleSweepX: -2,
      tentacleSpreadX: 1.02,
      chromatophoreIndex: 3,
      chromatophoreAlpha: 0.85,
      chromaticJitterPx: 4,
    },
    {
      shiftX: 0,
      shiftY: 0,
      tilt: 0.015,
      mantleScaleX: 1.01,
      mantleScaleY: 0.99,
      mantleShiftY: 0,
      tentacleWaveAmp: 1.4,
      tentacleWavePhase: 5.2,
      tentacleSweepX: 0,
      tentacleSpreadX: 1.0,
      chromatophoreIndex: 5,
      chromatophoreAlpha: 0.72,
    },
  ];

  for (let f = 0; f < 4; f++) {
    drawCell(3, f, hurtFrames[f], (cctx, ox, oy) => {
      if (f === 0) {
        cctx.fillStyle = '#ffffff';
        cctx.fillRect(ox + 92, oy + 46, 5, 2);
        cctx.fillRect(ox + 94, oy + 44, 2, 6);
        cctx.fillStyle = palette.primary;
        cctx.fillRect(ox + 100, oy + 56, 3, 3);
        cctx.fillRect(ox + 22, oy + 86, 3, 3);
      } else if (f === 2) {
        cctx.fillStyle = palette.primary;
        cctx.fillRect(ox + 24, oy + 58, 9, 2);
        cctx.fillStyle = palette.secondary;
        cctx.fillRect(ox + 88, oy + 76, 9, 2);
      }
    });
  }

  const outW = base.w;
  const outH = base.h;
  base.canvas.width = 0;
  base.canvas.height = 0;

  return {
    speciesId: spec.speciesId,
    archetype: spec.archetype,
    sourceImage: source,
    canvas: atlasCanvas,
    cols,
    rows,
    cellW,
    cellH,
    spriteDrawW: outW,
    spriteDrawH: outH,
    spriteAspectRatio: outW / Math.max(1, outH),
    states,
    pixelArt: spec.pixelArt ?? true,
    isBaked: true,
  };
}

// ============================================================================
// GENERALIZED ARCHETYPE SPRITE-SHEET BAKER (ALL OTHER 9 ARCHETYPES, 146 SPECIES)
// ============================================================================

interface ArchetypeBodyPose {
  shiftX: number;
  shiftY: number;
  scaleX: number;
  scaleY: number;
  tilt: number;
  skewX?: number;
  /** Optional multi-band horizontal wave shear (for serpent / aquatic / winged buzz) */
  waveStartRatio?: number;
  waveAmp?: number;
  wavePhase?: number;
  waveCycles?: number;
  waveStripPx?: number;
  /** Optional upper-zone horizontal buzz offset (for winged_insect) */
  upperBuzzY?: number;
  upperBuzzScaleX?: number;
  /** Optional clipped elemental charge gleam (`0..1`) */
  chargeAlpha?: number;
  /** Optional clipped faceted shimmer stripe X ratio (`0..1`) */
  glintRatio?: number;
  /** Optional silhouette hit flash (`0..1`) */
  hitFlashAlpha?: number;
  /** Optional behind-body ghost trail offset & opacity */
  ghostOffsetX?: number;
  ghostOffsetY?: number;
  ghostAlpha?: number;
  /** Optional RGB chromatic jitter echoes (`px`) */
  chromaticJitterPx?: number;
  /** Optional pixel-slice glitch shift on a single horizontal strip (spectral_glitch) */
  glitchSliceYRatio?: number;
  glitchSliceShiftX?: number;
}

function renderArchetypeBodyIntoScratch(
  scratch: HTMLCanvasElement,
  base: {canvas: HTMLCanvasElement; w: number; h: number},
  anchorY: number,
  pose: ArchetypeBodyPose,
  palette: SpeciesAccentPalette,
): void {
  const sctx = scratch.getContext('2d');
  if (!sctx) return;
  const cellW = scratch.width;
  const cellH = scratch.height;
  sctx.clearRect(0, 0, cellW, cellH);

  const cx = Math.round(cellW * 0.5 + pose.shiftX);
  const bottomY = Math.round(cellH * anchorY + pose.shiftY);
  const drawW = Math.max(8, Math.round(base.w * pose.scaleX));
  const drawH = Math.max(8, Math.round(base.h * pose.scaleY));

  sctx.save();
  sctx.translate(cx, bottomY);
  if (pose.tilt !== 0) {
    sctx.rotate(pose.tilt);
  }
  if (pose.skewX && pose.skewX !== 0) {
    sctx.transform(1, 0, pose.skewX, 1, 0, 0);
  }
  sctx.imageSmoothingEnabled = false;

  if (pose.waveAmp && Math.abs(pose.waveAmp) > 0.05) {
    const startRatio = pose.waveStartRatio ?? 0.3;
    const splitSrcY = Math.max(0, Math.min(base.h - 2, Math.round(base.h * startRatio)));
    const splitDrawH = Math.round(drawH * startRatio);
    // Solid upper section (head/eyes stay crisp & tear-free)
    if (splitSrcY > 0 && splitDrawH > 0) {
      sctx.drawImage(
        base.canvas,
        0,
        0,
        base.w,
        splitSrcY,
        Math.round(-drawW * 0.5),
        -drawH,
        drawW,
        splitDrawH + 1,
      );
    }
    // Stepped sinuous wave bands below split
    const remSrcH = Math.max(2, base.h - splitSrcY);
    const remDrawH = Math.max(2, drawH - splitDrawH);
    const step = pose.waveStripPx ?? 3;
    const phase = pose.wavePhase ?? 0;
    const cycles = pose.waveCycles ?? 1.65;
    for (let dy = 0; dy < remDrawH; dy += step) {
      const bandH = Math.min(step, remDrawH - dy);
      const t0 = dy / Math.max(1, remDrawH);
      const t1 = (dy + bandH) / Math.max(1, remDrawH);
      const srcY0 = splitSrcY + Math.floor(t0 * remSrcH);
      const srcY1 = Math.min(
        base.h,
        Math.max(srcY0 + 1, splitSrcY + Math.ceil(t1 * remSrcH)),
      );
      const weight = Math.sin(Math.min(1, t0 * 1.15) * Math.PI * 0.5);
      const waveX = Math.round(
        Math.sin(phase + t0 * Math.PI * 2 * cycles) * pose.waveAmp * weight,
      );
      sctx.drawImage(
        base.canvas,
        0,
        srcY0,
        base.w,
        Math.max(1, srcY1 - srcY0),
        Math.round(-drawW * 0.5) + waveX,
        -drawH + splitDrawH + dy,
        drawW,
        bandH,
      );
    }
  } else if (pose.upperBuzzScaleX && pose.upperBuzzScaleX !== 1) {
    // Wing-buzz split: upper 48% slightly expands/vibrates while lower body stays grounded
    const splitSrcY = Math.round(base.h * 0.48);
    const splitDrawH = Math.round(drawH * 0.48);
    const upperW = Math.round(drawW * pose.upperBuzzScaleX);
    const buzzY = pose.upperBuzzY ?? 0;
    sctx.drawImage(
      base.canvas,
      0,
      0,
      base.w,
      splitSrcY,
      Math.round(-upperW * 0.5),
      -drawH + buzzY,
      upperW,
      splitDrawH + 1,
    );
    sctx.drawImage(
      base.canvas,
      0,
      splitSrcY,
      base.w,
      Math.max(1, base.h - splitSrcY),
      Math.round(-drawW * 0.5),
      -drawH + splitDrawH,
      drawW,
      Math.max(1, drawH - splitDrawH),
    );
  } else {
    sctx.drawImage(
      base.canvas,
      0,
      0,
      base.w,
      base.h,
      Math.round(-drawW * 0.5),
      -drawH,
      drawW,
      drawH,
    );
  }

  // Optional subtle horizontal glitch-slice shimmer (for spectral_glitch)
  if (
    pose.glitchSliceYRatio !== undefined &&
    pose.glitchSliceShiftX &&
    pose.glitchSliceShiftX !== 0
  ) {
    const sy0 = Math.floor(base.h * pose.glitchSliceYRatio);
    const sh0 = Math.max(3, Math.floor(base.h * 0.14));
    const dy0 = -drawH + Math.floor(drawH * pose.glitchSliceYRatio);
    const dh0 = Math.max(3, Math.floor(drawH * 0.14));
    sctx.save();
    sctx.globalAlpha = 0.72;
    sctx.drawImage(
      base.canvas,
      0,
      sy0,
      base.w,
      Math.min(sh0, base.h - sy0),
      Math.round(-drawW * 0.5) + pose.glitchSliceShiftX,
      dy0,
      drawW,
      dh0,
    );
    sctx.restore();
  }

  // Clipped faceted glint sweep (flora_crystal / divine_radiance / biped_warrior gleam)
  if (pose.glintRatio !== undefined) {
    sctx.save();
    sctx.globalCompositeOperation = 'source-atop';
    const gx = Math.round(-drawW * 0.5 + drawW * pose.glintRatio);
    sctx.globalAlpha = 0.5;
    sctx.fillStyle = palette.highlight;
    sctx.fillRect(gx - 2, -drawH, 4, drawH);
    sctx.globalAlpha = 0.28;
    sctx.fillStyle = palette.primary;
    sctx.fillRect(gx - 5, -drawH, 10, drawH);
    sctx.restore();
  }

  // Clipped elemental attack charge trim
  if (pose.chargeAlpha && pose.chargeAlpha > 0.01) {
    sctx.save();
    sctx.globalCompositeOperation = 'source-atop';
    sctx.globalAlpha = pose.chargeAlpha;
    sctx.fillStyle = palette.primary;
    sctx.fillRect(Math.round(-drawW * 0.5), -drawH, drawW, drawH);
    sctx.globalAlpha = Math.min(1, pose.chargeAlpha * 1.15);
    sctx.fillStyle = palette.highlight;
    sctx.fillRect(
      Math.round(-drawW * 0.35),
      Math.round(-drawH * 0.8),
      Math.round(drawW * 0.7),
      3,
    );
    sctx.restore();
  }

  // Clipped crisp white silhouette hit flash (HURT frames 0-1)
  if (pose.hitFlashAlpha && pose.hitFlashAlpha > 0.01) {
    sctx.save();
    sctx.globalCompositeOperation = 'source-atop';
    sctx.globalAlpha = pose.hitFlashAlpha;
    sctx.fillStyle = pose.hitFlashAlpha > 0.65 ? '#ffffff' : palette.highlight;
    sctx.fillRect(-cellW, -cellH, cellW * 2, cellH * 2);
    sctx.restore();
  }

  sctx.restore();
}

/** Draw a crisp 8-bit pixel spark cross centered at `(x, y)` */
function drawPixelSparkCross(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  coreColor: string,
  arm = 3,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.fillStyle = color;
  ctx.fillRect(rx - arm, ry - 1, arm * 2 + 1, 2);
  ctx.fillRect(rx - 1, ry - arm, 2, arm * 2 + 1);
  ctx.fillStyle = coreColor;
  ctx.fillRect(rx - 1, ry - 1, 2, 2);
}

/** Draw a crisp directional elemental slash/burst arc on the forward side of the cell */
function drawDirectionalStrikeBurst(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  fwd: number,
  frame: number,
  palette: SpeciesAccentPalette,
  style: 'slash' | 'hydro' | 'spark' | 'flare' | 'kinetic' | 'glitch',
): void {
  const frontX = fwd > 0 ? ox + 108 : ox + 18;
  const dir = fwd;
  if (frame === 2) {
    if (style === 'slash' || style === 'hydro') {
      ctx.fillStyle = palette.primary;
      ctx.fillRect(frontX - dir * 2, oy + 46, 5, 14);
      ctx.fillRect(frontX + dir * 2, oy + 58, 6, 22);
      ctx.fillRect(frontX - dir * 1, oy + 78, 5, 14);
      ctx.fillStyle = palette.highlight;
      ctx.fillRect(frontX + dir * 3, oy + 54, 3, 28);
      ctx.fillStyle = palette.secondary;
      ctx.fillRect(frontX + dir * 8, oy + 50, 4, 4);
      ctx.fillRect(frontX + dir * 10, oy + 72, 4, 4);
      ctx.fillRect(frontX + dir * 6, oy + 90, 4, 4);
    } else if (style === 'flare') {
      drawPixelSparkCross(ctx, frontX + dir * 4, oy + 66, palette.primary, palette.highlight, 10);
      ctx.fillStyle = palette.secondary;
      ctx.fillRect(frontX - dir * 4, oy + 48, 4, 4);
      ctx.fillRect(frontX + dir * 8, oy + 50, 4, 4);
      ctx.fillRect(frontX + dir * 8, oy + 84, 4, 4);
      ctx.fillRect(frontX - dir * 4, oy + 86, 4, 4);
    } else if (style === 'glitch') {
      ctx.fillStyle = palette.primary;
      ctx.fillRect(frontX - dir * 4, oy + 54, 14, 3);
      ctx.fillRect(frontX + dir * 2, oy + 70, 12, 3);
      ctx.fillStyle = palette.secondary;
      ctx.fillRect(frontX - dir * 2, oy + 62, 15, 3);
      ctx.fillRect(frontX - dir * 5, oy + 80, 11, 3);
      ctx.fillStyle = palette.highlight;
      ctx.fillRect(frontX + dir * 2, oy + 63, 6, 2);
    } else {
      // spark / kinetic burst
      drawPixelSparkCross(ctx, frontX + dir * 3, oy + 66, palette.primary, palette.highlight, 7);
      ctx.fillStyle = palette.secondary;
      ctx.fillRect(frontX + dir * 8, oy + 52, 4, 4);
      ctx.fillRect(frontX + dir * 10, oy + 78, 4, 4);
      ctx.fillRect(frontX - dir * 2, oy + 88, 3, 3);
    }
  } else if (frame === 3) {
    ctx.fillStyle = palette.primary;
    ctx.fillRect(frontX + dir * 8, oy + 48, 4, 4);
    ctx.fillRect(frontX + dir * 12, oy + 66, 5, 4);
    ctx.fillRect(frontX + dir * 9, oy + 84, 4, 4);
    ctx.fillStyle = palette.secondary;
    ctx.fillRect(frontX + dir * 4, oy + 58, 3, 3);
    ctx.fillRect(frontX + dir * 6, oy + 76, 3, 3);
    ctx.fillStyle = palette.highlight;
    ctx.fillRect(frontX + dir * 9, oy + 67, 2, 2);
  } else if (frame === 4) {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = palette.primary;
    ctx.fillRect(frontX + dir * 10, oy + 54, 3, 3);
    ctx.fillRect(frontX + dir * 11, oy + 76, 3, 3);
  }
}

/**
 * Universal 4-state (`6 cols x 4 rows`, `128x128` cells) sprite-sheet baker
 * tailored per anatomical archetype with dynamic species elemental tinting.
 */
function bakeArchetypeSpriteSheet(
  source: HTMLImageElement | HTMLCanvasElement,
  spec: SpriteSheetSpec,
): SpriteSheetAtlas | null {
  if (typeof document === 'undefined') return null;

  const sp = getSpecies(spec.speciesId);
  const archetype = spec.archetype;
  const palette = getSpeciesAccentPalette(spec.speciesId);
  const fwd = sp.baseFacing === 'left' ? -1 : 1;

  const {cols, rows, cellW, cellH, states} = spec;
  const base = buildCleanSpeciesBaseBuffer(source, sp.spriteAssetId, 82, 74);
  if (!base) return null;

  const atlasCanvas = document.createElement('canvas');
  atlasCanvas.width = cols * cellW;
  atlasCanvas.height = rows * cellH;
  const actx = atlasCanvas.getContext('2d');
  if (!actx) {
    base.canvas.width = 0;
    base.canvas.height = 0;
    return null;
  }
  actx.imageSmoothingEnabled = false;

  const scratch = getSharedScratchCanvas(cellW, cellH, 'body');
  const tintScratch = getSharedScratchCanvas(cellW, cellH, 'tint');

  const drawCell = (
    row: number,
    col: number,
    pose: ArchetypeBodyPose,
    postFx?: (cctx: CanvasRenderingContext2D, ox: number, oy: number) => void,
    preFx?: (cctx: CanvasRenderingContext2D, ox: number, oy: number) => void,
  ) => {
    const anchorY =
      row === 0
        ? states.idle.anchorY
        : row === 1
          ? states.move.anchorY
          : row === 2
            ? states.attack.anchorY
            : states.hurt.anchorY;
    renderArchetypeBodyIntoScratch(scratch, base, anchorY, pose, palette);

    const ox = col * cellW;
    const oy = row * cellH;

    if (preFx) {
      actx.save();
      actx.imageSmoothingEnabled = false;
      preFx(actx, ox, oy);
      actx.restore();
    }

    if (pose.ghostAlpha && pose.ghostAlpha > 0.02) {
      drawTintedCellEcho(
        actx,
        scratch,
        tintScratch,
        ox + Math.round(pose.ghostOffsetX ?? 0),
        oy + Math.round(pose.ghostOffsetY ?? 0),
        palette.primary,
        pose.ghostAlpha,
      );
    }

    if (pose.chromaticJitterPx && pose.chromaticJitterPx > 0) {
      const j = pose.chromaticJitterPx;
      drawTintedCellEcho(
        actx,
        scratch,
        tintScratch,
        ox - j,
        oy - 1,
        palette.primary,
        0.58,
      );
      drawTintedCellEcho(
        actx,
        scratch,
        tintScratch,
        ox + j,
        oy + 1,
        palette.secondary,
        0.58,
      );
    }

    actx.imageSmoothingEnabled = false;
    actx.drawImage(scratch, ox, oy);

    if (postFx) {
      actx.save();
      actx.imageSmoothingEnabled = false;
      postFx(actx, ox, oy);
      actx.restore();
    }
  };

  const backX = (ox: number, dist: number) =>
    fwd > 0 ? ox + Math.round(28 - dist) : ox + Math.round(98 + dist);
  const frontX = (ox: number, dist: number) =>
    fwd > 0 ? ox + Math.round(96 + dist) : ox + Math.round(30 - dist);

  // =========================================================================
  // ARCHETYPE-SPECIFIC ROWS 0 (IDLE), 1 (MOVE), 2 (ATTACK)
  // =========================================================================
  switch (archetype) {
    case 'serpent': {
      // ROW 0 — IDLE: coiled breathing + subtle sinuous body undulation
      for (let f = 0; f < 6; f++) {
        const ph = (f / 6) * Math.PI * 2;
        const s = Math.sin(ph);
        drawCell(
          0,
          f,
          {
            shiftX: Math.round(Math.sin(ph) * 1.5),
            shiftY: Math.round(-Math.abs(s) * 2),
            scaleX: 1 + s * 0.032,
            scaleY: 1 - s * 0.028,
            tilt: s * 0.03,
            waveStartRatio: 0.28,
            waveAmp: 2.6,
            wavePhase: ph,
            waveCycles: 1.5,
            waveStripPx: 3,
          },
          (cctx, ox, oy) => {
            if (f % 2 === 0) {
              const rise = (f / 2) * 5;
              cctx.fillStyle = f === 2 ? palette.secondary : palette.primary;
              cctx.fillRect(frontX(ox, -2), oy + 46 - rise, 3, 3);
              cctx.fillStyle = palette.highlight;
              cctx.fillRect(frontX(ox, -1), oy + 46 - rise, 1, 1);
            }
          },
        );
      }
      // ROW 1 — MOVE: rhythmic slithering S-wave + trailing elemental sparks
      for (let f = 0; f < 6; f++) {
        const ph = (f / 6) * Math.PI * 2;
        const thrust = Math.sin(ph);
        drawCell(
          1,
          f,
          {
            shiftX: Math.round(fwd * (3 + thrust * 4)),
            shiftY: Math.round(-2 - Math.abs(Math.cos(ph)) * 2),
            scaleX: 1.04 + thrust * 0.05,
            scaleY: 0.96 - thrust * 0.04,
            tilt: fwd * -0.045 + Math.cos(ph) * 0.04,
            waveStartRatio: 0.24,
            waveAmp: 4.5,
            wavePhase: ph * 1.5,
            waveCycles: 1.85,
            waveStripPx: 3,
          },
          (cctx, ox, oy) => {
            const bx = backX(ox, 4 + (f % 3) * 4);
            cctx.fillStyle = f % 2 === 0 ? palette.primary : palette.secondary;
            cctx.fillRect(bx, oy + 92 - (f % 3) * 6, 4, 3);
            cctx.fillRect(bx - fwd * 6, oy + 98 - (f % 2) * 4, 3, 3);
            cctx.fillStyle = palette.highlight;
            cctx.fillRect(bx + 1, oy + 93 - (f % 3) * 6, 1, 1);
          },
        );
      }
      // ROW 2 — ATTACK: coiled tension -> rapid strike snap + bright elemental flash
      const atkPoses: ArchetypeBodyPose[] = [
        {shiftX: -6 * fwd, shiftY: 1, scaleX: 0.9, scaleY: 1.09, tilt: -0.08 * fwd, waveStartRatio: 0.3, waveAmp: 3.4, wavePhase: 0.5, chargeAlpha: 0.22},
        {shiftX: -11 * fwd, shiftY: 2, scaleX: 0.84, scaleY: 1.15, tilt: -0.13 * fwd, waveStartRatio: 0.3, waveAmp: 4.2, wavePhase: 1.8, chargeAlpha: 0.4},
        {shiftX: 13 * fwd, shiftY: -4, scaleX: 1.2, scaleY: 0.82, tilt: 0.09 * fwd, waveStartRatio: 0.26, waveAmp: 3.0, wavePhase: 3.2, chargeAlpha: 0.16},
        {shiftX: 11 * fwd, shiftY: -2, scaleX: 1.13, scaleY: 0.88, tilt: 0.06 * fwd, waveStartRatio: 0.28, waveAmp: 3.6, wavePhase: 4.4},
        {shiftX: 3 * fwd, shiftY: 0, scaleX: 0.97, scaleY: 1.03, tilt: -0.02 * fwd, waveStartRatio: 0.3, waveAmp: 2.2, wavePhase: 5.4},
        {shiftX: 0, shiftY: 0, scaleX: 1, scaleY: 1, tilt: 0, waveStartRatio: 0.3, waveAmp: 1.2, wavePhase: 6.1},
      ];
      for (let f = 0; f < 6; f++) {
        drawCell(2, f, atkPoses[f], (cctx, ox, oy) => {
          if (f === 1) {
            drawPixelSparkCross(cctx, frontX(ox, -6), oy + 58, palette.primary, palette.highlight, 4);
          } else {
            drawDirectionalStrikeBurst(cctx, ox, oy, fwd, f, palette, 'slash');
          }
        });
      }
      break;
    }

    case 'aquatic': {
      // ROW 0 — IDLE: buoyant bob + gentle rear/lower fin flutter
      const bobY = [0, -2, -4, -3, -1, 1];
      for (let f = 0; f < 6; f++) {
        const ph = (f / 6) * Math.PI * 2;
        drawCell(
          0,
          f,
          {
            shiftX: 0,
            shiftY: bobY[f],
            scaleX: 1 + Math.sin(ph) * 0.025,
            scaleY: 1 - Math.sin(ph) * 0.022,
            tilt: Math.sin(ph) * 0.035,
            waveStartRatio: 0.6,
            waveAmp: 2.5,
            wavePhase: ph,
            waveCycles: 1.35,
            waveStripPx: 3,
          },
          (cctx, ox, oy) => {
            if (f >= 2) {
              const rise = (f - 2) * 5;
              cctx.globalAlpha = f === 5 ? 0.45 : 0.88;
              cctx.fillStyle = palette.primary;
              cctx.fillRect(frontX(ox, -4), oy + 54 - rise, 3, 3);
              cctx.fillStyle = '#ecfeff';
              cctx.fillRect(frontX(ox, -4), oy + 54 - rise, 1, 1);
            }
          },
        );
      }
      // ROW 1 — MOVE: buoyant glide + cascading cyan foam & bubbles behind
      for (let f = 0; f < 6; f++) {
        const ph = (f / 6) * Math.PI * 2;
        const surge = Math.sin(ph);
        drawCell(
          1,
          f,
          {
            shiftX: Math.round(fwd * (3 + surge * 5)),
            shiftY: Math.round(-4 - Math.cos(ph) * 3),
            scaleX: 1.06 + surge * 0.06,
            scaleY: 0.94 - surge * 0.05,
            tilt: fwd * (-0.06 + surge * 0.03),
            waveStartRatio: 0.56,
            waveAmp: 3.6,
            wavePhase: ph * 1.4,
            waveCycles: 1.5,
            waveStripPx: 3,
          },
          (cctx, ox, oy) => {
            const bx = backX(ox, 2 + (f % 3) * 4);
            cctx.fillStyle = '#22d3ee';
            cctx.fillRect(bx, oy + 72, 9, 2);
            cctx.fillRect(bx - fwd * 4, oy + 82, 7, 2);
            cctx.fillStyle = palette.primary;
            cctx.fillRect(bx - fwd * 6, oy + 64 - (f % 3) * 4, 4, 4);
            cctx.fillRect(bx - fwd * 2, oy + 86 - (f % 2) * 4, 4, 4);
            cctx.fillStyle = '#ecfeff';
            cctx.fillRect(bx - fwd * 5, oy + 65 - (f % 3) * 4, 1, 1);
          },
        );
      }
      // ROW 2 — ATTACK: back-swell draw -> pressurized hydro surge lunge
      const atkPoses: ArchetypeBodyPose[] = [
        {shiftX: -5 * fwd, shiftY: -1, scaleX: 0.92, scaleY: 1.07, tilt: -0.06 * fwd, waveStartRatio: 0.6, waveAmp: 2.8, wavePhase: 0.4, chargeAlpha: 0.22},
        {shiftX: -10 * fwd, shiftY: -2, scaleX: 0.87, scaleY: 1.12, tilt: -0.1 * fwd, waveStartRatio: 0.6, waveAmp: 3.4, wavePhase: 1.6, chargeAlpha: 0.38},
        {shiftX: 12 * fwd, shiftY: -5, scaleX: 1.18, scaleY: 0.85, tilt: 0.08 * fwd, waveStartRatio: 0.56, waveAmp: 4.0, wavePhase: 2.9, chargeAlpha: 0.16},
        {shiftX: 13 * fwd, shiftY: -4, scaleX: 1.13, scaleY: 0.88, tilt: 0.05 * fwd, waveStartRatio: 0.56, waveAmp: 3.5, wavePhase: 4.1},
        {shiftX: 3 * fwd, shiftY: -1, scaleX: 0.97, scaleY: 1.03, tilt: -0.02 * fwd, waveStartRatio: 0.6, waveAmp: 2.4, wavePhase: 5.1},
        {shiftX: 0, shiftY: 0, scaleX: 1, scaleY: 1, tilt: 0, waveStartRatio: 0.6, waveAmp: 1.4, wavePhase: 5.9},
      ];
      for (let f = 0; f < 6; f++) {
        drawCell(2, f, atkPoses[f], (cctx, ox, oy) => {
          drawDirectionalStrikeBurst(cctx, ox, oy, fwd, f, palette, 'hydro');
        });
      }
      break;
    }

    case 'wheeled': {
      // ROW 0 — IDLE: crisp high-RPM chassis vibration + subtle exhaust puffs
      const vibY = [0, -1, 0, -2, 0, -1];
      const vibTilt = [0.008, -0.008, 0.012, -0.01, 0.008, -0.012];
      for (let f = 0; f < 6; f++) {
        drawCell(
          0,
          f,
          {
            shiftX: 0,
            shiftY: vibY[f],
            scaleX: f % 2 === 0 ? 1.015 : 0.99,
            scaleY: f % 2 === 0 ? 0.985 : 1.015,
            tilt: vibTilt[f] * fwd,
          },
          (cctx, ox, oy) => {
            if (f === 1 || f === 3 || f === 5) {
              const bx = backX(ox, (f - 1) * 2);
              cctx.globalAlpha = f === 5 ? 0.45 : 0.82;
              cctx.fillStyle = palette.isVehicleNeon ? '#FF2E93' : palette.secondary;
              cctx.fillRect(bx, oy + 92 - f * 2, 4, 3);
              cctx.fillStyle = palette.highlight;
              cctx.fillRect(bx + 1, oy + 92 - f * 2, 1, 1);
            }
          },
        );
      }
      // ROW 1 — MOVE: rolling wheel bounce + forward skew + steam/neon-pink/electric exhaust
      const rollY = [0, -3, -1, -4, -1, -2];
      for (let f = 0; f < 6; f++) {
        drawCell(
          1,
          f,
          {
            shiftX: Math.round(fwd * (3 + (f % 3) * 2)),
            shiftY: rollY[f],
            scaleX: f % 2 === 0 ? 1.06 : 1.02,
            scaleY: f % 2 === 0 ? 0.95 : 0.98,
            tilt: fwd * (f % 2 === 0 ? -0.025 : 0.015),
            skewX: fwd * -0.06,
          },
          (cctx, ox, oy) => {
            const bx = backX(ox, 2);
            cctx.fillStyle = palette.primary;
            cctx.fillRect(bx - fwd * 10, oy + 96, 13, 3);
            cctx.fillRect(bx - fwd * 14, oy + 88, 10, 2);
            cctx.fillStyle = palette.secondary;
            cctx.fillRect(bx - fwd * 6, oy + 82 - (f % 3) * 4, 4, 4);
            cctx.fillRect(bx - fwd * 14, oy + 94 - (f % 2) * 3, 4, 4);
            cctx.fillStyle = palette.highlight;
            cctx.fillRect(bx - fwd * 4, oy + 97, 5, 1);
          },
        );
      }
      // ROW 2 — ATTACK: rev-up rear dip -> turbocharged boost-ram lunge + bright exhaust flare!
      const atkPoses: ArchetypeBodyPose[] = [
        {shiftX: -5 * fwd, shiftY: 1, scaleX: 0.94, scaleY: 1.06, tilt: -0.07 * fwd, skewX: 0.06 * fwd, chargeAlpha: 0.2},
        {shiftX: -9 * fwd, shiftY: 2, scaleX: 0.9, scaleY: 1.1, tilt: -0.11 * fwd, skewX: 0.1 * fwd, chargeAlpha: 0.36},
        {shiftX: 13 * fwd, shiftY: -3, scaleX: 1.16, scaleY: 0.87, tilt: 0.05 * fwd, skewX: -0.13 * fwd, chargeAlpha: 0.16},
        {shiftX: 14 * fwd, shiftY: -2, scaleX: 1.12, scaleY: 0.9, tilt: 0.04 * fwd, skewX: -0.09 * fwd},
        {shiftX: 4 * fwd, shiftY: 0, scaleX: 0.97, scaleY: 1.03, tilt: 0.05 * fwd, skewX: 0.03 * fwd},
        {shiftX: 0, shiftY: 0, scaleX: 1, scaleY: 1, tilt: 0},
      ];
      for (let f = 0; f < 6; f++) {
        drawCell(2, f, atkPoses[f], (cctx, ox, oy) => {
          if (f === 1 || f === 2 || f === 3) {
            // Bright turbo exhaust flare behind chassis
            const bx = backX(ox, f === 1 ? 0 : 4);
            cctx.fillStyle = palette.primary;
            cctx.fillRect(bx - fwd * 12, oy + 86, 14, 7);
            cctx.fillStyle = palette.secondary;
            cctx.fillRect(bx - fwd * 16, oy + 88, 10, 4);
            cctx.fillStyle = '#ffffff';
            cctx.fillRect(bx - fwd * 6, oy + 88, 6, 3);
          }
          drawDirectionalStrikeBurst(cctx, ox, oy, fwd, f, palette, 'spark');
        });
      }
      break;
    }

    case 'winged_insect': {
      // ROW 0 — IDLE: rapid crisp wing-buzz / articulated skitter hover cadence
      const hoverY = [-4, -7, -5, -8, -5, -6];
      const buzzSX = [1.06, 0.96, 1.07, 0.95, 1.06, 0.96];
      for (let f = 0; f < 6; f++) {
        drawCell(
          0,
          f,
          {
            shiftX: f % 2 === 0 ? 1 : -1,
            shiftY: hoverY[f],
            scaleX: 1 + (f % 2 === 0 ? 0.02 : -0.02),
            scaleY: 1 + (f % 2 === 0 ? -0.02 : 0.02),
            tilt: (f % 2 === 0 ? 0.025 : -0.025) * fwd,
            upperBuzzScaleX: buzzSX[f],
            upperBuzzY: f % 2 === 0 ? -2 : 1,
          },
          (cctx, ox, oy) => {
            // Tiny crisp wing-buzz motion lines flanking upper corners
            cctx.globalAlpha = 0.65;
            cctx.fillStyle = palette.primary;
            const wy = oy + 40 + (f % 2) * 5;
            cctx.fillRect(ox + 20, wy, 6, 2);
            cctx.fillRect(ox + 100, wy + 2, 6, 2);
          },
        );
      }
      // ROW 1 — MOVE: darting hover/skitter with speed-line pixels behind
      const dartX = [2, 8, 5, 10, 6, 1];
      const dartY = [-5, -9, -4, -10, -6, -4];
      for (let f = 0; f < 6; f++) {
        drawCell(
          1,
          f,
          {
            shiftX: dartX[f] * fwd,
            shiftY: dartY[f],
            scaleX: 1.08,
            scaleY: 0.93,
            tilt: 0.07 * fwd,
            upperBuzzScaleX: f % 2 === 0 ? 1.1 : 0.92,
            upperBuzzY: f % 2 === 0 ? -3 : 1,
          },
          (cctx, ox, oy) => {
            const bx = backX(ox, 4);
            cctx.fillStyle = palette.primary;
            cctx.fillRect(bx - fwd * 12, oy + 50 + (f % 2) * 6, 14, 2);
            cctx.fillStyle = palette.secondary;
            cctx.fillRect(bx - fwd * 16, oy + 66 - (f % 2) * 5, 16, 2);
            cctx.fillStyle = palette.highlight;
            cctx.fillRect(bx - fwd * 8, oy + 78, 10, 2);
          },
        );
      }
      // ROW 2 — ATTACK: high rise -> snapping dive-strike / mandible lunge + spark burst
      const atkPoses: ArchetypeBodyPose[] = [
        {shiftX: -6 * fwd, shiftY: -9, scaleX: 0.92, scaleY: 1.08, tilt: -0.1 * fwd, upperBuzzScaleX: 1.1, chargeAlpha: 0.24},
        {shiftX: -10 * fwd, shiftY: -12, scaleX: 0.88, scaleY: 1.12, tilt: -0.14 * fwd, upperBuzzScaleX: 0.92, chargeAlpha: 0.42},
        {shiftX: 13 * fwd, shiftY: -2, scaleX: 1.18, scaleY: 0.84, tilt: 0.14 * fwd, upperBuzzScaleX: 1.12, chargeAlpha: 0.18},
        {shiftX: 12 * fwd, shiftY: -4, scaleX: 1.12, scaleY: 0.89, tilt: 0.09 * fwd, upperBuzzScaleX: 0.95},
        {shiftX: 3 * fwd, shiftY: -7, scaleX: 0.98, scaleY: 1.02, tilt: -0.02 * fwd, upperBuzzScaleX: 1.04},
        {shiftX: 0, shiftY: -5, scaleX: 1, scaleY: 1, tilt: 0, upperBuzzScaleX: 1.0},
      ];
      for (let f = 0; f < 6; f++) {
        drawCell(2, f, atkPoses[f], (cctx, ox, oy) => {
          drawDirectionalStrikeBurst(cctx, ox, oy, fwd, f, palette, 'spark');
        });
      }
      break;
    }

    case 'quadruped_hopper': {
      // ROW 0 — IDLE: elastic squash-and-stretch breathing (extra playful baby bounce for #152 Cog-Chimp)
      const isBabyHopper = spec.speciesId === 152;
      const bSX = isBabyHopper
        ? [1.0, 1.045, 0.96, 0.97, 1.05, 0.99]
        : [1.0, 1.03, 1.055, 1.03, 0.985, 0.98];
      const bSY = isBabyHopper
        ? [1.0, 0.955, 1.045, 1.03, 0.95, 1.01]
        : [1.0, 0.975, 0.952, 0.975, 1.02, 1.025];
      const babyIdleY = [0, 1, -4, -3, 1, 0];
      for (let f = 0; f < 6; f++) {
        drawCell(
          0,
          f,
          {
            shiftX: 0,
            shiftY: isBabyHopper ? babyIdleY[f] : 0,
            scaleX: bSX[f],
            scaleY: bSY[f],
            tilt:
              (isBabyHopper
                ? f === 2
                  ? 0.045
                  : f === 3
                    ? -0.04
                    : 0
                : f === 2
                  ? 0.018
                  : f === 5
                    ? -0.015
                    : 0) * fwd,
          },
          (cctx, ox, oy) => {
            if (f === 2 || f === 3) {
              drawPixelSparkCross(
                cctx,
                frontX(ox, -6),
                oy + 48 - (f - 2) * 4,
                palette.primary,
                palette.highlight,
                2,
              );
            }
          },
        );
      }
      // ROW 1 — MOVE: rhythmic trotting/hopping stride arc + stepped dust/elemental footstep pixels
      const hopFrames: ArchetypeBodyPose[] = [
        {shiftX: -2 * fwd, shiftY: 1, scaleX: 1.08, scaleY: 0.91, tilt: -0.04 * fwd},
        {shiftX: 3 * fwd, shiftY: -7, scaleX: 0.95, scaleY: 1.07, tilt: 0.07 * fwd},
        {shiftX: 7 * fwd, shiftY: -10, scaleX: 1.04, scaleY: 0.97, tilt: 0.04 * fwd},
        {shiftX: 5 * fwd, shiftY: -4, scaleX: 0.97, scaleY: 1.04, tilt: -0.03 * fwd},
        {shiftX: 1 * fwd, shiftY: 1, scaleX: 1.1, scaleY: 0.89, tilt: -0.05 * fwd},
        {shiftX: 0, shiftY: 0, scaleX: 0.99, scaleY: 1.01, tilt: 0},
      ];
      for (let f = 0; f < 6; f++) {
        drawCell(1, f, hopFrames[f], (cctx, ox, oy) => {
          if (f === 1 || f === 2 || f === 4) {
            const bx = backX(ox, f === 2 ? 6 : 1);
            cctx.fillStyle = palette.primary;
            cctx.fillRect(bx, oy + 102, 5, 4);
            cctx.fillRect(bx - fwd * 6, oy + 98, 4, 3);
            cctx.fillStyle = palette.secondary;
            cctx.fillRect(bx - fwd * 3, oy + 94, 3, 3);
            cctx.fillStyle = palette.highlight;
            cctx.fillRect(bx + 1, oy + 103, 2, 1);
          }
        });
      }
      // ROW 2 — ATTACK: coiled crouch-into-pounce lunge + fierce elemental slash flash
      const atkPoses: ArchetypeBodyPose[] = [
        {shiftX: -4 * fwd, shiftY: 2, scaleX: 1.09, scaleY: 0.88, tilt: -0.07 * fwd, chargeAlpha: 0.2},
        {shiftX: -9 * fwd, shiftY: 3, scaleX: 1.14, scaleY: 0.83, tilt: -0.11 * fwd, chargeAlpha: 0.38},
        {shiftX: 12 * fwd, shiftY: -8, scaleX: 1.16, scaleY: 0.88, tilt: 0.1 * fwd, chargeAlpha: 0.18},
        {shiftX: 13 * fwd, shiftY: -4, scaleX: 1.1, scaleY: 0.92, tilt: 0.06 * fwd},
        {shiftX: 3 * fwd, shiftY: 1, scaleX: 1.06, scaleY: 0.94, tilt: -0.03 * fwd},
        {shiftX: 0, shiftY: 0, scaleX: 1, scaleY: 1, tilt: 0},
      ];
      for (let f = 0; f < 6; f++) {
        drawCell(2, f, atkPoses[f], (cctx, ox, oy) => {
          drawDirectionalStrikeBurst(cctx, ox, oy, fwd, f, palette, 'slash');
        });
      }
      break;
    }

    case 'biped_warrior': {
      // ROW 0 — IDLE: grounded combat-ready chest rise
      const cSX = [1.0, 1.015, 1.03, 1.02, 0.99, 0.985];
      const cSY = [1.0, 1.018, 1.035, 1.018, 0.99, 0.985];
      for (let f = 0; f < 6; f++) {
        drawCell(
          0,
          f,
          {
            shiftX: 0,
            shiftY: f === 2 ? -1 : 0,
            scaleX: cSX[f],
            scaleY: cSY[f],
            tilt: (f === 2 ? 0.012 : f === 5 ? -0.012 : 0) * fwd,
            glintRatio: f === 3 ? 0.58 : undefined,
          },
          (cctx, ox, oy) => {
            if (f === 3) {
              drawPixelSparkCross(cctx, frontX(ox, -8), oy + 46, palette.primary, palette.highlight, 3);
            }
          },
        );
      }
      // ROW 1 — MOVE: alternating left/right stride-step tilt with impact pixels
      const stridePoses: ArchetypeBodyPose[] = [
        {shiftX: 1 * fwd, shiftY: -3, scaleX: 0.98, scaleY: 1.03, tilt: 0.065 * fwd},
        {shiftX: 4 * fwd, shiftY: 0, scaleX: 1.05, scaleY: 0.95, tilt: 0.025 * fwd},
        {shiftX: 2 * fwd, shiftY: 1, scaleX: 1.02, scaleY: 0.98, tilt: 0},
        {shiftX: 1 * fwd, shiftY: -3, scaleX: 0.98, scaleY: 1.03, tilt: -0.065 * fwd},
        {shiftX: 4 * fwd, shiftY: 0, scaleX: 1.05, scaleY: 0.95, tilt: -0.025 * fwd},
        {shiftX: 0, shiftY: 0, scaleX: 1.0, scaleY: 1.0, tilt: 0},
      ];
      for (let f = 0; f < 6; f++) {
        drawCell(1, f, stridePoses[f], (cctx, ox, oy) => {
          if (f === 1 || f === 4) {
            const footX = f === 1 ? ox + 50 : ox + 74;
            cctx.fillStyle = palette.primary;
            cctx.fillRect(footX, oy + 104, 6, 3);
            cctx.fillStyle = palette.secondary;
            cctx.fillRect(footX - fwd * 5, oy + 100, 4, 3);
          }
        });
      }
      // ROW 2 — ATTACK: wind-up lean-back -> decisive forward strike & elemental gleam
      const atkPoses: ArchetypeBodyPose[] = [
        {shiftX: -5 * fwd, shiftY: 0, scaleX: 0.94, scaleY: 1.05, tilt: -0.09 * fwd, chargeAlpha: 0.22},
        {shiftX: -10 * fwd, shiftY: 1, scaleX: 0.89, scaleY: 1.09, tilt: -0.14 * fwd, chargeAlpha: 0.4, glintRatio: 0.35},
        {shiftX: 13 * fwd, shiftY: -3, scaleX: 1.15, scaleY: 0.88, tilt: 0.11 * fwd, chargeAlpha: 0.18, glintRatio: 0.72},
        {shiftX: 12 * fwd, shiftY: -1, scaleX: 1.09, scaleY: 0.93, tilt: 0.07 * fwd},
        {shiftX: 3 * fwd, shiftY: 0, scaleX: 0.97, scaleY: 1.03, tilt: -0.02 * fwd},
        {shiftX: 0, shiftY: 0, scaleX: 1, scaleY: 1, tilt: 0},
      ];
      for (let f = 0; f < 6; f++) {
        drawCell(2, f, atkPoses[f], (cctx, ox, oy) => {
          drawDirectionalStrikeBurst(cctx, ox, oy, fwd, f, palette, 'slash');
        });
      }
      break;
    }

    case 'spectral_glitch': {
      // ROW 0 — IDLE: stepped figure-8 hover + ghostly translucent trail + occasional RGB slice shimmer
      const f8X = [0, 3, 2, 0, -3, -2];
      const f8Y = [-6, -9, -5, -3, -8, -5];
      for (let f = 0; f < 6; f++) {
        drawCell(
          0,
          f,
          {
            shiftX: f8X[f],
            shiftY: f8Y[f],
            scaleX: 1 + (f % 3 === 1 ? 0.03 : -0.015),
            scaleY: 1 + (f % 3 === 1 ? -0.025 : 0.02),
            tilt: f8X[f] * 0.012,
            ghostOffsetX: -f8X[f] * 1.4,
            ghostOffsetY: 3,
            ghostAlpha: 0.24,
            glitchSliceYRatio: f === 2 ? 0.38 : f === 5 ? 0.62 : undefined,
            glitchSliceShiftX: f === 2 ? 4 : f === 5 ? -4 : 0,
            chromaticJitterPx: f === 2 ? 2 : 0,
          },
          (cctx, ox, oy) => {
            if (f === 2 || f === 5) {
              cctx.fillStyle = palette.primary;
              cctx.fillRect(ox + 22, oy + 52 + f * 4, 8, 2);
              cctx.fillStyle = palette.secondary;
              cctx.fillRect(ox + 94, oy + 66 - f * 3, 8, 2);
            }
          },
        );
      }
      // ROW 1 — MOVE: phased hover-glide with spectral ghost trail & chromatic drift pixels
      for (let f = 0; f < 6; f++) {
        const ph = (f / 6) * Math.PI * 2;
        drawCell(
          1,
          f,
          {
            shiftX: Math.round(fwd * (6 + Math.sin(ph) * 3)),
            shiftY: Math.round(-7 - Math.cos(ph) * 3),
            scaleX: 1.07,
            scaleY: 0.94,
            tilt: fwd * 0.06,
            skewX: fwd * -0.07,
            ghostOffsetX: -fwd * 10,
            ghostOffsetY: 2,
            ghostAlpha: 0.36,
            glitchSliceYRatio: f === 1 || f === 4 ? 0.45 : undefined,
            glitchSliceShiftX: f === 1 ? 5 * fwd : f === 4 ? -4 * fwd : 0,
          },
          (cctx, ox, oy) => {
            const bx = backX(ox, 4 + (f % 3) * 3);
            cctx.fillStyle = palette.primary;
            cctx.fillRect(bx - fwd * 8, oy + 58 + (f % 2) * 8, 10, 2);
            cctx.fillStyle = palette.secondary;
            cctx.fillRect(bx - fwd * 12, oy + 76 - (f % 3) * 5, 8, 3);
          },
        );
      }
      // ROW 2 — ATTACK: phase-blink wind-up -> sudden surge + glitch burst
      const atkPoses: ArchetypeBodyPose[] = [
        {shiftX: -6 * fwd, shiftY: -7, scaleX: 0.88, scaleY: 1.12, tilt: -0.06 * fwd, chromaticJitterPx: 3, chargeAlpha: 0.25},
        {shiftX: -10 * fwd, shiftY: -9, scaleX: 0.78, scaleY: 1.18, tilt: -0.09 * fwd, chromaticJitterPx: 5, chargeAlpha: 0.45, glitchSliceYRatio: 0.42, glitchSliceShiftX: -6 * fwd},
        {shiftX: 14 * fwd, shiftY: -6, scaleX: 1.18, scaleY: 0.84, tilt: 0.09 * fwd, ghostOffsetX: -14 * fwd, ghostAlpha: 0.42, chromaticJitterPx: 3, chargeAlpha: 0.2},
        {shiftX: 11 * fwd, shiftY: -5, scaleX: 1.1, scaleY: 0.91, tilt: 0.05 * fwd, ghostOffsetX: -9 * fwd, ghostAlpha: 0.28},
        {shiftX: 3 * fwd, shiftY: -6, scaleX: 0.97, scaleY: 1.03, tilt: -0.02 * fwd},
        {shiftX: 0, shiftY: -6, scaleX: 1, scaleY: 1, tilt: 0},
      ];
      for (let f = 0; f < 6; f++) {
        drawCell(2, f, atkPoses[f], (cctx, ox, oy) => {
          drawDirectionalStrikeBurst(cctx, ox, oy, fwd, f, palette, 'glitch');
        });
      }
      break;
    }

    case 'flora_crystal': {
      // ROW 0 — IDLE: faceted light-glint / swaying foliage shimmer pixels
      const swayTilt = [-0.028, -0.01, 0.018, 0.028, 0.01, -0.018];
      for (let f = 0; f < 6; f++) {
        drawCell(
          0,
          f,
          {
            shiftX: 0,
            shiftY: 0,
            scaleX: 1 + (f === 2 ? 0.03 : f === 5 ? -0.02 : 0),
            scaleY: 1 + (f === 2 ? -0.025 : f === 5 ? 0.025 : 0),
            tilt: swayTilt[f],
            glintRatio: f >= 1 && f <= 4 ? 0.15 + (f - 1) * 0.24 : undefined,
          },
          (cctx, ox, oy) => {
            if (f === 1 || f === 3 || f === 4) {
              const gx = ox + 42 + f * 11;
              const gy = oy + 44 + (f % 2) * 14;
              drawPixelSparkCross(cctx, gx, gy, palette.primary, palette.highlight, 3);
            }
          },
        );
      }
      // ROW 1 — MOVE: sturdy hop/rumble stride scattering crystal/ember/leaf motes
      const rumblePoses: ArchetypeBodyPose[] = [
        {shiftX: -1 * fwd, shiftY: 1, scaleX: 1.08, scaleY: 0.92, tilt: -0.03 * fwd},
        {shiftX: 3 * fwd, shiftY: -6, scaleX: 0.96, scaleY: 1.05, tilt: 0.05 * fwd},
        {shiftX: 6 * fwd, shiftY: -7, scaleX: 1.02, scaleY: 0.98, tilt: 0.03 * fwd},
        {shiftX: 4 * fwd, shiftY: -2, scaleX: 0.98, scaleY: 1.02, tilt: -0.02 * fwd},
        {shiftX: 1 * fwd, shiftY: 2, scaleX: 1.1, scaleY: 0.89, tilt: -0.04 * fwd},
        {shiftX: 0, shiftY: 0, scaleX: 1, scaleY: 1, tilt: 0},
      ];
      for (let f = 0; f < 6; f++) {
        drawCell(1, f, rumblePoses[f], (cctx, ox, oy) => {
          if (f === 1 || f === 2 || f === 4) {
            const bx = backX(ox, f * 2);
            cctx.fillStyle = palette.primary;
            cctx.fillRect(bx, oy + 96 - f * 3, 4, 4);
            cctx.fillStyle = palette.secondary;
            cctx.fillRect(bx - fwd * 7, oy + 102 - (f % 2) * 4, 4, 3);
            cctx.fillStyle = palette.highlight;
            cctx.fillRect(bx + 1, oy + 97 - f * 3, 1, 1);
          }
        });
      }
      // ROW 2 — ATTACK: kinetic brace -> kinetic crystal/ember burst strike
      const atkPoses: ArchetypeBodyPose[] = [
        {shiftX: -4 * fwd, shiftY: 2, scaleX: 1.08, scaleY: 0.91, tilt: -0.06 * fwd, glintRatio: 0.3, chargeAlpha: 0.22},
        {shiftX: -8 * fwd, shiftY: 3, scaleX: 1.13, scaleY: 0.86, tilt: -0.1 * fwd, glintRatio: 0.65, chargeAlpha: 0.4},
        {shiftX: 11 * fwd, shiftY: -5, scaleX: 1.15, scaleY: 0.87, tilt: 0.08 * fwd, chargeAlpha: 0.18},
        {shiftX: 10 * fwd, shiftY: -2, scaleX: 1.09, scaleY: 0.93, tilt: 0.05 * fwd},
        {shiftX: 2 * fwd, shiftY: 1, scaleX: 1.04, scaleY: 0.96, tilt: -0.02 * fwd},
        {shiftX: 0, shiftY: 0, scaleX: 1, scaleY: 1, tilt: 0},
      ];
      for (let f = 0; f < 6; f++) {
        drawCell(2, f, atkPoses[f], (cctx, ox, oy) => {
          drawDirectionalStrikeBurst(cctx, ox, oy, fwd, f, palette, 'kinetic');
        });
      }
      break;
    }

    case 'divine_radiance': {
      // Orbiting celestial gold-cyan (ORI/Gods) or crimson-magenta (VIR/Calamity) pixel motes!
      const drawOrbitMotes = (
        cctx: CanvasRenderingContext2D,
        ox: number,
        oy: number,
        angleBase: number,
        radiusScale: number,
        isBehind: boolean,
      ) => {
        const cx = ox + 64;
        const cy = oy + 62;
        const rx = 46 * radiusScale;
        const ry = 22 * radiusScale;
        for (let i = 0; i < 4; i++) {
          const ang = angleBase + (i * Math.PI) / 2;
          const sinA = Math.sin(ang);
          if (isBehind ? sinA >= 0 : sinA < 0) continue;
          const mx = Math.round(cx + Math.cos(ang) * rx);
          const my = Math.round(cy + sinA * ry);
          const col = i % 2 === 0 ? palette.primary : palette.secondary;
          cctx.fillStyle = col;
          cctx.fillRect(mx - 2, my - 2, 4, 4);
          cctx.fillStyle = palette.highlight;
          cctx.fillRect(mx - 1, my - 1, 2, 2);
        }
      };

      // ROW 0 — IDLE: regal levitating pulse + orbiting celestial/viral motes
      const levY = [-5, -7, -9, -8, -6, -4];
      for (let f = 0; f < 6; f++) {
        const ang = (f / 6) * Math.PI * 2;
        drawCell(
          0,
          f,
          {
            shiftX: 0,
            shiftY: levY[f],
            scaleX: 1 + Math.sin(ang) * 0.025,
            scaleY: 1 - Math.sin(ang) * 0.02,
            tilt: Math.sin(ang) * 0.02,
            glintRatio: f === 2 ? 0.42 : f === 3 ? 0.66 : undefined,
          },
          (cctx, ox, oy) => drawOrbitMotes(cctx, ox, oy, ang, 1.0, false),
          (cctx, ox, oy) => drawOrbitMotes(cctx, ox, oy, ang, 1.0, true),
        );
      }

      // ROW 1 — MOVE: gliding aura surge + trailing radiant/viral comet motes
      for (let f = 0; f < 6; f++) {
        const ang = (f / 6) * Math.PI * 2 + 0.4;
        drawCell(
          1,
          f,
          {
            shiftX: Math.round(fwd * (5 + Math.sin(ang) * 3)),
            shiftY: Math.round(-8 - Math.cos(ang) * 2),
            scaleX: 1.06,
            scaleY: 0.96,
            tilt: fwd * 0.055,
            ghostOffsetX: -fwd * 9,
            ghostOffsetY: 1,
            ghostAlpha: 0.3,
          },
          (cctx, ox, oy) => {
            drawOrbitMotes(cctx, ox, oy, ang * 1.2, 1.05, false);
            const bx = backX(ox, 4 + (f % 3) * 3);
            cctx.fillStyle = palette.primary;
            cctx.fillRect(bx - fwd * 10, oy + 54, 12, 3);
            cctx.fillStyle = palette.secondary;
            cctx.fillRect(bx - fwd * 14, oy + 72, 14, 3);
            cctx.fillStyle = palette.highlight;
            cctx.fillRect(bx - fwd * 6, oy + 63, 8, 2);
          },
          (cctx, ox, oy) => drawOrbitMotes(cctx, ox, oy, ang * 1.2, 1.05, true),
        );
      }

      // ROW 2 — ATTACK: regal core-flare ascension -> radiant starburst strike
      const atkPoses: ArchetypeBodyPose[] = [
        {shiftX: -5 * fwd, shiftY: -9, scaleX: 0.93, scaleY: 1.08, tilt: -0.06 * fwd, chargeAlpha: 0.28},
        {shiftX: -9 * fwd, shiftY: -12, scaleX: 0.89, scaleY: 1.13, tilt: -0.09 * fwd, chargeAlpha: 0.5, glintRatio: 0.5},
        {shiftX: 13 * fwd, shiftY: -7, scaleX: 1.16, scaleY: 0.87, tilt: 0.08 * fwd, ghostOffsetX: -12 * fwd, ghostAlpha: 0.35, chargeAlpha: 0.24},
        {shiftX: 11 * fwd, shiftY: -6, scaleX: 1.1, scaleY: 0.92, tilt: 0.05 * fwd, ghostOffsetX: -7 * fwd, ghostAlpha: 0.22},
        {shiftX: 3 * fwd, shiftY: -6, scaleX: 0.98, scaleY: 1.02, tilt: -0.02 * fwd},
        {shiftX: 0, shiftY: -5, scaleX: 1, scaleY: 1, tilt: 0},
      ];
      for (let f = 0; f < 6; f++) {
        const ang = (f / 6) * Math.PI * 2;
        const rScale = f === 1 ? 0.72 : f === 2 || f === 3 ? 1.16 : 1.0;
        drawCell(
          2,
          f,
          atkPoses[f],
          (cctx, ox, oy) => {
            drawOrbitMotes(cctx, ox, oy, ang * 1.5, rScale, false);
            drawDirectionalStrikeBurst(cctx, ox, oy, fwd, f, palette, 'flare');
          },
          (cctx, ox, oy) => drawOrbitMotes(cctx, ox, oy, ang * 1.5, rScale, true),
        );
      }
      break;
    }

    default: {
      // Safe fallback (never reached since all 10 archetypes are explicitly handled)
      for (let f = 0; f < 6; f++) {
        drawCell(0, f, {shiftX: 0, shiftY: 0, scaleX: 1, scaleY: 1, tilt: 0});
        drawCell(1, f, {shiftX: 0, shiftY: -2, scaleX: 1, scaleY: 1, tilt: 0});
        drawCell(2, f, {shiftX: 0, shiftY: 0, scaleX: 1, scaleY: 1, tilt: 0});
      }
      break;
    }
  }

  // =========================================================================
  // UNIVERSAL ROW 3 — HURT (4 frames, 12 FPS, one-shot non-looping):
  // F0: Peak white silhouette hit flash + directional recoil tilt + hit spark
  // F1: Secondary tinted hit flash hold + recoil
  // F2: Crisp RGB / dual-type chromatic pixel-jitter offset + glitch ticks
  // F3: Clean recovery settle
  // =========================================================================
  const hurtPoses: ReadonlyArray<ArchetypeBodyPose> = [
    {
      shiftX: -9 * fwd,
      shiftY: -2,
      scaleX: 0.89,
      scaleY: 1.11,
      tilt: -0.16 * fwd,
      hitFlashAlpha: 0.84,
    },
    {
      shiftX: -7 * fwd,
      shiftY: -1,
      scaleX: 0.93,
      scaleY: 1.07,
      tilt: -0.12 * fwd,
      hitFlashAlpha: 0.5,
    },
    {
      shiftX: -3 * fwd,
      shiftY: 0,
      scaleX: 0.98,
      scaleY: 1.02,
      tilt: -0.045 * fwd,
      chromaticJitterPx: 4,
    },
    {
      shiftX: 0,
      shiftY: 0,
      scaleX: 1.01,
      scaleY: 0.99,
      tilt: 0.015 * fwd,
    },
  ];

  for (let f = 0; f < 4; f++) {
    drawCell(3, f, hurtPoses[f], (cctx, ox, oy) => {
      if (f === 0) {
        drawPixelSparkCross(cctx, frontX(ox, -4), oy + 48, '#ffffff', '#ffffff', 3);
        cctx.fillStyle = palette.primary;
        cctx.fillRect(frontX(ox, 2), oy + 58, 3, 3);
        cctx.fillRect(backX(ox, 4), oy + 86, 3, 3);
      } else if (f === 2) {
        cctx.fillStyle = palette.primary;
        cctx.fillRect(ox + 22, oy + 58, 9, 2);
        cctx.fillStyle = palette.secondary;
        cctx.fillRect(ox + 90, oy + 76, 9, 2);
      }
    });
  }

  const outW = base.w;
  const outH = base.h;
  base.canvas.width = 0;
  base.canvas.height = 0;

  return {
    speciesId: spec.speciesId,
    archetype: spec.archetype,
    sourceImage: source,
    canvas: atlasCanvas,
    cols,
    rows,
    cellW,
    cellH,
    spriteDrawW: outW,
    spriteDrawH: outH,
    spriteAspectRatio: outW / Math.max(1, outH),
    states,
    pixelArt: spec.pixelArt ?? true,
    isBaked: true,
  };
}

// ============================================================================
// REGISTER ALL PNGMONS IN MONSTER_ROSTER (#1-#155) + FINAL BOSS (999)
// ============================================================================

const ARCHETYPE_TIMINGS: Record<
  SpriteSheetArchetype,
  Record<SpriteSheetAnimState, SpriteSheetStateConfig>
> = {
  cephalopod: {
    idle: {row: 0, frames: 6, fps: 6, loop: true, anchorY: 0.86},
    move: {row: 1, frames: 6, fps: 10, loop: true, anchorY: 0.86},
    attack: {row: 2, frames: 6, fps: 14, loop: false, anchorY: 0.86},
    hurt: {row: 3, frames: 4, fps: 12, loop: false, anchorY: 0.86},
  },
  serpent: {
    idle: {row: 0, frames: 6, fps: 7, loop: true, anchorY: 0.86},
    move: {row: 1, frames: 6, fps: 11, loop: true, anchorY: 0.86},
    attack: {row: 2, frames: 6, fps: 14, loop: false, anchorY: 0.86},
    hurt: {row: 3, frames: 4, fps: 12, loop: false, anchorY: 0.86},
  },
  aquatic: {
    idle: {row: 0, frames: 6, fps: 6, loop: true, anchorY: 0.86},
    move: {row: 1, frames: 6, fps: 10, loop: true, anchorY: 0.86},
    attack: {row: 2, frames: 6, fps: 14, loop: false, anchorY: 0.86},
    hurt: {row: 3, frames: 4, fps: 12, loop: false, anchorY: 0.86},
  },
  wheeled: {
    idle: {row: 0, frames: 6, fps: 10, loop: true, anchorY: 0.86},
    move: {row: 1, frames: 6, fps: 12, loop: true, anchorY: 0.86},
    attack: {row: 2, frames: 6, fps: 14, loop: false, anchorY: 0.86},
    hurt: {row: 3, frames: 4, fps: 12, loop: false, anchorY: 0.86},
  },
  winged_insect: {
    idle: {row: 0, frames: 6, fps: 10, loop: true, anchorY: 0.86},
    move: {row: 1, frames: 6, fps: 12, loop: true, anchorY: 0.86},
    attack: {row: 2, frames: 6, fps: 15, loop: false, anchorY: 0.86},
    hurt: {row: 3, frames: 4, fps: 12, loop: false, anchorY: 0.86},
  },
  quadruped_hopper: {
    idle: {row: 0, frames: 6, fps: 6, loop: true, anchorY: 0.86},
    move: {row: 1, frames: 6, fps: 11, loop: true, anchorY: 0.86},
    attack: {row: 2, frames: 6, fps: 14, loop: false, anchorY: 0.86},
    hurt: {row: 3, frames: 4, fps: 12, loop: false, anchorY: 0.86},
  },
  biped_warrior: {
    idle: {row: 0, frames: 6, fps: 6, loop: true, anchorY: 0.86},
    move: {row: 1, frames: 6, fps: 10, loop: true, anchorY: 0.86},
    attack: {row: 2, frames: 6, fps: 14, loop: false, anchorY: 0.86},
    hurt: {row: 3, frames: 4, fps: 12, loop: false, anchorY: 0.86},
  },
  spectral_glitch: {
    idle: {row: 0, frames: 6, fps: 7, loop: true, anchorY: 0.86},
    move: {row: 1, frames: 6, fps: 11, loop: true, anchorY: 0.86},
    attack: {row: 2, frames: 6, fps: 15, loop: false, anchorY: 0.86},
    hurt: {row: 3, frames: 4, fps: 12, loop: false, anchorY: 0.86},
  },
  flora_crystal: {
    idle: {row: 0, frames: 6, fps: 6, loop: true, anchorY: 0.86},
    move: {row: 1, frames: 6, fps: 10, loop: true, anchorY: 0.86},
    attack: {row: 2, frames: 6, fps: 14, loop: false, anchorY: 0.86},
    hurt: {row: 3, frames: 4, fps: 12, loop: false, anchorY: 0.86},
  },
  divine_radiance: {
    idle: {row: 0, frames: 6, fps: 7, loop: true, anchorY: 0.86},
    move: {row: 1, frames: 6, fps: 10, loop: true, anchorY: 0.86},
    attack: {row: 2, frames: 6, fps: 14, loop: false, anchorY: 0.86},
    hurt: {row: 3, frames: 4, fps: 12, loop: false, anchorY: 0.86},
  },
};

function registerAllSpeciesSpriteSheets(): void {
  for (const sp of MONSTER_ROSTER) {
    const speciesId = sp.id;
    const archetype = getSpeciesSpriteSheetArchetype(speciesId);
    const baseStates = ARCHETYPE_TIMINGS[archetype];
    const states =
      speciesId === 152
        ? {
            ...baseStates,
            idle: {...baseStates.idle, fps: 7},
            move: {...baseStates.move, fps: 12},
          }
        : speciesId === 153
          ? {
              ...baseStates,
              idle: {...baseStates.idle, fps: 7},
              move: {...baseStates.move, fps: 11},
              attack: {...baseStates.attack, fps: 15},
            }
          : baseStates;
    registerSpeciesSpriteSheet({
      speciesId,
      archetype,
      cols: 6,
      rows: 4,
      cellW: 128,
      cellH: 128,
      pixelArt: true,
      states,
      bake:
        archetype === 'cephalopod'
          ? bakeCephalopodSpriteSheet
          : bakeArchetypeSpriteSheet,
    });
  }
  registerSpeciesSpriteSheet({
    speciesId: FINAL_BOSS_SPECIES_ID,
    archetype: 'divine_radiance',
    cols: 6,
    rows: 4,
    cellW: 128,
    cellH: 128,
    pixelArt: true,
    states: ARCHETYPE_TIMINGS.divine_radiance,
    bake: bakeArchetypeSpriteSheet,
  });
}

registerAllSpeciesSpriteSheets();
