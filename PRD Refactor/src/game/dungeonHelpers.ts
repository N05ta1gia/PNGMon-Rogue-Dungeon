// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Autoload: `DungeonLogic` & `RadarSensor` helpers.
 * Pure, engine-agnostic math, initialization, targeting, radar, and UI focus utilities.
 */
import {getConfig} from '../../constants';
import {
  BASE_MAX_FLOOR,
  buildRoomGrid,
  computeMonsterStats,
  computePartyVisibility,
  createPartyMonster,
  createWildMonster,
  ElementType,
  EMBRAURA_SPECIES_ID,
  findAdjacentTarget,
  findRangedTarget8Way,
  generateFloor,
  getCombatMoveAllowance,
  getDualTypeMultiplier,
  getEffectiveRelicSpawnChance,
  getRunStarterLevel,
  getSpecies,
  getVisibleCombatEnemies,
  GOD_GAUNTLET_FLOOR,
  GOD_PHASE_IDS,
  isUntameableSpecies,
  LEGENDARY_IDS,
  MIN_DELVE_DEPTH,
  PartyMonster,
  placePartyFollowersNearLeader,
  PSEUDO_IDS,
  STARTER_SPECIES_ID,
  TileKind,
  TRAP_START_FLOOR,
  WildMonster,
  FloorMap,
} from '../../gameData';
import {getRunItemStatMultipliers, RunItemStack} from '../../itemsData';
import {
  createMonsterAnimState,
  syncMonsterAnimPosition,
} from '../../monsterAnimations';
import {
  computeStackedMoveModifiers,
  extractMoveSlotIds,
  getEffectiveCombatStats,
  getEffectiveMoveCooldown,
  getMove,
  isHealMove,
  isMoveOffensive,
  isMoveUpgradeable,
  isNegativeStatus,
  isNeutralBasicStrike,
  MOVE_SLOT_COUNT,
  NEUTRAL_BASIC_STRIKE_ID,
  resetSkillToBase,
} from '../../movesData';
import {
  getCustomMoveSlotsForSpecies,
  getMaxKennelStartingSlots,
  PROTOTYPE_MODS,
  SavedMonster,
  TownBonuses,
  TownSaveState,
} from '../../townData';
import {clamp} from '../../utils/helper';
import {createAttackVfxSystem} from './attackVfx';
import {
  MoveSlotHudPreview,
  PendingBranchEvolution,
  SimState,
} from './dungeonTypes';
import {getPcbFloorRangeLabel, getPcbTheme} from './pcbFloorRenderer';
import {getRelicLoreMeta, toGameplayRelicId} from './relicLore';
import {
  computeSkillAffixEffects,
  getCombinedSkillRank,
  getSkillEffectiveRange,
  MAX_SKILL_RANGE,
  rollSkillAffixChoices,
  SkillAffixId,
} from './skillAffixes';
import {DrawableSpriteSource} from './spriteAnimator';
import {getTrimmedMipmap} from './spriteCache';

// ============================================================================
// MODAL FOCUS NAVIGATION HELPERS (Keyboard & Gamepad UI Focus)
// ============================================================================

export function isElementVisiblyFocusable(el: HTMLElement): boolean {
  if ((el as HTMLButtonElement).disabled) return false;
  if (el.closest('[inert]')) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  const style = window.getComputedStyle(el);
  return style.visibility !== 'hidden' && style.display !== 'none';
}

export function getTopmostOverlayContainer(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(
      '[data-playground-modal="true"], [data-overlay-container]',
    ),
  ).filter((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    const style = window.getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  });
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const za = parseInt(window.getComputedStyle(a).zIndex || '0', 10) || 0;
    const zb = parseInt(window.getComputedStyle(b).zIndex || '0', 10) || 0;
    return za - zb;
  });
  return candidates[candidates.length - 1];
}

export function navigateActiveModalFocus(dx: number, dy: number): boolean {
  const container = getTopmostOverlayContainer();
  if (!container) return false;
  const items = Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), [data-tv-focusable]',
    ),
  ).filter(isElementVisiblyFocusable);
  if (items.length === 0) return false;

  const active = document.activeElement as HTMLElement | null;
  if (!active || !container.contains(active) || !items.includes(active)) {
    const preferred =
      container.querySelector<HTMLElement>('[data-testid="start-button"]') ??
      items[0];
    preferred?.focus();
    preferred?.scrollIntoView({block: 'nearest', inline: 'nearest'});
    return true;
  }

  // Range sliders adjust cleanly on Left/Right when focused
  if (active instanceof HTMLInputElement && active.type === 'range' && dx !== 0) {
    const step = Number(active.step) || 1;
    const min = Number(active.min);
    const max = Number(active.max);
    const cur = Number(active.value);
    const next = Math.max(min, Math.min(max, cur + dx * step * 2));
    const nativeSetter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    )?.set;
    nativeSetter?.call(active, String(next));
    active.dispatchEvent(new Event('input', {bubbles: true}));
    active.dispatchEvent(new Event('change', {bubbles: true}));
    return true;
  }

  const curRect = active.getBoundingClientRect();
  const curX = curRect.left + curRect.width / 2;
  const curY = curRect.top + curRect.height / 2;

  let bestEl: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const cand of items) {
    if (cand === active) continue;
    const r = cand.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const vx = cx - curX;
    const vy = cy - curY;

    let primary = 0;
    let perp = 0;
    if (dx > 0) {
      if (vx <= 6) continue;
      primary = vx;
      perp = Math.abs(vy);
    } else if (dx < 0) {
      if (vx >= -6) continue;
      primary = -vx;
      perp = Math.abs(vy);
    } else if (dy > 0) {
      if (vy <= 6) continue;
      primary = vy;
      perp = Math.abs(vx);
    } else if (dy < 0) {
      if (vy >= -6) continue;
      primary = -vy;
      perp = Math.abs(vx);
    }

    const score = primary + perp * 2.3;
    if (score < bestScore) {
      bestScore = score;
      bestEl = cand;
    }
  }

  if (!bestEl) {
    const idx = items.indexOf(active);
    const step = dx > 0 || dy > 0 ? 1 : -1;
    bestEl = items[(idx + step + items.length) % items.length];
  }

  bestEl.focus();
  bestEl.scrollIntoView({block: 'nearest', inline: 'nearest'});
  return true;
}

