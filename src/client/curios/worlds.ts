import { FROST, FROST_ALT, FROST_DECOR } from './frost.ts';
import { VOLCANO, VOLCANO_ALT, VOLCANO_DECOR } from './volcano.ts';
import { JUNGLE, JUNGLE_ALT, JUNGLE_DECOR } from './jungle.ts';
import { DESERT, DESERT_ALT, DESERT_DECOR } from './desert.ts';
import { HAUNTED, HAUNTED_ALT, HAUNTED_DECOR } from './haunted.ts';
import type { Sprite } from '../sprites.ts';

/*
 * The newer worlds, gathered: every thing that stands on their islands, the second drawing of the ones that move,
 * and what each world's ground is dressed with. Written by scripts/art/all.mjs.
 */
export const WORLD_SPRITES = { ...FROST, ...VOLCANO, ...JUNGLE, ...DESERT, ...HAUNTED };
export const WORLD_ALT = { ...FROST_ALT, ...VOLCANO_ALT, ...JUNGLE_ALT, ...DESERT_ALT, ...HAUNTED_ALT } satisfies Record<string, Sprite>;
export const WORLD_DECOR = { frost: FROST_DECOR, volcano: VOLCANO_DECOR, jungle: JUNGLE_DECOR, desert: DESERT_DECOR, haunted: HAUNTED_DECOR } satisfies Record<string, Record<string, readonly Sprite[]>>;
