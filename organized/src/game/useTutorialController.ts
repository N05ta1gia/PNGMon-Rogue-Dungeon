// tslint:disable
/* eslint-disable */
/**
 * Godot-Aligned Controller: `TutorialManager`.
 * Manages the strictly optional 5-step sandboxed interactive tutorial
 * (13-Type Chart -> Live Battle Heal/Attack/Recruit -> Stats/Skills -> Cyber City Kennel -> Delve)
 * with guaranteed zero save pollution and atomic teardown.
 */
import {useCallback, useEffect, useRef, useState} from 'react';
import {getConfig} from '../../constants';
import {calculateDamage, createPartyMonster} from '../../gameData';
import {syncMonsterAnimPosition} from '../../monsterAnimations';
import {applyHeal, getMove} from '../../movesData';
import {
  computeTownBonuses,
  syncTownResidents,
  TownResident,
  TownSaveState,
} from '../../townData';
import {gameAudio, GameState} from '../../utils/helper';
import {
  clearTutorialState,
  loadTutorialState,
  markTutorialPhaseDone,
  TUTORIAL_STEPS,
  TutorialBattleBeat,
  TutorialPersistenceState,
  TutorialPhase,
  TutorialStepAction,
} from '../components/TutorialOverlay';
import {spawnAttackVfx} from './attackVfx';
import {buildInitialSim, buildTutorialCalibrationSim} from './dungeonHelpers';
import {clearMinimapCache} from './dungeonRenderer';
import {ATTACK_LUNGE_DURATION, SimState, ViewMode} from './dungeonTypes';
import {preloadMonsterImages} from './proceduralMonsterSprites';
import {loadTownSave} from './saveManager';

export interface TutorialControllerDeps {
  simRef: React.MutableRefObject<SimState>;
  viewModeRef: React.MutableRefObject<ViewMode>;
  gameStateRef: React.MutableRefObject<GameState>;
  townSaveRef: React.MutableRefObject<TownSaveState>;
  townResidentsRef: React.MutableRefObject<TownResident[]>;
  canvasDirtyRef: React.MutableRefObject<boolean>;
  isPortalModalOpenRef: React.MutableRefObject<boolean>;
  townCameraFittedRef: React.MutableRefObject<boolean>;
  townUserTransformedRef: React.MutableRefObject<boolean>;
  setViewMode: React.Dispatch<React.SetStateAction<ViewMode>>;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  setTownSave: React.Dispatch<React.SetStateAction<TownSaveState>>;
  setHasVisitedTown: React.Dispatch<React.SetStateAction<boolean>>;
  setBuilderTab: (tab: 'structures' | 'infra' | 'decor' | 'tools') => void;
  setSelectedBuildingId: (id: string | null) => void;
  setIsInspectorOpen: (v: boolean) => void;
  setIsTypeChartOpen: (v: boolean) => void;
  setIsStatsOpen: (v: boolean) => void;
  setStatsPartyIdx: (idx: number) => void;
  setIsPortalModalOpen: (v: boolean) => void;
  setConfirmPortalOverwrite: (v: boolean) => void;
  setPortalOverwritePreconfirmed: (v: boolean) => void;
  cancelTurnSequence: () => void;
  closeAllShowcaseModals: () => void;
  clearTownBuildTools: () => void;
  resetAllInputsForOverlay: () => void;
  persistActiveDelveNow: (syncReact?: boolean) => void;
  openStarterSelect: (origin: 'TITLE' | 'TOWN') => void;
  pushLog: (msg: string) => void;
  spawnBurst: (gx: number, gy: number, color: string, count?: number) => void;
  spawnFloatingText: (gx: number, gy: number, text: string, color: string) => void;
  triggerShake: (intensity: number, duration?: number) => void;
  syncHud: () => void;
  showTownToast: (msg: string) => void;
}

