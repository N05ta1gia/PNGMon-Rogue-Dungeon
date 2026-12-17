// tslint:disable
/* eslint-disable */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Sparkles} from 'lucide-react';
import {
  ALL_TYPE_CHART_LIST,
  drawMonsterFallbackSprite,
  ElementType,
  MonsterSpecies,
} from '../../gameData';
import {
  ActiveInputMode,
  ControlConfig,
  formatGamepadButton,
} from '../game/inputConfig';
import {
  ensureMonsterImageLoaded,
  getMonsterCanvasSource,
} from '../game/proceduralMonsterSprites';
import {
  computeTrimmedFitBox,
  getTrimmedMipmap,
  selectBestMipSource,
} from '../game/spriteCache';
import {gameAudio} from '../../utils/helper';

export const EVOLUTION_ADVANCE_EVENT = 'pngmon-evolution-advance';

export interface EvolutionStatSnapshot {
  maxHp: number;
  str: number;
  int: number;
  def: number;
  wil: number;
  spd: number;
  bst: number;
}

export interface EvolutionStageItem {
  partyUid: string;
  partyIndex: number;
  isStarter: boolean;
  slotBadge: string;
  level: number;
  fromSpecies: MonsterSpecies;
  toSpecies: MonsterSpecies;
  oldStats: EvolutionStatSnapshot;
  newStats: EvolutionStatSnapshot;
  gainedNewType: boolean;
}

export interface EvolutionOverlayProps {
  evolutions: EvolutionStageItem[];
  activeInputMode?: ActiveInputMode;
  controlConfig?: ControlConfig;
  onComplete: () => void;
}

// Synchronized 3-stage animation timing constants (seconds)
const STAGE_1_END = 0.75; // 0.00s - 0.75s: DATA SURGE // COMPILING
const SPRITE_SWAP_TIME = 1.35; // Peak code coverage & white-cyan flash -> sprite swaps
const STAGE_2_END = 1.65; // 0.75s - 1.65s: GENOME REWRITE
const STAGE_3_END = 2.6; // 1.65s - 2.60s: COMPILATION COMPLETE // EMERGENCE
const ARMING_MS = 700; // Input-arming safety guard

const CODE_GLYPHS = [
  '0',
  '1',
  '01',
  '10',
  'A7',
  '0x',
  'Δ',
  'FF',
  'BIT',
  '9C',
  'E4',
  'SYS',
  '>>',
  '##',
];

const TYPE_BADGE_MAP: Record<ElementType, string> = Object.fromEntries(
  ALL_TYPE_CHART_LIST.map((entry) => [entry.code, entry.badgeClass]),
) as Record<ElementType, string>;

interface ConvergingGlyph {
  angle: number;
  radiusStart: number;
  speed: number;
  glyph: string;
  color: string;
  size: number;
  phase: number;
}

interface CodeColumn {
  colFrac: number; // -1..1 relative to monster cocoon width
  yOffset: number;
  speed: number;
  glyphSeed: number;
  color: string;
}

interface BurstMote {
  angle: number;
  speed: number;
  glyph: string;
  color: string;
  isSquare: boolean;
  size: number;
  spin: number;
}

function drawSafeSpriteToCanvas(
  ctx: CanvasRenderingContext2D,
  species: MonsterSpecies,
  cx: number,
  footBottomY: number,
  maxW: number,
  maxH: number,
  scale: number,
  jitterX: number,
  glitchAmount: number,
  elapsed: number,
): {x: number; y: number; w: number; h: number} {
  const img = getMonsterCanvasSource(species.id);
  const fit = computeTrimmedFitBox(
    img,
    species.aspectRatio,
    Math.max(24, maxW),
    Math.max(24, maxH),
    species.spriteAssetId,
  );
  const w = Math.max(20, fit.w * scale);
  const h = Math.max(20, fit.h * scale);
  const dx = cx - w * 0.5 + jitterX;
  const dy = footBottomY - h;

  const isValidImage =
    img !== null &&
    ('naturalWidth' in img
      ? img.complete && img.naturalWidth > 0 && img.naturalHeight > 0
      : img.width > 0 && img.height > 0);

  if (!isValidImage || !img) {
    drawMonsterFallbackSprite(ctx, species.lineType, dx, dy, w, h, species.id);
    return {x: dx, y: dy, w, h};
  }

  let drawSrc: HTMLImageElement | HTMLCanvasElement = img;
  let srcX = 0;
  let srcY = 0;
  let srcW = 'naturalWidth' in img ? img.naturalWidth : img.width;
  let srcH = 'naturalHeight' in img ? img.naturalHeight : img.height;

  if ('naturalWidth' in img) {
    const mip = getTrimmedMipmap(img, species.spriteAssetId);
    if (mip) {
      const pick = selectBestMipSource(mip, w, h);
      drawSrc = pick.drawable;
      srcX = pick.sx;
      srcY = pick.sy;
      srcW = pick.sw;
      srcH = pick.sh;
    }
  }

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (glitchAmount > 0.04) {
    // Horizontal pixel-glitch slice distortion during Stage 2 GENOME REWRITE
    const slices = 10;
    const srcSliceH = srcH / slices;
    const dstSliceH = h / slices;
    for (let i = 0; i < slices; i++) {
      const wave =
        Math.sin(elapsed * 34 + i * 2.1) * 0.6 +
        Math.cos(elapsed * 51 + i * 3.7) * 0.4;
      const offset =
        Math.abs(wave) > 0.32 ? wave * glitchAmount * Math.min(20, w * 0.22) : 0;
      ctx.drawImage(
        drawSrc,
        srcX,
        srcY + i * srcSliceH,
        srcW,
        Math.max(1, srcSliceH),
        dx + offset,
        dy + i * dstSliceH,
        w,
        dstSliceH + 0.5,
      );
    }
  } else {
    ctx.drawImage(drawSrc, srcX, srcY, srcW, srcH, dx, dy, w, h);
  }

  ctx.restore();
  return {x: dx, y: dy, w, h};
}

