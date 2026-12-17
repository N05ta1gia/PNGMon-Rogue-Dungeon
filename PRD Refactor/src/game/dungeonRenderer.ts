// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Renderer: `DungeonWorld` (`Node2D` + `TileMapLayer` + `Camera2D`) & Minimap.
 * Encapsulates offscreen PCB floor/wall cache baking, viewport-culled frame rendering,
 * animated 4-state sprites, overhead XX% HP bars, 13-type VFX, and tactical minimap.
 */
import {getConfig} from '../../constants';
import {
  canSkillHitEnemy,
  DungeonTrap,
  ElementType,
  findAdjacentTarget,
  findRangedTarget8Way,
  FLOOR_MINIBOSS_1,
  FloorMap,
  formatHpPercent,
  getClosestEnemyTile,
  getEnemyChebyshevDistanceToPoint,
  getSpecies,
  TRAP_META,
} from '../../gameData';
import {MonsterAnimContext, MonsterAnimState} from '../../monsterAnimations';
import {ActiveStatus, getStatusPillInfo} from '../../movesData';
import {clamp} from '../../utils/helper';
import {
  drawAmbientStatusVfx,
  drawAttackVfxForeground,
  drawAttackVfxGround,
} from './attackVfx';
import {
  computeDungeonBaseScale,
  computeHeroicDungeonSpriteBox,
  getPartyMemberMaxAttackRange,
  prepareCanvasCapped,
} from './dungeonHelpers';
import {
  ATTACK_LUNGE_DURATION,
  FloorCacheMeta,
  getDynamicHpBarColor,
  SimState,
} from './dungeonTypes';
import {
  drawPcbFloorSignalPulses,
  drawRichPcbFloorTile,
  getPcbTheme,
  PcbThemeId,
} from './pcbFloorRenderer';
import {getMonsterCanvasSource} from './proceduralMonsterSprites';
import {DrawableSpriteSource, drawArticulatedMonster} from './spriteAnimator';
import {computeTrimmedFitBox, drawCrispMipmappedAsset} from './spriteCache';

// ============================================================================
// PCB FLOOR / WALL / STAIRS / TRAP TILE RENDERERS
// ============================================================================

export function drawPcbWallTile(
  ctx: CanvasRenderingContext2D,
  map: FloorMap,
  gx: number,
  gy: number,
  px: number,
  py: number,
  tileSize: number,
  isBossArena: boolean,
  pcbThemeId: PcbThemeId,
): void {
  const hash = (gx * 29 + gy * 43) & 255;
  const isBlackFloor = pcbThemeId === 'BLACK';
  const isInteriorPillar =
    isBossArena &&
    gx > 0 &&
    gx < map.cols - 1 &&
    gy > 0 &&
    gy < map.rows - 1;

  ctx.fillStyle = isBlackFloor ? '#05070b' : '#070a10';
  ctx.fillRect(px, py, tileSize, tileSize);

  ctx.fillStyle = isInteriorPillar
    ? '#1c212e'
    : isBlackFloor
      ? '#090b10'
      : getConfig('wallColor');
  ctx.fillRect(px + 3, py + 3, tileSize - 6, tileSize - 6);

  ctx.fillStyle = isInteriorPillar
    ? '#334155'
    : isBlackFloor
      ? '#475569'
      : '#232834';
  ctx.fillRect(px + 3, py + 3, tileSize - 6, 4);
  if (isBlackFloor && !isInteriorPillar) {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(px + 3, py + 3, tileSize - 6, 1.5);
  }
  ctx.fillStyle = '#04060a';
  ctx.fillRect(px + 3, py + tileSize - 7, tileSize - 6, 4);

  ctx.strokeStyle = isInteriorPillar
    ? 'rgba(250, 204, 21, 0.72)'
    : isBlackFloor
      ? '#2b3445'
      : '#0d1018';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 8, py + 8, tileSize - 16, tileSize - 16);

  const floorBelow = gy + 1 < map.rows && map.tiles[gy + 1]?.[gx] !== 0;
  const floorAbove = gy - 1 >= 0 && map.tiles[gy - 1]?.[gx] !== 0;
  const floorLeft = gx - 1 >= 0 && map.tiles[gy]?.[gx - 1] !== 0;
  const floorRight = gx + 1 < map.cols && map.tiles[gy]?.[gx + 1] !== 0;

  if (isBlackFloor) {
    ctx.fillStyle = '#475569';
    if (floorBelow) ctx.fillRect(px + 2, py + tileSize - 5, tileSize - 4, 2);
    if (floorAbove) ctx.fillRect(px + 2, py + 3, tileSize - 4, 2);
    if (floorLeft) ctx.fillRect(px + 3, py + 2, 2, tileSize - 4);
    if (floorRight) ctx.fillRect(px + tileSize - 5, py + 2, 2, tileSize - 4);
  }

  ctx.fillStyle = isInteriorPillar
    ? '#eab308'
    : isBlackFloor
      ? '#e2e8f0'
      : '#cbd5e1';
  for (let i = 0; i < 4; i++) {
    const offset = 12 + i * 14;
    if (floorBelow) ctx.fillRect(px + offset, py + tileSize - 4, 6, 4);
    if (floorAbove) ctx.fillRect(px + offset, py, 6, 4);
    if (floorLeft) ctx.fillRect(px, py + offset, 4, 6);
    if (floorRight) ctx.fillRect(px + tileSize - 4, py + offset, 4, 6);
  }

  if (isInteriorPillar) {
    ctx.fillStyle = '#0d111a';
    for (let f = 0; f < 3; f++) {
      ctx.fillRect(px + 14, py + 16 + f * 13, tileSize - 28, 6);
    }
    ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.fillRect(px + tileSize / 2 - 5, py + tileSize / 2 - 5, 10, 10);
  } else {
    ctx.fillStyle = '#282e3b';
    ctx.fillRect(px + 14, py + 16, Math.floor(tileSize * 0.36), 4);
    ctx.fillRect(px + 14, py + 24, Math.floor(tileSize * 0.22), 3);

    if ((hash & 7) === 0) {
      ctx.fillStyle = hash & 8 ? '#38bdf8' : '#eab308';
      ctx.fillRect(px + tileSize - 18, py + 14, 5, 4);
    }
  }
}

export function drawPcbStairsTile(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  tileSize: number,
  elapsed: number,
): void {
  const pulse = 0.55 + 0.45 * Math.sin(elapsed * 4.5);
  const cx = px + tileSize / 2;
  const cy = py + tileSize / 2;

  ctx.save();
  ctx.fillStyle = '#071120';
  ctx.fillRect(px + 5, py + 5, tileSize - 10, tileSize - 10);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 6, py + 6, tileSize - 12, tileSize - 12);

  ctx.fillStyle = '#facc15';
  for (let i = 0; i < 4; i++) {
    const off = 15 + i * 12;
    ctx.fillRect(px + off, py + 4, 5, 4);
    ctx.fillRect(px + off, py + tileSize - 8, 5, 4);
    ctx.fillRect(px + 4, py + off, 4, 5);
    ctx.fillRect(px + tileSize - 8, py + off, 4, 5);
  }

  ctx.fillStyle = `rgba(34, 211, 238, ${0.24 + 0.25 * pulse})`;
  ctx.fillRect(px + 12, py + 12, tileSize - 24, tileSize - 24);
  ctx.strokeStyle = `rgba(103, 232, 249, ${0.65 + 0.35 * pulse})`;
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 13, py + 13, tileSize - 26, tileSize - 26);

  ctx.strokeStyle = '#ecfeff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy - 8);
  ctx.lineTo(cx, cy + 1);
  ctx.lineTo(cx + 10, cy - 8);
  ctx.moveTo(cx - 10, cy + 2);
  ctx.lineTo(cx, cy + 11);
  ctx.lineTo(cx + 10, cy + 2);
  ctx.stroke();
  ctx.restore();
}

