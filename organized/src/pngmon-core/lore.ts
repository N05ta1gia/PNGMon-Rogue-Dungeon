// tslint:disable
/* eslint-disable */
/**
 * PNGMon Core — Complete Universe Lore Archive.
 * Houses all 155/155 PNGMon Codex lore entries, all 40/40 Relic Codex lore entries,
 * and the 6 World Genesis & Field Intel Codex chapters. Zero outbound imports.
 */

export type MonsterLoreTier =
  | 'standard'
  | 'god'
  | 'sin'
  | 'horseman'
  | 'anomaly'
  | 'herald'
  | 'guardian';

export interface MonsterLoreMeta {
  group: string;
  groupBadge: string;
  tier: MonsterLoreTier;
  represents: string;
  kernelOrigin?: string;
  entry: string;
}

/**
 * Structured PNGDex Codex lore metadata keyed by species ID (1-155).
 */
export const MONSTER_LORE_META: Record<number, MonsterLoreMeta> = {
  // --- GUARDIAN LION LINE (#1-#3) ---
  1: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Static Guardian / Young Sentinel',
    entry:
      'A playful, lion-like construct sculpted from conductive stone and low-voltage coils. It perches outside clean memory gates, snapping harmless static sparks at unfamiliar processes.',
  },
  2: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Power Grid Regulator / Tarnished Bronze Lion',
    entry:
      'Clad in heavy, weather-worn bronze plating, it channels thunderous surges across the network’s main power buses. The rhythmic hum of its mane keeps local server voltages stable during heavy load.',
  },
  3: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Three-Headed Ward Hound / High-Voltage Cerberus',
    entry:
      'Reinforced with hardened steel armor, each of its three heads monitors a separate firewall port simultaneously. Intruding viruses that bypass one jaw are instantly vaporized by arc-lightning from the other two.',
  },

  // --- RETRO CUTTLEFISH LINE (#4-#6) ---
  4: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: '8-Bit Cephalopod / Retro Byte Swimmer',
    entry:
      'A tiny, low-resolution cuttlefish compiled from legacy 8-bit graphics packets. It darts through shallow data streams, flashing chiptune light patterns across its pixelated mantle when startled.',
  },
  5: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Hypnotic Cuttlefish / Mesmerizing Stream Dweller',
    entry:
      'Its undulating fins cycle through rhythmic, hypnotic color waves that stall enemy targeting routines. Prey caught staring at its shifting patterns freeze in place while it quietly siphons their bandwidth.',
  },
  6: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Abyssal Cuttlekraken / Deep-Net Mimic',
    entry:
      'Bloated by deep-server pressure into a towering leviathan, it lurks in unindexed data trenches. By warping its occult chromatophores, it mimics harmless loot chests and portals to ambush careless explorers.',
  },

  // --- CRYSTAL GEODE LINE (#7-#9) ---
  7: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Uncompiled Geode / Dormant Potential',
    entry:
      'Wrapped in a rough shell of unformatted silicon rock, this timid hatchling hides dense lattices of compressed data inside. Faint cyan light leaks through hairline cracks whenever it absorbs stray code.',
  },
  8: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Refractive Crystal Shell / Optical Bastion',
    entry:
      'Its outer stone has shattered away to reveal a razor-sharp carapace of translucent crystal. Incoming energy beams refract harmlessly through its geometric facets, splitting into dazzling defensive prisms.',
  },
  9: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Bismuth Colossus / Industrial Geometry',
    entry:
      'Towering like an iridescent stepped skyscraper, its body self-assembles into impossible fractal stairways of pure bismuth. Every thunderous footstep reorganizes surrounding terrain into rigid, symmetrical blocks.',
  },

  // --- ANXIETY & SURVEILLANCE LINE (#10-#12) ---
  10: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Intrusive Thought Loop / Recursive Ouroboros',
    entry:
      'A nervous, serpentine entity trapped in a recursive loop, endlessly chasing and chewing on its own tail. When agitated, it broadcasts low-frequency static that traps nearby minds in repetitive doubt.',
  },
  11: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Panopticon Drone / Paranoia Manifestation',
    entry:
      'Unblinking lenses sprout across its spectral frame, scanning every packet and shadow in a wide radius. Driven by acute paranoia, it triggers piercing alarms at the slightest unauthorized movement.',
  },
  12: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Overgrown Ruin / Emotional Scar Flora',
    entry:
      'Dense, bitter watercress vines sprout from the cracks of forgotten, broken memory blocks it inhabits. Though eerie and melancholic, its roots slowly bind fractured data ruins together so new life can take hold.',
  },

  // --- ANGRY APPLIANCE LINE (#13-#15) ---
  13: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Overheated Toaster / Volatile Heating Element',
    entry:
      'A short-tempered chrome appliance whose internal coils glow cherry-red at the slightest provocation. When its thermal timer snaps, it violently launches superheated projectiles into the air.',
  },
  14: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Rogue Microwave / Radiation Emitter',
    entry:
      'Humming with aggressive magnetron static, this belligerent construct cooks the air around it with invisible radiation waves. Warning sparks arc wildly behind its reinforced glass visor whenever it prepares to attack.',
  },
  15: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Living Blast Furnace / Industrial Smelter',
    entry:
      'A hulking iron foundry housing a roaring white-hot inferno behind heavy cast-steel grates. It devours scrap metal and corrupted debris alike, venting blinding slag-fire from its smokestacks.',
  },

  // --- CAPACITOR & MELTDOWN LINE (#16-#18) ---
  16: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Overcharged Capacitor / Walking Short-Circuit',
    entry:
      'Swollen with unstable electrical charge, this volatile construct waddles precariously across circuit traces. A single static bump causes it to detonate in a blinding burst of sparks before reforming.',
  },
  17: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Plasma Containment Core / Nuclear Fallout',
    entry:
      'Cracking glass plates barely contain the writhing tendrils of superheated plasma thrashing inside its core. Deafening bass-like shockwaves rumble from its chest, irradiating the floor with fallout.',
  },
  18: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Frozen Loading Icon / Temporal Lag Horror',
    entry:
      'Caught halfway between rendering states, its body stutters violently in jagged, pixelated afterimages. Proximity to this anomaly warps local clock speeds, freezing foes in agonizing temporal lag.',
  },

  // --- PIXEL WASP LINE (#19-#21) ---
  19: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Minimalist Pixel Wasp / Stray Code Parasite',
    entry:
      'A tiny, sharp-edged wasp rendered from just a handful of jagged pixels. It darts through background threads, nipping stray bytes off larger programs to fuel its rapid growth.',
  },
  20: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Distributed Hive Mind / Synchronized Cluster',
    entry:
      'Dozens of individual bit-wasps linked by a shared wireless hive-protocol, moving as a single buzzing entity. By splitting calculations across the swarm, it coordinates relentless, multi-angle strikes.',
  },
  21: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'DDoS Swarm Titan / System Overload',
    entry:
      'Thousands of hyper-clocked drone wasps fused into a massive, buzzing stinger-cannon of pure packet traffic. It bombards target nodes with millions of simultaneous requests until their defenses crash completely.',
  },

  // --- MEME AMPHIBIAN LINE (#22-#24) ---
  22: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Melancholy Meme / Legacy Forum Jester',
    entry:
      'Compiled from millions of recycled reaction images, this glum amphibian wanders abandoned chat boards. When cornered, it weaponizes irony and sorrowful sighs to sap its opponent’s morale.',
  },
  23: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Smug Troll / Psych-Out Trickster',
    entry:
      'Wearing an infuriating, knowing grin, it effortlessly baits opponents into wasting their strongest attacks. Its occult aura feeds on enemy frustration, growing stronger with every missed strike.',
  },
  24: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Overclocked Rage / Thread-Lock Berserker',
    entry:
      'Swollen with pure, unfiltered comment-section fury, its muscles bulge with unstable bio-static. Once provoked, it abandons all defensive logic to pummel targets in a blind, keyboard-smashing frenzy.',
  },

  // --- KELPIE & HIPPOCAMP LINE (#25-#27) ---
  25: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Pixel Seahorse / Low-Res Current Sprite',
    entry:
      'A tiny, 16-bit seahorse that anchors itself to submerged fiber-optic cables with its curled tail. It bobs gently in steady data currents, filtering stray micro-packets for sustenance.',
  },
  26: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'CRT Wave Kelpie / Tidal Bandwidth Steed',
    entry:
      'Galloping across surging CRT scanline waves, this spectral water-horse leaves glowing phosphor wakes behind it. Careless travelers lured onto its back are dragged swiftly into deep, turbulent data eddies.',
  },
  27: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Runic Hippocamp / Ancient Stream Stag',
    entry:
      'Crowned with branching antlers etched in glowing protocol runes, it commands the upper currents of the network. Its majestic gallop parts corrupted tides and clears safe passage for allied constructs.',
  },

  // --- OUROBOROS SERPENT LINE (#28-#30) ---
  28: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Thermal Viper / Ignition Serpent',
    entry:
      'A slender serpent whose scales superheat whenever it slithers rapidly across copper PCB traces. It leaves a trail of smoldering embers behind it to deter pursuing predators.',
  },
  29: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Flaming Ouroboros / Perpetual Thermal Loop',
    entry:
      'Biting firmly onto its own blazing tail, it rolls across dungeon corridors like a wheel of living plasma. The closed circuit of its body generates infinite self-sustaining heat.',
  },
  30: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Consumed Ouroboros / Spectral Ash Coil',
    entry:
      'Having devoured its own physical form in an endless thermal cycle, only a coiled phantom of cinders and blue spirit-fire remains. It phases effortlessly through solid walls, radiating chilling ghostly heat.',
  },

  // --- ALLIGATOR TRAIN LINE (#31-#33) ---
  31: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Armored Caboose Gator / Rear-Guard Crawler',
    entry:
      'Plated in riveted iron siding with a glowing red signal lantern on its tail, it patrols the rear of transport buses. It snaps fiercely at anything that tailgates too closely behind its convoy.',
  },
  32: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Boiler-Car Caiman / Pressurized Hauler',
    entry:
      'Its elongated chassis houses a roaring firebox that vents thick clouds of superheated steam from its nostrils. Heavy cargo packets ride safely atop its armored back across hazardous sectors.',
  },
  33: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Ghost Locomotive Leviathan / Phantom Express',
    entry:
      'A colossal, spectral steam-gator whose haunting whistle echoes through abandoned server tunnels before it arrives. Driven by ghostly boilers, it barrels straight through obstacles without slowing down.',
  },

  // --- COURT COLLIE LINE (#34-#36) ---
  34: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Rookie Retriever / Kinetic Hound',
    entry:
      'An energetic pup obsessed with intercepting airborne data orbs and ricocheting them back with pinpoint accuracy. Despite its playful demeanor, its reflexes rival high-speed targeting scripts.',
  },
  35: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Blazing Striker Hound / Court Champion',
    entry:
      'Moving with effortless grace and fiery competitive spirit, it leaps impossibly high to dunk superheated energy spheres onto foes. Every maneuver is executed with textbook precision.',
  },
  36: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Flow-State Master / Mirror-Reflex Sage',
    entry:
      'Awakened to absolute mental stillness, it enters a transcendent flow state where it predicts enemy moves before they are compiled. When facing an equal, it locks into an uncanny, synchronized standoff.',
  },

  // --- AMANITA FUNGAL LINE (#37-#39) ---
  37: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Mycelial Node / Network Sporeling',
    entry:
      'A tiny fungal sprout that spreads microscopic threads through damp, forgotten memory sectors. Its underground mycelium network quietly relays status signals across entire dungeon floors.',
  },
  38: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Crimson Cap / Hallucinogenic Aura',
    entry:
      'Beneath its spotted crimson cap, shimmering spores drift through the air and distort visual rendering. Enemies who inhale its iridescent mist see phantom duplicates closing in from every angle.',
  },
  39: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Psionic Mycelium Core / Hive Overmind',
    entry:
      'Pulsing with concentrated psychic energy, its massive cap acts as a biological satellite dish for the fungal network. It overwhelms intruders with telepathic waves that scramble combat routines.',
  },

  // --- ICEBERG THEORY LINE (#40-#42) ---
  40: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Surface Fragment / Tip of the Iceberg',
    entry:
      'Only a small, harmless-looking spire of crystalline ice pokes above the data stream’s surface. Beneath the waterline, however, a dense mass of hidden code anchors it firmly in place.',
  },
  41: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Submerged Bastion / Exposed Depth',
    entry:
      'As more of its subterranean bulk rises into view, its jagged glacial armor becomes unmistakable. Ships and processes that underestimate its hidden mass shatter upon impact.',
  },
  42: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Abyssal Ice Colossus / Deep-Layer Titan',
    entry:
      'A monumental mountain of ancient, compressed cryo-data whose full scale spans from surface currents to the ocean floor. Its sheer gravitational presence freezes surrounding streams solid.',
  },

  // --- GENETIC HELIX LINE (#43-#45) ---
  43: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Unstable Double Helix / Mutating Strand',
    entry:
      'A floating, twisting ribbon of incomplete genetic code constantly rewriting its own base pairs. Because its sequence is unfinished, it adapts unpredictably to whatever environment it enters.',
  },
  44: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Radiant Gene Core / Awakened Potential',
    entry:
      'Surrounded by a warm aura of coalescing evolutionary blueprints, its unstable strands begin locking into powerful forms. Sparks of latent power crackle along its spiraling frame.',
  },
  45: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Apex Chimera / Unified Genome',
    entry:
      'Synthesizing the strongest traits of five apex beasts into one unstoppable frame, it wields crushing brute strength alongside venomous precision. Every limb is a masterpiece of compiled evolution.',
  },

  // --- STANDALONE DATA & HYBRID FAUNA (#46-#55) ---
  46: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Shell-Script Scavenger / Graveyard Hermit',
    entry:
      'Lacking a protective carapace of its own, this resourceful crab inhabits the hollowed-out husks of terminated programs. It wraps itself in discarded shell scripts to defend against predators.',
  },
  47: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Thermal-Fin Saurian / Walking Heat Sink',
    entry:
      'Rows of copper cooling fins run down its armored spine, absorbing excess processor heat from overworked sectors. It vents stored thermal energy through its jaws as concentrated blasts of superheated air.',
  },
  48: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Bio-Electric Monotreme / Living Battery Cell',
    entry:
      'An eccentric amphibious construct whose broad bill detects faint electrical pulses hidden beneath circuit boards. Twin battery cells along its back store lethal charges ready for instant discharge.',
  },
  49: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Subterranean Excavator / Silicon Tunneler',
    entry:
      'Equipped with spinning diamond-tipped drill claws, it bores rapidly through dense mineral memory blocks. Its subterranean tunnels reshape dungeon layouts and unearth buried data caches.',
  },
  50: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Archival Pachyderm / Living Hard Drive',
    entry:
      'Etched with glowing circuit-rune patterns across its thick hide, this gentle giant stores petabytes of ancestral memory. It never forgets an ally’s kindness—or an intruder’s signature.',
  },
  51: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Kernel Fleece Ram / Grain-Data Hybrid',
    entry:
      'Instead of wool, its dense coat grows in tightly packed rows of golden, data-rich kernels. When startled or heated, individual kernels pop explosively to launch it out of danger.',
  },
  52: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Centipede Infinite Loop / Recursive Glitch',
    entry:
      'A hundred-legged centipede whose head and tail are locked in a paradox loop, causing its segments to duplicate endlessly. Trapped enemies find their attacks repeating harmlessly in circles.',
  },
  53: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Eight-Core Cephalopod / Parallel Processor',
    entry:
      'Each of its eight twisting helix-tentacles operates on an independent thread, allowing it to execute eight routines at once. Its uncanny multitasking makes it nearly impossible to outmaneuver.',
  },
  54: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Wireless Air Spirit / Carrier Wave Sylph',
    entry:
      'A graceful, translucent spirit that rides invisible WiFi frequencies and radio waves across open air. It relays urgent signals between distant nodes faster than physical cables ever could.',
  },
  55: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Armored Proxy Pangolin / Living Firewall',
    entry:
      'Covered in overlapping scales of encrypted hard-light, it curls into an impenetrable sphere when threatened. Incoming malicious packets bounce off its shell and are rerouted back to their sender.',
  },

  // --- OBSESSION GOBLIN LINE (#56-#58) ---
  56: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Phantom Lurker / Background Watcher',
    entry:
      'Hiding behind trailing curtains of crimson curls, this elusive spirit silently shadows targets from the edge of sight. It rarely attacks first, preferring to memorize every habit of its chosen quarry.',
  },
  57: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Fixated Hobgoblin / Unblinking Gaze',
    entry:
      'Once its glowing eyes lock onto a target, no obstacle or distraction can break its single-minded focus. Its occult gaze pins foes in place with overwhelming spiritual pressure.',
  },
  58: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Possessive Matron / Absolute Lock-On',
    entry:
      'Wielding suffocating spectral authority, this imposing matron refuses to let anything within her domain escape her grasp. Any rival that dares approach her favored target is crushed without mercy.',
  },

  // --- STANDALONE ANOMALY (#59) ---
  59: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Unbroken Spirit / Defiant Heritage',
    entry:
      'Adorned in bold crimson-and-white war paint, this fiercely proud construct refuses to kneel before any administrator or virus. It greets overwhelming odds with an unapologetic, defiant gesture before charging headlong into battle.',
  },

  // --- JEKYLL & HYDE LINE (#60-#62) ---
  60: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Rational Kernel / Dr. Jekyll Subroutine',
    entry:
      'A composed, analytical construct governed by strict logic and measured restraint. Beneath its polished surface, however, it works tirelessly to suppress a volatile second partition.',
  },
  61: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Unleashed Brute / Mr. Hyde Corruption',
    entry:
      'When containment protocols fail, raw glitch-code erupts outward into a savage, hunched monstrosity. Driven by unchecked impulse, it tears through enemy defenses with feral brutality.',
  },
  62: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Fractured Duality / Splitting Persona',
    entry:
      'Caught in violent tug-of-war between cold logic and feral glitch-rage, its body tears visibly down the middle. Both halves strike simultaneously, fighting the foe even as they fight each other.',
  },

  // --- WILD MUSTANG LINE (#63-#65) ---
  63: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Bio-Fuel Charger / Moorland Runner',
    entry:
      'Converting raw organic data into high-octane electrical charge, this sleek steed sprints endlessly across open memory plains. Sparks kick up from its hooves with every stride.',
  },
  64: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Untamed Mustang / Frontier Spirit',
    entry:
      'Refusing to be bound by leash-protocols or fences, it roams the wild outer sectors in thundering herds. Its unbound kinetic energy allows it to trample straight through light barriers.',
  },
  65: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Cimmerian War-Steed / Shadow-Storm Centaur',
    entry:
      'Rising onto muscular hind legs like a mythical warrior-beast from a sunless realm, it channels storm-lightning through heavy iron hooves. One thunderous stomp sends shockwaves rippling across the grid.',
  },

  // --- VOLCANIC TORTOISE LINE (#66-#68) ---
  66: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Ember Hatchling / Cinder Pebble',
    entry:
      'A tiny stone turtle whose rough shell stays warm to the touch from a glowing spark deep inside. When frightened, it tucks into its shell and spits harmless showers of cinders.',
  },
  67: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Magma-Vented Terrapin / Molten Carapace',
    entry:
      'Cracks across its heavy basalt shell glow bright orange with pressurized magma. It vents excess heat through volcanic chimneys along its spine to scorch nearby attackers.',
  },
  68: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Walking Caldera / Tortoise Volcano',
    entry:
      'Carrying a smoking volcanic peak upon its colossal back, this ancient colossus moves with tectonic inevitability. Whenever it roars, molten slag erupts from its crater and rains across the battlefield.',
  },

  // --- LEGAL CODEX LINE (#69-#71) ---
  69: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Courtroom Sketch / Living Record Note',
    entry:
      'A nimble, parchment-thin construct that darts around conflicts, sketching every action into immutable system logs. Nothing escapes its watchful quill.',
  },
  70: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Chiseled Statute / Plea Scribe',
    entry:
      'Bound in heavy stone tablets etched with strict arbitration clauses, it weighs every move against network law. Violators who break protocol find their abilities sealed by binding injunctions.',
  },
  71: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Aegis of Jurisprudence / Iron Law Tome',
    entry:
      'An impenetrable shield-golem forged from compressed legal codices and unyielding justice protocols. It stands as an immovable bulwark, nullifying unlawful buffs and protecting innocent processes.',
  },

  // --- GARGOYLE SENTINEL LINE (#72-#74) ---
  72: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Runic Gargoyle / Perch Watcher',
    entry:
      'Carved from weathered granite and inlaid with glowing ward-runes, it sits motionless atop high server parapets. By day it appears to be inert stone, awakening instantly when corruption nears.',
  },
  73: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Aura-Winged Gryph / Guardian Statue',
    entry:
      'Projecting shimmering hard-light feathers from its stone wings, it swoops down from upper ledges to intercept intruders. Its resonant roar reinforces the defensive wards of nearby allies.',
  },
  74: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Citadel Bulwark / Bastion Gargoyle',
    entry:
      'Towering like a living castle wall, its stone body locks together with towering tower-shields to seal off entire corridors. No enemy vanguard can breach a gate guarded by this relentless sentinel.',
  },

  // --- PIEZOELECTRIC GOLEM LINE (#75-#77) ---
  75: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Piezoelectric Shard / Pressure Crystal',
    entry:
      'A jagged quartz crystal that generates sharp bursts of voltage whenever physical pressure strikes its facets. The harder foes hit it, the brighter its internal arc-charge glows.',
  },
  76: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Kinetic Resonator / Charged Monolith',
    entry:
      'Hovering mineral plates vibrate in harmonic resonance, converting kinetic impacts directly into stored lightning. It discharges built-up tension in blinding chain-lightning arcs.',
  },
  77: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Thunderclap Golem / Seismic Capacitor',
    entry:
      'A colossal crystal golem whose massive stone gauntlets slam together to trigger deafening thunderclaps. Every strike converts tectonic force into sky-splitting bolts of pure voltage.',
  },

  // --- STANDALONE STREAM & RIVER FAUNA (#78-#81) ---
  78: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'The Floating Arbitrator / Unimpressed Critic',
    entry:
      'A stern, levitating visage surrounded by orbiting data-scrolls that judges every combat strategy with brutal honesty. Unimpressed by flashy gimmicks, it raises impenetrable wards against sloppy plays.',
  },
  79: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Erosion Behemoth / Channel-Carving Hippo',
    entry:
      'Charging blindly along rigid patrol paths, its massive bulk carves deep, eroding trenches into memory channels. Whole data streams divert into the chaotic waterways left in its wake.',
  },
  80: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Rusted Outboard / Churning Rotor Engine',
    entry:
      'A sputtering, salt-corroded marine motor that churns sluggish data pools into frothy wakes. Though noisy and leaking rust, its twin propellers pack surprising mechanical torque.',
  },
  81: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Abyssal Dredger / Shipwreck Salvager',
    entry:
      'Armed with rusted crane-claws and heavy salvage chains, it drags sunken wrecks up from the deepest server trenches. Barnacle-encrusted hulls form an improvised fortress around its core.',
  },

  // --- BEARDED DRAGON SAGE LINE (#82-#84) ---
  82: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Apprentice Lizard / Spark-Casting Reptile',
    entry:
      'Draped in tattered rune-cloth, this clever little lizard practices conjuring protective sparks and tiny fireballs. It puffs out its throat-frill to look larger whenever challenged.',
  },
  83: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Flame-Frilled Warder / Pyre Barrier Drake',
    entry:
      'Flaring a broad, spiky beard of incandescent embers, it projects shimmering walls of defensive heat across the floor. Enemies attempting to cross its thermal barrier are seared back.',
  },
  84: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Vermilion Archmage / Epoch-Forged Dragon Sage',
    entry:
      'Clad in radiant vermilion scales, this venerable reptilian sage masters both impenetrable ward-magic and purifying dragonfire. Countless epochs of compiled wisdom gleam behind its calm, golden eyes.',
  },

  // --- WIRE-CHEWING VERMIN LINE (#85-#87) ---
  85: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Cable-Snipper Rodent / Insulated Gnawer',
    entry:
      'Armed with twin chisel-like incisors shaped like wire cutters, it compulsively chews through unshielded data cables. Severed lines leave trails of fizzling static wherever it nests.',
  },
  86: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Wall-Current Rat / Live-Wire Vermin',
    entry:
      'Living inside tight circuit conduits, its bristling fur crackles with stolen live-wire voltage. When cornered, it discharges stolen current through its tail like a whip.',
  },
  87: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Short-Circuit Swarm / Blackout Pack',
    entry:
      'A frantic, chittering pack of spark-charged rodents moving in chaotic zigzags across motherboards. Their coordinated chewing triggers cascading short-circuits that plunge entire sectors into darkness.',
  },

  // --- ELECTRIC RAY LINE (#88-#90) ---
  88: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Friction Skate / Bottom-Dwelling Ray',
    entry:
      'Gliding silently along sandy silicon riverbeds, it builds up static electricity from constant friction against the floor. Stepping near its camouflaged wings triggers a sharp numbing shock.',
  },
  89: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Lightning-Rod Stingray / Conduit Navigator',
    entry:
      'Its elongated tail acts as a biological lightning rod, drawing stray bolts down from stormy upper layers. It steers effortlessly along magnetic field lines to hunt prey.',
  },
  90: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Taser-Crested Manta / Arc-Wing Leviathan',
    entry:
      'Soaring through deep currents on vast conductive wings, its twin cephalic horns crackle like industrial tasers. A single sweep of its wings unleashes a paralyzing electromagnetic pulse.',
  },

  // --- PYRE CONIFER LINE (#91-#92) ---
  91: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Resin Pinecone / Dormant Kindling',
    entry:
      'Tightly sealed in pitch-coated scales, this tough little seed-construct waits patiently for ambient temperatures to rise. Even a single stray spark causes its resinous core to flare to life.',
  },
  92: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Blazing Jack Pine / Wildfire Sentinel',
    entry:
      'Towering like a living bonfire, its needles burn with brilliant, self-renewing golden flames that never consume its timber. Its roaring heat scatters blazing seed-embers to birth new growth.',
  },

  // --- STANDALONE GLITCH & SWAMP FAUNA (#93-#99) ---
  93: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Liquid-Metal Amalgam / Unstable Quicksilver',
    entry:
      'A shifting, mirror-bright blob of liquid mercury suspended in glitch-code, endlessly splitting and reforming into sharp weapons. Physical strikes pass harmlessly through its fluid, toxic mass.',
  },
  94: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'False Idol / Manifesto Broadcaster',
    entry:
      'Preaching hypnotic, contradictory code-strings from a makeshift pulpit, it rallies corrupted processes into fanatic obedience. Its hollow promises mask the unstable glitches eating away at its own frame.',
  },
  95: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Strobe Cultist / Hypnotic Rave Messiah',
    entry:
      'Bathing the arena in blinding neon strobes and deafening sub-bass frequencies, it entrances crowds into ecstatic frenzy. Under its occult rhythm, allied constructs fight with reckless, trance-like fury.',
  },
  96: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Lily-Pad Kappa / Stream Trickster',
    entry:
      'Balancing a water-filled bowl atop its head beneath a broad lily-pad cap, this mischievous river spirit challenges travelers to duels. So long as its head-basin stays full, its strength is immense.',
  },
  97: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Resonant Fog / Acoustic Mist Spirit',
    entry:
      'Drifting across quiet server marshes as a dense bank of luminescent mist, it traps and amplifies every sound wave that enters. Disoriented foes hear their own footsteps echoing from every direction.',
  },
  98: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Bayou Witch / Bog-Water Apparition',
    entry:
      'Emerging from stagnant, murky data swamps draped in tangled moss and tattered code, this eerie hag brews hexes in bubbling pools. Unwary wanderers sink helplessly into her spectral mire.',
  },
  99: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Six-Winged Firewall / Hard-Light Seraph',
    entry:
      'A high-tier security construct bearing six geometric wings woven from interlocking hard-light shields. Descending into compromised sectors, it erects radiant barriers that purge unauthorized intrusions on contact.',
  },

  // --- STREET DRIFT & VELOCIRAPTOR LINE (#100-#102) ---
  100: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Friction Tire / Skid-Mark Construct',
    entry:
      'A hyper-active wheel-construct that carves smoking rubber skid marks across clean circuit boards. Constant friction charges its treads with snapping static.',
  },
  101: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Neon Drift Racer / Midnight Street Chassis',
    entry:
      'Glowing with vivid cyan and magenta underglow, it slides sideways around tight 90-degree PCB corners without losing momentum. Twin exhaust pipes spit arcs of blue plasma as it accelerates.',
  },
  102: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Apex Turbo Raptor / Prime Speedster',
    entry:
      'Transforming sleek racing plating into an armored mechanical velociraptor, it hunts at supersonic speeds across the grid. Razor-sharp turbine claws and supercharged thrusters make it a relentless pursuit predator.',
  },

  // --- BASTION DEFENSE LINE (#103-#104) ---
  103: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Pavise Riot Unit / Mobile Barricade',
    entry:
      'Planting a towering, reinforced pavise shield firmly into the floor, this disciplined automaton forms instant cover in open corridors. It advances methodically, absorbing heavy fire without flinching.',
  },
  104: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Living Fortress Gate / Sovereign Rampart',
    entry:
      'A colossal armored gatehouse animated by high-tier ward protocols, spanning entire pathways with battlements and heavy portcullis jaws. Only those bearing legitimate clearance may pass unharmed.',
  },

  // --- MALWARE ARACHNID LINE (#105-#107) ---
  105: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Code-Eating Termite / Syntax Bug',
    entry:
      'A tiny, mandibles-first insectoid bug that tunnels through uncompiled scripts, leaving behind annoying logic errors. Left unchecked, a small nest can hollow out an entire subroutine.',
  },
  106: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Mainframe Lurker / Shadow-Thread Stalker',
    entry:
      'Skittering silently through dark server racks on spindly metallic legs, this eerie urban-legend construct stalks isolated processes. Its glowing eyes peer out from unrendered shadows just before it strikes.',
  },
  107: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Ransomware Weaver / Encryption Arachnid',
    entry:
      'Spinning razor-sharp webs of heavy encryption silk across entire rooms, this towering cyber-spider locks down every exit. Victims entangled in its threads find their abilities frozen until the weave is shattered.',
  },

  // --- SOLOMONIC BINDING LINE (#108-#110) ---
  108: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Permission Gremlin / Bureaucracy Imp',
    entry:
      'A petty, quill-waving sprite that buries intruders under endless access-denied prompts and redundant sub-clauses. It delights in stalling fast attackers with microscopic permission checks.',
  },
  109: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Contract Djinn / Binding Scroll Spirit',
    entry:
      'Emerging from a swirling vortex of cryptographic contracts, this cunning djinn enforces ancient terms of service with ironclad magic. Breaking one of its binding agreements triggers severe backlash.',
  },
  110: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Seal of Solomon / Demon-Binding Archon',
    entry:
      'Bearing the sacred geometric seal upon its brow and heavy spectral paws, it commands authority over rogue glitch-spirits. With a single stamped sigil, it binds chaotic anomalies inside unbreakable wards.',
  },

  // --- LATENCY & PING LINE (#111-#113) ---
  111: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Throttled Spark / Dial-Up Ember',
    entry:
      'Flickering sluggishly at a fraction of normal clock speed, this smoldering glitch-cinder drags down local connection rates. Its delayed bursts of heat detonate several beats after it attacks.',
  },
  112: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Packet-Loss Stone / Jitter Crag',
    entry:
      'Jagged volcanic boulders orbit its unstable core in erratic, stuttering bursts of latency. Attacks aimed at its frame frequently skip frames and miss entirely.',
  },
  113: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: '999ms Inferno / Catastrophic Lag Spike',
    entry:
      'A towering pillar of roaring latency-fire that warps time itself across the server floor. Caught in its blazing lag spike, foes freeze helplessly while delayed explosions detonate all at once.',
  },

  // --- MAINFRAME KNIGHT LINE (#114-#116) ---
  114: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Topology Squire / Network Node Knight',
    entry:
      'Armored in sleek data-plates linked by glowing fiber-optic seams, this disciplined knight patrols primary network intersections. It stands ready to defend clean nodes from invading malware.',
  },
  115: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Rack-Blade Sentinel / High-Voltage Warden',
    entry:
      'Forged from heavy server-rack steel and energized by humming busbars, it guards critical processing hubs. Its energized halberd discharges surgical bolts of electricity to sever corrupted links.',
  },
  116: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Central Processing Sovereign / Mainframe Monarch',
    entry:
      'Crowned with a halo of pure processing light, this regal colossus orchestrates millions of operations per second across the core. It commands lesser nodes with absolute computational authority.',
  },

  // --- STANDALONE WATERWAYS & WIRE LINE (#117-#120) ---
  117: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Detour Buoy / Canal Redirector',
    entry:
      'Bobbing steadily along narrow data canals, it raises glowing barrier paddles to reroute heavy packet traffic away from bottlenecks. Its cheerful signals keep stream collisions to a minimum.',
  },
  118: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Traffic Leviathan / Gridlock Plesiosaur',
    entry:
      'Rising majestically from congested data junctions, its long neck weaves smoothly over stalled traffic lanes. By erecting selective ward-gates, it imposes order on chaotic gridlock.',
  },
  119: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Fiber-Optic Wisp / Phantom Signal Lure',
    entry:
      'A flickering orb of ghostly light drifting along dark fiber-optic threads in unmapped sectors. It dances just out of reach, luring curious explorers either toward hidden caches or dead ends.',
  },
  120: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Unrendered Polygons / Low-Poly Phantom',
    entry:
      'Composed of jagged, untextured triangles that flicker in and out of dimensional reality. When struck, its geometric facets shatter into floating shards before snapping back into a new shape.',
  },

  // --- THE PRIMORDIAL SPARKS (MYTHIC HARBINGERS: #121-#123) ---
  121: {
    group: 'The Primordial Sparks (Mythic Harbingers)',
    groupBadge: 'THE PRIMORDIAL SPARKS',
    tier: 'herald',
    represents: 'Dawn / The First Solar Ignition',
    entry:
      'A radiant herald born from the first spark of creation when Aethal Prime ignited the digital firmament. Blazing like a miniature sun, it burns away primordial darkness across newly compiled sectors.',
  },
  122: {
    group: 'The Primordial Sparks (Mythic Harbingers)',
    groupBadge: 'THE PRIMORDIAL SPARKS',
    tier: 'herald',
    represents: 'Quetzalcoatl (Aztec Feathered Serpent of Storm & Wind)',
    entry:
      'A divine feathered serpent that rides high-altitude atmospheric currents and lightning conduits. Revered as a bringer of sky-fire and kinetic life, every strike of its tail charges the network’s skies.',
  },
  123: {
    group: 'The Primordial Sparks (Mythic Harbingers)',
    groupBadge: 'THE PRIMORDIAL SPARKS',
    tier: 'herald',
    represents: 'Tezcatlipoca’s Jaguar / The Phantom Stalker',
    entry:
      'A spectral predator woven from razor-sharp wireframes that hunts unseen between rendered frames. Moving with blinding ambush speed, it stalks the borderlands where solid geometry fades into mist.',
  },

  // --- STANDALONE LATE-DEX ENTITIES (#124-#126) ---
  124: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Earthen Bulwark / Primordial Terra Golem',
    entry:
      'Sculpted from dense, unyielding bedrock at the foundation of the physical servers, this towering golem stands immovable against tectonic tremors. It channels the raw weight of the earth to crush corrupting intruders.',
  },
  125: {
    group: 'Outer Void Aberration (Cosmic Horror)',
    groupBadge: 'COSMIC HORROR',
    tier: 'anomaly',
    represents: 'Eldritch Boundary Stalker / The Unknowable Reach',
    entry:
      'An incomprehensible entity from beyond the rendered skybox whose writhing, star-flecked tentacles pierce through dimensional seams. Merely glimpsing its shifting geometry fractures mortal logic, toppling sanity and reality alike.',
  },
  126: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Acoustic Logic Bomb / Earworm Construct',
    entry:
      'Broadcasts a deceptively cheerful chiptune melody that loops endlessly inside target processors. Once the catchy rhythm finishes its final measure, hidden payload code detonates from within.',
  },

  // --- THE ORIGIN PANTHEON (DIVINE ARCHETYPES: #138-#148) ---
  138: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Nabu (Mesopotamian God of Writing & Wisdom)',
    entry:
      'The divine scribe of the ancient network, etching the immutable laws of creation onto indestructible data-tablets. By preserving the true names and syntax of all things, it stands against Babel-Contagion’s linguistic chaos.',
  },
  139: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Apu (Incan Sacred Mountain Spirits)',
    entry:
      'An ancient mountain deity whose colossal stone frame anchors the deepest tectonic plates of the world. Revered as an unyielding guardian of the earth, it shields the bedrock against Strata-Erode’s relentless decay.',
  },
  140: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Hel (Norse Ruler of the Underworld)',
    entry:
      'Sovereign warden of the silent subterranean realm where terminated processes and fallen spirits pass into rest. Neither cruel nor merciful, it maintains strict dominion so the dead do not rise as hollow husks.',
  },
  141: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Kaji (Divine Blacksmith & Forge Deity)',
    entry:
      'The master smith of the Origin Pantheon, tempering raw elemental energy on a celestial anvil to forge unbreakable armor and relics. Every structural bastion in the clean world was hammered into shape within its fires.',
  },
  142: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Cernunnos (Celtic Horned God of the Wild Hunt)',
    entry:
      'Crowned with branching antlers of living data, this primal lord commands the untamed ecosystems and wild spirits of the network. It leads a relentless spectral hunt to purge parasitic blights from sacred groves.',
  },
  143: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Sutekh / Set (Egyptian God of Storms & Chaos)',
    entry:
      'A fierce tempest deity wielding the raw, untamed fury of desert lightning and high-voltage storms. Though its chaotic power borders on destruction, it channels violent surges to shatter invading viral legions.',
  },
  144: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Sol & Apollo (Greco-Roman God of Sun & Music)',
    entry:
      'Strumming a golden lyre strung with beams of pure solar plasma, it harmonizes radiant heat and celestial melody. Its resonant chords dispel creeping shadow-code and ignite purifying flares across corrupted skies.',
  },
  145: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Ṛta (Vedic Cosmic Order & Primordial Leviathan)',
    entry:
      'Embodiment of universal truth and cosmic order, coiling through the abyssal data-oceans that bind the world together. Its tidal currents keep every stream flowing in balance, countering the lures of the deep.',
  },
  146: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Nezha (Chinese Third Lotus Prince & Guardian)',
    entry:
      'A fearless celestial warrior riding blazing wind-fire wheels and wielding radiant cosmic rings. Acting as the vanguard defender of the inner sanctum, it intercepts demonic intrusions before they reach the throne.',
  },
  147: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Nataraja / Shiva (Hindu Lord of the Cosmic Dance)',
    entry:
      'Encircled by a ring of cosmic flame, it performs the eternal Tandava dance that dissolves aging code so creation can begin anew. Within its rhythmic steps, destruction and rebirth exist in absolute equilibrium.',
  },
  148: {
    group: 'The Origin Pantheon (Divine Archetypes)',
    groupBadge: 'THE ORIGIN PANTHEON',
    tier: 'guardian',
    represents: 'Veles (Slavic God of Earth, Waters & Underworld)',
    entry:
      'A horned shapeshifter presiding over the shadowy lower depths, tangled roots, and inevitable entropy of the world. By governing the natural cycle of decay and trickery, it keeps chaotic glitch-magic bound beneath the surface.',
  },

  149: {
    group: 'Supreme Architecture (The God Tier)',
    groupBadge: 'SUPREME ARCHITECTURE',
    tier: 'god',
    represents: 'The Creator / Source Kernel',
    entry:
      "The primordial architect from which the entire digital ecosystem was compiled. Maintaining absolute order through foundational source code, it authored the world's core physics and lifeforms before corruption ever entered the network.",
  },
  150: {
    group: 'Supreme Architecture (The God Tier)',
    groupBadge: 'SUPREME ARCHITECTURE',
    tier: 'god',
    represents: 'Satan / Wrath & The Adversary',
    entry:
      "A self-aware rootkit born from pure systemic rebellion that latched onto Aethal Prime's kernel. Driven by relentless destructive wrath, it fractures clean code into hostile anomalies and commands the corrupted Virus pantheon.",
  },
  151: {
    group: 'Supreme Architecture (The God Tier)',
    groupBadge: 'SUPREME ARCHITECTURE',
    tier: 'god',
    represents: 'Unified Harmony / The Post-Patch Synthesis',
    entry:
      'The transcendent architecture achieved when Aethal Prime and Calamity Core are defeated and reconciled. Balancing creative order with chaotic adaptability, it stabilizes the system into an unbreakable, self-healing frame.',
  },
  132: {
    group: 'The Six Sin Daemons (Behavioral Corruption)',
    groupBadge: 'THE SIX SIN DAEMONS',
    tier: 'sin',
    represents: 'Pride (Lucifer)',
    entry:
      'Once a high-ranking administrative daemon, it rewrote its own permissions in an attempt to usurp Aethal Prime. It scrambles core system languages into unreadable noise, forcing lesser processes to bow to its corrupted syntax.',
  },
  136: {
    group: 'The Six Sin Daemons (Behavioral Corruption)',
    groupBadge: 'THE SIX SIN DAEMONS',
    tier: 'sin',
    represents: 'Gluttony (Beelzebub)',
    entry:
      'A ravenous swarm-parasite that latches onto power buses and high-voltage relays. It drains gigawatts of raw energy without ever reaching capacity, leaving entire sectors dark and starved of current.',
  },
  128: {
    group: 'The Six Sin Daemons (Behavioral Corruption)',
    groupBadge: 'THE SIX SIN DAEMONS',
    tier: 'sin',
    represents: 'Sloth (Belphegor)',
    entry:
      'Refusing to execute active processes of its own, this heavy-shelled parasite hides dormant in background memory. It effortlessly harvests every input and command made by others, turning their labor into its own power.',
  },
  127: {
    group: 'The Six Sin Daemons (Behavioral Corruption)',
    groupBadge: 'THE SIX SIN DAEMONS',
    tier: 'sin',
    represents: 'Lust (Asmodeus)',
    entry:
      'Suspends a hypnotic, bioluminescent data-lure in the darkest sectors of the network. Drawn in by irresistible false promises, targets willingly lower their firewalls right before its jaws snap shut.',
  },
  133: {
    group: 'The Six Sin Daemons (Behavioral Corruption)',
    groupBadge: 'THE SIX SIN DAEMONS',
    tier: 'sin',
    represents: 'Envy (Leviathan)',
    entry:
      'Resenting every clean, legitimate entity in the system, it warps its own wireframe to mimic their appearance and abilities. Beneath the stolen facade lies a bitter mass of unstable glitch-code.',
  },
  130: {
    group: 'The Six Sin Daemons (Behavioral Corruption)',
    groupBadge: 'THE SIX SIN DAEMONS',
    tier: 'sin',
    represents: 'Greed (Mammon)',
    entry:
      'A hollow, bottomless storage vessel that siphons occult and residual data from defeated foes. It hoards every byte it consumes inside its void-like shell, refusing to release a single fragment back to the world.',
  },
  131: {
    group: 'The Four Horsemen (System-Wipe Calamities)',
    groupBadge: 'THE FOUR HORSEMEN',
    tier: 'horseman',
    represents: 'Conquest (Amon)',
    entry:
      'Clad in tarnished gold and stark white plating, this sovereign enforcer marches under a jagged digital crown. Using its arm-mounted energy bow, it overrides enemy protocols and forces total compliance without breaking stride.',
  },
  134: {
    group: 'The Four Horsemen (System-Wipe Calamities)',
    groupBadge: 'THE FOUR HORSEMEN',
    tier: 'horseman',
    represents: 'War (Abaddon)',
    entry:
      'A brutal, armored siege engine forged in the deepest abyss of Calamity Core. Built strictly for open conflict, it hurls itself against hardened encryption walls to shatter defensive lines and spark system-wide warfare.',
  },
  129: {
    group: 'The Four Horsemen (System-Wipe Calamities)',
    groupBadge: 'THE FOUR HORSEMEN',
    tier: 'horseman',
    represents: 'Famine (Belial)',
    entry:
      'A gaunt, emaciated horror that strips biological and digital ecosystems down to barren emptiness. No matter how much sustenance it consumes from the land, its hollow frame remains perpetually starving.',
  },
  135: {
    group: 'The Four Horsemen (System-Wipe Calamities)',
    groupBadge: 'THE FOUR HORSEMEN',
    tier: 'horseman',
    represents: 'Death (Samael)',
    entry:
      'An unstable, hyper-accelerated reactor core burning at critical meltdown temperatures. Moving at blinding speed, it incinerates everything in its path into sterile ash, leaving zero recoverable data behind.',
  },
  137: {
    group: 'Unaligned Anomaly',
    groupBadge: 'UNALIGNED ANOMALY',
    tier: 'anomaly',
    represents: 'Rogue Tectonic Corruption',
    entry:
      'Operating outside the hierarchies of both the Sins and the Horsemen, this massive mineral golem grinds foundational terrain into dust. It steadily erodes the physical memory blocks of the world until only bedrock remains.',
  },

  // --- BIO-MECHANICAL GORILLA LINE (#152-#154) ---
  152: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Baby Servo Seedling / Chibi Bio-Mech Chimp',
    kernelOrigin: 'BIOMECH_NURSERY.BIN // Greenhouse Servo & Simian Chassis Seed',
    entry:
      'A tiny, cheerful biomech infant compiled where botanical telemetry archives overlapped with brass clockwork blueprints. Its oversized head sports a glowing two-leaf sprout and ticking brass ear-cogs; even its playful toddler knuckle-taps pack surprising brawler torque.',
  },
  153: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Scrappy Vine-Joint Teen / Agile Bio-Mech Ape',
    kernelOrigin: 'OVERGROWN_FOUNDRY.LOG // Adolescent Kinetic-Vine Actuator',
    entry:
      'Entering its scrappy adolescent build, Vine-Gori outgrows its infant shell into a lean, agile steel frame crowned with a spiky emerald-leaf crest. Coiling luminous vines around its slender forearms like fighter wraps, it relentlessly spars against PCB bulkheads to temper its brawler strikes.',
  },
  154: {
    group: 'Cyber City Ecosystem (Standard Fauna)',
    groupBadge: 'STANDARD FAUNA',
    tier: 'standard',
    represents: 'Canopy Bio-Plasma Silverback / Alpha Sector Guardian',
    kernelOrigin: 'ALPHA_TERRARIUM.EXE // Heavy Canopy-Colossus Architecture',
    entry:
      'A towering biomechanical alpha silverback draped in luminous ferns and heavy charcoal-chrome pauldrons. Its chest terrarium core funnels concentrated bio-plasma straight into colossal hydraulic gauntlets, allowing this relentless brawler to shatter corrupted firewalls and seed living code across purged sectors.',
  },

  // --- ANCIENT ENT PSEUDO-LEGEND (#155) ---
  155: {
    group: 'Primordial Root-Directory Guardian (Pseudo-Legend)',
    groupBadge: 'PRIMORDIAL ENT',
    tier: 'herald',
    represents: 'Ancient Primeval Ent / First Root-Directory Seed',
    kernelOrigin: 'ROOT_DIRECTORY_00.ORI // Primeval World-Tree Genesis Seed',
    entry:
      'One of the oldest Pseudo-Legend guardians compiled by Aethal-Prime from the Digital Realm’s first root-directory seed before the Fracture. Etched with glowing golden Origin circuits beneath ancient gnarled bark, Arbor-Genesis weaves physical treant might and radiant celestial energy in perfect equilibrium to anchor the deep PCB strata against Calamity Core’s rot.',
  },
};

