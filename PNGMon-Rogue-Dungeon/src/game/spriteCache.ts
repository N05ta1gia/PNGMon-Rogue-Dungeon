// tslint:disable
/* eslint-disable */

/**
 * Studio-grade Multi-Step Mipmap + Opaque-Bounds Trim Sprite Cache.
 *
 * Root cause eliminated:
 * Drawing 600-850px high-detail pixel-art PNGs directly into 52-96px tiles with
 * `imageSmoothingEnabled = false` drops >92% of pixels arbitrarily, destroying
 * dark outlines, faces, and eyes into crusty broken dots.
 *
 * This module computes each loaded PNG's exact opaque bounding box ONCE (with
 * 2px transparent padding) and builds multi-step 2x-halved mipmaps (`mip256`
 * for UI/Bosses and `mip128` for dungeon tiles) using high-quality smoothing.
 * All `getImageData()` bounds scans are wrapped in `try/catch` so CORS-fallback
 * images degrade seamlessly with zero crashes.
 */

export interface TrimmedSpriteMipmap {
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  trimmedWidth: number;
  trimmedHeight: number;
  trimmedAspectRatio: number;
  mip256: HTMLCanvasElement | null;
  mip128: HTMLCanvasElement | null;
  tainted: boolean;
  source: HTMLImageElement;
}

const mipmapCache = new Map<string, TrimmedSpriteMipmap>();
let scratchBoundsCanvas: HTMLCanvasElement | null = null;