export function activateFocusedModalElement(
  allowAutoClickFirst: boolean,
): boolean {
  const container = getTopmostOverlayContainer();
  if (!container) return false;
  const active = document.activeElement as HTMLElement | null;
  if (
    active &&
    container.contains(active) &&
    isElementVisiblyFocusable(active) &&
    active.tagName !== 'INPUT' &&
    active.tagName !== 'TEXTAREA' &&
    active.tagName !== 'SELECT'
  ) {
    active.click();
    return true;
  }
  const items = Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [data-tv-focusable]',
    ),
  ).filter(isElementVisiblyFocusable);
  if (items.length === 0) return false;
  const target =
    container.querySelector<HTMLElement>('[data-testid="start-button"]') ??
    items[0];
  target.focus();
  target.scrollIntoView({block: 'nearest', inline: 'nearest'});
  if (allowAutoClickFirst) {
    target.click();
  }
  return true;
}

// ============================================================================
// VIEWPORT SCALE, CANVAS PREP & SPRITE BOX MATH
// ============================================================================

/**
 * Computes responsive dungeon tile scale across PC, phone portrait, and short phone landscape.
 */
export function computeDungeonBaseScale(
  viewW: number,
  viewH: number,
  baseTileSize: number,
): number {
  const safeBase = Math.max(1, baseTileSize);
  const w = Math.max(1, viewW);
  const h = Math.max(1, viewH);
  if (w > h && h <= 500) {
    const targetTilePx = clamp(Math.round(h / 7.5), 40, 46);
    return targetTilePx / safeBase;
  }
  if (h > w && w <= 560) {
    const targetTilePx = clamp(Math.round(w / 7.2), 48, 56);
    return targetTilePx / safeBase;
  }
  if (w < 960 || h < 580) {
    const targetTilePx = clamp(Math.round(Math.min(w, h) / 7.8), 46, 66);
    return targetTilePx / safeBase;
  }
  return 1.0;
}

/**
 * Retina-capped canvas preparation that only reallocates the backing store when
 * integer dimensions genuinely change.
 */
export function prepareCanvasCapped(
  ctx: CanvasRenderingContext2D,
  logicalWidth: number,
  logicalHeight: number,
): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const displayWidth = Math.max(1, Math.floor(logicalWidth * dpr));
  const displayHeight = Math.max(1, Math.floor(logicalHeight * dpr));

  if (
    ctx.canvas.width !== displayWidth ||
    ctx.canvas.height !== displayHeight
  ) {
    ctx.canvas.width = displayWidth;
    ctx.canvas.height = displayHeight;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/**
 * Computes heroic dungeon sprite dimensions using exact trimmed opaque aspect ratio.
 */
export function computeHeroicDungeonSpriteBox(
  img: DrawableSpriteSource | null | undefined,
  fallbackAspectRatio: number,
  tileSize: number,
  stage: 1 | 2 | 3,
  rarityCategory: string,
  isBoss: boolean,
  isFinalBoss: boolean,
  assetKey?: string,
): {w: number; h: number} {
  let ratio = fallbackAspectRatio;
  if (img && 'naturalWidth' in img) {
    const mip = getTrimmedMipmap(img, assetKey);
    if (mip) {
      ratio = mip.trimmedAspectRatio;
    } else if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      ratio = img.naturalWidth / img.naturalHeight;
    }
  } else if (img && img.width > 0 && img.height > 0) {
    ratio = img.width / img.height;
  }
  const safeRatio = Number.isFinite(ratio) && ratio > 0 ? ratio : 1;

  if (isFinalBoss) {
    const targetH = tileSize * 2.65;
    const maxW = tileSize * 3.15;
    const w = targetH * safeRatio;
    if (w > maxW) {
      return {w: maxW, h: maxW / safeRatio};
    }
    return {w, h: targetH};
  }

  let targetH: number;
  let maxW: number;
  if (isBoss) {
    targetH = tileSize * 2.4;
    maxW = tileSize * 2.65;
  } else if (assetKey === 'cog_chimp') {
    targetH = tileSize * 0.96;
    maxW = tileSize * 1.12;
  } else if (assetKey === 'vine_gori') {
    targetH = tileSize * 1.18;
    maxW = tileSize * 1.38;
  } else if (assetKey === 'apex_rilla') {
    targetH = tileSize * 1.46;
    maxW = tileSize * 1.68;
  } else if (assetKey === 'arbor_genesis') {
    targetH = tileSize * 1.54;
    maxW = tileSize * 1.72;
  } else if (
    stage >= 3 ||
    rarityCategory === 'Single' ||
    rarityCategory === 'Pseudo' ||
    rarityCategory === 'Legend' ||
    rarityCategory === 'God'
  ) {
    targetH = tileSize * 1.34;
    maxW = tileSize * 1.62;
  } else if (stage === 2) {
    targetH = tileSize * 1.26;
    maxW = tileSize * 1.54;
  } else {
    targetH = tileSize * 1.18;
    maxW = tileSize * 1.44;
  }

  const w = targetH * safeRatio;
  if (w > maxW) {
    return {w: maxW, h: maxW / safeRatio};
  }
  return {w, h: targetH};
}