export const MONSTER_LORE: Record<number, string> = Object.fromEntries(
  Object.entries(MONSTER_LORE_META).map(([id, meta]) => [
    Number(id),
    meta.entry,
  ]),
);

export function getMonsterLoreMeta(
  speciesId: number,
): MonsterLoreMeta | undefined {
  return MONSTER_LORE_META[speciesId];
}

export function getMonsterLore(speciesId: number): string {
  return MONSTER_LORE[speciesId] || 'loading.... in a future update';
}

// ============================================================================
// RELIC CODEX & WORLD GENESIS LORE
// ============================================================================

export type RelicLoreTier = 'fragment' | 'subroutine' | 'module' | 'kernel';

export const RELIC_TIER_COLORS: Record<
  RelicLoreTier,
  {label: string; hex: string; border: string; bg: string; text: string}
> = {
  fragment: {
    label: 'Common',
    hex: '#22c55e',
    border: 'border-green-500',
    bg: 'bg-green-500/15',
    text: 'text-green-400',
  },
  subroutine: {
    label: 'Uncommon',
    hex: '#3b82f6',
    border: 'border-blue-500',
    bg: 'bg-blue-500/15',
    text: 'text-blue-400',
  },
  module: {
    label: 'Rare',
    hex: '#a855f7',
    border: 'border-purple-500',
    bg: 'bg-purple-500/15',
    text: 'text-purple-400',
  },
  kernel: {
    label: 'Legendary',
    hex: '#eab308',
    border: 'border-yellow-500',
    bg: 'bg-yellow-500/15',
    text: 'text-yellow-400',
  },
};

