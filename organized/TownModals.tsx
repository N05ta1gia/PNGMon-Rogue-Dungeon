// tslint:disable
/* eslint-disable */
import {RotateCw, Sparkles, Trophy, X, Zap} from 'lucide-react';
import React from 'react';
import {
  PNGDEX_CODEX_INTRO,
  RELIC_CODEX_INTRO,
  WORLD_GENESIS_LORE,
} from './constants';
import AnimatedMonsterSprite from './AnimatedMonsterSprite';
import {getItem, ITEM_BY_ID} from './itemsData';
import {getMonsterSpriteSrc} from './src/game/proceduralMonsterSprites';
import {
  getRelicLoreMeta,
  RELIC_TIER_COLORS,
  toGameplayRelicId,
} from './src/game/relicLore';
import {
  BOOT_RELIC_REROLL_COST,
  ColosseumTrialResult,
  getBootRelicPrice,
  PROTOTYPE_MODS,
  PrototypeModId,
  SIGNAL_TRADER_SPECIES_ID,
  StreetEvent,
  TownSaveState,
} from './townData';
import {gameAudio, MenuOverlay} from './utils/helper';

export interface SignalTraderModalProps {
  event: StreetEvent;
  townSave: TownSaveState;
  assetsManifest: Record<string, string>;
  onBuyBootRelic: (codexRelicId: string) => void;
  onRerollBootRelics: () => void;
  onBuyPrototype: (protoId: PrototypeModId) => void;
  onBuyCodexOffer: () => void;
  onClose: () => void;
}

