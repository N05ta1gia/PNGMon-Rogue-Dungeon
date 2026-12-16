// tslint:disable
/* eslint-disable */
import {DECOR_SPRITE_META} from '../../constants';
import {getSpecies} from '../../gameData';
import {getMonsterCanvasSource} from './proceduralMonsterSprites';
import {
  computeTrimmedFitBox,
  drawCrispMipmappedAsset,
} from './spriteCache';
import {
  drawSpeciesSpriteSheetFrame,
  getSpeciesSpriteSheetSpec,
  hasSpeciesSpriteSheet,
} from './spriteSheetAnimator';
import {
  SIGNAL_TRADER_SPECIES_ID,
  StaffedWorkerVisual,
  StreetEvent,
  TownFloatingPopup,
  TownTurretZapFx,
  TownWorkerBubble,
} from './townEvents';

export interface DecorDrawInput {
  kind: string;
  spriteAssetId: string;
  width: number;
  height: number;
  color: string;
  tx: number;
  ty: number;
  tileSize: number;
  elapsed: number;
  assets: Record<string, HTMLImageElement | null>;
  isGhost?: boolean;
  ghostValid?: boolean;
}

/**
 * Renders any of the 8 upgraded isometric pixel-art decor items on the Cyber City PCB canvas
 * using their bespoke `assets/images/decor_*.png` sprites plus live 60fps animations.
 */
