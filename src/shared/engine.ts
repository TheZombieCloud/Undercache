import type { Board, CacheInfo, Card, Chief, Dug, Found, Inside, IslandInfo, IsleInfo, Kept, LogEntry, Me, Miss, News, Pool, RankRow, RiddleRow, SiteView, Tried } from './api.ts';
import { BANK } from './bank.ts';
import { dressed } from './dress.ts';
import { isKeepsake, isRare, keepsakesFor } from './keepsakes.ts';
import {
  CHIEF_MIN,
  COLD_AFTER_DAYS,
  DAY_MS,
  dayBefore,
  dayOf,
  DIGS_PER_ISLAND,
  EARSHOT,
  heldTitles,
  HIDES_PER_DAY,
  isDayId,
  isFeatId,
  isIsleId,
  ISLES_OFFERED,
  LOGBOOK_PAGE,
  FOUNDERS,
  MAX_THINGS,
  PAST_KEPT,
  REBURIES_PER_DAY,
  checkWords,
  nextGoal,
  POINTS,
  pointsFor,
  SPARES_PER_DAY,
  VISITS_PER_DAY,
  wearable,
  weekOf,
  wornTitle,
} from './rules.ts';
import type { FeatId, Stats, Title } from './rules.ts';
import { LANDMARK_KINDS, PAINTS, around, cellAt, footprint, generateSite, hashText, inGrid, isCell, isLand, recipeOf, spanOf, standing, steps, uncovered, xOf, yOf } from './site.ts';
import type { Landmark, LandmarkKind, Tint } from './site.ts';

/** How many caches the Keeper buries on an island: an easy one, a tricky one and a hard one. */
const KEEPER_CACHES = 3;
import type { Site } from './site.ts';

/*
 * The rules of Undercache, written against a small key-value store so the same code
 * runs on Devvit Redis (src/server/core/store.ts) and in memory for the demo and the
 * tests. Redis here can't list keys, so every key can be worked out from a site id,
 * a cache id, a day or a username.
 *
 *   site:{sid}            hash   seed, number, salt, rare    sid = YYYY-MM-DD, or test-<time>
 *                                (rare: the ids of its caches that hold a rare keepsake)
 *                                A player's own island (sid = isle-<n>) has seed, owner and at,
 *                                and marks: everything standing on it, once its owner has changed anything.
 *   site:{sid}:seed       string the number the island is grown from, drawn by whoever needs it first
 *   calendar              string only in the in-memory store: a day's island is grown from its date
 *   home:{user}           string the id of the player's own island, once they have settled one
 *   offer:{user}          string "<n>:<seed>,<seed>,<seed>": the islands they are choosing between,
 *                                and the number theirs will have
 *   isleNo                string the last island number given out
 *   isles                 zset   sid -> -(when a cache was last buried there)    every player's
 *                                island with a riddle on it (ascending = newest)
 *   caches:{sid}          zset   cache id -> cache number    every cache buried on the site now
 *   cache:{cid}           hash   sid, cell, riddle, by ('' = the Keeper), no, at,
 *                                finds, first, url, postId, gone ('1' once dug up to make room),
 *                                tries           (digs that looked for it, found or not),
 *                                note, noteBy    (the last line signed in its logbook),
 *                                holds           (the keepsake inside one of the Keeper's caches),
 *                                stars           (stars finders gave its riddle),
 *                                laurel          (the day it was riddle of the day)
 *   log:{cid}             zset   username -> when they found it (the logbook, in order)
 *   notes:{cid}           hash   username -> the line they signed the logbook with
 *   missed:{cid}          hash   cell -> digs that looked for it there and didn't find it
 *   cacheNo               string the last cache number given out
 *
 *   u:{user}              hash   points, finds, firsts, hides, royalties, streak, lastDay,
 *                                best (longest streak), sweeps (islands cleared), signed (logbooks),
 *                                kinds (different keepsakes held),
 *                                seen (different kinds of thing uncovered), charted (squares charted first),
 *                                feats (comma separated), wear (the ladder or feat they chose),
 *                                told (the titles they have been shown, comma separated),
 *                                stars (stars given to riddles they wrote),
 *                                newsFinds, newsRoyal, newsStars, newsBy    (finds of their caches not yet shown)
 *   hid:{user}            zset   cache id -> when            every cache they hid
 *   keeps:{user}          hash   keepsake id -> how many of it they hold
 *   guide:{user}          hash   kind of thing -> the island they first uncovered one on (their field guide)
 *   dug:{sid}:{user}      hash   cell -> '1'                 this player's fog of war
 *   found:{sid}:{user}    hash   cache id -> when
 *   tried:{sid}:{user}    hash   "{cid}:{cell}" -> '1'       where they looked for a player's cache in vain
 *   own:{sid}:{user}      string digs used of the island's own three (the Keeper's islands). They never refill
 *   spare:{day}:{user}    string spare digs used that day, going back to the Keeper's islands
 *   behind:{user}         zset   sid -> first dug there      the Keeper's islands they have dug on and not cleared:
 *                                                            where a spare dig could take them back to
 *   visits:{day}:{user}   string digs used that day on other players' islands
 *   hid:{day}:{user}      string caches hidden that day
 *   scored:{day}:{user}   string the player's cache that scored for them that day (one a day does)
 *   met:{week}:{user}     hash   hider -> finds              whose caches they found that week (a
 *                                                            hider earns one royalty a week from each)
 *   sites:{user}          zset   sid -> first dug there      (so their data can be deleted)
 *   star:{day}:{user}     string the riddle they gave that day's star to (one star a day)
 *   starred:{sid}:{user}  hash   cache id -> when            the riddles on a site they gave a star
 *   starto:{week}:{user}  hash   hider -> cache id           whose riddles they starred that week (a
 *                                                            star reaches each hider once a week)
 *
 *   diggers:{sid}         zset   username -> first dug there
 *   chart:{sid}           hash   cell -> the player who was first to uncover it
 *   charters:{sid}        zset   username -> -squares they charted first there (ascending = most)
 *   lb:all                zset   username -> -points         (ascending = most points)
 *   lb:d:{day}            zset   username -> -points earned that day on the day's island, and from a player's cache
 *   lb:hide              zset   username -> -royalties      the hiders' board
 *   barred                zset   username -> when            players a moderator took off the boards
 *   stars:d:{day}         zset   cache id -> -stars given that day
 *   crowned:{day}         string set once that day's riddle of the day has been picked
 *   laurel:{day}, laurel  string the cache that was riddle of the day, for a day and the latest
 */

export type Store = {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string): Promise<void>;
  /** Sets the key only if it is empty. True if this call set it. */
  claim(key: string, value: string): Promise<boolean>;
  del(...keys: string[]): Promise<void>;
  incrBy(key: string, by: number): Promise<number>;
  hGetAll(key: string): Promise<Record<string, string>>;
  hSet(key: string, fields: Record<string, string>): Promise<void>;
  hIncrBy(key: string, field: string, by: number): Promise<number>;
  hDel(key: string, fields: string[]): Promise<void>;
  zAdd(key: string, member: string, score: number): Promise<void>;
  zIncrBy(key: string, member: string, by: number): Promise<number>;
  zScore(key: string, member: string): Promise<number | undefined>;
  /** Position counting from the lowest score, starting at 0. */
  zRank(key: string, member: string): Promise<number | undefined>;
  zCard(key: string): Promise<number>;
  /** Members from position `start` to `stop` inclusive, lowest score first. */
  zRange(key: string, start: number, stop: number): Promise<{ member: string; score: number }[]>;
  zRem(key: string, members: string[]): Promise<void>;
};

export type Result<T> = ({ ok: true } & T) | { ok: false; error: string; code?: 400 | 401 | 404 };

const fail = (error: string, code: 400 | 401 | 404 = 400): { ok: false; error: string; code: 400 | 401 | 404 } => ({ ok: false, error, code });

const num = (v: string | undefined): number => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

// ---- sites ----

/** `rare` is the ids of the site's caches that hold a rare keepsake. `owner` is whose island it is: null for one of the Keeper's. */
/** `past` is what stood on a player's island and has since been moved or taken away, kept for the riddles written while it stood. */
type SiteMeta = { id: string; number: number; site: Site; past: Landmark[]; came: LandmarkKind[]; rare: string[]; owner: string | null };

type StoredCache = {
  id: string;
  sid: string;
  cell: number;
  riddle: string;
  by: string;
  no: number;
  at: number;
  finds: number;
  first: string;
  url: string;
  postId: string;
  gone: boolean;
  /** The last line signed in its logbook, and who signed it. */
  note: string;
  noteBy: string;
  /** How hard the Keeper made its riddle (1 to 3). 0 for a player's cache. */
  level: number;
  /** The keepsake inside, for the Keeper's caches. '' for none. */
  holds: string;
  /** Stars finders gave its riddle, and the day it was riddle of the day ('' if never). */
  stars: number;
  laurel: string;
  /** Digs that looked for it, found or not. Only counted for a player's cache. */
  tries: number;
};

const readCache = (id: string, h: Record<string, string>): StoredCache | null =>
  h.sid === undefined
    ? null
    : {
        id,
        sid: h.sid,
        cell: num(h.cell),
        riddle: h.riddle ?? '',
        by: h.by ?? '',
        no: num(h.no),
        at: num(h.at),
        finds: num(h.finds),
        first: h.first ?? '',
        url: h.url ?? '',
        postId: h.postId ?? '',
        gone: h.gone === '1',
        note: h.note ?? '',
        noteBy: h.noteBy ?? '',
        holds: h.holds ?? '',
        // A Keeper's cache from before riddles had levels counts as an easy one.
        level: (h.by ?? '') === '' ? Math.max(1, num(h.level)) : 0,
        stars: num(h.stars),
        laurel: h.laurel ?? '',
        tries: num(h.tries),
      };

const buryCache = async (store: Store, sid: string, cell: number, riddle: string, by: string, now: number, holds = '', level = 0): Promise<StoredCache> => {
  const no = await store.incrBy('cacheNo', 1);
  const id = `c${no}`;
  await store.hSet(`cache:${id}`, { sid, cell: String(cell), riddle, by, no: String(no), at: String(now), finds: '0', first: '', url: '', postId: '', holds, level: String(level) });
  await store.zAdd(`caches:${sid}`, id, no);
  return { id, sid, cell, riddle, by, no, at: now, finds: 0, first: '', url: '', postId: '', gone: false, note: '', noteBy: '', holds, level, stars: 0, laurel: '', tries: 0 };
};

/**
 * The number an island is grown from. It is drawn the first time the island is needed
 * and it never leaves the server. If it could be worked out from the date, anyone could
 * draw the island under the fog, hidden landmarks and all, for today and for every day
 * to come: the code that grows an island is in the source map each browser is sent.
 *
 * The in-memory store (the demo and the tests) asks for islands by the calendar instead,
 * so that a date gives the same island on every run.
 */
const seedOf = async (store: Store, sid: string): Promise<number> => {
  // Every island is one of the bank's: the ones the Keeper's riddles were written for by hand.
  const island = (n: number) => BANK[((n % BANK.length) + BANK.length) % BANK.length]!.seed;
  if (isDayId(sid) && (await store.get('calendar')) !== undefined) return island(Math.floor(Date.parse(sid) / DAY_MS));
  // The next one in turn. Requests that arrive together have to agree, so the first number offered is the one kept.
  // When the bank has been gone through, it starts again from its first island.
  await store.claim(`site:${sid}:seed`, String(island((await store.incrBy('bank:turn', 1)) - 1)));
  return num(await store.get(`site:${sid}:seed`));
};