// Per-frame lazy mipmap generation budget so bulk 1K PNG loads NEVER block the main thread (>16ms)
const MAX_MIPMAPS_PER_FRAME = 1;
const MAX_MIPMAP_MS_PER_FRAME = 6;
let mipmapFrameBucket = -1;
let mipmapsBuiltThisFrame = 0;
let mipmapMsThisFrame = 0;

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function canBuildMipmapThisFrame(): boolean {
  const bucket = Math.floor(nowMs() / 16);
  if (bucket !== mipmapFrameBucket) {
    mipmapFrameBucket = bucket;
    mipmapsBuiltThisFrame = 0;
    mipmapMsThisFrame = 0;
  }
  return (
    mipmapsBuiltThisFrame < MAX_MIPMAPS_PER_FRAME &&
    mipmapMsThisFrame < MAX_MIPMAP_MS_PER_FRAME
  );
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function getEffectiveDpr(dprOverride?: number): number {
  if (typeof dprOverride === 'number' && Number.isFinite(dprOverride) && dprOverride > 0) {
    return Math.min(dprOverride, 2);
  }
  if (typeof window === 'undefined') return 1;
  return Math.min(window.devicePixelRatio || 1, 2);
}

/**
 * Scans the opaque bounding box of `img` once on a compact offscreen canvas
 * (longest side <= 192px) and maps it back to exact source pixel coordinates
 * with 2px clean transparent padding on each side.
 */
function detectOpaqueBounds(img: HTMLImageElement): {
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  tainted: boolean;
} {
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;
  const fullBounds = {
    cropX: 0,
    cropY: 0,
    cropW: natW,
    cropH: natH,
    tainted: false,
  };

  if (typeof document === 'undefined' || natW <= 0 || natH <= 0) {
    return fullBounds;
  }

  try {
    const maxSample = 128;
    const scale = Math.min(1, maxSample / Math.max(natW, natH));
    const sw = Math.max(8, Math.round(natW * scale));
    const sh = Math.max(8, Math.round(natH * scale));

    if (!scratchBoundsCanvas) {
      scratchBoundsCanvas = document.createElement('canvas');
    }
    if (scratchBoundsCanvas.width !== sw || scratchBoundsCanvas.height !== sh) {
      scratchBoundsCanvas.width = sw;
      scratchBoundsCanvas.height = sh;
    }
    const ctx = scratchBoundsCanvas.getContext('2d', {
      willReadFrequently: true,
    });
    if (!ctx) return fullBounds;

    ctx.clearRect(0, 0, sw, sh);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, sw, sh);

    const data = ctx.getImageData(0, 0, sw, sh).data;
    let minX = sw;
    let maxX = -1;
    let minY = sh;
    let maxY = -1;

    for (let y = 0; y < sh; y++) {
      const rowOff = y * sw * 4;
      for (let x = 0; x < sw; x++) {
        if (data[rowOff + x * 4 + 3] >= 18) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      return fullBounds;
    }

    // Map sample bounds back to full source pixel space with 2px transparent pad
    const invX = natW / sw;
    const invY = natH / sh;
    const padPx = 2;
    const sx0 = clamp(Math.floor(minX * invX) - padPx, 0, natW - 1);
    const sy0 = clamp(Math.floor(minY * invY) - padPx, 0, natH - 1);
    const sx1 = clamp(Math.ceil((maxX + 1) * invX) + padPx, sx0 + 1, natW);
    const sy1 = clamp(Math.ceil((maxY + 1) * invY) + padPx, sy0 + 1, natH);

    return {
      cropX: sx0,
      cropY: sy0,
      cropW: Math.max(1, sx1 - sx0),
      cropH: Math.max(1, sy1 - sy0),
      tainted: false,
    };
  } catch {
    // Reset shared scratch canvas so one cross-origin non-CORS image never
    // permanently taints future bounds scans for CORS-clean images.
    scratchBoundsCanvas = null;
    return {...fullBounds, tainted: true};
  }
}

/**
 * Multi-step 2x-halving high-quality downscaler.
 * Never downscales more than 2x in a single draw pass so fine dark pixel
 * outlines, eyes, and shading stay razor-sharp at 128px and 256px.
 */
function buildMultiStepCanvas(
  source: HTMLImageElement | HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  maxTargetDim: number,
): HTMLCanvasElement {
  const longest = Math.max(sw, sh);
  const scale = longest > maxTargetDim ? maxTargetDim / longest : 1;
  const targetW = Math.max(1, Math.round(sw * scale));
  const targetH = Math.max(1, Math.round(sh * scale));

  // If <= 2x reduction, a single high-quality pass is already optimal
  if (sw <= targetW * 2 && sh <= targetH * 2) {
    const out = document.createElement('canvas');
    out.width = targetW;
    out.height = targetH;
    const ctx = out.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, sx, sy, sw, sh, 0, 0, targetW, targetH);
    }
    return out;
  }

  // First pass: crop + halve at most 2x
  let curW = Math.max(targetW, Math.round(sw * 0.5));
  let curH = Math.max(targetH, Math.round(sh * 0.5));
  let curCanvas = document.createElement('canvas');
  curCanvas.width = curW;
  curCanvas.height = curH;
  const firstCtx = curCanvas.getContext('2d');
  if (firstCtx) {
    firstCtx.imageSmoothingEnabled = true;
    firstCtx.imageSmoothingQuality = 'high';
    firstCtx.drawImage(source, sx, sy, sw, sh, 0, 0, curW, curH);
  }

  // Subsequent 2x halving passes until reaching exact targetW x targetH
  while (curW > targetW * 2 || curH > targetH * 2) {
    const nextW = Math.max(targetW, Math.round(curW * 0.5));
    const nextH = Math.max(targetH, Math.round(curH * 0.5));
    const nextCanvas = document.createElement('canvas');
    nextCanvas.width = nextW;
    nextCanvas.height = nextH;
    const nCtx = nextCanvas.getContext('2d');
    if (nCtx) {
      nCtx.imageSmoothingEnabled = true;
      nCtx.imageSmoothingQuality = 'high';
      nCtx.drawImage(curCanvas, 0, 0, curW, curH, 0, 0, nextW, nextH);
    }
    curCanvas = nextCanvas;
    curW = nextW;
    curH = nextH;
  }

  if (curW === targetW && curH === targetH) {
    return curCanvas;
  }

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = targetW;
  finalCanvas.height = targetH;
  const fCtx = finalCanvas.getContext('2d');
  if (fCtx) {
    fCtx.imageSmoothingEnabled = true;
    fCtx.imageSmoothingQuality = 'high';
    fCtx.drawImage(curCanvas, 0, 0, curW, curH, 0, 0, targetW, targetH);
  }
  return finalCanvas;
}

/**
 * Returns the cached trimmed + multi-step mipmapped entry for any loaded HTMLImageElement.
 * Runs opaque bounds detection + mipmap generation strictly ONCE per image.
 */
export function getTrimmedMipmap(
  img: HTMLImageElement | null | undefined,
  keyHint?: string,
): TrimmedSpriteMipmap | null {
  if (!img || !img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    return null;
  }
  if (typeof document === 'undefined') return null;

  const key = `${img.currentSrc || img.src || keyHint || ''}:${img.naturalWidth}x${img.naturalHeight}`;
  const cached = mipmapCache.get(key);
  if (cached && cached.source === img) return cached;

  // Enforce strict per-frame build budget so multiple newly-loaded 1K PNGs yield cleanly across frames
  if (!canBuildMipmapThisFrame()) {
    return null;
  }

  const t0 = nowMs();
  const {cropX, cropY, cropW, cropH, tainted} = detectOpaqueBounds(img);
  let mip256: HTMLCanvasElement | null = null;
  let mip128: HTMLCanvasElement | null = null;

  if (!tainted) {
    try {
      mip256 = buildMultiStepCanvas(img, cropX, cropY, cropW, cropH, 256);
      mip128 = buildMultiStepCanvas(
        mip256,
        0,
        0,
        mip256.width,
        mip256.height,
        128,
      );
    } catch {
      mip256 = null;
      mip128 = null;
    }
  }
  mipmapsBuiltThisFrame += 1;
  mipmapMsThisFrame += Math.max(0, nowMs() - t0);

  const entry: TrimmedSpriteMipmap = {
    cropX,
    cropY,
    cropW,
    cropH,
    trimmedWidth: cropW,
    trimmedHeight: cropH,
    trimmedAspectRatio: cropW / Math.max(1, cropH),
    mip256,
    mip128,
    tainted,
    source: img,
  };
  mipmapCache.set(key, entry);
  return entry;
}

