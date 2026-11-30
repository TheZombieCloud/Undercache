/*
 * Local demo backend for recordings and screenshots. Patches window.fetch so the real
 * client talks to the real game engine (src/shared/engine.ts) running in memory instead
 * of on Devvit. The other players and their caches are made up.
 *
 *   ?s=fresh     a first visit: all fog
 *   ?s=mid       three digs in, nothing found yet
 *   ?s=done      the island's three digs used, one cache found
 *   ?s=back      the post of yesterday's island, a day later: its three digs are used, two caches found, and a spare dig works there now
 *   ?s=hunt     on another player's island, having looked for their cache in two wrong places
 *   ?s=cache     opened from a player's cache post: their island
 *   ?s=past      the post of an old cache on an island its owner has rearranged since: the island as it was
 *   ?s=pastnow   the post of her newest cache on the same island: the island as it is
 *   ?s=royalty   someone found your cache since you last looked
 *   ?s=home      your own island a week in: three caches, and where visitors dug in vain
 *   ?s=world     like done, with digs on earlier islands too (for the world map)
 *   ?s=vet       a week in: titles to wear, and two caches of your own on the shelf
 *   ?s=legend    a season in: the top of two ladders, to see what gold looks like
 *   ?day=N       a different island (default 0)
 */
import type { View } from '../src/shared/api';
import { atlas, attachPost, build, unbury, cacheInfoFor, crown, dig, foundersLeft, getCache, hide, homeInfo, homeOf, isleExists, logbook, look, meFor, offer, openSite, picks, playerPage, praised, ranks, settle, solved, sign, star, untouched, wear } from '../src/shared/engine';
import type { Seen } from '../src/shared/engine';
import { memoryStore } from '../src/shared/memory';
import { BANK } from '../src/shared/bank';
import { KEEPSAKES } from '../src/shared/keepsakes';
import { checkNote, checkRiddle } from '../src/shared/rules';
import { CELLS, H, LANDMARK_KINDS, THINGS, W, cellAt, footprint, inGrid, rng, standing, steps, xOf, yOf } from '../src/shared/site';
import type { Landmark, Site } from '../src/shared/site';

// The same on every load, so every still and the video show the same caches.
Math.random = rng(20261123);

const LATENCY_MS = 220;
const NUMBER = 12;
const q = new URLSearchParams(location.search);
const scenario = q.get('s') ?? 'fresh';
const YOU = 'you';
const SUB = 'undercache';

const DAY_MS = 86_400_000;
const dayId = new Date(Date.UTC(2026, 10, 23) + Number(q.get('day') ?? 0) * DAY_MS).toISOString().slice(0, 10);
/** The archipelago so far: island 1 was charted eleven days ago, island 12 today. */
const islands = Array.from({ length: NUMBER }, (_, i) => ({ id: new Date(Date.parse(dayId) - (NUMBER - 1 - i) * DAY_MS).toISOString().slice(0, 10), number: i + 1 }));
/** A day's number in the archipelago. A player's own island has none. */
const numberOf = (sid: string) => islands.find((i) => i.id === sid)?.number ?? 0;
const t0 = Date.now();
/** Game time: mid-morning on the demo day, moving at real speed. */
const now = () => Date.parse(dayId) + 9.6 * 3_600_000 + (Date.now() - t0);

const store = memoryStore();
let focus: string | null = null;
let following = false;
/** The island this post shows: today's, unless the scenario is a player's cache post or the player's own island. */
let postSite = dayId;
/** The island a request is about: the post's own, one the player sailed to, or (`home`) their own. */
const siteFor = async (wanted: unknown): Promise<string> => {
  if (wanted === 'home') return (await homeOf(store, YOU)) ?? postSite;
  if (typeof wanted === 'string' && (islands.some((i) => i.id === wanted) || (await isleExists(store, wanted)))) return wanted;
  return postSite;
};

const CROWD = ['moss_wrangler', 'tidepool_tess', 'cliffhanger42', 'saltmarsh_sam', 'okra_okay', 'puddle_duck', 'lantern_lou', 'fennel_fox'];

