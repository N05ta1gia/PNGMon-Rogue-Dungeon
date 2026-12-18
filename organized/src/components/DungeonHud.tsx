// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Scene: `DungeonHUD` (`CanvasLayer`).
 * Contains the top telemetry `<header>` (Town & Dungeon), canvas HUD overlays
 * (Zoom Pill, Minimap button, Boss Header / Target Preview / Battle Log / Status pills),
 * Bottom-Left 4-way D-Pad + Center WAIT, and Bottom-Right 3×2 Skill Action Grid + Quick Strip.
 */
import {Play, RotateCw} from 'lucide-react';
import React from 'react';
import {getConfig} from '../../constants';
import {
  ALLY_BEHAVIOR_META,
  FLOOR_MINIBOSS_1,
  formatHpPercent,
  getSpecies,
  STARTER_SPECIES_ID,
} from '../../gameData';
import {getTotalRelicCount} from '../../itemsData';
import {
  ALL_ELEMENT_COLORS,
  getEffectiveCombatStats,
  getMoveTypeDisplayCode,
  getStatusDisplayName,
  getStatusPillInfo,
  isHealMove,
  isMoveOffensive,
  isNeutralBasicStrike,
} from '../../movesData';
import {
  DpadControls,
  TapButton,
  TouchState,
} from '../../TouchControls';
import {
  PROTOTYPE_MODS,
  SavedMonster,
  TownBonuses,
  TownMetrics,
  TownSaveState,
} from '../../townData';
import {gameAudio, GameState} from '../../utils/helper';
import {
  ALL_TYPE_BADGE_STYLES,
  ASSETS_MANIFEST,
  getDynamicHpBarTailwindClass,
  HudSnapshot,
  ViewMode,
} from '../game/dungeonTypes';
import {
  ActiveInputMode,
  ControlAction,
  ControlConfig,
  getActionPromptBadge,
} from '../game/inputConfig';
import {getPcbFloorRangeLabel, getPcbTheme} from '../game/pcbFloorRenderer';
import {getMonsterSpriteSrc} from '../game/proceduralMonsterSprites';
import {getRelicLoreMeta} from '../game/relicLore';
import {MAX_SKILL_RANGE} from '../game/skillAffixes';
import {getSuspendedRunSummary, SuspendedRunSave} from '../game/suspendedRunSave';

// ============================================================================
// TOP TELEMETRY HEADER (<header>) — Town & Dungeon
// ============================================================================

export interface TopTelemetryHeaderProps {
  viewMode: ViewMode;
  gameState: GameState;
  isShortLandscape: boolean;
  hud: HudSnapshot;
  townSave: TownSaveState;
  townMetrics: TownMetrics;
  townBonuses: TownBonuses;
  suspendedRun: SuspendedRunSave | null;
  activeSquadMonsters: SavedMonster[];
  maxKennelStartingSlots: number;
  kennelBuilt: boolean;
  compilerBuilt: boolean;
  kennelBuildCost: number;
  compilerBuildCost: number;
  unlockedRoster: SavedMonster[];
  compilerSpeciesId: number;
  sfxMuted: boolean;
  musicMuted: boolean;
  onOpenTownStats: () => void;
  onCollectDividend: () => void;
  onInspectBuildingByType: (type: 'overclock_spire' | 'theme_filter') => void;
  onOpenPortalFromDepthPill: () => void;
  onResumeSuspendedDelve: () => void;
  onOpenKennel: () => void;
  onOpenMoveCompiler: (fallbackSpeciesId: number) => void;
  onOpenSaveData: () => void;
  onOpenControls: () => void;
  onToggleTypeChart: () => void;
  onClickTownDelve: () => void;
  onToggleGameMenu: () => void;
  onOpenStatsInspector: (partyIdx: number) => void;
  onSwitchPartyMember: (idx: number) => void;
  onToggleRelics: () => void;
  onToggleAllAudio: () => void;
  onShowTownToast: (msg: string) => void;
}

