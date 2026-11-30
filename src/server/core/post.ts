import { context, reddit, redis } from '@devvit/web/server';
import { attachPost, openSite } from '../../shared/engine';
import { DIGS_PER_ISLAND } from '../../shared/rules';
import { DAY_MS, dayOf } from '../../shared/rules';
import { dailyNumber, firstDay, linkCachePost, linkSitePost, todayId } from './days';
import { store } from './store';

type PostId = `t3_${string}`;
const isPostId = (id: string): id is PostId => id.startsWith('t3_');

const FALLBACK = `Undercache is a daily dig. Every day there is a new island with three caches buried on it, and everyone gets ${DIGS_PER_ISLAND} digs there to find them. Everyone also has an island of their own to hide caches on with a riddle.`;

const urlOf = (postId: string) => `https://reddit.com/r/${context.subredditName}/comments/${postId.replace(/^t3_/, '')}`;

/** Post flair set by text and colour, for the flairs that change with each cache and so can't be ones the community lists. */
const flair = async (postId: PostId, text: string, backgroundColor: string, textColor: 'dark' | 'light') => {
  const subredditName = context.subredditName;
  if (!subredditName) return;
  try {
    await reddit.setPostFlair({ subredditName, postId, text, backgroundColor, textColor });
  } catch (error) {
    console.warn('post flair failed', error);
  }
};

/** The flair on the day's island. */
const DAILY = { text: 'Daily', backgroundColor: '#2f6f73', textColor: 'light' } as const;

/**
 * Puts the community's "Daily" flair on a post. It is a post flair of the community's own, so it is in the flair
 * list and members can filter by it. The app adds it the first time it is needed, for mods only, and finds it again
 * by its id or its name after that. A mod may reword or recolour it, and the post gets it as the mod left it. If the
 * community's flairs can't be read or added to, the post still gets the word, set by text alone.
 *
 *   flair:daily   string   id of the community's "Daily" post flair
 */
const dailyFlair = async (postId: PostId) => {
  const subredditName = context.subredditName;
  if (!subredditName) return;
  try {
    const saved = await redis.get('flair:daily');
    const all = await reddit.getPostFlairTemplates(subredditName);
    const own = all.find((t) => t.id === saved) ?? all.find((t) => t.text === DAILY.text) ?? (await reddit.createPostFlairTemplate({ subredditName, ...DAILY, modOnly: true }));
    if (own.id !== saved) await redis.set('flair:daily', own.id);
    await reddit.setPostFlair({ subredditName, postId, flairTemplateId: own.id, text: own.text, backgroundColor: own.backgroundColor, textColor: own.textColor });
  } catch (error) {
    console.warn('daily flair failed', error);
    await flair(postId, DAILY.text, DAILY.backgroundColor, DAILY.textColor);
  }
};

/** The link to an island's own post, where its riddles are talked over. Null if the island has no post yet. */
export const sitePostUrl = async (sid: string): Promise<string | null> => {
  const id = await redis.get(`posted:${sid}`);
  return id && isPostId(id) ? urlOf(id) : null;
};

/**
 * A day's site: today's (used by the scheduler, install trigger and mod menu), or an earlier day's when a new
 * community is seeded. Today's post is pinned and the one pinned before it is unpinned.
 *
 *   pinned   string   id of the daily post that is pinned now
 */
export const createDailyPost = async (sid = todayId()) => {
  const number = await dailyNumber(sid);
  const { site } = await openSite(store, sid, number, Date.now());
  // The number it was opened with is the one the game shows. Seeding moves the first day back, so it is written again.
  await store.hSet(`site:${sid}`, { number: String(number) });
  const post = await reddit.submitCustomPost({
    title: `Undercache No. ${number} on ${site.name}. Three caches are buried here and you get ${DIGS_PER_ISLAND} digs to find them`,
    textFallback: { text: FALLBACK },
  });
  await linkSitePost(post.id, sid);
  await redis.set(`posted:${sid}`, post.id);
  await dailyFlair(post.id);
  if (sid !== todayId()) return post;
  try {
    const before = await redis.get('pinned');
    if (before && isPostId(before) && before !== post.id) await (await reddit.getPostById(before)).unsticky();
    await post.sticky();
    await redis.set('pinned', post.id);
  } catch (error) {
    console.warn('pinning failed', error);
  }
  return post;
};

