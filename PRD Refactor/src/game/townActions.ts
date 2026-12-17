// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Controller: `TownManager` Actions.
 * Pure Town Hub state transitions (tile painting/erasing, building placement/move/upgrade,
 * worker staffing, Kennel squad editing, Move Compiler loadouts, Street Events & Signal Trader).
 */
import {
  getSpecies,
  isUntameableSpecies,
} from '../../gameData';
import {
  getLearnableMovesForSlot,
  getMove,
  isHealMove,
  isMoveUpgradeable,
  NEUTRAL_BASIC_STRIKE_ID,
} from '../../movesData';
import {
  BOOT_RELIC_REROLL_COST,
  BUILDING_DEFS,
  BuildingType,
  canPlaceBuildingAt,
  canPlaceDecorAt,
  clampPlacementOrigin,
  createUnlockEntry,
  DECOR_DEFS,
  DecorTileType,
  getBootRelicPrice,
  getBuildingAtTile,
  getBuildingFootprint,
  getBuildingUpgradeCost,
  getCustomMoveSlotsForSpecies,
  getDecorAtTile,
  getMaxKennelStartingSlots,
  getUnlockedSectorBounds,
  getUnlockUid,
  isPortalTile,
  isTileUnlocked,
  MAX_BUILDING_LEVEL,
  PlacedBuilding,
  PROTOTYPE_MODS,
  PrototypeModId,
  ROAD_DEFS,
  RoadTileType,
  rollKioskDiscountItem,
  rollTraderRelicsFromDiscovered,
  StreetEvent,
  tileKey,
  TownSaveState,
} from '../../townData';
import {
  getRelicLoreMeta,
  normalizeRelicCodexId,
  RELIC_CODEX_ORDER,
  RELIC_LORE_META,
} from './relicLore';

export interface TownActionResult {
  nextSave: TownSaveState | null;
  toast?: string;
  sfx?: 'click' | 'confirm' | 'error' | 'levelup' | 'powerup' | 'coin';
  popup?: {wx: number; wy: number; text: string; color: string; maxLife: number};
  placedBuildingId?: string;
  clearPlacing?: boolean;
}