export function useTutorialController(deps: TutorialControllerDeps) {
  const depsRef = useRef(deps);
  depsRef.current = deps;

  const tutorialPersistRef = useRef<TutorialPersistenceState>(
    loadTutorialState(),
  );
  const [tutorialActive, setTutorialActive] = useState(false);
  const tutorialActiveRef = useRef(tutorialActive);
  tutorialActiveRef.current = tutorialActive;

  const [tutorialPhase, setTutorialPhase] = useState<TutorialPhase>('dungeon');
  const tutorialPhaseRef = useRef(tutorialPhase);
  tutorialPhaseRef.current = tutorialPhase;

  const [tutorialStepIdx, setTutorialStepIdx] = useState(0);
  const tutorialStepIdxRef = useRef(tutorialStepIdx);
  tutorialStepIdxRef.current = tutorialStepIdx;

  const [tutorialAutoTour, setTutorialAutoTour] = useState(false);
  const tutorialAutoTourRef = useRef(tutorialAutoTour);
  tutorialAutoTourRef.current = tutorialAutoTour;

  const [tutorialAutoPaused, setTutorialAutoPaused] = useState(false);
  const tutorialAutoPausedRef = useRef(tutorialAutoPaused);
  tutorialAutoPausedRef.current = tutorialAutoPaused;

  const [tutorialShowcaseModalOpen, setTutorialShowcaseModalOpen] =
    useState(false);
  const [tutorialBattleBeat, setTutorialBattleBeat] =
    useState<TutorialBattleBeat>('enemy_hit_1');
  const tutorialBattleBeatRef = useRef<TutorialBattleBeat>('enemy_hit_1');
  tutorialBattleBeatRef.current = tutorialBattleBeat;

  const [isTutorialLauncherOpen, setIsTutorialLauncherOpen] = useState(false);
  const isTutorialLauncherOpenRef = useRef(isTutorialLauncherOpen);
  isTutorialLauncherOpenRef.current = isTutorialLauncherOpen;

  const isTutorialSandboxRef = useRef(false);
  const tutorialTitlePreviewRef = useRef(false);
  const armedDungeonTutorialRef = useRef<{autoTour: boolean} | null>(null);
  const armedTownTutorialRef = useRef<{autoTour: boolean} | null>(null);

  const tutorialSnapshotRef = useRef<{
    fromView: ViewMode;
    hadRealDungeon: boolean;
    realSim: SimState | null;
    realGameState: GameState | null;
    realTownSave: TownSaveState;
  } | null>(null);

  const tutorialBattleTimersRef = useRef<number[]>([]);
  const clearTutorialBattleTimers = useCallback(() => {
    for (const tid of tutorialBattleTimersRef.current) {
      window.clearTimeout(tid);
    }
    tutorialBattleTimersRef.current = [];
  }, []);

  useEffect(() => () => clearTutorialBattleTimers(), [clearTutorialBattleTimers]);

  // Strict UI & Keyboard Lockout while Tutorial is Active
  useEffect(() => {
    if (!tutorialActive) return;
    depsRef.current.cancelTurnSequence();
    depsRef.current.resetAllInputsForOverlay();
    if (
      typeof document !== 'undefined' &&
      document.activeElement instanceof HTMLElement &&
      !document.activeElement.closest('[data-tutorial-card="true"]')
    ) {
      document.activeElement.blur();
    }

    const onTutorialCaptureKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inTutorialCard = Boolean(
        target?.closest?.('[data-tutorial-card="true"]'),
      );
      if (
        inTutorialCard &&
        (e.key === 'Enter' || e.key === ' ' || e.code === 'Space')
      ) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', onTutorialCaptureKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onTutorialCaptureKeyDown, true);
    };
  }, [tutorialActive]);

  const loadTutorialCalibrationFloor = useCallback(() => {
    const d = depsRef.current;
    clearTutorialBattleTimers();
    d.cancelTurnSequence();
    clearMinimapCache();
    d.simRef.current = buildTutorialCalibrationSim();
    preloadMonsterImages([1, 4]);
    tutorialBattleBeatRef.current = 'enemy_hit_1';
    setTutorialBattleBeat('enemy_hit_1');
    d.viewModeRef.current = 'DUNGEON';
    d.setViewMode('DUNGEON');
    d.gameStateRef.current = {
      ...d.gameStateRef.current,
      status: 'PLAYING',
      level: 1,
      score: 0,
    };
    d.setGameState((prev) => ({
      ...prev,
      status: 'PLAYING',
      level: 1,
      score: 0,
    }));
    d.canvasDirtyRef.current = true;
    d.syncHud();
  }, [clearTutorialBattleTimers]);

  const fireTutorialWildFloHit = useCallback(
    (damagePct: number, isSecondHit: boolean) => {
      const d = depsRef.current;
      const sim = d.simRef.current;
      const shizap = sim.party[0];
      const wildSquid = sim.enemies.find((e) => e.hp > 0);
      if (!shizap || !wildSquid) return;

      const tileSize = getConfig('tileSize');
      const floMove = getMove('tidal_stream');
      const dmg = Math.max(1, Math.round(shizap.maxHp * damagePct));
      shizap.hp = Math.max(1, shizap.hp - dmg);

      wildSquid.facing = 'left';
      wildSquid.lungeX = -1;
      wildSquid.lungeY = 0;
      wildSquid.lungeTimer = ATTACK_LUNGE_DURATION;

      spawnAttackVfx(
        sim.attackVfx,
        {
          type: 'FLO',
          attackerElement: 'FLO',
          archetype: 'ranged',
          move: floMove,
          fromGx: wildSquid.gx,
          fromGy: wildSquid.gy,
          toGx: sim.player.gx,
          toGy: sim.player.gy,
          chebyshevDist: 2,
          targetSize: 1,
          intensity: 1.22,
          effectivenessMult: 1,
        },
        tileSize,
      );

      sim.player.hitFlash = 0.42;
      d.triggerShake(6, 0.22);
      gameAudio.playArcadeLaser();
      d.spawnBurst(sim.player.gx, sim.player.gy, '#22d3ee', 16);
      d.spawnBurst(sim.player.gx, sim.player.gy, '#f87171', 8);
      d.spawnFloatingText(sim.player.gx, sim.player.gy, `-${dmg}`, '#f87171');
      d.pushLog(
        isSecondHit
          ? `Wild Squiddybyte-S struck again with Tidal Stream (-${dmg}) while Heal is on 1T CD!`
          : `Wild Squiddybyte-S used Tidal Stream on ShiZap (-${dmg})!`,
      );
      d.canvasDirtyRef.current = true;
      d.syncHud();
    },
    [],
  );

  const startTutorialStep2Encounter = useCallback(() => {
    if (!tutorialActiveRef.current) return;
    loadTutorialCalibrationFloor();

    const hit1Timer = window.setTimeout(() => {
      if (!tutorialActiveRef.current) return;
      fireTutorialWildFloHit(0.35, false);

      const settle1Timer = window.setTimeout(() => {
        if (!tutorialActiveRef.current) return;
        tutorialBattleBeatRef.current = 'wait_heal';
        setTutorialBattleBeat('wait_heal');
        depsRef.current.canvasDirtyRef.current = true;
        depsRef.current.syncHud();
      }, 650);
      tutorialBattleTimersRef.current.push(settle1Timer);
    }, 550);
    tutorialBattleTimersRef.current.push(hit1Timer);
  }, [loadTutorialCalibrationFloor, fireTutorialWildFloHit]);

  const executeTutorialPlayerHeal = useCallback(() => {
    if (!tutorialActiveRef.current) return;
    if (tutorialBattleBeatRef.current !== 'wait_heal') return;
    const d = depsRef.current;
    const sim = d.simRef.current;
    const shizap = sim.party[0];
    if (!shizap) return;

    clearTutorialBattleTimers();
    tutorialBattleBeatRef.current = 'player_heal';
    setTutorialBattleBeat('player_heal');

    const tileSize = getConfig('tileSize');
    const healMove = getMove('short_circuit');
    const healAmt = Math.max(1, Math.round(shizap.maxHp * 0.35));
    const gained = applyHeal(shizap, healAmt);
    if (shizap.equippedMoves[1]) {
      shizap.equippedMoves[1].cooldown = 1;
    }

    spawnAttackVfx(
      sim.attackVfx,
      {
        type: 'VOL',
        archetype: 'heal',
        move: healMove,
        fromGx: sim.player.gx,
        fromGy: sim.player.gy,
        toGx: sim.player.gx,
        toGy: sim.player.gy,
        targetSize: 1,
      },
      tileSize,
    );
    d.spawnBurst(sim.player.gx, sim.player.gy, '#34d399', 18);
    d.spawnFloatingText(
      sim.player.gx,
      sim.player.gy,
      gained > 0 ? `+${gained} HP` : 'MAX HP',
      '#34d399',
    );
    gameAudio.playPotionGulp();
    d.pushLog(
      `ShiZap used Recharge Pulse (+${gained} HP) — Heal is now on 1T CD!`,
    );
    d.canvasDirtyRef.current = true;
    d.syncHud();

    const hit2Timer = window.setTimeout(() => {
      if (!tutorialActiveRef.current) return;
      tutorialBattleBeatRef.current = 'enemy_hit_2';
      setTutorialBattleBeat('enemy_hit_2');
      fireTutorialWildFloHit(0.3, true);

      const settle2Timer = window.setTimeout(() => {
        if (!tutorialActiveRef.current) return;
        tutorialBattleBeatRef.current = 'wait_attack';
        setTutorialBattleBeat('wait_attack');
        depsRef.current.canvasDirtyRef.current = true;
        depsRef.current.syncHud();
      }, 650);
      tutorialBattleTimersRef.current.push(settle2Timer);
    }, 900);
    tutorialBattleTimersRef.current.push(hit2Timer);
  }, [clearTutorialBattleTimers, fireTutorialWildFloHit]);

  const executeTutorialPlayerAttack = useCallback(() => {
    if (!tutorialActiveRef.current) return;
    if (tutorialBattleBeatRef.current !== 'wait_attack') return;
    const d = depsRef.current;
    const sim = d.simRef.current;
    const shizap = sim.party[0];
    const wildSquid = sim.enemies.find((e) => e.hp > 0);
    if (!shizap || !wildSquid) return;

    clearTutorialBattleTimers();
    tutorialBattleBeatRef.current = 'player_attack';
    setTutorialBattleBeat('player_attack');

    if (shizap.equippedMoves[1] && shizap.equippedMoves[1].cooldown > 0) {
      shizap.equippedMoves[1].cooldown = 0;
    }

    const tileSize = getConfig('tileSize');
    const arcMove = getMove('arc_strike');
    const effAtk = Math.max(shizap.str, shizap.int);
    const calcDmg = calculateDamage(
      arcMove.base_power / 10,
      effAtk,
      wildSquid.def,
      2,
      1.25,
      false,
    );
    const dmg = Math.max(wildSquid.hp, calcDmg);

    sim.player.facing = 'right';
    sim.player.lastDir = {dx: 1, dy: 0};
    sim.player.lungeX = 1;
    sim.player.lungeY = 0;
    sim.player.lungeTimer = ATTACK_LUNGE_DURATION;

    spawnAttackVfx(
      sim.attackVfx,
      {
        type: 'VOL',
        attackerElement: 'VOL',
        archetype: 'ranged',
        move: arcMove,
        fromGx: sim.player.gx,
        fromGy: sim.player.gy,
        toGx: wildSquid.gx,
        toGy: wildSquid.gy,
        chebyshevDist: 2,
        targetSize: 1,
        isHeavy: true,
        intensity: 1.35,
        effectivenessMult: 2,
      },
      tileSize,
    );

    wildSquid.hitFlash = 0.42;
    wildSquid.hp = Math.max(1, wildSquid.hp - Math.floor(dmg * 0.72));
    d.triggerShake(8, 0.24);
    gameAudio.playArcadeLaser();
    d.spawnBurst(wildSquid.gx, wildSquid.gy, '#facc15', 18);
    d.spawnBurst(wildSquid.gx, wildSquid.gy, '#22d3ee', 10);
    d.spawnFloatingText(
      wildSquid.gx,
      wildSquid.gy,
      `-${dmg} 2× SUPER!`,
      '#facc15',
    );
    d.pushLog(
      `ShiZap's Arc Strike hit Wild Squiddybyte-S for ${dmg} (2× SUPER EFFECTIVE!)`,
    );
    d.canvasDirtyRef.current = true;
    d.syncHud();

    const targetUid = wildSquid.uid;
    const recruitTimer = window.setTimeout(() => {
      if (!tutorialActiveRef.current) return;
      const curD = depsRef.current;
      const curSim = curD.simRef.current;
      const foe = curSim.enemies.find((e) => e.uid === targetUid);
      const ex = foe?.gx ?? 7;
      const ey = foe?.gy ?? 5;
      if (foe) foe.hp = 0;
      curSim.enemies = curSim.enemies.filter((e) => e.hp > 0);
      curSim.lockedTargetId = null;

      gameAudio.playChiptuneExplosion();
      gameAudio.playLevelUpStinger();
      curD.spawnBurst(ex, ey, '#34d399', 22);
      curD.spawnBurst(ex, ey, '#22d3ee', 16);
      curD.spawnBurst(ex, ey, '#facc15', 12);
      curD.spawnFloatingText(ex, ey - 0.15, 'RECRUITED!', '#34d399');

      if (!curSim.party.some((m) => m.speciesId === 4)) {
        const allySquid = createPartyMonster(4, 2, 1, 'tut_squid_ally');
        allySquid.gx = 6;
        allySquid.gy = 5;
        allySquid.vx = 6;
        allySquid.vy = 5;
        allySquid.facing = 'right';
        allySquid.behavior = 'tactical';
        syncMonsterAnimPosition(allySquid.anim, 6, 5);
        curSim.party.push(allySquid);
        curD.spawnBurst(6, 5, '#34d399', 16);
        curD.spawnFloatingText(6, 4.65, 'SQUIDDYBYTE-S JOINED!', '#22d3ee');
      }

      curD.pushLog('RECRUITED! Wild Squiddybyte-S joined your party! (2/3)');
      tutorialBattleBeatRef.current = 'recruited';
      setTutorialBattleBeat('recruited');
      curD.canvasDirtyRef.current = true;
      curD.syncHud();

      const statsWaitTimer = window.setTimeout(() => {
        if (!tutorialActiveRef.current) return;
        tutorialBattleBeatRef.current = 'wait_stats';
        setTutorialBattleBeat('wait_stats');
      }, 1800);
      tutorialBattleTimersRef.current.push(statsWaitTimer);
    }, 420);
    tutorialBattleTimersRef.current.push(recruitTimer);
  }, [clearTutorialBattleTimers]);

  const syncViewForTutorialStep = useCallback(
    (stepIdx: number) => {
      const targetStep = TUTORIAL_STEPS[stepIdx];
      if (!targetStep) return;
      const d = depsRef.current;
      clearTutorialBattleTimers();
      tutorialPhaseRef.current = targetStep.phase;
      setTutorialPhase(targetStep.phase);
      d.closeAllShowcaseModals();
      setTutorialShowcaseModalOpen(false);

      if (targetStep.phase === 'town' && d.viewModeRef.current !== 'TOWN') {
        d.cancelTurnSequence();
        d.setHasVisitedTown(true);
        d.setBuilderTab('structures');
        d.resetAllInputsForOverlay();
        d.townCameraFittedRef.current = false;
        d.townUserTransformedRef.current = false;
        d.townResidentsRef.current = syncTownResidents(
          d.townResidentsRef.current,
          d.townSaveRef.current,
        );
        d.gameStateRef.current = {
          ...d.gameStateRef.current,
          status: 'START',
          level: 1,
          score: 0,
        };
        d.setGameState((prev) => ({
          ...prev,
          status: 'START',
          level: 1,
          score: 0,
        }));
        d.viewModeRef.current = 'TOWN';
        d.setViewMode('TOWN');
        d.canvasDirtyRef.current = true;
      } else if (targetStep.phase === 'dungeon') {
        if (
          d.viewModeRef.current !== 'DUNGEON' ||
          d.simRef.current.party[0]?.uid !== 'tut_shizap'
        ) {
          loadTutorialCalibrationFloor();
        } else {
          d.setViewMode('DUNGEON');
          d.gameStateRef.current = {
            ...d.gameStateRef.current,
            status: 'PLAYING',
          };
          d.setGameState((prev) => ({...prev, status: 'PLAYING'}));
          d.syncHud();
          d.canvasDirtyRef.current = true;
        }
      } else if (targetStep.phase === 'town') {
        d.setBuilderTab('structures');
      }
    },
    [clearTutorialBattleTimers, loadTutorialCalibrationFloor],
  );

  const stopTutorialClean = useCallback(
    (
      markDone: boolean,
      showCompletionNote: boolean,
      preservePortalModal = false,
    ) => {
      const d = depsRef.current;
      clearTutorialBattleTimers();
      d.cancelTurnSequence();

      const wasActive = tutorialActiveRef.current;
      const snap = tutorialSnapshotRef.current;
      tutorialSnapshotRef.current = null;
      isTutorialSandboxRef.current = false;

      tutorialActiveRef.current = false;
      tutorialAutoTourRef.current = false;
      tutorialAutoPausedRef.current = false;
      tutorialTitlePreviewRef.current = false;
      tutorialStepIdxRef.current = 0;
      tutorialBattleBeatRef.current = 'enemy_hit_1';
      setTutorialActive(false);
      setTutorialAutoTour(false);
      setTutorialAutoPaused(false);
      setTutorialStepIdx(0);
      setTutorialShowcaseModalOpen(false);
      setTutorialBattleBeat('enemy_hit_1');

      if (wasActive) {
        d.closeAllShowcaseModals();
        if (!preservePortalModal) {
          d.setIsPortalModalOpen(false);
        }
        d.resetAllInputsForOverlay();

        const restoredTownSave = snap?.realTownSave ?? loadTownSave();
        d.townSaveRef.current = restoredTownSave;
        d.setTownSave(restoredTownSave);

        if (
          snap?.hadRealDungeon &&
          snap.realSim &&
          snap.realGameState &&
          d.viewModeRef.current === 'DUNGEON' &&
          !preservePortalModal
        ) {
          clearMinimapCache();
          d.simRef.current = snap.realSim;
          d.gameStateRef.current = snap.realGameState;
          d.setGameState(snap.realGameState);
          d.viewModeRef.current = 'DUNGEON';
          d.setViewMode('DUNGEON');
          d.canvasDirtyRef.current = true;
          d.syncHud();
        } else {
          clearMinimapCache();
          d.simRef.current = buildInitialSim(
            1,
            restoredTownSave,
            computeTownBonuses(restoredTownSave),
          );
          d.townResidentsRef.current = syncTownResidents(
            d.townResidentsRef.current,
            restoredTownSave,
          );
          d.townCameraFittedRef.current = false;
          d.townUserTransformedRef.current = false;
          d.setHasVisitedTown(true);
          d.viewModeRef.current = 'TOWN';
          d.setViewMode('TOWN');
          d.gameStateRef.current = {
            ...d.gameStateRef.current,
            status: 'START',
            level: 1,
            score: 0,
          };
          d.setGameState((prev) => ({
            ...prev,
            status: 'START',
            level: 1,
            score: 0,
          }));
          d.setBuilderTab('structures');
          d.clearTownBuildTools();
          d.setSelectedBuildingId(null);
          d.setIsInspectorOpen(false);
          d.canvasDirtyRef.current = true;
        }
      } else if (d.viewModeRef.current === 'TOWN') {
        d.gameStateRef.current = {...d.gameStateRef.current, status: 'START'};
        d.setGameState((prev) =>
          prev.status === 'START' ? prev : {...prev, status: 'START'},
        );
        d.setBuilderTab('structures');
        d.clearTownBuildTools();
        d.setSelectedBuildingId(null);
        d.setIsInspectorOpen(false);
        d.canvasDirtyRef.current = true;
      }

      if (markDone && wasActive) {
        markTutorialPhaseDone('dungeon');
        tutorialPersistRef.current = markTutorialPhaseDone('town');
      }
      if (showCompletionNote && wasActive) {
        if (d.viewModeRef.current === 'TOWN') {
          d.showTownToast('Tutorial complete! Tap DELVE whenever you are ready.');
        } else if (d.viewModeRef.current === 'DUNGEON') {
          d.pushLog('Tutorial complete! Good luck on your delve.');
          d.syncHud();
        }
      }
    },
    [clearTutorialBattleTimers],
  );

  const startTutorial = useCallback(
    (phase: TutorialPhase, startInAutoTour = false) => {
      const d = depsRef.current;
      clearTutorialBattleTimers();
      d.cancelTurnSequence();
      d.closeAllShowcaseModals();
      setTutorialShowcaseModalOpen(false);

      if (!isTutorialSandboxRef.current) {
        const hadRealDungeon =
          d.viewModeRef.current === 'DUNGEON' &&
          d.gameStateRef.current.status === 'PLAYING' &&
          !tutorialTitlePreviewRef.current;
        if (hadRealDungeon) {
          d.persistActiveDelveNow(true);
        }
        tutorialSnapshotRef.current = {
          fromView: d.viewModeRef.current,
          hadRealDungeon,
          realSim: hadRealDungeon ? d.simRef.current : null,
          realGameState: hadRealDungeon ? {...d.gameStateRef.current} : null,
          realTownSave: d.townSaveRef.current,
        };
      }
      isTutorialSandboxRef.current = true;

      const startIdx =
        phase === 'town'
          ? Math.max(
              0,
              TUTORIAL_STEPS.findIndex((s) => s.phase === 'town'),
            )
          : 0;
      const startStep = TUTORIAL_STEPS[startIdx] ?? TUTORIAL_STEPS[0];
      tutorialPhaseRef.current = startStep.phase;
      tutorialStepIdxRef.current = startIdx;
      tutorialAutoTourRef.current = startInAutoTour;
      tutorialAutoPausedRef.current = false;
      tutorialActiveRef.current = true;
      tutorialBattleBeatRef.current = 'enemy_hit_1';

      if (startStep.phase === 'dungeon') {
        loadTutorialCalibrationFloor();
      } else {
        d.setBuilderTab('structures');
        d.townResidentsRef.current = syncTownResidents(
          d.townResidentsRef.current,
          d.townSaveRef.current,
        );
        d.townCameraFittedRef.current = false;
        d.townUserTransformedRef.current = false;
        d.viewModeRef.current = 'TOWN';
        d.setViewMode('TOWN');
        d.gameStateRef.current = {
          ...d.gameStateRef.current,
          status: 'START',
          level: 1,
          score: 0,
        };
        d.setGameState((prev) => ({
          ...prev,
          status: 'START',
          level: 1,
          score: 0,
        }));
        d.canvasDirtyRef.current = true;
      }

      setTutorialPhase(startStep.phase);
      setTutorialStepIdx(startIdx);
      setTutorialAutoTour(startInAutoTour);
      setTutorialAutoPaused(false);
      setTutorialShowcaseModalOpen(false);
      setTutorialBattleBeat('enemy_hit_1');
      setTutorialActive(true);
    },
    [clearTutorialBattleTimers, loadTutorialCalibrationFloor],
  );

  const advanceTutorialStep = useCallback(() => {
    const nextIdx = tutorialStepIdxRef.current + 1;
    if (nextIdx >= TUTORIAL_STEPS.length) {
      gameAudio.playLevelUpStinger();
      stopTutorialClean(true, true, depsRef.current.isPortalModalOpenRef.current);
      return;
    }
    tutorialStepIdxRef.current = nextIdx;
    setTutorialStepIdx(nextIdx);
    syncViewForTutorialStep(nextIdx);
  }, [stopTutorialClean, syncViewForTutorialStep]);

  const prevTutorialStep = useCallback(() => {
    const prevIdx = Math.max(0, tutorialStepIdxRef.current - 1);
    tutorialStepIdxRef.current = prevIdx;
    setTutorialStepIdx(prevIdx);
    syncViewForTutorialStep(prevIdx);
  }, [syncViewForTutorialStep]);

  const toggleTutorialAutoTour = useCallback(() => {
    tutorialAutoTourRef.current = true;
    tutorialAutoPausedRef.current = false;
    setTutorialAutoTour(true);
    setTutorialAutoPaused(false);
  }, []);

  const toggleTutorialAutoTourPause = useCallback(() => {
    const nextPaused = !tutorialAutoPausedRef.current;
    tutorialAutoPausedRef.current = nextPaused;
    setTutorialAutoPaused(nextPaused);
  }, []);

  const handleTutorialStepAction = useCallback(
    (action: TutorialStepAction) => {
      if (!tutorialActiveRef.current) return;
      const d = depsRef.current;
      if (action === 'reset_modals') {
        clearTutorialBattleTimers();
        d.closeAllShowcaseModals();
        setTutorialShowcaseModalOpen(false);
        return;
      }
      if (action === 'ensure_town_struct') {
        d.setBuilderTab('structures');
        d.clearTownBuildTools();
        return;
      }
      if (action === 'open_type_chart') {
        d.closeAllShowcaseModals();
        d.setIsTypeChartOpen(true);
        setTutorialShowcaseModalOpen(true);
        return;
      }
      if (action === 'start_step2_encounter') {
        d.closeAllShowcaseModals();
        setTutorialShowcaseModalOpen(false);
        startTutorialStep2Encounter();
        return;
      }
      if (action === 'player_click_heal') {
        executeTutorialPlayerHeal();
        return;
      }
      if (action === 'player_click_attack') {
        executeTutorialPlayerAttack();
        return;
      }
      if (action === 'replay_step2_battle') {
        d.closeAllShowcaseModals();
        setTutorialShowcaseModalOpen(false);
        startTutorialStep2Encounter();
        return;
      }
      if (action === 'open_stats') {
        d.closeAllShowcaseModals();
        d.setStatsPartyIdx(0);
        d.setIsStatsOpen(true);
        setTutorialShowcaseModalOpen(true);
        tutorialBattleBeatRef.current = 'stats_open';
        setTutorialBattleBeat('stats_open');
        return;
      }
      if (action === 'highlight_kennel') {
        d.setBuilderTab('structures');
        d.clearTownBuildTools();
        d.showTownToast(
          'Monster Kennel: Swap your ★ Run Starter & unlock extra starting party slots!',
        );
        return;
      }
      if (action === 'finish_and_delve') {
        stopTutorialClean(true, false, false);
        gameAudio.playConfirmSelect();
        if (!d.townSaveRef.current.hasChosenStarter) {
          d.openStarterSelect('TOWN');
        } else {
          d.setConfirmPortalOverwrite(false);
          d.setPortalOverwritePreconfirmed(false);
          d.setIsPortalModalOpen(true);
        }
      }
    },
    [
      clearTutorialBattleTimers,
      executeTutorialPlayerAttack,
      executeTutorialPlayerHeal,
      startTutorialStep2Encounter,
      stopTutorialClean,
    ],
  );

  const resetTutorialPersistence = useCallback(() => {
    clearTutorialState();
    tutorialPersistRef.current = {dungeonDone: false, townDone: false};
    stopTutorialClean(false, false);
  }, [stopTutorialClean]);

  return {
    tutorialActive,
    tutorialActiveRef,
    tutorialPhase,
    tutorialStepIdx,
    tutorialStepIdxRef,
    tutorialAutoTour,
    tutorialAutoPaused,
    tutorialShowcaseModalOpen,
    setTutorialShowcaseModalOpen,
    tutorialBattleBeat,
    isTutorialLauncherOpen,
    isTutorialLauncherOpenRef,
    setIsTutorialLauncherOpen,
    isTutorialSandboxRef,
    tutorialTitlePreviewRef,
    armedDungeonTutorialRef,
    armedTownTutorialRef,
    startTutorial,
    stopTutorialClean,
    advanceTutorialStep,
    prevTutorialStep,
    toggleTutorialAutoTour,
    toggleTutorialAutoTourPause,
    handleTutorialStepAction,
    resetTutorialPersistence,
  };
}
