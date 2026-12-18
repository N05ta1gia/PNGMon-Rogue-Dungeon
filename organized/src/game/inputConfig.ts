// tslint:disable
/* eslint-disable */

export type ControlAction =
  // Movement
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'wait'
  // Skills
  | 'skill1'
  | 'skill2'
  | 'skill3'
  | 'skill4'
  | 'skill5'
  // Combat & Bag
  | 'targetCycle'
  | 'partySwitch'
  | 'useHealOrb'
  | 'useAtkChip'
  // HUD & Camera
  | 'openStats'
  | 'openRelics'
  | 'openMap'
  | 'openTypes'
  | 'toggleMute'
  | 'openMenu'
  | 'zoomIn'
  | 'zoomOut'
  // Menus
  | 'uiConfirm'
  | 'uiCancel';

export type ControlGroup = 'movement' | 'skills' | 'combat' | 'hud' | 'menus';
export type RebindScope = 'gameplay' | 'menus';
export type GlyphStyle = 'xbox' | 'playstation' | 'nintendo';
export type ActiveInputMode = 'keyboard' | 'gamepad' | 'touch';

export interface ControlActionMeta {
  action: ControlAction;
  label: string;
  shortLabel: string;
  description: string;
  group: ControlGroup;
  scope: RebindScope;
  optionalGamepad?: boolean;
}

export interface ControlConfig {
  version: 1;
  keyboard: Record<ControlAction, string>;
  gamepad: Record<ControlAction, number | null>;
  glyphStyle: GlyphStyle;
  deadzone: number; // 0.25..0.65
  repeatDelayMs: number; // 110..240
}

export const CONTROL_CONFIG_STORAGE_KEY = 'pngmon_md_controls_v1';

export const CONTROL_GROUP_LABELS: Record<ControlGroup, string> = {
  movement: 'Movement',
  skills: 'Skills (Slots 1–5)',
  combat: 'Combat & Bag',
  hud: 'HUD & Camera',
  menus: 'Menus & Dialogs',
};

export const CONTROL_GROUP_ORDER: ControlGroup[] = [
  'movement',
  'skills',
  'combat',
  'hud',
  'menus',
];

