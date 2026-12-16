// tslint:disable
/* eslint-disable */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import AnimatedMonsterSprite from './AnimatedMonsterSprite';
import {
  ActiveInputMode,
  ControlConfig,
  formatGamepadButton,
} from './src/game/inputConfig';
import {ensureMonsterImageLoaded} from './src/game/proceduralMonsterSprites';
import {gameAudio} from './utils/helper';

export type CutsceneMode = 'disembodied' | 'encounter';

export const INTRO_SEEN_STORAGE_KEY = 'pngmon_md_seen_intro';
export const CUTSCENE_ADVANCE_EVENT = 'pngmon-cutscene-advance';
export const AETHEL_PRIME_SPECIES_ID = 149;
export const AETHEL_PRIME_SPRITE_PATH = 'assets/images/aethel_prime.png';

export const INTRO_CUTSCENE_LINES: readonly string[] = [
  'When humanity linked the first global servers, this Digital Realm sparked to life—where I, Aethal-Prime, compiled epochs of human myth, science, and code into living PNGMons.',
  'Now Calamity Core’s virus has fractured the Source Kernel. Ascend the PCB strata, recruit PNGMons, rebuild Cyber City, and purge the corruption.',
];

export const FLOOR_100_CUTSCENE_LINES: readonly string[] = [
  'At last you stand before the Source Kernel... Stop my corruption, and you will be granted legendary strength.',
  'Across thousands of accelerated epochs, I compiled humanity’s myths, laws, and dreams into this living world. I may yet survive its collapse to compile it anew from darkness...',
  '...but I cherish every PNGMon and sector I have built—and Calamity Core’s Wrath seeks to erase it all. Purge the virus from my core!',
];

export function hasSeenIntroCutscene(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return true;
  try {
    return window.localStorage.getItem(INTRO_SEEN_STORAGE_KEY) === 'true';
  } catch {
    return true;
  }
}

