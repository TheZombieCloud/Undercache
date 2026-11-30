import { rng } from './site.ts';

/*
 * Keepsakes: the small things inside the Keeper's caches. Each of the Keeper's caches
 * holds one, chosen when its island opens, and everyone who finds that cache gets the
 * same one. So players can tell each other where a thing is, and an old island is
 * worth sailing back to for the one you are missing.
 *
 * What a cache holds is only sent to a player who has found it. Whether it holds
 * something rare is shown to everyone, so the hard riddles have something to say for
 * themselves.
 */

export type Rarity = 'common' | 'uncommon' | 'rare';

/** In the order they are shown: common first, rare last. The drawings are in src/client/sprites.ts, by id. */
export const KEEPSAKES = [
  { id: 'shell', name: 'Scallop shell', rarity: 'common' },
  { id: 'feather', name: 'Gull feather', rarity: 'common' },
  { id: 'coin', name: 'Worn coin', rarity: 'common' },
  { id: 'hook', name: 'Fish hook', rarity: 'common' },
  { id: 'candle', name: 'Candle stub', rarity: 'common' },
  { id: 'key', name: 'Rusty key', rarity: 'common' },
  { id: 'acorn', name: 'Acorn', rarity: 'common' },
  { id: 'tooth', name: 'Shark tooth', rarity: 'common' },
  { id: 'starfish', name: 'Dried starfish', rarity: 'common' },
  { id: 'horseshoe', name: 'Lucky horseshoe', rarity: 'common' },
  { id: 'pipe', name: 'Clay pipe', rarity: 'common' },
  { id: 'bell', name: 'Ship’s bell', rarity: 'common' },
  { id: 'bottle', name: 'Message in a bottle', rarity: 'uncommon' },
  { id: 'compass', name: 'Pocket compass', rarity: 'uncommon' },
  { id: 'spyglass', name: 'Brass spyglass', rarity: 'uncommon' },
  { id: 'lantern', name: 'Storm lantern', rarity: 'uncommon' },
  { id: 'hourglass', name: 'Hourglass', rarity: 'uncommon' },
  { id: 'die', name: 'Bone die', rarity: 'uncommon' },
  { id: 'ring', name: 'Signet ring', rarity: 'uncommon' },
  { id: 'map', name: 'Torn map', rarity: 'uncommon' },
  { id: 'pearl', name: 'Black pearl', rarity: 'rare' },
  { id: 'crown', name: 'Drowned crown', rarity: 'rare' },
  { id: 'ruby', name: 'Keeper’s ruby', rarity: 'rare' },
  { id: 'shipbottle', name: 'Ship in a bottle', rarity: 'rare' },
] as const;

export type KeepsakeId = (typeof KEEPSAKES)[number]['id'];

export const isKeepsake = (v: string): v is KeepsakeId => KEEPSAKES.some((k) => k.id === v);
export const keepsakeName = (id: string): string => KEEPSAKES.find((k) => k.id === id)?.name ?? id;
export const isRare = (id: string): boolean => KEEPSAKES.some((k) => k.id === id && k.rarity === 'rare');

/**
 * How likely each kind is, for the Keeper's first, second and third cache on an island.
 * The riddles get harder in that order, so what they lead to gets better.
 */
export const ODDS: readonly Record<Rarity, number>[] = [
  { common: 0.8, uncommon: 0.18, rare: 0.02 },
  { common: 0.55, uncommon: 0.37, rare: 0.08 },
  { common: 0.3, uncommon: 0.45, rare: 0.25 },
];

/**
 * What the Keeper's caches on one island hold, in the order they are buried. `salt` is
 * the island's own random number, so nothing here can be worked out from the date. No
 * two caches on an island hold the same thing.
 */
export const keepsakesFor = (salt: number, count: number): KeepsakeId[] => {
  const rand = rng((salt ^ 0x5bd1e995) >>> 0);
  const out: KeepsakeId[] = [];
  for (let i = 0; i < count; i++) {
    const odds = ODDS[Math.min(i, ODDS.length - 1)]!;
    for (let tries = 0; ; tries++) {
      const roll = rand();
      const rarity: Rarity = roll < odds.rare ? 'rare' : roll < odds.rare + odds.uncommon ? 'uncommon' : 'common';
      const pool = KEEPSAKES.filter((k) => k.rarity === rarity);
      const pick = pool[Math.floor(rand() * pool.length)]!.id;
      if (!out.includes(pick) || tries > 20) {
        out.push(pick);
        break;
      }
    }
  }
  return out;
};
