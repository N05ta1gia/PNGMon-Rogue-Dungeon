import React, {useEffect, useRef, useState} from 'react';

export interface TouchState {
  stickX: number;
  stickY: number;
  stickActive: boolean;
  held: Record<string, boolean>;
  taps: Record<string, number>;
  usingTouch: boolean;
}

export type SwipeDir = 'left' | 'right' | 'up' | 'down';
export interface SwipeEvent {
  dir: SwipeDir;
  at: number;
}

const isCoarsePointer = (): boolean =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches ?? false);

export const createTouchState = (
  usingTouch = isCoarsePointer(),
): TouchState => ({
  stickX: 0,
  stickY: 0,
  stickActive: false,
  held: {},
  taps: {},
  usingTouch,
});

export function shapeStick(
  x: number,
  y: number,
  deadZone = 0.18,
  expo = 1.5,
): {x: number; y: number} {
  const r = Math.hypot(x, y);
  if (r <= deadZone) return {x: 0, y: 0};
  const k = Math.pow(Math.min(1, (r - deadZone) / (1 - deadZone)), expo) / r;
  return {x: x * k, y: y * k};
}

export function useTouchMode(
  touch: React.MutableRefObject<TouchState>,
): boolean {
  const [showTouchControls, setShowTouchControls] = useState(isCoarsePointer);

  useEffect(() => {
    touch.current.usingTouch = isCoarsePointer();
    let deferredTouch: boolean | null = null;
    let flushTimer = 0;

    const clearDeferred = () => {
      deferredTouch = null;
      if (flushTimer) {
        window.clearTimeout(flushTimer);
        flushTimer = 0;
      }
    };

    const clearActiveTouches = () => {
      Object.assign(touch.current, {
        stickX: 0,
        stickY: 0,
        stickActive: false,
        held: {},
        taps: {},
      });
    };

    const onPointerDown = (e: PointerEvent) => {
      const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
      touch.current.usingTouch = isTouch;
      if (!isTouch) clearActiveTouches();
      const inModal = (e.target as Element | null)?.closest?.(
        '[data-playground-modal="true"], [data-overlay-container], dialog, [role="dialog"]',
      );
      if (inModal) {
        if (flushTimer) {
          window.clearTimeout(flushTimer);
          flushTimer = 0;
        }
        deferredTouch = isTouch;
        return;
      }
      clearDeferred();
      setShowTouchControls(isTouch);
    };

    const flushNow = () => {
      if (deferredTouch === null) return;
      const next = deferredTouch;
      clearDeferred();
      if (!next) clearActiveTouches();
      setShowTouchControls(next);
    };

    const scheduleFallbackFlush = () => {
      if (deferredTouch === null) return;
      if (flushTimer) window.clearTimeout(flushTimer);
      flushTimer = window.setTimeout(flushNow, 120);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        e.isComposing ||
        e.keyCode === 229 ||
        el?.isContentEditable ||
        el?.closest?.('input, textarea, select')
      ) {
        return;
      }
      if (
        e.key === 'Unidentified' ||
        e.key.startsWith('AudioVolume') ||
        e.key.startsWith('Media')
      ) {
        return;
      }
      clearDeferred();
      touch.current.usingTouch = false;
      clearActiveTouches();
      setShowTouchControls(false);
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('click', flushNow, false);
    window.addEventListener('pointerup', scheduleFallbackFlush, true);
    window.addEventListener('pointercancel', scheduleFallbackFlush, true);
    window.addEventListener('blur', flushNow);
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      clearDeferred();
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('click', flushNow, false);
      window.removeEventListener('pointerup', scheduleFallbackFlush, true);
      window.removeEventListener('pointercancel', scheduleFallbackFlush, true);
      window.removeEventListener('blur', flushNow);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [touch]);

  return showTouchControls;
}

export function useTouchReset(
  touch: React.MutableRefObject<TouchState>,
  resetKey?: unknown,
  showTouchControls?: boolean,
  isGameMenuOpen?: boolean,
) {
  useEffect(() => {
    touch.current = createTouchState(touch.current.usingTouch);
  }, [touch, resetKey, isGameMenuOpen]);

  useEffect(() => {
    if (showTouchControls === false) {
      touch.current = createTouchState(touch.current.usingTouch);
    }
  }, [touch, showTouchControls]);

  useEffect(() => {
    const reset = () => {
      touch.current = createTouchState(touch.current.usingTouch);
    };
    const onVisibility = () => {
      if (document.hidden) reset();
    };
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [touch]);
}

export function useSwipes(
  swipeRef: React.MutableRefObject<SwipeEvent | null>,
  enabled: boolean,
  blockUntilRef?: React.MutableRefObject<number>,
) {
  useEffect(() => {
    if (!enabled) return;
    let id: number | null = null;
    let fired = false;
    let x0 = 0;
    let y0 = 0;
    const activePointers = new Set<number>();

    const down = (e: PointerEvent) => {
      activePointers.add(e.pointerId);
      if (activePointers.size >= 2) {
        id = null;
        fired = true;
        swipeRef.current = null;
        return;
      }
      if (blockUntilRef && performance.now() < blockUntilRef.current) {
        return;
      }
      if (id !== null && !e.isPrimary) return;
      const target = e.target as Element | null;
      if (
        target?.closest?.(
          '[data-touch-control="true"], [data-tutorial-card="true"], [data-overlay-container], [data-playground-modal="true"], button, header',
        )
      ) {
        return;
      }
      id = e.pointerId;
      fired = false;
      x0 = e.clientX;
      y0 = e.clientY;
    };

    const move = (e: PointerEvent) => {
      if (activePointers.size >= 2) {
        id = null;
        fired = true;
        swipeRef.current = null;
        return;
      }
      if (blockUntilRef && performance.now() < blockUntilRef.current) {
        return;
      }
      if (e.pointerId !== id || fired) return;
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      fired = true;
      const dir: SwipeDir =
        Math.abs(dx) > Math.abs(dy)
          ? dx > 0
            ? 'right'
            : 'left'
          : dy > 0
            ? 'down'
            : 'up';
      swipeRef.current = {dir, at: performance.now()};
    };

    const up = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (e.pointerId === id) id = null;
    };

    const reset = () => {
      activePointers.clear();
      id = null;
      fired = false;
    };

    window.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('blur', reset);
    };
  }, [swipeRef, enabled, blockUntilRef]);
}

