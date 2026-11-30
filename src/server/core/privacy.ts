import { context, reddit, redis } from '@devvit/web/server';
import { forget } from '../../shared/engine';
import { dayAfter, firstDay, todayId } from './days';
import { forgetNotes } from './post';
import { store } from './store';

/*
 * "Delete my data": everything this subreddit's Undercache stores about one player.
 * Their digs, finds, points, titles, keepsakes and streak go, and their name and the
 * lines they signed come off every logbook and leaderboard (see `forget` in
 * src/shared/engine.ts). Their user flair is removed only if it's the one Undercache set.
 *
 * Left alone: caches they hid stay buried, without their name, because other players
 * have found them. The posts for those caches and their comments are theirs on Reddit;
 * they can delete those themselves.
 */

const MAX_DAYS = 1000;

export const deleteUserData = async (user: string): Promise<void> => {
  const days: string[] = [];
  const end = dayAfter(todayId());
  for (let day = await firstDay(), i = 0; day <= end && i < MAX_DAYS; day = dayAfter(day), i++) days.push(day);
  await forget(store, user, days);
  await forgetNotes(user);

  const ours = await redis.hGet('flair:ours', user);
  const subredditName = context.subredditName;
  if (ours && subredditName) {
    try {
      const sub = await reddit.getCurrentSubreddit();
      const current = (await sub.getUserFlair({ usernames: [user] })).users[0]?.flairText ?? '';
      if (current === ours) await reddit.removeUserFlair(subredditName, user);
    } catch (error) {
      console.warn('flair removal failed', error);
    }
  }
  await redis.del(`avatar:${user}`);
  await redis.hDel('followers', [user]);
  await redis.hDel('flair:ours', [user]);
  await redis.hDel('flair:theirs', [user]);
};
