// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Control Sub-Scene: `DepthSelectorPanel`.
 * Shared between Depth Resonator Inspector (TownHubUi) and Delve Launch Portal (DungeonModals).
 */
import React from 'react';
import {
  DELVE_DEPTH_PRESETS,
  getRequiredResonatorLevelForDepth,
  GOD_GAUNTLET_FLOOR,
  MIN_DELVE_DEPTH,
} from '../../gameData';
import {TownBonuses} from '../../townData';
import {gameAudio} from '../../utils/helper';

export interface DepthSelectorPanelProps {
  prefix: 'resonator' | 'portal';
  townBonuses: TownBonuses;
  onSelectDelveDepth: (depth: number, silent?: boolean) => void;
}

export const DepthSelectorPanel: React.FC<DepthSelectorPanelProps> = ({
  prefix,
  townBonuses,
  onSelectDelveDepth,
}) => {
  const maxUnlocked = townBonuses.maxUnlockedDepth;
  const selected = townBonuses.selectedDelveDepth;
  const isGodSelected = selected === GOD_GAUNTLET_FLOOR;

  const stepDepth = (delta: number) => {
    const next = Math.max(
      MIN_DELVE_DEPTH,
      Math.min(maxUnlocked, selected + delta),
    );
    if (next !== selected) {
      onSelectDelveDepth(next);
    } else {
      gameAudio.playErrorBuzz();
    }
  };

  const finaleHint = isGodSelected
    ? '★ F100 God Gauntlet: Aethel-Prime → Calamity-Core → Omega-Frame'
    : selected >= 55
      ? `Finale: Legendary Boss (F${selected}) · Lv.5 unlocks F100`
      : selected >= 25
        ? `Finale: Pseudo Boss (F${selected}) · F55+ Legends`
        : townBonuses.depthResonatorLevel === 0
          ? 'Base cap 20F · Build Depth Resonator for 50F–100F'
          : `Finale: Apex Boss (F${selected}) · F25+ Pseudos · F55+ Legends`;

  return (
    <div
      data-testid={`${prefix}-depth-selector`}
      className="w-full py-2 border-y border-emerald-500/25 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] sm:text-xs font-bold tabular-nums">
        <span className="text-cyan-300 uppercase tracking-wide">
          // TARGET_DEPTH ({MIN_DELVE_DEPTH}–{maxUnlocked}F)
        </span>
        <div className="flex items-center gap-1.5">
          {isGodSelected && (
            <span
              data-testid={`${prefix}-god-gauntlet-badge`}
              className="px-1.5 py-0.5 rounded-[2px] bg-rose-950 border border-amber-400 text-amber-200 text-[11px] font-bold whitespace-nowrap">
              ★ F100: GOD GAUNTLET
            </span>
          )}
          <span
            data-testid={`${prefix}-active-depth-readout`}
            className="px-1.5 py-0.5 rounded-[2px] bg-emerald-500/20 border border-emerald-400/70 text-emerald-200 font-bold whitespace-nowrap">
            {selected}F
          </span>
        </div>
      </div>

      {/* Free Depth Range Slider + -5 / -1 / +1 / +5 Steppers */}
      <div className="w-full flex items-center gap-1">
        <button
          type="button"
          disabled={selected <= MIN_DELVE_DEPTH}
          data-testid={`${prefix}-depth-minus-5`}
          onClick={() => stepDepth(-5)}
          className="min-h-[32px] px-2 rounded-[2px] bg-[#050e0b] hover:bg-emerald-500/20 disabled:opacity-40 disabled:cursor-not-allowed border border-emerald-500/40 text-emerald-200 text-[11px] font-bold shrink-0 cursor-pointer">
          -5
        </button>
        <button
          type="button"
          disabled={selected <= MIN_DELVE_DEPTH}
          data-testid={`${prefix}-depth-minus-1`}
          onClick={() => stepDepth(-1)}
          className="min-h-[32px] px-2 rounded-[2px] bg-[#050e0b] hover:bg-emerald-500/20 disabled:opacity-40 disabled:cursor-not-allowed border border-emerald-500/40 text-emerald-200 text-[11px] font-bold shrink-0 cursor-pointer">
          -1
        </button>
        <input
          type="range"
          min={MIN_DELVE_DEPTH}
          max={maxUnlocked}
          step={1}
          value={selected}
          aria-label="Choose Dungeon Delve Depth"
          data-testid={`${prefix}-depth-slider`}
          onChange={(e) => onSelectDelveDepth(Number(e.target.value), true)}
          className="flex-1 min-w-0 accent-emerald-400 h-2 bg-[#050e0b] cursor-pointer"
        />
        <button
          type="button"
          disabled={selected >= maxUnlocked}
          data-testid={`${prefix}-depth-plus-1`}
          onClick={() => stepDepth(1)}
          className="min-h-[32px] px-2 rounded-[2px] bg-[#050e0b] hover:bg-emerald-500/20 disabled:opacity-40 disabled:cursor-not-allowed border border-emerald-500/40 text-emerald-200 text-[11px] font-bold shrink-0 cursor-pointer">
          +1
        </button>
        <button
          type="button"
          disabled={selected >= maxUnlocked}
          data-testid={`${prefix}-depth-plus-5`}
          onClick={() => stepDepth(5)}
          className="min-h-[32px] px-2 rounded-[2px] bg-[#050e0b] hover:bg-emerald-500/20 disabled:opacity-40 disabled:cursor-not-allowed border border-emerald-500/40 text-emerald-200 text-[11px] font-bold shrink-0 cursor-pointer">
          +5
        </button>
      </div>

      {/* 8 Quick Milestone Presets */}
      <div className="grid grid-cols-4 gap-1 tabular-nums">
        {DELVE_DEPTH_PRESETS.map((depth) => {
          const unlocked = depth <= maxUnlocked;
          const active = selected === depth;
          const reqLv = getRequiredResonatorLevelForDepth(depth);
          const isGodMilestone = depth === GOD_GAUNTLET_FLOOR;
          return (
            <button
              key={`${prefix}-depth-${depth}`}
              type="button"
              disabled={!unlocked}
              data-testid={`${prefix}-depth-btn-${depth}`}
              title={
                isGodMilestone
                  ? unlocked
                    ? '★ F100: God Boss Gauntlet (Aethel-Prime → Calamity-Core → Omega-Frame)'
                    : 'Upgrade Depth Resonator to Lv.5 to unlock Floor 100 God Boss Gauntlet'
                  : unlocked
                    ? `Select ${depth} Floors`
                    : `Requires Depth Resonator Lv.${reqLv}`
              }
              onClick={() => onSelectDelveDepth(depth)}
              className={`min-h-[36px] [@media(max-height:450px)]:min-h-[30px] px-1 py-0.5 rounded-[2px] border font-bold text-[11px] sm:text-xs flex flex-col items-center justify-center leading-tight transition-colors ${
                active
                  ? isGodMilestone
                    ? 'bg-amber-400 text-[#030907] border-amber-200'
                    : 'bg-emerald-400 text-[#030907] border-emerald-200'
                  : unlocked
                    ? isGodMilestone
                      ? 'bg-rose-950/75 hover:bg-rose-900 text-amber-200 border-amber-400/75 cursor-pointer'
                      : 'bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-100 border-emerald-500/35 cursor-pointer'
                    : 'bg-[#030907] text-emerald-200/35 border-emerald-500/15 cursor-not-allowed'
              }`}>
              <span>{isGodMilestone ? '★100F' : `${depth}F`}</span>
              {!unlocked ? (
                <span className="text-[11px] text-emerald-200/45 leading-none">
                  LV{reqLv}
                </span>
              ) : isGodMilestone ? (
                <span
                  className={`text-[11px] font-bold leading-none ${
                    active ? 'text-[#030907]' : 'text-amber-300'
                  }`}>
                  GOD
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="[@media(max-height:450px)]:hidden text-[11px] text-emerald-200/75 text-center leading-snug">
        {finaleHint}
      </div>
    </div>
  );
};