export function applyTownTileTool(params: {
  save: TownSaveState;
  gx: number;
  gy: number;
  eraseMode: boolean;
  paintingRoad: RoadTileType | null;
  paintingDecor: DecorTileType | null;
  placingType: BuildingType | null;
}): TownActionResult {
  const {save, gx, gy, eraseMode, paintingRoad, paintingDecor, placingType} =
    params;
  const bounds = getUnlockedSectorBounds(save);
  if (!isTileUnlocked(gx, gy, bounds)) {
    if (paintingRoad || paintingDecor || placingType) {
      return {
        nextSave: null,
        sfx: 'error',
        toast: `Sector locked! Clear Floor ${bounds.nextMilestone ?? 75}F to reclaim outer silicon.`,
      };
    }
    return {nextSave: null};
  }
  if (isPortalTile(gx, gy)) return {nextSave: null};
  if (getBuildingAtTile(save.buildings, gx, gy)) return {nextSave: null};
  const k = tileKey(gx, gy);

  if (eraseMode) {
    const existingDecorHit = getDecorAtTile(save.decor, gx, gy);
    const existingRoad = save.roads?.[k];
    if (!existingRoad && !existingDecorHit) return {nextSave: null};
    if (existingDecorHit && existingRoad) {
      const refund = DECOR_DEFS[existingDecorHit.type].refund;
      const nextDecor = {...(save.decor ?? {})};
      delete nextDecor[existingDecorHit.key];
      return {
        nextSave: {
          ...save,
          bankedCodeEchoes: save.bankedCodeEchoes + refund,
          decor: nextDecor,
        },
        sfx: 'click',
      };
    }
    const refund = existingDecorHit
      ? DECOR_DEFS[existingDecorHit.type].refund
      : ROAD_DEFS[existingRoad!].refund;
    const nextRoads = {...(save.roads ?? {})};
    const nextDecor = {...(save.decor ?? {})};
    if (existingDecorHit) delete nextDecor[existingDecorHit.key];
    else delete nextRoads[k];
    return {
      nextSave: {
        ...save,
        bankedCodeEchoes: save.bankedCodeEchoes + refund,
        roads: nextRoads,
        decor: nextDecor,
      },
      sfx: 'click',
    };
  }

  if (paintingRoad) {
    const existingRoad = save.roads?.[k];
    if (existingRoad === paintingRoad) return {nextSave: null};
    const def = ROAD_DEFS[paintingRoad];
    const prevRefund = existingRoad ? ROAD_DEFS[existingRoad].refund : 0;
    const existingDecorHit = getDecorAtTile(save.decor, gx, gy);
    const keepArchway = Boolean(
      existingDecorHit && DECOR_DEFS[existingDecorHit.type].roadPassable,
    );
    const decorRefund =
      existingDecorHit && !keepArchway
        ? DECOR_DEFS[existingDecorHit.type].refund
        : 0;
    const netCost = Math.max(0, def.cost - prevRefund - decorRefund);
    if (save.bankedCodeEchoes < netCost) {
      return {
        nextSave: null,
        sfx: 'error',
        toast: `Need ${def.cost} CE to paint ${def.name}!`,
      };
    }
    const nextRoads = {...(save.roads ?? {}), [k]: paintingRoad};
    const nextDecor = {...(save.decor ?? {})};
    if (existingDecorHit && !keepArchway) {
      delete nextDecor[existingDecorHit.key];
    }
    return {
      nextSave: {
        ...save,
        bankedCodeEchoes: save.bankedCodeEchoes - netCost,
        roads: nextRoads,
        decor: nextDecor,
      },
      sfx: 'click',
    };
  }

  if (paintingDecor) {
    const def = DECOR_DEFS[paintingDecor];
    const snapped = clampPlacementOrigin(gx, gy, def.width, def.height, bounds);
    const originKey = tileKey(snapped.gx, snapped.gy);
    if (save.decor?.[originKey] === paintingDecor) return {nextSave: null};
    if (!canPlaceDecorAt(save, paintingDecor, snapped.gx, snapped.gy, bounds)) {
      return {
        nextSave: null,
        sfx: 'error',
        toast: def.roadPassable
          ? `Need open ${def.width}×${def.height} tiles (roads/conduits OK!) for ${def.name}.`
          : `Need clear ${def.width}×${def.height} ground tiles for ${def.name}!`,
      };
    }
    const existingAtOrigin = save.decor?.[originKey];
    const prevRefund = existingAtOrigin
      ? DECOR_DEFS[existingAtOrigin].refund
      : 0;
    const netCost = Math.max(0, def.cost - prevRefund);
    if (save.bankedCodeEchoes < netCost) {
      return {
        nextSave: null,
        sfx: 'error',
        toast: `Need ${def.cost} CE to place ${def.name}!`,
      };
    }
    return {
      nextSave: {
        ...save,
        bankedCodeEchoes: save.bankedCodeEchoes - netCost,
        decor: {...(save.decor ?? {}), [originKey]: paintingDecor},
      },
      sfx: 'confirm',
    };
  }

  return {nextSave: null};
}

