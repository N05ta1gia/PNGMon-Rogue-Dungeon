// tslint:disable
/* eslint-disable */
import {ArrowLeft, Play, Sparkles} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import AnimatedMonsterSprite from './AnimatedMonsterSprite';
import {TITLE_BACKDROP_PATH} from './constants';
import {
  computeMonsterStats,
  ElementType,
  EVOLVE_STAGE2_LEVEL,
  EVOLVE_STAGE3_LEVEL,
  getSpecies,
  LINE_VISUALS,
  MonsterRole,
  MonsterSpecies,
  RECRUITABLE_SPECIES_COUNT,
  STARTER_CHOICE_IDS,
} from './gameData';
import {ensureMonsterUiAnimStyles} from './monsterAnimations';
import {
  getMonsterSpriteSrc,
  preloadMonsterImages,
} from './src/game/proceduralMonsterSprites';
import {useViewportMetrics} from './src/game/useViewportMetrics';
import {getDefaultHealMove} from './movesData';
import {gameAudio} from './utils/helper';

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

const ROLE_PILL_STYLES: Record<
  MonsterRole,
  {label: string; className: string}
> = {
  control: {
    label: 'CONTROL',
    className: 'bg-cyan-950/90 text-cyan-200 border-cyan-500/60',
  },
  gc: {
    label: 'STRIKER',
    className: 'bg-rose-950/90 text-rose-200 border-rose-500/60',
  },
  balance: {
    label: 'BALANCE',
    className: 'bg-amber-950/90 text-amber-200 border-amber-500/60',
  },
  tank: {
    label: 'TANK',
    className: 'bg-blue-950/90 text-blue-200 border-blue-500/60',
  },
  brawler: {
    label: 'BRAWLER',
    className: 'bg-orange-950/90 text-orange-200 border-orange-500/60',
  },
  support: {
    label: 'SUPPORT',
    className: 'bg-emerald-950/90 text-emerald-200 border-emerald-500/60',
  },
};

const STARTER_TRIO_FLAVOR: Record<number, string> = {
  1: 'Static guardian cub with punchy melee strikes and high HP.',
  4: '8-bit cuttlefish packing crisp INT ranged pressure and control.',
  7: 'Armored crystal geode built to shrug off heavy hits on the front line.',
};

function playStarterSelectChirp(species: MonsterSpecies) {
  const offset = ((species.id * 41) % 180) - 70;
  const f1 = Math.max(300, 620 + offset);
  const f2 = f1 * 1.35;
  gameAudio.playTone({
    type: 'square',
    freq: f1,
    freqTo: f2,
    dur: 0.075,
    gain: 0.085,
  });
  window.setTimeout(() => {
    gameAudio.playTone({
      type: 'triangle',
      freq: f2 * 1.08,
      freqTo: f2 * 1.42,
      dur: 0.1,
      gain: 0.085,
    });
  }, 60);
}

export interface StarterSelectScreenProps {
  assetsManifest: Record<string, string>;
  dojoLevel?: number;
  onConfirmStarter: (speciesId: number) => void;
  onBack: () => void;
}

