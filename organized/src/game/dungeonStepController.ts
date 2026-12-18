// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Controller: `DungeonStepController`.
 * Encapsulates Floor 31+ non-lethal PCB trap triggers, stairs floor transitions,
 * and per-frame 60fps entity/particle/camera simulation ticks.
 */
import {getConfig} from '../../constants';
import {
  DungeonTrap,
  generateFloor,
  getEffectiveRelicSpawnChance,
  getRoomIdAt,
  getRunStarterLevel,
  getSpecies,
  GOD_GAUNTLET_FLOOR,
  GOD_PHASE_IDS,
  isBossFloor,
  LEGENDARY_IDS,
  PartyMonster,
  placePartyFollowersNearLeader,
  PSEUDO_IDS,
  TRAP_META,
  TRAP_START_FLOOR,
} from '../../gameData';
import {getItemStack} from '../../itemsData';
import {
  advanceMonsterAnim,
  computeMonsterAnimTransform,
  getMonsterParticleStyle,
  MAX_ANIM_AFTERIMAGES,
  MonsterAnimContext,
  MonsterAnimState,
  syncMonsterAnimPosition,
} from '../../monsterAnimations';
import {
  applyHeal,
  applyStatusToEntity,
  getMove,
  isHealMove,
  isNeutralBasicStrike,
} from '../../movesData';
import {PROTOTYPE_MODS, TownBonuses} from '../../townData';
import {gameAudio} from '../../utils/helper';
import {clearAttackVfx, updateAttackVfx} from './attackVfx';
import {
  applyFloorEntryRelicEffects,
  CombatContext,
  getRunCeMultiplier,
} from './combatResolver';
import {
  collectActiveSimSpeciesIds,
  syncPlayerCombatSpeedState,
} from './dungeonHelpers';
import {MAX_PARTICLES, SimState} from './dungeonTypes';
import {getPcbFloorRangeLabel, getPcbTheme} from './pcbFloorRenderer';
import {ensureSpeciesSpritesLoaded} from './proceduralMonsterSprites';

// ============================================================================
// FLOOR 31+ HIDDEN NON-LETHAL PCB TRAP TRIGGER
// ============================================================================

