import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  atlas,
  attachPost,
  bar,
  barredPlayers,
  build,
  crown,
  dig,
  forget,
  getCache,
  hide,
  homeInfo,
  logbook,
  look,
  meFor,
  offer,
  openSite,
  PICKS,
  picks,
  piecesOf,
  playerPage,
  praised,
  ranks,
  scrub,
  settle,
  sign,
  signature,
  solved,
  star,
  unbar,
  unbury,
  unsign,
  untouched,
  withdraw,
  wear,
  siteOf,
} from './engine.ts';
import { BANK } from './bank.ts';
import { DRESS } from './dress.ts';
import { KEEPSAKES, ODDS, isKeepsake, isRare, keepsakesFor } from './keepsakes.ts';
import { memoryStore } from './memory.ts';
import {
  DAY_MS,
  CHIEF_MIN,
  DIGS_PER_ISLAND,
  EARSHOT,
  FEATS,
  GILT,
  ISLES_OFFERED,
  LADDERS,
  HIDES_PER_DAY,
  LOGBOOK_PAGE,
  MAX_THINGS,
  POINTS,
  SPARES_PER_DAY,
  TITLE_COLOURS,
  VISITS_PER_DAY,
  checkNote,
  checkRiddle,
  heldTitles,
  nextGoal,
  titleLook,
  wearable,
  weekOf,
  wornTitle,
} from './rules.ts';
import { CELLS, COLUMNS, H, LANDMARK_KINDS, RING, SHAPES, SIZES, THEMES, THINGS, W, WATER_ROOM, around, byHand, footprint, generateSite, isBig, isLand, openIn, recipeOf, seedForDay, standing, steps, uncovered, xOf, yOf } from './site.ts';
import { spotOf } from './world.ts';

const DAY = '2026-11-23';
const NOON = Date.parse(DAY) + 12 * 3_600_000;
const RIDDLE = 'Under the crooked pine, friend.';

type Mem = ReturnType<typeof memoryStore>;

/** Where the caches really are (the engine never tells a player this). */
const truth = async (store: Mem, sid: string) => {
  const ids = await store.zRange(`caches:${sid}`, 0, -1);
  const out = [];
  for (const { member } of ids) out.push((await getCache(store, member))!);
  return out;
};

/** What a hole at `cell` should say, given the Keeper's caches still unfound. */
const heard = (cell: number, keepers: number[]): number | null => {
  const near = keepers.map((k) => steps(cell, k)).filter((d) => d <= EARSHOT);
  return near.length > 0 ? Math.min(...near) : null;
};

/** Land cells with no cache on them. */
const bare = (tiles: string, caches: { cell: number }[]) => [...Array(CELLS).keys()].filter((c) => isLand(tiles, c) && caches.every((k) => k.cell !== c));

/** A player's own island: settled on the first of the three they are offered, the first time it is asked for. */
const homeFor = async (store: Mem, user: string, now = NOON) => {
  await offer(store, user);
  const out = await settle(store, user, 0, now);
  if (!out.ok) throw new Error(out.error);
  const { site } = await openSite(store, out.sid, 0, now);
  return { sid: out.sid, site, land: [...Array(CELLS).keys()].filter((c) => isLand(site.tiles, c)) };
};

/** One player buries a cache on their own island: on its `n`th square of land. */
const bury = async (store: Mem, user: string, n = 0, now = NOON) => {
  const home = await homeFor(store, user, now);
  const hidden = await hide(store, user, home.land[n]!, RIDDLE, now);
  assert.ok(hidden.ok, 'the hider can bury a cache');
  if (!hidden.ok) throw new Error(hidden.error);
  return hidden.cache;
};

/** Any square of land on an island, from a view of it. */
const home0 = (seen: { site: { tiles: string } }): number => [...seen.site.tiles].findIndex((t) => t !== '~');

/** A dig that looks for a player's cache on the island it is buried on: on its own square, or on another. */
const seek = (store: Mem, user: string, cache: { id: string; sid: string; cell: number }, now: number, cell = cache.cell) => dig(store, cache.sid, 0, user, cell, cache.id, now);

test('every day of a year gives an island of the size its seed asks for, with a ring of sea and its own splice of things', () => {
  const everSeen = new Set<string>();
  const recipes = new Set<string>();
  for (let d = 0; d < 365; d++) {
    const day = new Date(Date.UTC(2026, 10, 1) + d * 86_400_000).toISOString().slice(0, 10);
    const site = generateSite(seedForDay(day));
    const recipe = recipeOf(seedForDay(day));
    const size = SIZES[recipe.size];
    recipes.add(`${recipe.size} ${recipe.shape} ${recipe.theme}`);
    assert.equal(site.tiles.length, CELLS);
    const land = [...site.tiles].filter((t) => t !== '~').length;
    assert.ok(land >= size.land[0] - WATER_ROOM && land <= size.land[1], `${day} (${recipe.size}) has ${land} cells of land`);
    for (let c = 0; c < CELLS; c++) {
      const edge = xOf(c) < RING || yOf(c) < RING || xOf(c) >= W - RING || yOf(c) >= H - RING;
      if (edge) assert.equal(site.tiles[c], '~', `${day} has land in the ring of sea`);
    }
    // As many ordinary things as its size has, its big things (as many as there was room for), and a bridge where a river has a place for one.
    const bigs = site.landmarks.filter((l) => isBig(l.kind));
    const bridges = site.landmarks.filter((l) => l.kind === 'bridge');
    assert.equal(site.landmarks.length - bigs.length - bridges.length, size.things);
    assert.ok(bigs.length <= size.bigs && (bigs.length >= 1 || recipe.size === 'small'), `${day}: ${bigs.length} big things`);
    assert.ok(bigs.every((l) => !l.hidden && !l.tint));
    // No two big things on one island are the same shape, unless there were no other shapes left.
    assert.equal(new Set(bigs.map((l) => THINGS[l.kind].shape!.join('/'))).size, bigs.length);
    // Nothing shares a square, and the squares a thing leaves open inside itself are left alone. All of it is on land, but a bridge.
    const squares = site.landmarks.flatMap((l) => [...footprint(l), ...openIn(l)]);
    assert.equal(new Set(squares).size, squares.length);
    for (const l of site.landmarks) assert.ok([...footprint(l), ...openIn(l)].every((c) => isLand(site.tiles, c) === (l.kind !== 'bridge')), `${day}: ${l.kind}`);
    for (const b of bridges) assert.ok(isLand(site.tiles, b.cell - 1) && isLand(site.tiles, b.cell + 1) && !isLand(site.tiles, b.cell - W) && !isLand(site.tiles, b.cell + W), 'a bridge crosses a river from bank to bank');
    assert.equal(site.landmarks.filter((l) => l.hidden).length, size.uncharted);
    assert.ok(!site.landmarks[0]!.hidden, 'the first thing on the list is one the chart shows');
    // One kind stands there two to four times over, each in different paint and all on the chart. Everything else is there once.
    const kinds = new Map<string, number>();
    for (const l of site.landmarks) kinds.set(l.kind, (kinds.get(l.kind) ?? 0) + 1);
    const sets = [...kinds].filter(([k, n]) => n > 1 && k !== 'bridge');
    assert.equal(sets.length, 1, `${day}: ${sets.map(([k]) => k).join(', ')}`);
    const twins = site.landmarks.filter((l) => l.kind === sets[0]![0]);
    assert.ok(twins.length >= 2 && twins.length <= 4);
    assert.ok(twins.every((l) => l.tint !== undefined && !l.hidden));
    assert.equal(new Set(twins.map((l) => l.tint)).size, twins.length);
    for (let i = 0; i < twins.length; i++) for (let j = 0; j < i; j++) assert.ok(steps(twins[i]!.cell, twins[j]!.cell) >= 6, 'two of a kind stand apart');
    // Only what comes in colours is painted, and only what points faces west.
    assert.ok(site.landmarks.every((l) => (l.tint !== undefined) === Boolean(THINGS[l.kind].tints) && (!l.west || THINGS[l.kind].points)));
    for (const l of site.landmarks) everSeen.add(l.kind);
  }
  assert.equal(everSeen.size, LANDMARK_KINDS.filter((k) => !byHand(k)).length, 'over a year, every kind of thing turns up somewhere, but for the props that are only placed by hand');
  assert.ok(LANDMARK_KINDS.filter(byHand).every((k) => !everSeen.has(k)), 'a prop placed by hand is never on an island as it is made');
  assert.ok(recipes.size > 60, `only ${recipes.size} kinds of island in a year`);
});

test('islands that follow each other differ in size, shape and theme, and each shape is what it says', () => {
  for (let seed = 5000; seed < 5060; seed++) {
    const [a, b] = [recipeOf(seed), recipeOf(seed + 1)];
    assert.ok(a.shape !== b.shape && a.theme !== b.theme, `${seed}`);
    assert.ok(a.size !== b.size || a.size === 'medium', `${seed}: two ${a.size} days running`);
    // Pieces of land, biggest first.
    const site = generateSite(seed);
    const seen = new Set<number>();
    const pieces: number[] = [];
    for (let c = 0; c < CELLS; c++) {
      if (!isLand(site.tiles, c) || seen.has(c)) continue;
      const queue = [c];
      seen.add(c);
      for (let i = 0; i < queue.length; i++) {
        for (const n of [queue[i]! - 1, queue[i]! + 1, queue[i]! - W, queue[i]! + W]) {
          if (isLand(site.tiles, n) && !seen.has(n) && steps(n, queue[i]!) === 1) {
            seen.add(n);
            queue.push(n);
          }
        }
      }
      pieces.push(queue.length);
    }
    pieces.sort((x, y) => y - x);
    if (a.shape === 'twins') assert.ok(pieces.length >= 2 && pieces[1]! >= 25, `${seed}: twins ${pieces.join(' ')}`);
    if (a.shape === 'atoll') assert.ok(!isLand(site.tiles, Math.floor(H / 2) * W + Math.floor(W / 2)), `${seed}: an atoll with no lagoon`);
  }
  assert.deepEqual([SHAPES.length, THEMES.length], [6, 10]);
});

test('the same seed always gives the same island', () => {
  assert.deepEqual(generateSite(42), generateSite(42));
});

test('a new player sees only sea, fog and what the old chart shows: no paint, nothing hidden, and no cache positions', async () => {
  const store = memoryStore();
  const seen = await look(store, DAY, 1, 'ann', NOON);
  assert.ok([...seen.site.tiles].every((t) => t === '~' || t === '#'));
  assert.equal(seen.site.landmarks.length, (await openSite(store, DAY, 1, NOON)).site.landmarks.filter((l) => !l.hidden).length);
  assert.ok(seen.site.landmarks.every((l) => l.tint === undefined));
  assert.equal(seen.caches.length, 3);
  assert.ok(seen.caches.every((c) => c.cell === null && c.by === null && !c.found && !c.gone));
  // The island has its own three digs for them, and the day's spare digs are for islands they have dug on before.
  assert.deepEqual([seen.own, seen.back, seen.me?.sparesLeft, seen.me?.behind], [DIGS_PER_ISLAND, false, SPARES_PER_DAY, 0]);
  assert.deepEqual(seen.tried, []);
});

test('digging uncovers the nine cells around it, and a hole only gives a number near the Keeper’s easy cache', async () => {
  const store = memoryStore();
  const meta = await openSite(store, DAY, 1, NOON);
  const caches = await truth(store, DAY);
  const keepers = caches.filter((k) => k.level === 1).map((k) => k.cell);
  const empty = bare(meta.site.tiles, caches);
  const close = empty.find((c) => heard(c, keepers) !== null)!;
  const far = empty.find((c) => heard(c, keepers) === null)!;

  const out = await dig(store, DAY, 1, 'ann', close, null, NOON);
  assert.ok(out.ok);
  if (!out.ok) return;
  assert.equal(out.found.length, 0);
  assert.equal(out.near, heard(close, keepers));
  const seen = uncovered([close]);
  [...out.seen.site.tiles].forEach((t, c) => {
    if (meta.site.tiles[c] === '~') assert.equal(t, '~');
    else assert.equal(t, seen[c] ? meta.site.tiles[c] : '#');
  });
  assert.equal(out.seen.own, DIGS_PER_ISLAND - 1);
  assert.deepEqual(out.badges, ['dig']);

  const quiet = await dig(store, DAY, 1, 'ann', far, null, NOON);
  assert.ok(quiet.ok);
  if (quiet.ok) assert.equal(quiet.near, null, `nothing within ${EARSHOT} steps`);

  const again = await dig(store, DAY, 1, 'ann', close, null, NOON);
  assert.ok(!again.ok, 'the same hole twice');
  assert.equal((await look(store, DAY, 1, 'ann', NOON)).own, DIGS_PER_ISLAND - 2, 'a refused dig costs nothing');
});

