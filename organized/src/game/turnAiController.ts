// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned AI Controllers: `PartyAllyAI` & `EnemyAI`.
 * Encapsulates sequential follower tactics (`follow_close` | `tactical` | `wander`,
 * frontier exploration, room/hall regrouping leash, <35% HP survival retreat)
 * and wild/mini-boss/Floor 100 God Boss AI turns.
 */
import {getConfig} from '../../constants';
import {
  AllyBehavior,
  calculateDamage,
  canEnemyOccupyFootprint,
  canSkillHitEnemy,
  canSkillHitTarget,
  canStrikeDiagonalCorner,
  computeDefenseMitigation,
  ENEMY_OUTGOING_BALANCE_SCALAR,
  findAdjacentTarget,
  findNextStepForAllyBFS,
  findNextStepToTargetsBFS,
  findNextStepToUnexploredBFS,
  FLOOR_MINIBOSS_1,
  FloorMap,
  getClosestEnemyTile,
  getCombatMoveAllowance,
  getDualTypeMultiplier,
  getEnemyChebyshevDistanceToPoint,
  getEnemyDistanceToPoint,
  getRoomIdAt,
  getVisibleCombatEnemies,
  getWildDamageScale,
  isTileOccupiedByEnemy,
  PartyMonster,
  WildMonster,
} from '../../gameData';
import {getItemStack, getRunItemTypeResistMult} from '../../itemsData';
import {triggerMonsterStep} from '../../monsterAnimations';
import {
  applyIncomingDamageMitigation,
  applyStatusToEntity,
  cleanseDebuffs,
  computeStackedMoveModifiers,
  ENEMY_HEAL_COOLDOWN,
  EquippedMoveSlot,
  getEffectiveCombatStats,
  getEffectiveMoveCooldown,
  getMove,
  hasStatus,
  isHealMove,
  isMoveOffensive,
  isNeutralBasicStrike,
} from '../../movesData';
import {gameAudio} from '../../utils/helper';
import {getAttackVfxWaitMs, spawnAttackVfx} from './attackVfx';
import {
  applySingleMoveEffect,
  collectPickupAt,
  CombatContext,
  executeMoveSlot,
  handleEnemyDefeated,
  handlePartyMemberFainted,
} from './combatResolver';
import {formatEnemyLogName} from './dungeonHelpers';
import {SimState} from './dungeonTypes';
import {
  computeSkillAffixEffects,
  getSkillEffectiveRange,
} from './skillAffixes';

// ============================================================================
// PARTY ALLY AI PHASE (Godot `PartyAllyAI`)
// ============================================================================

export function prepareAllyPhaseQueue(sim: SimState): number[] {
  const followerIndices: number[] = [];
  for (let i = 0; i < sim.party.length; i++) {
    if (i === sim.activeIndex) continue;
    const m = sim.party[i];
    if (!m || m.hp <= 0) continue;
    if (m.atkBuffTurns > 0) {
      m.atkBuffTurns -= 1;
      if (m.atkBuffTurns <= 0) m.atkBuffPct = undefined;
    }
    if (m.defBuffTurns > 0) m.defBuffTurns -= 1;
    if (m.skillCd > 0) m.skillCd -= 1;
    if (m.healCd > 0) m.healCd -= 1;
    followerIndices.push(i);
  }
  const leaderGx = sim.player.gx;
  const leaderGy = sim.player.gy;
  followerIndices.sort((a, b) => {
    const ma = sim.party[a];
    const mb = sim.party[b];
    const da = Math.abs(ma.gx - leaderGx) + Math.abs(ma.gy - leaderGy);
    const db = Math.abs(mb.gx - leaderGx) + Math.abs(mb.gy - leaderGy);
    return da - db;
  });
  return followerIndices;
}