// ============================================================================
// PURE DUNGEON LOGIC & PARTY HELPERS
// ============================================================================

export function collectActiveSimSpeciesIds(sim: SimState): number[] {
  const ids: number[] = [];
  for (const m of sim.party) {
    ids.push(m.speciesId);
    const sp = getSpecies(m.speciesId);
    if (sp.evolvesToId) ids.push(sp.evolvesToId);
    if (sp.evolvesToChoices) ids.push(...sp.evolvesToChoices);
  }
  for (const e of sim.enemies) {
    ids.push(e.speciesId);
    if (e.isFinalBoss) {
      ids.push(...GOD_PHASE_IDS);
    }
  }
  if (sim.floor === GOD_GAUNTLET_FLOOR) {
    ids.push(...GOD_PHASE_IDS);
  }
  return ids;
}

export function formatEnemyLogName(enemy: WildMonster): string {
  const rawName = (
    enemy.name ||
    getSpecies(enemy.speciesId).name ||
    'Enemy'
  ).trim();
  if (enemy.isBoss) {
    if (/^BOSS\s+/i.test(rawName)) return rawName;
    return `BOSS ${rawName}`;
  }
  if (/^Wild\s+/i.test(rawName)) return rawName;
  return `Wild ${rawName}`;
}

export function buildRolledAffixesForMember(
  member: PartyMonster,
): Record<number, SkillAffixId[]> {
  const rolled: Record<number, SkillAffixId[]> = {};
  member.equippedMoves.forEach((slot, idx) => {
    if (!slot || idx === 0) return;
    const mv = getMove(slot.moveId);
    if (!isMoveUpgradeable(mv)) return;
    const choices = rollSkillAffixChoices(mv, slot.affixes, 3);
    if (choices.length > 0) {
      rolled[idx] = choices;
    }
  });
  return rolled;
}

export function getPartyMemberMaxAttackRange(
  member: PartyMonster | undefined,
): number {
  if (!member) return Math.max(1, getConfig('elementalRange'));
  let maxR = 1;
  for (const slot of member.equippedMoves) {
    if (!slot) continue;
    const mv = getMove(slot.moveId);
    if (!isMoveOffensive(mv)) continue;
    const r = getSkillEffectiveRange(mv, slot.affixes);
    if (r > maxR) maxR = r;
  }
  return Math.max(1, Math.min(MAX_SKILL_RANGE, maxR));
}

export function getPartyMemberSlotBadge(
  member: PartyMonster,
  memberIdx: number,
  activeIndex: number,
): string {
  if (member.isRunStarter) return '★ STARTER';
  if (memberIdx === activeIndex) return 'LEADER';
  return `ALLY SLOT ${memberIdx + 1}`;
}

export function findPartyMemberForBranchEvolution(
  party: ReadonlyArray<PartyMonster>,
  choice: PendingBranchEvolution,
): {member: PartyMonster; memberIdx: number} | null {
  const byUidIdx = party.findIndex((m) => m.uid === choice.partyUid);
  if (byUidIdx >= 0 && party[byUidIdx]) {
    return {member: party[byUidIdx], memberIdx: byUidIdx};
  }
  if (
    choice.partyIndex >= 0 &&
    choice.partyIndex < party.length &&
    party[choice.partyIndex]?.speciesId === EMBRAURA_SPECIES_ID
  ) {
    return {member: party[choice.partyIndex], memberIdx: choice.partyIndex};
  }
  return null;
}

export function getLivingPartyVisionSources(
  party: ReadonlyArray<PartyMonster>,
  activeIndex: number,
  leaderGx: number,
  leaderGy: number,
): Array<{gx: number; gy: number}> {
  const sources: Array<{gx: number; gy: number}> = [];
  for (let i = 0; i < party.length; i++) {
    const member = party[i];
    if (!member || member.hp <= 0) continue;
    if (i === activeIndex) {
      sources.push({gx: leaderGx, gy: leaderGy});
    } else {
      sources.push({gx: member.gx, gy: member.gy});
    }
  }
  if (sources.length === 0) {
    sources.push({gx: leaderGx, gy: leaderGy});
  }
  return sources;
}