const showPressed = (el: HTMLElement, pressed: boolean) => {
  el.style.opacity = pressed ? '0.9' : '';
};

export function FloatingStick({
  touch,
  radius = 56,
  axis = 'xy',
  className = '',
  style,
}: {
  touch: React.MutableRefObject<TouchState>;
  radius?: number;
  axis?: 'xy' | 'x';
  className?: string;
  style?: React.CSSProperties;
}) {
  const pointerId = useRef<number | null>(null);
  const origin = useRef({x: 0, y: 0});
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);

  const centerStick = () => {
    Object.assign(touch.current, {stickX: 0, stickY: 0, stickActive: false});
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate(0px, 0px)';
    }
  };

  useEffect(
    () => () => {
      Object.assign(touch.current, {stickX: 0, stickY: 0, stickActive: false});
    },
    [touch],
  );

  const release = (e: React.PointerEvent) => {
    if (e.pointerId !== pointerId.current) return;
    pointerId.current = null;
    centerStick();
    if (baseRef.current) {
      Object.assign(baseRef.current.style, {left: '50%', top: '50%'});
    }
  };

  return (
    <div
      data-touch-control="true"
      className={`absolute touch-none select-none pointer-events-auto ${className}`}
      style={{WebkitTouchCallout: 'none', ...style}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        pointerId.current = e.pointerId;
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }
        origin.current = {x: e.clientX, y: e.clientY};
        const rect = e.currentTarget.getBoundingClientRect();
        const half = 56;
        if (baseRef.current) {
          const cx = Math.max(
            half,
            Math.min(Math.max(half, rect.width - half), e.clientX - rect.left),
          );
          const cy = Math.max(
            half,
            Math.min(Math.max(half, rect.height - half), e.clientY - rect.top),
          );
          baseRef.current.style.left = `${cx}px`;
          baseRef.current.style.top = `${cy}px`;
        }
        centerStick();
        touch.current.stickActive = true;
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== pointerId.current) return;
        const dx = e.clientX - origin.current.x;
        const dy = axis === 'x' ? 0 : e.clientY - origin.current.y;
        const len = Math.hypot(dx, dy);
        const k = len > radius ? radius / len : 1;
        touch.current.stickX = (dx * k) / radius;
        touch.current.stickY = (dy * k) / radius;
        if (knobRef.current) {
          knobRef.current.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
        }
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}>
      <div
        ref={baseRef}
        className="absolute -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-2 border-cyan-300/70 bg-slate-950/60 opacity-65 shadow-[0_0_16px_rgba(34,211,238,0.25)]"
        style={{left: '50%', top: '50%'}}>
        <div
          ref={knobRef}
          className="absolute left-1/2 top-1/2 -ml-6 -mt-6 w-12 h-12 rounded-full border-2 border-cyan-200 bg-cyan-400/80 shadow-md"
        />
      </div>
    </div>
  );
}

