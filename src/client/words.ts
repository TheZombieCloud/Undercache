import type { CacheInfo, Pool, SiteView, View } from '../shared/api';
import { DIGS_PER_ISLAND, EARSHOT, SPARES_PER_DAY, VISITS_PER_DAY } from '../shared/rules';
import { CELLS, columnName, footprint, nameOf, uncovered, xOf, yOf } from '../shared/site';
import type { Theme } from '../shared/site';

const whole = new WeakMap<SiteView, boolean[]>();
/**
 * Every cell this player has uncovered on the island they are looking at. Their own
 * island is theirs to see: all its land, and the water beside it, exactly as if they
 * had dug every square.
 */
export const seenOf = (view: Pick<View, 'site' | 'dug'>): boolean[] => {
  if (!view.site.yours) return uncovered(view.dug.map((d) => d.cell));
  let seen = whole.get(view.site);
  if (!seen) whole.set(view.site, (seen = uncovered(Array.from({ length: CELLS }, (_, c) => c).filter((c) => view.site.tiles[c] !== '~'))));
  return seen;
};

/**
 * The digs this player's next dig on the island in view comes out of: how many are left,
 * out of how many, and which count they are (`pool`).
 *
 * `own` with none left is an island whose three were used today: nothing more there until
 * tomorrow. `spare` with none left is an island they could go back to, with the day's
 * spare digs used.
 */
export const digsOn = (view: Pick<View, 'site' | 'me' | 'own' | 'back'>): { left: number; of: number; pool: Pool } => {
  if (view.site.owner !== null) return { left: view.me?.visitsLeft ?? VISITS_PER_DAY, of: VISITS_PER_DAY, pool: 'visit' };
  // Somebody who isn't logged in is shown what an island gives.
  if (!view.me) return { left: DIGS_PER_ISLAND, of: DIGS_PER_ISLAND, pool: 'own' };
  if (view.own > 0 || !view.back) return { left: view.own, of: DIGS_PER_ISLAND, pool: 'own' };
  return { left: view.me.sparesLeft, of: SPARES_PER_DAY, pool: 'spare' };
};

/** True on one of the Keeper's islands once a player has used its own three digs. */
export const usedUp = (view: Pick<View, 'site' | 'me' | 'own'>): boolean => view.site.owner === null && view.me !== null && view.own === 0;

/** How many of the Keeper's caches on the island in view this player hasn't found. */
export const leftToFind = (view: Pick<View, 'caches'>): number => view.caches.filter((c) => c.by === null && !c.found).length;

/**
 * The island as it stood at that moment. On a player's island a visitor hunting a riddle
 * is shown it as it was when the riddle was written: without what its owner has put
 * there since, and with what they have moved or taken away back where it stood.
 */
export const asIt = (view: View, asOf: number | null): View => {
  if (asOf === null || view.site.yours || view.site.owner === null) return view;
  const now = view.site.landmarks;
  const stood = now.filter((l) => (l.at ?? 0) <= asOf);
  const back = (view.site.past ?? []).filter((l) => (l.at ?? 0) <= asOf && l.until > asOf);
  if (stood.length === now.length && back.length === 0) return view;
  return { ...view, site: { ...view.site, landmarks: [...stood, ...back] } };
};

/** How many riddles of a player's island are shown at once. The rest are behind “Older”. */
export const RECENT = 3;
/**
 * The riddles of a player's island that are put away behind “Older”: all but a few, the
 * ones this player can still find first and the newest of those first. Nothing is ever
 * put away on the Keeper's islands, and never the riddle this post is about.
 */
export const olderOn = (view: Pick<View, 'site' | 'caches' | 'focus'>): Set<string> => {
  if (view.site.owner === null) return new Set();
  const done = (c: CacheInfo) => (c.found || c.gone ? 1 : 0);
  const front = [...view.caches].sort((a, b) => (a.id === view.focus ? -1 : b.id === view.focus ? 1 : done(a) - done(b) || b.at - a.at));
  return new Set(front.slice(RECENT).map((c) => c.id));
};