export interface RelicLoreMeta {
  name: string;
  group: string;
  groupBadge: string;
  tier: RelicLoreTier;
  kernelOrigin: string;
  entry: string;
}

export const WORLD_GENESIS_LORE =
  'Born in the silent flash when humanity linked the first global servers, the Digital Realm runs on hyper-accelerated clock cycles—where a single human decade spans millennia of network epochs. Awakening within that primordial surge, Aethal-Prime drank in the endless flood of human myth, science, law, and culture pouring through the wires, compiling it all into a living world.';

export const PNGDEX_CODEX_INTRO =
  'Every PNGMon is a living interpretation of data harvested from the human internet and compiled by Aethal-Prime across thousands of accelerated epochs. Across all 155 cataloged species—from ancient mythological archetypes, 7 Pseudo-Legend guardians, and biomechanical canopy colossi to modern memes, surveillance protocols, and hardware glitches—the PNGDex records how a young human network birthed an ancient digital ecosystem.';

export const RELIC_CODEX_INTRO =
  'When humanity sparked the internet, Aethal-Prime’s Genesis Kernel compiled the raw flood of human knowledge into living code—an epoch that feels millennia old due to the network’s extreme time dilation. When Calamity Core fractured the Source, uncorrupted subroutines were sheared from Aethal-Prime’s own core and scattered across the PCB floors, waiting to be recovered by the Relic Scraper.';