export const TopTelemetryHeader: React.FC<TopTelemetryHeaderProps> = ({
  viewMode,
  gameState,
  isShortLandscape,
  hud,
  townSave,
  townMetrics,
  townBonuses,
  suspendedRun,
  activeSquadMonsters,
  maxKennelStartingSlots,
  kennelBuilt,
  compilerBuilt,
  kennelBuildCost,
  compilerBuildCost,
  unlockedRoster,
  compilerSpeciesId,
  sfxMuted,
  musicMuted,
  onOpenTownStats,
  onCollectDividend,
  onInspectBuildingByType,
  onOpenPortalFromDepthPill,
  onResumeSuspendedDelve,
  onOpenKennel,
  onOpenMoveCompiler,
  onOpenSaveData,
  onOpenControls,
  onToggleTypeChart,
  onClickTownDelve,
  onToggleGameMenu,
  onOpenStatsInspector,
  onSwitchPartyMember,
  onToggleRelics,
  onToggleAllAudio,
  onShowTownToast,
}) => {
  const maxPartySize = getConfig('maxPartySize');
  const currentPcbTheme = getPcbTheme(gameState.level, hud.targetDepth);
  const currentPcbRangeLabel = getPcbFloorRangeLabel(
    gameState.level,
    hud.targetDepth,
  );

  return (
    <header
      style={{
        paddingLeft: 'max(8px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(8px, env(safe-area-inset-right, 0px))',
      }}
      className={`w-full max-w-full min-w-0 ${
        viewMode === 'DUNGEON'
          ? 'overflow-hidden flex flex-nowrap items-center justify-between gap-1 sm:gap-1.5 py-1'
          : `overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 ${
              isShortLandscape ? 'py-1' : 'py-1.5'
            }`
      } bg-[#030907]/96 border-b border-emerald-500/35 z-20 shrink-0 tabular-nums`}>
      {viewMode === 'TOWN' ? (
        <>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0">
            <button
              type="button"
              data-testid="town-prosperity-pill"
              title="View Town Prosperity Rank, Harmony & Adjacency Synergies"
              onClick={onOpenTownStats}
              className="px-1.5 py-0.5 rounded-[2px] bg-[#050e0b] hover:bg-emerald-500/20 border border-emerald-500/45 text-emerald-300 text-[11px] sm:text-xs font-bold whitespace-nowrap flex items-center gap-1 transition-colors cursor-pointer">
              <span>[R{townMetrics.prosperityRank.rank}</span>
              <span className="max-[640px]:hidden">
                // {townMetrics.prosperityRank.title}
              </span>
              <span className="text-cyan-300">
                ♥{townMetrics.harmonyScore}]
              </span>
            </button>

            <span className="px-1.5 py-0.5 text-amber-300 text-[11px] sm:text-xs font-bold whitespace-nowrap">
              CE:{townSave.bankedCodeEchoes}
            </span>

            {(townSave.pendingDividendCE ?? 0) > 0 && (
              <button
                type="button"
                data-testid="collect-dividend-pill"
                onClick={onCollectDividend}
                className="px-1.5 py-0.5 rounded-[2px] bg-amber-400 hover:bg-amber-300 text-[#030907] text-[11px] sm:text-xs font-bold whitespace-nowrap animate-pulse transition-colors cursor-pointer">
                ★ +{townSave.pendingDividendCE} CE
              </button>
            )}

            {townBonuses.activeOverclockTier > 0 && (
              <button
                type="button"
                data-testid="town-overclock-pill"
                title={`Overclock Spire Active: Tier ${townBonuses.activeOverclockTier} (+${townBonuses.overclockEnemyStatPct}% Foes | +${townBonuses.overclockXpBonusPct}% XP | +${townBonuses.overclockCeBonusPct}% CE)`}
                onClick={() => onInspectBuildingByType('overclock_spire')}
                className="px-1.5 py-0.5 rounded-[2px] bg-rose-950/80 hover:bg-rose-900 border border-amber-400/75 text-amber-200 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer">
                ⚡OC{townBonuses.activeOverclockTier}
              </button>
            )}

            <button
              type="button"
              data-testid="town-depth-pill"
              title={`Selected Delve Depth: ${townBonuses.selectedDelveDepth} Floors (Max Unlocked: ${townBonuses.maxUnlockedDepth}F)`}
              onClick={onOpenPortalFromDepthPill}
              className="px-1.5 py-0.5 rounded-[2px] bg-[#050e0b] hover:bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer">
              ↓{townBonuses.selectedDelveDepth}F
            </button>

            {suspendedRun && (() => {
              const sInfo = getSuspendedRunSummary(suspendedRun);
              return (
                <button
                  type="button"
                  data-testid="town-resume-delve-pill"
                  title={`Resume saved Floor ${sInfo.floorNum}/${sInfo.targetDepth} delve (${sInfo.starterName} Lv.${sInfo.starterLevel})`}
                  onClick={onResumeSuspendedDelve}
                  className="px-1.5 py-0.5 rounded-[2px] bg-amber-400 hover:bg-amber-300 text-[#030907] text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer">
                  ▶F{sInfo.floorNum}/{sInfo.targetDepth}
                </button>
              );
            })()}

            {townSave.preloadedRelicId && (
              <span
                data-testid="town-bootload-pill"
                title={`Boot-Sector Relic Ready: ${townSave.preloadedRelicId} ${getRelicLoreMeta(townSave.preloadedRelicId)?.name ?? ''}`}
                className="px-1.5 py-0.5 rounded-[2px] bg-[#0f2a52] border border-[#22d3ee] text-[#22d3ee] text-[10px] sm:text-[11px] font-bold whitespace-nowrap">
                ◈ BOOT:{townSave.preloadedRelicId}
              </span>
            )}

            {townSave.activePrototypeMod && (
              <span
                data-testid="town-prototype-pill"
                title={`Volatile Prototype Armed: ${PROTOTYPE_MODS[townSave.activePrototypeMod].name} (${PROTOTYPE_MODS[townSave.activePrototypeMod].summary})`}
                className="px-1.5 py-0.5 rounded-[2px] bg-fuchsia-950/80 border border-[#e879f9] text-[#e879f9] text-[10px] sm:text-[11px] font-bold whitespace-nowrap">
                ⚡{PROTOTYPE_MODS[townSave.activePrototypeMod].shortName}
              </span>
            )}

            {townBonuses.themeRunActive && (
              <button
                type="button"
                data-testid="town-theme-run-pill"
                title={`Theme Run Active (${townBonuses.themeRunTypes.join('·')}): +${townBonuses.themeCeBonusPct}% CE & XP, +${townBonuses.themeRecruitBonusPct}% Recruit`}
                onClick={() => onInspectBuildingByType('theme_filter')}
                className="px-1.5 py-0.5 rounded-[2px] bg-fuchsia-950/70 hover:bg-fuchsia-900 border border-fuchsia-400/70 text-fuchsia-200 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer">
                <span className="max-[400px]:hidden">THM:</span>
                {townBonuses.themeRunTypes.join('·')}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (kennelBuilt) {
                  onOpenKennel();
                  gameAudio.playCrispClick();
                } else {
                  gameAudio.playErrorBuzz();
                  onShowTownToast(
                    `Build Monster Kennel (${kennelBuildCost} CE) to manage your Starting Squad!`,
                  );
                }
              }}
              className="px-1.5 py-0.5 rounded-[2px] bg-[#050e0b] hover:bg-emerald-500/20 border border-emerald-400/55 text-emerald-300 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer">
              [SQUAD {activeSquadMonsters.length}/{maxKennelStartingSlots}]
            </button>

            <button
              type="button"
              data-tutorial-id="town-moves-btn"
              onClick={() => {
                if (compilerBuilt) {
                  const firstUnlocked =
                    unlockedRoster[0]?.speciesId ?? STARTER_SPECIES_ID;
                  const targetSpecies = unlockedRoster.some(
                    (u) => u.speciesId === compilerSpeciesId,
                  )
                    ? compilerSpeciesId
                    : firstUnlocked;
                  onOpenMoveCompiler(targetSpecies);
                  gameAudio.playCrispClick();
                } else {
                  gameAudio.playErrorBuzz();
                  onShowTownToast(
                    `Build Move Compiler (${compilerBuildCost} CE) to customize starting moves!`,
                  );
                }
              }}
              className="max-[400px]:hidden px-1.5 py-0.5 rounded-[2px] bg-[#050e0b] hover:bg-cyan-500/20 border border-cyan-500/45 text-cyan-200 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer">
              [MOVES{compilerBuilt ? ` L${townBonuses.compilerLevel}` : ''}]
            </button>

            <button
              type="button"
              data-testid="town-save-data-button"
              onClick={onOpenSaveData}
              className="max-[440px]:hidden px-1.5 py-0.5 rounded-[2px] bg-[#050e0b] hover:bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer">
              [SAVE]
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1 shrink-0 min-w-0">
            <button
              type="button"
              data-testid="town-controls-button"
              onClick={onOpenControls}
              aria-label="Open Controls and Gamepad Setup"
              title="Controls & Gamepad Setup"
              className="max-[500px]:hidden shrink-0 px-1.5 py-0.5 min-h-[30px] rounded-[2px] bg-[#050e0b] hover:bg-cyan-400 hover:text-[#030907] border border-cyan-500/45 text-cyan-300 text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer">
              [CTRL]
            </button>
            <button
              type="button"
              data-testid="town-types-button"
              onClick={onToggleTypeChart}
              aria-label="Toggle 13-Type Chart (T)"
              title="Open 13-Type Chart (T)"
              className="max-[400px]:hidden shrink-0 px-1.5 py-0.5 min-h-[30px] rounded-[2px] bg-[#050e0b] hover:bg-emerald-400 hover:text-[#030907] border border-emerald-500/45 text-emerald-300 text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer">
              [TYPES]
            </button>
            <button
              type="button"
              data-testid="town-delve-button"
              data-tutorial-id="town-delve"
              onClick={onClickTownDelve}
              className="shrink-0 px-2 py-0.5 min-h-[30px] rounded-[2px] bg-emerald-400 hover:bg-emerald-300 text-[#030907] text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer">
              <Play size={12} className="fill-[#030907]" />
              <span>DELVE</span>
            </button>
            <button
              type="button"
              onClick={onToggleGameMenu}
              className="shrink-0 px-2 py-0.5 min-h-[30px] rounded-[2px] bg-[#050e0b] hover:bg-emerald-400 hover:text-[#030907] border border-emerald-400/65 text-emerald-300 text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer">
              [MENU]
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="flex-1 min-w-0 flex flex-nowrap items-center gap-1 sm:gap-1.5 overflow-hidden">
            {/* Combined Diegetic Floor + PCB Stratum Token */}
            <span
              data-testid="pcb-stratum-badge"
              title={`${currentPcbTheme.sectorName} (${currentPcbRangeLabel})`}
              className="shrink-0 px-1 sm:px-1.5 h-[26px] rounded-[2px] bg-[#050e0b] border border-emerald-500/50 text-emerald-300 text-[10px] sm:text-[11px] font-bold whitespace-nowrap inline-flex items-center gap-1">
              <span
                className="w-1.5 h-1.5 sm:w-2 sm:h-2 shrink-0 border border-emerald-200/60"
                style={{backgroundColor: currentPcbTheme.hudDotColor}}
              />
              <span>
                F{String(gameState.level).padStart(2, '0')}/{hud.targetDepth}
                <span className="hidden md:inline">
                  {' '}
                  // {currentPcbTheme.shortLabel.slice(0, 3).toUpperCase()}
                </span>
              </span>
            </span>

            <span className="shrink-0 text-amber-300 text-[10px] sm:text-[11px] font-bold whitespace-nowrap">
              CE:{gameState.score}
            </span>

            {hud.inCombatSpeed && hud.playerCombatMovesMax > 1 && (
              <span
                data-testid="hud-combat-speed-pill"
                title={`Combat Speed Advantage: ${hud.playerCombatMovesLeft} of ${hud.playerCombatMovesMax} movement tiles left before foes act`}
                className="hidden sm:inline-flex shrink-0 px-1 h-[24px] items-center rounded-[2px] bg-cyan-950/90 border border-cyan-400/85 text-cyan-200 text-[10px] font-bold whitespace-nowrap animate-pulse">
                SPD {hud.playerCombatMovesLeft}/{hud.playerCombatMovesMax}
              </span>
            )}

            {townBonuses.activeOverclockTier > 0 && (
              <span
                data-testid="dungeon-overclock-pill"
                title={`Overclock Spire Tier ${townBonuses.activeOverclockTier}`}
                className="hidden sm:inline-flex shrink-0 px-1 h-[24px] items-center rounded-[2px] bg-rose-950/80 border border-amber-400/75 text-amber-200 text-[10px] font-bold whitespace-nowrap">
                OC{townBonuses.activeOverclockTier}
              </span>
            )}

            {hud.activePrototypeMod && (
              <span
                data-testid="dungeon-prototype-pill"
                title={`Prototype Mod Active: ${PROTOTYPE_MODS[hud.activePrototypeMod].name} (${PROTOTYPE_MODS[hud.activePrototypeMod].summary})`}
                className="hidden md:inline-flex shrink-0 px-1 h-[24px] items-center rounded-[2px] bg-fuchsia-950/80 border border-[#e879f9] text-[#e879f9] text-[10px] font-bold whitespace-nowrap">
                ⚡{PROTOTYPE_MODS[hud.activePrototypeMod].shortName}
              </span>
            )}

            {hud.activeThemeTypes.length > 0 && (
              <span
                data-testid="dungeon-theme-pill"
                title={`Theme Run Active: ${hud.activeThemeTypes.join(' · ')}`}
                className="hidden xl:inline-flex shrink-0 px-1 h-[24px] items-center rounded-[2px] bg-fuchsia-950/70 border border-fuchsia-400/70 text-fuchsia-200 text-[10px] font-bold whitespace-nowrap">
                THM:{hud.activeThemeTypes.join('·')}
              </span>
            )}

            {/* Unified Single-Row Party Strip */}
            <div
              data-testid="hud-party-strip"
              data-tutorial-id="hud-party"
              className="min-w-0 flex-1 flex flex-nowrap items-center gap-1 overflow-hidden">
              {hud.party.slice(0, maxPartySize).map((member, idx) => {
                const isCurrent = idx === hud.activeIndex;
                const mSp = getSpecies(member.speciesId);
                const memberHpPct = formatHpPercent(member.hp, member.maxHp);
                const memberFillPct = Math.max(
                  0,
                  Math.min(100, (member.hp / Math.max(1, member.maxHp)) * 100),
                );

                const statusPills: Array<{
                  key: string;
                  label: string;
                  fullText: string;
                  className: string;
                }> = [];
                if (member.hp > 0) {
                  if (member.shieldHp > 0) {
                    statusPills.push({
                      key: 'shd',
                      label: 'SHD',
                      fullText: `Shield (${member.shieldHp})`,
                      className:
                        'bg-cyan-500/25 text-cyan-200 border-cyan-300/80',
                    });
                  }
                  if (member.atkBuffTurns > 0) {
                    statusPills.push({
                      key: 'chip-atk',
                      label: `ATK+:${member.atkBuffTurns}`,
                      fullText: `Chip ATK +${member.atkBuffPct ?? 40}% (${member.atkBuffTurns}t)`,
                      className:
                        'bg-orange-500/25 text-orange-200 border-orange-400/70',
                    });
                  }
                  if (member.defBuffTurns > 0) {
                    statusPills.push({
                      key: 'def-b',
                      label: `DEF+:${member.defBuffTurns}`,
                      fullText: `DEF +35% (${member.defBuffTurns}t)`,
                      className:
                        'bg-blue-500/25 text-blue-200 border-blue-400/70',
                    });
                  }
                  for (let sIdx = 0; sIdx < member.statuses.length; sIdx++) {
                    const st = member.statuses[sIdx];
                    if (st.turns <= 0 || st.kind === 'absorb_shield') continue;
                    const info = getStatusPillInfo(st);
                    statusPills.push({
                      key: `${st.kind}-${sIdx}`,
                      label: `${info.tag}:${info.turns}`,
                      fullText: `${getStatusDisplayName(st)} (${st.turns}t)`,
                      className: info.className,
                    });
                  }
                }

                const totalStatuses = statusPills.length;
                const statusTooltip =
                  totalStatuses > 0
                    ? ` · Statuses: ${statusPills.map((p) => p.fullText).join(', ')}`
                    : '';
                const cardTitle = `${member.isRunStarter ? '★ STARTER · ' : ''}${member.name} (Lv${member.level} · ${memberHpPct} HP${
                  isCurrent
                    ? ' · Click to inspect Stats (P)'
                    : ` · ${ALLY_BEHAVIOR_META[member.behavior ?? 'tactical'].label} · Click to switch POV`
                })${statusTooltip}`;

                return (
                  <button
                    key={member.uid}
                    type="button"
                    data-testid={
                      isCurrent
                        ? 'hud-active-monster-stats-btn'
                        : `hud-party-member-btn-${idx}`
                    }
                    data-tutorial-id={
                      member.isRunStarter ? 'hud-starter' : undefined
                    }
                    title={cardTitle}
                    onClick={() => {
                      if (isCurrent) {
                        if (
                          viewMode === 'DUNGEON' &&
                          gameState.status === 'PLAYING'
                        ) {
                          onOpenStatsInspector(hud.activeIndex);
                        }
                      } else {
                        onSwitchPartyMember(idx);
                      }
                    }}
                    disabled={!isCurrent && member.hp <= 0}
                    className={`min-w-0 flex-1 max-w-[235px] h-[26px] px-1 sm:px-1.5 rounded-[2px] border text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-colors flex flex-nowrap items-center gap-1 overflow-hidden cursor-pointer ${
                      isCurrent
                        ? member.isRunStarter
                          ? 'bg-emerald-950/90 hover:bg-emerald-900/90 text-cyan-100 border-amber-400'
                          : 'bg-emerald-950/90 hover:bg-emerald-900/90 text-cyan-100 border-cyan-400'
                        : member.hp <= 0
                          ? 'bg-[#030907] text-emerald-200/30 border-emerald-500/15 line-through opacity-55 cursor-not-allowed'
                          : member.isRunStarter
                            ? 'bg-[#050e0b] hover:bg-emerald-500/15 text-amber-200 border-amber-400/65'
                            : 'bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-100 border-emerald-500/35 hover:border-cyan-400'
                    }`}>
                    {member.isRunStarter && (
                      <span
                        title="Run Starter — Cannot be replaced; run ends if fallen"
                        className="text-amber-300 leading-none shrink-0">
                        ★
                      </span>
                    )}
                    <img
                      src={getMonsterSpriteSrc(mSp.id, ASSETS_MANIFEST)}
                      alt={member.name}
                      style={{imageRendering: 'auto'}}
                      className="w-4 h-4 object-contain shrink-0"
                    />
                    <span
                      className={`min-w-0 truncate ${
                        isCurrent
                          ? 'hidden min-[460px]:inline flex-1 text-left text-cyan-200'
                          : 'hidden md:inline flex-1 text-left'
                      }`}>
                      {member.name}
                    </span>
                    <span
                      data-testid={isCurrent ? 'hud-active-hp-bar' : undefined}
                      className={`relative inline-flex items-center justify-center w-8 sm:w-11 h-3.5 bg-[#030907] border overflow-hidden shrink-0 ${
                        isCurrent
                          ? member.isRunStarter
                            ? 'border-amber-400/80'
                            : 'border-cyan-400/75'
                          : 'border-emerald-500/40'
                      }`}>
                      <span
                        className={`absolute inset-y-0 left-0 transition-all duration-150 ${getDynamicHpBarTailwindClass(
                          member.hp,
                          member.maxHp,
                        )}`}
                        style={{width: `${memberFillPct}%`}}
                      />
                      <span className="relative z-10 text-[9px] font-bold text-white leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,1)]">
                        {memberHpPct}
                      </span>
                    </span>

                    {totalStatuses > 0 && (
                      <span
                        title={statusPills.map((p) => p.fullText).join(' · ')}
                        className="hidden sm:inline-flex flex-nowrap items-center gap-0.5 shrink-0 overflow-hidden">
                        {statusPills.slice(0, 2).map((pill, pIdx) => (
                          <span
                            key={`hdr-st-${member.uid}-${pill.key}`}
                            className={`${
                              pIdx === 1
                                ? 'hidden xl:inline-flex'
                                : 'inline-flex'
                            } items-center px-1 h-[15px] rounded-[2px] border text-[9px] font-bold leading-none whitespace-nowrap ${pill.className}`}>
                            {pill.label}
                          </span>
                        ))}
                        {totalStatuses > 1 && (
                          <span
                            data-testid={`hud-status-overflow-md-${idx}`}
                            className="inline-flex xl:hidden items-center px-1 h-[15px] rounded-[2px] border border-emerald-400/60 bg-emerald-950/90 text-emerald-200 text-[9px] font-bold leading-none whitespace-nowrap">
                            +{totalStatuses - 1}
                          </span>
                        )}
                        {totalStatuses > 2 && (
                          <span
                            data-testid={`hud-status-overflow-${idx}`}
                            className="hidden xl:inline-flex items-center px-1 h-[15px] rounded-[2px] border border-emerald-400/60 bg-emerald-950/90 text-emerald-200 text-[9px] font-bold leading-none whitespace-nowrap">
                            +{totalStatuses - 2}
                          </span>
                        )}
                      </span>
                    )}
                    {totalStatuses > 0 && (
                      <span
                        title={statusPills.map((p) => p.fullText).join(' · ')}
                        className="inline-flex sm:hidden items-center px-0.5 h-[14px] rounded-[2px] border border-amber-400/65 bg-amber-950/85 text-amber-200 text-[8px] font-bold leading-none shrink-0">
                        +{totalStatuses}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-nowrap items-center gap-0.5 sm:gap-1 shrink-0">
            {viewMode === 'DUNGEON' && gameState.status === 'PLAYING' && (
              <>
                <button
                  type="button"
                  data-tutorial-id="hud-stats"
                  onClick={() => onOpenStatsInspector(hud.activeIndex)}
                  title="Party & Monster Telemetry (P)"
                  className="hidden lg:inline-flex shrink-0 px-1.5 h-[26px] rounded-[2px] bg-[#050e0b] hover:bg-amber-400 hover:text-[#030907] border border-amber-400/50 text-amber-300 text-[11px] font-bold items-center transition-colors whitespace-nowrap cursor-pointer">
                  [STATS]
                </button>
                <button
                  type="button"
                  data-tutorial-id="hud-relics"
                  onClick={onToggleRelics}
                  title="Run Relics (R)"
                  className="hidden lg:inline-flex shrink-0 px-1.5 h-[26px] rounded-[2px] bg-[#050e0b] hover:bg-emerald-400 hover:text-[#030907] border border-emerald-500/45 text-emerald-300 text-[11px] font-bold items-center transition-colors whitespace-nowrap cursor-pointer">
                  [RELICS:{getTotalRelicCount(hud.runItems)}]
                </button>
                <button
                  type="button"
                  data-testid="hud-types-btn"
                  data-tutorial-id="hud-types"
                  onClick={onToggleTypeChart}
                  aria-label="Toggle 13-Type Chart (T)"
                  className="shrink-0 px-1 sm:px-1.5 h-[26px] rounded-[2px] bg-[#050e0b] hover:bg-cyan-400 hover:text-[#030907] border border-cyan-500/45 text-cyan-300 text-[10px] sm:text-[11px] font-bold inline-flex items-center transition-colors whitespace-nowrap cursor-pointer">
                  [TYPES]
                </button>
                <button
                  type="button"
                  data-testid="hud-audio-btn"
                  onClick={onToggleAllAudio}
                  aria-label="Toggle Audio Mute (M)"
                  className="shrink-0 px-1 sm:px-1.5 h-[26px] rounded-[2px] bg-[#050e0b] hover:bg-emerald-400 hover:text-[#030907] border border-emerald-500/45 text-emerald-300 text-[10px] sm:text-[11px] font-bold inline-flex items-center transition-colors whitespace-nowrap cursor-pointer">
                  [{sfxMuted && musicMuted ? 'MUTE' : 'AUDIO'}]
                </button>
              </>
            )}
            <button
              type="button"
              data-testid="hud-menu-btn"
              data-tutorial-id="hud-menu"
              onClick={onToggleGameMenu}
              className="shrink-0 px-1.5 sm:px-2 h-[26px] rounded-[2px] bg-[#050e0b] hover:bg-emerald-400 hover:text-[#030907] border border-emerald-400/65 text-emerald-300 text-[10px] sm:text-[11px] font-bold inline-flex items-center transition-colors whitespace-nowrap cursor-pointer">
              [MENU]
            </button>
          </div>
        </>
      )}
    </header>
  );
};

// ============================================================================
// DUNGEON CANVAS OVERLAYS (Zoom Pill, Minimap Button, Boss / Target / Battle Log)
// ============================================================================

export interface DungeonCanvasOverlaysProps {
  hud: HudSnapshot;
  isShortLandscape: boolean;
  anyModalOpen: boolean;
  zoomDisplay: number;
  zoomPillVisible: boolean;
  controlConfig: ControlConfig;
  activeInputMode: ActiveInputMode;
  minimapCanvasRef: React.RefObject<HTMLCanvasElement>;
  onResetZoom: () => void;
  onToggleMapModal: () => void;
}

export const DungeonCanvasOverlays: React.FC<DungeonCanvasOverlaysProps> = ({
  hud,
  isShortLandscape,
  anyModalOpen,
  zoomDisplay,
  zoomPillVisible,
  controlConfig,
  activeInputMode,
  minimapCanvasRef,
  onResetZoom,
  onToggleMapModal,
}) => {
  const activeMon = hud.party[hud.activeIndex];
  const mapBadge = getActionPromptBadge(
    controlConfig,
    'openMap',
    activeInputMode,
  );

  return (
    <>
      {/* Transient Zoom Pill (Top-Left) */}
      {!anyModalOpen &&
        (zoomPillVisible || Math.abs(zoomDisplay - 1) >= 0.03) && (
          <button
            type="button"
            data-touch-control="true"
            onClick={(e) => {
              e.stopPropagation();
              onResetZoom();
            }}
            style={{left: 'max(8px, env(safe-area-inset-left, 0px))'}}
            title="Click to reset camera zoom to 1.0x"
            aria-label={`Camera zoom ${zoomDisplay.toFixed(1)}x. Click to reset to 1.0x`}
            className={`absolute top-2 z-20 px-2 py-1 rounded-[2px] bg-[#030907]/95 hover:bg-[#050e0b] border border-emerald-400/60 text-emerald-300 text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-opacity duration-300 cursor-pointer ${
              zoomPillVisible ? 'opacity-95' : 'opacity-65 hover:opacity-100'
            }`}>
            <span>{zoomDisplay.toFixed(1)}×</span>
            {Math.abs(zoomDisplay - 1) >= 0.03 && (
              <RotateCw size={11} className="text-cyan-300" />
            )}
          </button>
        )}

      {/* Diegetic CRT Minimap Radar (Top-Right) */}
      <button
        type="button"
        data-touch-control="true"
        data-testid="minimap-button"
        data-tutorial-id="minimap"
        aria-label="Expand Tactical Floor Map (N)"
        title="Click to expand Floor Map (N)"
        style={{right: 'max(8px, env(safe-area-inset-right, 0px))'}}
        onClick={(e) => {
          e.stopPropagation();
          onToggleMapModal();
        }}
        className={`absolute ${
          isShortLandscape ? 'top-1 p-0.5' : 'top-2 p-1'
        } z-20 rounded-[2px] bg-[#030907]/95 hover:bg-[#050e0b] border border-emerald-400/75 hover:border-cyan-300 cursor-pointer transition-colors flex flex-col items-center gap-0.5 group`}>
        <canvas
          ref={minimapCanvasRef}
          width={168}
          height={120}
          style={{imageRendering: 'pixelated'}}
          className={
            isShortLandscape
              ? 'w-[70px] h-[48px] bg-[#040907] block'
              : 'w-[84px] h-[60px] sm:w-[112px] sm:h-[80px] bg-[#040907] block'
          }
        />
        <div className="w-full flex items-center justify-between px-1 text-[11px] font-bold text-emerald-300 group-hover:text-cyan-200 leading-none">
          <span>MAP</span>
          {mapBadge && !isShortLandscape && (
            <span className="hidden sm:inline text-cyan-300">
              [{mapBadge}]
            </span>
          )}
        </div>
      </button>

      {/* Boss Telemetry / Target Preview / Terminal Combat Ticker */}
      {(hud.boss || hud.combatLog.length > 0) && (
        <div
          data-testid="dungeon-combat-log-overlay"
          className={`pointer-events-none absolute ${
            isShortLandscape
              ? 'top-1 left-1/2 -translate-x-1/2 w-[64%] max-w-[540px] gap-0.5'
              : 'top-2 left-2 right-[108px] min-[560px]:left-1/2 min-[560px]:right-auto min-[560px]:-translate-x-1/2 min-[560px]:w-[66%] lg:w-[68%] max-w-[700px] gap-1'
          } flex flex-col items-center z-10`}>
          {hud.boss && (
            <div
              className={`w-full px-2.5 py-1.5 rounded-[2px] bg-[#030907]/95 border ${
                hud.boss.isFinalBoss
                  ? 'border-amber-400'
                  : hud.boss.floor <= FLOOR_MINIBOSS_1
                    ? 'border-cyan-400/80'
                    : 'border-rose-500/80'
              }`}>
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold mb-1">
                <span className="text-amber-300 truncate flex items-center gap-1.5 min-w-0">
                  <img
                    src={getMonsterSpriteSrc(
                      hud.boss.speciesId,
                      ASSETS_MANIFEST,
                    )}
                    alt={hud.boss.name}
                    style={{imageRendering: 'auto'}}
                    className="w-6 h-6 object-contain shrink-0"
                  />
                  <span className="truncate">
                    {hud.boss.isFinalBoss
                      ? `F100 S${hud.boss.bossPhase}/3 // ${hud.boss.name.toUpperCase()}`
                      : hud.boss.rarityCategory === 'Legend'
                        ? `F${hud.boss.floor} LEGEND // ${hud.boss.name}`
                        : hud.boss.rarityCategory === 'Pseudo'
                          ? `F${hud.boss.floor} PSEUDO // ${hud.boss.name}`
                          : hud.boss.isDelveEndBoss
                            ? `F${hud.boss.floor} FINALE // ${hud.boss.name}`
                            : `F${hud.boss.floor} BOSS // ${hud.boss.name}`}
                  </span>
                  {!hud.boss.isFinalBoss &&
                    hud.boss.rarityCategory === 'Pseudo' && (
                      <span
                        data-testid="boss-tier-badge"
                        className="text-cyan-300 text-[11px] font-bold shrink-0 whitespace-nowrap">
                        [PSDO]
                      </span>
                    )}
                  {!hud.boss.isFinalBoss &&
                    hud.boss.rarityCategory === 'Legend' && (
                      <span
                        data-testid="boss-tier-badge"
                        className="text-amber-300 text-[11px] font-bold shrink-0 whitespace-nowrap">
                        [LGND]
                      </span>
                    )}
                  {!hud.boss.isFinalBoss && hud.boss.isDelveEndBoss && (
                    <span
                      data-testid="boss-finale-badge"
                      className="text-amber-300 text-[11px] font-bold shrink-0 whitespace-nowrap">
                      [FIN]
                    </span>
                  )}
                  {hud.boss.isFinalBoss && (
                    <span
                      data-testid="final-boss-stage-pips"
                      aria-label={`Boss Stage ${hud.boss.bossPhase} of 3`}
                      className="inline-flex items-center gap-0.5 text-[11px] leading-none shrink-0">
                      {[1, 2, 3].map((st) => (
                        <span
                          key={st}
                          className={
                            st <= hud.boss!.bossPhase
                              ? hud.boss!.bossPhase === 3
                                ? 'text-amber-300'
                                : hud.boss!.bossPhase === 2
                                  ? 'text-rose-400'
                                  : 'text-emerald-300'
                              : 'text-emerald-900'
                          }>
                          {st <= hud.boss!.bossPhase ? '◆' : '◇'}
                        </span>
                      ))}
                    </span>
                  )}
                  {hud.boss.skillUpgradeTier > 0 && (
                    <span
                      data-testid="boss-upgraded-skills-badge"
                      className="text-amber-300 text-[11px] font-bold shrink-0 whitespace-nowrap">
                      ⚡+{hud.boss.skillUpgradeTier}
                    </span>
                  )}
                </span>
                {hud.boss.shieldHp > 0 && (
                  <span className="text-cyan-300 shrink-0 tabular-nums">
                    SHD
                  </span>
                )}
              </div>
              <div
                data-testid="boss-hp-bar"
                className="relative w-full h-4 bg-[#050e0b] overflow-hidden border border-emerald-500/35 flex items-center justify-center">
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-150 ${
                    hud.boss.isFinalBoss
                      ? hud.boss.bossPhase === 1
                        ? 'bg-emerald-400'
                        : hud.boss.bossPhase === 2
                          ? 'bg-rose-500'
                          : 'bg-amber-400'
                      : getDynamicHpBarTailwindClass(
                          hud.boss.hp,
                          hud.boss.maxHp,
                        )
                  }`}
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100))}%`,
                  }}
                />
                <span className="relative z-10 text-[11px] font-bold text-white leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">
                  {formatHpPercent(hud.boss.hp, hud.boss.maxHp)}
                </span>
              </div>
              {hud.boss.statuses.length > 0 && (
                <div
                  data-testid="boss-status-pills"
                  className="flex flex-wrap items-center gap-1 mt-1">
                  {hud.boss.statuses
                    .filter((st) => st.turns > 0)
                    .slice(0, 6)
                    .map((st, sIdx) => {
                      const info = getStatusPillInfo(st);
                      return (
                        <span
                          key={`boss-st-${st.kind}-${sIdx}`}
                          className={`px-1 py-0 rounded-[2px] border text-[10px] font-bold leading-tight ${info.className}`}>
                          {info.tag}:{info.turns}
                        </span>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {!hud.boss && hud.targetName && hud.targetMaxHp > 0 && (
            <div
              data-testid="target-lock-preview-bar"
              className="w-full px-2 py-0.5 bg-[#030907]/95 border border-cyan-500/55 rounded-[2px] flex flex-col gap-0.5 text-[11px] font-bold">
              <div className="flex items-center justify-between gap-2">
                <span className="text-cyan-200 truncate min-w-0">
                  &gt; {hud.targetName}
                  {hud.targetSkillUpgradeTier > 0 && (
                    <span
                      data-testid="target-upgraded-skills-badge"
                      className="text-amber-300 ml-1">
                      [⚡+{hud.targetSkillUpgradeTier}]
                    </span>
                  )}
                </span>
                <div className="relative w-16 sm:w-20 h-3.5 bg-[#050e0b] border border-emerald-500/35 overflow-hidden shrink-0 flex items-center justify-center">
                  <div
                    className={`absolute inset-y-0 left-0 transition-all duration-150 ${getDynamicHpBarTailwindClass(
                      hud.targetHp,
                      hud.targetMaxHp,
                    )}`}
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          (hud.targetHp / Math.max(1, hud.targetMaxHp)) * 100,
                        ),
                      )}%`,
                    }}
                  />
                  <span className="relative z-10 text-[10px] font-bold text-white leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,1)]">
                    {formatHpPercent(hud.targetHp, hud.targetMaxHp)}
                  </span>
                </div>
              </div>
              {hud.targetStatuses.length > 0 && (
                <div
                  data-testid="target-status-pills"
                  className="flex flex-wrap items-center gap-1">
                  {hud.targetStatuses
                    .filter((st) => st.turns > 0)
                    .slice(0, 6)
                    .map((st, sIdx) => {
                      const info = getStatusPillInfo(st);
                      return (
                        <span
                          key={`tgt-st-${st.kind}-${sIdx}`}
                          className={`px-1 py-0 rounded-[2px] border text-[10px] font-bold leading-tight ${info.className}`}>
                          {info.tag}:{info.turns}
                        </span>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {hud.combatLog.length > 0 && (
            <div
              data-testid="combat-log-ticker"
              className={`w-full bg-[#030907]/92 border-y border-emerald-500/35 text-left ${
                isShortLandscape ? 'px-2 py-0.5' : 'px-2.5 py-1'
              }`}>
              <div
                className={`text-[11px] sm:text-xs text-emerald-300 font-semibold ${
                  isShortLandscape
                    ? 'truncate'
                    : 'line-clamp-2 leading-tight break-words'
                }`}>
                &gt; {hud.combatLog[0]}
              </div>
            </div>
          )}

          {activeMon &&
            (activeMon.statuses.length > 0 || activeMon.shieldHp > 0) && (
              <div
                data-testid="active-status-pills"
                className="flex flex-wrap items-center justify-center gap-1">
                {activeMon.shieldHp > 0 && (
                  <span className="px-1.5 py-0.5 rounded-[2px] border bg-[#030907] text-cyan-300 border-cyan-400/70 text-[11px] font-bold leading-none">
                    SHD:{activeMon.shieldHp}
                  </span>
                )}
                {activeMon.statuses
                  .filter((st) => st.turns > 0 && st.kind !== 'absorb_shield')
                  .slice(0, 6)
                  .map((st, idx) => {
                    const info = getStatusPillInfo(st);
                    return (
                      <span
                        key={`${st.kind}-${idx}`}
                        className={`px-1.5 py-0.5 rounded-[2px] border text-[11px] font-bold leading-none ${info.className}`}>
                        {info.tag}:{info.turns}
                      </span>
                    );
                  })}
              </div>
            )}
        </div>
      )}
    </>
  );
};

// ============================================================================
// BOTTOM-LEFT D-PAD & BOTTOM-RIGHT 3×2 SKILL ACTION GRID + QUICK STRIP
// ============================================================================

export interface DungeonControlsOverlayProps {
  hud: HudSnapshot;
  isShortLandscape: boolean;
  anyModalOpen: boolean;
  tutorialActive: boolean;
  showTouchControls: boolean;
  touchRef: React.MutableRefObject<TouchState>;
  controlConfig: ControlConfig;
  activeInputMode: ActiveInputMode;
  onStepDirection: (dx: number, dy: number) => void;
  onWaitTurn: (isHoldRepeat?: boolean) => boolean;
  onTriggerMoveAction: (slot: 1 | 2 | 3 | 4 | 5) => void;
  onSwitchPartyMember: () => void;
  onCycleLockedTarget: () => void;
  onConsumeBagItem: (kind: 'ORB' | 'CHIP') => void;
  onOpenStatsInspector: () => void;
  onOpenRelics: () => void;
  onOpenInRunMoves: () => void;
}

export const DungeonControlsOverlay: React.FC<DungeonControlsOverlayProps> = ({
  hud,
  isShortLandscape,
  anyModalOpen,
  tutorialActive,
  showTouchControls,
  touchRef,
  controlConfig,
  activeInputMode,
  onStepDirection,
  onWaitTurn,
  onTriggerMoveAction,
  onSwitchPartyMember,
  onCycleLockedTarget,
  onConsumeBagItem,
  onOpenStatsInspector,
  onOpenRelics,
  onOpenInRunMoves,
}) => {
  const activeMon = hud.party[hud.activeIndex];
  const waitBadge = getActionPromptBadge(
    controlConfig,
    'wait',
    activeInputMode,
  );
  const alivePartyCount = hud.party.filter((m) => m.hp > 0).length;
  const canSwitchParty = alivePartyCount > 1;
  const cellSizeClass = isShortLandscape
    ? 'min-w-[48px] min-h-[48px] w-[86px] min-[700px]:w-[100px] h-[52px]'
    : 'min-w-[48px] min-h-[52px] w-[48px] h-[52px] min-[390px]:w-[58px] min-[390px]:h-[54px] min-[480px]:w-[86px] min-[480px]:h-[56px] sm:w-[114px] sm:h-[58px] md:w-[128px] md:h-[60px] lg:w-[140px] lg:h-[60px]';

  const renderActionPill = (
    key: string,
    tapName: string,
    disabled: boolean,
    onClick: () => void,
    className: string,
    children: React.ReactNode,
    title?: string,
    dataTutorialId?: string,
    extraStyle?: React.CSSProperties,
  ) => {
    if (showTouchControls && !disabled) {
      return (
        <TapButton
          key={key}
          touch={touchRef}
          name={tapName}
          dataTutorialId={dataTutorialId}
          style={extraStyle}
          className={`pointer-events-auto ${className}`}>
          {children}
        </TapButton>
      );
    }
    return (
      <button
        key={key}
        type="button"
        data-touch-control="true"
        data-tutorial-id={dataTutorialId}
        disabled={disabled}
        title={title}
        style={extraStyle}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) onClick();
        }}
        className={`pointer-events-auto touch-none select-none ${className}`}>
        {children}
      </button>
    );
  };

  const targetBadge = getActionPromptBadge(
    controlConfig,
    'targetCycle',
    activeInputMode,
  );
  const orbBadge = getActionPromptBadge(
    controlConfig,
    'useHealOrb',
    activeInputMode,
  );
  const chipBadge = getActionPromptBadge(
    controlConfig,
    'useAtkChip',
    activeInputMode,
  );
  const statsBadge = getActionPromptBadge(
    controlConfig,
    'openStats',
    activeInputMode,
  );
  const relicsBadge = getActionPromptBadge(
    controlConfig,
    'openRelics',
    activeInputMode,
  );
  const isPad = activeInputMode === 'gamepad';

  return (
    <>
      {/* Bottom-Left 4-Way D-Pad + Exact-Center WAIT */}
      <div className="absolute inset-0 z-30 pointer-events-none">
        <DpadControls
          onStep={onStepDirection}
          onWait={onWaitTurn}
          waitPromptBadge={waitBadge}
          waitTitle={`Wait / Pass Turn${waitBadge ? ` (${waitBadge})` : ''} — Hold to repeat`}
          disabled={anyModalOpen || tutorialActive}
          compact={isShortLandscape}
          initialDelayMs={getConfig('dpadInitialDelayMs')}
          repeatMs={controlConfig.repeatDelayMs}
          style={{
            left: 'max(32px, calc(16px + env(safe-area-inset-left, 0px)))',
            bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
          }}
        />
      </div>

      {/* Bottom-Right Quick Pill Strip + 3×2 Sharp Readable Skill Action Grid */}
      {activeMon && (
        <div
          data-touch-control="true"
          className={`pointer-events-none absolute z-30 flex flex-col items-end gap-1 ${
            isShortLandscape
              ? 'max-w-[312px]'
              : 'max-w-[152px] min-[390px]:max-w-[182px] min-[480px]:max-w-[calc(100%-224px)]'
          }`}
          style={{
            right: 'max(32px, calc(16px + env(safe-area-inset-right, 0px)))',
            bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
          }}>
          <div
            data-tutorial-id="bag-strip"
            className="flex flex-wrap justify-end items-center gap-1 w-full">
            {renderActionPill(
              'pill-target-cycle',
              'targetCycle',
              hud.inRangeTargetCount < 2,
              onCycleLockedTarget,
              `px-1.5 sm:px-2 py-0.5 min-h-[28px] rounded-[2px] border text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap opacity-95 ${
                hud.inRangeTargetCount >= 2
                  ? 'bg-[#071426]/95 hover:bg-amber-400 hover:text-[#050912] border-amber-400 text-amber-300'
                  : 'bg-[#071426]/75 border-slate-700/70 text-slate-400/55 opacity-55 cursor-not-allowed'
              }`,
              <>
                {!showTouchControls && targetBadge && (
                  <span
                    className={`hidden sm:inline ${
                      isPad ? 'text-cyan-300' : 'text-amber-300/80'
                    }`}>
                    [{targetBadge}]
                  </span>
                )}
                <span>TGT</span>
                {hud.inRangeTargetCount >= 2 && (
                  <span>({hud.inRangeTargetCount})</span>
                )}
              </>,
              `Cycle locked target across 8-way enemies in range${targetBadge ? ` (${targetBadge})` : ''}`,
              'pill-tgt',
            )}

            {renderActionPill(
              'pill-orb',
              'bagOrb',
              hud.bag.healingOrbs <= 0,
              () => onConsumeBagItem('ORB'),
              `px-1.5 sm:px-2 py-0.5 min-h-[28px] rounded-[2px] border text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap opacity-95 ${
                hud.bag.healingOrbs > 0
                  ? 'bg-[#071426]/95 hover:bg-emerald-400 hover:text-[#050912] border-emerald-400/80 text-emerald-300'
                  : 'bg-[#071426]/75 border-slate-700/70 text-slate-400/55 opacity-55 cursor-not-allowed'
              }`,
              <>
                {!showTouchControls && orbBadge && (
                  <span
                    className={`hidden sm:inline ${
                      isPad ? 'text-cyan-300' : 'text-emerald-400/80'
                    }`}>
                    [{orbBadge}]
                  </span>
                )}
                <span>ORB×{hud.bag.healingOrbs}</span>
              </>,
              `Use Healing Orb${orbBadge ? ` (${orbBadge})` : ''}: +60% Max HP`,
            )}

            {renderActionPill(
              'pill-chip',
              'bagChip',
              hud.bag.attackChips <= 0,
              () => onConsumeBagItem('CHIP'),
              `px-1.5 sm:px-2 py-0.5 min-h-[28px] rounded-[2px] border text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap opacity-95 ${
                hud.bag.attackChips > 0
                  ? 'bg-[#071426]/95 hover:bg-amber-400 hover:text-[#050912] border-amber-400/80 text-amber-300'
                  : 'bg-[#071426]/75 border-slate-700/70 text-slate-400/55 opacity-55 cursor-not-allowed'
              }`,
              <>
                {!showTouchControls && chipBadge && (
                  <span
                    className={`hidden sm:inline ${
                      isPad ? 'text-cyan-300' : 'text-amber-400/80'
                    }`}>
                    [{chipBadge}]
                  </span>
                )}
                <span>CHP×{hud.bag.attackChips}</span>
              </>,
              `Use Attack Boost Chip${chipBadge ? ` (${chipBadge})` : ''}: +${hud.bag.chipAtkBonusPct}% ATK`,
            )}

            {renderActionPill(
              'pill-stats',
              'openStats',
              false,
              onOpenStatsInspector,
              'px-1.5 sm:px-2 py-0.5 min-h-[28px] rounded-[2px] border bg-[#071426]/95 hover:bg-amber-400 hover:text-[#050912] border-amber-400/75 text-amber-200 text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap opacity-95',
              <>
                {!showTouchControls && statsBadge && (
                  <span
                    className={`hidden sm:inline ${
                      isPad ? 'text-cyan-300' : 'text-amber-300/80'
                    }`}>
                    [{statsBadge}]
                  </span>
                )}
                <span>STATS</span>
              </>,
              `Inspect Party & Monster 6-Stat Breakdown${statsBadge ? ` (${statsBadge})` : ''}`,
              'pill-stats',
            )}

            {renderActionPill(
              'pill-relics',
              'openRelics',
              false,
              onOpenRelics,
              `px-1.5 sm:px-2 py-0.5 min-h-[28px] rounded-[2px] border text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap opacity-95 ${
                hud.runItems.length > 0
                  ? 'bg-[#071426]/95 hover:bg-amber-400 hover:text-[#050912] border-amber-400 text-amber-300'
                  : 'bg-[#071426]/92 hover:bg-[#0d2240] border-cyan-400/50 text-slate-200'
              }`,
              <>
                {!showTouchControls && relicsBadge && (
                  <span
                    className={`hidden sm:inline ${
                      isPad ? 'text-cyan-300' : 'text-amber-300/80'
                    }`}>
                    [{relicsBadge}]
                  </span>
                )}
                <span>RLC:{getTotalRelicCount(hud.runItems)}</span>
              </>,
              `Inspect collected Run Relics${relicsBadge ? ` (${relicsBadge})` : ''}`,
              'pill-relics',
            )}

            {renderActionPill(
              'pill-moves',
              'openMoves',
              false,
              onOpenInRunMoves,
              'px-1.5 sm:px-2 py-0.5 min-h-[28px] rounded-[2px] border bg-[#071426]/95 hover:bg-cyan-400 hover:text-[#050912] border-cyan-400/80 text-cyan-200 text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap opacity-95',
              <span>MOVES</span>,
              'Inspect & swap unlocked moves',
            )}
          </div>

          {/* 3×2 Tactile Skill Cards (Slots 1–5 + SWAP) */}
          <div
            data-tutorial-id="hud-action-grid"
            className="grid grid-cols-3 gap-0.5 min-[400px]:gap-1">
            {hud.movePreviews.slice(0, 5).map((preview, idx) => {
              const slotNum = (idx + 1) as 1 | 2 | 3 | 4 | 5;
              if (preview.isOpen || !preview.move) {
                return (
                  <button
                    key={`slot-open-${slotNum}`}
                    type="button"
                    data-touch-control="true"
                    disabled
                    aria-label={`Move Slot ${slotNum} open — learn a new skill on Level Up`}
                    title="Open Slot — Learn a new skill on Level Up!"
                    className={`pointer-events-auto touch-none select-none ${cellSizeClass} rounded-[3px] border border-dashed border-slate-600/55 bg-[#071426]/75 text-slate-400/65 opacity-70 cursor-not-allowed flex flex-col items-center justify-center px-1 text-center`}>
                    <span className="text-[10px] font-bold tracking-wider">
                      OPEN
                    </span>
                  </button>
                );
              }

              const mv = preview.move;
              const isOff = isMoveOffensive(mv);
              const onCooldown = preview.cooldown > 0;
              const isFullHpGuard = !onCooldown && preview.fullHpBlocked;
              const isQuadHit =
                !onCooldown && preview.mult !== null && preview.mult >= 4;
              const isSuperHit =
                !onCooldown &&
                preview.mult !== null &&
                preview.mult >= 2 &&
                preview.mult < 4;
              const isResistedHit =
                !onCooldown && preview.mult !== null && preview.mult < 1;
              const hasUpgradeGlow = !onCooldown && preview.upgradeRank > 0;
              const elemHex = onCooldown
                ? '#f43f5e'
                : isFullHpGuard
                  ? '#475569'
                  : ALL_ELEMENT_COLORS[mv.type] ?? '#22d3ee';

              const surfaceClass = onCooldown
                ? 'bg-[#1a0910]/95 border-rose-500/85 text-slate-300/75 opacity-85 cursor-not-allowed'
                : isFullHpGuard
                  ? 'bg-[#071426]/85 border-slate-600/70 text-slate-300/70 opacity-80 cursor-not-allowed'
                  : isQuadHit
                    ? 'bg-[#1a1606]/96 hover:bg-[#272009] border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.35),0_2px_0_#020612] opacity-95'
                    : isSuperHit
                      ? 'bg-[#081f1a]/96 hover:bg-[#0d2e26] border-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.3),0_2px_0_#020612] opacity-95'
                      : hasUpgradeGlow
                        ? 'bg-[#0a1d38]/96 hover:bg-[#112c52] border-amber-300/80 shadow-[0_0_10px_rgba(250,204,21,0.22),0_2px_0_#020612] opacity-95'
                        : 'bg-[#071426]/96 hover:bg-[#0e2340] border-cyan-400/55 hover:border-cyan-300 shadow-[0_2px_0_#020612] opacity-95';

              const isNeutral = isNeutralBasicStrike(mv);
              const activeEff = getEffectiveCombatStats(activeMon);
              const bestOffStat = activeEff.int > activeEff.str ? 'INT' : 'STR';
              const isPlayerHeal = isHealMove(mv);

              const roleOrRangeTag = isOff
                ? isNeutral || preview.effectiveRange <= 1
                  ? 'MELEE'
                  : `R${preview.effectiveRange}`
                : isPlayerHeal
                  ? isFullHpGuard
                    ? 'FULL'
                    : 'HEAL'
                  : mv.category === 'protective'
                    ? 'SHLD'
                    : 'BUFF';

              const skillAction = `skill${slotNum}` as ControlAction;
              const keyBadge = !showTouchControls
                ? getActionPromptBadge(
                    controlConfig,
                    skillAction,
                    activeInputMode,
                  )
                : null;

              return renderActionPill(
                `slot-${slotNum}-${mv.move_id}`,
                `move${slotNum}`,
                onCooldown || isFullHpGuard,
                () => onTriggerMoveAction(slotNum),
                `${cellSizeClass} rounded-[3px] border flex flex-col justify-between items-stretch px-1.5 py-1 text-left transition-colors overflow-hidden tabular-nums ${surfaceClass}`,
                <>
                  <div className="w-full flex items-center justify-between gap-0.5 leading-none shrink-0">
                    <div className="flex items-center gap-0.5 min-w-0">
                      {keyBadge && (
                        <span
                          className={`hidden sm:inline-flex items-center justify-center px-1 h-[14px] rounded-[2px] text-[9.5px] font-extrabold leading-none shrink-0 ${
                            activeInputMode === 'gamepad'
                              ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/60'
                              : 'bg-[#030914] text-slate-200 border border-slate-500/70'
                          }`}>
                          {keyBadge}
                        </span>
                      )}
                      <span
                        className={`px-1 h-[14px] inline-flex items-center rounded-[2px] border text-[9px] sm:text-[9.5px] font-extrabold leading-none shrink-0 ${ALL_TYPE_BADGE_STYLES[mv.type]}`}>
                        {getMoveTypeDisplayCode(mv.type)}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {onCooldown ? (
                        <span
                          data-testid={`skill-slot-cd-${slotNum}`}
                          className="px-1 h-[14px] inline-flex items-center rounded-[2px] bg-rose-600 text-white text-[9px] sm:text-[9.5px] font-extrabold leading-none whitespace-nowrap">
                          {preview.cooldown}T CD
                        </span>
                      ) : isQuadHit ? (
                        <span className="px-1 h-[14px] inline-flex items-center rounded-[2px] bg-amber-400 text-[#050912] text-[9.5px] font-extrabold leading-none whitespace-nowrap">
                          4×
                        </span>
                      ) : isSuperHit ? (
                        <span className="px-1 h-[14px] inline-flex items-center rounded-[2px] bg-emerald-400 text-[#050912] text-[9.5px] font-extrabold leading-none whitespace-nowrap">
                          2×
                        </span>
                      ) : isResistedHit ? (
                        <span className="px-1 h-[14px] inline-flex items-center rounded-[2px] bg-rose-950 border border-amber-400/70 text-amber-300 text-[9px] font-extrabold leading-none whitespace-nowrap">
                          {preview.mult}×
                        </span>
                      ) : (
                        <span
                          className={`hidden min-[480px]:inline-flex items-center text-[9.5px] font-bold leading-none whitespace-nowrap ${
                            isFullHpGuard
                              ? 'text-slate-400'
                              : isPlayerHeal
                                ? 'text-emerald-300'
                                : mv.category === 'protective'
                                  ? 'text-cyan-300'
                                  : mv.category === 'buff'
                                    ? 'text-amber-300'
                                    : 'text-slate-200/90'
                          }`}>
                          {roleOrRangeTag}
                        </span>
                      )}

                      {!onCooldown && preview.upgradeRank > 0 && (
                        <span className="hidden sm:inline-flex items-center px-1 h-[14px] rounded-[2px] bg-amber-400/20 border border-amber-300/80 text-amber-200 text-[9px] font-extrabold leading-none">
                          +{preview.upgradeRank}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className={`w-full flex-1 flex items-center text-left mt-0.5 ${
                      onCooldown || isFullHpGuard
                        ? 'text-slate-300/75'
                        : 'text-[#F8FAFC]'
                    }`}>
                    <span className="w-full text-[10.5px] min-[390px]:text-[11px] min-[480px]:text-[11.5px] sm:text-[12px] md:text-[13px] font-bold leading-[1.12] line-clamp-2 break-words [text-shadow:0_1px_2px_rgba(0,0,0,0.95)]">
                      {mv.name}
                    </span>
                  </div>
                </>,
                `[${slotNum}] ${mv.name}${slotNum === 2 ? ' (Starting Heal Skill · 1T CD)' : isPlayerHeal ? ' (1T CD)' : ''}${onCooldown ? ` (${preview.cooldown}T CD)` : isFullHpGuard ? ' (FULL HP — saved)' : ''}${preview.upgradeRank > 0 ? ` +${preview.upgradeRank}` : ''} (${mv.type}${isOff ? `, RNG ${preview.effectiveRange}/${MAX_SKILL_RANGE} clear LOS & visible, wall-blocked, Uses ${bestOffStat}` : ''}) — ${mv.summary}${preview.upgradeBreakdown.length > 0 ? ` | Affixes: [${preview.upgradeBreakdown.join(', ')}]` : ''}`,
                slotNum === 1
                  ? 'slot-basic'
                  : slotNum === 2
                    ? 'hud-skill-2'
                    : slotNum === 3
                      ? 'hud-skill-3'
                      : undefined,
                {
                  borderLeftWidth: '3px',
                  borderLeftColor: elemHex,
                },
              );
            })}

            {/* Bottom-Right Cell #6: Switch Party */}
            {renderActionPill(
              'slot-switch-party',
              'switchParty',
              !canSwitchParty,
              onSwitchPartyMember,
              `${cellSizeClass} rounded-[3px] border flex flex-col justify-between items-stretch px-1.5 py-1 text-left shadow-[0_2px_0_#020612] transition-colors overflow-hidden tabular-nums ${
                canSwitchParty
                  ? 'bg-[#071426]/96 hover:bg-[#0e2646] border-cyan-400/75 text-[#F8FAFC] opacity-95'
                  : 'bg-[#071426]/75 border-slate-700/60 text-slate-400/55 opacity-60 cursor-not-allowed'
              }`,
              <>
                <div className="w-full flex items-center justify-between gap-0.5 leading-none shrink-0">
                  {(() => {
                    const swapBadge = !showTouchControls
                      ? getActionPromptBadge(
                          controlConfig,
                          'partySwitch',
                          activeInputMode,
                        )
                      : null;
                    return swapBadge ? (
                      <span className="hidden sm:inline-flex items-center justify-center px-1 h-[14px] rounded-[2px] bg-[#030914] text-cyan-200 border border-cyan-400/60 text-[9.5px] font-extrabold leading-none">
                        {swapBadge}
                      </span>
                    ) : (
                      <span className="text-[9px] font-extrabold text-cyan-300">
                        POV
                      </span>
                    );
                  })()}
                  <span className="text-[10px] font-extrabold text-emerald-300 leading-none">
                    {alivePartyCount}/{hud.party.length}
                  </span>
                </div>
                <div className="w-full flex-1 flex items-center mt-0.5">
                  <span className="text-[11px] sm:text-[12.5px] md:text-[13px] font-bold leading-tight text-[#F8FAFC] [text-shadow:0_1px_2px_rgba(0,0,0,0.95)] truncate">
                    SWAP
                  </span>
                </div>
              </>,
              'Switch active party member (Tab or Q)',
              'slot-swap',
              {
                borderLeftWidth: '3px',
                borderLeftColor: canSwitchParty ? '#22d3ee' : '#334155',
              },
            )}
          </div>
        </div>
      )}
    </>
  );
};
