// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Autoload: `CombatResolver`.
 * Encapsulates relic stat math, pickups, move execution, damage/mitigation/status resolution,
 * enemy defeat (3-stage God Gauntlet, XP/level-up/evolution/recruitment), party fainting,
 * and end-of-round DOT/regen status ticks.
 */
import {getConfig} from '../../constants';
import {
  applyFinalBossStageTransform,
  calculateDamage,
  canSkillHitEnemy,
  canTriggerBranchEvolution,
  checkAndApplyEvolution,
  computeDefenseMitigation,
  computeMonsterStats,
  createPartyMonster,
  ENEMY_OUTGOING_BALANCE_SCALAR,
  findNearestOpenTileForAlly,
  findSecondaryEnemyTarget,
  FLOOR_MINIBOSS_1,
  FLOOR_MINIBOSS_2,
  FLOOR_MINIBOSS_3,
  getClosestEnemyTile,
  getDualTypeMultiplier,
  getEnemyChebyshevDistanceToPoint,
  getMiniBossRecruitChancePct,
  getRecruitChancePct,
  getRunStarterLevel,
  getSpecies,
  getWildDamageScale,
  getWildXpReward,
  getXpToNextLevel,
  GOD_PHASE_IDS,
  isTileOccupiedByEnemy,
  isUntameableSpecies,
  LINE_VISUALS,
  MAX_MONSTER_LEVEL,
  PartyMonster,
  WildMonster,
} from '../../gameData';
import {
  ChestTier,
  getItemStack,
  getRunItemStatMultipliers,
  getRunItemTypeResistMult,
} from '../../itemsData';
import {syncMonsterAnimPosition} from '../../monsterAnimations';
import {
  ActiveStatus,
  ALL_ELEMENT_COLORS,
  applyHeal,
  applyIncomingDamageMitigation,
  applyStatusToEntity,
  clampUnitHp,
  cleanseDebuffs,
  CombatEntityLike,
  computeStackedMoveModifiers,
  EquippedMoveSlot,
  extractMoveSlotIds,
  getEffectiveCombatStats,
  getLearnableMovesForTypes,
  getMove,
  getMoveUpgrade,
  getStatusPillInfo,
  getUpgradeStackCount,
  hasStatus,
  incrementMoveUpgrade,
  isHealMove,
  isMoveOffensive,
  isMoveUpgradeable,
  isNegativeStatus,
  isNeutralBasicStrike,
  MoveDefinition,
  MoveEffectSpec,
  MoveElementType,
  NEUTRAL_BASIC_STRIKE,
  pickBestNextMoveForSlot,
  pickRandomDebuffSpec,
  pickRandomStatKey,
  StatusEffectKind,
  tickEntityStatuses,
} from '../../movesData';
import {
  createUnlockEntry,
  getCustomMoveSlotsForSpecies,
  PROTOTYPE_MODS,
  TownBonuses,
  TownSaveState,
} from '../../townData';
import {clamp, gameAudio} from '../../utils/helper';
import {EvolutionStageItem} from '../components/EvolutionOverlay';
import {
  AttackVfxArchetype,
  classifyMoveVfxArchetype,
  getAttackVfxWaitMs,
  spawnAttackVfx,
} from './attackVfx';
import {
  buildRolledAffixesForMember,
  formatEnemyLogName,
  getPartyMemberSlotBadge,
} from './dungeonHelpers';
import {
  ATTACK_LUNGE_DURATION,
  PendingBranchEvolution,
  PendingMoveChoice,
  PendingRecruitOffer,
  SimState,
} from './dungeonTypes';
import {preloadMonsterImages} from './proceduralMonsterSprites';
import {
  AFFIX_RARITY_META,
  applyAffixToSkillMap,
  computeSkillAffixEffects,
  getCombinedSkillRank,
  rollSkillAffixChoices,
  SKILL_AFFIX_DEFINITIONS,
} from './skillAffixes';

export interface CombatContext {
  sim: SimState;
  bonuses: TownBonuses;
  townSave: TownSaveState;
  isTurnResolving: () => boolean;
  pushLog: (msg: string) => void;
  spawnBurst: (gx: number, gy: number, color: string, count?: number) => void;
  spawnFloatingText: (gx: number, gy: number, text: string, color: string) => void;
  triggerShake: (intensity: number, duration?: number) => void;
  updatePartyVisibility: (
    sim: SimState,
    scoutAlly?: {name: string; gx: number; gy: number},
  ) => void;
  spawnStepParticles: (
    speciesId: number,
    isFinalBoss: boolean,
    gx: number,
    gy: number,
    dirX: number,
    dirY: number,
    footprintSize?: number,
    isLanding?: boolean,
    bossPhase?: 1 | 2 | 3,
  ) => void;
  addScore: (delta: number) => void;
  setGameStatus: (status: 'VICTORY' | 'GAME_OVER') => void;
  unlockSpeciesInTown: (speciesId: number) => boolean;
  recordEncounteredGodBoss: (speciesId: number) => boolean;
  recordDiscoveredBossInDex: (speciesId: number) => void;
  queueEvolutionBatch: (items: EvolutionStageItem[]) => void;
  queueBranchEvolutions: (entries: PendingBranchEvolution[]) => void;
  queueMoveChoices: (entries: PendingMoveChoice[]) => void;
  queueRecruitOffer: (offer: PendingRecruitOffer) => void;
  onStairsUnlocked: () => void;
  persistActiveDelveNow: (syncReact?: boolean) => void;
}

// ============================================================================
// ROGUELITE RELIC & PICKUP HELPERS
// ============================================================================

export function getRunCeMultiplier(sim: SimState, bonuses: TownBonuses): number {
  const l5Stacks = getItemStack(sim.runItems, 'L5');
  const deepFloorMult =
    sim.floor >= 26 && bonuses.deepFloorCeBonusPct > 0
      ? 1 + bonuses.deepFloorCeBonusPct / 100
      : 1;
  const protoCeMult = sim.activePrototypeMod
    ? PROTOTYPE_MODS[sim.activePrototypeMod].ceMult
    : 1;
  return bonuses.ceMult * (1 + l5Stacks * 0.25) * deepFloorMult * protoCeMult;
}

export function getRunHealMultiplier(sim: SimState): number {
  return 1 + getItemStack(sim.runItems, 'C7') * 0.15;
}

export function recalculatePartyRelicStats(
  ctx: Pick<CombatContext, 'sim' | 'spawnFloatingText'>,
  grantHpGainOnIncrease = false,
): void {
  const {sim, spawnFloatingText} = ctx;
  const rm = getRunItemStatMultipliers(sim.runItems);
  sim.party.forEach((member, idx) => {
    const oldMax = member.maxHp;
    const next = computeMonsterStats(
      member.speciesId,
      member.level,
      member.dojoLevel,
      rm,
    );
    member.maxHp = next.maxHp;
    member.str = next.str;
    member.def = next.def;
    member.int = next.int;
    member.wil = next.wil;
    member.spd = next.spd;
    member.atk = next.atk;
    member.bst = next.bst;
    if (grantHpGainOnIncrease && member.hp > 0 && next.maxHp > oldMax) {
      const gain = next.maxHp - oldMax;
      applyHeal(member, gain);
      const isL = idx === sim.activeIndex;
      const mx = isL ? sim.player.gx : member.gx;
      const my = isL ? sim.player.gy : member.gy;
      spawnFloatingText(mx, my - 0.35, `+${gain} MAX HP`, '#34d399');
    } else {
      clampUnitHp(member, member.hp > 0 ? 1 : 0);
    }
  });
}

export function applySystemCacheSurge(
  ctx: Pick<CombatContext, 'sim' | 'spawnBurst' | 'spawnFloatingText' | 'pushLog'>,
): void {
  const {sim, spawnBurst, spawnFloatingText, pushLog} = ctx;
  const c14 = getItemStack(sim.runItems, 'C14');
  if (c14 <= 0) return;
  const stat = pickRandomStatKey();
  const boostPct = 20 * c14;
  const kind =
    stat === 'STR'
      ? 'atk_boost'
      : stat === 'INT'
        ? 'int_boost'
        : stat === 'DEF'
          ? 'def_boost'
          : stat === 'WIL'
            ? 'spdef_boost'
            : 'spd_boost';
  sim.party.forEach((m, idx) => {
    if (m.hp <= 0) return;
    applyStatusToEntity(m, {kind, value: boostPct, turns: 3});
    if (idx === sim.activeIndex) {
      spawnBurst(sim.player.gx, sim.player.gy, '#22d3ee', 12);
      spawnFloatingText(
        sim.player.gx,
        sim.player.gy - 0.45,
        `CACHE +${boostPct}% ${stat}!`,
        '#38bdf8',
      );
    }
  });
  pushLog(`System Cache: +${boostPct}% ${stat} for 3 turns!`);
}

export function applyFloorEntryRelicEffects(
  ctx: Pick<CombatContext, 'sim' | 'spawnBurst' | 'spawnFloatingText' | 'pushLog'>,
  clearedFloorNumber: number,
): void {
  const {sim, spawnFloatingText, pushLog} = ctx;
  sim.party.forEach((m) => {
    m.resurgenceUsedOnFloor = 0;
    m.resurgenceDmgBonus = 0;
  });
  applySystemCacheSurge(ctx);
  const c9 = getItemStack(sim.runItems, 'C9');
  if (c9 > 0 && clearedFloorNumber > 0 && clearedFloorNumber % 5 === 0) {
    if (Math.random() < 0.5) {
      sim.bag.healingOrbs += c9;
      spawnFloatingText(
        sim.player.gx,
        sim.player.gy - 0.75,
        `+${c9} HEAL ORB!`,
        '#34d399',
      );
      pushLog(`Material Compressor restored +${c9} Healing Orb!`);
    } else {
      sim.bag.attackChips += c9;
      spawnFloatingText(
        sim.player.gx,
        sim.player.gy - 0.75,
        `+${c9} ATK CHIP!`,
        '#fb923c',
      );
      pushLog(`Material Compressor restored +${c9} Attack Boost Chip!`);
    }
    gameAudio.playPowerupChime();
  }
}

export function collectPickupAt(
  ctx: CombatContext,
  gx: number,
  gy: number,
  collectorIdx: number,
): boolean {
  const {sim, bonuses, addScore, spawnBurst, spawnFloatingText, pushLog} = ctx;
  const pickupIdx = sim.pickups.findIndex((p) => p.gx === gx && p.gy === gy);
  if (pickupIdx < 0) return false;

  const item = sim.pickups[pickupIdx];
  sim.pickups.splice(pickupIdx, 1);
  const collector = sim.party[collectorIdx];
  const isLeader = collectorIdx === sim.activeIndex;
  const collectorLabel = collector ? collector.name : 'Ally';

  if (item.kind === 'ECHO') {
    const rawVal = getConfig('codeEchoPickupScore') * (0.8 + sim.floor * 0.2);
    const reducedVal = Math.max(
      1,
      Math.round(rawVal * getConfig('codeEchoDropMultiplier')),
    );
    const val = Math.max(
      1,
      Math.round(reducedVal * getRunCeMultiplier(sim, bonuses)),
    );
    sim.stats.echoesCollected += val;
    addScore(val);
    spawnBurst(gx, gy, '#facc15', 12);
    spawnFloatingText(gx, gy, `+${val} CE`, '#facc15');
    pushLog(
      isLeader
        ? `Collected Code Echo (+${val} CE).`
        : `${collectorLabel} collected Code Echo (+${val} CE)!`,
    );
    gameAudio.playCoinPickup();
  } else {
    const healRelicMult = getRunHealMultiplier(sim);
    let collectorGained = 0;
    sim.party.forEach((member, idx) => {
      if (member.hp <= 0) return;
      const isPrimary = idx === collectorIdx;
      const pct = isPrimary ? 0.6 : 0.3;
      const amt = Math.max(
        isPrimary ? 4 : 2,
        Math.round(member.maxHp * pct * healRelicMult),
      );
      const gained = applyHeal(member, amt);
      const mx = idx === sim.activeIndex ? sim.player.gx : member.gx;
      const my = idx === sim.activeIndex ? sim.player.gy : member.gy;
      if (isPrimary) {
        collectorGained = gained;
        spawnBurst(gx, gy, '#34d399', 14);
        spawnFloatingText(
          gx,
          gy,
          gained > 0 ? `+${gained} HP` : 'MAX HP',
          '#34d399',
        );
      } else if (gained > 0) {
        spawnBurst(mx, my, '#34d399', 8);
        spawnFloatingText(mx, my, `+${gained} HP`, '#34d399');
      }
    });
    pushLog(
      isLeader
        ? collectorGained > 0
          ? `Healing Orb restored ${collectorGained} HP (30% squad)!`
          : 'Healing Orb collected (Party HP full)!'
        : `${collectorLabel} picked up Healing Orb (squad healed)!`,
    );
    gameAudio.playPotionGulp();
  }
  return true;
}

// ============================================================================
// PARTY MEMBER FAINTING & RESURGENCE
// ============================================================================

export function handlePartyMemberFainted(
  ctx: CombatContext,
  memberIdx: number,
  gx: number,
  gy: number,
): boolean {
  const {
    sim,
    spawnBurst,
    spawnFloatingText,
    triggerShake,
    pushLog,
    updatePartyVisibility,
    setGameStatus,
  } = ctx;
  const member = sim.party[memberIdx];
  if (!member) return false;

  const l3Stacks = getItemStack(sim.runItems, 'L3');
  if (l3Stacks > 0 && (member.resurgenceUsedOnFloor ?? 0) < l3Stacks) {
    member.resurgenceUsedOnFloor = (member.resurgenceUsedOnFloor ?? 0) + 1;
    member.resurgenceDmgBonus = (member.resurgenceDmgBonus ?? 0) + 0.5;
    member.hp = Math.max(1, Math.min(member.maxHp, Math.round(member.maxHp * 0.5)));
    spawnBurst(gx, gy, '#34d399', 22);
    spawnBurst(gx, gy, '#facc15', 18);
    spawnFloatingText(gx, gy - 0.35, 'RESURGENCE!', '#fde047');
    pushLog(
      `Core Resurgence revived ${member.name} at 50% HP (+50% Damage for this floor)!`,
    );
    triggerShake(6, 0.2);
    gameAudio.playPowerupChime();
    return false;
  }

  if (member.isRunStarter) {
    sim.starterFallenName = member.name;
    spawnBurst(gx, gy, '#ef4444', 24);
    spawnBurst(gx, gy, '#facc15', 14);
    spawnFloatingText(gx, gy - 0.25, 'STARTER FELL!', '#f87171');
    pushLog(`${member.name} fell in battle — run ended!`);
    setGameStatus('GAME_OVER');
    return true;
  }

  const isLeader = memberIdx === sim.activeIndex;
  if (isLeader) {
    const starterAlive = sim.party.findIndex((m) => m.isRunStarter && m.hp > 0);
    const nextAlive =
      starterAlive >= 0 ? starterAlive : sim.party.findIndex((m) => m.hp > 0);
    if (nextAlive >= 0) {
      const oldName = member.name;
      const nextMon = sim.party[nextAlive];
      sim.activeIndex = nextAlive;
      sim.player.gx = nextMon.gx;
      sim.player.gy = nextMon.gy;
      sim.player.vx = nextMon.vx;
      sim.player.vy = nextMon.vy;
      sim.player.facing = nextMon.facing;
      sim.player.lungeX = 0;
      sim.player.lungeY = 0;
      sim.player.lungeTimer = 0;
      syncMonsterAnimPosition(sim.player.anim, nextMon.gx, nextMon.gy);
      updatePartyVisibility(sim);
      spawnBurst(sim.player.gx, sim.player.gy, '#22d3ee', 14);
      spawnFloatingText(
        sim.player.gx,
        sim.player.gy - 0.4,
        `GO ${nextMon.name.toUpperCase()}!`,
        '#22d3ee',
      );
      pushLog(`${oldName} fainted! Control returned to ${nextMon.name}!`);
      gameAudio.playErrorBuzz();
      return false;
    }
    pushLog('All party PNGMons fainted!');
    setGameStatus('GAME_OVER');
    return true;
  }

  updatePartyVisibility(sim);
  spawnBurst(gx, gy, '#ef4444', 14);
  spawnFloatingText(gx, gy - 0.2, 'FAINTED!', '#f87171');
  pushLog(`${member.name} fainted!`);
  gameAudio.playErrorBuzz();
  if (sim.party.every((m) => m.hp <= 0)) {
    pushLog('All party PNGMons fainted!');
    setGameStatus('GAME_OVER');
    return true;
  }
  return false;
}

