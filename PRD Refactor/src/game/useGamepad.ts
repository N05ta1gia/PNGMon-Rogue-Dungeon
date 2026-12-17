// tslint:disable
/* eslint-disable */
import {useCallback, useEffect, useRef, useState} from 'react';
import {
  ControlConfig,
  formatShortGamepadName,
} from './inputConfig';

export interface ConnectedGamepadInfo {
  index: number;
  id: string;
  shortName: string;
}

export interface GamepadHandlers {
  onDirectionStep: (dx: -1 | 0 | 1, dy: -1 | 0 | 1) => void;
  onButtonPress: (buttonIndex: number) => void;
  onWaitHoldRepeat?: () => boolean | void;
  onRightStickZoom: (axisY: number, dt: number) => void;
  onAnyGamepadActivity: () => void;
  onConnected?: (info: ConnectedGamepadInfo) => void;
  onDisconnected?: (info: ConnectedGamepadInfo) => void;
  onCaptureButton?: (buttonIndex: number) => void;
}

const INITIAL_REPEAT_DELAY_MS = 220;
const BUTTON_PRESS_THRESHOLD = 0.5;
const MAX_STANDARD_BUTTONS = 17;

function readFirstConnectedGamepad(): Gamepad | null {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
  try {
    const pads = navigator.getGamepads();
    if (!pads) return null;
    for (let i = 0; i < pads.length; i++) {
      const pad = pads[i];
      if (pad && pad.connected) return pad;
    }
  } catch {
    // Ignore restricted iframe permissions
  }
  return null;
}

function isButtonDown(pad: Gamepad, idx: number): boolean {
  const b = pad.buttons[idx];
  if (!b) return false;
  return b.pressed || b.value >= BUTTON_PRESS_THRESHOLD;
}

/**
 * Zero-overhead HTML5 Gamepad API hook:
 * - Listens for `gamepadconnected` / `gamepaddisconnected` events.
 * - Polls `navigator.getGamepads()` on `requestAnimationFrame` ONLY while at least
 *   one controller is connected (zero overhead when no controller is plugged in!).
 * - Supports 4-way D-Pad + Left Stick crisp stepping (`220ms` initial -> `repeatDelayMs` repeat),
 *   rising-edge standard button presses (`0..16`), Right Stick Y smooth zoom,
 *   button capture mode for rebinding, and immediate directional-repeat cancellation.
 */
