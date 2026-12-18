// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Autoload: `SaveManager`.
 * Centralizes all localStorage persistence, suspended delve serialization/hydration,
 * intro cutscene & tutorial seen-flags, and atomic save resets.
 */
import {getConfig} from '../../constants';
import {
  clearIntroCutsceneSeen,
  hasSeenIntroCutscene,
  markIntroCutsceneSeen,
} from '../../CutsceneOverlay';
import {computePartyVisibility, GOD_GAUNTLET_FLOOR} from '../../gameData';
import {
  createMonsterAnimState,
  syncMonsterAnimPosition,
} from '../../monsterAnimations';
import {resetSkillToBase} from '../../movesData';
import {
  createUnlockEntry,
  loadTownSave,
  PROTOTYPE_MODS,
  PrototypeModId,
  resetTownSave,
  saveTownSave,
  TownSaveState,
} from '../../townData';
import {
  clearTutorialState,
  loadTutorialState,
  markTutorialPhaseDone,
} from '../components/TutorialOverlay';
import {createAttackVfxSystem} from './attackVfx';
import {getLivingPartyVisionSources} from './dungeonHelpers';
import {SimState} from './dungeonTypes';
import {
  clearSuspendedRun,
  encodeBoolGridCompact,
  encodeTilesCompact,
  formatRelativeSavedTime,
  getSuspendedRunSummary,
  hydrateFloorMap,
  hydratePartyMember,
  hydrateWildMonster,
  loadSuspendedRun,
  saveSuspendedRun,
  SuspendedRunSave,
  SuspendedRunSummary,
} from './suspendedRunSave';

export {
  clearIntroCutsceneSeen,
  clearSuspendedRun,
  clearTutorialState,
  formatRelativeSavedTime,
  getSuspendedRunSummary,
  hasSeenIntroCutscene,
  loadSuspendedRun,
  loadTownSave,
  loadTutorialState,
  markIntroCutsceneSeen,
  markTutorialPhaseDone,
  resetTownSave,
  saveSuspendedRun,
  saveTownSave,
  type SuspendedRunSave,
  type SuspendedRunSummary,
};

