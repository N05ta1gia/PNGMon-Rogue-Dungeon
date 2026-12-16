// tslint:disable
/* eslint-disable */
import {
  ArrowLeft,
  Gamepad,
  HelpCircle,
  Home,
  Play,
  RotateCw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import AnimatedMonsterSprite from './AnimatedMonsterSprite';
import {GAME_DESCRIPTION, TITLE_BACKDROP_PATH} from './constants';
import {
  ElementType,
  getSpecies,
  isUntameableSpecies,
  LINE_VISUALS,
  MONSTER_ROSTER,
  MonsterSpecies,
  STARTER_CHOICE_IDS,
} from './gameData';
import {ensureMonsterUiAnimStyles} from './monsterAnimations';
import PngDexModal, {PixelBookIcon} from './PngDexModal';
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
  formatRelativeSavedTime,
  getSuspendedRunSummary,
  SuspendedRunSave,
} from './src/game/suspendedRunSave';
import {normalizeRelicCodexId} from './src/game/relicLore';
import {
  getLoggedSpeciesCount,
  TOTAL_TOWN_BUILDINGS,
  TownSaveState,
} from './townData';
import {useViewportMetrics} from './src/game/useViewportMetrics';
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

const FEATURED_ICONIC_IDS: number[] = [
  4, // Squiddybyte-S
  1, // ShiZap
  155, // Arbor-Genesis (BIO/ORI Ancient Ent Pseudo)
  154, // Apex-Rilla (BIO/FAB Contest Winner)
  135, // Cherno-Flare (VIR Legend)
  149, // Aethel-Prime
  123, // Ocelot-Frame (Pseudo)
  138, // Nabu-Scribe (ORI Legend)
  3, // Cerbevolt
  129, // Wendigo-Virion (VIR Legend)
  146, // Nezha-Guard (ORI Legend)
  116, // Mainframe Monarch
  144, // Sol-Lyre (ORI Legend)
  151, // Omega-Frame
  9, // Bismuth-Titan
  84, // Vermilion-Sage
  6, // Abyss-Mimetos
];

export interface TitleScreenProps {
  townSave: TownSaveState;
  suspendedRun?: SuspendedRunSave | null;
  assetsManifest: Record<string, string>;
  audioMuted: boolean;
  bgmAutoplayBlocked?: boolean;
  isAnySubModalOpen: boolean;
  activeInputMode?: ActiveInputMode;
  controlConfig?: ControlConfig;
  onStartDelve: (preconfirmedOverwrite?: boolean) => void;
  onResumeSuspendedDelve?: () => void;
  onEnterTownHub: () => void;
  onOpenHowToPlay: () => void;
  onOpenTutorial: () => void;
  onOpenSaveData: () => void;
  onOpenControls: () => void;
  onToggleAudioMute: () => void;
  onResetSaveConfirmed: () => void;
  onSubModalChange?: (open: boolean) => void;
}

interface DataMote {
  x: number;
  y: number;
  vy: number;
  vx: number;
  size: number;
  color: string;
  alpha: number;
  phase: number;
}

interface CircuitPulse {
  horizontal: boolean;
  pos: number;
  track: number;
  speed: number;
  length: number;
  color: string;
  alpha: number;
}

interface StarGlint {
  x: number;
  y: number;
  phase: number;
  speed: number;
  size: number;
  color: string;
}

interface SparkleBurst {
  id: number;
  slotIndex: number;
  color: string;
  accent: string;
}

function TitleAmbientCanvas({paused = false}: {paused?: boolean}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let lastPixW = 0;
    let lastPixH = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, window.innerWidth);
      const nextH = Math.max(1, window.innerHeight);
      const pixW = Math.floor(nextW * dpr);
      const pixH = Math.floor(nextH * dpr);
      if (pixW === lastPixW && pixH === lastPixH) return;
      width = nextW;
      height = nextH;
      lastPixW = pixW;
      lastPixH = pixH;
      canvas.width = pixW;
      canvas.height = pixH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);

    const motes: DataMote[] = Array.from({length: 34}, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: -(12 + Math.random() * 22),
      vx: (Math.random() - 0.5) * 10,
      size: i % 4 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
      color: i % 3 === 0 ? '#facc15' : i % 5 === 0 ? '#e879f9' : '#22d3ee',
      alpha: 0.28 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    }));

    const pulses: CircuitPulse[] = Array.from({length: 10}, (_, i) => {
      const horizontal = i % 2 === 0;
      return {
        horizontal,
        pos: Math.random() * (horizontal ? width : height),
        track: horizontal
          ? height * (0.58 + (i % 5) * 0.09)
          : width * (0.08 + ((i * 19) % 85) / 100),
        speed: (horizontal ? 1 : -1) * (55 + Math.random() * 70),
        length: 44 + Math.random() * 68,
        color: i % 3 === 0 ? '#facc15' : '#22d3ee',
        alpha: 0.14 + Math.random() * 0.16,
      };
    });

    const stars: StarGlint[] = Array.from({length: 26}, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.52,
      phase: Math.random() * Math.PI * 2,
      speed: 1.6 + Math.random() * 2.4,
      size: i % 5 === 0 ? 3 : 2,
      color: i % 4 === 0 ? '#fde68a' : '#a5f3fc',
    }));

    let lastTime = performance.now();
    let lastRenderAt = 0;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      if (
        pausedRef.current ||
        (typeof document !== 'undefined' && document.hidden)
      ) {
        lastTime = now;
        return;
      }
      if (lastRenderAt > 0 && now - lastRenderAt < 28) return;
      lastRenderAt = now;
      const dt = Math.min(0.06, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      for (const s of stars) {
        const twinkle =
          0.25 +
          0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * s.speed + s.phase), 2);
        const sx = Math.round(s.x);
        const sy = Math.round(s.y);
        ctx.save();
        ctx.globalAlpha = twinkle * 0.75;
        ctx.fillStyle = s.color;
        ctx.fillRect(sx, sy, s.size, s.size);
        if (s.size >= 3 && twinkle > 0.65) {
          ctx.globalAlpha = twinkle * 0.35;
          ctx.fillRect(sx - 3, sy + 1, 9, 1);
          ctx.fillRect(sx + 1, sy - 3, 1, 9);
        }
        ctx.restore();
      }

      for (const p of pulses) {
        p.pos += p.speed * dt;
        if (p.horizontal) {
          if (p.pos > width + p.length) {
            p.pos = -p.length;
            p.track = height * (0.55 + Math.random() * 0.4);
          }
          const grad = ctx.createLinearGradient(
            p.pos - p.length,
            p.track,
            p.pos,
            p.track,
          );
          grad.addColorStop(0, 'rgba(34,211,238,0)');
          grad.addColorStop(1, p.color);
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p.pos - p.length, p.track);
          ctx.lineTo(p.pos, p.track);
          ctx.stroke();
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.pos) - 2, Math.round(p.track) - 2, 4, 4);
          ctx.restore();
        } else {
          if (p.pos < -p.length) {
            p.pos = height + p.length;
            p.track = width * (0.06 + Math.random() * 0.88);
          }
          const grad = ctx.createLinearGradient(
            p.track,
            p.pos + p.length,
            p.track,
            p.pos,
          );
          grad.addColorStop(0, 'rgba(250,204,21,0)');
          grad.addColorStop(1, p.color);
          ctx.save();
          ctx.globalAlpha = p.alpha * 0.85;
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p.track, p.pos + p.length);
          ctx.lineTo(p.track, p.pos);
          ctx.stroke();
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.track) - 2, Math.round(p.pos) - 2, 4, 4);
          ctx.restore();
        }
      }

      for (const m of motes) {
        m.y += m.vy * dt;
        m.x += (m.vx + Math.sin(t * 1.4 + m.phase) * 8) * dt;
        if (m.y < -12) {
          m.y = height + 12;
          m.x = Math.random() * width;
        }
        if (m.x < -12) m.x = width + 12;
        if (m.x > width + 12) m.x = -12;

        const pulse = 0.6 + 0.4 * Math.sin(t * 3 + m.phase);
        ctx.save();
        ctx.globalAlpha = m.alpha * pulse;
        ctx.fillStyle = m.color;
        ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
        ctx.globalAlpha = m.alpha * pulse * 0.25;
        ctx.fillRect(
          Math.round(m.x) - 2,
          Math.round(m.y) - 2,
          m.size + 4,
          m.size + 4,
        );
        ctx.restore();
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-[1]"
    />
  );
}

