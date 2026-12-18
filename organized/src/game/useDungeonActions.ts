// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Controller: `DungeonController`.
 * Encapsulates sequential actor-by-actor turn execution, player dungeon movement/skills/wait/bag/switch,
 * and all high-impact modal confirmations (Chest Relic Draft, Level-Up Affix/Skill, Embraura Branch,
 * Full-Party Recruit Replacement, and In-Run Skill Swapping).
 */
import {useCallback, useEffect, useRef} from 'react';
import {getConfig} from '../../constants';
import {
  ALL_MONSTER_TYPES,
  applyEvolutionToSpecies,
  canSkillHitEnemy,
  canTriggerBranchEvolution,
  EMBRAURA_SPECIES_ID,
  findAdjacentTarget,
  findNearestOpenTileForAlly,
  findRangedTarget8Way,
  getClosestEnemyTile,
  getDualTypeMultiplier,
  getEnemiesInChebyshevRange,
  getEnemyChebyshevDistanceToPoint,
  getRunStarterLevel,
  getSpecies,
  getVisibleCombatEnemies,
  isTileOccupiedByEnemy,
  LINE_VISUALS,
  PartyMonster,
  spawnRespawnEnemyInEmptyRoom,
  TreasureChest,
  WildMonster,
} from '../../gameData';
import {
  addRunItem,
  getChestRerollCost,
  getChestSalvageBaseCe,
  getItemStack,
  getRunItemStatMultipliers,
  RARITY_STYLES,
  RogueliteItem,
  rollChestChoices,
} from '../../itemsData';
import {
  createMonsterAnimState,
  syncMonsterAnimPosition,
  triggerMonsterStep,
} from '../../monsterAnimations';
import {
  applyHeal,
  computeStackedMoveModifiers,
  EquippedMoveSlot,
  extractMoveSlotIds,
  getEffectiveMoveCooldown,
  getLearnableMovesForSlot,
  getLearnableMovesForTypes,
  getMove,
  getMoveUpgrade,
  getUpgradeStackCount,
  hasStatus,
  incrementMoveUpgrade,
  isHealMove,
  isMoveOffensive,
  isNegativeStatus,
  isNeutralBasicStrike,
  MOVE_POOL,
  MOVE_SLOT_COUNT,
  NEUTRAL_BASIC_STRIKE_ID,
  pickBestNextMoveForSlot,
  recordReplacedSkill,
  removeSkillFromRecorded,
  sanitizeMoveLoadoutForTypes,
  stripSkillUpgrades,
} from '../../movesData';
import {SwipeEvent} from '../../TouchControls';
import {TownBonuses, TownSaveState} from '../../townData';
import {gameAudio, GameState} from '../../utils/helper';
import {EvolutionStageItem} from '../components/EvolutionOverlay';
import {getAttackVfxWaitMs, spawnAttackVfx} from './attackVfx';
import {
  applySystemCacheSurge,
  collectPickupAt,
  CombatContext,
  executeMoveSlot,
  getRunCeMultiplier,
  getRunHealMultiplier,
  handlePartyMemberFainted,
  recalculatePartyRelicStats,
  resolveRoundEndStatusTicks,
} from './combatResolver';
import {
  buildRolledAffixesForMember,
  findPartyMemberForBranchEvolution,
  formatEnemyLogName,
  getPartyMemberMaxAttackRange,
  getPartyMemberSlotBadge,
  syncPlayerCombatSpeedState,
} from './dungeonHelpers';
import {
  descendToNextFloor,
  triggerSteppedTrap,
} from './dungeonStepController';
import {
  PendingBranchEvolution,
  PendingChestOffer,
  PendingMoveChoice,
  PendingRecruitOffer,
  SimState,
  ViewMode,
} from './dungeonTypes';
import {preloadMonsterImages} from './proceduralMonsterSprites';
import {normalizeRelicCodexId} from './relicLore';
import {
  AFFIX_RARITY_META,
  applyAffixToSkillMap,
  canApplyAffixToSkill,
  computeSkillAffixEffects,
  getCombinedSkillRank,
  SKILL_AFFIX_DEFINITIONS,
  SkillAffixId,
} from './skillAffixes';
import {
  prepareAllyPhaseQueue,
  prepareEnemyPhase,
  resolveSingleAllyTurn,
  resolveSingleEnemyTurn,
} from './turnAiController';

export interface DungeonActionsDeps {
  simRef: React.MutableRefObject<SimState>;
  viewModeRef: React.MutableRefObject<ViewMode>;
  gameStateRef: React.MutableRefObject<GameState>;
  townSaveRef: React.MutableRefObject<TownSaveState>;
  townBonusesRef: React.MutableRefObject<TownBonuses>;
  anyModalOpenRef: React.MutableRefObject<boolean>;
  tutorialActiveRef: React.MutableRefObject<boolean>;
  swipeRef: React.MutableRefObject<SwipeEvent | null>;
  playerFacingDirRef: React.MutableRefObject<{dx: number; dy: number}>;
  radarWasAlignedRef: React.MutableRefObject<boolean>;
  radarLastDistRef: React.MutableRefObject<number | null>;
  canvasDirtyRef: React.MutableRefObject<boolean>;
  skipCooldownTickRef: React.MutableRefObject<boolean>;
  justUsedCooldownSlotsRef: React.MutableRefObject<Set<string>>;
  pendingChestOffer: PendingChestOffer | null;
  pendingRecruitOffers: PendingRecruitOffer[];
  isModalArmedNow: () => boolean;
  isGameplayBlockedNow: () => boolean;
  getCombatContext: () => CombatContext;
  syncStairsRadar: (opts?: {immediateCheck?: boolean}) => void;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  updateTownSave: (updater: (prev: TownSaveState) => TownSaveState) => void;
  enqueueEvolutionBatch: (items: EvolutionStageItem[]) => void;
  enqueueBranchEvolutions: (entries: PendingBranchEvolution[]) => void;
  setPendingMoveChoices: React.Dispatch<
    React.SetStateAction<PendingMoveChoice[]>
  >;
  setPendingBranchEvolutions: React.Dispatch<
    React.SetStateAction<PendingBranchEvolution[]>
  >;
  setPendingChestOffer: React.Dispatch<
    React.SetStateAction<PendingChestOffer | null>
  >;
  setPendingRecruitOffers: React.Dispatch<
    React.SetStateAction<PendingRecruitOffer[]>
  >;
  setLevelUpStep: (step: 'CHOICE' | 'UPGRADE' | 'SKILL') => void;
  setSelectedLevelUpOption: (v: null) => void;
  setSelectedLevelUpSkillSlot: (v: number | null) => void;
  setSelectedLevelUpReplaceSlot: (v: number | null) => void;
  setSelectedBranchEvoId: (v: number | null) => void;
  setSelectedChestItemId: (v: string | null) => void;
  setSelectedRecruitReplaceSlot: (v: number | null) => void;
  setSkillMenuEquipMoveId: (v: string | null) => void;
  setSkillMenuConfirmSwap: (v: null) => void;
  setInRunMoveConfirmReplace: (
    v: {partyIdx: number; slotIdx: 0 | 1 | 2 | 3 | 4; moveId: string} | null,
  ) => void;
  setIsBagOpen: (v: boolean) => void;
  triggerFloor100Cutscene: () => void;
  syncHud: () => void;
  persistActiveDelveNow: (syncReact?: boolean) => void;
  scheduleDebouncedDelveSave: () => void;
  unlockSpeciesInTown: (speciesId: number) => boolean;
}