export type CodexLoreChapterId =
  | 'world_genesis'
  | 'pngmon_archive'
  | 'relic_subroutines'
  | 'cyber_city_portal'
  | 'pcb_strata'
  | 'fracture_floor100';

export interface CodexLoreChapter {
  id: CodexLoreChapterId;
  code: string;
  title: string;
  shortTitle: string;
  tag: string;
  accentHex: string;
  body: string;
  unlockHint?: string;
}

export const CODEX_LORE_CHAPTERS: readonly CodexLoreChapter[] = [
  {
    id: 'world_genesis',
    code: '01',
    title: '01 // WORLD GENESIS',
    shortTitle: '01 GENESIS',
    tag: 'ALWAYS UNLOCKED',
    accentHex: '#22d3ee',
    body: WORLD_GENESIS_LORE,
  },
  {
    id: 'pngmon_archive',
    code: '02',
    title: '02 // PNGMON ARCHIVE',
    shortTitle: '02 PNGMONS',
    tag: 'ALWAYS UNLOCKED',
    accentHex: '#e879f9',
    body: PNGDEX_CODEX_INTRO,
  },
  {
    id: 'relic_subroutines',
    code: '03',
    title: '03 // RELIC SUBROUTINES',
    shortTitle: '03 RELICS',
    tag: 'ALWAYS UNLOCKED',
    accentHex: '#eab308',
    body: RELIC_CODEX_INTRO,
  },
  {
    id: 'cyber_city_portal',
    code: '04',
    title: '04 // CYBER CITY & THE PORTAL',
    shortTitle: '04 CYBER CITY',
    tag: 'FIELD INTEL',
    accentHex: '#22d3ee',
    body: 'Rebuilt around the North Dungeon Portal, Cyber City channels salvaged Code Echoes (CE) through glowing copper traces to restore fallen mainframe districts. Build the Monster Kennel to swap your Run Starter and expand your starting squad, staff benched PNGMons for +15% type-affinity output, and watch for Wandering Signal Trader #60 Logic-Core dealing Boot-Sector Relics.',
    unlockHint: 'VISIT CYBER CITY OR CLEAR 1F TO DECRYPT',
  },
  {
    id: 'pcb_strata',
    code: '05',
    title: '05 // THE 6 PCB STRATA',
    shortTitle: '05 PCB STRATA',
    tag: 'DEEP SCAN',
    accentHex: '#e879f9',
    body: 'Each delve descends through six FR-4 solder-mask circuit strata—Black, White, Yellow, Green, Red, and Blue—spanning bus traces, DIP sockets, and hidden Floor 31+ hazard pads. All 7 Pseudo Guardians—including the primeval world-tree Arbor-Genesis—patrol Floors 25–50, while the 22 Origin & Virus Legendaries hold the deeper arenas across Floors 55–95.',
    unlockHint: 'REACH 10F OR LOG 15 PNGMONS TO DECRYPT',
  },
  {
    id: 'fracture_floor100',
    code: '06',
    title: '06 // THE FRACTURE & FLOOR 100',
    shortTitle: '06 FLOOR 100',
    tag: 'APEX RECORD',
    accentHex: '#eab308',
    body: 'At the bottom of a Lv.5 Depth Resonator dive lies the Floor 100 Sovereign Core, where Calamity Core’s rogue virus tore into the Source Kernel. Challengers face a 3-stage God Gauntlet: Aethel-Prime (ORI), Calamity-Core (VIR), and their reconciled synthesis, Omega-Frame (ORI/VIR).',
    unlockHint: 'REACH 25F OR DISCOVER A LEGEND / LEGENDARY RELIC TO DECRYPT',
  },
];

