import { redis } from '@devvit/web/server';
import type { Store } from '../../shared/engine';

/** The engine's store on Devvit Redis (one database per subreddit the app is installed in). */
export const store: Store = {
  get: (key) => redis.get(key),
  set: async (key, value) => {
    await redis.set(key, value);
  },
  claim: async (key, value) => {
    await redis.set(key, value, { nx: true });
    return (await redis.get(key)) === value;
  },
  del: async (...keys) => {
    if (keys.length > 0) await redis.del(...keys);
  },
  incrBy: (key, by) => redis.incrBy(key, by),
  hGetAll: (key) => redis.hGetAll(key),
  hSet: async (key, fields) => {
    await redis.hSet(key, fields);
  },
  hIncrBy: (key, field, by) => redis.hIncrBy(key, field, by),
  hDel: async (key, fields) => {
    if (fields.length > 0) await redis.hDel(key, fields);
  },
  zAdd: async (key, member, score) => {
    await redis.zAdd(key, { member, score });
  },
  zIncrBy: (key, member, by) => redis.zIncrBy(key, member, by),
  zScore: (key, member) => redis.zScore(key, member),
  zRank: (key, member) => redis.zRank(key, member),
  zCard: (key) => redis.zCard(key),
  zRange: (key, start, stop) => redis.zRange(key, start, stop, { by: 'rank' }),
  zRem: async (key, members) => {
    if (members.length > 0) await redis.zRem(key, members);
  },
};
