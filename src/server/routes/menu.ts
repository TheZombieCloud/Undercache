import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context, reddit, redis } from '@devvit/web/server';
import { barredPlayers } from '../../shared/engine';
import { isIsleId } from '../../shared/rules';
import { isOurPost, placeOf, todayId } from '../core/days';
import { SEED_DAYS, createDailyPost, createTestPost, seedDailies } from '../core/post';
import { siteReport } from '../core/stats';
import { store } from '../core/store';

export const menu = new Hono();

const go = async (create: () => Promise<{ id: string }>) => {
  const post = await create();
  return `https://reddit.com/r/${context.subredditName}/comments/${post.id}`;
};

menu.post('/post-daily', async (c) => {
  try {
    return c.json<UiResponse>({ navigateTo: await go(createDailyPost) });
  } catch (error) {
    console.error('post-daily failed', error);
    return c.json<UiResponse>({ showToast: 'Failed to create post' }, 400);
  }
});

// Mods only, for a new community: its first three daily islands at once.
menu.post('/seed', async (c) => {
  try {
    const made = await seedDailies();
    if (made === 0) return c.json<UiResponse>({ showToast: `This community already has ${SEED_DAYS} daily islands or more` });
    return c.json<UiResponse>({ navigateTo: `https://reddit.com/r/${context.subredditName}/new` });
  } catch (error) {
    console.error('seeding failed', error);
    return c.json<UiResponse>({ showToast: 'Seeding stopped part way. Run it again' }, 400);
  }
});

menu.post('/post-test', async (c) => {
  try {
    return c.json<UiResponse>({ navigateTo: await go(createTestPost) });
  } catch (error) {
    console.error('post-test failed', error);
    return c.json<UiResponse>({ showToast: 'Failed to create post' }, 400);
  }
});

// Mods only, on an Undercache post: how that site is going.
menu.post('/site-stats', async (c) => {
  if (!(await isOurPost(context.postId))) return c.json<UiResponse>({ showToast: 'Open this from an Undercache post' });
  const place = await placeOf(context.postId);
  return c.json<UiResponse>({
    showForm: {
      name: 'siteStats',
      form: { title: 'Stats for this island', description: await siteReport(place.sid), acceptLabel: 'Close', fields: [] },
    },
  });
});

// Mods only: leave a player out of the leaderboards, or put one back. The form does it.
menu.post('/boards', async (c) => {
  const off = await barredPlayers(store);
  const now = off.length > 0 ? `Off the boards now are ${off.map((u) => `u/${u}`).join(', ')}.` : 'Nobody is off the boards now.';
  return c.json<UiResponse>({
    showForm: {
      name: 'boards',
      form: {
        title: 'Take a player off the boards',
        description: `For a player who climbs the leaderboards with extra accounts, or with friends who are told where the caches are. The player keeps playing and keeps their points, royalties and titles, but no leaderboard shows them. ${now}`,
        acceptLabel: 'Save',
        fields: [
          { type: 'string', name: 'username', label: 'Username', required: true },
          { type: 'boolean', name: 'back', label: 'Put this player back on the boards', defaultValue: false },
        ],
      },
    },
  });
});

// Mods only: remove everything one player wrote in the game. The form does it. It opens with what players have reported.
menu.post('/scrub', async (c) => {
  const reports = await redis.zRange('reports', 0, -1, { by: 'rank' });
  const latest = reports.slice(-8).reverse().map((r) => r.member);
  const reported = latest.length > 0 ? ` Players reported these lately. ${latest.join('. ')}.` : ' Nothing has been reported lately.';
  return c.json<UiResponse>({
    showForm: {
      name: 'scrub',
      form: {
        title: 'Remove what a player wrote',
        description: `Removes the lines this player signed logbooks with and whatever they wrote on the things of their island. Their finds and their island stay. Their posts and comments are on Reddit, so remove those the usual way.${reported}`,
        acceptLabel: 'Remove',
        fields: [{ type: 'string', name: 'username', label: 'Username', required: true }],
      },
    },
  });
});

// Testing aid (mods only): give yourself back the three digs on every one of the Keeper's islands, and the day's spare digs, visits and burials.
menu.post('/refill-me', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return c.json<UiResponse>({ showToast: 'Log in first' }, 400);
  const day = todayId();
  await redis.del(`spare:${day}:${username}`, `visits:${day}:${username}`, `hid:${day}:${username}`);
  // An island's own digs never come back by themselves. On every island they have dug on, and on today's, the count
  // is set to none used (with no count at all, every hole dug there would count as one).
  const dugOn = (await store.zRange(`sites:${username}`, 0, -1)).map((s) => s.member).filter((sid) => !isIsleId(sid));
  for (const sid of new Set([day, ...dugOn])) await redis.set(`own:${sid}:${username}`, '0');
  return c.json<UiResponse>({ showToast: { text: 'Digs refilled. Reload the post.', appearance: 'success' } });
});

// Anyone: delete everything Undercache stores about you here. Asks first; the form deletes.
menu.post('/delete-my-data', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return c.json<UiResponse>({ showToast: 'Log in first' }, 400);
  return c.json<UiResponse>({
    showForm: {
      name: 'deleteMyData',
      form: {
        title: 'Delete your Undercache data?',
        description: `This removes u/${username}'s digs, finds, points, titles, keepsakes, streak and flair in r/${context.subredditName}, and takes your name and the lines you signed off logbooks and leaderboards. It can't be undone. Caches you hid stay buried without your name. Your posts and comments stay, so delete them yourself if you want.`,
        acceptLabel: 'Delete my data',
        fields: [],
      },
    },
  });
});