/**
 * The island a seed grows. An island of the bank is kept exactly as it was when its
 * riddles were written, land and things and all, so drawing new things or changing how
 * islands grow never moves a cache's riddle off its square. Some wear the dress of one
 * of the newer worlds over that (dress.ts). Any other seed is grown now.
 */
export const siteOf = (seed: number): Site => {
  const kept = BANK.find((b) => b.seed === seed);
  if (kept) {
    // Its world's dress, then the scene the Keeper set on it, then whatever is written on its things.
    const worn = dressed(kept);
    const things = [...worn.landmarks, ...(kept.scene ?? []).map((l) => ({ ...l }))];
    // Writing on a thing of the scene is there for anyone to read. Writing on anything else is sealed: it is the
    // second half of a riddle, and only a player who has uncovered the thing may read it.
    const landmarks = things.map((l, i) => {
      const says = kept.words?.[l.cell];
      if (!says) return l;
      return i < worn.landmarks.length ? { ...l, says, sealed: true } : { ...l, says };
    });
    return { seed, name: kept.name, tiles: kept.tiles, theme: worn.theme, landmarks, pools: kept.pools.map((p) => [...p]), rivers: kept.rivers.map((r) => [...r]) };
  }
  // Players' islands are grown from their seeds. One that was grown a moment ago is kept, since a list of islands asks for many at once.
  let site = grown.get(seed);
  if (!site) {
    if (grown.size >= GROWN_KEPT) grown.clear();
    grown.set(seed, (site = generateSite(seed)));
  }
  return site;
};
const GROWN_KEPT = 200;
const grown = new Map<number, Site>();

/**
 * Opens a site the first time anyone needs it: fixes its seed and number, and buries
 * the Keeper's three caches. `number` is the daily number (0 for test sites). A
 * player's own island is never made here: it is there once its owner has settled it
 * (`settle`), and the Keeper buries nothing on it.
 */
export const openSite = async (store: Store, sid: string, number: number, now: number, seed?: number): Promise<SiteMeta> => {
  const key = `site:${sid}`;
  const stored = await store.hGetAll(key);
  if (stored.seed !== undefined) {
    const grew = siteOf(num(stored.seed));
    // Once its owner has built on it, what stands on an island is what they wrote down, not what it grew with.
    const marks = stored.marks === undefined ? null : readMarks(stored.marks);
    const site = marks ? { ...grew, landmarks: marks.filter((l) => l.until === undefined) } : grew;
    const came = [...new Set(grew.landmarks.map((l) => l.kind))];
    return { id: sid, number: num(stored.number), site, past: marks?.filter((l) => l.until !== undefined) ?? [], came, rare: stored.rare ? stored.rare.split(',') : [], owner: stored.owner || null };
  }
  if (isIsleId(sid)) throw new Error(`No such island: ${sid}`);

  const useSeed = seed ?? (await seedOf(store, sid));
  const site = siteOf(useSeed);
  const rare: string[] = [];
  // Only one request gets to bury the Keeper's caches.
  if (await store.claim(`${key}:opening`, `${now}:${Math.random()}`)) {
    const salt = Math.floor(Math.random() * 0xffffffff);
    const buried = BANK.find((b) => b.seed === useSeed)?.riddles;
    if (!buried) throw new Error(`No riddles have been written for island ${useSeed}`);
    // Each holds a keepsake: the harder the riddle, the better the odds of something rare.
    const holds = keepsakesFor(salt, buried.length);
    for (let i = 0; i < buried.length; i++) {
      const cache = await buryCache(store, sid, buried[i]!.cell, buried[i]!.riddle, '', now, holds[i] ?? '', buried[i]!.level);
      if (isRare(cache.holds)) rare.push(cache.id);
    }
    await store.hSet(key, { seed: String(useSeed), number: String(number), salt: String(salt), rare: rare.join(',') });
  }
  return { id: sid, number, site, past: [], came: [], rare, owner: null };
};

// ---- a player's own island ----

/*
 * The Keeper's islands can't hold every player's caches: a popular day would fill one in
 * minutes. So nobody buries there. Each player settles one island of their own, chosen
 * from a few they are shown, and buries on that. Room then grows with the players: a
 * thousand hiders are a thousand islands.
 *
 * An island's id is a number given out in turn and says nothing about its owner. Its
 * seed is drawn here and never leaves the server, like the Keeper's: its owner sees the
 * whole island, and everybody else sees it through the same fog as any other.
 */

const isKind = (v: unknown): v is LandmarkKind => typeof v === 'string' && LANDMARK_KINDS.some((k) => k === v);
const isTint = (v: unknown): v is Tint => typeof v === 'string' && PAINTS.some((p) => p === v);