test('first to find gets the bonus, later finders the normal score, and the logbook keeps the order', async () => {
  const store = memoryStore();
  await openSite(store, DAY, 1, NOON);
  const [target] = await truth(store, DAY);
  const a = await dig(store, DAY, 1, 'ann', target!.cell, null, NOON);
  const b = await dig(store, DAY, 1, 'bob', target!.cell, null, NOON + 1000);
  assert.ok(a.ok && b.ok);
  if (!a.ok || !b.ok) return;
  assert.equal(a.found[0]?.first, true);
  assert.equal(a.found[0]?.points, POINTS.first);
  assert.equal(b.found[0]?.first, false);
  assert.equal(b.found[0]?.points, POINTS.find);
  assert.equal(b.found[0]?.cache.first, 'ann');
  assert.ok(a.badges.includes('first') && a.badges.includes('oneshot') && a.badges.includes('find'));
  const book = await logbook(store, target!.id, 'bob', NOON);
  assert.deepEqual(book?.entries.map((e) => [e.username, e.first]), [['ann', true], ['bob', false]]);
  assert.equal(book?.cache.cell, target!.cell);
  const board = await ranks(store, 'all', 'bob', NOON);
  assert.deepEqual(board.rows.map((r) => [r.username, r.points]), [['ann', POINTS.first], ['bob', POINTS.find]]);
  assert.equal(board.you?.rank, 2);
});

test('an island gives three digs of its own, for good, and a spare dig brings a player back from the next day', async () => {
  const store = memoryStore();
  const meta = await openSite(store, DAY, 1, NOON);
  const empty = bare(meta.site.tiles, await truth(store, DAY));
  for (let i = 0; i < DIGS_PER_ISLAND; i++) {
    const out = await dig(store, DAY, 1, 'ann', empty[i]!, null, NOON);
    assert.ok(out.ok);
    if (out.ok) assert.deepEqual([out.pool, out.digsUsed, out.seen.own], ['own', i + 1, DIGS_PER_ISLAND - i - 1]);
  }
  // The island's three are used. On the day of her first dig there that is all: a spare dig works from tomorrow.
  const fourth = await dig(store, DAY, 1, 'ann', empty[5]!, null, NOON);
  assert.ok(!fourth.ok);
  if (!fourth.ok) assert.match(fourth.error, /tomorrow/);
  const spent = await look(store, DAY, 1, 'ann', NOON);
  assert.deepEqual([spent.own, spent.back, spent.me?.sparesLeft, spent.me?.behind], [0, false, SPARES_PER_DAY, 0]);

  // The next day the island's own digs have not come back. She has the day's spare digs for it, and no more than those.
  const tuesday = NOON + DAY_MS;
  const back = await look(store, DAY, 1, 'ann', tuesday);
  assert.deepEqual([back.own, back.back, back.me?.sparesLeft, back.me?.behind, back.me?.dugToday], [0, true, SPARES_PER_DAY, 1, false]);
  for (let i = 0; i < SPARES_PER_DAY; i++) {
    const out = await dig(store, DAY, 1, 'ann', empty[5 + i]!, null, tuesday);
    assert.ok(out.ok);
    if (out.ok) assert.deepEqual([out.pool, out.digsUsed, out.seen.own, out.seen.me?.sparesLeft], ['spare', i + 1, 0, SPARES_PER_DAY - i - 1]);
  }
  const more = await dig(store, DAY, 1, 'ann', empty[9]!, null, tuesday);
  assert.ok(!more.ok);
  if (!more.ok) assert.match(more.error, /spare/);
  // Digging on consecutive days builds a streak.
  const after = await look(store, DAY, 1, 'ann', tuesday);
  assert.deepEqual([after.me?.streak, after.me?.dugToday], [2, true]);
  // And the day after that there are spare digs again.
  assert.ok((await dig(store, DAY, 1, 'ann', empty[9]!, null, tuesday + DAY_MS)).ok);
});

test('every island gives its own three digs, however many islands there are, and the day’s spare digs are one count for all of them', async () => {
  const store = memoryStore();
  const days = [0, 1, 2, 3].map((d) => new Date(Date.parse(DAY) + d * DAY_MS).toISOString().slice(0, 10));
  const list = days.map((id, n) => ({ id, number: n + 1 }));
  const last = Date.parse(days[3]!) + 12 * 3_600_000;
  // A player who arrives on the fourth day has three digs on each of the four islands, that same day.
  const empties: number[][] = [];
  for (const { id, number } of list) {
    const meta = await openSite(store, id, number, last);
    const empty = bare(meta.site.tiles, await truth(store, id));
    empties.push(empty);
    assert.equal((await look(store, id, number, 'ann', last)).own, DIGS_PER_ISLAND);
    for (let i = 0; i < DIGS_PER_ISLAND; i++) assert.ok((await dig(store, id, number, 'ann', empty[i]!, null, last)).ok, `dig ${i + 1} on island ${number}`);
    assert.ok(!(await dig(store, id, number, 'ann', empty[4]!, null, last)).ok, 'and no fourth');
  }
  assert.equal(await untouched(store, 'ann', days), 0);
  assert.equal(await untouched(store, 'bob', days), 4);
  assert.equal(await untouched(store, null, days), 4);
  // The world map shows what each island still has for her.
  assert.deepEqual((await atlas(store, list, 'ann', last)).map((i) => i.digs), [0, 0, 0, 0]);
  assert.deepEqual((await atlas(store, list, 'bob', last)).map((i) => i.digs), [3, 3, 3, 3]);
  assert.deepEqual((await atlas(store, list, 'ann', last)).map((i) => i.back), [false, false, false, false], 'no going back on the day of her first dig there');
  // The next day she can go back to any of them, with two digs between all four: not two each.
  const next = last + DAY_MS;
  assert.deepEqual((await atlas(store, list, 'ann', next)).map((i) => i.back), [true, true, true, true]);
  assert.deepEqual((await atlas(store, list, 'bob', next)).map((i) => i.back), [false, false, false, false], 'an island never dug on has its own three');
  assert.equal((await look(store, days[0]!, 1, 'ann', next)).me?.behind, 4);
  let went = 0;
  for (const [n, { id, number }] of list.entries()) for (let i = 0; i < 2; i++) if ((await dig(store, id, number, 'ann', empties[n]![5 + i]!, null, next)).ok) went++;
  assert.equal(went, SPARES_PER_DAY);
});

test('holes dug before digs belonged to islands count against an island’s three, and a cleared island is nothing to go back to', async () => {
  const store = memoryStore();
  const meta = await openSite(store, DAY, 1, NOON);
  const caches = await truth(store, DAY);
  const empty = bare(meta.site.tiles, caches);
  // A player from before: two holes on the island from yesterday, and no count of the island's own digs.
  await store.hSet(`dug:${DAY}:old`, { [String(empty[0])]: '1', [String(empty[1])]: '1' });
  await store.zAdd('sites:old', DAY, NOON - DAY_MS);
  const seen = await look(store, DAY, 1, 'old', NOON);
  assert.deepEqual([seen.own, seen.back, seen.me?.behind], [1, true, 1]);
  const third = await dig(store, DAY, 1, 'old', empty[2]!, null, NOON);
  assert.ok(third.ok);
  if (third.ok) assert.deepEqual([third.pool, third.seen.own], ['own', 0]);
  const fourth = await dig(store, DAY, 1, 'old', empty[3]!, null, NOON);
  assert.ok(fourth.ok, 'they first dug here before today, so a spare dig works');
  if (fourth.ok) assert.equal(fourth.pool, 'spare');

  // Somebody who finds all three with the island's three digs has nothing there to come back for.
  for (const c of caches) assert.ok((await dig(store, DAY, 1, 'ann', c.cell, null, NOON)).ok);
  const after = await look(store, DAY, 1, 'ann', NOON + DAY_MS);
  assert.deepEqual([after.own, after.back, after.me?.behind, after.me?.sweeps], [0, true, 0, 1]);
  // Somebody who found two of them does.
  for (const c of caches.slice(0, 2)) assert.ok((await dig(store, DAY, 1, 'bob', c.cell, null, NOON)).ok);
  assert.equal((await look(store, DAY, 1, 'bob', NOON)).me?.behind, 0, 'not on the day of the first dig');
  assert.equal((await look(store, DAY, 1, 'bob', NOON + DAY_MS)).me?.behind, 1);
});

test('the board for today counts the day’s island: a cache found on an older island scores for all time only', async () => {
  const store = memoryStore();
  const yesterday = new Date(Date.parse(DAY) - DAY_MS).toISOString().slice(0, 10);
  await openSite(store, yesterday, 1, NOON - DAY_MS);
  await openSite(store, DAY, 2, NOON);
  const [old] = await truth(store, yesterday);
  const [fresh] = await truth(store, DAY);
  // Ann is new today and starts on yesterday's island. Bob digs on today's.
  const a = await dig(store, yesterday, 1, 'ann', old!.cell, null, NOON);
  const b = await dig(store, DAY, 2, 'bob', fresh!.cell, null, NOON);
  assert.ok(a.ok && b.ok);
  if (a.ok) assert.ok((a.found[0]?.points ?? 0) > 0, 'it scores all the same');
  const today = await ranks(store, 'today', 'ann', NOON);
  assert.deepEqual(today.rows.map((r) => r.username), ['bob']);
  assert.equal(today.you, null);
  const all = await ranks(store, 'all', 'ann', NOON);
  assert.deepEqual(all.rows.map((r) => r.username).sort(), ['ann', 'bob']);
});

test('a player buries on an island of their own: chosen from three, all of it theirs to see, and others see only the riddle', async () => {
  const store = memoryStore();
  // Nothing can be buried before an island is settled.
  assert.ok(!(await hide(store, 'ann', 0, RIDDLE, NOON)).ok, 'no island yet');
  assert.equal((await look(store, DAY, 1, 'ann', NOON)).me?.isle, null);

  // Three islands to choose from, each of a different world, each shown whole. The same three until she asks for others.
  const first = await offer(store, 'ann');
  assert.ok(first.ok);
  if (!first.ok) return;
  assert.equal(first.sites.length, ISLES_OFFERED);
  assert.equal(new Set(first.sites.map((x) => x.theme)).size, ISLES_OFFERED);
  assert.ok(first.sites.every((x) => x.yours && x.owner === 'ann' && !x.tiles.includes('#')));
  assert.deepEqual(await offer(store, 'ann'), first);
  const others = await offer(store, 'ann', true);
  assert.ok(others.ok);
  if (!others.ok) return;
  assert.notEqual(others.sites[0]!.tiles, first.sites[0]!.tiles);
  assert.deepEqual(others.sites.map((x) => x.id), first.sites.map((x) => x.id), 'each carries the id her island will have');

  assert.ok(!(await settle(store, 'ann', 7, NOON)).ok, 'not one of the three');
  const settled = await settle(store, 'ann', 1, NOON);
  assert.ok(settled.ok);
  if (!settled.ok) return;
  assert.equal(settled.sid, others.sites[1]!.id);
  assert.deepEqual(await settle(store, 'ann', 2, NOON), settled, 'an island is for good');
  assert.ok(!(await offer(store, 'ann')).ok);
  const sid = settled.sid;
  const mine = await look(store, sid, 0, 'ann', NOON);
  // What she picked is what she has: the same land and the same things, down to the last one.
  assert.equal(mine.site.tiles, others.sites[1]!.tiles);
  assert.deepEqual(mine.site.landmarks, others.sites[1]!.landmarks);
  assert.ok(mine.site.yours && mine.site.owner === 'ann');
  assert.equal(mine.me?.isle, sid);
  assert.equal(mine.caches.length, 0, 'the Keeper buries nothing on a player’s island');

  // She buries anywhere on its land, once a day, and has nothing to dig for there.
  const land = [...mine.site.tiles].flatMap((t, c) => (t === '~' ? [] : [c]));
  assert.ok(!(await hide(store, 'ann', mine.site.tiles.indexOf('~'), RIDDLE, NOON)).ok, 'not in the sea');
  const hidden = await hide(store, 'ann', land[40]!, RIDDLE, NOON);
  assert.ok(hidden.ok);
  if (!hidden.ok) return;
  await attachPost(store, hidden.cache.id, 't3_x', 'https://reddit.com/x');
  // A few burials a day, and no more: each one is a post.
  await store.incrBy(`hid:${DAY}:ann`, HIDES_PER_DAY - 1);
  assert.ok(!(await hide(store, 'ann', land[41]!, 'One more than the day allows.', NOON)).ok, 'only so many burials a day');
  await store.incrBy(`hid:${DAY}:ann`, -(HIDES_PER_DAY - 1));
  assert.ok(!(await dig(store, sid, 0, 'ann', land[3]!, null, NOON)).ok, 'nobody digs on their own island');

  const hers = await look(store, sid, 0, 'ann', NOON);
  assert.equal(hers.caches.find((c) => c.id === hidden.cache.id)?.cell, land[40]);
  assert.equal(hers.me?.points, 0, 'burying a cache scores nothing by itself');
  assert.equal(hers.me?.rank, null, 'and puts nobody on a board');
  assert.equal(hers.me?.hideRank, null);
  assert.equal(hers.afloat, 0, 'her own island is not one for her to visit');

  // A visitor sees it through the fog, like any island: what the old chart shows, and the riddle.
  const theirs = await look(store, sid, 0, 'bob', NOON);
  assert.ok([...theirs.site.tiles].every((t) => t === '~' || t === '#'));
  assert.deepEqual([theirs.site.yours, theirs.site.owner], [false, 'ann']);
  assert.ok(theirs.site.landmarks.length < hers.site.landmarks.length, 'not the things the old chart leaves out');
  assert.ok(theirs.site.landmarks.every((l) => l.tint === undefined && !l.hidden));
  const info = theirs.caches.find((c) => c.id === hidden.cache.id);
  assert.deepEqual([info?.cell, info?.by, info?.site, info?.url], [null, 'ann', sid, 'https://reddit.com/x']);
  assert.deepEqual(theirs.misses, []);
  // And nothing of a player's is ever buried on one of the Keeper's islands.
  assert.equal((await look(store, DAY, 1, 'bob', NOON)).caches.length, 3);
});