// ============================================================================
// ENEMY DEFEAT, XP / LEVEL-UP / EVOLUTION, BOSS PHASES & RECRUITMENT
// ============================================================================

export function handleEnemyDefeated(
  ctx: CombatContext,
  enemy: WildMonster,
): boolean {
  const {
    sim,
    bonuses,
    townSave,
    addScore,
    setGameStatus,
    spawnBurst,
    spawnFloatingText,
    triggerShake,
    pushLog,
    updatePartyVisibility,
    unlockSpeciesInTown,
    recordEncounteredGodBoss,
    recordDiscoveredBossInDex,
    queueEvolutionBatch,
    queueBranchEvolutions,
    queueMoveChoices,
    queueRecruitOffer,
    onStairsUnlocked,
    persistActiveDelveNow,
  } = ctx;

  if (sim.lastPlayerAttackedEnemyId === enemy.uid) {
    sim.lastPlayerAttackedEnemyId = null;
  }
  const ceDropMult = getConfig('codeEchoDropMultiplier');
  const runCeMult = getRunCeMultiplier(sim, bonuses);
  const uc12XpMult = 1 + getItemStack(sim.runItems, 'UC12') * 0.15;
  const relicMults = getRunItemStatMultipliers(sim.runItems);

  // 3-Stage Floor 100 God Boss Gauntlet Transformations
  if (enemy.isFinalBoss && enemy.bossPhase < 3) {
    const nextStage = (enemy.bossPhase + 1) as 2 | 3;
    const prevName = enemy.name;
    recordEncounteredGodBoss(GOD_PHASE_IDS[0]);
    const stageCfg = applyFinalBossStageTransform(
      enemy,
      nextStage,
      bonuses.overclockEnemyStatMult,
      sim.targetDepth,
      getRunStarterLevel(sim.party),
      bonuses.activeOverclockTier,
    );
    recordEncounteredGodBoss(stageCfg.speciesId);
    const centerOffset = ((enemy.size || 1) - 1) * 0.5;
    const bx = enemy.gx + centerOffset;
    const by = enemy.gy + centerOffset;

    const stageBaseCe = nextStage === 2 ? 15 : 20;
    const stageCeGain = Math.max(1, Math.round(stageBaseCe * runCeMult));
    sim.stats.echoesCollected += stageCeGain;
    addScore(stageCeGain);

    if (nextStage === 2) {
      sim.phaseFlash = {color: '#f43f5e', timer: 0.55, maxTimer: 0.55};
      sim.bossStageBanner = {
        title: 'STAGE 2 / 3 — CALAMITY-CORE AWAKENS!',
        subtitle: 'VIR OVERCLOCK • PARTY RALLY +15% HP',
        color: '#f43f5e',
        timer: 2.8,
        maxTimer: 2.8,
      };
      spawnBurst(bx, by, '#facc15', 34);
      spawnBurst(bx, by, '#f43f5e', 38);
      spawnBurst(bx, by, '#a855f7', 26);
      spawnFloatingText(bx, enemy.gy - 0.3, 'STAGE 2: CALAMITY-CORE!', '#f43f5e');
      triggerShake(14, 0.42);
      gameAudio.playChiptuneExplosion();
      gameAudio.playLevelUpStinger();
    } else {
      applyStatusToEntity(enemy, {
        kind: 'all_stats_boost',
        value: 15,
        turns: 4,
      });
      sim.phaseFlash = {color: '#facc15', timer: 0.62, maxTimer: 0.62};
      sim.bossStageBanner = {
        title: 'FINAL STAGE 3 / 3 — OMEGA-FRAME DESCENDS!',
        subtitle: 'ORI/VIR CORE MELTDOWN • PARTY RALLY +15% HP',
        color: '#facc15',
        timer: 3.1,
        maxTimer: 3.1,
      };
      spawnBurst(bx, by, '#facc15', 42);
      spawnBurst(bx, by, '#f43f5e', 40);
      spawnBurst(bx, by, '#2dd4bf', 34);
      spawnBurst(bx, by, '#a855f7', 28);
      spawnFloatingText(bx, enemy.gy - 0.3, 'FINAL STAGE: OMEGA-FRAME!', '#facc15');
      triggerShake(16, 0.48);
      gameAudio.playChiptuneExplosion();
      gameAudio.playVictoryFanfare();
    }

    const rallyPct = 0.15;
    sim.party.forEach((member, idx) => {
      if (member.hp <= 0) return;
      const rallyAmt = Math.max(3, Math.round(member.maxHp * rallyPct));
      const gained = applyHeal(member, rallyAmt);
      const isL = idx === sim.activeIndex;
      const mx = isL ? sim.player.gx : member.gx;
      const my = isL ? sim.player.gy : member.gy;
      spawnBurst(mx, my, '#34d399', 14);
      spawnFloatingText(
        mx,
        my - 0.35,
        gained > 0 ? `RALLY +${gained} HP!` : 'RALLY READY!',
        '#34d399',
      );
    });

    pushLog(
      nextStage === 2
        ? `${prevName} fell! STAGE 2/3: ${stageCfg.name} (VIR) awakens at full HP! Squad rallied +15% HP (+${stageCeGain} CE)!`
        : `${prevName} fell! FINAL STAGE 3/3: ${stageCfg.name} (ORI/VIR) descends! Squad rallied +15% HP (+${stageCeGain} CE)!`,
    );
    persistActiveDelveNow(false);
    return false;
  }

  if (sim.lockedTargetId === enemy.uid) {
    sim.lockedTargetId = null;
  }

  sim.stats.foesDefeated += 1;
  const isDelveVictoryBoss = Boolean(enemy.isFinalBoss || enemy.isDelveEndBoss);

  const rawBaseScore = enemy.isFinalBoss
    ? getConfig('finalBossDefeatScore')
    : enemy.isDelveEndBoss
      ? Math.round(
          getConfig('bossDefeatScore') *
            (2.4 + Math.max(0, Math.floor((sim.floor - 20) / 5)) * 0.35),
        )
      : enemy.isMiniBoss
        ? sim.floor <= FLOOR_MINIBOSS_1
          ? getConfig('bossDefeatScore')
          : sim.floor <= FLOOR_MINIBOSS_2
            ? Math.round(getConfig('bossDefeatScore') * 1.5)
            : sim.floor <= FLOOR_MINIBOSS_3
              ? Math.round(getConfig('bossDefeatScore') * 2.0)
              : Math.round(
                  getConfig('bossDefeatScore') *
                    (2.6 +
                      Math.max(0, Math.floor((sim.floor - 20) / 5)) * 0.25),
                )
        : Math.round(getConfig('enemyDefeatScore') * (0.8 + sim.floor * 0.11));
  const reducedCe = Math.max(1, Math.round(rawBaseScore * ceDropMult));
  let scoreGain = Math.max(1, Math.round(reducedCe * runCeMult));

  const c8Stacks = getItemStack(sim.runItems, 'C8');
  if (c8Stacks > 0 && Math.random() * 100 < Math.min(100, c8Stacks * 25)) {
    const magnetBonus = Math.max(2, Math.round(scoreGain * 0.35));
    scoreGain += magnetBonus;
    spawnFloatingText(
      enemy.gx,
      enemy.gy - 0.5,
      `MAGNET +${magnetBonus} CE`,
      '#fde047',
    );
  }

  sim.stats.echoesCollected += scoreGain;
  addScore(scoreGain);

  const baseXp = getWildXpReward(
    sim.floor,
    enemy.stage,
    Boolean(enemy.isMiniBoss),
    Boolean(enemy.isFinalBoss),
  );
  const activeXpGain = Math.round(baseXp * bonuses.xpMult * uc12XpMult);
  const followerXpGain = Math.max(4, Math.round(activeXpGain * 0.75));
  let playedLvlStinger = false;
  let playedEvoChime = false;
  const batchEvolutions: EvolutionStageItem[] = [];
  const newlyQueuedChoices: PendingMoveChoice[] = [];
  const newlyQueuedBranchEvos: PendingBranchEvolution[] = [];

  sim.party.forEach((member, idx) => {
    if (member.hp <= 0) return;
    const isCurrent = idx === sim.activeIndex;
    const mx = isCurrent ? sim.player.gx : member.gx;
    const my = isCurrent ? sim.player.gy : member.gy;
    member.xp += isCurrent ? activeXpGain : followerXpGain;

    while (member.level < MAX_MONSTER_LEVEL && member.xp >= member.nextXp) {
      member.xp -= member.nextXp;
      member.level += 1;
      member.nextXp = getXpToNextLevel(member.level);
      const oldMaxHp = member.maxHp;
      const nextStats = computeMonsterStats(
        member.speciesId,
        member.level,
        member.dojoLevel,
        relicMults,
      );
      member.maxHp = nextStats.maxHp;
      member.str = nextStats.str;
      member.def = nextStats.def;
      member.int = nextStats.int;
      member.wil = nextStats.wil;
      member.spd = nextStats.spd;
      member.atk = nextStats.atk;
      member.bst = nextStats.bst;
      const maxHpGain = Math.max(0, member.maxHp - oldMaxHp);
      const levelUpBonusHeal = Math.max(2, Math.round(member.maxHp * 0.25));
      applyHeal(member, maxHpGain + levelUpBonusHeal);
      clampUnitHp(member, 1);

      const preEvoSpecies = getSpecies(member.speciesId);
      const preEvoStats = {
        maxHp: member.maxHp,
        str: member.str,
        int: member.int,
        def: member.def,
        wil: member.wil,
        spd: member.spd,
        bst: member.bst,
      };
      const evo = checkAndApplyEvolution(member, relicMults);
      if (evo) {
        unlockSpeciesInTown(evo.newSpecies.id);
        preloadMonsterImages([preEvoSpecies.id, evo.newSpecies.id]);
        const postEvoStats = {
          maxHp: member.maxHp,
          str: member.str,
          int: member.int,
          def: member.def,
          wil: member.wil,
          spd: member.spd,
          bst: member.bst,
        };
        const slotBadge = getPartyMemberSlotBadge(member, idx, sim.activeIndex);
        const existingEvoIdx = batchEvolutions.findIndex(
          (item) => item.partyUid === member.uid,
        );
        if (existingEvoIdx >= 0) {
          batchEvolutions[existingEvoIdx] = {
            ...batchEvolutions[existingEvoIdx],
            toSpecies: evo.newSpecies,
            newStats: postEvoStats,
            level: member.level,
            gainedNewType:
              batchEvolutions[existingEvoIdx].gainedNewType ||
              evo.gainedNewType,
          };
        } else {
          batchEvolutions.push({
            partyUid: member.uid,
            partyIndex: idx,
            isStarter: Boolean(member.isRunStarter),
            slotBadge,
            level: member.level,
            fromSpecies: preEvoSpecies,
            toSpecies: evo.newSpecies,
            oldStats: preEvoStats,
            newStats: postEvoStats,
            gainedNewType: evo.gainedNewType,
          });
        }
        if (isCurrent) {
          sim.player.evolutionFlash = 0.65;
        } else {
          member.evolutionFlash = 0.65;
        }
        spawnBurst(mx, my, '#facc15', 24);
        spawnBurst(mx, my, '#22d3ee', 20);
        spawnFloatingText(
          mx,
          my - 0.55,
          `EVOLVED -> ${evo.newSpecies.name.toUpperCase()}!`,
          '#facc15',
        );
        pushLog(
          evo.gainedNewType
            ? `${evo.oldName} evolved into ${evo.newSpecies.name} (${evo.newSpecies.types.join('/')})! Stats updated!`
            : `${evo.oldName} evolved into ${evo.newSpecies.name}! Stats updated!`,
        );
        if (isDelveVictoryBoss) {
          if (!playedLvlStinger) {
            gameAudio.playLevelUpStinger();
            playedLvlStinger = true;
          }
          if (!playedEvoChime) {
            gameAudio.playPowerupChime();
            playedEvoChime = true;
          }
        }
      }

      const branchChoices = canTriggerBranchEvolution(member);
      if (branchChoices) {
        if (!isDelveVictoryBoss) {
          const slotBadge = getPartyMemberSlotBadge(
            member,
            idx,
            sim.activeIndex,
          );
          const existingQueued = newlyQueuedBranchEvos.find(
            (item) => item.partyUid === member.uid,
          );
          if (existingQueued) {
            existingQueued.newLevel = member.level;
            existingQueued.partyIndex = idx;
            existingQueued.slotBadge = slotBadge;
          } else {
            newlyQueuedBranchEvos.push({
              partyUid: member.uid,
              partyIndex: idx,
              newLevel: member.level,
              memberName: member.name,
              slotBadge,
            });
            spawnBurst(mx, my, '#38bdf8', 22);
            spawnBurst(mx, my, '#facc15', 18);
            spawnFloatingText(mx, my - 0.55, 'DNA BRANCH READY!', '#38bdf8');
            pushLog(
              `${member.name} [${slotBadge}] reached Lv.${member.level}! Choose Embraura's final DNA form!`,
            );
            if (!playedLvlStinger) {
              gameAudio.playLevelUpStinger();
              playedLvlStinger = true;
            }
          }
        }
      } else if (!evo) {
        spawnBurst(mx, my, '#facc15', 14);
        spawnFloatingText(mx, my - 0.3, `LV UP! Lv${member.level}`, '#facc15');
        pushLog(`${member.name} reached Lv${member.level}!`);
        if (!playedLvlStinger) {
          gameAudio.playLevelUpStinger();
          playedLvlStinger = true;
        }
      }

      const isSkillDraftLevel = member.level % 2 === 0;
      if (isSkillDraftLevel && isCurrent && !isDelveVictoryBoss) {
        newlyQueuedChoices.push({
          partyUid: member.uid,
          newLevel: member.level,
          rolledAffixesBySlot: buildRolledAffixesForMember(member),
        });
      } else if (isSkillDraftLevel && !isCurrent) {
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
        const learnableIds = new Set(learnable.map((m) => m.move_id));
        const hasUnlearned = learnable.some((m) => !usedIds.has(m.move_id));
        const shouldLearnNew =
          openIdx >= 0 &&
          hasUnlearned &&
          (member.level <= 3 || Math.random() < 0.65);

        if (shouldLearnNew) {
          const planSlot = member.compilerPlan?.[openIdx] ?? null;
          let learnedMove: MoveDefinition | null = null;
          let planUpgradeId: string | null = null;

          if (
            planSlot &&
            learnableIds.has(planSlot.moveId) &&
            !usedIds.has(planSlot.moveId)
          ) {
            learnedMove = getMove(planSlot.moveId);
            planUpgradeId = planSlot.upgradeId;
          } else {
            const currentSp = getSpecies(member.speciesId);
            learnedMove = pickBestNextMoveForSlot(
              member.types,
              currentSp.role,
              usedIds,
              openIdx,
            );
          }

          if (learnedMove) {
            member.equippedMoves[openIdx] = {
              moveId: learnedMove.move_id,
              upgradeId: planUpgradeId,
              cooldown: 0,
              affixes: {},
            };
            member.moveSlots = extractMoveSlotIds(member.equippedMoves);
            if (planUpgradeId) {
              const upPath = getMoveUpgrade(learnedMove, planUpgradeId);
              if (
                upPath &&
                getUpgradeStackCount(
                  member.moveUpgrades,
                  learnedMove,
                  upPath,
                ) === 0
              ) {
                incrementMoveUpgrade(member.moveUpgrades, learnedMove, upPath);
              }
            }
            spawnBurst(mx, my, '#34d399', 14);
            spawnFloatingText(
              mx,
              my - 0.85,
              `LEARNED ${learnedMove.name.toUpperCase()}!`,
              '#34d399',
            );
            pushLog(`${member.name} learned ${learnedMove.name}!`);
            if (!playedEvoChime) {
              gameAudio.playPowerupChime();
              playedEvoChime = true;
            }
          }
        } else {
          const upgradeableEntries = member.equippedMoves
            .map((sl, sIdx) => ({sl, sIdx}))
            .filter(
              (entry): entry is {sl: EquippedMoveSlot; sIdx: number} =>
                entry.sl !== null &&
                entry.sIdx > 0 &&
                isMoveUpgradeable(getMove(entry.sl.moveId)),
            );
          const pickedEntry =
            upgradeableEntries.length > 0
              ? upgradeableEntries[
                  Math.floor(Math.random() * upgradeableEntries.length)
                ]
              : null;
          if (pickedEntry) {
            const mv = getMove(pickedEntry.sl.moveId);
            const rolled = rollSkillAffixChoices(mv, pickedEntry.sl.affixes, 3);
            if (rolled.length > 0) {
              const rarityRank = {
                super_rare: 4,
                rare: 3,
                uncommon: 2,
                common: 1,
              };
              rolled.sort(
                (a, b) =>
                  rarityRank[SKILL_AFFIX_DEFINITIONS[b].rarity] -
                  rarityRank[SKILL_AFFIX_DEFINITIONS[a].rarity],
              );
              const chosenId = rolled[0];
              pickedEntry.sl.affixes = applyAffixToSkillMap(
                pickedEntry.sl.affixes,
                mv,
                chosenId,
              );
              const totalRank = getCombinedSkillRank(
                mv,
                member.moveUpgrades,
                pickedEntry.sl.affixes,
              );
              const affixDef = SKILL_AFFIX_DEFINITIONS[chosenId];
              spawnBurst(
                mx,
                my,
                AFFIX_RARITY_META[affixDef.rarity].colorHex,
                14,
              );
              spawnFloatingText(
                mx,
                my - 0.85,
                `${mv.name.toUpperCase()} +${totalRank}!`,
                '#fde047',
              );
              pushLog(
                `${member.name} upgraded ${mv.name} with ${affixDef.name}!`,
              );
              if (!playedEvoChime) {
                gameAudio.playPowerupChime();
                playedEvoChime = true;
              }
            }
          }
        }
      }
    }
  });

  if (batchEvolutions.length > 0 && !isDelveVictoryBoss) {
    queueEvolutionBatch(batchEvolutions);
  }
  if (newlyQueuedBranchEvos.length > 0 && !isDelveVictoryBoss) {
    queueBranchEvolutions(newlyQueuedBranchEvos);
  }
  if (newlyQueuedChoices.length > 0 && !isDelveVictoryBoss) {
    queueMoveChoices(newlyQueuedChoices);
  }

  if (enemy.isFinalBoss) {
    const centerOffset = ((enemy.size || 1) - 1) * 0.5;
    sim.stats.floorsCleared = sim.targetDepth;
    for (const godId of GOD_PHASE_IDS) {
      recordEncounteredGodBoss(godId);
    }
    spawnBurst(enemy.gx + centerOffset, enemy.gy + centerOffset, '#facc15', 42);
    spawnBurst(enemy.gx + centerOffset, enemy.gy + centerOffset, '#a855f7', 34);
    spawnBurst(enemy.gx + centerOffset, enemy.gy + centerOffset, '#22d3ee', 32);
    spawnBurst(enemy.gx + centerOffset, enemy.gy + centerOffset, '#f43f5e', 28);
    triggerShake(16, 0.55);
    gameAudio.playChiptuneExplosion();
    pushLog(
      `${enemy.name} defeated! Floor 100 God Gauntlet cleared & logged in PNGDex (+${scoreGain} CE)!`,
    );
    setGameStatus('VICTORY');
    return true;
  }

  if (enemy.isDelveEndBoss) {
    const centerOffset = ((enemy.size || 1) - 1) * 0.5;
    const finaleSp = getSpecies(enemy.speciesId);
    recordDiscoveredBossInDex(enemy.speciesId);
    const finaleRecruitChance = isUntameableSpecies(enemy.speciesId)
      ? 0
      : getMiniBossRecruitChancePct(
          enemy.speciesId,
          bonuses.recruitBonusPct,
          0,
        );
    const isNewFinaleUnlock =
      finaleRecruitChance > 0 && Math.random() * 100 < finaleRecruitChance
        ? unlockSpeciesInTown(enemy.speciesId)
        : false;
    const clearBonusCe = Math.max(
      8,
      Math.round((25 + sim.targetDepth * 0.8) * runCeMult),
    );
    sim.stats.echoesCollected += clearBonusCe;
    addScore(clearBonusCe);
    sim.stats.floorsCleared = sim.targetDepth;

    spawnBurst(enemy.gx + centerOffset, enemy.gy + centerOffset, '#facc15', 34);
    spawnBurst(enemy.gx + centerOffset, enemy.gy + centerOffset, '#34d399', 28);
    spawnBurst(enemy.gx + centerOffset, enemy.gy + centerOffset, '#22d3ee', 24);
    spawnFloatingText(
      enemy.gx + centerOffset,
      enemy.gy - 0.35,
      isNewFinaleUnlock ? 'DELVE CLEARED + RECRUITED!' : 'DELVE CLEARED!',
      '#fde047',
    );
    triggerShake(12, 0.4);
    gameAudio.playChiptuneExplosion();
    pushLog(
      `${finaleSp.rarityCategory === 'Legend' ? 'Legendary ' : finaleSp.rarityCategory === 'Pseudo' ? 'Pseudo ' : ''}${enemy.name} defeated${isNewFinaleUnlock ? ' & recruited to Kennel' : ' (logged in PNGDex)'}! ${sim.targetDepth}F Delve Cleared (+${scoreGain + clearBonusCe} CE)!`,
    );
    setGameStatus('VICTORY');
    return true;
  }

  const spawnNewFollowerOnFloor = (newAlly: PartyMonster) => {
    const occupied = new Set<string>([`${sim.player.gx},${sim.player.gy}`]);
    sim.party.forEach((m, idx) => {
      if (idx !== sim.activeIndex && m.hp > 0) {
        occupied.add(`${m.gx},${m.gy}`);
      }
    });
    if (sim.map.stairs) {
      occupied.add(`${sim.map.stairs.gx},${sim.map.stairs.gy}`);
    }
    const enemyTileFree =
      enemy.gx >= 0 &&
      enemy.gx < sim.map.cols &&
      enemy.gy >= 0 &&
      enemy.gy < sim.map.rows &&
      sim.map.tiles[enemy.gy]?.[enemy.gx] === 1 &&
      !occupied.has(`${enemy.gx},${enemy.gy}`) &&
      !sim.enemies.some(
        (other) =>
          other.hp > 0 && isTileOccupiedByEnemy(other, enemy.gx, enemy.gy),
      );
    const spot = enemyTileFree
      ? {gx: enemy.gx, gy: enemy.gy}
      : findNearestOpenTileForAlly(
          sim.map,
          sim.enemies,
          occupied,
          sim.player.gx,
          sim.player.gy,
          3,
        ) ?? {gx: sim.player.gx, gy: sim.player.gy};
    newAlly.gx = spot.gx;
    newAlly.gy = spot.gy;
    newAlly.vx = spot.gx;
    newAlly.vy = spot.gy;
    newAlly.facing = enemy.facing;
    syncMonsterAnimPosition(newAlly.anim, spot.gx, spot.gy);
    const newAllyIdx = sim.party.length;
    sim.party.push(newAlly);
    updatePartyVisibility(sim, {
      name: newAlly.name,
      gx: newAlly.gx,
      gy: newAlly.gy,
    });
    spawnBurst(spot.gx, spot.gy, '#34d399', 20);
    spawnBurst(spot.gx, spot.gy, '#22d3ee', 14);
    spawnBurst(spot.gx, spot.gy, '#facc15', 10);
    if (!isDelveVictoryBoss && canTriggerBranchEvolution(newAlly)) {
      const slotBadge = getPartyMemberSlotBadge(
        newAlly,
        newAllyIdx,
        sim.activeIndex,
      );
      queueBranchEvolutions([
        {
          partyUid: newAlly.uid,
          partyIndex: newAllyIdx,
          newLevel: newAlly.level,
          memberName: newAlly.name,
          slotBadge,
        },
      ]);
    }
  };

  if (enemy.isMiniBoss) {
    const centerOffset = ((enemy.size || 1) - 1) * 0.5;
    const arenaCenter = sim.map.arenaCenter ?? {
      gx: Math.floor(sim.map.cols / 2),
      gy: Math.floor(sim.map.rows / 2),
    };
    const stairCandidates = [
      arenaCenter,
      {gx: arenaCenter.gx, gy: arenaCenter.gy - 1},
      {gx: arenaCenter.gx, gy: arenaCenter.gy + 1},
      {gx: arenaCenter.gx - 1, gy: arenaCenter.gy},
      {gx: arenaCenter.gx + 1, gy: arenaCenter.gy},
    ];
    let stairPos = arenaCenter;
    for (const cand of stairCandidates) {
      if (
        cand.gx > 0 &&
        cand.gx < sim.map.cols - 1 &&
        cand.gy > 0 &&
        cand.gy < sim.map.rows - 1 &&
        sim.map.tiles[cand.gy]?.[cand.gx] !== 0 &&
        !(cand.gx === sim.player.gx && cand.gy === sim.player.gy)
      ) {
        stairPos = cand;
        break;
      }
    }
    sim.map.tiles[stairPos.gy][stairPos.gx] = 2;
    sim.map.stairs = {gx: stairPos.gx, gy: stairPos.gy};
    sim.mapTerrainVersion += 1;
    onStairsUnlocked();

    const chestSpotCandidates = [
      {gx: stairPos.gx + 1, gy: stairPos.gy},
      {gx: stairPos.gx - 1, gy: stairPos.gy},
      {gx: stairPos.gx, gy: stairPos.gy + 1},
      {gx: stairPos.gx, gy: stairPos.gy - 1},
    ];
    const chestSpot =
      chestSpotCandidates.find(
        (c) =>
          c.gx > 0 &&
          c.gx < sim.map.cols - 1 &&
          c.gy > 0 &&
          c.gy < sim.map.rows - 1 &&
          sim.map.tiles[c.gy]?.[c.gx] === 1 &&
          !(c.gx === sim.player.gx && c.gy === sim.player.gy),
      ) ?? {gx: stairPos.gx, gy: Math.min(sim.map.rows - 2, stairPos.gy + 1)};
    const bossChestTier: ChestTier =
      sim.floor <= FLOOR_MINIBOSS_1
        ? 'MINI_BOSS_1'
        : sim.floor <= FLOOR_MINIBOSS_2
          ? 'MINI_BOSS_2'
          : sim.floor <= FLOOR_MINIBOSS_3
            ? 'MINI_BOSS_3'
            : 'MINI_BOSS_4';
    sim.chests.push({
      uid: `boss_chest_f${sim.floor}_${Date.now()}`,
      gx: chestSpot.gx,
      gy: chestSpot.gy,
      opened: false,
      tier: bossChestTier,
      bobOffset: 0,
    });
    spawnBurst(chestSpot.gx, chestSpot.gy, '#facc15', 24);
    spawnFloatingText(
      chestSpot.gx,
      chestSpot.gy - 0.45,
      bossChestTier === 'MINI_BOSS_1' ? 'RARE+ CHEST!' : 'BOSS CHEST!',
      '#fde047',
    );

    spawnBurst(enemy.gx + centerOffset, enemy.gy + centerOffset, '#facc15', 30);
    spawnBurst(enemy.gx + centerOffset, enemy.gy + centerOffset, '#fb7185', 22);
    spawnBurst(stairPos.gx, stairPos.gy, '#22d3ee', 26);
    spawnBurst(stairPos.gx, stairPos.gy, '#facc15', 16);
    spawnFloatingText(
      enemy.gx + centerOffset,
      enemy.gy,
      `+${scoreGain} CE`,
      '#facc15',
    );
    spawnFloatingText(
      stairPos.gx,
      stairPos.gy - 0.35,
      `STAIRS TO FL ${sim.floor + 1}!`,
      '#22d3ee',
    );

    const revivedNames: string[] = [];
    const occupiedForRevive = new Set<string>([
      `${sim.player.gx},${sim.player.gy}`,
      `${stairPos.gx},${stairPos.gy}`,
    ]);
    sim.party.forEach((m, idx) => {
      if (idx !== sim.activeIndex && m.hp > 0) {
        occupiedForRevive.add(`${m.gx},${m.gy}`);
      }
    });
    sim.party.forEach((member, idx) => {
      if (member.hp > 0) return;
      const reviveHp = Math.max(3, Math.round(member.maxHp * 0.25));
      member.hp = reviveHp;
      member.statuses = [];
      if (idx !== sim.activeIndex) {
        const spot = findNearestOpenTileForAlly(
          sim.map,
          sim.enemies,
          occupiedForRevive,
          sim.player.gx,
          sim.player.gy,
          3,
        ) ?? {gx: sim.player.gx, gy: sim.player.gy};
        occupiedForRevive.add(`${spot.gx},${spot.gy}`);
        member.gx = spot.gx;
        member.gy = spot.gy;
        member.vx = spot.gx;
        member.vy = spot.gy;
        member.facing = sim.player.facing;
        syncMonsterAnimPosition(member.anim, spot.gx, spot.gy);
        spawnBurst(spot.gx, spot.gy, '#34d399', 18);
        spawnFloatingText(
          spot.gx,
          spot.gy - 0.2,
          `REVIVED +${reviveHp}!`,
          '#34d399',
        );
      }
      revivedNames.push(member.name);
    });
    if (revivedNames.length > 0) {
      updatePartyVisibility(sim);
    }

    const bossSp = getSpecies(enemy.speciesId);
    recordDiscoveredBossInDex(enemy.speciesId);
    const miniBossRecruitChance = isUntameableSpecies(enemy.speciesId)
      ? 0
      : getMiniBossRecruitChancePct(
          enemy.speciesId,
          bonuses.recruitBonusPct,
          0,
        );
    const bossRecruitRolled =
      miniBossRecruitChance > 0 && Math.random() * 100 < miniBossRecruitChance;

    let isNewKennelUnlock = false;
    let bossJoinedDirectly = false;
    let bossOfferedRecruit = false;

    if (bossRecruitRolled) {
      isNewKennelUnlock = unlockSpeciesInTown(enemy.speciesId);
      const leaderLevel = sim.party[sim.activeIndex]?.level ?? 1;
      const recruitLevel = Math.max(enemy.level, Math.max(1, leaderLevel - 1));
      const candidate = createPartyMonster(
        enemy.speciesId,
        recruitLevel,
        bonuses.statMult,
        undefined,
        getCustomMoveSlotsForSpecies(
          townSave,
          enemy.speciesId,
          bonuses.maxMoveUpgrades,
        ),
        bonuses.dojoLevel,
        relicMults,
        sim.extraUnlockedMoveIds,
      );

      if (sim.party.length < getConfig('maxPartySize')) {
        if (!sim.party.some((m) => m.speciesId === enemy.speciesId)) {
          spawnNewFollowerOnFloor(candidate);
          bossJoinedDirectly = true;
        }
      } else {
        const declineBonusCe = Math.max(5, Math.round(scoreGain * 0.5));
        queueRecruitOffer({
          id: `recruit_boss_${enemy.uid}_${Date.now()}`,
          candidate,
          defeatedGx: enemy.gx,
          defeatedGy: enemy.gy,
          defeatedFacing: enemy.facing,
          isNewKennelUnlock,
          declineBonusCe,
        });
        bossOfferedRecruit = true;
      }

      if (isNewKennelUnlock) {
        spawnBurst(
          enemy.gx + centerOffset,
          enemy.gy + centerOffset,
          bossSp.rarityCategory === 'Legend'
            ? '#facc15'
            : bossSp.rarityCategory === 'Pseudo'
              ? '#a78bfa'
              : '#34d399',
          28,
        );
        spawnFloatingText(
          enemy.gx + centerOffset,
          enemy.gy - 0.5,
          bossSp.rarityCategory === 'Legend'
            ? 'LEGENDARY RECRUITED!'
            : bossSp.rarityCategory === 'Pseudo'
              ? 'PSEUDO ELITE RECRUITED!'
              : bossJoinedDirectly
                ? `${enemy.name.toUpperCase()} JOINED!`
                : 'MINI-BOSS RECRUITED!',
          bossSp.rarityCategory === 'Legend' ? '#fde047' : '#34d399',
        );
      } else if (bossJoinedDirectly) {
        spawnFloatingText(
          candidate.gx,
          candidate.gy - 0.25,
          `${enemy.name.toUpperCase()} JOINED!`,
          '#22d3ee',
        );
      } else if (bossOfferedRecruit) {
        spawnFloatingText(
          enemy.gx + centerOffset,
          enemy.gy - 0.5,
          `RECRUIT ${enemy.name.toUpperCase()}?`,
          '#34d399',
        );
      }
    } else {
      spawnFloatingText(
        enemy.gx + centerOffset,
        enemy.gy - 0.5,
        'BOSS LOGGED IN DEX!',
        '#38bdf8',
      );
    }

    triggerShake(10, 0.35);
    gameAudio.playChiptuneExplosion();
    gameAudio.playVictoryFanfare();
    pushLog(
      bossRecruitRolled
        ? bossSp.rarityCategory === 'Legend'
          ? `Legendary ${enemy.name} defeated & recruited${bossJoinedDirectly ? ' — joined squad!' : '!'} Stairs unlocked (+${scoreGain} CE)`
          : bossSp.rarityCategory === 'Pseudo'
            ? `Pseudo Elite ${enemy.name} defeated & recruited${bossJoinedDirectly ? ' — joined squad!' : '!'} Stairs unlocked (+${scoreGain} CE)`
            : bossJoinedDirectly
              ? `Mini-Boss ${enemy.name} defeated & joined your squad! Stairs unlocked (+${scoreGain} CE)`
              : `Mini-Boss ${enemy.name} defeated & offered recruitment! Stairs unlocked (+${scoreGain} CE)`
        : revivedNames.length > 0
          ? `${enemy.name} defeated (logged in PNGDex; resisted ${miniBossRecruitChance}% recruit)! ${revivedNames.join(' & ')} revived! (+${scoreGain} CE)`
          : `${enemy.name} defeated & logged in PNGDex (resisted ${miniBossRecruitChance}% recruit)! Boss Chest & Stairs unlocked (+${scoreGain} CE)`,
    );
    persistActiveDelveNow(false);
    return false;
  }

  // Wild monster recruitment roll
  const recruitChance = isUntameableSpecies(enemy.speciesId)
    ? 0
    : getRecruitChancePct(enemy.speciesId, bonuses.recruitBonusPct, 0);
  const rolled = recruitChance > 0 && Math.random() * 100 < recruitChance;

  if (rolled) {
    const isNewKennelUnlock = unlockSpeciesInTown(enemy.speciesId);
    const leaderLevel = sim.party[sim.activeIndex]?.level ?? 1;
    const recruitLevel = Math.max(enemy.level, Math.max(1, leaderLevel - 1));
    const candidate = createPartyMonster(
      enemy.speciesId,
      recruitLevel,
      bonuses.statMult,
      undefined,
      getCustomMoveSlotsForSpecies(
        townSave,
        enemy.speciesId,
        bonuses.maxMoveUpgrades,
      ),
      bonuses.dojoLevel,
      relicMults,
      sim.extraUnlockedMoveIds,
    );

    const enemyLogName = formatEnemyLogName(enemy);
    if (sim.party.length < getConfig('maxPartySize')) {
      if (!sim.party.some((m) => m.speciesId === enemy.speciesId)) {
        spawnNewFollowerOnFloor(candidate);
        spawnFloatingText(
          candidate.gx,
          candidate.gy - 0.15,
          isNewKennelUnlock
            ? `UNLOCKED ${enemy.name.toUpperCase()}!`
            : `${enemy.name.toUpperCase()} JOINED!`,
          isNewKennelUnlock ? '#34d399' : '#22d3ee',
        );
        pushLog(
          isNewKennelUnlock
            ? `Unlocked ${enemyLogName} (Lv.${recruitLevel}) & joined your squad!`
            : `${enemyLogName} (Lv.${recruitLevel}) joined your squad on the floor!`,
        );
        if (isNewKennelUnlock) {
          gameAudio.playLevelUpStinger();
        } else {
          gameAudio.playConfirmSelect();
        }
      } else {
        const bonusCe = Math.max(2, Math.round(scoreGain * 0.5));
        sim.stats.echoesCollected += bonusCe;
        addScore(bonusCe);
        spawnBurst(enemy.gx, enemy.gy, '#facc15', 16);
        spawnFloatingText(
          enemy.gx,
          enemy.gy,
          `+${scoreGain + bonusCe} CE`,
          '#facc15',
        );
        pushLog(`${enemyLogName} already in party! (+${bonusCe} CE)`);
        gameAudio.playCoinPickup();
      }
    } else {
      const declineBonusCe = Math.max(3, Math.round(scoreGain * 0.5));
      spawnBurst(enemy.gx, enemy.gy, '#34d399', 18);
      spawnBurst(enemy.gx, enemy.gy, '#22d3ee', 12);
      spawnFloatingText(
        enemy.gx,
        enemy.gy,
        isNewKennelUnlock
          ? 'NEW UNLOCK! RECRUIT?'
          : `RECRUIT ${enemy.name.toUpperCase()}?`,
        '#34d399',
      );
      pushLog(
        isNewKennelUnlock
          ? `Unlocked ${enemyLogName} in Kennel! Party full — choose who to replace.`
          : `${enemyLogName} (Lv.${recruitLevel}) wants to join! Party full — choose who to replace.`,
      );
      gameAudio.playLevelUpStinger();
      queueRecruitOffer({
        id: `recruit_${enemy.uid}_${Date.now()}`,
        candidate,
        defeatedGx: enemy.gx,
        defeatedGy: enemy.gy,
        defeatedFacing: enemy.facing,
        isNewKennelUnlock,
        declineBonusCe,
      });
    }
  } else {
    spawnBurst(enemy.gx, enemy.gy, LINE_VISUALS[enemy.lineType].color, 16);
    spawnFloatingText(enemy.gx, enemy.gy, `+${scoreGain} CE`, '#facc15');
    pushLog(`Defeated ${formatEnemyLogName(enemy)}! +${scoreGain} CE.`);
    gameAudio.playChiptuneExplosion();
  }

  return false;
}