export function commitPlaceBuilding(
  save: TownSaveState,
  targetType: BuildingType,
  gx: number,
  gy: number,
): TownActionResult {
  const bounds = getUnlockedSectorBounds(save);
  const fp = getBuildingFootprint(targetType);
  const snapped = clampPlacementOrigin(gx, gy, fp.w, fp.h, bounds);
  if (
    !canPlaceBuildingAt(
      save.buildings,
      snapped.gx,
      snapped.gy,
      null,
      fp.w,
      fp.h,
      bounds,
    )
  ) {
    return {
      nextSave: null,
      sfx: 'error',
      toast: `${fp.w}×${fp.h} plot overlaps locked silicon, the Portal, or another building!`,
    };
  }
  const cost = getBuildingUpgradeCost(targetType, 0);
  if (cost === null || save.bankedCodeEchoes < cost) {
    return {
      nextSave: null,
      sfx: 'error',
      clearPlacing: true,
      toast: `Not enough Code Echoes (need ${cost ?? 0} CE)!`,
    };
  }
  const newBld: PlacedBuilding = {
    id: `bld_${targetType}`,
    type: targetType,
    gx: snapped.gx,
    gy: snapped.gy,
    level: 1,
  };
  const nextRoads = {...(save.roads ?? {})};
  const nextDecor = {...(save.decor ?? {})};
  let clearedRefund = 0;
  for (let dy = 0; dy < fp.h; dy++) {
    for (let dx = 0; dx < fp.w; dx++) {
      const tx = snapped.gx + dx;
      const ty = snapped.gy + dy;
      const k = tileKey(tx, ty);
      if (nextRoads[k]) {
        clearedRefund += ROAD_DEFS[nextRoads[k]].refund;
        delete nextRoads[k];
      }
      const dHit = getDecorAtTile(nextDecor, tx, ty);
      if (dHit) {
        clearedRefund += DECOR_DEFS[dHit.type].refund;
        delete nextDecor[dHit.key];
      }
    }
  }
  return {
    nextSave: {
      ...save,
      bankedCodeEchoes: save.bankedCodeEchoes - cost + clearedRefund,
      activeOverclockTier:
        targetType === 'overclock_spire' ? 1 : save.activeOverclockTier ?? 0,
      colosseumTrialReady:
        targetType === 'mainframe_colosseum' ? true : save.colosseumTrialReady,
      kioskDiscountItem:
        targetType === 'data_kiosk'
          ? rollKioskDiscountItem(1, 0)
          : save.kioskDiscountItem,
      buildings: [...save.buildings, newBld],
      roads: nextRoads,
      decor: nextDecor,
    },
    placedBuildingId: newBld.id,
    clearPlacing: true,
    sfx: 'levelup',
    toast:
      targetType === 'overclock_spire'
        ? 'Built Overclock Spire (Lv.1)! Connect road/conduit to Portal for +10% efficiency!'
        : targetType === 'depth_resonator'
          ? 'Built Depth Resonator (Lv.1)! Choose any delve depth up to 50F!'
          : `Built ${BUILDING_DEFS[targetType].name} (${fp.w}×${fp.h}, Lv.1)! Link via Road/Conduit to Portal for +10% efficiency!`,
  };
}

export function commitMoveBuilding(
  save: TownSaveState,
  pickedId: string,
  gx: number,
  gy: number,
): TownActionResult {
  const bounds = getUnlockedSectorBounds(save);
  const movingBld = save.buildings.find((b) => b.id === pickedId);
  const fp = movingBld ? getBuildingFootprint(movingBld.type) : {w: 2, h: 2};
  const snapped = clampPlacementOrigin(gx, gy, fp.w, fp.h, bounds);
  if (
    !canPlaceBuildingAt(
      save.buildings,
      snapped.gx,
      snapped.gy,
      pickedId,
      fp.w,
      fp.h,
      bounds,
    )
  ) {
    return {
      nextSave: null,
      sfx: 'error',
      toast: `${fp.w}×${fp.h} plot overlaps locked silicon, the Portal, or another building!`,
    };
  }
  const nextRoads = {...(save.roads ?? {})};
  const nextDecor = {...(save.decor ?? {})};
  let clearedRefund = 0;
  for (let dy = 0; dy < fp.h; dy++) {
    for (let dx = 0; dx < fp.w; dx++) {
      const tx = snapped.gx + dx;
      const ty = snapped.gy + dy;
      const k = tileKey(tx, ty);
      if (nextRoads[k]) {
        clearedRefund += ROAD_DEFS[nextRoads[k]].refund;
        delete nextRoads[k];
      }
      const dHit = getDecorAtTile(nextDecor, tx, ty);
      if (dHit) {
        clearedRefund += DECOR_DEFS[dHit.type].refund;
        delete nextDecor[dHit.key];
      }
    }
  }
  return {
    nextSave: {
      ...save,
      bankedCodeEchoes: save.bankedCodeEchoes + clearedRefund,
      buildings: save.buildings.map((b) =>
        b.id === pickedId ? {...b, gx: snapped.gx, gy: snapped.gy} : b,
      ),
      roads: nextRoads,
      decor: nextDecor,
    },
    placedBuildingId: pickedId,
    sfx: 'confirm',
    toast: movingBld
      ? `Moved ${BUILDING_DEFS[movingBld.type].name} to (${snapped.gx + 1}, ${snapped.gy + 1})!`
      : undefined,
  };
}