export function resolveSingleAllyTurn(
  ctx: CombatContext,
  idx: number,
  swappedAlliesThisTurn: Set<string>,
  swappedFollowerUid: string | undefined,
  isPureExploreStep: boolean,
  justUsedCooldownSlots: Set<string>,
): {endedGame: boolean; waitMs: number; acted: boolean} {
  const {
    sim,
    spawnFloatingText,
    pushLog,
    updatePartyVisibility,
    spawnStepParticles,
  } = ctx;
  const ally = sim.party[idx];
  if (!ally || ally.hp <= 0 || idx === sim.activeIndex) {
    return {endedGame: false, waitMs: 0, acted: false};
  }

  const leaderGx = sim.player.gx;
  const leaderGy = sim.player.gy;
  const leaderRoomId = getRoomIdAt(sim.map, leaderGx, leaderGy);
  const leaderInRoom = leaderRoomId >= 0;
  const combatSpeedActive =
    getVisibleCombatEnemies(sim.map, sim.enemies, leaderGx, leaderGy).length >
    0;

  const buildOtherFollowerSet = (excludeIdx: number): Set<string> => {
    const set = new Set<string>();
    sim.party.forEach((other, oIdx) => {
      if (oIdx === sim.activeIndex || oIdx === excludeIdx || other.hp <= 0) {
        return;
      }
      set.add(`${other.gx},${other.gy}`);
    });
    return set;
  };

  const getEnemyOpenAdjacentTiles = (
    enemy: WildMonster,
    otherFollowers: Set<string>,
    restrictRoomId?: number,
    maxLeash?: number,
  ): Array<{gx: number; gy: number}> => {
    const sz = enemy.size || 1;
    const seen = new Set<string>();
    const res: Array<{gx: number; gy: number}> = [];
    const dirs = [
      {dx: 0, dy: -1},
      {dx: 0, dy: 1},
      {dx: -1, dy: 0},
      {dx: 1, dy: 0},
      {dx: -1, dy: -1},
      {dx: 1, dy: -1},
      {dx: -1, dy: 1},
      {dx: 1, dy: 1},
    ];
    for (let oy = 0; oy < sz; oy++) {
      for (let ox = 0; ox < sz; ox++) {
        const ex = enemy.gx + ox;
        const ey = enemy.gy + oy;
        for (const d of dirs) {
          const tx = ex + d.dx;
          const ty = ey + d.dy;
          const key = `${tx},${ty}`;
          if (seen.has(key)) continue;
          seen.add(key);
          if (tx < 0 || tx >= sim.map.cols || ty < 0 || ty >= sim.map.rows) {
            continue;
          }
          if (sim.map.tiles[ty]?.[tx] === 0) continue;
          if (!canStrikeDiagonalCorner(sim.map, tx, ty, ex, ey)) continue;
          if (tx === leaderGx && ty === leaderGy) continue;
          if (otherFollowers.has(key)) continue;
          if (
            sim.enemies.some(
              (e) => e.hp > 0 && isTileOccupiedByEnemy(e, tx, ty),
            )
          ) {
            continue;
          }
          if (
            restrictRoomId !== undefined &&
            restrictRoomId >= 0 &&
            getRoomIdAt(sim.map, tx, ty) !== restrictRoomId
          ) {
            continue;
          }
          if (
            maxLeash !== undefined &&
            Math.max(Math.abs(tx - leaderGx), Math.abs(ty - leaderGy)) >
              maxLeash
          ) {
            continue;
          }
          res.push({gx: tx, gy: ty});
        }
      }
    }
    return res;
  };

  const isEnemyInRoom = (enemy: WildMonster, roomId: number): boolean => {
    if (roomId < 0) return false;
    const sz = enemy.size || 1;
    for (let oy = 0; oy < sz; oy++) {
      for (let ox = 0; ox < sz; ox++) {
        if (getRoomIdAt(sim.map, enemy.gx + ox, enemy.gy + oy) === roomId) {
          return true;
        }
      }
    }
    return false;
  };

  const commitAllyMove = (
    allyIdx: number,
    mon: PartyMonster,
    startGx: number,
    startGy: number,
    allowPickup: boolean,
  ) => {
    if (mon.gx === startGx && mon.gy === startGy) return;
    triggerMonsterStep(mon.anim, startGx, startGy, mon.gx, mon.gy);
    updatePartyVisibility(
      sim,
      allyIdx !== sim.activeIndex
        ? {name: mon.name, gx: mon.gx, gy: mon.gy}
        : undefined,
    );
    if (sim.map.visible[mon.gy]?.[mon.gx]) {
      spawnStepParticles(
        mon.speciesId,
        false,
        startGx,
        startGy,
        Math.sign(mon.gx - startGx),
        Math.sign(mon.gy - startGy),
        1,
        false,
      );
    }
    if (allowPickup) {
      collectPickupAt(ctx, mon.gx, mon.gy, allyIdx);
    }
  };

  const moveAllyTowardCombatTarget = (
    allyIdx: number,
    mon: PartyMonster,
    targetFoe: WildMonster,
    getGoalTiles: () => Array<{gx: number; gy: number}>,
    bfsOpts: {
      stopAdjacentToGoals?: boolean;
      restrictToRoomId?: number;
      maxLeashToLeader?: number;
    },
    allowPickup: boolean,
  ): boolean => {
    if (mon.uid === swappedFollowerUid || hasStatus(mon, 'trap')) {
      return false;
    }
    const maxSteps = combatSpeedActive
      ? getCombatMoveAllowance(
          getEffectiveCombatStats(mon).spd,
          getEffectiveCombatStats(targetFoe).spd,
        )
      : 1;
    let movedAny = false;
    for (let s = 0; s < maxSteps; s++) {
      if (canSkillHitEnemy(sim.map, mon.gx, mon.gy, targetFoe, 1, true)) {
        break;
      }
      const goals = getGoalTiles();
      if (goals.length === 0) break;
      const otherBlockedNow = buildOtherFollowerSet(allyIdx);
      const step = findNextStepToTargetsBFS(
        sim.map,
        sim.enemies,
        otherBlockedNow,
        leaderGx,
        leaderGy,
        mon.gx,
        mon.gy,
        goals,
        bfsOpts,
      );
      if (!step) break;
      const startGx = mon.gx;
      const startGy = mon.gy;
      if (step.dx !== 0) mon.facing = step.dx > 0 ? 'right' : 'left';
      mon.gx += step.dx;
      mon.gy += step.dy;
      commitAllyMove(allyIdx, mon, startGx, startGy, allowPickup);
      movedAny = true;
    }
    return movedAny;
  };

  const performRegroupSteps = (
    allyIdx: number,
    mon: PartyMonster,
    steps: number,
    preferLeaderRoom: boolean,
    allowPickup: boolean,
  ): boolean => {
    if (mon.uid === swappedFollowerUid || hasStatus(mon, 'trap')) {
      return false;
    }
    const startGx = mon.gx;
    const startGy = mon.gy;

    for (let s = 0; s < steps; s++) {
      const curDist = Math.abs(mon.gx - leaderGx) + Math.abs(mon.gy - leaderGy);
      const curRoom = getRoomIdAt(sim.map, mon.gx, mon.gy);
      if (
        curDist <= 1 &&
        (!preferLeaderRoom || leaderRoomId < 0 || curRoom === leaderRoomId)
      ) {
        break;
      }

      const otherBlocked = buildOtherFollowerSet(allyIdx);
      let stepped = false;

      if (preferLeaderRoom && leaderRoomId >= 0 && curRoom !== leaderRoomId) {
        const room = sim.map.rooms.find((r) => r.id === leaderRoomId);
        if (room) {
          const roomGoals: Array<{gx: number; gy: number; d: number}> = [];
          for (let ry = room.y; ry < room.y + room.h; ry++) {
            for (let rx = room.x; rx < room.x + room.w; rx++) {
              if (sim.map.tiles[ry]?.[rx] === 0) continue;
              if (rx === leaderGx && ry === leaderGy) continue;
              const d = Math.abs(rx - leaderGx) + Math.abs(ry - leaderGy);
              if (d <= 3) {
                roomGoals.push({gx: rx, gy: ry, d});
              }
            }
          }
          if (roomGoals.length > 0) {
            roomGoals.sort((a, b) => a.d - b.d);
            const step = findNextStepToTargetsBFS(
              sim.map,
              sim.enemies,
              otherBlocked,
              leaderGx,
              leaderGy,
              mon.gx,
              mon.gy,
              roomGoals,
              {stopAdjacentToGoals: false},
            );
            if (step) {
              if (step.dx !== 0) mon.facing = step.dx > 0 ? 'right' : 'left';
              mon.gx += step.dx;
              mon.gy += step.dy;
              stepped = true;
            }
          }
        }
      }

      if (!stepped && s === 0 && sim.leaderPrevPos) {
        const tgx = sim.leaderPrevPos.gx;
        const tgy = sim.leaderPrevPos.gy;
        const distToTrail = Math.abs(mon.gx - tgx) + Math.abs(mon.gy - tgy);
        const trailOpen =
          distToTrail === 1 &&
          !(tgx === leaderGx && tgy === leaderGy) &&
          sim.map.tiles[tgy]?.[tgx] !== 0 &&
          !otherBlocked.has(`${tgx},${tgy}`) &&
          !sim.enemies.some(
            (e) => e.hp > 0 && isTileOccupiedByEnemy(e, tgx, tgy),
          );
        if (trailOpen) {
          const dx = tgx - mon.gx;
          if (dx !== 0) mon.facing = dx > 0 ? 'right' : 'left';
          mon.gx = tgx;
          mon.gy = tgy;
          stepped = true;
        }
      }

      if (!stepped) {
        const step = findNextStepForAllyBFS(
          sim.map,
          sim.enemies,
          otherBlocked,
          mon.gx,
          mon.gy,
          leaderGx,
          leaderGy,
          sim.leaderTrail,
        );
        if (step) {
          if (step.dx !== 0) mon.facing = step.dx > 0 ? 'right' : 'left';
          mon.gx += step.dx;
          mon.gy += step.dy;
          stepped = true;
        }
      }

      if (!stepped && !swappedAlliesThisTurn.has(mon.uid)) {
        const blockingOtherIdx = sim.party.findIndex((other, oIdx) => {
          if (
            oIdx === sim.activeIndex ||
            oIdx === allyIdx ||
            !other ||
            other.hp <= 0 ||
            swappedAlliesThisTurn.has(other.uid)
          ) {
            return false;
          }
          const adjToMe =
            Math.abs(other.gx - mon.gx) + Math.abs(other.gy - mon.gy) === 1;
          const otherDist =
            Math.abs(other.gx - leaderGx) + Math.abs(other.gy - leaderGy);
          return adjToMe && otherDist < curDist && otherDist > 1;
        });
        if (blockingOtherIdx >= 0) {
          const blocker = sim.party[blockingOtherIdx];
          const prevBx = blocker.gx;
          const prevBy = blocker.gy;
          blocker.gx = mon.gx;
          blocker.gy = mon.gy;
          mon.gx = prevBx;
          mon.gy = prevBy;
          triggerMonsterStep(blocker.anim, prevBx, prevBy, blocker.gx, blocker.gy);
          swappedAlliesThisTurn.add(mon.uid);
          swappedAlliesThisTurn.add(blocker.uid);
          stepped = true;
        }
      }

      if (!stepped) break;
    }

    if (mon.gx !== startGx || mon.gy !== startGy) {
      commitAllyMove(allyIdx, mon, startGx, startGy, allowPickup);
      return true;
    }
    return false;
  };

  const isAllyNearCamera = (): boolean =>
    Math.max(Math.abs(ally.gx - leaderGx), Math.abs(ally.gy - leaderGy)) <= 10;

  const moveBeatMs = (): number => {
    if (isPureExploreStep && !combatSpeedActive) return 0;
    return sim.map.visible[ally.gy]?.[ally.gx] && isAllyNearCamera() ? 75 : 0;
  };

  if (hasStatus(ally, 'stun')) {
    spawnFloatingText(ally.gx, ally.gy - 0.25, 'STUNNED!', '#facc15');
    return {endedGame: false, waitMs: 140, acted: true};
  }

  const confVal = ally.statuses.find(
    (s) => s.kind === 'confuse' && s.turns > 0,
  )?.value;
  if (confVal && Math.random() * 100 < confVal) {
    const selfDmg = Math.max(1, Math.round(ally.maxHp * 0.1));
    ally.hp = Math.max(0, ally.hp - selfDmg);
    spawnFloatingText(ally.gx, ally.gy, `CONFUSED -${selfDmg}`, '#e879f9');
    pushLog(`${ally.name} hurt itself in confusion (-${selfDmg})!`);
    if (ally.hp <= 0) {
      if (handlePartyMemberFainted(ctx, idx, ally.gx, ally.gy)) {
        return {endedGame: true, waitMs: 0, acted: true};
      }
    }
    return {endedGame: false, waitMs: 240, acted: true};
  }

  const behavior: AllyBehavior = ally.behavior ?? 'tactical';
  const unlockedSlots = ally.equippedMoves.filter(
    (s): s is EquippedMoveSlot => s !== null,
  );
  const offensiveSlots = unlockedSlots.filter((s) =>
    isMoveOffensive(getMove(s.moveId)),
  );
  const indexedUnlockedSlots = ally.equippedMoves
    .map((slot, slotIndex) => ({slot, slotIndex}))
    .filter(
      (entry): entry is {slot: EquippedMoveSlot; slotIndex: number} =>
        entry.slot !== null,
    );
  const healSlotEntry =
    indexedUnlockedSlots.find(
      ({slot}) => isHealMove(getMove(slot.moveId)) && (slot.cooldown ?? 0) <= 0,
    ) ?? null;
  const teamHealSlotEntry =
    indexedUnlockedSlots.find(({slot}) => {
      if ((slot.cooldown ?? 0) > 0) return false;
      const mv = getMove(slot.moveId);
      if (!isHealMove(mv)) return false;
      const mods = computeStackedMoveModifiers(
        mv,
        ally.moveUpgrades,
        slot.upgradeId,
      );
      const affixFx = computeSkillAffixEffects(mv, slot.affixes);
      const resolvedTgt = mods.targetsOverride ?? mv.targets;
      return (
        resolvedTgt === 'self_and_ally' ||
        resolvedTgt === 'all_allies' ||
        affixFx.allyRadianceFrac > 0
      );
    }) ?? null;
  const buffOrGuardSlot =
    unlockedSlots.find((s) => getMove(s.moveId).category === 'buff') ??
    unlockedSlots.find((s) => getMove(s.moveId).category === 'protective') ??
    null;

  const pickBestSlotInRange = (
    target: WildMonster,
    rangedOnly = false,
  ): EquippedMoveSlot | null => {
    const eligible = offensiveSlots.filter((s) => {
      const mv = getMove(s.moveId);
      const effRange = getSkillEffectiveRange(mv, s.affixes);
      if (rangedOnly && effRange < 2) return false;
      if (mv.category === 'dot_debuff' && ally.skillCd > 0 && !rangedOnly) {
        return false;
      }
      return canSkillHitEnemy(
        sim.map,
        ally.gx,
        ally.gy,
        target,
        effRange,
        true,
      );
    });
    if (eligible.length === 0) return null;
    eligible.sort((a, b) => {
      const ma = getMove(a.moveId);
      const mb = getMove(b.moveId);
      const sa =
        ma.base_power *
        computeSkillAffixEffects(ma, a.affixes).powerMult *
        getDualTypeMultiplier(ma.type, target.types);
      const sb =
        mb.base_power *
        computeSkillAffixEffects(mb, b.affixes).powerMult *
        getDualTypeMultiplier(mb.type, target.types);
      return sb - sa;
    });
    return eligible[0];
  };

  const findBestRangedAllyTarget = (
    pool: WildMonster[],
  ): {target: WildMonster; slot: EquippedMoveSlot} | null => {
    for (const foe of pool) {
      if (foe.hp <= 0) continue;
      const sl = pickBestSlotInRange(foe, true);
      if (sl) return {target: foe, slot: sl};
    }
    return null;
  };

  const attackEnemyWithSlot = (
    target: WildMonster,
    explicitSlot?: EquippedMoveSlot | null,
  ): {endedGame: boolean; waitMs: number; acted: boolean} => {
    const chosenSlot = explicitSlot ?? pickBestSlotInRange(target, false);
    if (!chosenSlot) return {endedGame: false, waitMs: 0, acted: false};
    if (getMove(chosenSlot.moveId).category === 'dot_debuff') {
      ally.skillCd = 3;
    }
    const res = executeMoveSlot(ctx, {
      actor: ally,
      actorName: ally.name,
      isPlayerTeam: true,
      actorGx: ally.gx,
      actorGy: ally.gy,
      slot: chosenSlot,
      primaryEnemy: target,
      isLeaderActor: false,
    });
    return {
      endedGame: res.endedGame,
      waitMs: isAllyNearCamera() ? res.waitMs : 0,
      acted: true,
    };
  };

  const castAllyHeal = (entry: {
    slot: EquippedMoveSlot;
    slotIndex: number;
  }): {endedGame: boolean; waitMs: number; acted: boolean} => {
    const res = executeMoveSlot(ctx, {
      actor: ally,
      actorName: ally.name,
      isPlayerTeam: true,
      actorGx: ally.gx,
      actorGy: ally.gy,
      slot: entry.slot,
      isLeaderActor: false,
    });
    const allyHealCd = getEffectiveMoveCooldown(
      getMove(entry.slot.moveId),
      ally.moveUpgrades,
      entry.slot.upgradeId,
      false,
      computeSkillAffixEffects(getMove(entry.slot.moveId), entry.slot.affixes)
        .cooldownTrim,
    );
    if (allyHealCd > 0) {
      entry.slot.cooldown = allyHealCd;
      justUsedCooldownSlots.add(`${ally.uid}:${entry.slotIndex}`);
    }
    return {
      endedGame: res.endedGame,
      waitMs: isAllyNearCamera() ? res.waitMs : 0,
      acted: true,
    };
  };

  const distToLeader =
    Math.abs(ally.gx - leaderGx) + Math.abs(ally.gy - leaderGy);
  const chebToLeader = Math.max(
    Math.abs(ally.gx - leaderGx),
    Math.abs(ally.gy - leaderGy),
  );
  const allyRoomId = getRoomIdAt(sim.map, ally.gx, ally.gy);
  const allyHpRatio = ally.hp / Math.max(1, ally.maxHp);

  const injuredNearbyTeammate = sim.party.some((m, mIdx) => {
    if (!m || m.hp <= 0 || m.hp / Math.max(1, m.maxHp) > 0.65) return false;
    const mx = mIdx === sim.activeIndex ? leaderGx : m.gx;
    const my = mIdx === sim.activeIndex ? leaderGy : m.gy;
    if (behavior === 'follow_close') {
      return Math.max(Math.abs(mx - ally.gx), Math.abs(my - ally.gy)) <= 2;
    }
    if (behavior === 'tactical') {
      return leaderInRoom
        ? getRoomIdAt(sim.map, mx, my) === leaderRoomId
        : Math.max(Math.abs(mx - ally.gx), Math.abs(my - ally.gy)) <= 4;
    }
    return mIdx === idx;
  });
  if (allyHpRatio <= 0.65 && healSlotEntry) {
    return castAllyHeal(healSlotEntry);
  }
  if (injuredNearbyTeammate && teamHealSlotEntry) {
    return castAllyHeal(teamHealSlotEntry);
  }

  // MODE A: FOLLOW CLOSE
  if (behavior === 'follow_close') {
    const outsideLeash =
      (leaderInRoom && allyRoomId !== leaderRoomId) || chebToLeader > 2;

    if (outsideLeash) {
      const catchUpSteps = distToLeader > 5 ? 2 : 1;
      const moved = performRegroupSteps(idx, ally, catchUpSteps, true, false);
      if (moved) return {endedGame: false, waitMs: moveBeatMs(), acted: true};
      const blocker = findAdjacentTarget(
        sim.enemies,
        ally.gx,
        ally.gy,
        undefined,
        undefined,
        sim.map,
      );
      if (blocker) return attackEnemyWithSlot(blocker);
      return {endedGame: false, waitMs: 0, acted: false};
    }

    const adjEnemy = findAdjacentTarget(
      sim.enemies,
      ally.gx,
      ally.gy,
      undefined,
      undefined,
      sim.map,
    );
    if (adjEnemy) return attackEnemyWithSlot(adjEnemy);

    const inSightFoes = sim.enemies
      .filter((e) => e.hp > 0)
      .sort(
        (a, b) =>
          getEnemyChebyshevDistanceToPoint(a, ally.gx, ally.gy) -
          getEnemyChebyshevDistanceToPoint(b, ally.gx, ally.gy),
      );
    const rangedPick = findBestRangedAllyTarget(inSightFoes);
    if (rangedPick) {
      return attackEnemyWithSlot(rangedPick.target, rangedPick.slot);
    }

    if (chebToLeader > 1) {
      const moved = performRegroupSteps(idx, ally, 1, true, false);
      if (moved) return {endedGame: false, waitMs: moveBeatMs(), acted: true};
    }
    return {endedGame: false, waitMs: 0, acted: false};
  }

  // MODE B: TACTICAL
  if (behavior === 'tactical') {
    if (allyHpRatio < 0.35 && chebToLeader > 1) {
      const retreated = performRegroupSteps(idx, ally, 1, true, false);
      if (retreated) {
        return {endedGame: false, waitMs: moveBeatMs(), acted: true};
      }
      const blocker = findAdjacentTarget(
        sim.enemies,
        ally.gx,
        ally.gy,
        undefined,
        undefined,
        sim.map,
      );
      if (blocker) return attackEnemyWithSlot(blocker);
      return {endedGame: false, waitMs: 0, acted: false};
    }

    const outsideTacticalLeash =
      chebToLeader > 4 ||
      (leaderInRoom && allyRoomId !== leaderRoomId) ||
      (!leaderInRoom && allyRoomId >= 0 && chebToLeader > 2);

    if (outsideTacticalLeash) {
      const catchUpSteps = distToLeader > 6 ? 2 : 1;
      const moved = performRegroupSteps(idx, ally, catchUpSteps, true, true);
      if (moved) return {endedGame: false, waitMs: moveBeatMs(), acted: true};
      const blocker = findAdjacentTarget(
        sim.enemies,
        ally.gx,
        ally.gy,
        undefined,
        undefined,
        sim.map,
      );
      if (blocker) return attackEnemyWithSlot(blocker);
      return {endedGame: false, waitMs: 0, acted: false};
    }

    const eligibleEnemies = sim.enemies.filter((e) => {
      if (e.hp <= 0) return false;
      const chebFromLeader = getEnemyChebyshevDistanceToPoint(
        e,
        leaderGx,
        leaderGy,
      );
      if (leaderInRoom) {
        return isEnemyInRoom(e, leaderRoomId) || chebFromLeader <= 4;
      }
      return chebFromLeader <= 4;
    });

    if (
      eligibleEnemies.length > 0 &&
      buffOrGuardSlot &&
      ally.healCd <= 0 &&
      ally.statuses.length === 0 &&
      ally.shieldHp <= 0 &&
      Math.random() < 0.28
    ) {
      ally.healCd = 4;
      const res = executeMoveSlot(ctx, {
        actor: ally,
        actorName: ally.name,
        isPlayerTeam: true,
        actorGx: ally.gx,
        actorGy: ally.gy,
        slot: buffOrGuardSlot,
        isLeaderActor: false,
      });
      return {endedGame: res.endedGame, waitMs: res.waitMs, acted: true};
    }

    const engagedEnemy =
      (sim.lastPlayerAttackedEnemyId
        ? eligibleEnemies.find((e) => e.uid === sim.lastPlayerAttackedEnemyId)
        : undefined) ??
      eligibleEnemies.find(
        (e) => getEnemyChebyshevDistanceToPoint(e, leaderGx, leaderGy) === 1,
      ) ??
      null;

    if (engagedEnemy) {
      const directSlot = pickBestSlotInRange(engagedEnemy, false);
      if (directSlot) {
        return attackEnemyWithSlot(engagedEnemy, directSlot);
      }
      const flankMoved = moveAllyTowardCombatTarget(
        idx,
        ally,
        engagedEnemy,
        () => {
          const cands = getEnemyOpenAdjacentTiles(
            engagedEnemy,
            buildOtherFollowerSet(idx),
            leaderInRoom ? leaderRoomId : undefined,
            4,
          );
          const ex = engagedEnemy.gx + ((engagedEnemy.size || 1) - 1) * 0.5;
          const ey = engagedEnemy.gy + ((engagedEnemy.size || 1) - 1) * 0.5;
          const dirX = ex - leaderGx;
          const dirY = ey - leaderGy;
          cands.sort((a, b) => {
            const scoreA =
              (a.gx - ex) * dirX +
              (a.gy - ey) * dirY +
              0.35 * (Math.abs(a.gx - leaderGx) + Math.abs(a.gy - leaderGy)) -
              0.2 * (Math.abs(a.gx - ally.gx) + Math.abs(a.gy - ally.gy));
            const scoreB =
              (b.gx - ex) * dirX +
              (b.gy - ey) * dirY +
              0.35 * (Math.abs(b.gx - leaderGx) + Math.abs(b.gy - leaderGy)) -
              0.2 * (Math.abs(b.gx - ally.gx) + Math.abs(b.gy - ally.gy));
            return scoreB - scoreA;
          });
          return cands;
        },
        {
          stopAdjacentToGoals: false,
          restrictToRoomId: leaderInRoom ? leaderRoomId : undefined,
          maxLeashToLeader: 4,
        },
        true,
      );
      if (flankMoved) {
        return {endedGame: false, waitMs: moveBeatMs(), acted: true};
      }
    }

    const adjEnemy = findAdjacentTarget(
      sim.enemies,
      ally.gx,
      ally.gy,
      undefined,
      undefined,
      sim.map,
    );
    if (adjEnemy) return attackEnemyWithSlot(adjEnemy);

    const sortedEligible = [...eligibleEnemies].sort(
      (a, b) =>
        getEnemyChebyshevDistanceToPoint(a, ally.gx, ally.gy) -
        getEnemyChebyshevDistanceToPoint(b, ally.gx, ally.gy),
    );
    const eligibleIds = new Set(sortedEligible.map((e) => e.uid));
    const otherVisibleCandidates = sim.enemies
      .filter((e) => e.hp > 0 && !eligibleIds.has(e.uid))
      .sort(
        (a, b) =>
          getEnemyChebyshevDistanceToPoint(a, ally.gx, ally.gy) -
          getEnemyChebyshevDistanceToPoint(b, ally.gx, ally.gy),
      );
    const rangedPick = findBestRangedAllyTarget([
      ...sortedEligible,
      ...otherVisibleCandidates,
    ]);
    if (rangedPick) {
      return attackEnemyWithSlot(rangedPick.target, rangedPick.slot);
    }

    if (sortedEligible.length > 0 && allyHpRatio >= 0.35) {
      const nearestFoe = sortedEligible[0];
      const chased = moveAllyTowardCombatTarget(
        idx,
        ally,
        nearestFoe,
        () =>
          getEnemyOpenAdjacentTiles(
            nearestFoe,
            buildOtherFollowerSet(idx),
            leaderInRoom ? leaderRoomId : undefined,
            4,
          ),
        {
          stopAdjacentToGoals: false,
          restrictToRoomId: leaderInRoom ? leaderRoomId : undefined,
          maxLeashToLeader: 4,
        },
        true,
      );
      if (chased) {
        return {endedGame: false, waitMs: moveBeatMs(), acted: true};
      }
    }

    if (
      eligibleEnemies.length === 0 &&
      leaderInRoom &&
      ally.uid !== swappedFollowerUid &&
      !hasStatus(ally, 'trap')
    ) {
      const roomPickups = sim.pickups
        .filter(
          (p) =>
            getRoomIdAt(sim.map, p.gx, p.gy) === leaderRoomId &&
            Math.max(Math.abs(p.gx - leaderGx), Math.abs(p.gy - leaderGy)) <= 4,
        )
        .sort(
          (a, b) =>
            Math.abs(a.gx - ally.gx) +
            Math.abs(a.gy - ally.gy) -
            (Math.abs(b.gx - ally.gx) + Math.abs(b.gy - ally.gy)),
        );
      if (roomPickups.length > 0) {
        const step = findNextStepToTargetsBFS(
          sim.map,
          sim.enemies,
          buildOtherFollowerSet(idx),
          leaderGx,
          leaderGy,
          ally.gx,
          ally.gy,
          roomPickups.map((p) => ({gx: p.gx, gy: p.gy})),
          {
            stopAdjacentToGoals: false,
            restrictToRoomId: leaderRoomId,
            maxLeashToLeader: 4,
          },
        );
        if (step) {
          const startGx = ally.gx;
          const startGy = ally.gy;
          if (step.dx !== 0) ally.facing = step.dx > 0 ? 'right' : 'left';
          ally.gx += step.dx;
          ally.gy += step.dy;
          commitAllyMove(idx, ally, startGx, startGy, true);
          return {endedGame: false, waitMs: moveBeatMs(), acted: true};
        }
      }
    }

    if (distToLeader > 2) {
      const moved = performRegroupSteps(idx, ally, 1, true, true);
      if (moved) return {endedGame: false, waitMs: moveBeatMs(), acted: true};
    }
    return {endedGame: false, waitMs: 0, acted: false};
  }

  // MODE C: WANDER
  const adjEnemy = findAdjacentTarget(
    sim.enemies,
    ally.gx,
    ally.gy,
    undefined,
    undefined,
    sim.map,
  );
  if (adjEnemy) return attackEnemyWithSlot(adjEnemy);

  const wanderRangedPick = findBestRangedAllyTarget(
    sim.enemies.filter((e) => e.hp > 0),
  );
  if (wanderRangedPick) {
    return attackEnemyWithSlot(wanderRangedPick.target, wanderRangedPick.slot);
  }

  if (ally.uid === swappedFollowerUid || hasStatus(ally, 'trap')) {
    return {endedGame: false, waitMs: 0, acted: false};
  }

  const otherBlocked = buildOtherFollowerSet(idx);

  const nearbyFoes = sim.enemies
    .filter((e) => {
      if (e.hp <= 0) return false;
      const d = getEnemyDistanceToPoint(e, ally.gx, ally.gy);
      return d <= 5 || (allyRoomId >= 0 && isEnemyInRoom(e, allyRoomId));
    })
    .sort(
      (a, b) =>
        getEnemyDistanceToPoint(a, ally.gx, ally.gy) -
        getEnemyDistanceToPoint(b, ally.gx, ally.gy),
    );

  if (nearbyFoes.length > 0) {
    if (
      moveAllyTowardCombatTarget(
        idx,
        ally,
        nearbyFoes[0],
        () =>
          getEnemyOpenAdjacentTiles(nearbyFoes[0], buildOtherFollowerSet(idx)),
        {stopAdjacentToGoals: false},
        true,
      )
    ) {
      return {endedGame: false, waitMs: moveBeatMs(), acted: true};
    }
  }

  const nearbyPickups = sim.pickups
    .filter((p) => {
      const d = Math.abs(p.gx - ally.gx) + Math.abs(p.gy - ally.gy);
      return (
        d <= 8 ||
        (allyRoomId >= 0 && getRoomIdAt(sim.map, p.gx, p.gy) === allyRoomId)
      );
    })
    .sort(
      (a, b) =>
        Math.abs(a.gx - ally.gx) +
        Math.abs(a.gy - ally.gy) -
        (Math.abs(b.gx - ally.gx) + Math.abs(b.gy - ally.gy)),
    );

  if (nearbyPickups.length > 0) {
    const step = findNextStepToTargetsBFS(
      sim.map,
      sim.enemies,
      otherBlocked,
      leaderGx,
      leaderGy,
      ally.gx,
      ally.gy,
      nearbyPickups.map((p) => ({gx: p.gx, gy: p.gy})),
      {stopAdjacentToGoals: false},
    );
    if (step) {
      const startGx = ally.gx;
      const startGy = ally.gy;
      if (step.dx !== 0) ally.facing = step.dx > 0 ? 'right' : 'left';
      ally.gx += step.dx;
      ally.gy += step.dy;
      commitAllyMove(idx, ally, startGx, startGy, true);
      return {endedGame: false, waitMs: moveBeatMs(), acted: true};
    }
  }

  const findUnexploredTileInRoom = (
    room: FloorMap['rooms'][number],
  ): {gx: number; gy: number} | null => {
    if (
      sim.map.tiles[room.cy]?.[room.cx] !== 0 &&
      !sim.map.explored[room.cy]?.[room.cx]
    ) {
      return {gx: room.cx, gy: room.cy};
    }
    for (let ry = room.y; ry < room.y + room.h; ry++) {
      for (let rx = room.x; rx < room.x + room.w; rx++) {
        if (sim.map.tiles[ry]?.[rx] !== 0 && !sim.map.explored[ry]?.[rx]) {
          return {gx: rx, gy: ry};
        }
      }
    }
    return null;
  };

  const pickUnexploredRoomWaypoint = (): {gx: number; gy: number} | null => {
    if (!sim.map.rooms.length) return null;
    const claimedRoomIds = new Set<number>();
    sim.party.forEach((other, oIdx) => {
      if (
        oIdx === idx ||
        oIdx === sim.activeIndex ||
        !other ||
        other.hp <= 0
      ) {
        return;
      }
      if (other.wanderTarget) {
        const rid = getRoomIdAt(
          sim.map,
          other.wanderTarget.gx,
          other.wanderTarget.gy,
        );
        if (rid >= 0) claimedRoomIds.add(rid);
      }
    });

    const unexploredRooms: Array<{
      room: FloorMap['rooms'][number];
      spot: {gx: number; gy: number};
      score: number;
    }> = [];
    for (const room of sim.map.rooms) {
      if (room.id === allyRoomId) continue;
      const spot = findUnexploredTileInRoom(room);
      if (!spot) continue;
      const distFromAlly =
        Math.abs(spot.gx - ally.gx) + Math.abs(spot.gy - ally.gy);
      const distFromLeader =
        Math.abs(spot.gx - leaderGx) + Math.abs(spot.gy - leaderGy);
      const claimedPenalty = claimedRoomIds.has(room.id) ? 18 : 0;
      const score = distFromAlly - distFromLeader * 0.25 + claimedPenalty;
      unexploredRooms.push({room, spot, score});
    }
    if (unexploredRooms.length === 0) return null;
    unexploredRooms.sort((a, b) => a.score - b.score);
    return unexploredRooms[0].spot;
  };

  const pickFallbackPatrolWaypoint = (): {gx: number; gy: number} | null => {
    if (!sim.map.rooms.length) return null;
    const otherRooms = sim.map.rooms.filter((r) => r.id !== allyRoomId);
    const pool = otherRooms.length > 0 ? otherRooms : sim.map.rooms;
    const room = pool[Math.floor(Math.random() * pool.length)];
    const tx = Math.max(
      room.x,
      Math.min(
        room.x + room.w - 1,
        room.cx + Math.floor(Math.random() * 3) - 1,
      ),
    );
    const ty = Math.max(
      room.y,
      Math.min(
        room.y + room.h - 1,
        room.cy + Math.floor(Math.random() * 3) - 1,
      ),
    );
    return sim.map.tiles[ty]?.[tx] !== 0
      ? {gx: tx, gy: ty}
      : {gx: room.cx, gy: room.cy};
  };

  const currentTargetExplored = Boolean(
    ally.wanderTarget &&
      sim.map.explored[ally.wanderTarget.gy]?.[ally.wanderTarget.gx],
  );
  const reachedTarget = Boolean(
    ally.wanderTarget &&
      Math.abs(ally.gx - ally.wanderTarget.gx) +
        Math.abs(ally.gy - ally.wanderTarget.gy) <=
        1,
  );

  if (!ally.wanderTarget || reachedTarget || currentTargetExplored) {
    const unexploredRoomSpot = pickUnexploredRoomWaypoint();
    if (unexploredRoomSpot) {
      ally.wanderTarget = unexploredRoomSpot;
    } else {
      const frontierStep = findNextStepToUnexploredBFS(
        sim.map,
        sim.enemies,
        otherBlocked,
        leaderGx,
        leaderGy,
        ally.gx,
        ally.gy,
      );
      if (frontierStep) {
        ally.wanderTarget = {
          gx: frontierStep.targetGx,
          gy: frontierStep.targetGy,
        };
        const startGx = ally.gx;
        const startGy = ally.gy;
        if (frontierStep.dx !== 0) {
          ally.facing = frontierStep.dx > 0 ? 'right' : 'left';
        }
        ally.gx += frontierStep.dx;
        ally.gy += frontierStep.dy;
        commitAllyMove(idx, ally, startGx, startGy, true);
        return {endedGame: false, waitMs: moveBeatMs(), acted: true};
      }
      if (!ally.wanderTarget || reachedTarget) {
        ally.wanderTarget = pickFallbackPatrolWaypoint();
      }
    }
  }

  if (ally.wanderTarget) {
    let step = findNextStepToTargetsBFS(
      sim.map,
      sim.enemies,
      otherBlocked,
      leaderGx,
      leaderGy,
      ally.gx,
      ally.gy,
      [ally.wanderTarget],
      {stopAdjacentToGoals: false},
    );
    if (!step) {
      const frontierStep = findNextStepToUnexploredBFS(
        sim.map,
        sim.enemies,
        otherBlocked,
        leaderGx,
        leaderGy,
        ally.gx,
        ally.gy,
      );
      if (frontierStep) {
        ally.wanderTarget = {
          gx: frontierStep.targetGx,
          gy: frontierStep.targetGy,
        };
        step = {dx: frontierStep.dx, dy: frontierStep.dy};
      } else {
        ally.wanderTarget = pickFallbackPatrolWaypoint();
        if (ally.wanderTarget) {
          step = findNextStepToTargetsBFS(
            sim.map,
            sim.enemies,
            otherBlocked,
            leaderGx,
            leaderGy,
            ally.gx,
            ally.gy,
            [ally.wanderTarget],
            {stopAdjacentToGoals: false},
          );
        }
      }
    }
    if (step) {
      const startGx = ally.gx;
      const startGy = ally.gy;
      if (step.dx !== 0) ally.facing = step.dx > 0 ? 'right' : 'left';
      ally.gx += step.dx;
      ally.gy += step.dy;
      commitAllyMove(idx, ally, startGx, startGy, true);
      return {endedGame: false, waitMs: moveBeatMs(), acted: true};
    }
  }

  return {endedGame: false, waitMs: 0, acted: false};
}