test('a player’s cache turns up only for someone digging for it, gives no number, and a visit costs none of the digs at the Keeper’s', async () => {
  const store = memoryStore();
  const home = await homeFor(store, 'ann');
  // In open ground. A cache buried under a thing turns up for a dig on any square the thing stands on, and this
  // is about a dig on the square beside the cache.
  const taken = standing(home.site.landmarks);
  const open = home.land.filter((c) => !taken.has(c));
  const spot = open.find((c) => open.some((d) => steps(c, d) === 1))!;
  const beside = open.find((c) => steps(c, spot) === 1)!;
  const hidden = await hide(store, 'ann', spot, RIDDLE, NOON);
  assert.ok(hidden.ok);
  if (!hidden.ok) return;
  const cache = hidden.cache;
  const sid = cache.sid;
  await attachPost(store, cache.id, 't3_x', 'https://reddit.com/x');

  // Right next to it: no number. It comes out of the digs for players' islands, not the Keeper's.
  const next = await dig(store, sid, 0, 'bob', beside, null, NOON);
  assert.ok(next.ok);
  if (!next.ok) return;
  assert.equal(next.near, null);
  assert.equal(next.pool, 'visit');
  assert.deepEqual([next.seen.own, next.seen.me?.visitsLeft, next.seen.me?.sparesLeft], [0, VISITS_PER_DAY - 1, SPARES_PER_DAY]);

  // On the very spot, but not looking for it: nothing.
  const passing = await dig(store, sid, 0, 'bob', spot, null, NOON);
  assert.ok(passing.ok);
  if (passing.ok) assert.equal(passing.found.length, 0);
  assert.equal((await getCache(store, cache.id))?.finds, 0);

  // Two digs a day on players' islands. The Keeper's three are no use here, and are all still there.
  assert.ok(!(await dig(store, sid, 0, 'bob', beside, cache.id, NOON)).ok, 'no digs left for players’ islands');
  assert.equal((await look(store, DAY, 1, 'bob', NOON)).own, DIGS_PER_ISLAND);

  // The next day. Looking for it in the wrong place is remembered, and can't be repeated by accident.
  const tuesday = NOON + DAY_MS;
  const wrong = await dig(store, sid, 0, 'bob', beside, cache.id, tuesday);
  assert.ok(wrong.ok, 'an old hole can be dug again to look for a cache');
  if (wrong.ok) assert.deepEqual(wrong.seen.tried, [{ id: cache.id, cell: beside }]);
  assert.ok(!(await dig(store, sid, 0, 'bob', beside, cache.id, tuesday)).ok, 'already looked for it here');
  // Its hider is shown where it was looked for in vain, and how many digs the riddle has cost. Nobody else is.
  const hers = await look(store, sid, 0, 'ann', tuesday);
  assert.deepEqual(hers.misses, [{ id: cache.id, cell: beside, n: 1 }]);
  assert.equal(hers.caches[0]?.tries, 1);
  assert.deepEqual((await look(store, sid, 0, 'bob', tuesday)).misses, []);

  // Looking for it in the right place finds it, and pays the hider.
  const got = await dig(store, sid, 0, 'bob', spot, cache.id, tuesday + 1);
  assert.ok(got.ok);
  if (!got.ok) return;
  assert.equal(got.found.length, 1);
  assert.equal(got.found[0]?.cache.id, cache.id);
  assert.deepEqual([got.found[0]?.first, got.found[0]?.points, got.found[0]?.extra, got.found[0]?.paid], [true, POINTS.find, false, true]);
  assert.equal(got.found[0]?.cache.tries, 2);
  assert.equal(got.dugUp[0]?.cache.postId, 't3_x');
  assert.deepEqual(got.seen.tried, [], 'nothing left to look for');
  assert.ok(!got.badges.includes('oneshot'), 'One Shot is for the Keeper’s riddles');
  // The hider earns a royalty, on the hiders' board. Their points don't move.
  const after = await look(store, DAY, 1, 'ann', tuesday + 2, true);
  assert.equal(after.me?.points, 0);
  assert.deepEqual([after.me?.royalties, after.me?.hideRank], [1, 1]);
  assert.deepEqual(after.news, { finds: 1, royalties: 1, stars: 0, lastBy: 'bob', titles: [] });
  assert.equal((await look(store, DAY, 1, 'ann', tuesday + 3, true)).news, null, 'news is shown once');
});

test('a player’s cache has no last finder, and once somebody has found it, it is never dug up', async () => {
  const store = memoryStore();
  const cache = await bury(store, 'ann');
  await attachPost(store, cache.id, 't3_x', 'https://reddit.com/x');

  const many = 52;
  for (let i = 1; i <= many; i++) {
    const out = await seek(store, `p${i}`, cache, NOON + i);
    assert.ok(out.ok, `finder ${i}`);
    if (!out.ok) return;
    assert.equal(out.found.length, 1);
    assert.equal(out.found[0]?.cache.gone, false);
    assert.equal(out.badges.includes('closer'), i === LOGBOOK_PAGE, 'the tenth line is a feat');
  }
  const hider = await look(store, DAY, 1, 'ann', NOON + 100);
  assert.equal(hider.me?.points, 0);
  assert.equal(hider.me?.royalties, many, 'one royalty from each different player, however many');
  assert.ok(hider.me?.badges.includes('full'));
  assert.equal((await look(store, DAY, 1, 'p1', NOON + 101)).me?.points, POINTS.find, 'the first finder of a player’s cache scores the same as any other');
  // A long logbook shows its first lines, and always the reader's own.
  assert.equal((await logbook(store, cache.id, null, NOON + 102))?.entries.length, 50);
  const last = (await logbook(store, cache.id, `p${many}`, NOON + 102))?.entries.at(-1);
  assert.deepEqual([last?.username, last?.place, last?.first], [`p${many}`, many, false]);

  // However many more she buries, it stays: nothing is dug up to make room.
  for (let d = 1; d <= 4; d++) await bury(store, 'ann', d, NOON + d * DAY_MS);
  const then = NOON + 5 * DAY_MS;
  const island = await look(store, cache.sid, 0, 'zed', then);
  assert.equal(island.caches.length, 5);
  assert.ok(island.caches.some((c) => c.id === cache.id && !c.gone));
  // She can't dig it up herself either: somebody's name is in it.
  assert.ok(!(await unbury(store, 'ann', cache.id, then)).ok);
  // One that nobody has found is hers to dig up. Nobody else's.
  const unfound = island.caches.find((c) => c.finds === 0)!;
  assert.ok(!(await unbury(store, 'zed', unfound.id, then)).ok);
  const dug = await unbury(store, 'ann', unfound.id, then);
  assert.ok(dug.ok);
  if (dug.ok) assert.equal(dug.cache.gone, true);
  assert.equal((await look(store, cache.sid, 0, 'zed', then + 1)).caches.length, 4);
  assert.ok(!(await dig(store, cache.sid, 0, 'zed', home0(island), unfound.id, then + 2)).ok, 'it is not there to look for');
  assert.ok(!(await playerPage(store, 'ann', null, then + 3))?.caches.some((k) => k.cache.id === unfound.id), 'nobody found it, so nothing of it is kept');
});

