// tslint:disable
/* eslint-disable */
import React, {useEffect, useRef} from 'react';
import {
  FINAL_BOSS_SPECIES_ID,
  getSpecies,
} from './gameData';
import {
  createMonsterAnimState,
  MonsterAnimState,
} from './monsterAnimations';
import {
  ensureMonsterImageLoaded,
  getMonsterCanvasSource,
} from './src/game/proceduralMonsterSprites';
import {
  DrawableSpriteSource,
  drawArticulatedMonster,
} from './src/game/spriteAnimator';
import {computeTrimmedFitBox} from './src/game/spriteCache';
import {SpriteSheetAnimState} from './src/game/spriteSheetAnimator';

export interface AnimatedMonsterSpriteProps {
  speciesId: number;
  src?: string;
  size?: number;
  width?: number;
  height?: number;
  animateMove?: boolean;
  /** Optional explicit multi-state sprite-sheet state override (e.g. Codex preview) */
  spriteSheetState?: SpriteSheetAnimState;
  /** Incrementing key to restart one-shot sprite-sheet states (`attack`, `hurt`) from frame 0 */
  spriteSheetStateKey?: number;
  /** Disable sprite-sheet playback (used to keep undiscovered Codex silhouettes clean) */
  disableSpriteSheet?: boolean;
  facing?: 'left' | 'right';
  isFinalBoss?: boolean;
  bossPhase?: 1 | 2 | 3;
  drawShadow?: boolean;
  drawStageAura?: boolean;
  hopTrigger?: number;
  paused?: boolean;
  className?: string;
  alt?: string;
}

/**
 * Reusable 60fps multi-region articulated pixel-art sprite canvas component
 * powered by `src/game/spriteAnimator.ts`.
 * Used on Title Screen Showcase, Starter Selection Preview (Idle / Walk),
 * In-Run Monster Stats Menu (P), and Full-Party Recruit Offer modal.
 */