// ============================================================================
// ENEMY AI PHASE (Godot `EnemyAI`)
// ============================================================================

export function prepareEnemyPhase(
  ctx: Pick<CombatContext, 'sim' | 'pushLog'>,
  skipCooldownTickRef: {current: boolean},
  justUsedCooldownSlots: Set<string>,
): boolean {
  const {sim, pushLog} = ctx;
  const active = sim.party[sim.activeIndex];
  if (!active) return false;

  if (sim.firstStrikeActive) {
    sim.firstStrikeActive = false;
    justUsedCooldownSlots.clear();
    pushLog('FIRST STRIKE! Enemies skipped their counter-turn!');
    return false;
  }

  if (active.atkBuffTurns > 0) {
    active.atkBuffTurns -= 1;
    if (active.atkBuffTurns <= 0) active.atkBuffPct = undefined;
  }
  if (active.defBuffTurns > 0) active.defBuffTurns -= 1;

  const skipJustUsed = new Set(justUsedCooldownSlots);
  justUsedCooldownSlots.clear();
  if (skipCooldownTickRef.current) {
    skipCooldownTickRef.current = false;
  } else {
    for (const m of sim.party) {
      if (!m || m.hp <= 0) continue;
      for (let sIdx = 1; sIdx < m.equippedMoves.length; sIdx++) {
        if (skipJustUsed.has(`${m.uid}:${sIdx}`)) {
          continue;
        }
        const sl = m.equippedMoves[sIdx];
        if (sl && sl.cooldown > 0) {
          sl.cooldown = Math.max(0, sl.cooldown - 1);
        }
      }
    }
  }
  return true;
}

