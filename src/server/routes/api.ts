import { Hono, type Context } from 'hono';
import { context, reddit, redis } from '@devvit/web/server';
import type {
  DigResponse,
  ErrorResponse,
  FollowResponse,
  HideResponse,
  LogbookResponse,
  OfferResponse,
  PlayerResponse,
  SolvedResponse,
  RanksResponse,
  RiddlesResponse,
  ShareResponse,
  SignResponse,
  StarResponse,
  View,
  WearResponse,
  WorldResponse,
} from '../../shared/api';
import { atlas, build, cacheInfoFor, dig, foundersLeft, getCache, hide, homeInfo, unbury, logbook, look, meFor, offer, picks, playerPage, praised, ranks, settle, solved, sign, signature, star, untouched, wear } from '../../shared/engine';
import type { Seen } from '../../shared/engine';
import { checkNote, checkRiddle, earnedOn } from '../../shared/rules';
import { WORLD_LIMIT } from '../../shared/world';
import { avatarOf } from '../core/avatars';
import { islandDays, placeOf, sailTo } from '../core/days';
import type { Place } from '../core/days';
import { journeyRoutes, trackDig, trackEnd } from '../core/journey';
import { crownYesterday } from '../core/laurel';
import { commentUnder, createCachePost, linkNote, markFound, removePost, resultsThread, sitePostUrl } from '../core/post';

/** How many of the latest reports are kept for the moderators. */
const REPORTS_KEPT = 40;
import { follow, isFollowing, updateFlair } from '../core/social';
import { count } from '../core/stats';
import { store } from '../core/store';

export const api = new Hono();

api.route('/telemetry', journeyRoutes);

const fail = (c: Context, message: string, code: 400 | 401 | 404 = 400) => c.json<ErrorResponse>({ status: 'error', message }, code);

/** Who is asking, and about which island: the post's own, or one they sailed to (`site`: an island's id, or `home` for their own). */
const current = async (site?: unknown) => {
  const [username, place] = await Promise.all([reddit.getCurrentUsername(), placeOf(context.postId)]);
  return { username: username ?? null, place: await sailTo(place, site, username ?? null) };
};

const viewOf = async (seen: Seen, place: Place, username: string | null): Promise<View> => ({
  ...seen,
  // The Keeper's islands this player has never dug on: each still has three digs for them.
  fresh: await untouched(
    store,
    username,
    (await islandDays(WORLD_LIMIT)).map((i) => i.id)
  ),
  focus: place.focus,
  subreddit: context.subredditName ?? '',
  postUrl: await sitePostUrl(place.sid),
  following: username ? await isFollowing(username) : false,
});

api.get('/init', async (c) => {
  const { username, place } = await current(c.req.query('site'));
  const card = c.req.query('from') === 'card';
  await count(place.sid, card ? 'views' : 'opens');
  // The first to arrive on a new day sees yesterday's riddle of the day crowned.
  await crownYesterday();
  const seen = await look(store, place.sid, place.number, username, Date.now(), !card);
  // Royalties and stars that came in while they were away change the number on their flair, and may bring a title.
  if (!card && username && seen.news && seen.me) await updateFlair(username, seen.me.title);
  return c.json<View>(await viewOf(seen, place, username));
});

api.post('/dig', async (c) => {
  const body = await c.req.json<{ cell?: unknown; site?: unknown; target?: unknown }>().catch(() => ({ cell: null, site: null, target: null }));
  const { username, place } = await current(body.site);
  if (!username) return fail(c, 'Log in to dig', 401);
  // `target` is the player-hidden cache this dig is looking for, if any.
  const out = await dig(store, place.sid, place.number, username, body.cell, body.target, Date.now());
  if (!out.ok) return fail(c, out.error, out.code);

  await count(place.sid, 'digs');
  if (out.found.length > 0) await count(place.sid, 'finds', out.found.length);
  const me = out.seen.me;
  // A journey is an island's own three digs. A spare dig, or a visit to another player's island, comes after it or beside it.
  if (out.pool === 'own') {
    await trackDig(c, place.sid, out.digsUsed, out.found.length);
    if (out.seen.own === 0) {
      await count(place.sid, 'spent');
      await trackEnd(c, earnedOn(out.seen.caches, username));
    }
  }
  await Promise.all(out.dugUp.map((d) => markFound(d.cache)));
  if (me && (out.found.length > 0 || out.badges.length > 0)) await updateFlair(username, me.title);
  return c.json<DigResponse>({ view: await viewOf(out.seen, place, username), found: out.found, near: out.near, badges: out.badges, charted: out.charted, guide: out.guide });
});

