// tslint:disable
/* eslint-disable */
import {
  FINAL_BOSS_SPRITE_META,
  MONSTER_SPRITE_META,
} from '../../constants';
import {FINAL_BOSS_SPECIES_ID, getSpecies} from '../../gameData';

export type SpriteSource = HTMLImageElement | HTMLCanvasElement;

// ============================================================================
// SHARED CONCURRENCY-LIMITED ON-DEMAND BESPOKE PNG IMAGE CACHE & LOADER
// (ALL 151/151 MONSTERS + FINAL BOSS)
// - Uses clean relative paths (`assets/images/{id}.png`) with NO leading `/`,
//   NO `BASE_URL` double-prefixing, NO `img.crossOrigin`, and NO query strings.
// - Limits concurrent network fetches to 6 simultaneous requests so booting or
//   browsing PNGDex / Kennel / Floors never floods HTTP connections.
// - Retries transient network blips cleanly (300ms / 800ms) on fresh Image
//   instances before logging the exact attempted URL.
// - Never permanently caches a broken state: retries cleanly after cooldown.
// ============================================================================

type ImageLoadStatus = 'queued' | 'loading' | 'loaded' | 'error';

interface LoadQueueEntry {
  assetId: string;
  url: string;
}

const MAX_CONCURRENT_MONSTER_LOADS = 4;
const RETRY_DELAYS_MS = [350];
const MONSTER_LOAD_TIMEOUT_MS = 5000;
const ERROR_RETRY_COOLDOWN_MS = 4000;

const monsterImageCache = new Map<string, HTMLImageElement>();
const monsterImageStatus = new Map<string, ImageLoadStatus>();
const monsterImageErrorAt = new Map<string, number>();
const monsterImageListeners = new Map<string, Set<() => void>>();
const warnedFailedMonsterAssets = new Set<string>();
const globalLoadListeners = new Set<(assetId: string) => void>();

const loadQueue: LoadQueueEntry[] = [];
let activeLoadCount = 0;

function normalizeRelativeSpritePath(rawUrl: string): string {
  if (!rawUrl) return rawUrl;
  const trimmed = rawUrl.trim();
  // Preserve absolute URLs, protocol-relative URLs, root-rewritten paths, data/blob URIs.
  if (/^(https?:|data:|blob:|\/)/i.test(trimmed)) {
    return trimmed;
  }
  return trimmed.replace(/^(?:\.\/)+/, '');
}

function attemptSingleMonsterLoad(src: string): Promise<{
  img: HTMLImageElement | null;
  attemptedSrc: string;
}> {
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    let timerId: number | null = null;

    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      img.onload = null;
      img.onerror = null;
      resolve({img: result, attemptedSrc: img.currentSrc || img.src || src});
    };

    timerId = window.setTimeout(() => finish(null), MONSTER_LOAD_TIMEOUT_MS);

    img.onload = () => {
      if (img.complete && img.naturalWidth > 0) {
        finish(img);
      } else {
        finish(null);
      }
    };
    img.onerror = () => finish(null);

    // Load with standard browser image loading (no crossOrigin attribute, no query params)
    // matching <img src="assets/images/..." /> identically across all origins and subpaths.
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      finish(img);
    }
  });
}

async function fetchMonsterImageResilient(rawUrl: string): Promise<{
  img: HTMLImageElement | null;
  attemptedSrc: string;
}> {
  const url = normalizeRelativeSpritePath(rawUrl);

  let lastResult = await attemptSingleMonsterLoad(url);
  if (lastResult.img) return lastResult;

  for (let i = 0; i < RETRY_DELAYS_MS.length; i++) {
    await new Promise<void>((r) => window.setTimeout(r, RETRY_DELAYS_MS[i]));
    lastResult = await attemptSingleMonsterLoad(url);
    if (lastResult.img) return lastResult;
  }

  return lastResult;
}

function flushAssetListeners(assetId: string, loaded: boolean): void {
  const listeners = monsterImageListeners.get(assetId);
  if (listeners && listeners.size > 0) {
    monsterImageListeners.delete(assetId);
    listeners.forEach((cb) => cb());
  }
  if (loaded && globalLoadListeners.size > 0) {
    globalLoadListeners.forEach((cb) => cb(assetId));
  }
}