export function useDungeonActions(deps: DungeonActionsDeps) {
  const depsRef = useRef(deps);
  depsRef.current = deps;

  const isTurnResolvingRef = useRef(false);
  const turnRunIdRef = useRef(0);
  const turnTimersRef = useRef<Set<number>>(new Set());
  const deferredModalsRef = useRef<{
    evolutions: EvolutionStageItem[];
    moveChoices: PendingMoveChoice[];
    branchEvos: PendingBranchEvolution[];
    recruitOffers: PendingRecruitOffer[];
  }>({evolutions: [], moveChoices: [], branchEvos: [], recruitOffers: []});

  const cancelTurnSequence = useCallback(() => {
    turnRunIdRef.current += 1;
    for (const tid of turnTimersRef.current) {
      window.clearTimeout(tid);
    }
    turnTimersRef.current.clear();
    deferredModalsRef.current = {
      evolutions: [],
      moveChoices: [],
      branchEvos: [],
      recruitOffers: [],
    };
    isTurnResolvingRef.current = false;
  }, []);

  useEffect(() => () => cancelTurnSequence(), [cancelTurnSequence]);

  const waitTurnMs = useCallback((ms: number, runId: number): Promise<boolean> => {
    if (ms <= 0) {
      return Promise.resolve(
        turnRunIdRef.current === runId &&
          depsRef.current.viewModeRef.current === 'DUNGEON' &&
          depsRef.current.gameStateRef.current.status === 'PLAYING',
      );
    }
    return new Promise((resolve) => {
      const tid = window.setTimeout(() => {
        turnTimersRef.current.delete(tid);
        resolve(
          turnRunIdRef.current === runId &&
            depsRef.current.viewModeRef.current === 'DUNGEON' &&
            depsRef.current.gameStateRef.current.status === 'PLAYING',
        );
      }, ms);
      turnTimersRef.current.add(tid);
    });
  }, []);

  const flushDeferredTurnModals = useCallback(() => {
    const d = depsRef.current;
    const q = deferredModalsRef.current;
    if (q.evolutions.length > 0) {
      const items = [...q.evolutions];
      q.evolutions = [];
      d.enqueueEvolutionBatch(items);
    }
    if (q.branchEvos.length > 0) {
      const items = [...q.branchEvos];
      q.branchEvos = [];
      d.enqueueBranchEvolutions(items);
    }
    if (q.moveChoices.length > 0) {
      const items = [...q.moveChoices];
      q.moveChoices = [];
      d.setPendingMoveChoices((prev) => [...prev, ...items]);
    }
    if (q.recruitOffers.length > 0) {
      const items = [...q.recruitOffers];
      q.recruitOffers = [];
      d.setPendingRecruitOffers((prev) => [...prev, ...items]);
    }
  }, []);

  const runSequentialTurnAfterPlayer = useCallback(
    async (opts: {
      playerWaitMs: number;
      swappedFollowerUid?: string;
      isPureExploreStep?: boolean;
    }) => {
      const d = depsRef.current;
      const sim = d.simRef.current;
      const runId = ++turnRunIdRef.current;
      isTurnResolvingRef.current = true;
      const isPureExploreStep = Boolean(opts.isPureExploreStep);

      try {
        d.syncHud();
        if (opts.playerWaitMs > 0) {
          const ok = await waitTurnMs(opts.playerWaitMs, runId);
          if (!ok) return;
        }

        const followerQueue = prepareAllyPhaseQueue(sim);
        const swappedSet = new Set<string>();
        if (opts.swappedFollowerUid) swappedSet.add(opts.swappedFollowerUid);

        for (const allyIdx of followerQueue) {
          if (
            turnRunIdRef.current !== runId ||
            d.viewModeRef.current !== 'DUNGEON' ||
            d.gameStateRef.current.status !== 'PLAYING'
          ) {
            return;
          }
          const allyRes = resolveSingleAllyTurn(
            d.getCombatContext(),
            allyIdx,
            swappedSet,
            opts.swappedFollowerUid,
            isPureExploreStep,
            d.justUsedCooldownSlotsRef.current,
          );
          if (allyRes.endedGame) {
            syncPlayerCombatSpeedState(sim, true);
            d.syncHud();
            return;
          }
          if (allyRes.acted) d.syncHud();
          if (allyRes.waitMs > 0) {
            const ok = await waitTurnMs(allyRes.waitMs, runId);
            if (!ok) return;
          }
        }

        const runEnemies = prepareEnemyPhase(
          d.getCombatContext(),
          d.skipCooldownTickRef,
          d.justUsedCooldownSlotsRef.current,
        );
        if (runEnemies) {
          const enemySnapshot = [...sim.enemies];
          let visibleMoversStepped = 0;
          for (const enemy of enemySnapshot) {
            if (
              turnRunIdRef.current !== runId ||
              d.viewModeRef.current !== 'DUNGEON' ||
              d.gameStateRef.current.status !== 'PLAYING'
            ) {
              return;
            }
            if (enemy.hp <= 0) continue;
            const enemyRes = resolveSingleEnemyTurn(d.getCombatContext(), enemy);
            if (enemyRes.endedGame) {
              syncPlayerCombatSpeedState(sim, true);
              d.syncHud();
              return;
            }
            if (enemyRes.acted && enemyRes.visible) d.syncHud();
            if (enemyRes.waitMs > 0) {
              const effectiveWait = enemyRes.isMoveOnly
                ? visibleMoversStepped === 0
                  ? 105
                  : 55
                : enemyRes.waitMs;
              if (enemyRes.isMoveOnly) visibleMoversStepped += 1;
              const ok = await waitTurnMs(effectiveWait, runId);
              if (!ok) return;
            }
          }

          if (
            turnRunIdRef.current !== runId ||
            d.viewModeRef.current !== 'DUNGEON' ||
            d.gameStateRef.current.status !== 'PLAYING'
          ) {
            return;
          }
          resolveRoundEndStatusTicks(d.getCombatContext());
        }

        syncPlayerCombatSpeedState(sim, true);
        d.syncHud();
        flushDeferredTurnModals();
        d.scheduleDebouncedDelveSave();
      } finally {
        if (turnRunIdRef.current === runId) {
          isTurnResolvingRef.current = false;
        }
      }
    },
    [flushDeferredTurnModals, waitTurnMs],
  );

  const checkLeaderControlLock = useCallback((): boolean => {
    const d = depsRef.current;
    const ctx = d.getCombatContext();
    const sim = d.simRef.current;
    const active = sim.party[sim.activeIndex];
    if (!active || active.hp <= 0) return true;

    if (hasStatus(active, 'stun')) {
      ctx.spawnFloatingText(sim.player.gx, sim.player.gy - 0.25, 'STUNNED!', '#facc15');
      ctx.pushLog(`${active.name} is STUNNED — TURN SKIPPED!`);
      gameAudio.playErrorBuzz();
      sim.leaderPrevPos = null;
      void runSequentialTurnAfterPlayer({playerWaitMs: 260});
      return true;
    }

    const confVal = active.statuses.find(
      (s) => s.kind === 'confuse' && s.turns > 0,
    )?.value;
    if (confVal && Math.random() * 100 < confVal) {
      const selfDmg = Math.max(1, Math.round(active.maxHp * 0.1));
      active.hp = Math.max(0, active.hp - selfDmg);
      sim.player.hitFlash = 0.22;
      ctx.spawnBurst(sim.player.gx, sim.player.gy, '#e879f9', 10);
      ctx.spawnFloatingText(
        sim.player.gx,
        sim.player.gy,
        `CONFUSED -${selfDmg}`,
        '#e879f9',
      );
      ctx.pushLog(`${active.name} hurt itself in confusion (-${selfDmg})!`);
      gameAudio.playErrorBuzz();
      if (active.hp <= 0) {
        if (
          handlePartyMemberFainted(ctx, sim.activeIndex, sim.player.gx, sim.player.gy)
        ) {
          d.syncHud();
          return true;
        }
      }
      sim.leaderPrevPos = null;
      void runSequentialTurnAfterPlayer({playerWaitMs: 300});
      return true;
    }
    return false;
  }, [runSequentialTurnAfterPlayer]);

  const executeBumpAttack = useCallback(
    (enemy: WildMonster) => {
      const d = depsRef.current;
      if (isTurnResolvingRef.current || d.tutorialActiveRef.current) return;
      const sim = d.simRef.current;
      const active = sim.party[sim.activeIndex];
      if (!active || active.hp <= 0) return;
      if (checkLeaderControlLock()) return;

      const unlockedActive = active.equippedMoves.filter(
        (s): s is EquippedMoveSlot => s !== null,
      );
      const basicPool = unlockedActive.filter(
        (s) => getMove(s.moveId).category === 'basic_attack',
      );
      let offensiveSlot: EquippedMoveSlot | null = null;
      if (basicPool.length > 0) {
        let bestSlot = basicPool[0];
        let bestScore =
          getMove(bestSlot.moveId).base_power *
          computeSkillAffixEffects(
            getMove(bestSlot.moveId),
            bestSlot.affixes,
          ).powerMult *
          getDualTypeMultiplier(
            getMove(bestSlot.moveId).type,
            enemy.types,
          );
        for (let i = 1; i < basicPool.length; i++) {
          const mv = getMove(basicPool[i].moveId);
          const sc =
            mv.base_power *
            computeSkillAffixEffects(mv, basicPool[i].affixes).powerMult *
            getDualTypeMultiplier(mv.type, enemy.types);
          if (sc > bestScore) {
            bestSlot = basicPool[i];
            bestScore = sc;
          }
        }
        offensiveSlot = bestSlot;
      } else {
        offensiveSlot =
          unlockedActive.find(
            (s) => getMove(s.moveId).category === 'dot_debuff',
          ) ?? null;
      }

      sim.leaderPrevPos = null;
      isTurnResolvingRef.current = true;
      const res = executeMoveSlot(d.getCombatContext(), {
        actor: active,
        actorName: active.name,
        isPlayerTeam: true,
        actorGx: sim.player.gx,
        actorGy: sim.player.gy,
        slot: offensiveSlot,
        primaryEnemy: enemy,
        isLeaderActor: true,
      });
      if (res.endedGame) {
        isTurnResolvingRef.current = false;
        syncPlayerCombatSpeedState(sim, true);
        d.syncHud();
        return;
      }

      void runSequentialTurnAfterPlayer({playerWaitMs: res.waitMs});
    },
    [checkLeaderControlLock, runSequentialTurnAfterPlayer],
  );

  const openTreasureChest = useCallback((chest: TreasureChest) => {
    if (chest.opened) return;
    const d = depsRef.current;
    const ctx = d.getCombatContext();
    const sim = d.simRef.current;
    chest.opened = true;
    ctx.spawnBurst(chest.gx, chest.gy, '#facc15', 24);
    ctx.spawnBurst(chest.gx, chest.gy, '#22d3ee', 16);
    ctx.spawnFloatingText(chest.gx, chest.gy - 0.3, 'DATA CACHE!', '#facc15');
    gameAudio.playLevelUpStinger();
    gameAudio.playCoinPickup();

    const choices = rollChestChoices(sim.floor, chest.tier);
    d.setPendingChestOffer({
      chestUid: chest.uid,
      tier: chest.tier,
      choices,
      rerollsUsed: 0,
    });
    ctx.pushLog(
      chest.tier === 'NORMAL'
        ? 'Opened a Cyber Data Chest! Pick 1 of 3 Relics.'
        : 'Opened a Boss Data Cache! Pick 1 of 3 Rare+ Relics.',
    );
    d.syncHud();
    d.persistActiveDelveNow(false);
  }, []);

  const stepDirection = useCallback(
    (dx: number, dy: number) => {
      const d = depsRef.current;
      if (isTurnResolvingRef.current || d.isGameplayBlockedNow()) return;

      const sim = d.simRef.current;
      const bonuses = d.townBonusesRef.current;
      const ctx = d.getCombatContext();
      const wasInCombat =
        getVisibleCombatEnemies(sim.map, sim.enemies, sim.player.gx, sim.player.gy)
          .length > 0;
      if (wasInCombat) {
        syncPlayerCombatSpeedState(sim, !sim.inCombatSpeed);
      } else if (sim.inCombatSpeed) {
        syncPlayerCombatSpeedState(sim, true);
      }

      if (dx !== 0) sim.player.facing = dx > 0 ? 'right' : 'left';
      sim.player.lastDir = {dx, dy};
      d.playerFacingDirRef.current = {dx, dy};

      const nx = sim.player.gx + dx;
      const ny = sim.player.gy + dy;
      if (nx < 0 || nx >= sim.map.cols || ny < 0 || ny >= sim.map.rows) {
        d.syncStairsRadar({immediateCheck: true});
        return;
      }

      const adjEnemy = sim.enemies.find(
        (e) => e.hp > 0 && isTileOccupiedByEnemy(e, nx, ny),
      );
      if (adjEnemy) {
        d.syncStairsRadar({immediateCheck: true});
        executeBumpAttack(adjEnemy);
        return;
      }

      const active = sim.party[sim.activeIndex];
      if (active && hasStatus(active, 'stun')) {
        d.syncStairsRadar({immediateCheck: true});
        checkLeaderControlLock();
        return;
      }
      if (active && hasStatus(active, 'trap')) {
        d.syncStairsRadar({immediateCheck: true});
        ctx.spawnFloatingText(
          sim.player.gx,
          sim.player.gy - 0.25,
          'TRAPPED!',
          '#f59e0b',
        );
        ctx.pushLog(
          `${active.name} is trapped! Attack adjacent foes or use a skill.`,
        );
        gameAudio.playErrorBuzz();
        d.syncHud();
        return;
      }

      if (sim.map.tiles[ny][nx] === 0) {
        d.syncStairsRadar({immediateCheck: true});
        return;
      }

      const prevGx = sim.player.gx;
      const prevGy = sim.player.gy;
      let swappedFollowerUid: string | undefined;

      const occupantFollower = sim.party.find(
        (m, idx) =>
          idx !== sim.activeIndex && m.hp > 0 && m.gx === nx && m.gy === ny,
      );
      if (occupantFollower) {
        occupantFollower.gx = prevGx;
        occupantFollower.gy = prevGy;
        if (prevGx !== nx) {
          occupantFollower.facing = prevGx > nx ? 'right' : 'left';
        }
        triggerMonsterStep(occupantFollower.anim, nx, ny, prevGx, prevGy);
        swappedFollowerUid = occupantFollower.uid;
        ctx.spawnBurst(nx, ny, '#2dd4bf', 6);
      }

      sim.player.gx = nx;
      sim.player.gy = ny;
      sim.stepsTaken += 1;
      triggerMonsterStep(sim.player.anim, prevGx, prevGy, nx, ny);
      sim.leaderPrevPos = {gx: prevGx, gy: prevGy};
      sim.leaderTrail = [
        {gx: nx, gy: ny},
        ...sim.leaderTrail.filter((pt) => !(pt.gx === nx && pt.gy === ny)),
      ].slice(0, 12);
      const leaderMon = sim.party[sim.activeIndex];
      if (leaderMon) {
        leaderMon.gx = nx;
        leaderMon.gy = ny;
        leaderMon.facing = sim.player.facing;
        triggerMonsterStep(leaderMon.anim, prevGx, prevGy, nx, ny);
        ctx.spawnStepParticles(
          leaderMon.speciesId,
          false,
          prevGx,
          prevGy,
          dx,
          dy,
          1,
          false,
        );
      }
      ctx.updatePartyVisibility(sim);
      gameAudio.playCrispClick();
      d.syncStairsRadar({immediateCheck: true});

      const enemyNearby = sim.enemies.some(
        (e) => e.hp > 0 && getEnemyChebyshevDistanceToPoint(e, nx, ny) <= 2,
      );
      if (!enemyNearby) {
        sim.peacefulStepCounter += 1;
        if (sim.peacefulStepCounter >= 4) {
          sim.peacefulStepCounter = 0;
          sim.party.forEach((member) => {
            if (member.hp > 0 && member.hp < member.maxHp) {
              applyHeal(member, Math.max(2, Math.round(member.maxHp * 0.025)));
            }
          });
        }
      } else {
        sim.peacefulStepCounter = 0;
      }

      const steppedChest = sim.chests.find(
        (c) => !c.opened && c.gx === nx && c.gy === ny,
      );
      if (steppedChest) {
        syncPlayerCombatSpeedState(sim, true);
        openTreasureChest(steppedChest);
        return;
      }

      let forceEndTurnFromTrap = false;
      const steppedTrap = sim.traps.find(
        (tr) => !tr.triggered && tr.x === nx && tr.y === ny,
      );
      if (steppedTrap && active && active.hp > 0) {
        const res = triggerSteppedTrap({
          ctx,
          steppedTrap,
          active,
          nx,
          ny,
          skipCooldownTickRef: d.skipCooldownTickRef,
          onWarpRadarReset: () => {
            d.radarWasAlignedRef.current = false;
            d.radarLastDistRef.current = null;
            d.syncStairsRadar({immediateCheck: true});
          },
        });
        forceEndTurnFromTrap = res.forceEndTurn;
      }

      collectPickupAt(ctx, sim.player.gx, sim.player.gy, sim.activeIndex);

      if (sim.map.tiles[ny][nx] === 2 && sim.floor < sim.targetDepth) {
        cancelTurnSequence();
        descendToNextFloor({
          ctx,
          bonuses,
          justUsedCooldownSlots: d.justUsedCooldownSlotsRef.current,
          onResetRadarForFloor: (dir) => {
            d.playerFacingDirRef.current = dir;
            d.radarWasAlignedRef.current = false;
            d.radarLastDistRef.current = null;
          },
          onTriggerFloor100Cutscene: d.triggerFloor100Cutscene,
          onAdvanceLevelAndScore: (nextFloor, floorBonus) => {
            d.gameStateRef.current = {
              ...d.gameStateRef.current,
              level: nextFloor,
              score: d.gameStateRef.current.score + floorBonus,
            };
            d.setGameState((prev) => ({
              ...prev,
              level: nextFloor,
              score: prev.score + floorBonus,
            }));
          },
        });
        d.syncHud();
        d.persistActiveDelveNow(false);
        return;
      }

      if (!sim.map.isBossArenaFloor) {
        sim.stepsSinceRespawn += 1;
        if (sim.stepsSinceRespawn >= 20) {
          sim.stepsSinceRespawn = 0;
          const respawned = spawnRespawnEnemyInEmptyRoom(
            sim.map,
            sim.floor,
            sim.enemies,
            sim.party,
            sim.activeIndex,
            sim.player.gx,
            sim.player.gy,
            sim.pickups,
            sim.chests,
            bonuses.overclockEnemyStatMult,
            sim.targetDepth,
            sim.activeThemeTypes,
            getRunStarterLevel(sim.party),
            bonuses.activeOverclockTier,
          );
          if (respawned) {
            preloadMonsterImages([respawned.speciesId]);
            ctx.pushLog('A wild PNGMon respawned in a distant room...');
          }
        }
      }

      const nowCombatEnemies = getVisibleCombatEnemies(
        sim.map,
        sim.enemies,
        sim.player.gx,
        sim.player.gy,
      );
      if (
        wasInCombat &&
        !forceEndTurnFromTrap &&
        nowCombatEnemies.length > 0 &&
        sim.playerCombatMovesMax > 1
      ) {
        sim.playerCombatMovesLeft = Math.max(0, sim.playerCombatMovesLeft - 1);
        if (sim.playerCombatMovesLeft > 0) {
          d.syncHud();
          d.scheduleDebouncedDelveSave();
          return;
        }
      }

      const anyEnemyVisible = nowCombatEnemies.length > 0;
      void runSequentialTurnAfterPlayer({
        playerWaitMs: anyEnemyVisible ? 120 : 0,
        swappedFollowerUid,
        isPureExploreStep: !anyEnemyVisible,
      });
    },
    [
      cancelTurnSequence,
      checkLeaderControlLock,
      executeBumpAttack,
      openTreasureChest,
      runSequentialTurnAfterPlayer,
    ],
  );

  const handleWaitTurn = useCallback(
    (isHoldRepeat = false): boolean => {
      const d = depsRef.current;
      if (isTurnResolvingRef.current || d.isGameplayBlockedNow()) return false;

      const sim = d.simRef.current;
      const bonuses = d.townBonusesRef.current;
      const ctx = d.getCombatContext();
      const active = sim.party[sim.activeIndex];
      if (!active || active.hp <= 0) return false;

      const hasAdjacentEnemy = (): boolean =>
        sim.enemies.some(
          (e) =>
            e.hp > 0 &&
            getEnemyChebyshevDistanceToPoint(e, sim.player.gx, sim.player.gy) <=
              1,
        );

      d.swipeRef.current = null;
      sim.leaderPrevPos = null;
      sim.playerCombatMovesLeft = 0;

      if (hasStatus(active, 'stun')) {
        checkLeaderControlLock();
        d.scheduleDebouncedDelveSave();
        return (
          d.gameStateRef.current.status === 'PLAYING' && !hasAdjacentEnemy()
        );
      }

      sim.stepsTaken += 1;
      const enemyNearby = sim.enemies.some(
        (e) =>
          e.hp > 0 &&
          getEnemyChebyshevDistanceToPoint(e, sim.player.gx, sim.player.gy) <= 2,
      );
      if (!enemyNearby) {
        sim.peacefulStepCounter += 1;
        if (sim.peacefulStepCounter >= 4) {
          sim.peacefulStepCounter = 0;
          sim.party.forEach((member) => {
            if (member.hp > 0 && member.hp < member.maxHp) {
              applyHeal(member, Math.max(2, Math.round(member.maxHp * 0.025)));
            }
          });
        }
      } else {
        sim.peacefulStepCounter = 0;
      }

      gameAudio.playCrispClick();
      ctx.spawnFloatingText(
        sim.player.gx,
        sim.player.gy - 0.15,
        isHoldRepeat ? 'HOLD...' : 'WAIT',
        '#67e8f9',
      );
      ctx.pushLog(`${active.name} waited in place.`);

      if (!sim.map.isBossArenaFloor) {
        sim.stepsSinceRespawn += 1;
        if (sim.stepsSinceRespawn >= 20) {
          sim.stepsSinceRespawn = 0;
          const respawned = spawnRespawnEnemyInEmptyRoom(
            sim.map,
            sim.floor,
            sim.enemies,
            sim.party,
            sim.activeIndex,
            sim.player.gx,
            sim.player.gy,
            sim.pickups,
            sim.chests,
            bonuses.overclockEnemyStatMult,
            sim.targetDepth,
            sim.activeThemeTypes,
            getRunStarterLevel(sim.party),
            bonuses.activeOverclockTier,
          );
          if (respawned) {
            preloadMonsterImages([respawned.speciesId]);
            ctx.pushLog('A wild PNGMon respawned in a distant room...');
          }
        }
      }

      const anyEnemyNear =
        getVisibleCombatEnemies(sim.map, sim.enemies, sim.player.gx, sim.player.gy)
          .length > 0;
      void runSequentialTurnAfterPlayer({
        playerWaitMs: anyEnemyNear ? 90 : 0,
        isPureExploreStep: !anyEnemyNear,
      });

      if (
        d.gameStateRef.current.status !== 'PLAYING' ||
        d.anyModalOpenRef.current ||
        hasAdjacentEnemy()
      ) {
        return false;
      }
      return true;
    },
    [checkLeaderControlLock, runSequentialTurnAfterPlayer],
  );

  const triggerMoveAction = useCallback(
    (moveIndex: 1 | 2 | 3 | 4 | 5) => {
      const d = depsRef.current;
      if (isTurnResolvingRef.current || d.isGameplayBlockedNow()) return;

      const sim = d.simRef.current;
      const ctx = d.getCombatContext();
      const active = sim.party[sim.activeIndex];
      if (!active || active.hp <= 0) return;

      const slot = active.equippedMoves[moveIndex - 1];
      if (!slot) {
        ctx.pushLog(
          `Move Slot ${moveIndex} is open — learn a skill on even levels (Lv.2, 4, 6...)!`,
        );
        gameAudio.playErrorBuzz();
        d.syncHud();
        return;
      }
      const move = getMove(slot.moveId);
      if (
        moveIndex >= 2 &&
        !isNeutralBasicStrike(move) &&
        (slot.cooldown ?? 0) > 0
      ) {
        ctx.pushLog(
          `${move.name} is on cooldown (${slot.cooldown}T CD) — use Basic Strike or move!`,
        );
        gameAudio.playErrorBuzz();
        d.syncHud();
        return;
      }

      const slotAffixFx = computeSkillAffixEffects(move, slot.affixes);
      if (isHealMove(move)) {
        const healMods = computeStackedMoveModifiers(
          move,
          active.moveUpgrades,
          slot.upgradeId,
        );
        const resolvedTgt = healMods.targetsOverride ?? move.targets;
        const isTeamHeal =
          resolvedTgt === 'self_and_ally' ||
          resolvedTgt === 'all_allies' ||
          slotAffixFx.allyRadianceFrac > 0;
        const needsHeal = isTeamHeal
          ? sim.party.some((m) => m.hp > 0 && m.hp < m.maxHp)
          : active.hp < active.maxHp;
        const hasPurifyTarget =
          slotAffixFx.purifyCleanseAll &&
          (isTeamHeal
            ? sim.party.some(
                (m) =>
                  m.hp > 0 &&
                  m.statuses.some(
                    (st) => st.turns > 0 && isNegativeStatus(st.kind),
                  ),
              )
            : active.statuses.some(
                (st) => st.turns > 0 && isNegativeStatus(st.kind),
              ));
        if (!needsHeal && !hasPurifyTarget) {
          ctx.spawnFloatingText(
            sim.player.gx,
            sim.player.gy - 0.35,
            'FULL HP',
            '#34d399',
          );
          ctx.pushLog(
            `${active.name} is already at 100% HP — ${move.name} saved!`,
          );
          gameAudio.playErrorBuzz();
          d.syncHud();
          return;
        }
      }

      let targetEnemy: WildMonster | undefined;
      if (isMoveOffensive(move)) {
        const effRange = slotAffixFx.effectiveRange;
        if (isNeutralBasicStrike(move) || effRange <= 1) {
          targetEnemy =
            findAdjacentTarget(
              sim.enemies,
              sim.player.gx,
              sim.player.gy,
              sim.player.lastDir,
              sim.lockedTargetId,
              sim.map,
            ) ?? undefined;
          if (!targetEnemy) {
            ctx.pushLog(
              `Move adjacent (orthogonal or diagonal) to use ${move.name}!`,
            );
            gameAudio.playErrorBuzz();
            d.syncHud();
            return;
          }
        } else {
          targetEnemy =
            findRangedTarget8Way(
              sim.map,
              sim.enemies,
              sim.player.gx,
              sim.player.gy,
              effRange,
              sim.player.lastDir,
              sim.lockedTargetId,
            ) ?? undefined;
          if (!targetEnemy) {
            ctx.pushLog(
              `No visible enemy in clear line of sight (range ${effRange}) for ${move.name}!`,
            );
            gameAudio.playErrorBuzz();
            d.syncHud();
            return;
          }
        }
      }

      if (checkLeaderControlLock()) return;

      sim.leaderPrevPos = null;
      isTurnResolvingRef.current = true;
      const res = executeMoveSlot(ctx, {
        actor: active,
        actorName: active.name,
        isPlayerTeam: true,
        actorGx: sim.player.gx,
        actorGy: sim.player.gy,
        slot,
        primaryEnemy: targetEnemy,
        isLeaderActor: true,
      });
      const postCastCd = getEffectiveMoveCooldown(
        move,
        active.moveUpgrades,
        slot.upgradeId,
        false,
        slotAffixFx.cooldownTrim,
      );
      if (postCastCd > 0) {
        slot.cooldown = postCastCd;
        d.justUsedCooldownSlotsRef.current.add(`${active.uid}:${moveIndex - 1}`);
      }
      if (res.endedGame) {
        isTurnResolvingRef.current = false;
        syncPlayerCombatSpeedState(sim, true);
        d.syncHud();
        return;
      }

      void runSequentialTurnAfterPlayer({playerWaitMs: res.waitMs});
    },
    [checkLeaderControlLock, runSequentialTurnAfterPlayer],
  );

  const consumeBagItem = useCallback(
    (kind: 'ORB' | 'CHIP') => {
      const d = depsRef.current;
      if (isTurnResolvingRef.current || d.isGameplayBlockedNow()) return;
      const sim = d.simRef.current;
      const ctx = d.getCombatContext();
      const active = sim.party[sim.activeIndex];
      if (!active || active.hp <= 0) return;

      if (kind === 'ORB') {
        if (sim.bag.healingOrbs <= 0) {
          ctx.pushLog('No Healing Orbs left in Bag!');
          gameAudio.playErrorBuzz();
          d.syncHud();
          return;
        }
        sim.bag.healingOrbs -= 1;
        const healAmt = Math.max(
          6,
          Math.round(active.maxHp * 0.6 * getRunHealMultiplier(sim)),
        );
        const gained = applyHeal(active, healAmt);
        spawnAttackVfx(
          sim.attackVfx,
          {
            type: active.types[0] ?? 'FLO',
            archetype: 'heal',
            fromGx: sim.player.gx,
            fromGy: sim.player.gy,
            toGx: sim.player.gx,
            toGy: sim.player.gy,
          },
          getConfig('tileSize'),
        );
        ctx.spawnBurst(sim.player.gx, sim.player.gy, '#34d399', 18);
        ctx.spawnFloatingText(
          sim.player.gx,
          sim.player.gy,
          gained > 0 ? `ORB +${gained} HP` : 'MAX HP',
          '#34d399',
        );
        ctx.pushLog(
          gained > 0
            ? `Used Bag Healing Orb: ${active.name} recovered ${gained} HP!`
            : `Used Bag Healing Orb: ${active.name} is already at Max HP!`,
        );
        gameAudio.playPotionGulp();
      } else {
        if (sim.bag.attackChips <= 0) {
          ctx.pushLog('No Attack Boost Chips left in Bag!');
          gameAudio.playErrorBuzz();
          d.syncHud();
          return;
        }
        sim.bag.attackChips -= 1;
        active.atkBuffTurns = 6;
        active.atkBuffPct = sim.bag.chipAtkBonusPct;
        spawnAttackVfx(
          sim.attackVfx,
          {
            type: active.types[0] ?? 'VOL',
            archetype: 'buff_shield',
            fromGx: sim.player.gx,
            fromGy: sim.player.gy,
            toGx: sim.player.gx,
            toGy: sim.player.gy,
          },
          getConfig('tileSize'),
        );
        ctx.spawnBurst(sim.player.gx, sim.player.gy, '#fb923c', 18);
        ctx.spawnFloatingText(
          sim.player.gx,
          sim.player.gy,
          `CHIP +${sim.bag.chipAtkBonusPct}% ATK!`,
          '#fb923c',
        );
        ctx.pushLog(
          `Used Attack Boost Chip: +${sim.bag.chipAtkBonusPct}% ATK for 5 turns!`,
        );
        gameAudio.playPowerupChime();
      }

      d.setIsBagOpen(false);
      sim.leaderPrevPos = null;
      void runSequentialTurnAfterPlayer({
        playerWaitMs: getAttackVfxWaitMs(
          kind === 'ORB' ? 'heal' : 'buff_shield',
          'player',
        ),
      });
    },
    [runSequentialTurnAfterPlayer],
  );

  const switchPartyMember = useCallback((explicitIndex?: number) => {
    const d = depsRef.current;
    if (isTurnResolvingRef.current || d.isGameplayBlockedNow()) return;
    const sim = d.simRef.current;
    const ctx = d.getCombatContext();
    if (sim.party.length <= 1) return;

    let targetIdx = sim.activeIndex;
    if (typeof explicitIndex === 'number') {
      const mon = sim.party[explicitIndex];
      if (!mon || mon.hp <= 0 || explicitIndex === sim.activeIndex) return;
      targetIdx = explicitIndex;
    } else {
      for (let i = 1; i < sim.party.length; i++) {
        const candidate = (sim.activeIndex + i) % sim.party.length;
        if (sim.party[candidate].hp > 0) {
          targetIdx = candidate;
          break;
        }
      }
      if (targetIdx === sim.activeIndex) return;
    }

    const prevLeader = sim.party[sim.activeIndex];
    const nextLeader = sim.party[targetIdx];
    if (prevLeader) {
      prevLeader.gx = sim.player.gx;
      prevLeader.gy = sim.player.gy;
      prevLeader.vx = sim.player.vx;
      prevLeader.vy = sim.player.vy;
      prevLeader.facing = sim.player.facing;
      prevLeader.lungeX = 0;
      prevLeader.lungeY = 0;
      prevLeader.lungeTimer = 0;
      prevLeader.flashTimer = sim.player.hitFlash;
      prevLeader.evolutionFlash = sim.player.evolutionFlash;
      syncMonsterAnimPosition(prevLeader.anim, prevLeader.gx, prevLeader.gy);
    }

    sim.activeIndex = targetIdx;
    sim.player.gx = nextLeader.gx;
    sim.player.gy = nextLeader.gy;
    sim.player.vx = nextLeader.vx;
    sim.player.vy = nextLeader.vy;
    sim.player.facing = nextLeader.facing;
    sim.player.lungeX = 0;
    sim.player.lungeY = 0;
    sim.player.lungeTimer = 0;
    sim.player.hitFlash = nextLeader.flashTimer;
    sim.player.evolutionFlash = nextLeader.evolutionFlash;
    syncMonsterAnimPosition(sim.player.anim, nextLeader.gx, nextLeader.gy);

    sim.leaderPrevPos = null;
    sim.leaderTrail = [{gx: nextLeader.gx, gy: nextLeader.gy}];
    const swapDir = {dx: nextLeader.facing === 'left' ? -1 : 1, dy: 0};
    sim.player.lastDir = swapDir;
    d.playerFacingDirRef.current = swapDir;
    d.radarWasAlignedRef.current = false;
    d.radarLastDistRef.current = null;

    ctx.updatePartyVisibility(sim);
    d.syncStairsRadar({immediateCheck: true});

    if (sim.lockedTargetId) {
      const nextMaxRange = getPartyMemberMaxAttackRange(nextLeader);
      const lockedStillValid = sim.enemies.some(
        (e) =>
          e.uid === sim.lockedTargetId &&
          e.hp > 0 &&
          canSkillHitEnemy(
            sim.map,
            sim.player.gx,
            sim.player.gy,
            e,
            nextMaxRange,
            true,
          ),
      );
      if (!lockedStillValid) sim.lockedTargetId = null;
    }

    ctx.spawnBurst(nextLeader.gx, nextLeader.gy, '#22d3ee', 14);
    ctx.spawnBurst(
      nextLeader.gx,
      nextLeader.gy,
      LINE_VISUALS[nextLeader.lineType].color,
      8,
    );
    ctx.spawnFloatingText(
      nextLeader.gx,
      nextLeader.gy,
      `POV: ${nextLeader.name.toUpperCase()}`,
      '#22d3ee',
    );
    ctx.pushLog(`Switched control to ${nextLeader.name}!`);
    gameAudio.playConfirmSelect();
    syncPlayerCombatSpeedState(sim, true);
    d.syncHud();
    d.scheduleDebouncedDelveSave();
  }, []);

  const cycleLockedTarget = useCallback(() => {
    const d = depsRef.current;
    if (d.isGameplayBlockedNow()) return;
    const sim = d.simRef.current;
    const ctx = d.getCombatContext();
    const maxRange = getPartyMemberMaxAttackRange(sim.party[sim.activeIndex]);
    const candidates = getEnemiesInChebyshevRange(
      sim.map,
      sim.enemies,
      sim.player.gx,
      sim.player.gy,
      maxRange,
    );
    if (candidates.length === 0) {
      sim.lockedTargetId = null;
      gameAudio.playErrorBuzz();
      d.syncHud();
      return;
    }
    const curIdx = sim.lockedTargetId
      ? candidates.findIndex((e) => e.uid === sim.lockedTargetId)
      : 0;
    const nextIdx = curIdx < 0 ? 0 : (curIdx + 1) % candidates.length;
    const nextTarget = candidates[nextIdx];
    sim.lockedTargetId = nextTarget.uid;
    const closest = getClosestEnemyTile(nextTarget, sim.player.gx, sim.player.gy);
    const dx = closest.gx - sim.player.gx;
    const dy = closest.gy - sim.player.gy;
    if (dx !== 0) sim.player.facing = dx > 0 ? 'right' : 'left';
    sim.player.lastDir = {
      dx: dx === 0 ? 0 : Math.sign(dx),
      dy: dy === 0 ? 0 : Math.sign(dy),
    };
    const isDiag = dx !== 0 && dy !== 0;
    ctx.spawnBurst(closest.gx, closest.gy, isDiag ? '#facc15' : '#22d3ee', 6);
    ctx.pushLog(
      `Locked target: ${formatEnemyLogName(nextTarget)}${isDiag ? ' (Diagonal)' : ''} (${nextIdx + 1}/${candidates.length})`,
    );
    gameAudio.playCrispClick();
    d.syncHud();
  }, []);

  const handleSelectChestItem = useCallback((item: RogueliteItem) => {
    const d = depsRef.current;
    if (!d.isModalArmedNow()) return;
    const sim = d.simRef.current;
    const ctx = d.getCombatContext();
    sim.runItems = addRunItem(sim.runItems, item.id);
    const codexRelicId = normalizeRelicCodexId(item.id);
    if (!(d.townSaveRef.current.discoveredRelics ?? []).includes(codexRelicId)) {
      d.updateTownSave((prev) => {
        const prevRelics = prev.discoveredRelics ?? [];
        if (prevRelics.includes(codexRelicId)) return prev;
        return {
          ...prev,
          discoveredRelics: [...prevRelics, codexRelicId].sort(),
        };
      });
    }
    const active = sim.party[sim.activeIndex];
    const accent = RARITY_STYLES[item.rarity].accentHex;
    ctx.spawnBurst(sim.player.gx, sim.player.gy, accent, 20);
    ctx.spawnFloatingText(
      sim.player.gx,
      sim.player.gy - 0.35,
      `+${item.name.toUpperCase()}!`,
      accent,
    );
    gameAudio.playPowerupChime();

    if (item.statBoostKey) {
      recalculatePartyRelicStats(ctx, item.id === 'C1');
      ctx.pushLog(`Equipped ${item.name} (${item.shortEffect})!`);
    } else if (item.id === 'C14') {
      applySystemCacheSurge(ctx);
      ctx.pushLog(`Equipped ${item.name} (${item.shortEffect})!`);
    } else if (item.id === 'L4' && active) {
      const leaderTypes = new Set<string>(active.types);
      const missingTypes = ALL_MONSTER_TYPES.filter((t) => !leaderTypes.has(t));
      const chosenType =
        missingTypes[Math.floor(Math.random() * missingTypes.length)] ??
        ALL_MONSTER_TYPES[0];
      const unlocked = [...MOVE_POOL.filter((m) => m.type === chosenType)]
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      const unlockedIds = unlocked.map((m) => m.move_id);
      for (const mId of unlockedIds) {
        if (!sim.extraUnlockedMoveIds.includes(mId)) {
          sim.extraUnlockedMoveIds.push(mId);
        }
      }
      sim.party.forEach((member) => {
        for (const mId of unlockedIds) {
          if (!member.extraMoveIds.includes(mId)) {
            member.extraMoveIds.push(mId);
          }
        }
      });
      for (const mv of unlocked) {
        const openIdx = active.equippedMoves.findIndex((s) => s === null);
        const alreadyHas = active.equippedMoves.some(
          (s) => s !== null && s.moveId === mv.move_id,
        );
        if (openIdx >= 0 && !alreadyHas) {
          active.equippedMoves[openIdx] = {
            moveId: mv.move_id,
            upgradeId: null,
            cooldown: 0,
            affixes: {},
          };
        }
      }
      active.moveSlots = extractMoveSlotIds(active.equippedMoves);
      ctx.spawnFloatingText(
        sim.player.gx,
        sim.player.gy - 0.75,
        `GATEWAY: +3 ${chosenType} MOVES!`,
        '#facc15',
      );
      ctx.pushLog(
        `Triple Gateway unlocked ${chosenType}: ${unlocked.map((m) => m.name).join(', ')}!`,
      );
    } else {
      ctx.pushLog(`Equipped ${item.name} (${item.shortEffect})!`);
    }

    d.setPendingChestOffer(null);
    d.setSelectedChestItemId(null);
    d.syncHud();
    d.persistActiveDelveNow(false);
  }, []);

  const handleRerollChest = useCallback(() => {
    const d = depsRef.current;
    if (!d.isModalArmedNow() || !d.pendingChestOffer) return;
    const offer = d.pendingChestOffer;
    const sim = d.simRef.current;
    const ctx = d.getCombatContext();
    const cost = getChestRerollCost(sim.floor, offer.rerollsUsed, sim.runItems);
    if (d.gameStateRef.current.score < cost) {
      gameAudio.playErrorBuzz();
      return;
    }
    sim.stats.echoesCollected = Math.max(0, sim.stats.echoesCollected - cost);
    d.setGameState((gs) => ({...gs, score: Math.max(0, gs.score - cost)}));
    const exclude = new Set(offer.choices.map((c) => c.id));
    const fresh = rollChestChoices(sim.floor, offer.tier, exclude);
    gameAudio.playConfirmSelect();
    ctx.pushLog(`Rerolled Data Cache (-${cost} CE)!`);
    d.setSelectedChestItemId(null);
    d.setPendingChestOffer({
      ...offer,
      choices: fresh,
      rerollsUsed: offer.rerollsUsed + 1,
    });
    d.syncHud();
    d.persistActiveDelveNow(false);
  }, []);

  const handleSalvageChest = useCallback(() => {
    const d = depsRef.current;
    if (!d.isModalArmedNow() || !d.pendingChestOffer) return;
    const offer = d.pendingChestOffer;
    const sim = d.simRef.current;
    const ctx = d.getCombatContext();
    const baseCe = getChestSalvageBaseCe(sim.floor, offer.tier);
    const salvageCe = Math.max(
      1,
      Math.round(baseCe * getRunCeMultiplier(sim, d.townBonusesRef.current)),
    );
    sim.stats.echoesCollected += salvageCe;
    d.setGameState((prev) => ({...prev, score: prev.score + salvageCe}));
    ctx.spawnBurst(sim.player.gx, sim.player.gy, '#facc15', 14);
    ctx.spawnFloatingText(
      sim.player.gx,
      sim.player.gy - 0.25,
      `SALVAGED +${salvageCe} CE`,
      '#facc15',
    );
    ctx.pushLog(`Salvaged Data Cache for +${salvageCe} CE.`);
    gameAudio.playCoinPickup();
    d.setPendingChestOffer(null);
    d.setSelectedChestItemId(null);
    d.syncHud();
    d.persistActiveDelveNow(false);
  }, []);

  const handlePickLevelUpNewSkill = useCallback(
    (
      choice: PendingMoveChoice,
      chosenMoveId: string,
      replaceSlotIdx?: number | null,
    ) => {
      const d = depsRef.current;
      if (!d.isModalArmedNow()) return;
      const sim = d.simRef.current;
      const ctx = d.getCombatContext();
      const member = sim.party.find((m) => m.uid === choice.partyUid);
      if (member) {
        const openIdx = member.equippedMoves.findIndex((s) => s === null);
        const usedIds = new Set(
          member.equippedMoves
            .filter((s): s is EquippedMoveSlot => s !== null)
            .map((s) => s.moveId),
        );
        const learnable = getLearnableMovesForTypes(
          member.types,
          member.extraMoveIds,
        );
        const isValidNewMove =
          chosenMoveId !== NEUTRAL_BASIC_STRIKE_ID &&
          learnable.some((m) => m.move_id === chosenMoveId) &&
          !usedIds.has(chosenMoveId);

        if (isValidNewMove) {
          const isFullMoves = openIdx < 0;
          const targetSlotIdx = isFullMoves ? replaceSlotIdx ?? -1 : openIdx;
          if (targetSlotIdx < 1 || targetSlotIdx >= MOVE_SLOT_COUNT) {
            gameAudio.playErrorBuzz();
            return;
          }

          const wasPreviouslyRecorded = (member.recordedSkills ?? []).some(
            (r) => r.moveId === chosenMoveId,
          );
          const outgoingSlot = isFullMoves
            ? member.equippedMoves[targetSlotIdx]
            : null;
          const outgoingMove = outgoingSlot
            ? getMove(outgoingSlot.moveId)
            : null;
          const outgoingRank =
            outgoingSlot && outgoingMove
              ? getCombinedSkillRank(
                  outgoingMove,
                  member.moveUpgrades,
                  outgoingSlot.affixes,
                )
              : 0;
          const outgoingSource =
            outgoingSlot && member.extraMoveIds.includes(outgoingSlot.moveId)
              ? 'gateway'
              : 'archived';
          const planMatch = !wasPreviouslyRecorded
            ? member.compilerPlan?.find(
                (p) => p !== null && p.moveId === chosenMoveId,
              ) ?? null
            : null;
          if (wasPreviouslyRecorded && member.moveUpgrades[chosenMoveId]) {
            delete member.moveUpgrades[chosenMoveId];
          }

          member.equippedMoves[targetSlotIdx] = {
            moveId: chosenMoveId,
            upgradeId: planMatch?.upgradeId ?? null,
            cooldown: 0,
            affixes: {},
          };

          const learned = getMove(chosenMoveId);
          if (planMatch?.upgradeId) {
            const upPath = getMoveUpgrade(learned, planMatch.upgradeId);
            if (
              upPath &&
              getUpgradeStackCount(member.moveUpgrades, learned, upPath) === 0
            ) {
              incrementMoveUpgrade(member.moveUpgrades, learned, upPath);
            }
          }

          const withoutChosen = removeSkillFromRecorded(
            member.recordedSkills,
            chosenMoveId,
          );
          if (outgoingSlot) {
            stripSkillUpgrades(outgoingSlot, member.moveUpgrades);
            member.recordedSkills = recordReplacedSkill(
              withoutChosen,
              outgoingSlot,
              member.equippedMoves,
              member.moveUpgrades,
              outgoingSource,
            );
          } else {
            member.recordedSkills = withoutChosen;
          }
          member.moveSlots = extractMoveSlotIds(member.equippedMoves);

          const isLeader = sim.party[sim.activeIndex]?.uid === member.uid;
          const mx = isLeader ? sim.player.gx : member.gx;
          const my = isLeader ? sim.player.gy : member.gy;
          ctx.spawnBurst(mx, my, '#22d3ee', 18);
          ctx.spawnBurst(mx, my, '#facc15', 10);
          ctx.spawnFloatingText(
            mx,
            my - 0.6,
            `LEARNED ${learned.name.toUpperCase()}!`,
            '#38bdf8',
          );
          if (outgoingMove) {
            ctx.pushLog(
              `${member.name} learned ${learned.name} in Slot ${targetSlotIdx + 1}! ${outgoingMove.name} recorded in Skill Menu (P) at base rank${outgoingRank > 0 ? ' (upgrades reset)' : ''}.`,
            );
          } else {
            ctx.pushLog(
              `${member.name} learned ${learned.name} in Slot ${targetSlotIdx + 1}!`,
            );
          }
          gameAudio.playPowerupChime();
        }
      }

      d.setPendingMoveChoices((prev) => prev.slice(1));
      d.setLevelUpStep('CHOICE');
      d.setSelectedLevelUpOption(null);
      d.setSelectedLevelUpSkillSlot(null);
      d.setSelectedLevelUpReplaceSlot(null);
      d.syncHud();
      d.persistActiveDelveNow(false);
    },
    [],
  );

  const handlePickLevelUpAffix = useCallback(
    (choice: PendingMoveChoice, slotIndex: number, affixId: SkillAffixId) => {
      const d = depsRef.current;
      if (!d.isModalArmedNow()) return;
      const sim = d.simRef.current;
      const ctx = d.getCombatContext();
      const member = sim.party.find((m) => m.uid === choice.partyUid);
      if (member) {
        const slot = member.equippedMoves[slotIndex];
        if (slot) {
          const mv = getMove(slot.moveId);
          if (canApplyAffixToSkill(mv, slot.affixes, affixId)) {
            slot.affixes = applyAffixToSkillMap(slot.affixes, mv, affixId);
            const totalRank = getCombinedSkillRank(
              mv,
              member.moveUpgrades,
              slot.affixes,
            );
            const affixDef = SKILL_AFFIX_DEFINITIONS[affixId];
            const rarityColor = AFFIX_RARITY_META[affixDef.rarity].colorHex;
            const isLeader = sim.party[sim.activeIndex]?.uid === member.uid;
            const mx = isLeader ? sim.player.gx : member.gx;
            const my = isLeader ? sim.player.gy : member.gy;
            ctx.spawnBurst(mx, my, rarityColor, 20);
            ctx.spawnBurst(mx, my, '#facc15', 10);
            ctx.spawnFloatingText(
              mx,
              my - 0.6,
              `${mv.name.toUpperCase()} +${totalRank}!`,
              rarityColor,
            );
            ctx.pushLog(
              `${member.name} upgraded ${mv.name} with [${AFFIX_RARITY_META[affixDef.rarity].label}] ${affixDef.name} (+${totalRank})!`,
            );
            gameAudio.playPowerupChime();
          }
        }
      }

      d.setPendingMoveChoices((prev) => prev.slice(1));
      d.setLevelUpStep('CHOICE');
      d.setSelectedLevelUpOption(null);
      d.setSelectedLevelUpSkillSlot(null);
      d.syncHud();
      d.persistActiveDelveNow(false);
    },
    [],
  );

  const handlePickLevelUpAuto = useCallback(
    (choice: PendingMoveChoice) => {
      const d = depsRef.current;
      if (!d.isModalArmedNow()) return;
      const sim = d.simRef.current;
      const member = sim.party.find((m) => m.uid === choice.partyUid);
      if (!member) {
        d.setPendingMoveChoices((prev) => prev.slice(1));
        d.syncHud();
        return;
      }

      const openIdx = member.equippedMoves.findIndex((s) => s === null);
      const usedIds = new Set<string>(
        member.equippedMoves
          .filter((s): s is EquippedMoveSlot => s !== null)
          .map((s) => s.moveId),
      );
      const learnable = getLearnableMovesForTypes(
        member.types,
        member.extraMoveIds,
      );
      const unlearned = learnable.filter((m) => !usedIds.has(m.move_id));

      if (openIdx >= 0 && unlearned.length > 0) {
        const planSlot = member.compilerPlan?.[openIdx] ?? null;
        if (planSlot && unlearned.some((m) => m.move_id === planSlot.moveId)) {
          handlePickLevelUpNewSkill(choice, planSlot.moveId);
          return;
        }
        const sp = getSpecies(member.speciesId);
        const picked = pickBestNextMoveForSlot(
          member.types,
          sp.role,
          usedIds,
          openIdx,
        );
        if (picked) {
          handlePickLevelUpNewSkill(choice, picked.move_id);
          return;
        }
      }

      const rarityRank = {super_rare: 4, rare: 3, uncommon: 2, common: 1};
      let bestPick: {slotIdx: number; affixId: SkillAffixId; score: number} | null =
        null;
      for (const [slotKey, ids] of Object.entries(choice.rolledAffixesBySlot)) {
        const slotIdx = Number(slotKey);
        const slot = member.equippedMoves[slotIdx];
        if (!slot) continue;
        const mv = getMove(slot.moveId);
        for (const aId of ids) {
          if (!canApplyAffixToSkill(mv, slot.affixes, aId)) continue;
          const sc =
            rarityRank[SKILL_AFFIX_DEFINITIONS[aId].rarity] * 10 +
            (isMoveOffensive(mv) ? 2 : 1);
          if (!bestPick || sc > bestPick.score) {
            bestPick = {slotIdx, affixId: aId, score: sc};
          }
        }
      }
      if (bestPick) {
        handlePickLevelUpAffix(choice, bestPick.slotIdx, bestPick.affixId);
        return;
      }

      d.setPendingMoveChoices((prev) => prev.slice(1));
      d.setLevelUpStep('CHOICE');
      d.setSelectedLevelUpOption(null);
      d.setSelectedLevelUpSkillSlot(null);
      d.syncHud();
    },
    [handlePickLevelUpAffix, handlePickLevelUpNewSkill],
  );

  const handleSelectBranchEvolution = useCallback(
    (choice: PendingBranchEvolution, targetSpeciesId: number) => {
      const d = depsRef.current;
      if (!d.isModalArmedNow()) return;
      const sim = d.simRef.current;
      const ctx = d.getCombatContext();
      const resolved = findPartyMemberForBranchEvolution(sim.party, choice);
      if (resolved && resolved.member.speciesId === EMBRAURA_SPECIES_ID) {
        const {member, memberIdx} = resolved;
        const slotBadge = getPartyMemberSlotBadge(
          member,
          memberIdx,
          sim.activeIndex,
        );
        const fromSpecies = getSpecies(member.speciesId);
        const oldStats = {
          maxHp: member.maxHp,
          str: member.str,
          int: member.int,
          def: member.def,
          wil: member.wil,
          spd: member.spd,
          bst: member.bst,
        };
        const relicMults = getRunItemStatMultipliers(sim.runItems);
        const evo = applyEvolutionToSpecies(member, targetSpeciesId, relicMults);
        const newStats = {
          maxHp: member.maxHp,
          str: member.str,
          int: member.int,
          def: member.def,
          wil: member.wil,
          spd: member.spd,
          bst: member.bst,
        };
        preloadMonsterImages([fromSpecies.id, evo.newSpecies.id]);
        d.unlockSpeciesInTown(evo.newSpecies.id);
        const isLeader = memberIdx === sim.activeIndex;
        const mx = isLeader ? sim.player.gx : member.gx;
        const my = isLeader ? sim.player.gy : member.gy;
        if (isLeader) sim.player.evolutionFlash = 0.7;
        else member.evolutionFlash = 0.7;
        ctx.spawnBurst(mx, my, '#facc15', 28);
        ctx.spawnBurst(mx, my, '#38bdf8', 24);
        ctx.spawnFloatingText(
          mx,
          my - 0.55,
          `DNA EVO -> ${evo.newSpecies.name.toUpperCase()}!`,
          '#facc15',
        );
        ctx.pushLog(
          `${evo.oldName} [${slotBadge}] branched into ${evo.newSpecies.name} (${evo.newSpecies.types.join('/')})!`,
        );
        syncPlayerCombatSpeedState(sim, false);
        d.canvasDirtyRef.current = true;
        d.setPendingMoveChoices((prev) =>
          prev.map((c) =>
            c.partyUid === member.uid
              ? {...c, rolledAffixesBySlot: buildRolledAffixesForMember(member)}
              : c,
          ),
        );
        d.enqueueEvolutionBatch([
          {
            partyUid: member.uid,
            partyIndex: memberIdx,
            isStarter: Boolean(member.isRunStarter),
            slotBadge,
            level: member.level,
            fromSpecies,
            toSpecies: evo.newSpecies,
            oldStats,
            newStats,
            gainedNewType: evo.gainedNewType,
          },
        ]);
      }
      d.setPendingBranchEvolutions((prev) =>
        prev.filter((item) => item.partyUid !== choice.partyUid),
      );
      d.setSelectedBranchEvoId(null);
      d.syncHud();
      d.persistActiveDelveNow(false);
    },
    [],
  );

  const handleAcceptRecruitReplace = useCallback(
    (offer: PendingRecruitOffer, slotIndex: number) => {
      const d = depsRef.current;
      if (!d.isModalArmedNow()) return;
      const sim = d.simRef.current;
      const ctx = d.getCombatContext();
      const oldMember = sim.party[slotIndex];
      if (!oldMember) {
        d.setPendingRecruitOffers((prev) => prev.slice(1));
        d.syncHud();
        return;
      }
      if (oldMember.isRunStarter) {
        gameAudio.playErrorBuzz();
        return;
      }

      const newRecruit: PartyMonster = {
        ...offer.candidate,
        types: [...offer.candidate.types],
        equippedMoves: offer.candidate.equippedMoves.map((s) =>
          s ? {...s} : null,
        ),
        moveSlots: [...offer.candidate.moveSlots],
        moveUpgrades: Object.fromEntries(
          Object.entries(offer.candidate.moveUpgrades ?? {}).map(([k, v]) => [
            k,
            {...v},
          ]),
        ),
        statuses: [],
        anim: createMonsterAnimState(sim.player.gx, sim.player.gy),
      };

      const isLeaderSlot = slotIndex === sim.activeIndex;
      if (isLeaderSlot) {
        newRecruit.gx = sim.player.gx;
        newRecruit.gy = sim.player.gy;
        newRecruit.vx = sim.player.gx;
        newRecruit.vy = sim.player.gy;
        newRecruit.facing = sim.player.facing;
        syncMonsterAnimPosition(newRecruit.anim, sim.player.gx, sim.player.gy);
        syncMonsterAnimPosition(sim.player.anim, sim.player.gx, sim.player.gy);
        sim.party[slotIndex] = newRecruit;
      } else {
        const oldTileValid =
          oldMember.hp > 0 &&
          oldMember.gx >= 0 &&
          oldMember.gx < sim.map.cols &&
          oldMember.gy >= 0 &&
          oldMember.gy < sim.map.rows &&
          sim.map.tiles[oldMember.gy]?.[oldMember.gx] !== 0;

        let spot: {gx: number; gy: number};
        if (oldTileValid) {
          spot = {gx: oldMember.gx, gy: oldMember.gy};
        } else {
          const occupied = new Set<string>([`${sim.player.gx},${sim.player.gy}`]);
          sim.party.forEach((m, idx) => {
            if (idx !== sim.activeIndex && idx !== slotIndex && m.hp > 0) {
              occupied.add(`${m.gx},${m.gy}`);
            }
          });
          const defeatedTileFree =
            offer.defeatedGx >= 0 &&
            offer.defeatedGx < sim.map.cols &&
            offer.defeatedGy >= 0 &&
            offer.defeatedGy < sim.map.rows &&
            sim.map.tiles[offer.defeatedGy]?.[offer.defeatedGx] !== 0 &&
            !occupied.has(`${offer.defeatedGx},${offer.defeatedGy}`) &&
            !sim.enemies.some(
              (other) =>
                other.hp > 0 &&
                isTileOccupiedByEnemy(other, offer.defeatedGx, offer.defeatedGy),
            );
          spot = defeatedTileFree
            ? {gx: offer.defeatedGx, gy: offer.defeatedGy}
            : findNearestOpenTileForAlly(
                sim.map,
                sim.enemies,
                occupied,
                sim.player.gx,
                sim.player.gy,
                3,
              ) ?? {gx: sim.player.gx, gy: sim.player.gy};
        }

        newRecruit.gx = spot.gx;
        newRecruit.gy = spot.gy;
        newRecruit.vx = spot.gx;
        newRecruit.vy = spot.gy;
        newRecruit.facing = offer.defeatedFacing;
        syncMonsterAnimPosition(newRecruit.anim, spot.gx, spot.gy);
        sim.party[slotIndex] = newRecruit;
      }

      ctx.updatePartyVisibility(sim);
      ctx.spawnBurst(newRecruit.gx, newRecruit.gy, '#34d399', 22);
      ctx.spawnBurst(newRecruit.gx, newRecruit.gy, '#22d3ee', 16);
      ctx.spawnBurst(newRecruit.gx, newRecruit.gy, '#facc15', 10);
      ctx.spawnFloatingText(
        newRecruit.gx,
        newRecruit.gy - 0.25,
        `${newRecruit.name.toUpperCase()} JOINED!`,
        '#34d399',
      );
      ctx.pushLog(
        `${newRecruit.name} joined the party, replacing ${oldMember.name}!`,
      );
      gameAudio.playLevelUpStinger();

      d.setPendingRecruitOffers((prev) => prev.slice(1));
      d.setSelectedRecruitReplaceSlot(null);
      if (canTriggerBranchEvolution(newRecruit)) {
        const slotBadge = getPartyMemberSlotBadge(
          newRecruit,
          slotIndex,
          sim.activeIndex,
        );
        d.enqueueBranchEvolutions([
          {
            partyUid: newRecruit.uid,
            partyIndex: slotIndex,
            newLevel: newRecruit.level,
            memberName: newRecruit.name,
            slotBadge,
          },
        ]);
      }
      d.syncHud();
      d.persistActiveDelveNow(false);
    },
    [],
  );

  const handleDeclineRecruitOffer = useCallback((offer?: PendingRecruitOffer) => {
    const d = depsRef.current;
    if (!d.isModalArmedNow()) return;
    const targetOffer = offer ?? d.pendingRecruitOffers[0];
    if (!targetOffer) return;
    const sim = d.simRef.current;
    const ctx = d.getCombatContext();
    const bonusCe = Math.max(
      1,
      Math.round(
        targetOffer.declineBonusCe *
          (1 + getItemStack(sim.runItems, 'L5') * 0.25),
      ),
    );
    sim.stats.echoesCollected += bonusCe;
    d.setGameState((prev) => ({...prev, score: prev.score + bonusCe}));
    ctx.spawnBurst(sim.player.gx, sim.player.gy, '#facc15', 14);
    ctx.spawnFloatingText(
      sim.player.gx,
      sim.player.gy - 0.2,
      `+${bonusCe} CE`,
      '#facc15',
    );
    ctx.pushLog(
      targetOffer.isNewKennelUnlock
        ? `Kept current party (+${bonusCe} CE). ${targetOffer.candidate.name} stays unlocked in Kennel!`
        : `Kept current party (+${bonusCe} CE bonus).`,
    );
    gameAudio.playCoinPickup();
    d.setPendingRecruitOffers((prev) => prev.slice(1));
    d.setSelectedRecruitReplaceSlot(null);
    d.syncHud();
    d.persistActiveDelveNow(false);
  }, []);

  const handleSwapRecordedSkillIntoSlot = useCallback(
    (partyIdx: number, incomingMoveId: string, targetSlotIdx: number) => {
      const d = depsRef.current;
      if (targetSlotIdx < 1 || targetSlotIdx >= MOVE_SLOT_COUNT) {
        gameAudio.playErrorBuzz();
        return;
      }
      if (incomingMoveId === NEUTRAL_BASIC_STRIKE_ID) {
        gameAudio.playErrorBuzz();
        return;
      }
      const sim = d.simRef.current;
      const ctx = d.getCombatContext();
      const member = sim.party[partyIdx];
      if (!member) return;
      if (
        member.equippedMoves.some(
          (s) => s !== null && s.moveId === incomingMoveId,
        )
      ) {
        gameAudio.playErrorBuzz();
        return;
      }

      const outgoingSlot = member.equippedMoves[targetSlotIdx];
      const outgoingMove = outgoingSlot ? getMove(outgoingSlot.moveId) : null;
      const outgoingRank =
        outgoingSlot && outgoingMove
          ? getCombinedSkillRank(
              outgoingMove,
              member.moveUpgrades,
              outgoingSlot.affixes,
            )
          : 0;
      const outgoingSource =
        outgoingSlot && member.extraMoveIds.includes(outgoingSlot.moveId)
          ? 'gateway'
          : 'archived';

      if (member.moveUpgrades[incomingMoveId]) {
        delete member.moveUpgrades[incomingMoveId];
      }
      member.equippedMoves[targetSlotIdx] = {
        moveId: incomingMoveId,
        upgradeId: null,
        cooldown: 0,
        affixes: {},
      };
      const withoutIncoming = removeSkillFromRecorded(
        member.recordedSkills,
        incomingMoveId,
      );
      member.recordedSkills = recordReplacedSkill(
        withoutIncoming,
        outgoingSlot,
        member.equippedMoves,
        member.moveUpgrades,
        outgoingSource,
      );
      member.moveSlots = extractMoveSlotIds(member.equippedMoves);

      const incomingMove = getMove(incomingMoveId);
      ctx.pushLog(
        outgoingMove
          ? `${member.name} equipped ${incomingMove.name} in Slot ${targetSlotIdx + 1}. ${outgoingMove.name} archived at base rank${outgoingRank > 0 ? ' (upgrades reset)' : ''}.`
          : `${member.name} equipped ${incomingMove.name} in Slot ${targetSlotIdx + 1}!`,
      );
      gameAudio.playConfirmSelect();
      d.setSkillMenuEquipMoveId(null);
      d.setSkillMenuConfirmSwap(null);
      d.syncHud();
      d.persistActiveDelveNow(false);
    },
    [],
  );

  const handleInRunEquipMove = useCallback(
    (
      partyIdx: number,
      slotIdx: 0 | 1 | 2 | 3 | 4,
      moveId: string,
      confirmedUpgradeLoss = false,
    ) => {
      const d = depsRef.current;
      if (slotIdx === 0) return;
      const sim = d.simRef.current;
      const ctx = d.getCombatContext();
      const member = sim.party[partyIdx];
      if (!member) return;
      if (slotIdx >= 2 && member.equippedMoves[slotIdx] === null) {
        gameAudio.playErrorBuzz();
        return;
      }
      const combinedExtras = Array.from(
        new Set([
          ...(member.extraMoveIds ?? []),
          ...(member.recordedSkills ?? []).map((r) => r.moveId),
        ]),
      );
      const allowed = getLearnableMovesForSlot(
        member.types,
        slotIdx,
        combinedExtras,
        true,
      );
      if (!allowed.some((m) => m.move_id === moveId)) return;

      const existingIdx = member.equippedMoves.findIndex(
        (s) => s !== null && s.moveId === moveId,
      );
      if (existingIdx === slotIdx) return;

      if (existingIdx >= 0) {
        if (existingIdx === 0) {
          gameAudio.playErrorBuzz();
          return;
        }
        const tmp = member.equippedMoves[slotIdx];
        member.equippedMoves[slotIdx] = member.equippedMoves[existingIdx];
        member.equippedMoves[existingIdx] = tmp;
        d.setInRunMoveConfirmReplace(null);
      } else {
        const outgoingSlot = member.equippedMoves[slotIdx];
        const outgoingMove = outgoingSlot ? getMove(outgoingSlot.moveId) : null;
        const outgoingRank =
          outgoingSlot && outgoingMove
            ? getCombinedSkillRank(
                outgoingMove,
                member.moveUpgrades,
                outgoingSlot.affixes,
              )
            : 0;
        if (outgoingRank > 0 && !confirmedUpgradeLoss) {
          d.setInRunMoveConfirmReplace({partyIdx, slotIdx, moveId});
          gameAudio.playCrispClick();
          return;
        }
        const outgoingSource =
          outgoingSlot && member.extraMoveIds.includes(outgoingSlot.moveId)
            ? 'gateway'
            : 'archived';
        if (member.moveUpgrades[moveId]) {
          delete member.moveUpgrades[moveId];
        }
        member.equippedMoves[slotIdx] = {
          moveId,
          upgradeId: null,
          cooldown: 0,
          affixes: {},
        };
        const withoutIncoming = removeSkillFromRecorded(
          member.recordedSkills,
          moveId,
        );
        member.recordedSkills = recordReplacedSkill(
          withoutIncoming,
          outgoingSlot,
          member.equippedMoves,
          member.moveUpgrades,
          outgoingSource,
        );
        d.setInRunMoveConfirmReplace(null);
        if (outgoingMove) {
          ctx.pushLog(
            `${member.name} equipped ${getMove(moveId).name} in Slot ${slotIdx + 1}. ${outgoingMove.name} archived at base rank${outgoingRank > 0 ? ' (upgrades reset)' : ''}.`,
          );
        }
      }

      const sp = getSpecies(member.speciesId);
      const nextExtras = Array.from(
        new Set([
          ...(member.extraMoveIds ?? []),
          ...(member.recordedSkills ?? []).map((r) => r.moveId),
          ...member.equippedMoves
            .filter(
              (s): s is EquippedMoveSlot =>
                s !== null && s.moveId !== NEUTRAL_BASIC_STRIKE_ID,
            )
            .map((s) => s.moveId),
        ]),
      );
      member.equippedMoves = sanitizeMoveLoadoutForTypes(
        member.equippedMoves,
        member.types,
        sp.role,
        member.level,
        false,
        nextExtras,
      );
      member.moveSlots = extractMoveSlotIds(member.equippedMoves);
      gameAudio.playConfirmSelect();
      d.syncHud();
      d.persistActiveDelveNow(false);
    },
    [],
  );

  return {
    isTurnResolvingRef,
    deferredModalsRef,
    cancelTurnSequence,
    executeBumpAttack,
    openTreasureChest,
    stepDirection,
    handleWaitTurn,
    triggerMoveAction,
    consumeBagItem,
    switchPartyMember,
    cycleLockedTarget,
    handleSelectChestItem,
    handleRerollChest,
    handleSalvageChest,
    handlePickLevelUpNewSkill,
    handlePickLevelUpAffix,
    handlePickLevelUpAuto,
    handleSelectBranchEvolution,
    handleAcceptRecruitReplace,
    handleDeclineRecruitOffer,
    handleSwapRecordedSkillIntoSlot,
    handleInRunEquipMove,
  };
}