export function buildPartyFromTownSave(
  save: TownSaveState,
  bonuses: TownBonuses,
): PartyMonster[] {
  const maxStartingSlots = getMaxKennelStartingSlots(bonuses.kennelLevel);
  const playableRoster = save.kennelRoster.filter(
    (m) => !isUntameableSpecies(m.speciesId),
  );
  const byUid = new Map(playableRoster.map((m) => [m.uid, m]));
  const chosen: SavedMonster[] = [];
  const seenSpecies = new Set<number>();
  for (const uid of save.activeSquadIds.slice(0, maxStartingSlots)) {
    const mon = byUid.get(uid);
    if (
      mon &&
      !isUntameableSpecies(mon.speciesId) &&
      !seenSpecies.has(mon.speciesId)
    ) {
      seenSpecies.add(mon.speciesId);
      chosen.push(mon);
    }
    if (chosen.length >= maxStartingSlots) break;
  }
  if (chosen.length === 0 && playableRoster.length > 0) {
    chosen.push(playableRoster[0]);
  }
  if (chosen.length === 0) {
    const moves = getCustomMoveSlotsForSpecies(
      save,
      STARTER_SPECIES_ID,
      bonuses.maxMoveUpgrades,
    );
    const starter = createPartyMonster(
      STARTER_SPECIES_ID,
      1,
      bonuses.statMult,
      undefined,
      moves,
      bonuses.statBonusPct / 10,
    );
    starter.isRunStarter = true;
    return [starter];
  }
  return chosen.map((m, idx) => {
    const moves = getCustomMoveSlotsForSpecies(
      save,
      m.speciesId,
      bonuses.maxMoveUpgrades,
    );
    const mon = createPartyMonster(
      m.speciesId,
      1,
      bonuses.statMult,
      m.uid,
      moves,
      bonuses.statBonusPct / 10,
    );
    mon.isRunStarter = idx === 0;
    return mon;
  });
}

export function syncPlayerCombatSpeedState(
  sim: SimState,
  resetRemaining: boolean,
): void {
  const activeMon = sim.party[sim.activeIndex];
  const combatEnemies = getVisibleCombatEnemies(
    sim.map,
    sim.enemies,
    sim.player.gx,
    sim.player.gy,
  );
  if (!activeMon || activeMon.hp <= 0 || combatEnemies.length === 0) {
    sim.inCombatSpeed = false;
    sim.playerCombatMovesMax = 1;
    sim.playerCombatMovesLeft = 1;
    return;
  }

  const actorSpd = getEffectiveCombatStats(activeMon).spd;
  let slowestRivalSpd = Infinity;
  for (const en of combatEnemies) {
    const eSpd = getEffectiveCombatStats(en).spd;
    if (eSpd < slowestRivalSpd) slowestRivalSpd = eSpd;
  }
  const baselineSpd = Number.isFinite(slowestRivalSpd) ? slowestRivalSpd : 50;
  const maxMoves = getCombatMoveAllowance(actorSpd, baselineSpd);
  const wasInCombat = sim.inCombatSpeed;
  sim.inCombatSpeed = true;
  sim.playerCombatMovesMax = maxMoves;
  if (resetRemaining || !wasInCombat) {
    sim.playerCombatMovesLeft = maxMoves;
  } else {
    sim.playerCombatMovesLeft =
      sim.playerCombatMovesLeft <= 0
        ? maxMoves
        : Math.min(sim.playerCombatMovesLeft, maxMoves);
  }
}

