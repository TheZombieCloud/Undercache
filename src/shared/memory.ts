import type { Store } from './engine.ts';

/**
 * The engine's store, kept in memory: for the demo build and the tests. It asks the
 * engine for islands by the calendar, so a date gives the same island on every run.
 * With `calendar: false` it behaves like a live community's store, where each island
 * is drawn at random (see `seedOf` in engine.ts).
 */
export const memoryStore = ({ calendar = true }: { calendar?: boolean } = {}): Store => {
  const strings = new Map<string, string>(calendar ? [['calendar', '1']] : []);
  const hashes = new Map<string, Map<string, string>>();
  const zsets = new Map<string, Map<string, number>>();

  const hash = (key: string) => {
    let h = hashes.get(key);
    if (!h) hashes.set(key, (h = new Map()));
    return h;
  };
  const zset = (key: string) => {
    let z = zsets.get(key);
    if (!z) zsets.set(key, (z = new Map()));
    return z;
  };
  const sorted = (key: string) =>
    [...(zsets.get(key) ?? [])]
      .map(([member, score]) => ({ member, score }))
      .sort((a, b) => a.score - b.score || (a.member < b.member ? -1 : 1));

  return {
    get: async (key) => strings.get(key),
    set: async (key, value) => void strings.set(key, value),
    claim: async (key, value) => {
      if (strings.has(key)) return false;
      strings.set(key, value);
      return true;
    },
    del: async (...keys) => {
      for (const k of keys) {
        strings.delete(k);
        hashes.delete(k);
        zsets.delete(k);
      }
    },
    incrBy: async (key, by) => {
      const next = Number(strings.get(key) ?? 0) + by;
      strings.set(key, String(next));
      return next;
    },
    hGetAll: async (key) => Object.fromEntries(hashes.get(key) ?? []),
    hSet: async (key, fields) => {
      for (const [f, v] of Object.entries(fields)) hash(key).set(f, v);
    },
    hIncrBy: async (key, field, by) => {
      const next = Number(hash(key).get(field) ?? 0) + by;
      hash(key).set(field, String(next));
      return next;
    },
    hDel: async (key, fields) => {
      for (const f of fields) hashes.get(key)?.delete(f);
    },
    zAdd: async (key, member, score) => void zset(key).set(member, score),
    zIncrBy: async (key, member, by) => {
      const next = (zset(key).get(member) ?? 0) + by;
      zset(key).set(member, next);
      return next;
    },
    zScore: async (key, member) => zsets.get(key)?.get(member),
    zRank: async (key, member) => {
      const i = sorted(key).findIndex((r) => r.member === member);
      return i < 0 ? undefined : i;
    },
    zCard: async (key) => zsets.get(key)?.size ?? 0,
    zRange: async (key, start, stop) => {
      const all = sorted(key);
      const from = start < 0 ? Math.max(0, all.length + start) : start;
      const to = stop < 0 ? all.length + stop : stop;
      return all.slice(from, to + 1);
    },
    zRem: async (key, members) => {
      for (const m of members) zsets.get(key)?.delete(m);
    },
  };
};
