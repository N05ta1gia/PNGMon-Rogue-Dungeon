// tslint:disable
/* eslint-disable */
import {X} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ALL_TYPE_CHART_LIST,
  AllElementType,
  getTypeMultiplier,
  LINE_VISUALS,
} from '../../gameData';
import {gameAudio} from '../../utils/helper';

export interface TypeChartModalProps {
  tutorialActive: boolean;
  initialHighlight?: {atk: AllElementType; def: AllElementType} | null;
  onClose: () => void;
}

const TYPE_NAME_BY_CODE: Record<AllElementType, string> = Object.fromEntries(
  ALL_TYPE_CHART_LIST.map((entry) => [entry.code, entry.name]),
) as Record<AllElementType, string>;

interface StaticTypeCellEntry {
  atkCode: AllElementType;
  defCode: AllElementType;
  mult: number;
  isSuper: boolean;
  isResist: boolean;
  ariaLabel: string;
}

interface StaticTypeRow {
  atkCode: AllElementType;
  atkName: string;
  accent: string;
  cells: StaticTypeCellEntry[];
}

const STATIC_TYPE_MATRIX: ReadonlyArray<StaticTypeRow> =
  ALL_TYPE_CHART_LIST.map((atkEntry) => ({
    atkCode: atkEntry.code,
    atkName: atkEntry.name,
    accent: LINE_VISUALS[atkEntry.code]?.color ?? '#22d3ee',
    cells: ALL_TYPE_CHART_LIST.map((defEntry) => {
      const mult = getTypeMultiplier(atkEntry.code, defEntry.code);
      const isSuper = mult >= 2;
      const isResist = mult < 1;
      return {
        atkCode: atkEntry.code,
        defCode: defEntry.code,
        mult,
        isSuper,
        isResist,
        ariaLabel: `${TYPE_NAME_BY_CODE[atkEntry.code]} attacking ${TYPE_NAME_BY_CODE[defEntry.code]}: ${isSuper ? '2x super effective' : isResist ? '0.5x resisted' : '1x neutral'}`,
      };
    }),
  }));

const CELL_FONT_STYLE: React.CSSProperties = {
  fontSize: 'clamp(8px, min(2.0vw, 2.5dvh), 13px)',
};

const TypeChartCell = React.memo(function TypeChartCell({
  atkCode,
  defCode,
  isSuper,
  isResist,
  isExact,
  isCrosshair,
  tutorialActive,
  ariaLabel,
  onHover,
  onPin,
}: {
  atkCode: AllElementType;
  defCode: AllElementType;
  isSuper: boolean;
  isResist: boolean;
  isExact: boolean;
  isCrosshair: boolean;
  tutorialActive: boolean;
  ariaLabel: string;
  onHover: (atk: AllElementType, def: AllElementType) => void;
  onPin: (atk: AllElementType, def: AllElementType) => void;
}) {
  const cellClass = isSuper
    ? isExact
      ? tutorialActive
        ? 'bg-emerald-400 text-[#030907] ring-2 ring-inset ring-amber-300 shadow-[0_0_12px_rgba(250,204,21,0.8)] z-10'
        : 'bg-emerald-400 text-[#030907] ring-1 ring-inset ring-cyan-200 z-10'
      : isCrosshair
        ? 'bg-emerald-500/50 text-emerald-100'
        : 'bg-emerald-500/32 text-emerald-200 hover:bg-emerald-500/50'
    : isResist
      ? isExact
        ? 'bg-rose-400 text-[#030907] ring-1 ring-inset ring-cyan-200 z-10'
        : isCrosshair
          ? 'bg-rose-500/45 text-rose-100'
          : 'bg-rose-500/26 text-rose-200 hover:bg-rose-500/45'
      : isExact
        ? 'bg-cyan-500/30 text-cyan-100 ring-1 ring-inset ring-cyan-300 z-10'
        : isCrosshair
          ? 'bg-cyan-950/65 text-cyan-300/50'
          : 'bg-[#040b09] text-transparent hover:bg-[#081713]';

  return (
    <button
      type="button"
      data-testid={`type-cell-${atkCode}-${defCode}`}
      aria-label={ariaLabel}
      onMouseEnter={() => onHover(atkCode, defCode)}
      onClick={() => onPin(atkCode, defCode)}
      style={CELL_FONT_STYLE}
      className={`relative min-w-0 min-h-0 w-full h-full flex items-center justify-center font-extrabold leading-none transition-colors cursor-pointer overflow-hidden p-0 ${cellClass}`}>
      {isSuper ? '2×' : isResist ? '½' : isExact ? '1×' : '·'}
    </button>
  );
});