test('a player builds on their own island as they like, and a visitor hunting an old riddle is sent the island as it was', async () => {
  const store = memoryStore();
  const home = await homeFor(store, 'ann');
  const sid = home.sid;
  const base = home.site.landmarks;
  const free = home.land.filter((c) => !standing(base).has(c));
  const small = base.find((l) => !isBig(l.kind) && l.kind !== 'bridge')!;
  const things = async (who: string, now: number) => (await look(store, sid, 0, who, now)).site.landmarks;

  // What she may place: the kinds her island came with, and the kinds in her field guide.
  assert.ok((await piecesOf(store, 'ann')).includes(small.kind));
  const foreign = LANDMARK_KINDS.find((k) => k !== 'bridge' && !isBig(k) && !base.some((l) => l.kind === k))!;
  assert.ok(!(await build(store, 'ann', { op: 'place', cell: free[0], kind: foreign }, NOON)).ok, 'a kind she has never uncovered');
  await store.hSet('guide:ann', { [foreign]: DAY });
  assert.ok((await piecesOf(store, 'ann')).includes(foreign));
  assert.ok(!(await build(store, 'bob', { op: 'place', cell: free[0], kind: small.kind }, NOON)).ok, 'only on your own island');

  // Before any cache is buried, everything on it is hers to change: even what it came with.
  assert.ok((await build(store, 'ann', { op: 'remove', cell: small.cell }, NOON)).ok);
  // What the island came with stays hers to place, also once she has taken the last of it away.
  assert.ok((await piecesOf(store, 'ann')).includes(small.kind));
  assert.ok((await look(store, sid, 0, 'ann', NOON)).site.came?.includes(small.kind));
  assert.ok((await build(store, 'ann', { op: 'place', cell: free[0], kind: foreign }, NOON + 1)).ok);
  assert.ok(!(await build(store, 'ann', { op: 'place', cell: free[0], kind: small.kind }, NOON + 2)).ok, 'something stands there');
  assert.ok(!(await build(store, 'ann', { op: 'place', cell: home.site.tiles.indexOf('~'), kind: small.kind }, NOON + 2)).ok, 'not in the sea');
  assert.ok((await build(store, 'ann', { op: 'move', from: free[0], to: free[5] }, NOON + 3)).ok);
  assert.ok(!(await build(store, 'ann', { op: 'move', from: free[5], to: base.find((l) => l !== small)!.cell }, NOON + 3)).ok, 'not onto another thing');
  const before = await things('ann', NOON + 4);
  assert.equal(before.length, base.length);
  assert.ok(before.some((l) => l.cell === free[5] && l.kind === foreign && l.at === NOON + 3));

  // A cache is buried. Its riddle may lean on whatever stands now.
  const hidden = await hide(store, 'ann', free[9]!, RIDDLE, NOON + 10);
  assert.ok(hidden.ok);
  if (!hidden.ok) return;
  /** The island as a visitor hunting that cache is shown it: see asIt in the client. */
  const asIt = async (who: string, when: number, now: number) => {
    const { site } = await look(store, sid, 0, who, now);
    return [...site.landmarks.filter((l) => (l.at ?? 0) <= when), ...(site.past ?? []).filter((l) => (l.at ?? 0) <= when && l.until > when)].map((l) => `${l.kind}@${l.cell}`).sort();
  };
  const then = (await things('bob', NOON + 11)).map((l) => `${l.kind}@${l.cell}`).sort();

  // She is still free to change everything: move a thing, take one away, add one.
  assert.ok((await build(store, 'ann', { op: 'move', from: free[5], to: free[6] }, NOON + 12)).ok);
  const other = base.find((l) => l !== small && l.kind !== 'bridge' && !isBig(l.kind))!;
  assert.ok((await build(store, 'ann', { op: 'remove', cell: other.cell }, NOON + 13)).ok);
  assert.ok((await build(store, 'ann', { op: 'place', cell: free[12], kind: small.kind }, NOON + 20)).ok);
  assert.ok((await build(store, 'ann', { op: 'move', from: free[12], to: free[13] }, NOON + 21)).ok);
  const now1 = await things('ann', NOON + 22);
  assert.ok(now1.some((l) => l.cell === free[6] && l.kind === foreign));
  assert.ok(!now1.some((l) => l.cell === other.cell));
  assert.ok(now1.some((l) => l.cell === free[13] && l.at === NOON + 21));
  // She turns a thing round and writes on it. Both are hers to do at any time, and anyone can read what it says.
  assert.ok((await build(store, 'ann', { op: 'turn', cell: free[13] }, NOON + 21.2)).ok);
  assert.ok((await build(store, 'ann', { op: 'write', cell: free[13], says: '  Mind   the step ' }, NOON + 21.4)).ok);
  assert.ok(!(await build(store, 'ann', { op: 'write', cell: free[13], says: 'Dig at F7' }, NOON + 21.5)).ok, 'what is written can’t name a square');
  assert.ok(!(await build(store, 'bob', { op: 'write', cell: free[13], says: 'Bob was here' }, NOON + 21.5)).ok, 'only on your own island');
  const signed = (await things('bob', NOON + 21.6)).find((l) => l.cell === free[13]);
  assert.deepEqual([signed?.west, signed?.says], [true, 'Mind the step']);
  // Sealed writing is for whoever uncovers the thing: until then a visitor is not even told it is written on.
  assert.ok((await build(store, 'ann', { op: 'write', cell: free[13], says: 'Mind the step', sealed: true }, NOON + 21.7)).ok);
  const shut = (await things('bob', NOON + 21.8)).find((l) => l.cell === free[13]);
  assert.deepEqual([shut?.says, shut?.sealed], [undefined, undefined]);
  const hers = (await things('ann', NOON + 21.8)).find((l) => l.cell === free[13]);
  assert.deepEqual([hers?.says, hers?.sealed], ['Mind the step', true]);
  assert.ok((await build(store, 'ann', { op: 'write', cell: free[13], says: 'Mind the step' }, NOON + 21.9)).ok);
  // A thing can be left off the old chart, so that a visitor has to uncover it, and put back on it.
  assert.ok((await build(store, 'ann', { op: 'tuck', cell: free[13] }, NOON + 21.91)).ok);
  assert.ok(!(await things('bob', NOON + 21.92)).some((l) => l.cell === free[13]), 'a visitor who hasn’t dug there doesn’t see it');
  assert.ok((await build(store, 'ann', { op: 'tuck', cell: free[13] }, NOON + 21.93)).ok);
  assert.ok((await things('bob', NOON + 21.94)).some((l) => l.cell === free[13]));
  // A moderator can remove what a player wrote: the writing goes from her island, and the thing stays.
  await scrub(store, 'ann');
  const wiped = (await things('bob', NOON + 21.95)).find((l) => l.cell === free[13]);
  assert.deepEqual([wiped?.kind, wiped?.says], [small.kind, undefined]);
  // Her own island is sent to her as it is now, with nothing of the past.
  assert.equal((await look(store, sid, 0, 'ann', NOON + 22)).site.past, undefined);

  // A visitor is sent the island as it is, and what it takes to see it as the riddle did.
  const visitor = await look(store, sid, 0, 'bob', NOON + 23);
  assert.equal(visitor.site.past?.length, 2, 'the thing that moved and the thing taken away: not the one put and moved after the riddle');
  assert.deepEqual(await asIt('bob', hidden.cache.at, NOON + 23), then, 'exactly the island the riddle was written on');

  // Nobody has found the cache, so she may dig it up. Then nothing needs remembering.
  // Digging it up gives her today's burial back: she can bury again without waiting for tomorrow.
  assert.equal((await look(store, sid, 0, 'ann', NOON + 29)).me?.hidesLeft, HIDES_PER_DAY - 1);
  const undone = await unbury(store, 'ann', hidden.cache.id, NOON + 29.5);
  assert.ok(undone.ok && undone.again);
  assert.equal((await look(store, sid, 0, 'ann', NOON + 29.6)).me?.hidesLeft, HIDES_PER_DAY);
  assert.equal((await look(store, sid, 0, 'bob', NOON + 30)).site.past, undefined);
  assert.equal((await look(store, DAY, 1, 'bob', NOON + 30)).afloat, 0, 'an island with nothing buried on it is not offered');

  // Once somebody has found a cache it is there for good, and so is the island its riddle saw.
  const kept = await hide(store, 'ann', free[9]!, RIDDLE, NOON + DAY_MS);
  assert.ok(kept.ok);
  if (!kept.ok) return;
  const sawThen = (await things('cy', NOON + DAY_MS)).map((l) => `${l.kind}@${l.cell}`).sort();
  assert.ok((await seek(store, 'bob', kept.cache, NOON + DAY_MS + 1)).ok);
  // It is on the list of riddles he has solved, with the island it is on. Nobody else's list has it.
  const his = await solved(store, 'bob');
  assert.deepEqual(his.map((k) => [k.cache.id, k.cache.found, k.island]), [[kept.cache.id, true, home.site.name]]);
  assert.equal((await solved(store, 'cy')).length, 0);
  // Her own island is not one for her to visit: with no other island afloat there is nowhere to go.
  assert.equal((await look(store, DAY, 1, 'ann', NOON + DAY_MS + 1)).afloat, 0);
  assert.equal((await look(store, DAY, 1, 'bob', NOON + DAY_MS + 1)).afloat, 1);
  assert.ok(!(await unbury(store, 'ann', kept.cache.id, NOON + DAY_MS + 2)).ok);
  // If its post is deleted on Reddit the riddle goes with it, and the cache comes off the island. The finder keeps the find.
  const gone = await hide(store, 'ann', free[40]!, RIDDLE, NOON + 2 * DAY_MS);
  assert.ok(gone.ok);
  if (!gone.ok) return;
  await withdraw(store, gone.cache.id);
  const after = await look(store, sid, 0, 'cy', NOON + 2 * DAY_MS + 1);
  assert.ok(!after.caches.some((c) => c.id === gone.cache.id));
  assert.ok((await playerPage(store, 'ann', null, NOON + 2 * DAY_MS + 2))?.caches.some((k) => k.cache.id === gone.cache.id && k.cache.gone && !k.cache.riddle.includes('halfway')));
  assert.ok((await build(store, 'ann', { op: 'remove', cell: free[13] }, NOON + DAY_MS + 2)).ok);
  assert.deepEqual(await asIt('cy', kept.cache.at, NOON + DAY_MS + 3), sawThen);
  // The one who found it has no more use for the old island.
  assert.equal((await look(store, sid, 0, 'bob', NOON + DAY_MS + 3)).site.past, undefined);
  // A bridge is part of its river.
  const bridge = base.find((l) => l.kind === 'bridge');
  if (bridge) assert.ok(!(await build(store, 'ann', { op: 'remove', cell: bridge.cell }, NOON + DAY_MS + 3)).ok);
  // The first players to bury a cache are Founders.
  assert.ok((await playerPage(store, 'ann', null, NOON + DAY_MS + 3))?.player.badges.includes('founder'));
  // An island has room for only so many things.
  let n = 0;
  for (const cell of free.slice(20)) {
    if (!(await build(store, 'ann', { op: 'place', cell, kind: small.kind }, NOON + DAY_MS + 3)).ok) break;
    n++;
  }
  assert.equal((await things('ann', NOON + DAY_MS + 4)).length, MAX_THINGS);
});

test('one find of a player’s cache scores each day, and a finder earns a hider one royalty a week', async () => {
  const store = memoryStore();
  assert.equal(weekOf(NOON), DAY, 'the test week starts on a Monday');
  const points = async (user: string, now: number) => (await look(store, DAY, 1, user, now)).me?.points;
  const royalties = async (user: string, now: number) => (await look(store, DAY, 1, user, now)).me?.royalties;

  // Monday: two hiders. Bob finds both. The first scores; the second is a find without points.
  const a1 = await bury(store, 'ann', 0);
  const c1 = await bury(store, 'cat', 0);
  const one = await seek(store, 'bob', a1, NOON + 1);
  const two = await seek(store, 'bob', c1, NOON + 2);
  assert.ok(one.ok && two.ok);
  if (!one.ok || !two.ok) return;
  assert.deepEqual([one.found[0]?.points, one.found[0]?.extra, one.found[0]?.paid], [POINTS.find, false, true]);
  assert.deepEqual([two.found[0]?.points, two.found[0]?.extra, two.found[0]?.paid], [0, true, true]);
  assert.equal(await points('bob', NOON + 3), POINTS.find);
  assert.equal(two.seen.me?.finds, 2, 'it still counts as a find');
  assert.deepEqual([await royalties('ann', NOON + 3), await royalties('cat', NOON + 3)], [1, 1]);

  // Tuesday: Ann hides again and Bob finds it. It scores for Bob (a new day), but Ann
  // has had her royalty from Bob this week.
  const tuesday = NOON + DAY_MS;
  const a2 = await bury(store, 'ann', 1, tuesday);
  const three = await seek(store, 'bob', a2, tuesday + 1);
  assert.ok(three.ok);
  if (!three.ok) return;
  assert.deepEqual([three.found[0]?.points, three.found[0]?.extra, three.found[0]?.paid], [POINTS.find, false, false]);
  assert.equal(await royalties('ann', tuesday + 2), 1);
  assert.deepEqual((await look(store, DAY, 1, 'ann', tuesday + 3, true)).news, { finds: 2, royalties: 1, stars: 0, lastBy: 'bob', titles: [] });

  // The next Monday it counts again.
  const next = NOON + 7 * DAY_MS;
  const a3 = await bury(store, 'ann', 2, next);
  const four = await seek(store, 'bob', a3, next + 1);
  assert.ok(four.ok);
  if (four.ok) assert.equal(four.found[0]?.paid, true);
  assert.equal(await royalties('ann', next + 2), 2);

  // Two boards: finders by points, hiders by royalties. Hiding moved nobody up the first.
  const finders = await ranks(store, 'all', 'ann', next + 3);
  assert.deepEqual(finders.rows.map((r) => [r.username, r.points]), [['bob', 3 * POINTS.find]]);
  assert.equal(finders.you, null);
  const hiders = await ranks(store, 'hiders', 'ann', next + 3);
  assert.deepEqual(hiders.rows.map((r) => [r.username, r.points]), [['ann', 2], ['cat', 1]]);
  assert.equal(hiders.you?.rank, 1);
});

test('players’ islands are offered a few at a time: ones with a riddle the visitor hasn’t solved, unsolved by anyone first, never their own', async () => {
  const store = memoryStore();
  assert.deepEqual(await picks(store, 'zed', NOON), [], 'nobody has an island yet');
  assert.equal(await homeInfo(store, 'zed'), null);

  // Eight players settle an island and bury a cache. Somebody has already solved the riddles on the first three.
  const caches = [];
  for (let i = 0; i < 8; i++) caches.push(await bury(store, `h${i}`, 0, NOON + i));
  for (let i = 0; i < 3; i++) assert.ok((await seek(store, `f${i}`, caches[i]!, NOON + 100)).ok);
  assert.equal((await look(store, DAY, 1, 'zed', NOON + 150)).afloat, 8);

  const shown = await picks(store, 'zed', NOON + 200);
  assert.equal(shown.length, PICKS);
  assert.ok(shown.every((i) => i.unsolved === 1 && i.found === 0 && i.caches === 1), 'the ones nobody has solved go first');
  assert.ok(shown.every((i) => [...i.tiles].every((t) => t === '~' || t === '#')), 'under the visitor’s own fog');
  assert.deepEqual(await picks(store, 'zed', NOON + 300), shown, 'the same few all day');
  // A different few on asking.
  const other = await picks(store, 'zed', NOON + 300, 1);
  assert.equal(other.length, PICKS);
  assert.notDeepEqual(other.map((i) => i.id), shown.map((i) => i.id));

  // Nobody is offered their own island. Their own goes beside the list, all of it theirs to see.
  for (let i = 0; i < 8; i++) assert.ok((await picks(store, `h${i}`, NOON + 200)).every((x) => x.owner !== `h${i}`));
  const mine = await homeInfo(store, 'h0');
  assert.deepEqual([mine?.owner, mine?.caches, mine?.unsolved, mine?.diggers], ['h0', 1, 0, 1]);
  assert.ok(mine && !mine.tiles.includes('#'));

  // An island a visitor has nothing left to find on is not offered to them again.
  const target = caches.find((c) => c.sid === shown[0]!.id)!;
  assert.ok((await seek(store, 'zed', target, NOON + 400)).ok);
  assert.ok((await picks(store, 'zed', NOON + 500)).every((x) => x.id !== target.sid));
  // Nor is the island of a player a moderator took off the boards.
  for (let i = 0; i < 8; i++) await bar(store, `h${i}`, NOON + 600);
  assert.deepEqual(await picks(store, 'zed', NOON + 700), []);
});