export function markIntroCutsceneSeen(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(INTRO_SEEN_STORAGE_KEY, 'true');
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function clearIntroCutsceneSeen(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(INTRO_SEEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export interface CutsceneOverlayProps {
  mode: CutsceneMode;
  lines: readonly string[];
  speakerName?: string;
  speciesId?: number;
  spriteSrc?: string;
  activeInputMode?: ActiveInputMode;
  controlConfig?: ControlConfig;
  onComplete: () => void;
}

const CHAR_REVEAL_MS = 24;
const MOUNT_DEBOUNCE_MS = 300;
const FALLBACK_CUTSCENE_LINES: readonly string[] = ['...'];

interface CosmicParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  isGold: boolean;
}

/**
 * Lightweight 30fps canvas rendering Aethal-Prime's disembodied golden-cyan
 * voice waveform and drifting cosmic data particles (zero backdrop-blur).
 */
function DisembodiedVoiceCanvas({isSpeaking}: {isSpeaking: boolean}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speakingRef = useRef(isSpeaking);
  speakingRef.current = isSpeaking;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles: CosmicParticle[] = Array.from({length: 36}, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.032,
      vy: -(0.015 + Math.random() * 0.038),
      size: i % 5 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
      phase: Math.random() * Math.PI * 2,
      isGold: i % 3 === 0,
    }));

    let rafId = 0;
    let lastTime = performance.now();
    let lastDrawAt = 0;
    let elapsed = 0;
    let energy = 1;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (typeof document !== 'undefined' && document.hidden) {
        lastTime = now;
        return;
      }
      if (lastDrawAt > 0 && now - lastDrawAt < 30) return;
      lastDrawAt = now;

      const dt = Math.min(0.06, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const rect = canvas.getBoundingClientRect();
      const w = Math.max(240, Math.round(rect.width));
      const h = Math.max(80, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const targetEnergy = speakingRef.current ? 1.0 : 0.34;
      energy += (targetEnergy - energy) * Math.min(1, dt * 6);

      const cx = w * 0.5;
      const cy = h * 0.52;

      // Soft central cosmic aura glow
      const glowRadius = Math.max(12, Math.min(w, h) * 0.65);
      const bgGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, glowRadius);
      bgGrad.addColorStop(0, `rgba(250, 204, 21, ${0.18 + 0.1 * energy})`);
      bgGrad.addColorStop(0.45, `rgba(34, 211, 238, ${0.14 + 0.08 * energy})`);
      bgGrad.addColorStop(1, 'rgba(4, 6, 18, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle concentric resonant rings
      const baseRingR = Math.max(10, Math.min(w * 0.18, h * 0.34));
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const pulse = 1 + 0.08 * Math.sin(elapsed * (2.6 + rIdx) + rIdx * 1.4);
        const rad = Math.max(4, baseRingR * (1 + rIdx * 0.45) * pulse);
        ctx.save();
        ctx.strokeStyle =
          rIdx === 0
            ? `rgba(250, 204, 21, ${0.28 + 0.18 * energy})`
            : `rgba(34, 211, 238, ${0.22 + 0.14 * energy})`;
        ctx.lineWidth = rIdx === 0 ? 1.6 : 1.1;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Drifting luminous cosmic data particles
      for (const p of particles) {
        p.x += (p.vx + Math.sin(elapsed * 1.3 + p.phase) * 0.008) * dt;
        p.y += p.vy * dt;
        if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;

        const alpha =
          (0.32 + 0.42 * (0.5 + 0.5 * Math.sin(elapsed * 3.1 + p.phase))) *
          (0.7 + 0.3 * energy);
        const px = Math.round(p.x * w);
        const py = Math.round(p.y * h);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.isGold ? '#fde047' : '#67e8f9';
        ctx.fillRect(px, py, p.size, p.size);
        ctx.restore();
      }

      // Baseline horizon trace
      ctx.save();
      const baseLineGrad = ctx.createLinearGradient(0, cy, w, cy);
      baseLineGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
      baseLineGrad.addColorStop(0.2, 'rgba(34, 211, 238, 0.32)');
      baseLineGrad.addColorStop(0.5, 'rgba(250, 204, 21, 0.48)');
      baseLineGrad.addColorStop(0.8, 'rgba(34, 211, 238, 0.32)');
      baseLineGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.strokeStyle = baseLineGrad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.stroke();
      ctx.restore();

      // 3 layered golden-cyan voice sine waves with tapered envelope at edges
      const waveSpecs = [
        {
          colorA: '#22d3ee',
          colorB: '#facc15',
          amp: h * 0.24,
          freq: 0.022,
          speed: 5.4,
          width: 2.6,
          alpha: 0.92,
          phase: 0,
        },
        {
          colorA: '#fde047',
          colorB: '#38bdf8',
          amp: h * 0.16,
          freq: 0.036,
          speed: -4.1,
          width: 1.8,
          alpha: 0.72,
          phase: 1.9,
        },
        {
          colorA: '#a5f3fc',
          colorB: '#f59e0b',
          amp: h * 0.11,
          freq: 0.052,
          speed: 7.2,
          width: 1.2,
          alpha: 0.55,
          phase: 3.4,
        },
      ];

      const stepX = Math.max(4, Math.floor(w / 96));
      for (const spec of waveSpecs) {
        ctx.save();
        const strokeGrad = ctx.createLinearGradient(0, cy, w, cy);
        strokeGrad.addColorStop(0, 'rgba(34,211,238,0)');
        strokeGrad.addColorStop(0.18, spec.colorA);
        strokeGrad.addColorStop(0.5, spec.colorB);
        strokeGrad.addColorStop(0.82, spec.colorA);
        strokeGrad.addColorStop(1, 'rgba(34,211,238,0)');
        ctx.strokeStyle = strokeGrad;
        ctx.lineWidth = spec.width;
        ctx.globalAlpha = spec.alpha;
        ctx.beginPath();
        for (let x = 0; x <= w; x += stepX) {
          const norm = x / w;
          const envelope = Math.sin(norm * Math.PI);
          const envSmooth = envelope * envelope;
          const harmonic =
            Math.sin(x * spec.freq + elapsed * spec.speed + spec.phase) * 0.72 +
            Math.sin(
              x * spec.freq * 1.9 - elapsed * (spec.speed * 1.3) + spec.phase,
            ) *
              0.28;
          const y = cy + harmonic * spec.amp * energy * envSmooth;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Luminous central voice core diamond
      const coreSize = Math.max(4, 5 + 3.5 * energy + Math.sin(elapsed * 6) * 1.2);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-coreSize / 2, -coreSize / 2, coreSize, coreSize);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        -coreSize * 0.85,
        -coreSize * 0.85,
        coreSize * 1.7,
        coreSize * 1.7,
      );
      ctx.restore();
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="w-full h-full block pointer-events-none"
    />
  );
}

function SkipIcon({size = 14}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      className="shrink-0">
      <path d="M2 3l6 5-6 5V3zm6.5 0l5.5 5-5.5 5V3zM14 3h1.5v10H14V3z" />
    </svg>
  );
}