export function triggerSteppedTrap(params: {
  ctx: CombatContext;
  steppedTrap: DungeonTrap;
  active: PartyMonster;
  nx: number;
  ny: number;
  skipCooldownTickRef: {current: boolean};
  onWarpRadarReset: () => void;
}): {forceEndTurn: boolean} {
  const {
    ctx,
    steppedTrap,
    active,
    nx,
    ny,
    skipCooldownTickRef,
    onWarpRadarReset,
  } = params;
  const {
    sim,
    triggerShake,
    spawnBurst,
    spawnFloatingText,
    pushLog,
    updatePartyVisibility,
  } = ctx;

  const forceEndTurn =
    steppedTrap.kind === 'stun_circuit' || steppedTrap.kind === 'warp_glitch';
  steppedTrap.revealed = true;
  steppedTrap.triggered = true;
  const tMeta = TRAP_META[steppedTrap.kind];
  triggerShake(6, 0.22);
  gameAudio.playErrorBuzz();
  gameAudio.playTone({
    type: 'sawtooth',
    freq: 760,
    freqTo: 210,
    dur: 0.16,
    gain: 0.14,
  });
  spawnBurst(nx, ny, tMeta.color, 18);
  spawnBurst(nx, ny, tMeta.accentColor, 10);

  if (steppedTrap.kind === 'voltage_spike') {
    const rawDmg = Math.max(1, Math.round(active.maxHp * 0.18));
    const prevHp = active.hp;
    active.hp = Math.max(1, active.hp - rawDmg);
    const dealt = Math.max(0, prevHp - active.hp);
    sim.player.hitFlash = 0.22;
    spawnFloatingText(
      nx,
      ny - 0.3,
      dealt > 0 ? `⚠ TRAP! -${dealt} VOLT` : '⚠ TRAP! 1 HP MIN',
      '#facc15',
    );
    pushLog(
      `⚠ Voltage Spike Trap zapped ${active.name} for ${dealt} non-lethal damage!`,
    );
  } else if (steppedTrap.kind === 'corrosion_leak') {
    const rawDmg = Math.max(1, Math.round(active.maxHp * 0.1));
    const prevHp = active.hp;
    active.hp = Math.max(1, active.hp - rawDmg);
    const dealt = Math.max(0, prevHp - active.hp);
    sim.player.hitFlash = 0.2;
    const dotKind: 'poison' | 'burn' = Math.random() < 0.5 ? 'poison' : 'burn';
    const c11TrapStacks = getItemStack(sim.runItems, 'C11');
    const c11Blocked =
      c11TrapStacks > 0 &&
      Math.random() * 100 < Math.min(70, c11TrapStacks * 10);
    if (c11Blocked) {
      spawnBurst(nx, ny, '#38bdf8', 12);
      spawnFloatingText(nx, ny - 0.3, 'DEFENSE SCRIPT!', '#38bdf8');
      pushLog('DEFENSE SCRIPT BLOCKED DEBUFF!');
    } else {
      applyStatusToEntity(active, {
        kind: dotKind,
        value: dotKind === 'poison' ? 5 : 4,
        turns: 3,
        skipFirstTick: true,
      });
      spawnFloatingText(
        nx,
        ny - 0.3,
        `⚠ TRAP! ${dotKind === 'poison' ? 'POISON' : 'BURN'} (-${dealt})`,
        dotKind === 'poison' ? '#a3e635' : '#fb923c',
      );
      pushLog(
        `⚠ Corrosion Leak Trap hit ${active.name} (-${dealt} non-lethal HP) & inflicted ${dotKind === 'poison' ? 'Poison' : 'Burn'} (3t)!`,
      );
    }
  } else if (steppedTrap.kind === 'stun_circuit') {
    const c11TrapStacks = getItemStack(sim.runItems, 'C11');
    const c11Blocked =
      c11TrapStacks > 0 &&
      Math.random() * 100 < Math.min(70, c11TrapStacks * 10);
    if (c11Blocked) {
      spawnBurst(nx, ny, '#38bdf8', 14);
      spawnFloatingText(nx, ny - 0.3, 'DEFENSE SCRIPT!', '#38bdf8');
      pushLog('DEFENSE SCRIPT BLOCKED DEBUFF!');
    } else {
      applyStatusToEntity(active, {
        kind: 'slow',
        value: 35,
        turns: 2,
        skipFirstTick: true,
      });
      applyStatusToEntity(active, {
        kind: 'stun',
        value: 1,
        turns: 1,
        skipFirstTick: true,
      });
      spawnBurst(nx, ny, '#38bdf8', 16);
      spawnFloatingText(nx, ny - 0.3, '⚠ TRAP! SHORT-CIRCUIT!', '#38bdf8');
      pushLog(
        `⚠ Short-Circuit Trap shocked ${active.name} — Stunned (1t) & Slowed (2t)!`,
      );
    }
  } else if (steppedTrap.kind === 'warp_glitch') {
    const originRoomId = getRoomIdAt(sim.map, nx, ny);
    const occupiedWarp = new Set<string>();
    if (sim.map.stairs) {
      occupiedWarp.add(`${sim.map.stairs.gx},${sim.map.stairs.gy}`);
    }
    for (const e of sim.enemies) {
      if (e.hp <= 0) continue;
      const sz = e.size || 1;
      for (let oy = 0; oy < sz; oy++) {
        for (let ox = 0; ox < sz; ox++) {
          occupiedWarp.add(`${e.gx + ox},${e.gy + oy}`);
        }
      }
    }
    sim.party.forEach((m, idx) => {
      if (idx !== sim.activeIndex && m.hp > 0) {
        occupiedWarp.add(`${m.gx},${m.gy}`);
      }
    });
    for (const c of sim.chests) occupiedWarp.add(`${c.gx},${c.gy}`);
    for (const p of sim.pickups) occupiedWarp.add(`${p.gx},${p.gy}`);
    for (const tr of sim.traps) {
      if (!tr.triggered) occupiedWarp.add(`${tr.x},${tr.y}`);
    }

    const diffRooms = sim.map.rooms.filter((r) => r.id !== originRoomId);
    const candidateRooms = diffRooms.length > 0 ? diffRooms : sim.map.rooms;
    const openSpots: Array<{gx: number; gy: number}> = [];
    for (const room of candidateRooms) {
      for (let ry = room.y; ry < room.y + room.h; ry++) {
        for (let rx = room.x; rx < room.x + room.w; rx++) {
          if (rx === nx && ry === ny) continue;
          if (sim.map.tiles[ry]?.[rx] !== 1) continue;
          if (occupiedWarp.has(`${rx},${ry}`)) continue;
          openSpots.push({gx: rx, gy: ry});
        }
      }
    }

    if (openSpots.length > 0) {
      const dest = openSpots[Math.floor(Math.random() * openSpots.length)];
      sim.player.gx = dest.gx;
      sim.player.gy = dest.gy;
      sim.player.vx = dest.gx;
      sim.player.vy = dest.gy;
      active.gx = dest.gx;
      active.gy = dest.gy;
      active.vx = dest.gx;
      active.vy = dest.gy;
      syncMonsterAnimPosition(sim.player.anim, dest.gx, dest.gy);
      syncMonsterAnimPosition(active.anim, dest.gx, dest.gy);
      sim.leaderPrevPos = null;
      sim.leaderTrail = [{gx: dest.gx, gy: dest.gy}];
      updatePartyVisibility(sim);
      onWarpRadarReset();
      spawnBurst(dest.gx, dest.gy, '#e879f9', 22);
      spawnBurst(dest.gx, dest.gy, '#22d3ee', 14);
      spawnFloatingText(
        dest.gx,
        dest.gy - 0.35,
        '⚠ TRAP! WARP GLITCH!',
        '#e879f9',
      );
      pushLog(
        `⚠ Warp Glitch Trap warped ${active.name} to another sector room!`,
      );
    } else {
      spawnFloatingText(nx, ny - 0.3, '⚠ TRAP! WARP FIZZLED', '#e879f9');
      pushLog('⚠ Warp Glitch Trap fizzled with no open room tile!');
    }
  } else if (steppedTrap.kind === 'firewall_drain') {
    let scrambledCount = 0;
    for (let sIdx = 1; sIdx < active.equippedMoves.length; sIdx++) {
      const sl = active.equippedMoves[sIdx];
      if (!sl) continue;
      const slMove = getMove(sl.moveId);
      if (isNeutralBasicStrike(slMove) || isHealMove(slMove)) continue;
      sl.cooldown = Math.min(6, (sl.cooldown || 0) + 2);
      scrambledCount += 1;
    }
    const c11TrapStacks = getItemStack(sim.runItems, 'C11');
    const c11Blocked =
      c11TrapStacks > 0 &&
      Math.random() * 100 < Math.min(70, c11TrapStacks * 10);
    if (c11Blocked) {
      spawnBurst(nx, ny, '#38bdf8', 12);
      spawnFloatingText(nx, ny - 0.3, 'DEFENSE SCRIPT!', '#38bdf8');
      pushLog('DEFENSE SCRIPT BLOCKED DEBUFF!');
    } else {
      applyStatusToEntity(active, {
        kind: 'phase_debuff',
        value: 25,
        turns: 3,
        skipFirstTick: true,
      });
      spawnFloatingText(nx, ny - 0.3, '⚠ TRAP! SKILLS +2 CD!', '#f472b6');
      pushLog(
        scrambledCount > 0
          ? `⚠ Scramble Pad Trap scrambled ${active.name}'s Skills 2–5 (+2 CD) & lowered DEF/WIL (3t)!`
          : `⚠ Scramble Pad Trap lowered ${active.name}'s DEF/WIL (3t)!`,
      );
    }
    skipCooldownTickRef.current = true;
  }

  if (active.hp < 1) {
    active.hp = 1;
  }
  return {forceEndTurn};
}

