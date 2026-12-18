// tslint:disable
/* eslint-disable */
/**
 * PNGMon Core — Complete 155-PNGMon Roster (#1–#155 + God Boss #999),
 * Evolution Metadata, Role-Based Stat Growth Formulas & Encounter Tier Pools.
 * Zero outbound dependencies outside `src/pngmon-core/`.
 */
import {
  FINAL_BOSS_SPRITE_META,
  MONSTER_SPRITE_META,
  SPECIES_STATIC_ASSET_ID,
} from './constants';
import {getDefaultHealMove} from './skills';
import {
  AssetHeightKey,
  AssetWidthKey,
  AttackCategory,
  ElementType,
  LINE_VISUALS,
  MonsterMoveSet,
  MonsterRole,
  RarityCategory,
  RawMonsterStats,
  ROLE_GROWTH_PROFILES,
  SnipDifficulty,
} from './types';

export const ROSTER_VERSION = '2.2-full-155';
export const MAX_MONSTER_LEVEL = 100;
export const FINAL_BOSS_SPECIES_ID = 999;
export const FINAL_BOSS_ASSET_ID = 'new_asset_1796432241064';
export const EVOLVE_STAGE2_LEVEL = 15;
export const EVOLVE_2STAGE_LEVEL = 22;
export const EVOLVE_STAGE3_LEVEL = 30;
export const EMBRAURA_SPECIES_ID = 44;
export const EMBRAURA_BRANCH_IDS: number[] = [
  45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55,
];
export const GOD_PHASE_IDS: number[] = [149, 150, 151];
export const UNTAMEABLE_SPECIES_IDS: number[] = [...GOD_PHASE_IDS];
export const STARTER_SPECIES_ID = 1;
export const STARTER_CHOICE_IDS: number[] = [1, 4, 7];
export const STARTER_IDS: number[] = STARTER_CHOICE_IDS;
export const PLAYER_BASE_HP_OFFSET = 0;

export interface MonsterSpecies {
  id: number;
  name: string;
  concept: string;
  lineType: ElementType;
  types: ElementType[];
  stage: 1 | 2 | 3;
  stageLabel: string;
  rarityCategory: RarityCategory;
  role: MonsterRole;
  snipDifficulty: SnipDifficulty;
  evoLvlRaw: string | null;
  evoLevel: number | null;
  evolvesToId: number | null;
  evolvesToChoices?: number[];
  isProceduralSprite: boolean;
  raw: RawMonsterStats;
  baseHpStat: number;
  baseHp: number;
  baseStr: number;
  baseInt: number;
  baseAtk: number;
  attackCategory: AttackCategory;
  baseDef: number;
  baseWil: number;
  baseSpd: number;
  bst: number;
  spriteAssetId: string;
  assetKey: string;
  aspectRatio: number;
  baseFacing: 'right' | 'left';
  widthConfigKey: AssetWidthKey;
  heightConfigKey: AssetHeightKey;
  color: string;
  accentColor: string;
  moves: MonsterMoveSet;
}

const BESPOKE_33_OVERRIDES: Record<
  number,
  {
    spriteAssetId: string;
    lineType: ElementType;
    concept: string;
    snipDifficulty: SnipDifficulty;
    moves: MonsterMoveSet;
  }