export function resolveSingleEnemyTurn(
  ctx: CombatContext,
  enemy: WildMonster,
): {
  endedGame: boolean;
  waitMs: number;
  acted: boolean;
  isMoveOnly: boolean;
  visible: boolean;
} {
  const {
    sim,
    bonuses,
    spawnBurst,
    spawnFloatingText,
    triggerShake,
    pushLog,
    spawnStepParticles,
    setGameStatus,
  } = ctx;

  if (enemy.hp <= 0) {
    return {
      endedGame: false,
      waitMs: 0,
      acted: false,
      isMoveOnly: false,
      visible: false,
    };
  }

  if (enemy.atkBuffTurns > 0) enemy.atkBuffTurns -= 1;
  if (enemy.defBuffTurns > 0) enemy.defBuffTurns -= 1;
  if (enemy.elementalCooldown > 0) enemy.elementalCooldown -= 1;
  if (enemy.protectiveCooldown > 0) enemy.protectiveCooldown -= 1;
  if (enemy.buffCooldown > 0) enemy.buffCooldown -= 1;
  if (enemy.healCooldown > 0) enemy.healCooldown -= 1;
  if (enemy.pulseCooldown > 0) enemy.pulseCooldown -= 1;

  const livingTargets: Array<{
    index: number;
    member: PartyMonster;
    gx: number;
    gy: number;
    isLeader: boolean;
  }> = [];
  sim.party.forEach((m, idx) => {
    if (m.hp <= 0) return;
    const isLeader = idx === sim.activeIndex;
    livingTargets.push({
      index: idx,
      member: m,
      gx: isLeader ? sim.player.gx : m.gx,
      gy: isLeader ? sim.player.gy : m.gy,
      isLeader,
    });
  });

  if (livingTargets.length === 0) {
    pushLog('All party PNGMons fainted!');
    setGameStatus('GAME_OVER');
    return {
      endedGame: true,
      waitMs: 0,
      acted: true,
      isMoveOnly: false,
      visible: true,
    };
  }

  const sz = enemy.size || 1;
  const centerOx = (sz - 1) * 0.5;
  let isVisible = false;
  for (let oy = 0; oy < sz && !isVisible; oy++) {
    for (let ox = 0; ox < sz; ox++) {
      if (sim.map.visible[enemy.gy + oy]?.[enemy.gx + ox]) {
        isVisible = true;
        break;
      }
    }
  }
  const isNearCamera =
    isVisible &&
    getEnemyChebyshevDistanceToPoint(enemy, sim.player.gx, sim.player.gy) <= 10;

  const enemyLogLabel = formatEnemyLogName(enemy);
  if (hasStatus(enemy, 'stun')) {
    spawnFloatingText(enemy.gx + centerOx, enemy.gy - 0.2, 'STUNNED!', '#facc15');
    pushLog(`${enemyLogLabel} is stunned and skips its turn!`);
    return {
      endedGame: false,
      waitMs: isNearCamera ? 150 : 0,
      acted: true,
      isMoveOnly: false,
      visible: isVisible,
    };
  }

  const confVal = enemy.statuses.find(
    (s) => s.kind === 'confuse' && s.turns > 0,
  )?.value;
  if (confVal && Math.random() * 100 < confVal) {
    const selfDmg = Math.max(1, Math.round(enemy.maxHp * 0.12));
    enemy.hp = Math.max(0, enemy.hp - selfDmg);
    enemy.hitFlash = 0.24;
    spawnBurst(enemy.gx + centerOx, enemy.gy + centerOx, '#e879f9', 10);
    spawnFloatingText(
      enemy.gx + centerOx,
      enemy.gy,
      `CONFUSED -${selfDmg}`,
      '#e879f9',
    );
    pushLog(`${enemyLogLabel} hurt itself in confusion (-${selfDmg})!`);
    if (enemy.hp <= 0) {
      if (handleEnemyDefeated(ctx, enemy)) {
        return {
          endedGame: true,
          waitMs: 0,
          acted: true,
          isMoveOnly: false,
          visible: isVisible,
        };
      }
    }
    return {
      endedGame: false,
      waitMs: isNearCamera ? 260 : 0,
      acted: true,
      isMoveOnly: false,
      visible: isVisible,
    };
  }

  let target = livingTargets[0];
  let targetDist = getEnemyChebyshevDistanceToPoint(enemy, target.gx, target.gy);
  let targetManh = getEnemyDistanceToPoint(enemy, target.gx, target.gy);
  for (let i = 1; i < livingTargets.length; i++) {
    const cand = livingTargets[i];
    const candDist = getEnemyChebyshevDistanceToPoint(enemy, cand.gx, cand.gy);
    const candManh = getEnemyDistanceToPoint(enemy, cand.gx, cand.gy);
    if (
      candDist < targetDist ||
      (candDist === targetDist && candManh < targetManh) ||
      (candDist === targetDist &&
        candManh === targetManh &&
        cand.isLeader &&
        !target.isLeader)
    ) {
      target = cand;
      targetDist = candDist;
      targetManh = candManh;
    }
  }

  const inAggro = isVisible || targetDist <= 5;
  if (!inAggro) {
    return {
      endedGame: false,
      waitMs: 0,
      acted: false,
      isMoveOnly: false,
      visible: false,
    };
  }

  // 1. Floor 100 Final Boss: Detonate telegraphed Core Meltdown Pulse
  if (enemy.isFinalBoss && enemy.telegraphPulseTurns > 0) {
    const tilesToHit = [...enemy.telegraphTiles];
    enemy.telegraphPulseTurns = 0;
    enemy.telegraphTiles = [];
    enemy.pulseCooldown = 3;
    const tileSet = new Set(tilesToHit.map((t) => `${t.gx},${t.gy}`));
    spawnAttackVfx(
      sim.attackVfx,
      {
        type: enemy.bossPhase >= 3 ? 'ORI' : 'VIR',
        archetype: 'aoe_heavy',
        fromGx: enemy.gx + centerOx,
        fromGy: enemy.gy + centerOx,
        toGx: enemy.gx + centerOx,
        toGy: enemy.gy + centerOx,
        targetSize: enemy.size || 1,
        aoeTiles: tilesToHit,
        isHeavy: true,
      },
      getConfig('tileSize'),
    );
    spawnBurst(enemy.gx + centerOx, enemy.gy + centerOx, '#f43f5e', 34);
    spawnBurst(enemy.gx + centerOx, enemy.gy + centerOx, '#facc15', 22);
    triggerShake(13, 0.35);
    gameAudio.playChiptuneExplosion();

    let hitAny = false;
    let pulseWalledTag = '';
    const effBoss = getEffectiveCombatStats(enemy);
    for (const pt of livingTargets) {
      if (pt.member.hp <= 0) continue;
      if (!tileSet.has(`${pt.gx},${pt.gy}`)) continue;
      hitAny = true;
      const effDef = getEffectiveCombatStats(pt.member);
      const mult = getDualTypeMultiplier('VIR', pt.member.types);
      const pulseOffense = Math.max(effBoss.str, effBoss.int);
      const pulseMit = computeDefenseMitigation(pulseOffense, effDef.wil, false);
      const pulseOcTier = bonuses.activeOverclockTier;
      let pulseRaw = calculateDamage(
        6.0,
        pulseOffense,
        effDef.wil,
        mult,
        ENEMY_OUTGOING_BALANCE_SCALAR *
          getWildDamageScale(sim.floor, true, true, pulseOcTier) *
          1.18 *
          getRunItemTypeResistMult(sim.runItems, 'VIR'),
        false,
      );
      if (!pt.isLeader) pulseRaw = Math.max(1, Math.round(pulseRaw * 0.85));
      const mit = applyIncomingDamageMitigation(pt.member, pulseRaw, 'WRD', 0);
      const c12 = getItemStack(sim.runItems, 'C12');
      if (c12 > 0 && mit.hpDamage > 0) {
        mit.hpDamage = Math.max(1, mit.hpDamage - c12 * 6);
      }
      const pulseCap =
        0.5 + (pulseOcTier > 0 ? Math.min(0.2, pulseOcTier * 0.04) : 0);
      const clampHit = Math.max(1, Math.floor(pt.member.maxHp * pulseCap));
      mit.hpDamage = Math.min(mit.hpDamage, clampHit);
      pt.member.hp = Math.max(0, pt.member.hp - mit.hpDamage);
      if (pt.isLeader) sim.player.hitFlash = 0.25;
      else pt.member.flashTimer = 0.25;
      spawnBurst(pt.gx, pt.gy, '#f43f5e', 16);
      spawnFloatingText(
        pt.gx,
        pt.gy,
        mit.hpDamage === 0 ? 'BLOCKED!' : `MELTDOWN -${mit.hpDamage}!`,
        mit.hpDamage === 0
          ? '#22d3ee'
          : pulseMit.isWalled
            ? '#818cf8'
            : '#f43f5e',
      );
      if (pulseMit.isWalled && pulseMit.reductionPct > 0 && mit.hpDamage > 0) {
        spawnFloatingText(
          pt.gx,
          pt.gy - 0.34,
          `WARDED -${pulseMit.reductionPct}%`,
          '#818cf8',
        );
        if (!pulseWalledTag) {
          pulseWalledTag = ` [WIL WARD -${pulseMit.reductionPct}%]`;
        }
      }
      if (pt.member.hp <= 0) {
        if (handlePartyMemberFainted(ctx, pt.index, pt.gx, pt.gy)) {
          return {
            endedGame: true,
            waitMs: 0,
            acted: true,
            isMoveOnly: false,
            visible: true,
          };
        }
      }
    }
    pushLog(
      hitAny
        ? `${enemyLogLabel}'s CORE MELTDOWN PULSE rocked the arena!${pulseWalledTag}`
        : `Dodged ${enemyLogLabel}'s CORE MELTDOWN PULSE!`,
    );
    return {
      endedGame: false,
      waitMs: getAttackVfxWaitMs('aoe_heavy', 'enemy'),
      acted: true,
      isMoveOnly: false,
      visible: true,
    };
  }

  // 2. Floor 5 Mini-Boss Phase 2 Enrage
  if (
    enemy.isMiniBoss &&
    sim.floor <= FLOOR_MINIBOSS_1 &&
    enemy.bossPhase < 2 &&
    enemy.hp <= enemy.maxHp * 0.45
  ) {
    enemy.bossPhase = 2;
    enemy.surgeUsed = true;
    cleanseDebuffs(enemy, 1);
    applyStatusToEntity(enemy, {kind: 'atk_boost', value: 12, turns: 3});
    applyStatusToEntity(enemy, {kind: 'int_boost', value: 12, turns: 3});
    enemy.elementalCooldown = 1;
    spawnBurst(enemy.gx + centerOx, enemy.gy + centerOx, '#fb923c', 22);
    spawnFloatingText(
      enemy.gx + centerOx,
      enemy.gy - 0.2,
      'PHASE 2: SURGE (+12%)!',
      '#facc15',
    );
    pushLog(
      `${enemyLogLabel} entered PHASE 2! Cleansed & gained +12% offense (3t)!`,
    );
    triggerShake(7, 0.22);
    gameAudio.playPowerupChime();
    return {
      endedGame: false,
      waitMs: 360,
      acted: true,
      isMoveOnly: false,
      visible: true,
    };
  }

  // 3. Floor 10+ Mini-Boss Phase 2 Overclock
  if (
    enemy.isMiniBoss &&
    sim.floor > FLOOR_MINIBOSS_1 &&
    enemy.bossPhase < 2 &&
    enemy.hp <= enemy.maxHp * 0.55
  ) {
    enemy.bossPhase = 2;
    enemy.surgeUsed = true;
    cleanseDebuffs(enemy, 1);
    enemy.atkBuffTurns = 5;
    enemy.defBuffTurns = 4;
    const barrier = Math.max(16, Math.round(enemy.maxHp * 0.22));
    enemy.shieldHp = Math.max(enemy.shieldHp, barrier);
    enemy.shieldMaxHp = Math.max(enemy.shieldMaxHp, barrier);
    applyStatusToEntity(enemy, {
      kind: 'absorb_shield',
      value: barrier,
      turns: 4,
    });
    enemy.pulseCooldown = 1;
    spawnBurst(enemy.gx + centerOx, enemy.gy + centerOx, '#f43f5e', 28);
    spawnFloatingText(
      enemy.gx + centerOx,
      enemy.gy - 0.2,
      'PHASE 2: OVERCLOCK!',
      '#facc15',
    );
    pushLog(
      `${enemyLogLabel} triggered OVERCLOCK (+ATK/+DEF + ${barrier} Shield)!`,
    );
    triggerShake(10, 0.28);
    gameAudio.playPowerupChime();
    return {
      endedGame: false,
      waitMs: 380,
      acted: true,
      isMoveOnly: false,
      visible: true,
    };
  }

  // 4. Floor 100 Final Boss Stage 3: Telegraph Core Meltdown Pulse
  if (enemy.isFinalBoss && enemy.bossPhase >= 3 && enemy.pulseCooldown <= 0) {
    const dangerTiles: Array<{gx: number; gy: number}> = [];
    for (let ty = 1; ty < sim.map.rows - 1; ty++) {
      for (let tx = 1; tx < sim.map.cols - 1; tx++) {
        if (sim.map.tiles[ty]?.[tx] === 0) continue;
        const d = getEnemyChebyshevDistanceToPoint(enemy, tx, ty);
        if (d >= 1 && d <= 2) {
          dangerTiles.push({gx: tx, gy: ty});
        }
      }
    }
    enemy.telegraphTiles = dangerTiles;
    enemy.telegraphPulseTurns = 1;
    spawnBurst(enemy.gx + centerOx, enemy.gy + centerOx, '#f43f5e', 20);
    spawnFloatingText(
      enemy.gx + centerOx,
      enemy.gy - 0.3,
      'MELTDOWN INCOMING!',
      '#f43f5e',
    );
    pushLog(
      `${enemyLogLabel} is charging CORE MELTDOWN! Step off crimson tiles or Guard!`,
    );
    triggerShake(6, 0.2);
    gameAudio.playErrorBuzz();
    return {
      endedGame: false,
      waitMs: 360,
      acted: true,
      isMoveOnly: false,
      visible: true,
    };
  }

  // 5. Mini-Boss Phase 2 Shockwave Pulse
  if (
    enemy.isMiniBoss &&
    sim.floor > FLOOR_MINIBOSS_1 &&
    enemy.bossPhase >= 2 &&
    enemy.pulseCooldown <= 0
  ) {
    const adjMembers = livingTargets.filter(
      (pt) => getEnemyChebyshevDistanceToPoint(enemy, pt.gx, pt.gy) <= 1,
    );
    if (adjMembers.length > 0) {
      enemy.pulseCooldown = 2;
      spawnAttackVfx(
        sim.attackVfx,
        {
          type: enemy.type,
          archetype: 'aoe_heavy',
          fromGx: enemy.gx + centerOx,
          fromGy: enemy.gy + centerOx,
          toGx: enemy.gx + centerOx,
          toGy: enemy.gy + centerOx,
          targetSize: enemy.size || 1,
          aoeTiles: adjMembers.map((pt) => ({gx: pt.gx, gy: pt.gy})),
          isHeavy: true,
        },
        getConfig('tileSize'),
      );
      spawnBurst(enemy.gx + centerOx, enemy.gy + centerOx, '#fb923c', 26);
      spawnFloatingText(
        enemy.gx + centerOx,
        enemy.gy - 0.25,
        'SHOCKWAVE!',
        '#fb923c',
      );
      triggerShake(9, 0.25);
      gameAudio.playArcadeLaser();
      const effBoss = getEffectiveCombatStats(enemy);
      const swUsesInt = effBoss.int > effBoss.str;
      const swOffense = Math.max(effBoss.str, effBoss.int);
      let swWalledTag = '';
      for (const pt of adjMembers) {
        const effDef = getEffectiveCombatStats(pt.member);
        const swDefense = swUsesInt ? effDef.wil : effDef.def;
        const swMit = computeDefenseMitigation(swOffense, swDefense, false);
        const mult = getDualTypeMultiplier(enemy.type, pt.member.types);
        const swOcTier = bonuses.activeOverclockTier;
        let swRaw = calculateDamage(
          4.4,
          swOffense,
          swDefense,
          mult,
          ENEMY_OUTGOING_BALANCE_SCALAR *
            getWildDamageScale(sim.floor, true, false, swOcTier) *
            1.14 *
            getRunItemTypeResistMult(sim.runItems, enemy.type),
          false,
        );
        if (!pt.isLeader) swRaw = Math.max(1, Math.round(swRaw * 0.85));
        const mit = applyIncomingDamageMitigation(
          pt.member,
          swRaw,
          enemy.type,
          0,
        );
        const c12 = getItemStack(sim.runItems, 'C12');
        if (c12 > 0 && mit.hpDamage > 0) {
          mit.hpDamage = Math.max(1, mit.hpDamage - c12 * 6);
        }
        const swCap =
          0.42 + (swOcTier > 0 ? Math.min(0.2, swOcTier * 0.04) : 0);
        const clampHit = Math.max(1, Math.floor(pt.member.maxHp * swCap));
        mit.hpDamage = Math.min(mit.hpDamage, clampHit);
        pt.member.hp = Math.max(0, pt.member.hp - mit.hpDamage);
        if (pt.isLeader) sim.player.hitFlash = 0.2;
        else pt.member.flashTimer = 0.2;
        const swWallColor = swUsesInt ? '#818cf8' : '#67e8f9';
        spawnFloatingText(
          pt.gx,
          pt.gy,
          `-${mit.hpDamage}`,
          swMit.isWalled ? swWallColor : '#fb923c',
        );
        if (swMit.isWalled && swMit.reductionPct > 0 && mit.hpDamage > 0) {
          spawnFloatingText(
            pt.gx,
            pt.gy - 0.34,
            swUsesInt
              ? `WARDED -${swMit.reductionPct}%`
              : `BLOCKED -${swMit.reductionPct}%`,
            swWallColor,
          );
          if (!swWalledTag) {
            swWalledTag = ` [${swUsesInt ? 'WIL WARD' : 'DEF BLOCK'} -${swMit.reductionPct}%]`;
          }
        }
        if (pt.member.hp > 0 && Math.random() < 0.55) {
          applySingleMoveEffect(
            ctx,
            enemy,
            pt.member,
            pt.gx,
            pt.gy,
            {
              kind: Math.random() < 0.5 ? 'def_down' : 'slow',
              value: 30,
              duration: 2,
              target: 'target',
            },
            0,
            0,
            0,
            1,
            0,
            false,
            true,
          );
        }
        if (pt.member.hp <= 0) {
          if (handlePartyMemberFainted(ctx, pt.index, pt.gx, pt.gy)) {
            return {
              endedGame: true,
              waitMs: 0,
              acted: true,
              isMoveOnly: false,
              visible: true,
            };
          }
        }
      }
      pushLog(
        `${enemyLogLabel} unleashed a SHOCKWAVE hitting ${adjMembers.length} party member${adjMembers.length > 1 ? 's' : ''}!${swWalledTag}`,
      );
      return {
        endedGame: false,
        waitMs: getAttackVfxWaitMs('aoe_heavy', 'enemy'),
        acted: true,
        isMoveOnly: false,
        visible: true,
      };
    }
  }

  const unlockedEnemySlots = enemy.equippedMoves.filter(
    (s): s is EquippedMoveSlot => s !== null,
  );

  const healSlot =
    unlockedEnemySlots.find((s) => isHealMove(getMove(s.moveId))) ?? null;
  if (
    healSlot &&
    enemy.hp / Math.max(1, enemy.maxHp) <= 0.55 &&
    enemy.healCooldown <= 0 &&
    enemy.healsUsed < (enemy.isBoss ? 3 : 2)
  ) {
    const effHealCd = getEffectiveMoveCooldown(
      getMove(healSlot.moveId),
      enemy.moveUpgrades,
      healSlot.upgradeId,
      true,
    );
    enemy.healCooldown = Math.max(ENEMY_HEAL_COOLDOWN, effHealCd);
    enemy.healsUsed += 1;
    const res = executeMoveSlot(ctx, {
      actor: enemy,
      actorName: enemyLogLabel,
      isPlayerTeam: false,
      actorGx: enemy.gx + centerOx,
      actorGy: enemy.gy + centerOx,
      slot: healSlot,
    });
    return {
      endedGame: res.endedGame,
      waitMs: isNearCamera ? res.waitMs : 0,
      acted: true,
      isMoveOnly: false,
      visible: isVisible,
    };
  }

  const protectiveSlot =
    unlockedEnemySlots.find(
      (s) => getMove(s.moveId).category === 'protective',
    ) ?? null;
  const alreadyProtected =
    enemy.shieldHp > 0 ||
    hasStatus(enemy, 'invulnerable') ||
    hasStatus(enemy, 'untargetable') ||
    hasStatus(enemy, 'all_resist') ||
    hasStatus(enemy, 'def_boost_massive') ||
    hasStatus(enemy, 'flat_reduction');
  if (
    protectiveSlot &&
    targetDist <= 3 &&
    enemy.protectiveCooldown <= 0 &&
    !alreadyProtected &&
    (enemy.hp < enemy.maxHp * 0.7 || enemy.isBoss) &&
    Math.random() < (enemy.isBoss ? 0.28 : 0.2)
  ) {
    enemy.protectiveCooldown = sim.floor <= FLOOR_MINIBOSS_1 ? 5 : 4;
    const res = executeMoveSlot(ctx, {
      actor: enemy,
      actorName: enemyLogLabel,
      isPlayerTeam: false,
      actorGx: enemy.gx + centerOx,
      actorGy: enemy.gy + centerOx,
      slot: protectiveSlot,
    });
    return {
      endedGame: res.endedGame,
      waitMs: isNearCamera ? res.waitMs : 0,
      acted: true,
      isMoveOnly: false,
      visible: isVisible,
    };
  }

  const enemyBuffSlot =
    unlockedEnemySlots.find((s) => getMove(s.moveId).category === 'buff') ??
    null;
  const alreadyBuffed =
    enemy.atkBuffTurns > 0 ||
    enemy.defBuffTurns > 0 ||
    hasStatus(enemy, 'atk_boost') ||
    hasStatus(enemy, 'int_boost') ||
    hasStatus(enemy, 'all_stats_boost') ||
    hasStatus(enemy, 'spd_boost') ||
    hasStatus(enemy, 'hp_regen');
  if (
    enemyBuffSlot &&
    (enemy.isBoss || sim.floor >= 3) &&
    targetDist <= 3 &&
    enemy.buffCooldown <= 0 &&
    !alreadyBuffed &&
    Math.random() < (enemy.isBoss ? 0.28 : 0.2)
  ) {
    enemy.buffCooldown = sim.floor <= FLOOR_MINIBOSS_1 ? 4 : 3;
    const res = executeMoveSlot(ctx, {
      actor: enemy,
      actorName: enemyLogLabel,
      isPlayerTeam: false,
      actorGx: enemy.gx + centerOx,
      actorGy: enemy.gy + centerOx,
      slot: enemyBuffSlot,
    });
    return {
      endedGame: res.endedGame,
      waitMs: isNearCamera ? res.waitMs : 0,
      acted: true,
      isMoveOnly: false,
      visible: isVisible,
    };
  }

  const closest = getClosestEnemyTile(enemy, target.gx, target.gy);
  const enemyBasics = unlockedEnemySlots.filter(
    (s) => getMove(s.moveId).category === 'basic_attack',
  );
  const enemyDebuffs = unlockedEnemySlots.filter(
    (s) => getMove(s.moveId).category === 'dot_debuff',
  );
  const pickBestEnemySlot = (
    pool: EquippedMoveSlot[],
  ): EquippedMoveSlot | null => {
    if (pool.length === 0) return null;
    let best = pool[0];
    const scoreSlot = (s: EquippedMoveSlot) => {
      const mv = getMove(s.moveId);
      return mv.base_power * getDualTypeMultiplier(mv.type, target.member.types);
    };
    let bestScore = scoreSlot(best);
    for (let i = 1; i < pool.length; i++) {
      const sc = scoreSlot(pool[i]);
      if (sc > bestScore) {
        best = pool[i];
        bestScore = sc;
      }
    }
    return best;
  };
  const neutralBasicSlot =
    enemyBasics.find((s) => isNeutralBasicStrike(getMove(s.moveId))) ??
    unlockedEnemySlots[0] ??
    null;
  const typedBasicSlots = enemyBasics.filter(
    (s) => !isNeutralBasicStrike(getMove(s.moveId)),
  );
  const bestTypedBasic = pickBestEnemySlot(typedBasicSlots);
  const basicSlot =
    pickBestEnemySlot(enemyBasics) ?? unlockedEnemySlots[0] ?? null;
  const debuffSlot = pickBestEnemySlot(enemyDebuffs);

  const canMeleeStrike =
    targetDist === 1 &&
    canSkillHitTarget(
      sim.map,
      closest.gx,
      closest.gy,
      target.gx,
      target.gy,
      1,
      {
        visibleGrid: sim.map.visible,
        requireTargetVisible: true,
        requireAttackerVisible: false,
      },
    );

  const debuffRange = debuffSlot
    ? getSkillEffectiveRange(getMove(debuffSlot.moveId), debuffSlot.affixes)
    : 3;
  const canRangedDebuff =
    debuffSlot !== null &&
    isVisible &&
    targetDist > 1 &&
    enemy.elementalCooldown <= 0 &&
    canSkillHitTarget(
      sim.map,
      closest.gx,
      closest.gy,
      target.gx,
      target.gy,
      debuffRange,
      {
        visibleGrid: sim.map.visible,
        requireTargetVisible: true,
        requireAttackerVisible: true,
      },
    );

  if (
    canMeleeStrike ||
    (canRangedDebuff &&
      (enemy.isBoss
        ? Math.random() < (enemy.bossPhase >= 2 ? 0.82 : 0.68)
        : Math.random() < 0.5))
  ) {
    const useDebuff =
      !canMeleeStrike ||
      (debuffSlot !== null &&
        enemy.elementalCooldown <= 0 &&
        Math.random() <
          (enemy.isBoss
            ? enemy.bossPhase >= 2
              ? 0.58
              : 0.42
            : sim.floor <= FLOOR_MINIBOSS_1
              ? 0.3
              : 0.42));
    let chosenSlot: EquippedMoveSlot | null;
    if (useDebuff && debuffSlot) {
      chosenSlot = debuffSlot;
    } else if (sim.floor <= FLOOR_MINIBOSS_1 && neutralBasicSlot) {
      const typedChance = enemy.isBoss ? 0.62 : 0.45;
      if (
        bestTypedBasic &&
        enemy.elementalCooldown <= 0 &&
        Math.random() < typedChance
      ) {
        chosenSlot = bestTypedBasic;
        enemy.elementalCooldown = enemy.isBoss ? 1 : 2;
      } else {
        chosenSlot = neutralBasicSlot;
      }
    } else {
      chosenSlot = basicSlot;
    }
    if (useDebuff) {
      if (sim.floor <= FLOOR_MINIBOSS_1) {
        enemy.elementalCooldown = enemy.isBoss ? 3 : 4;
      } else {
        enemy.elementalCooldown =
          enemy.isFinalBoss || (enemy.isBoss && enemy.bossPhase >= 2) ? 2 : 3;
      }
    }

    const res = executeMoveSlot(ctx, {
      actor: enemy,
      actorName: enemyLogLabel,
      isPlayerTeam: false,
      actorGx: closest.gx,
      actorGy: closest.gy,
      slot: chosenSlot,
      primaryPartyTarget: target,
    });
    return {
      endedGame: res.endedGame,
      waitMs: isNearCamera ? res.waitMs : 0,
      acted: true,
      isMoveOnly: false,
      visible: isVisible,
    };
  }

  if (hasStatus(enemy, 'trap')) {
    spawnFloatingText(enemy.gx + centerOx, enemy.gy - 0.15, 'TRAPPED!', '#f59e0b');
    return {
      endedGame: false,
      waitMs: 0,
      acted: false,
      isMoveOnly: false,
      visible: isVisible,
    };
  }

  const enemyCombatActive =
    getVisibleCombatEnemies(sim.map, sim.enemies, sim.player.gx, sim.player.gy)
      .length > 0;
  const enemyMoveAllowance = enemyCombatActive
    ? getCombatMoveAllowance(
        getEffectiveCombatStats(enemy).spd,
        getEffectiveCombatStats(target.member).spd,
      )
    : 1;

  const followerTiles = livingTargets
    .filter((t) => !t.isLeader)
    .map((t) => ({gx: t.gx, gy: t.gy}));

  let movedAny = false;
  for (let stepIdx = 0; stepIdx < enemyMoveAllowance; stepIdx++) {
    if (getEnemyChebyshevDistanceToPoint(enemy, target.gx, target.gy) <= 1) {
      break;
    }
    const curClosest = getClosestEnemyTile(enemy, target.gx, target.gy);
    const dx = target.gx - curClosest.gx;
    const dy = target.gy - curClosest.gy;
    const candidates: Array<{mx: number; my: number}> =
      Math.abs(dx) >= Math.abs(dy)
        ? [
            {mx: Math.sign(dx), my: 0},
            {mx: 0, my: Math.sign(dy)},
          ]
        : [
            {mx: 0, my: Math.sign(dy)},
            {mx: Math.sign(dx), my: 0},
          ];

    let steppedThisIter = false;
    for (const c of candidates) {
      if (c.mx === 0 && c.my === 0) continue;
      const nx = enemy.gx + c.mx;
      const ny = enemy.gy + c.my;
      if (
        !canEnemyOccupyFootprint(
          sim.map,
          sim.enemies,
          enemy,
          nx,
          ny,
          sim.player.gx,
          sim.player.gy,
          followerTiles,
        )
      ) {
        continue;
      }

      if (c.mx !== 0) enemy.facing = c.mx > 0 ? 'right' : 'left';
      const prevEnemyGx = enemy.gx;
      const prevEnemyGy = enemy.gy;
      enemy.gx = nx;
      enemy.gy = ny;
      triggerMonsterStep(enemy.anim, prevEnemyGx, prevEnemyGy, nx, ny);
      if (isVisible) {
        spawnStepParticles(
          enemy.speciesId,
          Boolean(enemy.isFinalBoss),
          prevEnemyGx,
          prevEnemyGy,
          c.mx,
          c.my,
          enemy.size || 1,
          false,
          enemy.bossPhase,
        );
      }
      steppedThisIter = true;
      movedAny = true;
      break;
    }
    if (!steppedThisIter) break;
  }

  return {
    endedGame: false,
    waitMs: movedAny && isNearCamera ? 85 : 0,
    acted: movedAny,
    isMoveOnly: movedAny,
    visible: isVisible,
  };
}
