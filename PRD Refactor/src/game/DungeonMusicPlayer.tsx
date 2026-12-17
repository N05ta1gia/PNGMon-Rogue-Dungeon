// tslint:disable
/* eslint-disable */
import React, {useEffect, useRef, useState} from 'react';
import {
  createSeamlessLoopBuffer,
  scanAudioBoundaries,
  SeamlessLoopResult,
} from '../../utils/BackgroundMusic';

export interface DungeonMusicPlayerProps {
  /** Clean static URL path of the audio track (e.g., 'assets/audio/bgm_dungeon.mp3'). */
  readonly url: string;
  /** Whether playback should be active (Title, Starter, Town, Dungeon). */
  readonly isPlaying: boolean;
  /** Whether BGM output is muted. */
  readonly isMuted?: boolean;
  /** Master music volume between 0.0 and 1.0. */
  readonly volume?: number;
  /** Incrementing counter to synchronously kick playback from a user click/key gesture. */
  readonly unlockTrigger?: number;
  /** Reports whether browser autoplay policy is currently blocking playback before first gesture. */
  readonly onAutoplayBlockedChange?: (blocked: boolean) => void;
}

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

type PlaybackEngine = 'webaudio' | 'html5' | 'synth';

const DEFAULT_VOLUME = 0.25;
const DECLICK_RAMP_SEC = 0.025;
const VOLUME_TIME_CONSTANT_SEC = 0.015;
const DEFAULT_CROSSFADE_SEC = 0.6;

// Pleasant, low-volume 16-bit ambient cyber-dungeon chiptune loop (D Dorian, ~108 BPM)
// Used ONLY as a seamless fallback if `assets/audio/bgm_dungeon.mp3` fails to load or decode.
const SYNTH_STEP_SEC = 0.275;
const SYNTH_BASS_HZ: ReadonlyArray<number> = [
  73.42, 0, 73.42, 110.0, 73.42, 0, 87.31, 0,
  58.27, 0, 58.27, 87.31, 58.27, 0, 65.41, 0,
  65.41, 0, 65.41, 98.0, 65.41, 0, 73.42, 0,
  55.0, 0, 55.0, 82.41, 65.41, 0, 73.42, 0,
];
const SYNTH_ARP_HZ: ReadonlyArray<number> = [
  293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 523.25, 440.0,
  233.08, 293.66, 349.23, 440.0, 349.23, 293.66, 440.0, 349.23,
  261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 440.0, 392.0,
  220.0, 261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 329.63,
];
const SYNTH_LEAD_HZ: ReadonlyArray<number> = [
  587.33, 0, 0, 523.25, 440.0, 0, 392.0, 0,
  349.23, 0, 440.0, 0, 523.25, 0, 0, 0,
  523.25, 0, 587.33, 0, 659.25, 0, 587.33, 523.25,
  440.0, 0, 392.0, 0, 349.23, 0, 0, 0,
];

function clampGain(volume: number): number {
  return Number.isFinite(volume)
    ? Math.max(0, Math.min(1, volume))
    : DEFAULT_VOLUME;
}

/**
 * Resilient 3-tier BGM player for PNGMon Mainframe Delve:
 * 1. Web Audio API gapless loop (`scanAudioBoundaries` + `createSeamlessLoopBuffer`) on static MP3.
 * 2. HTML5 `<audio>` fallback if CORS fetch fails, complete with capture-phase autoplay unlock.
 * 3. Warm 16-bit Web Audio cyber-dungeon chiptune loop fallback if MP3 cannot load/decode.
 */