export function buildInitialSim(
  floor: number,
  save: TownSaveState,
  bonuses: TownBonuses,
  targetDepthOverride?: number,
): SimState {
  const targetDepth = Math.max(
    MIN_DELVE_DEPTH,
    Math.min(
      bonuses.maxUnlockedDepth,
      Math.floor(
        targetDepthOverride ?? bonuses.selectedDelveDepth ?? BASE_MAX_FLOOR,
      ),
    ),
  );
  const activeThemeTypes: ElementType[] = bonuses.themeRunActive
    ? [...bonuses.themeRunTypes]
    : [];
  const usedPseudoBossIds: number[] = [];
  const usedLegendBossIds: number[] = [];
  const bootLoadRelicId = save.preloadedRelicId ?? null;
  const activePrototypeMod = save.activePrototypeMod ?? null;
  const proto = activePrototypeMod ? PROTOTYPE_MODS[activePrototypeMod] : null;
  const initialRunItems: RunItemStack[] = bootLoadRelicId
    ? [{itemId: toGameplayRelicId(bootLoadRelicId), stacks: 1}]
    : [];
  const party = buildPartyFromTownSave(save, bonuses);
  const initRelicMults = getRunItemStatMultipliers(initialRunItems);
  for (const m of party) {
    if (initialRunItems.length > 0) {
      const next = computeMonsterStats(
        m.speciesId,
        m.level,
        m.dojoLevel,
        initRelicMults,
      );
      m.maxHp = next.maxHp;
      m.hp = next.maxHp;
      m.str = next.str;
      m.def = next.def;
      m.int = next.int;
      m.wil = next.wil;
      m.spd = next.spd;
      m.atk = next.atk;
      m.bst = next.bst;
    }
    if (proto) {
      if (proto.playerMaxHpMult !== 1) {
        m.maxHp = Math.max(10, Math.round(m.maxHp * proto.playerMaxHpMult));
        m.hp = Math.min(m.hp, m.maxHp);
      }
      if (proto.spdMult !== 1) {
        m.spd = Math.max(10, Math.round(m.spd * proto.spdMult));
      }
    }
    if (bonuses.firewallTurretShieldPct > 0) {
      const shd = Math.max(
        4,
        Math.round((m.maxHp * bonuses.firewallTurretShieldPct) / 100),
      );
      m.shieldHp = Math.max(m.shieldHp, shd);
      m.shieldMaxHp = Math.max(m.shieldMaxHp, shd);
    }
  }
  const starterLevel = getRunStarterLevel(party);
  const generated = generateFloor(floor, {
    targetDepth,
    overclockStatMult: bonuses.overclockEnemyStatMult,
    activeOverclockTier: bonuses.activeOverclockTier,
    starterLevel,
    baseRelicSpawnChance: bonuses.baseRelicSpawnChance,
    floorsWithoutRelic: 0,
    themeRunTypes: activeThemeTypes,
    usedPseudoBossIds,
    usedLegendBossIds,
  });
  if (proto && proto.enemyHpMult !== 1) {
    for (const en of generated.enemies) {
      en.maxHp = Math.max(10, Math.round(en.maxHp * proto.enemyHpMult));
      en.hp = en.maxHp;
    }
  }
  const bossLead = generated.enemies.find((e) => e.isBoss);
  if (bossLead) {
    if (PSEUDO_IDS.includes(bossLead.speciesId)) {
      usedPseudoBossIds.push(bossLead.speciesId);
    } else if (LEGENDARY_IDS.includes(bossLead.speciesId)) {
      usedLegendBossIds.push(bossLead.speciesId);
    }
  }
  const initialFloorsWithoutRelic =
    generated.map.nextFloorsWithoutRelic ??
    (generated.chests.length > 0 ? 0 : 1);
  const nextFloorRelicOddsPct = Math.round(
    getEffectiveRelicSpawnChance(
      bonuses.baseRelicSpawnChance,
      initialFloorsWithoutRelic,
    ) * 100,
  );
  const tileSize = getConfig('tileSize');
  const sight = getConfig('sightRadius');
  placePartyFollowersNearLeader(
    generated.map,
    generated.enemies,
    party,
    0,
    generated.map.spawn.gx,
    generated.map.spawn.gy,
    'right',
  );
  computePartyVisibility(
    generated.map,
    getLivingPartyVisionSources(
      party,
      0,
      generated.map.spawn.gx,
      generated.map.spawn.gy,
    ),
    sight,
  );
  const initialScoutedStairs = Boolean(
    generated.map.stairs &&
      generated.map.explored[generated.map.stairs.gy]?.[
        generated.map.stairs.gx
      ],
  );
  const initialScoutedChestUids = new Set<string>(
    generated.chests
      .filter((c) => !c.opened && generated.map.explored[c.gy]?.[c.gx])
      .map((c) => c.uid),
  );

  const bonusParts: string[] = [];
  if (activeThemeTypes.length > 0) {
    bonusParts.push(`Theme: ${activeThemeTypes.join('·')}`);
  }
  if (bonuses.activeOverclockTier > 0)
    bonusParts.push(
      `OC T${bonuses.activeOverclockTier} (+${bonuses.overclockEnemyStatPct}% Foes)`,
    );
  if (bonuses.statBonusPct > 0) bonusParts.push(`+${bonuses.statBonusPct}% Stats`);
  if (bonuses.xpBonusPct > 0) bonusParts.push(`+${bonuses.xpBonusPct}% XP`);
  if (bonuses.ceBonusPct > 0) bonusParts.push(`+${bonuses.ceBonusPct}% CE`);
  if (bonuses.recruitBonusPct > 0)
    bonusParts.push(`+${bonuses.recruitBonusPct}% Recruit`);
  if (bonuses.relicScraperLevel > 0)
    bonusParts.push(`Relic Base ${bonuses.baseRelicSpawnChancePct}%`);
  const extraKioskOrbs =
    (save.kioskDiscountItem?.purchased && save.kioskDiscountItem.kind === 'orb'
      ? 1
      : 0) + (save.pendingCrateOrbs ?? 0);
  const extraKioskChips =
    (save.kioskDiscountItem?.purchased && save.kioskDiscountItem.kind === 'chip'
      ? 1
      : 0) + (save.pendingCrateChips ?? 0);
  const totalStartOrbs = bonuses.startingOrbs + extraKioskOrbs;
  const totalStartChips = bonuses.startingChips + extraKioskChips;
  if (totalStartOrbs + totalStartChips > 0) {
    bonusParts.push(`Bag: ${totalStartOrbs} Orb, ${totalStartChips} Chip`);
  }
  if (bonuses.firewallTurretShieldPct > 0) {
    bonusParts.push(`Turret Barrier +${bonuses.firewallTurretShieldPct}%`);
  }
  if (bonuses.echoRelayCePerFloor > 0) {
    bonusParts.push(`Relay +${bonuses.echoRelayCePerFloor} CE/F`);
  }
  if (bootLoadRelicId) {
    bonusParts.push(
      `[BOOT-LOAD] ${getRelicLoreMeta(bootLoadRelicId)?.name ?? bootLoadRelicId}`,
    );
  }
  if (proto) {
    bonusParts.push(`MOD: ${proto.name}`);
  }

  const pcbTheme = getPcbTheme(floor, targetDepth);
  const rangeLabel = getPcbFloorRangeLabel(floor, targetDepth);
  const bossLeadSp = bossLead ? getSpecies(bossLead.speciesId) : null;
  const introLine = bossLead
    ? bossLead.isFinalBoss
      ? `Floor 100/100 (${pcbTheme.shortLabel} PCB) God Boss Gauntlet: ${bossLead.name}!`
      : bossLead.isDelveEndBoss
        ? `Floor ${floor}/${targetDepth} (${pcbTheme.shortLabel} PCB) Delve Finale Boss: ${bossLead.name}!`
        : bossLeadSp?.rarityCategory === 'Legend'
          ? `Floor ${floor}/${targetDepth} (${pcbTheme.shortLabel} PCB) Legendary Boss: ${bossLead.name}!`
          : bossLeadSp?.rarityCategory === 'Pseudo'
            ? `Floor ${floor}/${targetDepth} (${pcbTheme.shortLabel} PCB) Pseudo Boss: ${bossLead.name}!`
            : `Floor ${floor}/${targetDepth} (${pcbTheme.shortLabel} PCB) Mini-Boss Arena: ${bossLead.name}!`
    : `Floor ${floor}/${targetDepth} · ${pcbTheme.sectorName} (${rangeLabel})!`;
  const combatLog: string[] = [];
  if (!generated.map.isBossArenaFloor) {
    if (generated.map.relicSpawned) {
      combatLog.push(
        `Relic Signal locked — Cyber Data Chest detected on Floor ${floor}!`,
      );
    } else {
      combatLog.push(
        `No Cyber Data Chest detected — Relic Signal boosted to ${nextFloorRelicOddsPct}% for next floor.`,
      );
    }
  }
  if (floor >= TRAP_START_FLOOR && !generated.map.isBossArenaFloor) {
    combatLog.unshift(
      '⚠ Deep Sector Warning: Hidden PCB Traps detected on Floors 31+!',
    );
  }
  combatLog.push(introLine);
  if (bonusParts.length > 0) {
    combatLog.push(`Town Buffs: ${bonusParts.join(' · ')}`);
  }

  return {
    floor,
    targetDepth,
    activeThemeTypes,
    floorsWithoutRelic: initialFloorsWithoutRelic,
    usedPseudoBossIds,
    usedLegendBossIds,
    map: generated.map,
    player: {
      gx: generated.map.spawn.gx,
      gy: generated.map.spawn.gy,
      vx: generated.map.spawn.gx,
      vy: generated.map.spawn.gy,
      facing: 'right',
      lastDir: {dx: 1, dy: 0},
      lungeX: 0,
      lungeY: 0,
      lungeTimer: 0,
      hitFlash: 0,
      evolutionFlash: 0,
      anim: createMonsterAnimState(
        generated.map.spawn.gx,
        generated.map.spawn.gy,
      ),
    },
    party,
    activeIndex: 0,
    leaderPrevPos: null,
    leaderTrail: [{gx: generated.map.spawn.gx, gy: generated.map.spawn.gy}],
    lastPlayerAttackedEnemyId: null,
    lockedTargetId: null,
    stepsTaken: 0,
    stepsSinceRespawn: 0,
    starterFallenName: null,
    enemies: generated.enemies,
    pickups: generated.pickups,
    chests: generated.chests,
    traps: generated.traps,
    hasWarnedTraps: floor >= TRAP_START_FLOOR,
    runItems: initialRunItems,
    bootLoadRelicId,
    activePrototypeMod,
    extraUnlockedMoveIds: [],
    firstStrikeActive: false,
    particles: [],
    projectiles: [],
    radarPulses: [],
    attackVfx: createAttackVfxSystem(),
    floatingTexts: [],
    combatLog,
    camera: {
      x: (generated.map.spawn.gx + 0.5) * tileSize,
      y: (generated.map.spawn.gy + 0.5) * tileSize,
    },
    cameraZoom: getConfig('defaultCameraZoom'),
    targetZoom: getConfig('defaultCameraZoom'),
    shake: {intensity: 0, timer: 0},
    phaseFlash: {color: '#f43f5e', timer: 0, maxTimer: 0.45},
    bossStageBanner: null,
    hoverTile: null,
    stats: {
      floorsCleared: Math.max(0, floor - 1),
      recruitedCount: 0,
      foesDefeated: 0,
      echoesCollected: 0,
    },
    bag: {
      healingOrbs: totalStartOrbs,
      attackChips: totalStartChips,
      chipAtkBonusPct: bonuses.chipAtkBonusPct,
    },
    newlyUnlocked: [],
    encounteredGodsThisRun:
      floor === GOD_GAUNTLET_FLOOR ? [GOD_PHASE_IDS[0]] : [],
    newlyEncounteredGods: [],
    peacefulStepCounter: 0,
    floor100IntroSeen: false,
    inCombatSpeed: false,
    playerCombatMovesMax: 1,
    playerCombatMovesLeft: 1,
    scoutedStairs: initialScoutedStairs,
    scoutedChestUids: initialScoutedChestUids,
    mapTerrainVersion: 1,
    elapsed: 0,
  };
}

