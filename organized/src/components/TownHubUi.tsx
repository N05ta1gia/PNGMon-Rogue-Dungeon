// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Scene: `TownHubUI` (`CanvasLayer`).
 * Contains memoized Town Hub cards/rows, bottom 16×12 City Builder Dock,
 * Building Inspector (all 15 buildings + Worker Staffing), City Telemetry Modal,
 * Monster Kennel Modal, and Move Compiler 5-Slot Loadout Modal.
 */
import {Heart, RotateCw, Sparkles, Trophy, X, Zap} from 'lucide-react';
import React, {useMemo} from 'react';
import {
  ALL_MONSTER_TYPES,
  BASE_RELIC_SPAWN_CHANCE,
  computeMonsterStats,
  DRY_FLOOR_RELIC_ESCALATION,
  ElementType,
  getSpecies,
  RarityCategory,
  RECRUITABLE_SPECIES_COUNT,
  STARTER_SPECIES_ID,
} from '../../gameData';
import {
  getLearnableMovesForSlot,
  getMove,
  getMoveCategoryColor,
  getMoveCategoryLabel,
  getMoveTypeDisplayCode,
  getMoveUpgrade,
  isHealMove,
  isMoveOffensive,
  isMoveUpgradeable,
} from '../../movesData';
import {CodexTab} from '../../PngDexModal';
import {
  BUILDING_DEFS,
  BUILDING_ORDER,
  BuildingType,
  DECOR_DEFS,
  DECOR_ORDER,
  DecorTileType,
  getBuildingUpgradeCost,
  getBuildingWorkerStats,
  getCustomMoveSlotsForSpecies,
  getEligibleBenchWorkers,
  MAX_BUILDING_LEVEL,
  PlacedBuilding,
  ROAD_DEFS,
  ROAD_ORDER,
  RoadTileType,
  SavedMonster,
  THEME_RUN_PRESETS,
  TOTAL_TOWN_BUILDINGS,
  TOTAL_TOWN_SYNERGIES,
  TownBonuses,
  TownBuilderTab,
  TownMetrics,
  TownSaveState,
} from '../../townData';
import {gameAudio, MenuOverlay} from '../../utils/helper';
import {
  ALL_TYPE_BADGE_STYLES,
  ASSETS_MANIFEST,
  TYPE_BADGE_STYLES,
} from '../game/dungeonTypes';
import {
  ActiveInputMode,
  ControlConfig,
  formatGamepadButton,
} from '../game/inputConfig';
import {getMonsterSpriteSrc} from '../game/proceduralMonsterSprites';
import {getSkillEffectiveRange, MAX_SKILL_RANGE} from '../game/skillAffixes';
import {DepthSelectorPanel} from './DepthSelectorPanel';

export const KennelRosterRow = React.memo(function KennelRosterRow({
  speciesId,
  squadSlotIdx,
  nextSlotNumber,
  maxKennelStartingSlots,
  canAddMore,
  dojoLevel,
  spriteSrc,
  onToggle,
}: {
  speciesId: number;
  squadSlotIdx: number;
  nextSlotNumber: number;
  maxKennelStartingSlots: number;
  canAddMore: boolean;
  dojoLevel: number;
  spriteSrc: string;
  onToggle: (id: number) => void;
}) {
  const sp = getSpecies(speciesId);
  const inSquad = squadSlotIdx >= 0;
  const stats = useMemo(
    () => computeMonsterStats(speciesId, 1, dojoLevel),
    [speciesId, dojoLevel],
  );
  const isLegend = sp.rarityCategory === 'Legend';
  const isPseudo = sp.rarityCategory === 'Pseudo';

  const btnLabel = inSquad
    ? squadSlotIdx === 0 && maxKennelStartingSlots === 1
      ? '★ STARTER'
      : 'IN SQUAD'
    : maxKennelStartingSlots === 1
      ? 'SET STARTER'
      : canAddMore
        ? `+ SLOT ${nextSlotNumber}`
        : 'SLOTS FULL';

  return (
    <div
      className={`w-full px-3.5 py-2 flex items-center justify-between gap-2 transition-colors ${
        inSquad
          ? 'bg-emerald-500/15 border-l-2 border-emerald-400'
          : 'hover:bg-emerald-500/10'
      }`}>
      <div className="flex items-center gap-2.5 min-w-0">
        <img
          src={spriteSrc}
          loading="lazy"
          decoding="async"
          alt={sp.name}
          style={{imageRendering: 'auto'}}
          className="w-10 h-10 object-contain shrink-0"
        />
        <div className="min-w-0">
          <div className="text-xs font-bold text-emerald-50 flex flex-wrap items-center gap-1.5">
            <span className="truncate">{sp.name}</span>
            {sp.types.map((t) => (
              <span
                key={t}
                className={`px-1 rounded-[2px] border text-[11px] leading-tight ${TYPE_BADGE_STYLES[t]}`}>
                {t}
              </span>
            ))}
            {isLegend ? (
              <span className="text-amber-300 text-[11px]">[LGND]</span>
            ) : isPseudo ? (
              <span className="text-cyan-300 text-[11px]">[PSDO]</span>
            ) : (
              <span className="text-emerald-300/75 text-[11px]">
                S{sp.stage}
              </span>
            )}
            <span className="text-cyan-300 text-[11px]">BST {stats.bst}</span>
          </div>
          <div className="text-[11px] text-emerald-200/75 flex flex-wrap gap-x-2 leading-tight mt-0.5">
            <span className="text-emerald-300">HP {stats.hpStat}</span>
            <span className="text-orange-300">STR {stats.str}</span>
            <span className="text-blue-300">DEF {stats.def}</span>
            <span className="text-cyan-300">INT {stats.int}</span>
            <span className="text-indigo-300">WIL {stats.wil}</span>
            <span className="text-yellow-300">SPD {stats.spd}</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        data-testid={`kennel-roster-action-${speciesId}`}
        onClick={() => onToggle(speciesId)}
        className={`shrink-0 min-h-[36px] px-2.5 py-1 rounded-[2px] font-bold text-[11px] whitespace-nowrap transition-colors cursor-pointer ${
          inSquad
            ? 'bg-emerald-500/20 hover:bg-rose-950 text-emerald-200 hover:text-rose-200 border border-emerald-400/70'
            : maxKennelStartingSlots === 1 || canAddMore
              ? 'bg-emerald-400 hover:bg-emerald-300 text-[#030907]'
              : 'bg-[#050e0b] text-emerald-200/45 border border-emerald-500/25'
        }`}>
        {btnLabel}
      </button>
    </div>
  );
});

export const TownStructCard = React.memo(function TownStructCard({
  type,
  placedLevel,
  isLinked,
  isPlacing,
  isSelected,
  nextCost,
  canAfford,
  spriteSrc,
  onSelect,
}: {
  type: BuildingType;
  placedLevel: number;
  isLinked: boolean;
  isPlacing: boolean;
  isSelected: boolean;
  nextCost: number | null;
  canAfford: boolean;
  spriteSrc: string;
  onSelect: (t: BuildingType) => void;
}) {
  const def = BUILDING_DEFS[type];
  const placed = placedLevel > 0;
  const fpLabel = `${def.width}×${def.height}`;

  return (
    <button
      type="button"
      data-testid={`town-struct-${type}`}
      data-tutorial-id={type === 'monster_kennel' ? 'town-kennel' : undefined}
      title={`${def.name} (${fpLabel})${placed ? ` · Lv.${placedLevel}${isLinked ? ' · Linked +10%' : ' · Unlinked'}` : ` · Build ${nextCost} CE`}`}
      onClick={() => onSelect(type)}
      className={`min-w-0 w-full min-h-[36px] [@media(max-height:450px)]:min-h-[26px] px-1 sm:px-1.5 py-0.5 rounded-[2px] border text-center sm:text-left transition-colors flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-0.5 sm:gap-1 overflow-hidden cursor-pointer ${
        isPlacing
          ? 'bg-[#22d3ee] text-[#050912] border-cyan-200'
          : isSelected
            ? 'bg-[#0f2a52] border-amber-400 text-white'
            : placed
              ? 'bg-[#050912] hover:bg-[#0f2a52]/80 border-[#22d3ee]/50 text-slate-100'
              : canAfford
                ? 'bg-[#050912] hover:bg-[#0f2a52]/70 border-[#22d3ee]/35 text-cyan-100'
                : 'bg-[#050912] border-slate-800 text-slate-500'
      }`}>
      <img
        src={spriteSrc}
        loading="lazy"
        decoding="async"
        alt={def.name}
        style={{imageRendering: 'auto'}}
        className="w-5 h-5 xl:w-6 xl:h-6 [@media(max-height:450px)]:w-4 [@media(max-height:450px)]:h-4 object-contain shrink-0"
      />
      <div className="min-w-0 flex-1 flex flex-col justify-center leading-tight">
        <div className="flex items-center justify-center sm:justify-between gap-0.5 text-[9.5px] xl:text-[10.5px] font-bold truncate">
          <span className="truncate">{def.shortName}</span>
          <span
            className={`hidden sm:inline text-[8.5px] px-0.5 rounded-[2px] shrink-0 ${
              isPlacing
                ? 'bg-[#050912]/20 text-[#050912]'
                : 'bg-[#0f2a52] text-[#22d3ee]'
            }`}>
            {fpLabel}
          </span>
        </div>
        <div className="flex items-center justify-center sm:justify-start gap-1 text-[9px] font-bold truncate">
          <span
            className={
              isPlacing
                ? 'text-[#050912]'
                : placed
                  ? 'text-emerald-300'
                  : canAfford
                    ? 'text-amber-300'
                    : 'text-slate-500'
            }>
            {isPlacing
              ? `TAP ${fpLabel}`
              : placed
                ? `${isLinked ? '⚡' : ''}L${placedLevel}`
                : `${nextCost}CE`}
          </span>
        </div>
      </div>
    </button>
  );
});

