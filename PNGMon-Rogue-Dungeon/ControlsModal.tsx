// tslint:disable
/* eslint-disable */
import {Gamepad, RotateCw, Settings, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {
  CONTROL_ACTION_LIST,
  CONTROL_ACTION_META,
  CONTROL_GROUP_LABELS,
  CONTROL_GROUP_ORDER,
  ControlAction,
  ControlConfig,
  formatGamepadButton,
  formatKeyCode,
  getGamepadGlyphAccent,
  GlyphStyle,
  rebindGamepadAction,
  rebindKeyboardAction,
  resetGamepadDefaults,
  resetKeyboardDefaults,
} from './src/game/inputConfig';
import {ConnectedGamepadInfo} from './src/game/useGamepad';
import {gameAudio, useOverlayFocusNavigation} from './utils/helper';

export interface ControlsModalProps {
  config: ControlConfig;
  connectedGamepad: ConnectedGamepadInfo | null;
  activeTab: 'gamepad' | 'keyboard';
  capturingAction: {mode: 'gamepad' | 'keyboard'; action: ControlAction} | null;
  notice: string | null;
  onChangeTab: (tab: 'gamepad' | 'keyboard') => void;
  onStartCapture: (mode: 'gamepad' | 'keyboard', action: ControlAction) => void;
  onCancelCapture: () => void;
  onUpdateConfig: (next: ControlConfig, notice?: string | null) => void;
  onClose: () => void;
}

const GLYPH_STYLE_OPTIONS: Array<{id: GlyphStyle; label: string; sample: string}> = [
  {id: 'xbox', label: 'Xbox', sample: 'A B X Y'},
  {id: 'playstation', label: 'PlayStation', sample: '✕ ○ □ △'},
  {id: 'nintendo', label: 'Nintendo', sample: 'B A Y X'},
];

export default function ControlsModal({
  config,
  connectedGamepad,
  activeTab,
  capturingAction,
  notice,
  onChangeTab,
  onStartCapture,
  onCancelCapture,
  onUpdateConfig,
  onClose,
}: ControlsModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [localNotice, setLocalNotice] = useState<string | null>(null);

  useOverlayFocusNavigation(modalRef, !capturingAction);

  const combinedNotice = notice ?? localNotice;

  // Capture keyboard press when rebinding a keyboard action
  useEffect(() => {
    if (!capturingAction || capturingAction.mode !== 'keyboard') return;

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.code === 'Escape' || e.key === 'Escape') {
        // Allow Escape to cancel capture unless rebinding openMenu/uiCancel? Keep Esc as clean cancel!
        onCancelCapture();
        setLocalNotice('Key capture cancelled.');
        gameAudio.playCrispClick();
        return;
      }

      if (!e.code || e.code === 'Unidentified') return;

      const {config: updated, swappedWith} = rebindKeyboardAction(
        config,
        capturingAction.action,
        e.code,
      );
      const targetLabel = CONTROL_ACTION_META[capturingAction.action].label;
      const msg = swappedWith
        ? `Bound ${targetLabel} to [${formatKeyCode(e.code)}] (swapped with ${CONTROL_ACTION_META[swappedWith].label}).`
        : `Bound ${targetLabel} to [${formatKeyCode(e.code)}].`;
      onUpdateConfig(updated, msg);
      onCancelCapture();
      gameAudio.playConfirmSelect();
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [capturingAction, config, onCancelCapture, onUpdateConfig]);

  // Escape cancels gamepad capture or closes modal
  useEffect(() => {
    if (capturingAction?.mode === 'keyboard') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (capturingAction) {
          onCancelCapture();
          setLocalNotice('Button capture cancelled.');
          gameAudio.playCrispClick();
        } else {
          onClose();
          gameAudio.playCrispClick();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [capturingAction, onCancelCapture, onClose]);

  const handleResetActiveTab = () => {
    if (activeTab === 'gamepad') {
      const next = resetGamepadDefaults(config);
      onUpdateConfig(next, 'Controller bindings & tuning reset to defaults.');
    } else {
      const next = resetKeyboardDefaults(config);
      onUpdateConfig(next, 'Keyboard bindings reset to defaults.');
    }
    onCancelCapture();
    gameAudio.playConfirmSelect();
  };

  const handleClearGamepadButton = (action: ControlAction) => {
    const {config: next} = rebindGamepadAction(config, action, null);
    onUpdateConfig(next, `Cleared controller button for ${CONTROL_ACTION_META[action].label}.`);
    gameAudio.playCrispClick();
  };

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label="Controls and Gamepad Setup"
      data-overlay-container=""
      data-playground-modal="true"
      data-testid="controls-modal"
      onClick={() => {
        if (capturingAction) {
          onCancelCapture();
        } else {
          onClose();
          gameAudio.playCrispClick();
        }
      }}
      style={{
        paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed inset-0 z-[58] bg-[#020605]/92 flex items-center justify-center p-1.5 sm:p-3 touch-auto">
      <div
        onClick={(e) => e.stopPropagation()}
        className="crt-frame w-full max-w-3xl h-[calc(100dvh-12px)] sm:h-[min(88dvh,700px)] min-h-0 overflow-hidden flex flex-col bg-[#030907] border border-emerald-500/65 rounded-[2px]">
        {/* Header Bar */}
        <div className="w-full flex items-center justify-between gap-2 px-3 py-2 [@media(max-height:520px)]:py-1.5 border-b border-emerald-500/30 bg-[#050e0b] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Gamepad size={16} className="text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="crt-display text-base sm:text-lg [@media(max-height:450px)]:text-sm font-bold text-emerald-300 leading-tight truncate tracking-wider">
                // INPUT_CONFIG :: CONTROLS
              </h2>
              <p className="[@media(max-height:450px)]:hidden text-[11px] text-emerald-200/70">
                Keyboard &amp; Controller bindings · Auto-saved &amp; exported
              </p>
            </div>
          </div>
          <button
            type="button"
            autoFocus={!capturingAction}
            data-testid="close-controls-button"
            onClick={() => {
              onCancelCapture();
              onClose();
              gameAudio.playCrispClick();
            }}
            className="shrink-0 min-h-[38px] px-3 py-1 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer">
            <X size={14} />
            <span>[CLOSE]</span>
          </button>
        </div>

        {/* Flat Tab Bar */}
        <div className="w-full grid grid-cols-2 border-b border-emerald-500/25 divide-x divide-emerald-500/25 shrink-0">
          <button
            type="button"
            data-testid="controls-tab-gamepad"
            onClick={() => {
              onCancelCapture();
              onChangeTab('gamepad');
              gameAudio.playCrispClick();
            }}
            className={`min-h-[40px] [@media(max-height:450px)]:min-h-[34px] px-3 py-1.5 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'gamepad'
                ? 'bg-cyan-500/20 text-cyan-200 border-b-2 border-cyan-400'
                : 'bg-[#030907] hover:bg-emerald-500/10 text-emerald-200/70'
            }`}>
            <Gamepad size={15} />
            <span>CONTROLLER / GAMEPAD</span>
          </button>

          <button
            type="button"
            data-testid="controls-tab-keyboard"
            onClick={() => {
              onCancelCapture();
              onChangeTab('keyboard');
              gameAudio.playCrispClick();
            }}
            className={`min-h-[40px] [@media(max-height:450px)]:min-h-[34px] px-3 py-1.5 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'keyboard'
                ? 'bg-amber-500/20 text-amber-200 border-b-2 border-amber-400'
                : 'bg-[#030907] hover:bg-emerald-500/10 text-emerald-200/70'
            }`}>
            <Settings size={15} />
            <span>KEYBOARD</span>
          </button>
        </div>

        {/* Live Capture Strip */}
        {capturingAction && (
          <div
            data-testid="controls-capture-banner"
            className="w-full bg-amber-950/75 border-b border-amber-400/70 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="text-xs sm:text-sm font-bold text-amber-200 animate-pulse">
              {capturingAction.mode === 'gamepad'
                ? `> PRESS ANY CONTROLLER BUTTON FOR "${CONTROL_ACTION_META[capturingAction.action].label}"...`
                : `> PRESS ANY KEY FOR "${CONTROL_ACTION_META[capturingAction.action].label}"... (ESC CANCELS)`}
            </div>
            <button
              type="button"
              data-testid="controls-cancel-capture-button"
              onClick={() => {
                onCancelCapture();
                gameAudio.playCrispClick();
              }}
              className="min-h-[34px] px-3 py-1 rounded-[2px] bg-[#030907] hover:bg-amber-400 hover:text-[#030907] border border-amber-400/70 text-amber-200 text-xs font-bold cursor-pointer">
              [CANCEL]
            </button>
          </div>
        )}

        {/* Swap / Save Notice Strip */}
        {combinedNotice && !capturingAction && (
          <div
            data-testid="controls-notice-banner"
            className="w-full bg-emerald-950/60 border-b border-emerald-400/50 px-3.5 py-1.5 text-xs font-bold text-emerald-300 shrink-0">
            &gt; {combinedNotice}
          </div>
        )}

        {/* CONTROLLER STATUS & TUNING STRIP (FLAT, ZERO NESTED CARDS) */}
        {activeTab === 'gamepad' && (
          <div className="w-full border-b border-emerald-500/25 bg-[#050e0b] px-3 py-2 [@media(max-height:520px)]:py-1.5 space-y-1.5 shrink-0">
            <div
              data-testid="gamepad-status-banner"
              className="w-full flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold pb-1 border-b border-emerald-500/15">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2 h-2 shrink-0 ${
                    connectedGamepad
                      ? 'bg-emerald-400 shadow-[0_0_8px_#4ade80] animate-pulse'
                      : 'bg-slate-600'
                  }`}
                />
                <span
                  className={`truncate ${
                    connectedGamepad ? 'text-emerald-300' : 'text-slate-300'
                  }`}>
                  {connectedGamepad
                    ? `LINKED: ${connectedGamepad.shortName}`
                    : 'NO CONTROLLER DETECTED — CONNECT & PRESS ANY BUTTON'}
                </span>
              </div>
              <span className="text-[10.5px] text-cyan-300 shrink-0 hidden sm:inline">
                L-STICK MOVE · R-STICK ZOOM
              </span>
            </div>

            <div className="w-full grid grid-cols-1 min-[520px]:grid-cols-3 gap-2 sm:gap-3 items-center">
              <div className="space-y-0.5">
                <div className="text-[10px] sm:text-[11px] font-bold text-cyan-300 uppercase">
                  GLYPH STYLE
                </div>
                <div className="grid grid-cols-3 border border-emerald-500/30 divide-x divide-emerald-500/30 rounded-[2px]">
                  {GLYPH_STYLE_OPTIONS.map((opt) => {
                    const selected = config.glyphStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`glyph-style-${opt.id}`}
                        onClick={() => {
                          onUpdateConfig({...config, glyphStyle: opt.id});
                          gameAudio.playCrispClick();
                        }}
                        className={`min-h-[30px] sm:min-h-[34px] px-1 py-0.5 text-[10.5px] font-bold transition-colors cursor-pointer flex flex-col items-center justify-center leading-tight ${
                          selected
                            ? 'bg-cyan-400 text-[#030907]'
                            : 'bg-[#030907] hover:bg-emerald-500/15 text-emerald-100'
                        }`}>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="space-y-0.5 block">
                <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold">
                  <span className="text-amber-300 uppercase">DEADZONE</span>
                  <span className="text-emerald-100 tabular-nums">
                    {Math.round(config.deadzone * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={0.65}
                  step={0.01}
                  value={config.deadzone}
                  data-testid="gamepad-deadzone-slider"
                  onChange={(e) => {
                    const val = Math.round(Number(e.target.value) * 100) / 100;
                    onUpdateConfig({...config, deadzone: val});
                  }}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="space-y-0.5 block">
                <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold">
                  <span className="text-emerald-300 uppercase">HOLD REPEAT</span>
                  <span className="text-emerald-100 tabular-nums">
                    {config.repeatDelayMs}ms
                  </span>
                </div>
                <input
                  type="range"
                  min={110}
                  max={240}
                  step={5}
                  value={config.repeatDelayMs}
                  data-testid="gamepad-repeat-slider"
                  onChange={(e) => {
                    const val = Math.round(Number(e.target.value));
                    onUpdateConfig({...config, repeatDelayMs: val});
                  }}
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}

        {/* SCROLLABLE FLAT REBINDABLE ACTIONS LIST (FLEX-1 FULL REMAINING HEIGHT — NEVER HALF-OPEN!) */}
        <div className="w-full flex-1 min-h-0 overflow-y-auto touch-auto divide-y divide-emerald-500/20">
          {CONTROL_GROUP_ORDER.map((group) => {
            const items = CONTROL_ACTION_LIST.filter((a) => a.group === group);
            return (
              <div key={group}>
                <div className="px-3.5 py-1.5 bg-[#050e0b] text-[11px] font-bold text-cyan-300 uppercase tracking-wider border-b border-emerald-500/20">
                  // {CONTROL_GROUP_LABELS[group]}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 divide-emerald-500/15">
                  {items.map((item) => {
                    const isCapturingThis =
                      capturingAction?.mode === activeTab &&
                      capturingAction?.action === item.action;
                    const gpBtn = config.gamepad[item.action];
                    const kbCode = config.keyboard[item.action];

                    return (
                      <div
                        key={item.action}
                        className={`px-3.5 py-2 flex items-center justify-between gap-2 border-b border-emerald-500/15 transition-colors ${
                          isCapturingThis
                            ? 'bg-amber-950/60 border-l-2 border-l-amber-400'
                            : 'hover:bg-emerald-500/10'
                        }`}>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-emerald-50 truncate leading-tight">
                            {item.label}
                          </div>
                          <div className="text-[11px] text-emerald-200/60 truncate leading-tight">
                            {item.description}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {activeTab === 'gamepad' ? (
                            <>
                              <span
                                data-testid={`bind-badge-gp-${item.action}`}
                                className={`min-w-[40px] px-1.5 py-1 rounded-[2px] border text-center text-[11px] font-bold tabular-nums ${getGamepadGlyphAccent(
                                  gpBtn,
                                  config.glyphStyle,
                                )}`}>
                                {formatGamepadButton(gpBtn, config.glyphStyle)}
                              </span>
                              {item.optionalGamepad && gpBtn !== null && (
                                <button
                                  type="button"
                                  title={`Clear ${item.label}`}
                                  onClick={() =>
                                    handleClearGamepadButton(item.action)
                                  }
                                  className="min-w-[28px] min-h-[32px] rounded-[2px] bg-[#050e0b] hover:bg-rose-900 border border-rose-500/40 text-rose-300 text-xs font-bold cursor-pointer">
                                  ×
                                </button>
                              )}
                            </>
                          ) : (
                            <span
                              data-testid={`bind-badge-kb-${item.action}`}
                              className="min-w-[46px] px-1.5 py-1 rounded-[2px] border border-amber-400/60 bg-[#050e0b] text-amber-200 text-center text-[11px] font-bold tabular-nums">
                              {formatKeyCode(kbCode)}
                            </span>
                          )}

                          <button
                            type="button"
                            data-testid={`rebind-${activeTab}-${item.action}`}
                            onClick={() => {
                              if (isCapturingThis) {
                                onCancelCapture();
                                gameAudio.playCrispClick();
                              } else {
                                setLocalNotice(null);
                                onStartCapture(activeTab, item.action);
                                gameAudio.playCrispClick();
                              }
                            }}
                            className={`min-h-[32px] px-2 py-1 rounded-[2px] font-bold text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                              isCapturingThis
                                ? 'bg-amber-400 text-[#030907]'
                                : 'bg-[#050e0b] hover:bg-emerald-400 hover:text-[#030907] text-emerald-300 border border-emerald-500/50'
                            }`}>
                            {isCapturingThis ? 'LISTENING...' : 'REBIND'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer: Reset Defaults + Save & Close */}
        <div className="w-full grid grid-cols-2 gap-2 px-3 py-2 [@media(max-height:520px)]:py-1.5 border-t border-emerald-500/30 bg-[#050e0b] shrink-0">
          <button
            type="button"
            data-testid="controls-reset-defaults-button"
            onClick={handleResetActiveTab}
            className="min-h-[42px] [@media(max-height:520px)]:min-h-[36px] px-3 py-1.5 rounded-[2px] bg-[#030907] hover:bg-rose-950 text-rose-300 border border-rose-500/60 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
            <RotateCw size={14} />
            <span>
              RESET {activeTab === 'gamepad' ? 'CONTROLLER' : 'KEYBOARD'}
            </span>
          </button>

          <button
            type="button"
            data-testid="controls-save-close-button"
            onClick={() => {
              onCancelCapture();
              onClose();
              gameAudio.playConfirmSelect();
            }}
            className="min-h-[42px] [@media(max-height:520px)]:min-h-[36px] px-3 py-1.5 rounded-[2px] bg-emerald-400 hover:bg-emerald-300 text-[#030907] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
            <span>SAVE &amp; CLOSE</span>
          </button>
        </div>
      </div>
    </div>
  );
}