function PixelSaveIcon({size = 14}: {size?: number}) {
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

export default function TitleScreen({
  townSave,
  suspendedRun = null,
  assetsManifest,
  audioMuted,
  bgmAutoplayBlocked = false,
  isAnySubModalOpen,
  activeInputMode = 'keyboard',
  controlConfig,
  onStartDelve,
  onResumeSuspendedDelve,
  onEnterTownHub,
  onOpenHowToPlay,
  onOpenTutorial,
  onOpenSaveData,
  onOpenControls,
  onToggleAudioMute,
  onResetSaveConfirmed,
  onSubModalChange,
}: TitleScreenProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const {vh, isPortrait, isShortLandscape} = useViewportMetrics();

  const [isPngDexOpen, setIsPngDexOpen] = useState(false);
  const [confirmOverwriteNewDelve, setConfirmOverwriteNewDelve] =
    useState(false);
  const [showcaseOffset, setShowcaseOffset] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [slotHopCounts, setSlotHopCounts] = useState<[number, number, number]>([
    0, 0, 0,
  ]);
  const [sparkleBursts, setSparkleBursts] = useState<SparkleBurst[]>([]);
  const [confirmWipeStep, setConfirmWipeStep] = useState(false);
  const [wipeFeedback, setWipeFeedback] = useState(false);

  const pauseAutoUntilRef = useRef(0);
  const burstIdRef = useRef(1);

  useEffect(() => {
    ensureMonsterUiAnimStyles();
  }, []);

  useEffect(() => {
    onSubModalChange?.(isPngDexOpen);
  }, [isPngDexOpen, onSubModalChange]);

  useEffect(() => {
    if (!suspendedRun) {
      setConfirmOverwriteNewDelve(false);
    }
  }, [suspendedRun]);

  useOverlayFocusNavigation(
    containerRef,
    !isPngDexOpen && !isAnySubModalOpen,
  );

  const suspendedSummary = useMemo(
    () => (suspendedRun ? getSuspendedRunSummary(suspendedRun) : null),
    [suspendedRun],
  );

  const unlockedSpeciesSet = useMemo(() => {
    const set = new Set<number>();
    for (const m of townSave.kennelRoster) {
      if (!isUntameableSpecies(m.speciesId)) {
        set.add(m.speciesId);
      }
    }
    return set;
  }, [townSave.kennelRoster]);

  const loggedCount = useMemo(
    () => getLoggedSpeciesCount(townSave),
    [townSave],
  );
  const totalSpecies = MONSTER_ROSTER.length;

  const showcasePool = useMemo<
    Array<{species: MonsterSpecies; isSquad: boolean; isUnlocked: boolean}>
  >(() => {
    const byUid = new Map(townSave.kennelRoster.map((m) => [m.uid, m]));
    const seen = new Set<number>();
    const list: Array<{
      species: MonsterSpecies;
      isSquad: boolean;
      isUnlocked: boolean;
    }> = [];

    for (const uid of townSave.activeSquadIds) {
      const mon = byUid.get(uid);
      if (mon && !seen.has(mon.speciesId)) {
        seen.add(mon.speciesId);
        list.push({
          species: getSpecies(mon.speciesId),
          isSquad: true,
          isUnlocked: true,
        });
      }
    }

    for (const m of townSave.kennelRoster) {
      if (!seen.has(m.speciesId)) {
        seen.add(m.speciesId);
        list.push({
          species: getSpecies(m.speciesId),
          isSquad: false,
          isUnlocked: true,
        });
      }
    }

    const featuredIds = !townSave.hasChosenStarter
      ? STARTER_CHOICE_IDS
      : FEATURED_ICONIC_IDS;

    for (const id of featuredIds) {
      if (!seen.has(id)) {
        seen.add(id);
        list.push({
          species: getSpecies(id),
          isSquad: false,
          isUnlocked: unlockedSpeciesSet.has(id),
        });
      }
    }

    return list;
  }, [
    townSave.hasChosenStarter,
    townSave.activeSquadIds,
    townSave.kennelRoster,
    unlockedSpeciesSet,
  ]);

  const displayedShowcase = useMemo(() => {
    if (showcasePool.length === 0) return [];
    const count = Math.min(3, showcasePool.length);
    return Array.from({length: count}, (_, i) => {
      const idx =
        (((showcaseOffset + i) % showcasePool.length) + showcasePool.length) %
        showcasePool.length;
      return showcasePool[idx];
    });
  }, [showcasePool, showcaseOffset]);

  useEffect(() => {
    ensureSpeciesSpritesLoaded(
      displayedShowcase.map((entry) => entry.species.id),
      {priority: true},
    );
  }, [displayedShowcase]);

  useEffect(() => {
    if (
      !autoRotate ||
      isPngDexOpen ||
      isAnySubModalOpen ||
      showcasePool.length <= 3
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      if (Date.now() < pauseAutoUntilRef.current) return;
      setShowcaseOffset((prev) => (prev + 1) % showcasePool.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [autoRotate, isPngDexOpen, isAnySubModalOpen, showcasePool.length]);

  const handleCycleShowcase = useCallback(
    (delta: number) => {
      if (showcasePool.length <= 3) return;
      pauseAutoUntilRef.current = Date.now() + 9000;
      setShowcaseOffset(
        (prev) =>
          (((prev + delta) % showcasePool.length) + showcasePool.length) %
          showcasePool.length,
      );
      gameAudio.playCrispClick();
    },
    [showcasePool.length],
  );

  const handleMonsterTap = useCallback(
    (slotIdx: number, sp: MonsterSpecies) => {
      pauseAutoUntilRef.current = Date.now() + 6000;
      setSlotHopCounts((prev) => {
        const next: [number, number, number] = [prev[0], prev[1], prev[2]];
        if (slotIdx >= 0 && slotIdx < 3) {
          next[slotIdx] += 1;
        }
        return next;
      });

      const vis = LINE_VISUALS[sp.lineType];
      const burstId = burstIdRef.current++;
      setSparkleBursts((prev) => [
        ...prev.slice(-5),
        {
          id: burstId,
          slotIndex: slotIdx,
          color: sp.color || vis?.color || '#22d3ee',
          accent: sp.accentColor || vis?.accentColor || '#facc15',
        },
      ]);
      window.setTimeout(() => {
        setSparkleBursts((prev) => prev.filter((b) => b.id !== burstId));
      }, 520);

      playMonsterChirp(sp);
    },
    [],
  );

  const backdropSrc = assetsManifest.title_backdrop ?? TITLE_BACKDROP_PATH;
  const compactPortrait = isPortrait && vh <= 700;
  const showcaseSpritePx = isShortLandscape
    ? Math.max(46, Math.min(64, Math.round(vh * 0.16)))
    : compactPortrait
      ? 60
      : isPortrait
        ? 72
        : 108;

  return (
    <div
      ref={containerRef}
      data-overlay-container=""
      data-playground-modal="true"
      data-testid="title-screen"
      className="fixed inset-0 h-[100dvh] w-[100dvw] z-40 overflow-hidden bg-[#060816] text-slate-100 select-none">
      <style>{`
        @keyframes pngmon-bob {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes pngmon-hop {
          0% { transform: translateY(0px) scale(1, 1); }
          25% { transform: translateY(3px) scale(1.08, 0.9); }
          55% { transform: translateY(-16px) scale(0.95, 1.08); }
          80% { transform: translateY(2px) scale(1.04, 0.96); }
          100% { transform: translateY(0px) scale(1, 1); }
        }
        @keyframes pngmon-spark-out {
          0% { opacity: 1; transform: translate(0px, 0px) scale(1); }
          100% { opacity: 0; transform: translate(var(--sx), var(--sy)) scale(0.4); }
        }
        @keyframes pngmon-pulse-ring {
          0%, 100% { opacity: 0.45; transform: scale(1); }
          50% { opacity: 0.9; transform: scale(1.05); }
        }
      `}</style>

      {/* LAYER 0: Full-Bleed 16:9 Pixel-Art Backdrop + Phosphor-Black CRT Vignette */}
      <img
        src={backdropSrc}
        alt=""
        aria-hidden="true"
        style={{imageRendering: 'auto'}}
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center z-0 scale-[1.01] opacity-75"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 34%, rgba(3, 12, 9, 0.45) 0%, rgba(3, 9, 7, 0.78) 62%, rgba(2, 6, 5, 0.94) 100%)',
        }}
      />
      <div aria-hidden="true" className="crt-scanlines z-[2]" />

      {/* LAYER 1: Ambient Particle & PCB Pulse Canvas */}
      <TitleAmbientCanvas paused={isPngDexOpen || isAnySubModalOpen} />

      {/* LAYER 2: Zero-Scroll Responsive Title Foreground (Auto-Adapts to PC, Phone Landscape & Phone Portrait) */}
      <div className="relative z-10 w-full h-full overflow-hidden flex flex-col">
        <div
          style={{
            paddingLeft: 'max(8px, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(8px, env(safe-area-inset-right, 0px))',
            paddingTop: isShortLandscape
              ? 'max(4px, env(safe-area-inset-top, 0px))'
              : 'max(8px, env(safe-area-inset-top, 0px))',
            paddingBottom: isShortLandscape
              ? 'max(4px, env(safe-area-inset-bottom, 0px))'
              : 'max(8px, env(safe-area-inset-bottom, 0px))',
          }}
          className={`w-full h-full max-w-6xl mx-auto flex flex-col justify-between min-h-0 ${
            isShortLandscape
              ? 'gap-1'
              : compactPortrait
                ? 'gap-1.5'
                : 'sm:px-6 sm:py-3 gap-2 sm:gap-3'
          }`}>
          {/* TOP: Diegetic Cyber-Mainframe Logo Crest (Hidden from top row in short landscape where it moves cleanly into left column!) */}
          {!isShortLandscape && (
            <div className="w-full flex flex-col items-center text-center shrink-0">
              <h1
                data-testid="title-heading"
                className="crt-display inline-flex flex-wrap items-center justify-center gap-x-2 sm:gap-x-3 gap-y-0.5 text-center leading-tight">
                <span
                  className={`${
                    compactPortrait ? 'text-xl' : 'text-2xl sm:text-4xl'
                  } font-bold tracking-wider leading-none text-emerald-300 drop-shadow-[0_0_16px_rgba(74,222,128,0.45)]`}>
                  PNGMon
                </span>
                <span
                  className={`px-2 sm:px-2.5 py-0.5 rounded-[2px] bg-cyan-400 text-[#030907] border border-cyan-200 ${
                    compactPortrait ? 'text-sm' : 'text-base sm:text-2xl'
                  } font-bold tracking-wider leading-none whitespace-nowrap`}>
                  Rogue Dungeon
                </span>
              </h1>

              {!compactPortrait && (
                <div className="mt-1 text-[10.5px] sm:text-xs font-bold tracking-[0.2em] text-cyan-300 uppercase">
                  // TACTICAL_GRID_DELVE :: PCB_MAINFRAME_OS
                </div>
              )}

              <p
                data-testid="title-description"
                className={`${
                  compactPortrait
                    ? 'mt-1 text-[10.5px] line-clamp-2'
                    : 'mt-1.5 text-[11px] sm:text-xs md:text-sm line-clamp-2'
                } max-w-3xl px-2.5 py-0.5 rounded-[2px] bg-[#030907]/70 leading-snug text-emerald-100/95 [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]`}>
                {GAME_DESCRIPTION}
              </p>
            </div>
          )}

          {/* CENTER: SINGLE UNIFIED FLAT CRT MAINFRAME CONSOLE (2-Col Split in Landscape & PC, Zero-Scroll Vertical in Portrait) */}
          <div
            className={`crt-frame w-full max-w-5xl mx-auto bg-[#030907]/96 border border-emerald-500/65 rounded-[2px] grid ${
              isShortLandscape
                ? 'flex-1 min-h-0 grid-cols-12 divide-x divide-emerald-500/30 overflow-hidden'
                : 'grid-cols-1 min-[640px]:grid-cols-12 divide-y min-[640px]:divide-y-0 min-[640px]:divide-x divide-emerald-500/30 my-auto'
            }`}>
            {/* LEFT: Interactive Animated 3-Monster Showcase Stage (+ Inline Logo Crest in Short Landscape!) */}
            <section
              aria-label="PNGMon Squad Showcase"
              className={`${
                isShortLandscape
                  ? 'col-span-6 sm:col-span-7 p-2 justify-between min-h-0'
                  : compactPortrait
                    ? 'p-2 gap-1'
                    : 'min-[640px]:col-span-7 p-2.5 sm:p-4 gap-2'
              } w-full flex flex-col overflow-hidden`}>
              {isShortLandscape && (
                <div className="w-full flex items-center justify-between gap-1.5 pb-1 border-b border-emerald-500/25 shrink-0">
                  <h1
                    data-testid="title-heading"
                    className="crt-display inline-flex items-center gap-1.5 leading-none min-w-0">
                    <span className="text-base sm:text-lg font-bold tracking-wider text-emerald-300 truncate">
                      PNGMon
                    </span>
                    <span className="px-1.5 py-0.5 rounded-[2px] bg-cyan-400 text-[#030907] border border-cyan-200 text-[11px] sm:text-xs font-bold tracking-wider whitespace-nowrap shrink-0">
                      Rogue Dungeon
                    </span>
                  </h1>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoRotate((v) => !v);
                        gameAudio.playCrispClick();
                      }}
                      className={`min-h-[26px] px-1.5 py-0.5 rounded-[2px] border text-[10px] font-bold transition-colors cursor-pointer ${
                        autoRotate
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                          : 'bg-[#050e0b] border-emerald-500/25 text-emerald-200/60'
                      }`}>
                      {autoRotate ? 'AUTO' : 'HOLD'}
                    </button>
                    <button
                      type="button"
                      aria-label="Cycle Showcase"
                      onClick={() => handleCycleShowcase(1)}
                      className="min-h-[26px] px-1.5 rounded-[2px] bg-[#050e0b] hover:bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-[10px] font-bold cursor-pointer">
                      NEXT▸
                    </button>
                  </div>
                </div>
              )}

              {!isShortLandscape && (
                <div className="w-full flex items-center justify-between gap-2 pb-1 border-b border-emerald-500/25 shrink-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2 h-2 bg-emerald-400 shrink-0" />
                    <span className="text-[10.5px] sm:text-xs font-bold tracking-wider text-emerald-300 uppercase truncate">
                      {displayedShowcase.some((s) => s.isSquad)
                        ? '// ACTIVE_SQUAD_LINK'
                        : !townSave.hasChosenStarter
                          ? '// STARTER_ROSTER_SCAN'
                          : '// FEATURED_ENTITIES'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoRotate((v) => !v);
                        gameAudio.playCrispClick();
                      }}
                      title={
                        autoRotate
                          ? 'Auto-Rotate Showcase: On'
                          : 'Auto-Rotate Showcase: Off'
                      }
                      className={`min-h-[28px] px-2 py-0.5 rounded-[2px] border text-[10.5px] font-bold transition-colors cursor-pointer ${
                        autoRotate
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/30'
                          : 'bg-[#050e0b] border-emerald-500/25 text-emerald-200/60 hover:text-emerald-200'
                      }`}>
                      {autoRotate ? 'AUTO' : 'HOLD'}
                    </button>
                    <button
                      type="button"
                      aria-label="Previous Showcase PNGMons"
                      title="Cycle Showcase Left"
                      onClick={() => handleCycleShowcase(-1)}
                      className="min-w-[28px] min-h-[28px] px-1.5 rounded-[2px] bg-[#050e0b] hover:bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 flex items-center justify-center transition-colors cursor-pointer">
                      <ArrowLeft size={12} />
                    </button>
                    <button
                      type="button"
                      aria-label="Cycle Showcase PNGMons"
                      title="Cycle Showcase"
                      onClick={() => handleCycleShowcase(1)}
                      className="min-h-[28px] px-2 rounded-[2px] bg-[#050e0b] hover:bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-[10.5px] font-bold flex items-center gap-1 transition-colors cursor-pointer">
                      <span className="hidden sm:inline">NEXT</span>
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true">
                        <path d="M5 3l6 5-6 5" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}

              {/* 3 Flat Divided Pedestal Columns (Dynamically Scaled, Zero Scroll) */}
              <div
                className={`w-full grid grid-cols-3 divide-x divide-emerald-500/20 ${
                  isShortLandscape ? 'flex-1 min-h-0 items-center' : 'pt-0.5'
                }`}>
                {displayedShowcase.map((entry, idx) => {
                  const sp = entry.species;
                  const vis = LINE_VISUALS[sp.lineType];
                  const hopTrigger = slotHopCounts[idx] ?? 0;
                  const activeBursts = sparkleBursts.filter(
                    (b) => b.slotIndex === idx,
                  );

                  return (
                    <button
                      key={`showcase-${idx}-${sp.id}`}
                      type="button"
                      onClick={() => handleMonsterTap(idx, sp)}
                      title={`Tap ${sp.name} to chirp!`}
                      className={`group relative hover:bg-emerald-500/12 px-1 flex flex-col items-center justify-between transition-colors cursor-pointer focus:outline-none focus-visible:bg-emerald-500/20 ${
                        isShortLandscape
                          ? 'py-1 h-full'
                          : compactPortrait
                            ? 'py-1'
                            : 'pt-1.5 pb-2'
                      }`}>
                      <div className="w-full flex items-center justify-between gap-0.5 px-0.5 tabular-nums">
                        <span
                          className={`text-[10px] sm:text-[11px] font-bold leading-tight ${
                            isUntameableSpecies(sp.id)
                              ? 'text-rose-300'
                              : entry.isSquad
                                ? 'text-emerald-300'
                                : sp.rarityCategory === 'Legend'
                                  ? 'text-amber-300'
                                  : sp.rarityCategory === 'Pseudo'
                                    ? 'text-cyan-300'
                                    : 'text-emerald-200/70'
                          }`}>
                          {isUntameableSpecies(sp.id)
                            ? 'BOSS'
                            : entry.isSquad
                              ? 'SQUAD'
                              : sp.rarityCategory === 'Legend'
                                ? 'LGND'
                                : sp.rarityCategory === 'Pseudo'
                                  ? 'PSDO'
                                  : `S${sp.stage}`}
                        </span>
                        <span className="text-[10px] sm:text-[11px] font-bold text-amber-300">
                          {sp.bst}
                        </span>
                      </div>

                      <div
                        className="relative w-full flex items-center justify-center shrink-0"
                        style={{height: showcaseSpritePx + 8}}>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-0.5 w-[78%] h-4 rounded-[100%] border"
                          style={{
                            borderColor: `${sp.color || vis?.color || '#22d3ee'}99`,
                            background: `radial-gradient(ellipse at center, ${sp.color || vis?.color || '#22d3ee'}38 0%, rgba(3,9,7,0) 75%)`,
                            animation: 'pngmon-pulse-ring 2.6s ease-in-out infinite',
                            animationDelay: `${idx * 0.4}s`,
                          }}
                        />

                        {activeBursts.map((burst) => (
                          <div
                            key={burst.id}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 flex items-center justify-center z-20">
                            {[
                              {sx: '-22px', sy: '-20px'},
                              {sx: '22px', sy: '-18px'},
                              {sx: '-26px', sy: '4px'},
                              {sx: '26px', sy: '2px'},
                              {sx: '-12px', sy: '-28px'},
                              {sx: '12px', sy: '-26px'},
                              {sx: '0px', sy: '-32px'},
                              {sx: '-16px', sy: '12px'},
                              {sx: '16px', sy: '12px'},
                            ].map((pt, pIdx) => (
                              <span
                                key={pIdx}
                                className="absolute w-1.5 h-1.5"
                                style={
                                  {
                                    backgroundColor:
                                      pIdx % 2 === 0
                                        ? burst.color
                                        : burst.accent,
                                    '--sx': pt.sx,
                                    '--sy': pt.sy,
                                    animation:
                                      'pngmon-spark-out 0.48s cubic-bezier(0.2, 0.8, 0.2, 1) forwards',
                                  } as React.CSSProperties
                                }
                              />
                            ))}
                          </div>
                        ))}

                        <div
                          className="relative z-10 flex items-center justify-center group-hover:brightness-110 transition-all"
                          style={{
                            width: showcaseSpritePx,
                            height: showcaseSpritePx,
                          }}>
                          <AnimatedMonsterSprite
                            speciesId={sp.id}
                            src={getMonsterSpriteSrc(sp.id, assetsManifest)}
                            size={showcaseSpritePx}
                            drawShadow={false}
                            hopTrigger={hopTrigger}
                            paused={isPngDexOpen || isAnySubModalOpen}
                            alt={sp.name}
                          />
                        </div>
                      </div>

                      <div className="w-full flex flex-col items-center gap-0.5 mt-0.5">
                        <div className="w-full text-[10.5px] sm:text-xs font-bold text-emerald-50 truncate text-center leading-tight">
                          {sp.name}
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-0.5">
                          {sp.types.map((t) => (
                            <span
                              key={t}
                              className={`px-1 rounded-[2px] border text-[9.5px] sm:text-[10.5px] font-bold leading-tight ${TYPE_BADGE_STYLES[t]}`}>
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {isShortLandscape ? (
                /* Short Landscape Left-Column Utility Footer (Telemetry + Reset Save cleanly docked!) */
                <div className="w-full pt-1 border-t border-emerald-500/20 flex items-center justify-between gap-1.5 shrink-0 text-[10px]">
                  <span className="text-emerald-200/75 font-bold truncate">
                    CE:{townSave.bankedCodeEchoes} · BEST:F{townSave.bestFloor ?? 0} · DEX:{loggedCount}/{totalSpecies}
                  </span>
                  {!confirmWipeStep ? (
                    <button
                      type="button"
                      data-testid="title-reset-save-button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setConfirmWipeStep(true);
                      }}
                      className="shrink-0 min-h-[26px] px-1.5 py-0.5 rounded-[2px] bg-[#050e0b] hover:bg-rose-950/80 border border-emerald-500/35 hover:border-rose-400 text-emerald-200/75 hover:text-rose-200 font-bold flex items-center gap-1 cursor-pointer">
                      <RotateCw size={10} />
                      <span>RESET</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        data-testid="title-confirm-wipe-button"
                        onClick={() => {
                          onResetSaveConfirmed();
                          setConfirmWipeStep(false);
                          setShowcaseOffset(0);
                          setWipeFeedback(true);
                          window.setTimeout(() => setWipeFeedback(false), 2400);
                        }}
                        className="min-h-[26px] px-1.5 py-0.5 rounded-[2px] bg-rose-500 text-white font-bold cursor-pointer">
                        WIPE?
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setConfirmWipeStep(false);
                        }}
                        className="min-h-[26px] px-1.5 py-0.5 rounded-[2px] bg-[#050e0b] text-emerald-100 border border-emerald-500/30 font-bold cursor-pointer">
                        NO
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                !compactPortrait && (
                  <div className="pt-1 border-t border-emerald-500/20 text-center text-[11px] text-emerald-200/65">
                    &gt; TAP ANY ENTITY ON STAGE FOR TELEMETRY CHIRP
                  </div>
                )
              )}
            </section>

            {/* RIGHT: Flat Telemetry Strip + Command Deck */}
            <section
              aria-label="Main Menu Navigation"
              className={`${
                isShortLandscape
                  ? 'col-span-6 sm:col-span-5 p-2 justify-between gap-1.5 min-h-0'
                  : compactPortrait
                    ? 'p-2.5 gap-1.5'
                    : 'min-[640px]:col-span-5 p-3 sm:p-4 gap-2'
              } w-full flex flex-col overflow-hidden`}>
              {/* Flat Telemetry Strip (Shown in Portrait & PC; moved to left footer in Short Landscape to save height!) */}
              {!isShortLandscape && (
                <div className="w-full pb-1.5 border-b border-emerald-500/25 grid grid-cols-4 divide-x divide-emerald-500/20 text-center tabular-nums shrink-0">
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-[10px] sm:text-[11px] font-bold text-emerald-200/60 uppercase">
                      CE
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-amber-300 leading-tight">
                      {townSave.bankedCodeEchoes}
                    </span>
                  </div>
                  <div className="flex flex-col items-center justify-center px-0.5">
                    <span className="text-[10px] sm:text-[11px] font-bold text-emerald-200/60 uppercase">
                      BEST
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-cyan-300 leading-tight">
                      F{townSave.bestFloor ?? 0}
                    </span>
                  </div>
                  <div
                    className="flex flex-col items-center justify-center px-0.5"
                    title="Codex Entries Logged">
                    <span className="text-[10px] sm:text-[11px] font-bold text-emerald-200/60 uppercase">
                      CODEX
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-emerald-300 leading-tight">
                      {loggedCount}/{totalSpecies}
                    </span>
                  </div>
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-[10px] sm:text-[11px] font-bold text-emerald-200/60 uppercase">
                      HUB
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-cyan-300 leading-tight flex items-center gap-0.5">
                      <span>
                        {townSave.buildings.length}/{TOTAL_TOWN_BUILDINGS}
                      </span>
                      {(townSave.activeOverclockTier ?? 0) > 0 && (
                        <span
                          title={`Overclock Spire Active: Tier ${townSave.activeOverclockTier}`}
                          className="text-amber-300 text-[10px] font-bold">
                          ⚡{townSave.activeOverclockTier}
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              )}

              {/* PROMINENT RESUME SUSPENDED DELVE HERO BUTTON */}
              {suspendedSummary && onResumeSuspendedDelve && (
                <button
                  type="button"
                  autoFocus
                  data-testid="title-resume-delve-button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    setConfirmOverwriteNewDelve(false);
                    onResumeSuspendedDelve();
                  }}
                  className={`w-full ${
                    isShortLandscape
                      ? 'min-h-[38px] py-1 px-2'
                      : compactPortrait
                        ? 'min-h-[42px] py-1.5 px-2.5'
                        : 'min-h-[50px] py-2 px-3'
                  } rounded-[2px] bg-amber-400 hover:bg-amber-300 text-[#030907] font-bold border border-amber-200 transition-colors flex flex-col items-center justify-center gap-0.5 cursor-pointer tabular-nums shrink-0`}>
                  <span className="text-[11px] sm:text-xs leading-tight truncate max-w-full">
                    ▶ RESUME F{suspendedSummary.floorNum}/
                    {suspendedSummary.targetDepth} (
                    {suspendedSummary.starterName} L
                    {suspendedSummary.starterLevel})
                  </span>
                  {!isShortLandscape && !compactPortrait && (
                    <span className="text-[10.5px] font-bold text-[#030907]/85 leading-none">
                      Party {suspendedSummary.alivePartyCount}/
                      {suspendedSummary.partyCount} · Saved{' '}
                      {formatRelativeSavedTime(suspendedSummary.savedAt)}
                    </span>
                  )}
                </button>
              )}

              {/* INLINE OVERWRITE WARNING */}
              {confirmOverwriteNewDelve && suspendedSummary && (
                <div
                  data-testid="title-overwrite-confirm-banner"
                  className="w-full bg-rose-950/90 border border-amber-400 p-2 flex flex-col gap-1.5 text-center rounded-[2px] shrink-0">
                  <p className="text-[11px] font-bold text-amber-200 leading-snug">
                    Overwrite saved Floor {suspendedSummary.floorNum}/
                    {suspendedSummary.targetDepth} delve?
                  </p>
                  <div className="w-full grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="title-confirm-overwrite-new-delve"
                      onClick={() => {
                        gameAudio.playConfirmSelect();
                        setConfirmOverwriteNewDelve(false);
                        onStartDelve(true);
                      }}
                      className="min-h-[34px] px-2 py-1 rounded-[2px] bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs transition-colors cursor-pointer">
                      OVERWRITE
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setConfirmOverwriteNewDelve(false);
                      }}
                      className="min-h-[34px] px-2 py-1 rounded-[2px] bg-[#030907] hover:bg-emerald-500/15 text-emerald-100 border border-emerald-500/40 font-bold text-xs transition-colors cursor-pointer">
                      CANCEL
                    </button>
                  </div>
                </div>
              )}

              {/* Primary Hero Command Stack: START DELVE -> TOWN HUB -> TUTORIAL */}
              <div
                className={`w-full grid grid-cols-1 ${
                  isShortLandscape
                    ? 'flex-1 min-h-0 gap-1.5'
                    : compactPortrait
                      ? 'gap-1.5'
                      : 'gap-2'
                }`}>
                <button
                  type="button"
                  autoFocus={!suspendedSummary}
                  data-testid="start-button"
                  onClick={() => {
                    if (suspendedSummary) {
                      gameAudio.playCrispClick();
                      setConfirmOverwriteNewDelve(true);
                      return;
                    }
                    gameAudio.playConfirmSelect();
                    onStartDelve();
                  }}
                  className={`w-full ${
                    isShortLandscape
                      ? 'min-h-[38px] py-1 text-xs sm:text-sm'
                      : compactPortrait
                        ? 'min-h-[42px] py-1.5 text-sm'
                        : 'min-h-[48px] py-2 text-sm sm:text-base'
                  } px-3 rounded-[2px] ${
                    suspendedSummary
                      ? 'bg-cyan-400 hover:bg-cyan-300'
                      : 'bg-emerald-400 hover:bg-emerald-300'
                  } text-[#030907] font-bold tracking-wider border border-emerald-200 transition-colors flex items-center justify-center gap-2 cursor-pointer`}>
                  <Play size={16} className="shrink-0 fill-[#030907]" />
                  <span>{suspendedSummary ? 'NEW DELVE' : 'START DELVE'}</span>
                </button>

                <button
                  type="button"
                  data-testid="town-hub-button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    onEnterTownHub();
                  }}
                  className={`w-full ${
                    isShortLandscape
                      ? 'min-h-[38px] py-1 text-xs sm:text-sm'
                      : compactPortrait
                        ? 'min-h-[42px] py-1.5 text-sm'
                        : 'min-h-[48px] py-2 text-sm sm:text-base'
                  } px-3 rounded-[2px] bg-[#050e0b] hover:bg-cyan-400 text-cyan-300 hover:text-[#030907] font-bold tracking-wider border border-cyan-400/75 transition-colors flex items-center justify-center gap-2 cursor-pointer`}>
                  <Home size={16} className="shrink-0" />
                  <span>TOWN HUB</span>
                </button>

                <button
                  type="button"
                  data-testid="title-tutorial-button"
                  title="Launch Guided Tutorial & Animated UI Showcase (Aethal-Prime Calibration)"
                  aria-label="Launch Guided Tutorial"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    onOpenTutorial();
                  }}
                  className={`group w-full ${
                    isShortLandscape
                      ? 'min-h-[38px] py-1 text-xs sm:text-sm'
                      : compactPortrait
                        ? 'min-h-[42px] py-1.5 text-sm'
                        : 'min-h-[48px] py-2 text-sm sm:text-base'
                  } px-3 rounded-[2px] bg-[#0f2a52] hover:bg-[#22d3ee] text-[#22d3ee] hover:text-[#050912] font-bold tracking-wider border border-[#eab308]/85 hover:border-[#22d3ee] shadow-[0_0_14px_rgba(34,211,238,0.22)] transition-colors flex items-center justify-center gap-2 cursor-pointer`}>
                  <Sparkles
                    size={16}
                    className="shrink-0 text-[#eab308] group-hover:text-[#050912] transition-colors"
                  />
                  <span>▶ TUTORIAL</span>
                </button>
              </div>

              {/* Flat Secondary Utility Command Row (5 evenly spaced actions) */}
              <div className="w-full grid grid-cols-5 border border-emerald-500/35 divide-x divide-emerald-500/25 rounded-[2px] shrink-0">
                <button
                  type="button"
                  data-testid="pngdex-button"
                  title={`Open Codex — PNGMon (${totalSpecies}), Relics (40) & Lore`}
                  aria-label="Open Codex"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    setIsPngDexOpen(true);
                  }}
                  className={`${
                    isShortLandscape ? 'min-h-[36px] py-0.5' : 'min-h-[42px] py-1'
                  } px-0.5 bg-[#050e0b] hover:bg-cyan-500/20 text-cyan-200 font-bold text-[10px] sm:text-[11px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer text-center`}>
                  <PixelBookIcon size={13} />
                  <span>Codex</span>
                </button>

                <button
                  type="button"
                  data-testid="title-controls-button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onOpenControls();
                  }}
                  className={`${
                    isShortLandscape ? 'min-h-[36px] py-0.5' : 'min-h-[42px] py-1'
                  } px-0.5 bg-[#050e0b] hover:bg-emerald-500/20 text-emerald-200 font-bold text-[10px] sm:text-[11px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer`}>
                  <Gamepad size={13} className="shrink-0" />
                  <span>CTRL</span>
                </button>

                <button
                  type="button"
                  data-testid="title-save-data-button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onOpenSaveData();
                  }}
                  className={`${
                    isShortLandscape ? 'min-h-[36px] py-0.5' : 'min-h-[42px] py-1'
                  } px-0.5 bg-[#050e0b] hover:bg-emerald-500/20 text-emerald-300 font-bold text-[10px] sm:text-[11px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer`}>
                  <PixelSaveIcon size={13} />
                  <span>SAVE</span>
                </button>

                <button
                  type="button"
                  data-testid="how-to-play-button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onOpenHowToPlay();
                  }}
                  className={`${
                    isShortLandscape ? 'min-h-[36px] py-0.5' : 'min-h-[42px] py-1'
                  } px-0.5 bg-[#050e0b] hover:bg-emerald-500/20 text-amber-300 font-bold text-[10px] sm:text-[11px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer`}>
                  <HelpCircle size={13} className="shrink-0" />
                  <span>GUIDE</span>
                </button>

                <button
                  type="button"
                  data-testid="title-audio-toggle"
                  title={
                    audioMuted
                      ? 'Audio Muted — Tap or press M to enable SFX & Music'
                      : bgmAutoplayBlocked
                        ? 'Tap for Music — Click anywhere or press M to start BGM'
                        : 'Music & SFX ON — Tap or press M to mute'
                  }
                  onClick={() => {
                    onToggleAudioMute();
                  }}
                  className={`${
                    isShortLandscape ? 'min-h-[36px] py-0.5' : 'min-h-[42px] py-1'
                  } px-0.5 font-bold text-[10px] sm:text-[11px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                    audioMuted
                      ? 'bg-[#050e0b] hover:bg-rose-950/60 text-rose-300'
                      : bgmAutoplayBlocked
                        ? 'bg-amber-950/70 hover:bg-amber-900/80 text-amber-200'
                        : 'bg-[#050e0b] hover:bg-emerald-500/20 text-emerald-300'
                  }`}>
                  {audioMuted || bgmAutoplayBlocked ? (
                    <VolumeX
                      size={13}
                      className={`shrink-0 ${
                        !audioMuted && bgmAutoplayBlocked
                          ? 'animate-pulse text-amber-300'
                          : ''
                      }`}
                    />
                  ) : (
                    <Volume2 size={13} className="shrink-0" />
                  )}
                  <span className="leading-none">
                    {audioMuted ? 'MUTE' : bgmAutoplayBlocked ? 'AUDIO' : 'ON'}
                  </span>
                </button>
              </div>
            </section>
          </div>

          {/* BOTTOM FOOTER: Terminal Status Stamp + 2-Step Guarded Reset Save (Portrait & Desktop) */}
          {!isShortLandscape && (
            <div className="w-full flex flex-wrap items-center justify-between gap-2 shrink-0 text-[11px]">
              <div className="hidden sm:flex items-center gap-2 text-emerald-200/75">
                <span className="text-emerald-400 font-bold">
                  [PCB-OS v1.55]
                </span>
                <span>
                  {activeInputMode === 'gamepad' && controlConfig
                    ? `D-PAD / STICK + ${formatGamepadButton(controlConfig.gamepad.uiConfirm, controlConfig.glyphStyle)} TO NAVIGATE`
                    : 'ARROWS + ENTER / GAMEPAD / TAP TO NAVIGATE'}
                </span>
              </div>

              <div className="ml-auto flex items-center gap-1.5">
                {wipeFeedback && (
                  <span className="px-2 py-0.5 bg-emerald-950/90 border border-emerald-400 text-emerald-300 font-bold">
                    SAVE RESET
                  </span>
                )}
                {!confirmWipeStep ? (
                  <button
                    type="button"
                    data-testid="title-reset-save-button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setConfirmWipeStep(true);
                    }}
                    className="min-h-[32px] px-2.5 py-0.5 rounded-[2px] bg-[#030907]/90 hover:bg-rose-950/80 border border-emerald-500/35 hover:border-rose-400 text-emerald-200/75 hover:text-rose-200 font-bold flex items-center gap-1 transition-colors cursor-pointer">
                    <RotateCw size={12} />
                    <span>[RESET SAVE]</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 bg-[#030907] border border-rose-500 rounded-[2px] p-1">
                    <button
                      type="button"
                      data-testid="title-confirm-wipe-button"
                      onClick={() => {
                        onResetSaveConfirmed();
                        setConfirmWipeStep(false);
                        setShowcaseOffset(0);
                        setWipeFeedback(true);
                        window.setTimeout(() => setWipeFeedback(false), 2400);
                      }}
                      className="min-h-[30px] px-2.5 py-0.5 rounded-[2px] bg-rose-500 hover:bg-rose-400 text-white font-bold transition-colors cursor-pointer">
                      CONFIRM WIPE?
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setConfirmWipeStep(false);
                      }}
                      className="min-h-[30px] px-2.5 py-0.5 rounded-[2px] bg-[#050e0b] hover:bg-emerald-500/15 text-emerald-100 border border-emerald-500/30 font-bold transition-colors cursor-pointer">
                      CANCEL
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* REUSABLE CODEX (151 MONSTERS + 40 RELICS) + CLOSE-UP SPRITE & LORE INSPECTOR */}
      {isPngDexOpen && (
        <PngDexModal
          townSave={townSave}
          assetsManifest={assetsManifest}
          activeInputMode={activeInputMode}
          controlConfig={controlConfig}
          extraDiscoveredRelicIds={
            suspendedRun
              ? suspendedRun.relics.map((r) => normalizeRelicCodexId(r.itemId))
              : []
          }
          onClose={() => setIsPngDexOpen(false)}
        />
      )}
    </div>
  );
}