export function drawIsometricDecorSprite(
  ctx: CanvasRenderingContext2D,
  input: DecorDrawInput,
): void {
  const {
    kind,
    spriteAssetId,
    width,
    height,
    color,
    tx,
    ty,
    tileSize,
    elapsed,
    assets,
    isGhost = false,
  } = input;

  const boxW = width * tileSize;
  const boxH = height * tileSize;
  const cx = tx + boxW / 2;
  const cy = ty + boxH / 2;
  const img = assets[spriteAssetId];
  const meta = DECOR_SPRITE_META[spriteAssetId];
  const fallbackRatio = meta?.aspectRatio ?? 1;

  ctx.save();
  if (isGhost) ctx.globalAlpha = 0.65;

  // Streetlamp ambient radial light pool ON the ground BEFORE drawing the lamp sprite
  if (kind === 'streetlamp' && !isGhost) {
    const glow = 0.55 + 0.45 * Math.sin(elapsed * 3.4 + tx * 0.04);
    const grad = ctx.createRadialGradient(
      cx,
      ty + tileSize * 0.72,
      4,
      cx,
      ty + tileSize * 0.72,
      tileSize * 1.35,
    );
    grad.addColorStop(0, `rgba(34, 211, 238, ${0.26 + 0.1 * glow})`);
    grad.addColorStop(0.55, `rgba(251, 191, 36, ${0.12 + 0.06 * glow})`);
    grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, ty + tileSize * 0.72, tileSize * 1.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Contact shadow (skip heavy oval on flat PCB plaza or tall archway)
  if (kind !== 'pcb_plaza' && kind !== 'neon_archway') {
    ctx.fillStyle = 'rgba(2, 6, 16, 0.5)';
    ctx.beginPath();
    ctx.ellipse(
      cx,
      ty + boxH * 0.84,
      Math.max(10, boxW * 0.38),
      Math.max(5, boxH * 0.14),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  // Compute crisp proportional sprite box anchored to bottom of the w x h footprint
  const maxDrawW =
    kind === 'pcb_plaza'
      ? boxW * 0.96
      : kind === 'aethal_monument'
        ? boxW * 0.96
        : kind === 'neon_archway'
          ? boxW * 1.24
          : boxW * 0.92;
  const maxDrawH =
    kind === 'pcb_plaza'
      ? boxH * 0.96
      : kind === 'streetlamp' || kind === 'holo_banner'
        ? boxH * 1.28
        : kind === 'neon_archway'
          ? boxH * 1.18
          : kind === 'aethal_monument'
            ? boxH * 1.28
            : boxH * 1.06;

  const fitted = computeTrimmedFitBox(
    img,
    fallbackRatio,
    maxDrawW,
    maxDrawH,
    spriteAssetId,
  );
  const drawX = Math.round(cx - fitted.w / 2);
  const drawY =
    kind === 'pcb_plaza'
      ? Math.round(cy - fitted.h / 2)
      : Math.round(ty + boxH - 6 - fitted.h);

  // Subtle holographic bob for holo_banner
  const bobY =
    kind === 'holo_banner' ? Math.sin(elapsed * 3.8 + tx * 0.05) * 1.8 : 0;

  drawCrispMipmappedAsset(
    ctx,
    img,
    drawX,
    Math.round(drawY + bobY),
    fitted.w,
    fitted.h,
    (fCtx) => {
      fCtx.fillStyle = '#0f2a52';
      fCtx.fillRect(tx + 8, ty + 8, boxW - 16, boxH - 16);
      fCtx.strokeStyle = color;
      fCtx.lineWidth = 2;
      fCtx.strokeRect(tx + 8, ty + 8, boxW - 16, boxH - 16);
    },
  );

  // Live 60fps overlay animations per decor kind
  if (!isGhost) {
    if (kind === 'data_tree') {
      // Drifting / falling pixel cyan & magenta fiber-optic cherry leaves
      for (let i = 0; i < 4; i++) {
        const t = (elapsed * 0.45 + i * 0.25 + (tx % 17) * 0.04) % 1;
        const lx =
          cx - 16 + i * 10 + Math.sin(elapsed * 2.6 + i * 1.9) * 8;
        const ly = drawY + 14 + t * (fitted.h * 0.72);
        const alpha = Math.sin(t * Math.PI);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha * 0.92);
        ctx.fillStyle = i % 2 === 0 ? '#e879f9' : '#22d3ee';
        ctx.fillRect(Math.round(lx), Math.round(ly), 3, 3);
        ctx.restore();
      }
    } else if (kind === 'streetlamp') {
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 4.2 + tx * 0.08);
      ctx.fillStyle = `rgba(103, 232, 249, ${0.32 * pulse})`;
      ctx.beginPath();
      ctx.arc(cx - 5, drawY + fitted.h * 0.24, 13, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'crystal_fountain') {
      // Cascading cyan/magenta light-water sparkles rising & rippling
      const ripple = (elapsed * 0.95) % 1;
      ctx.strokeStyle = `rgba(34, 211, 238, ${Math.max(0, 0.75 * (1 - ripple))})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(
        cx,
        ty + tileSize * 0.64,
        Math.max(2, 6 + ripple * 18),
        Math.max(1, 3 + ripple * 9),
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();

      for (let i = 0; i < 5; i++) {
        const p = (elapsed * 1.4 + i * 0.2) % 1;
        const side = i % 2 === 0 ? -1 : 1;
        const sx = cx + side * p * 15;
        const sy =
          ty + tileSize * 0.35 - Math.sin(p * Math.PI) * 14 + p * 14;
        ctx.fillStyle = i % 2 === 0 ? '#67e8f9' : '#e879f9';
        ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 3, 3);
      }
    } else if (kind === 'holo_banner') {
      // Oscillating glow & flickering elemental runes
      const flicker = 0.55 + 0.45 * Math.sin(elapsed * 7.5 + ty);
      ctx.fillStyle = `rgba(34, 211, 238, ${0.22 * flicker})`;
      ctx.fillRect(drawX + 4, drawY + 8, fitted.w - 8, fitted.h * 0.52);
      ctx.fillStyle = '#fde047';
      const runeY = Math.round(
        drawY + 14 + ((elapsed * 16) % Math.max(12, fitted.h * 0.36)),
      );
      ctx.fillRect(Math.round(cx - 2), runeY, 4, 2);
    } else if (kind === 'pcb_plaza') {
      // Subtle circuit pulse along the pad center
      const p = 0.4 + 0.4 * Math.sin(elapsed * 3.5 + (tx + ty) * 0.03);
      ctx.strokeStyle = `rgba(34, 211, 238, ${0.42 * p})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tx + 8, ty + 8, tileSize - 16, tileSize - 16);
    } else if (kind === 'neon_archway') {
      // Shimmering holographic data curtain along the top beam
      const p = 0.5 + 0.5 * Math.sin(elapsed * 5.2 + tx * 0.04);
      ctx.fillStyle = `rgba(34, 211, 238, ${0.24 * p})`;
      ctx.fillRect(
        drawX + fitted.w * 0.14,
        drawY + fitted.h * 0.12,
        fitted.w * 0.72,
        10,
      );
      const sparkX =
        drawX + fitted.w * 0.18 + ((elapsed * 38) % (fitted.w * 0.64));
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(Math.round(sparkX), Math.round(drawY + fitted.h * 0.16), 4, 3);
    } else if (kind === 'aethal_monument') {
      // Animated rotating cyan/gold wireframe hologram shimmer above its pedestal!
      const holoCx = cx;
      const holoCy = drawY + fitted.h * 0.28;
      const rot = elapsed * 1.4;
      const rx = 24 * Math.abs(Math.cos(rot)) + 10;
      const ry = 10;
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(holoCx, holoCy, Math.max(4, rx), ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(
        holoCx,
        holoCy - 4,
        Math.max(4, 22 * Math.abs(Math.sin(rot)) + 8),
        16,
        Math.sin(rot) * 0.35,
        0,
        Math.PI * 2,
      );
      ctx.stroke();

      for (let i = 0; i < 4; i++) {
        const ang = rot * 1.6 + (i * Math.PI) / 2;
        const px = holoCx + Math.cos(ang) * 28;
        const py = holoCy + Math.sin(ang) * 12;
        ctx.fillStyle = i % 2 === 0 ? '#67e8f9' : '#fde047';
        ctx.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4);
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Draws locked/corrupted outer-perimeter PCB silicon tiles outside the unlocked sector.
 */
export function drawLockedSiliconTile(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  tx: number,
  ty: number,
  tileSize: number,
  elapsed: number,
): void {
  const hash = Math.abs((gx * 37 + gy * 71) % 29);
  const pulse =
    0.35 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 2.2 + hash * 0.6), 2);

  ctx.fillStyle = (gx + gy) % 2 === 0 ? '#070b14' : '#090e1a';
  ctx.fillRect(tx, ty, tileSize, tileSize);

  // Subtle dark slate PCB traces
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.32)';
  ctx.lineWidth = 1;
  ctx.strokeRect(tx + 0.5, ty + 0.5, tileSize - 1, tileSize - 1);

  ctx.strokeStyle = `rgba(244, 63, 94, ${0.14 + 0.16 * pulse})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (hash % 3 === 0) {
    ctx.moveTo(tx + 8, ty + tileSize * 0.5);
    ctx.lineTo(tx + tileSize * 0.42, ty + tileSize * 0.5);
    ctx.lineTo(tx + tileSize * 0.58, ty + tileSize * 0.25);
    ctx.lineTo(tx + tileSize - 8, ty + tileSize * 0.25);
  } else if (hash % 3 === 1) {
    ctx.moveTo(tx + tileSize * 0.3, ty + 8);
    ctx.lineTo(tx + tileSize * 0.3, ty + tileSize * 0.6);
    ctx.lineTo(tx + tileSize * 0.72, ty + tileSize * 0.78);
  } else {
    ctx.moveTo(tx + 12, ty + 14);
    ctx.lineTo(tx + tileSize - 14, ty + tileSize - 14);
  }
  ctx.stroke();

  // Corrupted crimson silicon node flicker
  if (hash % 4 === 0) {
    ctx.fillStyle = `rgba(244, 63, 94, ${0.28 + 0.34 * pulse})`;
    ctx.fillRect(tx + Math.round(tileSize * 0.45), ty + Math.round(tileSize * 0.45), 5, 5);
  }
}

/**
 * Draws glowing cyan (road) and gold (conduit) pixel data-pulse packets flowing
 * along connected road tiles strictly toward the central Dungeon Portal!
 */
export function drawRoadDataPulses(
  ctx: CanvasRenderingContext2D,
  roads: Record<string, 'road' | 'conduit'>,
  roadFlowParent: Map<string, {gx: number; gy: number}>,
  tileSize: number,
  elapsed: number,
  activeSynergyCount: number,
): void {
  if (roadFlowParent.size === 0) return;
  const speed = 0.75 + Math.min(0.85, activeSynergyCount * 0.08);
  const pulseCount = activeSynergyCount >= 3 ? 2 : 1;

  ctx.save();
  roadFlowParent.forEach((parent, key) => {
    const [gxStr, gyStr] = key.split(',');
    const gx = Number(gxStr);
    const gy = Number(gyStr);
    const kind = roads[key];
    if (!kind) return;

    const fromX = (gx + 0.5) * tileSize;
    const fromY = (gy + 0.5) * tileSize;
    const toX = (parent.gx + 0.5) * tileSize;
    const toY = (parent.gy + 0.5) * tileSize;
    const isConduit = kind === 'conduit';
    const phaseOff = ((gx * 13 + gy * 29) & 31) / 32;

    for (let i = 0; i < pulseCount; i++) {
      const t = (elapsed * speed + phaseOff + i / pulseCount) % 1;
      const px = fromX + (toX - fromX) * t;
      const py = fromY + (toY - fromY) * t;

      // Soft outer glow
      ctx.fillStyle = isConduit
        ? 'rgba(250, 204, 21, 0.35)'
        : 'rgba(34, 211, 238, 0.32)';
      ctx.fillRect(Math.round(px - 4), Math.round(py - 4), 8, 8);

      // Crisp bright core packet
      ctx.fillStyle = isConduit ? '#facc15' : '#22d3ee';
      ctx.fillRect(Math.round(px - 2.5), Math.round(py - 2.5), 5, 5);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(px - 1), Math.round(py - 1), 2, 2);
    }
  });
  ctx.restore();
}

/**
 * Draws staffed PNGMon workers outside their assigned buildings (including up to
 * 3 sparring champions with clash sparks outside Mainframe Colosseum!).
 */
export function drawStaffedWorkersOnCanvas(
  ctx: CanvasRenderingContext2D,
  workers: StaffedWorkerVisual[],
  workerBubbles: TownWorkerBubble[],
  assets: Record<string, HTMLImageElement | null>,
  tileSize: number,
  elapsed: number,
): void {
  const colosseumGroups = new Map<string, StaffedWorkerVisual[]>();

  for (const w of workers) {
    if (w.isColosseum) {
      const list = colosseumGroups.get(w.buildingId) ?? [];
      list.push(w);
      colosseumGroups.set(w.buildingId, list);
    }

    const sp = getSpecies(w.speciesId);
    const img = getMonsterCanvasSource(w.speciesId, assets);
    const workerBox =
      sp.id === 152
        ? tileSize * 0.6
        : sp.id === 153
          ? tileSize * 0.7
          : sp.id === 154
            ? tileSize * 0.82
            : tileSize * 0.72;
    const fit = computeTrimmedFitBox(
      img,
      sp.aspectRatio,
      workerBox,
      workerBox,
      sp.spriteAssetId,
    );

    // Animated sparring lunge for Mainframe Colosseum workers, gentle bob for others
    let sparOffsetX = 0;
    let sparOffsetY = 0;
    let sparCycle = 0;
    const isColosseumSpar = w.isColosseum && w.totalInBuilding >= 2;
    const usesSpriteSheet = hasSpeciesSpriteSheet(w.speciesId);
    if (isColosseumSpar) {
      sparCycle = (elapsed * 2.2 + w.slotIndex * 0.85) % 1;
      const lunge =
        sparCycle < 0.22 ? Math.sin((sparCycle / 0.22) * Math.PI) * 9 : 0;
      sparOffsetX = (w.facing === 'right' ? 1 : -1) * lunge;
      sparOffsetY = usesSpriteSheet
        ? 0
        : -Math.abs(Math.sin(elapsed * 5 + w.slotIndex)) * 3;
    } else if (!usesSpriteSheet) {
      sparOffsetY = -Math.abs(Math.sin(elapsed * 2.8 + w.speciesId * 0.7)) * 2.2;
    }

    const fx = w.wx + sparOffsetX;
    const fy = w.wy + sparOffsetY;

    ctx.save();
    // Contact shadow + subtle green affinity ring
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(fx, w.wy + 2, Math.max(10, fit.w * 0.34), 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (w.hasAffinity) {
      const pulse = 0.45 + 0.35 * Math.sin(elapsed * 4 + w.speciesId);
      ctx.strokeStyle = `rgba(74, 222, 128, ${pulse})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(fx, w.wy + 2, Math.max(13, fit.w * 0.42), 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Horizontal flip when facing opposes baseFacing
    const flip = w.facing !== sp.baseFacing;
    const drawX = Math.round(fx - fit.w / 2);
    const drawY = Math.round(fy - fit.h);
    const workerSpec = usesSpriteSheet
      ? getSpeciesSpriteSheetSpec(w.speciesId)
      : undefined;
    const workerAtkDur = workerSpec
      ? workerSpec.states.attack.frames / Math.max(1, workerSpec.states.attack.fps)
      : 6 / 14;
    const drewWorkerSheet =
      usesSpriteSheet &&
      drawSpeciesSpriteSheetFrame(
        ctx,
        w.speciesId,
        isColosseumSpar && sparCycle < 0.34 ? 'attack' : 'idle',
        isColosseumSpar && sparCycle < 0.34
          ? (sparCycle / 0.34) * workerAtkDur
          : elapsed + w.speciesId * 0.7 + w.slotIndex * 1.1,
        drawX,
        drawY,
        fit.w,
        fit.h,
        w.facing === 'left',
        {
          sourceImage: img,
          baseFacing: sp.baseFacing,
          pixelCrisp: true,
        },
      );

    if (!drewWorkerSheet) {
      if (flip) {
        ctx.save();
        ctx.translate(fx, drawY);
        ctx.scale(-1, 1);
        drawCrispMipmappedAsset(ctx, img, -fit.w / 2, 0, fit.w, fit.h, (fCtx) => {
          fCtx.fillStyle = '#22d3ee';
          fCtx.fillRect(-12, 0, 24, 24);
        });
        ctx.restore();
      } else {
        drawCrispMipmappedAsset(ctx, img, drawX, drawY, fit.w, fit.h, (fCtx) => {
          fCtx.fillStyle = '#22d3ee';
          fCtx.fillRect(drawX + 4, drawY + 4, 24, 24);
        });
      }
    }

    // Tiny green +15% spark pip for affinity-matched workers
    if (w.hasAffinity) {
      const sy = drawY - 3 + Math.sin(elapsed * 5 + w.speciesId) * 2;
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(Math.round(fx + fit.w * 0.34), Math.round(sy), 4, 4);
    }

    // Speech bubble if tapped!
    const bubble = workerBubbles.find(
      (b) => b.uid === w.uid && b.buildingId === w.buildingId && b.timer > 0,
    );
    if (bubble) {
      const alpha = Math.min(1, bubble.timer / 0.35);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 10.5px "JetBrains Mono", "Consolas", monospace';
      const tw = Math.ceil(ctx.measureText(bubble.text).width);
      const pw = tw + 14;
      const bx = Math.round(fx - pw / 2);
      const by = Math.round(drawY - 24);
      ctx.fillStyle = 'rgba(5, 9, 18, 0.96)';
      ctx.fillRect(bx, by, pw, 19);
      ctx.strokeStyle = bubble.color;
      ctx.lineWidth = 1.25;
      ctx.strokeRect(bx + 0.5, by + 0.5, pw - 1, 18);
      ctx.fillStyle = bubble.color;
      ctx.textAlign = 'center';
      ctx.fillText(bubble.text, fx, by + 13);
      ctx.restore();
    }

    ctx.restore();
  }

  // Animated clash sparks between sparring Colosseum workers!
  colosseumGroups.forEach((group) => {
    if (group.length < 2) return;
    const mx = (group[0].wx + group[1].wx) / 2;
    const my = (group[0].wy + group[1].wy) / 2 - 18;
    const burst = (elapsed * 2.2) % 1;
    if (burst < 0.38) {
      const r = 4 + (burst / 0.38) * 16;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - burst / 0.38);
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + elapsed * 3;
        const px = mx + Math.cos(ang) * r;
        const py = my + Math.sin(ang) * r * 0.7;
        ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#22d3ee';
        ctx.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4);
      }
      ctx.restore();
    }
  });
}