export default function AnimatedMonsterSprite({
  speciesId,
  src,
  size = 96,
  width,
  height,
  animateMove = false,
  spriteSheetState,
  spriteSheetStateKey = 0,
  disableSpriteSheet = false,
  facing = 'right',
  isFinalBoss = false,
  bossPhase = 1,
  drawShadow = true,
  drawStageAura = false,
  hopTrigger = 0,
  paused = false,
  className = '',
  alt,
}: AnimatedMonsterSpriteProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logicalW = Math.max(32, Math.round(width ?? size));
  const logicalH = Math.max(32, Math.round(height ?? size));

  const propsRef = useRef({
    speciesId,
    src,
    logicalW,
    logicalH,
    animateMove,
    spriteSheetState,
    disableSpriteSheet,
    facing,
    isFinalBoss: isFinalBoss || speciesId === FINAL_BOSS_SPECIES_ID,
    bossPhase,
    drawShadow,
    drawStageAura,
    paused,
  });
  propsRef.current = {
    speciesId,
    src,
    logicalW,
    logicalH,
    animateMove,
    spriteSheetState,
    disableSpriteSheet,
    facing,
    isFinalBoss: isFinalBoss || speciesId === FINAL_BOSS_SPECIES_ID,
    bossPhase,
    drawShadow,
    drawStageAura,
    paused,
  };

  const animRef = useRef<MonsterAnimState>(
    createMonsterAnimState(0, 0, speciesId),
  );
  const hopTimerRef = useRef(0);
  const lastHopTriggerRef = useRef(hopTrigger);
  const sheetStateElapsedRef = useRef(0);

  useEffect(() => {
    if (hopTrigger !== lastHopTriggerRef.current) {
      lastHopTriggerRef.current = hopTrigger;
      hopTimerRef.current = 0.42;
    }
  }, [hopTrigger]);

  // Reset sprite-sheet state timer to frame 0 whenever state, trigger key, or species changes
  useEffect(() => {
    sheetStateElapsedRef.current = 0;
  }, [speciesId, spriteSheetState, spriteSheetStateKey]);

  // Reset walk phase cleanly & eagerly kick off priority static PNG load when switching species
  useEffect(() => {
    animRef.current = createMonsterAnimState(0, 0, speciesId);
    ensureMonsterImageLoaded(speciesId, undefined, undefined, true);
  }, [speciesId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastRenderAt = 0;
    let elapsed = 0;

    const renderFrame = (now: number) => {
      rafId = requestAnimationFrame(renderFrame);
      if (
        propsRef.current.paused ||
        (typeof document !== 'undefined' && document.hidden)
      ) {
        lastTime = now;
        return;
      }
      // Smooth 30fps cap for UI sprite previews to prevent windowed/mobile GPU contention
      if (lastRenderAt > 0 && now - lastRenderAt < 30) {
        return;
      }
      lastRenderAt = now;

      const dt = Math.min(0.06, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;
      sheetStateElapsedRef.current += dt;

      const cur = propsRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelW = Math.round(cur.logicalW * dpr);
      const pixelH = Math.round(cur.logicalH * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, cur.logicalW, cur.logicalH);

      const anim = animRef.current;
      if (cur.animateMove) {
        // Rhythmic walk / swim / flap / chug preview cadence (~0.38s per step)
        if (anim.moveProgress >= 1) {
          anim.moveProgress = 0;
          anim.stepParity = anim.stepParity === 0 ? 1 : 0;
          anim.moveDirX = cur.facing === 'right' ? 1 : -1;
          anim.moveDirY = 0;
        } else {
          anim.moveProgress = Math.min(1, anim.moveProgress + dt / 0.38);
          if (anim.moveProgress >= 1) {
            anim.moveProgress = 0;
            anim.stepParity = anim.stepParity === 0 ? 1 : 0;
          }
        }
      } else {
        anim.moveProgress = 1;
        anim.moveDirX = 0;
        anim.moveDirY = 0;
      }

      let extraHopY = 0;
      if (hopTimerRef.current > 0) {
        hopTimerRef.current = Math.max(0, hopTimerRef.current - dt);
        const hp = 1 - hopTimerRef.current / 0.42;
        extraHopY = -Math.sin(hp * Math.PI) * Math.min(18, cur.logicalH * 0.22);
      }

      const sp = getSpecies(cur.speciesId);
      const img: DrawableSpriteSource | null = getMonsterCanvasSource(sp.id);

      // Trimmed opaque bounds fill the preview box generously with clean breathing room
      // Clear 3-stage visual scale progression for #152 Cog-Chimp < #153 Vine-Gori < #154 Apex-Rilla,
      // plus commanding ancient ent presence for #155 Arbor-Genesis
      const stageEvolutionScale =
        sp.id === 152
          ? 0.8
          : sp.id === 153
            ? 0.92
            : sp.id === 154
              ? 1.04
              : sp.id === 155
                ? 1.06
                : 1;
      const padW = cur.logicalW * 0.82 * stageEvolutionScale;
      const padH = cur.logicalH * 0.8 * stageEvolutionScale;
      const fit = computeTrimmedFitBox(
        img,
        sp.aspectRatio,
        padW,
        padH,
        sp.spriteAssetId,
      );

      const footCenterX = cur.logicalW * 0.5;
      const footBottomY = cur.logicalH * 0.88;

      drawArticulatedMonster({
        ctx,
        img,
        speciesId: sp.id,
        lineType: sp.lineType,
        stage: sp.stage,
        types: sp.types,
        baseFacing: sp.baseFacing,
        facing: cur.facing,
        isBoss: cur.isFinalBoss,
        isFinalBoss: cur.isFinalBoss,
        footCenterX,
        footBottomY,
        tileSize: Math.max(48, cur.logicalH * 0.75),
        footprintSize: 1,
        w: fit.w,
        h: fit.h,
        shadowRx: Math.max(8, fit.w * 0.34),
        shadowRy: Math.max(3, fit.h * 0.11),
        hitFlash: 0,
        elapsed,
        anim,
        animCtx: {
          bossPhase: cur.bossPhase,
          isMiniBoss: false,
          hpRatio: 1,
        },
        drawShadow: cur.drawShadow,
        drawStageAura: cur.drawStageAura,
        extraOffsetY: extraHopY,
        spriteSheetState: cur.spriteSheetState,
        spriteSheetStateTimeSec:
          cur.spriteSheetState !== undefined
            ? sheetStateElapsedRef.current
            : undefined,
        disableSpriteSheet: cur.disableSpriteSheet,
      });
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const spName = alt ?? getSpecies(speciesId).name;

  return (
    <canvas
      ref={canvasRef}
      width={logicalW}
      height={logicalH}
      role="img"
      aria-label={spName}
      style={{
        width: '100%',
        height: '100%',
        maxWidth: `${logicalW}px`,
        maxHeight: `${logicalH}px`,
        imageRendering: 'auto',
      }}
      className={`block object-contain pointer-events-none ${className}`}
    />
  );
}
