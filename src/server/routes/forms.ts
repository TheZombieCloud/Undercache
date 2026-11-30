import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { reddit } from '@devvit/web/server';
import { bar, barredPlayers, scrub, unbar } from '../../shared/engine';
import { deleteUserData } from '../core/privacy';
import { store } from '../core/store';

export const forms = new Hono();

// The stats form only shows a report; closing it does nothing.
forms.post('/site-stats', (c) => c.json<UiResponse>({}));

forms.post('/delete-my-data', async (c) => {
  const username = await reddit.getCurrentUsername();
  if (!username) return c.json<UiResponse>({ showToast: 'Log in first' }, 400);
  try {
    await deleteUserData(username);
    return c.json<UiResponse>({ showToast: { text: 'Your Undercache data is deleted', appearance: 'success' } });
  } catch (error) {
    console.error('delete-my-data failed', error);
    return c.json<UiResponse>({ showToast: 'Couldn’t delete your data. Try again' }, 400);
  }
});

const field = (values: unknown, name: string): unknown => (typeof values === 'object' && values !== null ? Reflect.get(values, name) : undefined);

/** A username the way Reddit writes it: players are stored under that spelling, capital letters and all. */
const spelled = async (name: string): Promise<string> => {
  try {
    return (await reddit.getUserByUsername(name))?.username ?? name;
  } catch {
    return name;
  }
};

const nameIn = (values: unknown): string => {
  const typed = field(values, 'username');
  return typeof typed === 'string' ? typed.trim().replace(/^\/?u\//i, '') : '';
};

// Mods only (the menu item is): remove the lines a player signed logbooks with.
forms.post('/scrub', async (c) => {
  const name = nameIn(await c.req.json());
  if (!name) return c.json<UiResponse>({ showToast: 'Type a username' }, 400);
  try {
    const username = await spelled(name);
    await scrub(store, username);
    return c.json<UiResponse>({ showToast: { text: `Removed what u/${username} wrote`, appearance: 'success' } });
  } catch (error) {
    console.error('scrub failed', error);
    return c.json<UiResponse>({ showToast: 'Couldn’t remove it. Try again' }, 400);
  }
});

// Mods only (the menu item is): take a player off the leaderboards, or put one back.
forms.post('/boards', async (c) => {
  const values: unknown = await c.req.json();
  const name = nameIn(values);
  if (!name) return c.json<UiResponse>({ showToast: 'Type a username' }, 400);
  try {
    if (field(values, 'back') === true) {
      // The list has the spelling the player was barred under.
      const listed = (await barredPlayers(store)).find((u) => u.toLowerCase() === name.toLowerCase());
      if (!listed || !(await unbar(store, listed))) return c.json<UiResponse>({ showToast: `u/${name} isn’t off the boards` });
      return c.json<UiResponse>({ showToast: { text: `u/${listed} is back on the boards`, appearance: 'success' } });
    }
    const username = await spelled(name);
    if (!(await bar(store, username, Date.now()))) {
      return c.json<UiResponse>({ showToast: `Nobody called u/${username} has played here. Check the spelling, capital letters too` });
    }
    return c.json<UiResponse>({ showToast: { text: `u/${username} is off the boards`, appearance: 'success' } });
  } catch (error) {
    console.error('boards failed', error);
    return c.json<UiResponse>({ showToast: 'Couldn’t save that. Try again' }, 400);
  }
});