// ============================================================================
// STATUS EFFECTS & MOVE EXECUTION
// ============================================================================

export function applySingleMoveEffect(
  ctx: CombatContext,
  caster: CombatEntityLike,
  recipient: CombatEntityLike,
  rx: number,
  ry: number,
  eff: MoveEffectSpec,
  healingBonusPct: number,
  statusMagnitudeBonus: number,
  durationDelta: number,
  masteryMult: number,
  stunBonusPct: number,
  doubleRandomDebuff: boolean,
  isFirstEffect: boolean,
): string[] {
  const {sim, spawnBurst, spawnFloatingText, pushLog} = ctx;
  const notes: string[] = [];
  const effCaster = getEffectiveCombatStats(caster);
  const effRecip = getEffectiveCombatStats(recipient);
  const isPlayerCaster = !caster.isEnemy;
  const isPlayerRecipient = !recipient.isEnemy;
  const healRelicMult = isPlayerRecipient ? getRunHealMultiplier(sim) : 1;
  const c10Stacks = isPlayerCaster ? getItemStack(sim.runItems, 'C10') : 0;
  const c11Stacks =
    isPlayerRecipient && caster !== recipient
      ? getItemStack(sim.runItems, 'C11')
      : 0;

  const isIncomingNegative =
    eff.kind === 'random_debuff' ||
    eff.kind === 'stun_chance' ||
    (eff.kind !== 'heal_pct' &&
      eff.kind !== 'heal_stat' &&
      eff.kind !== 'restore_last_damage' &&
      eff.kind !== 'cleanse' &&
      eff.kind !== 'cleanse_all' &&
      isNegativeStatus(eff.kind));
  if (
    c11Stacks > 0 &&
    isIncomingNegative &&
    Math.random() * 100 < Math.min(70, c11Stacks * 10)
  ) {
    spawnBurst(rx, ry, '#38bdf8', 12);
    spawnFloatingText(rx, ry - 0.25, 'DEFENSE SCRIPT!', '#38bdf8');
    pushLog('DEFENSE SCRIPT BLOCKED DEBUFF!');
    notes.push('BLOCKED');
    return notes;
  }

  const safeMasteryMult =
    Number.isFinite(masteryMult) && masteryMult > 0 ? masteryMult : 1;
  const safeHealRelicMult =
    Number.isFinite(healRelicMult) && healRelicMult > 0 ? healRelicMult : 1;
  const safeHealBonus = Number.isFinite(healingBonusPct) ? healingBonusPct : 0;
  const safeStatMagBonus = Number.isFinite(statusMagnitudeBonus)
    ? statusMagnitudeBonus
    : 0;
  const baseVal =
    typeof eff.value === 'number' && Number.isFinite(eff.value) ? eff.value : 0;
  const isHealLike =
    eff.kind === 'heal_pct' ||
    eff.kind === 'heal_stat' ||
    eff.kind === 'restore_last_damage' ||
    eff.kind === 'hp_regen';
  const isSecondEffectScalable =
    eff.kind === 'spatk_boost' ||
    eff.kind === 'spdef_boost' ||
    eff.kind === 'spd_boost' ||
    eff.kind === 'def_down' ||
    eff.kind === 'wil_down' ||
    eff.kind === 'atk_down';
  let val =
    eff.kind === 'trap'
      ? baseVal
      : isFirstEffect
        ? baseVal +
          (isHealLike
            ? safeHealBonus + (eff.kind === 'hp_regen' ? safeStatMagBonus : 0)
            : safeStatMagBonus)
        : baseVal + (isSecondEffectScalable ? safeStatMagBonus : 0);
  if (!Number.isFinite(val)) val = baseVal;
  if (eff.kind === 'hp_regen' && isPlayerRecipient) {
    val = Math.round(Math.max(5, val) * safeHealRelicMult * 10) / 10;
  }
  const isDot =
    eff.kind === 'burn' || eff.kind === 'poison' || eff.kind === 'corruption';
  if (isDot && caster.isEnemy && !recipient.isEnemy) {
    val = Math.min(
      eff.kind === 'burn' ? 4 : 5,
      val || (eff.kind === 'burn' ? 4 : 5),
    );
  }
  const c10PotencyMult =
    c10Stacks > 0 && caster !== recipient && isIncomingNegative
      ? 1 + c10Stacks * 0.15
      : 1;
  const c10ProcBonus =
    c10Stacks > 0 && caster !== recipient && isIncomingNegative
      ? c10Stacks * 10
      : 0;
  const c10BonusDur =
    c10Stacks > 0 &&
    caster !== recipient &&
    isIncomingNegative &&
    Math.random() * 100 < Math.min(100, c10Stacks * 15)
      ? 1
      : 0;
  if (c10PotencyMult > 1) {
    val = Math.round(val * c10PotencyMult * 10) / 10;
  }
  const dur = Math.max(
    1,
    (eff.duration ?? 1) +
      durationDelta +
      c10BonusDur +
      (isDot ? effCaster.dotDurationBonus : 0),
  );
  const skipFirstTick = Boolean(caster.isEnemy);

  if (eff.kind === 'heal_pct') {
    const safePct = Number.isFinite(val) && val > 0 ? val : 35;
    const healAmt = Math.max(
      3,
      Math.round(
        ((recipient.maxHp * safePct) / 100) *
          safeMasteryMult *
          safeHealRelicMult,
      ),
    );
    const gained = applyHeal(recipient, healAmt);
    spawnBurst(rx, ry, '#34d399', 12);
    spawnFloatingText(
      rx,
      ry,
      gained > 0 ? `+${gained} HP` : 'MAX HP',
      '#34d399',
    );
    notes.push(gained > 0 ? `+${gained} HP` : 'MAX HP');
    return notes;
  }

  if (eff.kind === 'heal_stat') {
    const rawStat =
      eff.stat === 'DEF'
        ? effCaster.def
        : eff.stat === 'INT'
          ? effCaster.int
          : effCaster.str;
    const statVal = Number.isFinite(rawStat) && rawStat > 0 ? rawStat : 50;
    const safePct = Number.isFinite(val) && val > 0 ? val : 50;
    const statRatioScale = eff.stat === 'DEF' ? 1.4 : 1.1;
    const rawHeal = Math.round(
      statVal *
        (safePct / 100) *
        statRatioScale *
        safeMasteryMult *
        safeHealRelicMult,
    );
    const healCap = Math.min(0.95, 0.65 + safeHealBonus / 150);
    const maxCapHeal = Math.max(10, Math.round(recipient.maxHp * healCap));
    const healAmt = Math.min(
      maxCapHeal,
      Math.max(8, Number.isFinite(rawHeal) ? rawHeal : 8),
    );
    const gained = applyHeal(recipient, healAmt);
    spawnBurst(rx, ry, '#34d399', 12);
    spawnFloatingText(
      rx,
      ry,
      gained > 0 ? `+${gained} HP` : 'MAX HP',
      '#34d399',
    );
    notes.push(gained > 0 ? `+${gained} HP` : 'MAX HP');
    return notes;
  }

  if (eff.kind === 'restore_last_damage') {
    const safePct = Number.isFinite(val) && val > 0 ? val : 75;
    const lastTaken = Number.isFinite(recipient.lastDamageTaken)
      ? Math.max(0, recipient.lastDamageTaken)
      : 0;
    const floorHeal = Math.max(
      3,
      Math.round(
        recipient.maxHp * (0.22 + safeHealBonus / 200) * safeHealRelicMult,
      ),
    );
    const calcRestored = Math.round(
      lastTaken * (safePct / 100) * safeMasteryMult * safeHealRelicMult,
    );
    const restored = Math.max(
      floorHeal,
      Number.isFinite(calcRestored) ? calcRestored : floorHeal,
    );
    const gained = applyHeal(recipient, restored);
    spawnBurst(rx, ry, '#38bdf8', 12);
    spawnFloatingText(
      rx,
      ry,
      gained > 0 ? `+${gained} HP` : 'MAX HP',
      '#34d399',
    );
    notes.push(gained > 0 ? `+${gained} HP` : 'MAX HP');
    return notes;
  }

  if (eff.kind === 'cleanse' || eff.kind === 'cleanse_all') {
    const removed = cleanseDebuffs(
      recipient,
      eff.kind === 'cleanse_all' ? 'all' : Math.max(1, val || 1),
    );
    if (removed > 0) {
      spawnBurst(rx, ry, '#2dd4bf', 10);
      spawnFloatingText(rx, ry - 0.25, 'CLEANSED!', '#2dd4bf');
      notes.push(`Cleansed ${removed}`);
    }
    return notes;
  }

  if (eff.kind === 'absorb_shield') {
    const strengthen = recipient.statuses.reduce(
      (acc, st) =>
        st.kind === 'shield_strengthen' && st.turns > 0
          ? Math.max(acc, st.value)
          : acc,
      0,
    );
    const baseStat =
      eff.stat === 'DEF'
        ? effCaster.def
        : eff.stat === 'STR'
          ? effCaster.str
          : effCaster.int;
    const rawShield = Math.round(
      baseStat * (val / 100) * 1.25 * masteryMult * (1 + strengthen / 100),
    );
    const shieldCap = Math.max(
      4,
      Math.round(recipient.maxHp * (recipient.isEnemy ? 0.45 : 0.6)),
    );
    const shieldVal = Math.min(shieldCap, Math.max(4, rawShield));
    recipient.shieldHp = Math.max(recipient.shieldHp, shieldVal);
    recipient.shieldMaxHp = Math.max(recipient.shieldMaxHp, shieldVal);
    applyStatusToEntity(recipient, {
      kind: 'absorb_shield',
      value: shieldVal,
      turns: dur,
      skipFirstTick,
    });
    spawnBurst(rx, ry, '#22d3ee', 12);
    spawnFloatingText(rx, ry - 0.2, `SHIELD +${shieldVal}`, '#22d3ee');
    notes.push(`Shield ${shieldVal}`);
    return notes;
  }

  const intWilFactor =
    caster !== recipient
      ? clamp(Math.sqrt((effCaster.int + 60) / (effRecip.wil + 60)), 0.7, 1.4)
      : 1;

  if (eff.kind === 'random_debuff') {
    const count = doubleRandomDebuff ? 2 : Math.max(1, baseVal || 1);
    const pickedKinds = new Set<StatusEffectKind>();
    for (let i = 0; i < count; i++) {
      const spec = pickRandomDebuffSpec(dur, pickedKinds);
      pickedKinds.add(spec.kind);
      spec.skipFirstTick = skipFirstTick;
      if (
        spec.kind === 'burn' ||
        spec.kind === 'poison' ||
        spec.kind === 'corruption'
      ) {
        if (caster.isEnemy && !recipient.isEnemy) {
          spec.value = spec.kind === 'burn' ? 4 : 5;
        } else {
          spec.value = Math.round(spec.value * c10PotencyMult * 10) / 10;
        }
        spec.sourceInt = effCaster.int;
      } else {
        spec.value = clamp(
          Math.round(spec.value * c10PotencyMult * intWilFactor),
          10,
          65,
        );
      }
      const res = applyStatusToEntity(recipient, spec);
      if (res.applied) {
        const pill = getStatusPillInfo(spec);
        spawnFloatingText(rx, ry - 0.2 - i * 0.25, `${pill.tag}!`, pill.dotColor);
        notes.push(pill.tag);
      } else if (res.resisted) {
        spawnFloatingText(rx, ry - 0.2, 'RESIST!', '#94a3b8');
      }
    }
    return notes;
  }

  if (eff.kind === 'stun_chance') {
    const spdDiff = effCaster.spd - effRecip.spd;
    const chance = clamp(
      (baseVal || 45) + stunBonusPct + c10ProcBonus + spdDiff * 0.3,
      20,
      92,
    );
    if (Math.random() * 100 < chance) {
      const res = applyStatusToEntity(recipient, {
        kind: 'stun',
        value: 1,
        turns: Math.min(2, dur),
        skipFirstTick,
      });
      if (res.applied) {
        spawnBurst(rx, ry, '#facc15', 10);
        spawnFloatingText(rx, ry - 0.25, 'STUNNED!', '#facc15');
        notes.push('STUN');
      } else if (res.resisted) {
        spawnFloatingText(rx, ry - 0.25, 'IMMUNE!', '#94a3b8');
      }
    }
    return notes;
  }

  if (eff.kind === 'random_stat_down') {
    const subStat = pickRandomStatKey();
    const spec: ActiveStatus = {
      kind: 'random_stat_down',
      value: val || 10,
      turns: dur,
      subStat,
      skipFirstTick,
    };
    const res = applyStatusToEntity(recipient, spec);
    if (res.applied) {
      spawnFloatingText(rx, ry - 0.2, `-${subStat}`, '#fb7185');
      notes.push(`-${subStat}`);
    }
    return notes;
  }

  const isDebuffScaledByIntWil =
    caster !== recipient &&
    (eff.kind === 'slow' ||
      eff.kind === 'def_down' ||
      eff.kind === 'wil_down' ||
      eff.kind === 'atk_down' ||
      eff.kind === 'phase_debuff' ||
      eff.kind === 'all_damage_reduction' ||
      eff.kind === 'confuse');
  const scaledVal = isDebuffScaledByIntWil
    ? clamp(Math.round(val * intWilFactor), 10, 65)
    : Math.round(val * 10) / 10;
  const statusSpec: ActiveStatus = {
    kind: eff.kind,
    value: scaledVal,
    turns: dur,
    resistsTypes: eff.resistsTypes,
    sourceInt: isDot ? effCaster.int : undefined,
    skipFirstTick,
  };
  const res = applyStatusToEntity(recipient, statusSpec);
  if (res.applied) {
    if (eff.kind === 'hp_boost') {
      const safePct = Number.isFinite(val) && val > 0 ? val : 35;
      const healAmt = Math.max(
        2,
        Math.round(
          ((recipient.maxHp * safePct) / 100) * 0.45 * safeHealRelicMult,
        ),
      );
      const gained = applyHeal(recipient, healAmt);
      const rawVitalityShield = Math.max(
        4,
        Math.round(((recipient.maxHp * safePct) / 100) * 0.65),
      );
      const shieldCap = Math.max(4, Math.round(recipient.maxHp * 0.55));
      const shieldVal = Math.min(shieldCap, rawVitalityShield);
      recipient.shieldHp = Math.max(recipient.shieldHp, shieldVal);
      recipient.shieldMaxHp = Math.max(recipient.shieldMaxHp, shieldVal);
      applyStatusToEntity(recipient, {
        kind: 'absorb_shield',
        value: shieldVal,
        turns: dur,
        skipFirstTick,
      });
      spawnBurst(rx, ry, '#34d399', 10);
      spawnFloatingText(
        rx,
        ry - 0.2,
        gained > 0 ? `+${gained} HP +${shieldVal}S` : `VITAL +${shieldVal}S`,
        '#34d399',
      );
      notes.push(
        gained > 0 ? `+${gained} HP / +${shieldVal} SHD` : `+${shieldVal} SHD`,
      );
    } else {
      const pill = getStatusPillInfo(statusSpec);
      spawnBurst(rx, ry, pill.dotColor, 8);
      spawnFloatingText(rx, ry - 0.22, `${pill.tag}!`, pill.dotColor);
      notes.push(pill.tag);
    }
  } else if (res.resisted) {
    spawnFloatingText(rx, ry - 0.2, 'RESIST!', '#94a3b8');
  }

  return notes;
}