export function SignalTraderModal({
  event,
  townSave,
  assetsManifest,
  onBuyBootRelic,
  onRerollBootRelics,
  onBuyPrototype,
  onBuyCodexOffer,
  onClose,
}: SignalTraderModalProps) {
  const discoveredCount = (townSave.discoveredRelics ?? []).length;
  const relicIds = event.traderRelicIds ?? [];
  const protoId = event.traderPrototypeId ?? 'overdrive_pulse';
  const proto = PROTOTYPE_MODS[protoId];
  const codexOffer = event.traderCodexOffer ?? null;
  const canReroll =
    discoveredCount > 0 &&
    !event.traderRelicPurchased &&
    !townSave.preloadedRelicId &&
    townSave.bankedCodeEchoes >= BOOT_RELIC_REROLL_COST;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Wandering Signal Trader — Logic-Core"
      data-overlay-container=""
      data-playground-modal="true"
      data-testid="signal-trader-modal"
      onClick={() => {
        onClose();
        gameAudio.playCrispClick();
      }}
      style={{
        paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed inset-0 z-50 bg-[#050912]/92 flex items-center justify-center p-1.5 sm:p-3 touch-auto">
      <div
        onClick={(e) => e.stopPropagation()}
        className="crt-frame crt-frame-cyan w-full max-w-3xl max-h-[calc(100dvh-12px)] sm:max-h-[calc(100dvh-24px)] min-h-0 overflow-hidden flex flex-col bg-[#050912] border border-[#22d3ee]/80 rounded-[2px]">
        {/* Header with #60 Logic-Core Portrait */}
        <div className="w-full px-3 sm:px-4 py-2 [@media(max-height:520px)]:py-1.5 bg-[#0f2a52] border-b border-[#22d3ee]/40 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 [@media(max-height:450px)]:w-9 [@media(max-height:450px)]:h-9 rounded-[2px] bg-[#050912] border border-[#22d3ee]/70 flex items-center justify-center shrink-0 overflow-hidden">
              <AnimatedMonsterSprite
                speciesId={SIGNAL_TRADER_SPECIES_ID}
                src={getMonsterSpriteSrc(
                  SIGNAL_TRADER_SPECIES_ID,
                  assetsManifest,
                )}
                size={46}
                drawShadow={false}
                alt="Logic-Core"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-[#e879f9] tracking-wider uppercase">
                // WANDERING SIGNAL TRADER · #060 DAT
              </div>
              <h2 className="crt-display text-base sm:text-xl [@media(max-height:450px)]:text-sm font-bold text-[#22d3ee] leading-tight truncate">
                LOGIC-CORE // BLACK-BUS EXCHANGE
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2 py-1 rounded-[2px] bg-[#050912] border border-amber-400/70 text-amber-300 text-xs font-bold tabular-nums">
              CE: {townSave.bankedCodeEchoes}
            </span>
            <button
              type="button"
              autoFocus
              data-testid="close-signal-trader-button"
              onClick={() => {
                onClose();
                gameAudio.playCrispClick();
              }}
              className="min-h-[38px] px-3 py-1 bg-[#22d3ee] hover:bg-cyan-300 text-[#050912] rounded-[2px] font-bold text-xs flex items-center gap-1 cursor-pointer">
              <X size={14} />
              <span>[CLOSE]</span>
            </button>
          </div>
        </div>

        {/* In-Character Dialogue */}
        <div className="[@media(max-height:520px)]:hidden px-4 py-1.5 bg-[#0a162c] border-b border-[#22d3ee]/25 text-xs text-slate-200 leading-snug shrink-0">
          <span className="text-[#22d3ee] font-bold">&gt; LOGIC-CORE: </span>
          &ldquo;Analytical check complete. I salvaged clean packets off the
          upper bus before my volatile partition woke. Trade swiftly — I depart
          once you enter the Portal.&rdquo;
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto touch-auto p-3 [@media(max-height:520px)]:p-2 space-y-2.5 [@media(max-height:520px)]:space-y-1.5">
          {/* OFFER 1: BOOT-SECTOR STARTING RELIC (Max 1 per run, strictly from discoveredRelics!) */}
          <div className="w-full rounded-[2px] bg-[#0f2a52]/75 border border-[#22d3ee]/45 p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#22d3ee] uppercase tracking-wide">
                  1. BOOT-SECTOR STARTING RELIC (TEMP 1-RUN COPY)
                </div>
                <div className="text-[11px] text-slate-300">
                  Synthesized exclusively from your Codex ({discoveredCount}/40
                  discovered). Dissolves after delve!
                </div>
              </div>
              {discoveredCount > 0 && (
                <button
                  type="button"
                  disabled={!canReroll}
                  data-testid="trader-reroll-relics-btn"
                  onClick={onRerollBootRelics}
                  className={`shrink-0 min-h-[34px] px-2.5 py-1 rounded-[2px] border text-[11px] font-bold flex items-center gap-1 transition-colors ${
                    canReroll
                      ? 'bg-[#050912] hover:bg-[#22d3ee] text-[#22d3ee] hover:text-[#050912] border-[#22d3ee]/70 cursor-pointer'
                      : 'bg-[#050912]/60 text-slate-500 border-slate-700 cursor-not-allowed'
                  }`}>
                  <RotateCw size={12} />
                  <span>REROLL ({BOOT_RELIC_REROLL_COST} CE)</span>
                </button>
              )}
            </div>

            {townSave.preloadedRelicId ? (
              <div
                data-testid="trader-bootload-ready-banner"
                className="w-full px-3 py-2 rounded-[2px] bg-[#050912] border border-emerald-400/80 text-emerald-300 text-xs font-bold flex items-center justify-between gap-2">
                <span>
                  ✓ BOOT-LOAD READY: {townSave.preloadedRelicId}{' '}
                  {getRelicLoreMeta(townSave.preloadedRelicId)?.name ?? ''}
                </span>
                <span className="text-[#22d3ee]">[MAX 1 / RUN]</span>
              </div>
            ) : discoveredCount === 0 || relicIds.length === 0 ? (
              <div
                data-testid="trader-empty-relics-msg"
                className="w-full px-3 py-3 rounded-[2px] bg-[#050912] border border-[#22d3ee]/30 text-center text-xs text-slate-300 font-bold">
                Obtain Relics in delves to unlock Boot-Sector Synthesis
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {relicIds.map((codexId) => {
                  const meta = getRelicLoreMeta(codexId);
                  const gameplayItem =
                    ITEM_BY_ID[toGameplayRelicId(codexId)] ??
                    getItem(toGameplayRelicId(codexId));
                  const tierColor = meta
                    ? RELIC_TIER_COLORS[meta.tier]
                    : RELIC_TIER_COLORS.fragment;
                  const price = getBootRelicPrice(codexId);
                  const canAfford = townSave.bankedCodeEchoes >= price;
                  return (
                    <div
                      key={codexId}
                      style={{borderColor: `${tierColor.hex}aa`}}
                      className="rounded-[2px] bg-[#050912] border p-2 flex flex-col justify-between gap-1.5">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                          <span className="text-[#22d3ee]">{codexId}</span>
                          <span
                            className={`px-1 rounded-[2px] border uppercase ${tierColor.border} ${tierColor.bg} ${tierColor.text}`}>
                            {tierColor.label}
                          </span>
                        </div>
                        <div
                          className={`text-xs font-bold leading-snug ${tierColor.text}`}>
                          {meta?.name ?? gameplayItem.name}
                        </div>
                        <div className="text-[10px] text-slate-300 leading-snug">
                          {gameplayItem.shortEffect}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        data-testid={`trader-buy-relic-${codexId}`}
                        onClick={() => onBuyBootRelic(codexId)}
                        className={`w-full min-h-[36px] px-2 py-1 rounded-[2px] font-bold text-[11px] transition-colors ${
                          canAfford
                            ? 'bg-[#22d3ee] hover:bg-cyan-300 text-[#050912] cursor-pointer'
                            : 'bg-[#0a162c] text-slate-500 border border-slate-700 cursor-not-allowed'
                        }`}>
                        LOAD ({price} CE)
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* OFFER 2 & OFFER 3 SIDE-BY-SIDE */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* OFFER 2: VOLATILE PROTOTYPE PACKET */}
            <div className="rounded-[2px] bg-[#0f2a52]/75 border border-[#e879f9]/55 p-2.5 flex flex-col justify-between gap-2">
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-[#e879f9] uppercase">
                  2. VOLATILE PROTOTYPE PACKET
                </div>
                <div className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Zap size={14} className="text-[#e879f9] shrink-0" />
                  <span>{proto.name}</span>
                </div>
                <div className="text-xs text-emerald-300 font-bold">
                  + {proto.upside}
                </div>
                <div className="text-xs text-rose-300 font-bold">
                  − {proto.downside}
                </div>
                <div className="text-[10px] text-slate-300">
                  Active for your entire next delve, then clears automatically.
                </div>
              </div>

              {townSave.activePrototypeMod ? (
                <div
                  data-testid="trader-proto-active-badge"
                  className="w-full py-2 px-2 rounded-[2px] bg-[#050912] border border-[#e879f9] text-[#e879f9] text-xs font-bold text-center">
                  ✓ ARMED: {PROTOTYPE_MODS[townSave.activePrototypeMod].name}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={townSave.bankedCodeEchoes < proto.cost}
                  data-testid="trader-buy-prototype-btn"
                  onClick={() => onBuyPrototype(proto.id)}
                  className={`w-full min-h-[40px] px-3 py-1.5 rounded-[2px] font-bold text-xs transition-colors ${
                    townSave.bankedCodeEchoes >= proto.cost
                      ? 'bg-[#e879f9] hover:bg-fuchsia-300 text-[#050912] cursor-pointer'
                      : 'bg-[#050912] text-slate-500 border border-slate-700 cursor-not-allowed'
                  }`}>
                  INSTALL PROTOTYPE ({proto.cost} CE)
                </button>
              )}
            </div>

            {/* OFFER 3: ENCRYPTED CODEX KEY / STRAY RECRUITMENT */}
            <div className="rounded-[2px] bg-[#0f2a52]/75 border border-amber-400/55 p-2.5 flex flex-col justify-between gap-2">
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-amber-300 uppercase">
                  3. ENCRYPTED KEY / STRAY SIGNAL
                </div>
                {codexOffer ? (
                  <>
                    <div className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Sparkles size={14} className="text-amber-300 shrink-0" />
                      <span>{codexOffer.label}</span>
                    </div>
                    <div className="text-xs text-slate-200 leading-snug">
                      {codexOffer.sublabel}
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-emerald-300 font-bold">
                    All Codex &amp; Kennel signals fully decrypted!
                  </div>
                )}
              </div>

              {codexOffer && (
                <button
                  type="button"
                  disabled={
                    Boolean(codexOffer.claimed) ||
                    townSave.bankedCodeEchoes < codexOffer.cost
                  }
                  data-testid="trader-buy-codex-offer-btn"
                  onClick={onBuyCodexOffer}
                  className={`w-full min-h-[40px] px-3 py-1.5 rounded-[2px] font-bold text-xs transition-colors ${
                    codexOffer.claimed
                      ? 'bg-[#050912] text-emerald-300 border border-emerald-400/60 cursor-default'
                      : townSave.bankedCodeEchoes >= codexOffer.cost
                        ? 'bg-amber-400 hover:bg-amber-300 text-[#050912] cursor-pointer'
                        : 'bg-[#050912] text-slate-500 border border-slate-700 cursor-not-allowed'
                  }`}>
                  {codexOffer.claimed
                    ? '✓ CLAIMED'
                    : `PURCHASE (${codexOffer.cost} CE)`}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ColosseumTrialModal({
  result,
  assetsManifest,
  onClose,
}: {
  result: ColosseumTrialResult;
  assetsManifest: Record<string, string>;
  onClose: () => void;
}) {
  return (
    <MenuOverlay tone={result.victory ? 'victory' : 'neutral'} zIndex={52}>
      <div
        data-testid="colosseum-trial-modal"
        className="crt-frame crt-frame-cyan w-full max-w-[min(96vw,520px)] max-h-[calc(100dvh-12px)] min-h-0 overflow-hidden flex flex-col bg-[#050912] border border-[#22d3ee]/85 rounded-[2px]">
        <div className="px-4 py-2.5 bg-[#0f2a52] border-b border-[#22d3ee]/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy size={18} className="text-amber-300 shrink-0" />
            <h2 className="crt-display text-base sm:text-lg font-bold text-[#22d3ee] truncate">
              // COLOSSEUM ALPHA TRIAL
            </h2>
          </div>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="min-h-[36px] px-2.5 py-1 bg-[#22d3ee] hover:bg-cyan-300 text-[#050912] rounded-[2px] font-bold text-xs cursor-pointer">
            [CLOSE]
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 [@media(max-height:520px)]:p-2.5 space-y-2.5">
          <div className="flex items-center gap-3 p-2.5 rounded-[2px] bg-[#0f2a52]/65 border border-[#22d3ee]/35">
            <div className="w-14 h-14 rounded-[2px] bg-[#050912] border border-[#e879f9]/60 flex items-center justify-center shrink-0 overflow-hidden">
              <AnimatedMonsterSprite
                speciesId={result.challengerSpeciesId}
                src={getMonsterSpriteSrc(
                  result.challengerSpeciesId,
                  assetsManifest,
                )}
                size={52}
                drawShadow={false}
                alt={result.challengerName}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div
                className={`text-sm font-bold ${
                  result.victory ? 'text-emerald-300' : 'text-amber-300'
                }`}>
                {result.victory ? '★ TRIAL VICTORY!' : 'ARENA SALVAGE COMPLETE'}
              </div>
              <div className="text-xs text-white font-bold truncate">
                VS Lv.{result.challengerLevel} {result.challengerName} (
                {result.challengerTypes.join('/')})
              </div>
              <div className="text-[11px] text-[#22d3ee] font-bold">
                RATING: {result.squadPower} vs {result.enemyPower} · +
                {result.ceReward} CE
              </div>
            </div>
          </div>

          <div className="space-y-1 text-xs bg-[#0a162c] border border-[#22d3ee]/25 p-2.5 rounded-[2px]">
            {result.battleLog.map((line, i) => (
              <div key={i} className="text-slate-200 leading-snug">
                &gt; {line}
              </div>
            ))}
          </div>

          {result.discoveredRelicId && result.discoveredRelicName && (
            <div className="px-3 py-2 rounded-[2px] bg-amber-500/15 border border-amber-400 text-amber-200 text-xs font-bold text-center">
              ★ {result.alreadyHadRelic ? 'BONUS TROPHY:' : 'RELIC DISCOVERED:'}{' '}
              {result.discoveredRelicId} — {result.discoveredRelicName}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] px-4 py-2 bg-[#22d3ee] hover:bg-cyan-300 text-[#050912] rounded-[2px] font-bold text-sm cursor-pointer">
            CLAIM REWARDS (+{result.ceReward} CE)
          </button>
        </div>
      </div>
    </MenuOverlay>
  );
}

export function WorldGenesisLoreModal({onClose}: {onClose: () => void}) {
  return (
    <MenuOverlay tone="neutral" zIndex={54}>
      <div
        data-testid="world-genesis-modal"
        className="crt-frame crt-frame-cyan w-full max-w-[min(92vw,520px)] max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col bg-[#050912] border border-[#22d3ee]/85 rounded-[2px]">
        <div className="px-4 py-2.5 bg-[#0f2a52] border-b border-[#22d3ee]/40 flex items-center justify-between gap-2">
          <h2 className="crt-display text-base sm:text-lg font-bold text-[#22d3ee]">
            // AETHAL-PRIME ARCHIVE :: WORLD GENESIS
          </h2>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="min-h-[36px] px-2.5 py-1 bg-[#22d3ee] hover:bg-cyan-300 text-[#050912] rounded-[2px] font-bold text-xs cursor-pointer">
            [CLOSE]
          </button>
        </div>
        <div className="p-4 space-y-3 text-xs sm:text-sm text-slate-100 leading-relaxed">
          <div className="border-l-2 border-[#22d3ee] pl-3 space-y-1">
            <div className="text-[11px] font-bold text-[#22d3ee] uppercase">
              01 // THE DIGITAL REALM COSMOLOGY
            </div>
            <p>{WORLD_GENESIS_LORE}</p>
          </div>
          <div className="border-l-2 border-[#e879f9] pl-3 space-y-1">
            <div className="text-[11px] font-bold text-[#e879f9] uppercase">
              02 // LIVING CODE &amp; PNGMON ECOSYSTEM
            </div>
            <p>{PNGDEX_CODEX_INTRO}</p>
          </div>
          <div className="border-l-2 border-amber-400 pl-3 space-y-1">
            <div className="text-[11px] font-bold text-amber-300 uppercase">
              03 // THE FRACTURE &amp; RELIC SHARDS
            </div>
            <p>{RELIC_CODEX_INTRO}</p>
          </div>
        </div>
      </div>
    </MenuOverlay>
  );
}