test('numbers on old holes go once the easy cache is found: the tricky and the hard one give none', async () => {
  const store = memoryStore();
  const meta = await openSite(store, DAY, 1, NOON);
  const caches = await truth(store, DAY);
  const first = caches[0]!;
  const spot = bare(meta.site.tiles, caches).find((c) => steps(c, first.cell) === 1)!;
  const before = await dig(store, DAY, 1, 'ann', spot, null, NOON);
  assert.ok(before.ok);
  if (before.ok) assert.equal(before.near, 1);
  const out = await dig(store, DAY, 1, 'ann', first.cell, null, NOON);
  assert.ok(out.ok);
  if (!out.ok) return;
  assert.equal(out.seen.dug.find((d) => d.cell === spot)?.near, null);
});

test('forgetting a player takes them off the boards and logbooks', async () => {
  const store = memoryStore();
  await openSite(store, DAY, 1, NOON);
  const [target] = await truth(store, DAY);
  const cache = await bury(store, 'bob');
  const bobs = await homeFor(store, 'bob');
  await dig(store, DAY, 1, 'ann', target!.cell, null, NOON);
  await seek(store, 'ann', cache, NOON, bobs.land.find((c) => c !== cache.cell)!);
  assert.equal((await look(store, cache.sid, 0, 'ann', NOON)).tried.length, 1);
  // Ann also hid a cache that Bob found, so she is on the hiders' board and in Bob's record of the week.
  const hers = await bury(store, 'ann');
  await seek(store, 'bob', hers, NOON);
  assert.equal((await ranks(store, 'hiders', 'ann', NOON)).you?.points, 1);
  assert.equal((await picks(store, 'zed', NOON)).length, 2);
  await forget(store, 'ann', [DAY]);
  // Her island is off the sea with its caches dug up, and she can settle another.
  assert.equal((await getCache(store, hers.id))?.gone, true);
  assert.deepEqual((await picks(store, 'zed', NOON)).map((x) => x.owner), ['bob']);
  assert.deepEqual([(await look(store, hers.sid, 0, 'bob', NOON)).site.owner, (await look(store, hers.sid, 0, 'bob', NOON)).caches.filter((c) => !c.gone).length], ['[deleted]', 0]);
  assert.equal((await look(store, DAY, 1, 'ann', NOON)).me?.isle, null);
  assert.ok((await offer(store, 'ann')).ok);
  assert.ok((await ranks(store, 'all', 'ann', NOON)).rows.every((r) => r.username !== 'ann'));
  assert.equal((await ranks(store, 'hiders', 'ann', NOON)).rows.length, 0);
  assert.deepEqual(await store.hGetAll(`met:${weekOf(NOON)}:bob`), {});
  assert.equal((await getCache(store, hers.id))?.by, '[deleted]');
  assert.notEqual((await getCache(store, target!.id))?.first, 'ann', 'her name comes off a cache she was first to find');
  assert.equal((await logbook(store, target!.id, null, NOON))?.entries.length, 0);
  const fresh = await look(store, DAY, 1, 'ann', NOON);
  assert.equal(fresh.me?.points, 0);
  assert.equal(fresh.dug.length, 0);
  assert.equal((await look(store, cache.sid, 0, 'ann', NOON)).tried.length, 0);
});

test('a moderator can take a player off the boards, and put them back with nothing lost', async () => {
  const store = memoryStore();
  await openSite(store, DAY, 1, NOON);
  const [k1, k2, k3] = await truth(store, DAY);
  // Ann is first to the tricky and the hard one of the Keeper's caches. Bob is first to the easy one and finds one after her. Cat finds one.
  await dig(store, DAY, 1, 'ann', k2!.cell, null, NOON);
  await dig(store, DAY, 1, 'ann', k3!.cell, null, NOON);
  await dig(store, DAY, 1, 'bob', k1!.cell, null, NOON);
  await dig(store, DAY, 1, 'bob', k2!.cell, null, NOON);
  await dig(store, DAY, 1, 'cat', k1!.cell, null, NOON);
  // Bob also hid a cache that Cat found, so he is on the hiders' board.
  const his = await bury(store, 'bob');
  await seek(store, 'cat', his, NOON);
  const finders = async (who: string | null = null) => ranks(store, 'all', who, NOON);
  const names = async () => (await finders()).rows.map((r) => [r.rank, r.username]);
  assert.deepEqual(await names(), [[1, 'ann'], [2, 'bob'], [3, 'cat']]);

  assert.equal(await bar(store, 'nobody', NOON), false, 'only somebody who has played here');
  assert.equal(await bar(store, 'ann', NOON), true);
  assert.deepEqual(await barredPlayers(store), ['ann']);
  const board = await finders('cat');
  assert.deepEqual(board.rows.map((r) => [r.rank, r.username]), [[1, 'bob'], [2, 'cat']], 'everyone below moves up');
  assert.equal(board.players, 2);
  assert.equal(board.you?.rank, 2);
  assert.equal((await finders('ann')).you, null);
  assert.ok((await ranks(store, 'today', 'ann', NOON)).rows.every((r) => r.username !== 'ann'));
  const ann = (await look(store, DAY, 1, 'ann', NOON)).me;
  assert.equal(ann?.rank, null);
  assert.equal(ann?.points, 5 * POINTS.first, 'she keeps what she has: a tricky one is worth twice an easy one, a hard one three times');
  assert.equal((await look(store, DAY, 1, 'cat', NOON)).me?.rank, 2);

  // The hiders' board leaves a barred player out as well.
  assert.deepEqual((await ranks(store, 'hiders', 'bob', NOON)).rows.map((r) => [r.username, r.points]), [['bob', 1]]);
  await bar(store, 'bob', NOON + 1);
  const hiders = await ranks(store, 'hiders', 'bob', NOON);
  assert.deepEqual([hiders.rows.length, hiders.players, hiders.you], [0, 0, null]);
  assert.equal((await look(store, DAY, 1, 'bob', NOON)).me?.hideRank, null);
  assert.deepEqual(await names(), [[1, 'cat']]);

  // What a barred player scores still counts, so nothing is lost when they are put back.
  await dig(store, DAY, 1, 'ann', k1!.cell, null, NOON);
  assert.equal(await unbar(store, 'ann'), true);
  assert.equal(await unbar(store, 'ann'), false, 'she was already back');
  const back = await finders('ann');
  assert.deepEqual(back.rows.map((r) => [r.username, r.points]), [['ann', 5 * POINTS.first + POINTS.find], ['cat', 2 * POINTS.find]]);
  assert.equal(back.you?.rank, 1);

  // A player who deletes their data has no scores left to keep off the boards, and their name isn't kept.
  await forget(store, 'bob', [DAY]);
  assert.deepEqual(await barredPlayers(store), []);
});

test('every island is one the Keeper’s riddles were written for, taken from the bank in turn', async () => {
  const live = memoryStore({ calendar: false });
  const [one, other] = await Promise.all([openSite(live, DAY, 1, NOON), openSite(live, DAY, 1, NOON)]);
  assert.equal(one.site.seed, other.site.seed, 'two requests that open a site together get the same island');
  assert.equal((await truth(live, DAY)).length, 3, 'and the Keeper’s caches are buried once');
  assert.equal((await openSite(live, DAY, 1, NOON + DAY_MS)).site.seed, one.site.seed, 'the island never changes after that');
  assert.equal(one.site.seed, BANK[0]!.seed, 'a community starts with the bank’s first island');
  const next = (await openSite(live, 'test-island', 0, NOON)).site.seed;
  assert.ok(next !== one.site.seed && BANK.some((b) => b.seed === next), 'and the next island opened is another of the bank');
  for (const c of await truth(live, DAY)) assert.ok(BANK[0]!.riddles.some((r) => r.cell === c.cell && r.riddle === c.riddle && r.level === c.level));
  // Nothing a player is sent says what the island was grown from.
  const sent = JSON.stringify(await look(live, DAY, 1, 'ann', NOON));
  assert.ok(!sent.includes(String(one.site.seed)));
  // The demo and the tests ask for islands by the calendar: the same date gives the same island.
  const byDate = (await openSite(memoryStore(), DAY, 1, NOON)).site.seed;
  assert.ok(BANK.some((b) => b.seed === byDate));
  assert.equal((await openSite(memoryStore(), DAY, 1, NOON)).site.seed, byDate);
});

test('a player wears the ladder they are furthest up, or the one they choose, and the flair carries its number', () => {
  const s = { finds: 31, firsts: 7, hides: 2, royalties: 4, streak: 2, best: 9, sweeps: 1, signed: 0, kinds: 1, stars: 0 };
  assert.deepEqual(heldTitles(s, ['dig']).sort(), ['dig', 'find', 'find25', 'first', 'first5', 'hide', 'royal', 'streak3', 'streak7', 'sweep', 'ten']);
  assert.deepEqual(wornTitle(s, ['dig'], ''), { id: 'find25', name: 'Tracker', kind: 'finds', tier: 2, text: 'Tracker · 31 finds', flair: '⛏️ Tracker · 31 finds ★' });
  assert.equal(wornTitle(s, ['dig'], 'firsts')?.text, 'Trailblazer · 7 firsts');
  assert.equal(wornTitle(s, ['dig'], 'hides')?.text, 'Well Hidden · 4 royalties');
  assert.equal(wornTitle(s, ['dig'], 'streak')?.text, 'Devoted · best 9 days');
  assert.equal(wornTitle(s, ['dig'], 'sweeps')?.text, 'Clean Sweep · 1 island');
  assert.equal(wornTitle(s, ['dig'], 'dig')?.text, 'Digger');
  assert.equal(wornTitle(s, ['dig'], 'hattrick')?.id, 'find25', 'a feat they don’t hold can’t be worn');
  assert.deepEqual(wearable(s, ['dig']).map((t) => t.id), ['first5', 'royal', 'find25', 'sweep', 'streak7', 'dig']);

  // Level on two ladders: the rarer one is worn. With nothing but a feat, the feat. With nothing, no title.
  const level = { ...s, finds: 12 };
  assert.equal(wornTitle(level, [], '')?.id, 'first5');
  const none = { finds: 0, firsts: 0, hides: 0, royalties: 0, streak: 0, best: 0, sweeps: 0, signed: 0, kinds: 0, stars: 0 };
  // Keepsakes are a ladder too: the number is how many different ones the player holds.
  assert.equal(wornTitle({ ...none, kinds: 12 }, [], '')?.text, 'Collector · 12 keepsakes');
  assert.deepEqual(nextGoal({ ...none, kinds: 4 }), { id: 'keep5', name: 'Beachcomber', kind: 'keeps', have: 4, need: 5, how: 'Collect 5 different keepsakes' });
  assert.equal(wornTitle(none, ['dig'], '')?.text, 'Digger');
  assert.equal(wornTitle(none, [], ''), null);
  assert.equal(wornTitle({ ...none, signed: 10 }, [], '')?.id, 'scribe', 'a feat with a number is held once the number is reached');

  // The next goal is the rung the player is closest to. A streak is climbed with the run they are on, not their best.
  assert.deepEqual(nextGoal(s), { id: 'find60', name: 'Pathfinder', kind: 'finds', have: 31, need: 60, how: 'Find 60 caches' });
  assert.deepEqual(nextGoal({ ...none, streak: 2, best: 9 }), { id: 'streak14', name: 'Steadfast', kind: 'streak', have: 2, need: 14, how: 'Dig 14 days in a row' });
  assert.equal(nextGoal(none)?.id, 'find', 'a new player is pointed at their first find');

  // No two titles share an id, and no flair is too long for Reddit, whatever the numbers.
  const ids = [...LADDERS.flatMap((l) => l.rungs.map((r) => r.id)), ...FEATS.map((f) => f.id)];
  assert.equal(new Set(ids).size, ids.length);
  const lots = { finds: 99999, firsts: 99999, hides: 99999, royalties: 99999, streak: 9999, best: 9999, sweeps: 9999, signed: 9999, kinds: KEEPSAKES.length, stars: 9999 };
  for (const t of wearable(lots, FEATS.map((f) => f.id))) assert.ok(t.flair.length <= 64, `${t.flair} is too long for a flair`);
});

