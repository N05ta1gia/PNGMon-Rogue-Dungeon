// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Scene: `DungeonChoiceModals` (`CanvasLayer`).
 * Contains high-impact dungeon choice & inspection scenes:
 * - InRunMovesModal (5-slot move swap)
 * - EmbrauraBranchModal (11-way DNA branching evolution)
 * - LevelUpChoiceModal (2-step UPGRADE SKILL vs LEARN SKILL + 3 rolled affixes + full-move S2-5 replace)
 * - ChestChoiceModal (Cyber Data Chest 1-of-3 relic draft + Reroll/Salvage)
 * - RecruitReplaceModal (Full-party recruit replacement)
 * - PartyStatsModal (In-Run Party & Monster 6-Stat Telemetry, Ally Tactics, Recorded/Gateway Skills)
 */
import {Activity, Play, RotateCw, Shield, Sparkles, X, Zap} from 'lucide-react';
import React from 'react';
import AnimatedMonsterSprite from '../../AnimatedMonsterSprite';
import {getConfig} from '../../constants';
import {
  ALLY_BEHAVIOR_META,
  ALLY_BEHAVIOR_ORDER,
  AllyBehavior,
  computeMonsterStats,
  EMBRAURA_BRANCH_IDS,
  EMBRAURA_SPECIES_ID,
  formatHpPercent,
  getSpecies,
  ROLE_GROWTH_PROFILES,
} from '../../gameData';
import {
  getChestRerollCost,
  getChestSalvageBaseCe,
  getItem,
  getItemStack,
  getRunItemStatMultipliers,
  getTotalRelicCount,
  RARITY_STYLES,
  RogueliteItem,
} from '../../itemsData';
import {
  computeStackedMoveModifiers,
  EquippedMoveSlot,
  getEffectiveCombatStats,
  getEffectiveMoveCooldown,
  getLearnableMovesForSlot,
  getLearnableMovesForTypes,
  getMove,
  getMoveCategoryColor,
  getMoveCategoryLabel,
  getMoveTypeDisplayCode,
  getStatusDisplayName,
  getStatusPillInfo,
  isHealMove,
  isMoveOffensive,
  isMoveUpgradeable,
  MOVE_SLOT_COUNT,
  MoveDefinition,
  NEUTRAL_BASIC_STRIKE_ID,
} from '../../movesData';
import {TownBonuses} from '../../townData';
import {gameAudio, MenuOverlay} from '../../utils/helper';
import {
  findPartyMemberForBranchEvolution,
  getPartyMemberSlotBadge,
} from '../game/dungeonHelpers';
import {
  ALL_TYPE_BADGE_STYLES,
  ASSETS_MANIFEST,
  getDynamicHpBarTailwindClass,
  getDynamicHpTextTailwindClass,
  HudSnapshot,
  MODAL_ARMING_MS,
  PendingBranchEvolution,
  PendingChestOffer,
  PendingMoveChoice,
  PendingRecruitOffer,
  TYPE_BADGE_STYLES,
} from '../game/dungeonTypes';
import {getMonsterSpriteSrc} from '../game/proceduralMonsterSprites';
import {
  AFFIX_RARITY_META,
  computeSkillAffixEffects,
  formatAffixProgressLabel,
  getCombinedSkillRank,
  getSkillEffectiveRange,
  MAX_SKILL_RANGE,
  SKILL_AFFIX_DEFINITIONS,
  SkillAffixId,
} from '../game/skillAffixes';

export const ModalArmingStrip: React.FC<{
  armKey: string;
  modalArmed: boolean;
}> = ({armKey, modalArmed}) => (
  <div
    data-testid="modal-arming-strip"
    className="w-full flex flex-col gap-1 shrink-0">
    <div className="w-full h-1.5 bg-[#050e0b] overflow-hidden border border-emerald-500/30">
      <div
        key={armKey}
        className={`h-full w-full origin-left ${
          modalArmed
            ? 'bg-emerald-400 transition-colors duration-200'
            : 'bg-cyan-400'
        }`}
        style={
          modalArmed
            ? {transform: 'scaleX(1)'}
            : {animation: `pngmon-arm-fill ${MODAL_ARMING_MS}ms linear forwards`}
        }
      />
    </div>
    <div className="flex items-center justify-between text-[11px] font-bold leading-none">
      <span
        className={
          modalArmed
            ? 'text-emerald-300 transition-colors duration-200'
            : 'text-cyan-300 animate-pulse'
        }>
        {modalArmed
          ? '> READY — SELECT OPTION, THEN CONFIRM'
          : '> ARMING INPUT LOCK...'}
      </span>
      <span className={modalArmed ? 'text-emerald-400' : 'text-amber-300'}>
        {modalArmed ? '[ARMED]' : '[GUARD]'}
      </span>
    </div>
  </div>
);

// ============================================================================
// IN-RUN PARTY 5-SLOT MOVE SWAP MODAL
// ============================================================================

export interface InRunMovesModalProps {
  hud: HudSnapshot;
  partyIdx: number;
  activeSlot: 0 | 1 | 2 | 3 | 4;
  confirmReplace: {
    partyIdx: number;
    slotIdx: 0 | 1 | 2 | 3 | 4;
    moveId: string;
  } | null;
  onSelectPartyIdx: (idx: number) => void;
  onSelectSlot: (slot: 0 | 1 | 2 | 3 | 4) => void;
  onClearConfirmReplace: () => void;
  onEquipMove: (
    partyIdx: number,
    slotIdx: 0 | 1 | 2 | 3 | 4,
    moveId: string,
    confirmedUpgradeLoss?: boolean,
  ) => void;
  onClose: () => void;
}