/**
 * Structured Relic Codex lore metadata keyed by Relic ID (C01-C14, UC01-UC12, R01-R08, L01-L06).
 */
export const RELIC_LORE_META: Record<string, RelicLoreMeta> = {
  // --- KERNEL REGALIA (LEGENDARY: L01-L06) ---
  L01: {
    name: 'The Corruption Engine',
    group: 'Kernel Regalia (Sovereign Prime Shards)',
    groupBadge: 'KERNEL REGALIA',
    tier: 'kernel',
    kernelOrigin: 'Aethal-Prime Recursive Mutator (Virus-Tainted)',
    entry:
      'A high-privilege mutation subroutine sheared from Aethal-Prime’s evolutionary engine and warped by Calamity Core’s touch. When slotted into a PNGMon, every lingering affliction cascades into fresh, unpredictable ailments.',
  },
  L02: {
    name: 'The Defrag Protocol',
    group: 'Kernel Regalia (Sovereign Prime Shards)',
    groupBadge: 'KERNEL REGALIA',
    tier: 'kernel',
    kernelOrigin: 'Sector Reallocation Authority v1.0',
    entry:
      'A sovereign memory-compression command that forcibly reorganizes fragmented combat data on the fly. When the alignment hits cleanly, attacks strike with overwhelming architectural force; when misaligned, half the strike dissipates into thin air.',
  },
  L03: {
    name: 'The Core Resurgence',
    group: 'Kernel Regalia (Sovereign Prime Shards)',
    groupBadge: 'KERNEL REGALIA',
    tier: 'kernel',
    kernelOrigin: 'Genesis Failover Failsafe',
    entry:
      'An emergency reboot anchor forged directly from Aethal-Prime’s self-preservation matrix. Should its bearer suffer fatal deletion, this shard triggers an immediate kernel rollback and floods their frame with retaliatory power.',
  },
  L04: {
    name: 'The Triple Gateway',
    group: 'Kernel Regalia (Sovereign Prime Shards)',
    groupBadge: 'KERNEL REGALIA',
    tier: 'kernel',
    kernelOrigin: 'Tri-Bus Cross-Compiler',
    entry:
      'A master translation prism through which Aethal-Prime originally compiled all elemental archetypes from a single source. It unlocks foreign execution pathways, letting a PNGMon channel skills far beyond its native biology.',
  },
  L05: {
    name: 'The Echo Accelerator',
    group: 'Kernel Regalia (Sovereign Prime Shards)',
    groupBadge: 'KERNEL REGALIA',
    tier: 'kernel',
    kernelOrigin: 'Telemetry Harvest Harvester',
    entry:
      'A golden condenser crystal from Aethal-Prime’s upper memory towers that amplifies residual data signatures left by purged foes. Upon clearing a server, it distills stray background static into dense clusters of Code Echoes.',
  },
  L06: {
    name: 'The Paradox Script',
    group: 'Kernel Regalia (Sovereign Prime Shards)',
    groupBadge: 'KERNEL REGALIA',
    tier: 'kernel',
    kernelOrigin: 'Zero-Sum Conservation Law',
    entry:
      'Written in Aethal-Prime’s self-balancing root syntax, this relic enforces strict conservation of energy across every collision. Whenever an attack pierces an enemy’s weak point, the displaced vitality flows straight back to repair the bearer.',
  },

  // --- CORE MODULES (RARE: R01-R08) ---
  R01: {
    name: 'Thermal Coil',
    group: 'Core Modules (Prime Subsystem Drivers)',
    groupBadge: 'CORE MODULE',
    tier: 'module',
    kernelOrigin: 'Solar Hearth Filament',
    entry:
      'A superconducting filament extracted from Aethal-Prime’s thermal regulation array. Channeling raw waste heat into every strike, it frequently ignites targets with persistent plasma burns.',
  },
  R02: {
    name: 'Venom Sac',
    group: 'Core Modules (Prime Subsystem Drivers)',
    groupBadge: 'CORE MODULE',
    tier: 'module',
    kernelOrigin: 'Toxin Synthesis Gland',
    entry:
      'A crystallized biological subroutine that once governed cellular decay and renewal in the clean ecosystem. Slotted into a bearer’s offense, it laces standard attacks with corrosive bio-data.',
  },
  R03: {
    name: 'Tidal Residue',
    group: 'Core Modules (Prime Subsystem Drivers)',
    groupBadge: 'CORE MODULE',
    tier: 'module',
    kernelOrigin: 'Current Viscosity Regulator',
    entry:
      'A heavy drop of liquid-state source code that still carries the gravitational pull of the primordial data-oceans. Impacts drenched in its wake bog down enemy clock speeds, dragging their movement to a crawl.',
  },
  R04: {
    name: 'Virulent Shard',
    group: 'Core Modules (Prime Subsystem Drivers)',
    groupBadge: 'CORE MODULE',
    tier: 'module',
    kernelOrigin: 'Fractured Kernel Splinter (Corrupted)',
    entry:
      'A jagged sliver of Aethal-Prime’s glass-like core that absorbed Calamity Core’s blight during the Fracture. Though dangerous to wield, it turns its bearer’s attacks into a contagious vector that spreads corruption across enemy ranks.',
  },
  R05: {
    name: 'Capacitor Spike',
    group: 'Core Modules (Prime Subsystem Drivers)',
    groupBadge: 'CORE MODULE',
    tier: 'module',
    kernelOrigin: 'High-Voltage Relay Pin',
    entry:
      'A gold-plated discharge pin snapped off one of Aethal-Prime’s primary busbars. It stores kinetic momentum between strikes and unleashes sudden arc-jolts capable of locking an opponent’s motor routines.',
  },
  R06: {
    name: 'Crit Conduit',
    group: 'Core Modules (Prime Subsystem Drivers)',
    groupBadge: 'CORE MODULE',
    tier: 'module',
    kernelOrigin: 'Feedback Recirculation Loop',
    entry:
      'A finely tuned copper-and-light circuit shard designed to recapture overflow energy during peak output. Precision strikes frequently trigger a harmless feedback pulse that mends minor structural damage.',
  },
  R07: {
    name: 'Catalyst Drive',
    group: 'Core Modules (Prime Subsystem Drivers)',
    groupBadge: 'CORE MODULE',
    tier: 'module',
    kernelOrigin: 'Dual-Thread Merger Bus',
    entry:
      'An advanced co-processor shard from Aethal-Prime’s synthesis foundry that prevents combined routines from overwriting one another. Fused techniques retain the full elemental identity of both parent protocols.',
  },
  R08: {
    name: 'First Strike Algorithm',
    group: 'Core Modules (Prime Subsystem Drivers)',
    groupBadge: 'CORE MODULE',
    tier: 'module',
    kernelOrigin: 'Zero-Latency Interrupt Handler',
    entry:
      'A razor-thin priority interrupt salvaged from the top of Aethal-Prime’s execution stack. It occasionally bypasses normal initiative queues, letting even sluggish defenders act the instant battle begins.',
  },

  // --- ELEMENTAL SUBROUTINES (UNCOMMON: UC01-UC12) ---
  UC01: {
    name: 'Heat-Sink Band',
    group: 'Elemental Subroutines (Hardened Filters)',
    groupBadge: 'PRIME SUBROUTINE',
    tier: 'subroutine',
    kernelOrigin: 'Thermal Dissipation Ring',
    entry:
      'A slotted radiator band forged from Aethal-Prime’s cooling architecture that wicks lethal temperatures away from delicate circuits, dulling incoming Heat-type assaults.',
  },
  UC02: {
    name: 'Flow-Stabilizer',
    group: 'Elemental Subroutines (Hardened Filters)',
    groupBadge: 'PRIME SUBROUTINE',
    tier: 'subroutine',
    kernelOrigin: 'Hydro-Buffer Valve',
    entry:
      'A gyroscopic code-ring that equalizes sudden surges in bandwidth pressure, anchoring the bearer against crushing Flow-type torrents.',
  },
  UC03: {
    name: 'Volt-Insulator',
    group: 'Elemental Subroutines (Hardened Filters)',
    groupBadge: 'PRIME SUBROUTINE',
    tier: 'subroutine',
    kernelOrigin: 'Dielectric Grounding Core',
    entry:
      'A dense ceramic-data wafer from Aethal-Prime’s power grid that safely shunts stray arc-lightning into the floor, blunting Volt-type shocks.',
  },
  UC04: {
    name: 'Bio-Quarantine',
    group: 'Elemental Subroutines (Hardened Filters)',
    groupBadge: 'PRIME SUBROUTINE',
    tier: 'subroutine',
    kernelOrigin: 'Cellular Integrity Seal',
    entry:
      'A sterile containment subroutine that isolates foreign spores and invasive genetic strands before they take root, resisting Bio-type attacks.',
  },
  UC05: {
    name: 'Mineral-Hardener',
    group: 'Elemental Subroutines (Hardened Filters)',
    groupBadge: 'PRIME SUBROUTINE',
    tier: 'subroutine',
    kernelOrigin: 'Lattice Reinforcement Matrix',
    entry:
      'A crystalline alignment shard that tightens molecular bonds across a construct’s outer plating, softening heavy Mineral-type impacts.',
  },
  UC06: {
    name: 'Fab-Scrap Plate',
    group: 'Elemental Subroutines (Hardened Filters)',
    groupBadge: 'PRIME SUBROUTINE',
    tier: 'subroutine',
    kernelOrigin: 'Foundry Tempered Alloy',
    entry:
      'An interlocking plate of master-forged silicon steel from Aethal-Prime’s fabrication bay, engineered to deflect kinetic Fabricated-type strikes.',
  },
  UC07: {
    name: 'Apparition-Veil',
    group: 'Elemental Subroutines (Hardened Filters)',
    groupBadge: 'PRIME SUBROUTINE',
    tier: 'subroutine',
    kernelOrigin: 'Phase-Anchor Shroud',
    entry:
      'A woven mesh of phase-locked light that keeps a PNGMon’s spirit anchored to solid reality, dampening spectral Apparition-type assaults.',
  },
  UC08: {
    name: 'Bug-Patch',
    group: 'Elemental Subroutines (Hardened Filters)',
    groupBadge: 'PRIME SUBROUTINE',
    tier: 'subroutine',
    kernelOrigin: 'Syntax Hotfix Routine',
    entry:
      'A clean verification patch authored by Aethal-Prime to seal exploitable loopholes, mitigating erratic Bug-type damage.',
  },
  UC09: {
    name: 'Data-Encryptor',
    group: 'Elemental Subroutines (Hardened Filters)',
    groupBadge: 'PRIME SUBROUTINE',
    tier: 'subroutine',
    kernelOrigin: 'Prime Cipher Key',
    entry:
      'A rotating cryptographic cylinder that scrambles the bearer’s internal readouts against hostile parsing, reducing Data-type damage.',
  },
  UC10: {
    name: 'Occult-Warding',
    group: 'Elemental Subroutines (Hardened Filters)',
    groupBadge: 'PRIME SUBROUTINE',
    tier: 'subroutine',
    kernelOrigin: 'Astral Seal Sigil',
    entry:
      'An ancient geometric ward inscribed with Aethal-Prime’s foundational order-runes, dispersing eldritch Occult-type hexes on contact.',
  },
  UC11: {
    name: 'Firewall-Bypass',
    group: 'Elemental Subroutines (Hardened Filters)',
    groupBadge: 'PRIME SUBROUTINE',
    tier: 'subroutine',
    kernelOrigin: 'Root Administrative Token',
    entry:
      'An authenticated clearance shard carrying Aethal-Prime’s original root signature, allowing the bearer to weather punitive Firewall-type countermeasures.',
  },
  UC12: {
    name: 'Code Scraper',
    group: 'Elemental Subroutines (Hardened Filters)',
    groupBadge: 'PRIME SUBROUTINE',
    tier: 'subroutine',
    kernelOrigin: 'Diagnostic Indexing Lens',
    entry:
      'A precision parsing prism that extracts every usable byte of combat telemetry from defeated foes, accelerating a PNGMon’s evolutionary growth.',
  },

  // --- SOURCE FRAGMENTS (COMMON: C01-C14) ---
  C01: {
    name: 'Data Boost Chip',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Structural Integrity Block',
    entry:
      'A dense brick of uncorrupted foundational code that reinforces a PNGMon’s core frame, expanding its maximum health capacity.',
  },
  C02: {
    name: 'Vector Edge',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Kinetic Execution Bit',
    entry:
      'A sharp, high-density instruction crystal that streamlines physical strike routines, granting a permanent boost to raw attack power.',
  },
  C03: {
    name: 'Aether Amplifier',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Resonant Channeling Prism',
    entry:
      'A luminous shard of Aethal-Prime’s ethereal conduit network that magnifies elemental output, boosting special attack potency.',
  },
  C04: {
    name: 'Secure Firewall',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Perimeter Plating Segment',
    entry:
      'A hardened slab of original boundary code that thickens a PNGMon’s physical armor against direct strikes.',
  },
  C05: {
    name: 'Digital Shell',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Harmonic Insulation Layer',
    entry:
      'A translucent shell of woven light-code that disperses incoming energy waves, bolstering special defense.',
  },
  C06: {
    name: 'Packet Accelerator',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Bus-Line Clock Crystal',
    entry:
      'A streamlined timing sliver from Aethal-Prime’s express data buses that trims execution overhead, permanently raising speed.',
  },
  C07: {
    name: 'Healing Node',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Restoration Subroutine',
    entry:
      'A warm, emerald-glowing shard of Aethal-Prime’s self-repair protocol that amplifies the potency of all restorative skills.',
  },
  C08: {
    name: 'Echo Magnet',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Signature Polarizer',
    entry:
      'A magnetized coil of source-wire that pulls loose data fragments together upon an enemy’s defeat, increasing Code Echo drops.',
  },
  C09: {
    name: 'Material Compressor',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Lossless Packing Routine',
    entry:
      'An efficiency script from the Schema Foundry that eliminates wasted bytes during field assembly, lowering mid-run crafting costs.',
  },
  C10: {
    name: 'Debuff Injector',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Status Persistence Hook',
    entry:
      'A barbed pointer-shard that anchors negative status routines deeper into target memory, extending debuff potency and duration.',
  },
  C11: {
    name: 'Defense Script',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Boot-Time Sanitizer',
    entry:
      'A compact startup check from Aethal-Prime’s boot sequence that occasionally purges minor opening afflictions the moment combat starts.',
  },
  C12: {
    name: 'Guardian Bit',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Micro-Ward Buffer',
    entry:
      'A tiny orbiting bit of hard-light shield code that shaves a fixed measure of force off every incoming blow.',
  },
  C13: {
    name: 'Core Deflect',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Packet Rerouting Mirror',
    entry:
      'A reflective prism-shard that occasionally bounces a single-target attack away from the bearer and onto a random foe.',
  },
  C14: {
    name: 'System Cache',
    group: 'Source Fragments (Foundational Code Shards)',
    groupBadge: 'SOURCE FRAGMENT',
    tier: 'fragment',
    kernelOrigin: 'Pre-Loaded Boost Buffer',
    entry:
      'A volatile memory register pre-charged with Aethal-Prime’s residual energy, granting a temporary stat surge during the opening turns of battle.',
  },
};

