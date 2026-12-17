// tslint:disable
/* eslint-disable */
import {Sparkles, X} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import AnimatedMonsterSprite from './AnimatedMonsterSprite';
import {
  getMonsterLore,
  getMonsterLoreMeta,
  MonsterLoreTier,
} from './constants';
import {
  ALL_MONSTER_TYPES,
  computeMonsterStats,
  ElementType,
  EMBRAURA_BRANCH_IDS,
  EVOLVE_2STAGE_LEVEL,
  EVOLVE_STAGE2_LEVEL,
  EVOLVE_STAGE3_LEVEL,
  getSpecies,
  GOD_PHASE_IDS,
  isUntameableSpecies,
  LINE_VISUALS,
  MONSTER_ROSTER,
  MonsterSpecies,
  RarityCategory,
  RECRUITABLE_SPECIES_COUNT,
  ROLE_GROWTH_PROFILES,
  SPECIES_BY_ID,
} from './gameData';
import {getItem, ITEM_BY_ID} from './itemsData';
import {ensureMonsterUiAnimStyles} from './monsterAnimations';
import {
  ActiveInputMode,
  ControlConfig,
  formatGamepadButton,
} from './src/game/inputConfig';
import {
  ensureSpeciesSpritesLoaded,
  getMonsterSpriteSrc,
} from './src/game/proceduralMonsterSprites';
import {
  CODEX_LORE_CHAPTERS,
  CodexLoreChapterId,
  getRelicLore,
  getRelicLoreMeta,
  normalizeRelicCodexId,
  RELIC_CODEX_ORDER,
  RELIC_CODEX_TOTAL,
  RELIC_LORE_META,
  RELIC_TIER_COLORS,
  RelicLoreTier,
  toGameplayRelicId,
} from './src/game/relicLore';
import {
  getSpeciesSpriteSheetLabel,
  hasSpeciesSpriteSheet,
  SPRITE_SHEET_ANIM_STATES,
  SpriteSheetAnimState,
} from './src/game/spriteSheetAnimator';
import {TownSaveState} from './townData';
import {gameAudio, useOverlayFocusNavigation} from './utils/helper';

const TYPE_BADGE_STYLES: Record<ElementType, string> = {
  FLO: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/70',
  HEA: 'bg-orange-500/20 text-orange-300 border-orange-400/70',
  BIO: 'bg-lime-500/20 text-lime-300 border-lime-400/70',
  VOL: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/70',
  MIN: 'bg-amber-700/30 text-amber-200 border-amber-500/70',
  FAB: 'bg-teal-500/20 text-teal-300 border-teal-400/70',
  APP: 'bg-indigo-500/25 text-indigo-300 border-indigo-400/70',
  GLI: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/70',
  DAT: 'bg-sky-500/20 text-sky-300 border-sky-400/70',
  OCC: 'bg-fuchsia-600/25 text-fuchsia-200 border-amber-400/70',
  WRD: 'bg-blue-500/20 text-blue-300 border-blue-400/70',
  ORI: 'bg-teal-500/20 text-teal-200 border-teal-400/70',
  VIR: 'bg-rose-500/25 text-rose-300 border-rose-400/70',
};

const RARITY_FILTER_TABS: Array<'ALL' | RarityCategory> = [
  'ALL',
  'Base',
  'Stage 2',
  'Final',
  'Single',
  'Pseudo',
  'Legend',
  'God',
];

type RelicTierFilter = 'ALL' | RelicLoreTier;

const RELIC_TIER_FILTER_TABS: Array<{
  id: RelicTierFilter;
  label: string;
  shortLabel: string;
  count: number;
  hex: string;
}> = [
  {
    id: 'ALL',
    label: 'ALL (40)',
    shortLabel: 'ALL (40)',
    count: RELIC_CODEX_TOTAL,
    hex: '#22d3ee',
  },
  {
    id: 'fragment',
    label: 'COMMON / FRAGMENT (14)',
    shortLabel: 'COMMON (14)',
    count: 14,
    hex: RELIC_TIER_COLORS.fragment.hex,
  },
  {
    id: 'subroutine',
    label: 'UNCOMMON / SUBROUTINE (12)',
    shortLabel: 'UNCOMMON (12)',
    count: 12,
    hex: RELIC_TIER_COLORS.subroutine.hex,
  },
  {
    id: 'module',
    label: 'RARE / MODULE (8)',
    shortLabel: 'RARE (8)',
    count: 8,
    hex: RELIC_TIER_COLORS.module.hex,
  },
  {
    id: 'kernel',
    label: 'LEGENDARY / KERNEL (6)',
    shortLabel: 'LEGENDARY (6)',
    count: 6,
    hex: RELIC_TIER_COLORS.kernel.hex,
  },
];

const LORE_GROUP_BADGE_STYLES: Record<MonsterLoreTier, string> = {
  standard:
    'bg-gradient-to-r from-emerald-500/25 via-teal-500/20 to-cyan-500/25 text-emerald-200 border-emerald-400/85 shadow-[0_0_8px_rgba(52,211,153,0.24)]',
  god: 'bg-gradient-to-r from-amber-400/25 via-rose-500/25 to-teal-400/25 text-amber-200 border-amber-300/80',
  sin: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/75',
  horseman: 'bg-rose-500/20 text-rose-200 border-rose-400/75',
  anomaly:
    'bg-gradient-to-r from-violet-600/30 via-fuchsia-500/25 to-emerald-500/25 text-fuchsia-100 border-fuchsia-400/85 shadow-[0_0_10px_rgba(192,132,252,0.34)]',
  herald:
    'bg-gradient-to-r from-amber-400/30 via-yellow-300/20 to-orange-400/25 text-amber-100 border-amber-300/90 shadow-[0_0_8px_rgba(251,191,36,0.28)]',
  guardian:
    'bg-gradient-to-r from-cyan-400/25 via-teal-400/20 to-amber-300/25 text-cyan-100 border-cyan-300/90 shadow-[0_0_8px_rgba(34,211,238,0.28)]',
};

const LORE_REPRESENTS_TEXT_STYLES: Record<MonsterLoreTier, string> = {
  standard: 'text-emerald-200',
  god: 'text-amber-200',
  sin: 'text-fuchsia-200',
  horseman: 'text-rose-200',
  anomaly: 'text-violet-200',
  herald: 'text-amber-200',
  guardian: 'text-cyan-200',
};

const LORE_ACCENT_BORDER_STYLES: Record<MonsterLoreTier, string> = {
  standard: 'border-l-2 border-emerald-400/80 pl-2',
  god: 'border-l-2 border-amber-300/85 pl-2',
  sin: 'border-l-2 border-fuchsia-400/80 pl-2',
  horseman: 'border-l-2 border-rose-400/80 pl-2',
  anomaly: 'border-l-2 border-fuchsia-400/85 pl-2',
  herald: 'border-l-2 border-amber-300/85 pl-2',
  guardian: 'border-l-2 border-cyan-300/85 pl-2',
};

const SORTED_ROSTER_BY_ID: MonsterSpecies[] = [...MONSTER_ROSTER].sort(
  (a, b) => a.id - b.id,
);

// Precompute static Lv.1 stats + lore/sheet flags once for all 155 PNGMons (zero per-render math)
const CODEX_STATIC_META_BY_ID: Record<
  number,
  {
    stats: ReturnType<typeof computeMonsterStats>;
    isUntameable: boolean;
    isPseudo: boolean;
    isLegend: boolean;
    isGod: boolean;
    isAnomaly: boolean;
    hasSheet: boolean;
    godStageNum: number;
    evoHint: string | null;
  }
> = Object.fromEntries(
  MONSTER_ROSTER.map((sp) => {
    const isUntameable = isUntameableSpecies(sp.id);
    const evoHint = sp.evolvesToChoices
      ? `Lv.${sp.evoLevel}→11`
      : sp.evolvesToId && sp.evoLevel
        ? `Lv.${sp.evoLevel}→#${sp.evolvesToId}`
        : null;
    return [
      sp.id,
      {
        stats: computeMonsterStats(sp.id, 1, 0),
        isUntameable,
        isPseudo: sp.rarityCategory === 'Pseudo',
        isLegend: sp.rarityCategory === 'Legend',
        isGod: sp.rarityCategory === 'God' || isUntameable,
        isAnomaly: getMonsterLoreMeta(sp.id)?.tier === 'anomaly',
        hasSheet: hasSpeciesSpriteSheet(sp.id),
        godStageNum: GOD_PHASE_IDS.indexOf(sp.id) + 1,
        evoHint,
      },
    ];
  }),
);