/**
 * Renders interactive Post-Run Street Events on the Town Hub canvas:
 * 1. Glitch Pest Outbreak (`glitch_pest`)
 * 2. Packet Drop Crate (`packet_drop`)
 * 3. Wandering Signal Trader (`signal_trader` — Species #60 Logic-Core)
 */
export function drawStreetEventsOnCanvas(
  ctx: CanvasRenderingContext2D,
  events: StreetEvent[],
  assets: Record<string, HTMLImageElement | null>,
  tileSize: number,
  elapsed: number,
): void {
  for (const ev of events) {
    if (ev.resolved) continue;
    const cx = (ev.gx + 0.5) * tileSize;
    const cy = (ev.gy + 0.5) * tileSize;
    const bounce = Math.abs(Math.sin(elapsed * 4.6 + ev.gx)) * 6;

    ctx.save();

    if (ev.kind === 'glitch_pest') {
      // Jittering corrupted GLI/VIR mini-sprite (#19 Bit-Tick) with amber/magenta `!` beacon
      const jx = Math.sin(elapsed * 28 + ev.gy) * 2.2;
      const jy = Math.cos(elapsed * 23 + ev.gx) * 1.6;
      const pestImg = getMonsterCanvasSource(19, assets);
      const fit = computeTrimmedFitBox(
        pestImg,
        604 / 596,
        tileSize * 0.68,
        tileSize * 0.68,
        'glitch_monster',
      );

      // Corrupted crimson/magenta ring
      ctx.fillStyle = 'rgba(232, 121, 249, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 16, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const pestDrawX = Math.round(cx - fit.w / 2 + jx);
      const pestDrawY = Math.round(cy + 16 - fit.h + jy);
      const drewPestSheet =
        hasSpeciesSpriteSheet(19) &&
        drawSpeciesSpriteSheetFrame(
          ctx,
          19,
          'move',
          elapsed + ev.gx * 0.7,
          pestDrawX,
          pestDrawY,
          fit.w,
          fit.h,
          false,
          {
            sourceImage: pestImg,
            baseFacing: 'right',
            pixelCrisp: true,
          },
        );
      if (!drewPestSheet) {
        drawCrispMipmappedAsset(
          ctx,
          pestImg,
          pestDrawX,
          pestDrawY,
          fit.w,
          fit.h,
          (fCtx) => {
            fCtx.fillStyle = '#e879f9';
            fCtx.fillRect(cx - 12 + jx, cy - 12 + jy, 24, 24);
          },
        );
      }

      // Glitch scanline slices
      ctx.fillStyle = 'rgba(244, 63, 94, 0.8)';
      ctx.fillRect(Math.round(cx - 16 + jx * 2), Math.round(cy - 6), 10, 2);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.8)';
      ctx.fillRect(Math.round(cx + 6 - jx * 2), Math.round(cy + 2), 11, 2);

      // Floating amber/magenta `!` beacon
      const by = Math.round(cy - 26 - bounce);
      ctx.fillStyle = '#050912';
      ctx.fillRect(cx - 11, by - 11, 22, 20);
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(cx - 10.5, by - 10.5, 21, 19);
      ctx.fillStyle = '#facc15';
      ctx.font = '700 13px "JetBrains Mono", "Consolas", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', cx, by + 4);
    } else if (ev.kind === 'packet_drop') {
      // Glowing golden Aethal-Prime data pod with pulsing gold beacon
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * 5.2 + ev.gx);
      ctx.fillStyle = `rgba(250, 204, 21, ${0.24 + 0.16 * pulse})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 16, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      const podY = Math.round(cy - 10 - bounce * 0.65);
      ctx.fillStyle = '#0f2a52';
      ctx.fillRect(cx - 15, podY - 4, 30, 24);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(cx - 13, podY - 2, 26, 20);
      ctx.fillStyle = '#050912';
      ctx.fillRect(cx - 9, podY + 2, 18, 12);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(cx - 5, podY + 5, 10, 6);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - 14.5, podY - 3.5, 29, 23);

      // Floating gold PACKET badge
      const label = '★ PACKET';
      ctx.font = '700 10px "JetBrains Mono", "Consolas", monospace';
      const pw = Math.ceil(ctx.measureText(label).width) + 12;
      const by = podY - 22;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx - pw / 2, by, pw, 16);
      ctx.strokeStyle = '#050912';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(cx - pw / 2 + 0.5, by + 0.5, pw - 1, 15);
      ctx.fillStyle = '#050912';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, by + 11.5);
    } else if (ev.kind === 'signal_trader') {
      // Wandering Signal Trader — PNGMon #60 Logic-Core with cyan/gold signal beacon!
      const sp = getSpecies(SIGNAL_TRADER_SPECIES_ID);
      const traderImg =
        assets.logic_core ??
        getMonsterCanvasSource(SIGNAL_TRADER_SPECIES_ID, assets);
      const fit = computeTrimmedFitBox(
        traderImg,
        sp.aspectRatio,
        tileSize * 0.92,
        tileSize * 0.92,
        'logic_core',
      );
      const hover = Math.sin(elapsed * 3.4) * 3.5;

      // Cyan & gold signal aura ring beneath Logic-Core
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * 4.5);
      ctx.fillStyle = `rgba(34, 211, 238, ${0.22 + 0.14 * pulse})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 18, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 2;
      ctx.stroke();

      const drawX = Math.round(cx - fit.w / 2);
      const drawY = Math.round(cy + 16 - fit.h + hover);
      const drewTraderSheet =
        hasSpeciesSpriteSheet(SIGNAL_TRADER_SPECIES_ID) &&
        drawSpeciesSpriteSheetFrame(
          ctx,
          SIGNAL_TRADER_SPECIES_ID,
          'idle',
          elapsed,
          drawX,
          drawY,
          fit.w,
          fit.h,
          false,
          {
            sourceImage: traderImg,
            baseFacing: sp.baseFacing,
            pixelCrisp: true,
          },
        );
      if (!drewTraderSheet) {
        drawCrispMipmappedAsset(
          ctx,
          traderImg,
          drawX,
          drawY,
          fit.w,
          fit.h,
          (fCtx) => {
            fCtx.fillStyle = '#22d3ee';
            fCtx.fillRect(drawX + 6, drawY + 6, fit.w - 12, fit.h - 12);
          },
        );
      }

      // Floating cyan/gold SIGNAL TRADER beacon overhead
      const label = '◈ SIGNAL TRADER';
      ctx.font = '700 10.5px "JetBrains Mono", "Consolas", monospace';
      const pw = Math.ceil(ctx.measureText(label).width) + 14;
      const by = Math.round(drawY - 22 - bounce * 0.45);
      ctx.fillStyle = '#0f2a52';
      ctx.fillRect(cx - pw / 2, by, pw, 18);
      ctx.strokeStyle = pulse > 0.72 ? '#eab308' : '#22d3ee';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - pw / 2 + 0.5, by + 0.5, pw - 1, 17);
      ctx.fillStyle = '#22d3ee';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, by + 12.5);
    }

    ctx.restore();
  }
}