export function DungeonMusicPlayer({
  url,
  isPlaying,
  isMuted = false,
  volume = DEFAULT_VOLUME,
  unlockTrigger = 0,
  onAutoplayBlockedChange,
}: DungeonMusicPlayerProps): React.ReactElement | null {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const trackGainRef = useRef<GainNode | null>(null);
  const loopResultRef = useRef<SeamlessLoopResult | null>(null);
  const pendingBytesRef = useRef<ArrayBuffer | null>(null);
  const decodingRef = useRef(false);
  const hasUserGestureRef = useRef(false);
  const fetchStartedRef = useRef(false);
  const kickFetchRef = useRef<(() => void) | null>(null);
  const fallbackAudioRef = useRef<HTMLAudioElement | null>(null);

  const synthTimerRef = useRef<number | null>(null);
  const synthStepRef = useRef(0);
  const synthNextNoteTimeRef = useRef(0);

  const [engine, setEngine] = useState<PlaybackEngine>('webaudio');
  const engineRef = useRef<PlaybackEngine>('webaudio');
  engineRef.current = engine;

  const [platformMuted, setPlatformMuted] = useState(false);
  const effectiveMuted = isMuted || platformMuted;
  const sanitizedVolume = clampGain(volume);

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const effectiveMutedRef = useRef(effectiveMuted);
  effectiveMutedRef.current = effectiveMuted;
  const sanitizedVolumeRef = useRef(sanitizedVolume);
  sanitizedVolumeRef.current = sanitizedVolume;
  const onAutoplayBlockedRef = useRef(onAutoplayBlockedChange);
  onAutoplayBlockedRef.current = onAutoplayBlockedChange;
  const lastReportedBlockedRef = useRef<boolean | null>(null);

  const reportAutoplayBlocked = (blocked: boolean) => {
    if (lastReportedBlockedRef.current === blocked) return;
    lastReportedBlockedRef.current = blocked;
    onAutoplayBlockedRef.current?.(blocked);
  };

  // Sync with host platform mute events
  useEffect(() => {
    const handlePlatformMute = (e: Event) => {
      const customEvent = e as CustomEvent<{muted?: boolean}>;
      if (typeof customEvent.detail?.muted === 'boolean') {
        setPlatformMuted(customEvent.detail.muted);
      }
    };
    window.addEventListener('playground-mute', handlePlatformMute);
    return () => {
      window.removeEventListener('playground-mute', handlePlatformMute);
    };
  }, []);

  const stopWebAudioSource = (): void => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch (_) {
        // Already stopped
      }
      sourceNodeRef.current = null;
    }
    if (trackGainRef.current) {
      try {
        trackGainRef.current.disconnect();
      } catch (_) {
        // Already disconnected
      }
      trackGainRef.current = null;
    }
  };

  const stopSynthLoop = (): void => {
    if (synthTimerRef.current !== null) {
      window.clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
  };

  const getOrCreateContext = (): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      return audioCtxRef.current;
    }

    const AudioContextClass =
      window.AudioContext ||
      (window as WindowWithWebkitAudio).webkitAudioContext;
    if (!AudioContextClass) {
      return null;
    }

    try {
      const ctx = new AudioContextClass();
      const masterGain = ctx.createGain();
      const targetGain = effectiveMutedRef.current
        ? 0
        : sanitizedVolumeRef.current;
      const now = Number.isFinite(ctx.currentTime)
        ? Math.max(0, ctx.currentTime)
        : 0;
      masterGain.gain.setValueAtTime(targetGain, now);
      masterGain.connect(ctx.destination);

      ctx.onstatechange = () => {
        if (ctx.state === 'running') {
          reportAutoplayBlocked(false);
          if (isPlayingRef.current) {
            if (
              engineRef.current === 'webaudio' &&
              !sourceNodeRef.current &&
              loopResultRef.current
            ) {
              startWebAudioLoop();
            } else if (
              engineRef.current === 'synth' &&
              synthTimerRef.current === null
            ) {
              startSynthLoop();
            }
          }
        }
      };

      audioCtxRef.current = ctx;
      masterGainRef.current = masterGain;
      return ctx;
    } catch {
      return null;
    }
  };

  const scheduleSynthVoice = (
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    dur: number,
    type: OscillatorType,
    peakGain: number,
    cutoffHz?: number,
  ) => {
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(startTime)) {
      return;
    }
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    if (cutoffHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoffHz, startTime);
      osc.connect(filter);
      filter.connect(env);
    } else {
      osc.connect(env);
    }

    env.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.03);
  };

  const startSynthLoop = (): void => {
    if (engineRef.current !== 'synth') return;
    const ctx = getOrCreateContext();
    const masterGain = masterGainRef.current;
    if (!ctx || !masterGain) return;

    stopWebAudioSource();

    if (ctx.state === 'suspended') {
      reportAutoplayBlocked(true);
      void ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') {
            reportAutoplayBlocked(false);
          }
        })
        .catch(() => {});
    } else if (ctx.state === 'running') {
      reportAutoplayBlocked(false);
    }

    if (synthTimerRef.current !== null) return;

    synthNextNoteTimeRef.current = Math.max(0, ctx.currentTime) + 0.05;
    synthTimerRef.current = window.setInterval(() => {
      const c = audioCtxRef.current;
      const out = masterGainRef.current;
      if (
        !c ||
        !out ||
        c.state !== 'running' ||
        !isPlayingRef.current ||
        document.hidden
      ) {
        if (c && c.state === 'running') {
          synthNextNoteTimeRef.current = Math.max(0, c.currentTime) + 0.05;
        }
        return;
      }

      const now = c.currentTime;
      if (synthNextNoteTimeRef.current < now - 0.1) {
        synthNextNoteTimeRef.current = now + 0.04;
      }

      const lookahead = now + 0.28;
      while (synthNextNoteTimeRef.current < lookahead) {
        const step = synthStepRef.current % SYNTH_ARP_HZ.length;
        const t = synthNextNoteTimeRef.current;

        const bassHz = SYNTH_BASS_HZ[step];
        if (bassHz > 0) {
          scheduleSynthVoice(
            c,
            out,
            bassHz,
            t,
            SYNTH_STEP_SEC * 1.45,
            'triangle',
            0.22,
            420,
          );
        }

        const arpHz = SYNTH_ARP_HZ[step];
        if (arpHz > 0) {
          scheduleSynthVoice(
            c,
            out,
            arpHz,
            t,
            SYNTH_STEP_SEC * 0.85,
            'sine',
            0.11,
          );
        }

        const leadHz = SYNTH_LEAD_HZ[step];
        if (leadHz > 0) {
          scheduleSynthVoice(
            c,
            out,
            leadHz,
            t,
            SYNTH_STEP_SEC * 1.35,
            'square',
            0.065,
            1350,
          );
        }

        synthStepRef.current = (synthStepRef.current + 1) % SYNTH_ARP_HZ.length;
        synthNextNoteTimeRef.current += SYNTH_STEP_SEC;
      }
    }, 100);
  };

  const startWebAudioLoop = (): void => {
    if (engineRef.current !== 'webaudio') return;
    const ctx = getOrCreateContext();
    const loopResult = loopResultRef.current;
    const masterGain = masterGainRef.current;
    if (!ctx || !loopResult || !masterGain) return;

    stopSynthLoop();
    stopWebAudioSource();

    if (ctx.state === 'suspended') {
      reportAutoplayBlocked(true);
      void ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') {
            reportAutoplayBlocked(false);
          }
        })
        .catch(() => {});
    } else if (ctx.state === 'running') {
      reportAutoplayBlocked(false);
    }

    const source = ctx.createBufferSource();
    source.buffer = loopResult.buffer;
    source.loop = true;
    source.loopStart = loopResult.loopStartSec;
    source.loopEnd = loopResult.loopEndSec;

    const trackGain = ctx.createGain();
    const now = Number.isFinite(ctx.currentTime)
      ? Math.max(0, ctx.currentTime)
      : 0;
    trackGain.gain.setValueAtTime(0, now);
    trackGain.gain.linearRampToValueAtTime(1, now + DECLICK_RAMP_SEC);

    source.connect(trackGain);
    trackGain.connect(masterGain);

    source.onended = () => {
      try {
        source.disconnect();
        trackGain.disconnect();
      } catch (_) {
        // Safe cleanup
      }
    };

    source.start(0);
    sourceNodeRef.current = source;
    trackGainRef.current = trackGain;
  };

  const attemptHtml5Play = (): void => {
    const audio = fallbackAudioRef.current;
    if (!audio || !isPlayingRef.current) return;
    audio.muted = effectiveMutedRef.current;
    audio.volume = effectiveMutedRef.current ? 0 : sanitizedVolumeRef.current;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          reportAutoplayBlocked(false);
        })
        .catch((err: unknown) => {
          const errName = (err as {name?: string})?.name ?? '';
          if (errName === 'NotAllowedError' || errName === 'AbortError') {
            reportAutoplayBlocked(true);
          } else {
            console.warn(
              '[DungeonMusicPlayer] HTML5 audio playback failed, falling back to 16-bit synth:',
              err,
            );
            setEngine('synth');
            engineRef.current = 'synth';
          }
        });
    } else {
      reportAutoplayBlocked(false);
    }
  };

  const decodePendingBytes = (): void => {
    if (
      decodingRef.current ||
      loopResultRef.current ||
      !pendingBytesRef.current ||
      engineRef.current !== 'webaudio'
    ) {
      return;
    }
    const ctx = getOrCreateContext();
    if (!ctx) return;
    decodingRef.current = true;
    const rawCopy = pendingBytesRef.current.slice(0);
    ctx
      .decodeAudioData(rawCopy)
      .then((decodedBuffer) => {
        decodingRef.current = false;
        if (engineRef.current !== 'webaudio') return;
        const activeCtx = getOrCreateContext();
        if (!activeCtx) return;
        const boundaries = scanAudioBoundaries(decodedBuffer);
        loopResultRef.current = createSeamlessLoopBuffer(
          activeCtx,
          decodedBuffer,
          boundaries,
          DEFAULT_CROSSFADE_SEC,
        );
        pendingBytesRef.current = null;
        if (isPlayingRef.current) {
          startWebAudioLoop();
        }
      })
      .catch((err: unknown) => {
        decodingRef.current = false;
        console.warn(
          '[DungeonMusicPlayer] Web Audio decode failed, trying HTML5 audio fallback:',
          err,
        );
        setEngine('html5');
        engineRef.current = 'html5';
      });
  };

  const attemptUnlockAndPlay = (): void => {
    hasUserGestureRef.current = true;

    if (engineRef.current === 'html5') {
      if (isPlayingRef.current) {
        attemptHtml5Play();
      }
      return;
    }

    if (!fetchStartedRef.current) {
      kickFetchRef.current?.();
    }

    const ctx = getOrCreateContext();
    if (!ctx) return;

    const kickstart = () => {
      try {
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
      } catch (_) {
        // Ignore iOS kickstart errors
      }
      if (isPlayingRef.current) {
        if (engineRef.current === 'webaudio') {
          if (!sourceNodeRef.current && loopResultRef.current) {
            startWebAudioLoop();
          } else if (pendingBytesRef.current && !decodingRef.current) {
            decodePendingBytes();
          }
        } else if (engineRef.current === 'synth') {
          startSynthLoop();
        }
      }
    };

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') {
            reportAutoplayBlocked(false);
            kickstart();
          }
        })
        .catch(() => {});
    } else if (ctx.state === 'running') {
      reportAutoplayBlocked(false);
      kickstart();
    }
  };

  // Capture-phase window gesture unlock listener so the user's VERY first tap, click,
  // or keypress anywhere on the Main Menu unlocks AudioContext & starts BGM immediately!
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onFirstGesture = () => {
      hasUserGestureRef.current = true;
      if (!isPlayingRef.current) return;
      attemptUnlockAndPlay();

      const html5Running =
        engineRef.current === 'html5' &&
        fallbackAudioRef.current !== null &&
        !fallbackAudioRef.current.paused;
      const webAudioRunning =
        engineRef.current !== 'html5' &&
        audioCtxRef.current !== null &&
        audioCtxRef.current.state === 'running' &&
        (loopResultRef.current !== null || engineRef.current === 'synth');
      if (html5Running || webAudioRunning) {
        cleanup();
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
      window.removeEventListener('click', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
    };

    window.addEventListener('pointerdown', onFirstGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('touchstart', onFirstGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('click', onFirstGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('keydown', onFirstGesture, {
      capture: true,
      passive: true,
    });

    return cleanup;
  }, [engine, url]);

  // Explicit unlock kick when the user clicks the Title Screen audio button or presses M
  useEffect(() => {
    if (unlockTrigger > 0) {
      attemptUnlockAndPlay();
    }
  }, [unlockTrigger]);

  // Non-blocking deferred fetch of `url` (NEVER creates AudioContext before user gesture or blocks startup!)
  useEffect(() => {
    stopWebAudioSource();
    stopSynthLoop();
    loopResultRef.current = null;
    pendingBytesRef.current = null;
    decodingRef.current = false;
    fetchStartedRef.current = false;

    if (!url) {
      setEngine('synth');
      engineRef.current = 'synth';
      return;
    }

    setEngine('webaudio');
    engineRef.current = 'webaudio';

    // Report autoplay-pending cleanly before user interaction without creating AudioContext on boot
    if (!hasUserGestureRef.current && isPlayingRef.current) {
      reportAutoplayBlocked(true);
    }

    let isCancelled = false;
    const abortController = new AbortController();
    let fetchTimeoutId: number | null = null;
    let delayTimerId: number | null = null;

    const startFetch = () => {
      if (isCancelled || fetchStartedRef.current) return;
      fetchStartedRef.current = true;
      if (delayTimerId !== null) {
        window.clearTimeout(delayTimerId);
        delayTimerId = null;
      }
      fetchTimeoutId = window.setTimeout(() => {
        abortController.abort();
      }, 8000);

      fetch(url, {signal: abortController.signal})
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then((arrayBuffer) => {
          if (fetchTimeoutId !== null) {
            window.clearTimeout(fetchTimeoutId);
            fetchTimeoutId = null;
          }
          if (isCancelled || abortController.signal.aborted) return;
          pendingBytesRef.current = arrayBuffer;
          // Decode & play immediately if user has already interacted; otherwise stay idle until first gesture
          if (hasUserGestureRef.current) {
            decodePendingBytes();
          }
        })
        .catch((err: unknown) => {
          if (fetchTimeoutId !== null) {
            window.clearTimeout(fetchTimeoutId);
            fetchTimeoutId = null;
          }
          if (isCancelled) return;
          console.warn(
            '[DungeonMusicPlayer] Web Audio fetch failed, switching to HTML5 fallback:',
            err,
          );
          setEngine('html5');
          engineRef.current = 'html5';
        });
    };

    kickFetchRef.current = startFetch;
    // Yield initial paint & layout before background BGM fetch begins
    delayTimerId = window.setTimeout(startFetch, 350);

    return () => {
      isCancelled = true;
      kickFetchRef.current = null;
      if (delayTimerId !== null) {
        window.clearTimeout(delayTimerId);
        delayTimerId = null;
      }
      if (fetchTimeoutId !== null) {
        window.clearTimeout(fetchTimeoutId);
        fetchTimeoutId = null;
      }
      abortController.abort();
      stopWebAudioSource();
      stopSynthLoop();
      loopResultRef.current = null;
      pendingBytesRef.current = null;
      decodingRef.current = false;
    };
  }, [url]);

  // Play / Pause synchronization across all 3 engines
  useEffect(() => {
    if (engine === 'html5') {
      const audio = fallbackAudioRef.current;
      if (!audio) return;
      if (isPlaying) {
        if (hasUserGestureRef.current) {
          attemptHtml5Play();
        } else {
          reportAutoplayBlocked(true);
        }
      } else {
        audio.pause();
      }
      return;
    }

    if (engine === 'synth') {
      if (isPlaying) {
        if (hasUserGestureRef.current) {
          startSynthLoop();
        } else {
          reportAutoplayBlocked(true);
        }
      } else {
        stopSynthLoop();
        const ctx = audioCtxRef.current;
        if (ctx && ctx.state === 'running') {
          void ctx.suspend().catch(() => {});
        }
      }
      return;
    }

    const ctx = audioCtxRef.current;
    if (!ctx) return;

    if (isPlaying) {
      if (ctx.state === 'suspended') {
        reportAutoplayBlocked(true);
        void ctx
          .resume()
          .then(() => {
            if (ctx.state === 'running') {
              reportAutoplayBlocked(false);
            }
          })
          .catch(() => {});
      } else if (ctx.state === 'running') {
        reportAutoplayBlocked(false);
      }
      if (!sourceNodeRef.current && loopResultRef.current) {
        startWebAudioLoop();
      }
    } else {
      if (ctx.state === 'running') {
        void ctx.suspend().catch(() => {});
      }
    }
  }, [isPlaying, engine]);

  // Suspend when browser tab is hidden, resume when visible again
  useEffect(() => {
    const handleVisibility = () => {
      if (engineRef.current === 'html5') {
        const audio = fallbackAudioRef.current;
        if (!audio) return;
        if (document.hidden) {
          audio.pause();
        } else if (isPlayingRef.current) {
          attemptHtml5Play();
        }
        return;
      }

      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (document.hidden) {
        if (ctx.state === 'running') {
          void ctx.suspend().catch(() => {});
        }
      } else if (isPlayingRef.current) {
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Volume & mute de-zippering
  useEffect(() => {
    const targetGain = effectiveMuted ? 0 : sanitizedVolume;

    if (engine === 'html5') {
      if (fallbackAudioRef.current) {
        fallbackAudioRef.current.muted = effectiveMuted;
        fallbackAudioRef.current.volume = targetGain;
      }
      return;
    }

    const ctx = audioCtxRef.current;
    const masterGain = masterGainRef.current;
    if (
      ctx &&
      masterGain &&
      ctx.state !== 'closed' &&
      Number.isFinite(ctx.currentTime)
    ) {
      masterGain.gain.setTargetAtTime(
        targetGain,
        Math.max(0, ctx.currentTime),
        VOLUME_TIME_CONSTANT_SEC,
      );
    }
  }, [effectiveMuted, sanitizedVolume, engine]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopWebAudioSource();
      stopSynthLoop();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
        masterGainRef.current = null;
      }
      loopResultRef.current = null;
    };
  }, []);

  if (engine === 'html5' && url) {
    return (
      <audio
        ref={fallbackAudioRef}
        src={url}
        loop
        preload="none"
        playsInline
        onPlay={() => reportAutoplayBlocked(false)}
        onError={() => {
          console.warn(
            '[DungeonMusicPlayer] HTML5 <audio> load error, switching to 16-bit Web Audio chiptune loop.',
          );
          setEngine('synth');
          engineRef.current = 'synth';
        }}
        style={{display: 'none'}}
      />
    );
  }

  return null;
}

export default DungeonMusicPlayer;
