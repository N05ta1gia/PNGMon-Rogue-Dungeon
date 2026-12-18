// tslint:disable
/* eslint-disable */
/**
 * PNGMon Core — Self-Contained Reusable Universe Foundation (`src/pngmon-core/`).
 *
 * Drop-in portable package with ZERO outbound relative imports:
 * - `types`                13-type system, chart, roles, palettes & damage math
 * - `lore`                 155-species PNGDex lore, 40-relic lore & World Genesis chapters
 * - `constants`            CONFIG, 155-monster / building / decor / boss sprite manifests
 * - `species`              Complete 155-PNGMon roster (#1–#155 + Boss #999) & stat growth
 * - `skills`               66-move database, status engine & loadout helpers
 * - `skillAffixes`         23 roguelite skill affixes & rarity roll engine
 * - `relics`               40 roguelite relics, chest rolls & stat/resist multipliers
 * - `monsterAnimations`    Archetype idle/move affine transforms & CSS keyframes
 * - `spriteCache`          Multi-step 2x mipmap & opaque-bounds trim cache
 * - `spriteLoader`         Concurrency-limited on-demand bespoke PNG image cache
 * - `spriteSheetAnimator`  Universal 4-state 10-archetype sprite-sheet engine (LRU)
 * - `spriteAnimator`       HD-2D articulated canvas monster renderer
 * - `attackVfx`            13-type ranged, close-range, debuff/DOT, heal & status VFX
 * - `AnimatedMonsterSprite` Reusable React canvas component for animated PNGMon UI previews
 */

export * from './types';
export * from './lore';
export * from './constants';
export * from './species';
export * from './skills';
export * from './skillAffixes';
export * from './relics';
export * from './monsterAnimations';
export * from './spriteCache';
export * from './spriteLoader';
export * from './spriteSheetAnimator';
export * from './spriteAnimator';
export * from './attackVfx';
export {
  default as AnimatedMonsterSprite,
  type AnimatedMonsterSpriteProps,
} from './AnimatedMonsterSprite';