/** What stands on an island its owner has built on, as it was written down. Anything that doesn't read as a thing is left out. */
const readMarks = (text: string): Landmark[] => {
  let list: unknown;
  try {
    list = JSON.parse(text);
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  const out: Landmark[] = [];
  for (const item of list) {
    if (typeof item !== 'object' || item === null) continue;
    const cell: unknown = Reflect.get(item, 'cell');
    const kind: unknown = Reflect.get(item, 'kind');
    const tint: unknown = Reflect.get(item, 'tint');
    const at: unknown = Reflect.get(item, 'at');
    const until: unknown = Reflect.get(item, 'until');
    const says: unknown = Reflect.get(item, 'says');
    if (!isCell(cell) || !isKind(kind)) continue;
    const mark: Landmark = { cell, kind };
    if (isTint(tint)) mark.tint = tint;
    if (Reflect.get(item, 'west') === true) mark.west = true;
    if (Reflect.get(item, 'hidden') === true) mark.hidden = true;
    if (typeof at === 'number' && at > 0) mark.at = at;
    if (typeof until === 'number' && until > 0) mark.until = until;
    if (typeof says === 'string' && says !== '') mark.says = says;
    if (mark.says && Reflect.get(item, 'sealed') === true) mark.sealed = true;
    out.push(mark);
  }
  return out;
};

/** The player's own island's id, or null if they haven't settled one. */
export const homeOf = async (store: Store, user: string): Promise<string | null> => (await store.get(`home:${user}`)) ?? null;

/** True if somebody has settled this island. */
export const isleExists = async (store: Store, sid: string): Promise<boolean> => isIsleId(sid) && (await store.hGetAll(`site:${sid}`)).seed !== undefined;

/** One thing as a player is sent it. Its paint goes along only if they have uncovered it. */
const markOf = (l: Landmark, lit: boolean): SiteView['landmarks'][number] => {
  const mark: SiteView['landmarks'][number] = { cell: l.cell, kind: l.kind };
  if (l.west) mark.west = true;
  if (l.hidden) mark.hidden = true;
  if (l.tint && lit) mark.tint = l.tint;
  if (l.at) mark.at = l.at;
  // What is written on it, unless it is sealed and this player has not uncovered it: then not even that it is written on.
  if (l.says && (lit || !l.sealed)) {
    mark.says = l.says;
    if (l.sealed) mark.sealed = true;
  }
  return mark;
};

/** True if this thing stood where it is at that moment. One with no `at` came with the island. */
const stoodAt = (l: Landmark, when: number): boolean => (l.at ?? 0) <= when && (l.until === undefined || l.until > when);

/** A whole site as its owner sees it: nothing under fog, every thing with its paint, and the ones the old chart leaves out marked as such. */
const whole = (id: string, site: Site, owner: string): SiteView => ({
  id,
  number: 0,
  name: site.name,
  tiles: site.tiles,
  ground: site.tiles,
  theme: site.theme,
  pools: site.pools,
  rivers: site.rivers,
  landmarks: site.landmarks.map((l) => markOf(l, true)),
  today: false,
  owner,
  yours: true,
});

/** Seeds for the islands a player chooses between: each of a different world, and none of them one of the Keeper's. */
const drawSeeds = (): number[] => {
  const seeds: number[] = [];
  while (seeds.length < ISLES_OFFERED) {
    const seed = Math.floor(Math.random() * 0xffffffff);
    if (BANK.some((b) => b.seed === seed) || seeds.some((s) => recipeOf(s).theme === recipeOf(seed).theme)) continue;
    seeds.push(seed);
  }
  return seeds;
};

/** What `offer:{user}` holds: the number the player's island will have, and the seeds they are choosing between. */
const readOffer = (kept: string | undefined): { n: number; seeds: number[] } | null => {
  const [n, list] = (kept ?? '').split(':');
  const seeds = (list ?? '').split(',').map(Number);
  return n && Number(n) > 0 && seeds.length === ISLES_OFFERED && seeds.every((s) => Number.isInteger(s)) ? { n: Number(n), seeds } : null;
};

/**
 * The islands a player may choose their own from, each shown whole. The same ones are
 * shown until they choose or ask for others (`again`). Each carries the id the player's
 * island will have, so it looks the same after it is chosen as it did before.
 */
export const offer = async (store: Store, user: string, again = false): Promise<Result<{ sites: SiteView[] }>> => {
  if (await homeOf(store, user)) return fail('You already have an island');
  const before = readOffer(await store.get(`offer:${user}`));
  const n = before?.n ?? (await store.incrBy('isleNo', 1));
  const seeds = before && !again ? before.seeds : drawSeeds();
  if (!before || again) await store.set(`offer:${user}`, `${n}:${seeds.join(',')}`);
  return { ok: true, sites: seeds.map((seed) => whole(`isle-${n}`, siteOf(seed), user)) };
};

/** Settles the player on one of the islands they were offered (`pick` counts from 0). It is theirs for good. */
export const settle = async (store: Store, user: string, pick: unknown, now: number): Promise<Result<{ sid: string }>> => {
  const home = await homeOf(store, user);
  if (home) return { ok: true, sid: home };
  const offered = readOffer(await store.get(`offer:${user}`));
  const seed = typeof pick === 'number' && Number.isInteger(pick) ? offered?.seeds[pick] : undefined;
  if (!offered || seed === undefined) return fail('Pick one of the islands first');
  const sid = `isle-${offered.n}`;
  // Two taps at once settle the same island: the first one's pick stands.
  if (!(await store.claim(`home:${user}`, sid))) return { ok: true, sid };
  await store.hSet(`site:${sid}`, { seed: String(seed), number: '0', owner: user, at: String(now) });
  await store.del(`offer:${user}`);
  return { ok: true, sid };
};

/** The caches buried on a site now. One that has been dug up for good is no longer among them. */
const siteCaches = async (store: Store, sid: string): Promise<StoredCache[]> => {
  const ids = await store.zRange(`caches:${sid}`, 0, -1);
  const all = await Promise.all(ids.map(async ({ member }) => readCache(member, await store.hGetAll(`cache:${member}`))));
  return all.filter((c): c is StoredCache => c !== null);
};

export const getCache = async (store: Store, cid: string): Promise<StoredCache | null> => readCache(cid, await store.hGetAll(`cache:${cid}`));

/** Caches this player found that have since been dug up for good: they stay on that player's map. */
const foundAndGone = async (store: Store, live: StoredCache[], found: Record<string, string>): Promise<StoredCache[]> => {
  const ids = Object.keys(found).filter((id) => !live.some((c) => c.id === id));
  const all = await Promise.all(ids.map((id) => getCache(store, id)));
  return all.filter((c): c is StoredCache => c !== null);
};

/** `starred` is true if this player gave its riddle their star. */
const infoOf = (c: StoredCache, user: string | null, found: boolean, starred = false): CacheInfo => {
  const mine = user !== null && c.by === user;
  return {
    id: c.id,
    no: c.no,
    by: c.by || null,
    riddle: c.riddle,
    level: c.level,
    finds: c.finds,
    first: c.first || null,
    found,
    mine,
    site: c.sid,
    at: c.at,
    gone: c.gone,
    tries: c.tries,
    cell: found || mine ? c.cell : null,
    rare: isRare(c.holds),
    holds: found && c.holds ? c.holds : null,
    stars: c.stars,
    starred,
    laurel: c.laurel !== '',
    url: c.url || null,
  };
};

// ---- players ----

/** A player's record, from their hash. A streak only counts while it's alive: dug today or yesterday. */
const statsOf = (h: Record<string, string>, day: string): Stats => {
  const alive = h.lastDay === day || h.lastDay === dayBefore(day);
  return {
    finds: num(h.finds),
    firsts: num(h.firsts),
    hides: num(h.hides),
    royalties: num(h.royalties),
    streak: alive ? num(h.streak) : 0,
    best: num(h.best),
    sweeps: num(h.sweeps),
    signed: num(h.signed),
    kinds: num(h.kinds),
    stars: num(h.stars),
    seen: num(h.seen),
    charted: num(h.charted),
  };
};

/** The feats recorded for a player. (Rungs on the ladders aren't stored: they follow from the record.) */
const featsOf = (h: Record<string, string>): FeatId[] => (h.feats ? h.feats.split(',').filter(isFeatId) : []);

/** Records feats the player doesn't have yet. */
const achieve = async (store: Store, user: string, done: FeatId[]): Promise<void> => {
  if (done.length === 0) return;
  const held = featsOf(await store.hGetAll(`u:${user}`));
  const fresh = done.filter((f) => !held.includes(f));
  if (fresh.length > 0) await store.hSet(`u:${user}`, { feats: [...held, ...fresh].join(',') });
};

/** The title a player wears, from their hash. */
const titleIn = (h: Record<string, string>, day: string): Title | null => wornTitle(statsOf(h, day), featsOf(h), h.wear ?? '');

/**
 * The titles a player holds and hasn't been shown yet. Asking marks them as shown, so
 * each is announced once, whether it was earned by their own dig or, like a hider's
 * royalties, by somebody else's while they were away.
 */
const untold = async (store: Store, user: string, day: string): Promise<string[]> => {
  const h = await store.hGetAll(`u:${user}`);
  const held = heldTitles(statsOf(h, day), featsOf(h));
  const told = h.told ? h.told.split(',') : [];
  const fresh = held.filter((t) => !told.includes(t));
  if (fresh.length > 0) await store.hSet(`u:${user}`, { told: held.join(',') });
  return fresh;
};

/** The name a cache carries once its hider has had their data deleted. Nothing is paid to it. */
const NOBODY = '[deleted]';

/**
 * `day` is the day whose board the points also count on, or null for none. The board for a day is for what
 * everybody has the same digs for: the day's own island, and the one player's cache a day. A cache on an older
 * island scores for all time only, so the top of the day isn't whoever is new and has the most islands behind them.
 */
const addPoints = async (store: Store, user: string, points: number, day: string | null): Promise<void> => {
  // Nothing to add: and adding nothing would still put the player on the boards.
  if (points <= 0) return;
  await Promise.all([
    store.hIncrBy(`u:${user}`, 'points', points),
    store.zIncrBy('lb:all', user, -points),
    day === null ? Promise.resolve(0) : store.zIncrBy(`lb:d:${day}`, user, -points),
  ]);
};

// ---- players a moderator took off the boards ----

/*
 * No rule stops somebody with enough accounts from pushing a name up a board, so a
 * moderator can take that name off. A barred player keeps playing and keeps everything
 * they have: they are only left out wherever a board, or a place on one, is shown. So
 * putting them back loses nothing.
 */

export const barredPlayers = async (store: Store): Promise<string[]> => (await store.zRange('barred', 0, -1)).map((r) => r.member);

/** Takes a player off every board. False if nobody by that name has played here. */
export const bar = async (store: Store, user: string, now: number): Promise<boolean> => {
  if (Object.keys(await store.hGetAll(`u:${user}`)).length === 0) return false;
  await store.zAdd('barred', user, now);
  return true;
};

/** Puts a player back. False if they weren't off the boards. */
export const unbar = async (store: Store, user: string): Promise<boolean> => {
  if ((await store.zScore('barred', user)) === undefined) return false;
  await store.zRem('barred', [user]);
  return true;
};

/** A player's place on a board, counting from 1 and leaving the barred out. Null if they aren't on it. */
const placeOn = async (store: Store, key: string, user: string, barred: string[]): Promise<number | null> => {
  if (barred.includes(user)) return null;
  const rank = await store.zRank(key, user);
  if (rank === undefined) return null;
  const theirs = await Promise.all(barred.map((b) => store.zRank(key, b)));
  return rank + 1 - theirs.filter((r) => r !== undefined && r < rank).length;
};

/** `keeps` is the player's `keeps:{user}` hash (how many of each keepsake they hold) and `guide` their `guide:{user}` hash (the kinds of thing they have uncovered). */
const cardFrom = (user: string, h: Record<string, string>, keeps: Record<string, string>, guide: Record<string, string>, day: string, rank: number | null, hideRank: number | null): Card => {
  const stats = statsOf(h, day);
  const feats = featsOf(h);
  return {
    username: user,
    points: num(h.points),
    finds: stats.finds,
    firsts: stats.firsts,
    hides: stats.hides,
    royalties: stats.royalties,
    streak: stats.streak,
    best: stats.best,
    sweeps: stats.sweeps,
    signed: stats.signed,
    kinds: stats.kinds,
    stars: stats.stars,
    keeps: Object.fromEntries(
      Object.entries(keeps)
        .filter(([id]) => isKeepsake(id))
        .map(([id, n]) => [id, num(n)])
    ),
    seen: stats.seen,
    guide: LANDMARK_KINDS.map((k) => (k in guide ? '1' : '0')).join(''),
    charted: stats.charted,
    badges: heldTitles(stats, feats),
    title: wornTitle(stats, feats, h.wear ?? ''),
    rank,
    hideRank,
  };
};

/**
 * The Keeper's islands a player has dug on and not cleared, with when they first dug on each (`behind:{user}`).
 * `dig` keeps it up. For a player from before it was kept, it is worked out once from what they have dug and found.
 */
const behindOf = async (store: Store, user: string, kept: boolean): Promise<{ member: string; score: number }[]> => {
  if (!kept) {
    const sites = (await store.zRange(`sites:${user}`, 0, -1)).filter((s) => !isIsleId(s.member));
    // Nobody is given a record for only looking. There is nothing to work out until they have dug.
    if (sites.length === 0) return [];
    for (const s of sites) {
      const [buried, found] = await Promise.all([store.zRange(`caches:${s.member}`, 0, KEEPER_CACHES - 1), store.hGetAll(`found:${s.member}:${user}`)]);
      if (buried.some((c) => !(c.member in found))) await store.zAdd(`behind:${user}`, s.member, s.score);
    }
    await store.hSet(`u:${user}`, { behind: '1' });
  }
  return store.zRange(`behind:${user}`, 0, -1);
};

const meOf = async (store: Store, user: string, day: string): Promise<Me> => {
  const [h, keeps, guide, spares, visits, hid, barred, starSpent, isle] = await Promise.all([
    store.hGetAll(`u:${user}`),
    store.hGetAll(`keeps:${user}`),
    store.hGetAll(`guide:${user}`),
    store.get(`spare:${day}:${user}`),
    store.get(`visits:${day}:${user}`),
    store.get(`hid:${day}:${user}`),
    barredPlayers(store),
    store.get(`star:${day}:${user}`),
    homeOf(store, user),
  ]);
  const [rank, hideRank, behind] = await Promise.all([placeOn(store, 'lb:all', user, barred), placeOn(store, 'lb:hide', user, barred), behindOf(store, user, h.behind === '1')]);
  return {
    ...cardFrom(user, h, keeps, guide, day, rank, hideRank),
    sparesLeft: Math.max(0, SPARES_PER_DAY - num(spares)),
    visitsLeft: Math.max(0, VISITS_PER_DAY - num(visits)),
    // A spare dig works on an island from the day after the first dig there.
    behind: behind.filter((b) => b.score < Date.parse(day)).length,
    dugToday: h.lastDay === day,
    hidesLeft: Math.max(0, HIDES_PER_DAY - num(hid)),
    isle,
    starLeft: starSpent === undefined,
    wear: h.wear ?? '',
    next: nextGoal(statsOf(h, day)),
  };
};

/** One player's record as they see it themselves. */
export const meFor = (store: Store, user: string, now: number): Promise<Me> => meOf(store, user, dayOf(now));

// ---- what one player sees ----

export type Seen = {
  site: SiteView;
  dug: Dug[];
  tried: Tried[];
  misses: Miss[];
  caches: CacheInfo[];
  me: Me | null;
  /** The island's own digs this player has left (the Keeper's islands), and whether a spare dig works here today. */
  own: number;
  back: boolean;
  diggers: number;
  chief: Chief | null;
  afloat: number;
  news: News | null;
  nextIn: number;
};

/*
 * Digs belong to islands. Each of the Keeper's islands gives a player three, once: they are counted in
 * `own:{sid}:{user}` and never refill. When they are used, the player can come back with a spare dig
 * (`spare:{day}:{user}`, SPARES_PER_DAY a day for all islands together), from the day after their first dig there.
 */

/** How many of an island's own digs are used, from its count. A player who dug here before digs belonged to islands has no count yet: every hole they dug here is one. */
const ownUsed = (kept: string | undefined, holes: number): number => Math.min(DIGS_PER_ISLAND, kept === undefined ? holes : num(kept));

/** True if a spare dig works for a player who first dug on an island at `landed`: from the next day on. */
const cameBack = (landed: number | undefined, day: string): boolean => landed !== undefined && dayOf(landed) < day;

/** How many of these islands the player has never dug on: each still has its three digs for them. */
export const untouched = async (store: Store, user: string | null, ids: readonly string[]): Promise<number> => {
  if (!user) return ids.length;
  const been = new Set((await store.zRange(`sites:${user}`, 0, -1)).map((s) => s.member));
  return ids.filter((id) => !been.has(id)).length;
};

/**
 * Whose name an island carries: the player who was first to chart the most of it. A
 * player a moderator took off the boards is passed over. A player's own island carries
 * its owner's name and nobody else's.
 */
const chiefOf = async (store: Store, sid: string): Promise<Chief | null> => {
  if (isIsleId(sid)) return null;
  const barred = await barredPlayers(store);
  const top = await store.zRange(`charters:${sid}`, 0, barred.length);
  const first = top.find((r) => !barred.includes(r.member) && r.score < 0);
  return first ? { username: first.member, squares: -first.score } : null;
};

/** `starred` is the riddles on the site this player gave a star, by cache id. */
type Mine = { dug: number[]; found: Record<string, string>; tried: Tried[]; starred: Record<string, string> };

const mineOn = async (store: Store, sid: string, user: string | null): Promise<Mine> => {
  if (!user) return { dug: [], found: {}, tried: [], starred: {} };
  const [dug, found, tried, starred] = await Promise.all([
    store.hGetAll(`dug:${sid}:${user}`),
    store.hGetAll(`found:${sid}:${user}`),
    store.hGetAll(`tried:${sid}:${user}`),
    store.hGetAll(`starred:${sid}:${user}`),
  ]);
  return {
    dug: Object.keys(dug).map(Number),
    found,
    tried: Object.keys(tried).map((key) => {
      const at = key.lastIndexOf(':');
      return { id: key.slice(0, at), cell: Number(key.slice(at + 1)) };
    }),
    starred,
  };
};

/** `caches` is every cache this player may see listed: the ones buried now, and any they found that are gone. */
const draw = (meta: SiteMeta, caches: StoredCache[], mine: Mine, user: string | null, today: string): Pick<Seen, 'site' | 'dug' | 'tried' | 'caches'> => {
  const { site } = meta;
  // On their own island a player sees everything: they have to, to write riddles about what stands on it.
  const yours = user !== null && meta.owner === user;
  const seen = yours ? Array.from({ length: site.tiles.length }, () => true) : uncovered(mine.dug);
  let tiles = '';
  for (let c = 0; c < site.tiles.length; c++) tiles += site.tiles[c] === '~' ? '~' : seen[c] ? site.tiles[c] : '#';
  // Only the Keeper's easy cache puts a number on a hole, and only from close by. The
  // tricky one, the hard one and any cache hidden by a player give no sign at all: they
  // have to be worked out from their riddles.
  const hums = caches.filter((c) => !c.by && c.level <= 1 && !(c.id in mine.found)).map((c) => c.cell);
  const near = (cell: number): number | null => {
    let best: number | null = null;
    for (const t of hums) {
      const d = steps(cell, t);
      if (d <= EARSHOT && (best === null || d < best)) best = d;
    }
    return best;
  };
  const open = new Set(caches.filter((c) => !c.gone && !(c.id in mine.found)).map((c) => c.id));
  // A visitor hunting a riddle is shown the island as it was when that riddle was written. So they are sent
  // what its owner has changed since, as far as a riddle they can still hunt saw it.
  const hunts = yours ? [] : caches.filter((c) => c.by !== '' && open.has(c.id));
  const past = meta.past
    .filter((l) => (!l.hidden || seen[l.cell]) && hunts.some((c) => stoodAt(l, c.at)))
    .map((l) => ({ ...markOf(l, Boolean(seen[l.cell])), until: l.until ?? 0 }));
  return {
    site: {
      id: meta.id,
      number: meta.number,
      name: site.name,
      tiles,
      ground: site.tiles,
      theme: site.theme,
      pools: site.pools,
      rivers: site.rivers,
      // What the old chart shows, and what this player has uncovered. Paint doesn't show
      // through the fog (the chart draws everything in ink), so a colour is sent only for
      // a thing they have uncovered.
      landmarks: site.landmarks.filter((l) => !l.hidden || seen[l.cell]).map((l) => markOf(l, Boolean(seen[l.cell]))),
      ...(past.length > 0 ? { past } : {}),
      ...(yours ? { came: meta.came } : {}),
      today: meta.id === today,
      owner: meta.owner,
      yours,
    },
    dug: mine.dug.map((cell) => ({ cell, near: near(cell) })),
    tried: mine.tried.filter((t) => open.has(t.id)),
    caches: caches.map((c) => infoOf(c, user, c.id in mine.found, c.id in mine.starred)),
  };
};

/**
 * Everything one player may see of a site. With `readNews`, royalties earned since
 * they last looked are returned once and then cleared. Without it (the post's preview
 * in the feed) the finds and stars are returned and kept, so the game still tells
 * them in full; titles are left for the game to announce.
 */
export const look = async (store: Store, sid: string, number: number, user: string | null, now: number, readNews = false): Promise<Seen> => {
  const day = dayOf(now);
  const meta = await openSite(store, sid, number, now);
  const [live, mine, me, diggers, chief, afloat, kept, landed] = await Promise.all([
    siteCaches(store, sid),
    mineOn(store, sid, user),
    user ? meOf(store, user, day) : Promise.resolve(null),
    store.zCard(`diggers:${sid}`),
    chiefOf(store, sid),
    othersAfloat(store, user),
    user ? store.get(`own:${sid}:${user}`) : Promise.resolve(undefined),
    user ? store.zScore(`sites:${user}`, sid) : Promise.resolve(undefined),
  ]);
  // The island's own three digs are for the Keeper's islands. On a player's island a dig comes out of the day's visits.
  const own = meta.owner === null ? DIGS_PER_ISLAND - ownUsed(kept, mine.dug.length) : 0;
  const back = meta.owner === null && cameBack(landed, day);
  const caches = [...live, ...(await foundAndGone(store, live, mine.found))];
  // On their own island, a player is shown where visitors looked for each of their caches and didn't find it.
  const misses = user !== null && meta.owner === user ? await missesOf(store, live) : [];
  let news: News | null = null;
  if (user && !readNews) {
    const h = await store.hGetAll(`u:${user}`);
    if (num(h.newsFinds) > 0 || num(h.newsStars) > 0) news = { finds: num(h.newsFinds), royalties: num(h.newsRoyal), stars: num(h.newsStars), lastBy: h.newsBy ?? '', titles: [] };
  } else if (user) {
    const h = await store.hGetAll(`u:${user}`);
    const titles = await untold(store, user, day);
    if (num(h.newsFinds) > 0 || num(h.newsStars) > 0 || titles.length > 0) {
      news = { finds: num(h.newsFinds), royalties: num(h.newsRoyal), stars: num(h.newsStars), lastBy: h.newsBy ?? '', titles };
      if (num(h.newsFinds) > 0 || num(h.newsStars) > 0) await store.hDel(`u:${user}`, ['newsFinds', 'newsRoyal', 'newsStars', 'newsBy']);
    }
  }
  return { ...draw(meta, caches, mine, user, day), misses, me, own, back, diggers, chief, afloat, news, nextIn: Date.parse(day) + DAY_MS - now };
};

/** How many players' islands with a cache on them there are for this player to visit: every one but their own. */
const othersAfloat = async (store: Store, user: string | null): Promise<number> => {
  const [all, home] = await Promise.all([store.zCard('isles'), user ? homeOf(store, user) : Promise.resolve(null)]);
  if (!home) return all;
  return all - ((await store.zScore('isles', home)) === undefined ? 0 : 1);
};

/** Where digs looked for each of these caches in vain, and how many did. */
const missesOf = async (store: Store, caches: StoredCache[]): Promise<Miss[]> => {
  const all = await Promise.all(caches.map(async (c) => Object.entries(await store.hGetAll(`missed:${c.id}`)).map(([cell, n]) => ({ id: c.id, cell: Number(cell), n: num(n) }))));
  return all.flat();
};

// ---- the world map ----

/** Every island in `list`, as this player has charted it. Islands nobody has visited yet are opened here. */
export const atlas = async (store: Store, list: { id: string; number: number }[], user: string | null, now: number): Promise<IslandInfo[]> => {
  const today = dayOf(now);
  // When this player first dug on each island: a spare dig works on one from the day after.
  const landed = new Map((user ? await store.zRange(`sites:${user}`, 0, -1) : []).map((s) => [s.member, s.score]));
  return Promise.all(
    list.map(async ({ id, number }) => {
      const meta = await openSite(store, id, number, now);
      const none: Record<string, string> = {};
      const [buried, dug, found, diggers, chief] = await Promise.all([
        store.zRange(`caches:${id}`, 0, -1),
        user ? store.hGetAll(`dug:${id}:${user}`) : Promise.resolve(none),
        user ? store.hGetAll(`found:${id}:${user}`) : Promise.resolve(none),
        store.zCard(`diggers:${id}`),
        chiefOf(store, id),
      ]);
      const seen = uncovered(Object.keys(dug).map(Number));
      let tiles = '';
      for (let c = 0; c < meta.site.tiles.length; c++) tiles += meta.site.tiles[c] === '~' ? '~' : seen[c] ? meta.site.tiles[c] : '#';
      // The Keeper's caches are the first buried on an island, so they are the lowest numbers.
      const keepers = buried.slice(0, KEEPER_CACHES);
      const swept = keepers.length > 0 && keepers.every((c) => c.member in found);
      // Every hole they dug here took one of the island's three.
      const digs = Math.max(0, DIGS_PER_ISLAND - Object.keys(dug).length);
      return {
        id,
        number,
        name: meta.site.name,
        tiles,
        theme: meta.site.theme,
        caches: buried.length,
        found: buried.filter((c) => c.member in found).length,
        digs,
        back: digs === 0 && !swept && cameBack(landed.get(id), today),
        swept,
        rare: meta.rare.some((cid) => !(cid in found)),
        chief,
        diggers,
        today: id === today,
      };
    })
  );
};

// ---- players' islands, for a visitor ----

/*
 * Players' islands are never on the world map: there may be ten of them or ten thousand.
 * A visitor is shown a few. Which few is worked out from a fixed number of islands,
 * however many there are: the newest, and some from anywhere in the list, picked by the
 * visitor's name and the day. So one player sees the same islands all day, and a crowd
 * of players is spread over all of them instead of landing on the same three.
 */

/** How many islands a visitor is shown at a time. */
export const PICKS = 5;
/** How many of the newest islands are looked at to choose them, and how many from anywhere in the list. */
const PICK_NEW = 6;
const PICK_ANY = 6;
const NEWEST_READ = 4;

/** One player's island as a visitor sees it from afar. Null if it is gone, or its owner is. */
const isleInfo = async (store: Store, sid: string, user: string | null): Promise<IsleInfo | null> => {
  const none: Record<string, string> = {};
  const [stored, buried, dug, found, diggers] = await Promise.all([
    store.hGetAll(`site:${sid}`),
    store.zRange(`caches:${sid}`, 0, -1),
    user ? store.hGetAll(`dug:${sid}:${user}`) : Promise.resolve(none),
    user ? store.hGetAll(`found:${sid}:${user}`) : Promise.resolve(none),
    store.zCard(`diggers:${sid}`),
  ]);
  if (stored.seed === undefined || !stored.owner || stored.owner === NOBODY) return null;
  const site = siteOf(num(stored.seed));
  const seen = stored.owner === user ? null : uncovered(Object.keys(dug).map(Number));
  let tiles = '';
  for (let c = 0; c < site.tiles.length; c++) tiles += site.tiles[c] === '~' ? '~' : !seen || seen[c] ? site.tiles[c] : '#';
  // An island can hold a great many caches by now. Only its newest few are looked at to see if one is unsolved.
  const newest = (await Promise.all(buried.slice(-NEWEST_READ).map((r) => getCache(store, r.member)))).filter((c): c is StoredCache => c !== null);
  return {
    id: sid,
    name: site.name,
    owner: stored.owner,
    theme: site.theme,
    tiles,
    caches: buried.length,
    found: buried.filter((r) => r.member in found).length,
    unsolved: newest.filter((c) => c.finds === 0).length,
    diggers,
  };
};

/** The player's own island as the world map's strip shows it, or null if they haven't settled one. */
export const homeInfo = async (store: Store, user: string): Promise<IsleInfo | null> => {
  const home = await homeOf(store, user);
  return home ? isleInfo(store, home, user) : null;
};

/**
 * A few of other players' islands for this visitor: ones with a riddle they haven't
 * solved, and first among those the ones with a riddle nobody has. `turn` asks for a
 * different few (the shuffle button).
 */
export const picks = async (store: Store, user: string | null, now: number, turn = 0): Promise<IsleInfo[]> => {
  const total = await store.zCard('isles');
  if (total === 0) return [];
  const [mine, barred] = await Promise.all([user ? homeOf(store, user) : Promise.resolve(null), barredPlayers(store)]);
  const salt = `${user ?? ''}:${dayOf(now)}:${turn}`;
  const ranks = new Set<number>();
  // After a shuffle the newest are passed over, so the next few are really different ones.
  if (turn === 0) for (let i = 0; i < Math.min(PICK_NEW, total); i++) ranks.add(i);
  const want = Math.min(total, ranks.size + PICK_ANY);
  for (let i = 0; ranks.size < want && i < 8 * PICK_ANY; i++) ranks.add(hashText(`${salt}:${i}`) % total);
  const rows = await Promise.all([...ranks].map((r) => store.zRange('isles', r, r)));
  const sids = [...new Set(rows.flat().map((r) => r.member))].filter((sid) => sid !== mine);
  const infos = (await Promise.all(sids.map((sid) => isleInfo(store, sid, user)))).filter((i): i is IsleInfo => i !== null);
  // An island whose owner a moderator took off the boards is not put in front of visitors either.
  const open = infos.filter((i) => i.found < i.caches && !barred.includes(i.owner));
  const order = (i: IsleInfo) => hashText(`${salt}:${i.id}`);
  return open.sort((a, b) => Number(b.unsolved > 0) - Number(a.unsolved > 0) || order(a) - order(b)).slice(0, PICKS);
};

// ---- digging ----

export type DigOutcome = Result<{
  seen: Seen;
  found: Found[];
  /** The caches dug up, with what the server needs to update their posts. */
  dugUp: { cache: StoredCache; first: boolean }[];
  near: number | null;
  badges: string[];
  /**
   * Where the dig came from: the island's own three, the day's spare digs, or the day's visits to players'
   * islands. `digsUsed` is how many are used from that same count, this one included.
   */
  pool: Pool;
  digsUsed: number;
  /** Squares this dig was the first of anyone's to uncover. */
  charted: number;
  /** What it added to the player's field guide, and how many kinds they have now. */
  guide: { fresh: LandmarkKind[]; total: number };
}>;

const NO_VISITS = 'No digs left today for players’ islands';
const NO_SPARES = 'No spare digs left today';
const COME_BACK = 'Your three digs here are used. Come back tomorrow with a spare dig';

/**
 * One dig. Any of the Keeper's caches on the cell turns up. A cache hidden by a player
 * turns up only for someone who is digging for it (`target` is its id), so the only
 * way to one is its riddle, however many players are digging on the island.
 *
 * On one of the Keeper's islands a dig comes out of the island's own three. Once those
 * are used it is a spare dig, which works from the day after the first dig there and
 * comes out of the day's few (SPARES_PER_DAY). A dig on another player's island comes
 * out of a count of its own (VISITS_PER_DAY), so visiting never costs a dig at the
 * Keeper's.
 */
export const dig = async (store: Store, sid: string, number: number, user: string, cell: unknown, target: unknown, now: number): Promise<DigOutcome> => {
  if (!isCell(cell)) return fail('Pick a spot on the map');
  const day = dayOf(now);
  const meta = await openSite(store, sid, number, now);
  if (meta.owner === user) return fail('This is your own island. You know where everything is buried');
  if (!isLand(meta.site.tiles, cell)) return fail('You can only dig on land');
  const visiting = meta.owner !== null;
  const ownKey = `own:${sid}:${user}`;
  const spareKey = `spare:${day}:${user}`;
  const visitKey = `visits:${day}:${user}`;

  const [live, mine, kept, landed, sparesUsed, visitsUsed] = await Promise.all([
    siteCaches(store, sid),
    mineOn(store, sid, user),
    store.get(ownKey),
    store.zScore(`sites:${user}`, sid),
    store.get(spareKey),
    store.get(visitKey),
  ]);
  const ownBefore = ownUsed(kept, mine.dug.length);
  const back = !visiting && cameBack(landed, day);
  if (visiting) {
    if (num(visitsUsed) >= VISITS_PER_DAY) return fail(NO_VISITS);
  } else if (ownBefore >= DIGS_PER_ISLAND) {
    if (!back) return fail(COME_BACK);
    if (num(sparesUsed) >= SPARES_PER_DAY) return fail(NO_SPARES);
  }

  // The cache this dig is looking for, if it is one a player hid and this player can still find.
  let wanted: string | null = null;
  if (typeof target === 'string' && target !== '') {
    const cache = live.find((c) => c.id === target);
    if (!cache) return fail('That cache is not here any more. Pick another riddle');
    if (cache.by && cache.by !== user && !(cache.id in mine.found)) wanted = cache.id;
  }
  const hunted = wanted;
  // A hole can be dug again, but only to look for a cache that hasn't been looked for there.
  const looked = hunted !== null && mine.tried.some((t) => t.id === hunted && t.cell === cell);
  if (mine.dug.includes(cell) && (hunted === null || looked)) return fail('You already dug here');
  // A cache may be buried under a thing: a dig on any square that thing stands on turns it up. On a player's
  // island the thing is the one that stood there when the cache was buried, wherever it has gone since.
  const over = (c: StoredCache): number[] => {
    const thing = [...meta.site.landmarks, ...meta.past].find((l) => stoodAt(l, c.at) && footprint(l).includes(c.cell));
    return thing ? footprint(thing) : [c.cell];
  };
  const here = live.filter((c) => over(c).includes(cell) && !(c.id in mine.found) && (c.by === '' || c.id === hunted));
  const past = await foundAndGone(store, live, mine.found);

  // Count the dig first: if two requests race, the later one is turned away here.
  const take = async (key: string, most: number): Promise<number | null> => {
    const n = await store.incrBy(key, 1);
    if (n <= most) return n;
    await store.incrBy(key, -1);
    return null;
  };
  let pool: Pool = visiting ? 'visit' : 'own';
  let used: number | null;
  if (visiting) {
    used = await take(visitKey, VISITS_PER_DAY);
    if (used === null) return fail(NO_VISITS);
  } else {
    // The holes of a player from before digs belonged to islands are counted against the island's three, once.
    if (kept === undefined && ownBefore > 0) await store.claim(ownKey, String(ownBefore));
    used = ownBefore < DIGS_PER_ISLAND ? await take(ownKey, DIGS_PER_ISLAND) : null;
    if (used === null) {
      if (!back) return fail(COME_BACK);
      pool = 'spare';
      used = await take(spareKey, SPARES_PER_DAY);
      if (used === null) return fail(NO_SPARES);
    }
  }
  await Promise.all([
    store.hSet(`dug:${sid}:${user}`, { [String(cell)]: '1' }),
    store.zScore(`diggers:${sid}`, user).then((at) => (at === undefined ? store.zAdd(`diggers:${sid}`, user, now) : undefined)),
    landed === undefined ? store.zAdd(`sites:${user}`, sid, now) : Promise.resolve(),
    // One of the Keeper's islands they have now dug on and not cleared: a spare dig can bring them back to it.
    landed === undefined && !visiting ? store.zAdd(`behind:${user}`, sid, now) : Promise.resolve(),
  ]);
  if (hunted !== null) {
    // How many digs a riddle has cost says how hard it is. Where they went wrong is kept for its hider to see.
    const hit = here.some((c) => c.id === hunted);
    await Promise.all([
      store.hIncrBy(`cache:${hunted}`, 'tries', 1),
      hit ? Promise.resolve(0) : store.hIncrBy(`missed:${hunted}`, String(cell), 1),
      hit ? Promise.resolve() : store.hSet(`tried:${sid}:${user}`, { [`${hunted}:${cell}`]: '1' }),
    ]);
    if (!hit) mine.tried.push({ id: hunted, cell });
  }

  const h = await store.hGetAll(`u:${user}`);
  const done: FeatId[] = ['dig'];

  // Charting: the squares of land round this hole that nobody had uncovered before are
  // this player's, for good. Whoever has the most of an island's has their name on it.
  const [known, book] = await Promise.all([store.hGetAll(`chart:${sid}`), store.hGetAll(`guide:${user}`)]);
  const firsts = around(cell).filter((c) => isLand(meta.site.tiles, c) && !(String(c) in known));
  if (firsts.length > 0) {
    const [, mineThere] = await Promise.all([
      store.hSet(`chart:${sid}`, Object.fromEntries(firsts.map((c) => [String(c), user]))),
      store.zIncrBy(`charters:${sid}`, user, -firsts.length),
      store.hIncrBy(`u:${user}`, 'charted', firsts.length),
    ]);
    const chief = await chiefOf(store, sid);
    if (chief?.username === user && -mineThere >= CHIEF_MIN) done.push('onmap');
  }

  // The field guide: every kind of thing this dig brought out from under the fog that
  // the player had never uncovered anywhere before.
  const before = uncovered(mine.dug);
  const after = uncovered([...mine.dug, cell]);
  const out = (seen: readonly boolean[], l: Site['landmarks'][number]) => footprint(l).some((c) => seen[c]);
  const fresh = [...new Set(meta.site.landmarks.filter((l) => out(after, l) && !out(before, l) && !(l.kind in book)).map((l) => l.kind))];
  let seenKinds = num(h.seen);
  if (fresh.length > 0) {
    [, seenKinds] = await Promise.all([store.hSet(`guide:${user}`, Object.fromEntries(fresh.map((k) => [k, sid]))), store.hIncrBy(`u:${user}`, 'seen', fresh.length)]);
  }

  // Streak: one day's digging extends it, a missed day starts it again. The longest one is kept.
  if (h.lastDay !== day) {
    const streak = h.lastDay === dayBefore(day) ? num(h.streak) + 1 : 1;
    await store.hSet(`u:${user}`, { lastDay: day, streak: String(streak), best: String(Math.max(streak, num(h.best))) });
  }

  const found: Found[] = [];
  const dugUp: { cache: StoredCache; first: boolean }[] = [];
  let kinds = num(h.kinds);
  for (const c of here) {
    const count = await store.hIncrBy(`cache:${c.id}`, 'finds', 1);
    const first = count === 1;
    // The tenth finder of a player's cache fills the first page of its logbook.
    const tenth = c.by !== '' && count === LOGBOOK_PAGE;
    // Points. One of the Keeper's caches always scores, more for its first finder. A
    // player's cache scores only if it is this player's first one today (see rules.ts).
    const extra = c.by !== '' && !(await store.claim(`scored:${day}:${user}`, c.id));
    const points = c.by === '' ? pointsFor(c.level, first) : extra ? 0 : POINTS.find;
    await Promise.all([
      store.zAdd(`log:${c.id}`, user, now),
      store.hSet(`found:${sid}:${user}`, { [c.id]: String(now) }),
      store.hIncrBy(`u:${user}`, 'finds', 1),
      addPoints(store, user, points, visiting || sid === day ? day : null),
      first ? store.hSet(`cache:${c.id}`, { first: user }) : Promise.resolve(),
      first ? store.hIncrBy(`u:${user}`, 'firsts', 1) : Promise.resolve(0),
    ]);
    mine.found[c.id] = String(now);
    const updated: StoredCache = { ...c, finds: count, first: first ? user : c.first, tries: c.by ? c.tries + 1 : c.tries };
    dugUp.push({ cache: updated, first });
    // Feats: first to a cache that lay unfound for days, and the tenth name in a logbook.
    if (first && now - c.at >= COLD_AFTER_DAYS * DAY_MS) done.push('cold');
    if (tenth) done.push('closer');

    // The hider's royalty: one from each different finder, once a week.
    let paid = false;
    if (c.by && c.by !== NOBODY) {
      const again = (await store.hIncrBy(`met:${weekOf(now)}:${user}`, c.by, 1)) > 1;
      await Promise.all([store.hIncrBy(`u:${c.by}`, 'newsFinds', 1), store.hSet(`u:${c.by}`, { newsBy: user })]);
      if (!again) {
        paid = true;
        // The hider's titles follow from their royalties. They hear of a new one when they next look.
        await Promise.all([store.hIncrBy(`u:${c.by}`, 'royalties', 1), store.hIncrBy(`u:${c.by}`, 'newsRoyal', 1), store.zIncrBy('lb:hide', c.by, -1)]);
      }
      // A cache found by ten players is a feat of its hider's.
      if (tenth) await achieve(store, c.by, ['full']);
    }
    // What was inside. Each of the Keeper's caches holds a keepsake, the same one for everybody who finds it.
    let inside: Inside | null = null;
    if (c.holds) {
      const count = await store.hIncrBy(`keeps:${user}`, c.holds, 1);
      if (count === 1) kinds = await store.hIncrBy(`u:${user}`, 'kinds', 1);
      inside = { id: c.holds, fresh: count === 1, count, kinds };
    }
    found.push({ cache: infoOf(updated, user, true), first, points, extra, paid, inside });
  }

  if (found.length > 0) {
    // One Shot is for the Keeper's riddles: a friend's cache on their island is too easy a first dig. It is the
    // first dig on an island that counts, whichever day it is made.
    if (pool === 'own' && ownBefore === 0) done.push('oneshot');
    // An island is cleared by the dig that turns up the last of the Keeper's caches there.
    const keepers = live.filter((c) => !c.by);
    if (found.some((f) => f.cache.by === null) && keepers.length > 0 && keepers.every((c) => c.id in mine.found)) {
      // Nothing is left here to come back for.
      await store.zRem(`behind:${user}`, [sid]);
      await store.hIncrBy(`u:${user}`, 'sweeps', 1);
      const firstOf = (c: StoredCache) => dugUp.find((d) => d.cache.id === c.id)?.cache.first ?? c.first;
      if (keepers.every((c) => firstOf(c) === user)) done.push('hattrick');
    }
  }
  await achieve(store, user, done);
  const badges = await untold(store, user, day);

  mine.dug = [...new Set([...mine.dug, cell])];
  const buried = [...live.map((c) => dugUp.find((d) => d.cache.id === c.id)?.cache ?? c), ...past];
  const drawn = draw(meta, buried, mine, user, day);
  const [me, diggers, chief, afloat] = await Promise.all([meOf(store, user, day), store.zCard(`diggers:${sid}`), chiefOf(store, sid), othersAfloat(store, user)]);
  // What is left of the island's own three after this dig. A spare dig is only ever used once they are gone.
  const own = pool === 'own' ? DIGS_PER_ISLAND - used : 0;
  return {
    ok: true,
    seen: { ...drawn, misses: [], me, own, back, diggers, chief, afloat, news: null, nextIn: Date.parse(day) + DAY_MS - now },
    found,
    dugUp,
    near: drawn.dug.find((d) => d.cell === cell)?.near ?? null,
    badges,
    pool,
    digsUsed: used,
    charted: firsts.length,
    guide: { fresh, total: seenKinds },
  };
};

// ---- hiding ----

export type HideOutcome = Result<{ cache: StoredCache; siteName: string; badges: string[] }>;

/**
 * Buries a cache of the player's on their own island, anywhere on its land: it is all
 * theirs to see. It stays there. Once anybody has found it, it is never dug up.
 */
export const hide = async (store: Store, user: string, cell: unknown, riddle: string, now: number): Promise<HideOutcome> => {
  if (!isCell(cell)) return fail('Pick a spot on the map');
  const sid = await homeOf(store, user);
  if (!sid) return fail('Settle an island of your own first. Your caches are buried there');
  const day = dayOf(now);
  const meta = await openSite(store, sid, 0, now);
  if (!isLand(meta.site.tiles, cell)) return fail('A cache has to be buried on land');
  const [caches, hid] = await Promise.all([siteCaches(store, sid), store.get(`hid:${day}:${user}`)]);
  if (num(hid) >= HIDES_PER_DAY) return fail(`You have buried ${HIDES_PER_DAY} caches today. More tomorrow`);
  if (caches.some((c) => c.cell === cell)) return fail('You already have a cache buried here');

  const count = await store.incrBy(`hid:${day}:${user}`, 1);
  if (count > HIDES_PER_DAY) return fail(`You have buried ${HIDES_PER_DAY} caches today. More tomorrow`);

  const cache = await buryCache(store, sid, cell, riddle, user, now);
  const [hides] = await Promise.all([
    store.hIncrBy(`u:${user}`, 'hides', 1),
    store.zAdd(`hid:${user}`, cache.id, now),
    // The island goes to the top of the list visitors are offered islands from.
    store.zAdd('isles', sid, -now),
  ]);
  // The first few players ever to bury a cache are Founders.
  if (hides === 1 && (await store.incrBy('founders', 1)) <= FOUNDERS) await achieve(store, user, ['founder']);
  const badges = await untold(store, user, day);
  return { ok: true, cache, siteName: meta.site.name, badges };
};

/**
 * Digs up a cache of the player's own. Only one that nobody has found: a cache somebody
 * found is in their record and their logbook line is in it, so it stays for good.
 */
export const unbury = async (store: Store, user: string, cid: unknown, now: number): Promise<Result<{ cache: StoredCache; again: boolean }>> => {
  const cache = typeof cid === 'string' ? await getCache(store, cid) : null;
  if (!cache || cache.by !== user || cache.gone) return fail('That isn’t a cache of yours that is still buried', 404);
  if (cache.finds > 0) return fail(`${cache.finds === 1 ? 'Somebody has' : `${cache.finds} players have`} found this cache, so it stays buried for good`);
  // Nobody found it, so nothing of it is kept: it comes off the island and off its hider's shelf, and its post is removed.
  await Promise.all([store.zRem(`caches:${cache.sid}`, [cache.id]), store.zRem(`hid:${user}`, [cache.id]), store.hSet(`cache:${cache.id}`, { gone: '1' })]);
  // The player gets today's burial back, if they had used it: a cache dug up is a cache to bury again.
  const day = dayOf(now);
  const [hid, back] = await Promise.all([store.get(`hid:${day}:${user}`), store.get(`unhid:${day}:${user}`)]);
  const again = num(hid) > 0 && num(back) < REBURIES_PER_DAY;
  if (again) await Promise.all([store.incrBy(`hid:${day}:${user}`, -1), store.incrBy(`unhid:${day}:${user}`, 1)]);
  // An island with nothing left on it is not offered to visitors.
  if ((await store.zCard(`caches:${cache.sid}`)) === 0) await store.zRem('isles', [cache.sid]);
  // What the island remembered only for this cache's riddle is let go.
  const stored = await store.hGetAll(`site:${cache.sid}`);
  if (stored.marks !== undefined) {
    const marks = readMarks(stored.marks);
    const left = await siteCaches(store, cache.sid);
    const kept = marks.filter((l) => l.until === undefined || left.some((c) => stoodAt(l, c.at)));
    if (kept.length < marks.length) await store.hSet(`site:${cache.sid}`, { marks: JSON.stringify(kept) });
  }
  return { ok: true, cache: { ...cache, gone: true }, again };
};

/** How many Founder titles are still to be had. */
export const foundersLeft = async (store: Store): Promise<number> => Math.max(0, FOUNDERS - num(await store.get('founders')));

// ---- building on your own island ----

/*
 * A player's island is theirs to build on: they put things on it, move them and take
 * them away, the ones it came with too, whenever they like and for as long as they like.
 *
 * A riddle can lean on anything that stood when its cache was buried. So the island
 * remembers: a thing that is moved or taken away is kept as it stood (`until` is when it
 * went), for as long as a cache buried while it stood is still there. A visitor hunting
 * a riddle is shown the island as it was when that riddle was written (the client puts
 * that together from `past`). So no change can break an old riddle, and nothing put
 * there later can be mistaken for what an old riddle means.
 *
 * What a player may place is what they know: the kinds in their field guide, and the
 * kinds their island came with. A bridge is part of the river it crosses and stays.
 *
 * A thing can be turned to face the other way and can have a few words written on it (a
 * sign, a name, a clue), which anyone who taps it can read. Both are changes like a move:
 * a riddle written before goes on showing the thing as it was. A cache can be buried under
 * a thing as well as in open ground.
 */

/** The kinds of thing a player may put on their island. */
export const piecesOf = async (store: Store, user: string): Promise<LandmarkKind[]> => {
  const sid = await homeOf(store, user);
  const [guide, stored] = await Promise.all([store.hGetAll(`guide:${user}`), sid ? store.hGetAll(`site:${sid}`) : Promise.resolve({ seed: undefined })]);
  const grown = stored.seed === undefined ? [] : siteOf(num(stored.seed)).landmarks.map((l) => l.kind);
  return LANDMARK_KINDS.filter((k) => k !== 'bridge' && (k in guide || grown.includes(k)));
};

/** True if this thing fits here: all of it on the island's land, and none of it where another thing stands. */
const fits = (tiles: string, others: readonly Landmark[], mark: Landmark): boolean => {
  const taken = standing(others);
  return spanOf(mark.kind).on.every(([dx, dy]) => {
    const x = xOf(mark.cell) + dx;
    const y = yOf(mark.cell) + dy;
    return inGrid(x, y) && isLand(tiles, cellAt(x, y)) && !taken.has(cellAt(x, y));
  });
};

/** One change to what stands on the player's own island: `place` a thing, `move` one, or `remove` one. */
export const build = async (store: Store, user: string, raw: unknown, now: number): Promise<Result<{ sid: string }>> => {
  const sid = await homeOf(store, user);
  if (!sid) return fail('Settle an island of your own first');
  const ask = (key: string): unknown => (typeof raw === 'object' && raw !== null ? Reflect.get(raw, key) : undefined);
  const op = ask('op');
  const [meta, caches] = await Promise.all([openSite(store, sid, 0, now), siteCaches(store, sid)]);
  const marks = [...meta.site.landmarks];
  const past = [...meta.past];
  const at = (cell: unknown) => marks.findIndex((l) => isCell(cell) && footprint(l).includes(cell));
  const bridge = 'A bridge is part of the river it crosses. It stays where it is';
  /** Keeps a thing as it stood, if a riddle was written while it stood there. False if the island can remember no more. */
  const remember = (old: Landmark): boolean => {
    if (!caches.some((c) => stoodAt(old, c.at))) return true;
    if (past.length >= PAST_KEPT) return false;
    past.push({ ...old, until: now });
    return true;
  };
  const crowded = `Your island remembers ${PAST_KEPT} things as they once stood, for the riddles written then, and can hold no more. This one stays`;

  if (op === 'place') {
    const cell = ask('cell');
    const kind = ask('kind');
    if (!isCell(cell) || !isKind(kind)) return fail('Pick a spot and a thing to put there');
    if (!(await piecesOf(store, user)).includes(kind)) return fail('You can place the kinds of thing in your field guide, and the kinds your island came with');
    if (marks.length >= MAX_THINGS) return fail(`An island has room for ${MAX_THINGS} things. Take one away first`);
    const mark: Landmark = { cell, kind, at: now };
    if (ask('west') === true) mark.west = true;
    if (ask('hidden') === true) mark.hidden = true;
    const words = checkWords(ask('says'));
    if (!words.ok) return fail(words.error);
    if (words.words) mark.says = words.words;
    if (mark.says && ask('sealed') === true) mark.sealed = true;
    if (!fits(meta.site.tiles, marks, mark)) return fail('It doesn’t fit there. It needs free land under all of it');
    marks.push(mark);
  } else if (op === 'move') {
    const i = at(ask('from'));
    const to = ask('to');
    const old = marks[i];
    if (!old || !isCell(to)) return fail('Pick a thing, then where it should go');
    if (old.kind === 'bridge') return fail(bridge);
    const moved: Landmark = { ...old, cell: to, at: now };
    if (!fits(meta.site.tiles, marks.filter((_, j) => j !== i), moved)) return fail('It doesn’t fit there. It needs free land under all of it');
    if (!remember(old)) return fail(crowded);
    marks[i] = moved;
  } else if (op === 'remove') {
    const i = at(ask('cell'));
    const old = marks[i];
    if (!old) return fail('Nothing stands there');
    if (old.kind === 'bridge') return fail(bridge);
    if (!remember(old)) return fail(crowded);
    marks.splice(i, 1);
  } else if (op === 'turn' || op === 'write' || op === 'tuck') {
    // Turned to face the other way, given a few words (or none), or left off the old chart (or put back on it): the
    // thing as it was is kept for the riddles that saw it.
    const i = at(ask('cell'));
    const old = marks[i];
    if (!old) return fail('Nothing stands there');
    if (old.kind === 'bridge') return fail(bridge);
    const next: Landmark = { ...old, at: now };
    if (op === 'turn') {
      if (old.west) delete next.west;
      else next.west = true;
    } else if (op === 'tuck') {
      if (old.hidden) delete next.hidden;
      else next.hidden = true;
    } else {
      const words = checkWords(ask('says'));
      if (!words.ok) return fail(words.error);
      if (words.words) next.says = words.words;
      else delete next.says;
      if (next.says && ask('sealed') === true) next.sealed = true;
      else delete next.sealed;
    }
    if (!remember(old)) return fail(crowded);
    marks[i] = next;
  } else return fail('Place a thing, move one, turn one, write on one, hide one or take one away');

  // Only what a cache still buried saw is remembered.
  const kept = past.filter((p) => caches.some((c) => stoodAt(p, c.at)));
  await store.hSet(`site:${sid}`, { marks: JSON.stringify([...marks, ...kept]) });
  return { ok: true, sid };
};

/** Records the post made for a player-hidden cache. */
export const attachPost = async (store: Store, cid: string, postId: string, url: string): Promise<void> => {
  await store.hSet(`cache:${cid}`, { postId, url });
};

export const cacheInfoFor = async (store: Store, cid: string, user: string | null): Promise<CacheInfo | null> => {
  const c = await getCache(store, cid);
  if (!c) return null;
  if (!user) return infoOf(c, null, false);
  const [at, starred] = await Promise.all([store.zScore(`log:${cid}`, user), store.hGetAll(`starred:${c.sid}:${user}`)]);
  return infoOf(c, user, at !== undefined, cid in starred);
};

// ---- logbook and ranks ----

/** How many lines of a logbook are shown: the first to find it. */
const LOGBOOK_SHOWN = 50;

/** A cache's logbook: who found it, in order, with the title they wear and the line they signed with. */
export const logbook = async (store: Store, cid: string, user: string | null, now: number): Promise<{ cache: CacheInfo; entries: Omit<LogEntry, 'avatar'>[] } | null> => {
  const cache = await cacheInfoFor(store, cid, user);
  if (!cache) return null;
  const [rows, notes] = await Promise.all([store.zRange(`log:${cid}`, 0, LOGBOOK_SHOWN - 1), store.hGetAll(`notes:${cid}`)]);
  const day = dayOf(now);
  const listed = rows.map((r, i) => ({ ...r, place: i + 1 }));
  // A logbook has no last line, so a popular one is longer than what is shown. The reader's own line is always there.
  if (user && !rows.some((r) => r.member === user)) {
    const [at, rank] = await Promise.all([store.zScore(`log:${cid}`, user), store.zRank(`log:${cid}`, user)]);
    if (at !== undefined && rank !== undefined) listed.push({ member: user, score: at, place: rank + 1 });
  }
  const entries = await Promise.all(
    listed.map(async (r) => ({
      username: r.member,
      at: r.score,
      place: r.place,
      first: r.place === 1,
      title: titleIn(await store.hGetAll(`u:${r.member}`), day),
      note: notes[r.member] ?? null,
    }))
  );
  return { cache, entries };
};

/**
 * Signs a cache's logbook: one line from a player who found it. Signing again replaces
 * their line. The cache keeps the newest line, for its hider's shelf.
 */
export const sign = async (store: Store, cid: string, user: string, note: string, now: number): Promise<Result<{ badges: string[] }>> => {
  const cache = await getCache(store, cid);
  if (!cache) return fail('No such cache', 404);
  if ((await store.zScore(`log:${cid}`, user)) === undefined) return fail('Find the cache first. Then its logbook is yours to sign');
  const before = await store.hGetAll(`notes:${cid}`);
  await Promise.all([store.hSet(`notes:${cid}`, { [user]: note }), store.hSet(`cache:${cid}`, { note, noteBy: user })]);
  if (before[user] === undefined) await store.hIncrBy(`u:${user}`, 'signed', 1);
  return { ok: true, badges: await untold(store, user, dayOf(now)) };
};

/** The line a player signed a logbook with, and their place in it (1 for the first finder). */
export const signature = async (store: Store, cid: string, user: string): Promise<{ note: string; place: number } | null> => {
  const [notes, rank] = await Promise.all([store.hGetAll(`notes:${cid}`), store.zRank(`log:${cid}`, user)]);
  const note = notes[user];
  return note === undefined || rank === undefined ? null : { note, place: rank + 1 };
};

/** Chooses the title to wear: a ladder the player has a rung on, a feat they hold, or '' to let the game pick. */
export const wear = async (store: Store, user: string, choice: unknown, now: number): Promise<Result<{ choice: string }>> => {
  if (typeof choice !== 'string') return fail('Pick a title');
  const h = await store.hGetAll(`u:${user}`);
  const mine = wearable(statsOf(h, dayOf(now)), featsOf(h));
  if (choice !== '' && !mine.some((t) => (t.kind === 'feat' ? t.id : t.kind) === choice)) return fail('You haven’t earned that title yet');
  await store.hSet(`u:${user}`, { wear: choice });
  return { ok: true, choice };
};

// ---- stars: what finders think of a riddle ----

/*
 * A player has one star a day. They can give it to a riddle a player wrote, once they
 * have solved it. A star is worth a royalty to whoever wrote the riddle, and the riddle
 * given the most stars in a day is crowned riddle of the day.
 *
 * Stars follow the rule royalties do: a player's star reaches the same hider once a
 * week. So a few accounts can't pour stars on one name, any more than finds.
 */

export type StarOutcome = Result<{ cache: StoredCache; badges: string[] }>;

export const star = async (store: Store, cid: string, user: string, now: number): Promise<StarOutcome> => {
  const cache = await getCache(store, cid);
  if (!cache) return fail('No such cache', 404);
  if (!cache.by || cache.by === NOBODY) return fail('Stars are for riddles written by players');
  if (cache.by === user) return fail('You can’t give a star to your own riddle');
  if ((await store.zScore(`log:${cid}`, user)) === undefined) return fail('Find the cache first. Then its riddle is yours to judge');
  const day = dayOf(now);
  const week = weekOf(now);
  const [mine, sent] = await Promise.all([store.hGetAll(`starred:${cache.sid}:${user}`), store.hGetAll(`starto:${week}:${user}`)]);
  if (mine[cid] !== undefined) return fail('You already gave this riddle a star');
  if (sent[cache.by] !== undefined) return fail(`You gave one of u/${cache.by}’s riddles a star this week. A star goes to the same player once a week`);
  // One a day: the first request to claim today's star gets to give it.
  if (!(await store.claim(`star:${day}:${user}`, cid))) return fail('You have given today’s star. You get another tomorrow');
  const [stars] = await Promise.all([
    store.hIncrBy(`cache:${cid}`, 'stars', 1),
    store.hSet(`starred:${cache.sid}:${user}`, { [cid]: String(now) }),
    store.hSet(`starto:${week}:${user}`, { [cache.by]: cid }),
    store.zIncrBy(`stars:d:${day}`, cid, -1),
    store.hIncrBy(`u:${cache.by}`, 'stars', 1),
    // A star is worth a royalty to whoever wrote the riddle. They hear of it when they next look.
    store.hIncrBy(`u:${cache.by}`, 'royalties', 1),
    store.hIncrBy(`u:${cache.by}`, 'newsRoyal', 1),
    store.hIncrBy(`u:${cache.by}`, 'newsStars', 1),
    store.zIncrBy('lb:hide', cache.by, -1),
  ]);
  return { ok: true, cache: { ...cache, stars }, badges: await untold(store, user, day) };
};

/**
 * Crowns a day's riddle of the day: the riddle given the most stars that day. Among
 * equals, the one more players have found, then the older one. It is done once for each
 * day, by whoever asks first after the day is over. Returns the cache if this call did
 * the crowning.
 */
export const crown = async (store: Store, day: string, now: number): Promise<StoredCache | null> => {
  if (dayOf(now) <= day) return null;
  if ((await store.get(`crowned:${day}`)) !== undefined || !(await store.claim(`crowned:${day}`, String(now)))) return null;
  const top = await store.zRange(`stars:d:${day}`, 0, 9);
  const most = top[0]?.score;
  if (most === undefined) return null;
  const level = await Promise.all(top.filter((r) => r.score === most).map((r) => getCache(store, r.member)));
  const best = level.filter((c): c is StoredCache => c !== null && c.by !== '' && c.by !== NOBODY).sort((a, b) => b.finds - a.finds || a.no - b.no)[0];
  if (!best) return null;
  await Promise.all([store.hSet(`cache:${best.id}`, { laurel: day }), store.set(`laurel:${day}`, best.id), store.set('laurel', best.id), achieve(store, best.by, ['laureate'])]);
  return { ...best, laurel: day };
};

/** How many days of stars the riddles board counts. */
const STAR_DAYS = 7;
const RIDDLE_ROWS = 20;

/**
 * The riddles finders liked best: the most stars over the last week, and the latest
 * riddle of the day. A riddle is public from the moment it is posted, so this gives
 * nothing away.
 */
export const praised = async (store: Store, user: string | null, now: number): Promise<{ rows: RiddleRow[]; laurel: RiddleRow | null }> => {
  const totals = new Map<string, number>();
  for (let back = 0; back < STAR_DAYS; back++) {
    for (const r of await store.zRange(`stars:d:${dayOf(now - back * DAY_MS)}`, 0, 49)) totals.set(r.member, (totals.get(r.member) ?? 0) - r.score);
  }
  const names = new Map<string, string>();
  const rowOf = async (cid: string, stars: number | null): Promise<RiddleRow | null> => {
    const c = await getCache(store, cid);
    // A riddle whose writer had their data deleted stays on its island, but not on a board of writers.
    if (!c || c.by === NOBODY) return null;
    let island = names.get(c.sid);
    if (island === undefined) {
      const site = await store.hGetAll(`site:${c.sid}`);
      names.set(c.sid, (island = site.seed === undefined ? '' : siteOf(num(site.seed)).name));
    }
    const [found, given] = user ? await Promise.all([store.zScore(`log:${cid}`, user), store.hGetAll(`starred:${c.sid}:${user}`)]) : [undefined, {}];
    return { cache: infoOf(c, user, found !== undefined, cid in given), island, stars: stars ?? c.stars };
  };
  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, RIDDLE_ROWS);
  const rows = (await Promise.all(ranked.map(([cid, stars]) => rowOf(cid, stars)))).filter((r): r is RiddleRow => r !== null);
  const latest = await store.get('laurel');
  return { rows, laurel: latest ? await rowOf(latest, null) : null };
};