// ============================================================================
// FLOOR DESCENT TRANSITION
// ============================================================================

export function descendToNextFloor(params: {
  ctx: CombatContext;
  bonuses: TownBonuses;
  justUsedCooldownSlots: Set<string>;
  onResetRadarForFloor: (dir: {dx: number; dy: number}) => void;
  onTriggerFloor100Cutscene: () => void;
  onAdvanceLevelAndScore: (nextFloor: number, floorBonus: number) => void;
}): void {
  const {
    ctx,
    bonuses,
    justUsedCooldownSlots,
    onResetRadarForFloor,
    onTriggerFloor100Cutscene,
    onAdvanceLevelAndScore,
  } = params;
  const {
    sim,
    spawnFloatingText,
    pushLog,
    updatePartyVisibility,
    recordEncounteredGodBoss,
  } = ctx;

  const clearedFloor = sim.floor;
  const nextFloor = sim.floor + 1;
  sim.stats.floorsCleared = Math.max(sim.stats.floorsCleared, clearedFloor);
  sim.party.forEach((member) => {
    if (member.hp > 0) {
      const stairHeal = Math.max(4, Math.round(member.maxHp * 0.35));
      applyHeal(member, stairHeal);
      if (bonuses.firewallTurretShieldPct > 0) {
        const shd = Math.max(
          4,
          Math.round((member.maxHp * bonuses.firewallTurretShieldPct) / 100),
        );
        member.shieldHp = Math.max(member.shieldHp, shd);
        member.shieldMaxHp = Math.max(member.shieldMaxHp, shd);
      }
    }
  });
  const prevDryFloors = sim.floorsWithoutRelic;
  const generated = generateFloor(nextFloor, {
    targetDepth: sim.targetDepth,
    overclockStatMult: bonuses.overclockEnemyStatMult,
    activeOverclockTier: bonuses.activeOverclockTier,
    starterLevel: getRunStarterLevel(sim.party),
    baseRelicSpawnChance: bonuses.baseRelicSpawnChance,
    floorsWithoutRelic: prevDryFloors,
    themeRunTypes: sim.activeThemeTypes,
    usedPseudoBossIds: sim.usedPseudoBossIds,
    usedLegendBossIds: sim.usedLegendBossIds,
  });
  const floorProto = sim.activePrototypeMod
    ? PROTOTYPE_MODS[sim.activePrototypeMod]
    : null;
  if (floorProto && floorProto.enemyHpMult !== 1) {
    for (const en of generated.enemies) {
      en.maxHp = Math.max(10, Math.round(en.maxHp * floorProto.enemyHpMult));
      en.hp = en.maxHp;
    }
  }
  const nextBossLead = generated.enemies.find((e) => e.isBoss);
  if (nextBossLead) {
    if (
      PSEUDO_IDS.includes(nextBossLead.speciesId) &&
      !sim.usedPseudoBossIds.includes(nextBossLead.speciesId)
    ) {
      sim.usedPseudoBossIds.push(nextBossLead.speciesId);
    } else if (
      LEGENDARY_IDS.includes(nextBossLead.speciesId) &&
      !sim.usedLegendBossIds.includes(nextBossLead.speciesId)
    ) {
      sim.usedLegendBossIds.push(nextBossLead.speciesId);
    }
  }
  const tileSize = getConfig('tileSize');
  sim.floor = nextFloor;
  if (!generated.map.isBossArenaFloor) {
    sim.floorsWithoutRelic =
      generated.map.nextFloorsWithoutRelic ??
      (generated.chests.length > 0 ? 0 : prevDryFloors + 1);
  }
  sim.map = generated.map;
  sim.enemies = generated.enemies;
  sim.pickups = generated.pickups;
  sim.chests = generated.chests;
  sim.traps = generated.traps;
  justUsedCooldownSlots.clear();
  sim.party.forEach((m) => {
    for (const sl of m.equippedMoves) {
      if (sl) sl.cooldown = 0;
    }
  });
  ensureSpeciesSpritesLoaded(collectActiveSimSpeciesIds(sim), {priority: true});
  sim.firstStrikeActive = false;
  sim.projectiles = [];
  sim.particles = [];
  sim.radarPulses = [];
  clearAttackVfx(sim.attackVfx);
  sim.leaderPrevPos = null;
  sim.leaderTrail = [{gx: generated.map.spawn.gx, gy: generated.map.spawn.gy}];
  sim.lastPlayerAttackedEnemyId = null;
  sim.lockedTargetId = null;
  sim.stepsSinceRespawn = 0;
  sim.party.forEach((m) => {
    m.wanderTarget = null;
  });
  sim.player.gx = generated.map.spawn.gx;
  sim.player.gy = generated.map.spawn.gy;
  sim.player.vx = generated.map.spawn.gx;
  sim.player.vy = generated.map.spawn.gy;
  syncMonsterAnimPosition(
    sim.player.anim,
    generated.map.spawn.gx,
    generated.map.spawn.gy,
  );
  if (isBossFloor(nextFloor, sim.targetDepth)) {
    sim.player.lastDir = {dx: 0, dy: -1};
  }
  onResetRadarForFloor({...sim.player.lastDir});
  placePartyFollowersNearLeader(
    generated.map,
    generated.enemies,
    sim.party,
    sim.activeIndex,
    generated.map.spawn.gx,
    generated.map.spawn.gy,
    sim.player.facing,
  );
  sim.scoutedStairs = false;
  sim.scoutedChestUids = new Set<string>();
  updatePartyVisibility(sim);
  sim.camera = {
    x: (generated.map.spawn.gx + 0.5) * tileSize,
    y: (generated.map.spawn.gy + 0.5) * tileSize,
  };
  const reducedBonus = Math.max(
    1,
    Math.round(25 * getConfig('codeEchoDropMultiplier')),
  );
  const relayFloorBonus = bonuses.echoRelayCePerFloor;
  const floorBonus =
    Math.max(1, Math.round(reducedBonus * getRunCeMultiplier(sim, bonuses))) +
    relayFloorBonus;
  sim.stats.echoesCollected += floorBonus;
  if (relayFloorBonus > 0) {
    spawnFloatingText(
      sim.player.gx,
      sim.player.gy - 0.15,
      `+${relayFloorBonus} CE RELAY!`,
      '#e879f9',
    );
  }
  onAdvanceLevelAndScore(nextFloor, floorBonus);

  const prevPcbTheme = getPcbTheme(clearedFloor, sim.targetDepth);
  const nextPcbTheme = getPcbTheme(nextFloor, sim.targetDepth);
  const nextRangeLabel = getPcbFloorRangeLabel(nextFloor, sim.targetDepth);
  const enteredNewZone = prevPcbTheme.id !== nextPcbTheme.id;

  if (isBossFloor(nextFloor, sim.targetDepth)) {
    const bossMon = generated.enemies.find((e) => e.isBoss);
    const bossSp = bossMon ? getSpecies(bossMon.speciesId) : null;
    if (nextFloor === GOD_GAUNTLET_FLOOR) {
      const newlyLogged = recordEncounteredGodBoss(GOD_PHASE_IDS[0]);
      pushLog(
        newlyLogged
          ? `Floor 100 God Gauntlet: ${bossMon?.name ?? 'Aethel-Prime'} encountered & logged in PNGDex!`
          : `Floor 100 God Gauntlet: ${bossMon?.name ?? 'Aethel-Prime'}!`,
      );
      if (!sim.floor100IntroSeen) {
        sim.floor100IntroSeen = true;
        onTriggerFloor100Cutscene();
      }
    } else if (nextFloor >= sim.targetDepth) {
      const tierPrefix =
        bossSp?.rarityCategory === 'Legend'
          ? 'Legendary Finale Boss'
          : bossSp?.rarityCategory === 'Pseudo'
            ? 'Pseudo Finale Boss'
            : 'Apex Finale Boss';
      pushLog(
        `Floor ${nextFloor}/${sim.targetDepth} ${tierPrefix}: ${bossMon ? bossMon.name : 'Boss'}!`,
      );
    } else {
      const tierPrefix =
        bossSp?.rarityCategory === 'Legend'
          ? 'Legendary Boss Arena'
          : bossSp?.rarityCategory === 'Pseudo'
            ? 'Pseudo Boss Arena'
            : 'Mini-Boss Arena';
      pushLog(
        `Floor ${nextFloor}/${sim.targetDepth} ${tierPrefix}: ${bossMon ? bossMon.name : 'Boss'}!`,
      );
    }
    if (enteredNewZone) {
      pushLog(`Entered ${nextPcbTheme.sectorName} (${nextRangeLabel})!`);
      spawnFloatingText(
        sim.player.gx,
        sim.player.gy - 0.5,
        `${nextPcbTheme.shortLabel} PCB SECTOR!`,
        '#facc15',
      );
    }
    gameAudio.playLevelUpStinger();
  } else {
    if (enteredNewZone) {
      pushLog(
        `Entered ${nextPcbTheme.sectorName} (${nextRangeLabel})! (+35% Party HP)`,
      );
      spawnFloatingText(
        sim.player.gx,
        sim.player.gy - 0.5,
        `${nextPcbTheme.shortLabel} PCB SECTOR!`,
        '#38bdf8',
      );
      gameAudio.playPowerupChime();
    } else {
      pushLog(
        `Descended to Floor ${nextFloor}/${sim.targetDepth} (+35% Party HP)!`,
      );
      gameAudio.playConfirmSelect();
    }
    if (generated.map.relicSpawned) {
      const resetBasePct = bonuses.baseRelicSpawnChancePct;
      pushLog(
        prevDryFloors > 0
          ? `Cyber Data Chest detected on Floor ${nextFloor}! (Relic Signal reset to ${resetBasePct}% base)`
          : `Relic Signal locked — Cyber Data Chest detected on Floor ${nextFloor}!`,
      );
      spawnFloatingText(
        sim.player.gx,
        sim.player.gy - 0.85,
        'RELIC SIGNAL LOCKED!',
        '#10b981',
      );
    } else {
      const nextOddsPct = Math.round(
        getEffectiveRelicSpawnChance(
          bonuses.baseRelicSpawnChance,
          sim.floorsWithoutRelic,
        ) * 100,
      );
      pushLog(
        `No Cyber Data Chest detected — Relic Signal boosted to ${nextOddsPct}% for next floor.`,
      );
    }
    if (nextFloor >= TRAP_START_FLOOR && !sim.hasWarnedTraps) {
      sim.hasWarnedTraps = true;
      pushLog(
        '⚠ Deep Sector Warning: Hidden PCB Traps detected on Floors 31+!',
      );
      spawnFloatingText(
        sim.player.gx,
        sim.player.gy - 1.15,
        '⚠ HIDDEN PCB TRAPS ACTIVE!',
        '#f59e0b',
      );
    }
  }
  applyFloorEntryRelicEffects(ctx, clearedFloor);
  syncPlayerCombatSpeedState(sim, true);
}