test('finds, firsts and days in a row climb the ladders, each title is announced once, and the player picks which to wear', async () => {
  const store = memoryStore();
  const meta = await openSite(store, DAY, 1, NOON);
  const [k1, k2] = await truth(store, DAY);
  const one = await dig(store, DAY, 1, 'ann', k1!.cell, null, NOON);
  assert.ok(one.ok);
  if (!one.ok) return;
  assert.deepEqual([...one.badges].sort(), ['dig', 'find', 'first', 'oneshot']);
  assert.equal(one.seen.me?.title?.text, 'First to Find · 1 first', 'the rarer ladder is worn');
  // The next title in reach is the one they are furthest toward: the squares that one hole charted, or the day's digging.
  const charted = around(k1!.cell).filter((c) => isLand(meta.site.tiles, c)).length;
  assert.deepEqual([one.seen.me?.next?.id, one.seen.me?.next?.have, one.seen.me?.next?.need], charted / 25 > 1 / 3 ? ['chart25', charted, 25] : ['streak3', 1, 3]);
  const two = await dig(store, DAY, 1, 'ann', k2!.cell, null, NOON);
  assert.ok(two.ok);
  if (two.ok) assert.deepEqual(two.badges, [], 'nothing new, so nothing announced');
  assert.equal((await meFor(store, 'ann', NOON)).title?.text, 'First to Find · 2 firsts');

  // Wearing a ladder, a feat, and back to the game's pick. A title not earned can't be worn.
  assert.ok((await wear(store, 'ann', 'finds', NOON)).ok);
  assert.equal((await meFor(store, 'ann', NOON)).title?.text, 'Finder · 2 finds');
  assert.equal((await ranks(store, 'all', null, NOON)).rows[0]?.title?.text, 'Finder · 2 finds', 'the boards show the title worn');
  assert.ok(!(await wear(store, 'ann', 'hides', NOON)).ok);
  assert.ok(!(await wear(store, 'ann', 'hattrick', NOON)).ok);
  assert.ok((await wear(store, 'ann', 'oneshot', NOON)).ok);
  assert.equal((await meFor(store, 'ann', NOON)).title?.text, 'One Shot');
  assert.ok((await wear(store, 'ann', '', NOON)).ok);
  assert.equal((await meFor(store, 'ann', NOON)).title?.kind, 'firsts');

  // A third day running earns Regular. A missed day ends the run, and the title stays.
  const empty = bare((await look(store, DAY, 1, null, NOON)).site.tiles.replaceAll('#', '.'), await truth(store, DAY));
  assert.ok((await dig(store, DAY, 1, 'ann', empty[0]!, null, NOON + DAY_MS)).ok);
  const third = await dig(store, DAY, 1, 'ann', empty[1]!, null, NOON + 2 * DAY_MS);
  assert.ok(third.ok);
  if (third.ok) assert.deepEqual(third.badges, ['streak3']);
  const later = await meFor(store, 'ann', NOON + 5 * DAY_MS);
  assert.deepEqual([later.streak, later.best, later.badges.includes('streak3')], [0, 3, true]);
});

test('clearing an island earns its seal, being first to all three a Hat Trick, and an old unfound cache a Cold Case', async () => {
  const store = memoryStore();
  await openSite(store, DAY, 1, NOON);
  const keepers = await truth(store, DAY);
  // Bob finds two of them after Ann, so the island is not his yet.
  for (const k of keepers.slice(0, 2)) {
    assert.ok((await dig(store, DAY, 1, 'ann', k.cell, null, NOON)).ok);
    assert.ok((await dig(store, DAY, 1, 'bob', k.cell, null, NOON)).ok);
  }
  const last = await dig(store, DAY, 1, 'ann', keepers[2]!.cell, null, NOON);
  assert.ok(last.ok);
  if (!last.ok) return;
  assert.ok(last.badges.includes('sweep') && last.badges.includes('hattrick'));
  assert.equal(last.seen.me?.sweeps, 1);
  const list = [{ id: DAY, number: 1 }];
  assert.equal((await atlas(store, list, 'ann', NOON))[0]?.swept, true);
  assert.equal((await atlas(store, list, 'bob', NOON))[0]?.swept, false);
  // Bob clears it too, but he was first to none of them.
  const his = await dig(store, DAY, 1, 'bob', keepers[2]!.cell, null, NOON);
  assert.ok(his.ok);
  if (his.ok) assert.ok(his.badges.includes('sweep') && !his.badges.includes('hattrick'));

  // On an island opened three days ago, the first find is a Cold Case. Two days is not long enough.
  const old = '2026-11-20';
  const opened = Date.parse(old) + 3_600_000;
  await openSite(store, old, 0, opened);
  const [c1, c2] = await truth(store, old);
  const soon = await dig(store, old, 0, 'cat', c1!.cell, null, opened + 2 * DAY_MS);
  assert.ok(soon.ok);
  if (soon.ok) assert.ok(!soon.badges.includes('cold'));
  const cold = await dig(store, old, 0, 'cat', c2!.cell, null, opened + 3 * DAY_MS);
  assert.ok(cold.ok);
  if (cold.ok) assert.ok(cold.badges.includes('cold'));
});

test('finders sign the logbook, the hider keeps every line on their shelf, and the tenth finder fills the page', async () => {
  const store = memoryStore();
  const cache = await bury(store, 'ann');
  const home = await homeFor(store, 'ann');
  assert.ok((await seek(store, 'bob', cache, NOON)).ok);

  // Only somebody who found it can sign, and a line can't say where it is.
  assert.ok(!(await sign(store, cache.id, 'cat', 'I never found it', NOON)).ok);
  assert.ok(!checkNote('It was at F7 all along').ok);
  assert.ok(!checkNote(' ').ok);
  assert.ok(!checkNote('x'.repeat(81)).ok);
  assert.deepEqual(checkNote('  Clever   riddle. '), { ok: true, note: 'Clever riddle.' });
  assert.ok((await sign(store, cache.id, 'bob', 'Clever riddle.', NOON)).ok);
  const book = await logbook(store, cache.id, 'bob', NOON);
  assert.deepEqual(book?.entries.map((e) => [e.username, e.place, e.first, e.note, e.title?.name]), [['bob', 1, true, 'Clever riddle.', 'First to Find']]);
  assert.deepEqual(await signature(store, cache.id, 'bob'), { note: 'Clever riddle.', place: 1 });
  // Signing again replaces the line, and counts as one logbook signed.
  assert.ok((await sign(store, cache.id, 'bob', 'Took me two days.', NOON)).ok);
  assert.equal((await meFor(store, 'bob', NOON)).signed, 1);

  // Ann's shelf: the cache, how it is doing, and the last line signed. It never tells a visitor where the cache is.
  const shelf = async (viewer: string | null) => (await playerPage(store, 'ann', viewer, NOON))?.caches ?? [];
  assert.deepEqual((await shelf('ann')).map((k) => [k.cache.id, k.island, k.number, k.latest, k.cache.cell]), [[cache.id, home.site.name, 0, { by: 'bob', note: 'Took me two days.' }, cache.cell]]);
  // Her page says where her island is, so anyone can sail there.
  assert.deepEqual((await playerPage(store, 'ann', 'cat', NOON))?.isle, { id: cache.sid, name: home.site.name });
  assert.equal((await playerPage(store, 'bob', 'cat', NOON))?.isle, null);
  assert.equal((await shelf('cat'))[0]?.cache.cell, null, 'somebody who hasn’t found it isn’t told where it is');
  assert.equal((await shelf(null))[0]?.cache.cell, null);
  assert.equal((await shelf('bob'))[0]?.cache.found, true);
  assert.equal(await playerPage(store, 'nobody', 'bob', NOON), null);

  // Nine more finders. The tenth fills the page, and Ann hears of it and of what her royalties earned.
  let tenth: string[] = [];
  for (let i = 1; i < LOGBOOK_PAGE; i++) {
    const out = await seek(store, `f${i}`, cache, NOON);
    assert.ok(out.ok);
    if (out.ok) tenth = out.badges;
  }
  assert.ok(tenth.includes('closer'));
  const news = (await look(store, DAY, 1, 'ann', NOON, true)).news;
  assert.deepEqual([news?.finds, news?.royalties], [LOGBOOK_PAGE, LOGBOOK_PAGE]);
  assert.deepEqual([...(news?.titles ?? [])].sort(), ['full', 'royal']);
  assert.equal((await look(store, DAY, 1, 'ann', NOON, true)).news, null, 'told once');
  assert.equal((await shelf('ann'))[0]?.cache.gone, false, 'a cache with a full page stays buried');
  assert.equal((await meFor(store, 'ann', NOON)).title?.text, 'Well Hidden · 10 royalties');

  // A moderator can remove what a player wrote, and a player who deletes their data takes their lines with them.
  assert.ok((await sign(store, cache.id, 'f1', 'Thanks for the cache!', NOON)).ok);
  await scrub(store, 'f1');
  assert.equal((await logbook(store, cache.id, null, NOON))?.entries.find((e) => e.username === 'f1')?.note, null);
  assert.equal((await shelf('ann'))[0]?.latest, null);
  await forget(store, 'bob', [DAY]);
  assert.deepEqual(await store.hGetAll(`notes:${cache.id}`), {});
});

test('what the Keeper’s caches hold is decided by the island’s own number: three different things, better for harder riddles', () => {
  assert.equal(KEEPSAKES.length, 24, 'the top rung of the keepsakes ladder says 24');
  assert.equal(new Set(KEEPSAKES.map((k) => k.id)).size, KEEPSAKES.length);
  assert.deepEqual(keepsakesFor(12345, 3), keepsakesFor(12345, 3));
  const seen = new Set<string>();
  const rare = [0, 0, 0];
  const ISLANDS = 4000;
  for (let salt = 1; salt <= ISLANDS; salt++) {
    const held = keepsakesFor(salt * 2654435761, 3);
    assert.equal(new Set(held).size, 3, 'no two caches on an island hold the same thing');
    held.forEach((id, i) => {
      assert.ok(isKeepsake(id));
      seen.add(id);
      if (isRare(id)) rare[i]!++;
    });
  }
  assert.equal(seen.size, KEEPSAKES.length, 'every keepsake turns up somewhere');
  // The share of rare ones follows the odds for each riddle, give or take.
  rare.forEach((n, i) => assert.ok(Math.abs(n / ISLANDS - ODDS[i]!.rare) < 0.03, `riddle ${i + 1}: ${n} rare in ${ISLANDS}`));
});

test('a find turns up the cache’s keepsake: the same one for everybody, counted once, and not told to anyone who hasn’t found it', async () => {
  const store = memoryStore();
  await openSite(store, DAY, 1, NOON);
  const keepers = await truth(store, DAY);
  const holds = keepers.map((k) => k.holds);
  assert.ok(holds.every(isKeepsake));

  // Before finding anything, a player is told only whether a cache holds something rare.
  for (const c of (await look(store, DAY, 1, 'ann', NOON)).caches) {
    assert.equal(c.holds, null);
    assert.equal(c.rare, isRare(keepers.find((k) => k.id === c.id)!.holds));
  }

  const one = await dig(store, DAY, 1, 'ann', keepers[0]!.cell, null, NOON);
  assert.ok(one.ok);
  if (!one.ok) return;
  assert.deepEqual(one.found[0]?.inside, { id: holds[0], fresh: true, count: 1, kinds: 1 });
  assert.equal(one.seen.caches.find((c) => c.id === keepers[0]!.id)?.holds, holds[0], 'she is told what the cache she found held');
  assert.equal(one.seen.caches.find((c) => c.id === keepers[1]!.id)?.holds, null);
  assert.deepEqual([one.seen.me?.kinds, one.seen.me?.keeps], [1, { [holds[0]!]: 1 }]);

  // Bob finds the same cache and gets the same thing.
  const bob = await dig(store, DAY, 1, 'bob', keepers[0]!.cell, null, NOON);
  assert.ok(bob.ok);
  if (bob.ok) assert.equal(bob.found[0]?.inside?.id, holds[0]);

  // A cache hidden by a player holds nothing.
  const hers = await bury(store, 'cat');
  const theirs = await seek(store, 'ann', hers, NOON);
  assert.ok(theirs.ok);
  if (theirs.ok) assert.equal(theirs.found[0]?.inside, null);

  // Another of the same thing is a second one of it, not a new kind.
  const next = '2026-11-24';
  await openSite(store, next, 2, NOON + DAY_MS);
  const [again] = await truth(store, next);
  await store.hSet(`cache:${again!.id}`, { holds: holds[0]! });
  const two = await dig(store, next, 2, 'ann', again!.cell, null, NOON + DAY_MS);
  assert.ok(two.ok);
  if (two.ok) assert.deepEqual(two.found[0]?.inside, { id: holds[0], fresh: false, count: 2, kinds: 1 });

  // Anyone can see what a player holds. Deleting their data takes it away.
  assert.deepEqual((await playerPage(store, 'ann', 'bob', NOON))?.player.keeps, { [holds[0]!]: 2 });
  await forget(store, 'ann', [DAY, next]);
  assert.deepEqual(await store.hGetAll('keeps:ann'), {});
});

