// tslint:disable
/* eslint-disable */
import {Pause, Play, RotateCw, Sparkles, X, Zap} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {gameAudio} from '../../utils/helper';

export type TutorialPhase = 'dungeon' | 'town';

export type TutorialStepId =
  | 'type_chart'
  | 'live_battle_skills'
  | 'level_up_choices'
  | 'cyber_city_kennel'
  | 'ready_to_delve';

export type TutorialBattleBeat =
  | 'enemy_hit_1'
  | 'wait_heal'
  | 'player_heal'
  | 'enemy_hit_2'
  | 'wait_attack'
  | 'player_attack'
  | 'recruited'
  | 'wait_stats'
  | 'stats_open';

export type TutorialStepAction =
  | 'reset_modals'
  | 'open_type_chart'
  | 'start_step2_encounter'
  | 'player_click_heal'
  | 'player_click_attack'
  | 'replay_step2_battle'
  | 'open_stats'
  | 'highlight_kennel'
  | 'finish_and_delve'
  | 'ensure_town_struct';

export interface TutorialStepDef {
  id: TutorialStepId;
  stepNumber: number; // 1..5
  phase: TutorialPhase;
  title: string;
  body: string;
  keyHint: string;
  durationMs: number;
  dockPosition: 'bottom' | 'center' | 'upper';
  showLevelUpDemo?: boolean;
}

export const AUTO_TOUR_STEP_DURATION_MS = 10500;
export const STEP2_AUTO_TOUR_DURATION_MS = 18500;
export const TOTAL_TUTORIAL_STEPS = 5;

export const TUTORIAL_STEPS: readonly TutorialStepDef[] = [
  {
    id: 'type_chart',
    stepNumber: 1,
    phase: 'dungeon',
    title: '13-TYPE CHART',
    body: "Tap [TYPES] (T) anytime for the 13-Type Chart. Notice VOL deals 2× to FLO—let's use that in battle!",
    keyHint: 'TAP [TYPES] · VOL → FLO = 2× SUPER',
    durationMs: AUTO_TOUR_STEP_DURATION_MS,
    dockPosition: 'bottom',
  },
  {
    id: 'live_battle_skills',
    stepNumber: 2,
    phase: 'dungeon',
    title: 'COMBAT, HEAL (1T CD), RECRUIT & SKILLS (P)',
    body: 'Watch out! Wild Squiddybyte-S (FLO) is attacking ShiZap...',
    keyHint: '1. HIT → 2. HEAL [2] → 3. VOL ATTACK [3] → 4. STATS [P]',
    durationMs: STEP2_AUTO_TOUR_DURATION_MS,
    dockPosition: 'upper',
  },
  {
    id: 'level_up_choices',
    stepNumber: 3,
    phase: 'dungeon',
    title: 'INTERACTIVE LEVEL-UP MENU',
    body: 'Every 2 levels, pick UPGRADE SKILL (3 rarity affixes) or LEARN SKILL (draft or replace Slots 2–5). Tap both buttons below to try!',
    keyHint: 'EVERY 2 LEVELS · CLICK PREVIEW BUTTONS',
    durationMs: AUTO_TOUR_STEP_DURATION_MS,
    dockPosition: 'center',
    showLevelUpDemo: true,
  },
  {
    id: 'cyber_city_kennel',
    stepNumber: 4,
    phase: 'town',
    title: 'CYBER CITY & MONSTER KENNEL',
    body: 'Spend Code Echoes (CE) in Cyber City on permanent buildings. Monster Kennel lets you swap your Run Starter and unlock extra starting party slots.',
    keyHint: 'CYBER CITY · TAP [MONSTER KENNEL]',
    durationMs: AUTO_TOUR_STEP_DURATION_MS,
    dockPosition: 'upper',
  },
  {
    id: 'ready_to_delve',
    stepNumber: 5,
    phase: 'town',
    title: 'READY TO DELVE',
    body: 'Tap DELVE or the Dungeon Portal to start a run. Protect your ★ STARTER—at 0 HP the delve ends and you keep your earned CE.',
    keyHint: 'TAP [DELVE] OR CLICK [FINISH ✓]',
    durationMs: AUTO_TOUR_STEP_DURATION_MS,
    dockPosition: 'upper',
  },
];

export const DUNGEON_TUTORIAL_STEPS = TUTORIAL_STEPS.filter(
  (s) => s.phase === 'dungeon',
);
export const TOWN_TUTORIAL_STEPS = TUTORIAL_STEPS.filter(
  (s) => s.phase === 'town',
);

export const TUTORIAL_STORAGE_KEY = 'pngmon_md_tutorial_state_v1';

export interface TutorialPersistenceState {
  dungeonDone: boolean;
  townDone: boolean;
}

export function loadTutorialState(): TutorialPersistenceState {
  if (typeof window === 'undefined') {
    return {dungeonDone: false, townDone: false};
  }
  try {
    const raw = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (!raw) return {dungeonDone: false, townDone: false};
    const parsed = JSON.parse(raw) as Partial<TutorialPersistenceState>;
    return {
      dungeonDone: Boolean(parsed.dungeonDone),
      townDone: Boolean(parsed.townDone),
    };
  } catch {
    return {dungeonDone: false, townDone: false};
  }
}

export function saveTutorialState(state: TutorialPersistenceState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota / privacy errors
  }
}

export function markTutorialPhaseDone(
  phase: TutorialPhase,
): TutorialPersistenceState {
  const cur = loadTutorialState();
  const next: TutorialPersistenceState = {
    dungeonDone: phase === 'dungeon' ? true : cur.dungeonDone,
    townDone: phase === 'town' ? true : cur.townDone,
  };
  saveTutorialState(next);
  return next;
}

export function clearTutorialState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TUTORIAL_STORAGE_KEY);
  } catch {
    // ignore
  }
}

interface SpotlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface CursorRipple {
  id: number;
  x: number;
  y: number;
}

const SAMPLE_AFFIX_CHOICES = [
  {
    id: 'pwr',
    label: '+10% Power',
    rarity: 'COMMON',
    detail: 'Boosts base skill power (+10%)',
    badgeClass: 'bg-emerald-500/20 border-emerald-400 text-emerald-200',
    activeClass: 'bg-emerald-950/90 border-emerald-300 ring-1 ring-emerald-300',
    idleClass: 'bg-[#071422] border-emerald-500/45 hover:border-emerald-300',
  },
  {
    id: 'rng',
    label: '+1 Tile Range',
    rarity: 'UNCOMMON',
    detail: 'Extends clear-LOS range (+1 tile)',
    badgeClass: 'bg-blue-500/25 border-blue-400 text-blue-200',
    activeClass: 'bg-blue-950/90 border-blue-300 ring-1 ring-blue-300',
    idleClass: 'bg-[#071422] border-blue-500/45 hover:border-blue-300',
  },
  {
    id: 'echo',
    label: 'Echo Strike',
    rarity: 'SUPER RARE',
    detail: '18% chance for a 35% echo follow-up',
    badgeClass: 'bg-amber-500/25 border-amber-400 text-amber-200',
    activeClass: 'bg-amber-950/90 border-amber-300 ring-1 ring-amber-300',
    idleClass: 'bg-[#071422] border-amber-500/50 hover:border-amber-300',
  },
] as const;

const SAMPLE_REPLACE_SLOTS = [
  {slot: 2, name: 'Recharge Pulse', tag: 'HEAL'},
  {slot: 3, name: 'Arc Strike', tag: 'VOL'},
] as const;

function findVisibleTargetElement(targetIds: string[]): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  for (const id of targetIds) {
    const els = document.querySelectorAll<HTMLElement>(
      `[data-tutorial-id="${id}"]`,
    );
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      const r = el.getBoundingClientRect();
      if (r.width >= 6 && r.height >= 6) {
        const st = window.getComputedStyle(el);
        if (st.display !== 'none' && st.visibility !== 'hidden') {
          return el;
        }
      }
    }
  }
  return null;
}

function measureTargetRect(targetIds: string[]): SpotlightRect | null {
  const el = findVisibleTargetElement(targetIds);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return {
    left: Math.round(r.left),
    top: Math.round(r.top),
    width: Math.round(r.width),
    height: Math.round(r.height),
  };
}

function computeTargetHotspot(rect: SpotlightRect): {x: number; y: number} {
  return {
    x: Math.round(rect.left + Math.min(rect.width * 0.52, rect.width - 6)),
    y: Math.round(rect.top + Math.min(rect.height * 0.52, rect.height - 6)),
  };
}