// ============================================================================
// PER-FRAME 60FPS ANIMATION, PARTICLE, CAMERA & VFX TICKER
// ============================================================================

export function spawnAmbientIdleParticle(
  sim: SimState,
  speciesId: number,
  isFinalBoss: boolean,
  vx: number,
  vy: number,
  footprintSize = 1,
  bossPhase: 1 | 2 | 3 = 1,
): void {
  if (sim.particles.length >= MAX_PARTICLES - 15) return;
  const style = getMonsterParticleStyle(speciesId, isFinalBoss, bossPhase);
  const tileSize = getConfig('tileSize');
  const footW = footprintSize * tileSize;
  const footH = footprintSize * tileSize;
  const cx = vx * tileSize + footW * 0.5;
  const cy = vy * tileSize + footH * 0.52;
  const color =
    style.idleColors[Math.floor(Math.random() * style.idleColors.length)];

  let px = cx + (Math.random() - 0.5) * (footW * 0.56);
  let py = cy + (Math.random() - 0.5) * (footH * 0.44);
  let pvx = (Math.random() - 0.5) * 14;
  let pvy = -(16 + Math.random() * 20);
  let maxLife = 0.45 + Math.random() * 0.3;
  let size = 3;

  switch (style.idleMotion) {
    case 'bubble':
      py = vy * tileSize + footH * 0.72;
      pvy = -(20 + Math.random() * 18);
      break;
    case 'ember':
      pvy = -(28 + Math.random() * 24);
      pvx = (Math.random() - 0.5) * 20;
      size = 2 + Math.floor(Math.random() * 2);
      break;
    case 'spark':
      pvx = (Math.random() - 0.5) * 65;
      pvy = (Math.random() - 0.5) * 55;
      maxLife = 0.22 + Math.random() * 0.14;
      break;
    case 'spore':
      py = vy * tileSize + footH * 0.65;
      pvy = 10 + Math.random() * 16;
      pvx = (Math.random() - 0.5) * 18;
      break;
    case 'glint':
      pvx = 0;
      pvy = -6;
      maxLife = 0.28 + Math.random() * 0.16;
      size = 4;
      break;
    case 'steam':
      px = cx + (Math.random() - 0.5) * 14;
      py = vy * tileSize + footH * 0.24;
      pvx = (Math.random() - 0.5) * 14;
      pvy = -(24 + Math.random() * 18);
      size = 4;
      break;
    case 'wisp':
      pvx = (Math.random() - 0.5) * 24;
      pvy = -(12 + Math.random() * 16);
      maxLife = 0.55 + Math.random() * 0.28;
      break;
    case 'glitch':
      pvx = (Math.random() >= 0.5 ? 1 : -1) * (35 + Math.random() * 30);
      pvy = (Math.random() - 0.5) * 16;
      maxLife = 0.2 + Math.random() * 0.12;
      break;
    case 'data':
      pvx = (Math.random() - 0.5) * 22;
      pvy = -(14 + Math.random() * 14);
      size = 2;
      break;
    case 'overlord':
      px = cx + (Math.random() - 0.5) * (footW * 0.72);
      py = vy * tileSize + footH * (0.35 + Math.random() * 0.5);
      pvx = (Math.random() - 0.5) * 22;
      pvy = -(28 + Math.random() * 34);
      size = bossPhase >= 3 ? 4 : 3;
      maxLife = 0.52 + Math.random() * 0.3;
      break;
    default:
      pvy = -(14 + Math.random() * 18);
      break;
  }

  sim.particles.push({x: px, y: py, vx: pvx, vy: pvy, life: 0, maxLife, color, size});
}