export const CONTROL_ACTION_LIST: ControlActionMeta[] = [
  // Movement
  {
    action: 'moveUp',
    label: 'Move Up',
    shortLabel: 'Up',
    description: 'Step north in dungeon / navigate up',
    group: 'movement',
    scope: 'gameplay',
  },
  {
    action: 'moveDown',
    label: 'Move Down',
    shortLabel: 'Down',
    description: 'Step south in dungeon / navigate down',
    group: 'movement',
    scope: 'gameplay',
  },
  {
    action: 'moveLeft',
    label: 'Move Left',
    shortLabel: 'Left',
    description: 'Step west in dungeon / navigate left',
    group: 'movement',
    scope: 'gameplay',
  },
  {
    action: 'moveRight',
    label: 'Move Right',
    shortLabel: 'Right',
    description: 'Step east in dungeon / navigate right',
    group: 'movement',
    scope: 'gameplay',
  },
  {
    action: 'wait',
    label: 'Wait / Pass Turn',
    shortLabel: 'Wait',
    description: 'Stand in place to pass turn (hold to repeat)',
    group: 'movement',
    scope: 'gameplay',
    optionalGamepad: true,
  },
  // Skills
  {
    action: 'skill1',
    label: 'Skill 1 (Basic Strike)',
    shortLabel: 'Skill 1',
    description: 'Execute Move Slot 1 (Neutral Basic Strike)',
    group: 'skills',
    scope: 'gameplay',
  },
  {
    action: 'skill2',
    label: 'Skill 2 (Support)',
    shortLabel: 'Skill 2',
    description: 'Execute Move Slot 2 (Support Skill)',
    group: 'skills',
    scope: 'gameplay',
  },
  {
    action: 'skill3',
    label: 'Skill 3',
    shortLabel: 'Skill 3',
    description: 'Execute Move Slot 3',
    group: 'skills',
    scope: 'gameplay',
  },
  {
    action: 'skill4',
    label: 'Skill 4',
    shortLabel: 'Skill 4',
    description: 'Execute Move Slot 4',
    group: 'skills',
    scope: 'gameplay',
  },
  {
    action: 'skill5',
    label: 'Skill 5',
    shortLabel: 'Skill 5',
    description: 'Execute Move Slot 5',
    group: 'skills',
    scope: 'gameplay',
  },
  // Combat & Bag
  {
    action: 'targetCycle',
    label: 'Cycle Target',
    shortLabel: 'Target',
    description: 'Cycle locked enemy across 8-way range',
    group: 'combat',
    scope: 'gameplay',
  },
  {
    action: 'partySwitch',
    label: 'Party Switch',
    shortLabel: 'Swap',
    description: 'Tag in next living party PNGMon',
    group: 'combat',
    scope: 'gameplay',
  },
  {
    action: 'useHealOrb',
    label: 'Use Healing Orb',
    shortLabel: 'Orb',
    description: 'Consume a Bag Healing Orb (+60% HP)',
    group: 'combat',
    scope: 'gameplay',
  },
  {
    action: 'useAtkChip',
    label: 'Use ATK Boost Chip',
    shortLabel: 'Chip',
    description: 'Consume an Attack Boost Chip',
    group: 'combat',
    scope: 'gameplay',
  },
  // HUD & Camera
  {
    action: 'openStats',
    label: 'Party Stats & Tactics',
    shortLabel: 'Stats',
    description: 'Open 6-Stat Inspector & Ally Tactics',
    group: 'hud',
    scope: 'gameplay',
    optionalGamepad: true,
  },
  {
    action: 'openRelics',
    label: 'Run Relics',
    shortLabel: 'Relics',
    description: 'Open collected Cyber Data Chest Relics',
    group: 'hud',
    scope: 'gameplay',
    optionalGamepad: true,
  },
  {
    action: 'openMap',
    label: 'Expand Floor Map',
    shortLabel: 'Map',
    description: 'Toggle full tactical Floor Map',
    group: 'hud',
    scope: 'gameplay',
  },
  {
    action: 'openTypes',
    label: '13-Type Chart',
    shortLabel: 'Types',
    description: 'Toggle 13-Type Matchup Chart',
    group: 'hud',
    scope: 'gameplay',
    optionalGamepad: true,
  },
  {
    action: 'toggleMute',
    label: 'Toggle Audio Mute',
    shortLabel: 'Mute',
    description: 'Mute/unmute SFX & BGM',
    group: 'hud',
    scope: 'gameplay',
  },
  {
    action: 'openMenu',
    label: 'Open Game Menu',
    shortLabel: 'Menu',
    description: 'Open Pause / Dungeon Menu',
    group: 'hud',
    scope: 'gameplay',
  },
  {
    action: 'zoomIn',
    label: 'Camera Zoom In',
    shortLabel: 'Zoom +',
    description: 'Zoom camera closer (Right Stick Up on pad)',
    group: 'hud',
    scope: 'gameplay',
    optionalGamepad: true,
  },
  {
    action: 'zoomOut',
    label: 'Camera Zoom Out',
    shortLabel: 'Zoom -',
    description: 'Zoom camera wider (Right Stick Down on pad)',
    group: 'hud',
    scope: 'gameplay',
    optionalGamepad: true,
  },
  // Menus
  {
    action: 'uiConfirm',
    label: 'Menu Confirm / Select',
    shortLabel: 'Confirm',
    description: 'Activate focused button / Town tile',
    group: 'menus',
    scope: 'menus',
  },
  {
    action: 'uiCancel',
    label: 'Menu Cancel / Back',
    shortLabel: 'Back',
    description: 'Close modal / cancel build tool',
    group: 'menus',
    scope: 'menus',
  },
];

export const CONTROL_ACTION_META: Record<ControlAction, ControlActionMeta> =
  Object.fromEntries(
    CONTROL_ACTION_LIST.map((m) => [m.action, m]),
  ) as Record<ControlAction, ControlActionMeta>;

export const DEFAULT_KEYBOARD_BINDINGS: Record<ControlAction, string> = {
  moveUp: 'KeyW',
  moveDown: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  wait: 'Space',
  skill1: 'Digit1',
  skill2: 'Digit2',
  skill3: 'Digit3',
  skill4: 'Digit4',
  skill5: 'Digit5',
  targetCycle: 'KeyF',
  partySwitch: 'KeyQ',
  useHealOrb: 'Digit6',
  useAtkChip: 'Digit7',
  openStats: 'KeyP',
  openRelics: 'KeyR',
  openMap: 'KeyN',
  openTypes: 'KeyT',
  toggleMute: 'KeyM',
  openMenu: 'Escape',
  zoomIn: 'Equal',
  zoomOut: 'Minus',
  uiConfirm: 'Enter',
  uiCancel: 'Escape',
};