/** What kind of island this is, in a few words: whose it is, or which of the Keeper's. */
export const placeOf = (site: SiteView): string =>
  site.yours ? 'Your island' : site.owner !== null ? `u/${site.owner}’s island` : `${site.number > 0 ? `Island ${site.number}` : 'Test island'}${site.today ? ' · today' : ''}`;

/** The ten worlds by name. */
export const WORLD_NAMES: Record<Theme, string> = {
  mixed: 'Green isle',
  shore: 'Shore',
  farm: 'Farmland',
  ruins: 'Ruins',
  curios: 'Curiosities',
  frost: 'Frost',
  volcano: 'Volcano',
  jungle: 'Jungle',
  desert: 'Desert',
  haunted: 'Haunted',
};

export const fmtCountdown = (ms: number): string => {
  const m = Math.max(0, Math.floor(ms / 60_000));
  const h = Math.floor(m / 60);
  return h > 0 ? `${h}h ${m % 60}m` : `${m}m`;
};

export const hiderOf = (c: CacheInfo): string => (c.mine ? 'you' : c.by ? `u/${c.by}` : 'the Keeper');

/**
 * True for a cache this player has to be digging for to find: one a player hid, that
 * isn't theirs, that they haven't found, and that is still buried.
 */
export const huntable = (c: CacheInfo): boolean => c.by !== null && !c.mine && !c.found && !c.gone;

export const statusOf = (c: CacheInfo): { text: string; kind: 'open' | 'taken' | 'found' | 'mine' } => {
  if (c.mine) return { text: c.gone ? `Yours · dug up · found by ${c.finds}` : c.finds > 0 ? `Yours · found by ${c.finds}` : 'Yours · not found yet', kind: 'mine' };
  if (c.found) return { text: c.gone ? 'You found it · dug up since' : 'You found it', kind: 'found' };
  // Only seen on a player's shelf: a cache its hider dug up to make room is no longer on their island.
  if (c.gone) return { text: `Dug up · found by ${c.finds}`, kind: 'taken' };
  return c.finds > 0 ? { text: `Found by ${c.finds}`, kind: 'taken' } : { text: 'Not found yet', kind: 'open' };
};

/** A small number as a word, where a figure would look like a count of something else. */
export const inWords = (n: number): string => ['no', 'one', 'two', 'three', 'four', 'five'][n] ?? String(n);

