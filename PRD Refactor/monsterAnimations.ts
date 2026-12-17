import {ElementType, FINAL_BOSS_SPECIES_ID, getSpecies} from './gameData';

export const MOVE_STEP_DURATION = 0.22; // ~220ms smoothstepped tile step for crisp readability
export const LAND_SETTLE_DURATION = 0.11; // ~110ms landing squash-and-stretch settle
export const MAX_ANIM_AFTERIMAGES = 4;

export type MonsterArchetype =
  | 'FLO'
  | 'HEA'
  | 'VOL'
  | 'BIO'
  | 'MIN'
  | 'FAB'
  | 'VEHICLE'
  | 'ELDRITCH'
  | 'APP'
  | 'GLI'
  | 'DAT'
  | 'OCC'
  | 'WRD'
  | 'ORI'
  | 'VIR'
  | 'FINAL_BOSS';

/**
 * Returns true for the hot-pink wheeled vehicle FAB/VOL evolution line:
 * #100 Volt-Skid (toy car) -> #101 Neon-Drift (RC drift car) -> #102 Velo-Prime (wedge sports coupe).
 */
export function isVehicleLineSpecies(speciesId: number): boolean {
  return speciesId === 100 || speciesId === 101 || speciesId === 102;
}

/**
 * Returns true for eldritch cosmic horror levitating entities:
 * #125 Tentacle-Tipper (star-flecked void mantle, astral eyes, writhing violet-emerald tentacles).
 */
export function isEldritchCosmicSpecies(speciesId: number): boolean {
  return speciesId === 125;
}

export interface MonsterAnimAfterimage {
  x: number; // grid visual x
  y: number; // grid visual y
  life: number;
  maxLife: number;
  color: string;
  facing: 'left' | 'right';
  scaleX: number;
  scaleY: number;
  rotation: number;
  offsetX: number;
  offsetY: number;
}

export interface MonsterAnimState {
  prevX: number;
  prevY: number;
  moveProgress: number; // 0 -> 1 over MOVE_STEP_DURATION
  stepParity: 0 | 1; // toggles every tile step
  moveDirX: number; // -1, 0, 1
  moveDirY: number; // -1, 0, 1
  idleSeed: number; // unique phase offset per entity
  landTimer: number; // counts down from LAND_SETTLE_DURATION -> 0
  ambientTimer: number; // countdown until next ambient idle particle
  afterimageTimer: number; // throttles afterimage spawns during movement
  afterimages: MonsterAnimAfterimage[];
}

export interface MonsterAnimContext {
  bossPhase?: 1 | 2 | 3;
  isMiniBoss?: boolean;
  hpRatio?: number;
}

export interface MonsterAnimTransform {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  skewX: number;
  alpha: number;
  shadowScale: number;
  glitchOffsetX: number;
  showAfterimage: boolean;
  trailColor: string;
}

export interface MonsterParticleStyle {
  idleColors: string[];
  stepColors: string[];
  idleInterval: number;
  idleMotion: 'bubble' | 'ember' | 'spark' | 'spore' | 'glint' | 'steam' | 'wisp' | 'glitch' | 'data' | 'rune' | 'overlord';
  stepCount: number;
}

let seedCounter = 1;

export function createMonsterAnimState(
  gx: number,
  gy: number,
  seedHint?: number,
): MonsterAnimState {
  const n = seedHint !== undefined ? seedHint : seedCounter++;
  const idleSeed = ((n * 2.3999632 + Math.random() * 1.4) % (Math.PI * 2));
  return {
    prevX: gx,
    prevY: gy,
    moveProgress: 1,
    stepParity: 0,
    moveDirX: 0,
    moveDirY: 0,
    idleSeed,
    landTimer: 0,
    ambientTimer: 0.25 + Math.random() * 0.75,
    afterimageTimer: 0,
    afterimages: [],
  };
}

export function syncMonsterAnimPosition(
  anim: MonsterAnimState,
  gx: number,
  gy: number,
): void {
  anim.prevX = gx;
  anim.prevY = gy;
  anim.moveProgress = 1;
  anim.moveDirX = 0;
  anim.moveDirY = 0;
  anim.landTimer = 0;
  anim.afterimageTimer = 0;
  anim.afterimages.length = 0;
}