/**
 * Secondary keyboard aliases that preserve every classic PNGMon Rogue Dungeon shortcut
 * (Arrow keys for movement, Tab for Party Switch, H for Heal Orb, C for ATK Chip,
 * Space for Confirm, Numpad +/- for Zoom) as long as the user hasn't explicitly
 * rebound that alias key to another action in the same scope.
 */
const SECONDARY_KEYBOARD_ALIASES: Partial<Record<ControlAction, string[]>> = {
  moveUp: ['ArrowUp'],
  moveDown: ['ArrowDown'],
  moveLeft: ['ArrowLeft'],
  moveRight: ['ArrowRight'],
  wait: ['Period', 'Numpad5'],
  partySwitch: ['Tab'],
  useHealOrb: ['KeyH'],
  useAtkChip: ['KeyC'],
  zoomIn: ['NumpadAdd'],
  zoomOut: ['NumpadSubtract'],
  uiConfirm: ['Space'],
};

/**
 * Standard HTML5 Gamepad Mapping (0..16):
 * 0: A / Cross / B(Nin)      4: LB / L1 / L         8: View / Share / -     12: D-Up
 * 1: B / Circle / A(Nin)     5: RB / R1 / R         9: Menu / Opt / +       13: D-Down
 * 2: X / Square / Y(Nin)     6: LT / L2 / ZL       10: L3                   14: D-Left
 * 3: Y / Triangle / X(Nin)   7: RT / R2 / ZR       11: R3                   15: D-Right
 */
export const DEFAULT_GAMEPAD_BINDINGS: Record<ControlAction, number | null> = {
  moveUp: 12,
  moveDown: 13,
  moveLeft: 14,
  moveRight: 15,
  wait: null,
  skill1: 0,
  skill2: 1,
  skill3: 2,
  skill4: 3,
  skill5: 5,
  targetCycle: 11,
  partySwitch: 4,
  useHealOrb: 6,
  useAtkChip: 7,
  openStats: null,
  openRelics: null,
  openMap: 8,
  openTypes: null,
  toggleMute: 10,
  openMenu: 9,
  zoomIn: null,
  zoomOut: null,
  uiConfirm: 0,
  uiCancel: 1,
};

export function createDefaultControlConfig(): ControlConfig {
  return {
    version: 1,
    keyboard: {...DEFAULT_KEYBOARD_BINDINGS},
    gamepad: {...DEFAULT_GAMEPAD_BINDINGS},
    glyphStyle: 'xbox',
    deadzone: 0.42,
    repeatDelayMs: 155,
  };
}

export function sanitizeControlConfig(raw: unknown): ControlConfig {
  const def = createDefaultControlConfig();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return def;
  }
  const obj = raw as Partial<ControlConfig>;

  const keyboard: Record<ControlAction, string> = {...def.keyboard};
  let hadSavedWaitKey = false;
  if (obj.keyboard && typeof obj.keyboard === 'object') {
    for (const meta of CONTROL_ACTION_LIST) {
      const val = (obj.keyboard as Record<string, unknown>)[meta.action];
      if (typeof val === 'string' && val.trim().length > 0 && val.length <= 32) {
        keyboard[meta.action] = val.trim();
        if (meta.action === 'wait') hadSavedWaitKey = true;
      }
    }
  }
  // Legacy saves without a saved `wait` binding merge the default without colliding with custom gameplay keys
  if (!hadSavedWaitKey) {
    const usedGameplayKeys = new Set<string>();
    for (const meta of CONTROL_ACTION_LIST) {
      if (meta.scope === 'gameplay' && meta.action !== 'wait') {
        usedGameplayKeys.add(keyboard[meta.action]);
      }
    }
    if (usedGameplayKeys.has(keyboard.wait)) {
      const fallbacks = ['Period', 'KeyE', 'Numpad5', 'KeyZ'];
      const freeKey = fallbacks.find((code) => !usedGameplayKeys.has(code));
      if (freeKey) keyboard.wait = freeKey;
    }
  }

  const gamepad: Record<ControlAction, number | null> = {...def.gamepad};
  if (obj.gamepad && typeof obj.gamepad === 'object') {
    for (const meta of CONTROL_ACTION_LIST) {
      const val = (obj.gamepad as Record<string, unknown>)[meta.action];
      if (val === null) {
        gamepad[meta.action] = null;
      } else if (
        typeof val === 'number' &&
        Number.isInteger(val) &&
        val >= 0 &&
        val <= 16
      ) {
        gamepad[meta.action] = val;
      }
    }
  }

  const glyphStyle: GlyphStyle =
    obj.glyphStyle === 'playstation' ||
    obj.glyphStyle === 'nintendo' ||
    obj.glyphStyle === 'xbox'
      ? obj.glyphStyle
      : def.glyphStyle;

  const rawDeadzone = Number(obj.deadzone);
  const deadzone = Number.isFinite(rawDeadzone)
    ? Math.round(Math.max(0.25, Math.min(0.65, rawDeadzone)) * 100) / 100
    : def.deadzone;

  const rawRepeat = Number(obj.repeatDelayMs);
  const repeatDelayMs = Number.isFinite(rawRepeat)
    ? Math.round(Math.max(110, Math.min(240, rawRepeat)))
    : def.repeatDelayMs;

  return {
    version: 1,
    keyboard,
    gamepad,
    glyphStyle,
    deadzone,
    repeatDelayMs,
  };
}