/** The crowd's earlier days: numbers added to their records, the feats they hold, and the title each chose to wear. */
const PAST: Record<string, { record: Record<string, number>; feats?: string; wear?: string; keeps?: string[] }> = {
  moss_wrangler: { record: { points: 55, finds: 12, firsts: 1, hides: 6, royalties: 17, stars: 4, best: 4 }, keeps: ['shell', 'coin', 'key', 'acorn', 'pipe', 'lantern'] },
  // Yesterday's riddle of the day was hers, and she wears it.
  tidepool_tess: { record: { finds: 9, royalties: 17, stars: 6, best: 6, signed: 4 }, feats: 'dig,laureate', wear: 'laureate', keeps: ['feather', 'candle', 'tooth', 'bell', 'map'] },
  cliffhanger42: {
    record: { points: 95, finds: 33, firsts: 6, hides: 2, best: 8, sweeps: 3 },
    wear: 'firsts',
    keeps: ['shell', 'feather', 'coin', 'hook', 'candle', 'key', 'acorn', 'tooth', 'starfish', 'pipe', 'bottle', 'compass', 'lantern', 'ruby'],
  },
  saltmarsh_sam: { record: { finds: 10, hides: 2, royalties: 4, best: 9 }, wear: 'streak', keeps: ['shell', 'hook', 'key', 'horseshoe', 'bell', 'die', 'ring'] },
  okra_okay: { record: { points: 20, finds: 2, best: 2 }, keeps: ['acorn'] },
  puddle_duck: { record: { finds: 21, firsts: 1, sweeps: 6, best: 5 }, wear: 'sweeps', keeps: ['shell', 'feather', 'coin', 'candle', 'starfish', 'horseshoe', 'bottle', 'hourglass', 'spyglass'] },
  // The one who has been everywhere: every keepsake there is.
  lantern_lou: { record: { points: 180, finds: 61, firsts: 16, hides: 4, best: 12, sweeps: 9 }, feats: 'dig,oneshot,cold', wear: 'keeps', keeps: KEEPSAKES.map((k) => k.id) },
  fennel_fox: {
    record: { points: 70, finds: 14, firsts: 3, hides: 5, royalties: 9, best: 3 },
    feats: 'dig,oneshot,hattrick',
    wear: 'hattrick',
    keeps: ['shell', 'coin', 'hook', 'tooth', 'pipe', 'compass', 'map', 'crown'],
  },
};
/** Two more names, for a logbook with all ten lines filled. */
const EXTRA = ['reef_runner', 'gull_gary'];

type Truth = { id: string; no: number; cell: number; by: string };
const truth: Truth[] = [];

/** A free land cell a few steps from one of these landmarks, and a riddle that leads there. */
const spotNear = (site: Site, marks: Landmark[], taken: Set<number>, words: (name: string, way: string) => string, turn = 0): { cell: number; riddle: string } | null => {
  const ways = [
    { dx: -3, dy: 0, text: 'three steps toward the sunset' },
    { dx: 0, dy: 3, text: 'three steps toward the midday sun' },
    { dx: 2, dy: 1, text: 'two steps toward the sunrise, then one toward the midday sun' },
    { dx: 3, dy: 0, text: 'three steps toward the sunrise' },
    { dx: -1, dy: -2, text: 'two steps with the midday sun at your back, then one toward the sunset' },
  ];
  // Each riddle starts from a different way, so the crowd's riddles don't all read alike.
  const options = [...ways.slice(turn % ways.length), ...ways.slice(0, turn % ways.length)];
  for (const mark of marks) {
    for (const o of options) {
      const x = xOf(mark.cell) + o.dx;
      const y = yOf(mark.cell) + o.dy;
      if (!inGrid(x, y)) continue;
      const cell = cellAt(x, y);
      if (site.tiles[cell] === '~' || taken.has(cell)) continue;
      return { cell, riddle: words(THINGS[mark.kind].name.toLowerCase(), o.text) };
    }
  }
  return null;
};

/** A player's own island: settled the first time it is asked for, on the first of the three they were offered. */
const homes = new Map<string, { sid: string; site: Site }>();
const homeFor = async (user: string, at: number) => {
  const known = homes.get(user);
  if (known) return known;
  await offer(store, user);
  const out = await settle(store, user, 0, at);
  if (!out.ok) throw new Error(out.error);
  const home = { sid: out.sid, site: (await openSite(store, out.sid, 0, at)).site };
  homes.set(user, home);
  return home;
};

/** Every square of an island with something standing on it or a cache buried in it now. */
const takenOn = async (home: { sid: string; site: Site }): Promise<Set<number>> => {
  const taken = new Set<number>(standing(home.site.landmarks));
  for (const { member } of await store.zRange(`caches:${home.sid}`, 0, -1)) {
    const c = await getCache(store, member);
    if (c) taken.add(c.cell);
  }
  return taken;
};

let posts = 0;
/**
 * A cache somebody buried on their own island `back` days ago. `finders` found it since,
 * in order (the first `wrong` of them after digging a square or two off), `lost` looked
 * for it and never found it, `notes` are the lines some signed its logbook with, and
 * `stars` the finders who gave its riddle their star that day.
 */