// ---- a player's page: their record, and the caches they hid ----

/** How many of a player's caches their shelf shows, newest first. */
const SHELF = 30;

const keptBy = async (store: Store, owner: string, viewer: string | null): Promise<Kept[]> => {
  const count = await store.zCard(`hid:${owner}`);
  const rows = count > 0 ? await store.zRange(`hid:${owner}`, Math.max(0, count - SHELF), count - 1) : [];
  const places = new Map<string, { island: string; number: number }>();
  const out: Kept[] = [];
  for (const { member } of rows.reverse()) {
    const c = await getCache(store, member);
    if (!c || c.by !== owner) continue;
    let place = places.get(c.sid);
    if (!place) {
      const site = await store.hGetAll(`site:${c.sid}`);
      place = { island: site.seed === undefined ? '' : siteOf(num(site.seed)).name, number: num(site.number) };
      places.set(c.sid, place);
    }
    const found = viewer !== null && (await store.zScore(`log:${member}`, viewer)) !== undefined;
    const starred = viewer !== null && member in (await store.hGetAll(`starred:${c.sid}:${viewer}`));
    out.push({ cache: infoOf(c, viewer, found, starred), island: place.island, number: place.number, latest: c.note && c.noteBy ? { by: c.noteBy, note: c.note } : null });
  }
  return out;
};