export function commitToggleSquadMember(
  save: TownSaveState,
  kennelLevel: number,
  speciesId: number,
): TownActionResult {
  if (isUntameableSpecies(speciesId)) return {nextSave: null};
  const maxSlots = getMaxKennelStartingSlots(kennelLevel);
  const canonicalUid = getUnlockUid(speciesId);
  const entry = save.kennelRoster.find((m) => m.speciesId === speciesId);
  if (!entry) return {nextSave: null};
  const currentSquad = save.activeSquadIds.slice(0, maxSlots);
  const isInSquad = currentSquad.includes(canonicalUid);
  const sp = getSpecies(speciesId);

  if (isInSquad) {
    if (currentSquad.length <= 1) {
      return {
        nextSave: null,
        sfx: 'error',
        toast:
          maxSlots === 1
            ? 'Slot 1 Starter is required! Select another monster to swap your Starter.'
            : 'Your starting squad must have at least 1 PNGMon!',
      };
    }
    return {
      nextSave: {
        ...save,
        activeSquadIds: save.activeSquadIds
          .slice(0, maxSlots)
          .filter((id) => id !== canonicalUid),
      },
      sfx: 'click',
    };
  }

  if (maxSlots === 1) {
    const nextWorkers: Record<string, string[]> = {};
    for (const [bId, list] of Object.entries(save.assignedWorkers ?? {})) {
      const filtered = list.filter((u) => u !== canonicalUid);
      if (filtered.length > 0) nextWorkers[bId] = filtered;
    }
    return {
      nextSave: {
        ...save,
        starterSpeciesId: speciesId,
        activeSquadIds: [canonicalUid],
        assignedWorkers: nextWorkers,
      },
      sfx: 'confirm',
      toast: `Set ${sp.name} as Slot 1 Starter! (Kennel Lv.4 unlocks Slot 2)`,
    };
  }

  if (currentSquad.length >= maxSlots) {
    return {
      nextSave: null,
      sfx: 'error',
      toast:
        kennelLevel < 5
          ? `Starting squad full (${maxSlots}/${maxSlots})! Upgrade Kennel to Lv.5 to unlock Slot 3, or remove a member first.`
          : `Starting squad full (${maxSlots}/${maxSlots})! Remove a member first.`,
    };
  }

  const baseIds = save.activeSquadIds.slice(0, maxSlots);
  if (baseIds.includes(canonicalUid) || baseIds.length >= maxSlots) {
    return {nextSave: null};
  }
  const nextWorkers: Record<string, string[]> = {};
  for (const [bId, list] of Object.entries(save.assignedWorkers ?? {})) {
    const filtered = list.filter((u) => u !== canonicalUid);
    if (filtered.length > 0) nextWorkers[bId] = filtered;
  }
  return {
    nextSave: {
      ...save,
      activeSquadIds: [...baseIds, canonicalUid],
      assignedWorkers: nextWorkers,
    },
    sfx: 'confirm',
  };
}