export function triggerMonsterStep(
  anim: MonsterAnimState,
  fromGx: number,
  fromGy: number,
  toGx: number,
  toGy: number,
): void {
  if (fromGx === toGx && fromGy === toGy) return;
  anim.prevX = fromGx;
  anim.prevY = fromGy;
  anim.moveProgress = 0;
  anim.stepParity = anim.stepParity === 0 ? 1 : 0;
  anim.moveDirX = Math.sign(toGx - fromGx);
  anim.moveDirY = Math.sign(toGy - fromGy);
  anim.landTimer = 0;
  anim.afterimageTimer = 0;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function smoothstep01(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

export function advanceMonsterAnim(
  anim: MonsterAnimState,
  dt: number,
  currentGx: number,
  currentGy: number,
): {
  visualX: number;
  visualY: number;
  isMoving: boolean;
  justLanded: boolean;
} {
  let justLanded = false;

  if (anim.moveProgress < 1) {
    anim.moveProgress = Math.min(1, anim.moveProgress + dt / MOVE_STEP_DURATION);
    if (anim.moveProgress >= 1) {
      anim.prevX = currentGx;
      anim.prevY = currentGy;
      anim.landTimer = LAND_SETTLE_DURATION;
      justLanded = true;
    }
  } else if (anim.landTimer > 0) {
    anim.landTimer = Math.max(0, anim.landTimer - dt);
  }

  // Decay any active afterimage echoes
  for (let i = anim.afterimages.length - 1; i >= 0; i--) {
    const img = anim.afterimages[i];
    img.life += dt;
    if (img.life >= img.maxLife) {
      anim.afterimages.splice(i, 1);
    }
  }

  const isMoving = anim.moveProgress < 1;
  const s = isMoving ? smoothstep01(anim.moveProgress) : 1;
  const visualX = anim.prevX + (currentGx - anim.prevX) * s;
  const visualY = anim.prevY + (currentGy - anim.prevY) * s;

  return {visualX, visualY, isMoving, justLanded};
}

export function getMonsterArchetype(
  speciesId: number,
  isFinalBoss = false,
): MonsterArchetype {
  if (isFinalBoss || speciesId === FINAL_BOSS_SPECIES_ID) {
    return 'FINAL_BOSS';
  }
  if (isVehicleLineSpecies(speciesId)) {
    return 'VEHICLE';
  }
  if (isEldritchCosmicSpecies(speciesId)) {
    return 'ELDRITCH';
  }
  const sp = getSpecies(speciesId);
  return sp.lineType;
}

/**
 * Computes bespoke 60fps Idle & Moving transforms tailored to each of the 11 PNGMon
 * evolution lines plus Mini-Bosses and the Floor 15 Final Boss (Apex Overlord).
 */
export function computeMonsterAnimTransform(
  speciesId: number,
  isFinalBoss: boolean,
  timeSec: number,
  state: MonsterAnimState,
  ctx?: MonsterAnimContext,
): MonsterAnimTransform {
  const archetype = getMonsterArchetype(speciesId, isFinalBoss);
  const t = timeSec + state.idleSeed;
  const isMoving = state.moveProgress < 1;
  const p = clamp01(state.moveProgress);
  const arc = isMoving ? Math.sin(p * Math.PI) : 0;
  const landFrac = clamp01(state.landTimer / LAND_SETTLE_DURATION);
  const landBounce = landFrac > 0 ? Math.sin(landFrac * Math.PI) : 0;
  const paritySign = state.stepParity === 0 ? 1 : -1;
  const leanDir = state.moveDirX !== 0 ? state.moveDirX : paritySign * 0.65;

  const bossPhase = ctx?.bossPhase ?? 1;
  const hpRatio = ctx?.hpRatio ?? 1;
  const bossEnergy =
    archetype === 'FINAL_BOSS'
      ? bossPhase >= 3 || hpRatio <= 0.3
        ? 1.65
        : bossPhase === 2 || hpRatio <= 0.65
          ? 1.32
          : 1.0
      : ctx?.isMiniBoss
        ? bossPhase >= 2 || hpRatio <= 0.55
          ? 1.35
          : 1.12
        : 1.0;

  let offsetX = 0;
  let offsetY = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rotation = 0;
  let skewX = 0;
  let alpha = 1;
  let shadowScale = 1;
  let glitchOffsetX = 0;
  let showAfterimage = false;
  let trailColor = '#22d3ee';

  switch (archetype) {
    case 'FINAL_BOSS': {
      // Floor 15 Apex Overlord: imposing heavy breathing, commanding hover-sway,
      // Phase 2/3 amplified energy, titanic stride/glide with dramatic landing squash.
      const breath = Math.sin(t * 2.1 * bossEnergy);
      const sway = Math.sin(t * 1.4 * bossEnergy);
      offsetY = -5 - breath * (3.6 * bossEnergy);
      offsetX = sway * (2.2 * bossEnergy);
      scaleX = 1 + 0.042 * bossEnergy * breath;
      scaleY = 1 - 0.03 * bossEnergy * breath;
      rotation = sway * 0.045 * bossEnergy;
      shadowScale = 0.94 - breath * 0.06;
      trailColor = bossPhase >= 3 ? '#f43f5e' : '#facc15';

      // Core Meltdown Phase 3 unstable digital micro-glitch pulse
      if (bossPhase >= 3) {
        const gPulse = Math.sin(t * 11.7);
        if (gPulse > 0.9) {
          glitchOffsetX = (Math.sin(t * 97) >= 0 ? 1 : -1) * 3.5;
        }
      }

      if (isMoving) {
        offsetY -= arc * 10;
        scaleX += 0.06 * arc;
        scaleY += 0.05 * arc;
        rotation += leanDir * 0.08 * arc;
        shadowScale -= 0.14 * arc;
        showAfterimage = bossPhase >= 2 || (p > 0.15 && p < 0.85);
      } else if (landBounce > 0) {
        scaleX += 0.14 * landBounce;
        scaleY -= 0.11 * landBounce;
        offsetY += 3 * landBounce;
        shadowScale += 0.16 * landBounce;
      }
      break;
    }

    case 'FLO': {
      // Buoyant Swim/Float: smooth aquatic hover bob, gentle swaying tilt, soft mantle breathing
      const swim = Math.sin(t * 2.7 * bossEnergy);
      const mantle = Math.sin(t * 2.7 * bossEnergy + 0.75);
      offsetY = -4.2 + swim * 3.8 * bossEnergy;
      rotation = Math.sin(t * 1.85 * bossEnergy) * 0.07 * bossEnergy;
      scaleX = 1 + 0.05 * mantle;
      scaleY = 1 - 0.042 * mantle;
      shadowScale = 0.9 + swim * 0.08;
      trailColor = '#22d3ee';

      if (isMoving) {
        // Forward jet-propulsion stretch + sleek compression
        scaleX += 0.14 * arc;
        scaleY -= 0.1 * arc;
        rotation += leanDir * 0.11 * arc;
        offsetY -= arc * 4.5;
        shadowScale -= 0.12 * arc;
      } else if (landBounce > 0) {
        // Buoyant settle overshoot
        const settle = Math.sin(landFrac * Math.PI * 1.5);
        scaleX -= 0.07 * settle;
        scaleY += 0.07 * settle;
        offsetY -= 2.2 * settle;
        shadowScale += 0.06 * landBounce;
      }
      break;
    }

    case 'HEA': {
      // Sinuous Flame Slither: horizontal weave, flame shimmer pulse, crisp S-curve slither rock
      const weave = Math.sin(t * 4.3 * bossEnergy);
      const shimmer = Math.sin(t * 7.1 * bossEnergy);
      offsetX = weave * 1.9 * bossEnergy;
      skewX = weave * 0.085 * bossEnergy;
      scaleY = 1 + 0.045 * shimmer;
      scaleX = 1 - 0.025 * shimmer;
      shadowScale = 0.98 + 0.03 * Math.abs(weave);
      trailColor = '#fb923c';

      if (isMoving) {
        rotation += paritySign * 0.12 * arc;
        skewX = paritySign * 0.17 * arc;
        offsetY -= arc * 3.8;
        scaleX += 0.12 * arc;
        scaleY -= 0.08 * arc;
        shadowScale -= 0.08 * arc;
      } else if (landBounce > 0) {
        scaleX += 0.09 * landBounce;
        scaleY -= 0.07 * landBounce;
        shadowScale += 0.08 * landBounce;
      }
      break;
    }

    case 'VOL': {
      // Electric Prowl & Bound: energetic crouched feline bounce + static micro-jitter + pounce arc
      const breath = Math.sin(t * 4.9 * bossEnergy);
      offsetY = Math.min(0, breath) * 1.6 * bossEnergy;
      scaleY = 1 + 0.052 * breath * bossEnergy;
      scaleX = 1 - 0.038 * breath * bossEnergy;
      rotation = Math.sin(t * 2.4 * bossEnergy) * 0.035;
      shadowScale = 1 - Math.max(0, breath) * 0.05;
      trailColor = speciesId === 1 ? '#fde047' : '#facc15';

      // Occasional crisp electric micro-jitter
      if (Math.sin(t * 6.7) > 0.935) {
        glitchOffsetX = (Math.sin(t * 89) >= 0 ? 1 : -1) * 2.2;
      }

      if (isMoving) {
        // Athletic bounding pounce arc
        offsetY -= arc * 14.5;
        scaleY += 0.14 * arc;
        scaleX -= 0.09 * arc;
        rotation += leanDir * 0.14 * arc;
        shadowScale -= 0.3 * arc;
      } else if (landBounce > 0) {
        // Punchy landing squash
        scaleX += 0.17 * landBounce;
        scaleY -= 0.14 * landBounce;
        shadowScale += 0.14 * landBounce;
      }
      break;
    }

    case 'BIO': {
      if (speciesId === 155) {
        // Ancient Ent Tree-Guardian (#155 Arbor-Genesis): stately swaying canopy breath + sturdy treant stride
        const sway = Math.sin(t * 2.0 * bossEnergy);
        const breath = Math.sin(t * 2.6 * bossEnergy);
        scaleY = 1 + 0.026 * breath * bossEnergy;
        scaleX = 1 - 0.018 * breath * bossEnergy;
        rotation = sway * 0.024 * bossEnergy;
        shadowScale = 1.04 - 0.02 * breath;
        trailColor = '#facc15';

        if (isMoving) {
          rotation += paritySign * 0.095 * arc;
          offsetY -= arc * 6.4;
          scaleY += 0.05 * arc;
          scaleX -= 0.035 * arc;
          shadowScale -= 0.14 * arc;
        } else if (landBounce > 0) {
          scaleX += 0.14 * landBounce;
          scaleY -= 0.11 * landBounce;
          shadowScale += 0.14 * landBounce;
        }
        break;
      }
      // Amphibian Puff & Hop: rhythmic throat-puff breathing + high bouncy hop + squishy landing
      const puffCycle = 0.5 + 0.5 * Math.sin(t * 3.4 * bossEnergy);
      const puff = puffCycle * puffCycle;
      scaleX = 1 + 0.08 * puff * bossEnergy;
      scaleY = 1 - 0.05 * puff * bossEnergy;
      offsetY = -puff * 0.8;
      shadowScale = 0.98 + 0.07 * puff;
      trailColor = '#a3e635';

      if (isMoving) {
        // Expressive high bouncy hop
        offsetY -= arc * 17;
        scaleY += 0.17 * arc;
        scaleX -= 0.12 * arc;
        rotation += paritySign * 0.08 * arc;
        shadowScale -= 0.35 * arc;
      } else if (landBounce > 0) {
        // Squishy landing bounce
        scaleX += 0.21 * landBounce;
        scaleY -= 0.18 * landBounce;
        shadowScale += 0.18 * landBounce;
      }
      break;
    }

    case 'MIN': {
      // Heavy Crystal Stomp: slow weighty breathing rumble + alternating stomp waddle + heavy squash
      const rumble = Math.sin(t * 2.1 * bossEnergy);
      scaleY = 1 + 0.03 * rumble * bossEnergy;
      scaleX = 1 - 0.022 * rumble * bossEnergy;
      shadowScale = 1.04 - 0.02 * rumble;
      trailColor = '#f59e0b';

      if (isMoving) {
        // Alternating left-right stomp waddle
        rotation += paritySign * 0.13 * arc;
        offsetY -= arc * 7.2;
        scaleY += 0.05 * arc;
        scaleX -= 0.04 * arc;
        shadowScale -= 0.15 * arc;
      } else if (landBounce > 0) {
        // Heavy landing squash + grounded dust impact
        scaleX += 0.16 * landBounce;
        scaleY -= 0.14 * landBounce;
        shadowScale += 0.16 * landBounce;
      }
      break;
    }

    case 'VEHICLE': {
      // Wheeled Vehicular Chassis Rumble + Electric Spark Bounce (#100 Volt-Skid, #101 Neon-Drift, #102 Velo-Prime):
      // Tires stay firmly grounded with snappy high-RPM engine-idle vibration, crisp acceleration lean,
      // and electric spark suspension bounce (never bipedal hopping or floating).
      const rumble = Math.sin(t * 24 * bossEnergy);
      const revPulse = Math.pow(Math.max(0, Math.sin(t * 4.4 * bossEnergy)), 4);
      const stageTightness = speciesId === 102 ? 0.78 : speciesId === 101 ? 0.9 : 1.05;
      offsetY = -(Math.abs(rumble) * 0.75 + revPulse * 1.65) * stageTightness * bossEnergy;
      scaleY = 1 + (rumble * 0.016 + revPulse * 0.032) * stageTightness * bossEnergy;
      scaleX = 1 - (rumble * 0.012 + revPulse * 0.02) * stageTightness * bossEnergy;
      rotation = Math.sin(t * 12 * bossEnergy) * 0.012 * stageTightness;
      shadowScale = 1.02 - revPulse * 0.03;
      trailColor =
        speciesId === 102
          ? '#FF2E93'
          : speciesId === 101
            ? '#22d3ee'
            : '#f472b6';

      // Crisp occasional electric ignition spark micro-jolt
      if (Math.sin(t * 7.6) > 0.935) {
        glitchOffsetX = (Math.sin(t * 97) >= 0 ? 1 : -1) * 1.5;
      }

      if (isMoving) {
        // Low-slung road-hugging acceleration lean + electric spark suspension ripple
        const wheelRipple = Math.abs(Math.sin(p * Math.PI * 2));
        const launchPitch = Math.sin(p * Math.PI * 1.35);
        skewX = -leanDir * 0.135 * arc;
        rotation += -leanDir * 0.045 * launchPitch;
        offsetY -= wheelRipple * 2.1 * stageTightness + arc * 1.25;
        scaleX += 0.095 * arc;
        scaleY -= 0.055 * arc;
        shadowScale -= 0.04 * arc;
        showAfterimage =
          speciesId >= 101
            ? p > 0.12 && p < 0.88
            : p > 0.28 && p < 0.72;
      } else if (landBounce > 0) {
        // Crisp tire-grip brake nose-dip & suspension settle
        scaleX += 0.085 * landBounce;
        scaleY -= 0.06 * landBounce;
        rotation += leanDir * 0.048 * landBounce;
        shadowScale += 0.07 * landBounce;
      }
      break;
    }

    case 'ELDRITCH': {
      // Eldritch Cosmic Horror Levitation & Sinuous Tentacle Sway (#125 Tentacle-Tipper):
      // Hypnotic deep-void hover, sinuous writhing tentacle shear, abyssal mantle pulse,
      // and gliding violet-emerald phase-afterimages (never terrestrial walking or quadruped hop).
      const driftX = Math.sin(t * 1.65 * bossEnergy);
      const floatY = Math.sin(t * 2.35 * bossEnergy);
      const writhe = Math.sin(t * 2.9 * bossEnergy + 0.6);
      const mantlePulse = Math.sin(t * 1.9 * bossEnergy);
      offsetX = driftX * 3.4 * bossEnergy;
      offsetY = -6.8 + floatY * 3.6 * bossEnergy;
      skewX = writhe * 0.092 * bossEnergy;
      rotation = Math.cos(t * 1.65 * bossEnergy) * 0.068 * bossEnergy;
      scaleX = 1 + 0.042 * mantlePulse * bossEnergy;
      scaleY = 1 - 0.032 * mantlePulse * bossEnergy;
      alpha = 0.9 + 0.1 * (0.5 + 0.5 * Math.sin(t * 3.1));
      shadowScale = 0.78 + floatY * 0.07;
      trailColor = '#a855f7';

      if (isMoving) {
        // Sinuous levitating void-glide with tentacle whip & violet-emerald phase echoes
        offsetY -= 4.8 * arc;
        rotation += leanDir * 0.12 * arc;
        skewX = -leanDir * 0.135 * arc + Math.sin(p * Math.PI * 2) * 0.055;
        scaleX += 0.075 * arc;
        scaleY -= 0.045 * arc;
        alpha = 0.82 + 0.15 * (1 - arc);
        shadowScale -= 0.11 * arc;
        showAfterimage = true;
      } else if (landBounce > 0) {
        // Buoyant levitating settle (no heavy ground stomp)
        offsetY -= 2.4 * landBounce;
        skewX += paritySign * 0.04 * landBounce;
        alpha = 0.93 + 0.07 * (1 - landBounce);
      }
      break;
    }

    case 'FAB': {
      // Locomotive Chug: rhythmic mechanical piston beat + forward-leaning locomotive roll
      const piston = Math.pow(Math.max(0, Math.sin(t * 6.4 * bossEnergy)), 3);
      offsetY = -piston * 2.8 * bossEnergy;
      scaleY = 1 + piston * 0.062 * bossEnergy;
      scaleX = 1 - piston * 0.035 * bossEnergy;
      rotation = Math.sin(t * 3.2 * bossEnergy) * 0.025;
      shadowScale = 1 - piston * 0.06;
      trailColor = '#cbd5e1';

      if (isMoving) {
        // Forward-leaning locomotive roll with rapid chug oscillation
        const chugOsc = Math.abs(Math.sin(p * Math.PI * 2));
        rotation += leanDir * 0.09 * arc + paritySign * 0.04 * chugOsc;
        offsetY -= chugOsc * 4.8 + arc * 2.5;
        scaleX += 0.07 * arc;
        scaleY -= 0.04 * arc;
        shadowScale -= 0.1 * arc;
      } else if (landBounce > 0) {
        scaleX += 0.11 * landBounce;
        scaleY -= 0.09 * landBounce;
        shadowScale += 0.11 * landBounce;
      }
      break;
    }

    case 'APP':
    case 'OCC': {
      if (speciesId === 10) {
        // Worrywart (OCC Stage 1): Grounded cobalt-blue wart-husk standing on two planted feet,
        // subtle anxious breathing & occasional nervous micro-tremble, crisp stepping gait when moving.
        const tenseBreath = Math.sin(t * 3.8 * bossEnergy);
        offsetX = 0;
        offsetY = 0;
        scaleY = 1 + 0.028 * tenseBreath * bossEnergy;
        scaleX = 1 - 0.02 * tenseBreath * bossEnergy;
        rotation = 0;
        alpha = 1;
        shadowScale = 1 - tenseBreath * 0.025;
        trailColor = '#3b82f6';

        if (isMoving) {
          offsetY -= arc * 5.2;
          rotation += paritySign * 0.08 * arc;
          scaleY += 0.06 * arc;
          scaleX -= 0.04 * arc;
          shadowScale -= 0.14 * arc;
        } else if (landBounce > 0) {
          scaleX += 0.1 * landBounce;
          scaleY -= 0.08 * landBounce;
          shadowScale += 0.1 * landBounce;
        }
        break;
      }

      // Spectral Levitation & Phase-Glide: figure-8 Lissajous drift, ghostly alpha shimmer, afterimages
      const lissX = Math.sin(t * 2.1 * bossEnergy);
      const lissY = Math.sin(t * 4.2 * bossEnergy);
      offsetX = lissX * 3.8 * bossEnergy;
      offsetY = -6.2 + lissY * 3.2 * bossEnergy;
      rotation = Math.cos(t * 2.1 * bossEnergy) * 0.075 * bossEnergy;
      scaleY = 1 + 0.035 * Math.sin(t * 3.1);
      scaleX = 1 - 0.025 * Math.sin(t * 3.1);
      alpha = 0.88 + 0.12 * (0.5 + 0.5 * Math.sin(t * 3.6));
      shadowScale = 0.82 + lissY * 0.07;
      trailColor = archetype === 'APP' ? '#818cf8' : '#d946ef';

      if (isMoving) {
        offsetY -= 4.5 * arc;
        rotation += leanDir * 0.14 * arc;
        skewX = -leanDir * 0.11 * arc;
        alpha = 0.8 + 0.16 * (1 - arc);
        shadowScale -= 0.12 * arc;
        showAfterimage = true;
      } else if (landBounce > 0) {
        offsetY -= 2.0 * landBounce;
        alpha = 0.92 + 0.08 * (1 - landBounce);
      }
      break;
    }

    case 'GLI': {
      // High-Freq Wing Buzz & Glitch-Dart: rapid flutter hover + periodic RGB glitch snap + darting bank
      const buzz = Math.sin(t * 25 * bossEnergy);
      offsetY = -5.5 + buzz * 2.3 * bossEnergy;
      scaleX = 1 + Math.sin(t * 28) * 0.028;
      scaleY = 1 - Math.sin(t * 28) * 0.024;
      rotation = Math.sin(t * 5.2) * 0.05;
      shadowScale = 0.84 + buzz * 0.04;
      trailColor = '#f472b6';

      // Periodic horizontal RGB glitch-jitter snap (~every 1.6-2s)
      const snapGate = Math.sin(t * 3.7);
      if (snapGate > 0.945) {
        glitchOffsetX = (Math.sin(t * 113) >= 0 ? 1 : -1) * 3.6;
      }

      if (isMoving) {
        rotation += leanDir * 0.19 * arc;
        offsetY -= 3.5 * arc;
        scaleX += 0.1 * arc;
        scaleY -= 0.06 * arc;
        glitchOffsetX = Math.sin(t * 54) * 2.4;
        shadowScale -= 0.1 * arc;
        showAfterimage = true;
      } else if (landBounce > 0) {
        scaleX += 0.08 * landBounce;
        scaleY -= 0.07 * landBounce;
      }
      break;
    }

    case 'DAT': {
      // Cyber Hover-March: stable holographic hover-hum + disciplined swift hover-stride with forward bank
      const hum = Math.sin(t * 3.2 * bossEnergy);
      offsetY = -3.6 + hum * 2.5 * bossEnergy;
      scaleY = 1 + 0.032 * hum;
      scaleX = 1 - 0.018 * hum;
      shadowScale = 0.9 + hum * 0.05;
      trailColor = '#38bdf8';

      if (isMoving) {
        offsetY -= arc * 5.5;
        rotation += leanDir * 0.13 * arc;
        scaleY += 0.06 * arc;
        scaleX -= 0.03 * arc;
        shadowScale -= 0.14 * arc;
        showAfterimage = p > 0.12 && p < 0.88;
      } else if (landBounce > 0) {
        scaleX += 0.1 * landBounce;
        scaleY -= 0.08 * landBounce;
        shadowScale += 0.08 * landBounce;
      }
      break;
    }

    case 'ORI': {
      // Radiant Origin Hover: serene divine levitation with gentle golden pulse
      const hover = Math.sin(t * 2.5 * bossEnergy);
      offsetY = -5.5 + hover * 3.4 * bossEnergy;
      rotation = Math.sin(t * 1.6 * bossEnergy) * 0.05;
      scaleY = 1 + 0.036 * hover;
      scaleX = 1 - 0.022 * hover;
      shadowScale = 0.88 + hover * 0.06;
      trailColor = '#2dd4bf';
      if (isMoving) {
        offsetY -= arc * 6.5;
        rotation += leanDir * 0.11 * arc;
        showAfterimage = p > 0.15 && p < 0.85;
      }
      break;
    }

    case 'VIR': {
      if (speciesId === 131) {
        // Mandate-Aegis (#131 VIR/FAB Legend): Grounded armored sovereign knight with
        // stately chest-plate poise, crimson VIR vein pulse, and heavy measured stride.
        const poise = Math.sin(t * 2.2 * bossEnergy);
        offsetY = 0;
        scaleY = 1 + 0.024 * poise * bossEnergy;
        scaleX = 1 - 0.015 * poise * bossEnergy;
        rotation = Math.sin(t * 1.1 * bossEnergy) * 0.014;
        shadowScale = 1.03 - 0.018 * poise;
        trailColor = '#d4a017';
        if (Math.sin(t * 4.1) > 0.955) {
          glitchOffsetX = (Math.sin(t * 83) >= 0 ? 1 : -1) * 1.6;
        }
        if (isMoving) {
          offsetY -= arc * 5.8;
          rotation += paritySign * 0.065 * arc;
          scaleY += 0.04 * arc;
          scaleX -= 0.025 * arc;
          shadowScale -= 0.12 * arc;
          showAfterimage = p > 0.2 && p < 0.8;
        } else if (landBounce > 0) {
          scaleX += 0.12 * landBounce;
          scaleY -= 0.1 * landBounce;
          shadowScale += 0.12 * landBounce;
        }
        break;
      }

      // Volatile Virus Twitch: menacing cyber-pulse + sharp glitch jitter + lunge
      const pulse = Math.sin(t * 5.2 * bossEnergy);
      offsetY = -3.2 + pulse * 2.2 * bossEnergy;
      scaleX = 1 + 0.04 * pulse;
      scaleY = 1 - 0.03 * pulse;
      shadowScale = 0.92 + pulse * 0.04;
      trailColor = '#f43f5e';
      if (Math.sin(t * 5.4) > 0.91) {
        glitchOffsetX = (Math.sin(t * 97) >= 0 ? 1 : -1) * 3.2;
      }
      if (isMoving) {
        rotation += leanDir * 0.15 * arc;
        offsetY -= arc * 6.5;
        showAfterimage = true;
      }
      break;
    }

    case 'WRD':
    default: {
      // Reptilian Stride & Arcane Sway: alert head-bob breathing + sprightly alternating stride hop
      const bob = Math.sin(t * 3.6 * bossEnergy);
      offsetY = bob * 1.5 * bossEnergy;
      scaleY = 1 + 0.042 * bob * bossEnergy;
      scaleX = 1 - 0.026 * bob * bossEnergy;
      rotation = Math.sin(t * 1.9 * bossEnergy) * 0.045;
      shadowScale = 0.98 - bob * 0.03;
      trailColor = '#f97316';

      if (isMoving) {
        // Sprightly alternating stride hop
        offsetY -= arc * 10.8;
        rotation += paritySign * 0.115 * arc;
        scaleY += 0.1 * arc;
        scaleX -= 0.06 * arc;
        shadowScale -= 0.24 * arc;
      } else if (landBounce > 0) {
        scaleX += 0.14 * landBounce;
        scaleY -= 0.12 * landBounce;
        shadowScale += 0.13 * landBounce;
      }
      break;
    }
  }

  return {
    offsetX,
    offsetY,
    scaleX: Math.max(0.55, scaleX),
    scaleY: Math.max(0.55, scaleY),
    rotation,
    skewX,
    alpha: clamp01(alpha),
    shadowScale: Math.max(0.45, Math.min(1.45, shadowScale)),
    glitchOffsetX,
    showAfterimage,
    trailColor,
  };
}

/**
 * Returns archetype-tuned ambient idle & footstep/wake particle styling for all 11 lines + Final Boss.
 */
export function getMonsterParticleStyle(
  speciesId: number,
  isFinalBoss = false,
  bossPhase: 1 | 2 | 3 = 1,
): MonsterParticleStyle {
  const archetype = getMonsterArchetype(speciesId, isFinalBoss);
  switch (archetype) {
    case 'FINAL_BOSS':
      return {
        idleColors:
          bossPhase >= 3
            ? ['#f43f5e', '#fde047', '#fb7185']
            : ['#f43f5e', '#facc15', '#a855f7'],
        stepColors: ['#f43f5e', '#facc15', '#fb923c'],
        idleInterval: bossPhase >= 3 ? 0.18 : bossPhase === 2 ? 0.28 : 0.42,
        idleMotion: 'overlord',
        stepCount: 9,
      };
    case 'FLO':
      return {
        idleColors: ['#22d3ee', '#67e8f9', '#a5f3fc'],
        stepColors: ['#22d3ee', '#38bdf8', '#cffafe'],
        idleInterval: 0.72,
        idleMotion: 'bubble',
        stepCount: 4,
      };
    case 'HEA':
      return {
        idleColors: ['#fb923c', '#f97316', '#fde047'],
        stepColors: ['#fb923c', '#ef4444', '#facc15'],
        idleInterval: 0.58,
        idleMotion: 'ember',
        stepCount: 4,
      };
    case 'VOL':
      if (speciesId === 1) {
        return {
          idleColors: ['#fde047', '#fef08a', '#38bdf8', '#22d3ee'],
          stepColors: ['#fde047', '#fef08a', '#38bdf8', '#22d3ee'],
          idleInterval: 0.62,
          idleMotion: 'spark',
          stepCount: 5,
        };
      }
      return {
        idleColors: ['#facc15', '#38bdf8', '#2563eb'],
        stepColors: ['#facc15', '#38bdf8', '#2563eb'],
        idleInterval: 0.62,
        idleMotion: 'spark',
        stepCount: 5,
      };
    case 'BIO':
      if (speciesId === 155) {
        return {
          idleColors: ['#34d399', '#facc15', '#a3e635', '#fef08a'],
          stepColors: ['#34d399', '#facc15', '#4ade80'],
          idleInterval: 0.62,
          idleMotion: 'glint',
          stepCount: 6,
        };
      }
      return {
        idleColors: ['#a3e635', '#34d399', '#c084fc'],
        stepColors: ['#a3e635', '#4ade80', '#bef264'],
        idleInterval: 0.78,
        idleMotion: 'spore',
        stepCount: 5,
      };
    case 'MIN':
      return {
        idleColors: ['#fde047', '#f59e0b', '#e2e8f0'],
        stepColors: ['#d97706', '#f59e0b', '#94a3b8'],
        idleInterval: 0.92,
        idleMotion: 'glint',
        stepCount: 5,
      };
    case 'VEHICLE':
      if (speciesId === 102) {
        return {
          idleColors: ['#FF2E93', '#ff77b7', '#facc15'],
          stepColors: ['#FF2E93', '#facc15', '#ff77b7'],
          idleInterval: 0.42,
          idleMotion: 'spark',
          stepCount: 6,
        };
      }
      if (speciesId === 101) {
        return {
          idleColors: ['#ec4899', '#22d3ee', '#fde047'],
          stepColors: ['#22d3ee', '#ec4899', '#bef264'],
          idleInterval: 0.46,
          idleMotion: 'spark',
          stepCount: 6,
        };
      }
      return {
        idleColors: ['#f472b6', '#22d3ee', '#fde047'],
        stepColors: ['#f472b6', '#22d3ee', '#a3e635'],
        idleInterval: 0.52,
        idleMotion: 'spark',
        stepCount: 5,
      };
    case 'ELDRITCH':
      return {
        idleColors: ['#a855f7', '#34d399', '#7c3aed', '#2dd4bf'],
        stepColors: ['#a855f7', '#10b981', '#c084fc', '#34d399'],
        idleInterval: 0.52,
        idleMotion: 'wisp',
        stepCount: 5,
      };
    case 'FAB':
      return {
        idleColors: ['#cbd5e1', '#94a3b8', '#e2e8f0'],
        stepColors: ['#e2e8f0', '#94a3b8', '#2dd4bf'],
        idleInterval: 0.54,
        idleMotion: 'steam',
        stepCount: 5,
      };
    case 'APP':
      return {
        idleColors: ['#818cf8', '#c4b5fd', '#22d3ee'],
        stepColors: ['#818cf8', '#a5b4fc', '#67e8f9'],
        idleInterval: 0.68,
        idleMotion: 'wisp',
        stepCount: 4,
      };
    case 'OCC':
      if (speciesId === 10) {
        return {
          idleColors: ['#3b82f6', '#f43f5e', '#60a5fa'],
          stepColors: ['#3b82f6', '#2563eb', '#fb7185'],
          idleInterval: 0.68,
          idleMotion: 'wisp',
          stepCount: 4,
        };
      }
      return {
        idleColors: ['#d946ef', '#c084fc', '#facc15'],
        stepColors: ['#d946ef', '#a855f7', '#e879f9'],
        idleInterval: 0.72,
        idleMotion: 'wisp',
        stepCount: 4,
      };
    case 'GLI':
      return {
        idleColors: ['#f472b6', '#22d3ee', '#e879f9'],
        stepColors: ['#f472b6', '#22d3ee', '#facc15'],
        idleInterval: 0.52,
        idleMotion: 'glitch',
        stepCount: 5,
      };
    case 'DAT':
      return {
        idleColors: ['#38bdf8', '#7dd3fc', '#bae6fd'],
        stepColors: ['#38bdf8', '#22d3ee', '#e0f2fe'],
        idleInterval: 0.68,
        idleMotion: 'data',
        stepCount: 4,
      };
    case 'ORI':
      return {
        idleColors: ['#2dd4bf', '#fde047', '#ffffff'],
        stepColors: ['#2dd4bf', '#facc15', '#99f6e4'],
        idleInterval: 0.56,
        idleMotion: 'rune',
        stepCount: 5,
      };
    case 'VIR':
      if (speciesId === 131) {
        return {
          idleColors: ['#f8fafc', '#d4a017', '#ef4444'],
          stepColors: ['#d4a017', '#f8fafc', '#ef4444'],
          idleInterval: 0.58,
          idleMotion: 'spark',
          stepCount: 5,
        };
      }
      return {
        idleColors: ['#f43f5e', '#a855f7', '#fb7185'],
        stepColors: ['#f43f5e', '#c084fc', '#fda4af'],
        idleInterval: 0.52,
        idleMotion: 'glitch',
        stepCount: 5,
      };
    case 'WRD':
    default: {
      return {
        idleColors: ['#ef4444', '#fb923c', '#fde047'],
        stepColors: ['#dc2626', '#fb923c', '#facc15'],
        idleInterval: 0.74,
        idleMotion: 'rune',
        stepCount: 4,
      };
    }
  }
}

/**
 * Shared lightweight CSS keyframes for lively archetype-tailored Idle animations
 * in Title Screen showcase, First-Delve Starter Selection, and In-Run Stats Menu (P).
 */
export const MONSTER_UI_ANIM_STYLE_ID = 'pngmon-archetype-idle-anims';

export const MONSTER_UI_ANIM_CSS = `
@keyframes pngmon-idle-float {
  0%, 100% { transform: translateY(0px) rotate(-2deg) scale(1.02, 0.98); }
  50% { transform: translateY(-7px) rotate(2.5deg) scale(0.97, 1.03); }
}
@keyframes pngmon-idle-slither {
  0%, 100% { transform: translateX(-2px) skewX(-5deg) scale(0.99, 1.02); }
  50% { transform: translateX(2px) skewX(5deg) scale(1.02, 0.98); }
}
@keyframes pngmon-idle-prowl {
  0%, 100% { transform: translateY(0px) scale(1.04, 0.95); }
  45% { transform: translateY(-3px) scale(0.97, 1.04); }
  48% { transform: translate(-2px, -3px) scale(0.97, 1.04); }
  52% { transform: translate(2px, -3px) scale(0.97, 1.04); }
  56% { transform: translateY(-3px) scale(0.97, 1.04); }
}
@keyframes pngmon-idle-hop {
  0%, 100% { transform: translateY(0px) scale(1.06, 0.93); }
  45% { transform: translateY(-5px) scale(0.95, 1.06); }
  75% { transform: translateY(1px) scale(1.07, 0.92); }
}
@keyframes pngmon-idle-stomp {
  0%, 100% { transform: translateY(0px) scale(1.03, 0.97); }
  50% { transform: translateY(-2px) scale(0.98, 1.03); }
}
@keyframes pngmon-idle-chug {
  0%, 100% { transform: translateY(0px) scale(1.02, 0.98); }
  20% { transform: translateY(-3px) scale(0.97, 1.05); }
  40% { transform: translateY(0px) scale(1.03, 0.97); }
  60% { transform: translateY(-2.5px) scale(0.98, 1.04); }
  80% { transform: translateY(0px) scale(1.01, 0.99); }
}
@keyframes pngmon-idle-vehicle {
  0%, 100% { transform: translateY(0px) scale(1.015, 0.985); }
  12% { transform: translateY(-1px) scale(0.99, 1.015); }
  25% { transform: translateY(0px) scale(1.02, 0.98); }
  38% { transform: translateY(-2px) skewX(-2deg) scale(0.985, 1.025); }
  50% { transform: translateY(0px) scale(1.015, 0.985); }
  64% { transform: translateY(-1px) scale(0.99, 1.015); }
  76% { transform: translate(1px, -0.5px) scale(1.01, 0.99); }
  88% { transform: translate(-1px, -1px) scale(0.99, 1.015); }
}
@keyframes pngmon-idle-phase {
  0% { transform: translate(0px, -2px) rotate(-2deg); opacity: 0.96; }
  25% { transform: translate(3.5px, -7px) rotate(2.5deg); opacity: 0.86; }
  50% { transform: translate(0px, -4px) rotate(1.5deg); opacity: 1; }
  75% { transform: translate(-3.5px, -8px) rotate(-3deg); opacity: 0.88; }
  100% { transform: translate(0px, -2px) rotate(-2deg); opacity: 0.96; }
}
@keyframes pngmon-idle-eldritch {
  0% { transform: translate(0px, -3px) skewX(-3.5deg) rotate(-2deg) scale(1.02, 0.98); opacity: 0.96; }
  25% { transform: translate(3px, -8px) skewX(3deg) rotate(2.5deg) scale(0.98, 1.03); opacity: 0.9; }
  50% { transform: translate(0px, -5px) skewX(4deg) rotate(1.5deg) scale(1.03, 0.97); opacity: 1; }
  75% { transform: translate(-3px, -9px) skewX(-3deg) rotate(-2.5deg) scale(0.98, 1.02); opacity: 0.91; }
  100% { transform: translate(0px, -3px) skewX(-3.5deg) rotate(-2deg) scale(1.02, 0.98); opacity: 0.96; }
}
@keyframes pngmon-idle-buzz {
  0%, 100% { transform: translate(0px, -3px) scale(1, 1); }
  12% { transform: translate(0px, -6px) scale(1.02, 0.98); }
  25% { transform: translate(0px, -3px) scale(0.99, 1.01); }
  37% { transform: translate(0px, -6px) scale(1.02, 0.98); }
  48% { transform: translate(3px, -4px) scale(1.01, 0.99); }
  52% { transform: translate(-3px, -5px) scale(0.99, 1.01); }
  62% { transform: translate(0px, -3px) scale(1, 1); }
  75% { transform: translate(0px, -6px) scale(1.02, 0.98); }
  87% { transform: translate(0px, -3px) scale(0.99, 1.01); }
}
@keyframes pngmon-idle-hover {
  0%, 100% { transform: translateY(-1px) scale(0.99, 1.02); }
  50% { transform: translateY(-6px) scale(1.01, 0.99); }
}
@keyframes pngmon-idle-stride {
  0%, 100% { transform: translateY(0px) rotate(-1.5deg) scale(1.03, 0.97); }
  50% { transform: translateY(-4px) rotate(1.8deg) scale(0.98, 1.03); }
}
@keyframes pngmon-idle-worry {
  0%, 72%, 100% { transform: translate(0px, 0px) scale(1.01, 0.99); }
  36% { transform: translate(0px, -1px) scale(0.99, 1.02); }
  76% { transform: translate(-1.5px, 0px) scale(0.99, 1.01); }
  80% { transform: translate(1.5px, -0.5px) scale(1.01, 0.99); }
  84% { transform: translate(-1.2px, 0px) scale(0.99, 1.01); }
  88% { transform: translate(1px, 0px) scale(1, 1); }
}
`;

export function ensureMonsterUiAnimStyles(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(MONSTER_UI_ANIM_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = MONSTER_UI_ANIM_STYLE_ID;
  style.textContent = MONSTER_UI_ANIM_CSS;
  document.head.appendChild(style);
}

export function getMonsterUiIdleAnimation(
  speciesId: number,
  delaySec = 0,
): {animation: string; transformOrigin: string} {
  const sp = getSpecies(speciesId);
  const line: ElementType = sp.lineType;
  const delay = delaySec > 0 ? ` ${delaySec.toFixed(2)}s` : '';

  if (isVehicleLineSpecies(speciesId)) {
    return {
      animation: `pngmon-idle-vehicle 1.15s ease-in-out${delay} infinite`,
      transformOrigin: 'center bottom',
    };
  }
  if (isEldritchCosmicSpecies(speciesId)) {
    return {
      animation: `pngmon-idle-eldritch 3.4s ease-in-out${delay} infinite`,
      transformOrigin: 'center center',
    };
  }

  switch (line) {
    case 'FLO':
      return {
        animation: `pngmon-idle-float 2.6s ease-in-out${delay} infinite`,
        transformOrigin: 'center bottom',
      };
    case 'HEA':
      return {
        animation: `pngmon-idle-slither 1.75s ease-in-out${delay} infinite`,
        transformOrigin: 'center bottom',
      };
    case 'VOL':
      return {
        animation: `pngmon-idle-prowl 1.85s ease-in-out${delay} infinite`,
        transformOrigin: 'center bottom',
      };
    case 'BIO':
      if (speciesId === 155) {
        return {
          animation: `pngmon-idle-stomp 2.8s ease-in-out${delay} infinite`,
          transformOrigin: 'center bottom',
        };
      }
      return {
        animation: `pngmon-idle-hop 1.95s ease-in-out${delay} infinite`,
        transformOrigin: 'center bottom',
      };
    case 'MIN':
      return {
        animation: `pngmon-idle-stomp 2.8s ease-in-out${delay} infinite`,
        transformOrigin: 'center bottom',
      };
    case 'FAB':
      return {
        animation: `pngmon-idle-chug 1.5s ease-in-out${delay} infinite`,
        transformOrigin: 'center bottom',
      };
    case 'APP':
    case 'OCC':
      if (speciesId === 10) {
        return {
          animation: `pngmon-idle-worry 2.4s ease-in-out${delay} infinite`,
          transformOrigin: 'center bottom',
        };
      }
      return {
        animation: `pngmon-idle-phase 3.1s ease-in-out${delay} infinite`,
        transformOrigin: 'center center',
      };
    case 'GLI':
      return {
        animation: `pngmon-idle-buzz 1.25s linear${delay} infinite`,
        transformOrigin: 'center center',
      };
    case 'DAT':
    case 'ORI':
      return {
        animation: `pngmon-idle-hover 2.3s ease-in-out${delay} infinite`,
        transformOrigin: 'center bottom',
      };
    case 'VIR':
      if (speciesId === 131) {
        return {
          animation: `pngmon-idle-stomp 2.6s ease-in-out${delay} infinite`,
          transformOrigin: 'center bottom',
        };
      }
      return {
        animation: `pngmon-idle-buzz 1.4s linear${delay} infinite`,
        transformOrigin: 'center center',
      };
    case 'WRD':
    default:
      return {
        animation: `pngmon-idle-stride 2.1s ease-in-out${delay} infinite`,
        transformOrigin: 'center bottom',
      };
  }
}