export const InRunMovesModal: React.FC<InRunMovesModalProps> = ({
  hud,
  partyIdx,
  activeSlot,
  confirmReplace,
  onSelectPartyIdx,
  onSelectSlot,
  onClearConfirmReplace,
  onEquipMove,
  onClose,
}) => {
  const safeIdx =
    hud.party[partyIdx] && hud.party[partyIdx].hp > 0
      ? partyIdx
      : hud.activeIndex;
  const mon = hud.party[safeIdx];
  if (!mon) return null;
  const monEff = getEffectiveCombatStats(mon);
  const monBestOff = monEff.int > monEff.str ? 'INT' : 'STR';
  const activeSlotEquipped =
    activeSlot < 2 || mon.equippedMoves[activeSlot] !== null;
  const safeSlot: 0 | 1 | 2 | 3 | 4 = activeSlotEquipped ? activeSlot : 1;
  const recordedIds = (mon.recordedSkills ?? []).map((r) => r.moveId);
  const recordedSet = new Set(recordedIds);
  const gatewaySet = new Set(mon.extraMoveIds ?? []);
  const combinedExtras = Array.from(
    new Set([...(mon.extraMoveIds ?? []), ...recordedIds]),
  );
  const learnable = getLearnableMovesForSlot(
    mon.types,
    safeSlot,
    combinedExtras,
    true,
  );
  const slotHint =
    safeSlot === 0
      ? `Slot 1: Fixed Neutral Basic Strike (Uses ${monBestOff})`
      : `Slot ${safeSlot + 1}: Swap ${mon.types.join('/')}${mon.extraMoveIds.length > 0 ? ' + Gateway' : ''}${recordedIds.length > 0 ? ' + Archived' : ''} Skill (replaced skills archive at base rank)`;

  return (
    <MenuOverlay tone="neutral" zIndex={50}>
      <div className="crt-frame w-full max-w-3xl h-[calc(100dvh-12px)] sm:h-[min(88dvh,700px)] min-h-0 overflow-hidden flex flex-col items-center bg-[#030907] border border-cyan-400/75 rounded-[2px] p-3 sm:p-4 [@media(max-height:520px)]:p-2 gap-2 [@media(max-height:520px)]:gap-1.5">
        <div className="w-full shrink-0 flex items-center justify-between gap-2 pb-1.5 border-b border-emerald-500/25">
          <div className="min-w-0">
            <h2 className="crt-display text-base sm:text-xl font-bold text-cyan-300 leading-tight">
              // PARTY_MOVES :: {mon.name.toUpperCase()} (LV.{mon.level})
            </h2>
            <p className="text-[11px] text-emerald-200/75">
              {slotHint} · Draft every 2 levels (Lv.2, 4, 6...)
            </p>
          </div>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="shrink-0 min-h-[38px] px-3 py-1 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-xs flex items-center gap-1 cursor-pointer">
            <X size={14} />
            <span>[DONE]</span>
          </button>
        </div>

        {hud.party.length > 1 && (
          <div className="w-full flex flex-wrap gap-1.5">
            {hud.party.map((m, idx) => {
              const mSp = getSpecies(m.speciesId);
              return (
                <button
                  key={m.uid}
                  type="button"
                  onClick={() => {
                    onSelectPartyIdx(idx);
                    onSelectSlot(1);
                    onClearConfirmReplace();
                    gameAudio.playCrispClick();
                  }}
                  className={`px-2 py-1 rounded border text-[10px] font-bold flex items-center gap-1 ${
                    idx === safeIdx
                      ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                      : 'bg-slate-900 text-slate-200 border-slate-700'
                  }`}>
                  <img
                    src={getMonsterSpriteSrc(mSp.id, ASSETS_MANIFEST)}
                    alt={m.name}
                    style={{imageRendering: 'auto'}}
                    className="w-5 h-5 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                  />
                  <span>
                    {m.name} Lv{m.level}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="w-full grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {Array.from({length: MOVE_SLOT_COUNT}).map((_, idx) => {
            const slot = mon.equippedMoves[idx] ?? null;
            const isOpen = idx >= 2 && !slot;
            const mv = slot ? getMove(slot.moveId) : null;
            const rank = mv
              ? getCombinedSkillRank(mv, mon.moveUpgrades, slot?.affixes)
              : 0;
            const isSel = safeSlot === idx;
            return (
              <button
                key={`inrun-slot-${idx}`}
                type="button"
                disabled={isOpen}
                onClick={() => {
                  onSelectSlot(idx as 0 | 1 | 2 | 3 | 4);
                  onClearConfirmReplace();
                  gameAudio.playCrispClick();
                }}
                className={`p-1.5 rounded-lg border text-left transition-colors ${
                  isOpen
                    ? 'bg-slate-950/60 border-dashed border-slate-800 text-slate-500 opacity-60 cursor-not-allowed'
                    : isSel
                      ? 'bg-cyan-950 border-cyan-300 ring-1 ring-cyan-300'
                      : 'bg-slate-900 border-slate-700 hover:border-slate-500'
                }`}>
                <div className="text-[8px] text-slate-400 font-bold flex items-center justify-between gap-0.5">
                  <span>
                    [{idx + 1}]{' '}
                    {idx === 0 ? 'NEU' : idx === 1 ? 'HEAL' : 'SKILL'}
                  </span>
                  {rank > 0 ? (
                    <span className="px-1 rounded bg-amber-400 text-slate-950 text-[7px] font-extrabold">
                      +{rank}
                    </span>
                  ) : (
                    mv && (
                      <span
                        className={`px-0.5 rounded border text-[7px] ${ALL_TYPE_BADGE_STYLES[mv.type]}`}>
                        {getMoveTypeDisplayCode(mv.type)}
                      </span>
                    )
                  )}
                </div>
                <div
                  className={`text-[10px] font-bold truncate mt-0.5 ${
                    isOpen ? 'text-slate-500' : 'text-white'
                  }`}>
                  {isOpen ? 'Open (Lv-Up)' : mv ? mv.name : 'Empty Slot'}
                </div>
              </button>
            );
          })}
        </div>

        {confirmReplace &&
          confirmReplace.partyIdx === safeIdx &&
          confirmReplace.slotIdx === safeSlot &&
          (() => {
            const outSlot = mon.equippedMoves[safeSlot];
            const outMove = outSlot ? getMove(outSlot.moveId) : null;
            const outRank =
              outSlot && outMove
                ? getCombinedSkillRank(
                    outMove,
                    mon.moveUpgrades,
                    outSlot.affixes,
                  )
                : 0;
            const inMove = getMove(confirmReplace.moveId);
            return (
              <div
                data-testid="inrun-move-upgrade-loss-confirm"
                className="w-full rounded-[2px] border border-amber-400 bg-rose-950/85 p-2.5 space-y-2">
                <div className="text-xs font-bold text-amber-200 leading-snug">
                  ⚠ Replacing {outMove?.name ?? 'Active Skill'} (+{outRank}{' '}
                  upgrade{outRank === 1 ? '' : 's'}) with {inMove.name} will
                  reset its upgrades and archive it at base rank!
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="confirm-inrun-move-replace-btn"
                    onClick={() =>
                      onEquipMove(safeIdx, safeSlot, confirmReplace.moveId, true)
                    }
                    className="min-h-[38px] px-2.5 py-1 rounded-[2px] bg-amber-400 hover:bg-amber-300 text-[#030907] font-bold text-xs cursor-pointer">
                    CONFIRM REPLACE (RESET)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearConfirmReplace();
                      gameAudio.playCrispClick();
                    }}
                    className="min-h-[38px] px-2.5 py-1 rounded-[2px] bg-[#030907] hover:bg-emerald-500/15 text-emerald-100 border border-emerald-500/40 font-bold text-xs cursor-pointer">
                    CANCEL
                  </button>
                </div>
              </div>
            );
          })()}

        <div className="w-full flex-1 min-h-0 overflow-y-auto touch-auto space-y-1.5 pr-1">
          {learnable.map((mv) => {
            const eqIdx = mon.equippedMoves.findIndex(
              (s) => s !== null && s.moveId === mv.move_id,
            );
            const inThis = eqIdx === safeSlot;
            const isFixedSlot0 = safeSlot === 0;
            const isArchived = recordedSet.has(mv.move_id);
            const isGateway = gatewaySet.has(mv.move_id);
            const scaleLabel = `STR/INT (Uses ${monBestOff})`;
            return (
              <div
                key={mv.move_id}
                className={`w-full rounded-lg border p-2 flex items-center justify-between gap-2 ${
                  inThis
                    ? 'bg-cyan-950/60 border-cyan-400'
                    : eqIdx >= 0
                      ? 'bg-slate-900/90 border-emerald-500/50'
                      : isArchived
                        ? 'bg-slate-900 border-amber-400/55'
                        : isGateway
                          ? 'bg-slate-900 border-yellow-400/60'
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
                    {isArchived && eqIdx < 0 && (
                      <span className="px-1 rounded bg-amber-400/20 border border-amber-400/70 text-amber-200 text-[8px] font-extrabold">
                        ARCHIVED (BASE)
                      </span>
                    )}
                    {isGateway && (
                      <span className="px-1 rounded bg-yellow-400/20 border border-yellow-300/75 text-yellow-200 text-[8px] font-extrabold">
                        TRIPLE GATEWAY
                      </span>
                    )}
                    {mv.base_power > 0 && (
                      <span className="text-[9px] text-slate-400">
                        PWR {mv.base_power / 10} ({scaleLabel})
                        {isMoveOffensive(mv)
                          ? ` · RNG ${getSkillEffectiveRange(mv, eqIdx >= 0 ? mon.equippedMoves[eqIdx]?.affixes : undefined)}/${MAX_SKILL_RANGE}`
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
                  disabled={isFixedSlot0}
                  onClick={() => onEquipMove(safeIdx, safeSlot, mv.move_id)}
                  className={`shrink-0 min-h-[34px] px-2 py-1 rounded font-bold text-[10px] whitespace-nowrap cursor-pointer ${
                    isFixedSlot0
                      ? 'bg-slate-800 text-cyan-200 border border-cyan-400/60 cursor-default'
                      : inThis
                        ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/70'
                        : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                  }`}>
                  {isFixedSlot0
                    ? 'FIXED [1]'
                    : inThis
                      ? `SLOT ${safeSlot + 1}`
                      : eqIdx >= 0
                        ? `SWAP [${eqIdx + 1}]`
                        : `EQUIP [${safeSlot + 1}]`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </MenuOverlay>
  );
};

// ============================================================================
// EMBRAURA 11-WAY DNA BRANCH EVOLUTION MODAL
// ============================================================================

export interface EmbrauraBranchModalProps {
  hud: HudSnapshot;
  evoChoice: PendingBranchEvolution;
  queueCount: number;
  selectedBranchEvoId: number | null;
  modalArmed: boolean;
  armKey: string;
  isModalArmedNow: () => boolean;
  onSelectBranchId: (id: number) => void;
  onConfirmBranch: (choice: PendingBranchEvolution, targetId: number) => void;
}

export const EmbrauraBranchModal: React.FC<EmbrauraBranchModalProps> = ({
  hud,
  evoChoice,
  queueCount,
  selectedBranchEvoId,
  modalArmed,
  armKey,
  isModalArmedNow,
  onSelectBranchId,
  onConfirmBranch,
}) => {
  const resolved = findPartyMemberForBranchEvolution(hud.party, evoChoice);
  if (!resolved || resolved.member.speciesId !== EMBRAURA_SPECIES_ID) {
    return null;
  }
  const {member, memberIdx} = resolved;
  const slotBadge = getPartyMemberSlotBadge(member, memberIdx, hud.activeIndex);
  const isLeaderMember = memberIdx === hud.activeIndex;
  const slotBadgeClass = member.isRunStarter
    ? 'bg-amber-400/20 border-amber-300 text-amber-200'
    : isLeaderMember
      ? 'bg-cyan-500/20 border-cyan-300 text-cyan-200'
      : 'bg-emerald-500/20 border-emerald-400 text-emerald-200';
  const relicMults = getRunItemStatMultipliers(hud.runItems);
  const selectedBranchSp =
    selectedBranchEvoId !== null ? getSpecies(selectedBranchEvoId) : null;
  const canConfirmBranch = modalArmed && selectedBranchSp !== null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`DNA Branch Evolution — Choose ${member.name} [${slotBadge}] Final Form`}
      data-overlay-container=""
      data-playground-modal="true"
      data-testid="embraura-branch-modal"
      style={{
        paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed inset-0 z-[56] bg-[#020605]/92 flex items-center justify-center p-1.5 sm:p-3 overflow-hidden touch-auto">
      <div className="crt-frame crt-frame-cyan w-full max-w-4xl h-[calc(100dvh-12px)] sm:h-[min(90dvh,700px)] min-h-0 flex flex-col items-center bg-[#030907] border border-cyan-400/80 rounded-[2px] p-2.5 sm:p-4 gap-2 overflow-hidden">
        <ModalArmingStrip armKey={armKey} modalArmed={modalArmed} />

        <div className="w-full flex items-center justify-between gap-2 pb-1.5 border-b border-emerald-500/25 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 [@media(max-height:500px)]:w-9 [@media(max-height:500px)]:h-9 rounded-[2px] bg-[#050e0b] border border-cyan-400/50 flex items-center justify-center shrink-0 overflow-hidden">
              <AnimatedMonsterSprite
                speciesId={member.speciesId}
                src={getMonsterSpriteSrc(member.speciesId, ASSETS_MANIFEST)}
                size={48}
                drawShadow={false}
                alt={member.name}
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-cyan-300 tracking-wide">
                <span>
                  // LV.{member.level} DNA_CONVERGENCE :: #044{' '}
                  {member.name.toUpperCase()}
                </span>
                <span
                  data-testid="embraura-slot-badge"
                  className={`px-1.5 py-0.5 rounded-[2px] border text-[10px] font-extrabold leading-none ${slotBadgeClass}`}>
                  [{slotBadge}]
                </span>
                {queueCount > 1 && (
                  <span
                    data-testid="embraura-queue-count"
                    className="px-1.5 py-0.5 rounded-[2px] border border-amber-400/70 bg-amber-950/60 text-amber-200 text-[10px] font-bold leading-none">
                    1 / {queueCount} QUEUED
                  </span>
                )}
              </div>
              <h2 className="crt-display text-sm sm:text-xl [@media(max-height:500px)]:text-sm font-bold text-amber-300 leading-tight truncate">
                {member.name.toUpperCase()} [{slotBadge}] — SELECT &amp; CONFIRM
                DNA FORM
              </h2>
            </div>
          </div>
        </div>

        <div className="w-full flex-1 min-h-0 overflow-y-auto touch-auto grid grid-cols-1 min-[480px]:grid-cols-2 min-[680px]:grid-cols-3 min-[900px]:grid-cols-4 gap-2 pr-1">
          {EMBRAURA_BRANCH_IDS.map((branchId) => {
            const bSp = getSpecies(branchId);
            const bStats = computeMonsterStats(
              branchId,
              member.level,
              member.dojoLevel,
              relicMults,
            );
            const isSelected = selectedBranchEvoId === branchId;
            return (
              <button
                key={branchId}
                type="button"
                disabled={!modalArmed}
                data-testid={`branch-evo-${branchId}`}
                aria-pressed={isSelected}
                onClick={() => {
                  if (!isModalArmedNow()) return;
                  onSelectBranchId(branchId);
                  gameAudio.playCrispClick();
                }}
                className={`rounded-xl border-2 p-2 text-left flex flex-col gap-1.5 transition-all ${
                  !modalArmed
                    ? 'border-slate-800 bg-slate-900/60 opacity-65 cursor-not-allowed'
                    : isSelected
                      ? 'border-amber-300 bg-cyan-950/85 ring-2 ring-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.45)] cursor-pointer'
                      : 'border-slate-700 hover:border-cyan-300 bg-slate-900/95 hover:bg-cyan-950/45 cursor-pointer'
                }`}>
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-11 h-11 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                    <AnimatedMonsterSprite
                      speciesId={branchId}
                      src={getMonsterSpriteSrc(branchId, ASSETS_MANIFEST)}
                      size={52}
                      drawShadow={false}
                      alt={bSp.name}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate flex items-center justify-between gap-1">
                      <span className="truncate">
                        #{bSp.id} {bSp.name}
                      </span>
                      {isSelected && (
                        <span className="px-1 rounded bg-amber-400 text-slate-950 text-[8px] font-extrabold shrink-0">
                          PICKED
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 mt-0.5">
                      {bSp.types.map((t) => (
                        <span
                          key={t}
                          className={`px-1 rounded border text-[8px] font-bold ${TYPE_BADGE_STYLES[t]}`}>
                          {t}
                        </span>
                      ))}
                      <span className="px-1 rounded bg-slate-800 text-amber-300 text-[8px] font-bold uppercase">
                        {bSp.role}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1 text-[9px] font-bold bg-slate-950/90 rounded px-1.5 py-1 border border-slate-800">
                  <span className="text-emerald-300">HP {bStats.hpStat}</span>
                  <span className="text-orange-300">STR {bStats.str}</span>
                  <span className="text-blue-300">DEF {bStats.def}</span>
                  <span className="text-sky-300">INT {bStats.int}</span>
                  <span className="text-indigo-300">WIL {bStats.wil}</span>
                  <span className="text-yellow-300">SPD {bStats.spd}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="w-full pt-1 border-t border-slate-800 shrink-0">
          <button
            type="button"
            disabled={!canConfirmBranch}
            data-testid="confirm-branch-evo-button"
            onClick={() => {
              if (!canConfirmBranch || !selectedBranchSp) return;
              onConfirmBranch(evoChoice, selectedBranchSp.id);
            }}
            className={`w-full min-h-[46px] [@media(max-height:500px)]:min-h-[40px] px-4 py-2 rounded-lg font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors ${
              canConfirmBranch
                ? 'bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 hover:from-cyan-300 hover:to-amber-200 text-slate-950 shadow-lg cursor-pointer'
                : 'bg-slate-900 text-slate-400 border border-slate-700 cursor-not-allowed'
            }`}>
            <Sparkles size={15} />
            <span>
              {!modalArmed
                ? 'Reviewing Evolution Options...'
                : selectedBranchSp
                  ? `Confirm Evolution: Evolve ${member.name} [${slotBadge}] into ${selectedBranchSp.name}`
                  : `Tap a DNA Form Above to Select for ${member.name} [${slotBadge}]`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2-STEP LEVEL-UP MODAL (UPGRADE SKILL vs LEARN SKILL)
// ============================================================================

export type LevelUpOptionSelection =
  | {kind: 'NEW_SKILL'; moveId: string; label: string}
  | {
      kind: 'AFFIX';
      slotIndex: number;
      moveId: string;
      affixId: SkillAffixId;
      label: string;
    }
  | null;

export interface LevelUpChoiceModalProps {
  hud: HudSnapshot;
  choice: PendingMoveChoice;
  levelUpStep: 'CHOICE' | 'UPGRADE' | 'SKILL';
  selectedOption: LevelUpOptionSelection;
  selectedSkillSlot: number | null;
  selectedReplaceSlot: number | null;
  modalArmed: boolean;
  armKey: string;
  isModalArmedNow: () => boolean;
  onSetStep: (step: 'CHOICE' | 'UPGRADE' | 'SKILL') => void;
  onSetSelectedOption: (opt: LevelUpOptionSelection) => void;
  onSetSelectedSkillSlot: (slot: number | null) => void;
  onSetSelectedReplaceSlot: (slot: number | null) => void;
  onPickAuto: (choice: PendingMoveChoice) => void;
  onPickNewSkill: (
    choice: PendingMoveChoice,
    moveId: string,
    replaceSlotIdx?: number | null,
  ) => void;
  onPickAffix: (
    choice: PendingMoveChoice,
    slotIndex: number,
    affixId: SkillAffixId,
  ) => void;
}

export const LevelUpChoiceModal: React.FC<LevelUpChoiceModalProps> = ({
  hud,
  choice,
  levelUpStep,
  selectedOption,
  selectedSkillSlot,
  selectedReplaceSlot,
  modalArmed,
  armKey,
  isModalArmedNow,
  onSetStep,
  onSetSelectedOption,
  onSetSelectedSkillSlot,
  onSetSelectedReplaceSlot,
  onPickAuto,
  onPickNewSkill,
  onPickAffix,
}) => {
  const member = hud.party.find((m) => m.uid === choice.partyUid);
  if (!member) return null;
  const mSp = getSpecies(member.speciesId);
  const openIdx = member.equippedMoves.findIndex((s) => s === null);
  const isFullMoves = openIdx < 0;
  const equippedList = member.equippedMoves.filter(
    (s): s is EquippedMoveSlot => s !== null,
  );
  const usedIds = new Set(equippedList.map((s) => s.moveId));
  const recordedIdSet = new Set(
    (member.recordedSkills ?? []).map((r) => r.moveId),
  );
  const gatewayIdSet = new Set(member.extraMoveIds ?? []);
  const remainingMoves = getLearnableMovesForTypes(
    member.types,
    member.extraMoveIds,
  )
    .filter(
      (m) => m.move_id !== NEUTRAL_BASIC_STRIKE_ID && !usedIds.has(m.move_id),
    )
    .sort((a, b) => {
      const aRec = recordedIdSet.has(a.move_id) ? 1 : 0;
      const bRec = recordedIdSet.has(b.move_id) ? 1 : 0;
      return aRec - bRec;
    });
  const hasNewSkillSection = remainingMoves.length > 0;
  const upgradeableSkillEntries = member.equippedMoves
    .map((slot, slotIdx) => ({
      slot,
      slotIdx,
      mv: slot ? getMove(slot.moveId) : null,
    }))
    .filter(
      (
        item,
      ): item is {
        slot: EquippedMoveSlot;
        slotIdx: number;
        mv: MoveDefinition;
      } =>
        item.slot !== null &&
        item.slotIdx > 0 &&
        item.mv !== null &&
        isMoveUpgradeable(item.mv),
    );
  const hasUpgradeSection = upgradeableSkillEntries.length > 0;
  const activeSkillSlot =
    selectedSkillSlot !== null &&
    upgradeableSkillEntries.some((e) => e.slotIdx === selectedSkillSlot)
      ? selectedSkillSlot
      : upgradeableSkillEntries[0]?.slotIdx ?? null;
  const activeSkillEntry =
    upgradeableSkillEntries.find((e) => e.slotIdx === activeSkillSlot) ?? null;
  const activeRolledAffixes: SkillAffixId[] = activeSkillEntry
    ? choice.rolledAffixesBySlot?.[activeSkillEntry.slotIdx] ?? []
    : [];
  const needsReplaceSlot = isFullMoves && selectedOption?.kind === 'NEW_SKILL';
  const validReplaceSlot =
    selectedReplaceSlot !== null &&
    selectedReplaceSlot >= 1 &&
    selectedReplaceSlot < MOVE_SLOT_COUNT &&
    member.equippedMoves[selectedReplaceSlot] !== null;
  const replaceTargetSlot = validReplaceSlot
    ? member.equippedMoves[selectedReplaceSlot!]
    : null;
  const replaceTargetMove = replaceTargetSlot
    ? getMove(replaceTargetSlot.moveId)
    : null;
  const canConfirmLevelUp =
    modalArmed &&
    selectedOption !== null &&
    (!needsReplaceSlot || validReplaceSlot);
  const prevLvl = Math.max(1, choice.newLevel - 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Level Up Lv.${prevLvl} to Lv.${choice.newLevel}`}
      data-overlay-container=""
      data-playground-modal="true"
      data-testid="level-up-choice-modal"
      style={{
        paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed inset-0 z-[55] bg-[#020605]/92 flex items-center justify-center p-1.5 sm:p-3 overflow-hidden touch-auto">
      <div
        className={`crt-frame crt-frame-amber w-full ${
          levelUpStep === 'CHOICE' ? 'max-w-lg' : 'max-w-3xl'
        } max-h-[calc(100dvh-12px)] sm:max-h-[calc(100dvh-24px)] min-h-0 flex flex-col items-center bg-[#030907] border border-amber-400/80 rounded-[2px] p-2.5 sm:p-4 gap-2 [@media(max-height:520px)]:gap-1.5 overflow-hidden`}>
        <ModalArmingStrip armKey={armKey} modalArmed={modalArmed} />

        {levelUpStep === 'CHOICE' && (
          <div
            data-testid="level-up-step-choice"
            className="w-full flex flex-col items-center gap-3 [@media(max-height:450px)]:gap-2">
            <div className="w-full flex items-center justify-between gap-2 pb-2 border-b border-emerald-500/25">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-12 h-12 sm:w-14 sm:h-14 [@media(max-height:450px)]:w-10 [@media(max-height:450px)]:h-10 rounded-[2px] bg-[#050e0b] border border-amber-400/50 flex items-center justify-center shrink-0 overflow-hidden">
                  <AnimatedMonsterSprite
                    speciesId={mSp.id}
                    src={getMonsterSpriteSrc(mSp.id, ASSETS_MANIFEST)}
                    size={54}
                    drawShadow={false}
                    alt={member.name}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-amber-300 tracking-wider">
                    // LEVEL_UP
                  </div>
                  <h2 className="crt-display text-base sm:text-xl [@media(max-height:450px)]:text-sm font-bold text-white leading-tight truncate">
                    {member.name}{' '}
                    <span className="text-cyan-300">
                      Lv.{prevLvl} → {choice.newLevel}
                    </span>
                  </h2>
                  <div className="flex flex-wrap items-center gap-1 mt-0.5">
                    {member.types.map((t) => (
                      <span
                        key={t}
                        className={`px-1 rounded-[2px] border text-[9px] font-bold ${TYPE_BADGE_STYLES[t]}`}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={!modalArmed}
                data-testid="auto-pick-move-button"
                onClick={() => onPickAuto(choice)}
                className={`shrink-0 min-h-[38px] px-2.5 py-1 rounded-[2px] font-bold text-xs flex items-center gap-1 transition-colors whitespace-nowrap ${
                  modalArmed
                    ? 'bg-[#0f2a52] hover:bg-amber-400 hover:text-[#030907] text-amber-300 border border-amber-400/70 cursor-pointer'
                    : 'bg-[#050e0b] text-slate-500 border border-slate-800 cursor-not-allowed'
                }`}>
                <Sparkles size={13} />
                <span>Auto</span>
              </button>
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 [@media(max-height:450px)]:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!modalArmed || !hasUpgradeSection}
                data-testid="level-up-gate-upgrade"
                onClick={() => {
                  if (!isModalArmedNow() || !hasUpgradeSection) return;
                  onSetSelectedOption(null);
                  onSetSelectedReplaceSlot(null);
                  onSetStep('UPGRADE');
                  gameAudio.playConfirmSelect();
                }}
                className={`min-h-[96px] [@media(max-height:450px)]:min-h-[72px] p-3.5 [@media(max-height:450px)]:p-2.5 rounded-[2px] border-2 flex flex-col items-center justify-center text-center gap-1.5 transition-all ${
                  !modalArmed || !hasUpgradeSection
                    ? 'bg-[#050e0b] border-slate-800 text-slate-500 opacity-60 cursor-not-allowed'
                    : 'bg-[#0f2a52]/85 hover:bg-amber-400 text-amber-200 hover:text-[#030907] border-amber-400 cursor-pointer group'
                }`}>
                <div className="crt-display text-base sm:text-lg font-extrabold tracking-wide flex items-center gap-1.5">
                  <Sparkles size={16} />
                  <span>UPGRADE SKILL</span>
                </div>
                <div className="text-[11px] font-semibold text-slate-200 group-hover:text-[#030907] leading-snug">
                  Roll 3 affixes for an equipped skill
                </div>
              </button>

              <button
                type="button"
                disabled={!modalArmed || !hasNewSkillSection}
                data-testid="level-up-gate-skill"
                onClick={() => {
                  if (!isModalArmedNow() || !hasNewSkillSection) return;
                  onSetSelectedOption(null);
                  onSetSelectedReplaceSlot(null);
                  onSetStep('SKILL');
                  gameAudio.playConfirmSelect();
                }}
                className={`min-h-[96px] [@media(max-height:450px)]:min-h-[72px] p-3.5 [@media(max-height:450px)]:p-2.5 rounded-[2px] border-2 flex flex-col items-center justify-center text-center gap-1.5 transition-all ${
                  !modalArmed || !hasNewSkillSection
                    ? 'bg-[#050e0b] border-slate-800 text-slate-500 opacity-60 cursor-not-allowed'
                    : 'bg-[#0f2a52]/85 hover:bg-[#22d3ee] text-[#22d3ee] hover:text-[#030907] border-[#22d3ee] cursor-pointer group'
                }`}>
                <div className="crt-display text-base sm:text-lg font-extrabold tracking-wide flex items-center gap-1.5">
                  <Zap size={16} />
                  <span>LEARN SKILL</span>
                </div>
                <div className="text-[11px] font-semibold text-slate-200 group-hover:text-[#030907] leading-snug">
                  {hasNewSkillSection
                    ? 'Draft a new move (or replace Slots 2–5)'
                    : 'All learnable moves equipped'}
                </div>
              </button>
            </div>
          </div>
        )}

        {levelUpStep === 'UPGRADE' && (
          <>
            <div className="w-full flex items-center justify-between gap-2 pb-1.5 border-b border-emerald-500/25 shrink-0">
              <button
                type="button"
                data-testid="level-up-back-btn"
                onClick={() => {
                  onSetSelectedOption(null);
                  onSetStep('CHOICE');
                  gameAudio.playCrispClick();
                }}
                className="shrink-0 min-h-[36px] px-2.5 py-1 rounded-[2px] bg-[#0f2a52] hover:bg-[#22d3ee] text-[#22d3ee] hover:text-[#030907] border border-[#22d3ee]/70 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap">
                ← BACK
              </button>
              <div className="min-w-0 text-center flex-1">
                <h2 className="crt-display text-sm sm:text-base font-bold text-amber-300 truncate">
                  UPGRADE SKILL · {member.name} (Lv.{choice.newLevel})
                </h2>
              </div>
              <span className="shrink-0 text-[10px] font-bold text-slate-400 hidden sm:inline">
                3 AFFIX ROLLS
              </span>
            </div>

            <div
              data-testid="level-up-step-upgrade"
              className="w-full flex-1 min-h-0 overflow-y-auto touch-auto space-y-2.5 pr-0.5">
              <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {upgradeableSkillEntries.map(({slot, slotIdx, mv}) => {
                  const isActiveTab = slotIdx === activeSkillSlot;
                  const rank = getCombinedSkillRank(
                    mv,
                    member.moveUpgrades,
                    slot.affixes,
                  );
                  const effRng = getSkillEffectiveRange(mv, slot.affixes);
                  const hasPickedOnThisSkill =
                    selectedOption?.kind === 'AFFIX' &&
                    selectedOption.slotIndex === slotIdx;

                  return (
                    <button
                      key={`lvl-skill-tab-${slotIdx}`}
                      type="button"
                      data-testid={`level-up-skill-tab-${slotIdx}`}
                      onClick={() => {
                        onSetSelectedSkillSlot(slotIdx);
                        gameAudio.playCrispClick();
                      }}
                      className={`p-2 rounded-[2px] border text-left transition-colors cursor-pointer ${
                        isActiveTab
                          ? 'bg-[#0f2a52] border-amber-300 ring-1 ring-amber-300 text-white'
                          : hasPickedOnThisSkill
                            ? 'bg-emerald-950/70 border-emerald-400 text-emerald-100'
                            : 'bg-[#050e0b] hover:bg-[#0b1f3b] border-emerald-500/35 text-slate-200'
                      }`}>
                      <div className="flex items-center justify-between gap-1 text-[9.5px] font-bold">
                        <span className="text-cyan-300">
                          S{slotIdx + 1} · {getMoveTypeDisplayCode(mv.type)}
                        </span>
                        {rank > 0 && (
                          <span className="px-1 rounded-[2px] bg-amber-400 text-[#030907] font-extrabold">
                            +{rank}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold truncate mt-0.5 text-white">
                        {mv.name}
                      </div>
                      {isMoveOffensive(mv) && (
                        <div className="text-[9.5px] text-cyan-300 font-bold">
                          RNG {effRng}/{MAX_SKILL_RANGE}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {activeSkillEntry &&
                (() => {
                  const {slot, slotIdx, mv} = activeSkillEntry;
                  return activeRolledAffixes.length === 0 ? (
                    <div className="text-xs text-slate-400 py-4 text-center">
                      All affixes for {mv.name} are maxed — pick another skill
                      tab above.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 min-[520px]:grid-cols-3 gap-1.5 sm:gap-2">
                      {activeRolledAffixes.map((affixId) => {
                        const def = SKILL_AFFIX_DEFINITIONS[affixId];
                        const rMeta = AFFIX_RARITY_META[def.rarity];
                        const progressLabel = formatAffixProgressLabel(
                          mv,
                          slot.affixes,
                          affixId,
                        );
                        const isSelected =
                          selectedOption?.kind === 'AFFIX' &&
                          selectedOption.slotIndex === slotIdx &&
                          selectedOption.affixId === affixId;

                        return (
                          <button
                            key={`affix-${slotIdx}-${affixId}`}
                            type="button"
                            disabled={!modalArmed}
                            aria-pressed={isSelected}
                            data-testid={`upgrade-affix-${slotIdx}-${affixId}`}
                            onClick={() => {
                              if (!isModalArmedNow()) return;
                              onSetSelectedReplaceSlot(null);
                              onSetSelectedOption({
                                kind: 'AFFIX',
                                slotIndex: slotIdx,
                                moveId: mv.move_id,
                                affixId,
                                label: `${mv.name}: ${def.name}`,
                              });
                              gameAudio.playCrispClick();
                            }}
                            className={`min-h-[84px] [@media(max-height:450px)]:min-h-[66px] p-2.5 rounded-[2px] border-2 text-left transition-all flex flex-col justify-between gap-1.5 ${
                              !modalArmed
                                ? 'bg-[#050e0b]/60 border-slate-800 text-slate-500 opacity-65 cursor-not-allowed'
                                : isSelected
                                  ? `${rMeta.selectedClass} text-white cursor-pointer`
                                  : `${rMeta.borderClass} text-white cursor-pointer`
                            }`}>
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={`px-1 py-0 rounded-[2px] border text-[9px] font-extrabold tracking-wide ${rMeta.badgeClass}`}>
                                  {rMeta.label}
                                </span>
                                <span className="px-1 py-0 rounded-[2px] bg-[#030907] border border-slate-700 text-[9px] font-bold text-cyan-200 whitespace-nowrap">
                                  {progressLabel}
                                </span>
                              </div>
                              <div
                                className={`text-xs font-bold leading-tight ${rMeta.titleClass}`}>
                                {def.name}
                              </div>
                              <div className="text-[10.5px] text-slate-200 leading-snug">
                                {def.description}
                              </div>
                            </div>
                            <div
                              className={`w-full py-0.5 rounded-[2px] text-center text-[9.5px] font-extrabold ${
                                isSelected
                                  ? 'bg-amber-400 text-[#030907]'
                                  : 'bg-[#030907]/90 border border-slate-700 text-slate-300'
                              }`}>
                              {isSelected ? '★ SELECTED' : def.shortTag}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
            </div>
          </>
        )}

        {levelUpStep === 'SKILL' && (
          <>
            <div className="w-full flex items-center justify-between gap-2 pb-1.5 border-b border-emerald-500/25 shrink-0">
              <button
                type="button"
                data-testid="level-up-back-btn"
                onClick={() => {
                  onSetSelectedOption(null);
                  onSetSelectedReplaceSlot(null);
                  onSetStep('CHOICE');
                  gameAudio.playCrispClick();
                }}
                className="shrink-0 min-h-[36px] px-2.5 py-1 rounded-[2px] bg-[#0f2a52] hover:bg-[#22d3ee] text-[#22d3ee] hover:text-[#030907] border border-[#22d3ee]/70 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap">
                ← BACK
              </button>
              <div className="min-w-0 text-center flex-1">
                <h2 className="crt-display text-sm sm:text-base font-bold text-cyan-300 truncate">
                  LEARN SKILL · {member.name} (Lv.{choice.newLevel})
                </h2>
              </div>
              <span className="shrink-0 px-1.5 py-0.5 rounded-[2px] bg-[#0f2a52] border border-cyan-400/50 text-cyan-200 text-[10px] font-bold">
                {isFullMoves ? '5/5 FULL' : `SLOT ${openIdx + 1}/5`}
              </span>
            </div>

            <div
              data-testid="level-up-step-skill"
              className="w-full flex-1 min-h-0 overflow-y-auto touch-auto space-y-2.5 pr-0.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {remainingMoves.map((mv) => {
                  const isOff = isMoveOffensive(mv);
                  const baseRng = getSkillEffectiveRange(mv);
                  const baseCd = getEffectiveMoveCooldown(mv);
                  const isArchived = recordedIdSet.has(mv.move_id);
                  const isGateway = gatewayIdSet.has(mv.move_id);
                  const isSelected =
                    selectedOption?.kind === 'NEW_SKILL' &&
                    selectedOption.moveId === mv.move_id;

                  return (
                    <button
                      key={mv.move_id}
                      type="button"
                      disabled={!modalArmed}
                      aria-pressed={isSelected}
                      data-testid={`learn-skill-${mv.move_id}`}
                      onClick={() => {
                        if (!isModalArmedNow()) return;
                        onSetSelectedOption({
                          kind: 'NEW_SKILL',
                          moveId: mv.move_id,
                          label: `Learn ${mv.name}`,
                        });
                        gameAudio.playCrispClick();
                      }}
                      className={`w-full min-h-[60px] rounded-[2px] border-2 p-2 text-left flex flex-col justify-between gap-1 transition-colors ${
                        !modalArmed
                          ? 'border-slate-800 bg-[#050e0b]/60 opacity-65 cursor-not-allowed'
                          : isSelected
                            ? 'border-cyan-300 bg-cyan-950/85 ring-1 ring-cyan-300 cursor-pointer'
                            : 'border-cyan-500/35 hover:border-cyan-300 bg-[#050e0b] hover:bg-[#0f2a52]/70 cursor-pointer'
                      }`}>
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <div className="flex flex-wrap items-center gap-1 min-w-0">
                          <span className="text-xs font-bold text-white truncate">
                            {mv.name}
                          </span>
                          <span
                            className={`px-1 rounded-[2px] border text-[9px] font-bold ${ALL_TYPE_BADGE_STYLES[mv.type]}`}>
                            {getMoveTypeDisplayCode(mv.type)}
                          </span>
                          {isGateway && (
                            <span className="px-1 rounded-[2px] bg-yellow-400/20 border border-yellow-300/75 text-yellow-200 text-[8px] font-extrabold">
                              GATEWAY
                            </span>
                          )}
                          {isArchived && (
                            <span className="px-1 rounded-[2px] bg-amber-400/20 border border-amber-400/70 text-amber-200 text-[8px] font-extrabold">
                              SAVED
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 text-[9.5px] font-bold shrink-0">
                          {mv.base_power > 0 && (
                            <span className="text-amber-300">
                              P{mv.base_power / 10}
                            </span>
                          )}
                          {isOff && (
                            <span className="text-cyan-300">R{baseRng}</span>
                          )}
                          {baseCd > 0 && (
                            <span className="text-rose-300">{baseCd}T</span>
                          )}
                        </div>
                      </div>
                      <div className="text-[10.5px] text-slate-300 leading-snug line-clamp-1">
                        {mv.summary}
                      </div>
                    </button>
                  );
                })}
              </div>

              {isFullMoves && (
                <div
                  data-testid="level-up-replace-slot-picker"
                  className="w-full rounded-[2px] border border-amber-400/75 bg-[#0a162c] p-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold">
                    <span className="text-amber-300">
                      REPLACE ACTIVE SLOT (SLOTS 2–5)
                    </span>
                    <span
                      data-testid="level-up-replace-warning"
                      className="text-slate-200 text-[10px]">
                      Replaced skill moves to Skill Menu (P) at base rank.
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((slotIdx) => {
                      const activeSlot = member.equippedMoves[slotIdx];
                      if (!activeSlot) return null;
                      const curMv = getMove(activeSlot.moveId);
                      const curRank = getCombinedSkillRank(
                        curMv,
                        member.moveUpgrades,
                        activeSlot.affixes,
                      );
                      const isPickedSlot = selectedReplaceSlot === slotIdx;
                      return (
                        <button
                          key={`replace-slot-${slotIdx}`}
                          type="button"
                          disabled={!modalArmed}
                          aria-pressed={isPickedSlot}
                          data-testid={`level-up-replace-slot-${slotIdx}`}
                          onClick={() => {
                            if (!isModalArmedNow()) return;
                            onSetSelectedReplaceSlot(slotIdx);
                            gameAudio.playCrispClick();
                          }}
                          className={`min-h-[56px] p-1.5 rounded-[2px] border-2 text-left flex flex-col justify-between transition-all ${
                            !modalArmed
                              ? 'border-slate-800 bg-[#050e0b]/60 opacity-65 cursor-not-allowed'
                              : isPickedSlot
                                ? 'border-amber-300 bg-amber-950/75 ring-1 ring-amber-300 text-white cursor-pointer'
                                : 'border-cyan-500/40 hover:border-amber-300 bg-[#050912] hover:bg-[#0f2a52]/80 text-slate-100 cursor-pointer'
                          }`}>
                          <div className="flex items-center justify-between gap-1 text-[9.5px] font-bold">
                            <span className="text-cyan-300">
                              SLOT {slotIdx + 1}
                            </span>
                            <span
                              className={
                                curRank > 0
                                  ? 'text-rose-300'
                                  : 'text-emerald-300'
                              }>
                              {curRank > 0 ? `+${curRank}` : 'BASE'}
                            </span>
                          </div>
                          <div className="text-[11px] font-bold text-white truncate">
                            {curMv.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {levelUpStep !== 'CHOICE' && (
          <div className="w-full pt-1 border-t border-emerald-500/25 shrink-0">
            <button
              type="button"
              disabled={!canConfirmLevelUp}
              data-testid="confirm-level-up-button"
              onClick={() => {
                if (!canConfirmLevelUp || !selectedOption) return;
                if (selectedOption.kind === 'NEW_SKILL') {
                  onPickNewSkill(
                    choice,
                    selectedOption.moveId,
                    needsReplaceSlot ? selectedReplaceSlot : null,
                  );
                } else {
                  onPickAffix(
                    choice,
                    selectedOption.slotIndex,
                    selectedOption.affixId,
                  );
                }
              }}
              className={`w-full min-h-[48px] [@media(max-height:450px)]:min-h-[42px] px-4 py-2 rounded-[2px] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors ${
                canConfirmLevelUp
                  ? 'bg-amber-400 hover:bg-amber-300 text-[#030907] cursor-pointer'
                  : 'bg-[#050e0b] text-slate-400 border border-slate-700 cursor-not-allowed'
              }`}>
              <Sparkles size={15} />
              <span>
                {!modalArmed
                  ? 'Arming...'
                  : needsReplaceSlot && !validReplaceSlot
                    ? 'Select Slot 2–5 to Replace'
                    : needsReplaceSlot && replaceTargetMove
                      ? `Confirm: Learn ${getMove(selectedOption!.moveId).name} (Replace ${replaceTargetMove.name})`
                      : selectedOption
                        ? `Confirm: ${selectedOption.label}`
                        : levelUpStep === 'UPGRADE'
                          ? 'Select an Affix Card Above'
                          : 'Select a Skill Above'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// CYBER DATA CHEST RELIC DRAFT MODAL
// ============================================================================

export interface ChestChoiceModalProps {
  floor: number;
  score: number;
  hud: HudSnapshot;
  townBonuses: TownBonuses;
  offer: PendingChestOffer;
  selectedChestItemId: string | null;
  modalArmed: boolean;
  armKey: string;
  isModalArmedNow: () => boolean;
  onSelectChestItemId: (id: string) => void;
  onConfirmSelectItem: (item: RogueliteItem) => void;
  onReroll: () => void;
  onSalvage: () => void;
}

export const ChestChoiceModal: React.FC<ChestChoiceModalProps> = ({
  floor,
  score,
  hud,
  townBonuses,
  offer,
  selectedChestItemId,
  modalArmed,
  armKey,
  isModalArmedNow,
  onSelectChestItemId,
  onConfirmSelectItem,
  onReroll,
  onSalvage,
}) => {
  const rerollCost = getChestRerollCost(floor, offer.rerollsUsed, hud.runItems);
  const canReroll = modalArmed && score >= rerollCost;
  const c9Stacks = getItemStack(hud.runItems, 'C9');
  const salvageCe = Math.max(
    1,
    Math.round(
      getChestSalvageBaseCe(floor, offer.tier) *
        townBonuses.ceMult *
        (1 + getItemStack(hud.runItems, 'L5') * 0.25),
    ),
  );
  const selectedChestItem =
    offer.choices.find((it) => it.id === selectedChestItemId) ?? null;
  const canConfirmChest = modalArmed && selectedChestItem !== null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Data Cache Chest — Pick 1 of 3 Items"
      data-overlay-container=""
      data-playground-modal="true"
      data-testid="chest-choice-modal"
      style={{
        paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed inset-0 z-[54] bg-[#020605]/92 flex items-center justify-center p-1.5 sm:p-3 overflow-hidden touch-auto">
      <div className="crt-frame crt-frame-amber w-full max-w-3xl max-h-[calc(100dvh-12px)] sm:max-h-[calc(100dvh-24px)] min-h-0 flex flex-col items-center bg-[#030907] border border-amber-400/80 rounded-[2px] p-2.5 sm:p-4 [@media(max-height:520px)]:p-2 gap-1.5 sm:gap-2 overflow-hidden">
        <ModalArmingStrip armKey={armKey} modalArmed={modalArmed} />

        <div className="w-full flex items-center justify-between gap-2 pb-1.5 border-b border-emerald-500/25 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={ASSETS_MANIFEST.cyber_chest}
              alt="Cyber Data Chest"
              style={{imageRendering: 'auto'}}
              className="w-9 h-8 [@media(max-height:500px)]:w-7 [@media(max-height:500px)]:h-6 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-amber-300 tracking-wide">
                {offer.tier === 'MINI_BOSS_4'
                  ? `// F${floor} LEGENDARY_CACHE`
                  : offer.tier === 'MINI_BOSS_3'
                    ? '// F15 BOSS_CACHE'
                    : offer.tier === 'MINI_BOSS_2'
                      ? '// F10 RARE+_CACHE'
                      : offer.tier === 'MINI_BOSS_1'
                        ? '// F05 RARE+_CACHE'
                        : `// F${floor} CYBER_DATA_CACHE`}
              </div>
              <h2 className="crt-display text-sm sm:text-xl [@media(max-height:500px)]:text-sm font-bold text-emerald-50 leading-tight truncate">
                &gt; SELECT_RELIC (1 OF 3)
              </h2>
            </div>
          </div>
          <span className="shrink-0 text-amber-300 text-xs font-bold whitespace-nowrap">
            CE: {score}
          </span>
        </div>

        <div className="w-full flex-1 min-h-0 overflow-y-auto touch-auto grid grid-cols-1 min-[500px]:grid-cols-3 gap-1.5 sm:gap-2 pr-0.5">
          {offer.choices.map((item, idx) => {
            const st = RARITY_STYLES[item.rarity];
            const ownedStacks = getItemStack(hud.runItems, item.id);
            const isSelected = selectedChestItemId === item.id;
            return (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                disabled={!modalArmed}
                aria-pressed={isSelected}
                data-testid={`chest-item-${item.id}`}
                onClick={() => {
                  if (!isModalArmedNow()) return;
                  onSelectChestItemId(item.id);
                  gameAudio.playCrispClick();
                }}
                className={`min-h-[108px] [@media(max-height:500px)]:min-h-[90px] rounded-xl border-2 p-2.5 [@media(max-height:500px)]:p-2 text-left flex flex-col justify-between gap-1.5 transition-all ${
                  !modalArmed
                    ? 'border-slate-800 bg-slate-900/60 opacity-65 cursor-not-allowed'
                    : isSelected
                      ? 'border-cyan-300 ring-2 ring-amber-300 bg-cyan-950/75 shadow-[0_0_20px_rgba(34,211,238,0.4)] cursor-pointer'
                      : `${st.cardBorder} ${st.cardBg} hover:border-cyan-300 cursor-pointer`
                }`}>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-extrabold tracking-wide ${st.badgeClass}`}>
                      {st.label}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-700 text-[9px] font-bold text-slate-300">
                      {item.id}
                      {ownedStacks > 0 ? ` · x${ownedStacks}` : ''}
                    </span>
                  </div>

                  <div
                    className={`text-xs sm:text-sm font-bold leading-snug ${st.titleColor}`}>
                    {item.name}
                  </div>

                  <div className="text-[10px] font-bold text-cyan-300/95">
                    {item.focus}
                  </div>

                  <p className="text-[10px] sm:text-[11px] text-slate-200 leading-snug">
                    {item.description}
                  </p>
                </div>

                <div
                  className={`w-full py-1 rounded-lg border text-center text-[10px] font-bold ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-slate-950/90 border-slate-700 text-cyan-300'
                  }`}>
                  {isSelected ? '★ SELECTED' : 'TAP TO SELECT'}
                </div>
              </button>
            );
          })}
        </div>

        <div className="w-full flex flex-col gap-1.5 pt-1 border-t border-slate-800 shrink-0">
          <button
            type="button"
            disabled={!canConfirmChest}
            data-testid="confirm-chest-selection-button"
            onClick={() => {
              if (!canConfirmChest || !selectedChestItem) return;
              onConfirmSelectItem(selectedChestItem);
            }}
            className={`w-full min-h-[46px] [@media(max-height:500px)]:min-h-[40px] px-4 py-2 rounded-lg font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors ${
              canConfirmChest
                ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-cyan-300 hover:from-amber-300 hover:to-cyan-200 text-slate-950 shadow-lg cursor-pointer'
                : 'bg-slate-900 text-slate-400 border border-slate-700 cursor-not-allowed'
            }`}>
            <Sparkles size={15} />
            <span>
              {!modalArmed
                ? 'Reviewing Data Cache...'
                : selectedChestItem
                  ? `Confirm Selection: Equip ${selectedChestItem.name}`
                  : 'Tap a Relic Card Above to Select'}
            </span>
          </button>

          <div className="w-full grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!canReroll}
              data-testid="chest-reroll-button"
              onClick={onReroll}
              className={`min-h-[40px] [@media(max-height:500px)]:min-h-[36px] px-3 py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                canReroll
                  ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 shadow cursor-pointer'
                  : 'bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed'
              }`}>
              <RotateCw size={14} />
              <span>
                Reroll ({rerollCost} CE)
                {c9Stacks > 0 ? ' -C9' : ''}
              </span>
            </button>

            <button
              type="button"
              disabled={!modalArmed}
              data-testid="chest-salvage-button"
              onClick={onSalvage}
              className={`min-h-[40px] [@media(max-height:500px)]:min-h-[36px] px-3 py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                modalArmed
                  ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/60 cursor-pointer'
                  : 'bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed'
              }`}>
              <Sparkles size={14} />
              <span>Salvage (+{salvageCe} CE)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// FULL-PARTY RECRUIT REPLACEMENT MODAL
// ============================================================================

export interface RecruitReplaceModalProps {
  hud: HudSnapshot;
  offer: PendingRecruitOffer;
  selectedSlot: number | null;
  modalArmed: boolean;
  armKey: string;
  isModalArmedNow: () => boolean;
  onSelectSlot: (idx: number | null) => void;
  onAcceptReplace: (offer: PendingRecruitOffer, slotIdx: number) => void;
  onDecline: (offer: PendingRecruitOffer) => void;
}

export const RecruitReplaceModal: React.FC<RecruitReplaceModalProps> = ({
  hud,
  offer,
  selectedSlot,
  modalArmed,
  armKey,
  isModalArmedNow,
  onSelectSlot,
  onAcceptReplace,
  onDecline,
}) => {
  const maxPartySize = getConfig('maxPartySize');
  const cand = offer.candidate;
  const candSp = getSpecies(cand.speciesId);
  const candMoves = cand.equippedMoves
    .filter((s): s is EquippedMoveSlot => s !== null)
    .map((s) => getMove(s.moveId));
  const selectedTargetMember =
    selectedSlot !== null &&
    hud.party[selectedSlot] &&
    !hud.party[selectedSlot].isRunStarter
      ? hud.party[selectedSlot]
      : null;
  const canConfirmSwap =
    modalArmed && selectedSlot !== null && selectedTargetMember !== null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Recruit Offer — Party Full"
      data-overlay-container=""
      data-playground-modal="true"
      style={{
        paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed inset-0 z-[54] bg-[#020605]/92 flex items-center justify-center p-1.5 sm:p-3 overflow-hidden touch-auto">
      <div
        data-testid="recruit-replace-modal"
        className="crt-frame w-full max-w-3xl max-h-[calc(100dvh-12px)] sm:max-h-[calc(100dvh-24px)] min-h-0 overflow-y-auto touch-auto flex flex-col items-center bg-[#030907] border border-emerald-400/85 rounded-[2px] p-2.5 sm:p-4 [@media(max-height:520px)]:p-2 gap-1.5 sm:gap-2">
        <ModalArmingStrip armKey={armKey} modalArmed={modalArmed} />

        <div className="w-full flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-emerald-500/25">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-emerald-300 tracking-wide">
              // WILD_RECRUIT_SIGNAL
            </div>
            <h2 className="crt-display text-sm sm:text-xl [@media(max-height:500px)]:text-sm font-bold text-emerald-50 leading-tight">
              RECRUIT OFFER — PARTY FULL
            </h2>
          </div>
          {offer.isNewKennelUnlock && (
            <span className="shrink-0 px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-300 text-amber-200 text-[10px] font-bold tracking-wide">
              NEW KENNEL UNLOCK!
            </span>
          )}
        </div>

        <div className="w-full rounded-lg border-2 border-emerald-400/75 bg-emerald-950/35 p-2 [@media(max-height:500px)]:p-1.5 flex items-center gap-2.5">
          <div className="w-12 h-12 sm:w-14 sm:h-14 [@media(max-height:500px)]:w-10 [@media(max-height:500px)]:h-10 shrink-0 flex items-center justify-center rounded-lg bg-slate-950/75 border border-emerald-400/40 overflow-hidden">
            <AnimatedMonsterSprite
              speciesId={cand.speciesId}
              src={getMonsterSpriteSrc(candSp.id, ASSETS_MANIFEST)}
              size={64}
              drawShadow={true}
              alt={cand.name}
            />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1 text-xs sm:text-sm font-bold text-white">
              <span className="truncate">{cand.name}</span>
              {candSp.rarityCategory === 'Legend' ? (
                <span className="px-1 rounded border border-amber-300/80 bg-gradient-to-r from-amber-400/30 via-fuchsia-500/25 to-cyan-400/30 text-amber-200 text-[9px] font-extrabold">
                  LEGEND
                </span>
              ) : candSp.rarityCategory === 'Pseudo' ? (
                <span className="px-1 rounded border border-emerald-400/75 bg-gradient-to-r from-emerald-500/30 to-violet-500/35 text-emerald-200 text-[9px] font-extrabold">
                  PSEUDO
                </span>
              ) : (
                <span className="px-1 rounded border border-slate-600 bg-slate-800 text-amber-200 text-[9px]">
                  S{cand.stage}
                </span>
              )}
              <span className="px-1 rounded border border-cyan-400/60 bg-cyan-500/20 text-cyan-200 text-[9px]">
                Lv.{cand.level}
              </span>
              {cand.types.map((t) => (
                <span
                  key={t}
                  className={`px-1 rounded border text-[9px] ${TYPE_BADGE_STYLES[t]}`}>
                  {t}
                </span>
              ))}
            </div>

            <div className="text-[10px] font-bold flex flex-wrap gap-x-2 gap-y-0.5">
              <span className="text-emerald-300">HP {cand.maxHp}</span>
              <span className="text-orange-300">STR {cand.str}</span>
              <span className="text-blue-300">DEF {cand.def}</span>
              <span className="text-sky-300">INT {cand.int}</span>
              <span className="text-indigo-300">WIL {cand.wil}</span>
              <span className="text-yellow-300">SPD {cand.spd}</span>
              <span className="text-cyan-200">BST {cand.bst}</span>
            </div>

            <div className="[@media(max-height:500px)]:hidden flex flex-wrap gap-1">
              {candMoves.map((mv) => (
                <span
                  key={mv.move_id}
                  className="px-1.5 py-0.5 rounded bg-slate-900/90 border border-slate-700 text-[9px] text-slate-200 font-bold flex items-center gap-1">
                  <span
                    className={`px-0.5 rounded border text-[7px] ${ALL_TYPE_BADGE_STYLES[mv.type]}`}>
                    {getMoveTypeDisplayCode(mv.type)}
                  </span>
                  <span>{mv.name}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="w-full grid grid-cols-1 min-[520px]:grid-cols-12 gap-1.5 bg-slate-900/95 border border-cyan-500/40 rounded-lg p-2">
          <button
            type="button"
            disabled={!canConfirmSwap}
            data-testid="confirm-recruit-swap-button"
            onClick={() => {
              if (!canConfirmSwap || selectedSlot === null) return;
              onAcceptReplace(offer, selectedSlot);
            }}
            className={`min-[520px]:col-span-8 min-h-[44px] [@media(max-height:500px)]:min-h-[38px] px-3 py-1.5 rounded-lg font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors ${
              canConfirmSwap
                ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-lg cursor-pointer'
                : 'bg-slate-950 text-slate-400 border border-slate-700 cursor-not-allowed'
            }`}>
            <Sparkles size={14} className="shrink-0" />
            <span className="truncate">
              {!modalArmed
                ? 'Reviewing Recruit Offer...'
                : selectedTargetMember
                  ? `Confirm Swap: Replace ${selectedTargetMember.name} with ${cand.name}`
                  : 'Step 1: Select Slot 2 or 3 Below'}
            </span>
          </button>

          <button
            type="button"
            disabled={!modalArmed}
            data-testid="keep-current-party-button"
            onClick={() => onDecline(offer)}
            className={`min-[520px]:col-span-4 min-h-[44px] [@media(max-height:500px)]:min-h-[38px] px-3 py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1 transition-colors ${
              modalArmed
                ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/60 cursor-pointer'
                : 'bg-slate-950 text-slate-500 border border-slate-800 cursor-not-allowed'
            }`}>
            <span>Decline (+{offer.declineBonusCe} CE)</span>
          </button>
        </div>

        <div className="w-full text-[10px] font-bold text-slate-400 px-0.5">
          TAP SLOT 2 OR SLOT 3 TO CHOOSE SWAP TARGET (SLOT 1 ★ STARTER LOCKED):
        </div>
        <div className="w-full grid grid-cols-1 min-[520px]:grid-cols-3 gap-1.5">
          {hud.party.slice(0, maxPartySize).map((member, idx) => {
            const mSp = getSpecies(member.speciesId);
            const isLeader = idx === hud.activeIndex;
            const hpPct = Math.max(
              0,
              Math.min(100, (member.hp / Math.max(1, member.maxHp)) * 100),
            );
            const memberMoves = member.equippedMoves
              .filter((s): s is EquippedMoveSlot => s !== null)
              .map((s) => getMove(s.moveId).name);
            const isSelectedTarget =
              !member.isRunStarter && selectedSlot === idx;

            return (
              <div
                key={member.uid}
                className={`rounded-lg border-2 p-2 flex flex-col justify-between gap-1.5 transition-all ${
                  isSelectedTarget
                    ? 'bg-emerald-950/75 border-cyan-300 ring-2 ring-emerald-400 shadow-[0_0_16px_rgba(34,211,238,0.35)]'
                    : isLeader
                      ? 'bg-cyan-950/35 border-cyan-400/60'
                      : member.hp <= 0
                        ? 'bg-rose-950/30 border-rose-500/60'
                        : 'bg-slate-900 border-slate-700'
                }`}>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                        member.isRunStarter
                          ? 'bg-amber-400 text-slate-950'
                          : isSelectedTarget
                            ? 'bg-cyan-300 text-slate-950'
                            : isLeader
                              ? 'bg-cyan-400 text-slate-950'
                              : member.hp <= 0
                                ? 'bg-rose-500 text-white'
                                : 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                      }`}>
                      {member.isRunStarter
                        ? '★ STARTER'
                        : isSelectedTarget
                          ? 'SWAP TARGET'
                          : isLeader
                            ? 'LEADER'
                            : member.hp <= 0
                              ? 'ALLY · KO'
                              : `SLOT ${idx + 1}`}
                    </span>
                    <span className="text-[9px] text-slate-300 font-bold">
                      Lv.{member.level}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 min-w-0">
                    <img
                      src={getMonsterSpriteSrc(mSp.id, ASSETS_MANIFEST)}
                      alt={member.name}
                      style={{imageRendering: 'auto'}}
                      className="w-8 h-8 object-contain shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-white truncate">
                        {member.name}
                      </div>
                      <div className="flex flex-wrap gap-0.5 mt-0.5">
                        {member.types.map((t) => (
                          <span
                            key={t}
                            className={`px-1 rounded border text-[7px] font-bold ${TYPE_BADGE_STYLES[t]}`}>
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="relative w-full h-3.5 rounded-[2px] bg-[#030907] overflow-hidden border border-emerald-500/35 flex items-center justify-center">
                      <div
                        className={`absolute inset-y-0 left-0 ${getDynamicHpBarTailwindClass(
                          member.hp,
                          member.maxHp,
                        )}`}
                        style={{width: `${hpPct}%`}}
                      />
                      <span className="relative z-10 text-[10px] font-bold text-white leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,1)]">
                        {formatHpPercent(member.hp, member.maxHp)}
                      </span>
                    </div>
                  </div>

                  <div className="[@media(max-height:500px)]:hidden text-[8px] text-slate-400 truncate">
                    {memberMoves.join(' · ')}
                  </div>
                </div>

                {member.isRunStarter ? (
                  <button
                    type="button"
                    disabled
                    data-testid={`starter-locked-slot-${idx}`}
                    className="w-full min-h-[38px] px-2 py-1 rounded-lg bg-amber-950/60 border border-amber-400/70 text-amber-300 font-bold text-[9px] leading-tight cursor-not-allowed">
                    ★ STARTER — LOCKED
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!modalArmed}
                    aria-pressed={isSelectedTarget}
                    data-testid={`replace-party-slot-${idx}`}
                    onClick={() => {
                      if (!isModalArmedNow()) return;
                      onSelectSlot(selectedSlot === idx ? null : idx);
                      gameAudio.playCrispClick();
                    }}
                    className={`w-full min-h-[38px] px-2 py-1 rounded-lg font-bold text-xs transition-colors ${
                      !modalArmed
                        ? 'bg-slate-950 text-slate-500 border border-slate-800 cursor-not-allowed'
                        : isSelectedTarget
                          ? 'bg-cyan-300 text-slate-950 shadow cursor-pointer'
                          : 'bg-slate-800 hover:bg-emerald-400 hover:text-slate-950 text-emerald-300 border border-emerald-400/60 cursor-pointer'
                    }`}>
                    {isSelectedTarget ? '★ SELECTED' : 'SELECT SLOT'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// IN-RUN PARTY & MONSTER 6-STAT INSPECTOR + ALLY TACTICS + RECORDED SKILLS
// ============================================================================

export interface PartyStatsModalProps {
  hud: HudSnapshot;
  statsPartyIdx: number;
  statsAnimateMove: boolean;
  tutorialActive: boolean;
  skillMenuEquipMoveId: string | null;
  skillMenuConfirmSwap: {
    partyIdx: number;
    incomingMoveId: string;
    targetSlotIdx: number;
  } | null;
  onSelectPartyIdx: (idx: number) => void;
  onToggleAnimateMove: () => void;
  onSetMemberBehavior: (partyIdx: number, behavior: AllyBehavior) => void;
  onSetAllAlliesBehavior: (behavior: AllyBehavior) => void;
  onOpenRelics: () => void;
  onSetEquipMoveId: (moveId: string | null) => void;
  onSetConfirmSwap: (
    swap: {
      partyIdx: number;
      incomingMoveId: string;
      targetSlotIdx: number;
    } | null,
  ) => void;
  onSwapRecordedSkill: (
    partyIdx: number,
    incomingMoveId: string,
    targetSlotIdx: number,
  ) => void;
  onSetAsLeader: (idx: number) => void;
  onOpenEditMoves: (partyIdx: number) => void;
  onClose: () => void;
}

export const PartyStatsModal: React.FC<PartyStatsModalProps> = ({
  hud,
  statsPartyIdx,
  statsAnimateMove,
  tutorialActive,
  skillMenuEquipMoveId,
  skillMenuConfirmSwap,
  onSelectPartyIdx,
  onToggleAnimateMove,
  onSetMemberBehavior,
  onSetAllAlliesBehavior,
  onOpenRelics,
  onSetEquipMoveId,
  onSetConfirmSwap,
  onSwapRecordedSkill,
  onSetAsLeader,
  onOpenEditMoves,
  onClose,
}) => {
  if (hud.party.length === 0) return null;
  const maxPartySize = getConfig('maxPartySize');
  const safeIdx = hud.party[statsPartyIdx] ? statsPartyIdx : hud.activeIndex;
  const mon = hud.party[safeIdx];
  if (!mon) return null;
  const sp = getSpecies(mon.speciesId);
  const eff = getEffectiveCombatStats(mon);
  const nextEvoSp = sp.evolvesToId ? getSpecies(sp.evolvesToId) : null;
  const nextEvoLevel = sp.evoLevel;
  const xpPct = Math.max(
    0,
    Math.min(100, (mon.xp / Math.max(1, mon.nextXp)) * 100),
  );
  const isLeader = safeIdx === hud.activeIndex;
  const basicScaleStat = eff.int > eff.str ? 'INT' : 'STR';

  const statMaxScale = Math.max(
    180,
    eff.str,
    eff.def,
    eff.int,
    eff.wil,
    eff.spd,
  );
  const hpRatio = Math.max(
    0,
    Math.min(100, (mon.hp / Math.max(1, eff.maxHpEffective)) * 100),
  );

  const statRows = [
    {
      key: 'STR',
      label: 'Strength',
      effVal: eff.str,
      pct: eff.strPct,
      barColor: 'bg-orange-400',
      textColor: 'text-orange-300',
    },
    {
      key: 'DEF',
      label: 'Defense',
      effVal: eff.def,
      pct: eff.defPct,
      barColor: 'bg-blue-400',
      textColor: 'text-blue-300',
    },
    {
      key: 'INT',
      label: 'Intelligence',
      effVal: eff.int,
      pct: eff.intPct,
      barColor: 'bg-sky-400',
      textColor: 'text-sky-300',
    },
    {
      key: 'WIL',
      label: 'Willpower',
      effVal: eff.wil,
      pct: eff.wilPct,
      barColor: 'bg-indigo-400',
      textColor: 'text-indigo-300',
    },
    {
      key: 'SPD',
      label: 'Speed',
      effVal: eff.spd,
      pct: eff.spdPct,
      barColor: 'bg-yellow-400',
      textColor: 'text-yellow-300',
    },
  ];

  const activeStatusEntries: Array<{
    key: string;
    label: string;
    turns: number;
    className: string;
  }> = [];
  if (mon.shieldHp > 0) {
    activeStatusEntries.push({
      key: 'shield',
      label: `Shield (${mon.shieldHp} HP)`,
      turns: mon.statuses.find((s) => s.kind === 'absorb_shield')?.turns ?? 1,
      className: 'bg-cyan-500/25 text-cyan-200 border-cyan-300',
    });
  }
  if (mon.atkBuffTurns > 0) {
    activeStatusEntries.push({
      key: 'chip-atk',
      label: `Chip ATK +${mon.atkBuffPct ?? 40}%`,
      turns: mon.atkBuffTurns,
      className: 'bg-orange-500/25 text-orange-200 border-orange-400/70',
    });
  }
  if (mon.defBuffTurns > 0) {
    activeStatusEntries.push({
      key: 'buff-def',
      label: 'DEF +35%',
      turns: mon.defBuffTurns,
      className: 'bg-blue-500/25 text-blue-200 border-blue-400/70',
    });
  }
  mon.statuses.forEach((st, idx) => {
    if (st.turns <= 0 || st.kind === 'absorb_shield') return;
    const pill = getStatusPillInfo(st);
    activeStatusEntries.push({
      key: `${st.kind}-${idx}`,
      label: getStatusDisplayName(st),
      turns: st.turns,
      className: pill.className,
    });
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Party and Monster Stats Inspector"
      data-overlay-container=""
      data-playground-modal="true"
      data-testid="monster-stats-modal"
      onClick={() => {
        if (!tutorialActive) onClose();
      }}
      style={
        tutorialActive
          ? undefined
          : {
              paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
              paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
              paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
              paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
            }
      }
      className={`fixed inset-0 z-50 bg-[#020605]/92 flex justify-center touch-auto ${
        tutorialActive
          ? 'items-start pt-1.5 px-1.5 sm:px-3 pb-[172px] sm:pb-[192px] [@media(max-height:460px)]:pb-[132px]'
          : 'items-center p-1.5 sm:p-3'
      }`}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`crt-frame crt-frame-amber w-full max-w-4xl ${
          tutorialActive
            ? 'h-full max-h-full'
            : 'h-[calc(100dvh-12px)] sm:h-[min(90dvh,720px)]'
        } min-h-0 overflow-hidden flex flex-col bg-[#030907] border border-amber-400/80 rounded-[2px] p-2.5 sm:p-3.5 gap-2 [@media(max-height:520px)]:gap-1.5`}>
        <div className="w-full shrink-0 flex items-center justify-between gap-2 pb-1 border-b border-emerald-500/25">
          <div className="min-w-0 flex items-center gap-1.5">
            <Activity size={17} className="text-amber-300 shrink-0" />
            <h2 className="crt-display text-base sm:text-xl font-bold text-amber-300 leading-tight truncate">
              // PARTY_TELEMETRY
            </h2>
          </div>
          <button
            type="button"
            autoFocus={!tutorialActive}
            data-testid="close-stats-button"
            aria-label="Close Monster Stats Inspector"
            onClick={() => {
              onClose();
              gameAudio.playCrispClick();
            }}
            className="shrink-0 min-h-[38px] px-3 py-1 bg-amber-400 hover:bg-amber-300 text-[#030907] rounded-[2px] font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer">
            <X size={14} />
            <span>[CLOSE]</span>
          </button>
        </div>

        <div className="w-full shrink-0 grid grid-cols-3 border border-emerald-500/30 divide-x divide-emerald-500/25 rounded-[2px]">
          {Array.from({length: maxPartySize}).map((_, idx) => {
            const member = hud.party[idx];
            if (!member) {
              return (
                <div
                  key={`empty-tab-${idx}`}
                  className="bg-[#050e0b] px-2 py-1.5 flex items-center justify-center text-[11px] text-emerald-200/40">
                  [EMPTY]
                </div>
              );
            }
            const mSp = getSpecies(member.speciesId);
            const selected = idx === safeIdx;
            const lead = idx === hud.activeIndex;
            return (
              <button
                key={member.uid}
                type="button"
                data-testid={`stats-party-tab-${idx}`}
                onClick={() => {
                  onSelectPartyIdx(idx);
                  onSetEquipMoveId(null);
                  onSetConfirmSwap(null);
                  gameAudio.playCrispClick();
                }}
                className={`px-2 py-1.5 text-left flex items-center gap-1.5 transition-colors min-w-0 cursor-pointer ${
                  selected
                    ? 'bg-emerald-500/20 border-b-2 border-emerald-400 text-emerald-50'
                    : member.hp <= 0
                      ? 'bg-rose-950/30 text-emerald-200/45 opacity-75'
                      : 'bg-[#050e0b] hover:bg-emerald-500/10 text-emerald-100'
                }`}>
                <img
                  src={getMonsterSpriteSrc(mSp.id, ASSETS_MANIFEST)}
                  alt={member.name}
                  style={{imageRendering: 'auto'}}
                  className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] sm:text-xs font-bold truncate leading-tight flex items-center gap-1">
                    {member.isRunStarter && (
                      <span
                        title="Run Starter"
                        className="text-amber-300 shrink-0">
                        ★
                      </span>
                    )}
                    <span className="truncate">{member.name}</span>
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[11px] leading-tight mt-0.5">
                    <span
                      className={
                        lead
                          ? 'text-cyan-300 font-bold'
                          : member.hp <= 0
                            ? 'text-rose-400 font-bold'
                            : 'text-emerald-300 font-bold'
                      }>
                      {lead ? 'LEAD' : member.hp <= 0 ? 'KO' : 'ALLY'} L
                      {member.level}
                    </span>
                    <span
                      className={
                        member.hp <= 0
                          ? 'text-rose-400'
                          : getDynamicHpTextTailwindClass(
                              member.hp,
                              member.maxHp,
                            )
                      }>
                      {formatHpPercent(member.hp, member.maxHp)}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="w-full flex-1 min-h-0 overflow-y-auto sm:overflow-hidden grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3">
          {/* LEFT COLUMN */}
          <div className="sm:col-span-6 sm:h-full sm:min-h-0 sm:overflow-y-auto touch-auto sm:pr-1 flex flex-col gap-2">
            <div className="w-full border-b border-emerald-500/25 pb-2 flex items-center gap-2.5">
              <div className="w-20 h-20 sm:w-24 sm:h-24 [@media(max-height:450px)]:w-16 [@media(max-height:450px)]:h-16 bg-[#050e0b] border border-emerald-500/35 rounded-[2px] flex items-center justify-center shrink-0 p-0.5 overflow-hidden">
                <AnimatedMonsterSprite
                  speciesId={mon.speciesId}
                  src={getMonsterSpriteSrc(sp.id, ASSETS_MANIFEST)}
                  size={96}
                  animateMove={statsAnimateMove}
                  drawShadow={true}
                  alt={mon.name}
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <div className="flex flex-wrap items-center gap-1 min-w-0">
                    <span className="text-sm sm:text-base font-bold text-white truncate">
                      {mon.name}
                    </span>
                    {mon.isRunStarter && (
                      <span
                        data-testid="stats-starter-badge"
                        className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-extrabold shrink-0">
                        ★ STARTER
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="stats-preview-anim-toggle"
                    onClick={onToggleAnimateMove}
                    title="Toggle Monster Preview between Idle and Walk Cycle"
                    className={`shrink-0 px-1.5 py-0.5 rounded border text-[9px] font-bold transition-colors cursor-pointer ${
                      statsAnimateMove
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                        : 'bg-slate-950 border-cyan-500/50 text-cyan-200 hover:bg-cyan-950'
                    }`}>
                    {statsAnimateMove ? '▶ Walk' : '● Idle'}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[9px] font-extrabold ${
                      sp.rarityCategory === 'God'
                        ? 'border-rose-400/80 bg-rose-500/25 text-rose-200'
                        : sp.rarityCategory === 'Legend'
                          ? 'border-amber-300/85 bg-gradient-to-r from-amber-400/30 via-fuchsia-500/25 to-cyan-400/30 text-amber-200'
                          : sp.rarityCategory === 'Pseudo'
                            ? 'border-emerald-400/80 bg-gradient-to-r from-emerald-500/25 to-violet-500/35 text-emerald-200'
                            : 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                    }`}>
                    {sp.rarityCategory === 'God'
                      ? 'GOD'
                      : sp.rarityCategory === 'Legend'
                        ? 'LEGEND'
                        : sp.rarityCategory === 'Pseudo'
                          ? 'PSEUDO'
                          : sp.rarityCategory === 'Single'
                            ? 'SINGLE'
                            : `Stage ${mon.stage}/3`}
                  </span>
                  <span
                    data-testid="stats-role-growth-badge"
                    title={ROLE_GROWTH_PROFILES[sp.role].shortDesc}
                    className="px-1.5 py-0.5 rounded border border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-200 text-[9px] font-bold uppercase">
                    {ROLE_GROWTH_PROFILES[sp.role].badgeTag}
                  </span>
                  {mon.types.map((t) => (
                    <span
                      key={t}
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${TYPE_BADGE_STYLES[t]}`}>
                      {t}
                    </span>
                  ))}
                </div>

                <div>
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span className="text-cyan-300">Level {mon.level}</span>
                    <span className="text-slate-300">
                      XP {mon.xp} / {mon.nextXp}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded bg-slate-950 border border-slate-800 overflow-hidden mt-0.5">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-400"
                      style={{width: `${xpPct}%`}}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
                  <span className="text-slate-300">
                    {sp.evolvesToChoices && nextEvoLevel ? (
                      <>
                        <span className="text-cyan-300 font-bold">
                          11-Branch DNA Evolution
                        </span>{' '}
                        at Lv.{nextEvoLevel}
                      </>
                    ) : nextEvoSp && nextEvoLevel ? (
                      <>
                        Evolves into{' '}
                        <span className="text-amber-300 font-bold">
                          {nextEvoSp.name}
                        </span>{' '}
                        at Lv.{nextEvoLevel}
                      </>
                    ) : (
                      <span className="text-emerald-300 font-bold">
                        {sp.stageLabel} Reached
                      </span>
                    )}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-cyan-500/50 text-cyan-200 font-bold">
                    BST {mon.bst}
                  </span>
                </div>
              </div>
            </div>

            <div
              data-testid="stats-ally-behavior-panel"
              data-tutorial-id="stats-ally-tactics"
              className={`w-full border-b border-emerald-500/25 pb-2.5 space-y-1.5 ${
                tutorialActive
                  ? 'p-1.5 rounded-[2px] border border-cyan-400/75 bg-cyan-950/30'
                  : ''
              }`}>
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-cyan-300">
                  // ALLY_TACTICS :: {mon.name.toUpperCase()}
                  {isLeader ? ' (WHEN FOLLOWING)' : ''}
                </span>
                <span className="text-[11px] text-emerald-200/70 font-bold">
                  [{ALLY_BEHAVIOR_META[mon.behavior ?? 'tactical'].label}]
                </span>
              </div>

              <div className="grid grid-cols-3 border border-emerald-500/35 divide-x divide-emerald-500/35 rounded-[2px]">
                {ALLY_BEHAVIOR_ORDER.map((beh) => {
                  const meta = ALLY_BEHAVIOR_META[beh];
                  const activeBeh = (mon.behavior ?? 'tactical') === beh;
                  return (
                    <button
                      key={beh}
                      type="button"
                      title={meta.description}
                      data-testid={`ally-behavior-${safeIdx}-${beh}`}
                      onClick={() => onSetMemberBehavior(safeIdx, beh)}
                      className={`min-h-[38px] px-2 py-1 text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ${
                        activeBeh
                          ? beh === 'follow_close'
                            ? 'bg-emerald-400 text-[#030907]'
                            : beh === 'wander'
                              ? 'bg-fuchsia-400 text-[#030907]'
                              : 'bg-cyan-400 text-[#030907]'
                          : 'bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-100'
                      }`}>
                      {meta.label}
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-emerald-100/75 leading-snug">
                {ALLY_BEHAVIOR_META[mon.behavior ?? 'tactical'].description}
              </p>

              {hud.party.length > 1 && (
                <div className="pt-1 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[11px] font-bold text-amber-300">
                    SET ALL:
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {ALLY_BEHAVIOR_ORDER.map((beh) => (
                      <button
                        key={`all-${beh}`}
                        type="button"
                        data-testid={`ally-behavior-all-${beh}`}
                        onClick={() => onSetAllAlliesBehavior(beh)}
                        className="px-2 py-0.5 rounded-[2px] bg-[#050e0b] hover:bg-amber-400 hover:text-[#030907] border border-emerald-500/35 text-[11px] font-bold text-emerald-200 transition-colors cursor-pointer">
                        {ALLY_BEHAVIOR_META[beh].label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {!tutorialActive && (
              <div className="w-full border-b border-emerald-500/25 pb-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold">
                  <span className="text-amber-300">
                    // 6-STAT_TELEMETRY
                    {mon.dojoLevel > 0 && (
                      <span className="text-orange-300 ml-1.5">
                        (+{mon.dojoLevel * 10}% Dojo)
                      </span>
                    )}
                  </span>
                  <span className="text-emerald-200/70">
                    SCALES:{' '}
                    <span
                      className={
                        basicScaleStat === 'INT'
                          ? 'text-cyan-300'
                          : 'text-orange-300'
                      }>
                      {basicScaleStat}
                    </span>
                  </span>
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-emerald-300">
                      HP (Pool {eff.maxHpEffective} · Stat{' '}
                      {Math.round(eff.maxHpEffective / 2)})
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span
                        className={getDynamicHpTextTailwindClass(
                          mon.hp,
                          eff.maxHpEffective,
                        )}>
                        {formatHpPercent(mon.hp, eff.maxHpEffective)}
                      </span>
                      {mon.shieldHp > 0 && (
                        <span className="px-1 rounded bg-cyan-500/20 border border-cyan-400/60 text-cyan-200 text-[9px]">
                          +{mon.shieldHp} SHD
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="relative w-full h-4 rounded-[2px] bg-[#050e0b] border border-emerald-500/35 overflow-hidden flex items-center justify-center">
                    <div
                      className={`absolute inset-y-0 left-0 transition-all ${getDynamicHpBarTailwindClass(
                        mon.hp,
                        eff.maxHpEffective,
                      )}`}
                      style={{width: `${hpRatio}%`}}
                    />
                    <span className="relative z-10 text-[10px] font-bold text-white leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,1)]">
                      {formatHpPercent(mon.hp, eff.maxHpEffective)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5">
                  {statRows.map((row) => {
                    const fillPct = Math.max(
                      8,
                      Math.min(100, (row.effVal / statMaxScale) * 100),
                    );
                    return (
                      <div key={row.key} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px] font-bold">
                          <span className={row.textColor}>
                            {row.key}{' '}
                            <span className="text-slate-400 font-normal">
                              ({row.label})
                            </span>
                          </span>
                          <span className="flex items-center gap-1 text-white">
                            <span>{row.effVal}</span>
                            {row.pct !== 0 && (
                              <span
                                className={`px-1 rounded text-[9px] font-bold border ${
                                  row.pct > 0
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60'
                                    : 'bg-rose-500/20 text-rose-300 border-rose-400/60'
                                }`}>
                                {row.pct > 0 ? `+${row.pct}%` : `${row.pct}%`}
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded bg-slate-950 border border-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${row.barColor}`}
                            style={{width: `${fillPct}%`}}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div
                  data-testid="stats-def-wil-mitigation-note"
                  className="text-[10px] sm:text-[11px] text-cyan-300/90 font-semibold leading-snug pt-0.5">
                  DEF strongly blocks STR hits when DEF &gt; STR; WIL strongly
                  blocks INT hits when WIL &gt; INT.
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN */}
          <div className="sm:col-span-6 sm:h-full sm:min-h-0 sm:overflow-y-auto touch-auto sm:pl-2 sm:border-l sm:border-emerald-500/25 flex flex-col gap-2">
            {!tutorialActive && (
              <>
                <div className="w-full border-b border-emerald-500/25 pb-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-bold text-emerald-200/65 mr-1">
                    STATUS:
                  </span>
                  {activeStatusEntries.length === 0 ? (
                    <span className="text-emerald-200/45 font-bold">
                      NOMINAL
                    </span>
                  ) : (
                    activeStatusEntries.map((entry) => (
                      <span
                        key={entry.key}
                        className={`px-1.5 py-0 rounded-[2px] border text-[11px] font-bold ${entry.className}`}>
                        {entry.label} · {entry.turns}t
                      </span>
                    ))
                  )}
                </div>

                <div className="w-full border-b border-emerald-500/25 pb-2 space-y-1 text-[11px]">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-amber-300">
                      // RUN_RELICS ({getTotalRelicCount(hud.runItems)})
                    </span>
                    {hud.runItems.length > 0 && (
                      <button
                        type="button"
                        onClick={onOpenRelics}
                        className="text-cyan-300 hover:text-cyan-200 underline cursor-pointer">
                        [INSPECT ALL]
                      </button>
                    )}
                  </div>
                  {hud.runItems.length === 0 ? (
                    <div className="text-emerald-200/50 font-bold">
                      None yet — open Cyber Data Chests in dungeon rooms.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {hud.runItems.map((stack) => {
                        const it = getItem(stack.itemId);
                        const st = RARITY_STYLES[it.rarity];
                        return (
                          <span
                            key={it.id}
                            title={`${it.name} (${it.rarity}): ${it.description}`}
                            className={`px-1.5 py-0 rounded-[2px] border text-[11px] font-bold ${st.badgeClass}`}>
                            {it.id} {it.name}
                            {stack.stacks > 1 ? ` ×${stack.stacks}` : ''}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}

            <div
              data-tutorial-id="stats-equipped-slots"
              className={`w-full space-y-1 border-b border-emerald-500/25 pb-2 ${
                tutorialActive
                  ? 'p-1.5 rounded-[2px] border border-cyan-400/75 bg-cyan-950/25'
                  : ''
              }`}>
              <div className="text-[11px] font-bold text-cyan-300">
                // MOVE_SLOTS (ACTIVE SLOTS 1–5 · SLOT 1 FIXED)
              </div>
              <div className="divide-y divide-emerald-500/15">
                {Array.from({length: MOVE_SLOT_COUNT}).map((_, idx) => {
                  const slot = mon.equippedMoves[idx] ?? null;
                  if (!slot) {
                    return (
                      <div
                        key={`stat-move-open-${idx}`}
                        className={`w-full ${
                          tutorialActive
                            ? 'py-0.5 text-[10px]'
                            : 'py-1.5 text-[11px]'
                        } flex items-center justify-between text-emerald-200/45`}>
                        <span className="font-bold">
                          [{idx + 1}] OPEN SLOT
                        </span>
                        <span>Draft on next Level Up</span>
                      </div>
                    );
                  }
                  const mv = getMove(slot.moveId);
                  const mods = computeStackedMoveModifiers(
                    mv,
                    mon.moveUpgrades,
                    slot.upgradeId,
                  );
                  const affixFx = computeSkillAffixEffects(mv, slot.affixes);
                  const totalRank = getCombinedSkillRank(
                    mv,
                    mon.moveUpgrades,
                    slot.affixes,
                  );
                  const allTags = [...mods.breakdownTags, ...affixFx.tags];
                  const effPower =
                    mv.base_power > 0
                      ? Math.round(
                          (((mv.base_power + mods.powerDelta) *
                            affixFx.powerMult) /
                            10) *
                            10,
                        ) / 10
                      : 0;

                  return (
                    <div
                      key={`stat-move-${idx}-${mv.move_id}`}
                      className={`w-full ${tutorialActive ? 'py-1' : 'py-1.5'}`}>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="text-emerald-400/75">
                            [{idx + 1}]
                          </span>
                          <span className="text-emerald-50">{mv.name}</span>
                          {totalRank > 0 && (
                            <span className="text-amber-300">+{totalRank}</span>
                          )}
                          <span
                            className={`px-1 rounded-[2px] border text-[11px] leading-tight ${ALL_TYPE_BADGE_STYLES[mv.type]}`}>
                            {getMoveTypeDisplayCode(mv.type)}
                          </span>
                          <span
                            className={`px-1 rounded-[2px] border text-[11px] leading-tight ${getMoveCategoryColor(mv.category)}`}>
                            {getMoveCategoryLabel(mv.category)}
                          </span>
                          {isMoveOffensive(mv) && (
                            <span className="px-1 rounded-[2px] border border-cyan-400/50 bg-[#0f2a52] text-cyan-200 text-[10px] leading-tight">
                              RNG {affixFx.effectiveRange}/{MAX_SKILL_RANGE}
                            </span>
                          )}
                        </div>
                        {effPower > 0 && (
                          <span className="text-[11px] text-cyan-300 shrink-0">
                            PWR {effPower} · {basicScaleStat}
                          </span>
                        )}
                      </div>
                      {allTags.length > 0 && (
                        <div className="text-[11px] font-bold text-amber-300 mt-0.5">
                          Affixes: {allTags.join(' · ')}
                        </div>
                      )}
                      {!tutorialActive && (
                        <div className="text-[11px] text-emerald-100/75 mt-0.5 leading-snug">
                          {mv.summary}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {(() => {
              const equippedIdSet = new Set(
                mon.equippedMoves
                  .filter((s): s is EquippedMoveSlot => s !== null)
                  .map((s) => s.moveId),
              );
              const gatewayIdSet = new Set(mon.extraMoveIds ?? []);
              const unifiedEntries: Array<{
                moveId: string;
                badgeKind: 'archived' | 'gateway' | 'gateway_archived';
              }> = [];
              const seenIds = new Set<string>();

              for (const rec of mon.recordedSkills ?? []) {
                if (
                  !rec ||
                  rec.moveId === NEUTRAL_BASIC_STRIKE_ID ||
                  equippedIdSet.has(rec.moveId) ||
                  seenIds.has(rec.moveId)
                ) {
                  continue;
                }
                seenIds.add(rec.moveId);
                unifiedEntries.push({
                  moveId: rec.moveId,
                  badgeKind:
                    rec.source === 'gateway' || gatewayIdSet.has(rec.moveId)
                      ? 'gateway_archived'
                      : 'archived',
                });
              }

              for (const gId of mon.extraMoveIds ?? []) {
                if (
                  !gId ||
                  gId === NEUTRAL_BASIC_STRIKE_ID ||
                  equippedIdSet.has(gId) ||
                  seenIds.has(gId)
                ) {
                  continue;
                }
                seenIds.add(gId);
                unifiedEntries.push({
                  moveId: gId,
                  badgeKind: 'gateway',
                });
              }

              return (
                <div
                  data-testid="stats-recorded-skills-section"
                  data-tutorial-id="stats-recorded-skills"
                  className={`w-full space-y-1.5 border-b border-emerald-500/25 pb-2.5 ${
                    tutorialActive
                      ? 'p-1.5 rounded-[2px] border-2 border-amber-400 bg-amber-950/25 shadow-[0_0_12px_rgba(250,204,21,0.28)]'
                      : ''
                  }`}>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold">
                    <span className="text-amber-300">
                      // RECORDED &amp; GATEWAY SKILLS ({unifiedEntries.length})
                    </span>
                    <span className="text-emerald-200/65 text-[10px]">
                      Swap into Slots 2–5 anytime (base rank)
                    </span>
                  </div>

                  {unifiedEntries.length === 0 ? (
                    <div className="text-[11px] text-emerald-200/50 leading-snug">
                      No archived or Triple Gateway skills yet — skills replaced
                      at Level-Up are recorded here at base rank.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {unifiedEntries.map((entry) => {
                        const mv = getMove(entry.moveId);
                        const isExpanded =
                          skillMenuEquipMoveId === entry.moveId;
                        const isOff = isMoveOffensive(mv);
                        const baseRng = getSkillEffectiveRange(mv, {});
                        const isPendingConfirm =
                          skillMenuConfirmSwap !== null &&
                          skillMenuConfirmSwap.partyIdx === safeIdx &&
                          skillMenuConfirmSwap.incomingMoveId === entry.moveId;

                        return (
                          <div
                            key={`recorded-skill-${entry.moveId}`}
                            data-testid={`recorded-skill-card-${entry.moveId}`}
                            className="w-full rounded-[2px] border border-cyan-500/35 bg-[#050e0b] p-2 space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1 text-xs font-bold">
                                  <span className="text-emerald-50">
                                    {mv.name}
                                  </span>
                                  <span
                                    className={`px-1 rounded-[2px] border text-[10px] leading-tight ${ALL_TYPE_BADGE_STYLES[mv.type]}`}>
                                    {getMoveTypeDisplayCode(mv.type)}
                                  </span>
                                  <span
                                    className={`px-1 rounded-[2px] border text-[9.5px] leading-tight ${getMoveCategoryColor(mv.category)}`}>
                                    {getMoveCategoryLabel(mv.category)}
                                  </span>
                                  {entry.badgeKind === 'archived' && (
                                    <span
                                      data-testid={`badge-archived-${entry.moveId}`}
                                      className="px-1 rounded-[2px] bg-amber-400/20 border border-amber-400/70 text-amber-200 text-[9px] font-extrabold">
                                      ARCHIVED (BASE)
                                    </span>
                                  )}
                                  {entry.badgeKind === 'gateway' && (
                                    <span
                                      data-testid={`badge-gateway-${entry.moveId}`}
                                      className="px-1 rounded-[2px] bg-yellow-400/20 border border-yellow-300/80 text-yellow-200 text-[9px] font-extrabold">
                                      TRIPLE GATEWAY
                                    </span>
                                  )}
                                  {entry.badgeKind === 'gateway_archived' && (
                                    <span
                                      data-testid={`badge-gateway-${entry.moveId}`}
                                      className="px-1 rounded-[2px] bg-yellow-400/20 border border-amber-300/80 text-amber-200 text-[9px] font-extrabold">
                                      TRIPLE GATEWAY · BASE
                                    </span>
                                  )}
                                  {isOff && (
                                    <span className="text-[10px] text-cyan-300">
                                      RNG {baseRng}/{MAX_SKILL_RANGE}
                                    </span>
                                  )}
                                  {isHealMove(mv) && (
                                    <span className="text-[10px] text-emerald-300">
                                      1T CD
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10.5px] text-emerald-100/75 leading-snug">
                                  {mv.summary}
                                </div>
                              </div>

                              <button
                                type="button"
                                data-testid={`recorded-skill-equip-btn-${entry.moveId}`}
                                onClick={() => {
                                  onSetConfirmSwap(null);
                                  onSetEquipMoveId(
                                    isExpanded ? null : entry.moveId,
                                  );
                                  gameAudio.playCrispClick();
                                }}
                                className={`shrink-0 min-h-[34px] px-2.5 py-1 rounded-[2px] font-bold text-[10.5px] whitespace-nowrap transition-colors cursor-pointer ${
                                  isExpanded
                                    ? 'bg-amber-400 text-[#030907]'
                                    : 'bg-cyan-400 hover:bg-cyan-300 text-[#030907]'
                                }`}>
                                {isExpanded ? 'CLOSE' : 'SWAP → S2–5'}
                              </button>
                            </div>

                            {isExpanded && (
                              <div
                                data-testid={`recorded-skill-slot-picker-${entry.moveId}`}
                                className="pt-1.5 border-t border-cyan-500/25 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold text-cyan-300">
                                  <span>
                                    CHOOSE ACTIVE SLOT (SLOTS 2–5):
                                  </span>
                                  <span className="text-slate-400">
                                    Slot 1 Basic Strike is fixed
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                  {[1, 2, 3, 4].map((slotIdx) => {
                                    const curSlot = mon.equippedMoves[slotIdx];
                                    const curMv = curSlot
                                      ? getMove(curSlot.moveId)
                                      : null;
                                    const curRank =
                                      curSlot && curMv
                                        ? getCombinedSkillRank(
                                            curMv,
                                            mon.moveUpgrades,
                                            curSlot.affixes,
                                          )
                                        : 0;
                                    const isSelectedConfirmTarget =
                                      isPendingConfirm &&
                                      skillMenuConfirmSwap?.targetSlotIdx ===
                                        slotIdx;

                                    return (
                                      <button
                                        key={`swap-target-${entry.moveId}-${slotIdx}`}
                                        type="button"
                                        data-testid={`recorded-swap-slot-${entry.moveId}-${slotIdx}`}
                                        onClick={() => {
                                          if (curRank > 0) {
                                            onSetConfirmSwap({
                                              partyIdx: safeIdx,
                                              incomingMoveId: entry.moveId,
                                              targetSlotIdx: slotIdx,
                                            });
                                            gameAudio.playCrispClick();
                                          } else {
                                            onSwapRecordedSkill(
                                              safeIdx,
                                              entry.moveId,
                                              slotIdx,
                                            );
                                          }
                                        }}
                                        className={`min-h-[46px] p-1.5 rounded-[2px] border text-left transition-colors cursor-pointer ${
                                          isSelectedConfirmTarget
                                            ? 'border-amber-300 bg-rose-950/75 text-white ring-1 ring-amber-300'
                                            : 'border-emerald-500/35 hover:border-cyan-300 bg-[#030907] hover:bg-[#0f2a52]/80 text-emerald-50'
                                        }`}>
                                        <div className="flex items-center justify-between gap-1 text-[9.5px] font-bold">
                                          <span className="text-cyan-300">
                                            [{slotIdx + 1}]
                                          </span>
                                          <span
                                            className={
                                              curRank > 0
                                                ? 'text-amber-300'
                                                : 'text-emerald-300'
                                            }>
                                            {!curMv
                                              ? 'OPEN'
                                              : curRank > 0
                                                ? `+${curRank} UPG`
                                                : 'BASE'}
                                          </span>
                                        </div>
                                        <div className="text-[10.5px] font-bold truncate">
                                          {curMv ? curMv.name : 'Empty Slot'}
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>

                                {isPendingConfirm &&
                                  skillMenuConfirmSwap &&
                                  (() => {
                                    const outSlot =
                                      mon.equippedMoves[
                                        skillMenuConfirmSwap.targetSlotIdx
                                      ];
                                    const outMove = outSlot
                                      ? getMove(outSlot.moveId)
                                      : null;
                                    const outRank =
                                      outSlot && outMove
                                        ? getCombinedSkillRank(
                                            outMove,
                                            mon.moveUpgrades,
                                            outSlot.affixes,
                                          )
                                        : 0;
                                    return (
                                      <div
                                        data-testid="skill-menu-upgrade-loss-warning"
                                        className="rounded-[2px] border border-amber-400 bg-rose-950/85 p-2 space-y-1.5">
                                        <div className="text-[11px] font-bold text-amber-200 leading-snug">
                                          ⚠ Replacing{' '}
                                          {outMove?.name ?? 'Active Skill'} (+
                                          {outRank} upgrade
                                          {outRank === 1 ? '' : 's'}) will reset
                                          its upgrades and archive it at base
                                          rank.
                                        </div>
                                        <div className="grid grid-cols-2 gap-1.5">
                                          <button
                                            type="button"
                                            data-testid="confirm-skill-menu-swap-btn"
                                            onClick={() =>
                                              onSwapRecordedSkill(
                                                skillMenuConfirmSwap.partyIdx,
                                                skillMenuConfirmSwap.incomingMoveId,
                                                skillMenuConfirmSwap.targetSlotIdx,
                                              )
                                            }
                                            className="min-h-[36px] px-2 py-1 rounded-[2px] bg-amber-400 hover:bg-amber-300 text-[#030907] font-bold text-[11px] cursor-pointer">
                                            CONFIRM SWAP (RESET)
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              onSetConfirmSwap(null);
                                              gameAudio.playCrispClick();
                                            }}
                                            className="min-h-[36px] px-2 py-1 rounded-[2px] bg-[#030907] hover:bg-emerald-500/15 text-emerald-100 border border-emerald-500/40 font-bold text-[11px] cursor-pointer">
                                            CANCEL
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })()}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        {!tutorialActive && (
          <div className="w-full shrink-0 grid grid-cols-2 gap-2 pt-1 border-t border-emerald-500/25">
            {!isLeader && mon.hp > 0 ? (
              <button
                type="button"
                data-testid="stats-set-leader-button"
                onClick={() => onSetAsLeader(safeIdx)}
                className="w-full min-h-[40px] sm:min-h-[44px] px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-[2px] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                <Shield size={15} />
                <span>Set as Leader</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  gameAudio.playCrispClick();
                }}
                className="w-full min-h-[40px] sm:min-h-[44px] px-3 py-1.5 bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-100 border border-emerald-500/45 rounded-[2px] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                <Play size={14} />
                <span>Resume Delve</span>
              </button>
            )}

            <button
              type="button"
              data-testid="stats-edit-moves-button"
              onClick={() => onOpenEditMoves(safeIdx)}
              className="w-full min-h-[40px] sm:min-h-[44px] px-3 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 rounded-[2px] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
              <Sparkles size={15} />
              <span>Edit Moves</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