test('the world map says which islands hold something rare this player hasn’t found', async () => {
  const store = memoryStore();
  // Open islands until one holds something rare (about one in three does).
  let sid = '';
  let rare: { id: string; cell: number } | undefined;
  for (let i = 0; i < 300 && !rare; i++) {
    sid = `test-${i}`;
    await openSite(store, sid, 0, NOON);
    rare = (await truth(store, sid)).find((k) => isRare(k.holds));
  }
  assert.ok(rare, 'an island with something rare');
  if (!rare) return;
  const list = [{ id: sid, number: 0 }];
  assert.equal((await atlas(store, list, 'ann', NOON))[0]?.rare, true);
  assert.equal((await look(store, sid, 0, 'ann', NOON)).caches.find((c) => c.id === rare.id)?.rare, true);
  // An island can hold more than one rare thing: she digs up every one of them.
  for (const k of (await truth(store, sid)).filter((t) => isRare(t.holds))) assert.ok((await dig(store, sid, 0, 'ann', k.cell, null, NOON)).ok);
  assert.equal((await atlas(store, list, 'ann', NOON))[0]?.rare, false, 'found, so nothing rare is left there for her');
  assert.equal((await atlas(store, list, 'bob', NOON))[0]?.rare, true);
});

test('riddles are trimmed and length-checked, and can’t just name the square', () => {
  assert.deepEqual(checkRiddle('  Where   the gulls\n sleep  '), { ok: true, riddle: 'Where the gulls sleep' });
  assert.ok(!checkRiddle('short').ok);
  assert.ok(!checkRiddle('x'.repeat(200)).ok);
  assert.ok(!checkRiddle('It is buried at F7, go and get it').ok);
  assert.ok(!checkRiddle('look under q18 for the prize').ok);
  assert.ok(checkRiddle('Walk 3 paces from the old well, then 12 more').ok);
  assert.ok(checkRiddle('A 4 pace walk east of the door nobody locks').ok);
});

test('the world map shows each island only as far as this player has charted it', async () => {
  const store = memoryStore();
  const yesterday = '2026-11-22';
  const list = [
    { id: yesterday, number: 1 },
    { id: DAY, number: 2 },
  ];
  await openSite(store, DAY, 2, NOON);
  const [target] = await truth(store, DAY);
  await dig(store, DAY, 2, 'ann', target!.cell, null, NOON);
  const world = await atlas(store, list, 'ann', NOON);
  assert.deepEqual(world.map((i) => [i.number, i.found, i.caches, i.today]), [[1, 0, 3, false], [2, 1, 3, true]]);
  assert.ok([...world[0]!.tiles].every((ch) => ch === '~' || ch === '#'), 'an island never visited is all fog');
  assert.equal([...world[1]!.tiles].filter((ch) => ch !== '~' && ch !== '#').length > 0, true);
  assert.equal(world[1]!.diggers, 1);
});

test('islands on the world map never crowd each other and never move', () => {
  const spots = Array.from({ length: 60 }, (_, i) => spotOf(i + 1));
  assert.deepEqual(spots[0], { x: 0, y: 0 });
  for (let a = 0; a < spots.length; a++) {
    for (let b = a + 1; b < spots.length; b++) {
      const dx = Math.abs(spots[a]!.x - spots[b]!.x);
      const dy = Math.abs(spots[a]!.y - spots[b]!.y);
      assert.ok(dx >= 104 || dy >= 140, `islands ${a + 1} and ${b + 1} overlap`);
    }
  }
  assert.deepEqual(spotOf(7), spotOf(7));
});

test('uncovering a thing shows its paint, and a thing the old chart leaves out shows only once it is uncovered', async () => {
  const store = memoryStore();
  const { site } = await openSite(store, DAY, 1, NOON);
  const painted = site.landmarks.find((l) => l.tint && !l.hidden)!;
  const secret = site.landmarks.find((l) => l.hidden)!;
  const before = await look(store, DAY, 1, 'ann', NOON);
  assert.equal(before.site.landmarks.find((l) => l.cell === painted.cell)?.tint, undefined, 'under the fog the chart draws it in ink');
  assert.equal(before.site.landmarks.find((l) => l.cell === secret.cell), undefined);

  assert.ok((await dig(store, DAY, 1, 'ann', painted.cell, null, NOON)).ok);
  assert.ok((await dig(store, DAY, 1, 'ann', secret.cell, null, NOON)).ok);
  const after = await look(store, DAY, 1, 'ann', NOON);
  assert.equal(after.site.landmarks.find((l) => l.cell === painted.cell)?.tint, painted.tint);
  assert.equal(after.site.landmarks.find((l) => l.cell === secret.cell)?.kind, secret.kind);
  // She is told it was off the chart, which she knows: it wasn't there before she dug. Nothing on the chart is marked.
  assert.deepEqual(after.site.landmarks.filter((l) => l.hidden).map((l) => l.cell), [secret.cell]);
  // Nobody else learns anything from that.
  const other = await look(store, DAY, 1, 'bob', NOON);
  assert.equal(other.site.landmarks.length, (await openSite(store, DAY, 1, NOON)).site.landmarks.filter((l) => !l.hidden).length);
  assert.ok(other.site.landmarks.every((l) => l.tint === undefined));
});

test('every thing has a plain name and somewhere to stand', () => {
  for (const kind of LANDMARK_KINDS) assert.ok(THINGS[kind].name.length > 2 && THINGS[kind].home.length > 0 !== byHand(kind), kind);
  // The props placed by hand have no home. They are the last five kinds: a field guide is kept by position, so new kinds only ever go on the end.
  assert.deepEqual(LANDMARK_KINDS.filter(byHand), ['table', 'chair', 'footprints', 'headstone', 'arrowsign']);
  assert.deepEqual(LANDMARK_KINDS.slice(-5), ['table', 'chair', 'footprints', 'headstone', 'arrowsign']);
});

test('every island in the bank has an easy, a tricky and a hard riddle, each buried on land: in open ground or under a thing', () => {
  assert.ok(BANK.length >= 31, 'a month of islands');
  assert.equal(new Set(BANK.map((b) => b.seed)).size, BANK.length, 'no island twice');
  const texts = new Set<string>();
  for (const island of BANK) {
    // The island as it is kept in the bank, not as the generator would grow it today.
    const site = siteOf(island.seed);
    assert.equal(site.tiles, island.tiles);
    assert.deepEqual(island.riddles.map((r) => r.level), [1, 2, 3]);
    // The scene the Keeper set stands on free land, and nothing shares a square. What is written is written on a thing.
    const squares = site.landmarks.flatMap((l) => footprint(l));
    assert.equal(new Set(squares).size, squares.length, `${island.name}: two things share a square`);
    for (const l of island.scene ?? []) for (const c of footprint(l)) assert.ok(isLand(site.tiles, c), `${island.name}: a thing of the scene stands in water`);
    for (const cell of Object.keys(island.words ?? {})) assert.ok(site.landmarks.some((l) => l.cell === Number(cell) && l.says), `${island.name}: words on nothing`);
    assert.equal(new Set(island.riddles.map((r) => r.cell)).size, 3, 'three different squares');
    // Three digs clear an island. Sealed writing costs a dig to uncover, so a cache is always buried under the thing
    // that carries it: the dig that reads the writing finds a cache too.
    for (const l of site.landmarks) if (l.sealed) assert.ok(island.riddles.some((r) => footprint(l).includes(r.cell)), `${island.name}: sealed writing with no cache under it`);
    for (const r of island.riddles) {
      assert.ok(isLand(site.tiles, r.cell), r.riddle);
      // Short enough to read above the map, and it never names its square.
      assert.ok(r.riddle.length <= 130, `${r.riddle.length} letters: ${r.riddle}`);
      assert.ok(checkRiddle(r.riddle).ok, r.riddle);
      assert.ok(!/[:;—–]/.test(r.riddle), r.riddle);
      texts.add(r.riddle);
    }
  }
  assert.equal(texts.size, BANK.length * 3, 'no riddle twice');
});

test('a finder has one star a day for a riddle they solved: it pays its writer a royalty, reaches the same hider once a week, and the day’s most-starred riddle is crowned', async () => {
  const store = memoryStore();
  await openSite(store, DAY, 1, NOON);
  const keepers = await truth(store, DAY);
  const a = await bury(store, 'hid');
  const b = await bury(store, 'other');
  for (const who of ['bob', 'cat']) assert.ok((await seek(store, who, a, NOON)).ok);
  assert.ok((await seek(store, 'bob', b, NOON)).ok);

  // Only a riddle a player wrote, only once it is solved, and never your own.
  assert.ok(!(await star(store, keepers[0]!.id, 'bob', NOON)).ok, 'the Keeper’s riddles take no stars');
  assert.ok(!(await star(store, a.id, 'dan', NOON)).ok, 'not before finding it');
  assert.ok(!(await star(store, a.id, 'hid', NOON)).ok, 'not your own');

  assert.equal((await meFor(store, 'bob', NOON)).starLeft, true);
  const given = await star(store, a.id, 'bob', NOON);
  assert.ok(given.ok);
  if (given.ok) assert.equal(given.cache.stars, 1);
  // Two finds and a star: three royalties.
  const hid = await meFor(store, 'hid', NOON);
  assert.deepEqual([hid.royalties, hid.stars], [3, 1]);
  assert.equal((await ranks(store, 'hiders', null, NOON)).rows[0]?.points, 3);
  // One a day.
  assert.equal((await meFor(store, 'bob', NOON)).starLeft, false);
  assert.ok(!(await star(store, b.id, 'bob', NOON)).ok, 'today’s star is spent');
  assert.ok(!(await star(store, a.id, 'bob', NOON)).ok, 'and a riddle takes one star from a player');
  // The finder's view says which riddle has their star, and the hider is told once.
  const view = await look(store, a.sid, 0, 'bob', NOON);
  assert.deepEqual(view.caches.filter((c) => c.starred).map((c) => c.id), [a.id]);
  assert.equal(view.caches.find((c) => c.id === a.id)?.stars, 1);
  assert.equal((await look(store, a.sid, 0, 'cat', NOON)).caches.find((c) => c.id === a.id)?.starred, false);
  const news = (await look(store, DAY, 1, 'hid', NOON, true)).news;
  assert.deepEqual([news?.finds, news?.royalties, news?.stars], [2, 3, 1]);
  assert.equal((await look(store, DAY, 1, 'hid', NOON, true)).news, null);

  // The next day (the same week) bob has a new star, but not for the same hider. Being
  // turned away doesn't spend it: it can still go to somebody else's riddle.
  const tuesday = NOON + DAY_MS;
  const c = await bury(store, 'hid', 1, tuesday);
  assert.ok((await seek(store, 'bob', c, tuesday)).ok);
  assert.ok(!(await star(store, c.id, 'bob', tuesday)).ok, 'a star reaches the same hider once a week');
  assert.ok((await star(store, b.id, 'bob', tuesday)).ok);
  assert.equal((await meFor(store, 'hid', tuesday)).royalties, 3, 'and nothing was paid for the star that was refused');

  // Monday's most-starred riddle is crowned once Monday is over, by whoever asks first.
  assert.equal(await crown(store, DAY, NOON), null, 'not while the day is still running');
  const won = await crown(store, DAY, tuesday);
  assert.equal(won?.id, a.id);
  assert.equal(await crown(store, DAY, tuesday), null, 'only once');
  assert.equal((await getCache(store, a.id))?.laurel, DAY);
  assert.ok((await meFor(store, 'hid', tuesday)).badges.includes('laureate'));
  assert.equal((await look(store, a.sid, 0, 'cat', tuesday)).caches.find((k) => k.id === a.id)?.laurel, true);
  // A day nobody gave a star has no riddle of the day.
  assert.equal(await crown(store, '2026-11-20', tuesday), null);

  // The riddles board: a week of stars, under the latest riddle of the day.
  const board = await praised(store, 'bob', tuesday);
  assert.equal(board.laurel?.cache.id, a.id);
  assert.deepEqual(board.rows.map((r) => `${r.cache.id}:${r.stars}`).sort(), [`${a.id}:1`, `${b.id}:1`].sort());
  assert.ok(board.rows.every((r) => r.island !== '' && r.cache.found));
  assert.deepEqual(board.rows.map((r) => r.cache.site).sort(), [a.sid, b.sid].sort(), 'each says which island it is on');
  const stranger = await praised(store, 'dan', tuesday);
  assert.ok(stranger.rows.length === 2 && stranger.rows.every((r) => r.cache.cell === null && !r.cache.found), 'it gives no positions away');

  // Forgetting the finder takes their name off the stars they gave. The riddle keeps its count.
  await forget(store, 'bob', [DAY, '2026-11-24']);
  assert.equal((await getCache(store, a.id))?.stars, 1);
  assert.equal((await look(store, a.sid, 0, 'bob', tuesday)).caches.some((k) => k.starred), false);
});