const older = async (owner: string, back: number, riddle: string, by: { finders?: string[]; notes?: [string, string][]; stars?: string[]; wrong?: number; lost?: string[] }) => {
  const then = Date.parse(dayId) - back * DAY_MS + 10 * 3_600_000;
  const home = await homeFor(owner, then);
  const taken = await takenOn(home);
  const land = Array.from({ length: CELLS }, (_, c) => c).filter((c) => home.site.tiles[c] !== '~' && !taken.has(c));
  const spot = land[(back * 53 + 17) % land.length];
  if (spot === undefined) return null;
  const out = await hide(store, owner, spot, riddle, then);
  if (!out.ok) return null;
  posts++;
  await attachPost(store, out.cache.id, `t3_demoold${posts}`, `https://www.reddit.com/r/${SUB}/comments/demoold${posts}`);
  const off = land.filter((c) => steps(c, spot) >= 1 && steps(c, spot) <= 3);
  const astray = (i: number) => off[(i * 7 + 3) % Math.max(1, off.length)];
  const finders = by.finders ?? [];
  for (let f = 0; f < finders.length; f++) {
    const at = then + (f + 1) * 3_600_000;
    const miss = astray(f);
    if (f < (by.wrong ?? 0) && miss !== undefined) await dig(store, home.sid, 0, finders[f]!, miss, out.cache.id, at - 60_000);
    await dig(store, home.sid, 0, finders[f]!, spot, out.cache.id, at);
  }
  for (const [i, user] of (by.lost ?? []).entries()) {
    const miss = astray(i + 5);
    if (miss !== undefined) await dig(store, home.sid, 0, user, miss, out.cache.id, then + 12 * 3_600_000);
  }
  for (const [user, note] of by.notes ?? []) await sign(store, out.cache.id, user, note, then + 12 * 3_600_000);
  for (const user of by.stars ?? []) await star(store, out.cache.id, user, then + 13 * 3_600_000);
  return out.cache;
};

/** The caches the crowd buried today, each on its hider's own island. */
type Theirs = { id: string; no: number; cell: number; by: string; sid: string };