export function commitCompilerSetMove(
  save: TownSaveState,
  maxMoveUpgrades: number,
  speciesId: number,
  slotIdx: 0 | 1 | 2 | 3 | 4,
  moveId: string | null,
): TownActionResult {
  if (slotIdx === 0) return {nextSave: null};
  const sp = getSpecies(speciesId);
  if (moveId === null) {
    if (slotIdx < 2) return {nextSave: null};
  } else {
    const allowed = getLearnableMovesForSlot(sp.types, slotIdx);
    if (!allowed.some((m) => m.move_id === moveId)) return {nextSave: null};
  }

  const curSlots = getCustomMoveSlotsForSpecies(
    save,
    speciesId,
    maxMoveUpgrades,
  );
  const moves: [string, string, string | null, string | null, string | null] = [
    NEUTRAL_BASIC_STRIKE_ID,
    curSlots[1]!.moveId,
    curSlots[2]?.moveId ?? null,
    curSlots[3]?.moveId ?? null,
    curSlots[4]?.moveId ?? null,
  ];
  const upgrades: [
    string | null,
    string | null,
    string | null,
    string | null,
    string | null,
  ] = [
    save.customMoveLoadouts?.[speciesId]?.upgrades?.[0] ??
      curSlots[0]?.upgradeId ??
      null,
    save.customMoveLoadouts?.[speciesId]?.upgrades?.[1] ??
      curSlots[1]?.upgradeId ??
      null,
    save.customMoveLoadouts?.[speciesId]?.upgrades?.[2] ??
      curSlots[2]?.upgradeId ??
      null,
    save.customMoveLoadouts?.[speciesId]?.upgrades?.[3] ??
      curSlots[3]?.upgradeId ??
      null,
    save.customMoveLoadouts?.[speciesId]?.upgrades?.[4] ??
      curSlots[4]?.upgradeId ??
      null,
  ];

  if (moveId === null) {
    if (slotIdx === 2 || slotIdx === 3 || slotIdx === 4) {
      moves[slotIdx] = null;
      upgrades[slotIdx] = null;
    }
  } else {
    const existingIdx = moves.indexOf(moveId);
    if (existingIdx === slotIdx) return {nextSave: null};
    if (existingIdx >= 0) {
      const displaced = moves[slotIdx];
      if (existingIdx === 1 && (!displaced || !isHealMove(getMove(displaced)))) {
        return {
          nextSave: null,
          sfx: 'error',
          toast: 'Slot 2 is reserved for your Starting Heal Skill!',
        };
      }
      const oldMove = moves[slotIdx];
      const oldUp = upgrades[slotIdx];
      moves[slotIdx] = moves[existingIdx] as string;
      upgrades[slotIdx] = upgrades[existingIdx];
      moves[existingIdx] = oldMove;
      upgrades[existingIdx] = oldUp;
    } else {
      moves[slotIdx] = moveId;
      upgrades[slotIdx] = null;
    }
  }

  return {
    nextSave: {
      ...save,
      customMoveLoadouts: {
        ...save.customMoveLoadouts,
        [speciesId]: {moves, upgrades},
      },
    },
    sfx: 'confirm',
  };
}

export function commitCompilerToggleUpgrade(
  save: TownSaveState,
  maxMoveUpgrades: number,
  speciesId: number,
  slotIdx: 0 | 1 | 2 | 3 | 4,
  upgradeId: string,
): TownActionResult {
  if (slotIdx === 0) return {nextSave: null, sfx: 'error'};
  if (maxMoveUpgrades <= 0) {
    return {
      nextSave: null,
      sfx: 'error',
      toast: 'Upgrade Move Compiler to Lv.2+ to unlock Move Upgrades!',
    };
  }
  const curSlots = getCustomMoveSlotsForSpecies(
    save,
    speciesId,
    maxMoveUpgrades,
  );
  if (!curSlots[slotIdx]) return {nextSave: null};
  if (!isMoveUpgradeable(getMove(curSlots[slotIdx]!.moveId))) {
    return {nextSave: null};
  }
  const moves: [string, string, string | null, string | null, string | null] = [
    curSlots[0]!.moveId,
    curSlots[1]!.moveId,
    curSlots[2]?.moveId ?? null,
    curSlots[3]?.moveId ?? null,
    curSlots[4]?.moveId ?? null,
  ];
  const upgrades: [
    string | null,
    string | null,
    string | null,
    string | null,
    string | null,
  ] = [
    curSlots[0]?.upgradeId ?? null,
    curSlots[1]?.upgradeId ?? null,
    curSlots[2]?.upgradeId ?? null,
    curSlots[3]?.upgradeId ?? null,
    curSlots[4]?.upgradeId ?? null,
  ];

  if (upgrades[slotIdx] === upgradeId) {
    upgrades[slotIdx] = null;
  } else {
    const otherCount = upgrades.filter(
      (u, i) => i !== slotIdx && u !== null,
    ).length;
    if (otherCount >= maxMoveUpgrades) {
      return {
        nextSave: null,
        sfx: 'error',
        toast: `Upgrade limit reached (${maxMoveUpgrades}/${maxMoveUpgrades}). Upgrade Move Compiler or clear another slot!`,
      };
    }
    upgrades[slotIdx] = upgradeId;
  }

  return {
    nextSave: {
      ...save,
      customMoveLoadouts: {
        ...save.customMoveLoadouts,
        [speciesId]: {moves, upgrades},
      },
    },
    sfx: 'powerup',
  };
}