const CodexMonsterCard = React.memo(function CodexMonsterCard({
  sp,
  isLogged,
  spriteSrc,
  onInspect,
}: {
  sp: MonsterSpecies;
  isLogged: boolean;
  spriteSrc: string;
  onInspect: (species: MonsterSpecies) => void;
}) {
  const meta = CODEX_STATIC_META_BY_ID[sp.id];
  const {
    stats,
    isUntameable,
    isPseudo,
    isLegend,
    isGod,
    isAnomaly,
    hasSheet,
    godStageNum,
    evoHint,
  } = meta;

  return (
    <button
      type="button"
      data-testid={`pngdex-card-${sp.id}`}
      aria-label={`Inspect #${String(sp.id).padStart(3, '0')} ${isLogged ? sp.name : 'Undiscovered PNGMon'}`}
      onClick={() => onInspect(sp)}
      className={`group border-b border-r border-emerald-500/20 p-2.5 text-left flex flex-col gap-1.5 transition-colors cursor-pointer focus:outline-none ${
        isLogged
          ? isGod
            ? 'bg-rose-950/25 hover:bg-rose-950/45 border-l-2 border-l-rose-400'
            : isAnomaly
              ? 'bg-gradient-to-r from-violet-950/35 via-fuchsia-950/20 to-emerald-950/20 hover:from-violet-950/55 hover:to-emerald-950/35 border-l-2 border-l-fuchsia-400'
              : isLegend
                ? 'bg-amber-950/20 hover:bg-amber-950/35 border-l-2 border-l-amber-400'
                : isPseudo
                  ? 'bg-cyan-950/20 hover:bg-cyan-950/35 border-l-2 border-l-cyan-400'
                  : 'bg-[#030907] hover:bg-emerald-500/12'
          : 'bg-[#020705] hover:bg-emerald-500/10 opacity-85 hover:opacity-100'
      }`}>
      <div className="flex items-center gap-2 min-w-0">
        <div className="w-11 h-11 flex items-center justify-center shrink-0 overflow-hidden">
          <img
            src={spriteSrc}
            loading="lazy"
            decoding="async"
            alt={isLogged ? sp.name : 'Unseen PNGMon'}
            style={{imageRendering: 'auto'}}
            className={`max-w-full max-h-full w-auto h-auto object-contain ${
              isLogged
                ? 'drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]'
                : 'brightness-0 opacity-45 contrast-200'
            }`}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1 tabular-nums">
            <span
              className={`text-xs font-bold truncate ${
                isLogged
                  ? 'text-emerald-50'
                  : 'text-emerald-200/45 tracking-widest'
              }`}>
              <span className="text-emerald-400/75 mr-1">
                #{String(sp.id).padStart(3, '0')}
              </span>
              {isLogged ? sp.name : '???'}
            </span>
            <span
              className={`text-[11px] font-bold shrink-0 ${
                isGod
                  ? 'text-rose-300'
                  : isLegend
                    ? 'text-amber-300'
                    : isPseudo
                      ? 'text-cyan-300'
                      : 'text-emerald-300/80'
              }`}>
              {isGod
                ? 'GOD'
                : isLegend
                  ? 'LGND'
                  : isPseudo
                    ? 'PSDO'
                    : `S${sp.stage}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 mt-0.5 tabular-nums">
            {isLogged ? (
              <>
                {sp.types.map((t) => (
                  <span
                    key={t}
                    className={`px-1 rounded-[2px] border text-[11px] font-bold leading-tight ${TYPE_BADGE_STYLES[t]}`}>
                    {t}
                  </span>
                ))}
                <span className="text-[11px] text-amber-300 font-bold">
                  BST {stats.bst}
                </span>
                {hasSheet && (
                  <span
                    data-testid={`pngdex-card-sheet-badge-${sp.id}`}
                    className="px-1 rounded-[2px] border border-cyan-400/75 bg-cyan-500/20 text-cyan-200 text-[9.5px] font-bold leading-tight">
                    SHEET
                  </span>
                )}
              </>
            ) : (
              <span className="text-[11px] text-emerald-200/50 font-bold">
                {sp.types.join('/')} · {isUntameable ? 'UNSEEN BOSS' : 'LOCKED'}
              </span>
            )}
          </div>
        </div>
      </div>

      {isLogged ? (
        <div className="flex items-center justify-between gap-1 text-[11px] text-emerald-200/75 tabular-nums pt-0.5 border-t border-emerald-500/15">
          <span className="truncate">
            HP {stats.hpStat} · STR {stats.str} · INT {stats.int} · SPD{' '}
            {stats.spd}
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 text-cyan-300 font-bold">
            {!isUntameable && evoHint && <span>{evoHint}</span>}
            <PixelInspectIcon size={11} />
          </span>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-1 text-[11px] text-emerald-200/50 pt-0.5 border-t border-emerald-500/10">
          <span className="truncate">
            {isUntameable
              ? `F100 Gauntlet (S${godStageNum || 1})`
              : isLegend
                ? 'F55–F95 Boss / F61+ Wild'
                : isPseudo
                  ? 'F25–F50 Boss / F41+ Wild'
                  : 'PCB Dungeon Sector'}
          </span>
          <PixelInspectIcon size={11} />
        </div>
      )}
    </button>
  );
});

const CodexRelicCard = React.memo(function CodexRelicCard({
  codexId,
  isDiscovered,
  isSelected,
  onSelect,
}: {
  codexId: string;
  isDiscovered: boolean;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) {
  const meta = RELIC_LORE_META[codexId];
  if (!meta) return null;
  const tierStyle = RELIC_TIER_COLORS[meta.tier];
  const gameplayItem = ITEM_BY_ID[toGameplayRelicId(codexId)];

  return (
    <button
      type="button"
      data-testid={`relic-card-${codexId}`}
      aria-label={`Inspect ${codexId} ${isDiscovered ? meta.name : 'Undiscovered Relic'}`}
      onClick={() => onSelect(codexId)}
      style={
        isSelected
          ? {
              borderColor: isDiscovered ? tierStyle.hex : `${tierStyle.hex}99`,
              boxShadow: isDiscovered
                ? `0 0 14px ${tierStyle.hex}3a`
                : `0 0 10px ${tierStyle.hex}22`,
            }
          : !isDiscovered
            ? {borderColor: `${tierStyle.hex}44`}
            : undefined
      }
      className={`group w-full rounded-[2px] border p-2.5 text-left flex flex-col gap-1.5 transition-all cursor-pointer focus:outline-none ${
        isDiscovered
          ? isSelected
            ? 'bg-[#0f2a52] ring-1 ring-[#22d3ee]'
            : `${tierStyle.border}/60 bg-[#0b1830]/90 hover:bg-[#0f2a52]/90`
          : isSelected
            ? 'bg-[#0b1930] ring-1 ring-[#22d3ee]/70 opacity-100'
            : 'bg-[#070f1f]/90 hover:bg-[#0b1930]/90 opacity-80 hover:opacity-100'
      }`}>
      <div className="flex items-start gap-2 min-w-0">
        <div
          style={{
            borderColor: isDiscovered
              ? `${tierStyle.hex}88`
              : `${tierStyle.hex}44`,
          }}
          className={`w-9 h-9 rounded-[2px] border ${
            isDiscovered ? tierStyle.bg : 'bg-[#050912]/90'
          } flex items-center justify-center shrink-0`}>
          {isDiscovered ? (
            <RelicShardIcon tier={meta.tier} size={22} />
          ) : (
            <LockedRelicGlyph color={tierStyle.hex} size={22} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1 tabular-nums">
            <span className="text-[11px] font-bold text-[#22d3ee]">
              {codexId}
            </span>
            <span
              className={`px-1 py-0 rounded-[2px] border text-[9px] font-bold uppercase leading-tight ${tierStyle.border} ${tierStyle.bg} ${tierStyle.text} ${
                isDiscovered ? '' : 'opacity-75'
              }`}>
              {tierStyle.label}
            </span>
          </div>

          <div
            className={`text-xs font-bold truncate mt-0.5 ${
              isDiscovered
                ? isSelected
                  ? 'text-white'
                  : tierStyle.text
                : 'text-slate-400 tracking-widest'
            }`}>
            {isDiscovered ? meta.name : '???'}
          </div>

          <div className="flex items-center justify-between gap-1 mt-0.5 text-[10px]">
            <span
              className={`font-bold truncate ${
                isDiscovered ? 'text-[#e879f9]/90' : 'text-slate-500'
              }`}>
              {isDiscovered ? meta.groupBadge : 'UNRECOVERED'}
            </span>
            <span
              className={`shrink-0 font-bold ${
                isDiscovered ? 'text-emerald-300' : 'text-slate-500'
              }`}>
              {isDiscovered ? '★ RECOVERED' : '???'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#22d3ee]/20 text-[10px] text-slate-200/90">
        <span
          className={`truncate ${
            isDiscovered
              ? 'text-slate-200/90'
              : 'text-slate-500 tracking-wider'
          }`}>
          {isDiscovered && gameplayItem
            ? gameplayItem.shortEffect
            : '??? — UNRECOVERED'}
        </span>
        <span className="inline-flex items-center gap-0.5 shrink-0 text-[#22d3ee] font-bold">
          <PixelInspectIcon size={10} />
        </span>
      </div>
    </button>
  );
});

const PRE_EVO_BY_ID: Map<number, number> = (() => {
  const map = new Map<number, number>();
  for (const sp of MONSTER_ROSTER) {
    if (sp.evolvesToId !== null) {
      map.set(sp.evolvesToId, sp.id);
    }
    if (sp.evolvesToChoices) {
      for (const cid of sp.evolvesToChoices) {
        map.set(cid, sp.id);
      }
    }
  }
  return map;
})();

interface EvolutionFamilyInfo {
  chain: MonsterSpecies[];
  branches: MonsterSpecies[];
  isGodGauntlet: boolean;
}

function getEvolutionFamily(speciesId: number): EvolutionFamilyInfo {
  if (GOD_PHASE_IDS.includes(speciesId)) {
    return {
      chain: GOD_PHASE_IDS.map((id) => getSpecies(id)),
      branches: [],
      isGodGauntlet: true,
    };
  }

  let rootId = speciesId;
  const visitedUp = new Set<number>([rootId]);
  while (PRE_EVO_BY_ID.has(rootId)) {
    const parentId = PRE_EVO_BY_ID.get(rootId)!;
    if (visitedUp.has(parentId)) break;
    visitedUp.add(parentId);
    rootId = parentId;
  }

  const chain: MonsterSpecies[] = [];
  const visitedDown = new Set<number>();
  let curId: number | null = rootId;
  while (curId !== null && !visitedDown.has(curId)) {
    visitedDown.add(curId);
    const sp = getSpecies(curId);
    chain.push(sp);
    if (sp.evolvesToChoices && sp.evolvesToChoices.length > 0) {
      return {
        chain,
        branches: EMBRAURA_BRANCH_IDS.map((id) => getSpecies(id)),
        isGodGauntlet: false,
      };
    }
    curId = sp.evolvesToId;
  }

  return {
    chain,
    branches: [],
    isGodGauntlet: false,
  };
}

function playMonsterChirp(species: MonsterSpecies) {
  const baseHz =
    species.stage === 3 ? 440 : species.stage === 2 ? 560 : 680;
  const offset = ((species.id * 37) % 160) - 60;
  const f1 = Math.max(260, baseHz + offset);
  const f2 = f1 * 1.38;
  gameAudio.playTone({type: 'square', freq: f1, freqTo: f2, dur: 0.08, gain: 0.09});
  window.setTimeout(() => {
    gameAudio.playTone({
      type: 'triangle',
      freq: f2 * 1.1,
      freqTo: f2 * 1.45,
      dur: 0.11,
      gain: 0.09,
    });
  }, 68);
}

export function PixelBookIcon({size = 16}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="square"
      aria-hidden="true"
      className="shrink-0">
      <path d="M2 3h5l1 1 1-1h5v10H9l-1 1-1-1H2V3z" />
      <path d="M8 4v9" />
      <path d="M4.5 6.5h1.5M10 6.5h1.5M4.5 9.5h1.5M10 9.5h1.5" />
    </svg>
  );
}

function PixelInspectIcon({size = 12}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="square"
      aria-hidden="true"
      className="shrink-0">
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
    </svg>
  );
}

function LockedRelicGlyph({
  color,
  size = 24,
}: {
  color: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0">
      <polygon
        points="12,2.5 20,7 20,17 12,21.5 4,17 4,7"
        fill={`${color}14`}
        stroke={color}
        strokeWidth="1.5"
        strokeDasharray="3 2"
        opacity="0.72"
      />
      <text
        x="12"
        y="16"
        textAnchor="middle"
        fill={color}
        opacity="0.9"
        fontSize="12"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace">
        ?
      </text>
    </svg>
  );
}

export function RelicShardIcon({
  tier,
  size = 24,
}: {
  tier: RelicLoreTier;
  size?: number;
}) {
  const color = RELIC_TIER_COLORS[tier].hex;
  if (tier === 'kernel') {
    // Sovereign Prime Shard — radiant crystalline diamond crown
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0">
        <polygon
          points="12,2 20,9 12,22 4,9"
          fill={`${color}26`}
          stroke={color}
          strokeWidth="1.8"
        />
        <polygon
          points="12,5.5 16.5,9.5 12,17.5 7.5,9.5"
          fill={`${color}44`}
          stroke="#fef08a"
          strokeWidth="1.1"
        />
        <path d="M4 9h16M12 2v20" stroke={color} strokeWidth="1" opacity="0.7" />
        <circle cx="12" cy="9.5" r="2" fill="#fef9c3" />
      </svg>
    );
  }
  if (tier === 'module') {
    // Core Module — hexagonal co-processor circuit shard
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0">
        <polygon
          points="12,2.5 20,7 20,17 12,21.5 4,17 4,7"
          fill={`${color}24`}
          stroke={color}
          strokeWidth="1.8"
        />
        <polygon
          points="12,6.5 16.5,9 16.5,15 12,17.5 7.5,15 7.5,9"
          fill={`${color}40`}
          stroke="#e879f9"
          strokeWidth="1.2"
        />
        <rect x="10.2" y="10.2" width="3.6" height="3.6" fill="#f5d0fe" />
      </svg>
    );
  }
  if (tier === 'subroutine') {
    // Elemental Subroutine — hardened filter ring / wafer
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0">
        <rect
          x="4"
          y="4"
          width="16"
          height="16"
          rx="3"
          fill={`${color}22`}
          stroke={color}
          strokeWidth="1.8"
        />
        <circle
          cx="12"
          cy="12"
          r="5"
          fill={`${color}35`}
          stroke="#22d3ee"
          strokeWidth="1.4"
        />
        <path
          d="M12 2v3M12 19v3M2 12h3M19 12h3"
          stroke={color}
          strokeWidth="1.6"
        />
        <circle cx="12" cy="12" r="1.8" fill="#bae6fd" />
      </svg>
    );
  }
  // Source Fragment — foundational code chip
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0">
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        rx="1.5"
        fill={`${color}22`}
        stroke={color}
        strokeWidth="1.8"
      />
      <rect
        x="8.5"
        y="8.5"
        width="7"
        height="7"
        fill={`${color}44`}
        stroke="#86efac"
        strokeWidth="1.1"
      />
      <path
        d="M8 2v3M12 2v3M16 2v3M8 19v3M12 19v3M16 19v3M2 9h3M2 15h3M19 9h3M19 15h3"
        stroke={color}
        strokeWidth="1.4"
      />
    </svg>
  );
}

export type CodexTab = 'ROSTER' | 'RELICS' | 'LORE';

export interface PngDexModalProps {
  townSave: TownSaveState;
  assetsManifest: Record<string, string>;
  activeInputMode?: ActiveInputMode;
  controlConfig?: ControlConfig;
  initialTab?: CodexTab;
  initialRelicId?: string | null;
  hasVisitedTown?: boolean;
  extraUnlockedSpeciesIds?: number[];
  extraEncounteredGodIds?: number[];
  extraDiscoveredSpeciesIds?: number[];
  extraDiscoveredRelicIds?: string[];
  onClose: () => void;
}

export default function PngDexModal({
  townSave,
  assetsManifest,
  activeInputMode = 'keyboard',
  controlConfig,
  initialTab = 'ROSTER',
  initialRelicId = null,
  hasVisitedTown = false,
  extraUnlockedSpeciesIds = [],
  extraEncounteredGodIds = [],
  extraDiscoveredSpeciesIds = [],
  extraDiscoveredRelicIds = [],
  onClose,
}: PngDexModalProps) {
  const pngDexRef = useRef<HTMLDivElement>(null);
  const pngDexDetailRef = useRef<HTMLDivElement>(null);
  const relicDetailModalRef = useRef<HTMLDivElement>(null);

  const [codexTab, setCodexTab] = useState<CodexTab>(initialTab);
  const [selectedLoreId, setSelectedLoreId] =
    useState<CodexLoreChapterId>('world_genesis');
  const [dexSearch, setDexSearch] = useState('');
  const [dexRarityFilter, setDexRarityFilter] = useState<
    'ALL' | RarityCategory
  >('ALL');
  const [dexTypeFilter, setDexTypeFilter] = useState<'ALL' | ElementType>(
    'ALL',
  );
  const [inspectedSpeciesId, setInspectedSpeciesId] = useState<number | null>(
    null,
  );
  const [detailAnimMode, setDetailAnimMode] = useState<'idle' | 'walk'>('idle');
  const [detailSheetState, setDetailSheetState] =
    useState<SpriteSheetAnimState>('idle');
  const [detailSheetTrigger, setDetailSheetTrigger] = useState(0);
  const [detailZoom, setDetailZoom] = useState<1 | 1.5 | 2>(1);
  const [detailHopCount, setDetailHopCount] = useState(0);

  // Relic Codex State
  const normalizedInitRelic = initialRelicId
    ? normalizeRelicCodexId(initialRelicId)
    : null;
  const [relicSearch, setRelicSearch] = useState('');
  const [relicTierFilter, setRelicTierFilter] =
    useState<RelicTierFilter>('ALL');
  const [selectedRelicId, setSelectedRelicId] = useState<string>(
    normalizedInitRelic && normalizedInitRelic in RELIC_LORE_META
      ? normalizedInitRelic
      : RELIC_CODEX_ORDER[0],
  );
  const [isMobileRelicDetailOpen, setIsMobileRelicDetailOpen] = useState<boolean>(
    Boolean(normalizedInitRelic && normalizedInitRelic in RELIC_LORE_META),
  );
  const [isWideDesktop, setIsWideDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 640;
  });

  useEffect(() => {
    const syncWide = () => {
      const vw = window.visualViewport?.width || window.innerWidth || 1280;
      setIsWideDesktop(vw >= 640);
    };
    syncWide();
    window.addEventListener('resize', syncWide);
    window.addEventListener('orientationchange', syncWide);
    window.visualViewport?.addEventListener?.('resize', syncWide);
    return () => {
      window.removeEventListener('resize', syncWide);
      window.removeEventListener('orientationchange', syncWide);
      window.visualViewport?.removeEventListener?.('resize', syncWide);
    };
  }, []);

  const inspectedSpeciesIdRef = useRef<number | null>(inspectedSpeciesId);
  inspectedSpeciesIdRef.current = inspectedSpeciesId;
  const isMobileRelicDetailOpenRef = useRef<boolean>(isMobileRelicDetailOpen);
  isMobileRelicDetailOpenRef.current = isMobileRelicDetailOpen;
  const codexTabRef = useRef<CodexTab>(codexTab);
  codexTabRef.current = codexTab;
  const isWideDesktopRef = useRef<boolean>(isWideDesktop);
  isWideDesktopRef.current = isWideDesktop;
  const stepInspectedEntryRef = useRef<(delta: -1 | 1) => void>(() => {});
  const stepInspectedRelicRef = useRef<(delta: -1 | 1) => void>(() => {});
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    ensureMonsterUiAnimStyles();
  }, []);

  const relicModalActive =
    codexTab === 'RELICS' && !isWideDesktop && isMobileRelicDetailOpen;

  useOverlayFocusNavigation(
    pngDexRef,
    inspectedSpeciesId === null && !relicModalActive,
  );
  useOverlayFocusNavigation(pngDexDetailRef, inspectedSpeciesId !== null);
  useOverlayFocusNavigation(relicDetailModalRef, relicModalActive);

  // Keyboard & Gamepad handlers (Detail Inspector closes first -> returns to Codex grid -> closes Codex)
  useEffect(() => {
    const TAB_ORDER: CodexTab[] = ['ROSTER', 'RELICS', 'LORE'];
    const onKeyCapture = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      const inInput = Boolean(targetEl?.closest?.('input, textarea, select'));

      if (inspectedSpeciesIdRef.current !== null) {
        if (e.key === 'Escape' || e.code === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setInspectedSpeciesId(null);
          gameAudio.playCrispClick();
          return;
        }
        if (e.key === 'ArrowLeft' || e.code === 'ArrowLeft') {
          e.preventDefault();
          e.stopPropagation();
          stepInspectedEntryRef.current(-1);
          return;
        }
        if (e.key === 'ArrowRight' || e.code === 'ArrowRight') {
          e.preventDefault();
          e.stopPropagation();
          stepInspectedEntryRef.current(1);
          return;
        }
        return;
      }

      if (
        codexTabRef.current === 'RELICS' &&
        !isWideDesktopRef.current &&
        isMobileRelicDetailOpenRef.current
      ) {
        if (e.key === 'Escape' || e.code === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setIsMobileRelicDetailOpen(false);
          gameAudio.playCrispClick();
          return;
        }
        if (e.key === 'ArrowLeft' || e.code === 'ArrowLeft') {
          e.preventDefault();
          e.stopPropagation();
          stepInspectedRelicRef.current(-1);
          return;
        }
        if (e.key === 'ArrowRight' || e.code === 'ArrowRight') {
          e.preventDefault();
          e.stopPropagation();
          stepInspectedRelicRef.current(1);
          return;
        }
        return;
      }

      if ((e.key === 'Escape' || e.code === 'Escape') && !inInput) {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        gameAudio.playCrispClick();
      }
    };

    const onGamepadTab = (e: Event) => {
      const step =
        (e as CustomEvent<{step?: number}>).detail?.step === -1 ? -1 : 1;
      if (inspectedSpeciesIdRef.current !== null) {
        stepInspectedEntryRef.current(step);
        return;
      }
      if (
        codexTabRef.current === 'RELICS' &&
        !isWideDesktopRef.current &&
        isMobileRelicDetailOpenRef.current
      ) {
        stepInspectedRelicRef.current(step);
        return;
      }
      setCodexTab((prev) => {
        const idx = TAB_ORDER.indexOf(prev);
        return TAB_ORDER[(idx + step + TAB_ORDER.length) % TAB_ORDER.length];
      });
      gameAudio.playCrispClick();
    };

    const onGamepadClose = () => {
      if (inspectedSpeciesIdRef.current !== null) {
        setInspectedSpeciesId(null);
      } else if (
        codexTabRef.current === 'RELICS' &&
        !isWideDesktopRef.current &&
        isMobileRelicDetailOpenRef.current
      ) {
        setIsMobileRelicDetailOpen(false);
      } else {
        onCloseRef.current();
      }
      gameAudio.playCrispClick();
    };

    window.addEventListener('keydown', onKeyCapture, true);
    window.addEventListener('pngmon-modal-tab-cycle', onGamepadTab);
    window.addEventListener('pngmon-pngdex-close', onGamepadClose);
    window.addEventListener('pngmon-title-close-submodal', onGamepadClose);
    return () => {
      window.removeEventListener('keydown', onKeyCapture, true);
      window.removeEventListener('pngmon-modal-tab-cycle', onGamepadTab);
      window.removeEventListener('pngmon-pngdex-close', onGamepadClose);
      window.removeEventListener('pngmon-title-close-submodal', onGamepadClose);
    };
  }, []);

  const unlockedSpeciesSet = useMemo(() => {
    const set = new Set<number>();
    for (const m of townSave.kennelRoster) {
      if (!isUntameableSpecies(m.speciesId)) {
        set.add(m.speciesId);
      }
    }
    for (const id of extraUnlockedSpeciesIds) {
      if (!isUntameableSpecies(id)) {
        set.add(id);
      }
    }
    return set;
  }, [townSave.kennelRoster, extraUnlockedSpeciesIds]);

  const encounteredGodSet = useMemo(() => {
    const set = new Set<number>();
    for (const id of townSave.encounteredGodIds ?? []) {
      if (GOD_PHASE_IDS.includes(id)) {
        set.add(id);
      }
    }
    for (const id of extraEncounteredGodIds) {
      if (GOD_PHASE_IDS.includes(id)) {
        set.add(id);
      }
    }
    return set;
  }, [townSave.encounteredGodIds, extraEncounteredGodIds]);

  const seenOnlySpeciesSet = useMemo(() => {
    const set = new Set<number>();
    for (const id of townSave.discoveredSpeciesIds ?? []) {
      if (
        !isUntameableSpecies(id) &&
        !unlockedSpeciesSet.has(id) &&
        Boolean(SPECIES_BY_ID[id])
      ) {
        set.add(id);
      }
    }
    for (const id of extraDiscoveredSpeciesIds) {
      if (
        !isUntameableSpecies(id) &&
        !unlockedSpeciesSet.has(id) &&
        Boolean(SPECIES_BY_ID[id])
      ) {
        set.add(id);
      }
    }
    return set;
  }, [
    townSave.discoveredSpeciesIds,
    extraDiscoveredSpeciesIds,
    unlockedSpeciesSet,
  ]);

  const discoveredRelicSet = useMemo(() => {
    const set = new Set<string>();
    for (const raw of townSave.discoveredRelics ?? []) {
      const norm = normalizeRelicCodexId(raw);
      if (norm in RELIC_LORE_META) set.add(norm);
    }
    for (const raw of extraDiscoveredRelicIds) {
      const norm = normalizeRelicCodexId(raw);
      if (norm in RELIC_LORE_META) set.add(norm);
    }
    return set;
  }, [townSave.discoveredRelics, extraDiscoveredRelicIds]);

  const unlockedCount = unlockedSpeciesSet.size;
  const encounteredGodCount = encounteredGodSet.size;
  const loggedCount =
    unlockedCount + encounteredGodCount + seenOnlySpeciesSet.size;
  const totalSpecies = MONSTER_ROSTER.length;
  const recoveredRelicCount = discoveredRelicSet.size;

  const unlockedLoreSet = useMemo(() => {
    const set = new Set<CodexLoreChapterId>([
      'world_genesis',
      'pngmon_archive',
      'relic_subroutines',
    ]);
    const bestFloor = townSave.bestFloor ?? 0;
    if (
      hasVisitedTown ||
      townSave.buildings.length > 0 ||
      townSave.totalRuns > 0 ||
      bestFloor >= 1
    ) {
      set.add('cyber_city_portal');
    }
    const discoveredTotal = Math.max(
      loggedCount,
      (townSave.discoveredSpeciesIds ?? []).length,
    );
    if (bestFloor >= 10 || discoveredTotal >= 15) {
      set.add('pcb_strata');
    }
    const hasLegendaryRelic = ['L01', 'L02', 'L03', 'L04', 'L05', 'L06'].some(
      (id) => discoveredRelicSet.has(id),
    );
    let hasMythicSpecies = encounteredGodSet.size > 0;
    if (!hasMythicSpecies) {
      for (let id = 127; id <= 151; id++) {
        if (
          unlockedSpeciesSet.has(id) ||
          seenOnlySpeciesSet.has(id) ||
          encounteredGodSet.has(id)
        ) {
          hasMythicSpecies = true;
          break;
        }
      }
    }
    if (bestFloor >= 25 || hasLegendaryRelic || hasMythicSpecies) {
      set.add('fracture_floor100');
    }
    return set;
  }, [
    hasVisitedTown,
    townSave.buildings.length,
    townSave.totalRuns,
    townSave.bestFloor,
    townSave.discoveredSpeciesIds,
    loggedCount,
    discoveredRelicSet,
    unlockedSpeciesSet,
    seenOnlySpeciesSet,
    encounteredGodSet,
  ]);

  const unlockedLoreCount = unlockedLoreSet.size;

  const filteredDexRoster = useMemo(() => {
    const q = dexSearch.trim().toLowerCase().replace(/^#/, '');
    return SORTED_ROSTER_BY_ID.filter((sp) => {
      if (dexRarityFilter !== 'ALL' && sp.rarityCategory !== dexRarityFilter) {
        return false;
      }
      if (dexTypeFilter !== 'ALL' && !sp.types.includes(dexTypeFilter)) {
        return false;
      }
      if (q.length > 0) {
        const idStr = String(sp.id);
        const logged = isUntameableSpecies(sp.id)
          ? encounteredGodSet.has(sp.id)
          : unlockedSpeciesSet.has(sp.id) || seenOnlySpeciesSet.has(sp.id);
        const matchesId = idStr.includes(q);
        const matchesName = logged && sp.name.toLowerCase().includes(q);
        const matchesType = sp.types.some((t) => t.toLowerCase().includes(q));
        const matchesStage = sp.stageLabel.toLowerCase().includes(q);
        if (!matchesId && !matchesName && !matchesType && !matchesStage) {
          return false;
        }
      }
      return true;
    });
  }, [
    dexSearch,
    dexRarityFilter,
    dexTypeFilter,
    unlockedSpeciesSet,
    encounteredGodSet,
    seenOnlySpeciesSet,
  ]);

  const filteredRelicIds = useMemo(() => {
    const q = relicSearch.trim().toLowerCase();
    return RELIC_CODEX_ORDER.filter((codexId) => {
      const meta = RELIC_LORE_META[codexId];
      if (!meta) return false;
      if (relicTierFilter !== 'ALL' && meta.tier !== relicTierFilter) {
        return false;
      }
      if (q.length > 0) {
        const gameplayId = toGameplayRelicId(codexId);
        const tierLabel = RELIC_TIER_COLORS[meta.tier].label.toLowerCase();
        const isDiscovered = discoveredRelicSet.has(codexId);
        if (!isDiscovered) {
          // Anti-leak: undiscovered relics match ONLY visible ID, rarity label, or '???'
          const maskedHay = [codexId, gameplayId, tierLabel, '???']
            .join(' ')
            .toLowerCase();
          if (!maskedHay.includes(q)) return false;
        } else {
          const item = ITEM_BY_ID[gameplayId];
          const hay = [
            codexId,
            gameplayId,
            meta.name,
            meta.group,
            meta.groupBadge,
            meta.kernelOrigin,
            meta.entry,
            tierLabel,
            item?.focus ?? '',
            item?.shortEffect ?? '',
            item?.description ?? '',
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
      }
      return true;
    });
  }, [relicSearch, relicTierFilter, discoveredRelicSet]);

  // Keep selectedRelicId synced cleanly when filters change on desktop
  useEffect(() => {
    if (filteredRelicIds.length > 0 && !filteredRelicIds.includes(selectedRelicId)) {
      setSelectedRelicId(filteredRelicIds[0]);
    }
  }, [filteredRelicIds, selectedRelicId]);

  const isSpeciesLogged = useCallback(
    (speciesId: number): boolean =>
      isUntameableSpecies(speciesId)
        ? encounteredGodSet.has(speciesId)
        : unlockedSpeciesSet.has(speciesId) || seenOnlySpeciesSet.has(speciesId),
    [encounteredGodSet, unlockedSpeciesSet, seenOnlySpeciesSet],
  );

  const openDexDetail = useCallback(
    (sp: MonsterSpecies) => {
      setInspectedSpeciesId(sp.id);
      setDetailSheetState('idle');
      setDetailSheetTrigger((t) => t + 1);
      setDetailHopCount(0);
      ensureSpeciesSpritesLoaded([sp.id], {priority: true});
      if (isSpeciesLogged(sp.id)) {
        playMonsterChirp(sp);
      } else {
        gameAudio.playCrispClick();
      }
    },
    [isSpeciesLogged],
  );

  const openRelicDetail = useCallback(
    (codexId: string) => {
      setSelectedRelicId(codexId);
      if (!isWideDesktopRef.current) {
        setIsMobileRelicDetailOpen(true);
      }
      gameAudio.playCrispClick();
    },
    [],
  );

  const detailNavInfo = useMemo(() => {
    if (inspectedSpeciesId === null) {
      return {
        list: filteredDexRoster,
        index: -1,
      };
    }
    const filteredIdx = filteredDexRoster.findIndex(
      (s) => s.id === inspectedSpeciesId,
    );
    if (filteredIdx >= 0) {
      return {list: filteredDexRoster, index: filteredIdx};
    }
    const allIdx = SORTED_ROSTER_BY_ID.findIndex(
      (s) => s.id === inspectedSpeciesId,
    );
    return {list: SORTED_ROSTER_BY_ID, index: Math.max(0, allIdx)};
  }, [inspectedSpeciesId, filteredDexRoster]);

  const stepInspectedEntry = useCallback(
    (delta: -1 | 1) => {
      const {list, index} = detailNavInfo;
      if (list.length === 0 || index < 0) return;
      const nextIdx = (index + delta + list.length) % list.length;
      const nextSp = list[nextIdx];
      if (!nextSp) return;
      setInspectedSpeciesId(nextSp.id);
      setDetailSheetState('idle');
      setDetailSheetTrigger((t) => t + 1);
      setDetailHopCount(0);
      gameAudio.playCrispClick();
    },
    [detailNavInfo],
  );
  stepInspectedEntryRef.current = stepInspectedEntry;

  const relicNavInfo = useMemo(() => {
    const activeList =
      filteredRelicIds.length > 0 ? filteredRelicIds : [...RELIC_CODEX_ORDER];
    const idx = activeList.indexOf(selectedRelicId);
    return {
      list: activeList,
      index: idx >= 0 ? idx : 0,
    };
  }, [filteredRelicIds, selectedRelicId]);

  const stepInspectedRelic = useCallback(
    (delta: -1 | 1) => {
      const {list, index} = relicNavInfo;
      if (list.length === 0) return;
      const nextIdx = (index + delta + list.length) % list.length;
      const nextId = list[nextIdx];
      if (!nextId) return;
      setSelectedRelicId(nextId);
      gameAudio.playCrispClick();
    },
    [relicNavInfo],
  );
  stepInspectedRelicRef.current = stepInspectedRelic;

  useEffect(() => {
    if (inspectedSpeciesId === null) return;
    ensureSpeciesSpritesLoaded([inspectedSpeciesId], {priority: true});
    const bgIds: number[] = [];
    const {list, index} = detailNavInfo;
    if (list.length > 1 && index >= 0) {
      bgIds.push(list[(index - 1 + list.length) % list.length].id);
      bgIds.push(list[(index + 1) % list.length].id);
    }
    const fam = getEvolutionFamily(inspectedSpeciesId);
    for (const m of fam.chain) bgIds.push(m.id);
    ensureSpeciesSpritesLoaded(bgIds);
  }, [inspectedSpeciesId, detailNavInfo]);

  const renderRelicDetailContent = (
    codexId: string,
    isStandaloneModal: boolean,
  ) => {
    const meta = getRelicLoreMeta(codexId);
    if (!meta) return null;
    const tierStyle = RELIC_TIER_COLORS[meta.tier];
    const gameplayId = toGameplayRelicId(codexId);
    const gameplayItem = ITEM_BY_ID[gameplayId] ?? getItem(gameplayId);
    const isDiscovered = discoveredRelicSet.has(codexId);
    const navCount = relicNavInfo.list.length;
    const navPos = relicNavInfo.index + 1;

    return (
      <div
        data-testid="relic-detail-inspector"
        style={{
          borderColor: isDiscovered ? tierStyle.hex : `${tierStyle.hex}77`,
          boxShadow: isDiscovered
            ? `0 0 24px ${tierStyle.hex}2b`
            : `0 0 12px ${tierStyle.hex}14`,
        }}
        className="w-full h-full flex flex-col bg-[#050912] border rounded-[2px] overflow-hidden">
        {/* Inspector Header */}
        <div className="w-full px-3.5 py-2.5 bg-[#0f2a52] border-b border-[#22d3ee]/35 flex items-start justify-between gap-2 shrink-0">
          <div className="flex items-start gap-2.5 min-w-0">
            <div
              style={{
                borderColor: isDiscovered
                  ? `${tierStyle.hex}aa`
                  : `${tierStyle.hex}55`,
                boxShadow: isDiscovered
                  ? `0 0 14px ${tierStyle.hex}33`
                  : undefined,
              }}
              className={`w-11 h-11 rounded-[2px] border ${
                isDiscovered ? tierStyle.bg : 'bg-[#050912]/90'
              } flex items-center justify-center shrink-0`}>
              {isDiscovered ? (
                <RelicShardIcon tier={meta.tier} size={28} />
              ) : (
                <LockedRelicGlyph color={tierStyle.hex} size={28} />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  data-testid="relic-detail-id"
                  className="px-1.5 py-0.5 rounded-[2px] bg-[#050912] border border-[#22d3ee]/60 text-[#22d3ee] text-[11px] font-bold tabular-nums leading-none">
                  {codexId}
                </span>
                <span
                  data-testid="relic-detail-tier"
                  className={`px-1.5 py-0.5 rounded-[2px] border text-[11px] font-bold uppercase leading-none ${tierStyle.border} ${tierStyle.bg} ${tierStyle.text}`}>
                  {tierStyle.label}
                </span>
                <span
                  data-testid="relic-detail-status"
                  className={`px-1.5 py-0.5 rounded-[2px] border text-[10px] font-bold uppercase leading-none ${
                    isDiscovered
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-[#050912]/80 border-slate-500/60 text-slate-300'
                  }`}>
                  {isDiscovered ? 'RECOVERED' : 'UNRECOVERED'}
                </span>
              </div>
              <h3
                data-testid="relic-detail-name"
                className={`crt-display text-base sm:text-lg font-bold leading-tight break-words ${
                  isDiscovered
                    ? 'text-white'
                    : 'text-slate-400 tracking-widest'
                }`}>
                {isDiscovered ? meta.name : '???'}
              </h3>
              <div
                data-testid="relic-detail-group"
                className={`text-[11px] font-semibold leading-snug ${
                  isDiscovered ? 'text-[#22d3ee]/90' : 'text-slate-400'
                }`}>
                {isDiscovered ? meta.group : '??? — UNDECRYPTED'}
              </div>
            </div>
          </div>

          {isStandaloneModal && (
            <button
              type="button"
              autoFocus
              data-testid="close-relic-detail-button"
              aria-label="Close Relic Inspector"
              onClick={() => {
                setIsMobileRelicDetailOpen(false);
                gameAudio.playCrispClick();
              }}
              className="shrink-0 min-h-[36px] px-2.5 py-1 bg-[#22d3ee] hover:bg-cyan-300 text-[#050912] rounded-[2px] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer">
              <X size={14} />
              <span>[CLOSE]</span>
            </button>
          )}
        </div>

        {/* Inspector Body */}
        <div className="flex-1 min-h-0 overflow-y-auto touch-auto p-3.5 space-y-3">
          {/* KERNEL ORIGIN Readout */}
          <div className="w-full rounded-[2px] bg-[#0f2a52]/80 border border-[#22d3ee]/35 p-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-wider uppercase">
              <span className="text-[#e879f9]">// KERNEL_ORIGIN</span>
              <span className={isDiscovered ? tierStyle.text : 'text-slate-400'}>
                {isDiscovered ? meta.groupBadge : 'LOCKED'}
              </span>
            </div>
            <div
              data-testid="relic-detail-origin"
              className={`text-xs sm:text-sm font-bold break-words leading-snug ${
                isDiscovered ? 'text-[#22d3ee]' : 'text-slate-400 tracking-wide'
              }`}>
              {isDiscovered ? meta.kernelOrigin : '??? — UNDECRYPTED'}
            </div>
          </div>

          {/* Live Gameplay Effect Box */}
          <div
            style={{
              borderLeftColor: isDiscovered
                ? tierStyle.hex
                : `${tierStyle.hex}66`,
            }}
            className="w-full rounded-[2px] bg-[#0f2a52]/55 border border-[#22d3ee]/25 border-l-2 p-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-wider uppercase">
              <span className="text-[#22d3ee]">// SYSTEM_EFFECT</span>
              <span className="text-slate-300">
                {isDiscovered && gameplayItem ? gameplayItem.focus : 'LOCKED'}
              </span>
            </div>
            <p
              data-testid="relic-detail-effect"
              className={`text-xs leading-relaxed ${
                isDiscovered ? 'text-slate-100' : 'text-slate-300/80'
              }`}>
              {isDiscovered && gameplayItem
                ? gameplayItem.description
                : '[LOCKED] Obtain this relic during a delve to record its specifications.'}
            </p>
          </div>

          {/* Verbatim Relic Lore Entry (Gated Until Obtained) */}
          <div className="w-full rounded-[2px] bg-[#0a162c] border border-[#e879f9]/35 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-wider uppercase">
              <span className="text-[#e879f9]">// ARCHIVE_LORE_ENTRY</span>
              <span className="text-[#22d3ee]/70 tabular-nums">
                SHARD://{codexId}
              </span>
            </div>
            <p
              data-testid="relic-detail-lore"
              className={`text-xs sm:text-sm leading-relaxed break-words ${
                isDiscovered ? 'text-slate-100' : 'text-slate-300/80 italic'
              }`}>
              {isDiscovered
                ? getRelicLore(codexId)
                : 'Encrypted shard... awaiting Relic Scraper decryption. Obtain this relic from a Cyber Data Chest or Boss Chest to unlock its full lore entry.'}
            </p>
          </div>
        </div>

        {/* Footer: Prev / Next Navigation */}
        <div className="w-full px-3 py-2 bg-[#0f2a52] border-t border-[#22d3ee]/30 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            data-testid="relic-detail-prev"
            disabled={navCount <= 1}
            onClick={() => stepInspectedRelic(-1)}
            className="min-h-[36px] px-2.5 py-1 rounded-[2px] bg-[#050912] hover:bg-[#22d3ee] hover:text-[#050912] disabled:opacity-40 disabled:cursor-not-allowed border border-[#22d3ee]/60 text-[#22d3ee] font-bold text-xs transition-colors cursor-pointer">
            ◀ PREV
          </button>

          <div className="text-center min-w-0 tabular-nums">
            <div className="text-[11px] font-bold text-slate-100">
              RELIC {navPos} / {Math.max(1, navCount)}
            </div>
            {isStandaloneModal && (
              <div className="hidden sm:block text-[10px] text-[#22d3ee]/75">
                {activeInputMode === 'gamepad' && controlConfig
                  ? `${formatGamepadButton(4, controlConfig.glyphStyle)}/${formatGamepadButton(5, controlConfig.glyphStyle)} FLIP · ${formatGamepadButton(controlConfig.gamepad.uiCancel, controlConfig.glyphStyle)} BACK`
                  : '← / → FLIP · ESC BACK'}
              </div>
            )}
          </div>

          <button
            type="button"
            data-testid="relic-detail-next"
            disabled={navCount <= 1}
            onClick={() => stepInspectedRelic(1)}
            className="min-h-[36px] px-2.5 py-1 rounded-[2px] bg-[#050912] hover:bg-[#22d3ee] hover:text-[#050912] disabled:opacity-40 disabled:cursor-not-allowed border border-[#22d3ee]/60 text-[#22d3ee] font-bold text-xs transition-colors cursor-pointer">
            NEXT ▶
          </button>
        </div>
      </div>
    );
  };

  const isNavyPcbTab = codexTab === 'RELICS' || codexTab === 'LORE';

  return (
    <>
      <div
        ref={pngDexRef}
        role="dialog"
        aria-modal="true"
        aria-label="Codex"
        data-overlay-container=""
        data-playground-modal="true"
        data-testid="pngdex-modal"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
          gameAudio.playCrispClick();
        }}
        style={{
          paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
          paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
          paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
        }}
        className="fixed inset-0 z-[55] bg-[#020605]/92 flex items-center justify-center p-1.5 sm:p-3 touch-auto">
        <div
          onClick={(e) => e.stopPropagation()}
          className={`crt-frame w-full ${
            isNavyPcbTab
              ? 'max-w-5xl bg-[#050912] border-[#22d3ee]/70'
              : 'max-w-4xl bg-[#030907] border-emerald-500/65'
          } h-[calc(100dvh-12px)] sm:h-[min(90dvh,740px)] min-h-0 overflow-hidden flex flex-col border rounded-[2px] transition-colors`}>
          {/* Codex Header */}
          <div
            className={`w-full flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 sm:py-2 border-b shrink-0 ${
              isNavyPcbTab
                ? 'border-[#22d3ee]/35 bg-[#0f2a52]'
                : 'border-emerald-500/30 bg-[#050e0b]'
            }`}>
            <div className="flex items-center gap-2 min-w-0">
              {codexTab === 'RELICS' ? (
                <RelicShardIcon tier="kernel" size={20} />
              ) : codexTab === 'LORE' ? (
                <Sparkles size={17} className="text-[#eab308] shrink-0" />
              ) : (
                <PixelBookIcon size={17} />
              )}
              <div className="min-w-0">
                <h2
                  data-testid="codex-modal-heading"
                  className={`crt-display text-base sm:text-xl [@media(max-height:450px)]:text-sm font-bold leading-tight truncate tracking-wider ${
                    isNavyPcbTab ? 'text-[#22d3ee]' : 'text-emerald-300'
                  }`}>
                  // CODEX
                </h2>
                <p
                  className={`text-[11px] sm:text-xs tabular-nums truncate ${
                    isNavyPcbTab ? 'text-slate-200/85' : 'text-emerald-200/75'
                  }`}>
                  {codexTab === 'RELICS' ? (
                    <>
                      <span
                        data-testid="relic-codex-recovered-count"
                        className="text-[#22d3ee] font-bold">
                        {recoveredRelicCount}/{RELIC_CODEX_TOTAL} RECOVERED
                      </span>{' '}
                      · 6 Legendary · 8 Rare · 12 Uncommon · 14 Common
                    </>
                  ) : codexTab === 'LORE' ? (
                    <>
                      <span
                        data-testid="lore-codex-unlocked-count"
                        className="text-[#eab308] font-bold">
                        {unlockedLoreCount}/{CODEX_LORE_CHAPTERS.length}{' '}
                        DECRYPTED
                      </span>{' '}
                      · World Lore &amp; Gathered Field Intel
                    </>
                  ) : (
                    <>
                      <span
                        data-testid="pngdex-codex-logged-count"
                        className="text-emerald-300 font-bold">
                        {loggedCount}/{totalSpecies} LOGGED
                      </span>{' '}
                      ({unlockedCount}/{RECRUITABLE_SPECIES_COUNT} Playable ·{' '}
                      {encounteredGodCount}/3 Bosses) · Evo Lv.
                      {EVOLVE_STAGE2_LEVEL}/{EVOLVE_2STAGE_LEVEL}/
                      {EVOLVE_STAGE3_LEVEL}
                    </>
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              autoFocus
              data-testid="close-pngdex-button"
              onClick={() => {
                onClose();
                gameAudio.playCrispClick();
              }}
              className={`shrink-0 min-h-[38px] px-3 py-1 rounded-[2px] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer ${
                isNavyPcbTab
                  ? 'bg-[#22d3ee] hover:bg-cyan-300 text-[#050912]'
                  : 'bg-emerald-400 hover:bg-emerald-300 text-[#030907]'
              }`}>
              <X size={15} />
              <span>[CLOSE]</span>
            </button>
          </div>

          {/* Flat 3-Tab Segmented Switcher: PNGMON (155) | RELICS (40) | LORE */}
          <div
            className={`w-full grid grid-cols-3 border-b divide-x shrink-0 ${
              isNavyPcbTab
                ? 'border-[#22d3ee]/30 divide-[#22d3ee]/25 bg-[#050912]'
                : 'border-emerald-500/25 divide-emerald-500/25 bg-[#030907]'
            }`}>
            <button
              type="button"
              data-testid="pngdex-tab-roster"
              onClick={() => {
                setCodexTab('ROSTER');
                gameAudio.playCrispClick();
              }}
              className={`min-h-[40px] px-1.5 sm:px-3 py-1.5 font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                codexTab === 'ROSTER'
                  ? 'bg-emerald-500/20 text-emerald-200 border-b-2 border-emerald-400'
                  : isNavyPcbTab
                    ? 'bg-[#050912] hover:bg-[#0f2a52]/70 text-slate-300'
                    : 'bg-[#030907] hover:bg-emerald-500/10 text-emerald-200/65'
              }`}>
              <PixelBookIcon size={13} />
              <span className="truncate">PNGMON ({totalSpecies})</span>
            </button>

            <button
              type="button"
              data-testid="pngdex-tab-relics"
              onClick={() => {
                setCodexTab('RELICS');
                gameAudio.playCrispClick();
              }}
              className={`min-h-[40px] px-1.5 sm:px-3 py-1.5 font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                codexTab === 'RELICS'
                  ? 'bg-[#0f2a52] text-[#22d3ee] border-b-2 border-[#e879f9]'
                  : 'bg-[#030907] hover:bg-[#0f2a52]/60 text-[#e879f9]/85 hover:text-[#22d3ee]'
              }`}>
              <RelicShardIcon tier="kernel" size={14} />
              <span className="truncate">RELICS (40)</span>
            </button>

            <button
              type="button"
              data-testid="pngdex-tab-lore"
              onClick={() => {
                setCodexTab('LORE');
                gameAudio.playCrispClick();
              }}
              className={`min-h-[40px] px-1.5 sm:px-3 py-1.5 font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                codexTab === 'LORE'
                  ? 'bg-[#0f2a52] text-[#eab308] border-b-2 border-[#eab308]'
                  : isNavyPcbTab
                    ? 'bg-[#050912] hover:bg-[#0f2a52]/70 text-[#eab308]/85 hover:text-[#eab308]'
                    : 'bg-[#030907] hover:bg-[#0f2a52]/60 text-[#eab308]/85 hover:text-[#eab308]'
              }`}>
              <Sparkles size={13} className="shrink-0" />
              <span className="truncate">
                LORE ({unlockedLoreCount}/{CODEX_LORE_CHAPTERS.length})
              </span>
            </button>
          </div>

          {/* TAB 1: DECLUTTERED 155-PNGMON ROSTER */}
          {codexTab === 'ROSTER' && (
            <div className="w-full flex-1 min-h-0 flex flex-col overflow-hidden">
              {/* Search + Filters Strip */}
              <div className="w-full p-2 sm:px-3.5 [@media(max-height:520px)]:py-1.5 border-b border-emerald-500/25 bg-[#050e0b] space-y-1.5 shrink-0">
                <div className="w-full flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                  <input
                    type="text"
                    value={dexSearch}
                    onChange={(e) => setDexSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Escape') e.stopPropagation();
                    }}
                    placeholder="> search #ID, name, or type..."
                    aria-label="Search Codex Monsters"
                    className="flex-1 min-w-[140px] min-h-[36px] px-2.5 py-1 rounded-[2px] bg-[#030907] border border-emerald-500/35 focus:border-emerald-400 text-xs text-emerald-50 placeholder:text-emerald-200/40 outline-none"
                  />
                  <select
                    value={dexTypeFilter}
                    onChange={(e) =>
                      setDexTypeFilter(e.target.value as 'ALL' | ElementType)
                    }
                    onKeyDown={(e) => {
                      if (e.key !== 'Escape') e.stopPropagation();
                    }}
                    aria-label="Filter Codex Monsters by type"
                    className="min-h-[36px] px-2 py-1 rounded-[2px] bg-[#030907] border border-emerald-500/35 focus:border-cyan-400 text-xs font-bold text-cyan-200 outline-none">
                    <option value="ALL">ALL 13 TYPES</option>
                    {ALL_MONSTER_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="w-full flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1">
                    {RARITY_FILTER_TABS.map((tab) => {
                      const active = dexRarityFilter === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => {
                            setDexRarityFilter(tab);
                            gameAudio.playCrispClick();
                          }}
                          className={`px-2 py-0.5 rounded-[2px] border text-[11px] font-bold transition-colors cursor-pointer ${
                            active
                              ? tab === 'Legend'
                                ? 'bg-amber-400 text-[#030907] border-amber-200'
                                : tab === 'Pseudo'
                                  ? 'bg-cyan-400 text-[#030907] border-cyan-200'
                                  : tab === 'God'
                                    ? 'bg-rose-500 text-white border-rose-300'
                                    : 'bg-emerald-400 text-[#030907] border-emerald-200'
                              : 'bg-[#030907] hover:bg-emerald-500/15 text-emerald-200/75 border-emerald-500/25'
                          }`}>
                          {tab === 'ALL' ? 'ALL' : tab.toUpperCase()}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[11px] font-bold text-emerald-200/70 tabular-nums">
                    {filteredDexRoster.length}/{totalSpecies}
                  </span>
                </div>
              </div>

              {/* Scrollable Flat 155-Entry Grid (Fills 100% of remaining modal height!) */}
              <div className="w-full flex-1 min-h-0 overflow-y-auto touch-auto">
                {filteredDexRoster.length === 0 ? (
                  <div className="w-full p-6 text-center text-xs text-emerald-200/60">
                    &gt; NO MATCHING ENTRIES FOUND.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredDexRoster.map((sp) => (
                      <CodexMonsterCard
                        key={sp.id}
                        sp={sp}
                        isLogged={isSpeciesLogged(sp.id)}
                        spriteSrc={getMonsterSpriteSrc(sp.id, assetsManifest)}
                        onInspect={openDexDetail}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: DECLUTTERED RELIC CODEX (40 ENTRIES — PCB DARK-NAVY THEME) */}
          {codexTab === 'RELICS' && (
            <div
              data-testid="relic-codex-panel"
              className="w-full flex-1 min-h-0 flex flex-col overflow-hidden bg-[#050912] text-slate-100">
              {/* Search + Rarity Filter Bar */}
              <div className="w-full px-3 py-2 [@media(max-height:520px)]:py-1.5 bg-[#071124] border-b border-[#22d3ee]/25 space-y-1.5 shrink-0">
                <div className="w-full flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                  <input
                    type="text"
                    value={relicSearch}
                    onChange={(e) => setRelicSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Escape') e.stopPropagation();
                    }}
                    placeholder="> search ID (L01, UC08), rarity, or recovered relic..."
                    aria-label="Search Codex Relics"
                    data-testid="relic-codex-search"
                    className="flex-1 min-w-[150px] min-h-[36px] px-2.5 py-1 rounded-[2px] bg-[#050912] border border-[#22d3ee]/40 focus:border-[#e879f9] text-xs text-slate-100 placeholder:text-slate-400 outline-none"
                  />
                  <span className="text-[11px] font-bold text-[#22d3ee] tabular-nums shrink-0">
                    {filteredRelicIds.length}/{RELIC_CODEX_TOTAL} SHARDS
                  </span>
                </div>

                <div className="w-full flex flex-wrap items-center gap-1.5">
                  {RELIC_TIER_FILTER_TABS.map((tab) => {
                    const active = relicTierFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        data-testid={`relic-filter-${tab.id}`}
                        onClick={() => {
                          setRelicTierFilter(tab.id);
                          gameAudio.playCrispClick();
                        }}
                        style={
                          active
                            ? {
                                backgroundColor: tab.hex,
                                borderColor: tab.hex,
                                color: '#050912',
                              }
                            : {
                                borderColor: `${tab.hex}75`,
                                color: tab.hex,
                              }
                        }
                        className={`px-2 py-1 rounded-[2px] border text-[10px] sm:text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          active ? '' : 'bg-[#050912] hover:bg-[#0f2a52]'
                        }`}>
                        <span className="hidden md:inline">{tab.label}</span>
                        <span className="md:hidden">{tab.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Main Body: Responsive 2-Column Split in Landscape & Desktop (Full Remaining Height!) */}
              <div className="w-full flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-12 overflow-hidden">
                {/* Scrollable 40-Relic Card Grid */}
                <div
                  className={`${
                    isWideDesktop
                      ? 'sm:col-span-7 border-r border-[#22d3ee]/25'
                      : 'sm:col-span-12'
                  } h-full min-h-0 overflow-y-auto touch-auto p-2`}>
                  {filteredRelicIds.length === 0 ? (
                    <div className="w-full p-6 text-center text-xs text-slate-400">
                      &gt; NO MATCHING RELIC SHARDS FOUND.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {filteredRelicIds.map((codexId) => (
                        <CodexRelicCard
                          key={codexId}
                          codexId={codexId}
                          isDiscovered={discoveredRelicSet.has(codexId)}
                          isSelected={selectedRelicId === codexId}
                          onSelect={openRelicDetail}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Side Relic Detail Inspector (Landscape & Desktop) */}
                {isWideDesktop && (
                  <div className="sm:col-span-5 h-full min-h-0 p-2 bg-[#050912] flex flex-col overflow-hidden">
                    {renderRelicDetailContent(selectedRelicId, false)}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: WORLD LORE & GATHERED ARCHIVE (ZERO TEXT-WALL SINGLE-ENTRY READER) */}
          {codexTab === 'LORE' && (() => {
            const activeChapter =
              CODEX_LORE_CHAPTERS.find((c) => c.id === selectedLoreId) ??
              CODEX_LORE_CHAPTERS[0];
            const activeUnlocked = unlockedLoreSet.has(activeChapter.id);

            return (
              <div
                data-testid="lore-codex-panel"
                className="w-full flex-1 min-h-0 bg-[#050912] text-slate-100 grid grid-cols-1 sm:grid-cols-12 overflow-hidden">
                {/* Chapter Selector (Left List in Landscape & Desktop, Compact Pills in Portrait) */}
                <div className="sm:col-span-5 border-b sm:border-b-0 sm:border-r border-[#22d3ee]/25 bg-[#071124] p-2 flex flex-wrap sm:flex-col gap-1.5 sm:overflow-y-auto min-h-0">
                  {CODEX_LORE_CHAPTERS.map((chapter) => {
                    const isUnlocked = unlockedLoreSet.has(chapter.id);
                    const isSelected = activeChapter.id === chapter.id;
                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        data-testid={`lore-chapter-${chapter.id}`}
                        onClick={() => {
                          setSelectedLoreId(chapter.id);
                          gameAudio.playCrispClick();
                        }}
                        style={
                          isSelected
                            ? {
                                borderColor: isUnlocked
                                  ? chapter.accentHex
                                  : '#64748b',
                              }
                            : undefined
                        }
                        className={`sm:w-full px-2 py-1.5 rounded-[2px] border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-[#0f2a52] text-white'
                            : isUnlocked
                              ? 'bg-[#050912] hover:bg-[#0f2a52]/70 border-[#22d3ee]/30 text-slate-200'
                              : 'bg-[#050912]/70 hover:bg-[#0a162c] border-slate-700/70 text-slate-400'
                        }`}>
                        <div className="min-w-0">
                          <div
                            style={{
                              color: isUnlocked ? chapter.accentHex : '#94a3b8',
                            }}
                            className="text-[11px] sm:text-xs font-bold truncate">
                            <span className="hidden md:inline">
                              {chapter.title}
                            </span>
                            <span className="md:hidden">
                              {chapter.shortTitle}
                            </span>
                          </div>
                          {!isUnlocked && chapter.unlockHint && (
                            <div className="hidden lg:block text-[9.5px] text-slate-400 truncate mt-0.5">
                              LOCKED · {chapter.unlockHint}
                            </div>
                          )}
                        </div>
                        <span
                          className={`shrink-0 px-1.5 py-0.5 rounded-[2px] border text-[9px] font-extrabold ${
                            isUnlocked
                              ? 'bg-emerald-500/15 border-emerald-400/65 text-emerald-300'
                              : 'bg-[#050912] border-slate-600 text-slate-400'
                          }`}>
                          {isUnlocked ? 'OPEN' : 'LOCK'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Focused Single-Entry Reader Pane */}
                <div className="sm:col-span-7 min-h-0 overflow-y-auto p-3 sm:p-4 flex flex-col justify-between gap-3 bg-[#050912]">
                  <div
                    data-testid="lore-reader-pane"
                    className="w-full rounded-[2px] bg-[#0a162c] border border-[#22d3ee]/35 p-4 [@media(max-height:450px)]:p-3 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#22d3ee]/25">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold tracking-wider uppercase text-[#e879f9]">
                          // ARCHIVE_FILE :: {activeChapter.tag}
                        </div>
                        <h3
                          data-testid="lore-reader-title"
                          style={{
                            color: activeUnlocked
                              ? activeChapter.accentHex
                              : '#94a3b8',
                          }}
                          className="crt-display text-base sm:text-xl [@media(max-height:450px)]:text-sm font-bold leading-tight mt-0.5">
                          {activeChapter.title}
                        </h3>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-[2px] border text-[10px] font-extrabold ${
                          activeUnlocked
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                            : 'bg-[#050912] border-amber-400/60 text-amber-300'
                        }`}>
                        {activeUnlocked ? 'DECRYPTED' : 'ENCRYPTED'}
                      </span>
                    </div>

                    {activeUnlocked ? (
                      <p
                        data-testid="lore-reader-body"
                        style={{borderLeftColor: activeChapter.accentHex}}
                        className="border-l-2 pl-3 text-xs sm:text-sm text-slate-100 leading-relaxed">
                        {activeChapter.body}
                      </p>
                    ) : (
                      <div
                        data-testid="lore-reader-locked"
                        className="py-4 text-center space-y-2">
                        <div className="text-xs font-bold tracking-widest text-slate-400">
                          [ ENCRYPTED SIGNAL PACKET ]
                        </div>
                        <div className="inline-block px-3 py-1 rounded-[2px] bg-[#0f2a52] border border-[#eab308]/75 text-[#eab308] text-xs font-bold">
                          {activeChapter.unlockHint ??
                            'EXPLORE FURTHER TO DECRYPT'}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Prev / Next Chapter Footer */}
                  <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-[#22d3ee]/25">
                    <button
                      type="button"
                      onClick={() => {
                        const idx = CODEX_LORE_CHAPTERS.findIndex(
                          (c) => c.id === activeChapter.id,
                        );
                        const prev =
                          CODEX_LORE_CHAPTERS[
                            (idx - 1 + CODEX_LORE_CHAPTERS.length) %
                              CODEX_LORE_CHAPTERS.length
                          ];
                        setSelectedLoreId(prev.id);
                        gameAudio.playCrispClick();
                      }}
                      className="min-h-[36px] px-3 py-1 rounded-[2px] bg-[#0f2a52] hover:bg-[#22d3ee] text-[#22d3ee] hover:text-[#050912] border border-[#22d3ee]/60 font-bold text-xs transition-colors cursor-pointer">
                      ◀ PREV
                    </button>
                    <span className="text-[11px] font-bold text-slate-300 tabular-nums">
                      ENTRY {activeChapter.code} / 0
                      {CODEX_LORE_CHAPTERS.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const idx = CODEX_LORE_CHAPTERS.findIndex(
                          (c) => c.id === activeChapter.id,
                        );
                        const next =
                          CODEX_LORE_CHAPTERS[
                            (idx + 1) % CODEX_LORE_CHAPTERS.length
                          ];
                        setSelectedLoreId(next.id);
                        gameAudio.playCrispClick();
                      }}
                      className="min-h-[36px] px-3 py-1 rounded-[2px] bg-[#0f2a52] hover:bg-[#22d3ee] text-[#22d3ee] hover:text-[#050912] border border-[#22d3ee]/60 font-bold text-xs transition-colors cursor-pointer">
                      NEXT ▶
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* MOBILE / NARROW VIEWPORT RELIC DETAIL INSPECTOR OVERLAY */}
      {relicModalActive && (
        <div
          ref={relicDetailModalRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Relic Entry ${selectedRelicId}`}
          data-overlay-container=""
          data-playground-modal="true"
          data-testid="relic-detail-modal"
          onClick={(e) => {
            e.stopPropagation();
            setIsMobileRelicDetailOpen(false);
            gameAudio.playCrispClick();
          }}
          className="fixed inset-0 z-[60] bg-[#050912]/94 overflow-y-auto touch-auto">
          <div className="min-h-full flex flex-col items-center p-2 sm:p-4">
            <div
              onClick={(e) => e.stopPropagation()}
              className="m-auto w-full max-w-lg max-h-[calc(100dvh-16px)] flex flex-col">
              {renderRelicDetailContent(selectedRelicId, true)}
            </div>
          </div>
        </div>
      )}

      {/* MONSTER CODEX CLOSE-UP SPRITE & LORE ENTRY INSPECTOR MODAL (FLAT SINGLE-FRAME CRT) */}
      {inspectedSpeciesId !== null &&
        (() => {
          const sp = getSpecies(inspectedSpeciesId);
          const isUntameable = isUntameableSpecies(sp.id);
          const isEncounteredBoss =
            isUntameable && encounteredGodSet.has(sp.id);
          const isRecruited = !isUntameable && unlockedSpeciesSet.has(sp.id);
          const isSeenOnly =
            !isUntameable && !isRecruited && seenOnlySpeciesSet.has(sp.id);
          const isLogged = isUntameable
            ? isEncounteredBoss
            : isRecruited || isSeenOnly;
          const isGod = sp.rarityCategory === 'God' || isUntameable;
          const isLegend = sp.rarityCategory === 'Legend';
          const isPseudo = sp.rarityCategory === 'Pseudo';
          const stats = computeMonsterStats(sp.id, 1, 0);
          const vis = LINE_VISUALS[sp.lineType];
          const loreMeta = getMonsterLoreMeta(sp.id);
          const loreText = getMonsterLore(sp.id);
          const evoFamily = getEvolutionFamily(sp.id);
          const godStageNum = GOD_PHASE_IDS.indexOf(sp.id) + 1;
          const statusLabel = isUntameable
            ? isEncounteredBoss
              ? 'ENCOUNTERED'
              : 'UNDISCOVERED'
            : isRecruited
              ? 'IN KENNEL'
              : isSeenOnly
                ? 'ENCOUNTERED'
                : 'UNDISCOVERED';
          const statusClass =
            statusLabel === 'IN KENNEL'
              ? 'text-emerald-300 border-emerald-400/70'
              : statusLabel === 'ENCOUNTERED'
                ? 'text-amber-300 border-amber-400/70'
                : 'text-emerald-200/60 border-emerald-500/30';
          const isAnomalyLore = loreMeta?.tier === 'anomaly';
          const frameBorderClass = isGod
            ? 'crt-frame-crimson border-rose-400/85'
            : isAnomalyLore
              ? 'border-fuchsia-400/85 shadow-[0_0_24px_rgba(192,132,252,0.22)]'
              : isLegend
                ? 'crt-frame-amber border-amber-400/85'
                : isPseudo
                  ? 'crt-frame-cyan border-cyan-400/85'
                  : 'border-emerald-400/85';

          const maxBar = 180;
          const statBars = [
            {
              key: 'HP',
              val: stats.hpStat,
              max: maxBar,
              text: 'text-emerald-300',
              bar: 'bg-emerald-400',
            },
            {
              key: 'STR',
              val: stats.str,
              max: maxBar,
              text: 'text-orange-300',
              bar: 'bg-orange-400',
            },
            {
              key: 'DEF',
              val: stats.def,
              max: maxBar,
              text: 'text-blue-300',
              bar: 'bg-blue-400',
            },
            {
              key: 'INT',
              val: stats.int,
              max: maxBar,
              text: 'text-cyan-300',
              bar: 'bg-cyan-400',
            },
            {
              key: 'WIL',
              val: stats.wil,
              max: maxBar,
              text: 'text-indigo-300',
              bar: 'bg-indigo-400',
            },
            {
              key: 'SPD',
              val: stats.spd,
              max: maxBar,
              text: 'text-yellow-300',
              bar: 'bg-yellow-400',
            },
          ];

          const navCount = detailNavInfo.list.length;
          const navPos = detailNavInfo.index >= 0 ? detailNavInfo.index + 1 : 1;
          const spriteCanvasSize = Math.round(216 * detailZoom);
          const hasSheetAnim = isLogged && hasSpeciesSpriteSheet(sp.id);
          const sheetArchetypeLabel = getSpeciesSpriteSheetLabel(sp.id);

          return (
            <div
              ref={pngDexDetailRef}
              role="dialog"
              aria-modal="true"
              aria-label={`Codex Entry #${String(sp.id).padStart(3, '0')} ${isLogged ? sp.name : 'Undiscovered'}`}
              data-overlay-container=""
              data-playground-modal="true"
              data-testid="pngdex-detail-modal"
              onClick={(e) => {
                e.stopPropagation();
                setInspectedSpeciesId(null);
                gameAudio.playCrispClick();
              }}
              style={{
                paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
                paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
                paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
                paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
              }}
              className="fixed inset-0 z-[60] bg-[#020605]/94 flex items-center justify-center p-1.5 sm:p-3 touch-auto">
              <div
                onClick={(e) => e.stopPropagation()}
                className={`crt-frame w-full max-w-3xl h-[calc(100dvh-12px)] sm:h-[min(90dvh,700px)] min-h-0 overflow-hidden flex flex-col bg-[#030907] border rounded-[2px] ${frameBorderClass}`}>
                  {/* TOP HEADER BAR */}
                  <div className="w-full flex items-start justify-between gap-2 px-3 py-2 [@media(max-height:520px)]:py-1.5 border-b border-emerald-500/30 bg-[#050e0b] shrink-0">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs sm:text-sm font-bold text-cyan-300 tabular-nums">
                          #{String(sp.id).padStart(3, '0')}
                        </span>
                        <h2
                          data-testid="pngdex-detail-name"
                          className={`crt-display text-lg sm:text-2xl [@media(max-height:450px)]:text-base font-bold leading-tight truncate ${
                            isLogged
                              ? 'text-emerald-50'
                              : 'text-emerald-200/50 tracking-widest'
                          }`}>
                          {isLogged ? sp.name : '???'}
                        </h2>
                        <span
                          data-testid="pngdex-detail-status"
                          className={`px-1.5 py-0 rounded-[2px] border text-[11px] font-bold whitespace-nowrap ${statusClass}`}>
                          {statusLabel}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                        {sp.types.map((t) => (
                          <span
                            key={t}
                            className={`px-1.5 py-0 rounded-[2px] border ${TYPE_BADGE_STYLES[t]}`}>
                            {t}
                          </span>
                        ))}
                        {isUntameable ? (
                          <span className="text-rose-300">
                            [BOSS · UNTAMEABLE]
                          </span>
                        ) : (
                          <span className="text-amber-300">
                            [{sp.stageLabel.toUpperCase()}]
                          </span>
                        )}
                        <span
                          data-testid="pngdex-detail-role-growth"
                          className="text-cyan-300 uppercase">
                          {isUntameable && godStageNum > 0
                            ? `STAGE ${godStageNum}/3 · ${ROLE_GROWTH_PROFILES[sp.role].badgeTag}`
                            : ROLE_GROWTH_PROFILES[sp.role].badgeTag}
                        </span>
                        {hasSheetAnim && (
                          <span
                            data-testid="pngdex-sprite-sheet-badge"
                            className="px-1.5 py-0 rounded-[2px] border border-cyan-400/80 bg-cyan-500/20 text-cyan-200 text-[10px] font-bold tracking-wide uppercase whitespace-nowrap">
                            {sheetArchetypeLabel}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      autoFocus
                      data-testid="close-pngdex-detail-button"
                      aria-label="Close Entry Inspector and return to Codex"
                      onClick={() => {
                        setInspectedSpeciesId(null);
                        gameAudio.playCrispClick();
                      }}
                      className="shrink-0 min-h-[38px] px-3 py-1 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer">
                      <X size={15} />
                      <span>[CLOSE]</span>
                    </button>
                  </div>

                  {/* MAIN BODY: FLAT 2-COLUMN SPLIT WITH HAIRLINE DIVIDER (FULL REMAINING HEIGHT) */}
                  <div className="w-full flex-1 min-h-0 overflow-y-auto sm:overflow-hidden grid grid-cols-1 sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-emerald-500/25">
                    {/* LEFT: CLOSE-UP SPRITE VIEWPORT */}
                    <div className="sm:col-span-5 p-2.5 sm:p-3 flex flex-col items-center justify-center gap-1.5 sm:overflow-y-auto min-h-0">
                      <button
                        type="button"
                        data-testid="pngdex-detail-sprite-stage"
                        title={
                          isLogged
                            ? hasSheetAnim
                              ? `Tap ${sp.name} to preview ATTACK & chirp!`
                              : `Tap ${sp.name} to chirp & hop!`
                            : 'Locked — Encounter in Dungeon to reveal'
                        }
                        onClick={() => {
                          if (isLogged) {
                            if (hasSheetAnim) {
                              setDetailSheetState('attack');
                              setDetailSheetTrigger((t) => t + 1);
                            } else {
                              setDetailHopCount((c) => c + 1);
                            }
                            playMonsterChirp(sp);
                          } else {
                            gameAudio.playErrorBuzz();
                          }
                        }}
                        style={{
                          backgroundImage: `radial-gradient(ellipse at center, ${
                            isLogged
                              ? `${sp.color || vis?.color || '#22d3ee'}26`
                              : 'rgba(34,211,238,0.10)'
                          } 0%, rgba(3,9,7,0.96) 74%), linear-gradient(to right, rgba(34,197,94,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,197,94,0.08) 1px, transparent 1px)`,
                          backgroundSize: '100% 100%, 20px 20px, 20px 20px',
                        }}
                        className="relative w-full aspect-square max-w-[220px] [@media(max-height:450px)]:max-w-[164px] rounded-[2px] border border-emerald-500/45 bg-[#050e0b] overflow-hidden flex items-center justify-center cursor-pointer">
                        <div
                          className="flex items-center justify-center shrink-0 transition-all duration-150"
                          style={{
                            width: `${Math.round(100 * detailZoom)}%`,
                            height: `${Math.round(100 * detailZoom)}%`,
                            transform:
                              detailZoom > 1 ? 'translateY(-4%)' : undefined,
                          }}>
                          <AnimatedMonsterSprite
                            speciesId={sp.id}
                            src={getMonsterSpriteSrc(sp.id, assetsManifest)}
                            size={spriteCanvasSize}
                            animateMove={
                              hasSheetAnim
                                ? detailSheetState === 'move'
                                : detailAnimMode === 'walk'
                            }
                            spriteSheetState={
                              hasSheetAnim ? detailSheetState : undefined
                            }
                            spriteSheetStateKey={detailSheetTrigger}
                            disableSpriteSheet={!isLogged}
                            drawShadow={isLogged}
                            drawStageAura={isLogged}
                            hopTrigger={detailHopCount}
                            alt={isLogged ? sp.name : 'Undiscovered PNGMon'}
                            className={
                              isLogged
                                ? 'drop-shadow-[0_6px_14px_rgba(0,0,0,0.88)]'
                                : 'brightness-0 opacity-45 contrast-200'
                            }
                          />
                        </div>

                        {hasSheetAnim && isLogged && (
                          <span className="pointer-events-none absolute top-1.5 left-2 px-1 py-0 rounded-[2px] bg-[#030907]/90 border border-cyan-400/60 text-[9.5px] font-bold text-cyan-200 uppercase">
                            {detailSheetState}
                          </span>
                        )}

                        {!isLogged ? (
                          <div
                            data-testid="pngdex-detail-locked-tag"
                            className="pointer-events-none absolute inset-x-2 bottom-2 px-2 py-1 bg-[#030907]/95 border border-cyan-400/65 text-center text-[11px] font-bold text-cyan-200 uppercase">
                            LOCKED — ENCOUNTER TO LOG
                          </div>
                        ) : (
                          <span className="pointer-events-none absolute top-1.5 right-2 text-[11px] font-bold text-emerald-300 tabular-nums">
                            {detailZoom}×
                          </span>
                        )}
                      </button>

                      {/* ANIMATION STATE PREVIEW PILLS + ZOOM CONTROLS */}
                      {hasSheetAnim ? (
                        <div className="w-full max-w-[228px] [@media(max-height:450px)]:max-w-[176px] flex flex-col items-center gap-1.5">
                          <div
                            role="group"
                            aria-label="Sprite sheet animation state preview"
                            data-testid="pngdex-sheet-state-controls"
                            className="w-full grid grid-cols-4 border border-cyan-400/55 divide-x divide-cyan-400/40 rounded-[2px] bg-[#050e0b]">
                            {SPRITE_SHEET_ANIM_STATES.map((st) => {
                              const active = detailSheetState === st;
                              const label = st.toUpperCase();
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  data-testid={`pngdex-detail-sheet-${st}`}
                                  onClick={() => {
                                    setDetailSheetState(st);
                                    setDetailSheetTrigger((t) => t + 1);
                                    if (st === 'attack') {
                                      gameAudio.playArcadeLaser();
                                    } else if (st === 'hurt') {
                                      gameAudio.playMeleePunch();
                                    } else {
                                      gameAudio.playCrispClick();
                                    }
                                  }}
                                  className={`min-h-[30px] [@media(max-height:450px)]:min-h-[26px] px-1 py-0.5 text-[10px] font-bold tracking-tight transition-colors cursor-pointer whitespace-nowrap ${
                                    active
                                      ? st === 'attack'
                                        ? 'bg-cyan-400 text-[#030907]'
                                        : st === 'hurt'
                                          ? 'bg-fuchsia-400 text-[#030907]'
                                          : 'bg-emerald-400 text-[#030907]'
                                      : 'text-cyan-200/85 hover:bg-cyan-500/20'
                                  }`}>
                                  {label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="w-full flex items-center justify-between gap-1.5">
                            <span
                              data-testid="pngdex-sheet-archetype-label"
                              className="text-[9.5px] font-bold text-cyan-300/90 uppercase truncate">
                              {sheetArchetypeLabel}
                            </span>
                            <div
                              role="group"
                              aria-label="Sprite zoom level"
                              className="inline-flex border border-emerald-500/35 divide-x divide-emerald-500/35 rounded-[2px] tabular-nums shrink-0">
                              {([1, 1.5, 2] as const).map((z) => {
                                const active = detailZoom === z;
                                return (
                                  <button
                                    key={z}
                                    type="button"
                                    data-testid={`pngdex-detail-zoom-${z}`}
                                    onClick={() => {
                                      setDetailZoom(z);
                                      gameAudio.playCrispClick();
                                    }}
                                    className={`min-h-[28px] px-1.5 py-0.5 text-[11px] font-bold transition-colors cursor-pointer ${
                                      active
                                        ? 'bg-amber-400 text-[#030907]'
                                        : 'text-emerald-200/80 hover:bg-emerald-500/15'
                                    }`}>
                                    {z}×
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full max-w-[220px] [@media(max-height:450px)]:max-w-[164px] flex flex-wrap items-center justify-between gap-1.5">
                          <div
                            role="group"
                            aria-label="Sprite animation mode"
                            className="inline-flex border border-emerald-500/35 divide-x divide-emerald-500/35 rounded-[2px]">
                            {(['idle', 'walk'] as const).map((mode) => {
                              const active = detailAnimMode === mode;
                              return (
                                <button
                                  key={mode}
                                  type="button"
                                  data-testid={`pngdex-detail-anim-${mode}`}
                                  onClick={() => {
                                    setDetailAnimMode(mode);
                                    gameAudio.playCrispClick();
                                  }}
                                  className={`min-h-[30px] px-2 py-0.5 text-[11px] font-bold transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-emerald-400 text-[#030907]'
                                      : 'text-emerald-200/80 hover:bg-emerald-500/15'
                                  }`}>
                                  {mode === 'idle' ? 'IDLE' : 'WALK'}
                                </button>
                              );
                            })}
                          </div>

                          <div
                            role="group"
                            aria-label="Sprite zoom level"
                            className="inline-flex border border-emerald-500/35 divide-x divide-emerald-500/35 rounded-[2px] tabular-nums">
                            {([1, 1.5, 2] as const).map((z) => {
                              const active = detailZoom === z;
                              return (
                                <button
                                  key={z}
                                  type="button"
                                  data-testid={`pngdex-detail-zoom-${z}`}
                                  onClick={() => {
                                    setDetailZoom(z);
                                    gameAudio.playCrispClick();
                                  }}
                                  className={`min-h-[30px] px-1.5 py-0.5 text-[11px] font-bold transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-amber-400 text-[#030907]'
                                      : 'text-emerald-200/80 hover:bg-emerald-500/15'
                                  }`}>
                                  {z}×
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* RIGHT: LORE + 6-STAT BARS + EVOLUTION LINE (FLAT HAIRLINE DIVIDERS) */}
                    <div className="sm:col-span-7 flex flex-col divide-y divide-emerald-500/25 min-w-0 sm:overflow-y-auto min-h-0">
                      {/* LORE ENTRY */}
                      <div className="p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className="text-cyan-300 tracking-wider">
                            // LORE_ENTRY
                          </span>
                          <span className="text-emerald-400/65 tabular-nums">
                            DEX://{String(sp.id).padStart(3, '0')}
                          </span>
                        </div>
                        {loreMeta && (
                          <div
                            data-testid="pngdex-detail-lore-meta"
                            className={`space-y-1 ${LORE_ACCENT_BORDER_STYLES[loreMeta.tier]}`}>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span
                                data-testid="pngdex-detail-lore-group"
                                title={loreMeta.group}
                                className={`px-1.5 py-0.5 rounded-[2px] border text-[11px] font-bold uppercase whitespace-nowrap leading-none ${LORE_GROUP_BADGE_STYLES[loreMeta.tier]}`}>
                                {loreMeta.groupBadge}
                              </span>
                              <span
                                data-testid="pngdex-detail-lore-group-full"
                                className="text-[11px] font-semibold text-emerald-200/75 break-words">
                                {loreMeta.group}
                              </span>
                            </div>
                            <div
                              data-testid="pngdex-detail-lore-represents"
                              className={`text-xs font-bold break-words leading-snug ${LORE_REPRESENTS_TEXT_STYLES[loreMeta.tier]}`}>
                              {loreMeta.represents}
                            </div>
                            {loreMeta.kernelOrigin && (
                              <div
                                data-testid="pngdex-detail-lore-origin"
                                className="text-[11px] font-semibold text-cyan-300/95 break-words leading-snug">
                                <span className="text-[#e879f9] font-bold mr-1">
                                  KERNEL ORIGIN:
                                </span>
                                {loreMeta.kernelOrigin}
                              </div>
                            )}
                          </div>
                        )}
                        <div className="w-full max-h-[32dvh] [@media(max-height:450px)]:max-h-[22dvh] overflow-y-auto touch-auto pr-1">
                          <p
                            data-testid="pngdex-detail-lore"
                            className={`text-xs sm:text-sm leading-relaxed break-words ${
                              loreMeta
                                ? 'text-emerald-50'
                                : 'text-emerald-300/90'
                            }`}>
                            {loreText}
                          </p>
                        </div>
                      </div>

                      {/* 6-STAT BREAKDOWN */}
                      <div className="p-3 space-y-1.5 tabular-nums">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                          <span className="text-amber-300">
                            // BASE_STATS (LV.1 · POOL {stats.maxHp})
                          </span>
                          <span className="text-cyan-300">
                            BST {stats.bst} / 840
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-1">
                          {statBars.map((row) => {
                            const pct = Math.max(
                              6,
                              Math.min(100, (row.val / row.max) * 100),
                            );
                            return (
                              <div
                                key={row.key}
                                className="flex items-center gap-2 text-xs font-bold">
                                <span className={`w-8 shrink-0 ${row.text}`}>
                                  {row.key}
                                </span>
                                <div className="flex-1 h-2 bg-[#050e0b] border border-emerald-500/20 overflow-hidden">
                                  <div
                                    className={`h-full ${row.bar} transition-all duration-200`}
                                    style={{width: `${pct}%`}}
                                  />
                                </div>
                                <span className="w-9 text-right text-emerald-50 shrink-0">
                                  {row.val}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* CLICKABLE EVOLUTION LINE */}
                      <div className="p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className="text-emerald-300">
                            {evoFamily.isGodGauntlet
                              ? '// FLOOR_100_GOD_GAUNTLET'
                              : evoFamily.branches.length > 0
                                ? '// EVOLUTION_&_11_DNA_BRANCHES'
                                : '// EVOLUTION_LINE'}
                          </span>
                          {(evoFamily.chain.length > 1 ||
                            evoFamily.branches.length > 0) && (
                            <span className="text-emerald-200/60">
                              TAP TO INSPECT
                            </span>
                          )}
                        </div>

                        {evoFamily.chain.length <= 1 &&
                        evoFamily.branches.length === 0 ? (
                          <div className="text-xs text-emerald-200/65 font-bold">
                            Standalone {sp.rarityCategory} — Does not evolve
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1">
                              {evoFamily.chain.map((rel, idx) => {
                                const relLogged = isSpeciesLogged(rel.id);
                                const isCurrent = rel.id === sp.id;
                                return (
                                  <React.Fragment key={rel.id}>
                                    {idx > 0 && (
                                      <span className="text-[11px] font-bold text-amber-300 px-0.5">
                                        {evoFamily.isGodGauntlet
                                          ? '→'
                                          : evoFamily.chain[idx - 1]?.evoLevel
                                            ? `Lv.${evoFamily.chain[idx - 1].evoLevel}→`
                                            : '→'}
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      data-testid={`pngdex-evo-link-${rel.id}`}
                                      onClick={() => openDexDetail(rel)}
                                      className={`px-1.5 py-1 rounded-[2px] border text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                                        isCurrent
                                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                          : 'bg-[#050e0b] hover:bg-emerald-500/15 border-emerald-500/25 text-emerald-200'
                                      }`}>
                                      <img
                                        src={getMonsterSpriteSrc(
                                          rel.id,
                                          assetsManifest,
                                        )}
                                        loading="lazy"
                                        decoding="async"
                                        alt={relLogged ? rel.name : 'Locked'}
                                        style={{imageRendering: 'auto'}}
                                        className={`w-5 h-5 object-contain shrink-0 ${
                                          relLogged
                                            ? ''
                                            : 'brightness-0 opacity-45 contrast-200'
                                        }`}
                                      />
                                      <span className="truncate max-w-[110px]">
                                        {relLogged ? rel.name : '???'}
                                      </span>
                                    </button>
                                  </React.Fragment>
                                );
                              })}
                            </div>

                            {evoFamily.branches.length > 0 && (
                              <div className="pt-1.5 border-t border-emerald-500/20 space-y-1">
                                <div className="text-[11px] font-bold text-amber-300">
                                  Lv.{EVOLVE_STAGE3_LEVEL} DNA Branches (11
                                  Forms):
                                </div>
                                <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-0.5">
                                  {evoFamily.branches.map((branch) => {
                                    const bLogged = isSpeciesLogged(branch.id);
                                    const isCurrent = branch.id === sp.id;
                                    return (
                                      <button
                                        key={branch.id}
                                        type="button"
                                        data-testid={`pngdex-evo-link-${branch.id}`}
                                        onClick={() => openDexDetail(branch)}
                                        className={`px-1.5 py-0.5 rounded-[2px] border text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                                          isCurrent
                                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                            : 'bg-[#050e0b] hover:bg-emerald-500/15 border-emerald-500/25 text-emerald-200'
                                        }`}>
                                        <img
                                          src={getMonsterSpriteSrc(
                                            branch.id,
                                            assetsManifest,
                                          )}
                                          loading="lazy"
                                          decoding="async"
                                          alt={bLogged ? branch.name : 'Locked'}
                                          style={{imageRendering: 'auto'}}
                                          className={`w-4 h-4 object-contain shrink-0 ${
                                            bLogged
                                              ? ''
                                              : 'brightness-0 opacity-45 contrast-200'
                                          }`}
                                        />
                                        <span>
                                          {bLogged ? branch.name : '???'}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* FOOTER: PREV / NEXT NAVIGATION */}
                  <div className="w-full flex items-center justify-between gap-2 px-3 py-1.5 sm:py-2 border-t border-emerald-500/30 bg-[#050e0b] shrink-0">
                    <button
                      type="button"
                      data-testid="pngdex-detail-prev"
                      disabled={navCount <= 1}
                      onClick={() => stepInspectedEntry(-1)}
                      className="min-h-[36px] sm:min-h-[40px] px-3 sm:px-4 py-1 rounded-[2px] bg-[#030907] hover:bg-emerald-400 hover:text-[#030907] disabled:opacity-45 disabled:cursor-not-allowed border border-emerald-500/55 text-emerald-300 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer">
                      <span>◀ PREV</span>
                    </button>

                    <div className="flex flex-col items-center text-center min-w-0 tabular-nums">
                      <span className="text-xs font-bold text-emerald-100">
                        ENTRY {navPos} / {Math.max(1, navCount)}
                      </span>
                      <span className="hidden sm:inline text-[11px] text-emerald-200/60">
                        {activeInputMode === 'gamepad' && controlConfig
                          ? `${formatGamepadButton(4, controlConfig.glyphStyle)}/${formatGamepadButton(5, controlConfig.glyphStyle)} FLIP · ${formatGamepadButton(controlConfig.gamepad.uiCancel, controlConfig.glyphStyle)} BACK`
                          : '← / → FLIP · ESC BACK'}
                      </span>
                    </div>

                    <button
                      type="button"
                      data-testid="pngdex-detail-next"
                      disabled={navCount <= 1}
                      onClick={() => stepInspectedEntry(1)}
                      className="min-h-[36px] sm:min-h-[40px] px-3 sm:px-4 py-1 rounded-[2px] bg-[#030907] hover:bg-emerald-400 hover:text-[#030907] disabled:opacity-45 disabled:cursor-not-allowed border border-emerald-500/55 text-emerald-300 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer">
                      <span>NEXT ▶</span>
                    </button>
                  </div>
              </div>
            </div>
          );
        })()}
    </>
  );
}