const TypeChartModal = React.memo(function TypeChartModal({
  tutorialActive,
  initialHighlight = null,
  onClose,
}: TypeChartModalProps) {
  const [hoveredCell, setHoveredCell] = useState<{
    atk: AllElementType;
    def: AllElementType;
  } | null>(null);
  const [pinnedCell, setPinnedCell] = useState<{
    atk: AllElementType;
    def: AllElementType;
  } | null>(initialHighlight);

  const highlightAtk = initialHighlight?.atk ?? null;
  const highlightDef = initialHighlight?.def ?? null;

  useEffect(() => {
    if (highlightAtk && highlightDef) {
      setPinnedCell({atk: highlightAtk, def: highlightDef});
    }
  }, [highlightAtk, highlightDef]);

  const activeCell = hoveredCell ?? pinnedCell;

  const matrixRows = useMemo(() => STATIC_TYPE_MATRIX, []);

  const handleCellHover = useCallback(
    (atk: AllElementType, def: AllElementType) => {
      setHoveredCell((prev) =>
        prev && prev.atk === atk && prev.def === def ? prev : {atk, def},
      );
    },
    [],
  );

  const handleCellPin = useCallback(
    (atk: AllElementType, def: AllElementType) => {
      setPinnedCell((prev) =>
        prev?.atk === atk && prev?.def === def ? null : {atk, def},
      );
      gameAudio.playCrispClick();
    },
    [],
  );

  const activeMatchup = useMemo(() => {
    if (!activeCell) return null;
    const mult = getTypeMultiplier(activeCell.atk, activeCell.def);
    return {
      atk: activeCell.atk,
      def: activeCell.def,
      mult,
      label: mult >= 2 ? '2× SUPER' : mult < 1 ? '½ RESIST' : '1× NEUTRAL',
    };
  }, [activeCell]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="13-Type Effectiveness Matrix"
      data-overlay-container=""
      data-playground-modal="true"
      data-testid="type-chart-modal"
      onClick={() => {
        if (tutorialActive) return;
        onClose();
        gameAudio.playCrispClick();
      }}
      style={
        tutorialActive
          ? undefined
          : {
              paddingLeft: 'max(6px, env(safe-area-inset-left, 0px))',
              paddingRight: 'max(6px, env(safe-area-inset-right, 0px))',
              paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
              paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
            }
      }
      className={`fixed inset-0 z-50 bg-[#020605]/92 flex justify-center touch-auto overflow-hidden ${
        tutorialActive
          ? 'items-start pt-1.5 px-1.5 sm:px-3 pb-[172px] sm:pb-[192px] [@media(max-height:460px)]:pb-[132px]'
          : 'items-center p-1.5 sm:p-3'
      }`}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`crt-frame crt-frame-cyan w-[calc(100dvw-12px)] max-w-[920px] ${
          tutorialActive
            ? 'h-full max-h-full'
            : 'h-[calc(100dvh-12px)] sm:h-[calc(100dvh-24px)] max-h-[680px]'
        } flex flex-col min-h-0 overflow-hidden bg-[#030907] border border-cyan-400/80 rounded-[2px] select-none tabular-nums`}>
        {/* Ultra-Compact Single-Row Header (~34-38px tall) */}
        <div className="w-full shrink-0 flex items-center justify-between gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 border-b border-emerald-500/35 bg-[#050e0b] min-h-[34px]">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 overflow-hidden">
            <h2 className="crt-display text-xs sm:text-sm md:text-base font-bold text-cyan-300 leading-none whitespace-nowrap shrink-0">
              13-TYPE MATRIX
            </h2>

            {activeMatchup ? (
              <span
                data-testid="type-chart-readout"
                className={`px-1.5 py-0.5 rounded-[2px] border text-[10px] sm:text-xs font-extrabold whitespace-nowrap truncate ${
                  activeMatchup.mult >= 2
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    : activeMatchup.mult < 1
                      ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                      : 'bg-[#030907] border-cyan-500/50 text-cyan-200'
                }`}>
                {activeMatchup.atk} → {activeMatchup.def} {activeMatchup.label}
              </span>
            ) : (
              <span
                data-testid="type-chart-readout"
                className="hidden min-[440px]:inline text-[10px] sm:text-xs text-emerald-200/70 font-semibold whitespace-nowrap truncate">
                ROW: ATK → COL: DEF
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <span className="px-1.5 py-0.5 rounded-[2px] bg-emerald-500/30 border border-emerald-400/80 text-emerald-200 text-[10px] sm:text-[11px] font-extrabold leading-none whitespace-nowrap">
              2×
            </span>
            <span className="px-1.5 py-0.5 rounded-[2px] bg-rose-500/25 border border-rose-400/75 text-rose-200 text-[10px] sm:text-[11px] font-extrabold leading-none whitespace-nowrap">
              ½
            </span>
            <button
              type="button"
              autoFocus={!tutorialActive}
              data-testid="close-type-chart-button"
              aria-label="Close 13-Type Chart"
              onClick={() => {
                onClose();
                gameAudio.playCrispClick();
              }}
              className="shrink-0 min-h-[28px] sm:min-h-[32px] px-2 sm:px-2.5 py-0.5 bg-cyan-400 hover:bg-cyan-300 text-[#030907] rounded-[2px] font-bold text-[11px] sm:text-xs flex items-center gap-1 transition-colors cursor-pointer">
              <X size={13} />
              <span className="hidden min-[420px]:inline">CLOSE</span>
            </button>
          </div>
        </div>

        {/* Full-Fit Zero-Scroll 14×14 CSS Grid Matrix (100% Width × 100% Height) */}
        <div
          data-tutorial-id="type-chart-grid"
          data-testid="type-chart-matrix"
          onMouseLeave={() => setHoveredCell(null)}
          className="flex-1 min-h-0 w-full p-1 sm:p-1.5 overflow-hidden bg-[#020706]">
          <div
            className="w-full h-full grid gap-[1px] bg-emerald-500/20 border border-emerald-500/30 overflow-hidden"
            style={{
              gridTemplateColumns:
                'minmax(28px, 1.35fr) repeat(13, minmax(0, 1fr))',
              gridTemplateRows:
                'minmax(18px, 1.15fr) repeat(13, minmax(0, 1fr))',
            }}>
            {/* Top-Left Corner Legend Cell */}
            <div className="bg-[#050e0b] flex items-center justify-center text-center leading-none text-cyan-300/85 font-bold overflow-hidden px-0.5">
              <span
                style={{fontSize: 'clamp(6.5px, min(1.45vw, 1.85dvh), 10px)'}}>
                A\D
              </span>
            </div>

            {/* Top Header Row: 13 Defender Columns */}
            {ALL_TYPE_CHART_LIST.map((defEntry) => {
              const isColActive = activeCell?.def === defEntry.code;
              const accent = LINE_VISUALS[defEntry.code]?.color ?? '#22d3ee';
              return (
                <button
                  key={`col-${defEntry.code}`}
                  type="button"
                  title={`Defender: ${defEntry.name} (${defEntry.code})`}
                  onClick={() => {
                    setPinnedCell((prev) =>
                      prev?.def === defEntry.code && prev.atk === defEntry.code
                        ? null
                        : {atk: prev?.atk ?? defEntry.code, def: defEntry.code},
                    );
                    gameAudio.playCrispClick();
                  }}
                  style={{
                    color: isColActive ? '#030907' : accent,
                    backgroundColor: isColActive ? accent : '#06110e',
                    borderBottomColor: accent,
                    fontSize: 'clamp(7px, min(1.85vw, 2.35dvh), 12px)',
                  }}
                  className="min-w-0 min-h-0 w-full h-full flex items-center justify-center font-extrabold tracking-tight leading-none border-b-2 transition-colors cursor-pointer overflow-hidden p-0">
                  <span className="truncate">{defEntry.code}</span>
                </button>
              );
            })}

            {/* 13 Attacker Rows × (1 Row Header + 13 Memoized Matchup Cells) */}
            {matrixRows.map((row) => {
              const isRowActive = activeCell?.atk === row.atkCode;

              return (
                <React.Fragment key={`row-${row.atkCode}`}>
                  {/* Left Header Cell: Attacker Type */}
                  <button
                    type="button"
                    title={`Attacker: ${row.atkName} (${row.atkCode})`}
                    onClick={() => {
                      setPinnedCell((prev) =>
                        prev?.atk === row.atkCode && prev.def === row.atkCode
                          ? null
                          : {atk: row.atkCode, def: prev?.def ?? row.atkCode},
                      );
                      gameAudio.playCrispClick();
                    }}
                    style={{
                      color: isRowActive ? '#030907' : row.accent,
                      backgroundColor: isRowActive ? row.accent : '#06110e',
                      borderRightColor: row.accent,
                      fontSize: 'clamp(7px, min(1.85vw, 2.35dvh), 12px)',
                    }}
                    className="min-w-0 min-h-0 w-full h-full flex items-center justify-center font-extrabold tracking-tight leading-none border-r-2 transition-colors cursor-pointer overflow-hidden px-0.5">
                    <span className="truncate">{row.atkCode}</span>
                  </button>

                  {/* 13 Memoized Matchup Cells */}
                  {row.cells.map((cell) => {
                    const isExact =
                      activeCell?.atk === cell.atkCode &&
                      activeCell?.def === cell.defCode;
                    const isCrosshair =
                      !isExact &&
                      (activeCell?.atk === cell.atkCode ||
                        activeCell?.def === cell.defCode);
                    return (
                      <TypeChartCell
                        key={`cell-${cell.atkCode}-${cell.defCode}`}
                        atkCode={cell.atkCode}
                        defCode={cell.defCode}
                        isSuper={cell.isSuper}
                        isResist={cell.isResist}
                        isExact={isExact}
                        isCrosshair={isCrosshair}
                        tutorialActive={tutorialActive}
                        ariaLabel={cell.ariaLabel}
                        onHover={handleCellHover}
                        onPin={handleCellPin}
                      />
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
});

export default TypeChartModal;