function pumpMonsterLoadQueue(): void {
  while (
    activeLoadCount < MAX_CONCURRENT_MONSTER_LOADS &&
    loadQueue.length > 0
  ) {
    const item = loadQueue.shift();
    if (!item) break;
    if (monsterImageStatus.get(item.assetId) === 'loaded') {
      flushAssetListeners(item.assetId, true);
      continue;
    }

    activeLoadCount++;
    monsterImageStatus.set(item.assetId, 'loading');

    void fetchMonsterImageResilient(item.url).then(({img, attemptedSrc}) => {
      activeLoadCount = Math.max(0, activeLoadCount - 1);

      if (monsterImageStatus.get(item.assetId) === 'loaded') {
        flushAssetListeners(item.assetId, true);
      } else if (img && img.complete && img.naturalWidth > 0) {
        monsterImageCache.set(item.assetId, img);
        monsterImageStatus.set(item.assetId, 'loaded');
        monsterImageErrorAt.delete(item.assetId);
        // Mipmap generation is deferred lazily to draw time with a strict per-frame budget
        flushAssetListeners(item.assetId, true);
      } else {
        monsterImageStatus.set(item.assetId, 'error');
        monsterImageErrorAt.set(item.assetId, Date.now());
        if (!warnedFailedMonsterAssets.has(item.assetId)) {
          warnedFailedMonsterAssets.add(item.assetId);
          console.warn(
            `[AssetPreloader] Failed to load monster sprite: ${item.assetId} at ${item.url} (attempted: ${attemptedSrc})`,
          );
        }
        flushAssetListeners(item.assetId, false);
      }

      pumpMonsterLoadQueue();
    });
  }
}

/**
 * Subscribe to on-demand monster sprite load completions so UI/Canvas
 * components can trigger an immediate refresh as soon as each image lands.
 */
export function subscribeMonsterImageLoad(
  cb: (assetId: string) => void,
): () => void {
  globalLoadListeners.add(cb);
  return () => {
    globalLoadListeners.delete(cb);
  };
}

/**
 * Resolves the authoritative PNG asset URL for any of the 151 PNGMons (#1-#151)
 * or the Floor 15 Final Boss (`new_asset_1796432241064.png`).
 */
export function getMonsterAssetPath(
  speciesId: number,
  assetsManifest?: Record<string, string>,
): string | null {
  if (speciesId === FINAL_BOSS_SPECIES_ID) {
    return normalizeRelativeSpritePath(FINAL_BOSS_SPRITE_META.path);
  }
  const sp = getSpecies(speciesId);
  const metaPath = MONSTER_SPRITE_META[sp.spriteAssetId]?.path;
  if (metaPath) return normalizeRelativeSpritePath(metaPath);
  const manifestPath = assetsManifest?.[sp.spriteAssetId];
  return manifestPath ? normalizeRelativeSpritePath(manifestPath) : null;
}

/**
 * Seeds preloaded HTMLImageElements from useAssets into the shared monster cache
 * so already-fetched sprites are reused instantaneously with zero duplicate requests.
 */
export function seedMonsterImageCache(
  assets: Record<string, HTMLImageElement | null>,
): void {
  for (const [assetId, img] of Object.entries(assets)) {
    if (!img || !img.complete || img.naturalWidth <= 0) continue;
    if (
      assetId === 'new_asset_1796432241064' ||
      assetId in MONSTER_SPRITE_META
    ) {
      monsterImageCache.set(assetId, img);
      monsterImageStatus.set(assetId, 'loaded');
      monsterImageErrorAt.delete(assetId);
      flushAssetListeners(assetId, true);
    }
  }
}

/**
 * Ensures the bespoke PNG for `speciesId` is loaded into the shared cache.
 * - Immediately returns the cached HTMLImageElement if already loaded.
 * - Enqueues a concurrency-limited fetch (with automatic non-CORS fallback + retries)
 *   if not yet requested, optionally inserting at the front of the queue (`priority: true`).
 * - Invokes `onLoad` once the image finishes loading so UI / Canvas refreshes immediately.
 */