export function loadControlConfig(): ControlConfig {
  const fallback = createDefaultControlConfig();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(CONTROL_CONFIG_STORAGE_KEY);
    if (!raw) return fallback;
    return sanitizeControlConfig(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

export function saveControlConfig(config: ControlConfig): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      CONTROL_CONFIG_STORAGE_KEY,
      JSON.stringify(sanitizeControlConfig(config)),
    );
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function resetKeyboardDefaults(config: ControlConfig): ControlConfig {
  return {
    ...config,
    keyboard: {...DEFAULT_KEYBOARD_BINDINGS},
  };
}

export function resetGamepadDefaults(config: ControlConfig): ControlConfig {
  return {
    ...config,
    gamepad: {...DEFAULT_GAMEPAD_BINDINGS},
    glyphStyle: 'xbox',
    deadzone: 0.42,
    repeatDelayMs: 155,
  };
}

/**
 * Conflict-safe keyboard rebinding within the same rebind scope ('gameplay' vs 'menus').
 * If another action in the same scope already owns `newCode`, cleanly swaps their keys!
 */
export function rebindKeyboardAction(
  config: ControlConfig,
  action: ControlAction,
  newCode: string,
): {config: ControlConfig; swappedWith: ControlAction | null} {
  const scope = CONTROL_ACTION_META[action].scope;
  const prevCode = config.keyboard[action];
  if (prevCode === newCode) {
    return {config, swappedWith: null};
  }

  const nextKeyboard = {...config.keyboard};
  let swappedWith: ControlAction | null = null;

  for (const meta of CONTROL_ACTION_LIST) {
    if (meta.action === action || meta.scope !== scope) continue;
    if (nextKeyboard[meta.action] === newCode) {
      nextKeyboard[meta.action] = prevCode;
      swappedWith = meta.action;
      break;
    }
  }

  nextKeyboard[action] = newCode;
  return {
    config: {...config, keyboard: nextKeyboard},
    swappedWith,
  };
}

/**
 * Conflict-safe gamepad button rebinding within the same rebind scope ('gameplay' vs 'menus').
 * If another action in the same scope already owns `buttonIndex`, cleanly swaps or clears it.
 */
export function rebindGamepadAction(
  config: ControlConfig,
  action: ControlAction,
  buttonIndex: number | null,
): {config: ControlConfig; swappedWith: ControlAction | null} {
  const scope = CONTROL_ACTION_META[action].scope;
  const prevBtn = config.gamepad[action];
  if (prevBtn === buttonIndex) {
    return {config, swappedWith: null};
  }

  const nextGamepad = {...config.gamepad};
  let swappedWith: ControlAction | null = null;

  if (buttonIndex !== null) {
    for (const meta of CONTROL_ACTION_LIST) {
      if (meta.action === action || meta.scope !== scope) continue;
      if (nextGamepad[meta.action] === buttonIndex) {
        nextGamepad[meta.action] = prevBtn;
        swappedWith = meta.action;
        break;
      }
    }
  }

  nextGamepad[action] = buttonIndex;
  return {
    config: {...config, gamepad: nextGamepad},
    swappedWith,
  };
}

/**
 * Checks whether a KeyboardEvent matches a configured ControlAction, honoring
 * custom primary bindings plus non-conflicting secondary default aliases.
 */
export function matchesKeyboardAction(
  config: ControlConfig,
  action: ControlAction,
  code: string,
  key?: string,
): boolean {
  if (!code && !key) return false;
  if (config.keyboard[action] === code) return true;

  // Allow keyboard event key fallback for symbols like '=' / '+' or '-' across layouts
  if (
    action === 'zoomIn' &&
    config.keyboard.zoomIn === 'Equal' &&
    (key === '+' || key === '=')
  ) {
    return true;
  }
  if (
    action === 'zoomOut' &&
    config.keyboard.zoomOut === 'Minus' &&
    (key === '-' || key === '_')
  ) {
    return true;
  }

  const aliases = SECONDARY_KEYBOARD_ALIASES[action];
  if (!aliases || !aliases.includes(code)) return false;

  // Movement arrow aliases always stay active unless explicitly bound to another gameplay action;
  // other aliases (Tab, H, C, Space) stay active when the action still uses its default primary key
  // AND the alias code isn't explicitly bound to another action in the same scope.
  const isMovement =
    action === 'moveUp' ||
    action === 'moveDown' ||
    action === 'moveLeft' ||
    action === 'moveRight';
  if (!isMovement && config.keyboard[action] !== DEFAULT_KEYBOARD_BINDINGS[action]) {
    return false;
  }

  const scope = CONTROL_ACTION_META[action].scope;
  for (const meta of CONTROL_ACTION_LIST) {
    if (meta.scope !== scope || meta.action === action) continue;
    if (config.keyboard[meta.action] === code) {
      return false;
    }
  }
  return true;
}

export function isAnyKeyboardActionPressed(
  config: ControlConfig,
  action: ControlAction,
  pressedCodes: Set<string>,
): boolean {
  if (pressedCodes.has(config.keyboard[action])) return true;
  const aliases = SECONDARY_KEYBOARD_ALIASES[action];
  if (!aliases) return false;
  for (const alias of aliases) {
    if (pressedCodes.has(alias) && matchesKeyboardAction(config, action, alias)) {
      return true;
    }
  }
  return false;
}

const KEY_CODE_LABELS: Record<string, string> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Space: 'SPC',
  Enter: 'ENT',
  Escape: 'ESC',
  Tab: 'TAB',
  Backspace: 'BKSP',
  ShiftLeft: 'L-SHF',
  ShiftRight: 'R-SHF',
  ControlLeft: 'L-CTL',
  ControlRight: 'R-CTL',
  AltLeft: 'L-ALT',
  AltRight: 'R-ALT',
  Equal: '+',
  Minus: '-',
  BracketLeft: '[',
  BracketRight: ']',
  Backquote: '`',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  NumpadAdd: 'NUM+',
  NumpadSubtract: 'NUM-',
};

