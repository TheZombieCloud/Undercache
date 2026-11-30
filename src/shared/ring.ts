import { dig, hide, look, offer, openSite, settle, star } from './engine.ts';
import { memoryStore } from './memory.ts';
import { DAY_MS, VISITS_PER_DAY, dayOf } from './rules.ts';
import { CELLS, isLand } from './site.ts';

/*
 * A ring: one player and some accomplices (friends, or more accounts of their own) who
 * bury caches every day, tell each other where they are, and give each other's riddles
 * their stars. This plays it out with the real rules and reports what the one player
 * gets from it. `npm run balance` prints the
 * result and balance.test.ts fails if a ring can make more than an honest player.
 */

const RIDDLE = 'Nobody needs to solve this one, friend.';

export type RingResult = { points: number; royalties: number; finds: number };

export const ring = async (accomplices: number, days = 7): Promise<RingResult> => {
  const store = memoryStore();
  const monday = '2026-11-23';
  const leader = 'ringleader';
  const mates = Array.from({ length: accomplices }, (_, i) => `mate${i}`);
  const start = Date.parse(monday);

  // Everyone in the ring settles an island of their own: that is where each of them buries.
  const homes = new Map<string, { sid: string; land: number[] }>();
  for (const name of [leader, ...mates]) {
    await offer(store, name);
    const out = await settle(store, name, 0, start);
    if (!out.ok) throw new Error(out.error);
    const meta = await openSite(store, out.sid, 0, start);
    homes.set(name, { sid: out.sid, land: Array.from({ length: CELLS }, (_, c) => c).filter((c) => isLand(meta.site.tiles, c)) });
  }
  const home = (name: string) => homes.get(name)!;

  let day = monday;
  let now = start;
  for (let d = 0; d < days; d++) {
    day = dayOf(start + d * DAY_MS);
    now = Date.parse(day) + 3_600_000;

    // Each accomplice buries a cache on their island and tells the leader where it is.
    const told: { id: string; cell: number; sid: string }[] = [];
    for (const mate of mates) {
      const out = await hide(store, mate, home(mate).land[d]!, RIDDLE, now);
      if (out.ok) told.push({ id: out.cache.id, cell: out.cache.cell, sid: out.cache.sid });
    }
    // The leader digs up as many as a day's digs on players' islands allow.
    for (const cache of told.slice(0, VISITS_PER_DAY)) await dig(store, cache.sid, 0, leader, cache.cell, cache.id, now + 1);

    // The leader buries one on their own island, and every accomplice digs it up.
    const hidden = await hide(store, leader, home(leader).land[d]!, RIDDLE, now + 2);
    if (!hidden.ok) continue;
    for (const mate of mates) {
      await dig(store, hidden.cache.sid, 0, mate, hidden.cache.cell, hidden.cache.id, now + 3);
      // And each gives the leader's riddle their star for the day. After the first one in a week it is turned away.
      await star(store, hidden.cache.id, mate, now + 4);
    }
  }
  const me = (await look(store, day, days, leader, now + 10)).me;
  return { points: me?.points ?? 0, royalties: me?.royalties ?? 0, finds: me?.finds ?? 0 };
};

/** Under the first rules a day's digs were three, and worked on a cache anybody had buried anywhere. */
const DIGS_THEN = 3;
/** What the same ring made in a week under the first scoring rules (25 a first find, 5 for hiding, 5 a find to the hider, ten finders to a cache). */
export const ringBefore = (accomplices: number, days = 7): number => days * (Math.min(accomplices, DIGS_THEN) * 25 + 5 + Math.min(accomplices, 10) * 5);