// Hide a cache: bury it on the player's own island, then make its post. The riddle is the post's title.
api.post('/hide', async (c) => {
  const body = await c.req.json<{ cell?: unknown; riddle?: unknown }>().catch(() => ({ cell: null, riddle: null }));
  const username = await reddit.getCurrentUsername();
  if (!username) return fail(c, 'Log in to hide a cache', 401);
  const checked = checkRiddle(body.riddle);
  if (!checked.ok) return fail(c, checked.error);
  const out = await hide(store, username, body.cell, checked.riddle, Date.now());
  if (!out.ok) return fail(c, out.error, out.code);

  const place: Place = { sid: out.cache.sid, number: 0, focus: null };
  await count(place.sid, 'hides');
  let url: string | null = null;
  try {
    url = await createCachePost(out.cache, out.siteName);
  } catch (error) {
    // The cache is buried and listed on the site either way; it just has no post. The app does not post it in the player's place.
    console.error('cache post failed', error);
  }
  const seen = await look(store, place.sid, place.number, username, Date.now());
  if (seen.me && out.badges.length > 0) await updateFlair(username, seen.me.title);
  const cache = await cacheInfoFor(store, out.cache.id, username);
  if (!cache) return fail(c, 'The cache went missing. Try again');
  return c.json<HideResponse>({ view: await viewOf(seen, place, username), cache, url, badges: out.badges });
});

/** The player's own island as they see it now. */
const homeView = async (sid: string, username: string): Promise<View> => {
  const place: Place = { sid, number: 0, focus: null };
  return viewOf(await look(store, sid, 0, username, Date.now()), place, username);
};

// Build on your own island: place a thing, move one, or take one away.
api.post('/isle/build', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return fail(c, 'Log in first', 401);
  const body: unknown = await c.req.json().catch(() => null);
  const out = await build(store, username, body, Date.now());
  if (!out.ok) return fail(c, out.error, out.code);
  return c.json<View>(await homeView(out.sid, username));
});

// Dig up a cache of your own that nobody has found. Its post says so.
api.post('/isle/unbury', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return fail(c, 'Log in first', 401);
  const body = await c.req.json<{ id?: unknown }>().catch(() => ({ id: null }));
  const out = await unbury(store, username, body.id, Date.now());
  if (!out.ok) return fail(c, out.error, out.code);
  if (out.cache.postId) await removePost(out.cache.postId);
  return c.json<View>(await homeView(out.cache.sid, username));
});

// The islands a player may choose their own from. `again` asks for three others.
api.get('/isle/offer', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return fail(c, 'Log in to settle an island', 401);
  const out = await offer(store, username, c.req.query('again') === '1');
  if (!out.ok) return fail(c, out.error, out.code);
  return c.json<OfferResponse>({ sites: out.sites });
});

// Settle on one of them. It is the player's own from then on, and this answers with it.
api.post('/isle/settle', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return fail(c, 'Log in to settle an island', 401);
  const body = await c.req.json<{ pick?: unknown }>().catch(() => ({ pick: null }));
  const out = await settle(store, username, body.pick, Date.now());
  if (!out.ok) return fail(c, out.error, out.code);
  const place: Place = { sid: out.sid, number: 0, focus: null };
  return c.json<View>(await viewOf(await look(store, place.sid, place.number, username, Date.now()), place, username));
});

/** Which few of the players' islands are asked for: 0 for today's, and one more each time the player asks for others. */
const turnOf = (c: Context): number => Math.max(0, Math.min(999, Math.floor(Number(c.req.query('turn') ?? 0)) || 0));

// A different few of other players' islands: the world map's "Others".
api.get('/isles', async (c) => {
  const username = (await reddit.getCurrentUsername()) ?? null;
  return c.json<Pick<WorldResponse, 'picks'>>({ picks: await picks(store, username, Date.now(), turnOf(c)) });
});

// The world map: each of the Keeper's islands so far, as this player has charted it. Under it, their own island and a few
// of other players'.
api.get('/world', async (c) => {
  const username = (await reddit.getCurrentUsername()) ?? null;
  const turn = turnOf(c);
  const now = Date.now();
  const [islands, yours, shown, afloat, founders] = await Promise.all([
    atlas(store, await islandDays(WORLD_LIMIT), username, now),
    username ? homeInfo(store, username) : Promise.resolve(null),
    picks(store, username, now, turn),
    redis.zCard('isles'),
    foundersLeft(store),
  ]);
  return c.json<WorldResponse>({ islands, yours, picks: shown, afloat, founders });
});