/**
 * Isolated 1-room PCB Calibration Floor for the interactive 5-step Tutorial.
 */
export function buildTutorialCalibrationSim(): SimState {
  const cols = 15;
  const rows = 11;
  const tileSize = getConfig('tileSize');
  const tiles: TileKind[][] = Array.from({length: rows}, (_, y) =>
    Array.from({length: cols}, (__, x) =>
      x === 0 || x === cols - 1 || y === 0 || y === rows - 1 ? 0 : 1,
    ),
  );
  const stairsPos = {gx: 11, gy: 3};
  tiles[stairsPos.gy][stairsPos.gx] = 2;

  const rooms = [{id: 0, x: 1, y: 1, w: cols - 2, h: rows - 2, cx: 7, cy: 5}];
  const roomGrid = buildRoomGrid(cols, rows, tiles, rooms, false);
  const explored: boolean[][] = Array.from({length: rows}, () =>
    Array<boolean>(cols).fill(true),
  );
  const visible: boolean[][] = Array.from({length: rows}, () =>
    Array<boolean>(cols).fill(true),
  );

  const playerPos = {gx: 5, gy: 5};
  const enemyPos = {gx: 7, gy: 5};

  const shizap = createPartyMonster(1, 2, 1, 'tut_shizap');
  shizap.isRunStarter = true;
  shizap.gx = playerPos.gx;
  shizap.gy = playerPos.gy;
  shizap.vx = playerPos.gx;
  shizap.vy = playerPos.gy;
  shizap.facing = 'right';
  shizap.equippedMoves = [
    {moveId: NEUTRAL_BASIC_STRIKE_ID, upgradeId: null, cooldown: 0, affixes: {}},
    {moveId: 'short_circuit', upgradeId: null, cooldown: 0, affixes: {}},
    {moveId: 'arc_strike', upgradeId: null, cooldown: 0, affixes: {}},
    null,
    null,
  ];
  shizap.moveSlots = extractMoveSlotIds(shizap.equippedMoves);
  shizap.recordedSkills = [resetSkillToBase('static_burst', 'archived')];
  syncMonsterAnimPosition(shizap.anim, playerPos.gx, playerPos.gy);

  const wildSquid = createWildMonster(
    4,
    enemyPos.gx,
    enemyPos.gy,
    1,
    false,
    undefined,
    1,
    BASE_MAX_FLOOR,
    2,
    0,
  );
  wildSquid.uid = 'tut_wild_squid';
  wildSquid.facing = 'left';
  wildSquid.maxHp = 52;
  wildSquid.hp = 52;
  syncMonsterAnimPosition(wildSquid.anim, enemyPos.gx, enemyPos.gy);

  const map: FloorMap = {
    cols,
    rows,
    width: cols,
    height: rows,
    tiles,
    roomGrid,
    explored,
    visible,
    rooms,
    spawn: {...playerPos},
    stairs: stairsPos,
    bossArena: null,
    isBossArenaFloor: false,
    relicSpawned: false,
    nextFloorsWithoutRelic: 0,
  };

  return {
    floor: 1,
    targetDepth: BASE_MAX_FLOOR,
    activeThemeTypes: [],
    floorsWithoutRelic: 0,
    usedPseudoBossIds: [],
    usedLegendBossIds: [],
    map,
    player: {
      gx: playerPos.gx,
      gy: playerPos.gy,
      vx: playerPos.gx,
      vy: playerPos.gy,
      facing: 'right',
      lastDir: {dx: 1, dy: 0},
      lungeX: 0,
      lungeY: 0,
      lungeTimer: 0,
      hitFlash: 0,
      evolutionFlash: 0,
      anim: createMonsterAnimState(playerPos.gx, playerPos.gy),
    },
    party: [shizap],
    activeIndex: 0,
    leaderPrevPos: null,
    leaderTrail: [{...playerPos}],
    lastPlayerAttackedEnemyId: null,
    lockedTargetId: wildSquid.uid,
    stepsTaken: 0,
    stepsSinceRespawn: 0,
    starterFallenName: null,
    enemies: [wildSquid],
    pickups: [],
    chests: [],
    traps: [],
    hasWarnedTraps: false,
    runItems: [],
    bootLoadRelicId: null,
    activePrototypeMod: null,
    extraUnlockedMoveIds: [],
    firstStrikeActive: false,
    particles: [],
    projectiles: [],
    radarPulses: [],
    attackVfx: createAttackVfxSystem(),
    floatingTexts: [],
    combatLog: [
      'Calibration Room: ShiZap (VOL) faces Wild Squiddybyte-S (FLO) — VOL deals 2×!',
    ],
    camera: {
      x: 6.5 * tileSize,
      y: 5.5 * tileSize,
    },
    cameraZoom: getConfig('defaultCameraZoom'),
    targetZoom: getConfig('defaultCameraZoom'),
    shake: {intensity: 0, timer: 0},
    phaseFlash: {color: '#22d3ee', timer: 0, maxTimer: 0.45},
    bossStageBanner: null,
    hoverTile: null,
    stats: {
      floorsCleared: 0,
      recruitedCount: 0,
      foesDefeated: 0,
      echoesCollected: 0,
    },
    bag: {
      healingOrbs: 1,
      attackChips: 1,
      chipAtkBonusPct: 40,
    },
    newlyUnlocked: [],
    encounteredGodsThisRun: [],
    newlyEncounteredGods: [],
    peacefulStepCounter: 0,
    floor100IntroSeen: false,
    inCombatSpeed: false,
    playerCombatMovesMax: 1,
    playerCombatMovesLeft: 1,
    scoutedStairs: true,
    scoutedChestUids: new Set<string>(),
    mapTerrainVersion: ((Date.now() % 100000) + 7) | 0,
    elapsed: 0,
  };
}