export const TownDecorCard = React.memo(function TownDecorCard({
  dType,
  active,
  canAfford,
  spriteSrc,
  onToggle,
}: {
  dType: DecorTileType;
  active: boolean;
  canAfford: boolean;
  spriteSrc: string;
  onToggle: (t: DecorTileType) => void;
}) {
  const def = DECOR_DEFS[dType];
  const fpLabel = `${def.width}×${def.height}`;
  return (
    <button
      type="button"
      data-testid={`town-decor-${dType}`}
      title={`${def.name} (${fpLabel}${def.roadPassable ? ' · Road-Passable' : ''}) — ${def.description}`}
      onClick={() => onToggle(dType)}
      className={`min-w-0 min-h-[44px] [@media(max-height:450px)]:min-h-[32px] px-1 py-0.5 rounded-[2px] border text-center flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer overflow-hidden ${
        active
          ? 'bg-[#22d3ee] text-[#050912] border-cyan-200'
          : canAfford
            ? 'bg-[#050912] hover:bg-[#0f2a52]/80 border-[#22d3ee]/45 text-slate-100'
            : 'bg-[#050912] border-slate-800 text-slate-500'
      }`}>
      <img
        src={spriteSrc}
        loading="lazy"
        decoding="async"
        alt={def.name}
        style={{imageRendering: 'auto'}}
        className="w-7 h-7 sm:w-8 sm:h-8 [@media(max-height:450px)]:w-5 [@media(max-height:450px)]:h-5 object-contain shrink-0"
      />
      <div className="w-full min-w-0 flex flex-col items-center leading-tight">
        <div className="w-full text-[9.5px] sm:text-[10px] font-bold truncate">
          {def.shortName}
        </div>
        <div className="text-[8.5px] sm:text-[9px] font-bold flex items-center justify-center gap-1 truncate">
          <span className={active ? 'text-[#050912]' : 'text-amber-300'}>
            {def.cost}CE
          </span>
          <span
            className={`hidden md:inline ${
              active ? 'text-[#050912]' : 'text-[#22d3ee]'
            }`}>
            {fpLabel}
          </span>
          <span
            className={`hidden lg:inline ${
              active ? 'text-[#050912]' : 'text-emerald-300'
            }`}>
            +{def.harmony}♥
          </span>
        </div>
      </div>
    </button>
  );
});

