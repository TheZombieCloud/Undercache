import { redis } from '@devvit/web/server';
import { homeOf, isleExists } from '../../shared/engine';
import { DAY_MS, dayOf, isDayId, isIsleId } from '../../shared/rules';
import { store } from './store';

export const todayId = (now = Date.now()): string => dayOf(now);
export const dayAfter = (id: string): string => dayOf(Date.parse(id) + DAY_MS);

/**
 * Each community counts its own sites: the first day the app ran there is No. 1.
 * Redis is per installation, so this is per subreddit. Set once, never moved.
 */
export const firstDay = async (): Promise<string> => {
  const today = todayId();
  await redis.set('firstDay', today, { nx: true });
  return (await redis.get('firstDay')) ?? today;
};

export const dailyNumber = async (id: string): Promise<number> =>
  isDayId(id) ? Math.floor((Date.parse(id) - Date.parse(await firstDay())) / DAY_MS) + 1 : 0;

/**
 * Which site, and which cache if any, a post shows.
 *
 *   post:{postId}   string   "s:{sid}" for a site's post, "c:{cid}:{sid}" for a cache's post
 */
export type Place = { sid: string; number: number; focus: string | null };

export const placeOf = async (postId: string | undefined): Promise<Place> => {
  const link = postId ? await redis.get(`post:${postId}`) : undefined;
  if (link?.startsWith('c:')) {
    const [, cid, ...rest] = link.split(':');
    const sid = rest.join(':');
    return { sid, number: await dailyNumber(sid), focus: cid ?? null };
  }
  const sid = link?.startsWith('s:') ? link.slice(2) : todayId();
  return { sid, number: await dailyNumber(sid), focus: null };
};

/** True if this post is one of Undercache's. */
export const isOurPost = async (postId: string | undefined): Promise<boolean> => Boolean(postId && (await redis.get(`post:${postId}`)));

export const linkSitePost = (postId: string, sid: string) => redis.set(`post:${postId}`, `s:${sid}`);
export const linkCachePost = (postId: string, cid: string, sid: string) => redis.set(`post:${postId}`, `c:${cid}:${sid}`);

/**
 * The island a request is about. A player can sail from any post to any island of the
 * archipelago (every day from this community's first up to today), to any player's
 * island that has been settled, and home to their own (`home`). Anything else falls
 * back to the island the post itself shows.
 */
export const sailTo = async (place: Place, requested: unknown, username: string | null = null): Promise<Place> => {
  if (typeof requested !== 'string' || requested === place.sid) return place;
  const wanted = requested === 'home' && username ? await homeOf(store, username) : requested;
  if (!wanted || wanted === place.sid) return place;
  if (isIsleId(wanted)) return (await isleExists(store, wanted)) ? { sid: wanted, number: 0, focus: null } : place;
  if (!isDayId(wanted) || wanted < (await firstDay()) || wanted > todayId()) return place;
  return { sid: wanted, number: await dailyNumber(wanted), focus: null };
};

/** The islands on the world map: the newest `limit` days, oldest first. */
export const islandDays = async (limit: number): Promise<{ id: string; number: number }[]> => {
  const first = await firstDay();
  const out: { id: string; number: number }[] = [];
  for (let day = todayId(), i = 0; day >= first && i < limit; day = dayOf(Date.parse(day) - DAY_MS), i++) {
    out.unshift({ id: day, number: Math.floor((Date.parse(day) - Date.parse(first)) / DAY_MS) + 1 });
  }
  return out;
};
