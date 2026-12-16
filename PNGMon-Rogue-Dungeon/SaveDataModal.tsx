// tslint:disable
/* eslint-disable */
import {Sparkles, X} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {MONSTER_ROSTER, RECRUITABLE_SPECIES_COUNT} from './gameData';
import {ControlConfig} from './src/game/inputConfig';
import {RELIC_CODEX_TOTAL} from './src/game/relicLore';
import {
  getSuspendedRunSummary,
  SuspendedRunSave,
  SuspendedRunSummary,
} from './src/game/suspendedRunSave';
import {
  buildExportSaveJson,
  exportTownSaveCode,
  getLoggedSpeciesCount,
  normalizeDiscoveredRelics,
  parseAndValidateImportedSave,
  TOTAL_TOWN_BUILDINGS,
  TownSaveState,
} from './townData';
import {gameAudio, useOverlayFocusNavigation} from './utils/helper';

export interface SaveDataModalProps {
  townSave: TownSaveState;
  inputConfig?: ControlConfig | null;
  suspendedRun?: SuspendedRunSave | null;
  onClose: () => void;
  onImportSave: (
    save: TownSaveState,
    summary: {
      speciesCount: number;
      encounteredGodCount: number;
      loggedCount: number;
      relicsDiscoveredCount: number;
      ce: number;
      buildingCount: number;
      runs: number;
      suspendedRunInfo: SuspendedRunSummary | null;
    },
    suspendedRun: SuspendedRunSave | null,
  ) => void;
}

function PixelFloppyIcon({size = 16}: {size?: number}) {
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
      <path d="M2 2h9l3 3v9H2V2z" />
      <path d="M5 2v4h5V2" />
      <path d="M4.5 9.5h7V14h-7V9.5z" />
    </svg>
  );
}

function PixelCopyIcon({size = 14}: {size?: number}) {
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
      <rect x="5" y="5" width="9" height="9" />
      <path d="M11 5V2H2v9h3" />
    </svg>
  );
}

function PixelDownloadIcon({size = 14}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="square"
      aria-hidden="true"
      className="shrink-0">
      <path d="M8 2v8" />
      <path d="M4.5 7L8 10.5L11.5 7" />
      <path d="M2.5 13.5h11" />
    </svg>
  );
}

function PixelUploadIcon({size = 14}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="square"
      aria-hidden="true"
      className="shrink-0">
      <path d="M8 10.5V2.5" />
      <path d="M4.5 6L8 2.5L11.5 6" />
      <path d="M2.5 13.5h11" />
    </svg>
  );
}

async function copyStringToClipboard(
  text: string,
  fallbackTextarea?: HTMLTextAreaElement | null,
): Promise<boolean> {
  // 1. Modern Async Clipboard API
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy execCommand fallback (sandboxed iframes / webviews)
  }

  // 2. Hidden off-screen textarea + document.execCommand('copy')
  try {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.top = '-9999px';
    temp.style.left = '-9999px';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.focus();
    temp.select();
    temp.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(temp);
    if (ok) return true;
  } catch {
    // Fall through to visible textarea selection fallback
  }

  // 3. Visible textarea selection fallback
  try {
    if (fallbackTextarea) {
      fallbackTextarea.focus();
      fallbackTextarea.select();
      fallbackTextarea.setSelectionRange(0, text.length);
      return document.execCommand('copy');
    }
  } catch {
    // Ignore
  }
  return false;
}