/** How many islands back, and how many riddles, a player's list of solved riddles goes. */
const SOLVED_SITES = 60;
const SOLVED_SHOWN = 60;

/** The riddles a player has solved, latest first: each cache they found, with the island it is on. */
export const solved = async (store: Store, user: string): Promise<Kept[]> => {
  const count = await store.zCard(`sites:${user}`);
  const sites = count > 0 ? await store.zRange(`sites:${user}`, Math.max(0, count - SOLVED_SITES), count - 1) : [];
  const finds: { cid: string; sid: string; at: number }[] = [];
  await Promise.all(
    sites.map(async ({ member: sid }) => {
      for (const [cid, at] of Object.entries(await store.hGetAll(`found:${sid}:${user}`))) finds.push({ cid, sid, at: num(at) });
    })
  );
  finds.sort((a, b) => b.at - a.at);
  const places = new Map<string, { island: string; number: number }>();
  const out: Kept[] = [];
  for (const { cid, sid } of finds.slice(0, SOLVED_SHOWN)) {
    const c = await getCache(store, cid);
    if (!c) continue;
    let place = places.get(sid);
    if (!place) {
      const site = await store.hGetAll(`site:${sid}`);
      place = { island: site.seed === undefined ? '' : siteOf(num(site.seed)).name, number: num(site.number) };
      places.set(sid, place);
    }
    out.push({ cache: infoOf(c, user, true), island: place.island, number: place.number, latest: null });
  }
  return out;
};