const setUp = async () => {
  const { site } = await openSite(store, dayId, NUMBER, now());
  const refresh = async () => {
    truth.length = 0;
    for (const { member } of await store.zRange(`caches:${dayId}`, 0, -1)) {
      const c = await getCache(store, member);
      if (c) truth.push({ id: c.id, no: c.no, cell: c.cell, by: c.by });
    }
  };
  await refresh();
  // For the demo, the first of today's three holds a spyglass and the hardest holds a crown,
  // so the stills show a find worth showing and the rare markers have something to mark.
  const [easy, , hardest] = truth;
  if (easy) await store.hSet(`cache:${easy.id}`, { holds: 'spyglass' });
  if (hardest) {
    await store.hSet(`cache:${hardest.id}`, { holds: 'crown' });
    await store.hSet(`site:${dayId}`, { rare: hardest.id });
  }
  const taken = new Set<number>([...truth.map((t) => t.cell), ...standing(site.landmarks)]);

  // One of the crowd has been burying caches on her island all week. It holds three: when she buries a
  // fourth today, the oldest (ten finders, a full page) is dug up and stays on her shelf.
  const tess = CROWD[1]!;
  await older(tess, 4, 'Count the standing stones, then count them again. I am under the shadow of the tallest at noon.', {
    finders: [...CROWD.filter((c) => c !== tess), ...EXTRA, 'kelp_kate'],
    notes: [
      [CROWD[2]!, 'The noon shadow. Of course.'],
      [CROWD[6]!, 'Counted them three times.'],
      ['kelp_kate', 'Tenth to find it. What a riddle.'],
    ],
    stars: [CROWD[2]!, CROWD[6]!, 'kelp_kate'],
  });
  const tessOld = await older(tess, 3, 'Where the wreck points, walk until you can no longer hear it creak.', { finders: [CROWD[2]!, CROWD[5]!, CROWD[6]!, CROWD[7]!], notes: [[CROWD[5]!, 'Took the long way round the bay.']] });
  // Yesterday's: three found it, two of them gave it their star, and that made it the riddle of the day.
  await older(tess, 1, 'One of us keeps the time, one keeps the rain, and I keep quiet halfway between them.', {
    finders: [CROWD[6]!, CROWD[5]!, CROWD[7]!],
    notes: [[CROWD[7]!, 'Halfway. I dug at both ends first.']],
    stars: [CROWD[5]!, CROWD[7]!],
  });
  await crown(store, islands[NUMBER - 2]!.id, now());
  // Last night she rearranged her island: three things moved, two taken away, two put up. Her older riddles
  // were written on the island as it was, and whoever hunts one of them is shown it that way.
  {
    const home = await homeFor(tess, now());
    const taken = await takenOn(home);
    const land = Array.from({ length: CELLS }, (_, c) => c).filter((c) => home.site.tiles[c] !== '~' && !taken.has(c));
    const shown = home.site.landmarks.filter((l) => !l.hidden && l.kind !== 'bridge').sort((a, b) => footprint(b).length - footprint(a).length || a.cell - b.cell);
    let at = Date.parse(dayId) - 3 * 3_600_000;
    let turn = 0;
    const put = async (ask: (cell: number) => Record<string, unknown>) => {
      for (let i = 0; i < 80; i++) {
        const cell = land[(turn++ * 97 + 31) % land.length]!;
        if ((await build(store, tess, ask(cell), ++at)).ok) return;
      }
    };
    for (const l of shown.slice(0, 3)) await put((to) => ({ op: 'move', from: l.cell, to }));
    for (const l of shown.slice(3, 5)) await build(store, tess, { op: 'remove', cell: l.cell }, ++at);
    for (const l of shown.slice(5, 7)) await put((cell) => ({ op: 'place', cell, kind: l.kind }));
    homes.set(tess, { sid: home.sid, site: (await openSite(store, home.sid, 0, now())).site });
  }

  // Today three players bury a cache, each on their own island. Two can be worked out from things the
  // old chart shows, and one needs a thing that somebody has to uncover first.
  const hides: [string, boolean, (name: string, way: string) => string][] = [
    [CROWD[0]!, false, (name, way) => `Ask the ${name} for directions and it will only tell you this: ${way}.`],
    [tess, true, (name, way) => `No chart shows the ${name}. Whoever uncovers it first: from there, ${way}.`],
    [CROWD[7]!, false, (name, way) => `I counted my steps from the ${name} and lost count twice. It was ${way}.`],
  ];
  const theirs: Theirs[] = [];
  for (let i = 0; i < hides.length; i++) {
    const [user, offChart, words] = hides[i]!;
    const home = await homeFor(user, now());
    const once = (l: Landmark) => home.site.landmarks.filter((o) => o.kind === l.kind).length === 1;
    const marks = home.site.landmarks.filter((l) => (offChart ? l.hidden : !l.hidden && once(l)));
    const spot = spotNear(home.site, marks, await takenOn(home), words, i);
    if (!spot) continue;
    const out = await hide(store, user, spot.cell, spot.riddle, now());
    if (!out.ok) continue;
    await attachPost(store, out.cache.id, `t3_demo${i}`, `https://www.reddit.com/r/${SUB}/comments/demo${i}`);
    theirs.push({ id: out.cache.id, no: out.cache.no, cell: out.cache.cell, by: user, sid: home.sid });
  }
  const cacheOf = (user: string) => theirs.find((t) => t.by === user);

  // The crowd finds some of the Keeper's: the first is popular, the last untouched.
  const finds: [number, string[]][] = [
    [0, [CROWD[2]!, CROWD[3]!, CROWD[4]!, CROWD[5]!]],
    [1, [CROWD[3]!]],
  ];
  for (const [index, who] of finds) {
    const target = truth[index];
    if (!target) continue;
    for (const user of who) await dig(store, dayId, NUMBER, user, target.cell, null, now());
  }
  // And two of the players' caches, each on its hider's island. A player's cache only turns up for someone digging for it.
  const visits: [string, string[]][] = [
    [CROWD[0]!, [CROWD[2]!, CROWD[6]!]],
    [CROWD[7]!, [CROWD[3]!, CROWD[5]!]],
  ];
  for (const [hider, who] of visits) {
    const target = cacheOf(hider);
    if (!target) continue;
    for (const user of who) await dig(store, target.sid, 0, user, target.cell, target.id, now());
  }
  // Two of them thought a riddle was worth their star for the day.
  for (const [hider, user] of [[CROWD[0]!, CROWD[2]!], [CROWD[7]!, CROWD[5]!]] as const) {
    const target = cacheOf(hider);
    if (target) await star(store, target.id, user, now());
  }
  // Some of them signed the logbooks.
  const signatures: [string | undefined, string, string][] = [
    [truth[0]?.id, CROWD[2]!, 'One dig. Counted it twice first.'],
    [truth[0]?.id, CROWD[3]!, 'Thanks for the cache!'],
    [truth[0]?.id, CROWD[4]!, 'Counted from the wrong side first.'],
    [cacheOf(CROWD[0]!)?.id, CROWD[2]!, 'Clever riddle.'],
    [cacheOf(CROWD[0]!)?.id, CROWD[6]!, 'Rested there too. Nice spot.'],
  ];
  for (const [id, user, note] of signatures) if (id) await sign(store, id, user, note, now());

  // What each of them did on earlier days: it sets their titles, and puts more than today on the boards.
  for (const [user, past] of Object.entries(PAST)) {
    for (const [stat, n] of Object.entries(past.record)) await store.hIncrBy(`u:${user}`, stat, n);
    if (past.record.points) await store.zIncrBy('lb:all', user, -past.record.points);
    if (past.record.royalties) await store.zIncrBy('lb:hide', user, -past.record.royalties);
    // Their keepsakes: these, on top of whatever today's finds gave them. A few they have more than one of.
    for (const [i, id] of (past.keeps ?? []).entries()) await store.hIncrBy(`keeps:${user}`, id, i % 4 === 0 ? 2 : 1);
    const kinds = Object.keys(await store.hGetAll(`keeps:${user}`)).length;
    await store.hSet(`u:${user}`, { feats: past.feats ?? 'dig', wear: past.wear ?? '', kinds: String(kinds) });
  }

  const empty = Array.from({ length: CELLS }, (_, c) => c).filter((c) => site.tiles[c] !== '~' && truth.every((k) => k.cell !== c));
  const apart = (list: number[], gap: number) => {
    const out: number[] = [];
    for (const c of list) if (out.every((o) => steps(o, c) >= gap)) out.push(c);
    return out;
  };
  const spread = apart(empty.filter((c) => truth.every((k) => steps(k.cell, c) >= 2)), 4);

  // A week of play behind you: a record, a five-day run, and an island of your own with caches on it.
  // Ten players have found the oldest, four of them after digging a square or two off. The newest has
  // beaten everybody who tried so far.
  if (scenario === 'vet' || scenario === 'home') {
    await older(YOU, 5, 'From the door nobody locks, walk toward the sunrise until the grass gives out.', {
      finders: [...CROWD, ...EXTRA],
      wrong: 4,
      notes: [
        [CROWD[0]!, 'First in the book. The sunrise line did it.'],
        [CROWD[1]!, 'Took me three days. Worth it.'],
        [CROWD[4]!, 'My first one from a player!'],
        [CROWD[6]!, 'The grass gave out sooner than I thought.'],
        [EXTRA[0]!, 'Tenth in the book. Thanks for the cache!'],
      ],
    });
    await older(YOU, 2, 'Stand where two paths cross and face the water. I am one step behind you.', { finders: [CROWD[2]!, CROWD[5]!, CROWD[7]!], wrong: 2, notes: [[CROWD[5]!, 'Clever riddle.']] });
    if (scenario === 'home') {
      await older(YOU, 1, 'The tallest thing here throws a long shadow at dusk. I am where its tip would touch.', { lost: [CROWD[0]!, CROWD[3]!, CROWD[4]!, CROWD[6]!] });
      postSite = (await homeFor(YOU, now())).sid;
    }
    await store.hSet(`keeps:${YOU}`, { shell: '2', feather: '1', coin: '3', hook: '1', candle: '1', acorn: '1', bottle: '1', compass: '1' });
    await store.hIncrBy(`u:${YOU}`, 'points', 130);
    await store.hSet(`u:${YOU}`, { finds: '8', firsts: '2', sweeps: '1', signed: '3', kinds: '8', streak: '5', best: '5', lastDay: islands[NUMBER - 2]!.id, feats: 'dig,oneshot,full' });
    await store.zAdd('lb:all', YOU, -130);
    // A week's digging has brought a good many kinds of thing out from under the fog, and charted some ground first.
    const known = LANDMARK_KINDS.filter((_, i) => (i * 37 + 11) % 100 < 19);
    await store.hSet(`guide:${YOU}`, Object.fromEntries(known.map((k) => [k, islands[0]!.id])));
    await store.hSet(`u:${YOU}`, { seen: String(known.length), charted: '84' });
    // You have seen all of that already: no banner about it today.
    await look(store, dayId, NUMBER, YOU, now(), true);
  }

  // A season in: the top of two ladders, and the third tier on the rest.
  if (scenario === 'legend') {
    await store.hSet(`keeps:${YOU}`, Object.fromEntries(KEEPSAKES.slice(0, 14).map((k) => [k.id, '1'])));
    // A season of digging: most of the field guide, and a great deal of ground charted first.
    const known = LANDMARK_KINDS.filter((_, i) => (i * 37 + 11) % 100 < 68);
    await store.hSet(`guide:${YOU}`, Object.fromEntries(known.map((k) => [k, islands[0]!.id])));
    await store.hSet(`u:${YOU}`, { seen: String(known.length), charted: '940' });
    await store.hSet(`u:${YOU}`, {
      points: '1460',
      finds: '152',
      firsts: '17',
      hides: '9',
      royalties: '31',
      stars: '8',
      sweeps: '6',
      signed: '12',
      kinds: '14',
      streak: '31',
      best: '31',
      lastDay: islands[NUMBER - 2]!.id,
      feats: 'dig,oneshot,full,cold',
      wear: 'finds',
    });
    await store.zAdd('lb:all', YOU, -1460);
    await store.zAdd('lb:hide', YOU, -31);
    await look(store, dayId, NUMBER, YOU, now(), true);
  }

  /** The squares of the Keeper's caches on one island of the archipelago, the easy one first. */
  const keepersOn = async (island: { id: string; number: number }, at: number): Promise<number[]> => {
    await openSite(store, island.id, island.number, at);
    const buried: { cell: number; level: number }[] = [];
    for (const { member } of await store.zRange(`caches:${island.id}`, 0, -1)) {
      const c = await getCache(store, member);
      if (c && !c.by) buried.push({ cell: c.cell, level: c.level });
    }
    return buried.sort((a, b) => a.level - b.level).map((c) => c.cell);
  };

  // Earlier days: you used your three digs on each of the three islands before this one, each on its own day.
  // (For the world map, all three found the Keeper's caches on yesterday's island, which earns it your seal.
  // For the day after, two of them did: the hard one is still there, and today a spare dig works on it.)
  if (scenario === 'mid' || scenario === 'done' || scenario === 'world' || scenario === 'back') {
    for (const [back, finds] of [[3, 1], [2, 0], [1, scenario === 'world' ? 3 : scenario === 'back' ? 2 : 1]] as const) {
      const island = islands[NUMBER - 1 - back]!;
      const then = Date.parse(island.id) + 10 * 3_600_000;
      const buried = await keepersOn(island, then);
      const old = await openSite(store, island.id, island.number, then);
      const bare = Array.from({ length: CELLS }, (_, c) => c).filter((c) => old.site.tiles[c] !== '~' && !buried.includes(c));
      const picks = apart(bare, 4).slice(0, 3 - finds);
      for (const c of [...picks, ...buried.slice(0, finds)]) await dig(store, island.id, island.number, YOU, c, null, then);
    }
  }
  // The day after: this post is yesterday's island.
  if (scenario === 'back') postSite = islands[NUMBER - 2]!.id;

  // The places a first day goes through, worked out here so the recorder and the scenarios agree.
  const keepers = truth.filter((k) => !k.by);
  const first = keepers[0]!;
  // The player's cache the recorder goes looking for: the first of today's, on its hider's island, and a square right beside it.
  const hunted = theirs[0]!;
  const beside = Array.from({ length: CELLS }, (_, c) => c).filter((c) => homes.get(hunted.by)?.site.tiles[c] !== '~' && steps(c, hunted.cell) === 1);
  const free = (c: number) => site.tiles[c] !== '~' && !taken.has(c);
  const quiet = (c: number) => keepers.every((k) => steps(k.cell, c) > 3);
  const plan = {
    /** Two steps from the first Keeper's cache: a hole here shows a 2. */
    warm: empty.find((c) => free(c) && steps(c, first.cell) === 2 && keepers.every((k) => k === first || steps(k.cell, c) > 2)) ?? spread[0]!,
    keeper: first.cell,
    /** A player's cache that can be worked out from what the old chart shows, on its hider's own island, and a spot right beside it. */
    theirs: hunted,
    miss: beside[0] ?? hunted.cell,
    /** Far from all three of the Keeper's caches: a hole here shows no number. */
    cold: spread.find((c) => free(c) && quiet(c) && steps(c, first.cell) > 6) ?? spread[2]!,
    /** A thing near the middle of what the chart shows: a view from there has plenty standing in it. */
    middle: (() => {
      const shown = site.landmarks.filter((l) => !l.hidden);
      const mx = shown.reduce((sum, l) => sum + xOf(l.cell), 0) / shown.length;
      const my = shown.reduce((sum, l) => sum + yOf(l.cell), 0) / shown.length;
      const far = (l: Landmark) => Math.hypot(xOf(l.cell) - mx, yOf(l.cell) - my);
      return [...shown].sort((a, b) => far(a) - far(b))[0]!.cell;
    })(),
    /** A thing to tap for its name: whatever the chart shows closest to the easy cache. */
    thing: [...site.landmarks.filter((l) => !l.hidden)].sort((a, b) => steps(a.cell, truth[0]!.cell) - steps(b.cell, truth[0]!.cell))[0]!.cell,
  };
  // Today's digs at the Keeper's island, as far as each scenario has got: one that shows a number, the find, one that shows none.
  const today =
    scenario === 'mid' ? [plan.warm, plan.cold] : scenario === 'done' || scenario === 'world' || scenario === 'vet' || scenario === 'home' || scenario === 'legend' ? [plan.warm, first.cell, plan.cold] : [];
  for (const c of today) await dig(store, dayId, NUMBER, YOU, c, null, now());
  // On another player's island: looked for their cache yesterday and again today, both times a step off.
  if (scenario === 'hunt') {
    await dig(store, hunted.sid, 0, YOU, plan.miss, hunted.id, now() - DAY_MS);
    if (beside[1] !== undefined) await dig(store, hunted.sid, 0, YOU, beside[1], hunted.id, now());
  }
  if (scenario === 'hunt' || scenario === 'cache') {
    focus = hunted.id;
    postSite = hunted.sid;
  }
  if ((scenario === 'past' || scenario === 'pastnow') && tessOld) {
    focus = scenario === 'past' ? tessOld.id : (cacheOf(tess)?.id ?? tessOld.id);
    postSite = tessOld.sid;
  }
  if (scenario === 'royalty') {
    // You buried a cache on your island this morning.
    const home = await homeFor(YOU, now());
    const mine = Array.from({ length: CELLS }, (_, c) => c).find((c) => home.site.tiles[c] !== '~' && !standing(home.site.landmarks).has(c));
    const out = mine === undefined ? null : await hide(store, YOU, mine, 'Under the open sky, a stone’s throw from where I first broke ground.', now());
    if (out?.ok) {
      await attachPost(store, out.cache.id, 't3_demoyou', `https://www.reddit.com/r/${SUB}/comments/demoyou`);
      // Three different finders: three royalties, which is the second rung of the hiders' ladder.
      for (const finder of [CROWD[4]!, CROWD[5]!, CROWD[7]!]) await dig(store, home.sid, 0, finder, out.cache.cell, out.cache.id, now());
      // One of them liked the riddle enough to give it their star: a fourth royalty.
      await star(store, out.cache.id, CROWD[4]!, now());
    }
  }

  /** For the recorder, once you have an island: a spot on it near something the old chart shows, and a riddle that leads there. */
  const yourSpot = async (): Promise<{ cell: number; riddle: string } | null> => {
    const sid = await homeOf(store, YOU);
    if (!sid) return null;
    const home = { sid, site: (await openSite(store, sid, 0, now())).site };
    const once = (l: Landmark) => home.site.landmarks.filter((o) => o.kind === l.kind).length === 1;
    return spotNear(home.site, home.site.landmarks.filter((l) => !l.hidden && once(l)), await takenOn(home), (name, way) => `Start at the ${name}. Go ${way}, and dig where you stand.`, 3);
  };

  /** For the recorder: a small thing on your island that has stood there since before your caches were buried. */
  const yourThing = async (): Promise<number | null> => {
    const sid = await homeOf(store, YOU);
    if (!sid) return null;
    const { site } = await openSite(store, sid, 0, now());
    return site.landmarks.find((l) => !l.hidden && l.kind !== 'bridge' && l.at === undefined && footprint(l).length === 1)?.cell ?? null;
  };

  // For the recorder: where things really are.
  Object.assign(window, {
    __demo: {
      truth: () => truth,
      empty: spread,
      plan,
      grid: { W, H },
      landmarks: site.landmarks,
      tiles: site.tiles,
      yourSpot,
      /** The squares of the scene the Keeper set on today's island, and the island's name. */
      scene: (BANK.find((b) => b.seed === site.seed)?.scene ?? []).map((l) => l.cell),
      name: site.name,
      yourThing,
      /** The squares of the Keeper's caches on island number `n`, the easy one first. */
      keepersOn: (n: number) => {
        const island = islands.find((i) => i.number === n);
        return island ? keepersOn(island, now()) : Promise.resolve([]);
      },
      /** On the island this post shows: the square of the easiest of the Keeper's caches you haven't found. */
      unfound: async (): Promise<number | null> => {
        const seen = await look(store, postSite, numberOf(postSite), YOU, now(), true);
        const open = seen.caches.filter((c) => c.by === null && !c.found).sort((a, b) => a.level - b.level)[0];
        return open ? ((await getCache(store, open.id))?.cell ?? null) : null;
      },
    },
  });
};