export function drawTrippedPcbTrapTile(
  ctx: CanvasRenderingContext2D,
  trap: DungeonTrap,
  px: number,
  py: number,
  tileSize: number,
): void {
  if (!trap.revealed) return;
  const meta = TRAP_META[trap.kind];
  const cx = px + tileSize / 2;
  const cy = py + tileSize / 2;
  const pad = Math.round(tileSize * 0.14);
  const size = tileSize - pad * 2;
  const cut = 8;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(px + pad + cut, py + pad);
  ctx.lineTo(px + pad + size - cut, py + pad);
  ctx.lineTo(px + pad + size, py + pad + cut);
  ctx.lineTo(px + pad + size, py + pad + size - cut);
  ctx.lineTo(px + pad + size - cut, py + pad + size);
  ctx.lineTo(px + pad + cut, py + pad + size);
  ctx.lineTo(px + pad, py + pad + size - cut);
  ctx.lineTo(px + pad, py + pad + cut);
  ctx.closePath();
  ctx.fillStyle = 'rgba(15, 19, 30, 0.9)';
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
  ctx.lineWidth = 1.25;
  ctx.strokeRect(px + pad + 5, py + pad + 5, size - 10, size - 10);

  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(px + pad + 4, py + pad + 4, 3, 3);
  ctx.fillRect(px + pad + size - 7, py + pad + 4, 3, 3);
  ctx.fillRect(px + pad + 4, py + pad + size - 7, 3, 3);
  ctx.fillRect(px + pad + size - 7, py + pad + size - 7, 3, 3);

  ctx.fillStyle = meta.color;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.arc(cx, cy - 2, Math.max(4, tileSize * 0.12), 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.95;
  ctx.font = '700 10px "JetBrains Mono", "Consolas", monospace';
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#020617';
  ctx.strokeText(meta.shortTag, cx, py + pad + size - 6);
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(meta.shortTag, cx, py + pad + size - 6);
  ctx.restore();
}

// ============================================================================
// OFFSCREEN FLOOR + WALL LAYER CACHE (Optimization 1)
// ============================================================================

export function bakeFloorCache(
  map: FloorMap,
  floor: number,
  targetDepth: number,
  tileSize: number,
  cacheCanvasRef: {current: HTMLCanvasElement | null},
  cacheMetaRef: {current: FloorCacheMeta},
): {canvas: HTMLCanvasElement | null; cacheTilePx: number} {
  const pcbTheme = getPcbTheme(floor, targetDepth);
  const rawCacheTile = map.cols > 32 || map.rows > 24 ? 48 : 64;
  const maxSafeCacheTile = Math.floor(3072 / Math.max(1, map.cols, map.rows));
  const cacheTilePx = Math.max(32, Math.min(rawCacheTile, maxSafeCacheTile));
  const isBossArena = Boolean(map.isBossArenaFloor);
  const floorCacheKey = `${floor}|${targetDepth}|${pcbTheme.id}|${map.cols}x${map.rows}|${isBossArena ? 1 : 0}|${map.bossKind ?? ''}|${cacheTilePx}`;

  const cacheMeta = cacheMetaRef.current;
  if (
    typeof document !== 'undefined' &&
    (cacheMeta.mapRef !== map ||
      cacheMeta.key !== floorCacheKey ||
      !cacheCanvasRef.current)
  ) {
    const cacheW = Math.max(1, map.cols * cacheTilePx);
    const cacheH = Math.max(1, map.rows * cacheTilePx);
    const off = cacheCanvasRef.current ?? document.createElement('canvas');
    if (off.width !== cacheW) off.width = cacheW;
    if (off.height !== cacheH) off.height = cacheH;
    const fctx = off.getContext('2d');
    if (fctx) {
      fctx.imageSmoothingEnabled = false;
      fctx.clearRect(0, 0, cacheW, cacheH);
      fctx.save();
      fctx.scale(cacheTilePx / tileSize, cacheTilePx / tileSize);
      for (let gy = 0; gy < map.rows; gy++) {
        const rowTiles = map.tiles[gy];
        if (!rowTiles) continue;
        for (let gx = 0; gx < map.cols; gx++) {
          const kind = rowTiles[gx];
          const px = gx * tileSize;
          const py = gy * tileSize;
          if (kind === 0) {
            drawPcbWallTile(
              fctx,
              map,
              gx,
              gy,
              px,
              py,
              tileSize,
              isBossArena,
              pcbTheme.id,
            );
          } else {
            const isRim =
              isBossArena &&
              (gx === 1 ||
                gx === map.cols - 2 ||
                gy === 1 ||
                gy === map.rows - 2);
            const isBossPad = Boolean(
              isBossArena &&
                map.bossArena &&
                gx >= map.bossArena.gx &&
                gx <= map.bossArena.gx + 1 &&
                gy >= map.bossArena.gy &&
                gy <= map.bossArena.gy + 1,
            );
            drawRichPcbFloorTile(
              fctx,
              map,
              floor,
              gx,
              gy,
              px,
              py,
              tileSize,
              isBossArena,
              isBossPad,
              isRim,
              map.bossKind,
              targetDepth,
            );
          }
        }
      }
      fctx.restore();
    }
    cacheCanvasRef.current = off;
    cacheMetaRef.current = {
      mapRef: map,
      key: floorCacheKey,
      cacheTilePx,
    };
  }

  return {
    canvas: cacheCanvasRef.current,
    cacheTilePx: cacheMetaRef.current.cacheTilePx,
  };
}

// ============================================================================
// ARTICULATED SPRITE & OVERHEAD TELEMETRY HELPERS
// ============================================================================

interface AnimatedSpriteDrawParams {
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
  attackProgress?: number;
  attackDirX?: number;
  attackDirY?: number;
}

function drawAnimatedMonsterSprite(params: AnimatedSpriteDrawParams): {
  topY: number;
  leftX: number;
  centerX: number;
  centerY: number;
} {
  return drawArticulatedMonster({
    ...params,
    drawStageAura: true,
  });
}

export function drawOverheadHpBar(params: {
  ctx: CanvasRenderingContext2D;
  centerX: number;
  barY: number;
  barW: number;
  barH: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  shieldMaxHp: number;
  isRunStarter?: boolean;
  isActiveControlled?: boolean;
  isBoss?: boolean;
  elapsed: number;
}): void {
  const {
    ctx,
    centerX,
    barY,
    barW,
    barH,
    hp,
    maxHp,
    shieldHp,
    shieldMaxHp,
    isRunStarter = false,
    isActiveControlled = false,
    isBoss = false,
    elapsed,
  } = params;

  const ratio = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
  const pctLabel = formatHpPercent(hp, maxHp);
  const lowHpWarn = isRunStarter && ratio <= 0.25 && hp > 0;
  const pulse = lowHpWarn ? 0.5 + 0.5 * Math.sin(elapsed * 8.5) : 0;

  const starBadgeW = isRunStarter ? 13 : 0;
  const totalW = barW + starBadgeW;
  const leftX = Math.round(centerX - totalW / 2);
  const barX = leftX + starBadgeW;
  const topY = Math.round(barY);

  ctx.save();

  if (lowHpWarn) {
    ctx.fillStyle = `rgba(244, 63, 94, ${0.25 + 0.3 * pulse})`;
    ctx.fillRect(leftX - 3, topY - 3, totalW + 6, barH + 6);
  }

  ctx.fillStyle = '#030907';
  ctx.fillRect(leftX - 1.5, topY - 1.5, totalW + 3, barH + 3);

  ctx.fillStyle = '#0b1411';
  ctx.fillRect(barX, topY, barW, barH);

  const fillColor = lowHpWarn
    ? pulse > 0.5
      ? '#fb7185'
      : '#ef4444'
    : getDynamicHpBarColor(ratio);
  const fillW = ratio > 0 ? Math.max(2, Math.round(barW * ratio)) : 0;
  if (fillW > 0) {
    ctx.fillStyle = fillColor;
    ctx.fillRect(barX, topY, fillW, barH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(barX, topY, fillW, Math.max(1.5, Math.floor(barH * 0.24)));
  }

  if (isRunStarter) {
    ctx.fillStyle = lowHpWarn ? '#450a0a' : '#1c1403';
    ctx.fillRect(leftX, topY, starBadgeW, barH);
    ctx.font = '700 10px "JetBrains Mono", "Consolas", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lowHpWarn && pulse > 0.5 ? '#fecdd3' : '#facc15';
    ctx.fillText('★', leftX + starBadgeW / 2, topY + barH / 2 + 0.5);
  }

  ctx.strokeStyle = isRunStarter
    ? lowHpWarn
      ? pulse > 0.5
        ? '#f43f5e'
        : '#facc15'
      : '#facc15'
    : isActiveControlled
      ? '#22d3ee'
      : isBoss
        ? '#facc15'
        : 'rgba(148, 163, 184, 0.78)';
  ctx.lineWidth = isRunStarter ? 1.75 : isBoss ? 1.5 : 1;
  ctx.strokeRect(leftX - 0.5, topY - 0.5, totalW + 1, barH + 1);

  if (shieldHp > 0) {
    const shdRatio = Math.max(
      0.1,
      Math.min(1, shieldHp / Math.max(1, shieldMaxHp)),
    );
    ctx.fillStyle = '#030907';
    ctx.fillRect(barX - 1, topY - 4.5, barW + 2, 3.5);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(barX, topY - 4, Math.round(barW * shdRatio), 2.5);
  }

  const fontSize = isBoss ? 11 : isRunStarter ? 10 : 9.5;
  ctx.font = `700 ${fontSize}px "JetBrains Mono", "Consolas", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#020617';
  const textCenterX = barX + barW / 2;
  const textCenterY = topY + barH / 2 + 0.5;
  ctx.strokeText(pctLabel, textCenterX, textCenterY);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(pctLabel, textCenterX, textCenterY);

  ctx.restore();
}

export function drawOverheadStatusPills(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  statuses: ReadonlyArray<ActiveStatus>,
  maxCount = 4,
): void {
  const activeList = statuses.filter((st) => st.turns > 0).slice(0, maxCount);
  if (activeList.length === 0) return;

  ctx.save();
  ctx.font = '700 9.5px "JetBrains Mono", "Consolas", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const gap = 3;
  const pillH = 12;
  const items = activeList.map((st) => {
    const info = getStatusPillInfo(st);
    const label = `${info.tag}:${info.turns}`;
    const w = Math.max(26, Math.ceil(ctx.measureText(label).width) + 6);
    return {label, w, color: info.dotColor};
  });

  const totalW =
    items.reduce((sum, item) => sum + item.w, 0) +
    Math.max(0, items.length - 1) * gap;
  let curX = Math.round(centerX - totalW / 2);
  const py = Math.round(topY);

  for (const item of items) {
    ctx.fillStyle = 'rgba(3, 9, 7, 0.95)';
    ctx.fillRect(curX, py, item.w, pillH);
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 1;
    ctx.strokeRect(curX + 0.5, py + 0.5, item.w - 1, pillH - 1);
    ctx.fillStyle = item.color;
    ctx.fillText(item.label, curX + item.w / 2, py + pillH / 2 + 0.5);
    curX += item.w + gap;
  }

  ctx.restore();
}

// ============================================================================
// MAIN DUNGEON FRAME RENDERER (Godot `DungeonWorld._draw`)
// ============================================================================

export function renderDungeonFrame(params: {
  ctx: CanvasRenderingContext2D;
  viewW: number;
  viewH: number;
  sim: SimState;
  assets: Record<string, HTMLImageElement | null>;
  floorCacheCanvasRef: {current: HTMLCanvasElement | null};
  floorCacheMetaRef: {current: FloorCacheMeta};
}): void {
  const {
    ctx,
    viewW,
    viewH,
    sim,
    assets,
    floorCacheCanvasRef,
    floorCacheMetaRef,
  } = params;

  prepareCanvasCapped(ctx, viewW, viewH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = getConfig('backgroundColor');
  ctx.fillRect(0, 0, viewW, viewH);

  const map = sim.map;
  if (!map?.tiles?.length) return;

  const pcbTheme = getPcbTheme(sim.floor, sim.targetDepth);
  const tileSize = getConfig('tileSize');
  const baseScale = computeDungeonBaseScale(viewW, viewH, tileSize);
  const z = clamp(
    sim.cameraZoom || 1,
    getConfig('minCameraZoom'),
    getConfig('maxCameraZoom'),
  );
  const effectiveZoom = z * baseScale;
  const shakeX =
    sim.shake.timer > 0 ? (Math.random() * 2 - 1) * sim.shake.intensity : 0;
  const shakeY =
    sim.shake.timer > 0 ? (Math.random() * 2 - 1) * sim.shake.intensity : 0;

  ctx.save();
  ctx.translate(
    Math.round(viewW / 2 + shakeX),
    Math.round(viewH / 2 + shakeY),
  );
  ctx.scale(effectiveZoom, effectiveZoom);
  ctx.translate(-sim.camera.x, -sim.camera.y);

  const halfViewW = viewW / (2 * effectiveZoom);
  const halfViewH = viewH / (2 * effectiveZoom);
  const startCol = Math.max(
    0,
    Math.floor((sim.camera.x - halfViewW) / tileSize) - 2,
  );
  const endCol = Math.min(
    map.cols - 1,
    Math.ceil((sim.camera.x + halfViewW) / tileSize) + 2,
  );
  const startRow = Math.max(
    0,
    Math.floor((sim.camera.y - halfViewH) / tileSize) - 2,
  );
  const endRow = Math.min(
    map.rows - 1,
    Math.ceil((sim.camera.y + halfViewH) / tileSize) + 2,
  );

  // Offscreen Dungeon Floor + Wall Cache (baked once per floor)
  const {canvas: floorCache, cacheTilePx} = bakeFloorCache(
    map,
    sim.floor,
    sim.targetDepth,
    tileSize,
    floorCacheCanvasRef,
    floorCacheMetaRef,
  );

  if (floorCache && endCol >= startCol && endRow >= startRow) {
    const sx = startCol * cacheTilePx;
    const sy = startRow * cacheTilePx;
    const sw = (endCol - startCol + 1) * cacheTilePx;
    const sh = (endRow - startRow + 1) * cacheTilePx;
    const dx = startCol * tileSize;
    const dy = startRow * tileSize;
    const dw = (endCol - startCol + 1) * tileSize;
    const dh = (endRow - startRow + 1) * tileSize;
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(floorCache, sx, sy, sw, sh, dx, dy, dw, dh);
    ctx.imageSmoothingEnabled = prevSmooth;
  }

  const isBossArena = Boolean(map.isBossArenaFloor);

  // Dynamic animated Stairs pulse (only when explored)
  if (
    map.stairs &&
    map.stairs.gx >= startCol &&
    map.stairs.gx <= endCol &&
    map.stairs.gy >= startRow &&
    map.stairs.gy <= endRow &&
    map.tiles[map.stairs.gy]?.[map.stairs.gx] === 2 &&
    map.explored[map.stairs.gy]?.[map.stairs.gx]
  ) {
    const spx = map.stairs.gx * tileSize;
    const spy = map.stairs.gy * tileSize;
    drawPcbStairsTile(ctx, spx, spy, tileSize, sim.elapsed);
    if (isBossArena) {
      const beacon = 0.55 + 0.45 * Math.sin(sim.elapsed * 6);
      ctx.save();
      ctx.strokeStyle = `rgba(34, 211, 238, ${beacon})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(
        spx + tileSize / 2,
        spy + tileSize / 2,
        Math.max(4, tileSize * (0.58 + 0.14 * beacon)),
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.restore();
    }
  }

  // Dynamic hover tile highlight
  if (
    sim.hoverTile &&
    sim.hoverTile.gx >= startCol &&
    sim.hoverTile.gx <= endCol &&
    sim.hoverTile.gy >= startRow &&
    sim.hoverTile.gy <= endRow &&
    map.explored[sim.hoverTile.gy]?.[sim.hoverTile.gx] &&
    map.tiles[sim.hoverTile.gy]?.[sim.hoverTile.gx] !== 0
  ) {
    const hpx = sim.hoverTile.gx * tileSize;
    const hpy = sim.hoverTile.gy * tileSize;
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.lineWidth = 4;
    ctx.strokeRect(hpx + 3, hpy + 3, tileSize - 6, tileSize - 6);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.94)';
    ctx.lineWidth = 2;
    ctx.strokeRect(hpx + 3, hpy + 3, tileSize - 6, tileSize - 6);
  }

  // Run-length merged Fog-of-War & Unexplored Shroud pass
  const bgShroudColor = getConfig('backgroundColor');
  const fogColor = pcbTheme.fogOverlay;
  for (let gy = startRow; gy <= endRow; gy++) {
    const rowExp = map.explored[gy];
    const rowVis = map.visible[gy];
    const py = gy * tileSize;
    let gx = startCol;
    while (gx <= endCol) {
      const explored = rowExp?.[gx] ?? false;
      const visible = explored && (rowVis?.[gx] ?? false);
      if (visible) {
        gx += 1;
        continue;
      }
      const runStart = gx;
      const isUnexplored = !explored;
      gx += 1;
      while (gx <= endCol) {
        const nextExp = rowExp?.[gx] ?? false;
        const nextVis = nextExp && (rowVis?.[gx] ?? false);
        if (isUnexplored ? nextExp : !nextExp || nextVis) break;
        gx += 1;
      }
      ctx.fillStyle = isUnexplored ? bgShroudColor : fogColor;
      ctx.fillRect(
        runStart * tileSize,
        py,
        (gx - runStart) * tileSize,
        tileSize,
      );
    }
  }

  // Subtle animated cyan/gold signal pulses gliding along connected PCB floor traces
  drawPcbFloorSignalPulses(
    ctx,
    map,
    sim.floor,
    startCol,
    endCol,
    startRow,
    endRow,
    tileSize,
    sim.elapsed,
    sim.targetDepth,
  );

  // Revealed (Tripped) Floor 31+ PCB Hazard Traps
  for (const trap of sim.traps) {
    if (!trap.revealed) continue;
    if (!map.explored[trap.y]?.[trap.x]) continue;
    if (
      trap.x < startCol ||
      trap.x > endCol ||
      trap.y < startRow ||
      trap.y > endRow
    ) {
      continue;
    }
    const px = trap.x * tileSize;
    const py = trap.y * tileSize;
    drawTrippedPcbTrapTile(ctx, trap, px, py, tileSize);
    if (!map.visible[trap.y]?.[trap.x]) {
      ctx.fillStyle = pcbTheme.fogOverlay;
      ctx.fillRect(px, py, tileSize, tileSize);
    }
  }

  // Telegraphed Core Meltdown Crimson Danger Tiles
  for (const enemy of sim.enemies) {
    if (enemy.hp <= 0 || enemy.telegraphPulseTurns <= 0) continue;
    const warnPulse = 0.35 + 0.35 * Math.sin(sim.elapsed * 12);
    ctx.save();
    for (const t of enemy.telegraphTiles) {
      const tx = t.gx * tileSize;
      const ty = t.gy * tileSize;
      ctx.fillStyle = `rgba(244, 63, 94, ${warnPulse * 0.65})`;
      ctx.fillRect(tx + 2, ty + 2, tileSize - 4, tileSize - 4);
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.65 + warnPulse * 0.35})`;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(tx + 4, ty + 4, tileSize - 8, tileSize - 8);
    }
    ctx.restore();
  }

  // Cyber Data Treasure Chests
  for (const chest of sim.chests) {
    if (!map.visible[chest.gy]?.[chest.gx]) continue;
    const chestImg = assets.cyber_chest;
    const baseH = getConfig('assetCyberChestHeight');
    const baseW = getConfig('assetCyberChestWidth');
    const fit = computeTrimmedFitBox(
      chestImg,
      getConfig('assetCyberChestAspectRatio'),
      baseW,
      baseH,
      'cyber_chest',
    );
    const bob = chest.opened
      ? 0
      : Math.sin(sim.elapsed * 3.6 + chest.bobOffset) * 2.5;
    const cx = (chest.gx + 0.5) * tileSize;
    const cy = (chest.gy + 0.5) * tileSize;
    const px = cx - fit.w / 2;
    const py = cy - fit.h / 2 + bob;

    ctx.save();
    ctx.fillStyle = 'rgba(5, 10, 20, 0.56)';
    ctx.beginPath();
    ctx.ellipse(cx, (chest.gy + 0.82) * tileSize, 25, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!chest.opened) {
      const glow = 0.25 + 0.16 * Math.sin(sim.elapsed * 5 + chest.bobOffset);
      ctx.fillStyle =
        chest.tier === 'NORMAL'
          ? `rgba(250, 204, 21, ${glow})`
          : `rgba(56, 189, 248, ${glow + 0.12})`;
      ctx.beginPath();
      ctx.ellipse(cx, (chest.gy + 0.8) * tileSize, 22, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = 0.35;
    }

    drawCrispMipmappedAsset(ctx, chestImg, px, py, fit.w, fit.h, (fCtx) => {
      fCtx.fillStyle = '#1e293b';
      fCtx.fillRect(px + 4, py + 8, fit.w - 8, fit.h - 12);
      fCtx.strokeStyle = '#facc15';
      fCtx.lineWidth = 3;
      fCtx.strokeRect(px + 4, py + 8, fit.w - 8, fit.h - 12);
      fCtx.fillStyle = '#22d3ee';
      fCtx.fillRect(cx - 5, cy - 3, 10, 10);
    });

    if (!chest.opened) {
      const sparkCount = chest.tier === 'NORMAL' ? 3 : 5;
      for (let i = 0; i < sparkCount; i++) {
        const ang = sim.elapsed * 2.4 + (i * Math.PI * 2) / sparkCount;
        const sx = cx + Math.cos(ang) * (fit.w * 0.48);
        const sy = cy - 4 + Math.sin(ang * 1.4) * (fit.h * 0.42);
        ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#67e8f9';
        ctx.fillRect(Math.round(sx) - 2, Math.round(sy) - 2, 4, 4);
      }
    }
    ctx.restore();
  }

  // Code Echo & Healing Orb Pickups
  for (const item of sim.pickups) {
    if (!map.visible[item.gy]?.[item.gx]) continue;
    const bob = Math.sin(sim.elapsed * 4 + item.bobOffset) * 3;
    const w =
      item.kind === 'ECHO'
        ? getConfig('assetCodeEchoWidth')
        : getConfig('assetHealingOrbWidth');
    const h =
      item.kind === 'ECHO'
        ? getConfig('assetCodeEchoHeight')
        : getConfig('assetHealingOrbHeight');
    const px = item.gx * tileSize + (tileSize - w) / 2;
    const py = item.gy * tileSize + (tileSize - h) / 2 + bob;

    ctx.save();
    ctx.fillStyle = 'rgba(5, 10, 20, 0.54)';
    ctx.beginPath();
    ctx.ellipse(
      (item.gx + 0.5) * tileSize,
      (item.gy + 0.8) * tileSize,
      17,
      7.5,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.fillStyle =
      item.kind === 'ECHO'
        ? 'rgba(250, 204, 21, 0.24)'
        : 'rgba(52, 211, 153, 0.24)';
    ctx.beginPath();
    ctx.ellipse(
      (item.gx + 0.5) * tileSize,
      (item.gy + 0.78) * tileSize,
      14,
      6,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();

    drawCrispMipmappedAsset(
      ctx,
      assets[item.kind === 'ECHO' ? 'code_echo_pickup' : 'healing_orb_pickup'],
      px,
      py,
      w,
      h,
      (fCtx) => {
        fCtx.fillStyle = item.kind === 'ECHO' ? '#facc15' : '#34d399';
        fCtx.fillRect(px, py, w, h);
      },
    );
  }

  // Boss Arena Floor Rings
  if (map.isBossArenaFloor && map.arenaCenter) {
    const cx = (map.arenaCenter.gx + 0.5) * tileSize;
    const cy = (map.arenaCenter.gy + 0.5) * tileSize;
    const pulse = 0.24 + 0.1 * Math.sin(sim.elapsed * 2.8);
    const isFinalArena = map.bossKind === 'FINAL_BOSS';
    const isMini1Arena = map.bossKind === 'MINIBOSS_1';
    ctx.save();

    if (isFinalArena) {
      ctx.strokeStyle = `rgba(244, 63, 94, ${pulse + 0.12})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tileSize * 1.5, cy);
      ctx.lineTo((map.cols - 1.5) * tileSize, cy);
      ctx.moveTo(cx, tileSize * 1.5);
      ctx.lineTo(cx, (map.rows - 1.5) * tileSize);
      ctx.stroke();

      ctx.strokeStyle = `rgba(250, 204, 21, ${pulse + 0.16})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tileSize * 1.5, cy);
      ctx.lineTo((map.cols - 1.5) * tileSize, cy);
      ctx.moveTo(cx, tileSize * 1.5);
      ctx.lineTo(cx, (map.rows - 1.5) * tileSize);
      ctx.stroke();
    }

    ctx.strokeStyle = isFinalArena
      ? `rgba(244, 63, 94, ${pulse + 0.15})`
      : isMini1Arena
        ? `rgba(34, 211, 238, ${pulse + 0.08})`
        : `rgba(244, 63, 94, ${pulse + 0.08})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, tileSize * 2.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = isFinalArena
      ? `rgba(250, 204, 21, ${pulse + 0.18})`
      : `rgba(250, 204, 21, ${pulse + 0.08})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, tileSize * 1.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Target Reticle Resolution
  const drawMaxRange = getPartyMemberMaxAttackRange(sim.party[sim.activeIndex]);
  const adjTarget = findAdjacentTarget(
    sim.enemies,
    sim.player.gx,
    sim.player.gy,
    sim.player.lastDir,
    sim.lockedTargetId,
    sim.map,
  );
  const rangedTarget = findRangedTarget8Way(
    sim.map,
    sim.enemies,
    sim.player.gx,
    sim.player.gy,
    drawMaxRange,
    sim.player.lastDir,
    sim.lockedTargetId,
  );
  const reticleTarget =
    (sim.lockedTargetId
      ? sim.enemies.find(
          (e) =>
            e.uid === sim.lockedTargetId &&
            e.hp > 0 &&
            canSkillHitEnemy(
              sim.map,
              sim.player.gx,
              sim.player.gy,
              e,
              drawMaxRange,
              true,
            ),
        )
      : null) ??
    adjTarget ??
    rangedTarget;

  // Depth-layered Ground Attack VFX
  drawAttackVfxGround(ctx, sim.attackVfx, tileSize);

  // Enemies & Bosses
  for (const enemy of sim.enemies) {
    if (enemy.hp <= 0) continue;
    const sz = enemy.size || 1;
    let anyTileVisible = false;
    for (let oy = 0; oy < sz && !anyTileVisible; oy++) {
      for (let ox = 0; ox < sz; ox++) {
        if (map.visible[enemy.gy + oy]?.[enemy.gx + ox]) {
          anyTileVisible = true;
          break;
        }
      }
    }
    if (!anyTileVisible) continue;

    const sp = getSpecies(enemy.speciesId);
    const enemyImg = getMonsterCanvasSource(enemy.speciesId, assets);
    const enemyAtkProgress =
      enemy.lungeTimer > 0 ? 1 - enemy.lungeTimer / ATTACK_LUNGE_DURATION : 0;
    const footW = sz * tileSize;
    const footH = sz * tileSize;
    const centerX = enemy.vx * tileSize + footW / 2;
    const centerY = enemy.vy * tileSize + footH / 2;
    const footBottomY =
      enemy.vy * tileSize +
      footH * (enemy.isFinalBoss ? 0.92 : enemy.isBoss ? 0.87 : 0.86);

    const fittedEnemy = computeHeroicDungeonSpriteBox(
      enemyImg,
      sp.aspectRatio,
      tileSize,
      enemy.stage,
      sp.rarityCategory,
      enemy.isBoss,
      Boolean(enemy.isFinalBoss),
      sp.spriteAssetId,
    );
    const w = fittedEnemy.w;
    const h = fittedEnemy.h;

    const isActiveReticle = reticleTarget?.uid === enemy.uid;
    if (isActiveReticle) {
      const pulse = 0.65 + 0.35 * Math.sin(sim.elapsed * 8.5);
      const expand = Math.sin(sim.elapsed * 7) * 2;
      const closestTile = getClosestEnemyTile(
        enemy,
        sim.player.gx,
        sim.player.gy,
      );
      const isMelee =
        getEnemyChebyshevDistanceToPoint(enemy, sim.player.gx, sim.player.gy) ===
        1;
      const isDiagTarget =
        closestTile.gx !== sim.player.gx && closestTile.gy !== sim.player.gy;
      const isExplicitLock = sim.lockedTargetId === enemy.uid;

      const rx = enemy.vx * tileSize + 3 - expand;
      const ry = enemy.vy * tileSize + 3 - expand;
      const rw = footW - 6 + expand * 2;
      const rh = footH - 6 + expand * 2;
      const arm = Math.max(12, Math.min(20, Math.round(footW * 0.24)));

      ctx.save();
      ctx.fillStyle = isMelee
        ? `rgba(250, 204, 21, ${0.12 + 0.08 * pulse})`
        : `rgba(34, 211, 238, ${0.1 + 0.08 * pulse})`;
      ctx.fillRect(rx, ry, rw, rh);

      ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.moveTo(rx, ry + arm);
      ctx.lineTo(rx, ry);
      ctx.lineTo(rx + arm, ry);
      ctx.moveTo(rx + rw - arm, ry);
      ctx.lineTo(rx + rw, ry);
      ctx.lineTo(rx + rw, ry + arm);
      ctx.moveTo(rx + rw, ry + rh - arm);
      ctx.lineTo(rx + rw, ry + rh);
      ctx.lineTo(rx + rw - arm, ry + rh);
      ctx.moveTo(rx + arm, ry + rh);
      ctx.lineTo(rx, ry + rh);
      ctx.lineTo(rx, ry + rh - arm);
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.92)';
      ctx.lineWidth = isExplicitLock ? 6 : 5.5;
      ctx.stroke();

      ctx.strokeStyle = isMelee
        ? isDiagTarget
          ? `rgba(251, 146, 60, ${0.85 + 0.15 * pulse})`
          : `rgba(250, 204, 21, ${0.85 + 0.15 * pulse})`
        : `rgba(34, 211, 238, ${0.85 + 0.15 * pulse})`;
      ctx.lineWidth = isExplicitLock ? 3.5 : 3;
      ctx.stroke();

      if (isDiagTarget || isExplicitLock) {
        const tagText = isDiagTarget ? 'DIAG' : 'LOCK';
        ctx.font = '700 10px "JetBrains Mono", "Consolas", monospace';
        ctx.textAlign = 'center';
        const tw = 34;
        const bx = centerX - tw / 2;
        const by = ry + rh - 6;
        ctx.fillStyle = 'rgba(3, 9, 7, 0.95)';
        ctx.fillRect(bx, by, tw, 13);
        ctx.strokeStyle = isDiagTarget ? '#f59e0b' : '#22d3ee';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, 12);
        ctx.fillStyle = isDiagTarget ? '#fde047' : '#67e8f9';
        ctx.fillText(tagText, centerX, by + 10);
      }
      ctx.restore();
    }

    if (enemy.isBoss) {
      const ringPulse = 0.65 + 0.3 * Math.sin(sim.elapsed * 5);
      const isFloor5Mini = enemy.isMiniBoss && sim.floor <= FLOOR_MINIBOSS_1;
      const ringY = enemy.vy * tileSize + footH * 0.86;
      ctx.save();
      ctx.strokeStyle = enemy.isFinalBoss
        ? `rgba(244, 63, 94, ${ringPulse})`
        : isFloor5Mini
          ? enemy.atkBuffTurns > 0
            ? `rgba(251, 146, 60, ${ringPulse})`
            : `rgba(34, 211, 238, ${ringPulse})`
          : enemy.atkBuffTurns > 0
            ? `rgba(244, 63, 94, ${ringPulse})`
            : `rgba(250, 204, 21, ${ringPulse})`;
      ctx.lineWidth = enemy.isFinalBoss ? 4 : 3.5;
      ctx.beginPath();
      ctx.ellipse(
        centerX,
        ringY,
        Math.max(4, tileSize * (enemy.isFinalBoss ? 0.94 : 0.86)),
        Math.max(2, tileSize * (enemy.isFinalBoss ? 0.35 : 0.32)),
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();

      ctx.strokeStyle = enemy.isFinalBoss
        ? `rgba(250, 204, 21, ${ringPulse})`
        : isFloor5Mini
          ? `rgba(250, 204, 21, ${ringPulse * 0.85})`
          : `rgba(244, 63, 94, ${ringPulse * 0.85})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(
        centerX,
        ringY,
        Math.max(4, tileSize * (enemy.isFinalBoss ? 1.08 : 0.98)),
        Math.max(2, tileSize * (enemy.isFinalBoss ? 0.42 : 0.38)),
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();

      if (enemy.isFinalBoss && enemy.bossPhase === 2) {
        ctx.fillStyle = `rgba(168, 85, 247, ${0.15 + 0.12 * ringPulse})`;
        ctx.beginPath();
        ctx.ellipse(
          centerX,
          centerY,
          Math.max(4, tileSize * 1.08),
          Math.max(4, tileSize * 1.22),
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      } else if (enemy.isFinalBoss && enemy.bossPhase >= 3) {
        ctx.fillStyle = `rgba(244, 63, 94, ${0.2 + 0.14 * ringPulse})`;
        ctx.beginPath();
        ctx.ellipse(
          centerX,
          centerY,
          Math.max(4, tileSize * 1.18),
          Math.max(4, tileSize * 1.32),
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.restore();
    }

    const drawnEnemy = drawAnimatedMonsterSprite({
      ctx,
      img: enemyImg,
      speciesId: enemy.speciesId,
      lineType: enemy.lineType,
      stage: enemy.stage,
      types: enemy.types,
      baseFacing: sp.baseFacing,
      facing: enemy.facing,
      isBoss: enemy.isBoss,
      isFinalBoss: Boolean(enemy.isFinalBoss),
      footCenterX: centerX,
      footBottomY,
      tileSize,
      footprintSize: sz,
      w,
      h,
      shadowRx: enemy.isBoss ? tileSize * 0.78 : Math.max(20, w * 0.36),
      shadowRy: enemy.isBoss
        ? tileSize * 0.25
        : Math.max(8, Math.min(15, h * 0.12)),
      hitFlash: enemy.hitFlash,
      elapsed: sim.elapsed,
      anim: enemy.anim,
      animCtx: {
        bossPhase: enemy.bossPhase,
        isMiniBoss: Boolean(enemy.isMiniBoss),
        hpRatio: enemy.hp / Math.max(1, enemy.maxHp),
      },
      attackProgress: enemyAtkProgress,
      attackDirX: enemy.lungeX,
      attackDirY: enemy.lungeY,
    });
    const drawY = drawnEnemy.topY;

    if (enemy.statuses.length > 0) {
      drawAmbientStatusVfx(ctx, {
        centerX,
        centerY,
        footY: footBottomY,
        topY: drawY,
        width: w,
        height: h,
        statuses: enemy.statuses,
        elapsed: sim.elapsed,
        seed: enemy.speciesId * 3.1 + enemy.gx * 0.7,
      });
    }

    if (enemy.isBoss) {
      const crownY = drawY - 12 + Math.sin(sim.elapsed * 6) * 2;
      ctx.save();
      ctx.fillStyle = enemy.isFinalBoss ? '#fde047' : '#facc15';
      ctx.strokeStyle = enemy.isFinalBoss ? '#9f1239' : '#7f1d1d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX - 18, crownY + 10);
      ctx.lineTo(centerX - 18, crownY - 2);
      ctx.lineTo(centerX - 9, crownY + 4);
      ctx.lineTo(centerX, crownY - 8);
      ctx.lineTo(centerX + 9, crownY + 4);
      ctx.lineTo(centerX + 18, crownY - 2);
      ctx.lineTo(centerX + 18, crownY + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = enemy.isFinalBoss ? '#22d3ee' : '#f43f5e';
      ctx.fillRect(centerX - 3, crownY + 2, 6, 5);
      ctx.restore();
    }

    const barW = enemy.isBoss ? 120 : 54;
    const barH = enemy.isBoss ? 15 : 12;
    const barY = drawY - (enemy.isBoss ? 36 : 16);
    drawOverheadHpBar({
      ctx,
      centerX,
      barY,
      barW,
      barH,
      hp: enemy.hp,
      maxHp: enemy.maxHp,
      shieldHp: enemy.shieldHp,
      shieldMaxHp: enemy.shieldMaxHp,
      isBoss: enemy.isBoss,
      elapsed: sim.elapsed,
    });

    if (enemy.statuses.length > 0) {
      drawOverheadStatusPills(ctx, centerX, barY + barH + 3, enemy.statuses, 4);
    }

    const isWildLegend = !enemy.isBoss && sp.rarityCategory === 'Legend';
    const isWildPseudo = !enemy.isBoss && sp.rarityCategory === 'Pseudo';
    const skillBadgeSuffix =
      enemy.skillUpgradeTier > 0 ? ` ⚡+${enemy.skillUpgradeTier}` : '';
    const enemyTagText = enemy.isFinalBoss
      ? `★ F100 GOD BOSS · ${enemy.types.join('/')}${skillBadgeSuffix}`
      : enemy.isMiniBoss
        ? sp.rarityCategory === 'Legend'
          ? `★ LEGENDARY BOSS · ${enemy.types.join('/')}${skillBadgeSuffix}`
          : sp.rarityCategory === 'Pseudo'
            ? `◆ PSEUDO BOSS · ${enemy.types.join('/')}${skillBadgeSuffix}`
            : enemy.isDelveEndBoss
              ? `★ APEX FINALE · ${enemy.types.join('/')}${skillBadgeSuffix}`
              : `MINI-BOSS · ${enemy.types.join('/')}${skillBadgeSuffix}`
        : isWildLegend
          ? `★ LEGEND · ${enemy.types.join('/')}${skillBadgeSuffix}`
          : isWildPseudo
            ? `◆ PSEUDO · ${enemy.types.join('/')}${skillBadgeSuffix}`
            : `${enemy.types.join('/')} S${enemy.stage}${skillBadgeSuffix}`;
    const tagY = barY - (enemy.shieldHp > 0 ? 7 : 4);
    ctx.font = enemy.isBoss
      ? '700 12px "JetBrains Mono", "Consolas", monospace'
      : '700 11px "JetBrains Mono", "Consolas", monospace';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#020617';
    ctx.strokeText(enemyTagText, centerX, tagY);
    ctx.fillStyle = enemy.isBoss
      ? '#fde047'
      : isWildLegend
        ? '#fde047'
        : isWildPseudo
          ? '#6ee7b7'
          : '#f8fafc';
    ctx.fillText(enemyTagText, centerX, tagY);
  }

  // Living Party Followers
  sim.party.forEach((follower, idx) => {
    if (idx === sim.activeIndex || follower.hp <= 0) return;
    const isExplored = map.explored[follower.gy]?.[follower.gx] ?? true;
    if (!isExplored) return;

    const fSp = getSpecies(follower.speciesId);
    const followerImg = getMonsterCanvasSource(follower.speciesId, assets);
    const fFit = computeHeroicDungeonSpriteBox(
      followerImg,
      fSp.aspectRatio,
      tileSize,
      follower.stage,
      fSp.rarityCategory,
      false,
      false,
      fSp.spriteAssetId,
    );
    const fw = fFit.w;
    const fh = fFit.h;
    const followerAtkProgress =
      follower.lungeTimer > 0
        ? 1 - follower.lungeTimer / ATTACK_LUNGE_DURATION
        : 0;
    const fCenterX = (follower.vx + 0.5) * tileSize;
    const fCenterY = (follower.vy + 0.5) * tileSize;
    const fFootBottomY = (follower.vy + 0.85) * tileSize;

    ctx.save();
    ctx.fillStyle = pcbTheme.isLightBoard
      ? 'rgba(5, 10, 20, 0.28)'
      : 'rgba(16, 185, 129, 0.2)';
    ctx.beginPath();
    ctx.ellipse(fCenterX, fFootBottomY, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (pcbTheme.isLightBoard) {
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.82)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.92)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const drawnFollower = drawAnimatedMonsterSprite({
      ctx,
      img: followerImg,
      speciesId: follower.speciesId,
      lineType: follower.lineType,
      stage: follower.stage,
      types: follower.types,
      baseFacing: fSp.baseFacing,
      facing: follower.facing,
      isBoss: false,
      isFinalBoss: false,
      footCenterX: fCenterX,
      footBottomY: fFootBottomY,
      tileSize,
      footprintSize: 1,
      w: fw,
      h: fh,
      shadowRx: Math.max(20, fw * 0.35),
      shadowRy: Math.max(8, Math.min(14, fh * 0.12)),
      hitFlash: follower.flashTimer,
      elapsed: sim.elapsed,
      anim: follower.anim,
      attackProgress: followerAtkProgress,
      attackDirX: follower.lungeX,
      attackDirY: follower.lungeY,
    });
    const fx = drawnFollower.leftX;
    const fy = drawnFollower.topY;

    if (follower.statuses.length > 0) {
      drawAmbientStatusVfx(ctx, {
        centerX: fCenterX,
        centerY: fCenterY,
        footY: fFootBottomY,
        topY: fy,
        width: fw,
        height: fh,
        statuses: follower.statuses,
        elapsed: sim.elapsed,
        seed: follower.speciesId * 2.7 + idx * 11,
      });
    }

    if (follower.evolutionFlash > 0) {
      const progress = 1 - follower.evolutionFlash / 0.65;
      const evoAlpha = Math.max(0, follower.evolutionFlash / 0.65);
      ctx.save();
      ctx.strokeStyle = `rgba(250, 204, 21, ${evoAlpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(
        fCenterX,
        fCenterY,
        Math.max(4, 18 + progress * 36),
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.fillStyle = `rgba(254, 240, 138, ${evoAlpha * 0.45})`;
      ctx.beginPath();
      ctx.arc(fCenterX, fCenterY, Math.max(4, 26 * evoAlpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (follower.atkBuffTurns > 0 || follower.defBuffTurns > 0) {
      ctx.strokeStyle =
        follower.atkBuffTurns > 0
          ? 'rgba(251, 146, 60, 0.85)'
          : 'rgba(96, 165, 250, 0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(fx - 2, fy - 2, fw + 4, fh + 4);
    }

    const isStarterFollower = Boolean(follower.isRunStarter);
    const barW = isStarterFollower ? 60 : 52;
    const barH = isStarterFollower ? 14 : 12;
    const barY = fy - barH - 4;
    drawOverheadHpBar({
      ctx,
      centerX: fCenterX,
      barY,
      barW,
      barH,
      hp: follower.hp,
      maxHp: follower.maxHp,
      shieldHp: follower.shieldHp,
      shieldMaxHp: follower.shieldMaxHp,
      isRunStarter: isStarterFollower,
      elapsed: sim.elapsed,
    });

    if (follower.statuses.length > 0) {
      drawOverheadStatusPills(
        ctx,
        fCenterX,
        barY + barH + 3,
        follower.statuses,
        3,
      );
    }

    const allyTagText = isStarterFollower
      ? `★ STARTER LV${follower.level}`
      : `ALLY LV${follower.level}`;
    const allyTagY = barY - (follower.shieldHp > 0 ? 7 : 4);
    ctx.font = '700 11px "JetBrains Mono", "Consolas", monospace';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#020617';
    ctx.strokeText(allyTagText, fCenterX, allyTagY);
    ctx.fillStyle = isStarterFollower ? '#fde047' : '#5eead4';
    ctx.fillText(allyTagText, fCenterX, allyTagY);
  });

  // Active Controlled Leader + Directional Stairs Sonar Arc
  const activeMon = sim.party[sim.activeIndex];
  if (activeMon) {
    const pSp = getSpecies(activeMon.speciesId);
    const playerImg = getMonsterCanvasSource(activeMon.speciesId, assets);
    const pFit = computeHeroicDungeonSpriteBox(
      playerImg,
      pSp.aspectRatio,
      tileSize,
      activeMon.stage,
      pSp.rarityCategory,
      false,
      false,
      pSp.spriteAssetId,
    );
    const pw = pFit.w;
    const ph = pFit.h;
    const playerAtkProgress =
      sim.player.lungeTimer > 0
        ? 1 - sim.player.lungeTimer / ATTACK_LUNGE_DURATION
        : 0;
    const pCenterX = (sim.player.vx + 0.5) * tileSize;
    const pCenterY = (sim.player.vy + 0.5) * tileSize;
    const pFootBottomY = (sim.player.vy + 0.85) * tileSize;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(pCenterX, pFootBottomY, 24, 10, 0, 0, Math.PI * 2);
    if (pcbTheme.isLightBoard) {
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.lineWidth = 4.2;
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.90)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    if (sim.radarPulses.length > 0) {
      for (const rp of sim.radarPulses) {
        const t = Math.max(
          0,
          Math.min(1, rp.life / Math.max(0.001, rp.maxLife)),
        );
        const alpha = (1 - t) * (1 - t) * 0.72;
        const rcx = (rp.gx + 0.5) * tileSize;
        const rcy = (rp.gy + 0.54) * tileSize;
        const radius = Math.max(0, tileSize * (0.34 + t * 0.62));
        const innerRadius = Math.max(0, tileSize * (0.24 + t * 0.34));
        const headingAngle = Math.atan2(rp.dy, rp.dx);
        const halfSpread = 0.78;
        const r = Math.round(34 + rp.proximity * (250 - 34));
        const g = Math.round(211 + rp.proximity * (204 - 211));
        const b = Math.round(238 + rp.proximity * (21 - 238));

        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2.6 - t * 1.1;
        ctx.beginPath();
        ctx.arc(
          rcx,
          rcy,
          radius,
          headingAngle - halfSpread,
          headingAngle + halfSpread,
        );
        ctx.stroke();

        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(alpha * 0.42).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(
          rcx,
          rcy,
          innerRadius,
          headingAngle - halfSpread * 0.75,
          headingAngle + halfSpread * 0.75,
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    const drawnLeader = drawAnimatedMonsterSprite({
      ctx,
      img: playerImg,
      speciesId: activeMon.speciesId,
      lineType: activeMon.lineType,
      stage: activeMon.stage,
      types: activeMon.types,
      baseFacing: pSp.baseFacing,
      facing: sim.player.facing,
      isBoss: false,
      isFinalBoss: false,
      footCenterX: pCenterX,
      footBottomY: pFootBottomY,
      tileSize,
      footprintSize: 1,
      w: pw,
      h: ph,
      shadowRx: Math.max(22, pw * 0.36),
      shadowRy: Math.max(8.5, Math.min(15, ph * 0.12)),
      hitFlash: sim.player.hitFlash,
      elapsed: sim.elapsed,
      anim: sim.player.anim,
      attackProgress: playerAtkProgress,
      attackDirX: sim.player.lungeX,
      attackDirY: sim.player.lungeY,
    });
    const px = drawnLeader.leftX;
    const py = drawnLeader.topY;

    if (activeMon.statuses.length > 0) {
      drawAmbientStatusVfx(ctx, {
        centerX: pCenterX,
        centerY: pCenterY,
        footY: pFootBottomY,
        topY: py,
        width: pw,
        height: ph,
        statuses: activeMon.statuses,
        elapsed: sim.elapsed,
        seed: activeMon.speciesId * 1.9 + 5,
      });
    }

    if (sim.player.evolutionFlash > 0) {
      const progress = 1 - sim.player.evolutionFlash / 0.65;
      const alpha = Math.max(0, sim.player.evolutionFlash / 0.65);
      ctx.save();
      ctx.strokeStyle = `rgba(250, 204, 21, ${alpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(
        pCenterX,
        pCenterY,
        Math.max(4, 18 + progress * 36),
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.fillStyle = `rgba(254, 240, 138, ${alpha * 0.45})`;
      ctx.beginPath();
      ctx.arc(pCenterX, pCenterY, Math.max(4, 28 * alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (activeMon.shieldHp > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(
        pCenterX,
        pCenterY,
        Math.max(4, Math.max(pw, ph) * 0.56),
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.restore();
    }

    if (activeMon.atkBuffTurns > 0 || activeMon.defBuffTurns > 0) {
      ctx.strokeStyle =
        activeMon.atkBuffTurns > 0
          ? 'rgba(251, 146, 60, 0.85)'
          : 'rgba(96, 165, 250, 0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 2, py - 2, pw + 4, ph + 4);
    }

    const isActiveStarter = Boolean(activeMon.isRunStarter);
    const pBarW = isActiveStarter ? 60 : 54;
    const pBarH = isActiveStarter ? 14 : 13;
    const pBarY = py - pBarH - 5;
    drawOverheadHpBar({
      ctx,
      centerX: pCenterX,
      barY: pBarY,
      barW: pBarW,
      barH: pBarH,
      hp: activeMon.hp,
      maxHp: activeMon.maxHp,
      shieldHp: activeMon.shieldHp,
      shieldMaxHp: activeMon.shieldMaxHp,
      isRunStarter: isActiveStarter,
      isActiveControlled: true,
      elapsed: sim.elapsed,
    });

    if (activeMon.statuses.length > 0) {
      drawOverheadStatusPills(
        ctx,
        pCenterX,
        pBarY - (activeMon.shieldHp > 0 ? 18 : 15),
        activeMon.statuses,
        4,
      );
    }

    if (sim.inCombatSpeed && sim.playerCombatMovesMax > 1) {
      const spdPulse = 0.72 + 0.28 * Math.sin(sim.elapsed * 8);
      const chevrons = '▸'.repeat(Math.max(1, sim.playerCombatMovesLeft));
      const spdText = `SPD ${sim.playerCombatMovesLeft}/${sim.playerCombatMovesMax} ${chevrons}`;
      const spdY =
        pBarY -
        (activeMon.statuses.length > 0 ? 18 : activeMon.shieldHp > 0 ? 8 : 5);
      ctx.save();
      ctx.font = '700 10.5px "JetBrains Mono", "Consolas", monospace';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#020617';
      ctx.strokeText(spdText, pCenterX, spdY);
      ctx.fillStyle = `rgba(34, 211, 238, ${spdPulse})`;
      ctx.fillText(spdText, pCenterX, spdY);
      ctx.restore();
    }
  }

  for (const pr of sim.projectiles) {
    const alpha = Math.max(0, 1 - pr.life / pr.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = pr.color;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(pr.x1, pr.y1);
    ctx.lineTo(pr.x2, pr.y2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(pr.x1, pr.y1);
    ctx.lineTo(pr.x2, pr.y2);
    ctx.stroke();
    ctx.restore();
  }

  // Depth-layered Foreground Attack VFX
  drawAttackVfxForeground(ctx, sim.attackVfx, tileSize);

  for (const p of sim.particles) {
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(
      Math.round(p.x - p.size / 2),
      Math.round(p.y - p.size / 2),
      p.size,
      p.size,
    );
    ctx.restore();
  }

  for (const ft of sim.floatingTexts) {
    if (ft.delay > 0) continue;
    const fadeStart = ft.maxLife * 0.6;
    const alpha =
      ft.life <= fadeStart
        ? 1
        : Math.max(0, 1 - (ft.life - fadeStart) / (ft.maxLife - fadeStart));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 15px "JetBrains Mono", "Consolas", monospace';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#020617';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();

  // Full-screen flash overlay on God Stage transformations
  if (sim.phaseFlash.timer > 0 && sim.phaseFlash.maxTimer > 0) {
    const flashRatio = sim.phaseFlash.timer / sim.phaseFlash.maxTimer;
    ctx.save();
    ctx.globalAlpha = Math.min(0.45, flashRatio * 0.45);
    ctx.fillStyle = sim.phaseFlash.color;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  // Floating Boss Stage Transition Banner
  if (sim.bossStageBanner && sim.bossStageBanner.timer > 0) {
    const b = sim.bossStageBanner;
    const fadeIn = Math.min(1, (b.maxTimer - b.timer) / 0.2);
    const fadeOut = Math.min(1, b.timer / 0.45);
    const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
    const compactBanner = viewH <= 460 || viewW <= 560;
    const bw = Math.min(viewW - 32, compactBanner ? 440 : 680);
    const bh = compactBanner ? 58 : 74;
    const bx = Math.round((viewW - bw) / 2);
    const by = Math.round(viewH * (compactBanner ? 0.16 : 0.2));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(3, 9, 7, 0.96)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
    ctx.font = compactBanner
      ? '700 14px "Chakra Petch", "JetBrains Mono", monospace'
      : '700 20px "Chakra Petch", "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = b.color;
    ctx.fillText(b.title, viewW / 2, by + (compactBanner ? 26 : 34));
    ctx.font = compactBanner
      ? '700 11px "JetBrains Mono", "Consolas", monospace'
      : '700 13px "JetBrains Mono", "Consolas", monospace';
    ctx.fillStyle = '#ecfdf5';
    ctx.fillText(b.subtitle, viewW / 2, by + (compactBanner ? 45 : 57));
    ctx.restore();
  }
}

// ============================================================================
// MINIMAP & FULL FLOOR MAP RENDERER
// ============================================================================

const tacticalTerrainCache = new Map<
  string,
  {canvas: HTMLCanvasElement; key: string}
>();

export function clearMinimapCache(): void {
  tacticalTerrainCache.clear();
}

export function renderMinimap(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sim: SimState,
  detailed: boolean,
): void {
  const map = sim.map;
  if (!map?.tiles?.length) return;

  ctx.save();
  const pad = detailed ? 8 : 4;
  const rawCell = Math.min(
    (width - pad) / Math.max(1, map.cols),
    (height - pad) / Math.max(1, map.rows),
  );
  const cell = detailed
    ? Math.max(2, Math.floor(rawCell))
    : Math.max(1, rawCell);
  const gridW = map.cols * cell;
  const gridH = map.rows * cell;
  const ox = Math.floor((width - gridW) / 2);
  const oy = Math.floor((height - gridH) / 2);
  const pulse = 0.55 + 0.45 * Math.sin(sim.elapsed * 6);

  const pcbTheme = getPcbTheme(sim.floor, sim.targetDepth);

  const slotKey = detailed ? 'D' : 'M';
  const cacheSig = `${slotKey}|${width}x${height}|f${sim.floor}d${sim.targetDepth}|${pcbTheme.id}|${map.cols}x${map.rows}|v${sim.mapTerrainVersion}|s${map.stairs?.gx ?? -1},${map.stairs?.gy ?? -1}`;
  let cached = tacticalTerrainCache.get(slotKey);
  if (typeof document !== 'undefined') {
    if (
      !cached ||
      cached.key !== cacheSig ||
      cached.canvas.width !== width ||
      cached.canvas.height !== height
    ) {
      const off = cached?.canvas ?? document.createElement('canvas');
      off.width = width;
      off.height = height;
      const octx = off.getContext('2d');
      if (octx) {
        octx.fillStyle = '#07080f';
        octx.fillRect(0, 0, width, height);
        if (detailed) {
          octx.fillStyle = '#0b0d18';
          octx.fillRect(ox - 2, oy - 2, gridW + 4, gridH + 4);
          octx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
          octx.lineWidth = 1;
          octx.strokeRect(ox - 1.5, oy - 1.5, gridW + 3, gridH + 3);
        }
        for (let y = 0; y < map.rows; y++) {
          for (let x = 0; x < map.cols; x++) {
            const explored = map.explored[y]?.[x] ?? false;
            const visible = map.visible[y]?.[x] ?? false;
            const kind = map.tiles[y][x];
            const tx = Math.floor(ox + x * cell);
            const ty = Math.floor(oy + y * cell);
            const tw = Math.max(1, Math.ceil(ox + (x + 1) * cell) - tx);
            const th = Math.max(1, Math.ceil(oy + (y + 1) * cell) - ty);

            if (kind === 0) {
              let nearExploredFloor = explored;
              if (!nearExploredFloor && detailed) {
                for (let dy = -1; dy <= 1 && !nearExploredFloor; dy++) {
                  for (let dx = -1; dx <= 1; dx++) {
                    const ny = y + dy;
                    const nx = x + dx;
                    if (
                      map.explored[ny]?.[nx] &&
                      map.tiles[ny]?.[nx] !== undefined &&
                      map.tiles[ny][nx] !== 0
                    ) {
                      nearExploredFloor = true;
                      break;
                    }
                  }
                }
              }
              if (!nearExploredFloor) continue;

              octx.fillStyle = visible
                ? '#1c202a'
                : explored
                  ? '#13161e'
                  : '#0e1118';
              octx.fillRect(tx, ty, tw, th);
              if (detailed && cell >= 5) {
                octx.strokeStyle =
                  map.isBossArenaFloor &&
                  x > 0 &&
                  x < map.cols - 1 &&
                  y > 0 &&
                  y < map.rows - 1
                    ? 'rgba(250, 204, 21, 0.55)'
                    : 'rgba(100, 116, 139, 0.22)';
                octx.lineWidth = 1;
                octx.strokeRect(
                  tx + 0.5,
                  ty + 0.5,
                  Math.max(1, tw - 1),
                  Math.max(1, th - 1),
                );
              }
              continue;
            }

            if (!explored) continue;
            octx.fillStyle = visible
              ? map.isBossArenaFloor
                ? pcbTheme.minimapBossLit
                : pcbTheme.minimapLit
              : pcbTheme.minimapSeen;
            octx.fillRect(tx, ty, tw, th);
            if (detailed && cell >= 6) {
              octx.strokeStyle = pcbTheme.minimapGridStroke;
              octx.lineWidth = 1;
              octx.strokeRect(
                tx + 0.5,
                ty + 0.5,
                Math.max(1, tw - 1),
                Math.max(1, th - 1),
              );
            }
          }
        }
      }
      cached = {canvas: off, key: cacheSig};
      tacticalTerrainCache.set(slotKey, cached);
    }
    ctx.drawImage(cached.canvas, 0, 0);
  } else {
    ctx.fillStyle = '#07080f';
    ctx.fillRect(0, 0, width, height);
  }

  if (map.stairs && map.explored[map.stairs.gy]?.[map.stairs.gx]) {
    const sx = Math.floor(ox + map.stairs.gx * cell);
    const sy = Math.floor(oy + map.stairs.gy * cell);
    const sw = Math.max(2, Math.ceil(ox + (map.stairs.gx + 1) * cell) - sx);
    const sh = Math.max(2, Math.ceil(oy + (map.stairs.gy + 1) * cell) - sy);
    ctx.fillStyle = '#0891b2';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = `rgba(34, 211, 238, ${0.7 + 0.3 * pulse})`;
    const inset =
      detailed && cell >= 8 ? Math.max(1, Math.floor(cell * 0.16)) : 0;
    ctx.fillRect(
      sx + inset,
      sy + inset,
      Math.max(2, sw - inset * 2),
      Math.max(2, sh - inset * 2),
    );
    if (detailed && cell >= 10) {
      ctx.strokeStyle = '#ecfeff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx + 2, sy + 2, Math.max(1, sw - 4), Math.max(1, sh - 4));
    }
  }

  for (const item of sim.pickups) {
    const explored = map.explored[item.gy]?.[item.gx] ?? false;
    const visible = map.visible[item.gy]?.[item.gx] ?? false;
    if (!explored) continue;
    const cx = ox + (item.gx + 0.5) * cell;
    const cy = oy + (item.gy + 0.5) * cell;

    if (item.kind === 'ECHO') {
      ctx.fillStyle = visible ? '#facc15' : '#ca8a04';
      if (detailed) {
        const r = Math.max(2.5, cell * 0.32);
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r, cy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#07080f';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        const s =
          cell >= 5 ? Math.max(3, Math.round(cell * 0.65)) : Math.max(2, cell);
        const off = (cell - s) / 2;
        ctx.fillRect(
          ox + item.gx * cell + off,
          oy + item.gy * cell + off,
          s,
          s,
        );
      }
    } else {
      ctx.fillStyle = visible ? '#34d399' : '#059669';
      if (detailed) {
        const r = Math.max(2.5, cell * 0.3);
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0, r), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#07080f';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        const s =
          cell >= 5 ? Math.max(3, Math.round(cell * 0.65)) : Math.max(2, cell);
        const off = (cell - s) / 2;
        ctx.fillRect(
          ox + item.gx * cell + off,
          oy + item.gy * cell + off,
          s,
          s,
        );
      }
    }
  }

  for (const chest of sim.chests) {
    if (chest.opened) continue;
    const explored = map.explored[chest.gy]?.[chest.gx] ?? false;
    if (!explored) continue;
    const tx = ox + chest.gx * cell;
    const ty = oy + chest.gy * cell;
    if (detailed) {
      const inset = Math.max(1, Math.floor(cell * 0.12));
      const w = Math.max(4, cell - inset * 2);
      const h = Math.max(4, cell - inset * 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(tx + inset, ty + inset, w, h);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tx + inset, ty + inset, w, h);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(
        tx + Math.floor(cell / 2) - 2,
        ty + Math.floor(cell / 2) - 2,
        4,
        4,
      );
    } else {
      const s = Math.max(3, cell + 1);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(tx - 0.5, ty - 0.5, s, s);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(
        tx + 0.5,
        ty + 0.5,
        Math.max(1, cell - 1),
        Math.max(1, cell - 1),
      );
    }
  }

  for (const trap of sim.traps) {
    if (!trap.revealed) continue;
    const explored = map.explored[trap.y]?.[trap.x] ?? false;
    if (!explored) continue;
    const tcx = ox + (trap.x + 0.5) * cell;
    const tcy = oy + (trap.y + 0.5) * cell;
    if (detailed) {
      const r = Math.max(2.5, cell * 0.3);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(tcx, tcy - r);
      ctx.lineTo(tcx + r, tcy + r * 0.85);
      ctx.lineTo(tcx - r, tcy + r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      const s = Math.max(2, cell);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox + trap.x * cell, oy + trap.y * cell, s, s);
    }
  }

  for (const en of sim.enemies) {
    if (en.hp <= 0) continue;
    const sz = en.size || 1;
    let anyVisible = false;
    for (let dy = 0; dy < sz && !anyVisible; dy++) {
      for (let dx = 0; dx < sz; dx++) {
        if (map.visible[en.gy + dy]?.[en.gx + dx]) {
          anyVisible = true;
          break;
        }
      }
    }
    if (!anyVisible) continue;

    const ex = ox + en.gx * cell;
    const ey = oy + en.gy * cell;
    const ew = cell * sz;
    const eh = cell * sz;

    if (en.isBoss) {
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(ex + 1, ey + 1, Math.max(2, ew - 2), Math.max(2, eh - 2));
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.7 + 0.3 * pulse})`;
      ctx.lineWidth = detailed ? 3 : 1.5;
      ctx.strokeRect(
        ex + 1,
        ey + 1,
        Math.max(2, ew - 2),
        Math.max(2, eh - 2),
      );
      if (detailed) {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(
          ex + ew / 2,
          ey + eh / 2,
          Math.max(0, cell * 0.32),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#fb7185';
      if (detailed) {
        const inset = Math.max(1, Math.floor(cell * 0.14));
        ctx.fillRect(
          ex + inset,
          ey + inset,
          Math.max(2, ew - inset * 2),
          Math.max(2, eh - inset * 2),
        );
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(
          ex + inset,
          ey + inset,
          Math.max(2, ew - inset * 2),
          Math.max(2, eh - inset * 2),
        );
      } else {
        ctx.fillRect(ex, ey, Math.max(2, ew), Math.max(2, eh));
      }
    }
  }

  for (let i = 0; i < sim.party.length; i++) {
    if (i === sim.activeIndex) continue;
    const ally = sim.party[i];
    if (!ally || ally.hp <= 0) continue;
    const acx = ox + (ally.gx + 0.5) * cell;
    const acy = oy + (ally.gy + 0.5) * cell;
    if (detailed) {
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(acx, acy, Math.max(0, cell * 0.34), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#ecfdf5';
      ctx.beginPath();
      ctx.arc(acx, acy, Math.max(0, cell * 0.13), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#10b981';
      ctx.fillRect(
        ox + ally.gx * cell - 0.5,
        oy + ally.gy * cell - 0.5,
        cell + 1,
        cell + 1,
      );
      ctx.fillStyle = '#5eead4';
      ctx.fillRect(
        ox + ally.gx * cell + 0.5,
        oy + ally.gy * cell + 0.5,
        Math.max(1, cell - 1),
        Math.max(1, cell - 1),
      );
    }
  }

  const pcx = ox + (sim.player.gx + 0.5) * cell;
  const pcy = oy + (sim.player.gy + 0.5) * cell;
  if (detailed) {
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.45 + 0.5 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(
      pcx,
      pcy,
      Math.max(0, cell * (0.48 + 0.16 * pulse)),
      0,
      Math.PI * 2,
    );
    ctx.stroke();

    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(pcx, pcy, Math.max(0, cell * 0.38), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ecfeff';
    ctx.beginPath();
    ctx.arc(pcx, pcy, Math.max(0, cell * 0.16), 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(
      ox + sim.player.gx * cell - 0.5,
      oy + sim.player.gy * cell - 0.5,
      cell + 1,
      cell + 1,
    );
    ctx.fillStyle = `rgba(236, 254, 255, ${0.65 + 0.35 * pulse})`;
    ctx.fillRect(
      ox + sim.player.gx * cell + 0.5,
      oy + sim.player.gy * cell + 0.5,
      Math.max(1, cell - 1),
      Math.max(1, cell - 1),
    );
  }

  ctx.restore();
}
