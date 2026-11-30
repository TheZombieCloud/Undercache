import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blind, isleOf, reading, sweeper, tapMonth } from './bots.ts';
import type { Buried, Refill } from './bots.ts';
import { PICKS, dig, getCache, hide, offer, openSite, picks, settle, siteOf } from './engine.ts';
import { BANK } from './bank.ts';
import { memoryStore } from './memory.ts';
import { ring, ringBefore } from './ring.ts';
import { DIGS_PER_ISLAND, EARSHOT, POINTS, SPARES_PER_DAY } from './rules.ts';
import { CELLS, isLand, rng } from './site.ts';

/*
 * The game has to stay hard for a player who doesn't read. These tests fail if a
 * change to the rules or the islands lets one find caches nearly as fast as someone
 * who solves the riddles. `npm run balance` prints the full table.
 */

const ISLANDS = 150;
const RULES = { keeper: EARSHOT, player: 0 };

const islands = () =>
  Array.from({ length: ISLANDS }, (_, i) => {
    // The bank's islands, each played many times over by bots that start in different places.
    const island = BANK[i % BANK.length]!;
    const site = siteOf(island.seed);
    const land: number[] = [];
    for (let c = 0; c < CELLS; c++) if (isLand(site.tiles, c)) land.push(c);
    // Only the easy cache puts a number on a hole; the other two are there to be dug on, like a player's.
    const keepers: Buried[] = island.riddles.map((r) => ({ cell: r.cell, keeper: r.level === 1 }));
    return { site, land, keepers, rand: rng(77 + i) };
  });

test('following the numbers without reading finds one of the Keeper’s caches on about half of first days, not all of them', () => {
  let lucky = 0;
  let first = 0;
  for (const { land, keepers, rand } of islands()) {
    const found = sweeper(land, keepers, RULES, 60, rand);
    if (found.some((f) => f.dig <= DIGS_PER_ISLAND)) lucky++;
    first += found[0]?.dig ?? 60;
  }
  assert.ok(lucky / ISLANDS < 0.65, `a find on ${Math.round((100 * lucky) / ISLANDS)}% of first days`);
  assert.ok(first / ISLANDS > DIGS_PER_ISLAND * 0.9, `first find after ${(first / ISLANDS).toFixed(1)} digs`);
});

test('digging at random almost never finds anything', () => {
  let lucky = 0;
  for (const { land, keepers, rand } of islands()) if (blind(land, keepers, DIGS_PER_ISLAND, rand).length > 0) lucky++;
  assert.ok(lucky / ISLANDS < 0.12, `a find on ${Math.round((100 * lucky) / ISLANDS)}% of days`);
});

test('tapping the things the chart shows without reading finds few caches, because an island’s digs don’t come back and going back is one small count a day', () => {
  const isles = BANK.map((b) => isleOf(siteOf(b.seed), b.riddles));
  /** The share of a month's caches a player finds who taps things and never reads, over many months. */
  const share = (refill: Refill): number => {
    let found = 0;
    let of = 0;
    for (let run = 0; run < 40; run++) {
      const month = tapMonth(isles, 30, refill, rng(900 + run));
      found += month.found;
      of += month.of;
    }
    return found / of;
  };
  const pct = (n: number) => `${Math.round(100 * n)}%`;
  const rules = share({ own: DIGS_PER_ISLAND, daily: 0, spare: SPARES_PER_DAY });
  assert.ok(rules < 0.18, `${pct(rules)} of a month’s caches under the rules as they are`);
  // Why an island's digs are not given back every day: the same player would then find most of the caches, about as
  // many as somebody who solves two riddles in three.
  const everyDay = share({ own: DIGS_PER_ISLAND, daily: DIGS_PER_ISLAND, spare: 0 });
  assert.ok(everyDay > 0.5, `${pct(everyDay)} if every island gave its digs back each day`);
  assert.ok(everyDay > 4 * rules);
});

test('players who bury caches for each other gain no more than one honest find a day, and two royalties each a week: one for the find, one for a star', async () => {
  for (const accomplices of [1, 5, 12]) {
    const week = await ring(accomplices);
    // However many accounts feed it, the leader scores one player's cache a day: what anyone gets for solving one riddle.
    assert.equal(week.points, 7 * POINTS.find, `${accomplices} accomplices: ${week.points} points`);
    // Each accomplice is worth a royalty for finding the leader's cache and one for starring its riddle, once a week, however many days they keep at it.
    assert.equal(week.royalties, accomplices * 2, `${accomplices} accomplices: ${week.royalties} royalties`);
    assert.ok(ringBefore(accomplices) > 3 * week.points, 'the first scoring rules paid a ring several times as much');
  }
});

test('the engine and the bots agree on what a hole says', async () => {
  const store = memoryStore();
  const day = '2026-11-23';
  const now = Date.parse(day) + 3_600_000;
  const meta = await openSite(store, day, 1, now);
  // Only the Keeper's easy cache puts a number on a hole.
  const keepers: Buried[] = [];
  const taken: number[] = [];
  for (const { member } of await store.zRange(`caches:${day}`, 0, -1)) {
    const cache = (await getCache(store, member))!;
    taken.push(cache.cell);
    if (cache.level === 1) keepers.push({ cell: cache.cell, keeper: true });
  }
  const land = [...Array(CELLS).keys()].filter((c) => isLand(meta.site.tiles, c) && !taken.includes(c));
  for (let i = 0; i < 20; i++) {
    const cell = land[(i * 37) % land.length]!;
    const out = await dig(store, day, 1, `p${i}`, cell, null, now);
    assert.ok(out.ok);
    if (out.ok) assert.equal(out.near, reading(cell, keepers, RULES));
  }
});

/** A store that counts how often it is asked for anything. */
const counted = () => {
  let calls = 0;
  const store = new Proxy(memoryStore(), {
    get: (target, key, receiver) => {
      const value: unknown = Reflect.get(target, key, receiver);
      if (typeof value !== 'function') return value;
      return (...args: unknown[]): unknown => {
        calls++;
        return Reflect.apply(value, target, args);
      };
    },
  });
  return { store, calls: () => calls };
};

test('there is room for every hider, and offering a visitor some islands costs the same however many there are', async () => {
  const now = Date.parse('2026-11-23') + 3_600_000;
  const cost: number[] = [];
  for (const crowd of [15, 240]) {
    const { store, calls } = counted();
    // Everybody settles an island and buries a cache on it. Nobody is turned away for want of room.
    for (let i = 0; i < crowd; i++) {
      const name = `hider${i}`;
      await offer(store, name);
      const home = await settle(store, name, i % 3, now);
      assert.ok(home.ok);
      if (!home.ok) return;
      const { site } = await openSite(store, home.sid, 0, now);
      const spot = [...Array(CELLS).keys()].find((c) => isLand(site.tiles, c))!;
      assert.ok((await hide(store, name, spot, 'Room for one more, and one more after that.', now + i)).ok, `hider ${i} of ${crowd}`);
    }
    const before = calls();
    const shown = await picks(store, 'visitor', now + crowd);
    cost.push(calls() - before);
    assert.equal(shown.length, PICKS);
    assert.ok(shown.every((i) => i.unsolved === 1));
  }
  assert.equal(cost[1], cost[0], `${cost[0]} reads for 15 islands, ${cost[1]} for 240`);
  assert.ok(cost[0]! < 120, `${cost[0]} reads`);
});