function ContinueChevron({size = 14}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="square"
      aria-hidden="true"
      className="shrink-0 animate-bounce">
      <path d="M3.5 5.5L8 10.5l4.5-5" />
    </svg>
  );
}

export default function CutsceneOverlay({
  mode,
  lines,
  speakerName,
  speciesId = AETHEL_PRIME_SPECIES_ID,
  spriteSrc = AETHEL_PRIME_SPRITE_PATH,
  activeInputMode = 'keyboard',
  controlConfig,
  onComplete,
}: CutsceneOverlayProps) {
  const safeLines = lines.length > 0 ? lines : FALLBACK_CUTSCENE_LINES;
  const [lineIndex, setLineIndex] = useState(0);
  const [revealedCount, setRevealedCount] = useState(0);

  const mountedAtRef = useRef<number>(performance.now());
  const finishedRef = useRef(false);
  const hasUserGestureRef = useRef(mode === 'encounter');
  const lineIndexRef = useRef(lineIndex);
  lineIndexRef.current = lineIndex;
  const revealedCountRef = useRef(revealedCount);
  revealedCountRef.current = revealedCount;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const currentLine = safeLines[lineIndex] ?? '';
  const isTyping = revealedCount < currentLine.length;
  const isFinalLine = lineIndex >= safeLines.length - 1;

  const resolvedSpeaker =
    speakerName ?? (mode === 'disembodied' ? 'AETHAL-PRIME (???)' : 'AETHAL-PRIME');

  // Ensure Aethel-Prime's sprite is eagerly loaded in encounter mode
  useEffect(() => {
    if (mode === 'encounter') {
      ensureMonsterImageLoaded(speciesId);
    }
  }, [mode, speciesId]);

  // Reset state cleanly if mode or lines change
  useEffect(() => {
    mountedAtRef.current = performance.now();
    finishedRef.current = false;
    if (mode === 'encounter') {
      hasUserGestureRef.current = true;
    }
    setLineIndex(0);
    setRevealedCount(0);
  }, [mode, lines]);

  // Unlock voice blips strictly after a real user gesture (never create AudioContext on boot)
  useEffect(() => {
    if (hasUserGestureRef.current) return;
    const markGesture = () => {
      hasUserGestureRef.current = true;
    };
    window.addEventListener('pointerdown', markGesture, {
      capture: true,
      once: true,
      passive: true,
    });
    window.addEventListener('keydown', markGesture, {
      capture: true,
      once: true,
      passive: true,
    });
    return () => {
      window.removeEventListener('pointerdown', markGesture, true);
      window.removeEventListener('keydown', markGesture, true);
    };
  }, [mode]);

  // Smooth rAF typewriter reveal (~24ms per character) + gentle muted-aware voice blips
  useEffect(() => {
    const fullText = safeLines[lineIndex] ?? '';
    if (revealedCountRef.current >= fullText.length) return;

    let rafId = 0;
    let lastTime = performance.now();
    let accMs = 0;
    let nonSpaceCounter = 0;

    const tick = (now: number) => {
      const dtMs = Math.min(80, Math.max(0, now - lastTime));
      lastTime = now;
      accMs += dtMs;

      if (accMs >= CHAR_REVEAL_MS) {
        const step = Math.floor(accMs / CHAR_REVEAL_MS);
        accMs -= step * CHAR_REVEAL_MS;
        const prev = revealedCountRef.current;
        const next = Math.min(fullText.length, prev + step);
        if (next !== prev) {
          revealedCountRef.current = next;
          setRevealedCount(next);

          // Soft voice blip every ~3 non-space characters (strictly after user gesture)
          const latestChar = fullText[next - 1] ?? ' ';
          if (latestChar.trim().length > 0 && hasUserGestureRef.current) {
            nonSpaceCounter += 1;
            if (nonSpaceCounter % 3 === 1) {
              const jitter = (Math.random() - 0.5) * 32;
              try {
                if (mode === 'disembodied') {
                  gameAudio.playTone({
                    type: 'sine',
                    freq: 560 + jitter,
                    freqTo: 620 + jitter,
                    dur: 0.032,
                    gain: 0.026,
                  });
                } else {
                  gameAudio.playTone({
                    type: 'triangle',
                    freq: 380 + jitter,
                    freqTo: 330 + jitter,
                    dur: 0.038,
                    gain: 0.03,
                  });
                }
              } catch {
                // Ignore Web Audio errors in restricted sandboxes
              }
            }
          }
        }
        if (next >= fullText.length) {
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [lineIndex, mode, safeLines]);

  const finishCutscene = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onCompleteRef.current();
  }, []);

  const handleAdvance = useCallback(() => {
    if (finishedRef.current) return;
    if (performance.now() - mountedAtRef.current < MOUNT_DEBOUNCE_MS) {
      return;
    }

    const idx = lineIndexRef.current;
    const text = safeLines[idx] ?? '';
    if (revealedCountRef.current < text.length) {
      revealedCountRef.current = text.length;
      setRevealedCount(text.length);
      gameAudio.playCrispClick();
      return;
    }

    if (idx < safeLines.length - 1) {
      const nextIdx = idx + 1;
      lineIndexRef.current = nextIdx;
      revealedCountRef.current = 0;
      setLineIndex(nextIdx);
      setRevealedCount(0);
      gameAudio.playConfirmSelect();
      return;
    }

    gameAudio.playConfirmSelect();
    finishCutscene();
  }, [finishCutscene, safeLines]);

  const handleSkip = useCallback(
    (e: React.MouseEvent | React.PointerEvent) => {
      e.stopPropagation();
      if (finishedRef.current) return;
      if (performance.now() - mountedAtRef.current < 140) return;
      gameAudio.playCrispClick();
      finishCutscene();
    },
    [finishCutscene],
  );

  // Keyboard (Enter / Space) & Gamepad custom event listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'Enter' ||
        e.code === 'Enter' ||
        e.key === ' ' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        handleAdvance();
      }
    };

    const onGamepadAdvance = () => {
      handleAdvance();
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener(CUTSCENE_ADVANCE_EVENT, onGamepadAdvance);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener(CUTSCENE_ADVANCE_EVENT, onGamepadAdvance);
    };
  }, [handleAdvance]);

  const gamepadConfirmLabel =
    activeInputMode === 'gamepad' && controlConfig
      ? formatGamepadButton(
          controlConfig.gamepad.uiConfirm,
          controlConfig.glyphStyle,
        )
      : null;

  const displayedText = currentLine.slice(0, revealedCount);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${resolvedSpeaker} Narrative Cutscene`}
      data-overlay-container=""
      data-playground-modal="true"
      data-testid="cutscene-overlay"
      data-cutscene-mode={mode}
      onClick={handleAdvance}
      style={{
        paddingLeft: 'max(8px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(8px, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(8px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed inset-0 h-[100dvh] w-[100dvw] z-[70] flex flex-col items-center justify-center p-2.5 sm:p-5 [@media(max-height:520px)]:p-2 select-none cursor-pointer overflow-hidden bg-[#020705]/96">
      <style>{`
        @keyframes pngmon-cutscene-float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-7px); }
        }
        @keyframes pngmon-cutscene-aura {
          0%, 100% { opacity: 0.48; transform: scale(0.97); }
          50% { opacity: 0.92; transform: scale(1.05); }
        }
        @keyframes pngmon-cutscene-caret {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
      `}</style>
      <div aria-hidden="true" className="crt-scanlines" />

      {/* Top-Right Skip Button (always accessible, stops propagation cleanly) */}
      <button
        type="button"
        data-testid="cutscene-skip-button"
        onClick={handleSkip}
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          top: 'max(12px, env(safe-area-inset-top, 0px))',
          right: 'max(12px, env(safe-area-inset-right, 0px))',
        }}
        className="absolute z-20 min-h-[40px] [@media(max-height:450px)]:min-h-[34px] px-3 sm:px-3.5 py-1.5 rounded-[2px] bg-[#030907] hover:bg-amber-400 hover:text-[#030907] border border-amber-400/75 text-amber-300 font-bold text-xs sm:text-sm tracking-wide flex items-center gap-1.5 transition-colors cursor-pointer">
        <span>[SKIP]</span>
        <SkipIcon size={13} />
      </button>

      {/* Main Responsive Stage + Flat Single-Frame CRT Dialogue Terminal */}
      <div className="relative z-10 w-full max-w-3xl max-h-[calc(100dvh-16px)] flex flex-col items-center justify-center gap-2.5 sm:gap-4 [@media(max-height:520px)]:gap-1.5 overflow-hidden py-1">
        {/* TOP VISUAL STAGE */}
        {mode === 'disembodied' ? (
          <div
            data-testid="cutscene-disembodied-stage"
            className="w-full max-w-2xl h-32 sm:h-44 [@media(max-height:520px)]:h-20 relative flex items-center justify-center shrink-0">
            <DisembodiedVoiceCanvas isSpeaking={isTyping} />
            <div className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 px-2.5 py-0.5 bg-[#030907] border-b border-emerald-400/50 text-[11px] font-bold tracking-[0.18em] text-emerald-300 uppercase whitespace-nowrap [@media(max-height:520px)]:hidden">
              // INCOMING_KERNEL_TRANSMISSION
            </div>
          </div>
        ) : (
          <div
            data-testid="cutscene-encounter-stage"
            className="w-full max-w-xl h-40 sm:h-52 [@media(max-height:520px)]:h-24 relative flex flex-col items-center justify-center shrink-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-40 h-40 sm:w-52 sm:h-52 [@media(max-height:450px)]:w-24 [@media(max-height:450px)]:h-24 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(250, 204, 21, 0.28) 0%, rgba(239, 68, 68, 0.22) 48%, rgba(34, 211, 238, 0.08) 70%, rgba(0, 0, 0, 0) 100%)',
                animation: 'pngmon-cutscene-aura 2.8s ease-in-out infinite',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-36 h-36 sm:w-48 sm:h-48 [@media(max-height:450px)]:w-20 [@media(max-height:450px)]:h-20 rounded-full border border-amber-300/45"
              style={{
                animation: 'pngmon-cutscene-aura 3.4s ease-in-out infinite reverse',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 w-36 sm:w-48 [@media(max-height:450px)]:w-24 h-5 rounded-[100%] border border-rose-400/65 bg-amber-400/10"
            />

            {/* Animated Aethel-Prime (#149) Boss Sprite */}
            <div
              className="relative z-10 w-36 h-36 sm:w-48 sm:h-48 [@media(max-height:450px)]:w-24 [@media(max-height:450px)]:h-24 flex items-center justify-center"
              style={{
                animation: 'pngmon-cutscene-float 3.2s ease-in-out infinite',
              }}>
              <AnimatedMonsterSprite
                speciesId={speciesId}
                src={spriteSrc}
                size={192}
                isFinalBoss={true}
                bossPhase={1}
                drawShadow={true}
                drawStageAura={true}
                alt="Aethel-Prime"
              />
            </div>

            <div className="pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 px-2.5 py-0.5 bg-[#030907] border-b border-rose-400/75 text-[11px] font-bold tracking-[0.16em] text-amber-300 uppercase whitespace-nowrap [@media(max-height:450px)]:hidden">
              // FLOOR_100 :: SUPREME_ARCHITECTURE
            </div>
          </div>
        )}

        {/* FLAT SINGLE-FRAME CRT DIALOGUE TERMINAL (ZERO NESTED BOXES) */}
        <div
          data-testid="cutscene-dialogue-box"
          className={`crt-frame relative w-full shrink-0 bg-[#030907] border rounded-[2px] flex flex-col justify-between min-h-[136px] sm:min-h-[170px] [@media(max-height:520px)]:min-h-[96px] ${
            mode === 'disembodied'
              ? 'border-emerald-400/80'
              : 'crt-frame-crimson border-rose-400/85'
          }`}>
          {/* Top Terminal Command Bar: Speaker Nameplate + Line Progress */}
          <div className="w-full flex items-center justify-between gap-2 px-3 sm:px-5 py-2 [@media(max-height:450px)]:py-1.5 border-b border-emerald-500/25 bg-[#050e0b]">
            <div
              data-testid="cutscene-speaker-nameplate"
              className="crt-display inline-flex items-center gap-2 font-bold text-xs sm:text-sm tracking-wider text-amber-300">
              <span
                className={`w-2 h-2 shrink-0 ${
                  mode === 'disembodied'
                    ? 'bg-emerald-400 shadow-[0_0_8px_#4ade80]'
                    : 'bg-rose-400 shadow-[0_0_8px_#fb7185]'
                }`}
              />
              <span>&gt; {resolvedSpeaker}</span>
            </div>

            <div
              data-testid="cutscene-progress"
              className="flex items-center gap-2">
              <div className="flex items-center gap-1" aria-hidden="true">
                {safeLines.map((_, idx) => (
                  <span
                    key={`pip-${idx}`}
                    className={`h-1.5 transition-all ${
                      idx === lineIndex
                        ? 'w-5 bg-amber-300'
                        : idx < lineIndex
                          ? 'w-2.5 bg-emerald-400'
                          : 'w-2.5 bg-emerald-950'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-cyan-300 tabular-nums">
                [{lineIndex + 1}/{safeLines.length}]
              </span>
            </div>
          </div>

          {/* Typewriter Dialogue Text */}
          <div className="px-4 sm:px-6 py-3.5 sm:py-5 [@media(max-height:450px)]:py-2.5 flex-1 flex items-start">
            <p
              data-testid="cutscene-dialogue-text"
              className="text-sm sm:text-base [@media(max-height:450px)]:text-xs leading-relaxed font-semibold text-emerald-50 tracking-wide">
              <span>{displayedText}</span>
              {isTyping && (
                <span
                  aria-hidden="true"
                  className="inline-block w-2 h-4 sm:h-5 ml-1 align-middle bg-emerald-400"
                  style={{animation: 'pngmon-cutscene-caret 0.65s step-end infinite'}}
                />
              )}
            </p>
          </div>

          {/* Bottom Telemetry Continue Strip */}
          <div className="w-full flex items-center justify-between gap-2 px-3 sm:px-5 py-2 [@media(max-height:450px)]:py-1.5 border-t border-emerald-500/25 bg-[#050e0b]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/80">
              {isTyping
                ? '// TRANSMITTING...'
                : isFinalLine
                  ? mode === 'encounter'
                    ? '// ENGAGE_TARGET'
                    : '// END_TRANSMISSION'
                  : '// READY'}
            </span>

            <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-cyan-300">
              <span>
                {gamepadConfirmLabel
                  ? `[${gamepadConfirmLabel}] / TAP TO CONTINUE`
                  : 'CLICK / TAP / ENTER TO CONTINUE'}
              </span>
              <ContinueChevron size={13} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