export function commitPacketDropResolution(
  save: TownSaveState,
  ev: StreetEvent,
  tileSize: number,
): TownActionResult {
  const ce = ev.rewardCe ?? 30;
  const discSet = new Set(save.discoveredRelics ?? []);
  const lockedCommons = RELIC_CODEX_ORDER.filter(
    (id) => RELIC_LORE_META[id]?.tier === 'fragment' && !discSet.has(id),
  );
  const rollRelic = lockedCommons.length > 0 && Math.random() < 0.4;
  if (rollRelic) {
    const unlockedId =
      lockedCommons[Math.floor(Math.random() * lockedCommons.length)];
    const relicName = RELIC_LORE_META[unlockedId]?.name ?? unlockedId;
    return {
      nextSave: {
        ...save,
        bankedCodeEchoes: save.bankedCodeEchoes + Math.round(ce * 0.5),
        discoveredRelics: Array.from(
          new Set([...(save.discoveredRelics ?? []), unlockedId]),
        ).sort(),
        activeStreetEvents: (save.activeStreetEvents ?? []).map((item) =>
          item.id === ev.id ? {...item, resolved: true} : item,
        ),
      },
      sfx: 'levelup',
      popup: {
        wx: (ev.gx + 0.5) * tileSize,
        wy: (ev.gy + 0.15) * tileSize,
        text: `RELIC: ${relicName.toUpperCase()}!`,
        color: '#22c55e',
        maxLife: 1.7,
      },
      toast: `Packet Drop unlocked ${unlockedId} (${relicName}) in Relic Codex + ${Math.round(ce * 0.5)} CE!`,
    };
  }
  const giveOrb = Math.random() < 0.55;
  return {
    nextSave: {
      ...save,
      bankedCodeEchoes: save.bankedCodeEchoes + ce,
      pendingCrateOrbs: (save.pendingCrateOrbs ?? 0) + (giveOrb ? 1 : 0),
      pendingCrateChips: (save.pendingCrateChips ?? 0) + (giveOrb ? 0 : 1),
      activeStreetEvents: (save.activeStreetEvents ?? []).map((item) =>
        item.id === ev.id ? {...item, resolved: true} : item,
      ),
    },
    sfx: 'powerup',
    popup: {
      wx: (ev.gx + 0.5) * tileSize,
      wy: (ev.gy + 0.15) * tileSize,
      text: `+${ce} CE & +1 ${giveOrb ? 'ORB' : 'CHIP'}!`,
      color: '#facc15',
      maxLife: 1.6,
    },
    toast: `Opened Packet Drop: +${ce} CE & +1 ${giveOrb ? 'Healing Orb' : 'Attack Boost Chip'} for next delve!`,
  };
}

