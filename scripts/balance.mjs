// How easy is the game for a player who never reads a riddle? Bots play real islands
// with the real Keeper's caches.
//
//   npm run balance              # the rules as they are
//   npm run balance -- all       # also other rules, to compare
//
// A cache hidden by a player turns up only for someone digging for it, so a bot that
// doesn't read can't find one at all. What is measured here is the Keeper's three.
import { blind, isleOf, sweeper, tapMonth } from '../src/shared/bots.ts';
import { BANK } from '../src/shared/bank.ts';
import { siteOf } from '../src/shared/engine.ts';
import { ring, ringBefore } from '../src/shared/ring.ts';
import { DIGS_PER_ISLAND, EARSHOT, POINTS, SPARES_PER_DAY, VISITS_PER_DAY } from '../src/shared/rules.ts';
import { CELLS, generateSite, isLand, rng, shuffled } from '../src/shared/site.ts';

const ISLANDS = 600;
/** Long enough to see every bot clear an island. */
const DIGS = 120;
const all = process.argv.includes('all');

/** `others`: caches hidden by players that this bot can also find (only under the old rules). */
const play = (others, bot) => {
  const sum = { land: 0, day1: 0, anyDay1: 0, first: 0, clear: 0, cleared: 0, perDay: 0 };
  for (let i = 0; i < ISLANDS; i++) {
    const island = BANK[i % BANK.length];
    const site = { tiles: island.tiles };
    const cells = [];
    for (let c = 0; c < CELLS; c++) if (isLand(site.tiles, c)) cells.push(c);
    sum.land += cells.length;
    const rand = rng(77 + i);
    const keepers = island.riddles.map((r) => ({ cell: r.cell, keeper: true }));
    const taken = new Set(keepers.map((k) => k.cell));
    const extra = shuffled(rand, cells.filter((c) => !taken.has(c)))
      .slice(0, others)
      .map((cell) => ({ cell, keeper: false }));
    const found = bot(cells, [...keepers, ...extra], DIGS, rand);
    const today = found.filter((f) => f.dig <= DIGS_PER_ISLAND).length;
    sum.day1 += today;
    if (today > 0) sum.anyDay1++;
    sum.first += found.length > 0 ? found[0].dig : DIGS;
    const mine = found.filter((f) => f.keeper);
    if (mine.length === 3) {
      sum.clear += mine[2].dig;
      sum.cleared++;
    }
    // What a week of going back adds: the island's own digs, then the day's spare digs, all spent here.
    sum.perDay += found.filter((f) => f.dig <= DIGS_PER_ISLAND + 6 * SPARES_PER_DAY).length;
  }
  return {
    land: sum.land / ISLANDS,
    day1: sum.day1 / ISLANDS,
    anyDay1: sum.anyDay1 / ISLANDS,
    first: sum.first / ISLANDS,
    clear: sum.cleared > 0 ? sum.clear / sum.cleared : NaN,
    perDay: sum.perDay / ISLANDS,
  };
};

const line = (label, r) =>
  console.log(
    [
      `  ${label}`.padEnd(46),
      `a find with the island's three digs: ${(100 * r.anyDay1).toFixed(0)}%`.padEnd(42),
      `first find after ${r.first.toFixed(1)} digs`.padEnd(28),
      `all three of the Keeper's after ${r.clear.toFixed(0)} digs`.padEnd(40),
      `${r.perDay.toFixed(2)} finds in a week of spending every spare dig there`,
    ].join(' | ')
  );

const land = play(0, () => []).land;
console.log(`${ISLANDS} islands, about ${land.toFixed(0)} squares of land each. ${DIGS_PER_ISLAND} digs on each island for good, and ${SPARES_PER_DAY} spare digs a day for going back.`);
console.log(`\nThe rules as they are (a hole shows a number within ${EARSHOT} steps of one of the Keeper's caches):`);
const rules = { keeper: EARSHOT, player: 0 };
line('follows the numbers, never reads a riddle', play(0, (cells, caches, digs, rand) => sweeper(cells, caches, rules, digs, rand)));
line('digs at random', play(0, (cells, caches, digs, rand) => blind(cells, caches, digs, rand)));
console.log(`  someone who reads the first riddle: one dig. It only needs a thing the old chart shows.`);
console.log(`  a cache hidden by a player: never, without looking for it. Guessing at one is about 1 in ${land.toFixed(0)} a dig, and a player has ${VISITS_PER_DAY} digs a day on other players' islands: about ${(land / 2 / VISITS_PER_DAY).toFixed(0)} days of them.`);