export function serializeSimToSuspendedRun(
  sim: SimState,
  score: number,
  activeOverclockTier: number,
): SuspendedRunSave | null {
  if (!sim?.map?.tiles?.length || !sim.party.length) return null;
  const starter = sim.party.find((m) => m.isRunStarter) ?? sim.party[0];
  if (!starter || starter.hp <= 0) return null;

  const livingEnemies = sim.enemies.filter((e) => e.hp > 0);
  const aliveBoss = livingEnemies.find((e) => e.isBoss);

  return {
    version: 1,
    savedAt: Date.now(),
    floorNum: sim.floor,
    targetDepth: sim.targetDepth,
    score: Math.max(0, Math.floor(score)),
    activeOverclockTier: Math.max(0, Math.floor(activeOverclockTier)),
    themeRunActive: sim.activeThemeTypes.length > 0,
    activeThemeTypes: [...sim.activeThemeTypes],
    party: sim.party.map((m) => ({
      uid: m.uid,
      speciesId: m.speciesId,
      level: m.level,
      xp: m.xp,
      nextXp: m.nextXp,
      hp: m.hp,
      maxHp: m.maxHp,
      dojoLevel: m.dojoLevel,
      statMult: m.statMult,
      atkBuffTurns: m.atkBuffTurns,
      atkBuffPct: m.atkBuffPct,
      defBuffTurns: m.defBuffTurns,
      equippedMoves: m.equippedMoves.map((s) =>
        s ? {...s, affixes: s.affixes ? {...s.affixes} : {}} : null,
      ),
      moveUpgrades: Object.fromEntries(
        Object.entries(m.moveUpgrades ?? {}).map(([k, v]) => [k, {...v}]),
      ),
      extraMoveIds: [...(m.extraMoveIds ?? [])],
      recordedSkills: (m.recordedSkills ?? []).map((r) =>
        resetSkillToBase(r.moveId, r.source),
      ),
      compilerPlan: m.compilerPlan
        ? m.compilerPlan.map((s) => (s ? {...s} : null))
        : undefined,
      resurgenceUsedOnFloor: m.resurgenceUsedOnFloor ?? 0,
      resurgenceDmgBonus: m.resurgenceDmgBonus ?? 0,
      statuses: m.statuses.map((st) => ({
        ...st,
        resistsTypes: st.resistsTypes ? [...st.resistsTypes] : undefined,
      })),
      shieldHp: m.shieldHp,
      shieldMaxHp: m.shieldMaxHp,
      lastDamageTaken: m.lastDamageTaken,
      lastHitByType: m.lastHitByType,
      stunImmunityTurns: m.stunImmunityTurns,
      gx: m.gx,
      gy: m.gy,
      facing: m.facing,
      skillCd: m.skillCd,
      healCd: m.healCd,
      behavior: m.behavior ?? 'tactical',
      isRunStarter: Boolean(m.isRunStarter),
      wanderTarget: m.wanderTarget ? {...m.wanderTarget} : null,
    })),
    activePartyIndex: sim.activeIndex,
    player: {
      gx: sim.player.gx,
      gy: sim.player.gy,
      facing: sim.player.facing,
      lastDir: {...sim.player.lastDir},
    },
    bag: {...sim.bag},
    relics: sim.runItems.map((r) => ({...r})),
    bootLoadRelicId: sim.bootLoadRelicId,
    activePrototypeMod: sim.activePrototypeMod,
    extraUnlockedMoveIds: [...sim.extraUnlockedMoveIds],
    firstStrikeActive: sim.firstStrikeActive,
    runCodeEchoes: sim.stats.echoesCollected,
    runKills: sim.stats.foesDefeated,
    floorsCleared: sim.stats.floorsCleared,
    recruitedCount: sim.stats.recruitedCount,
    runNewUnlocks: sim.newlyUnlocked.map((u) => u.speciesId),
    runEncounteredGodIds: [...sim.encounteredGodsThisRun],
    runNewlyEncounteredGodIds: [...sim.newlyEncounteredGods],
    stepsTaken: sim.stepsTaken,
    stepsSinceRespawn: sim.stepsSinceRespawn,
    peacefulStepCounter: sim.peacefulStepCounter,
    floorsWithoutRelic: sim.floorsWithoutRelic,
    usedPseudoBossIds: [...sim.usedPseudoBossIds],
    usedLegendBossIds: [...sim.usedLegendBossIds],
    bossStage: aliveBoss ? aliveBoss.bossPhase : 1,
    bossPhase: aliveBoss ? aliveBoss.bossPhase : 1,
    leaderPrevPos: sim.leaderPrevPos ? {...sim.leaderPrevPos} : null,
    leaderTrail: sim.leaderTrail.map((pt) => ({...pt})),
    lockedTargetId: sim.lockedTargetId,
    lastPlayerAttackedEnemyId: sim.lastPlayerAttackedEnemyId,
    combatLog: sim.combatLog.slice(0, 6),
    floor: {
      width: sim.map.cols,
      height: sim.map.rows,
      tiles: encodeTilesCompact(sim.map.tiles),
      explored: encodeBoolGridCompact(sim.map.explored),
      rooms: sim.map.rooms.map((r) => ({...r})),
      spawn: {...sim.map.spawn},
      stairs: sim.map.stairs ? {...sim.map.stairs} : null,
      bossArena: sim.map.bossArena ? {...sim.map.bossArena} : null,
      isBossFloor: Boolean(sim.map.isBossArenaFloor),
      bossKind: sim.map.bossKind,
      arenaCenter: sim.map.arenaCenter ? {...sim.map.arenaCenter} : undefined,
      bossDefeated: Boolean(sim.map.isBossArenaFloor && !aliveBoss),
      isRelicFloor: sim.map.isRelicFloor,
      bonusRelicTriggered: sim.map.bonusRelicTriggered,
      relicSpawned: sim.map.relicSpawned,
      relicRollChancePct: sim.map.relicRollChancePct,
      nextFloorsWithoutRelic: sim.map.nextFloorsWithoutRelic,
    },
    enemies: livingEnemies.map((e) => ({
      uid: e.uid,
      speciesId: e.speciesId,
      name: e.name,
      gx: e.gx,
      gy: e.gy,
      size: e.size || 1,
      facing: e.facing,
      hp: e.hp,
      maxHp: e.maxHp,
      str: e.str,
      int: e.int,
      atk: e.atk,
      def: e.def,
      wil: e.wil,
      spd: e.spd,
      bst: e.bst,
      level: e.level,
      equippedMoves: e.equippedMoves.map((s) =>
        s ? {...s, affixes: s.affixes ? {...s.affixes} : {}} : null,
      ),
      moveUpgrades: Object.fromEntries(
        Object.entries(e.moveUpgrades ?? {}).map(([k, v]) => [k, {...v}]),
      ),
      skillUpgradeTier: e.skillUpgradeTier ?? 0,
      statuses: e.statuses.map((st) => ({
        ...st,
        resistsTypes: st.resistsTypes ? [...st.resistsTypes] : undefined,
      })),
      shieldHp: e.shieldHp,
      shieldMaxHp: e.shieldMaxHp,
      lastDamageTaken: e.lastDamageTaken,
      lastHitByType: e.lastHitByType,
      isBoss: e.isBoss,
      isMiniBoss: e.isMiniBoss,
      isFinalBoss: e.isFinalBoss,
      isDelveEndBoss: e.isDelveEndBoss,
      stunImmunityTurns: e.stunImmunityTurns,
      atkBuffTurns: e.atkBuffTurns,
      defBuffTurns: e.defBuffTurns,
      elementalCooldown: e.elementalCooldown,
      protectiveCooldown: e.protectiveCooldown,
      buffCooldown: e.buffCooldown,
      healCooldown: e.healCooldown,
      healsUsed: e.healsUsed,
      surgeUsed: e.surgeUsed,
      bossPhase: e.bossPhase,
      pulseCooldown: e.pulseCooldown,
      telegraphPulseTurns: e.telegraphPulseTurns,
      telegraphTiles: e.telegraphTiles.map((pt) => ({...pt})),
    })),
    chests: sim.chests.map((c) => ({...c})),
    pickups: sim.pickups.map((p) => ({...p})),
    traps: sim.traps.map((tr) => ({...tr})),
  };
}