/** What anyone may see of a player: their record and titles, and every cache they hid with its riddle. Null if they haven't played. */
export const playerPage = async (store: Store, owner: string, viewer: string | null, now: number): Promise<{ player: Card; caches: Kept[]; isle: { id: string; name: string } | null } | null> => {
  const h = await store.hGetAll(`u:${owner}`);
  if (Object.keys(h).length === 0) return null;
  const barred = await barredPlayers(store);
  const [rank, hideRank, caches, keeps, guide, home] = await Promise.all([
    placeOn(store, 'lb:all', owner, barred),
    placeOn(store, 'lb:hide', owner, barred),
    keptBy(store, owner, viewer),
    store.hGetAll(`keeps:${owner}`),
    store.hGetAll(`guide:${owner}`),
    homeOf(store, owner),
  ]);
  const seed = home ? (await store.hGetAll(`site:${home}`)).seed : undefined;
  const isle = home && seed !== undefined ? { id: home, name: siteOf(num(seed)).name } : null;
  return { player: cardFrom(owner, h, keeps, guide, dayOf(now), rank, hideRank), caches, isle };
};

const BOARD_ROWS = 30;

/** One board: the finders' for today or for all time (by points), or the hiders' (by royalties). */
export const ranks = async (
  store: Store,
  board: Board,
  user: string | null,
  now: number
): Promise<{ rows: Omit<RankRow, 'avatar'>[]; you: Omit<RankRow, 'avatar'> | null; players: number }> => {
  const day = dayOf(now);
  const key = board === 'today' ? `lb:d:${day}` : board === 'hiders' ? 'lb:hide' : 'lb:all';
  const row = async (username: string, score: number, rank: number) => ({
    rank,
    username,
    points: Math.max(0, -score),
    title: titleIn(await store.hGetAll(`u:${username}`), day),
  });
  // Players a moderator took off the boards are still in the sorted set. They are left out here.
  const barred = await barredPlayers(store);
  const [top, onBoard, theirs] = await Promise.all([
    store.zRange(key, 0, BOARD_ROWS - 1 + barred.length),
    store.zCard(key),
    Promise.all(barred.map((b) => store.zScore(key, b))),
  ]);
  const shown = top.filter((r) => !barred.includes(r.member)).slice(0, BOARD_ROWS);
  const rows = await Promise.all(shown.map((r, i) => row(r.member, r.score, i + 1)));
  let you: Omit<RankRow, 'avatar'> | null = null;
  if (user) {
    const [place, score] = await Promise.all([placeOn(store, key, user, barred), store.zScore(key, user)]);
    if (place !== null && score !== undefined) you = await row(user, score, place);
  }
  return { rows, you, players: onBoard - theirs.filter((s) => s !== undefined).length };
};