const ready = setUp();

// Only the Keeper's islands have a post of their own. On a player's island each cache has one.
const viewOf = async (seen: Seen): Promise<View> => ({
  ...seen,
  fresh: await untouched(
    store,
    YOU,
    islands.map((i) => i.id)
  ),
  focus,
  subreddit: SUB,
  postUrl: seen.site.owner === null ? `https://www.reddit.com/r/${SUB}/comments/demoisland` : null,
  following,
});

const bookOf = async (id: string) => {
  const book = await logbook(store, id, YOU, now());
  return book ? { cache: book.cache, entries: book.entries.map((e) => ({ ...e, avatar: null })) } : null;
};

const ok = (body: unknown) => ({ status: 200, body });
const err = (message: string, status = 400) => ({ status, body: { status: 'error', message } });

const handle = async (path: string, body: Record<string, unknown>) => {
  const [name, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  switch (name) {
    case 'init': {
      const sid = await siteFor(params.get('site'));
      const seen = await look(store, sid, numberOf(sid), YOU, now(), params.get('from') !== 'card');
      // ?all=1 shows the island with nothing under the fog, to look at its ground and what stands on it.
      if (q.get('all')) {
        const { site } = await openSite(store, sid, numberOf(sid), now());
        const dug = Array.from({ length: CELLS }, (_, c) => c)
          .filter((c) => xOf(c) % 3 === 1 && yOf(c) % 3 === 1 && site.tiles[c] !== '~')
          .map((cell) => ({ cell, near: null }));
        return ok({ ...(await viewOf(seen)), focus: null, dug, site: { ...seen.site, tiles: site.tiles, landmarks: site.landmarks.map(({ cell, kind, tint, west, says }) => ({ cell, kind, ...(tint ? { tint } : {}), ...(west ? { west } : {}), ...(says ? { says } : {}) })) } });
      }
      return ok({ ...(await viewOf(seen)), focus: sid === postSite ? focus : null });
    }
    case 'world':
      return ok({ islands: await atlas(store, islands, YOU, now()), yours: await homeInfo(store, YOU), picks: await picks(store, YOU, now()), afloat: await store.zCard('isles'), founders: await foundersLeft(store) });
    case 'isles':
      return ok({ picks: await picks(store, YOU, now(), Number(params.get('turn') ?? 0) || 0) });
    case 'isle/offer': {
      const out = await offer(store, YOU, params.get('again') === '1');
      return out.ok ? ok({ sites: out.sites }) : err(out.error);
    }
    case 'isle/settle': {
      const out = await settle(store, YOU, body.pick, now());
      return out.ok ? ok({ ...(await viewOf(await look(store, out.sid, 0, YOU, now()))), focus: null }) : err(out.error);
    }
    case 'isle/build': {
      const out = await build(store, YOU, body, now());
      return out.ok ? ok({ ...(await viewOf(await look(store, out.sid, 0, YOU, now()))), focus: null }) : err(out.error);
    }
    case 'isle/unbury': {
      const out = await unbury(store, YOU, body.id, now());
      return out.ok ? ok({ ...(await viewOf(await look(store, out.cache.sid, 0, YOU, now()))), focus: null }) : err(out.error);
    }
    case 'dig': {
      const sid = await siteFor(body.site);
      const out = await dig(store, sid, numberOf(sid), YOU, body.cell, body.target, now());
      if (!out.ok) return err(out.error);
      return ok({ view: { ...(await viewOf(out.seen)), focus: sid === postSite ? focus : null }, found: out.found, near: out.near, badges: out.badges, charted: out.charted, guide: out.guide });
    }
    case 'hide': {
      const checked = checkRiddle(body.riddle);
      if (!checked.ok) return err(checked.error);
      const out = await hide(store, YOU, body.cell, checked.riddle, now());
      if (!out.ok) return err(out.error);
      const url = `https://www.reddit.com/r/${SUB}/comments/demo${out.cache.no}`;
      await attachPost(store, out.cache.id, `t3_demo${out.cache.no}`, url);
      return ok({ view: { ...(await viewOf(await look(store, out.cache.sid, 0, YOU, now()))), focus: null }, cache: await cacheInfoFor(store, out.cache.id, YOU), url, badges: out.badges });
    }
    case 'logbook': {
      const book = await bookOf(params.get('id') ?? '');
      return book ? ok(book) : err('No such cache', 404);
    }
    case 'sign': {
      const checked = checkNote(body.note);
      if (!checked.ok) return err(checked.error);
      const id = typeof body.id === 'string' ? body.id : '';
      const out = await sign(store, id, YOU, checked.note, now());
      if (!out.ok) return err(out.error);
      const book = await bookOf(id);
      return book ? ok({ book, me: await meFor(store, YOU, now()), badges: out.badges }) : err('No such cache', 404);
    }
    case 'sign-post':
      return ok({ ok: true, commentUrl: null });
    case 'star': {
      const id = typeof body.id === 'string' ? body.id : '';
      const out = await star(store, id, YOU, now());
      if (!out.ok) return err(out.error);
      const cache = await cacheInfoFor(store, id, YOU);
      return cache ? ok({ cache, me: await meFor(store, YOU, now()) }) : err('No such cache', 404);
    }
    case 'riddles':
      return ok(await praised(store, YOU, now()));
    case 'wear': {
      const out = await wear(store, YOU, body.choice, now());
      return out.ok ? ok({ me: await meFor(store, YOU, now()) }) : err(out.error);
    }
    case 'player': {
      const page = await playerPage(store, params.get('u') ?? '', YOU, now());
      return page ? ok(page) : err('Nobody by that name has played here', 404);
    }
    case 'solved':
      return ok({ rows: await solved(store, YOU) });
    case 'ranks': {
      const which = params.get('board');
      const board = await ranks(store, which === 'today' ? 'today' : which === 'hiders' ? 'hiders' : 'all', YOU, now());
      return ok({ rows: board.rows.map((r) => ({ ...r, avatar: null })), you: board.you ? { ...board.you, avatar: null } : null, players: board.players });
    }
    case 'report':
      return ok({ ok: true });
    case 'share':
      return ok({ ok: true, commentUrl: null });
    case 'follow':
      following = true;
      return ok({ ok: true, subscribed: true });
  }
  if (name?.startsWith('telemetry/')) return ok({ journeyId: 'demo', receipt: { status: 'JOURNEY_RECEIPT_UNSPECIFIED', message: 'demo' } });
  return err(`Unknown endpoint ${name}`);
};

const realFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const at = url.indexOf('/api/');
  if (at < 0) return realFetch(input, init);
  const raw = typeof init?.body === 'string' ? init.body : '{}';
  const parsed: unknown = JSON.parse(raw);
  const body: Record<string, unknown> = typeof parsed === 'object' && parsed !== null ? { ...parsed } : {};
  await ready;
  await new Promise((r) => setTimeout(r, LATENCY_MS));
  const reply = await handle(url.slice(at + 5), body);
  return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { 'Content-Type': 'application/json' } });
};

// Devvit toasts drawn as an overlay, since there's no Reddit around the post.
window.addEventListener('message', (e: MessageEvent<unknown>) => {
  const d = e.data;
  if (typeof d !== 'object' || d === null || !('showToast' in d)) return;
  const st = d.showToast;
  const text =
    typeof st === 'object' && st !== null && 'toast' in st && typeof st.toast === 'object' && st.toast !== null && 'text' in st.toast
      ? String(st.toast.text)
      : '';
  if (!text) return;
  const el = document.createElement('div');
  el.className = 'demo-toast';
  el.textContent = text;
  document.body.append(el);
  setTimeout(() => el.remove(), 2600);
});