/**
 * Per-monster synchronized 60fps HTML5 <canvas> animation stage rendering:
 * - Stage 1 (0.00-0.75s): Pre-evolution sprite trembling + inward converging code streams
 * - Stage 2 (0.75-1.65s): Dense cascading digital code shell completely covering the monster
 *   body with horizontal pixel-glitch slices + white-cyan core flash -> sprite swap at 1.35s
 * - Stage 3 (1.65-2.60s+): Digital code burst outward into pixel motes + triumphant scale-pop
 *   emergence of evolved PNGMon with glowing elemental aura ring
 */
function EvolutionMonsterCanvas({
  item,
  timelineRef,
  compact,
}: {
  item: EvolutionStageItem;
  timelineRef: React.MutableRefObject<number>;
  compact: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const itemRef = useRef(item);
  itemRef.current = item;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['#22d3ee', '#4ade80', '#e879f9', '#67e8f9', '#eab308'];
    const seedOffset = item.fromSpecies.id * 17 + item.partyIndex * 53;

    const converging: ConvergingGlyph[] = Array.from({length: 28}, (_, i) => ({
      angle: ((i * 2.39996 + seedOffset) % (Math.PI * 2)),
      radiusStart: 0.72 + ((i * 31) % 38) / 100,
      speed: 0.9 + ((i * 19) % 45) / 100,
      glyph: CODE_GLYPHS[(i + seedOffset) % CODE_GLYPHS.length],
      color: palette[(i + item.partyIndex) % 3],
      size: i % 3 === 0 ? 11 : 9,
      phase: (i * 0.13) % 1,
    }));

    const columns: CodeColumn[] = Array.from({length: 13}, (_, i) => ({
      colFrac: -0.92 + (i / 12) * 1.84,
      yOffset: ((i * 0.27 + seedOffset * 0.03) % 1),
      speed: 1.55 + ((i * 17) % 11) * 0.14,
      glyphSeed: i * 7 + seedOffset,
      color:
        i % 3 === 0 ? '#22d3ee' : i % 3 === 1 ? '#4ade80' : '#e879f9',
    }));

    const motes: BurstMote[] = Array.from({length: 38}, (_, i) => ({
      angle: ((i / 38) * Math.PI * 2) + (((i * 13) % 10) - 5) * 0.03,
      speed: 0.45 + ((i * 29) % 65) / 100,
      glyph: CODE_GLYPHS[(i * 3 + seedOffset) % CODE_GLYPHS.length],
      color: palette[i % palette.length],
      isSquare: i % 2 === 0,
      size: i % 4 === 0 ? 5 : 3.5,
      spin: ((i % 2 === 0 ? 1 : -1) * (1.2 + (i % 5) * 0.4)),
    }));

    let rafId = 0;

    const render = () => {
      rafId = requestAnimationFrame(render);
      if (typeof document !== 'undefined' && document.hidden) return;

      const rect = canvas.getBoundingClientRect();
      const w = Math.max(84, Math.round(rect.width));
      const h = Math.max(76, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const t = timelineRef.current;
      const cur = itemRef.current;
      const cx = w * 0.5;
      const cy = h * 0.52;
      const footBottomY = h * 0.86;
      const maxSpriteW = w * 0.74;
      const maxSpriteH = h * 0.72;
      const minDim = Math.min(w, h);

      // Subtle PCB radial mainframe backdrop inside stage
      const bgR = Math.max(12, Math.max(w, h) * 0.65);
      if (Number.isFinite(cx) && Number.isFinite(cy) && Number.isFinite(bgR)) {
        const bgGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, bgR);
        if (t < STAGE_1_END) {
          bgGrad.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
          bgGrad.addColorStop(0.6, 'rgba(15, 42, 82, 0.35)');
          bgGrad.addColorStop(1, 'rgba(5, 9, 18, 0)');
        } else if (t < STAGE_2_END) {
          bgGrad.addColorStop(0, 'rgba(232, 121, 249, 0.32)');
          bgGrad.addColorStop(0.55, 'rgba(34, 211, 238, 0.22)');
          bgGrad.addColorStop(1, 'rgba(5, 9, 18, 0)');
        } else {
          bgGrad.addColorStop(0, 'rgba(234, 179, 8, 0.28)');
          bgGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.16)');
          bgGrad.addColorStop(1, 'rgba(5, 9, 18, 0)');
        }
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);
      }

      // Faint PCB circuit grid lines behind sprite
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.12)';
      ctx.lineWidth = 1;
      const step = Math.max(18, Math.round(minDim * 0.2));
      for (let gx = step; gx < w; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx + 0.5, 0);
        ctx.lineTo(gx + 0.5, h);
        ctx.stroke();
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy + 0.5);
        ctx.lineTo(w, gy + 0.5);
        ctx.stroke();
      }
      ctx.restore();

      // Stage 3: Elemental Aura Ring & Gold Shimmer behind newly evolved PNGMon
      if (t >= STAGE_2_END) {
        const emT = t - STAGE_2_END;
        const ringReveal = Math.min(1, emT / 0.35);
        const pulse = 1 + 0.05 * Math.sin(emT * 4.5);
        const auraR = Math.max(6, minDim * 0.36 * ringReveal * pulse);

        ctx.save();
        // Ground contact pedestal ring
        ctx.strokeStyle = cur.toSpecies.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.72 * ringReveal;
        ctx.beginPath();
        ctx.ellipse(
          cx,
          footBottomY,
          Math.max(4, minDim * 0.34 * ringReveal),
          Math.max(2, minDim * 0.1 * ringReveal),
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();

        // Outer rotating elemental halo
        ctx.translate(cx, cy);
        ctx.rotate(emT * 0.7);
        ctx.strokeStyle = cur.toSpecies.color;
        ctx.lineWidth = 2.4;
        ctx.globalAlpha = 0.65 * ringReveal;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, auraR, 0, Math.PI * 2);
        ctx.stroke();

        // Counter-rotating gold inner ring
        ctx.rotate(-emT * 1.45);
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.55 * ringReveal;
        ctx.setLineDash([4, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(4, auraR * 0.8), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        // Stage 1-2: Spinning compilation target ring behind monster
        const chargePct = Math.min(1, t / SPRITE_SWAP_TIME);
        const ringR = Math.max(
          6,
          minDim * (0.4 - chargePct * 0.08 + Math.sin(t * 14) * 0.015),
        );
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (2.2 + chargePct * 4.5));
        ctx.strokeStyle = t < STAGE_1_END ? '#22d3ee' : '#e879f9';
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = 0.45 + chargePct * 0.4;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Compute monster sprite scale, tremble, glitch & active species
      const isSwapped = t >= SPRITE_SWAP_TIME;
      const activeSpecies = isSwapped ? cur.toSpecies : cur.fromSpecies;

      let spriteScale = 1;
      let jitterX = 0;
      let glitchAmt = 0;
      let bobY = 0;

      if (t < STAGE_1_END) {
        const p1 = Math.max(0, t / STAGE_1_END);
        const amp = 1.2 + p1 * 3.8;
        jitterX = Math.sin(t * 58 + seedOffset) * amp;
        spriteScale = 1 + Math.sin(t * 28) * 0.025 * p1;
      } else if (t < STAGE_2_END) {
        const p2 = (t - STAGE_1_END) / (STAGE_2_END - STAGE_1_END);
        jitterX = Math.sin(t * 72 + seedOffset) * (3.5 * (1 - Math.abs(p2 - 0.65)));
        glitchAmt = Math.sin(p2 * Math.PI);
        if (isSwapped) {
          const postSwapP = (t - SPRITE_SWAP_TIME) / (STAGE_2_END - SPRITE_SWAP_TIME);
          spriteScale = 0.82 + postSwapP * 0.14;
        } else {
          spriteScale = 1 - p2 * 0.08;
        }
      } else {
        const emT = t - STAGE_2_END;
        // Triumphant elastic scale-pop (0.86 -> 1.14 -> 1.0), then gentle living breath
        if (emT < 0.42) {
          const u = emT / 0.42;
          const overshoot = Math.sin(u * Math.PI) * 0.16;
          spriteScale = 0.88 + u * 0.12 + overshoot;
        } else {
          spriteScale = 1 + Math.sin((emT - 0.42) * 3.4) * 0.025;
          bobY = -Math.abs(Math.sin((emT - 0.42) * 2.6)) * 2.5;
        }
      }

      // Soft ground contact shadow
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 16, 0.68)';
      ctx.beginPath();
      ctx.ellipse(
        cx,
        footBottomY + 1,
        Math.max(4, minDim * 0.26 * spriteScale),
        Math.max(2, minDim * 0.075),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.restore();

      // Draw active PNGMon sprite
      const spriteBox = drawSafeSpriteToCanvas(
        ctx,
        activeSpecies,
        cx,
        footBottomY + bobY,
        maxSpriteW,
        maxSpriteH,
        spriteScale,
        jitterX,
        glitchAmt,
        t,
      );

      // STAGE 1: Scanline flickers + converging inward code streams
      if (t < STAGE_1_END + 0.15) {
        const p1 = Math.min(1, t / STAGE_1_END);
        const fadeOut =
          t <= STAGE_1_END
            ? 1
            : Math.max(0, 1 - (t - STAGE_1_END) / 0.15);

        // Sweeping cyan/magenta scanline flicker over sprite
        ctx.save();
        const scanY = ((t * 1.9) % 1) * h;
        ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
        ctx.fillRect(0, scanY, w, 3);
        ctx.fillStyle = 'rgba(232, 121, 249, 0.18)';
        ctx.fillRect(0, (scanY + h * 0.47) % h, w, 2);
        ctx.restore();

        // Converging digital code glyphs swarming inward toward monster center
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const fontPx = compact ? 9 : 11;
        ctx.font = `700 ${fontPx}px "JetBrains Mono", "Consolas", monospace`;
        for (const g of converging) {
          const prog = (p1 * g.speed + g.phase) % 1;
          const dist = Math.max(0.06, g.radiusStart * (1 - prog * 0.9));
          const ang = g.angle + prog * 0.9;
          const gx = cx + Math.cos(ang) * (w * 0.52) * dist;
          const gy = cy + Math.sin(ang) * (h * 0.52) * dist;
          const alpha = Math.sin(prog * Math.PI) * 0.95 * fadeOut;
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
          ctx.fillStyle = g.color;
          ctx.fillText(g.glyph, gx, gy);
        }
        ctx.restore();
      }

      // STAGE 2: Dense cascading digital code shell COMPLETELY COVERING the monster's body
      if (t >= STAGE_1_END - 0.1 && t <= STAGE_2_END + 0.08) {
        let coverIntensity = 0;
        if (t < STAGE_1_END + 0.25) {
          coverIntensity = Math.max(0, (t - (STAGE_1_END - 0.1)) / 0.35);
        } else if (t <= STAGE_2_END - 0.14) {
          coverIntensity = 1;
        } else {
          coverIntensity = Math.max(0, 1 - (t - (STAGE_2_END - 0.14)) / 0.22);
        }

        const shellCx = spriteBox.x + spriteBox.w * 0.5;
        const shellCy = spriteBox.y + spriteBox.h * 0.5;
        const shellRx = Math.max(18, spriteBox.w * 0.58);
        const shellRy = Math.max(18, spriteBox.h * 0.58);

        ctx.save();
        // Clip dense cascading code matrix tightly to a glowing cocoon covering the monster body
        ctx.beginPath();
        ctx.ellipse(shellCx, shellCy, shellRx, shellRy, 0, 0, Math.PI * 2);
        ctx.clip();

        // Translucent dark-navy/cyan digital backing so code completely blankets the monster at peak
        ctx.fillStyle = `rgba(5, 16, 34, ${0.86 * coverIntensity})`;
        ctx.fillRect(
          shellCx - shellRx,
          shellCy - shellRy,
          shellRx * 2,
          shellRy * 2,
        );

        // Chromatic glitch bars sweeping inside the cocoon
        for (let b = 0; b < 5; b++) {
          const barY =
            shellCy -
            shellRy +
            (((t * (1.8 + b * 0.45) + b * 0.23) % 1) * shellRy * 2);
          ctx.fillStyle =
            b % 2 === 0
              ? `rgba(34, 211, 238, ${0.32 * coverIntensity})`
              : `rgba(232, 121, 249, ${0.32 * coverIntensity})`;
          ctx.fillRect(shellCx - shellRx, barY, shellRx * 2, 3 + (b % 3));
        }

        // Dense falling binary/hex glyph rain columns covering 100% of body
        const glyphFont = compact ? 9 : 11;
        const rowStep = compact ? 10 : 12;
        ctx.font = `700 ${glyphFont}px "JetBrains Mono", "Consolas", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const rows = Math.max(6, Math.ceil((shellRy * 2) / rowStep) + 1);
        for (const col of columns) {
          const colX = shellCx + col.colFrac * shellRx;
          const scrollPx = ((t * col.speed + col.yOffset) % 1) * (shellRy * 2);
          for (let r = 0; r < rows; r++) {
            const gy =
              shellCy -
              shellRy +
              ((r * rowStep + scrollPx) % (shellRy * 2));
            const glyphIdx =
              Math.floor(t * 14 + col.glyphSeed + r * 3) % CODE_GLYPHS.length;
            const isLead = r === 0 || r === Math.floor(rows / 2);
            ctx.globalAlpha = Math.max(
              0,
              Math.min(1, (isLead ? 1.0 : 0.82) * coverIntensity),
            );
            ctx.fillStyle = isLead ? '#ecfeff' : col.color;
            ctx.fillText(CODE_GLYPHS[glyphIdx], colX, gy);
          }
        }
        ctx.restore();

        // Crisp luminous outline around the digital code cocoon
        ctx.save();
        ctx.strokeStyle = t >= SPRITE_SWAP_TIME ? '#eab308' : '#22d3ee';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.85 * coverIntensity;
        ctx.beginPath();
        ctx.ellipse(shellCx, shellCy, shellRx, shellRy, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Intensifying white-cyan core flash peaking at SPRITE_SWAP_TIME (1.35s)
        const distFromPeak = Math.abs(t - SPRITE_SWAP_TIME);
        if (distFromPeak < 0.34) {
          const flashStrength = Math.pow(1 - distFromPeak / 0.34, 1.6);
          const flashR = Math.max(
            8,
            Math.max(shellRx, shellRy) * (0.95 + flashStrength * 0.45),
          );
          if (
            Number.isFinite(shellCx) &&
            Number.isFinite(shellCy) &&
            Number.isFinite(flashR)
          ) {
            const fGrad = ctx.createRadialGradient(
              shellCx,
              shellCy,
              1,
              shellCx,
              shellCy,
              flashR,
            );
            fGrad.addColorStop(0, `rgba(255, 255, 255, ${0.98 * flashStrength})`);
            fGrad.addColorStop(
              0.42,
              `rgba(103, 232, 249, ${0.82 * flashStrength})`,
            );
            fGrad.addColorStop(
              0.78,
              `rgba(232, 121, 249, ${0.38 * flashStrength})`,
            );
            fGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
            ctx.save();
            ctx.fillStyle = fGrad;
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
          }
        }
      }

      // STAGE 3: Digital code shatter burst outward + ambient emerged sparkles
      if (t >= STAGE_2_END) {
        const burstT = t - STAGE_2_END;
        if (burstT < 0.95) {
          const p = burstT / 0.95;
          const easeOut = 1 - Math.pow(1 - p, 2.5);
          const alpha = Math.max(0, 1 - Math.pow(p, 1.35));

          // Expanding shockwave ring
          ctx.save();
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = Math.max(1, 3.5 * (1 - p));
          ctx.globalAlpha = alpha * 0.85;
          ctx.beginPath();
          ctx.arc(
            cx,
            cy,
            Math.max(4, minDim * (0.18 + easeOut * 0.48)),
            0,
            Math.PI * 2,
          );
          ctx.stroke();
          ctx.restore();

          // Exploding code motes & pixel bits
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const mFont = compact ? 8 : 10;
          ctx.font = `700 ${mFont}px "JetBrains Mono", "Consolas", monospace`;
          for (const m of motes) {
            const dist = (0.14 + easeOut * 0.62 * m.speed) * Math.max(w, h);
            const mx = cx + Math.cos(m.angle) * dist;
            const my = cy + Math.sin(m.angle) * dist - p * 10;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = m.color;
            if (m.isSquare) {
              const s = Math.max(2, m.size * (1 - p * 0.4));
              ctx.fillRect(Math.round(mx - s / 2), Math.round(my - s / 2), s, s);
            } else {
              ctx.fillText(m.glyph, mx, my);
            }
          }
          ctx.restore();
        } else {
          // Gentle post-emergence drifting pixel sparkles
          ctx.save();
          for (let i = 0; i < 8; i++) {
            const phase = (t * 0.55 + i * 0.17) % 1;
            const sx =
              cx + Math.cos(i * 1.9 + t * 0.8) * (w * 0.34);
            const sy = footBottomY - phase * (h * 0.72);
            const a = Math.sin(phase * Math.PI) * 0.75;
            ctx.globalAlpha = Math.max(0, a);
            ctx.fillStyle =
              i % 3 === 0 ? '#eab308' : i % 3 === 1 ? '#22d3ee' : '#e879f9';
            ctx.fillRect(Math.round(sx), Math.round(sy), 3, 3);
          }
          ctx.restore();
        }
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [item.fromSpecies.id, item.toSpecies.id, item.partyIndex, compact, timelineRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={`${item.fromSpecies.name} evolving into ${item.toSpecies.name}`}
      className="w-full h-full block pointer-events-none"
    />
  );
}

export default function EvolutionOverlay({
  evolutions,
  activeInputMode = 'keyboard',
  controlConfig,
  onComplete,
}: EvolutionOverlayProps) {
  const [phase, setPhase] = useState<'SURGE' | 'REWRITE' | 'EMERGED'>('SURGE');
  const [swapped, setSwapped] = useState(false);
  const [armed, setArmed] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  const timelineRef = useRef(0);
  const phaseRef = useRef<'SURGE' | 'REWRITE' | 'EMERGED'>('SURGE');
  const armedRef = useRef(false);
  const skippedAtRef = useRef(0);
  const finishedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const batchKey = evolutions
    .map((e) => `${e.partyUid}:${e.fromSpecies.id}->${e.toSpecies.id}`)
    .join('|');

  // Eagerly ensure all pre-evolution & evolved static PNGs are loaded
  useEffect(() => {
    for (const evo of evolutions) {
      ensureMonsterImageLoaded(evo.fromSpecies.id);
      ensureMonsterImageLoaded(evo.toSpecies.id);
    }
  }, [evolutions, batchKey]);

  // 700ms input-arming safety guard on mount / new batch
  useEffect(() => {
    finishedRef.current = false;
    skippedAtRef.current = 0;
    timelineRef.current = 0;
    phaseRef.current = 'SURGE';
    armedRef.current = false;
    setArmed(false);
    setPhase('SURGE');
    setSwapped(false);
    setProgressPct(0);

    const armTimer = window.setTimeout(() => {
      armedRef.current = true;
      setArmed(true);
    }, ARMING_MS);

    return () => window.clearTimeout(armTimer);
  }, [batchKey]);

  // Synchronized master animation clock + 16-bit synthesized audio evolution sequence (via gameAudio, respects mute!)
  useEffect(() => {
    let rafId = 0;
    let lastNow = performance.now();
    let lastProgressBucket = -1;

    // Scheduled 16-bit compilation arpeggio notes (in seconds)
    const arpeggioSteps: Array<{
      at: number;
      freq: number;
      freqTo?: number;
      dur: number;
      type: OscillatorType;
      gain: number;
    }> = [
      // Stage 1: Ascending data compilation arpeggio
      {at: 0.04, freq: 261.63, dur: 0.09, type: 'square', gain: 0.07},
      {at: 0.16, freq: 329.63, dur: 0.09, type: 'square', gain: 0.07},
      {at: 0.28, freq: 392.0, dur: 0.09, type: 'square', gain: 0.075},
      {at: 0.4, freq: 493.88, dur: 0.09, type: 'square', gain: 0.075},
      {at: 0.52, freq: 523.25, dur: 0.1, type: 'triangle', gain: 0.09},
      {at: 0.65, freq: 587.33, dur: 0.1, type: 'triangle', gain: 0.09},
      // Stage 2: Accelerating genome rewrite pulses
      {at: 0.78, freq: 659.25, dur: 0.08, type: 'square', gain: 0.08},
      {at: 0.9, freq: 783.99, dur: 0.08, type: 'square', gain: 0.08},
      {at: 1.02, freq: 880.0, dur: 0.08, type: 'square', gain: 0.085},
      {at: 1.14, freq: 987.77, dur: 0.08, type: 'square', gain: 0.085},
      {at: 1.25, freq: 1046.5, freqTo: 1567.98, dur: 0.14, type: 'sawtooth', gain: 0.09},
    ];
    let nextNoteIdx = 0;
    let playedSwapBurst = false;
    let playedEmergenceFanfare = false;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (typeof document !== 'undefined' && document.hidden) {
        lastNow = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const t = timelineRef.current + dt;
      timelineRef.current = t;

      // Fire synchronized compilation arpeggio notes while progressing naturally
      while (
        nextNoteIdx < arpeggioSteps.length &&
        t >= arpeggioSteps[nextNoteIdx].at
      ) {
        const note = arpeggioSteps[nextNoteIdx];
        nextNoteIdx += 1;
        // Skip stale backlog notes if user jumped ahead via SKIP
        if (t - note.at < 0.15) {
          gameAudio.playTone({
            type: note.type,
            freq: note.freq,
            freqTo: note.freqTo,
            dur: note.dur,
            gain: note.gain,
          });
        }
      }

      if (!playedSwapBurst && t >= SPRITE_SWAP_TIME) {
        playedSwapBurst = true;
        setSwapped(true);
        if (t - SPRITE_SWAP_TIME < 0.25) {
          gameAudio.playTone({
            type: 'triangle',
            freq: 440,
            freqTo: 1760,
            dur: 0.22,
            gain: 0.11,
          });
        }
      }

      if (t >= STAGE_2_END) {
        if (phaseRef.current !== 'EMERGED') {
          phaseRef.current = 'EMERGED';
          setPhase('EMERGED');
        }
        if (!playedEmergenceFanfare) {
          playedEmergenceFanfare = true;
          gameAudio.playPowerupChime();
          gameAudio.playLevelUpStinger();
        }
      } else if (t >= STAGE_1_END) {
        if (phaseRef.current !== 'REWRITE') {
          phaseRef.current = 'REWRITE';
          setPhase('REWRITE');
        }
      }

      const pct = Math.min(100, Math.round((t / STAGE_3_END) * 100));
      const bucket = Math.floor(pct / 2);
      if (bucket !== lastProgressBucket) {
        lastProgressBucket = bucket;
        setProgressPct(pct);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [batchKey]);

  const handleSkipToReveal = useCallback(() => {
    if (!armedRef.current) return;
    if (phaseRef.current === 'EMERGED') return;
    skippedAtRef.current = performance.now();
    timelineRef.current = STAGE_2_END + 0.02;
    phaseRef.current = 'EMERGED';
    setSwapped(true);
    setPhase('EMERGED');
    setProgressPct(100);
    gameAudio.playPowerupChime();
    gameAudio.playConfirmSelect();
  }, []);

  const handleContinue = useCallback(() => {
    if (!armedRef.current || finishedRef.current) return;
    if (phaseRef.current !== 'EMERGED') {
      handleSkipToReveal();
      return;
    }
    // Brief 220ms grace after SKIP so rapid taps never accidentally dismiss the emerged reveal
    if (
      skippedAtRef.current > 0 &&
      performance.now() - skippedAtRef.current < 220
    ) {
      return;
    }
    finishedRef.current = true;
    gameAudio.playConfirmSelect();
    onCompleteRef.current();
  }, [handleSkipToReveal]);

  // Keyboard (Space / Enter) & Gamepad A event bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'Enter' ||
        e.code === 'Enter' ||
        e.key === ' ' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        if (!armedRef.current) return;
        if (phaseRef.current !== 'EMERGED') {
          handleSkipToReveal();
        } else {
          handleContinue();
        }
      }
    };
    const onGamepadAdvance = () => {
      if (!armedRef.current) return;
      if (phaseRef.current !== 'EMERGED') {
        handleSkipToReveal();
      } else {
        handleContinue();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener(EVOLUTION_ADVANCE_EVENT, onGamepadAdvance);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener(EVOLUTION_ADVANCE_EVENT, onGamepadAdvance);
    };
  }, [handleContinue, handleSkipToReveal]);

  if (evolutions.length === 0) return null;

  const count = evolutions.length;
  const isMulti = count > 1;
  const isTriple = count >= 3;

  const gridClass =
    count === 1
      ? 'grid-cols-1 max-w-md'
      : count === 2
        ? 'grid-cols-2 max-w-3xl'
        : 'grid-cols-3 max-w-5xl';

  const headerPhaseText =
    phase === 'SURGE'
      ? 'DATA SURGE // COMPILING'
      : phase === 'REWRITE'
        ? 'GENOME REWRITE'
        : 'COMPILATION COMPLETE // EMERGENCE';

  const headerAccentClass =
    phase === 'SURGE'
      ? 'text-[#22d3ee]'
      : phase === 'REWRITE'
        ? 'text-[#e879f9]'
        : 'text-[#eab308]';

  const gamepadConfirmLabel =
    activeInputMode === 'gamepad' && controlConfig
      ? formatGamepadButton(
          controlConfig.gamepad.uiConfirm,
          controlConfig.glyphStyle,
        )
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PNGMon Evolution Sequence"
      data-overlay-container=""
      data-playground-modal="true"
      data-testid="evolution-overlay"
      data-evolution-phase={phase}
      data-evolution-count={count}
      style={{
        paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed inset-0 h-[100dvh] w-[100dvw] z-[60] bg-[#050912]/[0.97] overflow-hidden flex flex-col items-center justify-between p-1.5 sm:p-3 [@media(max-height:520px)]:p-1.5 select-none tabular-nums">
      <div aria-hidden="true" className="crt-scanlines" />

      {/* Top Mainframe Status Header */}
      <div className="relative z-10 w-full max-w-5xl shrink-0 bg-[#0f2a52]/95 border border-[#22d3ee]/70 rounded-[2px] px-3 py-1.5 [@media(max-height:450px)]:py-1 flex flex-col gap-1">
        <div className="w-full flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 shrink-0 ${
                phase === 'SURGE'
                  ? 'bg-[#22d3ee] animate-pulse'
                  : phase === 'REWRITE'
                    ? 'bg-[#e879f9] animate-ping'
                    : 'bg-[#eab308]'
              }`}
            />
            <span
              data-testid="evolution-phase-banner"
              className={`crt-display text-xs sm:text-base [@media(max-height:450px)]:text-xs font-bold tracking-wider truncate ${headerAccentClass}`}>
              // {headerPhaseText}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {isMulti && (
              <span
                data-testid="evolution-multi-badge"
                className="px-1.5 py-0.5 rounded-[2px] bg-[#050912] border border-[#e879f9]/80 text-[#e879f9] text-[10px] sm:text-xs font-bold whitespace-nowrap">
                ×{count} SIMULTANEOUS
              </span>
            )}
            <span className="text-[10px] sm:text-xs font-bold text-[#22d3ee] whitespace-nowrap">
              {progressPct}%
            </span>
          </div>
        </div>

        {/* Compilation Progress Bar */}
        <div className="w-full h-1 bg-[#050912] overflow-hidden">
          <div
            className={`h-full transition-all duration-75 ${
              phase === 'SURGE'
                ? 'bg-[#22d3ee]'
                : phase === 'REWRITE'
                  ? 'bg-[#e879f9]'
                  : 'bg-[#eab308]'
            }`}
            style={{width: `${progressPct}%`}}
          />
        </div>
      </div>

      {/* Center Simultaneous Side-by-Side Evolution Stage */}
      <div className="relative z-10 flex-1 w-full min-h-0 flex items-center justify-center overflow-hidden py-1.5 [@media(max-height:450px)]:py-1">
        <div
          data-testid="evolution-stage-grid"
          className={`w-full h-full max-h-[540px] grid ${gridClass} gap-1.5 sm:gap-3.5 items-stretch`}>
          {evolutions.map((evo) => {
            const deltas = [
              {
                key: 'HP',
                val: evo.newStats.maxHp - evo.oldStats.maxHp,
                color: 'text-emerald-300',
              },
              {
                key: 'STR',
                val: evo.newStats.str - evo.oldStats.str,
                color: 'text-orange-300',
              },
              {
                key: 'INT',
                val: evo.newStats.int - evo.oldStats.int,
                color: 'text-sky-300',
              },
              {
                key: 'DEF',
                val: evo.newStats.def - evo.oldStats.def,
                color: 'text-blue-300',
              },
              {
                key: 'WIL',
                val: evo.newStats.wil - evo.oldStats.wil,
                color: 'text-indigo-300',
              },
              {
                key: 'SPD',
                val: evo.newStats.spd - evo.oldStats.spd,
                color: 'text-yellow-300',
              },
            ];
            const bstGain = Math.max(0, evo.newStats.bst - evo.oldStats.bst);
            const activeTypes =
              phase === 'EMERGED' ? evo.toSpecies.types : evo.fromSpecies.types;

            return (
              <div
                key={evo.partyUid}
                data-testid={`evolution-card-${evo.partyIndex}`}
                className={`min-w-0 min-h-0 flex flex-col justify-between bg-[#0a1830] border-2 rounded-[2px] overflow-hidden transition-colors duration-200 ${
                  phase === 'SURGE'
                    ? 'border-[#22d3ee]/80'
                    : phase === 'REWRITE'
                      ? 'border-[#e879f9]'
                      : 'border-[#eab308]'
                }`}>
                {/* Card Header: Slot + Old -> New Name */}
                <div className="w-full shrink-0 bg-[#0f2a52] border-b border-[#22d3ee]/35 px-1.5 sm:px-3 py-1 [@media(max-height:450px)]:py-0.5 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[11px] font-bold leading-none">
                    <span
                      className={`truncate ${
                        evo.isStarter ? 'text-[#eab308]' : 'text-[#22d3ee]'
                      }`}>
                      {evo.slotBadge}
                    </span>
                    <span className="text-slate-200 shrink-0">
                      LV.{evo.level}
                    </span>
                  </div>

                  <div
                    className={`crt-display font-bold leading-tight truncate ${
                      isTriple
                        ? 'text-[10px] sm:text-sm [@media(max-height:450px)]:text-[10px]'
                        : isMulti
                          ? 'text-xs sm:text-base [@media(max-height:450px)]:text-xs'
                          : 'text-sm sm:text-xl [@media(max-height:450px)]:text-sm'
                    }`}>
                    {swapped ? (
                      <span className="inline-flex items-center gap-1 max-w-full truncate">
                        <span className="text-slate-400 line-through truncate hidden min-[420px]:inline">
                          {evo.fromSpecies.name}
                        </span>
                        <span className="text-[#22d3ee] hidden min-[420px]:inline">
                          →
                        </span>
                        <span className="text-[#eab308] truncate">
                          {evo.toSpecies.name}
                        </span>
                      </span>
                    ) : (
                      <span className="text-[#22d3ee] truncate">
                        {evo.fromSpecies.name}
                      </span>
                    )}
                  </div>
                </div>

                {/* Synchronized Digital-Code Transformation Canvas */}
                <div className="flex-1 w-full min-h-[78px] relative overflow-hidden bg-[#050912]">
                  <EvolutionMonsterCanvas
                    item={evo}
                    timelineRef={timelineRef}
                    compact={isTriple}
                  />
                  {phase === 'EMERGED' && bstGain > 0 && (
                    <div className="pointer-events-none [@media(max-height:450px)]:hidden absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-[2px] bg-[#050912]/90 border border-[#eab308]/80 text-[#eab308] text-[9px] sm:text-[11px] font-bold">
                      BST +{bstGain}
                    </div>
                  )}
                </div>

                {/* Card Footer: Types + Stat-Boost Deltas */}
                <div className="w-full shrink-0 bg-[#071124] border-t border-[#22d3ee]/30 px-1.5 sm:px-2.5 py-1.5 [@media(max-height:450px)]:py-1 flex flex-col gap-1">
                  {/* Type Pills */}
                  <div className="flex flex-wrap items-center justify-center gap-1 min-h-[18px]">
                    {phase === 'REWRITE' ? (
                      <span className="text-[9px] sm:text-[11px] font-bold text-[#e879f9] tracking-widest animate-pulse">
                        REWRITING GENOME...
                      </span>
                    ) : (
                      <>
                        {activeTypes.map((t) => (
                          <span
                            key={`${evo.partyUid}-type-${t}`}
                            className={`px-1 sm:px-1.5 py-0 rounded-[2px] border font-bold leading-tight ${
                              isTriple
                                ? 'text-[8.5px] sm:text-[10px]'
                                : 'text-[9.5px] sm:text-[11px]'
                            } ${TYPE_BADGE_MAP[t] ?? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60'}`}>
                            {t}
                          </span>
                        ))}
                        {phase === 'EMERGED' && evo.gainedNewType && (
                          <span className="px-1 py-0 rounded-[2px] bg-[#e879f9]/20 border border-[#e879f9] text-[#e879f9] text-[8.5px] sm:text-[10px] font-bold leading-tight">
                            +TYPE!
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Stat-Boost Delta Grid */}
                  <div
                    data-testid={`evolution-stats-${evo.partyIndex}`}
                    className={`w-full grid ${
                      isTriple ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-3'
                    } gap-0.5 sm:gap-1 transition-opacity duration-200 ${
                      phase === 'EMERGED' ? 'opacity-100' : 'opacity-25'
                    }`}>
                    {deltas.map((d) => {
                      const sign = d.val >= 0 ? '+' : '';
                      return (
                        <div
                          key={`${evo.partyUid}-stat-${d.key}`}
                          className="px-1 py-0.5 rounded-[2px] bg-[#050912] border border-[#22d3ee]/25 flex items-center justify-between gap-0.5 text-[8.5px] sm:text-[11px] [@media(max-height:450px)]:text-[8.5px] font-bold leading-none">
                          <span className={d.color}>{d.key}</span>
                          <span
                            className={
                              phase === 'EMERGED'
                                ? d.val > 0
                                  ? 'text-[#eab308]'
                                  : 'text-slate-400'
                                : 'text-slate-600'
                            }>
                            {phase === 'EMERGED' ? `${sign}${d.val}` : '--'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Safe-Input Action Bar (700ms Arming Guard + SKIP / CONTINUE) */}
      <div className="relative z-10 w-full max-w-md shrink-0 pt-1 flex flex-col items-center gap-1">
        {phase !== 'EMERGED' ? (
          <button
            type="button"
            disabled={!armed}
            data-testid="evolution-skip-button"
            onClick={handleSkipToReveal}
            className={`w-full min-h-[44px] [@media(max-height:450px)]:min-h-[38px] px-4 py-2 rounded-[2px] border font-bold text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 transition-colors ${
              armed
                ? 'bg-[#0f2a52] hover:bg-[#22d3ee] text-[#22d3ee] hover:text-[#050912] border-[#22d3ee] cursor-pointer'
                : 'bg-[#081224] text-slate-500 border-slate-700 cursor-not-allowed'
            }`}>
            <span>
              {armed
                ? gamepadConfirmLabel
                  ? `[${gamepadConfirmLabel}] SKIP ANIMATION`
                  : 'SKIP ANIMATION'
                : 'COMPILING DIGITAL CODE...'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            autoFocus
            disabled={!armed}
            data-testid="evolution-continue-button"
            onClick={handleContinue}
            className={`w-full min-h-[48px] [@media(max-height:450px)]:min-h-[40px] px-5 py-2 rounded-[2px] font-bold text-sm sm:text-base tracking-wide flex items-center justify-center gap-2 transition-colors ${
              armed
                ? 'bg-[#eab308] hover:bg-amber-300 text-[#050912] border border-amber-200 shadow-[0_0_20px_rgba(234,179,8,0.45)] cursor-pointer'
                : 'bg-[#081224] text-slate-500 border-slate-700 cursor-not-allowed'
            }`}>
            <Sparkles size={16} className="shrink-0" />
            <span>
              {gamepadConfirmLabel
                ? `[${gamepadConfirmLabel}] CONTINUE`
                : 'CONTINUE'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