export function hydrateSimFromSuspendedRun(
  saved: SuspendedRunSave,
): SimState | null {
  const map = hydrateFloorMap(saved.floor);
  if (!map) return null;

  const party = saved.party.map((m) => hydratePartyMember(m, saved.relics));
  if (party.length === 0) return null;
  const activeIndex = Math.max(
    0,
    Math.min(party.length - 1, saved.activePartyIndex),
  );
  const leader = party[activeIndex];
  if (leader) {
    leader.gx = saved.player.gx;
    leader.gy = saved.player.gy;
    leader.vx = saved.player.gx;
    leader.vy = saved.player.gy;
    leader.facing = saved.player.facing;
    syncMonsterAnimPosition(leader.anim, saved.player.gx, saved.player.gy);
  }

  const enemies = saved.enemies.map(hydrateWildMonster);
  const tileSize = getConfig('tileSize');
  computePartyVisibility(
    map,
    getLivingPartyVisionSources(
      party,
      activeIndex,
      saved.player.gx,
      saved.player.gy,
    ),
    getConfig('sightRadius'),
  );
  const restoredScoutedStairs = Boolean(
    map.stairs && map.explored[map.stairs.gy]?.[map.stairs.gx],
  );
  const restoredScoutedChestUids = new Set<string>(
    saved.chests
      .filter((c) => !c.opened && map.explored[c.gy]?.[c.gx])
      .map((c) => c.uid),
  );

  const restoredLog = [
    `Resumed Delve — Floor ${saved.floorNum}/${saved.targetDepth}!`,
    ...saved.combatLog.filter((line) => !line.startsWith('Resumed Delve —')),
  ].slice(0, 3);

  return {
    floor: saved.floorNum,
    targetDepth: saved.targetDepth,
    activeThemeTypes: [...saved.activeThemeTypes],
    floorsWithoutRelic: saved.floorsWithoutRelic,
    usedPseudoBossIds: [...saved.usedPseudoBossIds],
    usedLegendBossIds: [...saved.usedLegendBossIds],
    map,
    player: {
      gx: saved.player.gx,
      gy: saved.player.gy,
      vx: saved.player.gx,
      vy: saved.player.gy,
      facing: saved.player.facing,
      lastDir: {...saved.player.lastDir},
      lungeX: 0,
      lungeY: 0,
      lungeTimer: 0,
      hitFlash: 0,
      evolutionFlash: 0,
      anim: createMonsterAnimState(saved.player.gx, saved.player.gy),
    },
    party,
    activeIndex,
    leaderPrevPos: saved.leaderPrevPos ? {...saved.leaderPrevPos} : null,
    leaderTrail:
      saved.leaderTrail.length > 0
        ? saved.leaderTrail.map((pt) => ({...pt}))
        : [{gx: saved.player.gx, gy: saved.player.gy}],
    lastPlayerAttackedEnemyId: saved.lastPlayerAttackedEnemyId,
    lockedTargetId: saved.lockedTargetId,
    stepsTaken: saved.stepsTaken,
    stepsSinceRespawn: saved.stepsSinceRespawn,
    starterFallenName: null,
    enemies,
    pickups: saved.pickups.map((p) => ({...p})),
    chests: saved.chests.map((c) => ({...c})),
    traps: (saved.traps ?? []).map((tr) => ({...tr})),
    hasWarnedTraps: saved.floorNum >= 31,
    runItems: saved.relics.map((r) => ({...r})),
    bootLoadRelicId: saved.bootLoadRelicId ?? null,
    activePrototypeMod:
      saved.activePrototypeMod && saved.activePrototypeMod in PROTOTYPE_MODS
        ? (saved.activePrototypeMod as PrototypeModId)
        : null,
    extraUnlockedMoveIds: [...saved.extraUnlockedMoveIds],
    firstStrikeActive: saved.firstStrikeActive,
    particles: [],
    projectiles: [],
    radarPulses: [],
    attackVfx: createAttackVfxSystem(),
    floatingTexts: [],
    combatLog: restoredLog,
    camera: {
      x: (saved.player.gx + 0.5) * tileSize,
      y: (saved.player.gy + 0.5) * tileSize,
    },
    cameraZoom: getConfig('defaultCameraZoom'),
    targetZoom: getConfig('defaultCameraZoom'),
    shake: {intensity: 0, timer: 0},
    phaseFlash: {color: '#22d3ee', timer: 0, maxTimer: 0.45},
    bossStageBanner: null,
    hoverTile: null,
    stats: {
      floorsCleared: saved.floorsCleared,
      recruitedCount: saved.recruitedCount,
      foesDefeated: saved.runKills,
      echoesCollected: saved.runCodeEchoes,
    },
    bag: {...saved.bag},
    newlyUnlocked: saved.runNewUnlocks.map(createUnlockEntry),
    encounteredGodsThisRun: [...saved.runEncounteredGodIds],
    newlyEncounteredGods: [...saved.runNewlyEncounteredGodIds],
    peacefulStepCounter: saved.peacefulStepCounter,
    floor100IntroSeen: saved.floorNum === GOD_GAUNTLET_FLOOR,
    inCombatSpeed: false,
    playerCombatMovesMax: 1,
    playerCombatMovesLeft: 1,
    scoutedStairs: restoredScoutedStairs,
    scoutedChestUids: restoredScoutedChestUids,
    mapTerrainVersion: ((Date.now() % 100000) + 1) | 0,
    elapsed: 0,
  };
}

/**
 * Atomically resets all persistent client saves (Town Hub, Suspended Delve,
 * Intro Cutscene seen flag, and Tutorial completion flags).
 */
export function resetAllPersistentSaves(): TownSaveState {
  clearSuspendedRun();
  clearIntroCutsceneSeen();
  clearTutorialState();
  return resetTownSave();
}