/**
 * Posts today's site unless it is already up. The scheduler calls this at midnight UTC
 * and again every 15 minutes, so a missed or failed run is caught up the same day.
 *
 *   posted:{day}   string   id of the daily post made for that day ("pending:…" while
 *                           one is being made, so two runs at once can't both post)
 */
export const ensureDailyPost = async (): Promise<string | null> => {
  const key = `posted:${todayId()}`;
  if (await redis.get(key)) return null;
  const claim = `pending:${Date.now()}:${Math.random()}`;
  await redis.set(key, claim, { nx: true });
  if ((await redis.get(key)) !== claim) return null;
  try {
    return (await createDailyPost()).id;
  } catch (error) {
    await redis.del(key); // let the next check try again
    throw error;
  }
};

/** How many daily islands a seeded community starts with. */
export const SEED_DAYS = 3;

/**
 * Gives a new community its first few daily islands at once, so the archipelago is not one island on its first day:
 * the first day is moved back, and each day up to today gets its post, oldest first, today's last and pinned. The
 * post made on install was numbered 1 and a post's title can't be changed, so it is deleted and made again with its
 * new number. Returns how many posts were made: none if the community already has that many days.
 */
export const seedDailies = async (): Promise<number> => {
  const today = todayId();
  const from = dayOf(Date.parse(today) - (SEED_DAYS - 1) * DAY_MS);
  if ((await firstDay()) <= from) return 0;
  // Held as pending, so the scheduler's check doesn't post today's island in the middle of this.
  const stale = await redis.get(`posted:${today}`);
  await redis.set(`posted:${today}`, `pending:seed:${Date.now()}`);
  await redis.set('firstDay', from);
  try {
    if (stale && isPostId(stale)) await (await reddit.getPostById(stale)).delete();
  } catch (error) {
    console.warn('deleting the first day’s old post failed', error);
  }
  let made = 0;
  try {
    for (let day = from; day <= today; day = dayOf(Date.parse(day) + DAY_MS)) {
      if (day !== today && (await redis.get(`posted:${day}`))) continue;
      await createDailyPost(day);
      made++;
    }
  } catch (error) {
    // Today's is left for the scheduler's next check to make.
    const held = await redis.get(`posted:${today}`);
    if (held?.startsWith('pending:')) await redis.del(`posted:${today}`);
    throw error;
  }
  return made;
};

/** A random site with its own caches, for playtesting. */
export const createTestPost = async () => {
  const sid = `test-${Date.now()}`;
  const { site } = await openSite(store, sid, 0, Date.now());
  const post = await reddit.submitCustomPost({ title: `Undercache (test island) · ${site.name}`, textFallback: { text: FALLBACK } });
  await linkSitePost(post.id, sid);
  await redis.set(`posted:${sid}`, post.id);
  return post;
};

type Hidden = { id: string; sid: string; no: number; riddle: string; by: string };

/**
 * A cache a player hid, as a post of its own: the riddle is the title, and the comments
 * are where people work it out. It is posted from the player's own account. What a player
 * wrote is never posted in the app's name: if Reddit will not take the post from them this
 * throws, and the cache stays buried without a post.
 */
export const createCachePost = async (cache: Hidden, siteName: string): Promise<string> => {
  const title = `“${cache.riddle}” (cache No. ${cache.no} on ${siteName})`;
  const textFallback = { text: `A cache hidden by u/${cache.by} in Undercache. Its riddle is “${cache.riddle}”` };
  const post = await reddit.submitCustomPost({ title, textFallback, runAs: 'USER', userGeneratedContent: { text: cache.riddle } });
  const url = urlOf(post.id);
  await linkCachePost(post.id, cache.id, cache.sid);
  await attachPost(store, cache.id, post.id, url);
  await flair(post.id, 'Not found yet', '#c0392b', 'light');
  return url;
};

/** Takes a cache's post down: its hider dug the cache up before anybody found it, so there is nothing left to find. */
export const removePost = async (postId: string): Promise<void> => {
  if (!isPostId(postId)) return;
  try {
    const post = await reddit.getPostById(postId);
    await post.remove();
  } catch (error) {
    console.warn('removing a dug-up cache’s post failed', error);
  }
};