// ---- forgetting a player ----

/**
 * Takes one player's line out of one logbook. They stay in it as a finder. Used when a moderator removes what a
 * player wrote, when a player's data is deleted, and when the player deletes the comment they posted the line as.
 */
export const unsign = async (store: Store, cid: string, user: string): Promise<void> => {
  await store.hDel(`notes:${cid}`, [user]);
  if ((await getCache(store, cid))?.noteBy === user) await store.hDel(`cache:${cid}`, ['note', 'noteBy']);
};

/** Mods: remove what one player wrote here: the lines they signed logbooks with. (Their riddles are posts, and are removed on Reddit.) */
export const scrub = async (store: Store, user: string): Promise<void> => {
  const sites = await store.zRange(`sites:${user}`, 0, -1);
  for (const { member: sid } of sites) {
    for (const cid of Object.keys(await store.hGetAll(`found:${sid}:${user}`))) await unsign(store, cid, user);
  }
  // And whatever they wrote on the things of their own island, now or before.
  const home = await homeOf(store, user);
  const stored = home ? await store.hGetAll(`site:${home}`) : null;
  if (home && stored?.marks !== undefined) {
    const marks = readMarks(stored.marks).map((l) => {
      const { says: _says, sealed: _sealed, ...bare } = l;
      return bare;
    });
    await store.hSet(`site:${home}`, { marks: JSON.stringify(marks) });
  }
};