> = {
  1: {
    spriteAssetId: 'volt_monster',
    lineType: 'VOL',
    concept: 'Armored pale-yellow & electric-cyan baby guardian lion cub',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Static Nip'},
      elemental: {name: 'Jolt Bolt'},
      support: {name: 'Charge Up', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  2: {
    spriteAssetId: 'thundera',
    lineType: 'VOL',
    concept: 'Power-grid pylon thunderstorm big cat',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Volt Claw'},
      elemental: {name: 'Arc Surge'},
      support: {name: 'Overclock', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  3: {
    spriteAssetId: 'cerbevolt',
    lineType: 'VOL',
    concept: 'Three-headed transformer Lion Cerberus',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Tri-Fang Slam'},
      elemental: {name: 'Aegis Thunder'},
      support: {name: 'Storm Guard', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  4: {
    spriteAssetId: 'flow_monster',
    lineType: 'FLO',
    concept: '8-bit byte-tentacle cuttlefish',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Tentacle Tap'},
      elemental: {name: 'Ink Stream'},
      support: {name: 'Phase Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  5: {
    spriteAssetId: 'mire_pupa',
    lineType: 'FLO',
    concept: 'Hypnotic strobe-mantle cyber-cuttlefish',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Mire Lash'},
      elemental: {name: 'Silt Surge'},
      support: {name: 'Cocoon Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  6: {
    spriteAssetId: 'abyss_mimetos',
    lineType: 'FLO',
    concept: 'Deep-sea mimicry cuttlekraken leviathan',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Abyssal Crush'},
      elemental: {name: 'Tidal Hex'},
      support: {name: 'Deep Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  7: {
    spriteAssetId: 'mineral_monster',
    lineType: 'MIN',
    concept: 'Cracked basalt crystal-core geode hatchling',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Pebble Bash'},
      elemental: {name: 'Quartz Shard'},
      support: {name: 'Rock Shell', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  8: {
    spriteAssetId: 'prism_shell',
    lineType: 'MIN',
    concept: 'Refractive crystal-carapace prism tortoise',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Facet Ram'},
      elemental: {name: 'Prism Spike'},
      support: {name: 'Crystal Guard', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  9: {
    spriteAssetId: 'bismuth_titan',
    lineType: 'MIN',
    concept: 'Iridescent hopper-crystal industrial titan',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Monolith Slam'},
      elemental: {name: 'Lattice Beam'},
      support: {name: 'Core Bastion', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  10: {
    spriteAssetId: 'occult_monster',
    lineType: 'OCC',
    concept:
      'Cobalt-blue husk covered in living worry-warts & writhing anxiety tendrils',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Hex Tap'},
      elemental: {name: 'Dread Sigil'},
      support: {name: 'Astral Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  11: {
    spriteAssetId: 'watch_phobe',
    lineType: 'OCC',
    concept: 'Surveillance-cloak CCTV camera phantom',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Omen Claw'},
      elemental: {name: 'Phobia Pulse'},
      support: {name: 'Wick Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  12: {
    spriteAssetId: 'trauma_cress',
    lineType: 'OCC',
    concept: 'Overgrown mossy-ruins watercress guardian',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Bramble Rend'},
      elemental: {name: 'Curse Vine'},
      support: {name: 'Dark Bloom', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  19: {
    spriteAssetId: 'glitch_monster',
    lineType: 'GLI',
    concept: 'Minimalist RGB glitch cyber-wasp nymph',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Byte Nip'},
      elemental: {name: 'Jitter Ray'},
      support: {name: 'Patch Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  20: {
    spriteAssetId: 'swarm_bit',
    lineType: 'GLI',
    concept: 'Network-linked cyber-wasp hive swarm',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Hive Sting'},
      elemental: {name: 'Corrupt Pulse'},
      support: {name: 'Sync Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  21: {
    spriteAssetId: 'overload_wasp',
    lineType: 'GLI',
    concept: 'DDoS error-glyph cyber-wasp dreadnought',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Surge Stinger'},
      elemental: {name: 'Null Swarm'},
      support: {name: 'System Restore', kind: 'HEAL', label: 'Heal'},
    },
  },
  22: {
    spriteAssetId: 'bio_monster',
    lineType: 'BIO',
    concept: 'Whimsical cyber-jester spore frog',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Cheek Slap'},
      elemental: {name: 'Spore Spit'},
      support: {name: 'Bio Mend', kind: 'HEAL', label: 'Heal'},
    },
  },
  23: {
    spriteAssetId: 'smug_amphib',
    lineType: 'BIO',
    concept: 'Sly rune-collared horned cyber-amphibian',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Tongue Whip'},
      elemental: {name: 'Venom Hex'},
      support: {name: 'Bog Regen', kind: 'HEAL', label: 'Heal'},
    },
  },
  24: {
    spriteAssetId: 'rage_reptoid',
    lineType: 'BIO',
    concept: 'Hulking berserker occult cyber-reptoid',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Fury Maul'},
      elemental: {name: 'Dread Bloom'},
      support: {name: 'Apex Surge', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  28: {
    spriteAssetId: 'heat_monster',
    lineType: 'HEA',
    concept: 'Agile crimson flaming serpent hatchling',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Cinder Fang'},
      elemental: {name: 'Spark Spit'},
      support: {name: 'Heat Up', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  29: {
    spriteAssetId: 'ember_cycle',
    lineType: 'HEA',
    concept: 'Blazing molten-ring serpent ouroboros',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Wheel Burn'},
      elemental: {name: 'Magma Loop'},
      support: {name: 'Nitro Spark', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  30: {
    spriteAssetId: 'spectre_coil',
    lineType: 'HEA',
    concept: 'Ectoplasmic knotted flame-coil ouroboros',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Phantom Coil'},
      elemental: {name: 'Wraith Flare'},
      support: {name: 'Soul Overdrive', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  31: {
    spriteAssetId: 'fabricated_monster',
    lineType: 'FAB',
    concept: 'Mechanical steel rail-caboose alligator',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Clamp Bite'},
      elemental: {name: 'Piston Pulse'},
      support: {name: 'Auto Weld', kind: 'HEAL', label: 'Heal'},
    },
  },
  32: {
    spriteAssetId: 'bellows_bask',
    lineType: 'FAB',
    concept: 'Riveted boiler-plate alligator locomotive',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Forge Chomp'},
      elemental: {name: 'Steam Wisp'},
      support: {name: 'Nano Repair', kind: 'HEAL', label: 'Heal'},
    },
  },
  33: {
    spriteAssetId: 'phantom_motive',
    lineType: 'FAB',
    concept: 'Haunted steam-locomotive alligator juggernaut',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Rail Ram'},
      elemental: {name: 'Ghost Engine'},
      support: {name: 'Full Steam', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  56: {
    spriteAssetId: 'apparition_monster',
    lineType: 'APP',
    concept: 'Shadowy crimson-haired spectral goblin',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Mist Swipe'},
      elemental: {name: 'Fade Wisp'},
      support: {name: 'Phase Shift', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  57: {
    spriteAssetId: 'obsess_gaze',
    lineType: 'APP',
    concept: 'Hypnotic crimson-haired occult hobgoblin',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Glare Rend'},
      elemental: {name: 'Null Stare'},
      support: {name: 'Focus Hex', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  58: {
    spriteAssetId: 'vex_control',
    lineType: 'APP',
    concept: 'Arcane-ring spectral goblin matron phantom',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Shadow Lash'},
      elemental: {name: 'Arcane Sigil'},
      support: {name: 'Veil Surge', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  82: {
    spriteAssetId: 'ward_monster',
    lineType: 'WRD',
    concept: 'Crimson red bearded dragon wizard hatchling wielding fireball',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Staff Bonk'},
      elemental: {name: 'Rune Bolt'},
      support: {name: 'Ward Shield', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  83: {
    spriteAssetId: 'beard_barrier',
    lineType: 'WRD',
    concept: 'Ruby-red bearded dragon with puffed flame frill & hex barriers',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Aegis Ram'},
      elemental: {name: 'Hearth Ward'},
      support: {name: 'Rune Wall', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  84: {
    spriteAssetId: 'vermilion_sage',
    lineType: 'WRD',
    concept: 'Elder vermilion-red bearded dragon archmage with ward crystals',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Sage Smash'},
      elemental: {name: 'Solar Seal'},
      support: {name: 'Citadel Aura', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  114: {
    spriteAssetId: 'data_monster',
    lineType: 'DAT',
    concept: 'Holographic network-topology cyber-knight',
    snipDifficulty: 'High',
    moves: {
      basic: {name: 'Packet Slash'},
      elemental: {name: 'Logic Lance'},
      support: {name: 'Compile Buff', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
  115: {
    spriteAssetId: 'server_sentinel',
    lineType: 'DAT',
    concept: 'Bipedal LED blade-rack server sentinel',
    snipDifficulty: 'Low',
    moves: {
      basic: {name: 'Rack Strike'},
      elemental: {name: 'Bus Beam'},
      support: {name: 'Firewall', kind: 'BUFF_DEF', label: '+DEF'},
    },
  },
  116: {
    spriteAssetId: 'mainframe_monarch',
    lineType: 'DAT',
    concept: 'Golden-crowned CPU mainframe sovereign',
    snipDifficulty: 'Medium',
    moves: {
      basic: {name: 'Sovereign Blade'},
      elemental: {name: 'Kernel Ray'},
      support: {name: 'Root Overclock', kind: 'BUFF_ATK', label: '+ATK'},
    },
  },
};

type CompactMonsterRow = [
  number,
  string,
  string,
  string,
  MonsterRole,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  string | null,
  string | null,
];

const RAW_155_MONSTERS: CompactMonsterRow[] = [
  [1, 'ShiZap', 'VOL', '3S Base', 'brawler', 65, 65, 38, 47, 37, 48, 300, '14', '2'],
  [2, 'Thundera', 'VOL', 'Stage 2', 'brawler', 85, 95, 58, 62, 61, 59, 420, '28', '3'],
  [3, 'Cerbevolt', 'WRD/VOL', 'Final', 'brawler', 104, 123, 72, 90, 71, 80, 540, null, null],
  [4, 'Squiddybyte-S', 'FLO', '3S Base', 'control', 57, 29, 48, 75, 53, 38, 300, '14', '5'],
  [5, 'Mire-pupa', 'FLO', 'Stage 2', 'control', 81, 57, 59, 93, 79, 51, 420, '28', '6'],
  [6, 'Abyss-Mimetos', 'FLO/OCC', 'Final', 'control', 92, 77, 78, 122, 103, 68, 540, null, null],
  [7, 'Geode-ling', 'MIN', '3S Base', 'tank', 63, 48, 76, 39, 51, 23, 300, '14', '8'],
  [8, 'Prism-shell', 'MIN', 'Stage 2', 'tank', 92, 68, 94, 56, 72, 38, 420, '28', '9'],
  [9, 'Bismuth-Titan', 'DAT/MIN', 'Final', 'tank', 113, 80, 121, 80, 102, 44, 540, null, null],
  [10, 'Worrywart', 'OCC', '3S Base', 'balance', 53, 67, 39, 31, 49, 61, 300, '14', '11'],
  [11, 'Watch-Phobe', 'OCC/APP', 'Stage 2', 'balance', 82, 88, 59, 49, 52, 70, 420, '28', '12'],
  [12, 'Trauma-Cress', 'BIO/OCC', 'Final', 'balance', 95, 125, 78, 52, 82, 98, 540, null, null],
  [13, 'Chromaggro', 'FAB/HEA', '3S Base', 'brawler', 68, 67, 52, 45, 53, 15, 300, '14', '14'],
  [14, 'Magnavile', 'FAB/HEA', 'Stage 2', 'brawler', 94, 83, 81, 52, 80, 30, 420, '28', '15'],
  [15, 'Kiln-fiend', 'FAB/HEA', 'Final', 'brawler', 123, 114, 110, 70, 83, 40, 540, null, null],
  [16, 'Capa-boom', 'VOL', '2S Base', 'gc', 55, 104, 51, 53, 51, 106, 420, '21', '17'],
  [17, 'Plasmodoom', 'HEA/VOL', 'Final', 'gc', 60, 143, 50, 90, 53, 144, 540, null, null],
  [18, 'Buffering Beast', 'OCC/VOL', 'Single', 'control', 95, 83, 104, 103, 93, 62, 540, null, null],
  [19, 'Bit-Tick', 'GLI', '3S Base', 'support', 53, 37, 46, 46, 62, 56, 300, '14', '20'],
  [20, 'Swarm-Bit', 'GLI/BIO', 'Stage 2', 'support', 73, 57, 57, 68, 82, 83, 420, '28', '21'],
  [21, 'Overload-Wasp', 'GLI/BIO', 'Final', 'support', 93, 67, 67, 88, 122, 103, 540, null, null],
  [22, 'Meme-Mirth', 'BIO', '3S Base', 'balance', 64, 74, 46, 28, 51, 37, 300, '14', '23'],
  [23, 'Smug-Amphib', 'BIO/OCC', 'Stage 2', 'control', 89, 101, 72, 38, 72, 48, 420, '28', '24'],
  [24, 'Rage-Reptoid', 'BIO/OCC', 'Final', 'brawler', 118, 127, 90, 45, 92, 68, 540, null, null],
  [25, 'Pixel-Seah', 'FLO', '3S Base', 'control', 50, 40, 40, 50, 60, 60, 300, '14', '26'],
  [26, 'Tide-Hoof', 'FLO', 'Stage 2', 'control', 70, 60, 60, 70, 80, 80, 420, '28', '27'],
  [27, 'Antler-Rune', 'FLO/APP', 'Final', 'control', 90, 70, 70, 90, 110, 110, 540, null, null],
  [28, 'Scorchlisk', 'HEA', '3S Base', 'gc', 30, 80, 30, 50, 30, 80, 300, '14', '29'],
  [29, 'Ember-Cycle', 'HEA', 'Stage 2', 'gc', 50, 100, 50, 70, 50, 100, 420, '28', '30'],
  [30, 'Spectre-Coil', 'HEA/APP', 'Final', 'gc', 70, 120, 70, 70, 120, 90, 540, null, null],
  [31, 'Caboose-Caiman', 'FAB', '3S Base', 'brawler', 50, 60, 40, 40, 60, 50, 300, '14', '32'],
  [32, 'Bellows-Bask', 'FAB/APP', 'Stage 2', 'brawler', 70, 80, 60, 60, 80, 70, 420, '28', '33'],
  [33, 'Phantom-Motive', 'FAB/APP', 'Final', 'brawler', 90, 100, 80, 80, 100, 90, 540, null, null],
  [34, 'Pup-point', 'FLO', '3S Base', 'control', 40, 60, 40, 60, 40, 60, 300, '14', '35'],
  [35, 'Kobe-Collie', 'FLO/HEA', 'Stage 2', 'control', 50, 90, 50, 90, 50, 90, 420, '28', '36'],
  [36, 'Zen-Kobe', 'FLO/HEA', 'Final', 'control', 60, 120, 60, 120, 60, 120, 540, null, null],
  [37, 'Spore-spora', 'BIO', '3S Base', 'balance', 50, 50, 50, 50, 50, 50, 300, '14', '38'],
  [38, 'Amanita-Aura', 'BIO/OCC', 'Stage 2', 'balance', 70, 70, 70, 70, 70, 70, 420, '28', '39'],
  [39, 'Amanita-Core', 'BIO/OCC', 'Final', 'balance', 90, 70, 70, 100, 100, 90, 540, null, null],
  [40, 'Floe-Bit', 'MIN/FLO', '3S Base', 'control', 60, 30, 70, 50, 60, 30, 300, '14', '41'],
  [41, 'Berg-watch', 'MIN/FLO', 'Stage 2', 'control', 80, 40, 100, 70, 90, 40, 420, '28', '42'],
  [42, 'Glaci-goliath', 'MIN/FLO', 'Final', 'control', 110, 50, 130, 100, 110, 40, 540, null, null],
  [43, 'Losthelix', 'DAT', 'DNA Base', 'balance', 50, 50, 50, 50, 50, 50, 300, '14', '44'],
  [44, 'Embraura', 'DAT', 'Stage 2', 'balance', 80, 70, 70, 60, 70, 70, 420, '28+choice', '45-55'],
  [45, 'Omnifirm', 'DAT', 'Stage 3', 'balance', 90, 90, 90, 90, 90, 90, 540, null, null],
  [46, 'Corpsehermit', 'DAT/FLO', 'Stage 3', 'control', 100, 70, 80, 120, 110, 60, 540, null, null],
  [47, 'Thermosaur', 'DAT/HEA', 'Stage 3', 'brawler', 90, 120, 80, 80, 80, 90, 540, null, null],
  [48, 'Platyvolt', 'DAT/VOL', 'Stage 3', 'balance', 80, 100, 70, 90, 70, 130, 540, null, null],
  [49, 'Talpterra', 'DAT/MIN', 'Stage 3', 'tank', 110, 90, 140, 60, 100, 40, 540, null, null],
  [50, 'Elephantogeno', 'DAT/BIO', 'Stage 3', 'tank', 140, 90, 100, 60, 100, 50, 540, null, null],
  [51, 'Ewekorn', 'DAT/FAB', 'Stage 3', 'gc', 70, 140, 60, 90, 60, 120, 540, null, null],
  [52, 'Scoloborous', 'DAT/GLI', 'Stage 3', 'control', 80, 60, 80, 130, 110, 80, 540, null, null],
  [53, 'Octohelix', 'DAT/OCC', 'Stage 3', 'control', 90, 80, 80, 140, 90, 60, 540, null, null],
  [54, 'Sylph-Signal', 'DAT/APP', 'Stage 3', 'support', 80, 70, 70, 100, 100, 120, 540, null, null],
  [55, 'Pangoproxy', 'DAT/WRD', 'Stage 3', 'tank', 100, 90, 130, 70, 110, 40, 540, null, null],
  [56, 'Quiet-Haze', 'APP', '3S Base', 'gc', 30, 70, 30, 50, 40, 80, 300, '14', '57'],
  [57, 'Obsess-Gaze', 'APP/OCC', 'Stage 2', 'gc', 40, 100, 40, 70, 50, 120, 420, '28', '58'],
  [58, 'Vex-Control', 'APP/OCC', 'Final', 'gc', 50, 140, 50, 90, 60, 150, 540, null, null],
  [59, 'Koko-Defiance', 'BIO/FAB', 'Single', 'tank', 130, 70, 120, 50, 130, 40, 540, null, null],
  [60, 'Logic-Core', 'DAT', '3S Base', 'control', 40, 40, 60, 70, 50, 40, 300, '14', '61'],
  [61, 'Rupture-Frame', 'GLI', 'Stage 2', 'control', 50, 50, 80, 100, 80, 60, 420, '28', '62'],
  [62, 'Malice-Shade', 'GLI/DAT', 'Final', 'control', 70, 60, 100, 140, 100, 70, 540, null, null],
  [63, 'Moorich-Charger', 'BIO/VOL', 'Single', 'brawler', 60, 150, 50, 70, 60, 150, 540, null, null],
  [64, 'Wild-Stallion', 'BIO', '2S Base', 'brawler', 60, 110, 50, 50, 50, 100, 420, '21', '65'],
  [65, 'Cimmer-Beast', 'VOL/BIO', 'Final', 'brawler', 70, 150, 60, 80, 60, 120, 540, null, null],
  [66, 'Cinder-Pebble', 'MIN', '3S Base', 'balance', 50, 60, 60, 40, 50, 40, 300, '14', '67'],
  [67, 'Magma-Shell', 'MIN/HEA', 'Stage 2', 'balance', 70, 80, 80, 60, 70, 60, 420, '28', '68'],
  [68, 'Strata-Forge', 'HEA/MIN', 'Final', 'balance', 90, 110, 110, 70, 90, 70, 540, null, null],
  [69, 'Trial-Jot', 'DAT', '3S Base', 'support', 50, 40, 50, 50, 60, 50, 300, '14', '70'],
  [70, 'Plea-Scribe', 'DAT/MIN', 'Stage 2', 'support', 70, 50, 70, 70, 90, 70, 420, '28', '71'],
  [71, 'Aegis-Codex', 'DAT/MIN', 'Final', 'support', 90, 60, 90, 90, 120, 90, 540, null, null],
  [72, 'Gargo-Rune', 'MIN', '3S Base', 'support', 60, 50, 60, 40, 60, 30, 300, '14', '73'],
  [73, 'Aura-Gryph', 'MIN/WRD', 'Stage 2', 'support', 80, 60, 80, 60, 90, 50, 420, '28', '74'],
  [74, 'Sentinel-Aegis', 'WRD/MIN', 'Final', 'support', 100, 70, 110, 80, 120, 60, 540, null, null],
  [75, 'Quartz-Shunt', 'MIN', '3S Base', 'support', 50, 50, 50, 50, 50, 50, 300, '14', '76'],
  [76, 'Kineti-Stone', 'MIN/VOL', 'Stage 2', 'support', 60, 60, 60, 70, 80, 90, 420, '28', '77'],
  [77, 'Reso-Clap', 'VOL/MIN', 'Final', 'support', 80, 70, 80, 90, 100, 120, 540, null, null],
  [78, 'Bald Sentinel', 'WRD/DAT', 'Single', 'support', 100, 50, 120, 70, 120, 80, 540, null, null],
  [79, 'Channel-Crash', 'GLI/FLO', 'Single', 'control', 70, 60, 90, 140, 110, 70, 540, null, null],
  [80, 'Outboard', 'FAB', '2S Base', 'tank', 70, 50, 70, 40, 50, 20, 420, '21', '81'],
  [81, 'Dredge-Wreck', 'FAB/FLO', 'Final', 'tank', 130, 70, 140, 60, 110, 30, 540, null, null],
  [82, 'Wiz-Liz', 'WRD', '3S Base', 'brawler', 50, 50, 50, 50, 50, 50, 300, '14', '83'],
  [83, 'Beard-Barrier', 'WRD/HEA', 'Stage 2', 'brawler', 70, 80, 70, 60, 80, 60, 420, '28', '84'],
  [84, 'Vermilion-Sage', 'WRD/HEA', 'Final', 'brawler', 90, 100, 90, 80, 100, 80, 540, null, null],
  [85, 'Wire-Gnaw', 'GLI', '3S Base', 'control', 40, 50, 40, 70, 40, 60, 300, '14', '86'],
  [86, 'Volt-Vermin', 'GLI/VOL', 'Stage 2', 'control', 50, 70, 50, 90, 60, 100, 420, '28', '87'],
  [87, 'Short-Scurry', 'GLI/VOL', 'Final', 'control', 70, 90, 70, 120, 80, 110, 540, null, null],
  [88, 'Static-Skate', 'FLO', '3S Base', 'control', 60, 30, 50, 70, 50, 40, 300, '30', '89'],
  [89, 'Volt-Vane', 'FLO/VOL', 'Stage 2', 'control', 80, 50, 60, 90, 70, 50, 420, '40', '90'],
  [90, 'Amp-Manta', 'FLO/VOL', 'Final', 'control', 90, 60, 80, 130, 100, 60, 540, null, null],
  [91, 'Kindle-Cone', 'BIO', '2S Base', 'gc', 40, 90, 30, 50, 30, 60, 300, '21', '92'],
  [92, 'Jack-Pyre', 'BIO/HEA', 'Final', 'gc', 60, 150, 50, 80, 60, 140, 540, null, null],
  [93, 'Mercurial-amalgan', 'GLI/MIN', 'Single', 'balance', 90, 90, 90, 90, 90, 90, 540, null, null],
  [94, 'Mani-Prophet', 'GLI', '2S Base', 'control', 40, 40, 50, 70, 60, 40, 300, '21', '95'],
  [95, 'Rave-Messiah', 'GLI/OCC', 'Final', 'control', 80, 60, 80, 130, 110, 80, 540, null, null],
  [96, 'Kappa-pad', 'FLO/BIO', 'Single', 'support', 120, 40, 80, 100, 120, 80, 540, null, null],
  [97, 'Mist-Echo', 'FLO', '2S Base', 'support', 50, 40, 50, 50, 50, 60, 300, '21', '98'],
  [98, 'Murk-hag', 'FLO/APP', 'Final', 'support', 90, 70, 80, 90, 100, 110, 540, null, null],
  [99, 'Ward-Seraph', 'APP/WRD', 'Single', 'tank', 130, 60, 130, 60, 110, 50, 540, null, null],
  [100, 'Volt-Skid', 'FAB', '3S Base', 'gc', 50, 80, 30, 50, 30, 60, 300, '14', '101'],
  [101, 'Neon-Drift', 'FAB/VOL', 'Stage 2', 'gc', 60, 110, 40, 60, 50, 100, 420, '28', '102'],
  [102, 'Velo-Prime', 'FAB/VOL', 'Final', 'gc', 70, 150, 50, 80, 60, 130, 540, null, null],
  [103, 'Pavise-Bot', 'FAB/WRD', '2S Base', 'tank', 70, 60, 100, 50, 100, 40, 420, '21', '104'],
  [104, 'Bastion-Gate', 'WRD/FAB', 'Final', 'tank', 110, 80, 150, 70, 100, 30, 540, null, null],
  [105, 'Script-Mite', 'FAB/GLI', '3S Base', 'balance', 40, 50, 40, 70, 40, 60, 300, '14', '106'],
  [106, 'Mainframe-Stalker', 'FAB/GLI', 'Stage 2', 'balance', 60, 70, 60, 90, 60, 80, 420, '28', '107'],
  [107, 'Ransom-Crawler', 'FAB/GLI', 'Final', 'balance', 80, 90, 80, 120, 80, 90, 540, null, null],
  [108, 'Grant-Mite', 'WRD/GLI', '3S Base', 'control', 50, 40, 50, 70, 60, 30, 300, '14', '109'],
  [109, 'Binder-Jin', 'WRD/GLI', 'Stage 2', 'control', 70, 60, 70, 100, 90, 30, 420, '28', '110'],
  [110, 'Paw-Solomon', 'WRD/GLI', 'Final', 'control', 100, 80, 100, 140, 110, 10, 540, null, null],
  [111, 'Buff-Ember', 'GLI', '3S Base', 'control', 50, 40, 50, 70, 50, 40, 300, '14', '112'],
  [112, 'Jitter-Clast', 'GLI/HEA', 'Stage 2', 'control', 60, 60, 60, 100, 80, 60, 420, '28', '113'],
  [113, 'Ping-Ferno', 'GLI/HEA', 'Final', 'control', 80, 80, 80, 130, 100, 70, 540, null, null],
  [114, 'Knight-Node', 'DAT', '3S Base', 'balance', 50, 50, 50, 50, 50, 50, 300, '14', '115'],
  [115, 'Server-Sentinel', 'DAT/VOL', 'Stage 2', 'balance', 60, 80, 60, 70, 60, 90, 420, '28', '116'],
  [116, 'Mainframe Monarch', 'DAT/VOL', 'Final', 'balance', 80, 110, 80, 90, 80, 100, 540, null, null],
  [117, 'Canal-Det', 'FLO', '2S Base', 'tank', 70, 40, 70, 40, 50, 30, 300, '21', '118'],
  [118, 'Grid-Loch', 'FLO/WRD', 'Final', 'tank', 140, 70, 150, 60, 100, 20, 540, null, null],
  [119, 'Wire-Wisp', 'DAT/APP', '2S Base', 'support', 40, 40, 40, 70, 50, 60, 300, '21', '120'],
  [120, 'Poly-Gone', 'DAT/APP', 'Final', 'support', 80, 60, 80, 110, 90, 120, 540, null, null],
  [121, 'Glimmer-Flare', 'ORI/HEA', 'Pseudo', 'balance', 100, 120, 100, 110, 120, 110, 660, null, null],
  [122, 'Quetzal-Strike', 'ORI/VOL', 'Pseudo', 'support', 90, 110, 90, 120, 110, 140, 660, null, null],
  [123, 'Ocelot-Frame', 'ORI/APP', 'Pseudo', 'gc', 80, 150, 70, 100, 80, 180, 660, null, null],
  [124, 'Terraguard', 'MIN', 'Pseudo', 'control', 120, 100, 150, 100, 120, 70, 660, null, null],
  [125, 'Tentacle-Tipper', 'OCC/APP', 'Pseudo', 'tank', 160, 80, 130, 110, 130, 50, 660, null, null],
  [126, 'Jingle-Logic', 'FAB/DAT', 'Pseudo', 'control', 90, 90, 100, 150, 120, 110, 660, null, null],
  [127, 'Anglure-Phage', 'VIR/FLO', 'Legend', 'support', 140, 100, 120, 120, 120, 120, 720, null, null],
  [128, 'Keylog-Host', 'VIR/APP', 'Legend', 'control', 100, 100, 100, 160, 120, 140, 720, null, null],
  [129, 'Wendigo-Virion', 'VIR/BIO', 'Legend', 'balance', 130, 130, 110, 110, 120, 120, 720, null, null],
  [130, 'Nyx-Husk', 'VIR/OCC', 'Legend', 'support', 120, 100, 100, 140, 160, 100, 720, null, null],
  [131, 'Mandate-Aegis', 'VIR/FAB', 'Legend', 'tank', 150, 120, 150, 100, 120, 80, 720, null, null],
  [132, 'Babel-Contagion', 'VIR/DAT', 'Legend', 'control', 110, 110, 110, 160, 130, 100, 720, null, null],
  [133, 'Trojan-Mirage', 'VIR/GLI', 'Legend', 'control', 100, 130, 100, 130, 120, 140, 720, null, null],
  [134, 'Codebreaker-Ball', 'VIR/WRD', 'Legend', 'balance', 120, 120, 140, 100, 140, 100, 720, null, null],
  [135, 'Cherno-Flare', 'VIR/HEA', 'Legend', 'gc', 100, 160, 80, 120, 100, 160, 720, null, null],
  [136, 'Amp-Leech', 'VIR/VOL', 'Legend', 'support', 110, 120, 100, 130, 120, 140, 720, null, null],
  [137, 'Strata-Erode', 'VIR/MIN', 'Legend', 'control', 140, 100, 160, 110, 110, 100, 720, null, null],
  [138, 'Nabu-Scribe', 'ORI/DAT', 'Legend', 'control', 100, 100, 100, 160, 140, 120, 720, null, null],
  [139, 'Apu-Titan', 'ORI/MIN', 'Legend', 'balance', 130, 130, 130, 110, 110, 110, 720, null, null],
  [140, 'Hel-Dominion', 'ORI/APP', 'Legend', 'balance', 110, 140, 100, 130, 100, 140, 720, null, null],
  [141, 'Kaji-Forge', 'ORI/FAB', 'Legend', 'support', 120, 120, 140, 110, 130, 100, 720, null, null],
  [142, 'Cernunnos-Core', 'ORI/BIO', 'Legend', 'support', 140, 110, 120, 120, 130, 100, 720, null, null],
  [143, 'Sutekh-Volt', 'ORI/VOL', 'Legend', 'control', 100, 120, 100, 140, 110, 150, 720, null, null],
  [144, 'Sol-Lyre', 'ORI/HEA', 'Legend', 'gc', 100, 160, 80, 120, 100, 160, 720, null, null],
  [145, 'Rta-Leviathan', 'ORI/FLO', 'Legend', 'balance', 140, 110, 130, 120, 120, 100, 720, null, null],
  [146, 'Nezha-Guard', 'ORI/WRD', 'Legend', 'support', 120, 100, 150, 100, 150, 100, 720, null, null],
  [147, 'Natara-Code', 'ORI/OCC', 'Legend', 'tank', 160, 110, 140, 110, 120, 80, 720, null, null],
  [148, 'Veles-Entropy', 'ORI/GLI', 'Legend', 'tank', 140, 130, 150, 100, 120, 80, 720, null, null],
  [149, 'Aethel-Prime', 'ORI', 'Phase 1 (Chosen God)', 'balance', 130, 130, 120, 140, 140, 120, 780, null, null],
  [150, 'Calamity-Core', 'VIR', 'Phase 2 (Opposing God)', 'balance', 130, 140, 140, 120, 120, 130, 780, null, null],
  [151, 'Omega-Frame', 'ORI/VIR', 'Phase 3 (Corrupted God)', 'balance', 140, 140, 140, 140, 140, 140, 840, null, null],
  [152, 'Cog-Chimp', 'BIO/FAB', '3S Base', 'brawler', 64, 74, 52, 26, 34, 50, 300, '14', '153'],
  [153, 'Vine-Gori', 'BIO/FAB', 'Stage 2', 'brawler', 88, 106, 72, 34, 46, 74, 420, '28', '154'],
  [154, 'Apex-Rilla', 'BIO/FAB', 'Final', 'brawler', 118, 142, 96, 42, 58, 84, 540, null, null],
  [155, 'Arbor-Genesis', 'BIO/ORI', 'Pseudo', 'balance', 114, 108, 110, 112, 112, 104, 660, null, null],
];

const VEHICLE_LINE_CONCEPTS: Record<number, string> = {
  100: 'Hot-pink miniature toy car with chunky wheels and a tiny sparking roof antenna',
  101: 'Hot-pink RC drift car with a glowing whip antenna, neon racing stripes, and wide treaded tires',
  102: 'Vivid solid hot-pink low-slung aerodynamic wedge sports coupe with glossy pink highlights, black tires, glowing headlight eyes, and rear spoiler',
  152: 'Tiny cute chibi baby robot-chimp seedling with a glowing two-leaf head sprout, mini brass ear cogs, and cheerful cyan LED eyes',
  153: 'Lean scrappy adolescent robotic bio-ape with a spiky emerald-leaf head crest, lanky steel joints wrapped in young glowing vines, and a compact chest LED',
  154: 'Towering biomechanical alpha silverback with canopy ferns, chrome pauldrons, and bio-plasma gauntlets',
  155: 'Majestic ancient ent tree-guardian with dark circuit-etched bark, emerald-and-gold blossom canopy, and a glowing Origin core',
};

const ROLE_FLAVOR: Record<MonsterRole, string> = {
  control: 'tactician',
  gc: 'striker',
  balance: 'all-rounder',
  brawler: 'bruiser',
  tank: 'bulwark',
  support: 'conduit',
};

function normalizeElementToken(raw: string): ElementType {
  const up = raw.trim().toUpperCase();
  if (up === 'VOLT') return 'VOL';
  if (up === 'MINERAL') return 'MIN';
  return up as ElementType;
}

function deriveStageNumber(stageLabel: string): 1 | 2 | 3 {
  if (
    stageLabel === '3S Base' ||
    stageLabel === '2S Base' ||
    stageLabel === 'DNA Base'
  ) {
    return 1;
  }
  if (stageLabel === 'Stage 2') return 2;
  return 3;
}

function deriveRarityCategory(stageLabel: string): RarityCategory {
  if (
    stageLabel === '3S Base' ||
    stageLabel === '2S Base' ||
    stageLabel === 'DNA Base'
  ) {
    return 'Base';
  }
  if (stageLabel === 'Stage 2') return 'Stage 2';
  if (stageLabel === 'Final' || stageLabel === 'Stage 3') return 'Final';
  if (stageLabel === 'Single') return 'Single';
  if (stageLabel === 'Pseudo') return 'Pseudo';
  if (stageLabel === 'Legend') return 'Legend';
  return 'God';
}

function deriveInRunEvoLevel(
  evoLvlRaw: string | null,
  stageLabel: string,
): number | null {
  if (!evoLvlRaw) return null;
  if (
    evoLvlRaw === '14' ||
    evoLvlRaw === '30' ||
    stageLabel === '3S Base' ||
    stageLabel === 'DNA Base'
  ) {
    return EVOLVE_STAGE2_LEVEL;
  }
  if (evoLvlRaw === '21' || stageLabel === '2S Base') {
    return EVOLVE_2STAGE_LEVEL;
  }
  if (
    evoLvlRaw === '28' ||
    evoLvlRaw === '28+choice' ||
    evoLvlRaw === '40' ||
    stageLabel === 'Stage 2'
  ) {
    return EVOLVE_STAGE3_LEVEL;
  }
  return null;
}

function buildSpeciesFromCompactRow(row: CompactMonsterRow): MonsterSpecies {
  const [
    id,
    name,
    typeStr,
    stageLabel,
    rawRole,
    hp,
    strength,
    defense,
    intelligence,
    willpower,
    speed,
    _rawBst,
    evoLvlRaw,
    evoToRaw,
  ] = row;

  const role = String(rawRole).trim().toLowerCase() as MonsterRole;
  const types = typeStr.split('/').map((t) => normalizeElementToken(t));
  const bespoke = BESPOKE_33_OVERRIDES[id];
  const lineType: ElementType = bespoke?.lineType ?? types[0];
  const vis = LINE_VISUALS[lineType] ?? LINE_VISUALS.DAT;
  const stage = deriveStageNumber(stageLabel);
  const rarityCategory = deriveRarityCategory(stageLabel);
  const evoLevel = deriveInRunEvoLevel(evoLvlRaw, stageLabel);
  const isBranchEvo =
    evoLvlRaw === '28+choice' ||
    Boolean(evoToRaw && (evoToRaw.includes('-') || evoToRaw.includes(',')));
  const evolvesToChoices = isBranchEvo ? [...EMBRAURA_BRANCH_IDS] : undefined;
  const evolvesToId = evoToRaw && !isBranchEvo ? Number(evoToRaw) : null;

  const staticAssetId = SPECIES_STATIC_ASSET_ID[id] ?? bespoke?.spriteAssetId;
  const spriteAssetId = staticAssetId ?? `proc_mon_${id}`;
  const isProceduralSprite = !staticAssetId;
  const spriteMeta = staticAssetId
    ? MONSTER_SPRITE_META[staticAssetId]
    : undefined;
  const aspectRatio = spriteMeta ? spriteMeta.aspectRatio : 1;

  const raw: RawMonsterStats = {
    hp,
    strength,
    defense,
    intelligence,
    willpower,
    speed,
  };
  const attackCategory: AttackCategory =
    intelligence > strength ? 'special' : 'physical';
  const baseHpStat = Math.max(10, Math.round(hp));
  const baseHp = Math.max(20, Math.round(baseHpStat * 2));
  const baseStr = Math.max(10, Math.round(strength));
  const baseInt = Math.max(10, Math.round(intelligence));
  const baseAtk = Math.max(baseStr, baseInt);
  const baseDef = Math.max(10, Math.round(defense));
  const baseWil = Math.max(10, Math.round(willpower));
  const baseSpd = Math.max(10, Math.round(speed));
  const bst = Math.round(
    hp + strength + defense + intelligence + willpower + speed,
  );

  const snipDifficulty: SnipDifficulty =
    bespoke?.snipDifficulty ??
    (rarityCategory === 'Legend' ||
    rarityCategory === 'God' ||
    rarityCategory === 'Pseudo'
      ? 'High'
      : stage === 3
        ? 'Medium'
        : 'Low');

  const concept =
    bespoke?.concept ??
    VEHICLE_LINE_CONCEPTS[id] ??
    (rarityCategory === 'God'
      ? `${stageLabel} — transcendent ${types.join('/')} mainframe deity`
      : rarityCategory === 'Legend'
        ? types.includes('VIR')
          ? `Mythic ${types.join('/')} Virus legendary ${ROLE_FLAVOR[role]}`
          : `Mythic ${types.join('/')} Origin guardian ${ROLE_FLAVOR[role]}`
        : rarityCategory === 'Pseudo'
          ? `Elite ${types.join('/')} Pseudo-Legendary ${ROLE_FLAVOR[role]} powerhouse`
          : `${stageLabel} ${types.join('/')} PCB ${ROLE_FLAVOR[role]} construct`);

  const defaultHeal = getDefaultHealMove(types);
  const moves: MonsterMoveSet = bespoke?.moves
    ? {
        ...bespoke.moves,
        support: {name: defaultHeal.name, kind: 'HEAL', label: 'Heal'},
      }
    : {
        basic: {name: `${types[0]} Strike`},
        elemental: {name: `${types[types.length - 1]} Pulse`},
        support: {name: defaultHeal.name, kind: 'HEAL', label: 'Heal'},
      };

  return {
    id,
    name,
    concept,
    lineType,
    types,
    stage,
    stageLabel,
    rarityCategory,
    role,
    snipDifficulty,
    evoLvlRaw,
    evoLevel,
    evolvesToId,
    evolvesToChoices,
    isProceduralSprite,
    raw,
    baseHpStat,
    baseHp,
    baseStr,
    baseInt,
    baseAtk,
    attackCategory,
    baseDef,
    baseWil,
    baseSpd,
    bst,
    spriteAssetId,
    assetKey: spriteAssetId,
    aspectRatio,
    baseFacing: id === 102 ? 'left' : 'right',
    widthConfigKey: vis.widthConfigKey,
    heightConfigKey: vis.heightConfigKey,
    color: id === 102 ? '#FF2E93' : vis.color,
    accentColor:
      id === 102
        ? '#facc15'
        : types.length > 1
          ? LINE_VISUALS[types[1]]?.color ?? vis.accentColor
          : vis.accentColor,
    moves,
  };
}

export function computeFitSpriteBox(
  img: HTMLImageElement | HTMLCanvasElement | null | undefined,
  fallbackAspectRatio: number,
  maxW: number,
  maxH: number,
): {w: number; h: number} {
  let rawRatio = fallbackAspectRatio;
  if (img) {
    if ('naturalWidth' in img) {
      if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
        rawRatio = img.naturalWidth / img.naturalHeight;
      }
    } else if (img.width > 0 && img.height > 0) {
      rawRatio = img.width / img.height;
    }
  }
  const ratio = Number.isFinite(rawRatio) && rawRatio > 0 ? rawRatio : 1;
  if (ratio >= maxW / maxH) {
    return {w: maxW, h: maxW / ratio};
  }
  return {w: maxH * ratio, h: maxH};
}

export const MONSTER_ROSTER: MonsterSpecies[] = RAW_155_MONSTERS.map(
  buildSpeciesFromCompactRow,
);

export const TOTAL_SPECIES_COUNT = MONSTER_ROSTER.length;

export const MAX_SPECIES_ID = MONSTER_ROSTER.reduce(
  (max, s) => (s.id > max ? s.id : max),
  0,
);

export const RECRUITABLE_SPECIES_COUNT = MONSTER_ROSTER.filter(
  (s) => !UNTAMEABLE_SPECIES_IDS.includes(s.id),
).length;

export function isUntameableSpecies(speciesId: number): boolean {
  return (
    UNTAMEABLE_SPECIES_IDS.includes(speciesId) ||
    speciesId === FINAL_BOSS_SPECIES_ID
  );
}

export function isLegendarySpecies(speciesId: number): boolean {
  return getSpecies(speciesId).rarityCategory === 'Legend';
}

export function isPseudoSpecies(speciesId: number): boolean {
  return getSpecies(speciesId).rarityCategory === 'Pseudo';
}

export const SPECIES_BY_ID: Record<number, MonsterSpecies> = Object.fromEntries(
  MONSTER_ROSTER.map((s) => [s.id, s]),
);

export const MONSTERS_BY_ID: Record<number, MonsterSpecies> = SPECIES_BY_ID;

export const STAGE1_SPECIES_BY_LINE: Record<ElementType, number> = {
  FLO: 4,
  HEA: 28,
  VOL: 1,
  BIO: 22,
  MIN: 7,
  FAB: 31,
  APP: 56,
  GLI: 19,
  DAT: 114,
  OCC: 10,
  WRD: 82,
  ORI: 138,
  VIR: 127,
};

export const LEGACY_SPECIES_MIGRATION: Record<string, number> = {
  flow: 4,
  FLO: 4,
  heat: 28,
  HEA: 28,
  volt: 1,
  VOL: 1,
  bio: 22,
  BIO: 22,
  mineral: 7,
  MIN: 7,
  fabricated: 31,
  FAB: 31,
  apparition: 56,
  APP: 56,
  glitch: 19,
  GLI: 19,
  data: 114,
  DAT: 114,
  occult: 10,
  OCC: 10,
  ward: 82,
  WRD: 82,
};

export const BASE_3S_AND_DNA_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.stageLabel === '3S Base' || s.stageLabel === 'DNA Base',
).map((s) => s.id);

export const BASE_2S_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.stageLabel === '2S Base',
).map((s) => s.id);

export const ALL_BASE_STAGE_IDS: number[] = MONSTER_ROSTER.filter(
  (s) =>
    s.stageLabel === '3S Base' ||
    s.stageLabel === '2S Base' ||
    s.stageLabel === 'DNA Base',
).map((s) => s.id);

export const STAGE1_IDS: number[] = ALL_BASE_STAGE_IDS;

export const STAGE2_MID_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.stageLabel === 'Stage 2',
).map((s) => s.id);

export const STAGE2_AND_2S_IDS: number[] = STAGE2_MID_IDS;
export const STAGE2_IDS: number[] = STAGE2_MID_IDS;

export const SINGLE_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.stageLabel === 'Single',
).map((s) => s.id);

export const FINAL_AND_STAGE3_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.stageLabel === 'Final' || s.stageLabel === 'Stage 3',
).map((s) => s.id);

export const STAGE3_IDS: number[] = [...FINAL_AND_STAGE3_IDS, ...SINGLE_IDS];

export const PSEUDO_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.rarityCategory === 'Pseudo',
).map((s) => s.id);

export const LEGENDARY_IDS: number[] = MONSTER_ROSTER.filter(
  (s) => s.rarityCategory === 'Legend',
).map((s) => s.id);

export const MINI_BOSS_FLOOR5_POOL: number[] = ALL_BASE_STAGE_IDS;
export const MINI_BOSS_FLOOR10_POOL: number[] = STAGE2_MID_IDS;
export const BOSS_SPECIES_POOL: number[] = [
  ...FINAL_AND_STAGE3_IDS,
  ...SINGLE_IDS,
];

export const FINAL_BOSS_SPECIES: MonsterSpecies = {
  id: FINAL_BOSS_SPECIES_ID,
  name: 'Aethel-Prime',
  concept:
    '3-Phase Sovereign God Boss (Aethel-Prime → Calamity-Core → Omega-Frame)',
  lineType: 'ORI',
  types: ['ORI'],
  stage: 3,
  stageLabel: 'Phase 1 (Chosen God)',
  rarityCategory: 'God',
  role: 'balance',
  snipDifficulty: 'High',
  evoLvlRaw: null,
  evoLevel: null,
  evolvesToId: null,
  isProceduralSprite: false,
  raw: {
    hp: 140,
    strength: 140,
    defense: 140,
    intelligence: 140,
    willpower: 140,
    speed: 140,
  },
  baseHpStat: 140,
  baseHp: 280,
  baseStr: 140,
  baseInt: 140,
  baseAtk: 140,
  attackCategory: 'special',
  baseDef: 140,
  baseWil: 140,
  baseSpd: 140,
  bst: 840,
  spriteAssetId: FINAL_BOSS_ASSET_ID,
  assetKey: FINAL_BOSS_ASSET_ID,
  aspectRatio: FINAL_BOSS_SPRITE_META.aspectRatio,
  baseFacing: 'right',
  widthConfigKey: 'assetWardWidth',
  heightConfigKey: 'assetWardHeight',
  color: '#2dd4bf',
  accentColor: '#f43f5e',
  moves: {
    basic: {name: 'Primal Law'},
    elemental: {name: 'Decay'},
    support: {name: 'True Form', kind: 'BUFF_ATK', label: '+ATK'},
  },
};

export function getSpecies(speciesId: number): MonsterSpecies {
  if (speciesId === FINAL_BOSS_SPECIES_ID) return FINAL_BOSS_SPECIES;
  return SPECIES_BY_ID[speciesId] ?? SPECIES_BY_ID[STARTER_SPECIES_ID];
}

export function resolveLegacySpeciesId(
  speciesId?: unknown,
  legacyType?: unknown,
): number {
  if (typeof speciesId === 'number' && SPECIES_BY_ID[speciesId]) {
    return speciesId;
  }
  if (typeof speciesId === 'string') {
    const num = Number(speciesId);
    if (Number.isFinite(num) && SPECIES_BY_ID[num]) return num;
    if (LEGACY_SPECIES_MIGRATION[speciesId]) {
      return LEGACY_SPECIES_MIGRATION[speciesId];
    }
  }
  if (typeof legacyType === 'string' && LEGACY_SPECIES_MIGRATION[legacyType]) {
    return LEGACY_SPECIES_MIGRATION[legacyType];
  }
  return STARTER_SPECIES_ID;
}

export function getSnipDifficultyBonus(diff: SnipDifficulty): number {
  if (diff === 'Low') return 8;
  if (diff === 'High') return -5;
  return 0;
}

export function getWildBaseRecruitChancePct(speciesId: number): number {
  if (isUntameableSpecies(speciesId)) return 0;
  const sp = getSpecies(speciesId);
  if (sp.rarityCategory === 'God') return 0;
  if (sp.rarityCategory === 'Pseudo') return 6;
  if (sp.rarityCategory === 'Legend') return 10;
  if (sp.stageLabel === '3S Base' || sp.stageLabel === 'DNA Base') return 12;
  if (sp.stageLabel === 'Stage 2' || sp.stageLabel === '2S Base') return 10;
  if (
    sp.stageLabel === 'Final' ||
    sp.stageLabel === 'Stage 3' ||
    sp.stageLabel === 'Single'
  ) {
    return 8;
  }
  return 10;
}

export function getXpToNextLevel(level: number): number {
  const lvl = Math.max(1, level);
  if (lvl === 1) return 28;
  return Math.round(36 + (lvl - 1) * 30 + Math.pow(lvl - 1, 1.52) * 11);
}

export interface ComputedMonsterStats {
  hpStat: number;
  maxHp: number;
  str: number;
  def: number;
  int: number;
  wil: number;
  spd: number;
  atk: number;
  bst: number;
}

export interface RelicStatMultOverride {
  hpMult: number;
  strMult: number;
  intMult: number;
  defMult: number;
  wilMult: number;
  spdMult: number;
}

export function getRoleGrowthWeights(species: MonsterSpecies): {
  hp: number;
  str: number;
  def: number;
  int: number;
  wil: number;
  spd: number;
} {
  const base =
    ROLE_GROWTH_PROFILES[species.role] ?? ROLE_GROWTH_PROFILES.balance;
  if (species.role === 'gc') {
    const favorsInt = species.baseInt > species.baseStr;
    return {
      hp: base.hp,
      str: favorsInt ? 1.0 : 1.5,
      def: base.def,
      int: favorsInt ? 1.5 : 1.0,
      wil: base.wil,
      spd: base.spd,
    };
  }
  return {
    hp: base.hp,
    str: base.str,
    def: base.def,
    int: base.int,
    wil: base.wil,
    spd: base.spd,
  };
}

export function computeMonsterStats(
  speciesId: number,
  level: number,
  dojoLevel = 0,
  relicMults?: RelicStatMultOverride,
): ComputedMonsterStats {
  const species = getSpecies(speciesId);
  const statMult = 1 + Math.max(0, dojoLevel) * 0.1;
  return computeScaledPartyStats(species, level, statMult, relicMults);
}

export function computeScaledPartyStats(
  species: MonsterSpecies,
  level: number,
  statMult: number,
  relicMults?: RelicStatMultOverride,
): ComputedMonsterStats {
  const lvlBonus = Math.max(0, Math.floor(level) - 1);
  const safeMult = Number.isFinite(statMult) && statMult > 0 ? statMult : 1;
  const rm = relicMults ?? {
    hpMult: 1,
    strMult: 1,
    intMult: 1,
    defMult: 1,
    wilMult: 1,
    spdMult: 1,
  };
  const w = getRoleGrowthWeights(species);
  const growStat = (baseVal: number, weight: number): number =>
    baseVal + lvlBonus * (baseVal * 0.045 + 3.2) * weight;

  const hpStat = Math.max(
    10,
    Math.round(growStat(species.baseHpStat, w.hp) * safeMult * rm.hpMult),
  );
  const maxHp = Math.max(20, Math.round(hpStat * 2));
  const str = Math.max(
    10,
    Math.round(growStat(species.baseStr, w.str) * safeMult * rm.strMult),
  );
  const def = Math.max(
    10,
    Math.round(growStat(species.baseDef, w.def) * safeMult * rm.defMult),
  );
  const int = Math.max(
    10,
    Math.round(growStat(species.baseInt, w.int) * safeMult * rm.intMult),
  );
  const wil = Math.max(
    10,
    Math.round(growStat(species.baseWil, w.wil) * safeMult * rm.wilMult),
  );
  const spd = Math.max(
    10,
    Math.round(growStat(species.baseSpd, w.spd) * safeMult * rm.spdMult),
  );
  return {
    hpStat,
    maxHp,
    str,
    def,
    int,
    wil,
    spd,
    atk: Math.max(str, int),
    bst: species.bst,
  };
}

export function drawMonsterFallbackSprite(
  ctx: CanvasRenderingContext2D,
  type: ElementType,
  x: number,
  y: number,
  w: number,
  h: number,
  speciesId?: number,
): void {
  const vis = LINE_VISUALS[type] ?? LINE_VISUALS.DAT;
  const px = Math.round(x);
  const py = Math.round(y);
  const pw = Math.max(16, Math.round(w));
  const ph = Math.max(16, Math.round(h));
  const cx = px + Math.round(pw / 2);
  const cy = py + Math.round(ph / 2);

  ctx.save();
  ctx.fillStyle = '#070912';

  if (speciesId === FINAL_BOSS_SPECIES_ID) {
    ctx.fillRect(
      px + Math.round(pw * 0.2),
      py + Math.round(ph * 0.14),
      Math.round(pw * 0.6),
      Math.round(ph * 0.82),
    );
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(
      px + Math.round(pw * 0.22),
      py + Math.round(ph * 0.18),
      Math.round(pw * 0.28),
      Math.round(ph * 0.72),
    );
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(
      px + Math.round(pw * 0.5),
      py + Math.round(ph * 0.18),
      Math.round(pw * 0.28),
      Math.round(ph * 0.72),
    );
    ctx.fillStyle = '#67e8f9';
    ctx.fillRect(
      px + Math.round(pw * 0.28),
      py + Math.round(ph * 0.02),
      Math.round(pw * 0.12),
      Math.round(ph * 0.14),
    );
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(
      px + Math.round(pw * 0.6),
      py + Math.round(ph * 0.02),
      Math.round(pw * 0.12),
      Math.round(ph * 0.14),
    );
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(
      px + Math.round(pw * 0.36),
      py + Math.round(ph * 0.08),
      Math.round(pw * 0.28),
      Math.round(ph * 0.12),
    );
    ctx.fillStyle = '#facc15';
    ctx.fillRect(
      px + Math.round(pw * 0.45),
      py + Math.round(ph * 0.44),
      Math.round(pw * 0.1),
      Math.round(ph * 0.42),
    );
    ctx.restore();
    return;
  }

  if (speciesId === 58) {
    ctx.fillRect(
      px + Math.round(pw * 0.16),
      py + Math.round(ph * 0.08),
      Math.round(pw * 0.68),
      Math.round(ph * 0.82),
    );
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(
      px + Math.round(pw * 0.18),
      py + Math.round(ph * 0.1),
      Math.round(pw * 0.64),
      Math.round(ph * 0.26),
    );
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(
      px + Math.round(pw * 0.2),
      py + Math.round(ph * 0.34),
      Math.round(pw * 0.6),
      Math.round(ph * 0.52),
    );
    ctx.fillStyle = '#581c87';
    ctx.fillRect(
      px + Math.round(pw * 0.28),
      py + Math.round(ph * 0.22),
      Math.round(pw * 0.44),
      Math.round(ph * 0.26),
    );
    ctx.fillStyle = '#e9d5ff';
    ctx.fillRect(px + Math.round(pw * 0.38), py + Math.round(ph * 0.3), 5, 5);
    ctx.fillRect(px + Math.round(pw * 0.58), py + Math.round(ph * 0.3), 5, 5);
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy + Math.round(ph * 0.06),
      Math.max(4, pw * 0.46),
      Math.max(2, ph * 0.16),
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.fillRect(px + 4, py + 6, pw - 8, ph - 10);
  ctx.fillStyle = vis.color;
  ctx.fillRect(px + 7, py + 9, pw - 14, ph - 16);
  ctx.fillStyle = vis.accentColor;
  ctx.fillRect(px + 9, py + 11, Math.round((pw - 18) * 0.5), 5);
  ctx.fillStyle = '#05070f';
  ctx.fillRect(px + Math.round(pw * 0.56), py + Math.round(ph * 0.38), 5, 6);
  ctx.fillRect(px + Math.round(pw * 0.72), py + Math.round(ph * 0.38), 5, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(px + Math.round(pw * 0.58), py + Math.round(ph * 0.39), 2, 2);
  ctx.fillRect(px + Math.round(pw * 0.74), py + Math.round(ph * 0.39), 2, 2);
  ctx.restore();
}