const GLIDE_DURATION_MS = 720;
const CLICK_PRESS_MS = 180;
const RIPPLE_LIFE_MS = 520;
const STEP2_AUTO_CLICK_BEAT_MS = 3000;
const STEP2_AUTO_CLICK_STATS_MS = 2600;
const STEP2_AUTO_STATS_MIN_READ_MS = 3600;

const SPARK_OFFSETS = [
  {sx: '-16px', sy: '-14px', c: '#22d3ee'},
  {sx: '17px', sy: '-11px', c: '#eab308'},
  {sx: '-18px', sy: '8px', c: '#eab308'},
  {sx: '15px', sy: '14px', c: '#22d3ee'},
  {sx: '0px', sy: '-20px', c: '#ffffff'},
  {sx: '-6px', sy: '18px', c: '#22d3ee'},
];

export interface TutorialOverlayProps {
  active: boolean;
  stepIndex: number; // 0-based index across TUTORIAL_STEPS (0..4)
  autoTour: boolean;
  autoTourPaused: boolean;
  hasShowcaseModalOpen: boolean;
  battleBeat: TutorialBattleBeat;
  onStepAction?: (action: TutorialStepAction) => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onToggleAutoTour: () => void;
  onToggleAutoTourPause: () => void;
}

export default function TutorialOverlay({
  active,
  stepIndex,
  autoTour,
  autoTourPaused,
  hasShowcaseModalOpen,
  battleBeat,
  onStepAction,
  onPrev,
  onNext,
  onClose,
  onToggleAutoTour,
  onToggleAutoTourPause,
}: TutorialOverlayProps) {
  const clampedIdx = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, stepIndex));
  const step = TUTORIAL_STEPS[clampedIdx];
  const isFirst = clampedIdx === 0;
  const isLast = clampedIdx === TUTORIAL_STEPS.length - 1;
  const phase = step.phase;
  const stepDurationMs = step.durationMs;

  // Stabilize ALL parent callbacks & reactive flags in refs so opening modals,
  // recruiting Squiddybyte-S, or switching to Town Hub NEVER re-triggers timers!
  const onStepActionRef = useRef(onStepAction);
  onStepActionRef.current = onStepAction;
  const onNextRef = useRef(onNext);
  onNextRef.current = onNext;
  const onPrevRef = useRef(onPrev);
  onPrevRef.current = onPrev;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const autoTourRef = useRef(autoTour);
  autoTourRef.current = autoTour;
  const battleBeatRef = useRef(battleBeat);
  battleBeatRef.current = battleBeat;

  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [activeTargetIds, setActiveTargetIds] = useState<string[]>([]);
  const [activeStopInsideCard, setActiveStopInsideCard] = useState(false);

  // Interactive per-step local UI states
  const [step1Opened, setStep1Opened] = useState(false);
  const [step2ReplayCounter, setStep2ReplayCounter] = useState(0);
  const [diagramFocus, setDiagramFocus] = useState<'upgrade' | 'skill'>(
    'upgrade',
  );
  const [selectedAffixId, setSelectedAffixId] = useState<string>('echo');
  const [selectedReplaceSlot, setSelectedReplaceSlot] = useState<number>(3);
  const [step3Feedback, setStep3Feedback] = useState<string | null>(null);
  const [step4KennelInspected, setStep4KennelInspected] = useState(false);

  const [autoProgress, setAutoProgress] = useState(0);
  const [autoFinishedHold, setAutoFinishedHold] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  const [cursorPos, setCursorPos] = useState<{x: number; y: number} | null>(
    null,
  );
  const [cursorPressed, setCursorPressed] = useState(false);
  const [cursorRipples, setCursorRipples] = useState<CursorRipple[]>([]);

  const cursorPosRef = useRef<{x: number; y: number} | null>(null);
  const lastRectRef = useRef<SpotlightRect | null>(null);
  const rippleIdRef = useRef(1);
  const rippleTimersRef = useRef<number[]>([]);
  const stepActionTriggeredRef = useRef(false);
  const step3ManualInteractedRef = useRef(false);

  // Single-clock Auto-Tour elapsed timer refs (preserved cleanly across Pause/Resume)
  const elapsedMsRef = useRef(0);
  const lastClockFrameRef = useRef<number | null>(null);
  const stepAdvancedRef = useRef(false);
  const step2StatsReadElapsedRef = useRef(0);

  const glideStateRef = useRef<{
    gliding: boolean;
    fromX: number;
    fromY: number;
    startTime: number;
    duration: number;
    targetIds: string[];
    onArrive?: () => void;
  } | null>(null);
  const activeGlideRafRef = useRef<number>(0);

  const clearRippleTimers = useCallback(() => {
    for (const tid of rippleTimersRef.current) {
      window.clearTimeout(tid);
    }
    rippleTimersRef.current = [];
  }, []);

  useEffect(() => () => clearRippleTimers(), [clearRippleTimers]);

  const activeTargetKey = useMemo(
    () => activeTargetIds.join('|'),
    [activeTargetIds],
  );

  const spawnClickRippleAt = useCallback((x: number, y: number) => {
    setCursorPressed(true);
    gameAudio.playCrispClick();
    const rid = rippleIdRef.current++;
    setCursorRipples((prev) => [...prev.slice(-2), {id: rid, x, y}]);
    const pressTid = window.setTimeout(() => {
      rippleTimersRef.current = rippleTimersRef.current.filter(
        (id) => id !== pressTid,
      );
      setCursorPressed(false);
    }, CLICK_PRESS_MS);
    const rippleTid = window.setTimeout(() => {
      rippleTimersRef.current = rippleTimersRef.current.filter(
        (id) => id !== rippleTid,
      );
      setCursorRipples((prev) => prev.filter((r) => r.id !== rid));
    }, RIPPLE_LIFE_MS);
    rippleTimersRef.current.push(pressTid, rippleTid);
  }, []);

  const glideCursorToTargets = useCallback(
    (
      targetIds: string[],
      opts: {
        insideCard?: boolean;
        clickOnArrive?: boolean;
        onArrive?: () => void;
        isCancelled?: () => boolean;
      },
    ) => {
      const checkCancelled = opts.isCancelled ?? (() => false);
      if (checkCancelled()) return;
      setActiveTargetIds(targetIds);
      setActiveStopInsideCard(Boolean(opts.insideCard));

      const attemptGlide = (attempt: number) => {
        if (checkCancelled()) return;
        const rect = measureTargetRect(targetIds);
        if (!rect) {
          if (attempt < 14) {
            window.setTimeout(() => attemptGlide(attempt + 1), 65);
          } else {
            opts.onArrive?.();
          }
          return;
        }

        const dest = computeTargetHotspot(rect);
        const cur = cursorPosRef.current;
        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 720;
        const fromX = cur ? cur.x : Math.round(vw * 0.5);
        const fromY = cur ? cur.y : Math.round(vh * 0.45);

        const finish = (pt: {x: number; y: number}) => {
          if (checkCancelled()) return;
          cursorPosRef.current = pt;
          setCursorPos(pt);
          if (opts.clickOnArrive) {
            spawnClickRippleAt(pt.x, pt.y);
          }
          opts.onArrive?.();
        };

        if (Math.hypot(dest.x - fromX, dest.y - fromY) < 6) {
          finish(dest);
          return;
        }

        glideStateRef.current = {
          gliding: true,
          fromX,
          fromY,
          startTime: performance.now(),
          duration: GLIDE_DURATION_MS,
          targetIds,
          onArrive: () => {
            const latest = measureTargetRect(targetIds) ?? rect;
            finish(computeTargetHotspot(latest));
          },
        };

        const stepGlide = (now: number) => {
          if (checkCancelled()) return;
          const g = glideStateRef.current;
          if (!g || !g.gliding) return;
          const liveRect = measureTargetRect(g.targetIds);
          const goal = liveRect ? computeTargetHotspot(liveRect) : dest;
          const rawT = Math.max(
            0,
            Math.min(1, (now - g.startTime) / g.duration),
          );
          const eased = 1 - Math.pow(1 - rawT, 3);
          const x = Math.round(g.fromX + (goal.x - g.fromX) * eased);
          const y = Math.round(g.fromY + (goal.y - g.fromY) * eased);
          cursorPosRef.current = {x, y};
          setCursorPos({x, y});

          if (rawT >= 1) {
            const arriveCb = g.onArrive;
            glideStateRef.current = null;
            arriveCb?.();
            return;
          }
          activeGlideRafRef.current = requestAnimationFrame(stepGlide);
        };

        cancelAnimationFrame(activeGlideRafRef.current);
        activeGlideRafRef.current = requestAnimationFrame(stepGlide);
      };

      requestAnimationFrame(() => attemptGlide(0));
    },
    [spawnClickRippleAt],
  );

  // =========================================================================
  // EFFECT 1: Step Entry & Interactive / Auto-Tour Cursor Choreography
  // Keyed STRICTLY on [active, clampedIdx, step2ReplayCounter]
  // =========================================================================
  useEffect(() => {
    const curStep = TUTORIAL_STEPS[clampedIdx];
    elapsedMsRef.current = 0;
    step2StatsReadElapsedRef.current = 0;
    lastClockFrameRef.current = null;
    stepAdvancedRef.current = false;
    stepActionTriggeredRef.current = false;
    step3ManualInteractedRef.current = false;
    setAutoProgress(0);
    setAutoFinishedHold(false);
    setCursorPressed(false);
    setCursorRipples([]);
    setStep1Opened(false);
    setStep4KennelInspected(false);
    setStep3Feedback(null);
    glideStateRef.current = null;
    cancelAnimationFrame(activeGlideRafRef.current);

    if (!active || !curStep) {
      clearRippleTimers();
      setActiveTargetIds([]);
      setActiveStopInsideCard(false);
      setTargetRect(null);
      setCursorPos(null);
      cursorPosRef.current = null;
      lastRectRef.current = null;
      return;
    }

    // Cleanly reset modals on every step entry
    onStepActionRef.current?.('reset_modals');
    if (curStep.phase === 'town') {
      onStepActionRef.current?.('ensure_town_struct');
    }

    let cancelled = false;
    const timers: number[] = [];
    const addTimer = (ms: number, fn: () => void) => {
      const tid = window.setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(tid);
      return tid;
    };

    if (curStep.id === 'type_chart') {
      // Step 1: Cursor glides to [TYPES] (hud-types); auto-clicks at ~1.1s in AUTO mode
      setActiveTargetIds(['hud-types']);
      setActiveStopInsideCard(false);
      addTimer(320, () => {
        if (stepActionTriggeredRef.current) return;
        glideCursorToTargets(['hud-types'], {
          insideCard: false,
          clickOnArrive: autoTourRef.current,
          isCancelled: () => cancelled,
          onArrive: () => {
            if (autoTourRef.current && !stepActionTriggeredRef.current) {
              stepActionTriggeredRef.current = true;
              setStep1Opened(true);
              onStepActionRef.current?.('open_type_chart');
            }
          },
        });
      });
    } else if (curStep.id === 'live_battle_skills') {
      // Step 2: Launch classic 4-beat sandbox encounter (Get Hit #1 -> Click Heal -> Get Hit #2 -> Click VOL Attack -> Recruit -> Open Stats P)
      setActiveTargetIds([]);
      setActiveStopInsideCard(false);
      onStepActionRef.current?.('start_step2_encounter');
    } else if (curStep.id === 'level_up_choices') {
      // Step 3: Interactive 2-Step Level-Up Demo inside Tutorial Window
      setDiagramFocus('upgrade');
      setSelectedAffixId('echo');
      setSelectedReplaceSlot(3);
      setActiveTargetIds(['tutorial-levelup-upgrade']);
      setActiveStopInsideCard(true);

      addTimer(780, () => {
        if (step3ManualInteractedRef.current) return;
        glideCursorToTargets(['tutorial-levelup-upgrade'], {
          insideCard: true,
          clickOnArrive: autoTourRef.current,
          isCancelled: () => cancelled || step3ManualInteractedRef.current,
          onArrive: () => {
            if (autoTourRef.current && !step3ManualInteractedRef.current) {
              setDiagramFocus('upgrade');
              setSelectedAffixId('echo');
              setStep3Feedback('Previewing UPGRADE SKILL · 3 rolled affixes');
            }
          },
        });
      });

      addTimer(5280, () => {
        if (!autoTourRef.current || step3ManualInteractedRef.current) return;
        glideCursorToTargets(['tutorial-levelup-skill'], {
          insideCard: true,
          clickOnArrive: true,
          isCancelled: () => cancelled || step3ManualInteractedRef.current,
          onArrive: () => {
            if (!step3ManualInteractedRef.current) {
              setDiagramFocus('skill');
              setStep3Feedback(
                'Previewing LEARN SKILL · Replaced moves save in (P)',
              );
            }
          },
        });
      });
    } else if (curStep.id === 'cyber_city_kennel') {
      // Step 4: Cyber City Hub & Monster Kennel spotlight
      const kennelTargets = [
        'town-kennel',
        'town-tab-struct',
        'town-tab-structures',
      ];
      setActiveTargetIds(kennelTargets);
      setActiveStopInsideCard(false);
      addTimer(340, () => {
        if (stepActionTriggeredRef.current) return;
        glideCursorToTargets(kennelTargets, {
          insideCard: false,
          clickOnArrive: autoTourRef.current,
          isCancelled: () => cancelled,
          onArrive: () => {
            if (autoTourRef.current && !stepActionTriggeredRef.current) {
              stepActionTriggeredRef.current = true;
              setStep4KennelInspected(true);
              onStepActionRef.current?.('highlight_kennel');
            }
          },
        });
      });
    } else if (curStep.id === 'ready_to_delve') {
      // Step 5: DELVE / Dungeon Portal spotlight
      const delveTargets = ['town-delve', 'town-delve-btn'];
      setActiveTargetIds(delveTargets);
      setActiveStopInsideCard(false);
      addTimer(280, () => {
        glideCursorToTargets(delveTargets, {
          insideCard: false,
          clickOnArrive: false,
          isCancelled: () => cancelled,
        });
      });
    }

    return () => {
      cancelled = true;
      glideStateRef.current = null;
      cancelAnimationFrame(activeGlideRafRef.current);
      for (const tid of timers) {
        window.clearTimeout(tid);
      }
      setCursorPressed(false);
    };
  }, [
    active,
    clampedIdx,
    step2ReplayCounter,
    glideCursorToTargets,
    clearRippleTimers,
  ]);

  // =========================================================================
  // EFFECT 1B: Step 2 Interactive 4-Beat Spotlight, Cursor Glide & Optional AUTO Clicks
  // - wait_heal   -> spotlights Slot 2 Heal (hud-skill-2); waits for user click (or ~3.0s AUTO click)
  // - wait_attack -> spotlights Slot 3 VOL Attack (hud-skill-3); waits for user click (or ~3.0s AUTO click)
  // - wait_stats  -> spotlights [STATS] (P) (hud-stats / pill-stats); waits for user click (or ~2.6s AUTO click)
  // - active VFX beats (enemy_hit_1, player_heal, enemy_hit_2, player_attack, recruited) -> keep spotlight off so live combat is unobstructed!
  // =========================================================================
  useEffect(() => {
    if (!active || step.id !== 'live_battle_skills') return;

    let cancelled = false;
    let autoClickTid: number | null = null;

    const triggerBeatTargets = (
      targets: string[],
      autoDelayMs: number,
      action: TutorialStepAction,
    ) => {
      setActiveTargetIds(targets);
      setActiveStopInsideCard(false);
      glideCursorToTargets(targets, {
        insideCard: false,
        clickOnArrive: false,
        isCancelled: () => cancelled,
        onArrive: () => {
          if (cancelled || !autoTour || autoTourPaused) return;
          autoClickTid = window.setTimeout(() => {
            if (cancelled) return;
            const liveRect = measureTargetRect(targets);
            if (liveRect) {
              const pt = computeTargetHotspot(liveRect);
              cursorPosRef.current = pt;
              setCursorPos(pt);
              spawnClickRippleAt(pt.x, pt.y);
            } else {
              gameAudio.playConfirmSelect();
            }
            onStepActionRef.current?.(action);
          }, autoDelayMs);
        },
      });
    };

    if (battleBeat === 'wait_heal') {
      triggerBeatTargets(
        ['hud-skill-2', 'hud-action-grid'],
        STEP2_AUTO_CLICK_BEAT_MS,
        'player_click_heal',
      );
    } else if (battleBeat === 'wait_attack') {
      triggerBeatTargets(
        ['hud-skill-3', 'hud-action-grid'],
        STEP2_AUTO_CLICK_BEAT_MS,
        'player_click_attack',
      );
    } else if (battleBeat === 'wait_stats') {
      triggerBeatTargets(
        ['hud-stats', 'pill-stats'],
        STEP2_AUTO_CLICK_STATS_MS,
        'open_stats',
      );
    } else {
      // Active animation beat or stats_open: clear spotlight so dungeon animations / Stats (P) stay unobstructed
      setActiveTargetIds([]);
      setActiveStopInsideCard(false);
    }

    return () => {
      cancelled = true;
      if (autoClickTid !== null) {
        window.clearTimeout(autoClickTid);
      }
    };
  }, [
    active,
    step.id,
    battleBeat,
    autoTour,
    autoTourPaused,
    glideCursorToTargets,
    spawnClickRippleAt,
  ]);

  // =========================================================================
  // EFFECT 1C: If player toggles ▶ AUTO on mid-step during Step 1, 3, or 4,
  // smoothly fire the step's demo click if it hasn't fired yet!
  // =========================================================================
  useEffect(() => {
    if (!active || !autoTour || autoTourPaused) return;
    let cancelled = false;
    const timers: number[] = [];

    if (
      step.id === 'type_chart' &&
      !step1Opened &&
      !stepActionTriggeredRef.current
    ) {
      timers.push(
        window.setTimeout(() => {
          if (cancelled || stepActionTriggeredRef.current) return;
          glideCursorToTargets(['hud-types'], {
            insideCard: false,
            clickOnArrive: true,
            isCancelled: () => cancelled,
            onArrive: () => {
              if (!stepActionTriggeredRef.current) {
                stepActionTriggeredRef.current = true;
                setStep1Opened(true);
                onStepActionRef.current?.('open_type_chart');
              }
            },
          });
        }, 380),
      );
    } else if (
      step.id === 'level_up_choices' &&
      !step3ManualInteractedRef.current
    ) {
      timers.push(
        window.setTimeout(() => {
          if (cancelled || step3ManualInteractedRef.current) return;
          glideCursorToTargets(['tutorial-levelup-skill'], {
            insideCard: true,
            clickOnArrive: true,
            isCancelled: () => cancelled || step3ManualInteractedRef.current,
            onArrive: () => {
              if (!step3ManualInteractedRef.current) {
                setDiagramFocus('skill');
                setStep3Feedback(
                  'Previewing LEARN SKILL · Replaced moves save in (P)',
                );
              }
            },
          });
        }, 4200),
      );
    } else if (
      step.id === 'cyber_city_kennel' &&
      !step4KennelInspected &&
      !stepActionTriggeredRef.current
    ) {
      timers.push(
        window.setTimeout(() => {
          if (cancelled || stepActionTriggeredRef.current) return;
          glideCursorToTargets(['town-kennel', 'town-tab-struct'], {
            insideCard: false,
            clickOnArrive: true,
            isCancelled: () => cancelled,
            onArrive: () => {
              if (!stepActionTriggeredRef.current) {
                stepActionTriggeredRef.current = true;
                setStep4KennelInspected(true);
                onStepActionRef.current?.('highlight_kennel');
              }
            },
          });
        }, 380),
      );
    }

    return () => {
      cancelled = true;
      for (const t of timers) window.clearTimeout(t);
    };
  }, [
    active,
    autoTour,
    autoTourPaused,
    step.id,
    step1Opened,
    step4KennelInspected,
    glideCursorToTargets,
  ]);

  // =========================================================================
  // EFFECT 2: Single-Clock performance.now() Auto-Tour Progress & Advance
  // 10.5s on Steps 1, 3, 4, 5 and 14.5s on Step 2. Holds calmly on Step 5!
  // =========================================================================
  useEffect(() => {
    if (!active || !autoTour || autoTourPaused) {
      lastClockFrameRef.current = null;
      return;
    }

    let rafId = 0;
    let lastReportAt = 0;

    const tick = (now: number) => {
      if (lastClockFrameRef.current === null) {
        lastClockFrameRef.current = now;
      }
      const dt = Math.min(100, Math.max(0, now - lastClockFrameRef.current));
      lastClockFrameRef.current = now;

      const isStep2 = TUTORIAL_STEPS[clampedIdx]?.id === 'live_battle_skills';
      if (isStep2 && battleBeatRef.current === 'stats_open') {
        step2StatsReadElapsedRef.current += dt;
      }

      const maxElapsedAllowed =
        isStep2 &&
        (battleBeatRef.current !== 'stats_open' ||
          step2StatsReadElapsedRef.current < STEP2_AUTO_STATS_MIN_READ_MS)
          ? stepDurationMs * 0.96
          : stepDurationMs;

      elapsedMsRef.current = Math.min(
        maxElapsedAllowed,
        elapsedMsRef.current + dt,
      );
      const frac = elapsedMsRef.current / stepDurationMs;

      if (now - lastReportAt >= 50 || frac >= 1) {
        lastReportAt = now;
        setAutoProgress(frac);
      }

      const step2ReadyToAdvance =
        !isStep2 ||
        (battleBeatRef.current === 'stats_open' &&
          step2StatsReadElapsedRef.current >= STEP2_AUTO_STATS_MIN_READ_MS);

      if (elapsedMsRef.current >= stepDurationMs && step2ReadyToAdvance) {
        if (clampedIdx >= TUTORIAL_STEPS.length - 1) {
          setAutoProgress(1);
          setAutoFinishedHold(true);
          lastClockFrameRef.current = null;
          return;
        }
        if (!stepAdvancedRef.current) {
          stepAdvancedRef.current = true;
          elapsedMsRef.current = 0;
          step2StatsReadElapsedRef.current = 0;
          lastClockFrameRef.current = null;
          gameAudio.playCrispClick();
          onNextRef.current();
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      lastClockFrameRef.current = null;
    };
  }, [active, autoTour, autoTourPaused, clampedIdx, stepDurationMs]);

  // =========================================================================
  // EFFECT 3: Live DOM Spotlight & Calm Resting Cursor Pin Tracking
  // =========================================================================
  useEffect(() => {
    if (!active || !step || activeTargetIds.length === 0) {
      setTargetRect(null);
      lastRectRef.current = null;
      return;
    }

    let rafId = 0;
    let lastCheck = 0;
    let ro: ResizeObserver | null = null;

    const syncRect = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setViewport((prev) =>
        prev.w === vw && prev.h === vh ? prev : {w: vw, h: vh},
      );
      const suppressSpotlight = hasShowcaseModalOpen && !activeStopInsideCard;
      const measured = measureTargetRect(activeTargetIds);
      const next = suppressSpotlight ? null : measured;
      const prev = lastRectRef.current;
      const changed =
        (next === null) !== (prev === null) ||
        (next !== null &&
          prev !== null &&
          (Math.abs(next.left - prev.left) > 1 ||
            Math.abs(next.top - prev.top) > 1 ||
            Math.abs(next.width - prev.width) > 1 ||
            Math.abs(next.height - prev.height) > 1));
      if (changed) {
        lastRectRef.current = next;
        setTargetRect(next);
      }

      if (
        measured &&
        !suppressSpotlight &&
        (!glideStateRef.current || !glideStateRef.current.gliding) &&
        cursorPosRef.current !== null
      ) {
        const pin = computeTargetHotspot(measured);
        if (
          Math.abs(pin.x - cursorPosRef.current.x) > 1 ||
          Math.abs(pin.y - cursorPosRef.current.y) > 1
        ) {
          cursorPosRef.current = pin;
          setCursorPos(pin);
        }
      }
    };

    syncRect();

    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncRect);
      ro.observe(document.body);
      const el = findVisibleTargetElement(activeTargetIds);
      if (el) ro.observe(el);
    }

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (now - lastCheck >= 160) {
        lastCheck = now;
        syncRect();
      }
    };
    rafId = requestAnimationFrame(tick);

    window.addEventListener('resize', syncRect);
    window.addEventListener('orientationchange', syncRect);
    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', syncRect);
      window.removeEventListener('orientationchange', syncRect);
    };
  }, [
    active,
    step,
    activeTargetKey,
    hasShowcaseModalOpen,
    activeStopInsideCard,
  ]);

  if (!active || !step) return null;

  const isShortLandscape = viewport.w > viewport.h && viewport.h <= 520;

  // Interactive Spotlight Relay: clicking the glowing spotlight OR the in-card
  // "⚡ TRY IT" button triggers the step's exact interactive demo cleanly!
  const handleInteractiveTargetTrigger = () => {
    glideStateRef.current = null;
    cancelAnimationFrame(activeGlideRafRef.current);

    if (targetRect) {
      const pt = computeTargetHotspot(targetRect);
      cursorPosRef.current = pt;
      setCursorPos(pt);
      spawnClickRippleAt(pt.x, pt.y);
    } else {
      gameAudio.playConfirmSelect();
    }

    if (step.id === 'type_chart') {
      stepActionTriggeredRef.current = true;
      setStep1Opened(true);
      onStepActionRef.current?.('open_type_chart');
      return;
    }

    if (step.id === 'live_battle_skills') {
      if (battleBeat === 'wait_heal') {
        onStepActionRef.current?.('player_click_heal');
      } else if (battleBeat === 'wait_attack') {
        onStepActionRef.current?.('player_click_attack');
      } else if (battleBeat === 'wait_stats') {
        onStepActionRef.current?.('open_stats');
      }
      return;
    }

    if (step.id === 'cyber_city_kennel') {
      stepActionTriggeredRef.current = true;
      setStep4KennelInspected(true);
      onStepActionRef.current?.('highlight_kennel');
      return;
    }

    if (step.id === 'ready_to_delve') {
      onStepActionRef.current?.('finish_and_delve');
    }
  };

  const handleReplayStep2Battle = () => {
    gameAudio.playConfirmSelect();
    elapsedMsRef.current = 0;
    step2StatsReadElapsedRef.current = 0;
    lastClockFrameRef.current = null;
    stepAdvancedRef.current = false;
    setAutoProgress(0);
    setStep2ReplayCounter((c) => c + 1);
  };

  // Dynamic Step 2 title & copy across the classic 4-beat creature battle encounter
  const effectiveTitle =
    step.id === 'live_battle_skills'
      ? battleBeat === 'enemy_hit_1'
        ? 'INCOMING WILD ATTACK!'
        : battleBeat === 'wait_heal'
          ? 'CLICK HEAL (SLOT 2)'
          : battleBeat === 'player_heal'
            ? 'HEALING HP (1T COOLDOWN)'
            : battleBeat === 'enemy_hit_2'
              ? 'WILD COUNTERSTRIKE!'
              : battleBeat === 'wait_attack'
                ? 'COUNTER WITH VOL ATTACK (2×)'
                : battleBeat === 'player_attack'
                  ? '2× SUPER EFFECTIVE STRIKE!'
                  : battleBeat === 'recruited'
                    ? 'KO & RECRUITED! (2/3)'
                    : battleBeat === 'wait_stats'
                      ? 'OPEN PARTY & SKILLS (P)'
                      : 'PARTY, SKILLS (P) & TACTICS'
      : step.title;

  const effectiveBody =
    step.id === 'live_battle_skills'
      ? battleBeat === 'enemy_hit_1'
        ? 'Watch out! Wild Squiddybyte-S (FLO) fires its elemental attack at ShiZap...'
        : battleBeat === 'wait_heal'
          ? 'Wild Squiddybyte-S hit you! Click your glowing Slot 2 Heal button to recover HP.'
          : battleBeat === 'player_heal'
            ? 'ShiZap casts Recharge Pulse to recover HP—putting Slot 2 Heal on its 1-turn cooldown (1T CD)!'
            : battleBeat === 'enemy_hit_2'
              ? 'Wild Squiddybyte-S strikes a second time while Heal is on 1T CD...'
              : battleBeat === 'wait_attack'
                ? 'It struck again while Heal is on 1T CD! Click your glowing Slot 3 VOL Attack (2×) to counter & finish it!'
                : battleBeat === 'player_attack'
                  ? 'ShiZap unleashes VOL Arc Strike across 2 tiles for 2× SUPER EFFECTIVE damage!'
                  : battleBeat === 'recruited'
                    ? '2× SUPER EFFECTIVE KO! Wild Squiddybyte-S joined your party (2/3) right beside ShiZap!'
                    : battleBeat === 'wait_stats'
                      ? 'Squiddybyte-S joined your party! Click [STATS] (P) to view your squad, Ally Tactics, and swap equipped skills.'
                      : 'Both ShiZap and Squiddybyte-S are in your squad! Right here in Stats (P), you can set Ally Tactics and swap equipped or archived skills in Slots 2–5.'
      : step.body;

  // Dynamic responsive card docking so live combat AND showcase modals are ALWAYS clearly visible!
  let cardDockStyle: React.CSSProperties;
  if (hasShowcaseModalOpen || step.dockPosition === 'bottom') {
    cardDockStyle = {
      left: '50%',
      bottom: 'calc(8px + env(safe-area-inset-bottom, 0px))',
      transform: 'translateX(-50%)',
    };
  } else if (step.dockPosition === 'center') {
    cardDockStyle = {
      left: '50%',
      top: '50%',
      transform: 'translate(-50%, -50%)',
    };
  } else if (step.id === 'live_battle_skills' && isShortLandscape) {
    // Short phone landscape during Beat 2A: dock compactly at top-left so center duel & bottom-right VOL skill are 100% unobstructed!
    cardDockStyle = {
      left: 'max(8px, env(safe-area-inset-left, 0px))',
      top: '38px',
    };
  } else {
    // Upper-center safe zone (Step 2 Beat 2A on desktop/portrait & Cyber City Steps 4–5)
    cardDockStyle = {
      left: '50%',
      top: isShortLandscape ? '40px' : '54px',
      transform: 'translateX(-50%)',
    };
  }

  const isStep2InteractiveBeat =
    battleBeat === 'wait_heal' ||
    battleBeat === 'wait_attack' ||
    battleBeat === 'wait_stats';
  const showOuterSpotlight =
    Boolean(targetRect) &&
    !step.showLevelUpDemo &&
    !hasShowcaseModalOpen &&
    (step.id !== 'live_battle_skills' || isStep2InteractiveBeat);
  const spotlightPad = 5;
  const ringLeft = targetRect ? Math.max(2, targetRect.left - spotlightPad) : 0;
  const ringTop = targetRect ? Math.max(2, targetRect.top - spotlightPad) : 0;
  const ringWidth = targetRect
    ? Math.min(viewport.w - ringLeft - 2, targetRect.width + spotlightPad * 2)
    : 0;
  const ringHeight = targetRect
    ? Math.min(viewport.h - ringTop - 2, targetRect.height + spotlightPad * 2)
    : 0;
  const badgeAbove = targetRect ? ringTop > 34 : false;
  const badgeLeft = targetRect
    ? Math.max(
        6,
        Math.min(viewport.w - 166, Math.round(ringLeft + ringWidth / 2 - 76)),
      )
    : 0;
  const badgeTop = targetRect
    ? badgeAbove
      ? Math.max(4, ringTop - 24)
      : Math.min(viewport.h - 26, ringTop + ringHeight + 6)
    : 0;

  const spotlightCtaBadge =
    step.id === 'type_chart'
      ? 'TAP [TYPES]'
      : step.id === 'live_battle_skills'
        ? battleBeat === 'wait_heal'
          ? 'CLICK HEAL [2]'
          : battleBeat === 'wait_attack'
            ? 'CLICK VOL ATTACK [3]'
            : 'OPEN [STATS (P)]'
        : step.id === 'cyber_city_kennel'
          ? 'TAP KENNEL'
          : 'TAP TO DELVE';

  // In-card quick interactive action CTA (for both desktop & mobile convenience!)
  const inCardAction =
    step.id === 'type_chart' && !hasShowcaseModalOpen
      ? {
          label: '⚡ OPEN [TYPES]',
          testId: 'tutorial-try-action-btn',
          onClick: handleInteractiveTargetTrigger,
        }
      : step.id === 'live_battle_skills' && battleBeat === 'wait_heal'
        ? {
            label: '✚ CLICK HEAL',
            testId: 'tutorial-try-action-btn',
            onClick: handleInteractiveTargetTrigger,
          }
        : step.id === 'live_battle_skills' && battleBeat === 'wait_attack'
          ? {
              label: '⚡ CLICK ATTACK',
              testId: 'tutorial-try-action-btn',
              onClick: handleInteractiveTargetTrigger,
            }
          : step.id === 'live_battle_skills' && battleBeat === 'wait_stats'
            ? {
                label: '⚡ OPEN STATS (P)',
                testId: 'tutorial-try-action-btn',
                onClick: handleInteractiveTargetTrigger,
              }
            : step.id === 'cyber_city_kennel' && !step4KennelInspected
              ? {
                  label: '⚡ INSPECT KENNEL',
                  testId: 'tutorial-try-action-btn',
                  onClick: handleInteractiveTargetTrigger,
                }
              : null;

  const blockShieldEvent = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const stopCardBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const stepDurationLabel = `${(stepDurationMs / 1000).toFixed(1)}s`;

  return (
    <div
      data-testid="tutorial-overlay"
      className="fixed inset-0 z-[90] overflow-hidden select-none tabular-nums pointer-events-none">
      <style>{`
        @keyframes aethal-spotlight-pulse {
          0%, 100% {
            box-shadow: 0 0 0 2px rgba(34, 211, 238, 0.95), 0 0 18px rgba(34, 211, 238, 0.6);
          }
          50% {
            box-shadow: 0 0 0 3px rgba(234, 179, 8, 1), 0 0 26px rgba(234, 179, 8, 0.78);
          }
        }
        @keyframes aethal-wave-bar {
          0%, 100% { transform: scaleY(0.35); }
          50% { transform: scaleY(1); }
        }
        @keyframes aethal-cursor-ripple-outer {
          0% {
            transform: translate(-50%, -50%) scale(0.25);
            opacity: 0.98;
          }
          100% {
            transform: translate(-50%, -50%) scale(2.4);
            opacity: 0;
          }
        }
        @keyframes aethal-cursor-ripple-inner {
          0% {
            transform: translate(-50%, -50%) scale(0.2);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.65);
            opacity: 0;
          }
        }
        @keyframes aethal-cursor-spark {
          0% {
            transform: translate(0px, 0px) scale(1);
            opacity: 1;
          }
          100% {
            transform: translate(var(--sx), var(--sy)) scale(0.3);
            opacity: 0;
          }
        }
      `}</style>

      {/* FULL-SCREEN STRAY-INPUT BLOCKER SHIELD (z-[90]):
          Blocks all stray clicks/taps/wheel/contextMenu outside the ONE active
          clickable spotlight button (z-[91]) and the Tutorial Window (z-[92]). */}
      <div
        data-testid="tutorial-input-shield"
        aria-hidden="true"
        onClick={blockShieldEvent}
        onPointerDown={blockShieldEvent}
        onPointerUp={blockShieldEvent}
        onMouseDown={blockShieldEvent}
        onTouchStart={blockShieldEvent}
        onWheel={blockShieldEvent}
        onContextMenu={blockShieldEvent}
        className="fixed inset-0 z-[90] pointer-events-auto touch-none bg-[#020605]/12 cursor-default"
      />

      {/* CLICKABLE PULSING CYAN/GOLD TARGET SPOTLIGHT RELAY (z-[91]) */}
      {showOuterSpotlight && ringWidth > 0 && ringHeight > 0 && (
        <>
          <button
            type="button"
            data-testid="tutorial-spotlight-ring"
            aria-label={`Interactive Tutorial Target: ${spotlightCtaBadge}`}
            onPointerDown={(e) => {
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleInteractiveTargetTrigger();
            }}
            className="pointer-events-auto cursor-pointer fixed z-[91] rounded-[3px] border-2 border-[#22d3ee] bg-cyan-400/10 hover:bg-amber-400/15 transition-colors focus:outline-none"
            style={{
              left: `${ringLeft}px`,
              top: `${ringTop}px`,
              width: `${ringWidth}px`,
              height: `${ringHeight}px`,
              animation: 'aethal-spotlight-pulse 1.3s ease-in-out infinite',
            }}>
            <span className="pointer-events-none absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-[#eab308]" />
            <span className="pointer-events-none absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-[#eab308]" />
            <span className="pointer-events-none absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-[#eab308]" />
            <span className="pointer-events-none absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-[#eab308]" />
          </button>

          <div
            data-testid="tutorial-spotlight-badge"
            aria-hidden="true"
            className="pointer-events-none fixed z-[91] px-2 py-0.5 rounded-[2px] bg-[#050912] border border-[#eab308] text-[#eab308] text-[10px] font-bold tracking-wider whitespace-nowrap shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
            style={{
              left: `${badgeLeft}px`,
              top: `${badgeTop}px`,
            }}>
            {badgeAbove ? `▼ ${spotlightCtaBadge}` : `▲ ${spotlightCtaBadge}`}
          </div>
        </>
      )}

      {/* TUTORIAL GUIDE WINDOW (z-[92]): COMPACT, ZERO-SCROLL, INTERACTIVE */}
      <div
        role="dialog"
        aria-modal="false"
        aria-label={`Tutorial Step ${step.stepNumber} of ${TOTAL_TUTORIAL_STEPS}: ${effectiveTitle}`}
        data-tutorial-card="true"
        data-testid="tutorial-card"
        onClick={stopCardBubble}
        onPointerDown={stopCardBubble}
        onTouchStart={stopCardBubble}
        onWheel={stopCardBubble}
        style={cardDockStyle}
        className={`pointer-events-auto fixed z-[92] ${
          step.id === 'live_battle_skills' &&
          !hasShowcaseModalOpen &&
          isShortLandscape
            ? 'w-[min(54dvw,350px)]'
            : isShortLandscape
              ? 'w-[min(92dvw,440px)]'
              : 'w-[min(94dvw,468px)]'
        } max-h-[calc(100dvh-12px)] overflow-y-auto touch-auto bg-[#050912] border-2 ${
          autoTour
            ? 'border-[#e879f9] shadow-[0_0_24px_rgba(232,121,249,0.4)]'
            : 'border-[#22d3ee] shadow-[0_0_24px_rgba(34,211,238,0.4)]'
        } rounded-[2px] flex flex-col`}>
        {/* Single-Clock Progress Bar (10.5s Steps 1/3/4/5 · 14.5s Step 2) */}
        <div className="w-full h-1.5 bg-[#0f2a52] overflow-hidden shrink-0">
          <div
            data-testid="tutorial-progress-bar"
            className={`h-full transition-[width] duration-75 ${
              autoFinishedHold
                ? 'bg-emerald-400'
                : autoTour
                  ? 'bg-[#22d3ee]'
                  : 'bg-[#eab308]'
            }`}
            style={{
              width: autoTour
                ? `${Math.max(2, Math.min(100, Math.round(autoProgress * 100)))}%`
                : `${Math.round((step.stepNumber / TOTAL_TUTORIAL_STEPS) * 100)}%`,
            }}
          />
        </div>

        {/* Header Row */}
        <div className="w-full px-2.5 py-1.5 bg-[#0f2a52] border-b border-[#22d3ee]/45 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div
              aria-hidden="true"
              className="px-1.5 py-1 rounded-[2px] bg-[#050912] border border-[#22d3ee]/70 flex items-end gap-[2px] h-5 shrink-0">
              {[0, 1, 2, 3, 4].map((barIdx) => (
                <span
                  key={barIdx}
                  className="w-[2.5px] h-3 origin-bottom"
                  style={{
                    backgroundColor:
                      barIdx % 2 === 0 ? '#22d3ee' : '#e879f9',
                    animation:
                      autoTourPaused || autoFinishedHold
                        ? 'none'
                        : `aethal-wave-bar ${0.65 + (barIdx % 3) * 0.18}s ease-in-out infinite`,
                    animationDelay: `${barIdx * 0.11}s`,
                  }}
                />
              ))}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-[9.5px] font-bold tracking-wider text-[#22d3ee] truncate">
                AETHAL-PRIME // INTERACTIVE TUTORIAL
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  data-testid="tutorial-step-counter"
                  className="text-[10.5px] font-extrabold text-[#eab308]">
                  STEP {step.stepNumber} / {TOTAL_TUTORIAL_STEPS}
                </span>
                <span className="text-[9px] font-bold text-[#e879f9] uppercase">
                  {phase === 'dungeon' ? 'CALIBRATION ROOM' : 'CYBER CITY'}
                </span>
                {autoTour && (
                  <span
                    data-testid="tutorial-autotour-badge"
                    className={`px-1 rounded-[2px] border text-[8.5px] font-extrabold ${
                      autoFinishedHold
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : autoTourPaused
                          ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                          : 'bg-[#e879f9]/20 border-[#e879f9] text-[#e879f9]'
                    }`}>
                    {autoFinishedHold
                      ? 'DONE · CLICK FINISH'
                      : autoTourPaused
                        ? 'PAUSED'
                        : `AUTO · ${stepDurationLabel}`}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid="tutorial-skip-btn"
            onClick={() => {
              gameAudio.playCrispClick();
              onCloseRef.current();
            }}
            className="shrink-0 min-h-[28px] px-2 py-0.5 rounded-[2px] bg-[#050912] hover:bg-rose-950 border border-[#22d3ee]/50 hover:border-rose-400 text-slate-200 hover:text-rose-200 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer">
            <span>EXIT</span>
            <X size={11} />
          </button>
        </div>

        {/* Body */}
        <div
          className={`w-full px-3 ${
            isShortLandscape ? 'py-1.5 space-y-1.5' : 'py-2 space-y-2'
          }`}>
          <div className="flex items-center justify-between gap-2">
            <h3
              data-testid="tutorial-step-title"
              className="crt-display text-xs sm:text-sm font-bold text-[#eab308] leading-tight truncate">
              &gt; {effectiveTitle}
            </h3>

            {/* Step 2 Replay Micro-Button */}
            {step.id === 'live_battle_skills' ? (
              <button
                type="button"
                data-testid="tutorial-replay-battle-btn"
                onClick={handleReplayStep2Battle}
                className="shrink-0 px-2 py-0.5 min-h-[24px] rounded-[2px] bg-[#0f2a52] hover:bg-[#22d3ee] border border-[#22d3ee]/80 text-[#22d3ee] hover:text-[#050912] text-[9.5px] font-extrabold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap">
                <RotateCw size={10} />
                <span>↺ REPLAY</span>
              </button>
            ) : (
              <span className="shrink-0 px-1.5 py-0.5 rounded-[2px] bg-[#0a162c] border border-cyan-500/40 text-cyan-200 text-[9px] font-bold whitespace-nowrap">
                INTERACTIVE
              </span>
            )}
          </div>

          {/* Step 2 Ultra-Compact 4-Pip Encounter Indicator: 1. HIT -> 2. HEAL -> 3. ATTACK -> 4. SKILLS (P) */}
          {step.id === 'live_battle_skills' && (() => {
            const beatRank: Record<TutorialBattleBeat, number> = {
              enemy_hit_1: 0,
              wait_heal: 1,
              player_heal: 1,
              enemy_hit_2: 1,
              wait_attack: 2,
              player_attack: 2,
              recruited: 2,
              wait_stats: 3,
              stats_open: 4,
            };
            const curRank = beatRank[battleBeat];
            const pips = [
              {idx: 0, label: '1. HIT'},
              {idx: 1, label: '2. HEAL'},
              {idx: 2, label: '3. ATTACK'},
              {idx: 3, label: '4. SKILLS (P)'},
            ] as const;

            return (
              <div
                data-testid="tutorial-step2-beat-strip"
                className="w-full grid grid-cols-4 gap-1 text-[8.5px] sm:text-[9px] font-bold">
                {pips.map((pip) => {
                  const isDone = curRank > pip.idx;
                  const isActive = curRank === pip.idx;
                  return (
                    <div
                      key={pip.label}
                      data-testid={`tutorial-beat-pip-${pip.idx + 1}`}
                      data-state={
                        isDone ? 'done' : isActive ? 'active' : 'pending'
                      }
                      className={`px-1 py-0.5 rounded-[2px] border flex items-center justify-between gap-0.5 min-w-0 ${
                        isDone
                          ? 'bg-emerald-950/70 border-emerald-400/75 text-emerald-200'
                          : isActive
                            ? 'bg-amber-950/75 border-[#eab308] text-amber-200 shadow-[0_0_8px_rgba(234,179,8,0.28)]'
                            : 'bg-[#0a162c] border-slate-700/80 text-slate-400'
                      }`}>
                      <span className="truncate">{pip.label}</span>
                      <span className="shrink-0">
                        {isDone ? '✓' : isActive ? '●' : '·'}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          <p
            data-testid="tutorial-step-body"
            className={`${
              isShortLandscape
                ? 'text-[10.5px] leading-snug'
                : 'text-xs leading-snug'
            } text-slate-100/95`}>
            {effectiveBody}
          </p>

          {/* Step 3: Genuinely Clickable Mini 2-Step Level-Up Demo */}
          {step.showLevelUpDemo && (
            <div
              data-testid="tutorial-levelup-diagram"
              className="w-full rounded-[2px] border border-amber-400/55 bg-[#030907] p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[9.5px] font-bold text-amber-300">
                <span>// TRY LEVEL-UP DEMO (CLICKABLE)</span>
                <span className="text-[#22d3ee] truncate">
                  {diagramFocus === 'upgrade'
                    ? 'UPGRADE SKILL'
                    : 'LEARN SKILL'}
                </span>
              </div>

              <div className="w-full grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-tutorial-id="tutorial-levelup-upgrade"
                  data-testid="tutorial-demo-upgrade-btn"
                  data-highlighted={diagramFocus === 'upgrade' ? 'true' : 'false'}
                  onClick={() => {
                    step3ManualInteractedRef.current = true;
                    setDiagramFocus('upgrade');
                    setStep3Feedback(
                      'Tap any of the 3 rolled rarity affixes below!',
                    );
                    gameAudio.playConfirmSelect();
                  }}
                  className={`px-2 py-1.5 rounded-[2px] border-2 text-center transition-all cursor-pointer ${
                    diagramFocus === 'upgrade'
                      ? 'bg-amber-400/20 border-[#eab308] shadow-[0_0_12px_rgba(234,179,8,0.45)]'
                      : 'bg-[#0a162c] border-[#eab308]/40 hover:border-[#eab308] opacity-85'
                  }`}>
                  <div className="text-[10.5px] sm:text-[11px] font-extrabold text-[#eab308] flex items-center justify-center gap-1">
                    <Sparkles size={11} />
                    <span>UPGRADE SKILL</span>
                  </div>
                  <div className="text-[9px] text-slate-200 leading-tight mt-0.5">
                    Roll 3 rarity affixes
                  </div>
                </button>

                <button
                  type="button"
                  data-tutorial-id="tutorial-levelup-skill"
                  data-testid="tutorial-demo-learn-btn"
                  data-highlighted={diagramFocus === 'skill' ? 'true' : 'false'}
                  onClick={() => {
                    step3ManualInteractedRef.current = true;
                    setDiagramFocus('skill');
                    setStep3Feedback(
                      'Replaced skills save at base rank in Stats (P)!',
                    );
                    gameAudio.playConfirmSelect();
                  }}
                  className={`px-2 py-1.5 rounded-[2px] border-2 text-center transition-all cursor-pointer ${
                    diagramFocus === 'skill'
                      ? 'bg-cyan-400/20 border-[#22d3ee] shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                      : 'bg-[#0a162c] border-[#22d3ee]/40 hover:border-[#22d3ee] opacity-85'
                  }`}>
                  <div className="text-[10.5px] sm:text-[11px] font-extrabold text-[#22d3ee] flex items-center justify-center gap-1">
                    <Zap size={11} />
                    <span>LEARN SKILL</span>
                  </div>
                  <div className="text-[9px] text-slate-200 leading-tight mt-0.5">
                    Draft or replace S2–5
                  </div>
                </button>
              </div>

              {diagramFocus === 'upgrade' ? (
                <div
                  data-testid="tutorial-levelup-affix-preview"
                  className="w-full rounded-[2px] bg-[#0a162c] border border-amber-400/45 p-1.5 space-y-1">
                  <div className="grid grid-cols-3 gap-1">
                    {SAMPLE_AFFIX_CHOICES.map((affix) => {
                      const picked = selectedAffixId === affix.id;
                      return (
                        <button
                          key={affix.id}
                          type="button"
                          data-testid={`tutorial-demo-affix-${affix.id}`}
                          onClick={() => {
                            step3ManualInteractedRef.current = true;
                            setSelectedAffixId(affix.id);
                            setStep3Feedback(
                              `✓ ${affix.label} [${affix.rarity}] — ${affix.detail}`,
                            );
                            gameAudio.playConfirmSelect();
                          }}
                          className={`px-1.5 py-1 rounded-[2px] border text-left transition-all cursor-pointer flex flex-col gap-0.5 ${
                            picked ? affix.activeClass : affix.idleClass
                          }`}>
                          <span
                            className={`self-start px-1 rounded-[2px] border text-[7.5px] font-extrabold leading-tight ${affix.badgeClass}`}>
                            {affix.rarity}
                          </span>
                          <span className="text-[9.5px] font-bold text-white leading-tight truncate w-full">
                            {affix.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div
                  data-testid="tutorial-levelup-learn-preview"
                  className="w-full rounded-[2px] bg-[#0a162c] border border-cyan-400/50 p-1.5 space-y-1">
                  <div className="flex items-center justify-between gap-1 text-[9.5px] font-bold">
                    <span className="text-yellow-300">
                      NEW: Static Burst [VOL] · Stun + 15 PWR
                    </span>
                    <span className="text-cyan-300 text-[8.5px]">SLOTS 2–5</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {SAMPLE_REPLACE_SLOTS.map((sl) => {
                      const picked = selectedReplaceSlot === sl.slot;
                      return (
                        <button
                          key={sl.slot}
                          type="button"
                          data-testid={`tutorial-demo-replace-s${sl.slot}`}
                          onClick={() => {
                            step3ManualInteractedRef.current = true;
                            setSelectedReplaceSlot(sl.slot);
                            setStep3Feedback(
                              `✓ Slot ${sl.slot} (${sl.name}) → archived at base rank in (P)!`,
                            );
                            gameAudio.playConfirmSelect();
                          }}
                          className={`px-1.5 py-1 rounded-[2px] border text-left text-[9px] font-bold transition-all cursor-pointer flex items-center justify-between gap-1 ${
                            picked
                              ? 'bg-cyan-950/90 border-cyan-300 text-white'
                              : 'bg-[#050912] border-slate-700 hover:border-cyan-400 text-slate-300'
                          }`}>
                          <span className="truncate">
                            S{sl.slot}: {sl.name}
                          </span>
                          <span className="text-amber-300 shrink-0">
                            {picked ? 'SWAP' : sl.tag}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[9px] text-amber-200/95 font-semibold leading-tight">
                    Replaced skills save at base rank in{' '}
                    <span className="text-cyan-300 font-bold">(P)</span>.
                  </div>
                </div>
              )}

              {step3Feedback && (
                <div
                  data-testid="tutorial-demo-feedback"
                  className="text-[9.5px] font-bold text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 rounded-[2px] px-2 py-0.5 truncate">
                  {step3Feedback}
                </div>
              )}
            </div>
          )}

          {/* Step 4 Interactive Monster Kennel Info Callout */}
          {step.id === 'cyber_city_kennel' && step4KennelInspected && (
            <div
              data-testid="tutorial-kennel-callout"
              className="w-full rounded-[2px] bg-emerald-950/60 border border-emerald-400/70 px-2 py-1 text-[10px] font-bold text-emerald-200 leading-snug">
              ★ Monster Kennel: Swap your ★ Run Starter (Lv.1–3) · Unlock
              Starting Slot 2 (Lv.4) &amp; Slot 3 (Lv.5)!
            </div>
          )}

          {/* Bottom Key Hint + Optional In-Card Interactive Action Button */}
          <div className="w-full flex flex-wrap items-center justify-between gap-1.5">
            <span className="px-1.5 py-0.5 rounded-[2px] bg-[#0f2a52]/90 border border-[#22d3ee]/50 text-[#22d3ee] text-[9.5px] font-bold tracking-wide">
              {step.keyHint}
            </span>

            {inCardAction && (
              <button
                type="button"
                data-testid={inCardAction.testId}
                onClick={inCardAction.onClick}
                className="px-2 py-0.5 min-h-[26px] rounded-[2px] bg-[#eab308] hover:bg-amber-300 text-[#050912] border border-amber-200 text-[10px] font-extrabold transition-colors cursor-pointer whitespace-nowrap shadow-[0_0_10px_rgba(234,179,8,0.45)]">
                {inCardAction.label}
              </button>
            )}
          </div>
        </div>

        {/* Footer Controls: < BACK | ▶ AUTO / ⏸ PAUSE | NEXT > / FINISH ✓ */}
        <div className="w-full px-2.5 py-1.5 bg-[#071124] border-t border-[#22d3ee]/35 grid grid-cols-12 gap-1.5 shrink-0">
          <button
            type="button"
            disabled={isFirst}
            data-testid="tutorial-back-btn"
            onClick={() => {
              gameAudio.playCrispClick();
              onPrevRef.current();
            }}
            className={`col-span-3 min-h-[36px] px-2 py-1 rounded-[2px] border text-[10.5px] font-bold transition-colors ${
              isFirst
                ? 'bg-[#050912] border-slate-800 text-slate-600 cursor-not-allowed'
                : 'bg-[#050912] hover:bg-[#0f2a52] border-[#22d3ee]/55 text-[#22d3ee] cursor-pointer'
            }`}>
            &lt; BACK
          </button>

          {autoTour ? (
            <button
              type="button"
              data-testid="tutorial-pause-btn"
              onClick={() => {
                gameAudio.playCrispClick();
                onToggleAutoTourPause();
              }}
              className={`col-span-5 min-h-[36px] px-2 py-1 rounded-[2px] border text-[10.5px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                autoTourPaused
                  ? 'bg-[#eab308] hover:bg-amber-300 border-amber-200 text-[#050912]'
                  : 'bg-[#e879f9] hover:bg-fuchsia-300 border-fuchsia-200 text-[#050912]'
              }`}>
              {autoTourPaused ? (
                <>
                  <Play size={12} className="fill-[#050912]" />
                  <span>▶ AUTO</span>
                </>
              ) : (
                <>
                  <Pause size={12} />
                  <span>⏸ PAUSE</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              data-testid="tutorial-autotour-btn"
              onClick={() => {
                gameAudio.playConfirmSelect();
                onToggleAutoTour();
              }}
              className="col-span-5 min-h-[36px] px-2 py-1 rounded-[2px] bg-[#0f2a52] hover:bg-[#e879f9] border border-[#e879f9]/80 text-[#e879f9] hover:text-[#050912] text-[10.5px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap">
              <Sparkles size={12} />
              <span>▶ AUTO</span>
            </button>
          )}

          <button
            type="button"
            data-testid="tutorial-next-btn"
            onClick={() => {
              gameAudio.playConfirmSelect();
              if (isLast) {
                onCloseRef.current();
              } else {
                onNextRef.current();
              }
            }}
            className={`col-span-4 min-h-[36px] px-2 py-1 rounded-[2px] border text-[10.5px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
              isLast && autoFinishedHold
                ? 'bg-emerald-400 hover:bg-emerald-300 border-emerald-200 text-[#050912] animate-pulse'
                : 'bg-[#22d3ee] hover:bg-cyan-300 border-cyan-200 text-[#050912]'
            }`}>
            {isLast ? 'FINISH ✓' : 'NEXT >'}
          </button>
        </div>
      </div>

      {/* ANIMATED VIRTUAL CYBER POINTER CURSOR + CLICK RIPPLES (z-[95]/z-[96], pointer-events-none) */}
      {cursorRipples.map((r) => (
        <div
          key={r.id}
          data-testid="tutorial-cursor-ripple"
          aria-hidden="true"
          className="pointer-events-none fixed z-[95]"
          style={{left: `${r.x}px`, top: `${r.y}px`}}>
          <span
            className="absolute w-7 h-7 rounded-full border-2 border-[#22d3ee]"
            style={{
              boxShadow: '0 0 12px rgba(34, 211, 238, 0.85)',
              animation:
                'aethal-cursor-ripple-outer 0.46s cubic-bezier(0.18, 0.82, 0.25, 1) forwards',
            }}
          />
          <span
            className="absolute w-5 h-5 rounded-full border-2 border-[#eab308]"
            style={{
              boxShadow: '0 0 8px rgba(234, 179, 8, 0.9)',
              animation:
                'aethal-cursor-ripple-inner 0.36s cubic-bezier(0.18, 0.82, 0.25, 1) forwards',
            }}
          />
          {SPARK_OFFSETS.map((sp, sIdx) => (
            <span
              key={sIdx}
              className="absolute -ml-[2px] -mt-[2px] w-[4px] h-[4px]"
              style={
                {
                  backgroundColor: sp.c,
                  '--sx': sp.sx,
                  '--sy': sp.sy,
                  animation:
                    'aethal-cursor-spark 0.42s cubic-bezier(0.2, 0.85, 0.25, 1) forwards',
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      ))}

      {cursorPos && (
        <div
          data-testid="tutorial-virtual-cursor"
          data-pressed={cursorPressed ? 'true' : 'false'}
          aria-hidden="true"
          className="pointer-events-none fixed z-[96] will-change-transform"
          style={{
            left: `${cursorPos.x}px`,
            top: `${cursorPos.y}px`,
            transform: cursorPressed
              ? 'translate(-2px, -1px) translate(1.5px, 2.5px) scale(0.84)'
              : 'translate(-2px, -1px) scale(1)',
            transformOrigin: '2px 1px',
            transition: 'transform 110ms cubic-bezier(0.2, 0.8, 0.2, 1)',
            filter:
              'drop-shadow(0 0 6px rgba(34, 211, 238, 0.9)) drop-shadow(0 2px 4px rgba(0, 0, 0, 0.95))',
          }}>
          <svg
            width="28"
            height="32"
            viewBox="0 0 28 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg">
            <path
              d="M2 1L2 25L8.5 19.2L12.8 28.5L17.4 26.3L13.1 17.2L22 16.5L2 1Z"
              fill="#050912"
              stroke="#050912"
              strokeWidth="2.8"
              strokeLinejoin="miter"
            />
            <path
              d="M3.4 3.4L3.4 22.3L8.8 17.4L13.3 26.8L15.9 25.5L11.4 16.1L19.2 15.5L3.4 3.4Z"
              fill="#22d3ee"
            />
            <path
              d="M4.8 6.1L4.8 19.4L9 15.6L13.6 24.8L14.6 24.3L10.1 15L16.3 14.5L4.8 6.1Z"
              fill="#FFFFFF"
            />
            <rect
              x="1"
              y="0.5"
              width="3.2"
              height="3.2"
              fill={cursorPressed ? '#22d3ee' : '#eab308'}
            />
          </svg>
        </div>
      )}
    </div>
  );
}