export default function SaveDataModal({
  townSave,
  inputConfig = null,
  suspendedRun = null,
  onClose,
  onImportSave,
}: SaveDataModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const exportTextRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const statusTimerRef = useRef<number | null>(null);

  const [exportView, setExportView] = useState<'json' | 'code'>('json');
  const [exportStatus, setExportStatus] = useState<{
    kind: 'success' | 'info';
    message: string;
  } | null>(null);
  const [lastActionBadge, setLastActionBadge] = useState<
    'download' | 'copy_json' | 'copy_code' | null
  >(null);
  const [importText, setImportText] = useState('');
  const [importBanner, setImportBanner] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  useOverlayFocusNavigation(modalRef, true);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        const el = e.target as HTMLElement | null;
        if (el?.closest?.('textarea, input')) {
          el.blur();
          return;
        }
        e.preventDefault();
        onClose();
        gameAudio.playCrispClick();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const effectiveInputConfig = inputConfig ?? townSave.controlConfig ?? null;

  const exportJson = useMemo(
    () => buildExportSaveJson(townSave, effectiveInputConfig, suspendedRun),
    [townSave, effectiveInputConfig, suspendedRun],
  );

  const exportCode = useMemo(
    () => exportTownSaveCode(townSave, suspendedRun),
    [townSave, suspendedRun],
  );

  const displayedExportText = exportView === 'json' ? exportJson : exportCode;

  const currentSuspendedSummary = useMemo(
    () => (suspendedRun ? getSuspendedRunSummary(suspendedRun) : null),
    [suspendedRun],
  );
  const totalSpecies = MONSTER_ROSTER.length;
  const loggedCount = useMemo(
    () => getLoggedSpeciesCount(townSave),
    [townSave],
  );
  const relicsDiscoveredCount = useMemo(
    () =>
      normalizeDiscoveredRelics([
        ...(townSave.discoveredRelics ?? []),
        ...(suspendedRun ? suspendedRun.relics.map((r) => r.itemId) : []),
      ]).length,
    [townSave.discoveredRelics, suspendedRun],
  );

  const liveValidation = useMemo(() => {
    if (!importText.trim()) return null;
    return parseAndValidateImportedSave(importText);
  }, [importText]);

  const flashExportStatus = (
    badge: 'download' | 'copy_json' | 'copy_code',
    kind: 'success' | 'info',
    message: string,
  ) => {
    setLastActionBadge(badge);
    setExportStatus({kind, message});
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }
    statusTimerRef.current = window.setTimeout(() => {
      setLastActionBadge(null);
      statusTimerRef.current = null;
    }, 3200);
  };

  const handleDownloadJson = async () => {
    const jsonString = buildExportSaveJson(
      townSave,
      effectiveInputConfig,
      suspendedRun,
    );
    // Always switch visible selectable textarea to Raw JSON immediately so sandboxed iframes still display it
    setExportView('json');

    let downloadTriggered = false;
    try {
      const blob = new Blob([jsonString], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'pngmon-md-save.json';
      anchor.rel = 'noopener';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      downloadTriggered = true;
      window.setTimeout(() => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore revoke errors
        }
      }, 2500);
    } catch {
      downloadTriggered = false;
    }

    // Simultaneously copy to clipboard so even if an iframe blocks downloads, the exact JSON is immediately copied!
    const copied = await copyStringToClipboard(
      jsonString,
      exportTextRef.current,
    );

    if (downloadTriggered && copied) {
      flashExportStatus(
        'download',
        'success',
        '✓ Save JSON downloaded & copied to clipboard! You can also copy the JSON below.',
      );
      gameAudio.playCoinPickup();
    } else if (copied) {
      flashExportStatus(
        'download',
        'success',
        '✓ Save JSON copied to clipboard & shown below (download restricted by browser frame).',
      );
      gameAudio.playConfirmSelect();
    } else if (downloadTriggered) {
      flashExportStatus(
        'download',
        'success',
        '✓ Save JSON downloaded! You can also select & copy the Raw JSON below.',
      );
      gameAudio.playCoinPickup();
    } else {
      exportTextRef.current?.focus();
      exportTextRef.current?.select();
      flashExportStatus(
        'download',
        'info',
        'Raw Save JSON is ready below — select & copy it to back up your save.',
      );
      gameAudio.playCrispClick();
    }
  };

  const handleCopyJson = async () => {
    setExportView('json');
    const ok = await copyStringToClipboard(exportJson, exportTextRef.current);
    if (ok) {
      flashExportStatus(
        'copy_json',
        'success',
        '✓ Raw Save JSON copied to clipboard!',
      );
      gameAudio.playConfirmSelect();
    } else {
      exportTextRef.current?.focus();
      exportTextRef.current?.select();
      flashExportStatus(
        'copy_json',
        'info',
        'Raw JSON selected below — press Ctrl+C / Cmd+C to copy.',
      );
      gameAudio.playCrispClick();
    }
  };

  const handleCopyCode = async () => {
    setExportView('code');
    const ok = await copyStringToClipboard(exportCode, exportTextRef.current);
    if (ok) {
      flashExportStatus(
        'copy_code',
        'success',
        '✓ Compact Save Code copied to clipboard!',
      );
      gameAudio.playConfirmSelect();
    } else {
      exportTextRef.current?.focus();
      exportTextRef.current?.select();
      flashExportStatus(
        'copy_code',
        'info',
        'Save Code selected below — press Ctrl+C / Cmd+C to copy.',
      );
      gameAudio.playCrispClick();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset value immediately so re-uploading the same filename always fires onChange
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setImportText(text);
      const parsed = parseAndValidateImportedSave(text);
      if (parsed.ok) {
        setImportBanner(null);
        gameAudio.playConfirmSelect();
      } else {
        setImportBanner({kind: 'error', message: parsed.error});
        gameAudio.playErrorBuzz();
      }
    };
    reader.onerror = () => {
      setImportBanner({
        kind: 'error',
        message: 'Could not read the selected file.',
      });
      gameAudio.playErrorBuzz();
    };
    reader.readAsText(file);
  };

  const handleApplyImport = () => {
    const parsed = parseAndValidateImportedSave(importText);
    if (!parsed.ok) {
      setImportBanner({kind: 'error', message: parsed.error});
      gameAudio.playErrorBuzz();
      return;
    }

    onImportSave(parsed.save, parsed.summary, parsed.suspendedRun);
    setImportText('');
    const delveTag = parsed.summary.suspendedRunInfo
      ? ` + Active Delve F${parsed.summary.suspendedRunInfo.floorNum}/${parsed.summary.suspendedRunInfo.targetDepth}`
      : '';
    setImportBanner({
      kind: 'success',
      message: parsed.isPlaytestPreset
        ? `✓ Maxed ${totalSpecies}-PNGMon playtest save loaded! (${parsed.summary.loggedCount}/${totalSpecies} Codex · ${parsed.summary.relicsDiscoveredCount}/${RELIC_CODEX_TOTAL} Relics · ${parsed.summary.buildingCount} Lv.5 Hub)`
        : `✓ Save Imported! (${parsed.summary.loggedCount}/${totalSpecies} Logged, Relics Discovered: ${parsed.summary.relicsDiscoveredCount}/${RELIC_CODEX_TOTAL}, ${parsed.summary.ce} CE, ${parsed.summary.buildingCount} Buildings${delveTag})`,
    });
    gameAudio.playLevelUpStinger();
  };

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label="Save Data Import and Export"
      data-overlay-container=""
      data-playground-modal="true"
      data-testid="save-data-modal"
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
      className="fixed inset-0 z-[58] bg-[#020605]/92 flex items-center justify-center p-1.5 sm:p-3 touch-auto">
      <div
        onClick={(e) => e.stopPropagation()}
        className="crt-frame w-full max-w-3xl max-h-[calc(100dvh-12px)] sm:max-h-[calc(100dvh-24px)] min-h-0 overflow-hidden flex flex-col bg-[#030907] border border-emerald-500/65 rounded-[2px]">
        {/* Header Bar */}
        <div className="w-full flex items-center justify-between gap-2 px-3 py-2 [@media(max-height:520px)]:py-1.5 border-b border-emerald-500/30 bg-[#050e0b] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <PixelFloppyIcon size={16} />
            <div className="min-w-0">
              <h2 className="crt-display text-sm sm:text-lg [@media(max-height:450px)]:text-xs font-bold text-emerald-300 leading-tight truncate tracking-wider">
                // PNGMON ROGUE DUNGEON :: SAVE DATA
              </h2>
              <p className="[@media(max-height:450px)]:hidden text-[11px] text-emerald-200/70">
                Import / Export portable .json backup &amp; checksummed PNGMON1 Save Code
              </p>
            </div>
          </div>
          <button
            type="button"
            autoFocus
            data-testid="close-save-data-button"
            onClick={() => {
              onClose();
              gameAudio.playCrispClick();
            }}
            className="shrink-0 min-h-[38px] px-3 py-1 bg-emerald-400 hover:bg-emerald-300 text-[#030907] rounded-[2px] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer">
            <X size={14} />
            <span>[CLOSE]</span>
          </button>
        </div>

        {/* Flat Live Save Telemetry Strip */}
        <div className="w-full border-b border-emerald-500/25 bg-[#050e0b] shrink-0">
          <div className="w-full grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-emerald-500/20 px-2 py-2 [@media(max-height:450px)]:py-1 text-center text-xs tabular-nums">
            <div className="py-0.5">
              <div className="text-[11px] text-emerald-200/65 uppercase font-bold">
                CODEX
              </div>
              <div className="font-bold text-emerald-300">
                {loggedCount}/{totalSpecies}
              </div>
            </div>
            <div
              className="py-0.5"
              title={`Relics Discovered: ${relicsDiscoveredCount}/${RELIC_CODEX_TOTAL}`}>
              <div className="text-[11px] text-emerald-200/65 uppercase font-bold">
                RELICS DISCOVERED
              </div>
              <div
                data-testid="save-data-relics-count"
                className="font-bold text-fuchsia-300">
                {relicsDiscoveredCount}/{RELIC_CODEX_TOTAL}
              </div>
            </div>
            <div className="py-0.5">
              <div className="text-[11px] text-emerald-200/65 uppercase font-bold">
                BANKED CE
              </div>
              <div className="font-bold text-amber-300">
                {townSave.bankedCodeEchoes} CE
              </div>
            </div>
            <div className="py-0.5">
              <div className="text-[11px] text-emerald-200/65 uppercase font-bold">
                BUILDINGS
              </div>
              <div className="font-bold text-cyan-300">
                {townSave.buildings.length}/{TOTAL_TOWN_BUILDINGS}
              </div>
            </div>
          </div>
          {currentSuspendedSummary && (
            <div
              data-testid="save-data-active-delve-badge"
              className="w-full border-t border-emerald-500/25 bg-emerald-950/50 px-3.5 py-1.5 text-[11px] sm:text-xs font-bold text-emerald-200 flex items-center justify-between gap-2 tabular-nums">
              <span className="truncate">
                &gt; ACTIVE DELVE: F{currentSuspendedSummary.floorNum}/
                {currentSuspendedSummary.targetDepth} (
                {currentSuspendedSummary.starterName} Lv.
                {currentSuspendedSummary.starterLevel})
              </span>
              <span className="shrink-0 text-amber-300 uppercase">
                [BACKED UP]
              </span>
            </div>
          )}
        </div>

        {/* Flat 2-Column Split with Hairline Divider (Zero Nested Boxes) */}
        <div className="w-full flex-1 min-h-0 overflow-y-auto touch-auto grid grid-cols-1 min-[560px]:grid-cols-2 divide-y min-[560px]:divide-y-0 min-[560px]:divide-x divide-emerald-500/25">
          {/* EXPORT SECTION */}
          <div className="w-full p-3 [@media(max-height:520px)]:p-2 space-y-2 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-xs font-bold text-cyan-300 uppercase tracking-wide">
                  // 1. EXPORT_SAVE
                </span>
                <div
                  role="group"
                  aria-label="Export view format"
                  className="inline-flex border border-emerald-500/35 divide-x divide-emerald-500/35 rounded-[2px]">
                  <button
                    type="button"
                    data-testid="export-view-json-tab"
                    onClick={() => {
                      setExportView('json');
                      gameAudio.playCrispClick();
                    }}
                    className={`px-2 py-0.5 text-[11px] font-bold transition-colors cursor-pointer ${
                      exportView === 'json'
                        ? 'bg-amber-400 text-[#030907]'
                        : 'text-emerald-200/75 hover:bg-emerald-500/15'
                    }`}>
                    JSON
                  </button>
                  <button
                    type="button"
                    data-testid="export-view-code-tab"
                    onClick={() => {
                      setExportView('code');
                      gameAudio.playCrispClick();
                    }}
                    className={`px-2 py-0.5 text-[11px] font-bold transition-colors cursor-pointer ${
                      exportView === 'code'
                        ? 'bg-cyan-400 text-[#030907]'
                        : 'text-emerald-200/75 hover:bg-emerald-500/15'
                    }`}>
                    CODE
                  </button>
                </div>
              </div>

              <textarea
                ref={exportTextRef}
                readOnly
                value={displayedExportText}
                rows={4}
                aria-label={
                  exportView === 'json'
                    ? 'Raw JSON Save Data'
                    : 'Compact PNGMon Rogue Dungeon Save Code'
                }
                data-testid={
                  exportView === 'json'
                    ? 'export-raw-json-textarea'
                    : 'export-save-code-textarea'
                }
                onClick={(e) => e.currentTarget.select()}
                onKeyDown={(e) => {
                  if (e.key !== 'Escape') e.stopPropagation();
                }}
                className="w-full rounded-[2px] bg-[#050e0b] border border-emerald-500/35 focus:border-cyan-400 px-2.5 py-2 text-[11px] text-cyan-100 resize-none outline-none select-text whitespace-pre overflow-auto"
              />

              {exportStatus && (
                <div
                  data-testid="export-status-banner"
                  className={`w-full border-l-2 pl-2.5 py-1 text-[11px] font-bold leading-snug ${
                    exportStatus.kind === 'success'
                      ? 'border-emerald-400 bg-emerald-950/50 text-emerald-200'
                      : 'border-cyan-400 bg-cyan-950/50 text-cyan-200'
                  }`}>
                  {exportStatus.message}
                </div>
              )}
            </div>

            <div className="w-full flex flex-col gap-1.5">
              <button
                type="button"
                data-testid="download-save-json-button"
                onClick={handleDownloadJson}
                className={`w-full min-h-[44px] px-3 py-2 rounded-[2px] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  lastActionBadge === 'download'
                    ? 'bg-emerald-400 text-[#030907]'
                    : 'bg-amber-400 hover:bg-amber-300 text-[#030907]'
                }`}>
                <PixelDownloadIcon size={14} />
                <span>
                  {lastActionBadge === 'download'
                    ? '✓ DOWNLOADED & COPIED'
                    : 'DOWNLOAD .JSON'}
                </span>
              </button>

              <div className="w-full grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="copy-save-json-button"
                  onClick={handleCopyJson}
                  className={`min-h-[42px] px-2 py-1.5 rounded-[2px] border font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    lastActionBadge === 'copy_json'
                      ? 'bg-emerald-400 text-[#030907] border-emerald-300'
                      : 'bg-[#050e0b] hover:bg-amber-400 hover:text-[#030907] border-amber-400/65 text-amber-200'
                  }`}>
                  <PixelCopyIcon size={13} />
                  <span>
                    {lastActionBadge === 'copy_json' ? 'COPIED' : 'COPY JSON'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="copy-save-code-button"
                  onClick={handleCopyCode}
                  className={`min-h-[42px] px-2 py-1.5 rounded-[2px] border font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    lastActionBadge === 'copy_code'
                      ? 'bg-emerald-400 text-[#030907] border-emerald-300'
                      : 'bg-cyan-400 hover:bg-cyan-300 border-cyan-300 text-[#030907]'
                  }`}>
                  <PixelCopyIcon size={13} />
                  <span>
                    {lastActionBadge === 'copy_code' ? 'COPIED' : 'COPY CODE'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* IMPORT SECTION */}
          <div className="w-full p-3 [@media(max-height:520px)]:p-2 space-y-2 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-300 uppercase tracking-wide">
                  // 2. IMPORT_SAVE
                </span>
                <button
                  type="button"
                  data-testid="load-save-file-button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded-[2px] bg-[#050e0b] hover:bg-emerald-400 hover:text-[#030907] border border-emerald-400/60 text-emerald-300 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer">
                  <PixelUploadIcon size={12} />
                  <span>UPLOAD .JSON</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json,text/plain"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              <textarea
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  if (importBanner?.kind === 'success') setImportBanner(null);
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'Escape') e.stopPropagation();
                }}
                rows={4}
                placeholder="Upload a .json file above, or paste Raw JSON or PNGMON1:... Save Code here..."
                aria-label="Paste Raw JSON or Save Code to import"
                data-testid="import-save-textarea"
                className="w-full rounded-[2px] bg-[#050e0b] border border-emerald-500/35 focus:border-emerald-400 px-2.5 py-2 text-[11px] text-emerald-50 placeholder:text-emerald-200/40 resize-none outline-none select-text"
              />

              {liveValidation && (
                <div
                  data-testid="import-validation-banner"
                  className={`w-full border-l-2 pl-2.5 py-1 text-[11px] sm:text-xs font-bold ${
                    liveValidation.ok
                      ? 'border-emerald-400 bg-emerald-950/50 text-emerald-200'
                      : 'border-rose-400 bg-rose-950/60 text-rose-200'
                  }`}>
                  {liveValidation.ok
                    ? `VALID: ${liveValidation.summary.loggedCount}/${totalSpecies} Logged (${liveValidation.summary.speciesCount}/${RECRUITABLE_SPECIES_COUNT} Playable, ${liveValidation.summary.encounteredGodCount}/3 Bosses) · Relics Discovered: ${liveValidation.summary.relicsDiscoveredCount}/${RELIC_CODEX_TOTAL} · ${liveValidation.summary.ce} CE · ${liveValidation.summary.buildingCount}/${TOTAL_TOWN_BUILDINGS} Blds${liveValidation.summary.suspendedRunInfo ? ` + Delve F${liveValidation.summary.suspendedRunInfo.floorNum}/${liveValidation.summary.suspendedRunInfo.targetDepth}` : ''}`
                    : `INVALID: ${liveValidation.error}`}
                </div>
              )}

              {importBanner && !liveValidation && (
                <div
                  data-testid="import-result-banner"
                  className={`w-full border-l-2 pl-2.5 py-1 text-[11px] sm:text-xs font-bold ${
                    importBanner.kind === 'success'
                      ? 'border-emerald-400 bg-emerald-950/50 text-emerald-200'
                      : 'border-rose-400 bg-rose-950/60 text-rose-200'
                  }`}>
                  {importBanner.message}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!liveValidation?.ok}
              data-testid="apply-import-save-button"
              onClick={handleApplyImport}
              className={`w-full min-h-[44px] px-4 py-2 rounded-[2px] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors ${
                liveValidation?.ok
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-[#030907] cursor-pointer'
                  : 'bg-[#050e0b] text-emerald-200/35 border border-emerald-500/20 cursor-not-allowed'
              }`}>
              <Sparkles size={15} />
              <span>IMPORT &amp; LOAD SAVE</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