export function formatKeyCode(code: string): string {
  if (!code) return '---';
  if (KEY_CODE_LABELS[code]) return KEY_CODE_LABELS[code];
  if (code.startsWith('Key') && code.length === 4) {
    return code.slice(3).toUpperCase();
  }
  if (code.startsWith('Digit') && code.length === 6) {
    return code.slice(5);
  }
  if (code.startsWith('Numpad')) {
    return `N${code.slice(6)}`;
  }
  return code.toUpperCase().slice(0, 6);
}

const GAMEPAD_GLYPHS: Record<GlyphStyle, Record<number, string>> = {
  xbox: {
    0: 'A',
    1: 'B',
    2: 'X',
    3: 'Y',
    4: 'LB',
    5: 'RB',
    6: 'LT',
    7: 'RT',
    8: 'View',
    9: 'Menu',
    10: 'L3',
    11: 'R3',
    12: 'D↑',
    13: 'D↓',
    14: 'D←',
    15: 'D→',
    16: 'Home',
  },
  playstation: {
    0: '✕',
    1: '○',
    2: '□',
    3: '△',
    4: 'L1',
    5: 'R1',
    6: 'L2',
    7: 'R2',
    8: 'Share',
    9: 'Opt',
    10: 'L3',
    11: 'R3',
    12: 'D↑',
    13: 'D↓',
    14: 'D←',
    15: 'D→',
    16: 'PS',
  },
  nintendo: {
    0: 'B',
    1: 'A',
    2: 'Y',
    3: 'X',
    4: 'L',
    5: 'R',
    6: 'ZL',
    7: 'ZR',
    8: '-',
    9: '+',
    10: 'L3',
    11: 'R3',
    12: 'D↑',
    13: 'D↓',
    14: 'D←',
    15: 'D→',
    16: 'Home',
  },
};