export function buildMovePreviews(sim: SimState): MoveSlotHudPreview[] {
  const active = sim.party[sim.activeIndex];
  if (!active) return [];
  const adj = findAdjacentTarget(
    sim.enemies,
    sim.player.gx,
    sim.player.gy,
    sim.player.lastDir,
    sim.lockedTargetId,
    sim.map,
  );

  return Array.from({length: MOVE_SLOT_COUNT}, (_, idx) => {
    const slot = active.equippedMoves[idx] ?? null;
    if (!slot) {
      return {
        slotIndex: idx,
        isOpen: true,
        move: null,
        cooldown: 0,
        baseCooldown: 0,
        fullHpBlocked: false,
        upgradeRank: 0,
        upgradeBreakdown: [],
        effectiveRange: 0,
        affixTags: [],
        targetName: null,
        mult: null,
        inRange: false,
      };
    }
    const move = getMove(slot.moveId);
    const slotCd =
      idx === 0 || isNeutralBasicStrike(move)
        ? 0
        : Math.max(0, Math.floor(slot.cooldown || 0));
    const mods = computeStackedMoveModifiers(
      move,
      active.moveUpgrades,
      slot.upgradeId,
    );
    const affixFx = computeSkillAffixEffects(move, slot.affixes);
    const combinedRank = getCombinedSkillRank(
      move,
      active.moveUpgrades,
      slot.affixes,
    );
    const combinedBreakdown = [...mods.breakdownTags, ...affixFx.tags];
    const baseCooldown = getEffectiveMoveCooldown(
      move,
      active.moveUpgrades,
      slot.upgradeId,
      false,
      affixFx.cooldownTrim,
    );
    if (!isMoveOffensive(move)) {
      let fullHpBlocked = false;
      if (isHealMove(move)) {
        const resolvedTargetMode = mods.targetsOverride ?? move.targets;
        const isTeamHeal =
          resolvedTargetMode === 'self_and_ally' ||
          resolvedTargetMode === 'all_allies' ||
          affixFx.allyRadianceFrac > 0;
        const needsHeal = isTeamHeal
          ? sim.party.some((m) => m.hp > 0 && m.hp < m.maxHp)
          : active.hp < active.maxHp;
        const hasPurifyTarget =
          affixFx.purifyCleanseAll &&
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
        fullHpBlocked = !needsHeal && !hasPurifyTarget;
      }
      return {
        slotIndex: idx,
        isOpen: false,
        move,
        cooldown: slotCd,
        baseCooldown,
        fullHpBlocked,
        upgradeRank: combinedRank,
        upgradeBreakdown: combinedBreakdown,
        effectiveRange: 0,
        affixTags: affixFx.tags,
        targetName: null,
        mult: null,
        inRange: true,
      };
    }
    const effRange = affixFx.effectiveRange;
    const target = isNeutralBasicStrike(move)
      ? adj
      : findRangedTarget8Way(
          sim.map,
          sim.enemies,
          sim.player.gx,
          sim.player.gy,
          effRange,
          sim.player.lastDir,
          sim.lockedTargetId,
        );
    const mult = target
      ? getDualTypeMultiplier(move.type, target.types)
      : null;
    return {
      slotIndex: idx,
      isOpen: false,
      move,
      cooldown: slotCd,
      baseCooldown,
      fullHpBlocked: false,
      upgradeRank: combinedRank,
      upgradeBreakdown: combinedBreakdown,
      effectiveRange: effRange,
      affixTags: affixFx.tags,
      targetName: target ? target.name : null,
      mult,
      inRange: Boolean(target),
    };
  });
}