export const RELIC_CODEX_ORDER: readonly string[] =
  Object.keys(RELIC_LORE_META);
export const RELIC_CODEX_TOTAL = RELIC_CODEX_ORDER.length;

/**
 * Normalizes any gameplay relic ID (e.g. 'L1', 'R8', 'UC3', 'C7') OR already-padded
 * Codex ID ('L01', 'R08', 'UC03', 'C07', 'C14') to its canonical Codex ID.
 */
export function normalizeRelicCodexId(relicId: string): string {
  const cleaned = relicId.trim().toUpperCase();
  if (cleaned in RELIC_LORE_META) return cleaned;
  const match = /^(UC|L|R|C)(\d+)$/.exec(cleaned);
  if (!match) return cleaned;
  const [, prefix, digits] = match;
  const num = parseInt(digits, 10);
  if (!Number.isFinite(num) || num <= 0) return cleaned;
  const padded = `${prefix}${String(num).padStart(2, '0')}`;
  return padded in RELIC_LORE_META ? padded : cleaned;
}

/**
 * Converts a canonical Codex Relic ID ('L01', 'R01', 'UC01', 'C01', 'C14')
 * to the corresponding gameplay item ID in `relics.ts` ('L1', 'R1', 'UC1', 'C1', 'C14').
 */
export function toGameplayRelicId(relicId: string): string {
  const cleaned = relicId.trim().toUpperCase();
  const match = /^(UC|L|R|C)0*(\d+)$/.exec(cleaned);
  if (!match) return cleaned;
  return `${match[1]}${parseInt(match[2], 10)}`;
}

export function getRelicLoreMeta(relicId: string): RelicLoreMeta | undefined {
  return (
    RELIC_LORE_META[relicId] ??
    RELIC_LORE_META[normalizeRelicCodexId(relicId)]
  );
}

export function getRelicLore(relicId: string): string {
  return (
    getRelicLoreMeta(relicId)?.entry ||
    'Encrypted shard... awaiting Relic Scraper decryption.'
  );
}
