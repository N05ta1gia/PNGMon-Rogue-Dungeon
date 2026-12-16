// tslint:disable
/* eslint-disable */

export type RelicLoreTier = 'fragment' | 'subroutine' | 'module' | 'kernel';

export const RELIC_TIER_COLORS: Record<
  RelicLoreTier,
  { label: string; hex: string; border: string; bg: string; text: string }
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

export const RELIC_CODEX_ORDER: readonly string[] = Object.keys(RELIC_LORE_META);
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
 * to the corresponding gameplay item ID in `itemsData.ts` ('L1', 'R1', 'UC1', 'C1', 'C14').
 */
export function toGameplayRelicId(relicId: string): string {
  const cleaned = relicId.trim().toUpperCase();
  const match = /^(UC|L|R|C)0*(\d+)$/.exec(cleaned);
  if (!match) return cleaned;
  return `${match[1]}${parseInt(match[2], 10)}`;
}

export function getRelicLoreMeta(relicId: string): RelicLoreMeta | undefined {
  return RELIC_LORE_META[relicId] ?? RELIC_LORE_META[normalizeRelicCodexId(relicId)];
}

export function getRelicLore(relicId: string): string {
  return (
    getRelicLoreMeta(relicId)?.entry ||
    'Encrypted shard... awaiting Relic Scraper decryption.'
  );
}
