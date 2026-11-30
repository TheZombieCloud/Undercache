import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { redis } from '@devvit/web/server';
import { unsign, withdraw } from '../../shared/engine';
import { ensureDailyPost, unlinkNote } from '../core/post';
import { store } from '../core/store';

export const triggers = new Hono();

// A post was deleted or removed on Reddit. If it was a cache's post, its title was the riddle a player wrote:
// the riddle is removed from the game too, and the cache comes off its island.
triggers.post('/on-post-delete', async (c) => {
  try {
    const body: unknown = await c.req.json().catch(() => null);
    const postId: unknown = typeof body === 'object' && body !== null ? Reflect.get(body, 'postId') : undefined;
    if (typeof postId === 'string') {
      const link = await redis.get(`post:${postId}`);
      const cid = link?.startsWith('c:') ? link.split(':')[1] : undefined;
      if (cid) await withdraw(store, cid);
    }
    return c.json<TriggerResponse>({ status: 'success' });
  } catch (error) {
    console.error('post delete cleanup failed', error);
    return c.json<TriggerResponse>({ status: 'error', message: 'Cleanup failed' }, 400);
  }
});

// A comment was deleted or removed on Reddit. If it was a line a player posted from a logbook, the line comes out
// of the logbook in the game too. The player stays in the logbook as a finder.
triggers.post('/on-comment-delete', async (c) => {
  try {
    const body: unknown = await c.req.json().catch(() => null);
    const commentId: unknown = typeof body === 'object' && body !== null ? Reflect.get(body, 'commentId') : undefined;
    if (typeof commentId === 'string') {
      const line = await unlinkNote(commentId);
      if (line) await unsign(store, line.cid, line.username);
    }
    return c.json<TriggerResponse>({ status: 'success' });
  } catch (error) {
    console.error('comment delete cleanup failed', error);
    return c.json<TriggerResponse>({ status: 'error', message: 'Cleanup failed' }, 400);
  }
});

triggers.post('/on-app-install', async (c) => {
  try {
    const id = await ensureDailyPost();
    return c.json<TriggerResponse>({ status: 'success', message: id ? `Created daily post ${id}` : 'Daily post already up' });
  } catch (error) {
    console.error('install post failed', error);
    return c.json<TriggerResponse>({ status: 'error', message: 'Failed to create post' }, 400);
  }
});
