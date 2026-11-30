import { context, reddit, redis } from '@devvit/web/server';
import { titleLook } from '../../shared/rules';
import type { Title } from '../../shared/rules';

/*
 * Ties back into the subreddit:
 *
 *   followers     hash  username -> '1' once they tapped Follow
 *   flair:ours    hash  username -> the flair text we last set for them
 *   flair:theirs  hash  username -> the title they held when we found a flair of their own
 *
 * A player's flair is the title they wear, with the number that earned it, in the
 * colour of its kind, so a hider can be told from a finder in the comments. A flair on
 * Reddit is one colour and one line of text, so the rest is said in the text: a mark
 * for the kind, a star for each tier above the first ("⛏️ Pathfinder · 61 finds ★★"),
 * and at the top of a ladder a crown on gold. It is only ever written over flair we set
 * ourselves (or no flair), so a flair the member picked, or a mod gave them, is never
 * replaced.
 */

export const isFollowing = async (username: string): Promise<boolean> => (await redis.hGet('followers', username)) === '1';

/** True if subscribed. False if Reddit hasn't granted the app SUBSCRIBE_TO_SUBREDDIT. */
export const follow = async (username: string): Promise<boolean> => {
  try {
    await reddit.subscribeToCurrentSubreddit();
  } catch (error) {
    if (String(error).includes('permission not granted')) return false;
    throw error;
  }
  await redis.hSet('followers', { [username]: '1' });
  return true;
};

/** `asked` is true when the player has just chosen this title, so it is worth looking again at a flair we left alone. */
export const updateFlair = async (username: string, title: Title | null, asked = false): Promise<void> => {
  const subredditName = context.subredditName;
  if (!subredditName || !title) return;
  try {
    // Most digs change nothing, and the text grows with every find: ask Redis before asking Reddit.
    const [ours, theirs] = await Promise.all([redis.hGet('flair:ours', username), redis.hGet('flair:theirs', username)]);
    if (ours === title.flair || (theirs === title.id && !asked)) return;
    const sub = await reddit.getCurrentSubreddit();
    const current = (await sub.getUserFlair({ usernames: [username] })).users[0]?.flairText ?? '';
    if (current && current !== ours) {
      // Their own flair: leave it alone, and don't ask again until they earn another title.
      await redis.hSet('flair:theirs', { [username]: title.id });
      return;
    }
    const look = titleLook(title);
    await reddit.setUserFlair({ subredditName, username, text: title.flair.slice(0, 64), backgroundColor: look.bg, textColor: look.light ? 'light' : 'dark' });
    await redis.hSet('flair:ours', { [username]: title.flair });
  } catch (error) {
    console.warn('title flair failed', error);
  }
};