/**
 * Draws Firewall Turret cyan laser zaps + floating +CE popups on the Town Hub canvas.
 */
export function drawTurretZapsAndPopups(
  ctx: CanvasRenderingContext2D,
  zaps: TownTurretZapFx[],
  popups: TownFloatingPopup[],
): void {
  for (const zap of zaps) {
    const t = Math.max(0, Math.min(1, 1 - zap.life / zap.maxLife));
    ctx.save();
    ctx.globalAlpha = t;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 6 * t + 1;
    ctx.beginPath();
    ctx.moveTo(zap.fromX, zap.fromY);
    ctx.lineTo(zap.toX, zap.toY);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(zap.fromX, zap.fromY);
    ctx.lineTo(zap.toX, zap.toY);
    ctx.stroke();

    // Impact ring at target
    const r = 8 + (1 - t) * 26;
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(zap.toX, zap.toY, Math.max(2, r), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const pop of popups) {
    const progress = pop.life / Math.max(0.01, pop.maxLife);
    const alpha = progress < 0.65 ? 1 : Math.max(0, 1 - (progress - 0.65) / 0.35);
    const py = pop.wy - progress * 34;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 13px "JetBrains Mono", "Consolas", monospace';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#050912';
    ctx.strokeText(pop.text, pop.wx, py);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.wx, py);
    ctx.restore();
  }
}