/**
 * A player's cache whose post was deleted or removed on Reddit: its riddle was the post's title, so the riddle
 * goes too, and the cache comes off its island. Whoever found it keeps the find.
 */
export const withdraw = async (store: Store, cid: string): Promise<void> => {
  const cache = await getCache(store, cid);
  if (!cache || cache.by === '') return;
  await Promise.all([store.zRem(`caches:${cache.sid}`, [cid]), store.hSet(`cache:${cid}`, { gone: '1', riddle: 'This riddle was removed.' })]);
  if ((await store.zCard(`caches:${cache.sid}`)) === 0) await store.zRem('isles', [cache.sid]);
};

/**
 * Removes what is stored about one player. Their name comes off logbooks and boards.
 * Caches they hid lose their name and are dug up, and their island with them. Whoever
 * found one keeps the find.
 * `days` are the day ids to clear daily counters for.
 */
export const forget = async (store: Store, user: string, days: string[]): Promise<void> => {
  const weeks = [...new Set(days.map((day) => weekOf(Date.parse(day))))];
  const sites = await store.zRange(`sites:${user}`, 0, -1);
  for (const { member: sid } of sites) {
    const found = await store.hGetAll(`found:${sid}:${user}`);
    for (const cid of Object.keys(found)) {
      await unsign(store, cid, user);
      await store.zRem(`log:${cid}`, [user]);
      // Their name also comes off the caches they were first to find.
      if ((await getCache(store, cid))?.first === user) await store.hSet(`cache:${cid}`, { first: NOBODY });
    }
    await store.zRem(`diggers:${sid}`, [user]);
    // The squares they charted first go back to being nobody's, and their name comes off the island.
    const theirs = Object.entries(await store.hGetAll(`chart:${sid}`)).filter(([, by]) => by === user).map(([c]) => c);
    if (theirs.length > 0) await store.hDel(`chart:${sid}`, theirs);
    await store.zRem(`charters:${sid}`, [user]);
    await store.del(`dug:${sid}:${user}`, `found:${sid}:${user}`, `tried:${sid}:${user}`, `starred:${sid}:${user}`, `own:${sid}:${user}`);
  }
  // Their island is taken off the sea: nobody is offered it any more, and the caches on it are dug up.
  const home = await homeOf(store, user);
  if (home) {
    for (const { member: cid } of await store.zRange(`caches:${home}`, 0, -1)) await store.hSet(`cache:${cid}`, { gone: '1' });
    await store.del(`caches:${home}`);
    await store.zRem('isles', [home]);
    await store.hSet(`site:${home}`, { owner: NOBODY });
  }
  const hidden = await store.zRange(`hid:${user}`, 0, -1);
  for (const { member: cid } of hidden) {
    await store.hSet(`cache:${cid}`, { by: NOBODY });
    // And off the weekly record of each player who found one of their caches.
    const finders = await store.zRange(`log:${cid}`, 0, -1);
    for (const { member: finder } of finders) for (const week of weeks) await store.hDel(`met:${week}:${finder}`, [user]);
  }
  for (const day of days) {
    // (`digs:` is the count of a day's digs from before they belonged to islands.)
    await store.del(`spare:${day}:${user}`, `digs:${day}:${user}`, `visits:${day}:${user}`, `hid:${day}:${user}`, `scored:${day}:${user}`, `star:${day}:${user}`);
    await store.zRem(`lb:d:${day}`, [user]);
  }
  for (const week of weeks) await store.del(`met:${week}:${user}`, `starto:${week}:${user}`);
  await store.zRem('lb:all', [user]);
  await store.zRem('lb:hide', [user]);
  // With their scores gone there is nothing left to keep off the boards, and their name is not kept either.
  await store.zRem('barred', [user]);
  await store.del(`u:${user}`, `sites:${user}`, `behind:${user}`, `hid:${user}`, `keeps:${user}`, `guide:${user}`, `home:${user}`, `offer:${user}`);
};