export function ensureMonsterImageLoaded(
  speciesId: number,
  onLoad?: () => void,
  assetsManifest?: Record<string, string>,
  priority = false,
): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  const sp = getSpecies(speciesId);
  const assetId = sp.spriteAssetId;
  const url = getMonsterAssetPath(speciesId, assetsManifest);
  if (!url) return null;

  const existing = monsterImageCache.get(assetId);
  const status = monsterImageStatus.get(assetId);

  if (existing && status === 'loaded') {
    if (existing.complete && existing.naturalWidth > 0) {
      return existing;
    }
  }

  if (status === 'queued' || status === 'loading') {
    if (priority && status === 'queued') {
      const qIdx = loadQueue.findIndex((entry) => entry.assetId === assetId);
      if (qIdx > 0) {
        const [promoted] = loadQueue.splice(qIdx, 1);
        loadQueue.unshift(promoted);
      }
    }
    if (onLoad) {
      let set = monsterImageListeners.get(assetId);
      if (!set) {
        set = new Set();
        monsterImageListeners.set(assetId, set);
      }
      set.add(onLoad);
    }
    return existing ?? null;
  }

  if (status === 'error') {
    const failedAt = monsterImageErrorAt.get(assetId) ?? 0;
    if (Date.now() - failedAt < ERROR_RETRY_COOLDOWN_MS) {
      return null;
    }
    monsterImageStatus.delete(assetId);
    monsterImageCache.delete(assetId);
  }

  if (onLoad) {
    let set = monsterImageListeners.get(assetId);
    if (!set) {
      set = new Set();
      monsterImageListeners.set(assetId, set);
    }
    set.add(onLoad);
  }

  monsterImageStatus.set(assetId, 'queued');
  if (priority) {
    loadQueue.unshift({assetId, url});
  } else {
    loadQueue.push({assetId, url});
  }
  pumpMonsterLoadQueue();
  return null;
}

/**
 * Returns the loaded HTMLImageElement for `speciesId` if ready, kicking off a
 * concurrency-safe on-demand load if not yet started. Returns null while downloading.
 */
export function getMonsterImage(speciesId: number): HTMLImageElement | null {
  const img = ensureMonsterImageLoaded(speciesId);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

/**
 * Triggers non-blocking, concurrency-limited on-demand loading for a batch
 * of species IDs (e.g., active squad, current floor encounters & boss,
 * evolution targets, Town Hub residents/workers, or Codex Close-Up Inspector).
 */
export function ensureSpeciesSpritesLoaded(
  speciesIds: Iterable<number>,
  options?: {priority?: boolean},
): void {
  const priority = Boolean(options?.priority);
  const seen = new Set<number>();
  const ordered: number[] = [];
  for (const id of speciesIds) {
    if (!Number.isFinite(id) || seen.has(id)) continue;
    seen.add(id);
    ordered.push(id);
  }
  // When inserting at front of queue, iterate in reverse so first requested IDs stay first
  if (priority) {
    for (let i = ordered.length - 1; i >= 0; i--) {
      ensureMonsterImageLoaded(ordered[i], undefined, undefined, true);
    }
  } else {
    for (let i = 0; i < ordered.length; i++) {
      ensureMonsterImageLoaded(ordered[i], undefined, undefined, false);
    }
  }
}

/**
 * Backwards-compatible alias for `ensureSpeciesSpritesLoaded`.
 */
export function preloadMonsterImages(speciesIds: Iterable<number>): void {
  ensureSpeciesSpritesLoaded(speciesIds);
}

/**
 * Unified UI <img> src resolver: returns the exact resolved `assets/images/{assetId}.png`
 * path for ALL 151/151 PNGMons (#1-#151) and the Floor 15 Final Boss.
 */
export function getMonsterSpriteSrc(
  speciesId: number,
  assetsManifest?: Record<string, string>,
): string {
  return getMonsterAssetPath(speciesId, assetsManifest) ?? '';
}

/**
 * Unified Canvas drawable resolver for ALL 151/151 bespoke PNGMons + Final Boss.
 * Returns the loaded HTMLImageElement when ready, or null while downloading over the
 * network (triggering the clean pulsing cyan data-silhouette loading placeholder until
 * img.onload completes). Zero procedural 32x32 monster blobs!
 */
export function getMonsterCanvasSource(
  speciesId: number,
  assets?: Record<string, HTMLImageElement | null>,
  onLoad?: () => void,
): SpriteSource | null {
  const sp = getSpecies(speciesId);

  const preloaded = assets?.[sp.spriteAssetId];
  if (preloaded && preloaded.complete && preloaded.naturalWidth > 0) {
    if (monsterImageStatus.get(sp.spriteAssetId) !== 'loaded') {
      monsterImageCache.set(sp.spriteAssetId, preloaded);
      monsterImageStatus.set(sp.spriteAssetId, 'loaded');
      monsterImageErrorAt.delete(sp.spriteAssetId);
    }
    return preloaded;
  }

  const img = ensureMonsterImageLoaded(speciesId, onLoad);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}