export function TapButton({
  touch,
  name,
  dataTutorialId,
  className = '',
  style,
  children,
}: {
  touch: React.MutableRefObject<TouchState>;
  name: string;
  dataTutorialId?: string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  const unpress = (e: React.PointerEvent<HTMLButtonElement>) =>
    showPressed(e.currentTarget, false);
  const opacityDefault = /\bopacity-/.test(className) ? '' : 'opacity-75';

  return (
    <button
      type="button"
      data-touch-control="true"
      data-tutorial-id={dataTutorialId}
      className={`touch-none select-none pointer-events-auto ${opacityDefault} ${className}`}
      style={{WebkitTouchCallout: 'none', ...style}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }
        touch.current.taps[name] = (touch.current.taps[name] ?? 0) + 1;
        showPressed(e.currentTarget, true);
      }}
      onPointerUp={unpress}
      onPointerCancel={unpress}
      onLostPointerCapture={unpress}>
      {children}
    </button>
  );
}

type DpadDir = 'up' | 'down' | 'left' | 'right';
type DpadPressedKey = DpadDir | 'wait';

const DPAD_VECTORS: Record<DpadDir, {dx: number; dy: number; label: string}> = {
  up: {dx: 0, dy: -1, label: 'Move Up'},
  down: {dx: 0, dy: 1, label: 'Move Down'},
  left: {dx: -1, dy: 0, label: 'Move Left'},
  right: {dx: 1, dy: 0, label: 'Move Right'},
};