test('a title has a tier, and its flair on Reddit says so: a mark for its kind, a star for each tier above the first, a crown and gold at the top', () => {
  const none = { finds: 0, firsts: 0, hides: 0, royalties: 0, streak: 0, best: 0, sweeps: 0, signed: 0, kinds: 0, stars: 0 };
  const worn = (stats: Partial<typeof none>, wear: string) => wornTitle({ ...none, ...stats }, ['dig', 'hattrick'], wear)!;
  assert.deepEqual([worn({ finds: 1 }, 'finds').tier, worn({ finds: 1 }, 'finds').flair], [1, '⛏️ Finder · 1 find']);
  assert.deepEqual([worn({ finds: 12 }, 'finds').tier, worn({ finds: 12 }, 'finds').flair], [2, '⛏️ Seasoned · 12 finds ★']);
  assert.deepEqual([worn({ finds: 61 }, 'finds').tier, worn({ finds: 61 }, 'finds').flair], [3, '⛏️ Pathfinder · 61 finds ★★']);
  assert.deepEqual([worn({ finds: 150 }, 'finds').tier, worn({ finds: 150 }, 'finds').flair], [4, '👑 Old Salt · 150 finds ★★★']);
  assert.equal(worn({}, 'hattrick').flair, '👑 Hat Trick ★★★');
  assert.equal(worn({}, 'dig').flair, '⭐ Digger');
  // Gold is the top tier's, whatever the kind. Below it each kind keeps its own colour.
  assert.deepEqual(titleLook(worn({ best: 30 }, 'streak')), GILT);
  assert.deepEqual(titleLook(worn({ best: 14 }, 'streak')), TITLE_COLOURS.streak);
  assert.equal(new Set(Object.values(TITLE_COLOURS).map((c) => c.bg)).size, Object.keys(TITLE_COLOURS).length);
  assert.ok(Object.values(TITLE_COLOURS).every((c) => c.bg !== GILT.bg));
  // Every ladder starts low and ends at the top tier, and never steps down on the way.
  for (const l of LADDERS) {
    const tiers = l.rungs.map((r) => r.tier);
    assert.equal(tiers.at(-1), 4, l.id);
    assert.ok(tiers.every((t, i) => i === 0 || t >= tiers[i - 1]!), l.id);
  }
});

test('a dig adds every kind of thing it brings out of the fog to the player’s field guide, once', async () => {
  const store = memoryStore();
  const meta = await openSite(store, DAY, 1, NOON);
  const caches = await truth(store, DAY);
  const empty = bare(meta.site.tiles, caches);
  const stands = standing(meta.site.landmarks);
  /** The kinds of thing a hole at `cell` brings out. */
  const lit = (cell: number): string[] => [...new Set(meta.site.landmarks.filter((l) => footprint(l).some((c) => around(cell).includes(c))).map((l) => l.kind))];
  const beside = empty.find((c) => !stands.has(c) && lit(c).length > 0)!;
  const nothing = empty.find((c) => lit(c).length === 0 && around(c).every((n) => !around(beside).includes(n)))!;

  const first = await dig(store, DAY, 1, 'ann', beside, null, NOON);
  assert.ok(first.ok);
  if (!first.ok) return;
  assert.deepEqual([...first.guide.fresh].sort(), lit(beside).sort());
  assert.equal(first.guide.total, lit(beside).length);
  assert.equal(first.seen.me?.seen, lit(beside).length);
  // The card says which: a character for every kind there is, in order.
  const card = first.seen.me!.guide;
  assert.equal(card.length, LANDMARK_KINDS.length);
  LANDMARK_KINDS.forEach((k, i) => assert.equal(card[i], lit(beside).includes(k) ? '1' : '0', k));

  const bare2 = await dig(store, DAY, 1, 'ann', nothing, null, NOON);
  assert.ok(bare2.ok);
  if (bare2.ok) assert.deepEqual(bare2.guide, { fresh: [], total: lit(beside).length }, 'a hole that brings out nothing adds nothing');

  // A second hole beside the same thing brings out nothing she hasn't got.
  const again = empty.find((c) => c !== beside && !stands.has(c) && lit(c).length > 0 && lit(c).every((k) => lit(beside).includes(k)));
  if (again !== undefined) {
    const second = await dig(store, DAY, 1, 'ann', again, null, NOON);
    assert.ok(second.ok);
    if (second.ok) assert.deepEqual(second.guide.fresh, []);
  }
  // The guide is each player's own, anyone may read it, and it goes when they are forgotten.
  const bob = await dig(store, DAY, 1, 'bob', beside, null, NOON);
  assert.ok(bob.ok);
  if (bob.ok) assert.equal(bob.guide.fresh.length, lit(beside).length);
  assert.equal((await playerPage(store, 'ann', 'bob', NOON))?.player.seen, lit(beside).length);
  await forget(store, 'ann', [DAY]);
  assert.equal((await look(store, DAY, 1, 'ann', NOON)).me?.seen, 0);

  // Its ladder: fifteen kinds make a Sightseer.
  const ladder = LADDERS.find((l) => l.id === 'guide')!;
  assert.deepEqual(ladder.rungs.map((r) => r.need), [15, 50, 120, 240]);
  const stats = { finds: 0, firsts: 0, hides: 0, royalties: 0, streak: 0, best: 0, sweeps: 0, signed: 0, kinds: 0, stars: 0, seen: 15, charted: 0 };
  assert.ok(heldTitles(stats, []).includes('guide15'));
  assert.ok(ladder.rungs[3]!.need <= LANDMARK_KINDS.length, 'the top of the ladder can be reached');
});

test('whoever uncovers a square first has charted it, and an island carries the name of whoever charted most of it', async () => {
  const store = memoryStore();
  const meta = await openSite(store, DAY, 1, NOON);
  const caches = await truth(store, DAY);
  const empty = bare(meta.site.tiles, caches);
  const land = (cell: number): number => around(cell).filter((c) => isLand(meta.site.tiles, c)).length;
  // Holes well inland and well apart: each uncovers nine squares of land that no other does.
  const spots: number[] = [];
  for (const c of empty) if (land(c) === 9 && spots.every((o) => Math.abs(xOf(o) - xOf(c)) >= 3 || Math.abs(yOf(o) - yOf(c)) >= 3)) spots.push(c);
  assert.ok(spots.length >= 8, 'room to dig apart');

  assert.equal((await look(store, DAY, 1, 'ann', NOON)).chief, null, 'nobody’s name on an island nobody has dug');
  const one = await dig(store, DAY, 1, 'ann', spots[0]!, null, NOON);
  assert.ok(one.ok);
  if (!one.ok) return;
  assert.equal(one.charted, 9);
  assert.deepEqual(one.seen.chief, { username: 'ann', squares: 9 });
  assert.equal(one.seen.me?.charted, 9);

  // The same ground a second time is nobody's first.
  const late = await dig(store, DAY, 1, 'bob', spots[0]!, null, NOON);
  assert.ok(late.ok);
  if (late.ok) assert.equal(late.charted, 0);
  // Bob charts more elsewhere, and the island is his.
  await dig(store, DAY, 1, 'bob', spots[1]!, null, NOON);
  const more = await dig(store, DAY, 1, 'bob', spots[2]!, null, NOON);
  assert.ok(more.ok);
  if (more.ok) assert.deepEqual(more.seen.chief, { username: 'bob', squares: 18 });
  assert.deepEqual((await atlas(store, [{ id: DAY, number: 1 }], 'ann', NOON))[0]!.chief, { username: 'bob', squares: 18 }, 'and the world map says so');

  // A player a moderator took off the boards doesn't have their name on the map either.
  await bar(store, 'bob', NOON);
  assert.deepEqual((await look(store, DAY, 1, 'ann', NOON)).chief, { username: 'ann', squares: 9 });
  await unbar(store, 'bob');

  // On the Map: the name is theirs with more squares than an island's own three digs can chart. So it takes
  // coming back with spare digs: two the next day, and the third the day after.
  assert.ok(CHIEF_MIN > DIGS_PER_ISLAND * 9);
  const next = NOON + DAY_MS;
  let earned: string[] = [];
  for (const [i, spot] of [spots[3]!, spots[4]!, spots[5]!].entries()) {
    const out = await dig(store, DAY, 1, 'bob', spot, null, i < SPARES_PER_DAY ? next : next + DAY_MS);
    assert.ok(out.ok);
    if (out.ok) earned = [...earned, ...out.badges];
    assert.equal(earned.includes('onmap'), 18 + (i + 1) * 9 >= CHIEF_MIN, `after ${18 + (i + 1) * 9} squares`);
  }
  assert.ok(earned.includes('onmap'));

  // Forgotten, their squares are nobody's again and their name comes off.
  await forget(store, 'bob', [DAY, '2026-11-24']);
  assert.deepEqual((await look(store, DAY, 1, 'ann', NOON)).chief, { username: 'ann', squares: 9 });
  const fresh = await dig(store, DAY, 1, 'cat', spots[1]!, null, NOON);
  assert.ok(fresh.ok);
  if (fresh.ok) assert.equal(fresh.charted, 9);
});

test('an island dressed as one of the newer worlds keeps its land, its water and where everything stands', () => {
  const worn = new Map<string, number>();
  for (const island of BANK) {
    const site = siteOf(island.seed);
    assert.equal(site.tiles, island.tiles);
    assert.deepEqual(site.pools, island.pools);
    assert.deepEqual(site.rivers, island.rivers);
    const dress = DRESS[island.seed];
    if (!dress) {
      assert.equal(site.theme, island.theme);
      // What it grew with comes first, as it was. The scene the Keeper set on it comes after.
      const grew = site.landmarks.slice(0, island.landmarks.length);
      assert.deepEqual(grew.map((l) => [l.cell, l.kind, l.tint, l.west, l.hidden]), island.landmarks.map((l) => [l.cell, l.kind, l.tint, l.west, l.hidden]));
      continue;
    }
    assert.equal(site.theme, dress.theme);
    worn.set(dress.theme, (worn.get(dress.theme) ?? 0) + 1);
    // Whatever was swapped stands on the same squares as what it replaced.
    for (const was of island.landmarks) {
      const now = site.landmarks.find((l) => l.cell === was.cell && footprint(l).length === footprint(was).length);
      assert.ok(now, `island ${island.seed}: nothing stands where the ${was.kind} stood`);
      assert.deepEqual(footprint(now).sort(), footprint(was).sort());
      assert.equal(Boolean(now.hidden), Boolean(was.hidden));
    }
    // What was added stands on free land, and nothing shares a square.
    const squares = site.landmarks.flatMap((l) => [...footprint(l), ...openIn(l)]);
    assert.equal(new Set(squares).size, squares.length, `island ${island.seed}: two things share a square`);
    for (const l of site.landmarks) if (l.kind !== 'bridge') assert.ok(footprint(l).every((c) => isLand(site.tiles, c)), `island ${island.seed}: ${l.kind} is in the water`);
    // And every riddle's square is still land: open ground, or the ground under a thing.
    for (const r of island.riddles) assert.ok(isLand(site.tiles, r.cell), `island ${island.seed}: a riddle's square is in the water`);
  }
  for (const world of ['frost', 'volcano', 'jungle', 'desert', 'haunted']) assert.ok((worn.get(world) ?? 0) >= 2, `${world} is worn by ${worn.get(world) ?? 0} islands`);
});

test('one line comes out of a logbook, as when its comment is deleted on Reddit, and its writer is still a finder', async () => {
  const store = memoryStore();
  await openSite(store, DAY, 1, NOON);
  const [target] = await truth(store, DAY);
  assert.ok((await dig(store, DAY, 1, 'ann', target!.cell, null, NOON)).ok);
  assert.ok((await dig(store, DAY, 1, 'bob', target!.cell, null, NOON + 1000)).ok);
  assert.ok((await sign(store, target!.id, 'ann', 'Under the big tree', NOON + 2000)).ok);
  assert.ok((await sign(store, target!.id, 'bob', 'Second but happy', NOON + 3000)).ok);
  await unsign(store, target!.id, 'bob');
  const book = await logbook(store, target!.id, 'ann', NOON + 4000);
  assert.deepEqual(
    book?.entries.map((e) => [e.username, e.note]),
    [
      ['ann', 'Under the big tree'],
      ['bob', null],
    ]
  );
  assert.equal(await signature(store, target!.id, 'bob'), null);
  assert.deepEqual(await signature(store, target!.id, 'ann'), { note: 'Under the big tree', place: 1 });
});