// ============================================================================
// DIRECTIONAL HOT/COLD STAIRS RADAR SENSOR MATH (Godot `RadarSensor` helper)
// ============================================================================

export interface StairsRadarSample {
  aligned: boolean;
  dist: number;
  proximity: number;
  intervalMs: number;
  fdx: number;
  fdy: number;
}

export function computeStairsRadarSample(
  sim: SimState,
  rawDir: {dx: number; dy: number},
): StairsRadarSample | null {
  const stairs = sim.map?.stairs;
  if (!stairs) return null;
  if (sim.map.tiles[stairs.gy]?.[stairs.gx] !== 2) return null;

  const px = sim.player.gx;
  const py = sim.player.gy;
  const vx = stairs.gx - px;
  const vy = stairs.gy - py;
  const dist = Math.hypot(vx, vy);
  if (dist <= 0.01) {
    return {
      aligned: false,
      dist: 0,
      proximity: 1,
      intervalMs: 1350,
      fdx: 0,
      fdy: 0,
    };
  }

  const fLen = Math.hypot(rawDir.dx, rawDir.dy);
  const fdx = fLen > 0 ? rawDir.dx / fLen : 1;
  const fdy = fLen > 0 ? rawDir.dy / fLen : 0;
  const dot = (fdx * vx + fdy * vy) / dist;
  const aligned = dot > 0.25;

  const maxFloorDiag = Math.hypot(sim.map.cols || 22, sim.map.rows || 16);
  const proximity = Math.max(
    0,
    Math.min(1, 1 - (dist - 1) / Math.max(14, maxFloorDiag * 0.65)),
  );
  const intervalMs =
    dist <= 2.05
      ? 180
      : Math.round(180 + Math.pow(1 - proximity, 1.28) * (1350 - 180));

  return {aligned, dist, proximity, intervalMs, fdx, fdy};
}
