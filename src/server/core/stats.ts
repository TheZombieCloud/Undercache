import { redis } from '@devvit/web/server';

/*
 * Per-site counters, so a mod can see how a site is going. Anonymous tallies only.
 *
 *   stats:{sid}   hash   views   feed card loads
 *                        opens   game screen loads
 *                        digs    digs made
 *                        finds   caches dug up
 *                        hides   caches hidden by players
 *                        spent   players who used all their digs here
 *
 * Counting must never break play, so every write swallows its own errors.
 */
export type StatField = 'views' | 'opens' | 'digs' | 'finds' | 'hides' | 'spent';

export const count = async (sid: string, field: StatField, by = 1): Promise<void> => {
  try {
    await redis.hIncrBy(`stats:${sid}`, field, by);
  } catch (error) {
    console.warn('stats write failed', error);
  }
};

export const siteReport = async (sid: string): Promise<string> => {
  const [stats, diggers, caches] = await Promise.all([
    redis.hGetAll(`stats:${sid}`),
    redis.zCard(`diggers:${sid}`),
    redis.zCard(`caches:${sid}`),
  ]);
  const n = (k: StatField) => Math.max(0, Number(stats[k] ?? 0));
  return [
    `${n('views')} feed card loads`,
    `${n('opens')} game opens`,
    `${diggers} players dug here`,
    `${n('digs')} digs made`,
    `${caches} caches buried here now (${n('hides')} hidden by players so far)`,
    `${n('finds')} caches dug up`,
    `${n('spent')} players used every dig`,
  ].join('\n');
};