export function executeMoveSlot(
  ctx: CombatContext,
  params: {
    actor: PartyMonster | WildMonster;
    actorName: string;
    isPlayerTeam: boolean;
    actorGx: number;
    actorGy: number;
    slot: EquippedMoveSlot | null;
    primaryEnemy?: WildMonster;
    primaryPartyTarget?: {
      index: number;
      member: PartyMonster;
      gx: number;
      gy: number;
      isLeader: boolean;
    };
    isLeaderActor?: boolean;
  },
): {endedGame: boolean; vfxArchetype: AttackVfxArchetype; waitMs: number} {
  const {
    sim,
    bonuses,
    spawnBurst,
    spawnFloatingText,
    triggerShake,
    pushLog,
  } = ctx;
  const {
    actor,
    actorName,
    isPlayerTeam,
    actorGx,
    actorGy,
    slot,
    primaryEnemy,
    primaryPartyTarget,
    isLeaderActor,
  } = params;

  const actorSide: 'player' | 'ally' | 'enemy' = isPlayerTeam
    ? isLeaderActor
      ? 'player'
      : 'ally'
    : 'enemy';

  const move: MoveDefinition = slot
    ? getMove(slot.moveId)
    : NEUTRAL_BASIC_STRIKE;
  const mods = computeStackedMoveModifiers(
    move,
    actor.moveUpgrades,
    slot?.upgradeId,
  );
  const affixFx = computeSkillAffixEffects(move, slot?.affixes);
  const totalCombinedRanks = getCombinedSkillRank(
    move,
    actor.moveUpgrades,
    slot?.affixes,
  );
  const masteryMult = isPlayerTeam ? 1 + bonuses.moveMasteryBonus : 1;
  const effActor = getEffectiveCombatStats(actor);
  const tileSize = getConfig('tileSize');
  const actorPrimaryElement =
    actor.types[0] ?? getSpecies(actor.speciesId).types[0];
  const resolvedOffenseVfxType: MoveElementType =
    isNeutralBasicStrike(move) || move.type === 'NEUTRAL'
      ? actorPrimaryElement
      : move.type;
  const moveColor =
    ALL_ELEMENT_COLORS[resolvedOffenseVfxType] ??
    ALL_ELEMENT_COLORS[move.type] ??
    '#22d3ee';

  const resolvedTargetMode = mods.targetsOverride ?? move.targets;
  const combinedEffects: MoveEffectSpec[] = [
    ...move.effects,
    ...mods.extraEffects,
  ];

  // 1. SUPPORT / PROTECTIVE / BUFF / RESTORATIVE MOVES
  if (!isMoveOffensive(move)) {
    const actorWasAlive = actor.hp > 0;
    const isHeal = isHealMove(move);
    const recipients: Array<{
      entity: CombatEntityLike;
      gx: number;
      gy: number;
      name: string;
    }> = [];

    if (
      isPlayerTeam &&
      (resolvedTargetMode === 'self_and_ally' ||
        resolvedTargetMode === 'all_allies')
    ) {
      sim.party.forEach((m, idx) => {
        if (m.hp <= 0) return;
        const isL = idx === sim.activeIndex;
        recipients.push({
          entity: m,
          gx: isL ? sim.player.gx : m.gx,
          gy: isL ? sim.player.gy : m.gy,
          name: m.name,
        });
      });
    } else {
      recipients.push({
        entity: actor,
        gx: actorGx,
        gy: actorGy,
        name: actorName,
      });
    }

    const summaryNotes: string[] = [];
    const supportArchetype: AttackVfxArchetype = isHeal
      ? 'heal'
      : 'buff_shield';
    let primaryHealAmount = 0;

    recipients.forEach((rec, recIdx) => {
      const recWasAlive = rec.entity.hp > 0;
      const hpBefore = rec.entity.hp;
      const lowHpBonus =
        isHeal && hpBefore < rec.entity.maxHp * 0.5
          ? affixFx.lowHpBonusHealFrac
          : 0;
      const effectiveSupportMastery = isHeal
        ? masteryMult * (affixFx.healPowerMult + lowHpBonus)
        : masteryMult * affixFx.buffPowerMult;
      const effectiveDurDelta =
        mods.durationDelta + (isHeal ? 0 : affixFx.buffDurationBonus);
      const buffValBonusPct = isHeal
        ? 0
        : Math.round((affixFx.buffPowerMult - 1) * 100);

      spawnAttackVfx(
        sim.attackVfx,
        {
          type: move.type,
          archetype: supportArchetype,
          move,
          fromGx: actorGx,
          fromGy: actorGy,
          toGx: rec.gx,
          toGy: rec.gy,
          targetSize: !isPlayerTeam ? (actor as WildMonster).size || 1 : 1,
        },
        tileSize,
      );

      combinedEffects.forEach((eff, effIdx) => {
        if (
          mods.removeSelfDebuff &&
          eff.target === 'self' &&
          (eff.kind === 'def_down' || eff.kind === 'random_stat_down')
        ) {
          return;
        }
        const notes = applySingleMoveEffect(
          ctx,
          actor,
          rec.entity,
          rec.gx,
          rec.gy,
          eff,
          mods.healingBonusPct,
          mods.statusMagnitudeBonus + buffValBonusPct,
          effectiveDurDelta,
          effectiveSupportMastery,
          mods.stunBonusPct,
          mods.doubleRandomDebuff,
          effIdx === 0,
        );
        if (recIdx === 0) summaryNotes.push(...notes);
      });

      const healedDelta = Math.max(0, rec.entity.hp - hpBefore);
      if (recIdx === 0) primaryHealAmount = healedDelta;

      if (isHeal && recWasAlive) {
        if (affixFx.overhealWardFrac > 0) {
          const wardAmt = Math.max(
            3,
            Math.round(rec.entity.maxHp * affixFx.overhealWardFrac),
          );
          rec.entity.shieldHp = Math.max(rec.entity.shieldHp, wardAmt);
          rec.entity.shieldMaxHp = Math.max(rec.entity.shieldMaxHp, wardAmt);
          applyStatusToEntity(rec.entity, {
            kind: 'absorb_shield',
            value: wardAmt,
            turns: 2,
            skipFirstTick: !isPlayerTeam,
          });
          spawnFloatingText(rec.gx, rec.gy - 0.35, `WARD +${wardAmt}`, '#38bdf8');
          if (recIdx === 0) summaryNotes.push(`Ward +${wardAmt}`);
        }
        if (affixFx.regenPulsePct > 0) {
          applyStatusToEntity(rec.entity, {
            kind: 'hp_regen',
            value: affixFx.regenPulsePct,
            turns: 2,
            skipFirstTick: !isPlayerTeam,
          });
          spawnFloatingText(rec.gx, rec.gy - 0.45, 'REGEN!', '#34d399');
          if (recIdx === 0) summaryNotes.push(`Regen ${affixFx.regenPulsePct}%`);
        }
        if (affixFx.swiftRecoverySpdPct > 0) {
          applyStatusToEntity(rec.entity, {
            kind: 'spd_boost',
            value: affixFx.swiftRecoverySpdPct,
            turns: 2,
            skipFirstTick: !isPlayerTeam,
          });
          spawnFloatingText(rec.gx, rec.gy - 0.55, 'SWIFT +15%!', '#facc15');
          if (recIdx === 0) summaryNotes.push('SPD+');
        }
        if (affixFx.purifyCleanseAll) {
          const cleansedCount = cleanseDebuffs(rec.entity, 'all');
          if (cleansedCount > 0) {
            spawnBurst(rec.gx, rec.gy, '#2dd4bf', 14);
            spawnFloatingText(rec.gx, rec.gy - 0.65, 'CLEANSED!', '#eab308');
            if (recIdx === 0) summaryNotes.push(`Purified ${cleansedCount}`);
          }
        }
      }

      if (!isHeal && recWasAlive) {
        if (affixFx.thornsReflectPct > 0) {
          applyStatusToEntity(rec.entity, {
            kind: 'thorns_mesh',
            value: affixFx.thornsReflectPct,
            turns: 2 + effectiveDurDelta,
            skipFirstTick: !isPlayerTeam,
          });
          spawnFloatingText(
            rec.gx,
            rec.gy - 0.38,
            `THORNS ${affixFx.thornsReflectPct}%!`,
            '#22c55e',
          );
          if (recIdx === 0)
            summaryNotes.push(`Thorns ${affixFx.thornsReflectPct}%`);
        }
        if (affixFx.aegisPurge) {
          const purged = cleanseDebuffs(rec.entity, 1);
          rec.entity.stunImmunityTurns = Math.max(
            rec.entity.stunImmunityTurns ?? 0,
            2,
          );
          spawnBurst(rec.gx, rec.gy, '#eab308', 12);
          spawnFloatingText(
            rec.gx,
            rec.gy - 0.52,
            purged > 0 ? 'CLEANSED + IMMUNE!' : 'STUN IMMUNE!',
            '#eab308',
          );
          if (recIdx === 0) summaryNotes.push('Aegis Purge');
        }
      }

      if (recWasAlive) {
        clampUnitHp(rec.entity, 1);
      }
    });

    if (isPlayerTeam && isHeal && affixFx.allyRadianceFrac > 0) {
      const baseRefHeal = Math.max(
        Math.round(actor.maxHp * 0.28 * affixFx.healPowerMult),
        primaryHealAmount,
      );
      const radAmt = Math.max(
        2,
        Math.round(baseRefHeal * affixFx.allyRadianceFrac),
      );
      sim.party.forEach((ally, aIdx) => {
        if (ally.hp <= 0 || ally === actor) return;
        const ax = aIdx === sim.activeIndex ? sim.player.gx : ally.gx;
        const ay = aIdx === sim.activeIndex ? sim.player.gy : ally.gy;
        if (Math.max(Math.abs(ax - actorGx), Math.abs(ay - actorGy)) > 3) {
          return;
        }
        const gained = applyHeal(ally, radAmt);
        if (gained > 0) {
          spawnBurst(ax, ay, '#a855f7', 10);
          spawnFloatingText(ax, ay - 0.3, `RADIANCE +${gained}`, '#34d399');
        }
      });
    }

    if (isPlayerTeam && !isHeal && affixFx.squadLinkFrac > 0) {
      sim.party.forEach((ally, aIdx) => {
        if (ally.hp <= 0 || ally === actor) return;
        const ax = aIdx === sim.activeIndex ? sim.player.gx : ally.gx;
        const ay = aIdx === sim.activeIndex ? sim.player.gy : ally.gy;
        if (Math.max(Math.abs(ax - actorGx), Math.abs(ay - actorGy)) > 3) {
          return;
        }
        let sharedAny = false;
        for (const eff of combinedEffects) {
          if (eff.kind === 'absorb_shield') {
            const baseShield = Math.max(
              4,
              Math.round(actor.shieldMaxHp * affixFx.squadLinkFrac),
            );
            ally.shieldHp = Math.max(ally.shieldHp, baseShield);
            ally.shieldMaxHp = Math.max(ally.shieldMaxHp, baseShield);
            applyStatusToEntity(ally, {
              kind: 'absorb_shield',
              value: baseShield,
              turns: Math.max(
                1,
                (eff.duration ?? 2) +
                  mods.durationDelta +
                  affixFx.buffDurationBonus,
              ),
            });
            sharedAny = true;
          } else if (
            eff.kind !== 'heal_pct' &&
            eff.kind !== 'heal_stat' &&
            eff.kind !== 'restore_last_damage' &&
            eff.kind !== 'cleanse' &&
            eff.kind !== 'cleanse_all' &&
            eff.kind !== 'random_debuff' &&
            eff.kind !== 'stun_chance' &&
            !isNegativeStatus(eff.kind)
          ) {
            applyStatusToEntity(ally, {
              kind: eff.kind,
              value: Math.max(
                5,
                Math.round((eff.value ?? 20) * affixFx.squadLinkFrac),
              ),
              turns: Math.max(
                1,
                (eff.duration ?? 2) +
                  mods.durationDelta +
                  affixFx.buffDurationBonus,
              ),
            });
            sharedAny = true;
          }
        }
        if (sharedAny) {
          spawnBurst(ax, ay, '#a855f7', 10);
          spawnFloatingText(ax, ay - 0.35, 'SQUAD LINK!', '#c084fc');
        }
      });
    }

    if (actorWasAlive) {
      clampUnitHp(actor, 1);
    }

    if (move.category === 'restorative') {
      gameAudio.playPotionGulp();
    } else {
      gameAudio.playPowerupChime();
    }

    const moveDisplayName =
      totalCombinedRanks > 0 ? `${move.name} +${totalCombinedRanks}` : move.name;
    if (!isPlayerTeam && totalCombinedRanks > 0) {
      spawnFloatingText(
        actorGx,
        actorGy - 0.52,
        `${moveDisplayName.toUpperCase()}!`,
        '#fde047',
      );
    }
    const teamTag = recipients.length > 1 ? ' (Squad)' : '';
    const noteText =
      summaryNotes.length > 0 ? ` [${summaryNotes.join(', ')}]` : '';
    pushLog(`${actorName} used ${moveDisplayName}${teamTag}${noteText}!`);
    return {
      endedGame: false,
      vfxArchetype: supportArchetype,
      waitMs: getAttackVfxWaitMs(supportArchetype, actorSide),
    };
  }

  // 2. OFFENSIVE MOVES
  const rawBase = (move.base_power + mods.powerDelta) * affixFx.powerMult;
  const scaledPower = (rawBase / 10) * masteryMult;
  const splitMult =
    resolvedTargetMode === 'double_enemy' ? mods.splitDamageMult ?? 0.7 : 1;

  if (isPlayerTeam && primaryEnemy) {
    if (isLeaderActor) {
      sim.lastPlayerAttackedEnemyId = primaryEnemy.uid;
    }
    const hitList: WildMonster[] = [primaryEnemy];
    if (resolvedTargetMode === 'double_enemy') {
      const second = findSecondaryEnemyTarget(
        sim.map,
        sim.enemies,
        primaryEnemy.uid,
        actorGx,
        actorGy,
        affixFx.effectiveRange,
      );
      if (second) hitList.push(second);
    }

    const firstClosest = getClosestEnemyTile(primaryEnemy, actorGx, actorGy);
    const dx = firstClosest.gx - actorGx;
    const dy = firstClosest.gy - actorGy;
    if (isLeaderActor) {
      if (dx !== 0) sim.player.facing = dx > 0 ? 'right' : 'left';
      sim.player.lastDir = {
        dx: dx === 0 ? 0 : Math.sign(dx),
        dy: dy === 0 ? 0 : Math.sign(dy),
      };
      sim.player.lungeX = Math.sign(dx);
      sim.player.lungeY = Math.sign(dy);
      sim.player.lungeTimer = ATTACK_LUNGE_DURATION;
    } else {
      const ally = actor as PartyMonster;
      if (dx !== 0) ally.facing = dx > 0 ? 'right' : 'left';
      ally.lungeX = Math.sign(dx);
      ally.lungeY = Math.sign(dy);
      ally.lungeTimer = ATTACK_LUNGE_DURATION;
    }

    let primaryVfxArchetype: AttackVfxArchetype = 'melee';

    for (const target of hitList) {
      if (target.hp <= 0) continue;
      const closest = getClosestEnemyTile(target, actorGx, actorGy);
      const dist = getEnemyChebyshevDistanceToPoint(target, actorGx, actorGy);

      const effTarget = getEffectiveCombatStats(target);
      const usesInt = effActor.int > effActor.str;
      const offenseStat = Math.max(effActor.str, effActor.int);
      const rawDefenseStat = usesInt ? effTarget.wil : effTarget.def;
      const defenseStat = Math.max(
        1,
        Math.round(rawDefenseStat * (1 - affixFx.armorPierceFrac)),
      );
      let mult = getDualTypeMultiplier(move.type, target.types);

      const r7Stacks = getItemStack(sim.runItems, 'R7');
      if (r7Stacks > 0 && actor.types.length >= 2 && move.type !== 'NEUTRAL') {
        const m1 = getDualTypeMultiplier(actor.types[0], target.types);
        const m2 = getDualTypeMultiplier(actor.types[1], target.types);
        let fused = Math.max(mult, m1, m2);
        if (m1 >= 2 && m2 >= 2) {
          fused = Math.min(4, Math.max(fused, m1 * 1.25));
        } else if ((m1 >= 2 && m2 >= 1) || (m2 >= 2 && m1 >= 1)) {
          fused = Math.max(
            fused,
            Math.max(m1, m2) * (1 + (r7Stacks - 1) * 0.15),
          );
        }
        if (fused > mult) {
          mult = Math.round(fused * 100) / 100;
          spawnFloatingText(closest.gx, closest.gy - 0.55, 'CATALYST!', '#38bdf8');
        }
      }

      const l2Stacks = getItemStack(sim.runItems, 'L2');
      let defragMult = 1;
      if (l2Stacks > 0) {
        if (Math.random() < 0.5) {
          defragMult = 3.0 + (l2Stacks - 1) * 0.5;
          triggerShake(10, 0.25);
          spawnFloatingText(
            closest.gx,
            closest.gy - 0.78,
            `DEFRAG ${defragMult.toFixed(1).replace('.0', '')}x!`,
            '#facc15',
          );
        } else {
          defragMult = 0.5;
          spawnFloatingText(
            closest.gx,
            closest.gy - 0.78,
            'DEFRAG 0.5x',
            '#94a3b8',
          );
        }
      }

      const targetHasDebuff = target.statuses.some(
        (st) => st.turns > 0 && isNegativeStatus(st.kind),
      );
      const precisionMult = targetHasDebuff ? affixFx.vsDebuffedDmgMult : 1;
      const resurgenceMult =
        1 + ((actor as PartyMonster).resurgenceDmgBonus ?? 0);

      const spdDiff = effActor.spd - effTarget.spd;
      const spdCritBonus = spdDiff > 0 ? Math.min(15, spdDiff * 0.15) : 0;
      const spdDodgeBonus =
        spdDiff < 0 ? Math.min(12, Math.abs(spdDiff) * 0.12) : 0;

      const protoMod = sim.activePrototypeMod
        ? PROTOTYPE_MODS[sim.activePrototypeMod]
        : null;
      const critChance = Math.min(
        95,
        effActor.critChancePct +
          mods.critBonusPct +
          affixFx.critBonusPct +
          spdCritBonus +
          bonuses.critChanceBonusPct +
          (protoMod?.critBonusPct ?? 0),
      );
      const isCrit = Math.random() * 100 < critChance;
      const critMult = isCrit ? effActor.critDamageMult : 1;

      const isBasicAttack = isNeutralBasicStrike(move);
      const isHeavyStrike =
        !isBasicAttack && (hitList.length > 1 || mult >= 2 || isCrit);
      const playerVfxArchetype = classifyMoveVfxArchetype(move, dist, {
        isHeavy: isHeavyStrike,
      });
      primaryVfxArchetype = playerVfxArchetype;
      spawnAttackVfx(
        sim.attackVfx,
        {
          type: resolvedOffenseVfxType,
          attackerElement: actorPrimaryElement,
          archetype: playerVfxArchetype,
          move,
          fromGx: actorGx,
          fromGy: actorGy,
          toGx: target.gx,
          toGy: target.gy,
          chebyshevDist: dist,
          targetSize: target.size || 1,
          isCrit,
          isHeavy: isHeavyStrike,
          intensity: isBasicAttack
            ? isCrit
              ? 0.96
              : 0.85
            : isHeavyStrike
              ? 1.3
              : 1.16,
          effectivenessMult: mult,
        },
        tileSize,
      );
      const typedSkillMult = isNeutralBasicStrike(move) ? 1 : 1.25;
      const defMit = computeDefenseMitigation(offenseStat, defenseStat, isCrit);

      const rawDmg = calculateDamage(
        scaledPower,
        offenseStat,
        defenseStat,
        mult,
        getConfig('playerDamageMultiplier') *
          typedSkillMult *
          effActor.dmgOutputMult *
          splitMult *
          critMult *
          defragMult *
          precisionMult *
          resurgenceMult *
          (protoMod?.playerDmgMult ?? 1),
        isCrit,
      );

      const mit = applyIncomingDamageMitigation(
        target,
        rawDmg,
        move.type,
        spdDodgeBonus,
      );

      if (mit.dodged) {
        spawnFloatingText(closest.gx, closest.gy, 'DODGE!', '#c084fc');
        pushLog(
          `${formatEnemyLogName(target)} dodged ${actorName}'s ${move.name}!`,
        );
        gameAudio.playCrispClick();
        continue;
      }
      if (mit.blocked) {
        spawnFloatingText(closest.gx, closest.gy, 'IMMUNE!', '#fde047');
        pushLog(
          `${formatEnemyLogName(target)} blocked ${actorName}'s ${move.name}!`,
        );
        gameAudio.playSwordClash();
        continue;
      }

      target.hp = Math.max(0, target.hp - mit.hpDamage);
      target.hitFlash = 0.24;

      const critTag = isCrit ? ' CRIT!' : '';
      const showWalledCue = defMit.isWalled && defMit.reductionPct > 0;
      const wallLogTag = showWalledCue
        ? ` [${usesInt ? 'WIL WARD' : 'DEF BLOCK'} -${defMit.reductionPct}%]`
        : '';
      const wallFloatText = usesInt
        ? `WARDED -${defMit.reductionPct}%`
        : `BLOCKED -${defMit.reductionPct}%`;
      const wallFloatColor = usesInt ? '#818cf8' : '#67e8f9';

      if (mit.hpDamage === 0 && mit.shieldAbsorbed > 0) {
        spawnBurst(closest.gx, closest.gy, '#22d3ee', 8);
        spawnFloatingText(
          closest.gx,
          closest.gy,
          `SHD -${mit.shieldAbsorbed}`,
          '#22d3ee',
        );
        gameAudio.playSwordClash();
      } else if (mult >= 2) {
        triggerShake(mult >= 4 ? 11 : 8, 0.22);
        gameAudio.playArcadeLaser();
        spawnBurst(closest.gx, closest.gy, '#facc15', mult >= 4 ? 22 : 16);
        spawnFloatingText(
          closest.gx,
          closest.gy,
          `-${mit.hpDamage} ${mult}x${mult >= 4 ? '!!' : '!'}${critTag}`,
          '#facc15',
        );
      } else if (mult < 1) {
        triggerShake(2, 0.1);
        gameAudio.playSwordClash();
        spawnBurst(closest.gx, closest.gy, '#94a3b8', 8);
        spawnFloatingText(
          closest.gx,
          closest.gy,
          `-${mit.hpDamage} (${mult}x)${critTag}`,
          showWalledCue ? wallFloatColor : '#94a3b8',
        );
      } else {
        triggerShake(
          isCrit ? 8 : showWalledCue ? 2 : 4,
          isCrit ? 0.2 : showWalledCue ? 0.1 : 0.14,
        );
        if (showWalledCue && !isCrit) {
          gameAudio.playSwordClash();
        } else if (move.category === 'dot_debuff' || dist > 1) {
          gameAudio.playArcadeLaser();
        } else {
          gameAudio.playMeleePunch();
        }
        spawnBurst(
          closest.gx,
          closest.gy,
          isCrit ? '#facc15' : showWalledCue ? wallFloatColor : moveColor,
          isCrit ? 15 : showWalledCue ? 8 : 10,
        );
        spawnFloatingText(
          closest.gx,
          closest.gy,
          `-${mit.hpDamage}${critTag}`,
          isCrit
            ? '#fde047'
            : showWalledCue
              ? wallFloatColor
              : isLeaderActor
                ? '#ffffff'
                : '#a7f3d0',
        );
      }

      if (showWalledCue && mit.hpDamage > 0) {
        spawnFloatingText(
          closest.gx,
          closest.gy - 0.34,
          wallFloatText,
          wallFloatColor,
        );
      }

      if (affixFx.siphonFrac > 0 && mit.hpDamage > 0 && actor.hp > 0) {
        const leechAmt = Math.max(
          1,
          Math.round(
            mit.hpDamage * affixFx.siphonFrac * getRunHealMultiplier(sim),
          ),
        );
        const gained = applyHeal(actor, leechAmt);
        if (gained > 0) {
          spawnFloatingText(
            actorGx,
            actorGy - 0.28,
            `SIPHON +${gained}`,
            '#34d399',
          );
        }
      }

      if (isCrit && mit.hpDamage > 0 && actor.hp > 0) {
        const healMult = getRunHealMultiplier(sim);
        const l6Stacks = getItemStack(sim.runItems, 'L6');
        if (l6Stacks > 0) {
          const pct = Math.min(0.75, 0.25 * l6Stacks);
          const paradoxHeal = Math.max(
            1,
            Math.round(mit.hpDamage * pct * healMult),
          );
          const gained = applyHeal(actor, paradoxHeal);
          if (gained > 0) {
            spawnFloatingText(actorGx, actorGy - 0.3, `+${gained} HP`, '#34d399');
          }
        }
        const r6Stacks = getItemStack(sim.runItems, 'R6');
        if (r6Stacks > 0 && Math.random() * 100 < Math.min(90, 30 * r6Stacks)) {
          const conduitHeal = Math.max(
            2,
            Math.round(actor.maxHp * 0.15 * healMult),
          );
          const gained = applyHeal(actor, conduitHeal);
          if (gained > 0) {
            spawnBurst(actorGx, actorGy, '#34d399', 8);
            spawnFloatingText(
              actorGx,
              actorGy - 0.55,
              `CRIT +${gained} HP`,
              '#34d399',
            );
          }
        }
      }

      const fxNotes: string[] = [];
      combinedEffects.forEach((eff, effIdx) => {
        const isSelfFx = eff.target === 'self';
        const notes = applySingleMoveEffect(
          ctx,
          actor,
          isSelfFx ? actor : target,
          isSelfFx ? actorGx : closest.gx,
          isSelfFx ? actorGy : closest.gy,
          eff,
          mods.healingBonusPct,
          mods.statusMagnitudeBonus,
          mods.durationDelta + (isSelfFx ? 0 : affixFx.statusDurationBonus),
          masteryMult,
          mods.stunBonusPct + affixFx.statusProcBonusPct,
          mods.doubleRandomDebuff,
          effIdx === 0,
        );
        fxNotes.push(...notes);
      });

      if (
        target.hp > 0 &&
        affixFx.guardCrackChancePct > 0 &&
        Math.random() * 100 < affixFx.guardCrackChancePct
      ) {
        const crackKind = usesInt ? 'wil_down' : 'def_down';
        const res = applyStatusToEntity(target, {
          kind: crackKind,
          value: 20,
          turns: 2,
        });
        if (res.applied) {
          spawnFloatingText(
            closest.gx,
            closest.gy - 0.42,
            usesInt ? 'WIL CRACK!' : 'DEF CRACK!',
            '#c084fc',
          );
          fxNotes.push(usesInt ? 'WIL-' : 'DEF-');
        }
      }

      if (target.hp > 0) {
        const c10Stacks = getItemStack(sim.runItems, 'C10');
        const c10Pot = 1 + c10Stacks * 0.15;
        const c10ProcBonus = c10Stacks * 10 + affixFx.statusProcBonusPct;
        const rollBonusDur = () =>
          (c10Stacks > 0 && Math.random() * 100 < Math.min(100, c10Stacks * 15)
            ? 1
            : 0) + affixFx.statusDurationBonus;
        const r1 = getItemStack(sim.runItems, 'R1');
        if (
          r1 > 0 &&
          Math.random() * 100 < Math.min(85, 25 + (r1 - 1) * 10 + c10ProcBonus)
        ) {
          const res = applyStatusToEntity(target, {
            kind: 'burn',
            value: Math.round(6 * c10Pot * 10) / 10,
            turns: 3 + effActor.dotDurationBonus + rollBonusDur(),
            sourceInt: effActor.int,
          });
          if (res.applied) {
            spawnFloatingText(closest.gx, closest.gy - 0.35, 'BRN!', '#fb923c');
            fxNotes.push('BRN');
          }
        }
        const r2 = getItemStack(sim.runItems, 'R2');
        if (
          r2 > 0 &&
          Math.random() * 100 < Math.min(85, 25 + (r2 - 1) * 10 + c10ProcBonus)
        ) {
          const res = applyStatusToEntity(target, {
            kind: 'poison',
            value: Math.round(7 * c10Pot * 10) / 10,
            turns: 3 + effActor.dotDurationBonus + rollBonusDur(),
            sourceInt: effActor.int,
          });
          if (res.applied) {
            spawnFloatingText(closest.gx, closest.gy - 0.4, 'PSN!', '#a3e635');
            fxNotes.push('PSN');
          }
        }
        const r3 = getItemStack(sim.runItems, 'R3');
        if (
          r3 > 0 &&
          Math.random() * 100 < Math.min(85, 25 + (r3 - 1) * 10 + c10ProcBonus)
        ) {
          const res = applyStatusToEntity(target, {
            kind: 'slow',
            value: Math.min(60, Math.round(35 * c10Pot)),
            turns: 3 + rollBonusDur(),
          });
          if (res.applied) {
            spawnFloatingText(closest.gx, closest.gy - 0.45, 'SLW!', '#22d3ee');
            fxNotes.push('SLW');
          }
        }
        const r4 = getItemStack(sim.runItems, 'R4');
        if (
          r4 > 0 &&
          Math.random() * 100 < Math.min(85, 25 + (r4 - 1) * 10 + c10ProcBonus)
        ) {
          const res = applyStatusToEntity(target, {
            kind: 'corruption',
            value: Math.round(8 * c10Pot * 10) / 10,
            turns: 3 + effActor.dotDurationBonus + rollBonusDur(),
            sourceInt: effActor.int,
          });
          if (res.applied) {
            spawnFloatingText(closest.gx, closest.gy - 0.5, 'COR!', '#e879f9');
            fxNotes.push('COR');
          }
        }
        const r5 = getItemStack(sim.runItems, 'R5');
        if (
          r5 > 0 &&
          Math.random() * 100 < Math.min(70, 25 + (r5 - 1) * 10 + c10ProcBonus)
        ) {
          const res = applyStatusToEntity(target, {
            kind: 'stun',
            value: 1,
            turns: 1,
          });
          if (res.applied) {
            spawnBurst(closest.gx, closest.gy, '#facc15', 10);
            spawnFloatingText(
              closest.gx,
              closest.gy - 0.55,
              'STUNNED!',
              '#facc15',
            );
            fxNotes.push('STN');
          }
        }
      }

      if (
        target.hp > 0 &&
        mit.hpDamage > 0 &&
        affixFx.echoStrikeChancePct > 0 &&
        Math.random() * 100 < affixFx.echoStrikeChancePct
      ) {
        const echoDmg = Math.max(1, Math.round(mit.hpDamage * 0.35));
        target.hp = Math.max(0, target.hp - echoDmg);
        target.hitFlash = 0.24;
        spawnAttackVfx(
          sim.attackVfx,
          {
            type: resolvedOffenseVfxType,
            attackerElement: actorPrimaryElement,
            archetype: dist <= 1 ? 'melee' : 'ranged',
            move,
            fromGx: actorGx,
            fromGy: actorGy,
            toGx: target.gx,
            toGy: target.gy,
            chebyshevDist: dist,
            targetSize: target.size || 1,
            intensity: 0.85,
            effectivenessMult: mult,
          },
          tileSize,
        );
        spawnBurst(closest.gx, closest.gy, '#eab308', 12);
        spawnFloatingText(
          closest.gx,
          closest.gy - 0.52,
          `ECHO! -${echoDmg}`,
          '#eab308',
        );
        fxNotes.push(`ECHO -${echoDmg}`);
      }

      if (mit.hpDamage > 0 && affixFx.arcSplashFrac > 0) {
        const splashDmg = Math.max(
          1,
          Math.round(mit.hpDamage * affixFx.arcSplashFrac),
        );
        const splashFoes = sim.enemies.filter((other) => {
          if (other.hp <= 0 || other.uid === target.uid) return false;
          return canSkillHitEnemy(
            sim.map,
            closest.gx,
            closest.gy,
            other,
            1,
            true,
          );
        });
        for (const sf of splashFoes) {
          sf.hp = Math.max(0, sf.hp - splashDmg);
          sf.hitFlash = 0.2;
          const sTile = getClosestEnemyTile(sf, closest.gx, closest.gy);
          spawnBurst(sTile.gx, sTile.gy, '#eab308', 10);
          spawnFloatingText(
            sTile.gx,
            sTile.gy - 0.25,
            `SPLASH! -${splashDmg}`,
            '#eab308',
          );
          if (sf.hp <= 0) {
            if (handleEnemyDefeated(ctx, sf)) {
              return {
                endedGame: true,
                vfxArchetype: primaryVfxArchetype,
                waitMs: getAttackVfxWaitMs(primaryVfxArchetype, actorSide),
              };
            }
          }
        }
        if (splashFoes.length > 0) {
          fxNotes.push(`SPLASH ×${splashFoes.length}`);
        }
      }

      const multNote =
        mult >= 2
          ? ` (${mult}x SUPER!)`
          : mult < 1
            ? ` (${mult}x RESIST)`
            : '';
      const fxStr = fxNotes.length > 0 ? ` [${fxNotes.join(', ')}]` : '';
      pushLog(
        `${actorName}'s ${move.name} hit ${formatEnemyLogName(target)} for ${mit.hpDamage}${critTag}${multNote}${wallLogTag}${fxStr}`,
      );

      if (target.hp <= 0) {
        if (handleEnemyDefeated(ctx, target)) {
          return {
            endedGame: true,
            vfxArchetype: primaryVfxArchetype,
            waitMs: getAttackVfxWaitMs(primaryVfxArchetype, actorSide),
          };
        }
      }
    }

    const r8Stacks = getItemStack(sim.runItems, 'R8');
    if (
      isLeaderActor &&
      r8Stacks > 0 &&
      !sim.firstStrikeActive &&
      Math.random() * 100 < Math.min(50, r8Stacks * 10)
    ) {
      sim.firstStrikeActive = true;
      spawnBurst(actorGx, actorGy, '#22d3ee', 16);
      spawnFloatingText(actorGx, actorGy - 0.5, 'FIRST STRIKE!', '#22d3ee');
      gameAudio.playPowerupChime();
    }

    return {
      endedGame: false,
      vfxArchetype: primaryVfxArchetype,
      waitMs: getAttackVfxWaitMs(primaryVfxArchetype, actorSide),
    };
  }

  // Enemy attacking a party member
  if (!isPlayerTeam && primaryPartyTarget) {
    const enemy = actor as WildMonster;
    const defender = primaryPartyTarget.member;
    if (defender.hp <= 0) {
      return {endedGame: false, vfxArchetype: 'melee', waitMs: 0};
    }

    const closest = getClosestEnemyTile(
      enemy,
      primaryPartyTarget.gx,
      primaryPartyTarget.gy,
    );
    const dist = getEnemyChebyshevDistanceToPoint(
      enemy,
      primaryPartyTarget.gx,
      primaryPartyTarget.gy,
    );
    enemy.facing = primaryPartyTarget.gx < closest.gx ? 'left' : 'right';
    enemy.lungeX = Math.sign(primaryPartyTarget.gx - closest.gx);
    enemy.lungeY = Math.sign(primaryPartyTarget.gy - closest.gy);
    enemy.lungeTimer = ATTACK_LUNGE_DURATION;

    if (dist > 1 || move.category === 'dot_debuff') {
      gameAudio.playArcadeLaser();
    }

    const effDef = getEffectiveCombatStats(defender);
    const usesInt = effActor.int > effActor.str;
    const offenseStat = Math.max(effActor.str, effActor.int);
    const defenseStat = usesInt ? effDef.wil : effDef.def;
    const mult = getDualTypeMultiplier(move.type, defender.types);

    const enemyMoveLabel =
      totalCombinedRanks > 0 ? `${move.name} +${totalCombinedRanks}` : move.name;
    if (totalCombinedRanks > 0) {
      spawnFloatingText(
        closest.gx,
        closest.gy - 0.52,
        `${enemyMoveLabel.toUpperCase()}!`,
        '#fde047',
      );
    }

    const spdDiff = effActor.spd - effDef.spd;
    const spdCritBonus = spdDiff > 0 ? Math.min(12, spdDiff * 0.12) : 0;
    const spdDodgeBonus =
      spdDiff < 0 ? Math.min(12, Math.abs(spdDiff) * 0.12) : 0;
    const enemyCrit =
      Math.random() * 100 <
      Math.min(85, effActor.critChancePct + mods.critBonusPct + spdCritBonus);
    const enemyOriginGx = enemy.gx + ((enemy.size || 1) - 1) * 0.5;
    const enemyOriginGy = enemy.gy + ((enemy.size || 1) - 1) * 0.5;
    const isEnemyBasic = isNeutralBasicStrike(move);
    const isEnemyHeavy = !isEnemyBasic && (Boolean(enemy.isBoss) || enemyCrit);
    const enemyVfxArchetype = classifyMoveVfxArchetype(move, dist, {
      isHeavy: isEnemyHeavy,
    });
    const enemyWaitMs = getAttackVfxWaitMs(enemyVfxArchetype, 'enemy');
    spawnAttackVfx(
      sim.attackVfx,
      {
        type: resolvedOffenseVfxType,
        attackerElement: actorPrimaryElement,
        archetype: enemyVfxArchetype,
        move,
        fromGx: enemyOriginGx,
        fromGy: enemyOriginGy,
        toGx: primaryPartyTarget.gx,
        toGy: primaryPartyTarget.gy,
        chebyshevDist: dist,
        targetSize: 1,
        isCrit: enemyCrit,
        isHeavy: isEnemyHeavy,
        intensity: isEnemyBasic
          ? enemy.isBoss
            ? 1.0
            : 0.85
          : enemy.isBoss
            ? 1.32
            : 1.16,
        effectivenessMult: mult,
      },
      tileSize,
    );
    const enemyTypedSkillMult = isNeutralBasicStrike(move) ? 1 : 1.18;
    const enemyDefMit = computeDefenseMitigation(
      offenseStat,
      defenseStat,
      enemyCrit,
    );
    const activeOcTier = bonuses.activeOverclockTier;
    const enemyProtoAtkMult = sim.activePrototypeMod
      ? PROTOTYPE_MODS[sim.activePrototypeMod].enemyAtkMult
      : 1;
    let rawDmg = calculateDamage(
      scaledPower,
      offenseStat,
      defenseStat,
      mult,
      ENEMY_OUTGOING_BALANCE_SCALAR *
        getWildDamageScale(
          sim.floor,
          enemy.isBoss,
          Boolean(enemy.isFinalBoss),
          activeOcTier,
        ) *
        enemyTypedSkillMult *
        effActor.dmgOutputMult *
        enemyProtoAtkMult *
        (enemyCrit ? 1.25 : 1),
      enemyCrit,
    );
    if (!primaryPartyTarget.isLeader) {
      rawDmg = Math.max(1, Math.round(rawDmg * 0.85));
    }

    const c13Stacks = getItemStack(sim.runItems, 'C13');
    if (c13Stacks > 0 && Math.random() * 100 < Math.min(50, c13Stacks * 10)) {
      const otherVisibleEnemy = sim.enemies.find(
        (other) =>
          other.hp > 0 &&
          other.uid !== enemy.uid &&
          sim.map.visible[other.gy]?.[other.gx],
      );
      const deflectTarget = otherVisibleEnemy ?? enemy;
      const defDmg = Math.max(1, Math.round(rawDmg * 0.85));
      deflectTarget.hp = Math.max(0, deflectTarget.hp - defDmg);
      deflectTarget.hitFlash = 0.24;
      const deflectDist = getEnemyChebyshevDistanceToPoint(
        deflectTarget,
        primaryPartyTarget.gx,
        primaryPartyTarget.gy,
      );
      spawnAttackVfx(
        sim.attackVfx,
        {
          type: 'WRD',
          attackerElement: 'WRD',
          archetype: deflectDist <= 1 ? 'melee' : 'ranged',
          fromGx: primaryPartyTarget.gx,
          fromGy: primaryPartyTarget.gy,
          toGx: deflectTarget.gx,
          toGy: deflectTarget.gy,
          chebyshevDist: deflectDist,
          targetSize: deflectTarget.size || 1,
          intensity: 1.18,
        },
        tileSize,
      );
      spawnBurst(primaryPartyTarget.gx, primaryPartyTarget.gy, '#22d3ee', 12);
      spawnFloatingText(
        primaryPartyTarget.gx,
        primaryPartyTarget.gy - 0.3,
        'DEFLECTED!',
        '#22d3ee',
      );
      spawnFloatingText(
        deflectTarget.gx,
        deflectTarget.gy,
        `-${defDmg}`,
        '#38bdf8',
      );
      pushLog(
        `Core Deflect bounced ${formatEnemyLogName(enemy)}'s ${enemyMoveLabel} into ${formatEnemyLogName(deflectTarget)} for ${defDmg}!`,
      );
      gameAudio.playSwordClash();
      if (deflectTarget.hp <= 0) {
        return {
          endedGame: handleEnemyDefeated(ctx, deflectTarget),
          vfxArchetype: 'ranged',
          waitMs: enemyWaitMs,
        };
      }
      return {endedGame: false, vfxArchetype: 'ranged', waitMs: enemyWaitMs};
    }

    const typeResistMult = getRunItemTypeResistMult(sim.runItems, move.type);
    if (typeResistMult < 1) {
      rawDmg = Math.max(1, Math.round(rawDmg * typeResistMult));
    }

    const mit = applyIncomingDamageMitigation(
      defender,
      rawDmg,
      move.type,
      spdDodgeBonus,
    );
    if (mit.dodged) {
      spawnFloatingText(
        primaryPartyTarget.gx,
        primaryPartyTarget.gy,
        'DODGE!',
        '#c084fc',
      );
      pushLog(
        `${defender.name} dodged ${formatEnemyLogName(enemy)}'s ${enemyMoveLabel}!`,
      );
      gameAudio.playCrispClick();
      return {
        endedGame: false,
        vfxArchetype: enemyVfxArchetype,
        waitMs: enemyWaitMs,
      };
    }
    if (mit.blocked) {
      spawnFloatingText(
        primaryPartyTarget.gx,
        primaryPartyTarget.gy,
        'IMMUNE!',
        '#fde047',
      );
      pushLog(
        `${defender.name} blocked ${formatEnemyLogName(enemy)}'s ${enemyMoveLabel}!`,
      );
      gameAudio.playSwordClash();
      return {
        endedGame: false,
        vfxArchetype: enemyVfxArchetype,
        waitMs: enemyWaitMs,
      };
    }

    const c12Stacks = getItemStack(sim.runItems, 'C12');
    if (c12Stacks > 0 && mit.hpDamage > 0) {
      mit.hpDamage = Math.max(1, mit.hpDamage - c12Stacks * 6);
    }

    const ocCapBonus =
      activeOcTier > 0 ? Math.min(0.2, activeOcTier * 0.04) : 0;
    const hitCapPct = enemy.isBoss
      ? (sim.floor <= FLOOR_MINIBOSS_1
          ? 0.32
          : sim.floor <= 15
            ? 0.4
            : sim.floor <= 29
              ? 0.44
              : 0.48) + ocCapBonus
      : (sim.floor <= 9 ? 0.28 : sim.floor <= 24 ? 0.38 : 0.45) + ocCapBonus;
    const maxSingleHit = Math.max(1, Math.floor(defender.maxHp * hitCapPct));
    mit.hpDamage = Math.min(mit.hpDamage, maxSingleHit);

    defender.hp = Math.max(0, defender.hp - mit.hpDamage);
    if (primaryPartyTarget.isLeader) {
      sim.player.hitFlash = 0.22;
    } else {
      defender.flashTimer = 0.22;
    }
    const enemyHitWalled = enemyDefMit.isWalled && enemyDefMit.reductionPct > 0;
    const enemyWallLogTag = enemyHitWalled
      ? ` [${usesInt ? 'WIL WARD' : 'DEF BLOCK'} -${enemyDefMit.reductionPct}%]`
      : '';
    const enemyWallFloatText = usesInt
      ? `WARDED -${enemyDefMit.reductionPct}%`
      : `BLOCKED -${enemyDefMit.reductionPct}%`;
    const enemyWallFloatColor = usesInt ? '#818cf8' : '#67e8f9';

    triggerShake(
      mult >= 2 ? 7 : enemyHitWalled ? 2 : 4,
      enemyHitWalled ? 0.1 : 0.16,
    );
    if (enemyHitWalled && mit.hpDamage > 0) {
      gameAudio.playSwordClash();
    }
    spawnBurst(
      primaryPartyTarget.gx,
      primaryPartyTarget.gy,
      mit.hpDamage === 0
        ? '#22d3ee'
        : enemyHitWalled
          ? enemyWallFloatColor
          : mult >= 2
            ? '#fb923c'
            : '#ef4444',
      enemyHitWalled ? 8 : 10,
    );
    spawnFloatingText(
      primaryPartyTarget.gx,
      primaryPartyTarget.gy,
      mit.hpDamage === 0 && mit.shieldAbsorbed > 0
        ? `SHD -${mit.shieldAbsorbed}`
        : `-${mit.hpDamage}${mult >= 4 ? '!!' : mult >= 2 ? '!' : ''}`,
      mit.hpDamage === 0
        ? '#22d3ee'
        : enemyHitWalled && mult < 2
          ? enemyWallFloatColor
          : mult >= 2
            ? '#fb923c'
            : '#f87171',
    );
    if (enemyHitWalled && mit.hpDamage > 0) {
      spawnFloatingText(
        primaryPartyTarget.gx,
        primaryPartyTarget.gy - 0.34,
        enemyWallFloatText,
        enemyWallFloatColor,
      );
    }

    const thornsPct = defender.statuses.reduce(
      (acc, st) =>
        st.kind === 'thorns_mesh' && st.turns > 0
          ? Math.max(acc, st.value)
          : acc,
      0,
    );
    if (dist <= 1 && thornsPct > 0 && mit.hpDamage > 0 && enemy.hp > 0) {
      const reflDmg = Math.max(1, Math.round((mit.hpDamage * thornsPct) / 100));
      enemy.hp = Math.max(0, enemy.hp - reflDmg);
      enemy.hitFlash = 0.2;
      spawnBurst(closest.gx, closest.gy, '#22c55e', 8);
      spawnFloatingText(
        closest.gx,
        closest.gy - 0.25,
        `THORNS -${reflDmg}`,
        '#4ade80',
      );
      if (enemy.hp <= 0) {
        if (handleEnemyDefeated(ctx, enemy)) {
          return {
            endedGame: true,
            vfxArchetype: enemyVfxArchetype,
            waitMs: enemyWaitMs,
          };
        }
      }
    }

    const fxNotes: string[] = [];
    if (defender.hp > 0) {
      combinedEffects.forEach((eff, effIdx) => {
        const isSelfFx = eff.target === 'self';
        const notes = applySingleMoveEffect(
          ctx,
          enemy,
          isSelfFx ? enemy : defender,
          isSelfFx ? enemy.gx : primaryPartyTarget.gx,
          isSelfFx ? enemy.gy : primaryPartyTarget.gy,
          eff,
          mods.healingBonusPct,
          mods.statusMagnitudeBonus,
          mods.durationDelta,
          1,
          mods.stunBonusPct,
          mods.doubleRandomDebuff,
          effIdx === 0,
        );
        fxNotes.push(...notes);
      });
    }

    const fxStr = fxNotes.length > 0 ? ` [${fxNotes.join(', ')}]` : '';
    const enemyActorLabel = formatEnemyLogName(enemy);
    if (mult >= 2) {
      pushLog(
        `${enemyActorLabel} used ${enemyMoveLabel} on ${defender.name} for ${mit.hpDamage} (${mult}x SUPER!)${enemyWallLogTag}${fxStr}`,
      );
    } else {
      pushLog(
        `${enemyActorLabel} used ${enemyMoveLabel} on ${defender.name} for ${mit.hpDamage}${enemyWallLogTag}${fxStr}`,
      );
    }

    if (defender.hp <= 0) {
      return {
        endedGame: handlePartyMemberFainted(
          ctx,
          primaryPartyTarget.index,
          primaryPartyTarget.gx,
          primaryPartyTarget.gy,
        ),
        vfxArchetype: enemyVfxArchetype,
        waitMs: enemyWaitMs,
      };
    }
    return {
      endedGame: false,
      vfxArchetype: enemyVfxArchetype,
      waitMs: enemyWaitMs,
    };
  }

  return {endedGame: false, vfxArchetype: 'melee', waitMs: 0};
}