export const TownCanvasOverlays: React.FC<{
  townToast: string | null;
  activeInputMode: ActiveInputMode;
  anyModalOpen: boolean;
  controlConfig: ControlConfig;
}> = ({townToast, activeInputMode, anyModalOpen, controlConfig}) => (
  <>
    {townToast && (
      <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 max-w-[92%] sm:max-w-lg px-3 py-1.5 rounded-[2px] bg-[#030907]/96 border border-emerald-400/75 text-emerald-200 text-xs font-bold z-20 text-center">
        &gt; {townToast}
      </div>
    )}

    {activeInputMode === 'gamepad' && !anyModalOpen && (
      <div
        data-testid="town-gamepad-hint"
        className="pointer-events-none [@media(max-height:450px)]:hidden absolute bottom-2 left-1/2 -translate-x-1/2 max-w-[94%] px-2.5 py-1 rounded-[2px] bg-[#030907]/95 border border-emerald-500/50 text-[11px] font-bold text-emerald-300 z-20 whitespace-nowrap overflow-hidden text-ellipsis">
        {formatGamepadButton(
          controlConfig.gamepad.uiConfirm,
          controlConfig.glyphStyle,
        )}
        : SELECT · {formatGamepadButton(4, controlConfig.glyphStyle)}/
        {formatGamepadButton(5, controlConfig.glyphStyle)}: TABS ·{' '}
        {formatGamepadButton(6, controlConfig.glyphStyle)}/
        {formatGamepadButton(7, controlConfig.glyphStyle)}: ITEMS ·{' '}
        {formatGamepadButton(2, controlConfig.glyphStyle)}: PORTAL ·{' '}
        {formatGamepadButton(3, controlConfig.glyphStyle)}: TYPES
      </div>
    )}
  </>
);

export interface TownBuilderDockProps {
  townSave: TownSaveState;
  townMetrics: TownMetrics;
  builderTab: TownBuilderTab;
  showSynergies: boolean;
  placingType: BuildingType | null;
  paintingRoad: RoadTileType | null;
  paintingDecor: DecorTileType | null;
  eraseMode: boolean;
  moveMode: boolean;
  movingBuildingId: string | null;
  selectedBuildingId: string | null;
  placedBuildingByType: Map<BuildingType, PlacedBuilding>;
  onSelectTab: (tab: TownBuilderTab) => void;
  onToggleSynergies: () => void;
  onFitTownView: () => void;
  onClearBuildTools: () => void;
  onSelectToolbarBuilding: (t: BuildingType) => void;
  onToggleRoadTool: (r: RoadTileType) => void;
  onToggleEraseTool: () => void;
  onToggleDecorTool: (d: DecorTileType) => void;
  onToggleMoveMode: () => void;
  onOpenTownStats: () => void;
}

export const TownBuilderDock: React.FC<TownBuilderDockProps> = ({
  townSave,
  townMetrics,
  builderTab,
  showSynergies,
  placingType,
  paintingRoad,
  paintingDecor,
  eraseMode,
  moveMode,
  movingBuildingId,
  selectedBuildingId,
  placedBuildingByType,
  onSelectTab,
  onToggleSynergies,
  onFitTownView,
  onClearBuildTools,
  onSelectToolbarBuilding,
  onToggleRoadTool,
  onToggleEraseTool,
  onToggleDecorTool,
  onToggleMoveMode,
  onOpenTownStats,
}) => (
  <div
    data-testid="town-builder-dock"
    style={{
      paddingLeft: 'max(8px, env(safe-area-inset-left, 0px))',
      paddingRight: 'max(8px, env(safe-area-inset-right, 0px))',
      paddingBottom: 'max(4px, env(safe-area-inset-bottom, 0px))',
    }}
    className="w-full max-w-full overflow-hidden bg-[#030907] border-t border-emerald-500/40 pt-1 [@media(max-height:450px)]:pt-0.5 shrink-0 z-20 flex flex-col gap-1 tabular-nums">
    <div className="w-full max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-1 min-w-0">
      <div className="flex flex-wrap items-center border border-emerald-500/35 divide-x divide-emerald-500/35 rounded-[2px] min-w-0">
        {(
          [
            {
              id: 'structures',
              label: `STRUCTURES (${TOTAL_TOWN_BUILDINGS})`,
              shortLabel: 'STRUCT',
            },
            {id: 'infra', label: 'ROADS & POWER', shortLabel: 'ROADS'},
            {id: 'decor', label: 'DECOR', shortLabel: 'DECOR'},
            {id: 'tools', label: 'TOOLS', shortLabel: 'TOOLS'},
          ] as Array<{
            id: TownBuilderTab;
            label: string;
            shortLabel: string;
          }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            data-testid={`town-tab-${tab.id}`}
            data-tutorial-id={
              tab.id === 'structures'
                ? 'town-tab-struct'
                : `town-tab-${tab.id}`
            }
            onClick={() => onSelectTab(tab.id)}
            className={`px-1.5 sm:px-2.5 py-0.5 min-h-[26px] text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
              builderTab === tab.id
                ? 'bg-emerald-400 text-[#030907]'
                : 'bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-200'
            }`}>
            <span className="max-[460px]:hidden">{tab.label}</span>
            <span className="min-[461px]:hidden">{tab.shortLabel}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          data-testid="town-synergies-toggle"
          onClick={onToggleSynergies}
          className={`px-1.5 sm:px-2 py-0.5 min-h-[26px] rounded-[2px] border text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
            showSynergies
              ? 'bg-amber-400 text-[#030907] border-amber-200'
              : 'bg-[#050e0b] hover:bg-emerald-500/15 text-amber-300 border-amber-400/50'
          }`}>
          ★ SYN {townMetrics.activeSynergies.length}/{TOTAL_TOWN_SYNERGIES}
        </button>
        <button
          type="button"
          data-testid="town-fit-view-button"
          onClick={onFitTownView}
          className="px-1.5 sm:px-2 py-0.5 min-h-[26px] rounded-[2px] border bg-[#050e0b] hover:bg-emerald-500/15 text-cyan-300 border-cyan-500/45 text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer">
          [FIT]
        </button>
        {(placingType ||
          paintingRoad ||
          paintingDecor ||
          eraseMode ||
          moveMode) && (
          <button
            type="button"
            onClick={onClearBuildTools}
            className="px-1.5 sm:px-2 py-0.5 min-h-[26px] rounded-[2px] border bg-rose-950 hover:bg-rose-900 text-rose-200 border-rose-400/70 text-[10px] sm:text-[11px] font-bold whitespace-nowrap cursor-pointer">
            [CANCEL]
          </button>
        )}
      </div>
    </div>

    <div className="w-full max-w-7xl mx-auto">
      {builderTab === 'structures' && (
        <div className="w-full grid grid-cols-5 lg:grid-cols-8 gap-1">
          {BUILDING_ORDER.map((type) => {
            const def = BUILDING_DEFS[type];
            const placed = placedBuildingByType.get(type);
            const placedLevel = placed ? placed.level : 0;
            const isLinked = placed
              ? townMetrics.connectedBuildingIds.has(placed.id)
              : false;
            const nextCost = getBuildingUpgradeCost(type, placedLevel);
            const canAfford =
              nextCost !== null && townSave.bankedCodeEchoes >= nextCost;
            return (
              <TownStructCard
                key={type}
                type={type}
                placedLevel={placedLevel}
                isLinked={isLinked}
                isPlacing={placingType === type}
                isSelected={Boolean(placed && selectedBuildingId === placed.id)}
                nextCost={nextCost}
                canAfford={canAfford}
                spriteSrc={ASSETS_MANIFEST[def.spriteAssetId]}
                onSelect={onSelectToolbarBuilding}
              />
            );
          })}
        </div>
      )}

      {builderTab === 'infra' && (
        <div className="w-full max-w-3xl mx-auto grid grid-cols-3 gap-1">
          {ROAD_ORDER.map((rType) => {
            const def = ROAD_DEFS[rType];
            const active = paintingRoad === rType;
            const canAfford = townSave.bankedCodeEchoes >= def.cost;
            return (
              <button
                key={rType}
                type="button"
                data-testid={`town-paint-${rType}`}
                onClick={() => onToggleRoadTool(rType)}
                className={`min-w-0 min-h-[40px] [@media(max-height:450px)]:min-h-[32px] px-2 py-1 rounded-[2px] border text-left flex items-center justify-center sm:justify-start gap-1.5 transition-colors cursor-pointer overflow-hidden ${
                  active
                    ? 'bg-cyan-400 text-[#030907] border-cyan-200'
                    : canAfford
                      ? 'bg-[#050e0b] hover:bg-cyan-500/15 border-cyan-500/50 text-emerald-100'
                      : 'bg-[#030907] border-emerald-500/20 text-emerald-200/45'
                }`}>
                <span
                  className="w-3.5 h-3.5 border border-[#030907] shrink-0"
                  style={{
                    background: rType === 'conduit' ? '#22d3ee' : '#38bdf8',
                  }}
                />
                <div className="min-w-0 flex flex-col leading-tight">
                  <div className="text-[10px] sm:text-xs font-bold flex items-center gap-1 truncate">
                    <span className="truncate">{def.name}</span>
                    <span
                      className={active ? 'text-[#030907]' : 'text-amber-300'}>
                      {def.cost}CE
                    </span>
                  </div>
                  <div
                    className={`text-[10px] truncate [@media(max-height:450px)]:hidden max-[480px]:hidden ${
                      active ? 'text-[#030907]' : 'text-emerald-200/65'
                    }`}>
                    {active
                      ? 'DRAG GRID TO PAINT'
                      : rType === 'conduit'
                        ? 'LINKS + BRIDGES SYN'
                        : 'PORTAL LINK +10%'}
                  </div>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            data-testid="town-infra-erase"
            onClick={onToggleEraseTool}
            className={`min-w-0 min-h-[40px] [@media(max-height:450px)]:min-h-[32px] px-2 py-1 rounded-[2px] border text-[10px] sm:text-xs font-bold truncate transition-colors cursor-pointer ${
              eraseMode
                ? 'bg-rose-500 text-white border-rose-200'
                : 'bg-[#050e0b] hover:bg-rose-950 border-rose-500/55 text-rose-300'
            }`}>
            ERASE (50% CE)
          </button>
        </div>
      )}

      {builderTab === 'decor' && (
        <div className="w-full max-w-6xl mx-auto grid grid-cols-4 sm:grid-cols-8 gap-1">
          {DECOR_ORDER.map((dType) => {
            const def = DECOR_DEFS[dType];
            return (
              <TownDecorCard
                key={dType}
                dType={dType}
                active={paintingDecor === dType}
                canAfford={townSave.bankedCodeEchoes >= def.cost}
                spriteSrc={ASSETS_MANIFEST[def.spriteAssetId]}
                onToggle={onToggleDecorTool}
              />
            );
          })}
        </div>
      )}

      {builderTab === 'tools' && (
        <div className="w-full max-w-3xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-1">
          <button
            type="button"
            onClick={onClearBuildTools}
            className={`min-w-0 min-h-[38px] [@media(max-height:450px)]:min-h-[32px] px-2 py-1 rounded-[2px] border text-[11px] sm:text-xs font-bold truncate transition-colors cursor-pointer ${
              !placingType &&
              !paintingRoad &&
              !paintingDecor &&
              !eraseMode &&
              !moveMode
                ? 'bg-emerald-400 text-[#030907] border-emerald-200'
                : 'bg-[#050e0b] hover:bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
            }`}>
            INSPECT / PAN
          </button>

          <button
            type="button"
            onClick={onToggleMoveMode}
            className={`min-w-0 min-h-[38px] [@media(max-height:450px)]:min-h-[32px] px-2 py-1 rounded-[2px] border text-[11px] sm:text-xs font-bold truncate transition-colors cursor-pointer ${
              moveMode
                ? 'bg-amber-400 text-[#030907] border-amber-200'
                : 'bg-[#050e0b] hover:bg-amber-500/15 border-amber-400/55 text-amber-300'
            }`}>
            {moveMode
              ? movingBuildingId
                ? 'PLACE 2×2 PLOT...'
                : 'MOVE (TAP BLD)'
              : 'MOVE BUILDING'}
          </button>

          <button
            type="button"
            data-testid="town-tools-erase"
            onClick={onToggleEraseTool}
            className={`min-w-0 min-h-[38px] [@media(max-height:450px)]:min-h-[32px] px-2 py-1 rounded-[2px] border text-[11px] sm:text-xs font-bold truncate transition-colors cursor-pointer ${
              eraseMode
                ? 'bg-rose-500 text-white border-rose-200'
                : 'bg-[#050e0b] hover:bg-rose-950 border-rose-500/55 text-rose-300'
            }`}>
            ERASE (50% CE)
          </button>

          <button
            type="button"
            onClick={onOpenTownStats}
            className="min-w-0 min-h-[38px] [@media(max-height:450px)]:min-h-[32px] px-2 py-1 rounded-[2px] border bg-[#050e0b] hover:bg-emerald-500/15 border-emerald-500/50 text-emerald-300 text-[11px] sm:text-xs font-bold truncate transition-colors cursor-pointer">
            CITY STATS
          </button>
        </div>
      )}
    </div>
  </div>
);

export interface TownModalsLayerProps {
  townSave: TownSaveState;
  townMetrics: TownMetrics;
  townBonuses: TownBonuses;
  selectedBuilding: PlacedBuilding | null;
  isInspectorOpen: boolean;
  isTownStatsOpen: boolean;
  isKennelOpen: boolean;
  isMoveCompilerOpen: boolean;
  activeSquadMonsters: SavedMonster[];
  maxKennelStartingSlots: number;
  unlockedRoster: SavedMonster[];
  unlockedSpeciesCount: number;
  squadSlotBySpeciesId: Map<number, number>;
  filteredKennelRoster: SavedMonster[];
  kennelSearch: string;
  kennelTypeFilter: 'ALL' | ElementType;
  kennelTierFilter: 'ALL' | Exclude<RarityCategory, 'God'>;
  filteredCompilerRoster: SavedMonster[];
  compilerSearch: string;
  compilerTypeFilter: 'ALL' | ElementType;
  compilerSpeciesId: number;
  compilerActiveSlot: 0 | 1 | 2 | 3 | 4;
  onCloseInspector: () => void;
  onCloseTownStats: () => void;
  onCloseKennel: () => void;
  onCloseMoveCompiler: () => void;
  onOpenKennelFromInspector: () => void;
  onOpenMoveCompilerFromInspector: () => void;
  onUpgradeBuilding: (id: string) => void;
  onStartMoveBuilding: (b: PlacedBuilding) => void;
  onSetOverclockTier: (tier: number) => void;
  onSelectDelveDepth: (depth: number, silent?: boolean) => void;
  onToggleThemeRun: () => void;
  onSelectThemePreset: (types: ElementType[], name: string) => void;
  onToggleThemeType: (t: ElementType) => void;
  onLaunchColosseumTrial: (b: PlacedBuilding) => void;
  onOpenCodexFromArchive: (tab: CodexTab) => void;
  onBuyKioskDiscountItem: () => void;
  onAssignWorker: (
    buildingId: string,
    buildingType: BuildingType,
    monsterUid: string,
  ) => void;
  onUnassignWorker: (buildingId: string, monsterUid: string) => void;
  onToggleSquadMember: (speciesId: number) => void;
  onSetKennelSearch: (v: string) => void;
  onSetKennelTypeFilter: (v: 'ALL' | ElementType) => void;
  onSetKennelTierFilter: (v: 'ALL' | Exclude<RarityCategory, 'God'>) => void;
  onSetCompilerSearch: (v: string) => void;
  onSetCompilerTypeFilter: (v: 'ALL' | ElementType) => void;
  onSetCompilerSpeciesId: (id: number) => void;
  onSetCompilerActiveSlot: (slot: 0 | 1 | 2 | 3 | 4) => void;
  onCompilerSetMove: (
    speciesId: number,
    slotIdx: 0 | 1 | 2 | 3 | 4,
    moveId: string | null,
  ) => void;
  onCompilerToggleUpgrade: (
    speciesId: number,
    slotIdx: 0 | 1 | 2 | 3 | 4,
    upgradeId: string,
  ) => void;
  onCompilerResetDefaults: (speciesId: number) => void;
}

export const TownModalsLayer: React.FC<TownModalsLayerProps> = ({
  townSave,
  townMetrics,
  townBonuses,
  selectedBuilding,
  isInspectorOpen,
  isTownStatsOpen,
  isKennelOpen,
  isMoveCompilerOpen,
  activeSquadMonsters,
  maxKennelStartingSlots,
  unlockedRoster,
  unlockedSpeciesCount,
  squadSlotBySpeciesId,
  filteredKennelRoster,
  kennelSearch,
  kennelTypeFilter,
  kennelTierFilter,
  filteredCompilerRoster,
  compilerSearch,
  compilerTypeFilter,
  compilerSpeciesId,
  compilerActiveSlot,
  onCloseInspector,
  onCloseTownStats,
  onCloseKennel,
  onCloseMoveCompiler,
  onOpenKennelFromInspector,
  onOpenMoveCompilerFromInspector,
  onUpgradeBuilding,
  onStartMoveBuilding,
  onSetOverclockTier,
  onSelectDelveDepth,
  onToggleThemeRun,
  onSelectThemePreset,
  onToggleThemeType,
  onLaunchColosseumTrial,
  onOpenCodexFromArchive,
  onBuyKioskDiscountItem,
  onAssignWorker,
  onUnassignWorker,
  onToggleSquadMember,
  onSetKennelSearch,
  onSetKennelTypeFilter,
  onSetKennelTierFilter,
  onSetCompilerSearch,
  onSetCompilerTypeFilter,
  onSetCompilerSpeciesId,
  onSetCompilerActiveSlot,
  onCompilerSetMove,
  onCompilerToggleUpgrade,
  onCompilerResetDefaults,
}) => {
  const totalRecruitableSpecies = RECRUITABLE_SPECIES_COUNT;

  return (
    <>
      {isInspectorOpen && selectedBuilding && (
        <MenuOverlay tone="neutral" zIndex={45}>
          {(() => {
            const def = BUILDING_DEFS[selectedBuilding.type];
            const nextCost = getBuildingUpgradeCost(
              selectedBuilding.type,
              selectedBuilding.level,
            );
            const canAfford =
              nextCost !== null && townSave.bankedCodeEchoes >= nextCost;
            const isMax = selectedBuilding.level >= MAX_BUILDING_LEVEL;

            return (
              <div className="crt-frame w-full max-w-[min(96vw,560px)] max-h-[calc(100dvh-12px)] sm:max-h-[calc(100dvh-24px)] min-h-0 overflow-hidden flex flex-col bg-[#030907] border border-emerald-500/65 rounded-[2px]">
                <div className="w-full shrink-0 flex items-center justify-between gap-2 px-3 sm:px-4 py-2 [@media(max-height:520px)]:py-1.5 border-b border-emerald-500/30 bg-[#050e0b]">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={ASSETS_MANIFEST[def.spriteAssetId]}
                      alt={def.name}
                      style={{imageRendering: 'auto'}}
                      className="w-10 h-10 [@media(max-height:520px)]:w-8 [@media(max-height:520px)]:h-8 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <h2 className="crt-display text-base sm:text-xl [@media(max-height:520px)]:text-sm font-bold text-emerald-300 leading-tight truncate">
                        // {def.name.toUpperCase()}
                      </h2>
                      <div className="text-[11px] sm:text-xs text-cyan-300/80">
                        LV.{selectedBuilding.level}/{MAX_BUILDING_LEVEL} ·{' '}
                        {def.width}×{def.height} · PLOT (
                        {selectedBuilding.gx + 1},{selectedBuilding.gy + 1})
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCloseInspector}
                    className="shrink-0 min-h-[36px] px-2.5 py-1 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <X size={14} />
                    <span>[CLOSE]</span>
                  </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto touch-auto p-3 sm:p-4 [@media(max-height:520px)]:p-2.5 space-y-2">
                  <p className="text-xs sm:text-sm text-emerald-100/85 leading-snug">
                    {def.description}
                  </p>

                  {(() => {
                    const isLinked = townMetrics.connectedBuildingIds.has(
                      selectedBuilding.id,
                    );
                    const bldSynergies = townMetrics.activeSynergies.filter(
                      (s) =>
                        s.nodeA === selectedBuilding.type ||
                        s.nodeB === selectedBuilding.type,
                    );
                    const nearDecor =
                      townMetrics.borderingDecorByBuilding[
                        selectedBuilding.id
                      ] ?? 0;
                    return (
                      <div className="w-full space-y-1.5 border-y border-emerald-500/20 py-2 text-xs">
                        <div
                          className={`font-bold ${
                            isLinked ? 'text-emerald-300' : 'text-amber-300'
                          }`}>
                          {isLinked
                            ? '⚡ PORTAL LINK ACTIVE (+10% Efficiency)'
                            : '○ UNLINKED — Connect Road/Conduit to Portal (+10%)'}
                        </div>
                        {bldSynergies.length > 0 && (
                          <div className="space-y-0.5 pt-1 border-t border-emerald-500/15">
                            {bldSynergies.map((syn) => (
                              <div
                                key={syn.id}
                                className="text-xs font-bold flex items-center justify-between gap-2">
                                <span style={{color: syn.color}}>
                                  ★ {syn.name}
                                  {syn.viaConduit ? ' (Conduit)' : ''}
                                </span>
                                <span className="text-emerald-300 text-[11px]">
                                  {syn.effectText}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                        {nearDecor > 0 && (
                          <div className="text-[11px] text-emerald-300 font-bold">
                            Bordering Decor: {nearDecor} (+{nearDecor * 3}% Town
                            Dividend)
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="w-full divide-y divide-emerald-500/20 text-xs">
                    <div className="py-1.5 flex items-center justify-between gap-2">
                      <span className="text-emerald-200/65 shrink-0">
                        ACTIVE:
                      </span>
                      <span className="text-emerald-300 font-bold text-right">
                        {def.bonusForLevel(selectedBuilding.level)}
                      </span>
                    </div>
                    {!isMax && (
                      <div className="py-1.5 flex items-center justify-between gap-2">
                        <span className="text-emerald-200/65 shrink-0">
                          NEXT (LV.{selectedBuilding.level + 1}):
                        </span>
                        <span className="text-cyan-300 font-bold text-right">
                          {def.bonusForLevel(selectedBuilding.level + 1)}
                        </span>
                      </div>
                    )}
                  </div>

                  {selectedBuilding.type === 'monster_kennel' && (
                    <div className="w-full space-y-2 border-t border-emerald-500/25 pt-2">
                      <div className="text-[11px] font-bold text-emerald-300">
                        Lv.1–3: Swap Starter · Lv.4: Slot 2 · Lv.5: Slot 3
                      </div>
                      <button
                        type="button"
                        onClick={onOpenKennelFromInspector}
                        className="w-full min-h-[48px] px-4 py-2 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer">
                        <Heart size={16} />
                        <span>
                          OPEN KENNEL ({activeSquadMonsters.length}/
                          {maxKennelStartingSlots} SLOTS ·{' '}
                          {unlockedSpeciesCount}/{totalRecruitableSpecies})
                        </span>
                      </button>
                    </div>
                  )}

                  {selectedBuilding.type === 'move_compiler' && (
                    <button
                      type="button"
                      data-testid="edit-starting-moves-button"
                      onClick={onOpenMoveCompilerFromInspector}
                      className="w-full min-h-[48px] px-4 py-2 bg-cyan-400 hover:bg-cyan-300 text-[#030907] rounded-[2px] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer">
                      <Zap size={16} />
                      <span>EDIT 5-MOVE PLANS</span>
                    </button>
                  )}

                  {selectedBuilding.type === 'overclock_spire' && (
                    <div
                      data-testid="overclock-tier-selector"
                      className="w-full border-t border-emerald-500/25 pt-2 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className="text-amber-300 uppercase">
                          // OVERCLOCK_TIER
                        </span>
                        <span className="text-rose-300">
                          {townBonuses.activeOverclockTier > 0
                            ? `⚡ T${townBonuses.activeOverclockTier} ACTIVE`
                            : 'OFF'}
                        </span>
                      </div>

                      <div className="grid grid-cols-6 gap-1">
                        {[0, 1, 2, 3, 4, 5].map((tier) => {
                          const unlocked = tier <= selectedBuilding.level;
                          const isActive =
                            townBonuses.activeOverclockTier === tier;
                          return (
                            <button
                              key={`oc-tier-${tier}`}
                              type="button"
                              disabled={!unlocked}
                              data-testid={`overclock-tier-btn-${tier}`}
                              onClick={() => onSetOverclockTier(tier)}
                              className={`min-h-[40px] px-1 py-1 rounded-[2px] border font-bold text-xs flex flex-col items-center justify-center leading-tight transition-colors ${
                                isActive
                                  ? tier === 0
                                    ? 'bg-emerald-400 text-[#030907] border-emerald-200'
                                    : 'bg-amber-400 text-[#030907] border-amber-200'
                                  : unlocked
                                    ? 'bg-[#050e0b] hover:bg-rose-950 text-emerald-100 border-rose-500/45 cursor-pointer'
                                    : 'bg-[#030907] text-emerald-200/35 border-emerald-500/15 cursor-not-allowed'
                              }`}>
                              <span>{tier === 0 ? 'OFF' : `T${tier}`}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div
                        data-testid="overclock-live-summary"
                        className="w-full text-center text-xs font-bold text-amber-300">
                        {townBonuses.activeOverclockTier > 0
                          ? `Foes +${townBonuses.activeOverclockTier * 2} Lv & +${townBonuses.overclockEnemyStatPct}% | XP +${townBonuses.overclockXpBonusPct}% | CE +${townBonuses.overclockCeBonusPct}%`
                          : 'Standard: Foes Match Starter Level (1.0× Stats)'}
                      </div>
                    </div>
                  )}

                  {selectedBuilding.type === 'relic_scraper' && (
                    <div
                      data-testid="relic-scraper-inspector-panel"
                      className="w-full border-t border-emerald-500/25 pt-2 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span className="text-emerald-300">
                          BASE RELIC ODDS (75% CAP)
                        </span>
                        <span className="text-amber-300">
                          {townBonuses.baseRelicSpawnChancePct}%
                        </span>
                      </div>
                      <div className="text-[11px] text-emerald-200/80 font-bold">
                        Base {Math.round(BASE_RELIC_SPAWN_CHANCE * 100)}% +
                        Scraper +{townBonuses.relicScraperBuildingBonusPct}%
                        {townBonuses.relicScraperLinkedBonusPct > 0
                          ? ` + Linked +${townBonuses.relicScraperLinkedBonusPct}%`
                          : ''}
                        {townBonuses.relicScraperSynergyBonusPct > 0
                          ? ` + Syn +${townBonuses.relicScraperSynergyBonusPct}%`
                          : ''}{' '}
                        · Dry Floor +
                        {Math.round(DRY_FLOOR_RELIC_ESCALATION * 100)}%
                      </div>
                    </div>
                  )}

                  {selectedBuilding.type === 'depth_resonator' && (
                    <DepthSelectorPanel
                      prefix="resonator"
                      townBonuses={townBonuses}
                      onSelectDelveDepth={onSelectDelveDepth}
                    />
                  )}

                  {selectedBuilding.type === 'theme_filter' && (
                    <div
                      data-testid="theme-filter-inspector-panel"
                      className="w-full border-t border-emerald-500/25 pt-2 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-cyan-300 uppercase">
                            // 4-TYPE_THEME_RUN ({townSave.themeRunTypes.length}
                            /4)
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid="toggle-theme-run-button"
                          onClick={onToggleThemeRun}
                          className={`min-h-[34px] px-3 py-1 rounded-[2px] border font-bold text-xs transition-colors cursor-pointer ${
                            townBonuses.themeRunActive
                              ? 'bg-emerald-400 text-[#030907] border-emerald-200'
                              : 'bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-200 border-emerald-500/40'
                          }`}>
                          {townBonuses.themeRunActive ? 'ACTIVE: ON' : 'OFF'}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1">
                        {THEME_RUN_PRESETS.map((preset) => {
                          const isMatch =
                            townSave.themeRunTypes.length === 4 &&
                            preset.types.every((t) =>
                              townSave.themeRunTypes.includes(t),
                            );
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              data-testid={`theme-preset-${preset.id}`}
                              onClick={() =>
                                onSelectThemePreset(preset.types, preset.name)
                              }
                              className={`p-1.5 rounded-[2px] border text-left transition-colors cursor-pointer ${
                                isMatch
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                  : 'bg-[#050e0b] hover:bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
                              }`}>
                              <div className="text-[11px] font-bold truncate">
                                {preset.name}
                              </div>
                              <div className="text-[11px] text-cyan-300 font-bold">
                                {preset.types.join('·')}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-5 sm:grid-cols-7 gap-1">
                        {ALL_MONSTER_TYPES.map((t) => {
                          const selected = townSave.themeRunTypes.includes(t);
                          return (
                            <button
                              key={`theme-type-${t}`}
                              type="button"
                              data-testid={`theme-type-btn-${t}`}
                              onClick={() => onToggleThemeType(t)}
                              className={`min-h-[30px] px-1 py-0.5 rounded-[2px] border text-[11px] font-bold transition-colors cursor-pointer ${
                                selected
                                  ? `${TYPE_BADGE_STYLES[t]} ring-1 ring-emerald-300`
                                  : 'bg-[#050e0b] text-emerald-200/45 border-emerald-500/20 hover:text-emerald-200'
                              }`}>
                              {t}
                            </button>
                          );
                        })}
                      </div>

                      <div className="text-center text-[11px] font-bold text-cyan-300">
                        {townBonuses.themeRunActive
                          ? `Theme Mastery: +${townBonuses.themeCeBonusPct}% CE & XP · +${townBonuses.themeRecruitBonusPct}% Recruit`
                          : `Enable for +${selectedBuilding.level * 6}% CE & XP, +${selectedBuilding.level * 1}% Recruit`}
                      </div>
                    </div>
                  )}

                  {selectedBuilding.type === 'mainframe_colosseum' && (
                    <div
                      data-testid="colosseum-inspector-panel"
                      className="w-full border-t border-emerald-500/25 pt-2 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#22d3ee]">
                          // POST-RUN ALPHA TRIAL
                        </span>
                        <span
                          className={
                            townSave.colosseumTrialReady !== false
                              ? 'text-emerald-300'
                              : 'text-slate-400'
                          }>
                          {townSave.colosseumTrialReady !== false
                            ? 'READY (1/1)'
                            : 'REFRESHES AFTER DELVE'}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={townSave.colosseumTrialReady === false}
                        data-testid="launch-colosseum-trial-btn"
                        onClick={() => onLaunchColosseumTrial(selectedBuilding)}
                        className={`w-full min-h-[44px] px-3 py-2 rounded-[2px] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors ${
                          townSave.colosseumTrialReady !== false
                            ? 'bg-[#22d3ee] hover:bg-cyan-300 text-[#050912] cursor-pointer'
                            : 'bg-[#050912] text-slate-500 border border-slate-700 cursor-not-allowed'
                        }`}>
                        <Trophy size={15} />
                        <span>
                          {townSave.colosseumTrialReady !== false
                            ? 'LAUNCH ALPHA TRIAL (+CE & RELIC)'
                            : 'TRIAL COMPLETED — DELVE TO REFRESH'}
                        </span>
                      </button>
                    </div>
                  )}

                  {selectedBuilding.type === 'aethal_archive' && (
                    <div
                      data-testid="aethal-archive-inspector-panel"
                      className="w-full border-t border-emerald-500/25 pt-2 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-amber-300">
                          // ARCHIVE QUICK ACCESS
                        </span>
                        <span className="text-[#22d3ee]">
                          +{townBonuses.aethalArchiveBonusPct}% RELIC ODDS
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          data-testid="archive-open-monsters-btn"
                          onClick={() => onOpenCodexFromArchive('ROSTER')}
                          className="min-h-[40px] px-2 py-1 rounded-[2px] bg-[#0f2a52] hover:bg-[#22d3ee] text-[#22d3ee] hover:text-[#050912] border border-[#22d3ee]/60 font-bold text-[11px] transition-colors cursor-pointer">
                          PNGDEX
                        </button>
                        <button
                          type="button"
                          data-testid="archive-open-relics-btn"
                          onClick={() => onOpenCodexFromArchive('RELICS')}
                          className="min-h-[40px] px-2 py-1 rounded-[2px] bg-[#0f2a52] hover:bg-[#e879f9] text-[#e879f9] hover:text-[#050912] border border-[#e879f9]/60 font-bold text-[11px] transition-colors cursor-pointer">
                          RELICS
                        </button>
                        <button
                          type="button"
                          data-testid="archive-open-genesis-btn"
                          onClick={() => onOpenCodexFromArchive('LORE')}
                          className="min-h-[40px] px-2 py-1 rounded-[2px] bg-[#0f2a52] hover:bg-amber-400 text-amber-300 hover:text-[#050912] border border-amber-400/60 font-bold text-[11px] transition-colors cursor-pointer">
                          WORLD LORE
                        </button>
                      </div>
                    </div>
                  )}

                  {selectedBuilding.type === 'echo_relay' && (
                    <div
                      data-testid="echo-relay-inspector-panel"
                      className="w-full border-t border-emerald-500/25 pt-2 flex items-center justify-between text-xs font-bold">
                      <span className="text-[#e879f9]">
                        PASSIVE FLOOR BROADCAST:
                      </span>
                      <span className="text-amber-300">
                        +{townBonuses.echoRelayCePerFloor} CE / FLOOR
                      </span>
                    </div>
                  )}

                  {selectedBuilding.type === 'firewall_turret' && (
                    <div
                      data-testid="firewall-turret-inspector-panel"
                      className="w-full border-t border-emerald-500/25 pt-2 space-y-1 text-xs font-bold">
                      <div className="flex items-center justify-between">
                        <span className="text-[#22d3ee]">AUTO-ZAP RANGE:</span>
                        <span className="text-emerald-300">
                          5 TILES (GLITCH PESTS)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#22d3ee]">FLOOR BARRIER:</span>
                        <span className="text-amber-300">
                          {townBonuses.firewallTurretShieldPct > 0
                            ? `+${townBonuses.firewallTurretShieldPct}% MAX HP SHIELD`
                            : 'LINK TO PORTAL TO ACTIVATE'}
                        </span>
                      </div>
                    </div>
                  )}

                  {selectedBuilding.type === 'data_kiosk' && (
                    <div
                      data-testid="data-kiosk-inspector-panel"
                      className="w-full border-t border-emerald-500/25 pt-2 space-y-2">
                      <div className="text-xs font-bold text-[#22d3ee]">
                        // PRE-RUN DISCOUNT STALL (1 / CYCLE)
                      </div>
                      {townSave.kioskDiscountItem ? (
                        <div className="flex items-center justify-between gap-2 p-2 rounded-[2px] bg-[#0f2a52]/70 border border-[#22d3ee]/40">
                          <div className="min-w-0 text-xs">
                            <div className="font-bold text-white">
                              +1{' '}
                              {townSave.kioskDiscountItem.kind === 'orb'
                                ? 'Healing Orb'
                                : 'Attack Boost Chip'}
                            </div>
                            <div className="text-[11px] text-slate-300">
                              Stocked into next delve Bag
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={
                              townSave.kioskDiscountItem.purchased ||
                              townSave.bankedCodeEchoes <
                                townSave.kioskDiscountItem.cost
                            }
                            data-testid="buy-kiosk-discount-btn"
                            onClick={onBuyKioskDiscountItem}
                            className={`shrink-0 min-h-[38px] px-3 py-1 rounded-[2px] font-bold text-xs transition-colors ${
                              townSave.kioskDiscountItem.purchased
                                ? 'bg-[#050912] text-emerald-300 border border-emerald-400/60 cursor-default'
                                : townSave.bankedCodeEchoes >=
                                    townSave.kioskDiscountItem.cost
                                  ? 'bg-amber-400 hover:bg-amber-300 text-[#050912] cursor-pointer'
                                  : 'bg-[#050912] text-slate-500 border border-slate-700 cursor-not-allowed'
                            }`}>
                            {townSave.kioskDiscountItem.purchased
                              ? '✓ STOCKED'
                              : `BUY (${townSave.kioskDiscountItem.cost} CE)`}
                          </button>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400">
                          Complete a delve to restock today&apos;s stall offer.
                        </div>
                      )}
                    </div>
                  )}

                  {(() => {
                    const wStats = getBuildingWorkerStats(
                      townSave,
                      selectedBuilding.id,
                      selectedBuilding.type,
                    );
                    const eligibleBench = getEligibleBenchWorkers(
                      townSave,
                      selectedBuilding.id,
                    );
                    const rosterByUid = new Map<string, SavedMonster>(
                      townSave.kennelRoster.map(
                        (m): [string, SavedMonster] => [m.uid, m],
                      ),
                    );
                    const hasOpenSlot =
                      wStats.assignedUids.length < wStats.maxSlots;

                    return (
                      <div
                        data-testid="building-worker-staffing-panel"
                        className="w-full border-t border-emerald-500/25 pt-2 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[#22d3ee]">
                              // STAFF ({wStats.assignedUids.length}/
                              {wStats.maxSlots})
                            </span>
                            {wStats.preferredTypes.map((pt) => (
                              <span
                                key={pt}
                                className={`px-1 rounded-[2px] border text-[9.5px] ${TYPE_BADGE_STYLES[pt]}`}>
                                {pt}
                              </span>
                            ))}
                          </div>
                          {wStats.affinityBonusPct > 0 ? (
                            <span
                              data-testid="worker-affinity-badge"
                              className="px-1.5 py-0.5 rounded-[2px] bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-[10px]">
                              +{wStats.affinityBonusPct}% AFFINITY
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[10px]">
                              +15%/MATCH
                            </span>
                          )}
                        </div>

                        {wStats.assignedUids.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {wStats.assignedUids.map((uid) => {
                              const mon = rosterByUid.get(uid);
                              if (!mon) return null;
                              const sp = getSpecies(mon.speciesId);
                              const matched = sp.types.some((t) =>
                                wStats.preferredTypes.includes(t),
                              );
                              return (
                                <div
                                  key={uid}
                                  className={`px-2 py-1 rounded-[2px] border flex items-center gap-1.5 text-[11px] font-bold ${
                                    matched
                                      ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200'
                                      : 'bg-[#0f2a52]/60 border-[#22d3ee]/45 text-slate-100'
                                  }`}>
                                  <img
                                    src={getMonsterSpriteSrc(
                                      sp.id,
                                      ASSETS_MANIFEST,
                                    )}
                                    alt={sp.name}
                                    style={{imageRendering: 'auto'}}
                                    className="w-5 h-5 object-contain shrink-0"
                                  />
                                  <span>{sp.name}</span>
                                  {matched && (
                                    <span className="text-emerald-300 text-[9.5px]">
                                      +15%
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    data-testid={`unassign-worker-${sp.id}`}
                                    onClick={() =>
                                      onUnassignWorker(selectedBuilding.id, uid)
                                    }
                                    className="ml-0.5 px-1 rounded-[2px] bg-rose-950/80 hover:bg-rose-500 text-rose-200 hover:text-white text-[9.5px] cursor-pointer">
                                    ×
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {hasOpenSlot && (
                          <div className="w-full max-h-24 overflow-y-auto touch-auto space-y-1 pr-0.5">
                            {eligibleBench.length === 0 ? (
                              <div className="text-[11px] text-slate-400">
                                Recruit extra PNGMons in delves to staff bench
                                slots (Active Squad excluded).
                              </div>
                            ) : (
                              eligibleBench
                                .slice()
                                .sort((a, b) => {
                                  const aM = getSpecies(a.speciesId).types.some(
                                    (t) => wStats.preferredTypes.includes(t),
                                  )
                                    ? 1
                                    : 0;
                                  const bM = getSpecies(b.speciesId).types.some(
                                    (t) => wStats.preferredTypes.includes(t),
                                  )
                                    ? 1
                                    : 0;
                                  return bM - aM || a.speciesId - b.speciesId;
                                })
                                .slice(0, 14)
                                .map((mon) => {
                                  const sp = getSpecies(mon.speciesId);
                                  const matched = sp.types.some((t) =>
                                    wStats.preferredTypes.includes(t),
                                  );
                                  return (
                                    <div
                                      key={mon.uid}
                                      className="flex items-center justify-between gap-2 px-2 py-1 rounded-[2px] bg-[#050912] border border-emerald-500/20 text-[11px]">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <img
                                          src={getMonsterSpriteSrc(
                                            sp.id,
                                            ASSETS_MANIFEST,
                                          )}
                                          alt={sp.name}
                                          style={{imageRendering: 'auto'}}
                                          className="w-5 h-5 object-contain shrink-0"
                                        />
                                        <span className="font-bold text-slate-100 truncate">
                                          {sp.name}
                                        </span>
                                        <span className="text-[9.5px] text-cyan-300">
                                          {sp.types.join('/')}
                                        </span>
                                        {matched && (
                                          <span className="text-[9.5px] font-bold text-emerald-300">
                                            ★ +15%
                                          </span>
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        data-testid={`assign-worker-${sp.id}`}
                                        onClick={() =>
                                          onAssignWorker(
                                            selectedBuilding.id,
                                            selectedBuilding.type,
                                            mon.uid,
                                          )
                                        }
                                        className="shrink-0 px-2 py-0.5 rounded-[2px] bg-[#22d3ee] hover:bg-cyan-300 text-[#050912] font-bold text-[10px] cursor-pointer">
                                        ASSIGN
                                      </button>
                                    </div>
                                  );
                                })
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="w-full grid grid-cols-2 gap-2 pt-1 border-t border-emerald-500/25">
                    <button
                      type="button"
                      disabled={isMax || !canAfford}
                      onClick={() => onUpgradeBuilding(selectedBuilding.id)}
                      className={`min-h-[48px] px-3 py-2 rounded-[2px] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors ${
                        isMax
                          ? 'bg-[#050e0b] text-amber-300 border border-amber-400/50 cursor-default'
                          : canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-[#030907] cursor-pointer'
                            : 'bg-[#050e0b] text-emerald-200/40 border border-emerald-500/20 cursor-not-allowed'
                      }`}>
                      <Sparkles size={15} />
                      <span>
                        {isMax ? 'MAX LV.5' : `UPGRADE (${nextCost} CE)`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartMoveBuilding(selectedBuilding)}
                      className="min-h-[48px] px-3 py-2 bg-[#050e0b] hover:bg-emerald-500/15 text-cyan-300 border border-cyan-500/50 rounded-[2px] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                      <RotateCw size={15} />
                      <span>MOVE PLOT</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </MenuOverlay>
      )}

      {isTownStatsOpen && (
        <MenuOverlay tone="neutral" zIndex={46}>
          <div className="crt-frame w-full max-w-[min(96vw,640px)] max-h-[calc(100dvh-12px)] sm:max-h-[calc(100dvh-24px)] min-h-0 overflow-hidden flex flex-col bg-[#030907] border border-emerald-500/65 rounded-[2px]">
            <div className="w-full shrink-0 flex items-center justify-between gap-2 px-3 sm:px-4 py-2 [@media(max-height:520px)]:py-1.5 border-b border-emerald-500/30 bg-[#050e0b]">
              <div className="min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-bold text-cyan-300 uppercase truncate">
                  // CITY_TELEMETRY :: {townMetrics.unlockedBounds.label}
                  {townMetrics.unlockedBounds.nextMilestone !== null
                    ? ` (NEXT SECTOR: ${townMetrics.unlockedBounds.nextMilestone}F)`
                    : ' (FULL MOTHERBOARD)'}
                </div>
                <h2 className="crt-display text-base sm:text-xl font-bold text-emerald-50 leading-tight truncate">
                  RANK {townMetrics.prosperityRank.rank}:{' '}
                  <span style={{color: townMetrics.prosperityRank.color}}>
                    {townMetrics.prosperityRank.title}
                  </span>
                </h2>
              </div>
              <button
                type="button"
                autoFocus
                onClick={onCloseTownStats}
                className="shrink-0 min-h-[36px] px-2.5 py-1 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-xs flex items-center gap-1 cursor-pointer">
                <X size={14} />
                <span>[DONE]</span>
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto touch-auto">
              <div className="p-3 space-y-1.5 border-b border-emerald-500/25 text-xs">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-emerald-100">
                    PROSPERITY: {townMetrics.prosperityScore}
                  </span>
                  <span className="text-amber-300">
                    {townMetrics.prosperityRank.nextScore !== null
                      ? `NEXT: ${townMetrics.prosperityRank.nextScore}`
                      : 'MAX RANK'}
                  </span>
                </div>
                <div className="w-full h-2 bg-[#050e0b] overflow-hidden border border-emerald-500/25">
                  <div
                    className="h-full bg-emerald-400"
                    style={{
                      width: `${
                        townMetrics.prosperityRank.nextScore !== null
                          ? Math.min(
                              100,
                              Math.round(
                                ((townMetrics.prosperityScore -
                                  townMetrics.prosperityRank.minScore) /
                                  Math.max(
                                    1,
                                    townMetrics.prosperityRank.nextScore -
                                      townMetrics.prosperityRank.minScore,
                                  )) *
                                  100,
                              ),
                            )
                          : 100
                      }%`,
                    }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-1">
                  <div className="text-emerald-200/75">
                    LINKED:{' '}
                    <span className="text-emerald-300 font-bold">
                      {townMetrics.connectedBuildingIds.size}/
                      {townSave.buildings.length}
                    </span>
                  </div>
                  <div className="text-emerald-200/75">
                    HARMONY:{' '}
                    <span className="text-cyan-300 font-bold">
                      ♥ {townMetrics.harmonyScore}
                    </span>
                  </div>
                  <div className="text-emerald-200/75">
                    DECOR BONUS:{' '}
                    <span className="text-emerald-300 font-bold">
                      +{townMetrics.borderingDecorCount * 3}% DIV
                    </span>
                  </div>
                  <div className="text-emerald-200/75">
                    EST. DIVIDEND:{' '}
                    <span className="text-amber-300 font-bold">
                      ~{townMetrics.estimatedDividendCE}+ CE
                    </span>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-emerald-500/15">
                <div className="px-3.5 py-1.5 bg-[#050e0b] text-[11px] font-bold text-amber-300 uppercase">
                  // SYNERGIES ({townMetrics.activeSynergies.length}/
                  {TOTAL_TOWN_SYNERGIES})
                </div>
                {[
                  {
                    id: 'squad_conditioning',
                    name: 'Squad Conditioning',
                    pair: 'Training Dojo + Monster Kennel',
                    effect: '+6% Starting 6-Stats',
                  },
                  {
                    id: 'data_mining_hub',
                    name: 'Data Mining Hub',
                    pair: 'Data Scraper + Echo Harvester',
                    effect: '+12% XP & +12% CE',
                  },
                  {
                    id: 'tactical_armory',
                    name: 'Tactical Armory',
                    pair: 'Schema Foundry + Move Compiler',
                    effect: '+1 ATK Chip & +1 Heal Orb',
                  },
                  {
                    id: 'direct_voltage_tap',
                    name: 'Direct Voltage Tap',
                    pair: 'Overclock Spire + Dungeon Portal',
                    effect: '+15% Overclock CE',
                  },
                  {
                    id: 'apex_sparring_ring',
                    name: 'Apex Sparring Ring',
                    pair: 'Training Dojo + Overclock Spire',
                    effect: '+5% Party Crit Chance',
                  },
                  {
                    id: 'deep_data_sweep',
                    name: 'Deep Data Sweep',
                    pair: 'Relic Scraper + Data Scraper',
                    effect: '+5% Relic Odds & +10% XP',
                  },
                  {
                    id: 'abyssal_conduit',
                    name: 'Abyssal Conduit',
                    pair: 'Depth Resonator + Overclock Spire',
                    effect: '+12% CE on F26+',
                  },
                  {
                    id: 'targeted_capture_net',
                    name: 'Targeted Capture Net',
                    pair: 'Sector Filter + Monster Kennel',
                    effect: '+3% Theme Recruit',
                  },
                  {
                    id: 'genesis_archive',
                    name: 'Genesis Archive',
                    pair: 'Aethal Archive + Relic Scraper',
                    effect: '+4% Relic & +10% Div',
                  },
                  {
                    id: 'champion_circuit',
                    name: 'Champion Circuit',
                    pair: 'Colosseum + Training Dojo',
                    effect: '+8% Stats & +25% Trial CE',
                  },
                ].map((s) => {
                  const active = townMetrics.activeSynergies.some(
                    (a) => a.id === s.id,
                  );
                  return (
                    <div
                      key={s.id}
                      className={`w-full px-3.5 py-1.5 text-[11px] flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-emerald-500/12 border-l-2 border-emerald-400 text-emerald-50'
                          : 'text-emerald-200/50'
                      }`}>
                      <div className="min-w-0">
                        <div className="font-bold truncate">
                          {active ? '★ ' : '○ '}
                          {s.name}
                        </div>
                        <div className="text-[11px] text-emerald-200/55">
                          {s.pair}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-bold ${
                          active ? 'text-emerald-300' : 'text-emerald-200/35'
                        }`}>
                        {s.effect}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </MenuOverlay>
      )}

      {isKennelOpen && (
        <MenuOverlay tone="neutral" zIndex={45}>
          <div
            data-testid="monster-kennel-modal"
            className="crt-frame w-full max-w-2xl h-[calc(100dvh-12px)] sm:h-[min(88dvh,700px)] min-h-0 overflow-hidden flex flex-col bg-[#030907] border border-emerald-400/75 rounded-[2px]">
            <div className="w-full flex items-center justify-between gap-2 px-3 sm:px-4 py-2 [@media(max-height:520px)]:py-1.5 border-b border-emerald-500/30 bg-[#050e0b] shrink-0">
              <div className="min-w-0">
                <h2 className="crt-display text-lg sm:text-xl [@media(max-height:450px)]:text-base font-bold text-emerald-300 leading-tight truncate">
                  // KENNEL_LINK :: LV.{townBonuses.kennelLevel}
                </h2>
                <p className="text-[11px] sm:text-xs text-amber-300 font-bold">
                  UNLOCKED: {unlockedSpeciesCount}/{totalRecruitableSpecies} ·{' '}
                  STARTING SLOTS: {activeSquadMonsters.length}/
                  {maxKennelStartingSlots}
                  {townBonuses.statBonusPct > 0 && (
                    <span className="text-cyan-300 ml-1.5">
                      (+{townBonuses.statBonusPct}% Dojo)
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                autoFocus
                onClick={onCloseKennel}
                className="shrink-0 min-h-[38px] px-3 py-1 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-xs flex items-center gap-1 cursor-pointer">
                <X size={14} />
                <span>[DONE]</span>
              </button>
            </div>

            <div
              data-testid="kennel-starting-slots"
              className="w-full border-b border-emerald-500/30 divide-y divide-emerald-500/20 bg-[#050e0b]">
              {[0, 1, 2].map((slotIdx) => {
                const reqLevel = slotIdx === 0 ? 1 : slotIdx === 1 ? 4 : 5;
                const isSlotLocked =
                  (slotIdx === 1 && townBonuses.kennelLevel < 4) ||
                  (slotIdx === 2 && townBonuses.kennelLevel < 5);
                const mon = !isSlotLocked
                  ? activeSquadMonsters[slotIdx]
                  : undefined;
                const sp = mon ? getSpecies(mon.speciesId) : null;

                return (
                  <div
                    key={`kennel-slot-${slotIdx}`}
                    data-testid={`kennel-slot-${slotIdx + 1}`}
                    className={`w-full px-3.5 py-2 flex items-center justify-between gap-2 text-xs ${
                      isSlotLocked
                        ? 'opacity-65 text-emerald-200/45'
                        : slotIdx === 0
                          ? 'bg-emerald-500/10 border-l-2 border-amber-400'
                          : 'hover:bg-emerald-500/10'
                    }`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`text-[11px] font-bold shrink-0 ${
                          slotIdx === 0
                            ? 'text-amber-300'
                            : isSlotLocked
                              ? 'text-rose-300/80'
                              : 'text-cyan-300'
                        }`}>
                        {slotIdx === 0 ? '★ SLOT 1' : `  SLOT ${slotIdx + 1}`}
                      </span>

                      {isSlotLocked ? (
                        <span
                          data-testid={`kennel-slot-${slotIdx + 1}-locked`}
                          className="text-[11px] font-bold text-amber-300/90 truncate">
                          [LOCKED // REQUIRES KENNEL LV.{reqLevel}]
                        </span>
                      ) : mon && sp ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={getMonsterSpriteSrc(sp.id, ASSETS_MANIFEST)}
                            alt={sp.name}
                            style={{imageRendering: 'auto'}}
                            className="w-7 h-7 object-contain shrink-0"
                          />
                          <span className="font-bold text-emerald-50 truncate">
                            {sp.name}
                          </span>
                          <span className="text-[11px] text-cyan-300 shrink-0">
                            {sp.types.join('/')}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-emerald-300/75 font-bold">
                          [OPEN // SELECT UNIT BELOW]
                        </span>
                      )}
                    </div>

                    <div className="shrink-0">
                      {isSlotLocked ? (
                        <span className="text-[11px] font-bold text-emerald-200/45">
                          LV.{reqLevel}+
                        </span>
                      ) : slotIdx === 0 ? (
                        <span className="text-[11px] font-bold text-emerald-300">
                          ★ STARTER [ACTIVE]
                        </span>
                      ) : mon ? (
                        <button
                          type="button"
                          onClick={() => onToggleSquadMember(mon.speciesId)}
                          className="px-2 py-0.5 rounded-[2px] border border-rose-500/60 hover:bg-rose-500 hover:text-white text-rose-300 text-[11px] font-bold transition-colors cursor-pointer">
                          [REMOVE]
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-cyan-300/80">
                          [READY]
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {unlockedRoster.length > 3 && (
              <div className="w-full px-3.5 py-2 border-b border-emerald-500/25 flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                <input
                  type="text"
                  value={kennelSearch}
                  onChange={(e) => onSetKennelSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Escape') e.stopPropagation();
                  }}
                  placeholder="> filter unlocked..."
                  aria-label="Search unlocked Monster Kennel"
                  className="flex-1 min-w-[110px] px-2 py-1 rounded-[2px] bg-[#050e0b] border border-emerald-500/35 focus:border-emerald-400 text-xs text-emerald-50 placeholder:text-emerald-200/40 outline-none"
                />
                <select
                  value={kennelTierFilter}
                  onChange={(e) =>
                    onSetKennelTierFilter(
                      e.target.value as 'ALL' | Exclude<RarityCategory, 'God'>,
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key !== 'Escape') e.stopPropagation();
                  }}
                  aria-label="Filter Kennel by tier"
                  className="px-1.5 py-1 rounded-[2px] bg-[#050e0b] border border-emerald-500/35 text-xs font-bold text-amber-300 outline-none">
                  <option value="ALL">ALL TIERS</option>
                  <option value="Base">Base</option>
                  <option value="Stage 2">Stage 2</option>
                  <option value="Final">Final</option>
                  <option value="Single">Single</option>
                  <option value="Pseudo">Pseudo</option>
                  <option value="Legend">Legend</option>
                </select>
                <select
                  value={kennelTypeFilter}
                  onChange={(e) =>
                    onSetKennelTypeFilter(
                      e.target.value as 'ALL' | ElementType,
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key !== 'Escape') e.stopPropagation();
                  }}
                  aria-label="Filter Kennel by type"
                  className="px-1.5 py-1 rounded-[2px] bg-[#050e0b] border border-emerald-500/35 text-xs font-bold text-emerald-300 outline-none">
                  <option value="ALL">ALL TYPES</option>
                  {ALL_MONSTER_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="w-full flex-1 min-h-0 overflow-y-auto touch-auto divide-y divide-emerald-500/15">
              {unlockedRoster.length === 0 && (
                <div className="w-full p-5 text-center text-xs text-emerald-200/60">
                  &gt; Enter the Dungeon Portal to select your starter PNGMon.
                </div>
              )}
              {filteredKennelRoster.map((mon) => (
                <KennelRosterRow
                  key={mon.speciesId}
                  speciesId={mon.speciesId}
                  squadSlotIdx={squadSlotBySpeciesId.get(mon.speciesId) ?? -1}
                  nextSlotNumber={activeSquadMonsters.length + 1}
                  maxKennelStartingSlots={maxKennelStartingSlots}
                  canAddMore={
                    activeSquadMonsters.length < maxKennelStartingSlots
                  }
                  dojoLevel={townBonuses.dojoLevel}
                  spriteSrc={getMonsterSpriteSrc(
                    mon.speciesId,
                    ASSETS_MANIFEST,
                  )}
                  onToggle={onToggleSquadMember}
                />
              ))}
            </div>
          </div>
        </MenuOverlay>
      )}

      {isMoveCompilerOpen && (
        <MenuOverlay tone="neutral" zIndex={46}>
          {(() => {
            const validSpeciesId = unlockedRoster.some(
              (u) => u.speciesId === compilerSpeciesId,
            )
              ? compilerSpeciesId
              : unlockedRoster[0]?.speciesId ?? STARTER_SPECIES_ID;
            const selSp = getSpecies(validSpeciesId);
            const equippedSlots = getCustomMoveSlotsForSpecies(
              townSave,
              selSp.id,
              townBonuses.maxMoveUpgrades,
            );
            const learnableMoves = getLearnableMovesForSlot(
              selSp.types,
              compilerActiveSlot,
            );
            const usedUpgrades = equippedSlots.filter(
              (s) => s !== null && s.upgradeId !== null,
            ).length;
            const hasCustom = Boolean(townSave.customMoveLoadouts?.[selSp.id]);
            const selSpBestStat = selSp.baseInt > selSp.baseStr ? 'INT' : 'STR';
            const slotLabels = [
              'LV 1 · NEU',
              'LV 1 · HEAL',
              'OPT · SLOT 3',
              'OPT · SLOT 4',
              'OPT · SLOT 5',
            ];
            const slotFilterHint =
              compilerActiveSlot === 0
                ? `Fixed Neutral Starter — Not Upgradeable (1.0x, Uses ${selSpBestStat})`
                : compilerActiveSlot === 1
                  ? 'Player Healing Skills: 1-Turn Cooldown (1T CD) | Enemy Healing Skills: 4-Turn Cooldown (4T CD)'
                  : 'Optional Auto-Learn Preset (Buffs, Shields & Attacks on Level-Up)';

            return (
              <div className="crt-frame w-full max-w-3xl h-[calc(100dvh-12px)] sm:h-[min(88dvh,700px)] min-h-0 overflow-hidden flex flex-col items-center bg-[#030907] border border-cyan-400/75 rounded-[2px] p-3 sm:p-4 [@media(max-height:520px)]:p-2 gap-2 [@media(max-height:520px)]:gap-1.5">
                <div className="w-full shrink-0 flex items-center justify-between gap-2 pb-1.5 border-b border-emerald-500/25">
                  <div className="min-w-0">
                    <h2 className="crt-display text-base sm:text-xl [@media(max-height:520px)]:text-sm font-bold text-cyan-300 leading-tight">
                      // MOVE_COMPILER (LV.{townBonuses.compilerLevel})
                    </h2>
                    <p className="text-[11px] sm:text-xs text-emerald-200/75">
                      5-Slot Plan · Start Upgrades: {usedUpgrades}/
                      {townBonuses.maxMoveUpgrades}
                      {townBonuses.moveMasteryBonus > 0 && (
                        <span className="text-amber-300 font-bold ml-1.5">
                          · +10% Mastery
                        </span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    autoFocus
                    onClick={onCloseMoveCompiler}
                    className="shrink-0 min-h-[38px] px-3 py-1 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <X size={14} />
                    <span>[DONE]</span>
                  </button>
                </div>

                {unlockedRoster.length > 4 && (
                  <div className="w-full flex items-center gap-1.5">
                    <input
                      type="text"
                      value={compilerSearch}
                      onChange={(e) => onSetCompilerSearch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key !== 'Escape') e.stopPropagation();
                      }}
                      placeholder="Filter monster..."
                      aria-label="Filter Move Compiler monsters"
                      className="flex-1 min-w-0 px-2 py-1 rounded-md bg-slate-900 border border-slate-700 focus:border-cyan-400 text-[11px] text-white placeholder:text-slate-500 outline-none"
                    />
                    <select
                      value={compilerTypeFilter}
                      onChange={(e) =>
                        onSetCompilerTypeFilter(
                          e.target.value as 'ALL' | ElementType,
                        )
                      }
                      onKeyDown={(e) => {
                        if (e.key !== 'Escape') e.stopPropagation();
                      }}
                      aria-label="Filter Move Compiler by type"
                      className="px-1.5 py-1 rounded-md bg-slate-900 border border-slate-700 focus:border-cyan-400 text-[11px] font-bold text-cyan-200 outline-none">
                      <option value="ALL">All Types</option>
                      {ALL_MONSTER_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="w-full overflow-x-auto touch-auto pb-1">
                  <div className="flex items-center gap-1.5 min-w-max">
                    {filteredCompilerRoster.map((u) => {
                      const sp = getSpecies(u.speciesId);
                      const isSel = sp.id === selSp.id;
                      const isCustomized = Boolean(
                        townSave.customMoveLoadouts?.[sp.id],
                      );
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => {
                            onSetCompilerSpeciesId(sp.id);
                            onSetCompilerActiveSlot(1);
                            gameAudio.playCrispClick();
                          }}
                          className={`px-2 py-1.5 rounded-lg border flex items-center gap-1.5 transition-colors shrink-0 ${
                            isSel
                              ? 'bg-cyan-500/25 border-cyan-300 text-white'
                              : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                          }`}>
                          <img
                            src={getMonsterSpriteSrc(sp.id, ASSETS_MANIFEST)}
                            loading="lazy"
                            decoding="async"
                            alt={sp.name}
                            style={{imageRendering: 'auto'}}
                            className="w-7 h-7 object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
                          />
                          <div className="text-left">
                            <div className="text-[10px] font-bold leading-tight flex items-center gap-1">
                              <span>{sp.name}</span>
                              {isCustomized && (
                                <span className="text-fuchsia-300">★</span>
                              )}
                            </div>
                            <div className="text-[8px] text-slate-400">
                              {sp.types.join('/')}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="w-full bg-slate-900/95 border border-cyan-500/40 rounded-lg p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <img
                        src={getMonsterSpriteSrc(selSp.id, ASSETS_MANIFEST)}
                        alt={selSp.name}
                        style={{imageRendering: 'auto'}}
                        className="w-8 h-8 object-contain shrink-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
                      />
                      <span className="text-xs font-bold text-white truncate">
                        {selSp.name}
                      </span>
                      {selSp.types.map((t) => (
                        <span
                          key={t}
                          className={`px-1 rounded border text-[9px] font-bold ${TYPE_BADGE_STYLES[t]}`}>
                          {t}
                        </span>
                      ))}
                    </div>
                    {hasCustom && (
                      <button
                        type="button"
                        onClick={() => onCompilerResetDefaults(selSp.id)}
                        className="shrink-0 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] text-slate-300 font-bold">
                        Reset
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {equippedSlots.map((slot, idx) => {
                      const mv = slot ? getMove(slot.moveId) : null;
                      const upg =
                        mv && slot ? getMoveUpgrade(mv, slot.upgradeId) : null;
                      const isEditing = compilerActiveSlot === idx;
                      return (
                        <button
                          key={`slot-${idx}`}
                          type="button"
                          onClick={() => {
                            onSetCompilerActiveSlot(idx as 0 | 1 | 2 | 3 | 4);
                            gameAudio.playCrispClick();
                          }}
                          className={`p-1.5 rounded-lg border text-left transition-colors ${
                            isEditing
                              ? 'bg-cyan-950/90 border-cyan-300 ring-1 ring-cyan-300'
                              : 'bg-slate-950 border-slate-700 hover:border-slate-500'
                          }`}>
                          <div className="text-[8px] text-slate-400 font-bold flex items-center justify-between gap-0.5">
                            <span className="truncate">{slotLabels[idx]}</span>
                            {mv && (
                              <span
                                className={`px-0.5 rounded border text-[7px] shrink-0 ${ALL_TYPE_BADGE_STYLES[mv.type]}`}>
                                {getMoveTypeDisplayCode(mv.type)}
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-[10px] font-bold truncate mt-0.5 ${
                              mv ? 'text-white' : 'text-cyan-300/80 italic'
                            }`}>
                            {mv ? mv.name : 'Pick on Lv-Up'}
                          </div>
                          <div className="text-[8px] text-amber-300 truncate">
                            {upg
                              ? `★ ${upg.name}`
                              : mv
                                ? getMoveCategoryLabel(mv.category)
                                : 'Live Choice'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const activeSlot = equippedSlots[compilerActiveSlot];
                    if (!activeSlot) {
                      return (
                        <div className="border-t border-slate-800 pt-2 text-[10px] text-cyan-200/90">
                          Slot {compilerActiveSlot + 1} is set to{' '}
                          <span className="font-bold text-cyan-300">
                            Choose on Level-Up
                          </span>
                          . Pick a new skill or stack an upgrade every 2 levels
                          (Lv. 2, 4, 6...)!
                        </div>
                      );
                    }
                    const activeMove = getMove(activeSlot.moveId);
                    if (!isMoveUpgradeable(activeMove)) {
                      return (
                        <div className="border-t border-slate-800 pt-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-bold text-slate-300">
                            Slot 1 ({activeMove.name})
                          </span>
                          <span
                            data-testid="compiler-basic-not-upgradeable-badge"
                            className="px-2 py-0.5 rounded-md bg-slate-800/95 border border-slate-600 text-slate-200 text-[10px] font-bold">
                            Fixed Neutral Starter — Not Upgradeable
                          </span>
                        </div>
                      );
                    }
                    return (
                      <div className="border-t border-slate-800 pt-2">
                        <div className="text-[10px] font-bold text-fuchsia-300 mb-1 flex items-center justify-between">
                          <span>
                            Slot {compilerActiveSlot + 1} Permanent Start
                            Upgrade ({activeMove.name})
                          </span>
                          {townBonuses.maxMoveUpgrades === 0 && (
                            <span className="text-slate-400">
                              Unlock at Compiler Lv.2
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                          {activeMove.upgrade_paths.map((up) => {
                            const selected =
                              activeSlot.upgradeId === up.upgrade_id;
                            return (
                              <button
                                key={up.upgrade_id}
                                type="button"
                                disabled={townBonuses.maxMoveUpgrades === 0}
                                onClick={() =>
                                  onCompilerToggleUpgrade(
                                    selSp.id,
                                    compilerActiveSlot,
                                    up.upgrade_id,
                                  )
                                }
                                className={`p-1.5 rounded border text-left transition-colors ${
                                  selected
                                    ? 'bg-fuchsia-600/35 border-fuchsia-300 text-white'
                                    : townBonuses.maxMoveUpgrades > 0
                                      ? 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-200'
                                      : 'bg-slate-950/50 border-slate-800 text-slate-500 cursor-not-allowed'
                                }`}>
                                <div className="text-[10px] font-bold truncate">
                                  {selected ? '★ ' : ''}
                                  {up.name}
                                </div>
                                <div className="text-[9px] text-slate-300 leading-tight">
                                  {up.description}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="w-full flex items-center justify-between gap-2 text-[10px] font-bold text-slate-400 px-0.5">
                  <span className="truncate">
                    SLOT {compilerActiveSlot + 1}: {slotFilterHint}
                  </span>
                  {compilerActiveSlot >= 2 &&
                    equippedSlots[compilerActiveSlot] !== null && (
                      <button
                        type="button"
                        onClick={() =>
                          onCompilerSetMove(selSp.id, compilerActiveSlot, null)
                        }
                        className="shrink-0 px-2 py-0.5 rounded bg-slate-800 hover:bg-cyan-400 hover:text-slate-950 border border-cyan-500/60 text-cyan-200 text-[9px] font-bold transition-colors">
                        Set Pick on Level-Up
                      </button>
                    )}
                </div>

                <div className="w-full flex-1 min-h-0 overflow-y-auto touch-auto space-y-1.5 pr-1">
                  {compilerActiveSlot >= 2 &&
                    equippedSlots[compilerActiveSlot] === null && (
                      <div className="w-full rounded-lg border border-cyan-400/70 bg-cyan-950/40 p-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-cyan-200">
                            Choose on Level-Up (Active)
                          </div>
                          <div className="text-[10px] text-slate-300">
                            Opens the Skill or Upgrade chooser every 2 levels
                            (Lv. 2, 4, 6...)!
                          </div>
                        </div>
                        <span className="shrink-0 px-2 py-1 rounded bg-cyan-400/20 text-cyan-200 border border-cyan-400/70 text-[10px] font-bold">
                          LIVE
                        </span>
                      </div>
                    )}

                  {learnableMoves.map((mv) => {
                    const equippedIdx = equippedSlots.findIndex(
                      (s) => s !== null && s.moveId === mv.move_id,
                    );
                    const inThisSlot = equippedIdx === compilerActiveSlot;
                    const isFixedSlot0 = compilerActiveSlot === 0;
                    const activeMoveInSlot = equippedSlots[compilerActiveSlot];
                    const blockedByCoreSlot =
                      isFixedSlot0 ||
                      (equippedIdx === 1 &&
                        (!activeMoveInSlot ||
                          !isHealMove(getMove(activeMoveInSlot.moveId))));
                    const scaleLabel = `STR/INT (Uses ${selSpBestStat})`;

                    return (
                      <div
                        key={mv.move_id}
                        className={`w-full rounded-lg border p-2 flex items-center justify-between gap-2 ${
                          inThisSlot
                            ? 'bg-cyan-950/60 border-cyan-400'
                            : equippedIdx >= 0
                              ? 'bg-slate-900/90 border-emerald-500/50'
                              : 'bg-slate-900 border-slate-800'
                        }`}>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white flex flex-wrap items-center gap-1">
                            <span>{mv.name}</span>
                            <span
                              className={`px-1 rounded border text-[9px] ${ALL_TYPE_BADGE_STYLES[mv.type]}`}>
                              {getMoveTypeDisplayCode(mv.type)}
                            </span>
                            <span
                              className={`px-1 rounded border text-[8px] ${getMoveCategoryColor(mv.category)}`}>
                              {getMoveCategoryLabel(mv.category)}
                            </span>
                            {mv.priority && (
                              <span className="px-1 rounded bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[8px]">
                                PRIO
                              </span>
                            )}
                            {mv.base_power > 0 && (
                              <span className="text-[9px] text-slate-400">
                                PWR {mv.base_power / 10} ({scaleLabel})
                                {isMoveOffensive(mv)
                                  ? ` · RNG ${getSkillEffectiveRange(mv)}/${MAX_SKILL_RANGE}`
                                  : ''}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-300 mt-0.5">
                            {mv.summary}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={blockedByCoreSlot}
                          onClick={() =>
                            onCompilerSetMove(
                              selSp.id,
                              compilerActiveSlot,
                              mv.move_id,
                            )
                          }
                          className={`shrink-0 min-h-[34px] px-2 py-1 rounded font-bold text-[10px] whitespace-nowrap transition-colors ${
                            isFixedSlot0
                              ? 'bg-slate-800 text-cyan-200 border border-cyan-400/60 cursor-default'
                              : inThisSlot
                                ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/70'
                                : blockedByCoreSlot
                                  ? 'bg-slate-900 text-slate-500 border border-slate-700 cursor-not-allowed'
                                  : equippedIdx >= 0
                                    ? 'bg-slate-800 hover:bg-cyan-400 hover:text-slate-950 text-emerald-300 border border-emerald-500/60'
                                    : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                          }`}>
                          {isFixedSlot0
                            ? 'FIXED S1'
                            : inThisSlot
                              ? `SLOT ${compilerActiveSlot + 1}`
                              : blockedByCoreSlot
                                ? `IN S${equippedIdx + 1}`
                                : equippedIdx >= 0
                                  ? `SWAP S${equippedIdx + 1}`
                                  : `SET S${compilerActiveSlot + 1}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </MenuOverlay>
      )}
    </>
  );
};