/**
 * Picks the optimal mipmap level for the requested logical destination size
 * and device pixel ratio so sprites are always crisp without over-filtering.
 * Cross-origin non-CORS images seamlessly draw directly from `entry.source`.
 */
export function selectBestMipSource(
  entry: TrimmedSpriteMipmap,
  destW: number,
  destH: number,
  dpr?: number,
): {
  drawable: HTMLCanvasElement | HTMLImageElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
} {
  const effectiveDpr = getEffectiveDpr(dpr);
  const physMax = Math.max(destW, destH) * effectiveDpr;

  if (physMax <= 128 && entry.mip128) {
    return {
      drawable: entry.mip128,
      sx: 0,
      sy: 0,
      sw: entry.mip128.width,
      sh: entry.mip128.height,
    };
  }
  if (physMax <= 256 && entry.mip256) {
    return {
      drawable: entry.mip256,
      sx: 0,
      sy: 0,
      sw: entry.mip256.width,
      sh: entry.mip256.height,
    };
  }
  return {
    drawable: entry.source,
    sx: entry.cropX,
    sy: entry.cropY,
    sw: entry.cropW,
    sh: entry.cropH,
  };
}

/**
 * Computes generous aspect-ratio-preserving sprite dimensions using the exact
 * trimmed opaque aspect ratio (removing wasted transparent margins).
 */
export function computeTrimmedFitBox(
  img: HTMLImageElement | HTMLCanvasElement | null | undefined,
  fallbackRatio: number,
  maxW: number,
  maxH: number,
  keyHint?: string,
): {w: number; h: number} {
  let ratio = fallbackRatio;
  if (img) {
    if ('naturalWidth' in img) {
      const entry = getTrimmedMipmap(img, keyHint);
      if (entry) {
        ratio = entry.trimmedAspectRatio;
      } else if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
        ratio = img.naturalWidth / img.naturalHeight;
      }
    } else if (img.width > 0 && img.height > 0) {
      ratio = img.width / img.height;
    }
  }
  const safeRatio = Number.isFinite(ratio) && ratio > 0 ? ratio : 1;
  if (safeRatio >= maxW / maxH) {
    return {w: maxW, h: maxW / safeRatio};
  }
  return {w: maxH * safeRatio, h: maxH};
}

/**
 * Draws any static PNG asset (Town Hub buildings, Dungeon Portal, Cyber Data Chests,
 * Pickups) using the cached trimmed multi-step mipmap at full retina smoothing quality.
 */
export function drawCrispMipmappedAsset(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement | null | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  fallbackDraw?: (ctx: CanvasRenderingContext2D) => void,
  dpr?: number,
): boolean {
  if (!img) {
    if (fallbackDraw) fallbackDraw(ctx);
    return false;
  }

  const isHtmlImage = 'naturalWidth' in img;
  const imgValid = isHtmlImage
    ? img.complete && img.naturalWidth > 0 && img.naturalHeight > 0
    : img.width > 0 && img.height > 0;
  if (!imgValid) {
    if (fallbackDraw) fallbackDraw(ctx);
    return false;
  }

  const prevSmooth = ctx.imageSmoothingEnabled;
  const prevQuality = ctx.imageSmoothingQuality;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (isHtmlImage) {
    try {
      const entry = getTrimmedMipmap(img);
      if (entry) {
        const pick = selectBestMipSource(entry, w, h, dpr);
        ctx.drawImage(
          pick.drawable,
          pick.sx,
          pick.sy,
          pick.sw,
          pick.sh,
          x,
          y,
          w,
          h,
        );
        ctx.imageSmoothingEnabled = prevSmooth;
        ctx.imageSmoothingQuality = prevQuality;
        return true;
      }
    } catch {
      // Fall through to direct raw HTMLImageElement draw below
    }
  }

  try {
    ctx.drawImage(img, x, y, w, h);
    ctx.imageSmoothingEnabled = prevSmooth;
    ctx.imageSmoothingQuality = prevQuality;
    return true;
  } catch {
    ctx.imageSmoothingEnabled = prevSmooth;
    ctx.imageSmoothingQuality = prevQuality;
    if (fallbackDraw) fallbackDraw(ctx);
    return false;
  }
}