export function useGamepad(
  config: ControlConfig,
  isCapturing: boolean,
  handlers: GamepadHandlers,
): {
  connectedGamepad: ConnectedGamepadInfo | null;
  resetDirectionalRepeat: () => void;
} {
  const configRef = useRef(config);
  configRef.current = config;

  const isCapturingRef = useRef(isCapturing);
  isCapturingRef.current = isCapturing;

  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const [connectedGamepad, setConnectedGamepad] =
    useState<ConnectedGamepadInfo | null>(() => {
      const pad = readFirstConnectedGamepad();
      if (!pad) return null;
      return {
        index: pad.index,
        id: pad.id,
        shortName: formatShortGamepadName(pad.id),
      };
    });

  const prevButtonsRef = useRef<boolean[]>(
    Array.from({length: MAX_STANDARD_BUTTONS}, () => false),
  );
  const lastDirRef = useRef<string>('');
  const repeatTimerMsRef = useRef<number>(0);
  const blockRepeatUntilReleaseRef = useRef<boolean>(false);
  const waitHeldRef = useRef<boolean>(false);
  const waitRepeatTimerMsRef = useRef<number>(0);
  const blockWaitRepeatUntilReleaseRef = useRef<boolean>(false);

  const resetDirectionalRepeat = useCallback(() => {
    lastDirRef.current = '';
    repeatTimerMsRef.current = 0;
    blockRepeatUntilReleaseRef.current = true;
    waitHeldRef.current = false;
    waitRepeatTimerMsRef.current = 0;
    blockWaitRepeatUntilReleaseRef.current = true;
  }, []);

  // Sync button baseline cleanly when entering capture mode so already-held buttons don't instant-bind
  useEffect(() => {
    if (!isCapturing) return;
    const pad = readFirstConnectedGamepad();
    if (!pad) return;
    for (let i = 0; i < MAX_STANDARD_BUTTONS; i++) {
      prevButtonsRef.current[i] = isButtonDown(pad, i);
    }
  }, [isCapturing]);

  // Listen for gamepadconnected / gamepaddisconnected
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncConnected = () => {
      const pad = readFirstConnectedGamepad();
      if (pad) {
        const info: ConnectedGamepadInfo = {
          index: pad.index,
          id: pad.id,
          shortName: formatShortGamepadName(pad.id),
        };
        setConnectedGamepad((prev) =>
          prev && prev.index === info.index && prev.id === info.id
            ? prev
            : info,
        );
      } else {
        setConnectedGamepad(null);
      }
    };

    const onConnected = (e: GamepadEvent) => {
      const pad = e.gamepad;
      const info: ConnectedGamepadInfo = {
        index: pad.index,
        id: pad.id,
        shortName: formatShortGamepadName(pad.id),
      };
      // Snapshot current button state so connecting doesn't fire phantom clicks
      for (let i = 0; i < MAX_STANDARD_BUTTONS; i++) {
        prevButtonsRef.current[i] = isButtonDown(pad, i);
      }
      setConnectedGamepad(info);
      handlersRef.current.onConnected?.(info);
    };

    const onDisconnected = (e: GamepadEvent) => {
      const pad = e.gamepad;
      const info: ConnectedGamepadInfo = {
        index: pad.index,
        id: pad.id,
        shortName: formatShortGamepadName(pad.id),
      };
      const remaining = readFirstConnectedGamepad();
      if (remaining && remaining.index !== pad.index) {
        setConnectedGamepad({
          index: remaining.index,
          id: remaining.id,
          shortName: formatShortGamepadName(remaining.id),
        });
      } else {
        setConnectedGamepad(null);
        prevButtonsRef.current.fill(false);
        lastDirRef.current = '';
        repeatTimerMsRef.current = 0;
        waitHeldRef.current = false;
        waitRepeatTimerMsRef.current = 0;
        blockWaitRepeatUntilReleaseRef.current = false;
      }
      handlersRef.current.onDisconnected?.(info);
    };

    // Some browsers don't fire gamepadconnected until a button is pressed after page load;
    // sync once on mount and on focus without running a background rAF loop when none are present.
    syncConnected();
    window.addEventListener('gamepadconnected', onConnected);
    window.addEventListener('gamepaddisconnected', onDisconnected);
    window.addEventListener('focus', syncConnected);

    return () => {
      window.removeEventListener('gamepadconnected', onConnected);
      window.removeEventListener('gamepaddisconnected', onDisconnected);
      window.removeEventListener('focus', syncConnected);
    };
  }, []);

  // Poll ONLY while a gamepad is connected (zero overhead when none plugged in!)
  useEffect(() => {
    if (!connectedGamepad) return;

    let rafId = 0;
    let lastTime = performance.now();

    const clearOnBlur = () => {
      prevButtonsRef.current.fill(false);
      lastDirRef.current = '';
      repeatTimerMsRef.current = 0;
      waitHeldRef.current = false;
      waitRepeatTimerMsRef.current = 0;
      blockWaitRepeatUntilReleaseRef.current = false;
    };

    const poll = (now: number) => {
      rafId = requestAnimationFrame(poll);
      const dtMs = Math.min(64, Math.max(1, now - lastTime));
      lastTime = now;

      if (typeof document !== 'undefined' && document.hidden) {
        return;
      }

      const pad = readFirstConnectedGamepad();
      if (!pad) {
        setConnectedGamepad(null);
        return;
      }

      const cfg = configRef.current;
      const prev = prevButtonsRef.current;
      const maxButtons = Math.min(MAX_STANDARD_BUTTONS, pad.buttons.length);
      let anyActivity = false;

      // 1. Capture Mode (for ControlsModal controller button rebinding)
      if (isCapturingRef.current) {
        for (let i = 0; i < maxButtons; i++) {
          const down = isButtonDown(pad, i);
          if (down && !prev[i]) {
            prev[i] = true;
            handlersRef.current.onAnyGamepadActivity();
            handlersRef.current.onCaptureButton?.(i);
            return;
          }
          prev[i] = down;
        }
        return;
      }

      // 2. Detect newly pressed buttons (0..16)
      const newlyPressed: number[] = [];
      for (let i = 0; i < maxButtons; i++) {
        const down = isButtonDown(pad, i);
        if (down && !prev[i]) {
          newlyPressed.push(i);
          anyActivity = true;
        }
        prev[i] = down;
      }

      // 3. Directional stepping: combine bound directional buttons (default D-Pad 12/13/14/15) + Left Stick (Axes 0/1)
      const deadzone = cfg.deadzone;
      const axX = pad.axes[0] ?? 0;
      const axY = pad.axes[1] ?? 0;

      const dUpBtn = cfg.gamepad.moveUp;
      const dDownBtn = cfg.gamepad.moveDown;
      const dLeftBtn = cfg.gamepad.moveLeft;
      const dRightBtn = cfg.gamepad.moveRight;

      const btnUp = dUpBtn !== null && isButtonDown(pad, dUpBtn);
      const btnDown = dDownBtn !== null && isButtonDown(pad, dDownBtn);
      const btnLeft = dLeftBtn !== null && isButtonDown(pad, dLeftBtn);
      const btnRight = dRightBtn !== null && isButtonDown(pad, dRightBtn);

      let dx: -1 | 0 | 1 = 0;
      let dy: -1 | 0 | 1 = 0;

      if (btnLeft && !btnRight) dx = -1;
      else if (btnRight && !btnLeft) dx = 1;
      else if (btnUp && !btnDown) dy = -1;
      else if (btnDown && !btnUp) dy = 1;
      else {
        const absX = Math.abs(axX);
        const absY = Math.abs(axY);
        if (absX > deadzone || absY > deadzone) {
          if (absX >= absY) {
            dx = axX < 0 ? -1 : 1;
          } else {
            dy = axY < 0 ? -1 : 1;
          }
        }
      }

      if (dx !== 0 || dy !== 0) {
        anyActivity = true;
        if (!blockRepeatUntilReleaseRef.current) {
          const dirKey = `${dx},${dy}`;
          if (dirKey !== lastDirRef.current) {
            lastDirRef.current = dirKey;
            repeatTimerMsRef.current = INITIAL_REPEAT_DELAY_MS;
            handlersRef.current.onAnyGamepadActivity();
            handlersRef.current.onDirectionStep(dx, dy);
          } else {
            repeatTimerMsRef.current -= dtMs;
            if (repeatTimerMsRef.current <= 0) {
              repeatTimerMsRef.current = cfg.repeatDelayMs;
              handlersRef.current.onAnyGamepadActivity();
              handlersRef.current.onDirectionStep(dx, dy);
            }
          }
        }
      } else {
        lastDirRef.current = '';
        repeatTimerMsRef.current = 0;
        blockRepeatUntilReleaseRef.current = false;
      }

      // 4. Right Stick Y (Axis 3): Smooth camera zoom in/out
      const rightY = pad.axes[3] ?? 0;
      if (Math.abs(rightY) > deadzone) {
        anyActivity = true;
        const mag = (Math.abs(rightY) - deadzone) / (1 - deadzone);
        const shaped = Math.sign(rightY) * Math.min(1, mag);
        handlersRef.current.onAnyGamepadActivity();
        handlersRef.current.onRightStickZoom(shaped, dtMs / 1000);
      }

      if (anyActivity) {
        handlersRef.current.onAnyGamepadActivity();
      }

      // 5. Emit non-directional button presses (directional buttons already drove stepDirection cleanly)
      const dirBtns = new Set<number>();
      if (dUpBtn !== null) dirBtns.add(dUpBtn);
      if (dDownBtn !== null) dirBtns.add(dDownBtn);
      if (dLeftBtn !== null) dirBtns.add(dLeftBtn);
      if (dRightBtn !== null) dirBtns.add(dRightBtn);

      for (const btnIdx of newlyPressed) {
        if (dirBtns.has(btnIdx)) continue;
        handlersRef.current.onButtonPress(btnIdx);
      }

      // 6. Optional hold-to-repeat for bound Wait / Pass Turn gamepad button
      const waitBtn = cfg.gamepad.wait;
      const waitDown =
        waitBtn !== null && !dirBtns.has(waitBtn) && isButtonDown(pad, waitBtn);
      if (waitDown) {
        anyActivity = true;
        if (!waitHeldRef.current) {
          waitHeldRef.current = true;
          waitRepeatTimerMsRef.current = INITIAL_REPEAT_DELAY_MS;
        } else if (!blockWaitRepeatUntilReleaseRef.current) {
          waitRepeatTimerMsRef.current -= dtMs;
          if (waitRepeatTimerMsRef.current <= 0) {
            waitRepeatTimerMsRef.current = cfg.repeatDelayMs;
            handlersRef.current.onAnyGamepadActivity();
            const keepGoing = handlersRef.current.onWaitHoldRepeat?.();
            if (keepGoing === false) {
              blockWaitRepeatUntilReleaseRef.current = true;
            }
          }
        }
      } else {
        waitHeldRef.current = false;
        waitRepeatTimerMsRef.current = 0;
        blockWaitRepeatUntilReleaseRef.current = false;
      }
    };

    window.addEventListener('blur', clearOnBlur);
    rafId = requestAnimationFrame(poll);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('blur', clearOnBlur);
    };
  }, [connectedGamepad]);

  return {connectedGamepad, resetDirectionalRepeat};
}
