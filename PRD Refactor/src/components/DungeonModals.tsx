// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Scene: `DungeonModals` (`CanvasLayer`).
 * Contains navigation, system, map, bag, relics, tutorial launcher, guide,
 * confirmation, and run summary modals, plus re-exports from `DungeonChoiceModals`.
 */
import {
  Gamepad,
  Heart,
  HelpCircle,
  Home,
  Package,
  Pause,
  Play,
  RotateCw,
  Shield,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import React from 'react';
import {
  ALLY_BEHAVIOR_META,
  ALLY_BEHAVIOR_ORDER,
  AllyBehavior,
  DRY_FLOOR_RELIC_ESCALATION,
  getSpecies,
  GOD_GAUNTLET_FLOOR,
  TRAP_START_FLOOR,
} from '../../gameData';
import {
  getItem,
  getTotalRelicCount,
  RARITY_STYLES,
} from '../../itemsData';
import {PixelBookIcon} from '../../PngDexModal';
import {
  PROTOTYPE_MODS,
  SavedMonster,
  TownBonuses,
  TownSaveState,
} from '../../townData';
import {gameAudio, MenuOverlay} from '../../utils/helper';
import {
  ASSETS_MANIFEST,
  HudSnapshot,
  RunSummaryData,
  TYPE_BADGE_STYLES,
  ViewMode,
} from '../game/dungeonTypes';
import {getPcbFloorRangeLabel, getPcbTheme} from '../game/pcbFloorRenderer';
import {getMonsterSpriteSrc} from '../game/proceduralMonsterSprites';
import {
  getRelicLoreMeta,
  normalizeRelicCodexId,
  RELIC_TIER_COLORS,
} from '../game/relicLore';
import {getSuspendedRunSummary, SuspendedRunSave} from '../game/suspendedRunSave';
import {DepthSelectorPanel} from './DepthSelectorPanel';
import {TutorialPhase} from './TutorialOverlay';

export {
  ChestChoiceModal,
  EmbrauraBranchModal,
  InRunMovesModal,
  LevelUpChoiceModal,
  ModalArmingStrip,
  PartyStatsModal,
  RecruitReplaceModal,
  type LevelUpOptionSelection,
} from './DungeonChoiceModals';

// ============================================================================
// DELVE LAUNCH PORTAL MODAL
// ============================================================================

export interface DelveLaunchModalProps {
  viewMode: ViewMode;
  isShortLandscape: boolean;
  townSave: TownSaveState;
  townBonuses: TownBonuses;
  suspendedRun: SuspendedRunSave | null;
  activeSquadMonsters: SavedMonster[];
  maxKennelStartingSlots: number;
  confirmPortalOverwrite: boolean;
  portalOverwritePreconfirmed: boolean;
  onSelectDelveDepth: (depth: number, silent?: boolean) => void;
  onResumeSuspendedDelve: () => void;
  onToggleThemeRun: () => void;
  onSetConfirmOverwrite: (v: boolean) => void;
  onLaunchDelve: (confirmedOverwrite: boolean) => void;
  onClose: () => void;
}

export const DelveLaunchModal: React.FC<DelveLaunchModalProps> = ({
  isShortLandscape,
  townSave,
  townBonuses,
  suspendedRun,
  activeSquadMonsters,
  maxKennelStartingSlots,
  confirmPortalOverwrite,
  portalOverwritePreconfirmed,
  onSelectDelveDepth,
  onResumeSuspendedDelve,
  onToggleThemeRun,
  onSetConfirmOverwrite,
  onLaunchDelve,
  onClose,
}) => (
  <MenuOverlay tone="neutral" zIndex={50}>
    <div
      data-testid="delve-launch-modal"
      className={`crt-frame w-full ${
        isShortLandscape
          ? 'max-w-[min(96vw,700px)] p-2.5 gap-1.5'
          : 'max-w-[min(94vw,480px)] p-3.5 sm:p-4 gap-2.5'
      } max-h-[calc(100dvh-12px)] overflow-y-auto overflow-x-hidden flex flex-col items-center bg-[#030907] border border-emerald-400/75 rounded-[2px]`}>
      <div className="w-full flex items-center justify-between gap-2 pb-1 border-b border-emerald-500/25 shrink-0">
        <h2 className="crt-display text-base sm:text-xl [@media(max-height:520px)]:text-sm font-bold text-emerald-300 leading-tight">
          // DELVE_LAUNCH_PORTAL
        </h2>
        <span className="text-cyan-300 text-xs font-bold whitespace-nowrap">
          [MAX {townBonuses.maxUnlockedDepth}F]
        </span>
      </div>

      <div
        className={`w-full ${
          isShortLandscape
            ? 'grid grid-cols-12 gap-2.5 items-start'
            : 'flex flex-col gap-2'
        }`}>
        <div className={isShortLandscape ? 'col-span-7 min-w-0' : 'w-full'}>
          <DepthSelectorPanel
            prefix="portal"
            townBonuses={townBonuses}
            onSelectDelveDepth={onSelectDelveDepth}
          />
        </div>

        <div
          className={`${
            isShortLandscape ? 'col-span-5 min-w-0' : 'w-full'
          } flex flex-col gap-1.5`}>
          {suspendedRun &&
            (() => {
              const sInfo = getSuspendedRunSummary(suspendedRun);
              return (
                <button
                  type="button"
                  autoFocus
                  data-testid="portal-resume-delve-button"
                  onClick={onResumeSuspendedDelve}
                  className="w-full min-h-[42px] sm:min-h-[46px] px-2.5 py-1.5 rounded-[2px] bg-amber-400 hover:bg-amber-300 text-[#030907] font-bold text-xs sm:text-sm border border-amber-200 flex flex-col items-center justify-center leading-tight transition-colors cursor-pointer">
                  <span className="truncate max-w-full">
                    ▶ RESUME (F{sInfo.floorNum}/{sInfo.targetDepth})
                  </span>
                  <span className="text-[10.5px] font-bold text-[#030907]/85 truncate max-w-full">
                    {sInfo.starterName} L{sInfo.starterLevel} ·{' '}
                    {sInfo.alivePartyCount}/{sInfo.partyCount}
                  </span>
                </button>
              );
            })()}

          {townBonuses.themeFilterLevel > 0 && (
            <div className="w-full pb-1.5 border-b border-emerald-500/25 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="text-[10.5px] font-bold text-cyan-300 uppercase truncate">
                  THEME ({townSave.themeRunTypes.join('·')})
                </div>
                {!isShortLandscape && (
                  <div className="text-[10.5px] text-emerald-200/75 truncate">
                    {townBonuses.themeRunActive
                      ? `+${townBonuses.themeCeBonusPct}% CE/XP · +${townBonuses.themeRecruitBonusPct}% Recruit`
                      : 'Filter spawns to 4 chosen types'}
                  </div>
                )}
              </div>
              <button
                type="button"
                data-testid="portal-theme-toggle"
                onClick={onToggleThemeRun}
                className={`shrink-0 min-h-[30px] px-2.5 py-0.5 rounded-[2px] border font-bold text-xs transition-colors cursor-pointer ${
                  townBonuses.themeRunActive
                    ? 'bg-emerald-400 text-[#030907] border-emerald-200'
                    : 'bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-200 border-emerald-500/40'
                }`}>
                {townBonuses.themeRunActive ? 'ON' : 'OFF'}
              </button>
            </div>
          )}

          <div className="w-full space-y-1 text-xs">
            <div className="flex items-center justify-between gap-1">
              <span className="font-bold text-emerald-300 text-[11px]">
                // SQUAD ({activeSquadMonsters.length}/{maxKennelStartingSlots})
              </span>
              {townBonuses.activeOverclockTier > 0 && (
                <span className="text-amber-300 font-bold text-[10.5px]">
                  ⚡ OC T{townBonuses.activeOverclockTier}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {activeSquadMonsters.map((m, idx) => {
                const sp = getSpecies(m.speciesId);
                return (
                  <div
                    key={m.uid}
                    className={`px-1.5 py-0.5 rounded-[2px] border flex items-center gap-1 font-bold text-[10.5px] ${TYPE_BADGE_STYLES[sp.types[0]]}`}>
                    {idx === 0 && <span className="text-amber-300">★</span>}
                    <img
                      src={getMonsterSpriteSrc(sp.id, ASSETS_MANIFEST)}
                      alt={sp.name}
                      style={{imageRendering: 'auto'}}
                      className="w-4 h-4 object-contain"
                    />
                    <span>{sp.name}</span>
                  </div>
                );
              })}
            </div>

            {!isShortLandscape && (
              <div className="border-t border-emerald-500/20 pt-1.5 space-y-0.5 text-[11px]">
                <div className="text-emerald-200/80">
                  Stats +{townBonuses.statBonusPct}% · XP +
                  {townBonuses.xpBonusPct}% · CE +{townBonuses.ceBonusPct}% ·
                  Recruit +{townBonuses.recruitBonusPct}% · Relic{' '}
                  {townBonuses.baseRelicSpawnChancePct}%
                </div>
                <div className="text-cyan-300">
                  Bag:{' '}
                  {townBonuses.startingOrbs +
                    (townSave.kioskDiscountItem?.purchased &&
                    townSave.kioskDiscountItem.kind === 'orb'
                      ? 1
                      : 0) +
                    (townSave.pendingCrateOrbs ?? 0)}{' '}
                  Orb,{' '}
                  {townBonuses.startingChips +
                    (townSave.kioskDiscountItem?.purchased &&
                    townSave.kioskDiscountItem.kind === 'chip'
                      ? 1
                      : 0) +
                    (townSave.pendingCrateChips ?? 0)}{' '}
                  Chip
                  {townBonuses.echoRelayCePerFloor > 0
                    ? ` · Relay +${townBonuses.echoRelayCePerFloor} CE/F`
                    : ''}
                  {townBonuses.firewallTurretShieldPct > 0
                    ? ` · Shield +${townBonuses.firewallTurretShieldPct}%`
                    : ''}
                </div>
                {(townSave.preloadedRelicId || townSave.activePrototypeMod) && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {townSave.preloadedRelicId && (
                      <span
                        data-testid="portal-bootload-badge"
                        className="px-1.5 py-0.5 rounded-[2px] bg-[#0f2a52] border border-[#22d3ee] text-[#22d3ee] text-[10px] font-bold">
                        ◈ BOOT-LOAD: {townSave.preloadedRelicId}
                      </span>
                    )}
                    {townSave.activePrototypeMod && (
                      <span
                        data-testid="portal-prototype-badge"
                        className="px-1.5 py-0.5 rounded-[2px] bg-fuchsia-950/80 border border-[#e879f9] text-[#e879f9] text-[10px] font-bold">
                        ⚡ MOD:{' '}
                        {PROTOTYPE_MODS[townSave.activePrototypeMod].shortName}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {confirmPortalOverwrite && suspendedRun && (
            <div
              data-testid="portal-overwrite-confirm-banner"
              className="w-full rounded-[2px] bg-rose-950/90 border border-amber-400 p-2 flex flex-col gap-1.5 text-center">
              <p className="text-[11px] font-bold text-amber-200 leading-snug">
                Overwrite saved F{suspendedRun.floorNum}/
                {suspendedRun.targetDepth} delve?
              </p>
              <div className="w-full grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="portal-confirm-overwrite-launch"
                  onClick={() => onLaunchDelve(true)}
                  className="min-h-[34px] px-2 py-1 rounded-[2px] bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs transition-colors cursor-pointer">
                  OVERWRITE
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSetConfirmOverwrite(false);
                    gameAudio.playCrispClick();
                  }}
                  className="min-h-[34px] px-2 py-1 rounded-[2px] bg-[#030907] hover:bg-emerald-500/15 text-emerald-100 border border-emerald-500/40 font-bold text-xs transition-colors cursor-pointer">
                  CANCEL
                </button>
              </div>
            </div>
          )}

          <div
            className={`w-full grid ${
              isShortLandscape ? 'grid-cols-1 gap-1.5' : 'grid-cols-2 gap-2'
            } pt-1 border-t border-emerald-500/25`}>
            <button
              type="button"
              autoFocus={!suspendedRun}
              data-testid="enter-dungeon-button"
              onClick={() => {
                if (
                  suspendedRun &&
                  !confirmPortalOverwrite &&
                  !portalOverwritePreconfirmed
                ) {
                  gameAudio.playCrispClick();
                  onSetConfirmOverwrite(true);
                  return;
                }
                onLaunchDelve(true);
              }}
              className={`w-full ${
                isShortLandscape
                  ? 'min-h-[40px] py-1.5 text-xs'
                  : 'min-h-[48px] py-2 text-sm'
              } px-3 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer`}>
              <Play size={15} className="fill-[#030907] shrink-0" />
              <span className="truncate">
                {suspendedRun
                  ? `NEW (${townBonuses.selectedDelveDepth}F)`
                  : `LAUNCH (${townBonuses.selectedDelveDepth}F)`}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className={`w-full ${
                isShortLandscape
                  ? 'min-h-[36px] py-1 text-xs'
                  : 'min-h-[48px] py-2 text-sm'
              } px-3 bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-100 border border-emerald-500/45 rounded-[2px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer`}>
              <X size={15} />
              <span>CANCEL</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </MenuOverlay>
);

// ============================================================================
// COLLECTED RUN RELICS MODAL
// ============================================================================

export const RunRelicsModal: React.FC<{
  hud: HudSnapshot;
  townBonuses: TownBonuses;
  onInspectRelicInCodex: (codexRelicId: string | null) => void;
  onClose: () => void;
}> = ({hud, townBonuses, onInspectRelicInCodex, onClose}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Collected Run Relics"
    data-overlay-container=""
    data-playground-modal="true"
    data-testid="relics-modal"
    onClick={onClose}
    style={{
      paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
      paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
      paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
      paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
    }}
    className="fixed inset-0 z-50 bg-[#050912]/92 flex items-center justify-center p-1.5 sm:p-3 touch-auto">
    <div
      onClick={(e) => e.stopPropagation()}
      className="crt-frame w-full max-w-3xl h-[calc(100dvh-12px)] sm:h-[min(88dvh,680px)] min-h-0 overflow-hidden flex flex-col bg-[#050912] border border-[#22d3ee]/75 rounded-[2px]">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#22d3ee]/35 bg-[#0f2a52]">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={ASSETS_MANIFEST.cyber_chest}
            alt="Relics"
            style={{imageRendering: 'auto'}}
            className="w-7 h-6 object-contain shrink-0"
          />
          <div className="min-w-0">
            <h2 className="crt-display text-lg sm:text-xl font-bold text-[#22d3ee] leading-tight">
              // RUN_RELICS ({getTotalRelicCount(hud.runItems)})
            </h2>
            <p className="text-[11px] text-slate-200/80">
              Active roguelite shards — tap any relic to inspect its lore
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="relics-open-codex-button"
            data-tutorial-id="relics-open-codex"
            onClick={() => onInspectRelicInCodex(null)}
            className="min-h-[38px] px-2.5 py-1 bg-[#050912] hover:bg-[#e879f9] text-[#e879f9] hover:text-[#050912] border border-[#e879f9]/75 rounded-[2px] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap">
            <span>VIEW IN CODEX</span>
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => {
              onClose();
              gameAudio.playCrispClick();
            }}
            className="min-h-[38px] px-3 py-1 bg-[#22d3ee] hover:bg-cyan-300 text-[#050912] rounded-[2px] font-bold text-xs flex items-center gap-1 cursor-pointer">
            <X size={14} />
            <span>[CLOSE]</span>
          </button>
        </div>
      </div>

      <div
        data-testid="relic-signal-badge"
        data-tutorial-id="relics-modal-panel"
        className="w-full bg-[#0a162c] border-b border-[#22d3ee]/25 px-4 py-2 flex flex-wrap items-center justify-between gap-1.5 text-xs font-bold">
        <span className="text-[#22d3ee]">
          RELIC SIGNAL:{' '}
          <span className="text-yellow-400">
            {hud.nextFloorRelicChancePct}%
          </span>
        </span>
        <span className="text-slate-300 text-[11px]">
          Base {townBonuses.baseRelicSpawnChancePct}%
          {hud.floorsWithoutRelic > 0
            ? ` + ${hud.floorsWithoutRelic * Math.round(DRY_FLOOR_RELIC_ESCALATION * 100)}% (${hud.floorsWithoutRelic} dry)`
            : ' (0 dry)'}
        </span>
      </div>

      {hud.runItems.length === 0 ? (
        <div className="w-full p-6 text-center space-y-2">
          <div className="text-sm font-bold text-[#22d3ee]">
            &gt; NO RELICS DETECTED
          </div>
          <p className="text-xs text-slate-300">
            Explore non-starting rooms for Cyber Data Chests or defeat staged
            Mini-Bosses.
          </p>
        </div>
      ) : (
        <div className="w-full flex-1 min-h-0 overflow-y-auto touch-auto grid grid-cols-1 min-[520px]:grid-cols-2 divide-y divide-[#22d3ee]/20">
          {[...hud.runItems]
            .sort((a, b) => {
              const order = {LEGENDARY: 0, RARE: 1, UNCOMMON: 2, COMMON: 3};
              return (
                order[getItem(a.itemId).rarity] -
                order[getItem(b.itemId).rarity]
              );
            })
            .map((stack) => {
              const it = getItem(stack.itemId);
              const st = RARITY_STYLES[it.rarity];
              const codexId = normalizeRelicCodexId(it.id);
              const loreMeta = getRelicLoreMeta(codexId);
              const tierColor = loreMeta
                ? RELIC_TIER_COLORS[loreMeta.tier]
                : null;
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => onInspectRelicInCodex(codexId)}
                  className="w-full min-[560px]:border-r border-[#22d3ee]/20 p-3 text-left flex items-start justify-between gap-2 hover:bg-[#0f2a52]/75 transition-colors cursor-pointer">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-1 py-0 rounded-[2px] border text-[11px] font-bold ${
                          tierColor
                            ? `${tierColor.border} ${tierColor.bg} ${tierColor.text}`
                            : st.badgeClass
                        }`}>
                        {tierColor ? tierColor.label.toUpperCase() : st.label}
                      </span>
                      <span className="text-[11px] font-bold text-[#22d3ee]">
                        {codexId}
                      </span>
                      {hud.bootLoadRelicId &&
                        normalizeRelicCodexId(hud.bootLoadRelicId) ===
                          codexId && (
                          <span
                            data-testid="inrun-bootload-badge"
                            className="px-1 py-0 rounded-[2px] bg-[#0f2a52] border border-[#22d3ee] text-[#22d3ee] text-[10px] font-bold">
                            [BOOT-LOAD]
                          </span>
                        )}
                      <span
                        className={`text-xs font-bold ${
                          tierColor ? tierColor.text : st.titleColor
                        }`}>
                        {it.name}
                      </span>
                    </div>
                    <div className="text-xs text-slate-100/90 leading-snug">
                      {it.description}
                    </div>
                    {loreMeta && (
                      <div className="text-[11px] text-[#e879f9]/90 font-semibold truncate">
                        Origin: {loreMeta.kernelOrigin} · [INSPECT LORE →]
                      </div>
                    )}
                  </div>
                  <span className="shrink-0 text-yellow-400 text-xs font-bold">
                    ×{stack.stacks}
                  </span>
                </button>
              );
            })}
        </div>
      )}
    </div>
  </div>
);

// ============================================================================
// DUNGEON BAG MODAL
// ============================================================================

export const DungeonBagModal: React.FC<{
  hud: HudSnapshot;
  onConsumeItem: (kind: 'ORB' | 'CHIP') => void;
  onClose: () => void;
}> = ({hud, onConsumeItem, onClose}) => (
  <MenuOverlay tone="neutral" zIndex={50}>
    <div className="crt-frame w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col bg-[#030907] border border-emerald-400/75 rounded-[2px]">
      <div className="w-full flex items-center justify-between gap-2 px-4 py-2.5 border-b border-emerald-500/30 bg-[#050e0b]">
        <h2 className="crt-display text-lg sm:text-xl font-bold text-emerald-300 flex items-center gap-2">
          <Package size={18} />
          <span>// DUNGEON_BAG</span>
        </h2>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="shrink-0 min-h-[38px] px-3 py-1 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-xs flex items-center gap-1 cursor-pointer">
          <X size={14} />
          <span>[CLOSE]</span>
        </button>
      </div>

      <div className="w-full divide-y divide-emerald-500/20">
        <button
          type="button"
          disabled={hud.bag.healingOrbs <= 0}
          onClick={() => onConsumeItem('ORB')}
          className={`w-full min-h-[54px] px-4 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
            hud.bag.healingOrbs > 0
              ? 'hover:bg-emerald-500/15 text-emerald-100 cursor-pointer'
              : 'text-emerald-200/35 cursor-not-allowed'
          }`}>
          <div>
            <div className="text-sm font-bold flex items-center gap-1.5">
              <Heart size={15} className="text-emerald-300" />
              <span>Healing Orb</span>
            </div>
            <div className="text-xs text-emerald-300/80">
              Restores 60% Max HP to active monster
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-300">
            ×{hud.bag.healingOrbs}
          </span>
        </button>

        <button
          type="button"
          disabled={hud.bag.attackChips <= 0}
          onClick={() => onConsumeItem('CHIP')}
          className={`w-full min-h-[54px] px-4 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
            hud.bag.attackChips > 0
              ? 'hover:bg-amber-500/15 text-amber-100 cursor-pointer'
              : 'text-emerald-200/35 cursor-not-allowed'
          }`}>
          <div>
            <div className="text-sm font-bold flex items-center gap-1.5">
              <Zap size={15} className="text-amber-300" />
              <span>Attack Boost Chip</span>
            </div>
            <div className="text-xs text-amber-300/80">
              +{hud.bag.chipAtkBonusPct}% ATK for 5 turns
            </div>
          </div>
          <span className="text-xs font-bold text-amber-300">
            ×{hud.bag.attackChips}
          </span>
        </button>
      </div>
    </div>
  </MenuOverlay>
);

// ============================================================================
// PAUSE / SYSTEM MENU OVERLAY
// ============================================================================

export interface PauseMenuModalProps {
  viewMode: ViewMode;
  isShortLandscape: boolean;
  hud: HudSnapshot;
  saveDelveFeedback: string | null;
  sfxMuted: boolean;
  musicMuted: boolean;
  assistOn: boolean;
  onResume: () => void;
  onSetAllAlliesBehavior: (beh: AllyBehavior) => void;
  onSaveAndExitToTitle: () => void;
  onSaveDelveManual: () => void;
  onReplayTutorial: (phase: TutorialPhase) => void;
  onOpenCodex: () => void;
  onOpenControls: () => void;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onToggleAssist: () => void;
  onOpenGuide: (source: 'MENU' | 'TOWN') => void;
  onOpenAbandonConfirm: () => void;
  onOpenSaveData: () => void;
  onReturnToTitle: () => void;
  onOpenResetConfirm: () => void;
}

export const PauseMenuModal: React.FC<PauseMenuModalProps> = ({
  viewMode,
  isShortLandscape,
  hud,
  saveDelveFeedback,
  sfxMuted,
  musicMuted,
  assistOn,
  onResume,
  onSetAllAlliesBehavior,
  onSaveAndExitToTitle,
  onSaveDelveManual,
  onReplayTutorial,
  onOpenCodex,
  onOpenControls,
  onToggleSfx,
  onToggleMusic,
  onToggleAssist,
  onOpenGuide,
  onOpenAbandonConfirm,
  onOpenSaveData,
  onReturnToTitle,
  onOpenResetConfirm,
}) => (
  <MenuOverlay tone="neutral" zIndex={40}>
    <div
      className={`crt-frame w-full ${
        isShortLandscape
          ? 'max-w-[min(96vw,580px)] p-2.5 gap-1.5'
          : 'max-w-[min(94vw,440px)] p-4 sm:p-5 gap-2.5 sm:gap-3'
      } max-h-[calc(100dvh-12px)] overflow-y-auto overflow-x-hidden flex flex-col items-center bg-[#030907] border border-emerald-400/75 rounded-[2px]`}>
      <h2 className="crt-display text-xl sm:text-2xl [@media(max-height:520px)]:text-base leading-tight font-bold text-emerald-300 text-center w-full pb-1 border-b border-emerald-500/25">
        {viewMode === 'TOWN' ? '// TOWN_MENU' : '// SYSTEM_MENU'}
      </h2>

      <button
        type="button"
        autoFocus
        onClick={onResume}
        className="w-full min-h-[48px] [@media(max-height:520px)]:min-h-[40px] px-4 py-2 [@media(max-height:520px)]:py-1.5 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-base [@media(max-height:520px)]:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer">
        <Play size={17} className="fill-[#030907]" />
        <span>RESUME</span>
      </button>

      {viewMode === 'DUNGEON' && saveDelveFeedback && (
        <div
          data-testid="menu-save-feedback-badge"
          className="w-full px-3 py-1 border-l-2 border-emerald-400 bg-emerald-950/60 text-emerald-200 text-xs font-bold text-center">
          {saveDelveFeedback}
        </div>
      )}

      {viewMode === 'DUNGEON' && hud.party.length > 1 && (
        <div className="w-full py-1.5 border-y border-emerald-500/25 flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300">
            <span>// ALLY_TACTICS</span>
            <span className="text-emerald-200/60">Per-ally: [P]</span>
          </div>
          <div className="grid grid-cols-3 border border-emerald-500/35 divide-x divide-emerald-500/35 rounded-[2px]">
            {ALLY_BEHAVIOR_ORDER.map((beh) => {
              const meta = ALLY_BEHAVIOR_META[beh];
              const followers = hud.party.filter(
                (_, pIdx) => pIdx !== hud.activeIndex,
              );
              const allMatch =
                followers.length > 0 &&
                followers.every((m) => (m.behavior ?? 'tactical') === beh);
              return (
                <button
                  key={beh}
                  type="button"
                  data-testid={`menu-ally-tactics-${beh}`}
                  onClick={() => onSetAllAlliesBehavior(beh)}
                  className={`min-h-[34px] px-1.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    allMatch
                      ? 'bg-emerald-400 text-[#030907]'
                      : 'bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-100'
                  }`}>
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div
        className={`w-full grid ${
          isShortLandscape ? 'grid-cols-3 gap-1.5' : 'grid-cols-2 gap-2'
        }`}>
        {viewMode === 'DUNGEON' ? (
          <>
            <button
              type="button"
              data-testid="menu-save-exit-title-button"
              onClick={onSaveAndExitToTitle}
              className={`${
                isShortLandscape
                  ? 'col-span-3 min-h-[42px] py-1.5 text-sm'
                  : 'col-span-2 min-h-[52px] py-2.5 text-sm sm:text-base'
              } px-4 bg-cyan-500/20 hover:bg-cyan-400 text-cyan-200 hover:text-[#030907] border-2 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.22)] rounded-[2px] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer`}>
              <Pause size={15} className="shrink-0" />
              <span className="truncate">SAVE &amp; EXIT</span>
            </button>

            <button
              type="button"
              data-testid="menu-save-delve-button"
              onClick={onSaveDelveManual}
              className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-2 py-1.5 bg-[#050e0b] hover:bg-emerald-400 hover:text-[#030907] text-emerald-300 border border-emerald-500/55 rounded-[2px] font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer">
              <Sparkles size={14} className="shrink-0" />
              <span className="truncate">Save Delve</span>
            </button>

            <button
              type="button"
              data-testid="menu-replay-tutorial-button"
              onClick={() => onReplayTutorial('dungeon')}
              className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-2 py-1.5 bg-[#050e0b] hover:bg-[#22d3ee] text-[#22d3ee] hover:text-[#050912] border border-[#22d3ee]/50 rounded-[2px] font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer">
              <Sparkles size={14} className="shrink-0" />
              <span className="truncate">Replay Tutorial</span>
            </button>

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                data-testid="menu-pngdex-button"
                onClick={onOpenCodex}
                className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-1 py-1.5 bg-[#050e0b] hover:bg-cyan-400 hover:text-[#030907] text-cyan-300 border border-cyan-500/55 rounded-[2px] font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer">
                <PixelBookIcon size={12} />
                <span className="truncate">Codex</span>
              </button>

              <button
                type="button"
                data-testid="menu-controls-button"
                onClick={onOpenControls}
                className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-1 py-1.5 bg-[#050e0b] hover:bg-cyan-400 hover:text-[#030907] text-cyan-200 border border-emerald-500/40 rounded-[2px] font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer">
                <Gamepad size={12} className="shrink-0" />
                <span>Ctrl</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={onToggleSfx}
                className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-1 py-1.5 bg-[#050e0b] hover:bg-emerald-500/20 text-emerald-200 border border-emerald-500/40 rounded-[2px] font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer">
                {sfxMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
                <span>SFX</span>
              </button>

              <button
                type="button"
                onClick={onToggleMusic}
                className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-1 py-1.5 bg-[#050e0b] hover:bg-emerald-500/20 text-cyan-200 border border-emerald-500/40 rounded-[2px] font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer">
                {musicMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
                <span>BGM</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                data-testid="menu-assist-toggle-button"
                onClick={onToggleAssist}
                className={`min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-1 py-1.5 rounded-[2px] font-bold text-[10.5px] flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap border ${
                  assistOn
                    ? 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border-cyan-400'
                    : 'bg-[#050e0b] hover:bg-emerald-500/20 text-emerald-200 border-emerald-500/40'
                }`}>
                <span>Assist: {assistOn ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenGuide('MENU')}
                className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-1 py-1.5 bg-[#050e0b] hover:bg-amber-500/20 text-amber-300 border border-amber-400/45 rounded-[2px] font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap">
                <span>Guide</span>
              </button>
            </div>

            <button
              type="button"
              data-testid="menu-abandon-delve-button"
              onClick={onOpenAbandonConfirm}
              className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-2 py-1.5 bg-[#12070b] hover:bg-rose-950 text-rose-300/85 hover:text-rose-100 border border-rose-500/45 hover:border-rose-400 rounded-[2px] font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer">
              <X size={13} className="shrink-0" />
              <span className="truncate">Abandon Delve</span>
            </button>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                data-testid="menu-pngdex-button"
                onClick={onOpenCodex}
                className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-1 py-1.5 bg-[#050e0b] hover:bg-cyan-400 hover:text-[#030907] text-cyan-300 border border-cyan-500/55 rounded-[2px] font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer">
                <PixelBookIcon size={12} />
                <span className="truncate">Codex</span>
              </button>

              <button
                type="button"
                data-testid="menu-controls-button"
                onClick={onOpenControls}
                className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-1 py-1.5 bg-[#050e0b] hover:bg-cyan-400 hover:text-[#030907] text-cyan-200 border border-cyan-500/45 rounded-[2px] font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer">
                <Gamepad size={12} className="shrink-0" />
                <span>Ctrl</span>
              </button>
            </div>

            <button
              type="button"
              data-testid="menu-replay-town-tutorial-button"
              onClick={() => onReplayTutorial('town')}
              className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-2 py-1.5 bg-[#0f2a52] hover:bg-[#22d3ee] text-[#22d3ee] hover:text-[#050912] border border-[#22d3ee]/70 rounded-[2px] font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer">
              <Sparkles size={14} className="shrink-0" />
              <span className="truncate">Town Tutorial</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenGuide('TOWN')}
              className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-2 py-1.5 bg-[#050e0b] hover:bg-amber-500/20 text-amber-300 border border-amber-400/45 rounded-[2px] font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer">
              <HelpCircle size={14} className="shrink-0" />
              <span className="truncate">How to Play</span>
            </button>

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={onToggleSfx}
                className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-1 py-1.5 bg-[#050e0b] hover:bg-emerald-500/20 text-emerald-200 border border-emerald-500/40 rounded-[2px] font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer">
                {sfxMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
                <span>SFX</span>
              </button>

              <button
                type="button"
                onClick={onToggleMusic}
                className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-1 py-1.5 bg-[#050e0b] hover:bg-emerald-500/20 text-cyan-200 border border-emerald-500/40 rounded-[2px] font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer">
                {musicMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
                <span>BGM</span>
              </button>
            </div>

            <button
              type="button"
              data-testid="menu-assist-toggle-button"
              onClick={onToggleAssist}
              className={`min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-2 py-1.5 rounded-[2px] font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer border ${
                assistOn
                  ? 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border-cyan-400'
                  : 'bg-[#050e0b] hover:bg-emerald-500/20 text-emerald-200 border-emerald-500/40'
              }`}>
              <Shield size={14} className="shrink-0" />
              <span className="truncate">
                Assist: {assistOn ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              data-testid="menu-save-data-button"
              onClick={onOpenSaveData}
              className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-2 py-1.5 bg-[#050e0b] hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/45 rounded-[2px] font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer">
              <Sparkles size={14} className="shrink-0" />
              <span className="truncate">Save Data</span>
            </button>

            <button
              type="button"
              data-testid="menu-title-screen-button"
              onClick={onReturnToTitle}
              className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-2 py-1.5 bg-[#050e0b] hover:bg-emerald-500/20 text-emerald-200 border border-emerald-500/45 rounded-[2px] font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer">
              <Home size={14} className="shrink-0" />
              <span className="truncate">Title Screen</span>
            </button>

            <button
              type="button"
              onClick={onOpenResetConfirm}
              className="min-h-[48px] [@media(max-height:520px)]:min-h-[38px] px-2 py-1.5 bg-[#050e0b] hover:bg-rose-950 text-rose-300 border border-rose-500/50 rounded-[2px] font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer">
              <RotateCw size={14} className="shrink-0" />
              <span className="truncate">Reset Save</span>
            </button>
          </>
        )}
      </div>
    </div>
  </MenuOverlay>
);

// ============================================================================
// EXPANDED TACTICAL FLOOR MAP MODAL
// ============================================================================

export const ExpandedFloorMapModal: React.FC<{
  floor: number;
  targetDepth: number;
  mapWidth: number;
  mapHeight: number;
  roomCount: number;
  expandedMapCanvasRef: React.RefObject<HTMLCanvasElement>;
  onClose: () => void;
}> = ({
  floor,
  targetDepth,
  mapWidth,
  mapHeight,
  roomCount,
  expandedMapCanvasRef,
  onClose,
}) => {
  const currentPcbTheme = getPcbTheme(floor, targetDepth);
  const currentPcbRangeLabel = getPcbFloorRangeLabel(floor, targetDepth);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Expanded Tactical Floor Map"
      data-overlay-container=""
      data-playground-modal="true"
      onClick={onClose}
      style={{
        paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed inset-0 z-50 bg-[#020605]/92 flex items-center justify-center p-1.5 sm:p-3 touch-auto">
      <div
        onClick={(e) => e.stopPropagation()}
        className="crt-frame w-[calc(100dvw-12px)] max-w-3xl h-[calc(100dvh-12px)] sm:h-[min(90dvh,660px)] min-h-0 overflow-hidden flex flex-col bg-[#030907] border border-emerald-400/75 rounded-[2px] p-2 sm:p-3 gap-1.5">
        <div className="w-full shrink-0 flex items-center justify-between gap-2 pb-1 border-b border-emerald-500/25">
          <div className="min-w-0">
            <h2 className="crt-display text-sm sm:text-xl font-bold text-emerald-300 leading-tight truncate">
              {floor === GOD_GAUNTLET_FLOOR
                ? '// F100/100 :: GOD_GAUNTLET'
                : floor >= targetDepth
                  ? `// F${floor}/${targetDepth} :: DELVE_FINALE`
                  : floor > 0 && floor % 5 === 0
                    ? `// F${floor}/${targetDepth} :: ${
                        floor >= 55
                          ? 'LEGEND_BOSS'
                          : floor >= 25
                            ? 'PSEUDO_BOSS'
                            : 'MINI_BOSS'
                      }`
                    : `// FLOOR_MAP :: F${floor}/${targetDepth}`}
            </h2>
            <p className="text-[10.5px] sm:text-xs text-emerald-200/70 [@media(max-height:520px)]:hidden">
              {currentPcbTheme.sectorName} ({currentPcbRangeLabel}) · {mapWidth}
              ×{mapHeight} · {roomCount} {roomCount === 1 ? 'Arena' : 'Rooms'}
            </p>
          </div>
          <button
            type="button"
            autoFocus
            data-testid="close-map-button"
            aria-label="Close Floor Map"
            onClick={() => {
              onClose();
              gameAudio.playCrispClick();
            }}
            className="shrink-0 min-h-[34px] px-2.5 py-1 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer">
            <X size={14} />
            <span>[CLOSE]</span>
          </button>
        </div>

        <div
          data-tutorial-id="expanded-map-canvas"
          className="w-full flex-1 min-h-0 flex items-center justify-center bg-[#07080f] rounded-[2px] border border-cyan-500/40 p-1 overflow-hidden">
          <canvas
            ref={expandedMapCanvasRef}
            width={640}
            height={480}
            style={{imageRendering: 'pixelated'}}
            className="max-w-full max-h-full w-auto h-auto rounded block"
          />
        </div>

        <div className="w-full shrink-0 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 px-2 py-1 rounded-[2px] bg-[#050e0b] border border-emerald-500/25 text-[10px] sm:text-xs font-bold text-slate-200">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 ring-2 ring-cyan-200/70 inline-block" />
            <span>You</span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-teal-200/70 inline-block" />
            <span>Ally</span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-400 border border-rose-900 inline-block" />
            <span>Wild PNGMon</span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-3 h-3 rounded-sm bg-rose-500 border-2 border-amber-300 inline-block" />
            <span>2x2 Boss</span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-sm bg-cyan-300 border border-white inline-block" />
            <span>Stairs</span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rotate-45 bg-amber-400 inline-block" />
            <span>Code Echo</span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
            <span>Heal Orb</span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 border border-cyan-300 inline-block" />
            <span>Chest</span>
          </span>
          {floor >= TRAP_START_FLOOR && (
            <span className="flex items-center gap-1.5 whitespace-nowrap text-amber-300">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-amber-950 inline-block" />
              <span>Tripped Trap</span>
            </span>
          )}
          <span className="flex items-center gap-1.5 whitespace-nowrap text-slate-400">
            <span
              className="w-2.5 h-2.5 rounded-sm border border-slate-400/60 inline-block"
              style={{backgroundColor: currentPcbTheme.minimapLit}}
            />
            <span>Lit</span>
            <span
              className="w-2.5 h-2.5 rounded-sm border border-slate-600/80 inline-block ml-0.5"
              style={{backgroundColor: currentPcbTheme.minimapSeen}}
            />
            <span>Seen</span>
          </span>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// CONFIRMATION, GUIDE & TUTORIAL LAUNCHER MODALS
// ============================================================================

export const AbandonDelveConfirmModal: React.FC<{
  floor: number;
  targetDepth: number;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({floor, targetDepth, onConfirm, onCancel}) => (
  <MenuOverlay tone="danger" zIndex={58}>
    <div
      data-testid="abandon-delve-confirm-modal"
      className="crt-frame crt-frame-crimson w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#030907] border border-rose-500 rounded-[2px] p-5 [@media(max-height:450px)]:p-3 gap-3">
      <h2 className="crt-display text-xl font-bold text-rose-400 text-center">
        // ABANDON_DELVE?
      </h2>
      <p className="text-xs text-emerald-100/85 text-center leading-relaxed">
        Abandoning Floor {floor}/{targetDepth} ends this run and erases your
        suspended delve save. Use{' '}
        <span className="text-amber-300 font-bold">Save &amp; Exit</span> to
        pause and resume later.
      </p>
      <div className="w-full grid grid-cols-2 gap-2">
        <button
          type="button"
          data-testid="confirm-abandon-delve-button"
          onClick={onConfirm}
          className="min-h-[48px] px-3 py-2 bg-rose-500 hover:bg-rose-400 text-white rounded-[2px] font-bold text-sm cursor-pointer">
          ABANDON
        </button>
        <button
          type="button"
          autoFocus
          onClick={onCancel}
          className="min-h-[48px] px-3 py-2 bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-100 border border-emerald-500/45 rounded-[2px] font-bold text-sm cursor-pointer">
          CANCEL
        </button>
      </div>
    </div>
  </MenuOverlay>
);

export const ResetSaveConfirmModal: React.FC<{
  onConfirm: () => void;
  onCancel: () => void;
}> = ({onConfirm, onCancel}) => (
  <MenuOverlay tone="danger" zIndex={55}>
    <div className="crt-frame crt-frame-crimson w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#030907] border border-rose-500 rounded-[2px] p-5 [@media(max-height:450px)]:p-3 gap-3">
      <h2 className="crt-display text-xl font-bold text-rose-400 text-center">
        // RESET_TOWN_SAVE?
      </h2>
      <p className="text-xs text-emerald-100/85 text-center">
        Erases all buildings, banked Code Echoes, and unlocked PNGMons in
        localStorage, letting you pick a new starter on your next delve.
      </p>
      <div className="w-full grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onConfirm}
          className="min-h-[48px] px-3 py-2 bg-rose-500 hover:bg-rose-400 text-white rounded-[2px] font-bold text-sm cursor-pointer">
          CONFIRM RESET
        </button>
        <button
          type="button"
          autoFocus
          onClick={onCancel}
          className="min-h-[48px] px-3 py-2 bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-100 border border-emerald-500/45 rounded-[2px] font-bold text-sm cursor-pointer">
          CANCEL
        </button>
      </div>
    </div>
  </MenuOverlay>
);

export const HowToPlayModal: React.FC<{
  isMobile: boolean;
  onLaunchTutorial: () => void;
  onClose: () => void;
}> = ({isMobile, onLaunchTutorial, onClose}) => (
  <MenuOverlay tone="neutral" zIndex={55}>
    <div className="crt-frame crt-frame-amber w-full max-w-[min(92vw,448px)] max-h-[calc(100dvh-16px)] overflow-y-auto overflow-x-hidden flex flex-col bg-[#030907] border border-amber-400/80 rounded-[2px]">
      <div className="px-4 py-2.5 border-b border-emerald-500/30 bg-[#050e0b]">
        <h2 className="crt-display text-base sm:text-xl [@media(max-height:450px)]:text-sm leading-tight font-bold text-amber-300">
          // PNGMON ROGUE DUNGEON :: HOW TO PLAY
        </h2>
      </div>

      <div className="w-full divide-y divide-emerald-500/20 text-xs text-emerald-100/90">
        <div className="px-4 py-2 space-y-0.5">
          <div className="font-bold text-cyan-300">
            1. MOVE, WAIT &amp; TARGET
          </div>
          <p className="leading-snug">
            {isMobile
              ? 'Move with D-Pad, swipe, or tile tap (center WAIT passes turns). Skills hit in 8 directions within clear LOS; pinch to zoom.'
              : 'Move with WASD/Arrows or click tiles (Space waits). Keys 1–5 cast skills in clear LOS, F cycles targets, N opens Map, T opens Type Chart.'}
          </p>
        </div>

        <div className="px-4 py-2 space-y-0.5">
          <div className="font-bold text-amber-300">
            2. PARTY, LEVEL-UPS &amp; ★ STARTER
          </div>
          <p className="leading-snug">
            Every 2 levels pick UPGRADE (3 affixes) or SKILL (learn/swap S2–5).
            Swap POV with Tab, edit tactics/skills in P, and guard your ★
            Starter.
          </p>
        </div>

        <div className="px-4 py-2 space-y-0.5">
          <div className="font-bold text-emerald-300">
            3. CYBER CITY &amp; 20–100F DELVES
          </div>
          <p className="leading-snug">
            Spend Code Echoes (CE) in Cyber City on Monster Kennel (swap Starter
            &amp; slots) and Depth Resonator (unlock 50F–100F). Read full world
            lore in Codex → LORE.
          </p>
        </div>
      </div>

      <div className="p-3.5 border-t border-emerald-500/25 bg-[#050e0b] grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          data-testid="howtoplay-launch-tutorial-btn"
          onClick={onLaunchTutorial}
          className="w-full min-h-[48px] px-3 py-2 bg-[#22d3ee] hover:bg-cyan-300 text-[#050912] rounded-[2px] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
          <Sparkles size={15} />
          <span>LAUNCH GUIDED TUTORIAL</span>
        </button>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="w-full min-h-[48px] px-4 py-2 bg-amber-400 hover:bg-amber-300 text-[#030907] rounded-[2px] font-bold text-sm sm:text-base flex items-center justify-center transition-colors cursor-pointer">
          [CLOSE MANUAL]
        </button>
      </div>
    </div>
  </MenuOverlay>
);

export const TutorialLauncherModal: React.FC<{
  onLaunch: (phase: TutorialPhase, autoTour: boolean) => void;
  onClose: () => void;
}> = ({onLaunch, onClose}) => (
  <MenuOverlay tone="neutral" zIndex={58}>
    <div
      data-testid="tutorial-launcher-modal"
      className="crt-frame crt-frame-cyan w-full max-w-[min(92vw,420px)] max-h-[calc(100dvh-16px)] overflow-y-auto overflow-x-hidden flex flex-col bg-[#050912] border-2 border-[#22d3ee] rounded-[2px] p-4 [@media(max-height:450px)]:p-3 gap-2.5 [@media(max-height:450px)]:gap-1.5">
      <div className="w-full flex items-center justify-between gap-2 pb-1.5 border-b border-[#22d3ee]/35">
        <div className="min-w-0">
          <div className="text-[10px] font-bold text-[#e879f9] tracking-wider">
            AETHAL-PRIME // QUICK GUIDE
          </div>
          <h2 className="crt-display text-base sm:text-xl [@media(max-height:450px)]:text-base font-bold text-[#22d3ee] leading-tight">
            5-STEP TUTORIAL
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 min-h-[36px] px-2.5 py-1 bg-[#0f2a52] hover:bg-[#22d3ee] text-[#22d3ee] hover:text-[#050912] border border-[#22d3ee]/60 rounded-[2px] font-bold text-xs flex items-center gap-1 cursor-pointer">
          <X size={13} />
          <span>CLOSE</span>
        </button>
      </div>

      <p className="[@media(max-height:450px)]:hidden text-xs text-slate-200/90 leading-snug">
        5 interactive steps: 13-Type Chart, Hands-On Combat, Heal &amp; Skills
        (P), Clickable Level-Up Demo, Cyber City &amp; Kennel, and Ready to
        Delve.
      </p>

      <div className="w-full grid grid-cols-2 gap-2">
        <button
          type="button"
          autoFocus
          data-testid="tutorial-launch-dungeon-interactive"
          onClick={() => onLaunch('dungeon', false)}
          className="min-h-[48px] px-3 py-2 bg-[#22d3ee] hover:bg-cyan-300 text-[#050912] rounded-[2px] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
          <Play size={14} className="fill-[#050912]" />
          <span>SELF-PACED</span>
        </button>
        <button
          type="button"
          data-testid="tutorial-launch-dungeon-autotour"
          onClick={() => onLaunch('dungeon', true)}
          className="min-h-[48px] px-3 py-2 bg-[#e879f9] hover:bg-fuchsia-300 text-[#050912] rounded-[2px] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
          <Sparkles size={14} />
          <span>▶ AUTO-TOUR</span>
        </button>
      </div>
    </div>
  </MenuOverlay>
);

// ============================================================================
// RUN SUMMARY MODAL (GAME OVER & VICTORY)
// ============================================================================

export const RunSummaryModal: React.FC<{
  outcome: 'GAME_OVER' | 'VICTORY';
  score: number;
  hud: HudSnapshot;
  townSave: TownSaveState;
  townBonuses: TownBonuses;
  lastRunSummary: RunSummaryData | null;
  onEnterTownHub: () => void;
  onPrimaryRetry: () => void;
}> = ({
  outcome,
  score,
  hud,
  townSave,
  townBonuses,
  lastRunSummary,
  onEnterTownHub,
  onPrimaryRetry,
}) => {
  const isVictory = outcome === 'VICTORY';

  return (
    <MenuOverlay tone={isVictory ? 'victory' : 'danger'} zIndex={40}>
      <div
        className={`crt-frame ${
          isVictory ? '' : 'crt-frame-crimson'
        } w-full max-w-[min(96vw,540px)] max-h-[calc(100dvh-12px)] overflow-y-auto overflow-x-hidden flex flex-col items-center bg-[#030907] border ${
          isVictory ? 'border-emerald-400' : 'border-rose-500'
        } rounded-[2px] p-4 sm:p-5 [@media(max-height:520px)]:p-2.5 gap-2.5 [@media(max-height:520px)]:gap-1.5`}>
        {isVictory ? (
          <div className="w-full flex items-center justify-center gap-2 text-amber-300 pb-1 border-b border-emerald-500/30">
            <Trophy size={22} />
            <h1 className="crt-display text-xl sm:text-3xl [@media(max-height:520px)]:text-lg leading-tight font-bold text-emerald-300 text-center">
              {hud.targetDepth === GOD_GAUNTLET_FLOOR
                ? '// GOD_GAUNTLET_CLEARED'
                : `// DELVE_CLEARED (${hud.targetDepth}F)`}
            </h1>
          </div>
        ) : (
          <h1 className="crt-display text-2xl sm:text-3xl [@media(max-height:520px)]:text-lg leading-tight font-bold text-rose-400 text-center w-full pb-1 border-b border-rose-500/35">
            {hud.starterFallenName ? '// RUN_TERMINATED' : '// PARTY_OFFLINE'}
          </h1>
        )}

        {!isVictory && hud.starterFallenName && (
          <div
            data-testid="starter-fallen-banner"
            className="w-full px-3 py-1.5 border-l-2 border-amber-400 bg-rose-950/60 text-center text-xs sm:text-sm font-bold text-amber-200">
            ★ {hud.starterFallenName} fell in battle — run ended!
          </div>
        )}

        {isVictory && hud.targetDepth < GOD_GAUNTLET_FLOOR && (
          <div
            data-testid="victory-f100-hint"
            className="w-full border-l-2 border-amber-400 bg-[#050e0b] px-3 py-1.5 text-center text-xs font-bold text-amber-200 leading-snug">
            ★ Upgrade Depth Resonator (Lv.5) to delve to Floor 100 and challenge
            Aethel-Prime, Calamity-Core &amp; Omega-Frame!
          </div>
        )}

        {townBonuses.activeOverclockTier > 0 && (
          <div
            data-testid={
              isVictory ? 'victory-overclock-badge' : 'run-summary-overclock-badge'
            }
            className="text-amber-300 text-xs font-bold">
            {isVictory
              ? `⚡ CONQUERED AT OC T${townBonuses.activeOverclockTier} (+${townBonuses.overclockEnemyStatPct}% Foes · +${townBonuses.overclockCeBonusPct}% CE)`
              : `⚡ OC T${townBonuses.activeOverclockTier} (+${townBonuses.overclockEnemyStatPct}% Foes · +${townBonuses.overclockXpBonusPct}% XP · +${townBonuses.overclockCeBonusPct}% CE)`}
          </div>
        )}

        {hud.activeThemeTypes.length > 0 && (
          <div
            data-testid={
              isVictory ? 'victory-theme-badge' : 'run-summary-theme-badge'
            }
            className="text-cyan-300 text-xs font-bold">
            THEME RUN: {hud.activeThemeTypes.join('·')}
          </div>
        )}

        <div className="w-full grid grid-cols-2 gap-2 text-xs py-2 border-y border-emerald-500/25">
          <div className="text-emerald-200/70">
            FLOORS:{' '}
            <span className="text-emerald-50 font-bold">
              {hud.stats.floorsCleared}/{hud.targetDepth}
            </span>
          </div>
          <div className="text-emerald-200/70">
            CE BANKED:{' '}
            <span className="text-amber-300 font-bold">
              +{lastRunSummary?.echoesEarned ?? score} (
              {lastRunSummary?.bankedTotal ?? townSave.bankedCodeEchoes})
            </span>
          </div>
          <div className="text-emerald-200/70">
            DEFEATED:{' '}
            <span className="text-cyan-300 font-bold">
              {hud.stats.foesDefeated}
            </span>
          </div>
          <div className="text-emerald-200/70">
            NEW UNLOCKS:{' '}
            <span className="text-emerald-300 font-bold">
              {lastRunSummary?.newlyUnlocked.length ?? hud.stats.recruitedCount}
            </span>
          </div>
          {(lastRunSummary?.dividendEarned ?? 0) > 0 && (
            <div className="col-span-2 pt-1.5 border-t border-emerald-500/20 text-amber-300 font-bold text-center">
              ★ Town Dividend Ready: +{lastRunSummary!.dividendEarned} CE in
              Town Hub!
            </div>
          )}
        </div>

        {hud.runItems.length > 0 && (
          <div className="[@media(max-height:450px)]:hidden w-full flex flex-col items-center gap-1">
            <div className="text-[10px] font-bold text-amber-300 tracking-wide">
              RELICS COLLECTED ({getTotalRelicCount(hud.runItems)})
            </div>
            <div className="w-full flex flex-wrap justify-center gap-1 max-h-20 overflow-y-auto">
              {hud.runItems.map((stack) => {
                const it = getItem(stack.itemId);
                const st = RARITY_STYLES[it.rarity];
                return (
                  <span
                    key={it.id}
                    className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${st.badgeClass}`}>
                    {it.id} {it.name}
                    {stack.stacks > 1 ? ` x${stack.stacks}` : ''}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {lastRunSummary && lastRunSummary.newlyUnlocked.length > 0 && (
          <div className="[@media(max-height:450px)]:hidden w-full flex flex-col items-center gap-1">
            <div className="text-[10px] font-bold text-emerald-300 tracking-wide">
              NEW KENNEL UNLOCKS
            </div>
            <div className="w-full flex flex-wrap justify-center gap-1.5">
              {lastRunSummary.newlyUnlocked.map((m) => {
                const sp = getSpecies(m.speciesId);
                return (
                  <span
                    key={m.speciesId}
                    className={`px-2 py-1 rounded border text-[11px] font-bold flex items-center gap-1 ${TYPE_BADGE_STYLES[sp.types[0]]}`}>
                    <img
                      src={getMonsterSpriteSrc(sp.id, ASSETS_MANIFEST)}
                      alt={sp.name}
                      style={{imageRendering: 'auto'}}
                      className="w-6 h-6 object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
                    />
                    <span>
                      {sp.name} (S{sp.stage})
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {lastRunSummary && lastRunSummary.encounteredGods.length > 0 && (
          <div className="[@media(max-height:450px)]:hidden w-full flex flex-col items-center gap-1">
            <div
              className={`text-[10px] font-bold tracking-wide ${
                isVictory ? 'text-amber-300' : 'text-rose-300'
              }`}>
              GOD BOSSES ENCOUNTERED (CODEX LOGGED · UNTAMEABLE)
            </div>
            <div className="w-full flex flex-wrap justify-center gap-1.5">
              {lastRunSummary.encounteredGods.map((godId) => {
                const sp = getSpecies(godId);
                return (
                  <span
                    key={godId}
                    className="px-2 py-1 rounded border border-rose-400/75 bg-rose-950/60 text-rose-200 text-[11px] font-bold flex items-center gap-1">
                    <img
                      src={getMonsterSpriteSrc(sp.id, ASSETS_MANIFEST)}
                      alt={sp.name}
                      style={{imageRendering: 'auto'}}
                      className="w-6 h-6 object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
                    />
                    <span>
                      #{sp.id} {sp.name}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="w-full grid grid-cols-2 gap-2">
          <button
            type="button"
            autoFocus
            data-testid="enter-town-button"
            onClick={onEnterTownHub}
            className="w-full min-h-[46px] [@media(max-height:520px)]:min-h-[40px] px-3 py-2 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-sm sm:text-base flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
            <Home size={17} />
            <span>ENTER TOWN</span>
          </button>
          <button
            type="button"
            data-testid="start-button"
            onClick={onPrimaryRetry}
            className={`w-full min-h-[46px] [@media(max-height:520px)]:min-h-[40px] px-3 py-2 rounded-[2px] font-bold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              isVictory
                ? 'bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-200 border border-emerald-500/50'
                : 'bg-rose-500 hover:bg-rose-400 text-white'
            }`}>
            <RotateCw size={15} />
            <span>{isVictory ? 'PLAY AGAIN' : 'QUICK RETRY'}</span>
          </button>
        </div>
      </div>
    </MenuOverlay>
  );
};