// Most of the Keeper's caches lie under a thing, and a dig on any square of a thing turns up what is under it.
// So the cheapest way to find one without reading is to tap the things the chart shows, a dig each.
{
  const isles = BANK.map((b) => isleOf(siteOf(b.seed), b.riddles));
  const RUNS = 60;
  const DAYS = 30;
  const month = (refill) => {
    const sum = { found: 0, of: 0, digs: 0 };
    for (let run = 0; run < RUNS; run++) {
      const m = tapMonth(isles, DAYS, refill, rng(900 + run));
      sum.found += m.found;
      sum.of += m.of;
      sum.digs += m.digs;
    }
    return { found: sum.found / RUNS, of: sum.of / RUNS, digs: sum.digs / RUNS };
  };
  console.log(`\nSomebody who never reads and taps the things the chart shows, a dig each, for ${DAYS} days with a new island each day:`);
  for (const [label, refill] of [
    [`the rules as they are (${DIGS_PER_ISLAND} on each island for good, ${SPARES_PER_DAY} spare a day)`, { own: DIGS_PER_ISLAND, daily: 0, spare: SPARES_PER_DAY }],
    ['three digs a day in all, the rule before', { own: 0, daily: 0, spare: 3 }],
    ['three on each island for good and no going back', { own: 3, daily: 0, spare: 0 }],
    ['three a day on every island, which is why digs do not refill', { own: 3, daily: 3, spare: 0 }],
  ]) {
    const r = month(refill);
    console.log([`  ${label}`.padEnd(66), `${r.found.toFixed(1)} of ${r.of.toFixed(0)} caches`.padEnd(20), `${r.digs.toFixed(0)} digs`].join(' | '));
  }
  console.log(`  for comparison, somebody who reads and gets two digs in three right finds about ${Math.round((2 / 3) * 3 * DAYS)} of ${3 * DAYS} with the islands' own digs alone.`);
}

// Can the boards be pushed up by players burying caches for each other?
console.log('\nOne player and their accomplices bury a cache each every day, tell each other where they are, and give each other their stars. What the one player gets in a week:');
for (const accomplices of [1, 5, 10]) {
  const week = await ring(accomplices);
  console.log(
    [
      `  with ${accomplices} accomplice${accomplices === 1 ? '' : 's'}`.padEnd(46),
      `${week.points} points`.padEnd(30),
      `${week.royalties} royalties: a find and a star from each (the hiders' board)`.padEnd(62),
      `under the first scoring rules: ${ringBefore(accomplices)} points`,
    ].join(' | ')
  );
}
console.log(`  for comparison, nobody's accomplice: the Keeper's easy and tricky riddles every day is ${7 * 3 * POINTS.find} points a week, and one player's riddle a day on top makes ${7 * 4 * POINTS.find}.`);

if (all) {
  console.log('\nOther ranges for the numbers:');
  for (const keeper of [Infinity, 5, 4, 3, 2, 1]) {
    line(`Keeper's caches within ${keeper === Infinity ? 'any distance' : keeper}`, play(0, (cells, caches, digs, rand) => sweeper(cells, caches, { keeper, player: 0 }, digs, rand)));
  }
  console.log('\nThe old rules on these islands (every cache gives a number from any distance, and anyone digging on it finds it):');
  for (const others of [0, 12, 30]) {
    line(`follows the numbers, ${others} caches by players`, play(others, (cells, caches, digs, rand) => sweeper(cells, caches, { keeper: Infinity, player: Infinity }, digs, rand)));
    line(`digs at random, ${others} caches by players`, play(others, (cells, caches, digs, rand) => blind(cells, caches, digs, rand)));
  }
}
