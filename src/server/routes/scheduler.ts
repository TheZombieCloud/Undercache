import { Hono } from 'hono';
import { crownYesterday } from '../core/laurel';
import { ensureDailyPost } from '../core/post';

export const scheduler = new Hono();

// Cron: midnight UTC, and a catch-up check every 15 minutes (see devvit.json).
// Posts and pins the day's site if it isn't up yet.
scheduler.post('/daily-post', async (c) => {
  try {
    const id = await ensureDailyPost();
    if (id) console.log(`daily post created: ${id}`);
    // A new day: yesterday's most-starred riddle is crowned, if nobody's visit has done it already.
    await crownYesterday();
    return c.json({ status: 'ok' });
  } catch (error) {
    console.error('daily post failed', error);
    return c.json({ status: 'error' }, 500);
  }
});