type CommentId = `t1_${string}`;
const isCommentId = (id: string): id is CommentId => id.startsWith('t1_');

/**
 * A comment from the player's own account, under a post or in reply to a comment. It is only ever made
 * when the player presses the button for it, and never by the app in their name. Returns its id and a link to it.
 */
export const commentUnder = async (parent: string, text: string): Promise<{ id: string; url: string | null } | null> => {
  if (!isPostId(parent) && !isCommentId(parent)) return null;
  const comment = await reddit.submitComment({ id: parent, text, runAs: 'USER' });
  return { id: comment.id, url: comment.permalink ? `https://reddit.com${comment.permalink}` : null };
};

/*
 * A logbook line that its player posted as a comment is tied to that comment, so that if the comment is deleted
 * or removed on Reddit the line comes out of the logbook too (the comment-delete trigger).
 *
 *   notepost:{comment id}    string  "{cache id}|{username}": the line the comment was made from
 *   noteposts:{username}     hash    comment id -> cache id, so the ties go when the player's data is deleted
 */

export const linkNote = async (commentId: string, cid: string, username: string): Promise<void> => {
  await redis.set(`notepost:${commentId}`, `${cid}|${username}`);
  await redis.hSet(`noteposts:${username}`, { [commentId]: cid });
};

/** The logbook line a comment was made from, if it was one. The tie is forgotten: the comment is gone. */
export const unlinkNote = async (commentId: string): Promise<{ cid: string; username: string } | null> => {
  const tie = await redis.get(`notepost:${commentId}`);
  if (!tie) return null;
  const [cid, username] = tie.split('|');
  await redis.del(`notepost:${commentId}`);
  if (username) await redis.hDel(`noteposts:${username}`, [commentId]);
  return cid && username ? { cid, username } : null;
};

/** Forgets which comments a player's lines were posted as. For when their data is deleted. */
export const forgetNotes = async (username: string): Promise<void> => {
  const ids = Object.keys(await redis.hGetAll(`noteposts:${username}`));
  for (const id of ids) await redis.del(`notepost:${id}`);
  await redis.del(`noteposts:${username}`);
};

/**
 * The one comment under a post that players' results are gathered under: made and pinned by the app the first
 * time somebody shares a result there. A result is the same few numbers every day, so it goes in a thread that
 * has to be opened, and the top of the comments is left for talk about the riddles.
 */
export const resultsThread = async (postId: string): Promise<string | null> => {
  if (!isPostId(postId)) return null;
  const key = `thread:${postId}`;
  const known = await redis.get(key);
  if (known) return known;
  const comment = await reddit.submitComment({ id: postId, text: 'Results. Players who choose to share how their digs went add a reply here from the game.', runAs: 'APP' });
  try {
    await comment.distinguish(true);
  } catch (error) {
    console.warn('pinning the results comment failed', error);
  }
  await redis.set(key, comment.id);
  return comment.id;
};

/**
 * Post flair for a cache that has been found: who was first, how many since, and the
 * stars its riddle has been given. Once its hider has buried another in its place the
 * flair says it is dug up, so nobody goes looking. A riddle of the day says so, on gold.
 */
export const markFound = async (cache: { postId: string; finds: number; first: string; gone: boolean; stars: number; laurel: string }): Promise<void> => {
  if (!isPostId(cache.postId)) return;
  const stars = cache.stars > 0 ? ` · ★ ${cache.stars}` : '';
  if (cache.laurel) return flair(cache.postId, `Riddle of the day${stars} · ${cache.gone ? 'dug up' : `found by ${cache.finds}`}`.slice(0, 64), '#f2c14e', 'dark');
  // One that was dug up before anybody found it has no first finder to name.
  if (cache.finds === 0) return cache.gone ? flair(cache.postId, 'Dug up · nobody found it', '#6b5847', 'light') : undefined;
  const who = `first was u/${cache.first}`;
  const text = cache.gone ? `Dug up · found by ${cache.finds}${stars} · ${who}` : cache.finds > 1 ? `Found by ${cache.finds}${stars} · ${who}` : `Found${stars} · ${who}`;
  await flair(cache.postId, text.slice(0, 64), cache.gone ? '#6b5847' : '#4f8a3c', 'light');
};