export function DpadControls({
  onStep,
  onWait,
  waitPromptBadge = null,
  waitTitle,
  disabled = false,
  compact = false,
  initialDelayMs = 220,
  repeatMs = 160,
  className = '',
  style,
}: {
  onStep: (dx: number, dy: number) => void;
  onWait: (isRepeat: boolean) => boolean | void;
  waitPromptBadge?: string | null;
  waitTitle?: string;
  disabled?: boolean;
  compact?: boolean;
  initialDelayMs?: number;
  repeatMs?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;
  const onWaitRef = useRef(onWait);
  onWaitRef.current = onWait;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const repeatMsRef = useRef(repeatMs);
  repeatMsRef.current = repeatMs;

  const activePointerRef = useRef<number | null>(null);
  const capturedPointerRef = useRef(false);
  const delayTimerRef = useRef<number | null>(null);
  const repeatTimerRef = useRef<number | null>(null);
  const [pressedKey, setPressedKey] = useState<DpadPressedKey | null>(null);

  const stopHold = () => {
    activePointerRef.current = null;
    capturedPointerRef.current = false;
    if (delayTimerRef.current !== null) {
      window.clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    if (repeatTimerRef.current !== null) {
      window.clearInterval(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
    setPressedKey(null);
  };

  useEffect(() => {
    if (disabled) stopHold();
  }, [disabled]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) stopHold();
    };
    window.addEventListener('blur', stopHold);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopHold();
      window.removeEventListener('blur', stopHold);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const capturePointer = (e: React.PointerEvent<HTMLButtonElement>) => {
    capturedPointerRef.current = false;
    if (e.currentTarget.isConnected) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
        capturedPointerRef.current = true;
      } catch {
        capturedPointerRef.current = false;
      }
    }
  };

  const startHold = (
    dir: DpadDir,
    e: React.PointerEvent<HTMLButtonElement>,
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    if (e.pointerType === 'mouse') e.preventDefault();
    if (disabledRef.current) return;
    stopHold();
    activePointerRef.current = e.pointerId;
    capturePointer(e);
    setPressedKey(dir);
    const vec = DPAD_VECTORS[dir];
    onStepRef.current(vec.dx, vec.dy);
    delayTimerRef.current = window.setTimeout(() => {
      delayTimerRef.current = null;
      if (activePointerRef.current === null || disabledRef.current) {
        stopHold();
        return;
      }
      onStepRef.current(vec.dx, vec.dy);
      repeatTimerRef.current = window.setInterval(() => {
        if (activePointerRef.current === null || disabledRef.current) {
          stopHold();
          return;
        }
        onStepRef.current(vec.dx, vec.dy);
      }, repeatMsRef.current);
    }, initialDelayMs);
  };

  const startWaitHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    if (e.pointerType === 'mouse') e.preventDefault();
    if (disabledRef.current) return;
    stopHold();
    activePointerRef.current = e.pointerId;
    capturePointer(e);
    setPressedKey('wait');
    const keepGoingFirst = onWaitRef.current(false);
    if (keepGoingFirst === false) {
      return;
    }
    delayTimerRef.current = window.setTimeout(() => {
      delayTimerRef.current = null;
      if (activePointerRef.current === null || disabledRef.current) {
        stopHold();
        return;
      }
      const keepGoingDelay = onWaitRef.current(true);
      if (keepGoingDelay === false) {
        stopHold();
        return;
      }
      repeatTimerRef.current = window.setInterval(() => {
        if (activePointerRef.current === null || disabledRef.current) {
          stopHold();
          return;
        }
        const keepGoingTick = onWaitRef.current(true);
        if (keepGoingTick === false) {
          stopHold();
        }
      }, repeatMsRef.current);
    }, initialDelayMs);
  };

  const endHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (e.pointerId !== activePointerRef.current) return;
    stopHold();
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (
      e.pointerId === activePointerRef.current &&
      !capturedPointerRef.current
    ) {
      e.stopPropagation();
      stopHold();
    }
  };

  // Identical square tile footprint across all 5 cross cells (Up, Left, WAIT, Right, Down)
  const cellSizeClass = compact
    ? 'min-w-[48px] min-h-[48px] w-12 h-12'
    : 'min-w-[48px] min-h-[48px] w-12 h-12 sm:w-[52px] sm:h-[52px]';

  const renderDirBtn = (
    dir: DpadDir,
    gridCellClass: string,
    arrowPath: string,
  ) => {
    const isPressed = pressedKey === dir;
    return (
      <button
        type="button"
        data-touch-control="true"
        data-testid={`dpad-${dir}`}
        data-tutorial-id={`dpad-${dir}`}
        aria-label={DPAD_VECTORS[dir].label}
        style={{WebkitTouchCallout: 'none'}}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => startHold(dir, e)}
        onPointerUp={endHold}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={endHold}
        onLostPointerCapture={endHold}
        className={`${gridCellClass} pointer-events-auto touch-none select-none box-border overflow-hidden p-0 ${cellSizeClass} rounded-[2px] border flex items-center justify-center transition-transform duration-75 cursor-pointer ${
          isPressed
            ? 'bg-emerald-400 border-emerald-200 text-[#030907] scale-95 shadow-[0_0_12px_rgba(74,222,128,0.65)] opacity-100'
            : 'bg-[#030907]/92 hover:bg-[#050e0b] border-emerald-400/75 text-emerald-300 shadow-[0_2px_0_#010403] opacity-85 hover:opacity-100'
        }`}>
        <svg
          width="18"
          height="18"
          viewBox="0 0 16 16"
          fill="currentColor"
          aria-hidden="true">
          <path d={arrowPath} />
        </svg>
      </button>
    );
  };

  const isWaitPressed = pressedKey === 'wait';

  return (
    <div
      data-touch-control="true"
      data-testid="dpad-container"
      data-tutorial-id="dpad"
      aria-label="Directional Pad"
      style={{WebkitTouchCallout: 'none', ...style}}
      onContextMenu={(e) => e.preventDefault()}
      className={`absolute touch-none select-none pointer-events-none grid grid-cols-3 grid-rows-3 place-items-center ${
        compact ? 'gap-0' : 'gap-0 min-[400px]:gap-[2px]'
      } ${className}`}>
      {/* (row 1, col 2): Up */}
      {renderDirBtn('up', 'col-start-2 row-start-1', 'M8 2L14 11H2L8 2Z')}

      {/* (row 2, col 1): Left */}
      {renderDirBtn('left', 'col-start-1 row-start-2', 'M2 8L11 2V14L2 8Z')}

      {/* (row 2, col 2): EXACT CENTER Interactive WAIT Button */}
      <button
        type="button"
        data-touch-control="true"
        data-testid="dpad-wait"
        data-tutorial-id="dpad-wait"
        aria-label="Wait / Pass Turn"
        title={waitTitle ?? 'Wait / Pass Turn (hold to repeat)'}
        style={{WebkitTouchCallout: 'none'}}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={startWaitHold}
        onPointerUp={endHold}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={endHold}
        onLostPointerCapture={endHold}
        className={`col-start-2 row-start-2 pointer-events-auto touch-none select-none box-border overflow-hidden p-0 ${cellSizeClass} rounded-[2px] border flex flex-col items-center justify-center leading-none transition-transform duration-75 cursor-pointer tabular-nums ${
          isWaitPressed
            ? 'bg-amber-400 border-amber-100 text-[#030907] scale-95 shadow-[0_0_14px_rgba(251,191,36,0.85)] opacity-100'
            : 'bg-[#120d03]/95 hover:bg-[#1e1505] border-amber-400 text-amber-200 ring-1 ring-inset ring-amber-400/35 shadow-[0_2px_0_#010403,0_0_10px_rgba(251,191,36,0.28)] opacity-95 hover:opacity-100'
        }`}>
        <span className="text-[11px] font-extrabold tracking-tight leading-none">
          WAIT
        </span>
        {waitPromptBadge && !compact ? (
          <>
            <span
              className={`hidden sm:inline text-[9px] font-bold mt-0.5 truncate max-w-[46px] leading-none ${
                isWaitPressed ? 'text-[#030907]' : 'text-cyan-300'
              }`}>
              [{waitPromptBadge}]
            </span>
            <svg
              width="10"
              height="10"
              viewBox="0 0 12 12"
              fill="currentColor"
              aria-hidden="true"
              className={`sm:hidden mt-0.5 ${
                isWaitPressed ? 'text-[#030907]' : 'text-cyan-300'
              }`}>
              <rect x="2.5" y="2" width="2.5" height="8" rx="0.5" />
              <rect x="7" y="2" width="2.5" height="8" rx="0.5" />
            </svg>
          </>
        ) : (
          <svg
            width="10"
            height="10"
            viewBox="0 0 12 12"
            fill="currentColor"
            aria-hidden="true"
            className={`mt-0.5 ${
              isWaitPressed ? 'text-[#030907]' : 'text-cyan-300'
            }`}>
            <rect x="2.5" y="2" width="2.5" height="8" rx="0.5" />
            <rect x="7" y="2" width="2.5" height="8" rx="0.5" />
          </svg>
        )}
      </button>

      {/* (row 2, col 3): Right */}
      {renderDirBtn('right', 'col-start-3 row-start-2', 'M14 8L5 14V2L14 8Z')}

      {/* (row 3, col 2): Down */}
      {renderDirBtn('down', 'col-start-2 row-start-3', 'M8 14L2 5H14L8 14Z')}
    </div>
  );
}
