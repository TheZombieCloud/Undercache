import { CURIOS2 } from './curios2.ts';
import { FARM2 } from './farm2.ts';
import { GIANT_SPRITES } from './giants.ts';
import { GIANTS2 } from './giants2.ts';
import { PROPS } from './props.ts';
import { RUINS2 } from './ruins2.ts';
import { SHAPES } from './shapes.ts';
import { SHORE2 } from './shore2.ts';
import { WORLD_ALT, WORLD_SPRITES } from './worlds.ts';
import { THINGS } from '../../shared/site.ts';
import type { LandmarkKind } from '../../shared/site.ts';
import { CHARTED, CHARTED_UNPAINTED, LANDMARKS } from '../sprites.ts';
import type { Sprite } from '../sprites.ts';
import { PARLOUR, PARLOUR_ALT } from './parlour.ts';
import { RUINS, RUINS_ALT } from './ruins.ts';
import { SHORE, SHORE_ALT } from './shore.ts';
import { VILLAGE } from './village.ts';

/*
 * Everything that can stand on an island, by kind (src/shared/site.ts lists them). The
 * first twelve are in ../sprites.ts; the sixty here are in four files, by where you
 * would expect to find them: the shore, a village, old ruins, and somebody's parlour.
 */
export const THING_SPRITES: Record<LandmarkKind, Sprite> = { ...LANDMARKS, ...SHORE, ...VILLAGE, ...RUINS, ...PARLOUR, ...GIANT_SPRITES, ...SHORE2, ...FARM2, ...RUINS2, ...CURIOS2, ...GIANTS2, ...SHAPES, ...WORLD_SPRITES, ...PROPS };

/** The colours a thing is drawn in while it is under the fog: the chart's faded wash, with any paint left in ink. */
export const fogged = (kind: LandmarkKind): Record<string, string> => (THINGS[kind].tints ? CHARTED_UNPAINTED : CHARTED);

/** A second drawing of the things that move. The map shows the two turn and turn about. */
export const THING_ALT: Partial<Record<LandmarkKind, Sprite>> = { ...SHORE_ALT, ...RUINS_ALT, ...PARLOUR_ALT, ...WORLD_ALT };