// ============================================================================
// END-OF-ROUND STATUS & DOT TICKS
// ============================================================================

export function resolveRoundEndStatusTicks(ctx: CombatContext): boolean {
  const {sim, spawnBurst, spawnFloatingText, pushLog} = ctx;

  for (let idx = 0; idx < sim.party.length; idx++) {
    const m = sim.party[idx];
    if (!m || m.hp <= 0) continue;
    const isLeader = idx === sim.activeIndex;
    const mx = isLeader ? sim.player.gx : m.gx;
    const my = isLeader ? sim.player.gy : m.gy;
    const events = tickEntityStatuses(m);
    for (let eIdx = 0; eIdx < events.length; eIdx++) {
      const ev = events[eIdx];
      const yOff = 0.15 + eIdx * 0.28;
      if (ev.kind === 'burn') {
        spawnFloatingText(mx, my - yOff, `-${ev.amount} BRN`, '#fb923c');
        pushLog(`${m.name} took ${ev.amount} Burn damage!`);
      } else if (ev.kind === 'poison') {
        spawnFloatingText(mx, my - yOff, `-${ev.amount} PSN`, '#a3e635');
        pushLog(`${m.name} took ${ev.amount} Poison damage!`);
      } else if (ev.kind === 'corruption') {
        spawnFloatingText(mx, my - yOff, `-${ev.amount} COR`, '#e879f9');
        pushLog(`${m.name} took ${ev.amount} Corruption damage!`);
      } else if (ev.kind === 'regen') {
        spawnFloatingText(mx, my - yOff, `+${ev.amount} HP`, '#34d399');
      }
    }
    if (m.hp <= 0) {
      if (handlePartyMemberFainted(ctx, idx, mx, my)) return true;
    }
  }

  const l1Stacks = getItemStack(sim.runItems, 'L1');
  const l1DotMult = l1Stacks > 0 ? 1 + 0.5 * l1Stacks : 1;
  const c10Stacks = getItemStack(sim.runItems, 'C10');
  const c10Pot = 1 + c10Stacks * 0.15;
  const enemySnapshot = [...sim.enemies];

  for (const enemy of enemySnapshot) {
    if (enemy.hp <= 0) continue;
    const centerOx = ((enemy.size || 1) - 1) * 0.5;
    const ex = enemy.gx + centerOx;
    const ey = enemy.gy + centerOx;
    const events = tickEntityStatuses(enemy, {dotDamageMult: l1DotMult});
    for (let eIdx = 0; eIdx < events.length; eIdx++) {
      const ev = events[eIdx];
      const yOff = 0.15 + eIdx * 0.28;
      const enemyDotLabel = formatEnemyLogName(enemy);
      if (ev.kind === 'burn') {
        spawnFloatingText(ex, ey - yOff, `-${ev.amount} BRN`, '#fb923c');
        pushLog(
          `${enemyDotLabel} took ${ev.amount} Burn damage${l1Stacks > 0 ? ' (Engine +50%)' : ''}!`,
        );
      } else if (ev.kind === 'poison') {
        spawnFloatingText(ex, ey - yOff, `-${ev.amount} PSN`, '#a3e635');
        pushLog(
          `${enemyDotLabel} took ${ev.amount} Poison damage${l1Stacks > 0 ? ' (Engine +50%)' : ''}!`,
        );
      } else if (ev.kind === 'corruption') {
        spawnFloatingText(ex, ey - yOff, `-${ev.amount} COR`, '#e879f9');
        pushLog(
          `${enemyDotLabel} took ${ev.amount} Corruption damage${l1Stacks > 0 ? ' (Engine +50%)' : ''}!`,
        );
        if (ev.spreadCorruption) {
          const nearby = sim.enemies.find(
            (other) =>
              other.hp > 0 &&
              other.uid !== enemy.uid &&
              !hasStatus(other, 'corruption') &&
              Math.max(
                Math.abs(other.gx - enemy.gx),
                Math.abs(other.gy - enemy.gy),
              ) <= 2,
          );
          if (nearby) {
            applyStatusToEntity(nearby, {
              kind: 'corruption',
              value: Math.round(8 * c10Pot * 10) / 10,
              turns: 2,
              skipFirstTick: true,
            });
            spawnFloatingText(
              nearby.gx,
              nearby.gy - 0.25,
              'COR SPREAD!',
              '#e879f9',
            );
            pushLog(
              `Corruption spread from ${enemyDotLabel} to ${formatEnemyLogName(nearby)}!`,
            );
          }
        }
      } else if (ev.kind === 'regen') {
        spawnFloatingText(ex, ey - yOff, `+${ev.amount} HP`, '#34d399');
      }

      if (
        l1Stacks > 0 &&
        (ev.kind === 'burn' || ev.kind === 'poison' || ev.kind === 'corruption')
      ) {
        const dotKind = ev.kind;
        const baseVal = dotKind === 'burn' ? 6 : dotKind === 'poison' ? 7 : 8;
        const jumpTarget = sim.enemies.find(
          (other) =>
            other.hp > 0 &&
            other.uid !== enemy.uid &&
            Math.max(
              Math.abs(other.gx - enemy.gx),
              Math.abs(other.gy - enemy.gy),
            ) <= 2 &&
            !hasStatus(other, dotKind),
        );
        if (jumpTarget) {
          applyStatusToEntity(jumpTarget, {
            kind: dotKind,
            value: Math.round(baseVal * c10Pot * 10) / 10,
            turns: 3,
            skipFirstTick: true,
          });
          spawnBurst(jumpTarget.gx, jumpTarget.gy, '#e879f9', 10);
          spawnFloatingText(
            jumpTarget.gx,
            jumpTarget.gy - 0.45,
            'ENGINE JUMP!',
            '#facc15',
          );
          pushLog(
            `Corruption Engine jumped ${dotKind.toUpperCase()} onto ${formatEnemyLogName(jumpTarget)}!`,
          );
        } else if (
          enemy.hp > 0 &&
          Math.random() * 100 < Math.min(100, 35 + (l1Stacks - 1) * 20)
        ) {
          const dotPool: Array<'burn' | 'poison' | 'corruption'> = [
            'burn',
            'poison',
            'corruption',
          ];
          const missingDots = dotPool.filter((k) => !hasStatus(enemy, k));
          const cascadePool = missingDots.length > 0 ? missingDots : dotPool;
          const cascadeKind =
            cascadePool[Math.floor(Math.random() * cascadePool.length)];
          const cascadeBase =
            cascadeKind === 'burn' ? 6 : cascadeKind === 'poison' ? 7 : 8;
          applyStatusToEntity(enemy, {
            kind: cascadeKind,
            value: Math.round(cascadeBase * c10Pot * 10) / 10,
            turns: 3,
            skipFirstTick: true,
          });
          spawnBurst(ex, ey, '#e879f9', 10);
          spawnFloatingText(ex, ey - 0.55, 'CASCADE DOT!', '#facc15');
          pushLog(
            `Corruption Engine cascaded ${cascadeKind.toUpperCase()} onto ${enemyDotLabel}!`,
          );
        }
      }
    }
    if (enemy.hp <= 0) {
      if (handleEnemyDefeated(ctx, enemy)) {
        sim.enemies = sim.enemies.filter((e) => e.hp > 0);
        return true;
      }
    }
  }

  sim.enemies = sim.enemies.filter((e) => e.hp > 0);
  return false;
}
