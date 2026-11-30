import { CELLS, footprint, isLand, steps, uncovered } from './site.ts';
import type { Landmark } from './site.ts';

/*
 * Players that don't read. They are here to keep the game honest: a rule that lets one
 * of these find caches as fast as someone who solves the riddles is a rule that makes
 * the riddles pointless. `npm run balance` prints how they do, and balance.test.ts
 * fails if they do too well.
 */

export type Buried = { cell: number; keeper: boolean };

/** How many steps away each kind of cache puts a number on a hole. Infinity: from anywhere. 0: never. */
export type Hearing = { keeper: number; player: number };

/** What a hole says: the steps to the nearest cache it can sense, or null for none. */
export const reading = (cell: number, left: readonly Buried[], hearing: Hearing): number | null => {
  let best: number | null = null;
  for (const c of left) {
    const d = steps(cell, c.cell);
    if (d <= (c.keeper ? hearing.keeper : hearing.player) && (best === null || d < best)) best = d;
  }
  return best;
};

export type BotFind = { dig: number; keeper: boolean };

/**
 * Follows the numbers and never reads a riddle. It digs where the numbers it has seen
 * agree a cache could be, and when it has nothing to go on it digs where one hole
 * tests the most untested ground. Returns the dig on which each cache was found.
 */
export const sweeper = (land: readonly number[], caches: readonly Buried[], hearing: Hearing, digs: number, rand: () => number): BotFind[] => {
  const left = [...caches];
  const dug: number[] = [];
  const isDug = new Set<number>();
  const finds: BotFind[] = [];
  const ranges = [hearing.keeper, hearing.player].filter((r) => r > 0);
  const reach = Math.max(0, ...ranges);
  for (let n = 1; n <= digs && left.length > 0; n++) {
    const reads = dug.map((p) => ({ p, d: reading(p, left, hearing) }));
    const open = land.filter((x) => !isDug.has(x));
    if (open.length === 0) break;
    // For each open cell: could a cache that gives a number be there, and how many numbers would it explain?
    const possible: number[] = [];
    let top = 0;
    let best: number[] = [];
    for (const x of open) {
      let score = -1;
      for (const r of ranges) {
        let fits = true;
        let explained = 0;
        for (const { p, d } of reads) {
          const dist = steps(p, x);
          if (dist > r) continue;
          if (d === null || d > dist) {
            fits = false;
            break;
          }
          if (d === dist) explained++;
        }
        if (fits) score = Math.max(score, explained);
      }
      if (score >= 0) possible.push(x);
      if (score > top) {
        top = score;
        best = [x];
      } else if (score === top && score > 0) best.push(x);
    }
    let choice: number;
    if (top > 0) {
      choice = best[Math.floor(rand() * best.length)]!;
    } else {
      const pool = possible.length > 0 ? possible : open;
      let most = -Infinity;
      let picks: number[] = [];
      for (const x of pool) {
        let value = 0;
        if (reach === Infinity) for (const y of pool) value -= steps(x, y);
        else if (reach > 0) for (const y of pool) if (steps(x, y) <= reach) value++;
        if (value > most) {
          most = value;
          picks = [x];
        } else if (value === most) picks.push(x);
      }
      choice = picks[Math.floor(rand() * picks.length)]!;
    }
    dug.push(choice);
    isDug.add(choice);
    for (let i = left.length - 1; i >= 0; i--) {
      if (left[i]!.cell !== choice) continue;
      finds.push({ dig: n, keeper: left[i]!.keeper });
      left.splice(i, 1);
    }
  }
  return finds;
};

/** Digs on land at random. */
export const blind = (land: readonly number[], caches: readonly Buried[], digs: number, rand: () => number): BotFind[] => {
  const order = [...land];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const finds: BotFind[] = [];
  for (let n = 1; n <= Math.min(digs, order.length); n++) for (const c of caches) if (c.cell === order[n - 1]) finds.push({ dig: n, keeper: c.keeper });
  return finds;
};