const bookOf = async (id: string, username: string | null): Promise<LogbookResponse | null> => {
  const book = await logbook(store, id, username, Date.now());
  if (!book) return null;
  const entries = await Promise.all(book.entries.map(async (e) => ({ ...e, avatar: await avatarOf(e.username) })));
  return { cache: book.cache, entries };
};

api.get('/logbook', async (c) => {
  const username = (await reddit.getCurrentUsername()) ?? null;
  const book = await bookOf(c.req.query('id') ?? '', username);
  if (!book) return fail(c, 'No such cache', 404);
  return c.json<LogbookResponse>(book);
});

// Sign the logbook of a cache you found: one line, kept in the game.
api.post('/sign', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return fail(c, 'Log in to sign', 401);
  const body = await c.req.json<{ id?: unknown; note?: unknown }>().catch(() => ({ id: null, note: null }));
  const checked = checkNote(body.note);
  if (!checked.ok) return fail(c, checked.error);
  const id = typeof body.id === 'string' ? body.id : '';
  const out = await sign(store, id, username, checked.note, Date.now());
  if (!out.ok) return fail(c, out.error, out.code);
  const [book, me] = await Promise.all([bookOf(id, username), meFor(store, username, Date.now())]);
  if (!book) return fail(c, 'No such cache', 404);
  if (out.badges.length > 0) await updateFlair(username, me.title);
  return c.json<SignResponse>({ book, me, badges: out.badges });
});

// Post the line you signed with as a comment under the cache's own post. Only when the player presses the button for it.
api.post('/sign-post', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return fail(c, 'Log in first', 401);
  const body = await c.req.json<{ id?: unknown }>().catch(() => ({ id: null }));
  const id = typeof body.id === 'string' ? body.id : '';
  const [cache, mine] = await Promise.all([getCache(store, id), signature(store, id, username)]);
  if (!cache || !mine) return fail(c, 'Sign the logbook first');
  if (!cache.postId) return fail(c, 'This cache has no post of its own', 404);
  const nth = mine.place === 1 ? 'first in the logbook' : `finder ${mine.place}`;
  try {
    const posted = await commentUnder(cache.postId, `**Found it** (${nth}).\n\n${mine.note}`);
    // If that comment is deleted on Reddit, the line comes out of the logbook too.
    if (posted) await linkNote(posted.id, id, username);
    return c.json<ShareResponse>({ ok: true, commentUrl: posted?.url ?? null });
  } catch (error) {
    console.error('sign-post failed', error);
    return fail(c, 'Couldn’t post it right now');
  }
});

// Give today's star to a riddle you solved. It is worth a royalty to whoever wrote it.
api.post('/star', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return fail(c, 'Log in first', 401);
  const body = await c.req.json<{ id?: unknown }>().catch(() => ({ id: null }));
  const id = typeof body.id === 'string' ? body.id : '';
  const out = await star(store, id, username, Date.now());
  if (!out.ok) return fail(c, out.error, out.code);
  // The post's flair carries the count.
  await markFound(out.cache);
  const [cache, me] = await Promise.all([cacheInfoFor(store, id, username), meFor(store, username, Date.now())]);
  if (!cache) return fail(c, 'No such cache', 404);
  return c.json<StarResponse>({ cache, me });
});

// The riddles finders liked best this week, and the latest riddle of the day.
api.get('/riddles', async (c) => {
  const username = (await reddit.getCurrentUsername()) ?? null;
  return c.json<RiddlesResponse>(await praised(store, username, Date.now()));
});

// Choose which title to wear. It is shown beside your name in the game and is your flair.
api.post('/wear', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return fail(c, 'Log in first', 401);
  const body = await c.req.json<{ choice?: unknown }>().catch(() => ({ choice: null }));
  const out = await wear(store, username, body.choice, Date.now());
  if (!out.ok) return fail(c, out.error, out.code);
  const me = await meFor(store, username, Date.now());
  await updateFlair(username, me.title, true);
  return c.json<WearResponse>({ me });
});

// Anyone's page: their record and titles, and the caches they hid.
api.get('/player', async (c) => {
  const username = (await reddit.getCurrentUsername()) ?? null;
  const page = await playerPage(store, c.req.query('u') ?? '', username, Date.now());
  if (!page) return fail(c, 'Nobody by that name has played here', 404);
  return c.json<PlayerResponse>(page);
});