export default function StarterSelectScreen({
  assetsManifest,
  dojoLevel = 0,
  onConfirmStarter,
  onBack,
}: StarterSelectScreenProps) {
  const {vw, vh, isPortrait, isShortLandscape} = useViewportMetrics();

  const starters = useMemo(
    () => STARTER_CHOICE_IDS.map((id) => getSpecies(id)),
    [],
  );

  const [selectedId, setSelectedId] = useState<number>(STARTER_CHOICE_IDS[0]);
  const [hopCounts, setHopCounts] = useState<Record<number, number>>({});

  const selectedSpecies = useMemo(
    () => getSpecies(selectedId),
    [selectedId],
  );

  const handleSelectStarter = useCallback((sp: MonsterSpecies) => {
    setSelectedId(sp.id);
    setHopCounts((prev) => ({...prev, [sp.id]: (prev[sp.id] ?? 0) + 1}));
    playStarterSelectChirp(sp);
  }, []);

  const handlePickRandom = useCallback(() => {
    const others = starters.filter((s) => s.id !== selectedId);
    const pool = others.length > 0 ? others : starters;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked) {
      handleSelectStarter(picked);
    }
  }, [starters, selectedId, handleSelectStarter]);

  useEffect(() => {
    ensureMonsterUiAnimStyles();
    const toPreload: number[] = [];
    for (const id of STARTER_CHOICE_IDS) {
      const s1 = getSpecies(id);
      toPreload.push(s1.id);
      if (s1.evolvesToId) {
        const s2 = getSpecies(s1.evolvesToId);
        toPreload.push(s2.id);
        if (s2.evolvesToId) toPreload.push(s2.evolvesToId);
      }
    }
    preloadMonsterImages(toPreload);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        gameAudio.playCrispClick();
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack]);

  const backdropSrc = assetsManifest.title_backdrop ?? TITLE_BACKDROP_PATH;

  // Dynamic zero-scroll sprite sizing across Portrait, Short Landscape, and Desktop
  const spritePx = isPortrait
    ? Math.max(54, Math.min(78, Math.round(vh * 0.105)))
    : isShortLandscape
      ? Math.max(44, Math.min(62, Math.round(vh * 0.155)))
      : Math.max(80, Math.min(112, Math.round(Math.min(vh * 0.16, vw * 0.095))));

  const showFlavor = !isShortLandscape && (!isPortrait || vh >= 720);
  const showEvoChain = !isShortLandscape && (!isPortrait || vh >= 660);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose Your Starter PNGMon"
      data-overlay-container=""
      data-playground-modal="true"
      data-testid="starter-select-screen"
      className="fixed inset-0 h-[100dvh] w-[100dvw] z-40 overflow-hidden bg-[#050912] text-emerald-50 select-none flex flex-col tabular-nums">
      <img
        src={backdropSrc}
        alt=""
        aria-hidden="true"
        style={{imageRendering: 'auto'}}
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center z-0 opacity-22"
      />
      <div aria-hidden="true" className="crt-scanlines z-[1]" />

      {/* TOP HEADER */}
      <header
        style={{
          paddingLeft: 'max(10px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(10px, env(safe-area-inset-right, 0px))',
          paddingTop: isShortLandscape
            ? 'max(4px, env(safe-area-inset-top, 0px))'
            : 'max(8px, env(safe-area-inset-top, 0px))',
        }}
        className={`relative z-10 shrink-0 w-full bg-[#050e0b] border-b border-emerald-500/40 ${
          isShortLandscape ? 'pb-1' : 'pb-1.5 sm:pb-2'
        }`}>
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 max-w-full">
              <Sparkles size={14} className="text-amber-300 shrink-0" />
              <h1
                className={`crt-display font-bold tracking-wider text-emerald-300 leading-tight truncate ${
                  isShortLandscape
                    ? 'text-xs sm:text-sm'
                    : 'text-sm sm:text-xl'
                }`}>
                // CHOOSE_YOUR_STARTER
              </h1>
            </div>
            {!isShortLandscape && !isPortrait && (
              <p className="text-xs text-emerald-200/75 mt-0.5 leading-snug">
                Pick your first delve partner. All {RECRUITABLE_SPECIES_COUNT}{' '}
                recruitable PNGMons can be recruited &amp; set as Starters via
                the Monster Kennel.
              </p>
            )}
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] sm:text-xs font-bold text-cyan-300 whitespace-nowrap">
            <span className="hidden sm:inline">[CORE TRIO]</span>
            <span
              data-testid="starter-preview-name"
              className="text-amber-300">
              ★ {selectedSpecies.name.toUpperCase()}
            </span>
          </span>
        </div>
      </header>

      {/* MIDDLE: ZERO-SCROLL CORE TRIO STAGE (3-Row Horizontal List in Portrait, 3-Col Grid in Landscape & PC) */}
      <div
        style={{
          paddingLeft: 'max(8px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(8px, env(safe-area-inset-right, 0px))',
        }}
        className={`relative z-10 flex-1 min-h-0 w-full overflow-hidden flex flex-col justify-center ${
          isShortLandscape ? 'py-1.5' : isPortrait ? 'py-2' : 'py-3 sm:py-4'
        }`}>
        {isPortrait ? (
          /* PHONE PORTRAIT: 3-Row Compact Horizontal Cards fitting 100% in 1 screen with ZERO scroll */
          <div className="w-full h-full max-w-lg mx-auto flex flex-col gap-2 min-h-0">
            {starters.map((sp) => {
              const isSelected = sp.id === selectedId;
              const vis = LINE_VISUALS[sp.lineType];
              const roleMeta = ROLE_PILL_STYLES[sp.role];
              const stats = computeMonsterStats(sp.id, 1, dojoLevel);
              const healMove = getDefaultHealMove(sp.types);
              const s2 = sp.evolvesToId ? getSpecies(sp.evolvesToId) : null;
              const s3 = s2?.evolvesToId ? getSpecies(s2.evolvesToId) : null;
              const flavor = STARTER_TRIO_FLAVOR[sp.id] ?? sp.concept;

              return (
                <button
                  key={sp.id}
                  type="button"
                  data-testid={`starter-card-${sp.id}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectStarter(sp)}
                  className={`group relative flex-1 min-h-0 w-full rounded-[2px] border-2 px-2.5 py-1.5 flex flex-row items-center gap-2.5 text-left transition-all cursor-pointer focus:outline-none overflow-hidden ${
                    isSelected
                      ? 'bg-[#0f2a52]/92 border-[#22d3ee] ring-1 ring-[#eab308]/90 shadow-[0_0_18px_rgba(34,211,238,0.28)]'
                      : 'bg-[#050912]/95 hover:bg-[#0a1830] border-emerald-500/35 hover:border-[#22d3ee]/70'
                  }`}>
                  {/* Left: Animated Sprite */}
                  <div
                    className="relative flex items-center justify-center shrink-0"
                    style={{width: spritePx + 8, height: spritePx + 8}}>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0.5 w-[82%] h-3 rounded-[100%]"
                      style={{
                        background: `radial-gradient(ellipse at center, ${vis.color}66 0%, transparent 75%)`,
                      }}
                    />
                    <AnimatedMonsterSprite
                      speciesId={sp.id}
                      src={getMonsterSpriteSrc(sp.id, assetsManifest)}
                      size={spritePx}
                      animateMove={isSelected}
                      drawShadow={true}
                      hopTrigger={hopCounts[sp.id] ?? 0}
                      alt={sp.name}
                    />
                  </div>

                  {/* Right: Compact Name + Type/Role + 6-Stat Summary + Heal/Evo */}
                  <div className="min-w-0 flex-1 flex flex-col justify-center gap-1">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[10px] font-bold text-cyan-300 shrink-0">
                          #{String(sp.id).padStart(3, '0')}
                        </span>
                        <h2 className="crt-display text-sm font-bold text-white leading-tight truncate">
                          {sp.name}
                        </h2>
                      </div>
                      {isSelected ? (
                        <span className="shrink-0 px-1.5 py-0 rounded-[2px] bg-[#eab308] text-[#050912] text-[9.5px] font-extrabold">
                          ★ PICKED
                        </span>
                      ) : (
                        <span className="shrink-0 text-[10px] font-bold text-slate-400">
                          BST {stats.bst}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1 text-[9.5px] font-bold">
                      {sp.types.map((t) => (
                        <span
                          key={t}
                          className={`px-1 py-0 rounded-[2px] border leading-tight ${TYPE_BADGE_STYLES[t]}`}>
                          {t}
                        </span>
                      ))}
                      <span
                        className={`px-1 py-0 rounded-[2px] border leading-tight ${roleMeta.className}`}>
                        {roleMeta.label}
                      </span>
                      <span className="text-emerald-300/90 truncate">
                        Heal: {healMove.name}
                      </span>
                    </div>

                    {showFlavor && (
                      <p className="text-[10.5px] text-slate-200/85 leading-tight line-clamp-1">
                        {flavor}
                      </p>
                    )}

                    <div className="grid grid-cols-6 gap-0.5 text-[9.5px] font-bold pt-0.5 border-t border-[#22d3ee]/20">
                      <span className="text-emerald-300">HP {stats.hpStat}</span>
                      <span className="text-orange-300">ST {stats.str}</span>
                      <span className="text-blue-300">DF {stats.def}</span>
                      <span className="text-cyan-300">IN {stats.int}</span>
                      <span className="text-indigo-300">WL {stats.wil}</span>
                      <span className="text-yellow-300">SP {stats.spd}</span>
                    </div>

                    {showEvoChain && s2 && s3 && (
                      <div className="text-[9.5px] text-slate-300/75 truncate leading-none">
                        {sp.name} → {s2.name} → {s3.name} (Lv.
                        {EVOLVE_STAGE2_LEVEL}/{EVOLVE_STAGE3_LEVEL})
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          /* PC MONITOR & PHONE LANDSCAPE: 3-Column Horizontal Grid scaled cleanly to fit 100dvh with ZERO scroll */
          <div
            className={`w-full max-w-5xl mx-auto grid grid-cols-3 items-stretch min-h-0 ${
              isShortLandscape ? 'h-full gap-1.5 sm:gap-2' : 'gap-3 sm:gap-4 max-h-[540px]'
            }`}>
            {starters.map((sp) => {
              const isSelected = sp.id === selectedId;
              const vis = LINE_VISUALS[sp.lineType];
              const roleMeta = ROLE_PILL_STYLES[sp.role];
              const stats = computeMonsterStats(sp.id, 1, dojoLevel);
              const healMove = getDefaultHealMove(sp.types);
              const s2 = sp.evolvesToId ? getSpecies(sp.evolvesToId) : null;
              const s3 = s2?.evolvesToId ? getSpecies(s2.evolvesToId) : null;
              const flavor = STARTER_TRIO_FLAVOR[sp.id] ?? sp.concept;

              return (
                <button
                  key={sp.id}
                  type="button"
                  data-testid={`starter-card-${sp.id}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectStarter(sp)}
                  className={`group relative min-w-0 min-h-0 h-full rounded-[2px] border-2 flex flex-col items-center justify-between text-center transition-all cursor-pointer focus:outline-none overflow-hidden ${
                    isShortLandscape ? 'p-1.5 sm:p-2 gap-1' : 'p-3 sm:p-4 gap-2'
                  } ${
                    isSelected
                      ? 'bg-[#0f2a52]/92 border-[#22d3ee] ring-2 ring-[#eab308]/85 shadow-[0_0_24px_rgba(34,211,238,0.28)]'
                      : 'bg-[#050912]/95 hover:bg-[#0a1830] border-emerald-500/35 hover:border-[#22d3ee]/70'
                  }`}>
                  {/* Top Identity Row */}
                  <div className="w-full flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-bold shrink-0">
                    <span className="text-cyan-300">
                      #{String(sp.id).padStart(3, '0')}
                    </span>
                    {isSelected ? (
                      <span className="px-1.5 py-0 rounded-[2px] bg-[#eab308] text-[#050912] text-[9px] sm:text-[10px] font-extrabold">
                        ★ SELECTED
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[9.5px] sm:text-[10px]">
                        BST {stats.bst}
                      </span>
                    )}
                  </div>

                  {/* Animated Sprite Pedestal (dynamically scaled to viewport height) */}
                  <div
                    className="relative flex items-center justify-center shrink-0"
                    style={{width: spritePx + 10, height: spritePx + 6}}>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0.5 w-[80%] h-3.5 rounded-[100%]"
                      style={{
                        background: `radial-gradient(ellipse at center, ${vis.color}66 0%, transparent 75%)`,
                      }}
                    />
                    <div className="relative z-10 w-full h-full flex items-center justify-center">
                      <AnimatedMonsterSprite
                        speciesId={sp.id}
                        src={getMonsterSpriteSrc(sp.id, assetsManifest)}
                        size={spritePx}
                        animateMove={isSelected}
                        drawShadow={true}
                        hopTrigger={hopCounts[sp.id] ?? 0}
                        alt={sp.name}
                      />
                    </div>
                  </div>

                  {/* Name + Type & Role Pills */}
                  <div className="w-full space-y-0.5 sm:space-y-1 shrink-0">
                    <h2
                      className={`crt-display font-bold text-white leading-tight truncate ${
                        isShortLandscape ? 'text-xs sm:text-sm' : 'text-base sm:text-xl'
                      }`}>
                      {sp.name}
                    </h2>

                    <div className="flex flex-wrap items-center justify-center gap-1 text-[9.5px] sm:text-[10.5px] font-bold">
                      {sp.types.map((t) => (
                        <span
                          key={t}
                          className={`px-1 sm:px-1.5 py-0 rounded-[2px] border leading-tight ${TYPE_BADGE_STYLES[t]}`}>
                          {t}
                        </span>
                      ))}
                      <span
                        className={`px-1 sm:px-1.5 py-0 rounded-[2px] border leading-tight ${roleMeta.className}`}>
                        {roleMeta.label}
                      </span>
                    </div>

                    {showFlavor && (
                      <p className="text-xs text-slate-200/90 leading-snug line-clamp-2 min-h-[2rem]">
                        {flavor}
                      </p>
                    )}
                  </div>

                  {/* Compact Lv.1 Stats & Starting Heal (always visible, scaled tight in short landscape) */}
                  <div
                    className={`w-full border-t border-[#22d3ee]/25 shrink-0 ${
                      isShortLandscape ? 'pt-1 space-y-0.5' : 'pt-2 space-y-1'
                    }`}>
                    <div
                      className={`grid grid-cols-3 gap-x-1 gap-y-0.5 font-bold ${
                        isShortLandscape ? 'text-[9.5px]' : 'text-[10.5px] sm:text-xs'
                      }`}>
                      <span className="text-emerald-300">HP {stats.hpStat}</span>
                      <span className="text-orange-300">STR {stats.str}</span>
                      <span className="text-blue-300">DEF {stats.def}</span>
                      <span className="text-cyan-300">INT {stats.int}</span>
                      <span className="text-indigo-300">WIL {stats.wil}</span>
                      <span className="text-yellow-300">SPD {stats.spd}</span>
                    </div>
                    <div
                      className={`text-emerald-300/90 font-bold truncate ${
                        isShortLandscape ? 'text-[9px]' : 'text-[10px]'
                      }`}>
                      Heal: {healMove.name}
                      {!isShortLandscape &&
                        ` · Evo Lv.${EVOLVE_STAGE2_LEVEL}/${EVOLVE_STAGE3_LEVEL}`}
                    </div>
                    {showEvoChain && s2 && s3 && (
                      <div className="text-[10px] text-slate-300/80 truncate">
                        {sp.name} → {s2.name} → {s3.name}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* PINNED FOOTER ACTIONS */}
      <footer
        style={{
          paddingLeft: 'max(10px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(10px, env(safe-area-inset-right, 0px))',
          paddingBottom: isShortLandscape
            ? 'max(4px, env(safe-area-inset-bottom, 0px))'
            : 'max(8px, env(safe-area-inset-bottom, 0px))',
        }}
        className={`relative z-10 shrink-0 w-full bg-[#050e0b] border-t border-emerald-500/40 ${
          isShortLandscape ? 'pt-1' : 'pt-2 sm:pt-2.5'
        }`}>
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="starter-back-button"
              onClick={() => {
                gameAudio.playCrispClick();
                onBack();
              }}
              className={`${
                isShortLandscape ? 'min-h-[38px] px-2.5 py-1' : 'min-h-[46px] px-3 py-1.5'
              } rounded-[2px] bg-[#030907] hover:bg-emerald-500/15 text-emerald-100 border border-emerald-500/45 font-bold text-xs sm:text-sm flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap`}>
              <ArrowLeft size={14} />
              <span>BACK</span>
            </button>

            <button
              type="button"
              data-testid="starter-random-button"
              onClick={handlePickRandom}
              className={`${
                isShortLandscape ? 'min-h-[38px] px-2.5 py-1' : 'min-h-[46px] px-3 py-1.5'
              } rounded-[2px] bg-[#030907] hover:bg-cyan-500/20 text-cyan-300 border border-cyan-400/60 font-bold text-xs sm:text-sm flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap`}>
              <span>[RND]</span>
            </button>
          </div>

          <button
            type="button"
            autoFocus
            data-testid="starter-confirm-button"
            onClick={() => onConfirmStarter(selectedSpecies.id)}
            className={`flex-1 sm:flex-initial sm:min-w-[280px] ${
              isShortLandscape ? 'min-h-[38px] py-1' : 'min-h-[46px] py-2'
            } px-3 sm:px-4 rounded-[2px] bg-emerald-400 hover:bg-emerald-300 text-[#030907] font-bold text-xs sm:text-base tracking-wide border border-emerald-200 transition-colors flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer min-w-0`}>
            <Play size={15} className="shrink-0 fill-[#030907]" />
            <span className="truncate">
              BEGIN WITH {selectedSpecies.name.toUpperCase()}
            </span>
          </button>
        </div>
      </footer>
    </div>
  );
}