/*
 * The cheapest way to find a cache without reading its riddle. Most of the Keeper's caches lie under a thing, and
 * a dig on any square of a thing turns up what is under it. So a player who doesn't read can tap the things the
 * chart shows one after another, a dig each, and will get to every one of them if the digs keep coming.
 *
 * How many digs they get, and how often, is what decides whether that pays. `tapMonth` plays it out for any way
 * of handing digs out, so the rules as they are can be compared with others.
 */

/** A thing as the tapper sees it: the squares it stands on, and whether the old chart leaves it out. */
export type BotThing = { cells: readonly number[]; hidden: boolean };
/** An island as the tapper plays it. `thing` is the thing a cache lies under (its place in `things`), or -1 for open ground. */
export type Isle = { land: readonly number[]; things: readonly BotThing[]; caches: readonly { cell: number; thing: number }[] };

export const isleOf = (site: { tiles: string; landmarks: readonly Landmark[] }, buried: readonly { cell: number }[]): Isle => {
  const land: number[] = [];
  for (let c = 0; c < CELLS; c++) if (isLand(site.tiles, c)) land.push(c);
  const things = site.landmarks.map((l) => ({ cells: footprint(l), hidden: l.hidden === true }));
  return { land, things, caches: buried.map((b) => ({ cell: b.cell, thing: things.findIndex((t) => t.cells.includes(b.cell)) })) };
};

/** What the tapper has done on one island: `landed` is the day of its first dig there, `own` how many of the island's own digs it has used. */
type Stay = { isle: Isle; dug: Set<number>; tapped: Set<number>; found: Set<number>; landed: number; own: number };

/** One dig: on a thing it can see and hasn't tried, or on open land once it has tried them all. Returns how many caches it turned up. */
const tap = (stay: Stay, rand: () => number): number => {
  const { isle } = stay;
  const seen = uncovered(stay.dug);
  const open: number[] = [];
  isle.things.forEach((t, k) => {
    if (!stay.tapped.has(k) && (!t.hidden || t.cells.some((c) => seen[c]))) open.push(k);
  });
  let cell: number | undefined;
  const k = open[Math.floor(rand() * open.length)];
  if (k !== undefined) {
    stay.tapped.add(k);
    cell = isle.things[k]!.cells.find((c) => !stay.dug.has(c));
  }
  if (cell === undefined) {
    const left = isle.land.filter((c) => !stay.dug.has(c));
    cell = left[Math.floor(rand() * left.length)];
  }
  if (cell === undefined) return 0;
  stay.dug.add(cell);
  let found = 0;
  isle.caches.forEach((c, i) => {
    if (stay.found.has(i)) return;
    if (c.thing >= 0 ? isle.things[c.thing]!.cells.includes(cell) : c.cell === cell) {
      stay.found.add(i);
      found++;
    }
  });
  return found;
};

/**
 * How digs are handed out. `own`: on every island once, kept until used. `daily`: more on every island a player has
 * dug on, each day after the first. `spare`: a day for all islands together, on islands first dug on an earlier
 * day (with no digs of an island's own, on any island: that is a plain count of digs a day).
 */
export type Refill = { own: number; daily: number; spare: number };

/** `days` of tapping, a new island each day, using every dig it is given. How many caches it found, of how many, with how many digs. */
export const tapMonth = (isles: readonly Isle[], days: number, refill: Refill, rand: () => number): { found: number; of: number; digs: number } => {
  const stays: Stay[] = [];
  let found = 0;
  let digs = 0;
  const done = (s: Stay) => s.found.size === s.isle.caches.length;
  const go = (s: Stay) => {
    digs++;
    found += tap(s, rand);
  };
  for (let day = 1; day <= days; day++) {
    stays.push({ isle: isles[(day - 1) % isles.length]!, dug: new Set(), tapped: new Set(), found: new Set(), landed: day, own: 0 });
    for (const s of stays) {
      for (; s.own < refill.own && !done(s); s.own++) go(s);
      if (s.landed < day) for (let n = 0; n < refill.daily && !done(s); n++) go(s);
    }
    for (let n = 0; n < refill.spare; n++) {
      // The newest island first: its things are the least tried.
      const s = [...stays].reverse().find((x) => !done(x) && (refill.own === 0 || x.landed < day));
      if (s) go(s);
    }
  }
  return { found, of: stays.reduce((sum, s) => sum + s.isle.caches.length, 0), digs };
};