export function tickDungeonVisualsOnly(sim: SimState, dt: number): void {
  if (sim.player.lungeTimer > 0) {
    sim.player.lungeTimer = Math.max(0, sim.player.lungeTimer - dt);
  } else {
    sim.player.lungeX = 0;
    sim.player.lungeY = 0;
  }
  if (sim.player.hitFlash > 0) {
    sim.player.hitFlash = Math.max(0, sim.player.hitFlash - dt);
  }
  if (sim.player.evolutionFlash > 0) {
    sim.player.evolutionFlash = Math.max(0, sim.player.evolutionFlash - dt);
  }
  if (sim.shake.timer > 0) {
    sim.shake.timer = Math.max(0, sim.shake.timer - dt);
  } else {
    sim.shake.intensity = 0;
  }
  if (sim.phaseFlash.timer > 0) {
    sim.phaseFlash.timer = Math.max(0, sim.phaseFlash.timer - dt);
  }
  if (sim.bossStageBanner) {
    sim.bossStageBanner.timer = Math.max(0, sim.bossStageBanner.timer - dt);
    if (sim.bossStageBanner.timer <= 0) sim.bossStageBanner = null;
  }
  for (let i = sim.particles.length - 1; i >= 0; i--) {
    const p = sim.particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) sim.particles.splice(i, 1);
    else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }
  }
  for (let i = sim.projectiles.length - 1; i >= 0; i--) {
    const pr = sim.projectiles[i];
    pr.life += dt;
    if (pr.life >= pr.maxLife) sim.projectiles.splice(i, 1);
  }
  for (let i = sim.radarPulses.length - 1; i >= 0; i--) {
    const rp = sim.radarPulses[i];
    rp.life += dt;
    if (rp.life >= rp.maxLife) sim.radarPulses.splice(i, 1);
  }
  updateAttackVfx(sim.attackVfx, dt);
  for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
    const ft = sim.floatingTexts[i];
    if (ft.delay > 0) {
      ft.delay = Math.max(0, ft.delay - dt);
      continue;
    }
    ft.life += dt;
    ft.y -= 28 * dt;
    if (ft.life >= ft.maxLife) sim.floatingTexts.splice(i, 1);
  }
}