export function formatGamepadButton(
  buttonIndex: number | null | undefined,
  style: GlyphStyle,
): string {
  if (buttonIndex === null || buttonIndex === undefined) return '---';
  return GAMEPAD_GLYPHS[style]?.[buttonIndex] ?? `B${buttonIndex}`;
}

export function getGamepadGlyphAccent(
  buttonIndex: number | null | undefined,
  style: GlyphStyle,
): string {
  if (buttonIndex === null || buttonIndex === undefined) {
    return 'bg-slate-900 text-slate-500 border-slate-700';
  }
  if (style === 'xbox') {
    if (buttonIndex === 0) return 'bg-emerald-500/25 text-emerald-300 border-emerald-400/70';
    if (buttonIndex === 1) return 'bg-rose-500/25 text-rose-300 border-rose-400/70';
    if (buttonIndex === 2) return 'bg-sky-500/25 text-sky-300 border-sky-400/70';
    if (buttonIndex === 3) return 'bg-amber-500/25 text-amber-300 border-amber-400/70';
  } else if (style === 'playstation') {
    if (buttonIndex === 0) return 'bg-sky-500/25 text-sky-300 border-sky-400/70';
    if (buttonIndex === 1) return 'bg-rose-500/25 text-rose-300 border-rose-400/70';
    if (buttonIndex === 2) return 'bg-fuchsia-500/25 text-fuchsia-300 border-fuchsia-400/70';
    if (buttonIndex === 3) return 'bg-emerald-500/25 text-emerald-300 border-emerald-400/70';
  } else if (style === 'nintendo') {
    if (buttonIndex === 0) return 'bg-amber-500/25 text-amber-200 border-amber-400/70';
    if (buttonIndex === 1) return 'bg-rose-500/25 text-rose-300 border-rose-400/70';
    if (buttonIndex === 2) return 'bg-emerald-500/25 text-emerald-300 border-emerald-400/70';
    if (buttonIndex === 3) return 'bg-sky-500/25 text-sky-300 border-sky-400/70';
  }
  return 'bg-cyan-500/20 text-cyan-200 border-cyan-400/65';
}

export function getActionPromptBadge(
  config: ControlConfig,
  action: ControlAction,
  mode: ActiveInputMode,
): string | null {
  if (mode === 'touch') return null;
  if (mode === 'gamepad') {
    const btn = config.gamepad[action];
    if (btn === null || btn === undefined) return null;
    return formatGamepadButton(btn, config.glyphStyle);
  }
  const keyCode = config.keyboard[action];
  if (!keyCode) return null;
  return formatKeyCode(keyCode);
}

export function detectGlyphHintFromGamepadId(id: string): GlyphStyle | null {
  const lower = id.toLowerCase();
  if (
    lower.includes('dualsense') ||
    lower.includes('dualshock') ||
    lower.includes('playstation') ||
    lower.includes('054c') ||
    lower.includes('sony')
  ) {
    return 'playstation';
  }
  if (
    lower.includes('nintendo') ||
    lower.includes('switch') ||
    lower.includes('joy-con') ||
    lower.includes('pro controller') ||
    lower.includes('057e')
  ) {
    return 'nintendo';
  }
  if (
    lower.includes('xbox') ||
    lower.includes('xinput') ||
    lower.includes('045e')
  ) {
    return 'xbox';
  }
  return null;
}

export function formatShortGamepadName(rawId: string): string {
  if (!rawId) return 'Gamepad';
  const cleaned = rawId
    .replace(/\s*\(STANDARD GAMEPAD.*?\)/i, '')
    .replace(/\s*\(Vendor:.*?\)/i, '')
    .trim();
  if (!cleaned) return 'Standard Gamepad';
  return cleaned.length > 34 ? `${cleaned.slice(0, 32)}…` : cleaned;
}
