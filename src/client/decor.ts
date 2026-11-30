import type { Theme } from '../shared/site';
import { CURIOS_DECOR, FARM_DECOR, MIXED_DECOR, RUINS_DECOR, SHORE_DECOR } from './curios/decor';
import { WORLD_DECOR } from './curios/worlds';
import type { Sprite } from './sprites';

/*
 * What the ground of each world is dressed with: the trees of its woods, the rocks of its
 * rocky ground, the peaks of its high ground, the reeds of its marshes, and the bushes and
 * small bits scattered over open ground. The drawings are made by scripts/art.
 */
export type Decor = { trees: readonly Sprite[]; rocks: readonly Sprite[]; peaks: readonly Sprite[]; reeds: readonly Sprite[]; bush: readonly Sprite[]; bits: readonly Sprite[] };

/** The newer worlds that are drawn. One that isn't yet is dressed like an ordinary island. */
const NEWER: Partial<Record<Theme, Decor>> = WORLD_DECOR;

export const DECOR: Record<Theme, Decor> = {
  mixed: MIXED_DECOR,
  shore: SHORE_DECOR,
  farm: FARM_DECOR,
  ruins: RUINS_DECOR,
  curios: CURIOS_DECOR,
  frost: NEWER.frost ?? MIXED_DECOR,
  volcano: NEWER.volcano ?? MIXED_DECOR,
  jungle: NEWER.jungle ?? MIXED_DECOR,
  desert: NEWER.desert ?? MIXED_DECOR,
  haunted: NEWER.haunted ?? MIXED_DECOR,
};

/** The five older worlds have flowers in their meadows. The newer ones have whatever their own bits are. */
export const FLOWERY: readonly Theme[] = ['mixed', 'shore', 'farm', 'ruins', 'curios', 'jungle'];