/** 1st, 2nd, 3rd, 4th: a place in a logbook. */
export const nth = (n: number): string => {
  const tens = n % 100;
  const end = tens >= 11 && tens <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${end}`;
};

const GROUND: Record<string, string> = { '.': 'Sand', g: 'Grass', t: 'Woods', r: 'Rocky ground', f: 'Meadow', m: 'Marsh', c: 'Ploughed field', h: 'High ground' };
/** The same ground goes by other names in the newer worlds: grass is snow on a frost island and ash on a volcano. */
const WORLD_GROUND: Partial<Record<Theme, Record<string, string>>> = {
  frost: { '.': 'Icy shore', g: 'Snow', t: 'Snowy woods', f: 'Frosted meadow', m: 'Frozen marsh', c: 'Snowdrifts' },
  volcano: { '.': 'Black sand', g: 'Ash', t: 'Burnt woods', r: 'Basalt', f: 'Embers', m: 'Sulphur flats', c: 'Cooled lava' },
  jungle: { g: 'Jungle floor', t: 'Jungle', r: 'Mossy rock', m: 'Swamp', c: 'Rice paddy' },
  desert: { g: 'Dunes', t: 'Grove', r: 'Red rock', f: 'Desert bloom', m: 'Oasis', c: 'Salt flat' },
  haunted: { '.': 'Grey sand', g: 'Dead grass', t: 'Dead woods', f: 'Heather', m: 'Bog', c: 'Graveyard' },
};
/** What fresh water is called where it isn't water. */
const WORLD_WATER: Partial<Record<Theme, string>> = { frost: 'Ice. Nothing is buried under it', volcano: 'Lava. Nothing is buried in it' };

const stepsText = (n: number) => (n === 1 ? '1 step' : `${n} steps`);

/** A cell's grid reference, as printed along the map's edges: column letter, row number. */
export const gridRef = (cell: number): string => `${columnName(xOf(cell))}${yOf(cell) + 1}`;

/**
 * The one line under the map: what the selected cell is, or what to do next. `hunting`
 * is the player-hidden cache the next dig looks for, if any.
 */
export const hintFor = (view: View, sel: number | null, hunting: CacheInfo | null): { text: string; strong?: string } => {
  const { yours, owner } = view.site;
  if (sel === null) {
    if (yours) {
      const cross = 'A red cross is where a visitor dug for one of your caches in vain';
      return { text: view.misses.length > 0 ? `Tap a spot to build or bury. ${cross}` : 'This is your island. Tap a spot to place a thing or bury a cache. Tap a thing to change it, or drag it once it is picked' };
    }
    if (hunting) return { text: `Your digs look for cache No. ${hunting.no} while its riddle is showing` };
    if (view.dug.length === 0) return { text: 'Drag to look around. Tap anything to see its name' };
    return { text: owner !== null ? 'Nothing left to find here. The world map has more islands' : 'The number on a hole is how many steps it is to the easy cache' };
  }
  const t = view.site.tiles[sel];
  const ref = gridRef(sel);
  // A big thing is named from any square it stands on, and a bridge from the water it crosses.
  const mark = view.site.landmarks.find((l) => footprint(l).includes(sel));
  if (t === '~') {
    if (mark) return { text: `${ref} · ${nameOf(mark)}. Nothing is buried under it` };
    const fresh = view.site.pools.some((pool) => pool.includes(sel)) || view.site.rivers.some((river) => river.includes(sel));
    return { text: `${ref} · ${(fresh ? WORLD_WATER[view.site.theme] : undefined) ?? 'Water. Nothing is buried out here'}` };
  }
  const found = view.caches.find((c) => c.found && c.cell === sel);
  if (found) return { text: `${ref} · Cache No. ${found.no}. You found it here` };
  const mine = view.caches.find((c) => c.mine && c.cell === sel);
  if (mine) return { text: `${ref} · Your cache No. ${mine.no} is buried here` };
  // What is written on it, for anyone to read.
  if (mark?.says) return { text: `${ref} · ${nameOf(mark)}. It reads`, strong: `“${mark.says}”` };
  // On their own island: a thing they have left off the chart.
  if (yours && mark?.hidden) return { text: `${ref} · ${nameOf(mark)}.`, strong: 'Hidden. Visitors see it only once they dig next to it' };
  const dug = view.dug.find((d) => d.cell === sel);
  const name = `${ref} · ` + (mark ? nameOf(mark) : seenOf(view)[sel] ? (WORLD_GROUND[view.site.theme]?.[t ?? ''] ?? GROUND[t ?? ''] ?? 'Ground') : 'Uncharted ground');
  // On their own island: how many digs looked here for one of their caches, and for which.
  const missed = view.misses.filter((m) => m.cell === sel);
  if (missed.length > 0) {
    const digs = missed.reduce((n, m) => n + m.n, 0);
    const nos = missed.map((m) => view.caches.find((c) => c.id === m.id)?.no).filter((no) => no !== undefined);
    return { text: `${name}.`, strong: `${digs === 1 ? '1 dig' : `${digs} digs`} looked for No. ${nos.join(' and No. ')} here` };
  }
  if (dug) {
    if (hunting && view.tried.some((k) => k.id === hunting.id && k.cell === sel)) return { text: `${name}. You looked for No. ${hunting.no} here` };
    // A player's island has none of the Keeper's caches, so a hole there never has a number.
    if (owner !== null) return { text: `${name}. You dug here` };
    if (dug.near === null) return { text: `${name}. None of the Keeper’s caches within ${EARSHOT} steps` };
    return { text: `${name}. One of the Keeper’s caches is`, strong: `${stepsText(dug.near)} away` };
  }
  return { text: name };
};