api.get('/solved', async (c) => {
  const username = (await reddit.getCurrentUsername()) ?? null;
  return c.json<SolvedResponse>({ rows: username ? await solved(store, username) : [] });
});

api.get('/ranks', async (c) => {
  const username = (await reddit.getCurrentUsername()) ?? null;
  const which = c.req.query('board');
  const board = await ranks(store, which === 'today' ? 'today' : which === 'hiders' ? 'hiders' : 'all', username, Date.now());
  const rows = await Promise.all(board.rows.map(async (r) => ({ ...r, avatar: await avatarOf(r.username) })));
  return c.json<RanksResponse>({ rows, you: board.you ? { ...board.you, avatar: null } : null, players: board.players });
});

// Post today's result as a comment. It says how the day went and never where anything is.
api.post('/share', async (c) => {
  const body = await c.req.json<{ site?: unknown }>().catch(() => ({ site: null }));
  const { username, place } = await current(body.site);
  if (!username) return fail(c, 'Log in to share', 401);
  if (!context.postId) return fail(c, 'No post to comment on', 404);
  const seen = await look(store, place.sid, place.number, username, Date.now());
  const me = seen.me;
  if (!me) return fail(c, 'Dig first');
  const found = seen.caches.filter((k) => k.found);
  const firsts = found.filter((k) => k.first === username).length;
  const label = seen.site.number > 0 ? `Undercache No. ${seen.site.number} · ${seen.site.name}` : `Undercache · ${seen.site.name}`;
  const focus = place.focus ? seen.caches.find((k) => k.id === place.focus) : undefined;
  const text =
    focus && focus.found
      ? `**Found cache No. ${focus.no}**${focus.first === username ? ', first to find it' : ` (finder ${focus.finds})`}. Thanks for the cache!`
      : `**${label}**  \n` +
        `${'🟫'.repeat(seen.dug.length)} ${seen.dug.length} ${seen.dug.length === 1 ? 'hole' : 'holes'} dug · ` +
        `**${found.length} of ${seen.caches.length}** caches found${firsts > 0 ? ` · ${firsts} first to find` : ''}  \n` +
        `${me.points} points${me.title ? ` · ${me.title.name}` : ''}${me.streak > 1 ? ` · ${me.streak}-day streak` : ''}`;
  // A result is a reply to the post's one pinned results comment, from the player's own account.
  try {
    const thread = await resultsThread(context.postId);
    if (!thread) return fail(c, 'No post to comment on', 404);
    return c.json<ShareResponse>({ ok: true, commentUrl: (await commentUnder(thread, text))?.url ?? null });
  } catch (error) {
    console.error('share failed', error);
    return fail(c, 'Couldn’t post it right now');
  }
});

// A player reports what another player wrote in the game: the writing on an island's things, or a line in a logbook.
// Riddles are Reddit posts and are reported there. Moderators read the reports from the subreddit menu.
api.post('/report', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return fail(c, 'Log in first', 401);
  const body = await c.req.json<{ what?: unknown; id?: unknown }>().catch(() => ({ what: null, id: null }));
  const what = body.what === 'island' || body.what === 'logbook' ? body.what : null;
  const id = typeof body.id === 'string' ? body.id.slice(0, 40) : '';
  if (!what || !id) return fail(c, 'Nothing to report');
  const owner = what === 'island' ? ((await look(store, id, 0, null, Date.now()).catch(() => null))?.site.owner ?? null) : null;
  const cache = what === 'logbook' ? await getCache(store, id) : null;
  const about = owner ? `the island of u/${owner}` : cache ? `the logbook of cache No. ${cache.no}${cache.by ? ` (hidden by u/${cache.by})` : ''}` : '';
  if (!about) return fail(c, 'Nothing to report', 404);
  await redis.zAdd('reports', { member: `${about}, reported by u/${username}`, score: Date.now() });
  // Only the latest are kept.
  const count = await redis.zCard('reports');
  if (count > REPORTS_KEPT) await redis.zRemRangeByRank('reports', 0, count - REPORTS_KEPT - 1);
  return c.json({ ok: true });
});

api.post('/follow', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return fail(c, 'Log in to follow', 401);
  try {
    return c.json<FollowResponse>({ ok: true, subscribed: await follow(username) });
  } catch (error) {
    console.error('follow failed', error);
    return fail(c, 'Couldn’t follow right now');
  }
});