export function tickDungeonEntitiesAndCamera(params: {
  sim: SimState;
  dt: number;
  isTutorialLiveCanvas: boolean;
  isPinchActive: boolean;
  spawnStepParticles: CombatContext['spawnStepParticles'];
}): void {
  const {sim, dt, isTutorialLiveCanvas, isPinchActive, spawnStepParticles} =
    params;

  const updateEntityTrailAndIdle = (
    anim: MonsterAnimState,
    speciesId: number,
    isFinalBoss: boolean,
    vx: number,
    vy: number,
    gx: number,
    gy: number,
    facing: 'left' | 'right',
    footprintSize: number,
    isMoving: boolean,
    justLanded: boolean,
    isVisibleOnMap: boolean,
    animCtx?: MonsterAnimContext,
  ) => {
    if (!isVisibleOnMap) return;
    const bossPhase = animCtx?.bossPhase ?? 1;

    if (isMoving) {
      anim.afterimageTimer -= dt;
      if (anim.afterimageTimer <= 0) {
        const tf = computeMonsterAnimTransform(
          speciesId,
          isFinalBoss,
          sim.elapsed,
          anim,
          animCtx,
        );
        if (tf.showAfterimage) {
          anim.afterimageTimer = 0.036;
          anim.afterimages.push({
            x: vx,
            y: vy,
            life: 0,
            maxLife: 0.22,
            color: tf.trailColor,
            facing,
            scaleX: tf.scaleX,
            scaleY: tf.scaleY,
            rotation: tf.rotation,
            offsetX: tf.offsetX,
            offsetY: tf.offsetY,
          });
          if (anim.afterimages.length > MAX_ANIM_AFTERIMAGES) {
            anim.afterimages.shift();
          }
        }
      }
    }

    if (justLanded) {
      spawnStepParticles(
        speciesId,
        isFinalBoss,
        gx,
        gy,
        anim.moveDirX,
        anim.moveDirY,
        footprintSize,
        true,
        bossPhase,
      );
    }

    anim.ambientTimer -= dt;
    if (anim.ambientTimer <= 0) {
      const pStyle = getMonsterParticleStyle(speciesId, isFinalBoss, bossPhase);
      anim.ambientTimer = pStyle.idleInterval * (0.75 + Math.random() * 0.6);
      spawnAmbientIdleParticle(
        sim,
        speciesId,
        isFinalBoss,
        vx,
        vy,
        footprintSize,
        bossPhase,
      );
    }
  };

  const leaderStep = advanceMonsterAnim(
    sim.player.anim,
    dt,
    sim.player.gx,
    sim.player.gy,
  );
  sim.player.vx = leaderStep.visualX;
  sim.player.vy = leaderStep.visualY;

  const leaderPartyMon = sim.party[sim.activeIndex];
  if (leaderPartyMon && leaderPartyMon.hp > 0) {
    updateEntityTrailAndIdle(
      sim.player.anim,
      leaderPartyMon.speciesId,
      false,
      sim.player.vx,
      sim.player.vy,
      sim.player.gx,
      sim.player.gy,
      sim.player.facing,
      1,
      leaderStep.isMoving,
      leaderStep.justLanded,
      true,
    );
  }

  sim.party.forEach((member, idx) => {
    if (idx === sim.activeIndex) {
      member.gx = sim.player.gx;
      member.gy = sim.player.gy;
      member.vx = sim.player.vx;
      member.vy = sim.player.vy;
      member.facing = sim.player.facing;
      return;
    }
    if (member.hp <= 0) return;
    const fStep = advanceMonsterAnim(member.anim, dt, member.gx, member.gy);
    member.vx = fStep.visualX;
    member.vy = fStep.visualY;
    updateEntityTrailAndIdle(
      member.anim,
      member.speciesId,
      false,
      member.vx,
      member.vy,
      member.gx,
      member.gy,
      member.facing,
      1,
      fStep.isMoving,
      fStep.justLanded,
      Boolean(sim.map.visible[member.gy]?.[member.gx]),
    );
    if (member.lungeTimer > 0) {
      member.lungeTimer = Math.max(0, member.lungeTimer - dt);
    } else {
      member.lungeX = 0;
      member.lungeY = 0;
    }
    if (member.flashTimer > 0) {
      member.flashTimer = Math.max(0, member.flashTimer - dt);
    }
    if (member.evolutionFlash > 0) {
      member.evolutionFlash = Math.max(0, member.evolutionFlash - dt);
    }
  });

  for (const enemy of sim.enemies) {
    if (enemy.hp <= 0) continue;
    const eStep = advanceMonsterAnim(enemy.anim, dt, enemy.gx, enemy.gy);
    enemy.vx = eStep.visualX;
    enemy.vy = eStep.visualY;
    const sz = enemy.size || 1;
    let anyEnemyVis = false;
    for (let oy = 0; oy < sz && !anyEnemyVis; oy++) {
      for (let ox = 0; ox < sz; ox++) {
        if (sim.map.visible[enemy.gy + oy]?.[enemy.gx + ox]) {
          anyEnemyVis = true;
          break;
        }
      }
    }
    updateEntityTrailAndIdle(
      enemy.anim,
      enemy.speciesId,
      Boolean(enemy.isFinalBoss),
      enemy.vx,
      enemy.vy,
      enemy.gx,
      enemy.gy,
      enemy.facing,
      sz,
      eStep.isMoving,
      eStep.justLanded,
      anyEnemyVis,
      {
        bossPhase: enemy.bossPhase,
        isMiniBoss: Boolean(enemy.isMiniBoss),
        hpRatio: enemy.hp / Math.max(1, enemy.maxHp),
      },
    );
    if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    if (enemy.lungeTimer > 0) {
      enemy.lungeTimer = Math.max(0, enemy.lungeTimer - dt);
    } else {
      enemy.lungeX = 0;
      enemy.lungeY = 0;
    }
  }

  const tileSize = getConfig('tileSize');
  const targetCamX = isTutorialLiveCanvas
    ? 6.45 * tileSize
    : (sim.player.vx + 0.5) * tileSize;
  const targetCamY = isTutorialLiveCanvas
    ? 5.35 * tileSize
    : (sim.player.vy + 0.5) * tileSize;
  const camAlpha = Math.min(1, dt * getConfig('cameraLerpSpeed'));
  sim.camera.x += (targetCamX - sim.camera.x) * camAlpha;
  sim.camera.y += (targetCamY - sim.camera.y) * camAlpha;

  if (!isPinchActive) {
    const zoomAlpha = Math.min(1, 1 - Math.exp(-16 * dt));
    sim.cameraZoom += (sim.targetZoom - sim.cameraZoom) * zoomAlpha;
    if (Math.abs(sim.targetZoom - sim.cameraZoom) < 0.002) {
      sim.cameraZoom = sim.targetZoom;
    }
  }

  tickDungeonVisualsOnly(sim, dt);
}