export function commitSignalTraderPurchase(
  save: TownSaveState,
  action:
    | {kind: 'boot_relic'; codexRelicId: string}
    | {kind: 'reroll_relics'}
    | {kind: 'prototype'; protoId: PrototypeModId}
    | {kind: 'codex_offer'},
): TownActionResult {
  if (action.kind === 'boot_relic') {
    if (save.preloadedRelicId) return {nextSave: null, sfx: 'error'};
    const price = getBootRelicPrice(action.codexRelicId);
    if (save.bankedCodeEchoes < price) {
      return {
        nextSave: null,
        sfx: 'error',
        toast: `Need ${price} CE to Boot-Load ${action.codexRelicId}!`,
      };
    }
    return {
      nextSave: {
        ...save,
        bankedCodeEchoes: save.bankedCodeEchoes - price,
        preloadedRelicId: action.codexRelicId,
        activeStreetEvents: (save.activeStreetEvents ?? []).map((ev) =>
          ev.kind === 'signal_trader' ? {...ev, traderRelicPurchased: true} : ev,
        ),
      },
      sfx: 'levelup',
      toast: `BOOT-LOAD READY: ${getRelicLoreMeta(action.codexRelicId)?.name ?? action.codexRelicId} equipped for next delve!`,
    };
  }

  if (action.kind === 'reroll_relics') {
    if (save.bankedCodeEchoes < BOOT_RELIC_REROLL_COST) {
      return {nextSave: null, sfx: 'error'};
    }
    const curTrader = (save.activeStreetEvents ?? []).find(
      (ev) => ev.kind === 'signal_trader' && !ev.resolved,
    );
    if (!curTrader) return {nextSave: null};
    const exclude = new Set(curTrader.traderRelicIds ?? []);
    const nextRelics = rollTraderRelicsFromDiscovered(
      save.discoveredRelics ?? [],
      exclude,
    );
    return {
      nextSave: {
        ...save,
        bankedCodeEchoes: save.bankedCodeEchoes - BOOT_RELIC_REROLL_COST,
        activeStreetEvents: (save.activeStreetEvents ?? []).map((ev) =>
          ev.id === curTrader.id
            ? {
                ...ev,
                traderRelicIds: nextRelics,
                traderRerollsUsed: (ev.traderRerollsUsed ?? 0) + 1,
              }
            : ev,
        ),
      },
      sfx: 'confirm',
    };
  }

  if (action.kind === 'prototype') {
    const proto = PROTOTYPE_MODS[action.protoId];
    if (!proto || save.activePrototypeMod) return {nextSave: null};
    if (save.bankedCodeEchoes < proto.cost) {
      return {
        nextSave: null,
        sfx: 'error',
        toast: `Need ${proto.cost} CE to install ${proto.name}!`,
      };
    }
    return {
      nextSave: {
        ...save,
        bankedCodeEchoes: save.bankedCodeEchoes - proto.cost,
        activePrototypeMod: action.protoId,
        activeStreetEvents: (save.activeStreetEvents ?? []).map((ev) =>
          ev.kind === 'signal_trader'
            ? {...ev, traderPrototypePurchased: true}
            : ev,
        ),
      },
      sfx: 'powerup',
      toast: `Prototype Armed: ${proto.name} (${proto.summary})`,
    };
  }

  const trader = (save.activeStreetEvents ?? []).find(
    (ev) => ev.kind === 'signal_trader' && !ev.resolved,
  );
  const offer = trader?.traderCodexOffer;
  if (!trader || !offer || offer.claimed) return {nextSave: null};
  if (save.bankedCodeEchoes < offer.cost) {
    return {
      nextSave: null,
      sfx: 'error',
      toast: `Need ${offer.cost} CE for ${offer.label}!`,
    };
  }
  const nextEvents = (save.activeStreetEvents ?? []).map((ev) =>
    ev.id === trader.id && ev.traderCodexOffer
      ? {...ev, traderCodexOffer: {...ev.traderCodexOffer, claimed: true}}
      : ev,
  );
  if (offer.mode === 'decrypt_relic') {
    const rId = normalizeRelicCodexId(String(offer.targetId));
    return {
      nextSave: {
        ...save,
        bankedCodeEchoes: save.bankedCodeEchoes - offer.cost,
        discoveredRelics: Array.from(
          new Set([...(save.discoveredRelics ?? []), rId]),
        ).sort(),
        activeStreetEvents: nextEvents,
      },
      sfx: 'levelup',
      toast: `Signal Trader decrypted: ${offer.label}!`,
    };
  }
  if (offer.mode === 'decrypt_species') {
    const spId = Number(offer.targetId);
    return {
      nextSave: {
        ...save,
        bankedCodeEchoes: save.bankedCodeEchoes - offer.cost,
        discoveredSpeciesIds: Array.from(
          new Set([...(save.discoveredSpeciesIds ?? []), spId]),
        ).sort((a, b) => a - b),
        activeStreetEvents: nextEvents,
      },
      sfx: 'levelup',
      toast: `Signal Trader decrypted: ${offer.label}!`,
    };
  }
  const spId = Number(offer.targetId);
  const already = save.kennelRoster.some((m) => m.speciesId === spId);
  const nextRoster = already
    ? save.kennelRoster
    : [...save.kennelRoster, createUnlockEntry(spId)];
  return {
    nextSave: {
      ...save,
      bankedCodeEchoes: save.bankedCodeEchoes - offer.cost,
      kennelRoster: nextRoster,
      discoveredSpeciesIds: Array.from(
        new Set([...(save.discoveredSpeciesIds ?? []), spId]),
      ).sort((a, b) => a - b),
      activeStreetEvents: nextEvents,
    },
    sfx: 'levelup',
    toast: `Signal Trader decrypted: ${offer.label}!`,
  };
}
